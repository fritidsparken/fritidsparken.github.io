const {test} = require('node:test');
const {collect,inject} = require('../tools/activity-stats/build-registry.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname,'..');
const read = file => fs.readFileSync(path.join(root,file),'utf8');
const ranking = read('js/activity-ranking.js');
const hubSource = read('js/game-hub.js');
const edge = read('supabase/functions/activity-stats/index.ts');
const names = JSON.parse(ranking.match(/const names = (\{.*?\});/)[1]);
const aliases = JSON.parse(ranking.match(/const aliases = (\{.*?\});/)[1]);
const allowed = JSON.parse(edge.match(/const allowed=new Set\((\[.*?\])\);/)[1]);
const canonical = id => aliases[id] || id;
const registry=collect(root).games;
const slug = g => registry.find(entry=>entry.id===g.id)?.statsId || g.statsId || canonical(g.id);
const loadHub = () => {
  const window={};
  vm.runInNewContext(hubSource,{window,document:{querySelector:()=>null}});
  return window.FPGameHub;
};
const games=loadHub().games;
const flush=()=>new Promise(resolve=>setImmediate(resolve));

function element(tag) {
  return {tag,children:[],dataset:{},append(...nodes){this.children.push(...nodes)},
    replaceChildren(node){this.children=node.children},setAttribute(){},querySelector(){return this.list}};
}
function browser({pathname='/',category='Spel',christmas=false,embedded=false,optIn=true,external=false,rows=null,hub=loadHub(),gameRegistry=registry,holdOpen=false,failFirstOpen=false}={}) {
  let now=1000000, focused=true, uuid=0, release;
  const events={},docEvents={},posts=[],intervals=[];
  const location={pathname,origin:'https://fritidsparken.se'};
  const board=rows===null?null:element('section');
  if(board)board.list=element('ol');
  const document={body:{classList:{contains:key=>key==='christmas'&&christmas}},hidden:false,hasFocus:()=>focused,getElementById:()=>board,
    createElement:element,createDocumentFragment:()=>element('fragment'),
    addEventListener:(event,fn)=>docEvents[event]=fn};
  const window={FPGameHub:hub,FPActivityRegistry:gameRegistry};
  window.self=window;
  window.top=embedded?{}:window;
  window.parent=embedded?{location:{origin:external?'https://other.invalid':location.origin},FPGameHub:optIn?hub:{}}:window;
  const fakeFetch=(url,options)=>{
    if(!options.method) return Promise.resolve({ok:true,json:async()=>rows});
    const body=JSON.parse(options.body);posts.push(body);
    if(failFirstOpen&&body.action==='open'&&posts.length===1)return Promise.reject(new Error('offline'));
    if(holdOpen&&body.action==='open')return new Promise(resolve=>release=()=>resolve({ok:true}));
    return Promise.resolve({ok:true});
  };
  vm.runInNewContext(ranking,{window,location,document,URL,crypto:{randomUUID:()=>String(++uuid)},
    Date:{now:()=>now},fetch:fakeFetch,addEventListener:(e,fn)=>events[e]=fn,
    setInterval:(fn,delay)=>intervals.push({fn,delay}),category});
  return {window,posts,board,
    get actions(){return posts.map(p=>p.action)},
    get release(){return release},
    async step(ms){now+=ms;intervals.find(x=>x.delay===1000).fn();await flush()},
    async event(e){events[e]?.();await flush()},
    async visibility(hidden){document.hidden=hidden;docEvents.visibilitychange();await flush()},
    async focus(value){focused=value;events[value?'focus':'blur']?.();await flush()}};
}

test('every game has a unique canonical ID accepted by the Edge Function',()=>{
  assert.ok(games.length>0);
  assert.equal(new Set(games.map(slug)).size,games.length);
  for(const g of games) {
    assert.equal(registry.find(entry=>entry.statsId===slug(g)).title,g.title);
  }
  for(const id of Object.keys(names))assert.ok(allowed.includes(id),id);
  assert.equal(slug(games.find(g=>g.id==='skogsdrift')),'midnight-syndicate');
});
test('all standalone games and playable subpages load exactly one tracker',()=>{
  for(const g of games) {
    if(!g.url&&!g.statsPage)continue;
    const url=g.url||g.statsPage;
    const page=new URL(url,'https://fritidsparken.se/').pathname.slice(1);
    const index=page.endsWith('.html')?page:path.join(page,'index.html');
    assert.equal((inject(read(index),'test').match(/<script[^>]+src="[^"]*activity-ranking\.js[^"]*"[^>]*>/g)||[]).length,1,index);
  }
  for(const page of ['games/prince-of-persia/moon.html','games/prince-of-persia/cave.html','games/skatepark/parker.html','ansiktsloppan/index.html','index.html']){
    assert.equal((inject(read(page),'test').match(/<script[^>]+src="[^"]*activity-ranking\.js[^"]*"[^>]*>/g)||[]).length,1,page);
  }
  // Old URL redirects rather than counting a separate opening.
  assert.match(read('games/skogsdrift/index.html'),/location\.replace\('\/games\/midnight-syndicate\//);
  assert.doesNotMatch(read('games/skogsdrift/index.html'),/activity-ranking\.js/);
});
test('How to Draw keeps its historical activity and links directly to the school',async()=>{
  const id='rita-steg-for-steg';
  for(const pathname of ['/ritskolan/','/how-to-draw/','/how-to-draw/djur/']){
    const page=browser({pathname});
    await page.step(30000);
    assert.deepEqual(page.actions,['open','tick']);
    assert.ok(page.posts.every(post=>post.activity===id));
  }
  const home=browser({rows:[{activity_id:id,opens:2,seconds:50}]});
  await flush();
  const link=home.board.list.children[0].children[0];
  assert.equal(link.href,'/how-to-draw/');
  assert.match(link.title,/^How to Draw /);
});
test('direct pages send one open with the canonical ID, including all new games',async()=>{
  for(const g of games.filter(g=>g.url||g.statsPage)){
    const b=browser({pathname:new URL(g.url||g.statsPage,'https://fritidsparken.se/').pathname});
    await b.step(31000);
    await b.visibility(true);
    await b.step(45000);
    await b.visibility(false);
    await b.event('pagehide');
    assert.deepEqual(b.actions,['open','tick','pause','resume','stop'],g.id);
    assert.ok(b.posts.every(post=>post.activity===slug(g)),g.id);
    assert.equal(new Set(b.posts.map(post=>post.session)).size,1,g.id);
  }
  for(const sub of ['moon.html','cave.html']){
    const b=browser({pathname:'/games/prince-of-persia/'+sub});
    assert.equal(b.posts[0].activity,'prince-of-persia');
  }
});
test('tick, pause, resume, stop; no hidden-time ticks or extra opens',async()=>{
  const b=browser({pathname:'/games/fjallglod/'});
  await b.step(30000);
  await b.visibility(true);
  await b.step(300000);
  await b.visibility(false);
  await b.step(30000);
  await b.event('pagehide');
  assert.deepEqual(b.actions,['open','tick','pause','resume','tick','stop']);
  assert.equal(new Set(b.posts.map(p=>p.session)).size,1);
});
test('idle pauses and user input resumes without an extra open',async()=>{
  const b=browser({pathname:'/games/nova/'});
  await b.step(30000);await b.step(30000);await b.step(30000);await b.step(120000);
  await b.event('keydown');
  assert.deepEqual(b.actions,['open','tick','tick','pause','resume']);
});
test('lost focus and navigation back stop or pause; a bfcache return opens once',async()=>{
  const b=browser({pathname:'/games/pingis/'});
  await b.focus(false);await b.step(60000);await b.focus(true);
  await b.event('pagehide');await b.event('pageshow');
  assert.deepEqual(b.actions,['open','pause','resume','stop','open']);
  assert.notEqual(b.posts[0].session,b.posts.at(-1).session);
});
test('slow open cannot be overtaken by a tick or stop',async()=>{
  const b=browser({pathname:'/games/nova/',holdOpen:true});
  await b.step(30000);await b.event('pagehide');
  assert.deepEqual(b.actions,['open']);
  b.release();await flush();
  assert.deepEqual(b.actions,['open','tick','stop']);
});
test('an unconfirmed opening is retried using the same session and resyncs the clock',async()=>{
  const b=browser({pathname:'/games/nova/',failFirstOpen:true});
  await flush();await b.step(30000);await b.step(30000);
  assert.deepEqual(b.actions,['open','open','resume','tick']);
  assert.equal(new Set(b.posts.map(p=>p.session)).size,1);
});
test('only same-origin opted-in standalone iframe owns telemetry',async()=>{
  for(const options of [{embedded:true,optIn:false},{embedded:true,external:true},
    {embedded:true,hub:{tracksEmbeddedPages:true,activeStatsId:'minigolf'}}]){
    const b=browser({pathname:'/games/minigolf/',...options});
    await flush();assert.deepEqual(b.actions,[]);
  }
  const b=browser({pathname:'/games/minigolf/',embedded:true});
  await b.step(30000);assert.deepEqual(b.actions,['open','tick']);
});
test('all frame routes report once from their page, including a nested level',async()=>{
  for(const g of games.filter(game=>game.statsPage)){
    const pathname=new URL(g.statsPage,'https://fritidsparken.se/').pathname;
    const b=browser({pathname,embedded:true});
    await b.step(31000);
    await b.event('pagehide');
    assert.deepEqual(b.actions,['open','tick','stop'],g.id);
    assert.ok(b.posts.every(post=>post.activity===slug(g)),g.id);
  }
  const gameRegistry=[{id:'kart',statsId:'new-kart-history',title:'Kart',directory:'kart-world'}];
  const level=browser({pathname:'/games/kart-world/tracks/ice/',embedded:true,gameRegistry});
  await level.step(31000);
  assert.deepEqual(level.actions,['open','tick']);
  assert.ok(level.posts.every(post=>post.activity==='new-kart-history'));
});
test('inline games use canonical ID; changing/leaving closes exactly one visit',async()=>{
  const b=browser();
  b.window.fpStatsGame('four');await flush();
  b.window.fpStatsGame('flygpilot');await flush();
  b.window.fpStatsGame(null);await flush();
  assert.deepEqual(b.actions,['open','stop','open','stop']);
  assert.deepEqual(b.posts.map(p=>p.activity),['4-i-rad','4-i-rad','flygpilot','flygpilot']);
});
test('hub keeps standalone navigation, wrapper owns iframe telemetry and inline owns parent telemetry',()=>{
  const events=[];
  const stage={innerHTML:'',scrollIntoView(){}};
  const rootEl={querySelector:s=>s==='#gameStage'?stage:{}};
  const window={fpStatsGame:id=>events.push(id), location:{assign:url=>events.push(url)}};
  vm.runInNewContext(hubSource,{window,document:{querySelector:s=>s==='#catalog'?rootEl:null}});
  const hub=window.FPGameHub;assert.equal(hub.tracksEmbeddedPages,true);
  for(const g of hub.games.filter(g=>g.module))window[g.module]={gallery:()=>'',start(){},destroy(){}};
  hub.open('nova');assert.deepEqual(events.splice(0),['./games/nova/']);
  hub.open('minigolf');assert.deepEqual(events.splice(0),[]);
  hub.open('four');assert.deepEqual(events.splice(0),[null,'4-i-rad']);
  hub.open('skogsdrift');assert.deepEqual(events.splice(0),[null,'./games/midnight-syndicate/']);
});
test('leaderboard uses actual routes for every game, inline actions and activity categories',async()=>{
  for(const g of games){
    const b=browser({rows:[{activity_id:slug(g),opens:12,seconds:3661}]});
    await flush();
    const link=b.board.list.children[0].children[0];
    assert.match(link.title,/1 h 1 min.*12 öppningar/);
    if(g.url||g.statsPage){
      const url=new URL(g.url||g.statsPage,'https://fritidsparken.se/');
      assert.equal(link.href,url.pathname+url.search+url.hash,g.id);
      assert.equal(link.dataset.standardGame,undefined);
    }else{
      assert.equal(link.href,'/spel/?spel='+encodeURIComponent(g.id));
      assert.equal(link.dataset.standardGame,undefined);
    }
    assert.equal(link.children[0].children[0].src,'/assets/'+g.image);
  }
  for(const [id,url] of [['mala-online','/farglagga/'],['parlmonster','/parlmonster/'],['ansiktsloppan','/ansiktsloppan/']]){
    const b=browser({rows:[{activity_id:id,opens:2,seconds:50}]});await flush();
    const link=b.board.list.children[0].children[0];
    assert.equal(link.href,url);
  }
});
test('leaderboard sorts by opens then seconds, filters invalid rows, shows five',async()=>{
  const ids=['nova','fjallglod','pingis','bingo','hemlyckan','min-matbutik'];
  const b=browser({rows:[{activity_id:'unknown',opens:1000,seconds:1},
    {activity_id:'hogtryckstvatten',opens:'invalid',seconds:2},
    ...ids.map((activity_id,i)=>({activity_id,opens:i===0?10:9,seconds:i*60}))]});
  await flush();assert.equal(b.board.list.children.length,5);
  assert.equal(b.board.list.children[0].children[0].href,'/games/nova/');
  assert.equal(b.board.list.children[1].children[0].href,'/games/min-matbutik/');
});
test('Edge Function accepts every registered ID + all lifecycle actions, rejects unknown/malformed input',async()=>{
  let handler;const calls=[];
  vm.runInNewContext(edge,{Deno:{serve:fn=>handler=fn,env:{get:k=>k==='SUPABASE_URL'?'https://db.invalid':'mock-secret'}},
    Response,TextEncoder,AbortSignal,fetch:async(url,options)=>{if(url.endsWith('/activity-games.json'))return new Response(JSON.stringify({version:1,activities:registry.map(g=>g.statsId)}));calls.push({url,body:JSON.parse(options.body)});return new Response('null')}});
  const session='a3821efd-481f-44db-a67b-0b59b95badef';
  const req=(data)=>new Request('https://edge.invalid',{method:'POST',body:JSON.stringify(data)});
  for(const activity of new Set([...allowed,...registry.map(g=>g.statsId)])){
    const r=await handler(req({activity,session,action:'open'}));
    assert.equal(r.status,200,activity);
    assert.equal(calls.at(-1).body.p_activity,activity);
  }
  for(const action of ['tick','pause','resume','stop']){
    assert.equal((await handler(req({activity:'nova',session,action}))).status,200);
    assert.equal(calls.at(-1).body.p_action,action);
  }
  for(const data of [{activity:'unknown',session,action:'open'},{activity:'nova',session:'-'.repeat(36),action:'open'},{activity:'nova',session,action:'bad'},{activity:'nova',session,action:'open',extra:'x'.repeat(1100)}]){
    const before=calls.length;assert.equal((await handler(req(data))).status,400);assert.equal(calls.length,before);
  }
  assert.equal((await handler(new Request('https://edge.invalid',{method:'OPTIONS'}))).status,204);
  assert.equal((await handler(new Request('https://edge.invalid'))).status,200);
  assert.match(calls.at(-1).url,/fp_activity_leaderboard$/);
});

test('future game registry automatically supports an unseen URL, title, leaderboard link and inline game',async()=>{
  const gameRegistry=[
    {id:'future-card',statsId:'future-world',directory:'future-world',title:'Framtidsvärlden',url:'/games/future-world/'},
    {id:'future-inline',statsId:'future-inline',title:'Framtidspussel'}
  ];
  const b=browser({pathname:'/games/future-world/',gameRegistry});
  await b.step(30000);
  assert.deepEqual(b.actions,['open','tick']);
  assert.equal(b.posts[0].activity,'future-world');
  const inline=browser({gameRegistry,rows:[{activity_id:'future-inline',opens:12,seconds:80},{activity_id:'future-world',opens:6,seconds:30}]});
  inline.window.fpStatsGame('future-inline');await flush();
  assert.equal(inline.posts[0].activity,'future-inline');
  const links=inline.board.list.children.map(el=>el.children[0]);
  assert.equal(links[0].href,'/spel/?spel=future-inline');
  assert.match(links[0].title,/Framtidspussel/);
  assert.equal(links[1].href,'/games/future-world/');
  assert.match(links[1].title,/Framtidsvärlden/);
});

test('Julpyssel only counts an opening if the Christmas theme is active', async()=>{
  for(const christmas of [false,true]){
    const b=browser({pathname:'/julpyssel/',category:'Julpyssel',christmas});
    await b.step(1000);
    assert.deepEqual(b.actions,christmas?['open']:[]);
    if(christmas)assert.equal(b.posts[0].activity,'julpyssel');
  }
});
