// Run from the repository root with node tools/skatepark/test-sf.mjs
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../../games/skatepark/sf/course.js',import.meta.url));
const {STEP,END,EDGE,makeRun,tick,ramps,traffic,height,ground,clamp,vehicle,rng}=await import('data:text/javascript;base64,'+source.toString('base64'));

function step(p,keys){
 const before=p.s;
 tick(p,keys,STEP);
 assert.ok([p.x,p.s,p.y,p.v,p.vx,p.points].every(Number.isFinite));
 assert.ok(p.s>before && p.clock<240);
 assert.ok(Math.abs(p.x)<=EDGE+.001);
 assert.ok(p.y>=ground(p.s,p.x)-.032);
 assert.ok(p.special>=0 && p.special<=1);
 assert.ok(+!!p.air + +!!p.rail + +!!p.wall<=1);
}
for(const assist of [true,false])for(const go of [false,true]){
 const p=makeRun(assist);
 const clearance=new Map();
 while(!p.done){
   const r=ramps.find(r=>r.big&&r.s>p.s-16&&r.s<p.s+43);
   const target=r?.x||0;
   step(p,{go,axis:clamp(.65*(target-p.x)-.12*p.vx,-1,1)});
   for(const o of traffic){
     if(o.type!=='tram'||Math.abs(o.s-p.s)>1.29)continue;
     assert.ok(Math.abs(p.x-vehicle(o,p).x)<5.15);
     const margin=p.y-height(o.s)-o.h;
     clearance.set(o,Math.min(margin,clearance.get(o)??Infinity))
   }
 }
 assert.equal(p.trams,7);
 assert.equal(p.crashes,0);
 assert.equal(clearance.size,7);
 assert.ok(Math.min(...clearance.values())>1);
 assert.ok(p.grinds>=2 && p.cars>=7 && p.s>=END+14 && !p.air);
 console.log({assist,go,trams:p.trams,cars:p.cars,grinds:p.grinds,points:p.points,seconds:p.clock.toFixed(2),minClearance:Math.min(...clearance.values()).toFixed(2)});
}
for(const [s,x] of [[351,-9],[471,9]]){
 const p=makeRun();Object.assign(p,{s,x,y:ground(s,x),v:18});
 while(p.s<s+110)step(p,{});
 assert.equal(p.roofs,1);assert.equal(p.air,null);
 // Steering all the way to either outer curb must also lead onto the roof.
 const side=Math.sign(x),edgeRun=makeRun(false);
 Object.assign(edgeRun,{s:s+11,x:0,y:ground(s+11,0),v:18});
 while(edgeRun.s<s+60)step(edgeRun,{axis:side});
 assert.ok(edgeRun.ramp?.roof && edgeRun.y-height(edgeRun.s)>2.8);
 while(edgeRun.s<s+110)step(edgeRun,{});
 assert.equal(edgeRun.roofs,1);assert.equal(edgeRun.crashes,0);
 const late=makeRun(false);
 Object.assign(late,{s:s+48,x:side*6,y:ground(s+48,6),v:18});
 while(late.s<s+72){step(late,{axis:side});assert.ok(late.x*side<7.2)}
}
for (const n of [1,2,3,4,5]){
 const p=makeRun();p.special=1;
 step(p,{jump:n});assert.equal(p.air.trick,n-1);
 if(n===5)assert.equal(p.special,0);
 while(p.air)step(p,{});
 assert.ok(p.points>0);assert.ok(p.landing>0);
}
{
 const p=makeRun(false);p.x=-10;p.y=ground(p.s,p.x);
 while(p.s<83)step(p,{});
 assert.ok(p.wall);assert.equal(p.slides,1);
 step(p,{jump:2});assert.ok(!p.wall&&p.air);
}
{
 const p=makeRun(false);
 while(!p.done)step(p,{});
 assert.ok(p.crashes>0);assert.ok(p.points>0);assert.ok(!p.fall);
 const score=p.points;tick(p,{jump:1},STEP);assert.equal(p.points,score);
}
for(let n=0;n<12;n++){
 const random=rng(3115+n),p=makeRun(n%2===0);
 let control;
 for(let f=0;!p.done;f++){
   if(f%83===0)control={axis:random()*2-1,go:random()<.2,brake:random()<.25};
   step(p,{...control,jump:random()<.006?Math.ceil(random()*5):0});
 }
}
console.log('Passed routes, roof drops, tricks, wallride, crash recovery and 12 seeded runs.');
