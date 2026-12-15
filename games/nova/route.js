'use strict';
const names=['Ankomsten','Vattenfallens dal','Kristallgrottan','De svävande ruinerna','Energitemplet'];
// Radius, turning offset, elevation, clear gap before landing, features.
// A continuous course. Branch islands always return to their parent.
const itinerary=[
[[6.6,0,0,0,'home'],[4.9,0,0,1.15,'friend'],[3.15,-2,.45,1.54,''],[4.7,-2,.32,1.6,'box'],[5.9,2,0,1.78,'pond secret'],[3.2,3,.54,1.63,''],[4.6,2,.48,2.24,'foe'],[3.6,-1,.71,2.66,'sand'],[5.4,-3,0,2.67,'bridge'],[5.75,0,0,10.5,'pool friend'],[3.6,2,.35,1.73,'box'],[3.06,2,.52,2,''],[5.7,1,.1,2.26,'gate']],
[[6.6,0,0,13,'friend pond'],[3.1,-3,.05,1.98,'slide'],[4.65,-3,.4,1.8,'foe sand'],[3.34,-2,.18,2.27,'lift'],[5.8,2,.3,2,'pool secret'],[4.3,4,.3,2.32,'bounce'],[4.65,2,3.55,1.52,'box'],[3.04,-1,-.28,2.65,'slide'],[5.9,-4,-.54,1.98,'pond foe'],[3.58,-3,-.24,2.3,'sand'],[5.5,0,.24,2.55,'pair'],[4.75,0,0,13.4,'foe'],[3.2,3,-.46,2.45,'slide'],[3.06,3,-.46,1.98,'lift'],[5.65,1,-.3,2.5,'gate']],
[[6.9,0,0,12.4,'friend pool'],[4.12,-2,-.54,2.14,'box'],[3.63,-3,-.3,2.53,'slide'],[4.56,-2,0,2.5,'foe'],[5.5,2,.52,2.8,'secret'],[3.42,3,.26,2.5,'lift'],[4.24,3,.63,2.39,'pond'],[3.75,1,0,2.54,'bounce'],[5.5,-1,3.72,1.88,'pair'],[5.55,0,0,12,'pool foe'],[3.57,-3,.23,2.8,'lift'],[3.14,-3,.03,2,'slide'],[4.8,1,.3,2.22,'box'],[3.62,3,.31,3,''],[5.76,1,.53,2.54,'gate']],
[[6.7,0,0,13.3,'friend'],[3.42,3,.47,2.48,'lift'],[3.02,3,.31,2.4,'slide'],[4.5,2,.58,2.86,'foe'],[3.8,-2,0,2.6,'bounce'],[5.67,-4,3.5,2.1,'secret box'],[3.04,-3,.44,2.87,'slide'],[3.11,-2,.72,2.42,'lift'],[4.87,2,.1,2.62,'foe'],[3.26,3,.47,3.15,''],[5.75,2,.1,2.72,'pair'],[5.12,0,0,15,'box'],[3.01,-3,.36,2.66,'slide'],[3.26,-3,.25,2.46,'lift'],[3.95,0,.04,2.21,'bounce'],[6.1,2,3.62,2.32,'gate']],
[[7.23,0,0,14,'friend'],[4.5,-3,.15,2.2,'foe'],[3.55,-4,.64,2.75,'lift'],[5.78,-1,.76,2.62,'secret'],[3.67,2,.2,2.41,'slide'],[4.33,4,.36,2.64,'bounce'],[6.2,2,3.67,1.78,'pair'],[4.69,0,0,15,'box foe'],[3.13,-2,.46,2.66,'lift'],[3.67,-2,.57,2.78,'slide'],[4.45,0,.48,2.28,'bounce'],[6.02,1,3.61,1.76,'bridge'],[10.34,0,0,12.3,'final']]
];
const road=[],lands=[],switches=[],loot=[],bridges=[],foes=[],boxes=[],pads=[],buds=[],rails=[],ponds=[],solids=[],zones=[];
let x0=0,y0=0,z0=0,lastLand=null;
for(let zone=0;zone<itinerary.length;zone++){
 zones.push(road.length);
 for(let [r,dx,dy,gap,features] of itinerary[zone]){
  x0+=dx;y0+=dy;if(lastLand)z0-=sqrt((r+lastLand.r+gap)**2-dx**2);
  let flags=features.split(' '),p={x:x0,y:y0,z:z0,r,bx:x0,by:y0,zone,i:road.length,has:k=>flags.includes(k)};
  p.mover=p.has('slide')||p.has('lift');p.machine=p.mover||p.has('bounce');p.check=!p.machine;
  road.push(p);lands.push(p);lastLand=p
 }
}
function item(list,p,x,z,type=''){let e={p,x,z,type,id:list.length};list.push(e);return e}
function coin(p,x,z){item(loot,p,x,z)}
for(let p of road){
 const {r,zone,i,has}=p;
 if(has('pair')||has('secret')){
  let dual=has('pair');
  for(let sign of dual?[-1,1]:[zone%2?-1:1]){
   let x=p.x+(p.r+5.23)*sign,y=p.y+.25,z=p.z-.34,s={x,y,z,bx:x,by:y,r:3.14,i,zone,side:true,has:()=>false};
   lands.push(s);
   if(dual)item(pads,s,0,0);else item(buds,s,0,0);
   coin(s,-sign*1.65,0);coin(p,sign*(r-.77),0)
  }
 }
 if(has('pair')||has('bridge')||has('gate')){
  let q=road[i+1],b={p,q,len:p.z-q.z-r-q.r+1.77,id:bridges.length,prog:0,opened:false};
  b.z=p.z-r+.87-b.len*.5;b.x=p.x;b.y=p.y;p.bridge=b;bridges.push(b);item(switches,p,0,-1.23,has('gate')?'gate':has('pair')?'pair':'bridge')
 }
 if(has('final'))item(switches,p,0,-1.76,'final');
 if(has('box'))item(boxes,p,-1.57,-.44);
 if(has('foe'))item(foes,p,0,0);
 if(has('pond')||has('pool')){let w=has('pond')?r*.93:r*.592;let l=item(ponds,p,0,0);l.w=w;l.d=has('pond')?1.31:r*.56}
 if(!has('final')){
  if(!p.machine&&!p.bridge&&!has('foe'))coin(p,0,-r*.52);
  if(!has('home'))coin(p,0,p.machine?0:r*.5);
  if(has('home'))coin(p,0,-r*.8);
  if(!p.machine&&p.r>4.5&&!p.bridge&&!has('home'))coin(p,(i%2?.37:-.37)*r,1)
 }
}
const end=road.at(-1),startCave=road[zones[2]],lastCave=road[zones[3]-1];
const caveMix=z=>ease(clamp((startCave.z+6-z)/14))*ease(clamp((z-lastCave.z+9)/16));
function pointOf(e){return {x:e.p.x+e.x,y:e.p.y,z:e.p.z+e.z}}
function gapTo(a,b){return hypot(a.x-b.x,a.z-b.z)}
function allowed(b){return b.p.has('pair')?pads.filter(e=>e.p.i===b.p.i).every(e=>e.on):true}
function moveLand(t){
 for(let p of lands){
  p.dx=p.dy=0;
  if(p.mover){
   const u=sin(t*1.18+p.i*.83),x=p.bx+(p.has('slide')?1.67*u:0),y=p.by+(p.has('lift')?.68*u:0);
   p.dx=x-p.x;p.dy=y-p.y;p.x=x;p.y=y;
  }
 }
 for(let e of foes){e.x=sin(t*1.64+e.p.i)*1.8;e.z=cos(t*1.2)*.82}
}
function support(s,lim=s.y+.42){
 let best=null,high=-Infinity;
 for(let p of lands){
  if(abs(p.z-s.z)>p.r+.14||p.y>lim||p.y<high)continue;
  if(gapTo(s,p)<=p.r+.125){best=p; high=p.y}
 }
 for(let b of bridges)if(b.prog>=.98&&b.y<=lim&&b.y>=high-.01&&abs(s.x-b.x)<=1.69&&abs(s.z-b.z)<b.len*.5+.09){best=b;high=b.y}
 return best
}
function nearPond(s){return ponds.some(({p,w,d})=>abs(s.y-p.y)<.22&&((s.x-p.x)/w)**2+((s.z-p.z)/d)**2<1)}
function newPlayer(){
 return {x:0,y:0,z:0,vx:0,vy:0,vz:0,dir:PI,ground:road[0],checkpoint:0,farthest:0,loc:0,energy:3,leaps:0,late:0,queued:0,spin:0,cool:0,land:0,phase:0,inv:0,hang:0,wet:false,action:0,joy:0,elapsed:0,won:false,fall:0,auto:0}
}
function respawn(s){
 let p=road[s.checkpoint];
 Object.assign(s,{x:p.x,y:p.y,z:p.z+p.r*.25,ground:p,loc:p.i,vx:0,vy:0,vz:0,dir:PI,inv:1.55,leaps:0,late:0,queued:0,hang:0,fall:0,spin:0,spring:null,auto:0,energy:3});
}
function solve(s,input,dt,emit){
 if(s.won)return;
 s.elapsed+=dt;
 if(s.fall>0){s.fall-=dt;if(s.fall<=0){respawn(s);emit('reset')}return}
 const {x,z,attack,use,jump}=input,len=min(1,hypot(x,z));
 for(let k of ['late','queued','inv','cool','spin','land','action','joy'])s[k]=max(0,s[k]-dt);
 if(s.ground?.mover){s.x+=s.ground.dx;s.y+=s.ground.dy}
 if(attack&&!s.cool){s.spin=.4;s.cool=.51;emit('spin')}
 if(jump)s.queued=.165;
 if(s.hang>0){
   s.hang=max(0,s.hang-dt);let u=ease(clamp(1-s.hang/.32));
   s.y=s.ledge.y-.69+.69*u;s.x=lerp(s.grip.x,s.pull.x,u);s.z=lerp(s.grip.z,s.pull.z,u);
   if(!s.hang){s.ground=s.ledge;s.leaps=0;s.land=.18;s.queued=0;s.loc=s.ledge.i}
   return
 }
 const speed=5.84,k=s.ground?(len?16:21):(len?10:4.7);
 s.vx=damp(s.vx,speed*x,k,dt);s.vz=damp(s.vz,speed*z,k,dt);
 if(len>.1)s.dir=turn(s.dir,atan2(x,z),18,dt);
 if(s.ground){s.late=.14;s.leaps=0}
 if(s.queued&&(s.late>0||s.leaps<2)){
  if(s.late<=0)s.leaps=1;
  s.leaps++;s.vy=s.leaps===2?9.8:10.33;s.ground=null;s.late=0;s.queued=0;emit(s.leaps===1?'jump':'double')
 }
 let was=s.ground,prevY=s.y;
 s.x+=s.vx*dt;s.z+=s.vz*dt;
 for(let o of solids){
  if(o.gone||abs(s.z-o.z)>o.r+.34||s.y>o.y+o.h||s.y<o.y-.33)continue;
  let d=gapTo(s,o);if(d<o.r+.32){let k=(o.r+.321)/max(d,.0001);s.x=o.x+(s.x-o.x)*k;s.z=o.z+(s.z-o.z)*k}
 }
 s.vy=max(-27,s.vy-dt*23);s.y+=s.vy*dt;
 let floor=support(s,prevY+(was?.38:.085));
 if(floor&&s.vy<=0&&s.y<=floor.y+.037){
  s.ground=floor;s.y=floor.y;
  if(!was&&s.vy<-2){s.land=.2;emit(nearPond(s)?'splash':'land')}
  s.vy=0;s.leaps=0;
  if(floor.i!==undefined){
   s.loc=floor.i;s.farthest=max(floor.i,s.farthest);
   if(floor.check&&s.checkpoint<floor.i){s.checkpoint=floor.i;emit('save',floor)}
   if(!floor.has('bounce')||gapTo(s,floor)>1.38)s.spring=null;
   if(floor.has('bounce')&&s.spring!==floor&&gapTo(s,floor)<1.17){s.spring=floor;s.ground=null;s.leaps=1;s.late=0;s.vy=15.9;s.queued=0;emit('bounce')}
  }
 }else{
  s.ground=null;
  if(s.vy<0&&!s.late){
   for(let p of lands){
    if(abs(p.z-s.z)>p.r+.52||s.y>p.y+.04||s.y<p.y-.79||p.mover||p.machine)continue;
    let d=gapTo(p,s);if(d>p.r+.49||d<p.r-.2||(p.x-s.x)*s.vx+(p.z-s.z)*s.vz<.15)continue;
    s.ledge=p;s.hang=.32;s.grip={x:p.x+(s.x-p.x)*(p.r+.31)/d,z:p.z+(s.z-p.z)*(p.r+.31)/d};s.pull={x:p.x+(s.x-p.x)*(p.r-.6)/d,z:p.z+(s.z-p.z)*(p.r-.6)/d};s.vx=s.vz=s.vy=0;emit('grab');break
   }
  }
 }
 if(s.y<road[s.loc].y-6.8){s.fall=.32;emit('fall');return}
 let wet=nearPond(s);if(wet&&!s.wet)emit('splash');s.wet=wet;
 if(s.ground&&len>.03){
  let ph=s.phase;s.phase+=dt*hypot(s.vx,s.vz)*2.71;
  if(Math.floor(ph/PI)!==Math.floor(s.phase/PI))emit('step')
 }
 const near=(e,d,h=1.53)=>abs(e.p.z+e.z-s.z)<d&&abs(e.p.y-s.y)<h&&gapTo(s,pointOf(e))<d;
 for(let e of loot)if(!e.on&&near(e,1.29,1.99)){e.on=true;emit('coin',e)}
 for(let e of pads)if(!e.on&&near(e,1.47,.72)){e.on=true;s.joy=.6;emit('pad',e)}
 for(let e of buds)if(!e.on&&near(e,1.56)){e.on=true;s.joy=1;emit('bud',e)}
 for(let e of boxes)if(!e.on&&near(e,2.34)&&s.spin){e.on=true;e.gone=true;s.energy=3;emit('box',e)}
 for(let e of foes)if(!e.on&&near(e,2.23)){
  if(s.spin||(s.vy<-2&&s.y>e.p.y+.53&&near(e,1.09))){e.on=true;if(!s.spin)s.vy=7;emit('foe',e)}
  else if(!s.inv&&near(e,1.05,.81)){s.energy--;s.inv=2;s.vy=5.1;s.ground=null;s.vx=(s.x-e.p.x-e.x)*4;s.vz=3;emit('ouch',e);if(!s.energy)s.fall=.36}
 }
 for(let e of switches)if(use&&near(e,2.68)&&!e.on){
  if(e.type==='final'){s.won=true;s.action=.6;emit('win',e);return}
  if(!allowed(e.p.bridge)){emit('locked',e);continue}
  e.on=true;e.p.bridge.opened=true;s.action=.62;emit('open',e)
 }
 for(let b of bridges)if(b.opened)b.prog=min(1,b.prog+dt*.88)
}
