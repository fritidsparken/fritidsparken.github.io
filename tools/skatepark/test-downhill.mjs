// Run with node tools/skatepark/test-downhill.mjs. Does not require a browser or a package.json.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const source=await readFile(new URL('../../games/skatepark/sf/course.js',import.meta.url));
for(const city of ['sf','manhattan']){
 globalThis.location={search:'?bana='+city};
 const {STEP,END,makeRun,tick,ramps,traffic,height,ground,clamp,vehicle,rng,nyc,ROLLOUT,FINISH,tricks,parkStart}=await import('data:text/javascript;base64,'+source.toString('base64')+'#'+city);
 assert.equal(nyc,city==='manhattan');
 assert.equal(END,nyc?1920:1680);
 assert(traffic.every(o=>o.s<parkStart||o.type==='bench'));
 function check(p){
  assert.equal(p.done,true);
  assert(!p.air&&p.s>FINISH+3&&p.s<FINISH+48&&p.v<1);
  assert(p.clock>=p.finishTime+ROLLOUT);
  assert.equal(Object.values(p.ledger).reduce((s,r)=>s+r.points,0),p.points);
  const old=JSON.stringify(p);tick(p,{jump:2},STEP);assert.equal(JSON.stringify(p),old)
 }
for(const [a,b,id] of [[6,0,5],[7,0,6],[2,2,7],[4,4,8],[4,2,9],[6,4,10],[6,2,11],[6,6,12],[2,3,13],[3,4,14],[7,2,15]]){
 const p=makeRun();Object.assign(p,{s:102,y:height(102),v:18});
 tick(p,{jump:a},STEP);
 while(!p.air&&p.s<110)tick(p,{},STEP);
 assert(p.air);for(let n=0;n<12;n++)tick(p,{},STEP);
 tick(p,{jump:b},STEP);
 assert.equal(p.air.trick,id);
 while(p.air)tick(p,{},STEP);
 assert(p.ledger[tricks[id][0]]);
}
for(const jump of [false,true]){
 const p=makeRun();Object.assign(p,{s:FINISH-3,y:height(FINISH-3),v:19});let events=[];
 while(!p.done){tick(p,{jump:jump&&p.clock===0?6:0},STEP,e=>events.push(e));assert(p.clock<6)}
 assert(p.finishTime>0&&p.finishTime<.2);
 assert(p.clock>=p.finishTime+ROLLOUT);
 assert.equal(events.at(-1),'finish');assert(events.includes('line'));
 if(jump){assert(events.indexOf('line')<events.indexOf('land'));assert(p.ledger.Backflip)}
 assert.equal(Object.values(p.ledger).reduce((s,r)=>s+r.points,0),p.points);
 assert(p.v<1&&p.s<FINISH+48&&!p.air);
}
 for(const assist of [true,false])for(const go of [false,true]){
   const p=makeRun(assist),events=[];
   while(!p.done){
     const r=ramps.find(r=>r.big&&r.s>p.s-16&&r.s<p.s+43);
     const target=r?.x||0;
     tick(p,{go,axis:clamp(.65*(target-p.x)-.12*p.vx,-1,1)},STEP,(e,n)=>{if(e==='line'||e==='finish')events.push(e)});
     assert(p.clock<180);
   }
   assert.deepEqual(events,['line','finish']);assert.equal(p.crashes,0);
   if(nyc)assert(p.taxis>=9&&p.buses===4&&p.benches>=8&&p.trams===0);
   else assert.equal(p.trams,7);
   check(p);
   console.log(city,{assist,go,taxis:p.taxis,buses:p.buses,benches:p.benches,grinds:p.grinds,points:p.points,seconds:p.finishTime.toFixed(2),crashes:p.crashes});
 }
 for(let n=0;n<12;n++){
   const rand=rng(131+n),p=makeRun(n%2===0);
   let keys;
   for(let j=0;!p.done;j++){
     if(j%79===0)keys={axis:rand()*2-1,go:rand()<.4,brake:rand()<.16};
     tick(p,{...keys,jump:rand()<.027?1+Math.floor(rand()*7):0},STEP);
     assert.ok(Number.isFinite(p.y)&&p.y>=ground(p.s,p.x)-.035);
     assert.ok(p.clock<240);
   }
   check(p)
 }
 console.log(city,'passed 11 new tricks, crossing in air/on ground, score totals and 12 varied runs');
}
