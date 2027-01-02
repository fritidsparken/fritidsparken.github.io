'use strict';
// Exercise the real /spel/ route, hub and tracker together, without network access.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {collect,inject} = require('../tools/activity-stats/build-registry.cjs');
const root = path.join(__dirname,'..');
const read = file => fs.readFileSync(path.join(root,file),'utf8');
const registry = collect(root).games;
const inline = registry.filter(g=>!g.url && !g.statsPage);
const future = {id:'future-inline',title:'Future inline',module:'FPFutureInline'};
const flush = () => new Promise(resolve=>setImmediate(resolve));
const source = ['data/activities','activity-icons','game-hub','standard-home','activity-ranking'].map(name=>{
  const file='js/'+name+'.js';
  return new vm.Script(read(file),{filename:file});
});
const [dataScript,iconsScript,hubScript,homeScript,trackerScript]=source;

// Only the stage and catalog are significant to the hub. The rest of the
// home page needs a few inert DOM methods to render its initial presentation.
function element(){
  return {
    value:'',dataset:{},classList:{add(){},toggle(){},contains:()=>false},
    addEventListener(){},append(){},prepend(){},before(){},after(){},remove(){},
    scrollIntoView(){},setAttribute(){},querySelectorAll:()=>[],
    querySelector:selector=>selector.startsWith('iframe') ? null : element()
  };
}
function page(id,{frame=null,standalone=false}={}){
  const events={},posts=[],starts=[];
  let now=1000000,session=0,tick;
  const catalog=element(),stage=element();
  stage.querySelector=selector=>selector.startsWith('iframe') ? frame : null;
  catalog.querySelector=selector=>selector==='#gameStage'?stage:element();
  const document={
    ...element(), body:element(), hidden:false, hasFocus:()=>true,
    createElement:element,createComment:element,
    getElementById:name=>name==='catalog'?catalog:name==='fp-ranking'?null:element(),
    querySelector:selector=>selector==='#catalog'?catalog:element()
  };
  const window={FPCategoryRoutes:require('../js/category-routes.js')};
  window.self=window.top=window;
  const location=new URL('/spel/'+(id?'?spel='+encodeURIComponent(id):''),'https://fritidsparken.se');
  const context=vm.createContext({
    window,document,location,URL,URLSearchParams,category:'Alla',pearlPage:false,
    mandalas:[],drawFilters(){},
    draw(){if(context.category==='Spel')window.FPGameHub.render();},
    MutationObserver:class {observe(){}},
    Date:{now:()=>now},crypto:{randomUUID:()=>String(++session)},
    addEventListener:(name,fn)=>{events[name]=fn;},
    setInterval:(fn,delay)=>{if(delay===1000)tick=fn;},
    fetch:async(_url,options)=>{posts.push(JSON.parse(options.body));return {ok:true};}
  });
  dataScript.runInContext(context);
  iconsScript.runInContext(context);
  hubScript.runInContext(context);
  const hub=window.FPGameHub;
  hub.games.push({...future});
  for(const game of hub.games.filter(g=>g.module)){
    window[game.module]={gallery:()=>'',start:()=>starts.push(game.id),destroy(){}};
  }
  homeScript.runInContext(context);
  return {
    hub,posts,starts,
    load(){
      const route=standalone?{directory:future.id,statsPage:'/games/'+future.id+'/'}:{};
      window.FPActivityRegistry=[...registry,{...future,statsId:future.id,...route}];
      trackerScript.runInContext(context);
      events.pageshow();
      events.focus();
    },
    async advance(){now+=31000;events.pointerdown();tick();await flush();}
  };
}

test('the Pages shell includes the current inline games and one deferred tracker',()=>{
  const shell=inject(read('index.html'),'test');
  const tags=shell.match(/<script\b[^>]*\bsrc=["'][^"']*activity-ranking\.js[^>]*>/gi)||[];
  assert.equal(tags.length,1);
  assert.match(tags[0],/\bdefer\b/);
  assert.match(shell,/\/js\/standard-home\.js/);
  const iconScript = shell.indexOf('/js/activity-icons.js');
  assert.ok(iconScript > shell.indexOf('/js/data/activities.js') && iconScript < shell.indexOf('/js/site.js'));
  assert.ok(inline.length>0);
});

for(const game of [...inline,future]){
  for(const direct of [true,false]){
    test(game.id+' '+(direct?'direct link before tracker':'menu after tracker')+' sends one visit',async()=>{
      const p=page(direct?game.id:null);
      if(direct)assert.deepEqual(p.starts,[game.id]);
      p.load();
      if(!direct)p.hub.open(game.id);
      assert.deepEqual(p.starts,[game.id]);
      await p.advance();
      p.hub.stop();
      p.hub.stop();
      await flush();
      assert.deepEqual(p.posts.map(post=>post.action),['open','tick','stop']);
      assert.ok(p.posts.every(post=>post.activity===(game.statsId||game.id)));
      assert.ok(p.posts[0].session);
      assert.equal(new Set(p.posts.map(post=>post.session)).size,1);
    });
  }
}
test('leaving before the deferred tracker runs does not create a ghost visit',async()=>{
  const p=page(inline[0].id);
  p.hub.stop();
  p.load();
  await p.advance();
  assert.deepEqual(p.posts,[]);
});
test('switching before the tracker runs records only the last inline game',async()=>{
  const p=page(inline[0].id);
  p.hub.open(future.id);
  p.load();
  await p.advance();
  p.hub.stop();
  await flush();
  assert.deepEqual(p.starts,[inline[0].id,future.id]);
  assert.deepEqual(p.posts.map(post=>post.action),['open','tick','stop']);
  assert.ok(p.posts.every(post=>post.activity===future.id));
});
test('an embedded game owns its visit even when replacing an early inline game',async()=>{
  const p=page(inline[0].id);
  const embedded=p.hub.games.find(g=>g.statsPage);
  assert.ok(embedded);
  p.hub.open(embedded.id);
  p.load();
  await p.advance();
  p.hub.stop();
  await flush();
  assert.deepEqual(p.starts,[inline[0].id,embedded.id]);
  assert.deepEqual(p.posts,[]);
});
test('a standalone version does not disable tracking the same game inline',async()=>{
  const p=page(null,{standalone:true});
  p.load();
  p.hub.open(future.id);
  await p.advance();
  assert.deepEqual(p.posts.map(post=>post.action),['open','tick']);
});
test('a future iframe launched before registry load does not double count',async()=>{
  const p=page(future.id,{standalone:true,frame:{dataset:{src:'/games/'+future.id+'/level/'}}});
  p.load();
  await p.advance();
  assert.deepEqual(p.posts,[]);
});
test('an invalid game link creates no activity',async()=>{
  const p=page('not-a-real-game');
  p.load();
  await p.advance();
  assert.deepEqual(p.starts,[]);
  assert.deepEqual(p.posts,[]);
});
