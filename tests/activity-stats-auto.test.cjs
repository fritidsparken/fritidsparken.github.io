const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const {collect,inject,build}=require('../tools/activity-stats/build-registry.cjs');
require('./activity-game-entry.cjs');
const source=fs.readFileSync(path.join(__dirname,'../supabase/functions/activity-stats/index.ts'),'utf8');
test('new standalone, inline and unlisted games are discovered and instrumented at build time',()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'fp-stats-'));
  const put=(file,text)=>{const target=path.join(root,file);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,text)};
  const read=file=>fs.readFileSync(path.join(root,file),'utf8');
  try{
    put('js/game-hub.js',"window.FPGameHub={games:[{id:'brand-new-card',title:'Nytt spel',url:'./games/brand-new/'},{id:'inline-new',title:'Nytt pussel',module:'NewModule'}]};");
    put('js/activity-ranking.js','// tracking');
    put('js/visitor-time.js','// site time');
    put('js/rekord.js','// names');
    put('ritskolan/index.html','<html><body></body></html>');
    put('index.html','<html><head></head><body></body></html>');
    put('games/brand-new/index.html','<html><head><title>Nytt spel</title><script defer src="/js/rekord.js?v=old"></script></head><body>game</body></html>');
    put('games/brand-new/level2.html','<html><body>level</body></html>');
    put('games/brand-new/worlds/ice/index.html','<html><body>nested level</body></html>');
    put('games/brand-new/assets/demo.html','<html>asset</html>');
    put('games/brand-new/qa/index.html','<html>test</html>');
    put('games/brand-new/credits.html','<html><body>credits</body></html>');
    put('games/unlisted/index.html','<html><head><title>Framtidsvärld | Fritidsparken</title></head></html>');
    put('games/old-alias/index.html',"<html><link rel=\"canonical\" href=\"https://fritidsparken.se/games/brand-new/\"><script>location.replace('/games/brand-new/')</script></html>");
    const result=build(root);
    assert.deepEqual(JSON.parse(read('activity-games.json')).activities,['brand-new','inline-new','unlisted']);
    const registry={};
    vm.runInNewContext(read('js/activity-game-registry.js'),{window:registry});
    assert.equal(registry.FPActivityRegistry.find(g=>g.statsId==='brand-new').id,'brand-new-card');
    assert.equal(registry.FPActivityRegistry.find(g=>g.statsId==='unlisted').title,'Framtidsvärld');
    for(const file of ['index.html','ritskolan/index.html','games/brand-new/index.html','games/brand-new/level2.html','games/brand-new/worlds/ice/index.html','games/unlisted/index.html']){
      const html=read(file);
      assert.equal((html.match(/activity-game-registry\.js\?/g)||[]).length,1);
      assert.equal((html.match(/activity-ranking\.js\?/g)||[]).length,1);
      assert.equal((html.match(/visitor-time\.js\?/g)||[]).length,1);
      assert.ok(html.indexOf('activity-game-registry.js')<html.indexOf('activity-ranking.js'));
      assert.equal(inject(html,result.version),html);
    }
    for(const file of ['games/brand-new/credits.html','games/brand-new/assets/demo.html','games/brand-new/qa/index.html','games/old-alias/index.html'])assert.doesNotMatch(read(file),/activity-ranking|visitor-time/);
    const snapshot=read('games/brand-new/index.html');
    assert.match(snapshot,/rekord\.js\?v=[a-f0-9]{16}"/);
    build(root);assert.equal(read('games/brand-new/index.html'),snapshot);
    put('js/rekord.js','// changed names');
    build(root);assert.notEqual(read('games/brand-new/index.html'),snapshot);
    put('js/game-hub.js',"window.FPGameHub={games:[{id:'brand-new-card',title:'Nytt spel',url:'./games/brand-new/worlds/ice/'},{id:'inline-new',statsId:'inline-history',title:'Pussel',module:'NewModule'}]};");
    put('games/inline-new/index.html','<html><body>also playable directly</body></html>');
    const updated=build(root).games;
    assert.equal(updated.find(g=>g.statsId==='brand-new').url,'/games/brand-new/worlds/ice/');
    assert.equal(updated.find(g=>g.directory==='inline-new').statsId,'inline-history');
    assert.equal(updated.length,3);
    put('js/game-hub.js',"window.FPGameHub={games:[{id:'racing',title:'Bil',url:'./games/brand-new/'},{id:'brand-new',statsId:'bike-two',title:'Cykel'}]};");
    assert.throws(()=>collect(root),/Conflicting game statistics ID: brand-new/);
  }finally{fs.rmSync(root,{recursive:true,force:true})}
});
test('existing tracker tags are refreshed/deduplicated without rewriting playable HTML',()=>{
  const raw='<html><head><script defer src="/js/activity-ranking.js?v=old"></script></head><body><canvas id="game"></canvas><script src="../../js/activity-ranking.js?v=other"></script></body></html>';
  const changed=inject(raw,'revision');
  assert.equal((changed.match(/activity-ranking\.js\?/g)||[]).length,1);
  assert.equal((changed.match(/activity-game-registry\.js\?/g)||[]).length,1);
  assert.match(changed,/<canvas id="game"><\/canvas>/);
  assert.equal(inject(changed,'revision'),changed);
});
function edge({manifest={version:1,activities:['future-world']},fail=false}={}){
  let handler;const writes=[],reads=[];
  vm.runInNewContext(source,{Deno:{serve:fn=>handler=fn,env:{get:k=>k==='SUPABASE_URL'?'https://db.invalid':'mock-secret'}},
    Response,TextEncoder,AbortSignal,fetch:async(url,options)=>{
      if(url==='https://fritidsparken.se/activity-games.json'){
        reads.push(url);if(fail)throw Error('offline');return new Response(JSON.stringify(manifest));
      }
      writes.push(JSON.parse(options.body));return new Response('null');
    }});
  const post=activity=>handler(new Request('https://edge.invalid',{method:'POST',body:JSON.stringify({activity,session:'a3821efd-481f-44db-a67b-0b59b95badef',action:'open'})}));
  return {post,writes,reads};
}
test('Edge Function accepts a future published ID without redeploy and rejects unlisted or malformed IDs',async()=>{
  const e=edge();
  assert.equal((await e.post('future-world')).status,200);
  assert.equal(e.writes.at(-1).p_activity,'future-world');
  assert.equal((await e.post('arbitrary-unpublished')).status,400);
  assert.equal((await e.post('../invalid')).status,400);
  assert.equal(e.reads.length,1);
  assert.equal(e.writes.length,1);
});
test('manifest failure and invalid manifests fail closed while known games keep working',async()=>{
  for(const opts of [{fail:true},{manifest:{version:2,activities:['future-world']}},{manifest:{version:1,activities:['future-world','../invalid']}}]){
    const e=edge(opts);
    assert.equal((await e.post('future-world')).status,400);
    assert.equal((await e.post('nova')).status,200);
    assert.deepEqual(e.writes.map(w=>w.p_activity),['nova']);
  }
});

