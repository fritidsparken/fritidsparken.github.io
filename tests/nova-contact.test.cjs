'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const html=fs.readFileSync(path.join(__dirname,'../games/nova/index.html'),'utf8');
const templates=[...html.matchAll(/<template[^>]*>[\s\S]*?<script>([\s\S]*?)<\/script>\s*<\/template>/g)];
assert.ok(templates.length>=4,'Missing NOVA chapter templates');
const helper=html.slice(html.indexOf('function novaContacts('),html.indexOf('function novaLifeHud('));

// Run actual patrols and the fixed-step simulation, excluding WebGL and sound.
const spaceCode=html.slice(html.indexOf('function createNovaOrbit('),html.indexOf('</script>',html.indexOf('function createNovaOrbit(')));
const orbit=vm.runInNewContext(spaceCode+'\ncreateNovaOrbit()');
function simulate(source,orbit=null){
 const math='const '+source.slice(source.indexOf('PI=Math.PI'),source.indexOf('V=(')).trim().replace(/,$/,';');
 const physics=source.slice(source.indexOf('const itinerary'),source.indexOf('\n}',source.indexOf('function solve('))+2);
 const api=vm.runInNewContext(helper+'\n'+math+'\n'+physics+'\n({newPlayer,solve,moveLand,foes,buds,road,loot,bridges})',{orbit});
 const s=api.newPlayer(),dt=1/90,events=[];
 const first=api.foes.find(e=>e.p.i===1);
 const emit=k=>events.push({k,time:s.elapsed,energy:s.energy});
 function tick(input={}){
  api.moveLand(s.elapsed+dt);
  api.solve(s,{x:0,z:0,...input},dt,emit);
 }
 function place(e,gap=1.12){
  const p=e.p;
  Object.assign(s,{ground:p,x:p.x+e.x,y:p.y,z:p.z+e.z+gap});
 }
 return {...api,s,first,events,place,tick};
}

const chapters=templates.map(([template,source])=>[template.match(/<h1>([^<]+)<\/h1>/)[1],source]);
const engine=chapters.find(([name])=>name==='Molnöarnas hemlighet')[1];
chapters.push(['Stjärnhamnen',engine,orbit]);
for(const [chapter,source,variant] of chapters){
 const play=()=>simulate(source,variant);
 test(chapter+' – every patrol damages on first body contact',()=>{
  const {s,newPlayer,foes,place,tick,events}=play();
  for(const enemy of foes){
   Object.assign(s,newPlayer());
   place(enemy);
   events.length=0;
   tick();
   assert.equal(s.energy,2,'Patrol '+enemy.id);
   assert.equal(events.at(-1).k,'ouch');
  }
 });
 test(chapter+' – staying in contact removes three hearts and restores the checkpoint',()=>{
  const {s,first,events,place,tick,loot}=play();
  const p=first.p;
  place(first);
  loot[0].on=true;
  // Steer continuously into the real moving guard, including during knockback.
  for(let i=0;i<180&&!events.some(e=>e.k==='reset');i++){
   const x=p.x+first.x-s.x,z=p.z+first.z-s.z,len=Math.max(.01,Math.hypot(x,z));
   tick({x:x/len,z:z/len});
  }
  const hits=events.filter(e=>e.k==='ouch');
  assert.deepEqual(hits.map(e=>e.energy),[2,1,0]);
  assert.ok(hits[0].time<=1/90);
  for(let i=1;i<hits.length;i++){
   const interval=hits[i].time-hits[i-1].time;
   assert.ok(interval>=.59&&interval<=.65,'Unexpected contact cooldown '+interval);
  }
  assert.equal(events.at(-1).k,'reset');
  assert.equal(s.loc,p.i);
  assert.equal(s.checkpoint,p.i);
  assert.equal(s.ground,p);
  assert.equal(s.energy,3);
  assert.ok(s.inv>0);
  assert.equal(loot[0].on,true);
  assert.ok(!first.on);
  for(let i=0;i<220;i++)tick();
  assert.equal(s.energy,3,'Idle at checkpoint must be safe after protection expires');
 });
 test(chapter+' – side hits in both jump directions hurt once even beside two foes',()=>{
  for(const vy of [-3,3]){
   const {s,first,foes,place,tick,events}=play();
   place(first,.45);
   foes.push({...first});
   s.ground=null;s.y+=.9;s.vy=vy;s.leaps=1;
   tick();
   assert.equal(s.energy,2);
   assert.equal(events.filter(e=>e.k==='ouch').length,1);
   assert.ok(!first.on);
   for(let i=0;i<30;i++)tick();
   assert.equal(s.energy,2);
  }
 });
 test(chapter+' – stomps, spins and rescues remain safe',()=>{
  for(const action of ['stomp','foe','bud']){
   const {s,first,buds,place,tick,events}=play();
   const target=action==='bud'?buds[0]:first;
   place(target,.1);
   if(action==='bud')s.energy=1;
   if(action==='stomp'){s.y+=target.top+.06;s.ground=null;s.vy=-3}
   tick({attack:action==='foe'});
   assert.ok(events.some(e=>e.k===action),action);
   assert.equal(target.on,true);
   assert.equal(s.energy,3);
   if(action==='stomp')assert.ok(s.vy>0);
  }
 });
}

test('Stjärnhamnen – all transfers have a landing and moon jumps use low gravity',()=>{
 const {road,bridges,buds,s,tick}=simulate(engine,orbit);
 assert.equal(road.length,70);
 assert.equal(buds.length,5);
 assert.equal(road.at(-1).has('final'),true);
 assert.equal(bridges.filter(b=>b.trip==='jet').length,5);
 assert.equal(bridges.filter(b=>b.trip==='vine').length,3);
 for(const b of bridges){
  assert.equal(b.p.x,b.q.x);
  assert.equal(b.p.y,b.q.y);
  assert.ok(b.q.check);
 }
 for(const p of road)assert.ok(Number.isFinite(p.z));
 const p=road.find(p=>p.has('lunar'));
 Object.assign(s,{ground:p,x:p.x,y:p.y,z:p.z,loc:p.i});
 tick({jump:true});
 assert.ok(Math.abs(s.vy-(10.33-13/90))<.001);
 tick();
 assert.ok(Math.abs(s.vy-(10.33-26/90))<.001);
});
