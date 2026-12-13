'use strict';
const halfWidth=[.205,.122,.061],period=[1.62,1.08,.72];
function marker(seconds,difficulty){return 1-abs(1-(max(0,seconds)/period[difficulty])%2)}
function grade(m,difficulty){
 let drift=(m-.5)/halfWidth[difficulty];
 return {drift,hit:abs(drift)<=1+1e-10,perfect:abs(drift)<=.2+1e-10}
}
const hz=240;
function trajectory(start,angle,decision,three){
 // Solve an initial velocity, then integrate the entire shot before accepting it.
 // A rim bounce can never overrule the timing grade.
 let axis=V(sin(angle),0,cos(angle)),off=decision.drift;
 let miss=Math.sign(off)*(.174+.27*clamp((abs(off)-1)*.52));
 let targets=decision.hit?[decision.perfect?0:off*.125,off*.057,0]:[miss,miss*.87,Math.sign(off)*.215,Math.sign(off)*.54];
 for(let bias of targets){
 let p=start.clone(),duration=(three?1.39:1.115)+bias*.12;
 let v=axis.clone().multiplyScalar(-bias).sub(start).divideScalar(duration);
 v.y=(3.038-p.y)/duration+4.905*duration;
 let samples=[p.clone()],events=[],netTime=0,passed=false,firstFloor=0;
 function collide(normal,penetration,elasticity,kind,t){
 if(penetration<=0)return;
 p.addScaledVector(normal,penetration);
 let speed=v.dot(normal);
 if(speed>=0)return;
 v.addScaledVector(normal,-speed*(1+elasticity));
 if(-speed>.64)events.push({t,kind,power:min(1,-speed/5)})
 }
 for(let k=1;k<=hz*4.6;k++){
 let t=k/hz,prev=p.y;
 p.addScaledVector(v,1/hz);p.y-=4.905/hz**2;v.y-=9.81/hz;
 if(p.y>2.65){
 let r=Math.hypot(p.x,p.z);
 if(abs(p.y-3.038)<.14&&r>.085&&r<.38){
 let diff=p.clone().sub(V(p.x*.238/r,3.038,p.z*.238/r));
 collide(diff.clone().normalize(),.13-diff.length(),.61,'rim',t)
 }
 const nearest=V(clamp(p.x,-.921,.921),clamp(p.y,2.85,3.98),clamp(p.z,-.432,-.362));
 let delta=p.clone().sub(nearest);
 collide(delta.clone().normalize(),.12-delta.length(),.69,'board',t);
 if(prev>3.038&&p.y<=3.038&&r<.116&&!passed){
 passed=true;netTime=t;events.push({t,kind:'swish',power:1});v.x*=.4;v.z*=.4
 }}
 if(passed&&p.y>2.51&&p.y<=3.038){
 let dt=t-netTime;
 v.x+=(-p.x*520-v.x*33)/hz;v.z+=(-p.z*520-v.z*33)/hz;
 v.y*=1-.96/hz
 }
 if(p.y<.12){
 if(!firstFloor)firstFloor=t;
 collide(V(0,1,0),.12-p.y,.69,'bounce',t);v.x*=.74;v.z*=.74
 }
 if(p.z< -1.85&&p.y<1.88&&abs(p.x)<.47){
 let near=V(clamp(p.x,-.35,.35),clamp(p.y,0,1.76),clamp(p.z,-3.66,-2));
 let d=p.clone().sub(near);collide(d.clone().normalize(),.12-d.length(),.49,'bounce',t)
 }
 samples.push(p.clone());
 if(firstFloor&&t-firstFloor>1.92)break
 }
 if(passed===decision.hit&&(!decision.perfect||!events.some(e=>e.kind==='rim'))&&firstFloor){
 let contactTime=netTime||events.find(e=>e.kind==='rim'||e.kind==='board')?.t||duration;
 return {samples,events,netTime,contactTime,firstFloor}
 }
 }
 throw new Error('Ingen giltig bollbana')
}
