'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const html=fs.readFileSync(path.join(__dirname,'../games/nova/index.html'),'utf8');
function section(source,from,to){
 const start=source.indexOf(from),end=source.indexOf(to,start+from.length);
 assert.ok(start>=0&&end>start,'Missing NOVA code for '+from);
 return source.slice(start,end);
}
const shared=section(html,'function novaContacts(','function novaLifeHud(');
const orbit=vm.runInNewContext(section(html,'function createNovaOrbit(','</script>')+'\ncreateNovaOrbit()');
const chapters=[...html.matchAll(/<template[^>]*>([\s\S]*?)<script>([\s\S]*?)<\/script>\s*<\/template>/g)]
 .map(([,markup,source])=>[markup.match(/<h1>([^<]+)<\/h1>/)[1],source]);
chapters.push(['Stjärnhamnen',chapters.find(([,source])=>source.includes('orbit.itinerary'))[1],orbit]);
assert.equal(chapters.length,5);

// Run the actual fixed-step physics, crate colliders and save format without WebGL.
function play(source,orbit=null){
 let saved;
 const math='const '+section(source,'PI=Math.PI','V=(').trim().replace(/,$/,';');
 const physics=source.slice(source.indexOf('const itinerary'),source.indexOf('\n}',source.indexOf('function solve('))+2);
 const save=section(source,'const sets=','function quality(');
 const restore=section(source,'function applyData(','function home(');
 const code=[shared,math,physics,save,restore,
   'let player=newPlayer(),canSave; ({get s(){return player},boxes,foes,moveLand,solve,save,applyData})'
 ].join('\n');
 const game=vm.runInNewContext(code,{orbit,state:'play',trail:null,sparks:[],rings:[],
   write(key,data){saved=JSON.parse(JSON.stringify(data));return true}
 });
 const events=[];
 function tick(input={}){
  const s=game.s;
  game.moveLand(s.elapsed+1/90);
  game.solve(s,{x:0,z:0,...input},1/90,k=>events.push(k));
 }
 function place(e,gap){
  const p=e.p;
  Object.assign(game.s,{ground:p,loc:p.i,x:p.x+e.x,y:p.y,z:p.z+e.z+gap,vx:0,vy:0,vz:0});
 }
 const foe=game.foes.find(e=>e.p.i===1);
 return {game,tick,place,events,box:game.boxes[0],foe,snapshot(){game.save();return saved}};
}

for(const [chapter,source,variant] of chapters){
 const start=()=>play(source,variant);
 test(chapter+' – jumping onto a crate gives one charge, a bounce and a new jump',()=>{
  const {game:{s},box,place,tick,events}=start();
  place(box,1.55);
  s.energy=1;
  tick({jump:true});
  for(let i=0;i<100&&!box.on;i++){
   // Move onto the lid during the ascent and wait for the downward crossing.
   const dz=box.p.z+box.z-s.z,vy=s.vy;
   tick({z:Math.max(-1,Math.min(1,dz*2))});
   if(box.on)assert.ok(vy<0,'Only a downward crossing opens the lid');
  }
  assert.ok(box.on);
  assert.equal(s.energy,3);
  assert.equal(s.shield,1);
  assert.ok(s.vy>0&&!s.ground);
  tick({jump:true});
  assert.ok(events.includes('double'));
  for(let i=0;i<100;i++)tick();
  assert.equal(events.filter(k=>k==='box').length,1);
  assert.equal(s.shield,1);
 });

 test(chapter+' – closed crates block walking and side jumps until spun open',()=>{
  const {game:{s},box,place,tick,events}=start();
  const z=box.p.z+box.z;
  place(box,1.5);
  for(let i=0;i<40;i++)tick({z:-1});
  assert.ok(s.z>z+.7);
  for(const vy of [-3,3]){
   place(box,.85);
   Object.assign(s,{ground:null,y:box.p.y+.66,vy,vz:-4,leaps:1});
   tick({z:-1});
   assert.ok(s.z>z+.7);
  }
  assert.ok(!box.on);
  assert.equal(s.shield,0);
  place(box,1.15);
  s.energy=2;
  tick({attack:true});
  assert.ok(box.on);
  assert.equal(s.energy,3);
  assert.equal(s.shield,1);
  for(let i=0;i<29;i++)tick({z:-1});
  assert.ok(s.z<z,'Opened crate still blocks movement');
  assert.equal(events.filter(k=>k==='box').length,1);
 });

 test(chapter+' – one charge defeats a guard, the next unshielded hit costs a heart',()=>{
  const {game:{s,foes},place,box,foe,tick,events}=start();
  place(box,1.15);
  tick({attack:true});
  for(let i=0;i<60;i++)tick();
  assert.equal(s.shield,1);
  place(foe,1.1);
  tick();
  assert.ok(foe.on&&s.inv>0);
  assert.equal(s.shield,0);
  assert.equal(s.energy,3);
  assert.equal(events.filter(k=>k==='shield').length,1);
  const next=foes.find(e=>e.p!==foe.p&&!e.on);
  for(let i=0;i<65;i++)tick();
  place(next,1.1);
  tick();
  assert.equal(s.energy,2);
  assert.ok(!next.on);
  assert.equal(events.filter(k=>k==='ouch').length,1);
 });

 test(chapter+' – overlapping guards only consume one charge during protection',()=>{
  const {game:{s,foes},place,foe,tick,events}=start();
  const other={...foe};
  foes.push(other);
  s.shield=3;
  place(foe,1.1);
  tick();
  for(let i=0;i<35;i++){
   place(other,1.1);
   tick();
  }
  assert.equal(s.shield,2);
  assert.equal(s.energy,3);
  assert.equal(events.filter(k=>k==='shield').length,1);
  assert.ok(!other.on);
 });

 test(chapter+' – stomping or spinning a guard preserves every charge',()=>{
  for(const action of ['stomp','foe']){
   const {game:{s},place,foe,tick,events}=start();
   s.shield=2;
   place(foe,.1);
   if(action==='stomp')Object.assign(s,{ground:null,y:s.y+foe.top+.06,vy:-3});
   tick({attack:action==='foe'});
   assert.ok(foe.on&&events.includes(action));
   assert.ok(!events.includes('shield'));
   assert.equal(s.shield,2);
   assert.equal(s.energy,3);
  }
 });

 test(chapter+' – charges cap at three and survive checkpoint recovery and reload',()=>{
  const {game,place,tick,snapshot}=start();
  assert.ok(game.boxes.length>=4);
  for(const [i,box] of game.boxes.slice(0,4).entries()){
   place(box,1.15);
   game.s.spin=game.s.cool=0;
   tick({attack:true});
   assert.ok(box.on);
   assert.equal(game.s.shield,Math.min(3,i+1));
  }
  game.s.fall=.01;
  tick();
  assert.equal(game.s.shield,3);
  const data=snapshot();
  game.applyData(null);
  assert.equal(game.s.shield,0);
  game.applyData(data);
  assert.equal(game.s.shield,3);
  assert.ok(game.boxes[0].on);
  delete data.shield;
  game.applyData(data);
  assert.equal(game.s.shield,0,'Old saves have no charges');
 });
}
