const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const {collect,inject,build}=require('../tools/activity-stats/build-registry.cjs');
const source=fs.readFileSync(path.join(__dirname,'../supabase/functions/activity-stats/index.ts'),'utf8');
test('new standalone, inline and unlisted games are discovered and instrumented at build time',()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'fp-stats-'));
  const put=(file,text)=>{const target=path.join(root,file);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,text)};
  const read=file=>fs.readFileSync(path.join(root,file),'utf8');
  try{
    put('js/game-hub.js',"window.FPGameHub={games:[{id:'brand-new-card',title:'Nytt spel',url:'./games/brand-new/'},{id:'inline-new',title:'Nytt pussel',module:'NewModule'}]};");
    put('js/activity-ranking.js','// tracking');
    put('index.html','<html><head></head><body></body></html>');
    put('games/brand-new/index.html','<html><head><title>Nytt spel</title></head><body>game</body></html>');
    put('games/brand-new/level2.html','<html><body>level</body></html>');
    put('games/brand-new/credits.html','<html><body>credits</body></html>');
    put('games/unlisted/index.html','<html><head><title>Framtidsvärld | Fritidsparken</title></head></html>');
    put('games/old-alias/index.html',"<html><link rel=\"canonical\" href=\"https://fritidsparken.se/games/brand-new/\"><script>location.replace('/games/brand-new/')</script></html>");
    const result=build(root);
    assert.deepEqual(JSON.parse(read('activity-games.json')).activities,['brand-new','inline-new','unlisted']);
    const registry={};
    vm.runInNewContext(read('js/activity-game-registry.js'),{window:registry});
    assert.equal(registry.FPActivityRegistry.find(g=>g.statsId==='brand-new').id,'brand-new-card');
    assert.equal(registry.FPActivityRegistry.find(g=>g.statsId==='unlisted').title,'Framtidsvärld');
    for(const file of ['index.html','games/brand-new/index.html','games/brand-new/level2.html','games/unlisted/index.html']){
      const html=read(file);
      assert.equal((html.match(/activity-game-registry\.js\?/g)||[]).length,1);
      assert.equal((html.match(/activity-ranking\.js\?/g)||[]).length,1);
      assert.ok(html.indexOf('activity-game-registry.js')<html.indexOf('activity-ranking.js'));
      assert.equal(inject(html,result.version),html);
    }
    for(const file of ['games/brand-new/credits.html','games/old-alias/index.html'])assert.doesNotMatch(read(file),/activity-ranking/);
    const snapshot=read('games/brand-new/index.html');
    build(root);assert.equal(read('games/brand-new/index.html'),snapshot);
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