test('all Pages entries keep one current visitor timer, including legacy and duplicate tags',()=>{
  const root=path.join(__dirname,'..');
  const pages=collect(root).pages;
  const legacy='<script src="./js/visitor-time.js?v=old"></script><script src="/other.js"></script><script defer src="../../js/visitor-time.js"></script>';
  const cases=pages.map(file=>[file,fs.readFileSync(path.join(root,file),'utf8')]);
  cases.push(['legacy',legacy]);
  for(const [file,source] of cases){
    const html=inject(source,'clock2');
    assert.equal((html.match(/<script\b[^>]*\ssrc=["'][^"']*visitor-time\.js[^"']*["']/gi)||[]).length,1,file);
    assert.ok(html.includes('/js/visitor-time.js?v=clock2'),file);
    assert.equal(inject(html,'clock2'),html,file);
    if(file==='legacy')assert.ok(html.startsWith('<script src="/js/visitor-time.js?v=clock2"></script><script src="/other.js">'));
  }
});

const timerSource=fs.readFileSync(path.join(__dirname,'../js/visitor-time.js'),'utf8');
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function gameTimer({frame=false,hidden=false,storage=new Map(),initial=1000000,pathname='/games/fjallglod/'}={}){
  const requests=[],listeners={},timers=new Map();
  let time=initial,seq=0;
  const window={};
  window.self=window;window.top=frame?{}:window;
  const addEventListener=(key,fn)=>{(listeners[key]??=[]).push(fn)};
  const document={hidden,addEventListener,querySelector:()=>null,getElementById:()=>null};
  const store={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
  const context=vm.createContext({window,location:{pathname},document,navigator:{},AbortSignal,addEventListener,
    crypto:{randomUUID:()=>String(initial)},localStorage:store,sessionStorage:store,Date:{now:()=>time},
    setTimeout:(fn,delay)=>{timers.set(++seq,{fn,at:time+delay});return seq},
    clearTimeout:id=>timers.delete(id),
    fetch:async(url,options)=>{
      requests.push([url.split('/').pop(),JSON.parse(options.body).p_session,time]);
      return {ok:true,json:async()=>120};
    }});
  const load=()=>vm.runInContext(timerSource,context);
  load();
  return {requests,timers,load,document,
    async fire(event){for(const f of listeners[event]||[])f();await settle()},
    async advance(ms){
      const end=time+ms;
      await settle();
      for(const [id,t] of timers){
        if(t.at>end)break;
        time=t.at;timers.delete(id);t.fn();await settle();
      }
      time=end;
    }};
}
test('visible games tick once per period; hidden pages, duplicate tags and embedded games do not double count',async()=>{
  for(const game of ['fjallglod','billiards','hemlyckan','midnight-syndicate']){
    const t=gameTimer({pathname:'/games/'+game+'/'});
    t.load();await t.fire('pageshow');await t.advance(30000);
    assert.deepEqual(t.requests.map(r=>r[0]),['fp_tick','fp_tick'],game);
    t.document.hidden=true;await t.fire('visibilitychange');await t.advance(60000);
    assert.equal(t.requests.length,2);
    t.document.hidden=false;await t.fire('visibilitychange');await t.fire('pageshow');
    assert.equal(t.requests.length,3);
    await t.fire('pagehide');assert.equal(t.timers.size,0);
  }
  for(const options of [{frame:true},{hidden:true}]){
    const t=gameTimer(options);await t.advance(60000);
    assert.equal(t.requests.length,0);assert.equal(t.timers.size,0);
  }
});
test('navigating after 20 seconds preserves the same tab clock and session',async()=>{
  const storage=new Map();
  const first=gameTimer({storage});await first.advance(20000);await first.fire('pagehide');
  const next=gameTimer({initial:1020000,storage,pathname:'/games/hemlyckan/'});
  await next.advance(9999);assert.equal(next.requests.length,0);
  await next.advance(1);assert.deepEqual(next.requests,[['fp_tick',first.requests[0][1],1030000]]);
});
