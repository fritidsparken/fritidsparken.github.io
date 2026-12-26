// Run with node tools/skatepark/test-downhill.mjs. Does not require a browser or a package.json.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const source=await readFile(new URL('../../games/skatepark/sf/course.js',import.meta.url));
for(const city of ['sf','manhattan','stockholm']){
 globalThis.location={search:'?bana='+city};
 const {STEP,END,makeRun,tick,ramps,traffic,height,ground,clamp,vehicle,rng,nyc,ROLLOUT,FINISH,tricks,parkStart,sthlm,center,names,COUNT,goals,pedestrian}=await import('data:text/javascript;base64,'+source.toString('base64')+'#'+city);
 assert.equal(nyc,city==='manhattan');
 assert.equal(sthlm,city==='stockholm');
 assert.equal(END,sthlm?2640:nyc?1920:1680);
 assert(traffic.every(o=>o.s<parkStart||o.type==='bench'));
 if(sthlm){
  assert.equal(names.length,COUNT);
  assert.deepEqual(names.filter((x,i)=>[0,2,7,11,15,17,20,21].includes(i)),['Odenplan','Sveavägen','Kungsträdgården','Sturegatan','Strandvägen','Djurgårdsbron','Gröna Lund','Skansen']);
  assert.equal(traffic.filter(o=>o.along).length,3);
  assert(traffic.every(o=>o.type==='bench'||!pedestrian(Math.floor(o.s/120))||o.cross&&o.s%120===0));
  for(let i=0;i<END;i++)assert(Math.abs(center(i+1)-center(i))<.8);
 }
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
   if(sthlm){
     assert.equal(p.trams,6);assert.equal(p.buses,4);assert(p.benches>=3);
     assert(goals(p)[0]&&goals(p)[1]);
   }else if(nyc)assert(p.taxis>=9&&p.buses===4&&p.benches>=8&&p.trams===0);
   else assert.equal(p.trams,7);
   check(p);
   console.log(city,{assist,go,trams:p.trams,taxis:p.taxis,buses:p.buses,benches:p.benches,grinds:p.grinds,points:p.points,seconds:p.finishTime.toFixed(2),crashes:p.crashes});
 }
 if(sthlm){
   for(const ramp of ramps.filter(r=>r.roof)){
     const start=ramp.s-ramp.len-4;
     const p=makeRun(false);Object.assign(p,{s:start,x:ramp.x,y:ground(start,ramp.x),v:18});
     while(p.s<ramp.s+30)tick(p,{},STEP);
     assert.equal(p.roofs,1);assert.equal(p.crashes,0);assert(!p.air);
   }
   for(const o of traffic.filter(o=>o.along)){
     for(const speed of [{go:true},{brake:true},{}]){
       const s=o.s-38,p=makeRun(false);
       Object.assign(p,{s,x:o.x,y:ground(s,o.x),v:18});
       let bottom=Infinity;
       while(p.s<o.s+12){
         tick(p,speed,STEP);
         if(Math.abs(vehicle(o,p).s-p.s)<5.14)bottom=Math.min(bottom,p.y-height(p.s)-o.h);
       }
       assert(bottom>.4);assert.equal(p.crashes,0);assert.equal(p.trams,1);
     }
   }
   console.log('Stockholm roof drops and clearance over all oncoming trams passed at three speeds.');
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
