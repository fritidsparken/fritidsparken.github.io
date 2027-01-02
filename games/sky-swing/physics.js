const input={lookX:0,lookY:0,keys:{},joyX:0,joyY:0,swing:false,jump:false,trick:false,pull:false,shift:false};
const held=k=>input.keys[k]||false;
let h,yaw=0,pitch=0,orbit=0,camDist=5,camTilt=.26,camRoll=0,lastTurn=0,cameraYaw=0,camFocus=V(),slow=0;
function reset(){
 h={p:spawn.clone(),v:V(),face:0,ground:true,rope:null,spin:0,style:0,wall:null,land:0,sit:false,dive:false,idle:0,delay:0,hang:0,side:1,coyote:.12,phase:0,climbPhase:0,crest:0,lid:null};
 yaw=cameraYaw=pitch=orbit=0;camRoll=0;camTilt=.32;camDist=4.75;camFocus.copy(h.p).y+=1.17;
}
function clearKeys(){
 Object.assign(input,{lookX:0,lookY:0,keys:{},joyX:0,joyY:0,swing:false,jump:false,trick:false,pull:false,shift:false});
 if(h&&!h.rope?.pull)h.rope=null
}
function centerView(){
 yaw=h.face;pitch=0;orbit=1.5;camRoll=0;
}
function steer(dx,dy){
 yaw-=dx*.0054;pitch=clamp(pitch+dy*.0044,-1.12,1.02);orbit=2.3
}
function anchor(p,dir,pull=false){
 let candidates=[],from=p.clone();from.y+=1.37;
 const limit=pull?166:134,seen=new Set();
 cableAnchor(from,dir,pull,limit,candidates);
 near(from,limit,b=>{
  if(b.deck||b.tip)return;
  if(seen.has(b)||b.h<from.y+5)return;seen.add(b);
  let dx=b.x-p.x,dz=b.z-p.z,along=dx*dir.x+dz*dir.z,across=dx*dir.z-dz*dir.x;
  if(along<6||along>limit+24)return;
  let x=clamp(p.x+dir.x*along,b.x-b.w+.25,b.x+b.w-.25),z=clamp(p.z+dir.z*along,b.z-b.d+.25,b.z+b.d-.25);
  let y=clamp(from.y+(pull?87:49),b.y+1,b.h-.65);
  let a=V(x,y,z),delta=a.clone().sub(from),len=delta.length();
  if(len>limit||len<13||delta.dot(dir)<5)return;
  let side=across>0?-1:1;
  let rank=Math.abs(along-54)*.59+Math.abs(across)*1.6+Math.abs(delta.y-(pull?87:51))*.52+(side===h.side?8:0);
  candidates.push({rank,d:delta.normalize(),len})
 });
 candidates.sort((a,b)=>a.rank-b.rank);
 for(let c of candidates.slice(0,20)){
  let t=hit(from,c.d,c.len+(c.node?0:1));
  if(c.node&&!t)t={at:c.node,dist:c.len,obj:null};
  if(!t||c.d.dot(dir)<.25||t.at.y<from.y+(c.node?1:4)||t.dist<8||c.d.dot(dir)*t.dist<4)continue;
  const side=Math.sign((t.at.z-from.z)*dir.x-(t.at.x-from.x)*dir.z)||1;
  return {at:t.at,cable:!!c.node,b:t.obj,side,length:t.dist,pull,force:0,age:0}
 }
 return null
}
// Position the hands at the hook while keeping the body outside the facade.
function pullTarget(a){
 const q=a.at.clone(),b=a.b;
 q.y-=1.9;
 if(!b||b.deck||b.tip||a.at.y<=b.y+.01)return q;
 const x=q.x-b.x,z=q.z-b.z,dx=b.w-Math.abs(x),dz=b.d-Math.abs(z);
 const normal=b.b&&dx+dz-b.b<Math.min(dx,dz)
  ?V(Math.sign(x),0,Math.sign(z)).normalize()
  :dx<dz?V(Math.sign(x),0,0):V(0,0,Math.sign(z));
 return q.addScaledVector(normal,.43)
}
function launch(dir,pull){
 let a=pull&&h.rope?h.rope:anchor(h.p,dir,pull);
 if(!a&&settings.assist&&(session.goals?.length||h.v.y< -23)){
  for(let off of [.7,-.7,1.35,-1.35,Math.PI]){
   a=anchor(h.p,dir.clone().applyAxisAngle(V(0,1,0),off),pull);if(a)break
  }
 }
 h.delay=.115;
 if(!a){
  if(pull)notice('Sikta mot en högre fasad');
  else if(h.ground){
   // Run off a high roof. The held control retries only against visible walls.
   h.v.copy(dir).multiplyScalar(15);h.v.y=8;h.ground=h.sit=false;sfx('jump')
  }
  return
 }
 if(h.ground||h.wall){
  h.v.y=12;h.v.addScaledVector(dir,Math.max(0,14-h.v.dot(dir)));h.ground=false;h.wall=null;h.sit=false
 }
 if(pull){
  a.pull=true;a.stop=pullTarget(a);a.waitForRelease=input.swing||held('KeyF');
  h.wall=null;h.ground=h.sit=false
 }
 h.rope=a;h.side=a.side;h.spin=0;sfx('web')
}
function release(auto=false){
 if(!h.rope)return;
 h.delay=auto?(h.rope.cable?.058:.22):0;h.rope=null;sfx('snap')
}
function onLand(v){
 h.land=clamp(-v*.018,.08,.36);sfx('land');dust(h.p);
 if(session.combo>0)bankCombo(v);
 h.spin=0;h.hang=0
}
function stepLength(speed){return 1.48+smooth(2.4,8.4,speed)*2.65}
function simulate(dt){
 let {p,v}=h,k=input,old=p.clone(),was=h.ground;
 h.crest=Math.max(0,h.crest-dt);
 h.delay-=dt;h.land=Math.max(0,h.land-dt);
 if(k.lookX||k.lookY)steer(k.lookX*dt*510,k.lookY*dt*365);
 const x=+held('KeyD')-held('KeyA')+k.joyX,z=+held('KeyW')-held('KeyS')+k.joyY,
  run=held('ShiftLeft')||held('ShiftRight')||k.shift,grabbing=k.swing||held('KeyF'),
  move=forward(yaw).multiplyScalar(z).addScaledVector(right(yaw),x).clampLength(0,1),moving=move.length()>.05;
 let dir=moving?move.clone().normalize():forward(yaw);
 const target=!session.manual&&session.goals?.[session.index];
 const assist=settings.assist&&!k.pull&&!h.rope?.pull&&grabbing&&!moving&&target&&!(session.type==='mission'&&!session.i);
 let guidance;
 if(assist){
  guidance=target.clone().sub(p);guidance.y=0;
  if(guidance.length()>1){
   dir=guidance.clone().normalize();
   if(orbit<=0){
    let delta=Math.atan2(-dir.x,-dir.z)-yaw;
    yaw+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-2.35*dt,2.35*dt)
   }
  }
 }
 if(held('ArrowLeft')||held('ArrowRight'))steer((+held('ArrowRight')-held('ArrowLeft'))*dt*430,0);
 if(held('ArrowDown')||held('ArrowUp'))steer(0,(+held('ArrowDown')-held('ArrowUp'))*dt*420);
 if(h.rope?.pull){
  const a=h.rope;
  if(!grabbing)a.waitForRelease=false;
  if(k.pull||(grabbing&&!a.waitForRelease)){
   if(grabbing&&a.locked){
    const away=p.clone().sub(a.at);away.y=0;
    v.copy(away.normalize()).multiplyScalar(8);v.y=6
   }
   release();k.pull=false
  }else if(a.locked&&!k.jump){
   a.age+=dt;k.trick=false;progress(dt,0);return
  }
  if(k.jump&&a.locked){
   const away=p.clone().sub(a.at);away.y=0;
   v.copy(away.normalize()).multiplyScalar(8)
  }
 }
 const descending=assist&&session.type==='race'&&session.i>=10&&p.y>target.y+3;
 if(descending&&h.rope&&!h.rope.pull)release();
 if(h.rope&&!grabbing&&!h.rope.pull)release();
 if((k.pull&&!k.jump)||(grabbing&&!descending&&!h.rope&&h.delay<=0))launch(dir,k.pull);
 h.coyote=h.ground?.11:h.coyote-dt;
 if(k.jump){
  if(h.ground)session.jumpHeight=p.y;
  if(h.rope){release(true);v.y=Math.max(12,v.y+7)}
  else if(h.wall){v.addScaledVector(h.wall,12);v.y=15;h.wall=null;h.delay=.24}
  else if(h.coyote>0){v.y=13.7;h.ground=h.sit=false;v.addScaledVector(dir,4);h.coyote=0}
  sfx('jump')
 }
 h.dive=run&&!h.ground&&!h.rope&&!h.wall;
 if(k.trick&&!h.ground&&!h.rope&&!h.wall&&!h.spin){h.spin=1;h.style=(h.style+1)%3;sfx('trick')}
 k.jump=k.trick=k.pull=false;
 if(h.spin>0){h.spin=Math.max(0,h.spin-dt/.63);if(!h.spin)trick(h.style)}
 if(h.ground){
  let s=run?8.4:2.35,drag=1-Math.exp(-dt*(run&&v.length()>18?2:11));
  v.x=lerp(v.x,move.x*s,drag);v.z=lerp(v.z,move.z*s,drag);
 }else{
  const side=right(yaw),lateral=v.dot(side);
  if(moving){
   v.addScaledVector(move,dt*(h.rope?19:14));
   if(z>.35&&Math.abs(x)<.14)v.addScaledVector(side,-lateral*dt*3.1)
  }
  v.x*=1-dt*.063;v.z*=1-dt*.063;
 }
 v.y-=dt*(h.dive?55:22);
 if(h.dive){
  const along=v.dot(dir);
  if(along<21)v.addScaledVector(dir,dt*10);
  else if(along>25)v.addScaledVector(dir,-dt*(along-25)*2.5)
 }
 const rope=h.rope;
 if(rope){
  rope.age+=dt;
  const chest=p.clone().add(V(0,1.37,0)),to=rope.at.clone().sub(chest),length=to.length();to.normalize();
  const along=v.dot(to),ahead=dir.dot(to);
  if(rope.pull){
   // Brake over the final metres. Never integrate past the stop, even at high speed.
   const remaining=rope.stop.clone().sub(p),distance=remaining.length();
   const speed=Math.min(59,Math.sqrt(220*distance),distance/dt);
   v.copy(remaining.normalize()).multiplyScalar(speed);
   rope.force=38;rope.length=length
  }else{
   // Reel slack, then apply only tension. Tangential momentum survives release.
   const span=bridgeAt(p.x,p.z,24);
   const under=span&&p.y+2<grade(span,p.x)-1.4;
   let reel=under?2:clamp(5+Math.max(0,(span?39:21)-p.y)*.65,5,18);
   rope.length=Math.max(6,Math.min(length+.3,rope.length-reel*dt));
   let force=clamp((length-rope.length)*62+(reel-along)*12,0,180);
   rope.force=force;v.addScaledVector(to,dt*force);
   if(v.dot(dir)<37)v.addScaledVector(dir,dt*(moving?4:15));
   const sideways=right(yaw),lat=v.dot(sideways);
   if(Math.abs(x)<.15)v.addScaledVector(sideways,-dt*lat*2.7);
   if(span&&Math.abs(dir.x)>.83){
    // Pump at the low point. Keep the chosen lane between successive hangers.
    const desired=under?6:grade(span,p.x)+26+7*Math.sin(p.x*.054);
    if(to.y>.06&&!assist){
     v.y+=dt*clamp((desired-p.y)*5-4*v.y+22-force*to.y,-92,95);
    }
    if(Math.abs(dir.z)<.09)v.z=lerp(v.z,dir.z*35,dt*11);
    if(ahead<.19||under&&ahead<.56)release(true)
   }
   if((ahead<-.36&&rope.age>.53)||rope.age>2.55||length<5||to.y<-.12)release(true)
  }
  if(h.rope&&rope.age>.06){
   let block=hit(chest,to,length-.19);if(block)release(true)
  }
 }
 if(assist){
  // Optional steering for young players. Vertical lift needs a real tether.
  let distance=guidance.length(),desired=guidance.clampLength(0,11).multiplyScalar(3.21);
  v.x=lerp(v.x,desired.x,dt*4.3);v.z=lerp(v.z,desired.z,dt*4.3);
  let vertical=clamp((target.y-p.y)*1.6,-33,27);
  if(rope&&rope.at.y>p.y+4){
   v.y+=clamp((vertical-v.y)*4+20,-32,84)*dt
  }else if(v.y>vertical)v.y-=dt*21;
  if(distance<9&&target.y>p.y+8&&h.ground){v.y=17;h.ground=false}
 }
 v.clampLength(0,62);
 p.addScaledVector(v,dt);
 if(h.rope&&!rope.pull){
  let radial=p.clone().sub(rope.at);radial.y+=1.37;let r=radial.length();radial.normalize();
  if(r>rope.length+.46){
   p.addScaledVector(radial,rope.length+.46-r);
   v.addScaledVector(radial,-Math.max(0,v.dot(radial)))
  }
 }
 const span=bridgeAt(p.x,p.z),ground=islandAt(p.x,p.z);
 let floor=ground?0:-2,deck=null,wall=null;
 if(span){
  const level=grade(span,p.x);
  if(old.y>=grade(span,old.x)-.45||p.y>=level-.2){
   floor=level;
   if(was&&v.y<=0&&Math.abs(old.y-grade(span,old.x))<.35)p.y=level
  }else if(p.y+1.79>level-1.46){
   if(old.y+1.79<=grade(span,old.x)-1.4){
    p.y=level-3.25;v.y=Math.min(0,v.y)
   }else{p.z=span.z+Math.sign(p.z-span.z)*13.01;v.z=0}
  }
 }
 near(p,3,b=>{
  if(b.deck||p.y+1.79<b.y)return;
  // Ease the climber away from the barrel before the head reaches the eave.
  if(b.cover&&p.y>b.h-2.55){
   const f=smooth(-2.55,-1.85,p.y-b.h);
   b={...b,w:lerp(b.w,b.cover.w,f),d:lerp(b.d,b.cover.d,f),b:lerp(b.b,b.cover.b,f)}
  }
  if(!contains(b,p,.313))return;
  if(b.tip){
   // Stand on the highest point under the shoe, following both slopes
   // continuously. Keep the space below the projecting rim accessible.
   if(old.y>=b.y-.48||p.y>=b.y-.32){
    const top=lidHeight(b,p,.165);
    if(was&&v.y<=0&&Math.abs(old.y-lidHeight(b,old,.165))<.09)p.y=top;
    if(top>floor){floor=top;deck=b}
   }
   return
  }
  if(old.y+1.79<=b.y&&b.y>0&&v.y>0){p.y=b.y-1.791;v.y=0;return}
  // Finish the last step under control instead of launching off the lip.
  const crest=h.wall&&v.y>0&&old.y<b.h&&(grabbing||move.dot(h.wall)<-.08);
  if(!crest&&(old.y>=b.h-.5||p.y>=b.h-.32)){
   if(b.h>floor){floor=b.h;deck=b}return
  }
  const X=p.x-b.x,Z=p.z-b.z,dx=b.w+.31-Math.abs(X),dz=b.d+.31-Math.abs(Z),diag=(dx+dz-b.b-.182)*.7071;
  let n=dx<dz?V(Math.sign(X),0,0):V(0,0,Math.sign(Z)),depth=Math.min(dx,dz);
  if(b.b&&diag<depth){n.set(Math.sign(X)*.7071,0,Math.sign(Z)*.7071);depth=diag}
  p.addScaledVector(n,Math.max(0,depth)+.0001);
  if(v.dot(n)<0)v.addScaledVector(n,-v.dot(n));
  if(!h.rope?.pull&&((moving&&move.dot(n)<-.08)||grabbing)){
   wall=n;
   const lip=b.h-p.y;h.lip=lip;
   const climbRate=run||grabbing?4.7:1.75;
   v.y=climbRate+22*dt;
   if(lip<=0){
    h.phase=0;h.crest=.19;
    p.y=b.h;floor=b.h;deck=b;wall=null;v.y=0;v.addScaledVector(n,-2.35)
   }
   if(h.rope)release(true)
  }
 });
 h.wall=wall;
 h.lid=null;
 if(wall){
  h.climbPhase+=Math.max(0,p.y-old.y)/1.04;
  h.spin=0;h.dive=false
 }
 h.ground=p.y<=floor+.012&&v.y<=0;
 if(h.ground){
  h.lid=deck?.tip?deck:null;
  if(was){
   const distance=Math.hypot(p.x-old.x,p.z-old.z);
   const length=stepLength(Math.hypot(v.x,v.z));
   const before=Math.floor(h.phase*2);
   h.phase+=distance/length;
   if(Math.floor(h.phase*2)!==before&&distance>.003)sfx('step')
  }
  p.y=floor;if(floor===-2){rescue();return}
  if(!was)onLand(v.y);v.y=0
 }
 if(h.rope?.pull){
  const a=h.rope,distance=p.distanceTo(a.stop);
  if(distance<.015||p.distanceTo(old)<.00001){
   // Collisions have final say, including the underside of a bridge.
   v.set(0,0,0);
   if(distance<.65){
    a.locked=true;a.force=0;h.dive=false;
    if(Math.hypot(p.x-a.at.x,p.z-a.at.z)>.05)h.face=Math.atan2(p.x-a.at.x,p.z-a.at.z)
   }else release(true)
  }
 }
 h.idle=h.ground&&!moving&&!grabbing?h.idle+dt:0;
 h.sit=h.idle>4&&deck&&!deck.tip&&!contains(deck,p.clone().addScaledVector(forward(h.face),.48));
 if(!h.ground)h.hang+=dt;
 let face=wall?Math.atan2(wall.x,wall.z):moving?Math.atan2(-move.x,-move.z):Math.hypot(v.x,v.z)>2?Math.atan2(-v.x,-v.z):h.face;
 h.face+=Math.atan2(Math.sin(face-h.face),Math.cos(face-h.face))*(1-Math.exp(-dt*10));
 progress(dt,p.distanceTo(old))
}
function frameCamera(dt,menu){
 if(menu){
  const a=-.294+Math.sin(time*.16)*.097;
  camera.position.copy(spawn).add(V(3.44*Math.sin(a),1.86+.11*Math.sin(time*.36),3.44*Math.cos(a)));
  const portrait=1-smooth(.5,.91,camera.aspect);
  camera.fov=44+portrait*5;
  camera.lookAt(spawn.clone().add(V(0,.98,0)));
  camera.rotateY(Math.min(.27,camera.aspect*lerp(.172,.118,portrait)));
 }else{
  const speed=h.v.length(),fast=smooth(5,54,speed);
  orbit=Math.max(0,orbit-dt);
  let k=1-Math.exp(-dt*7);
  const a=Math.atan2(Math.sin(yaw-cameraYaw),Math.cos(yaw-cameraYaw));
  cameraYaw+=a*(1-Math.exp(-dt*17));
  camRoll=lerp(camRoll,orbit>0?0:clamp(-a*.065,-.038,.038),k);
  const autoTilt=h.wall?-.43:h.dive?.60:clamp(-h.v.y*.011,-.22,.47);
  camTilt=lerp(camTilt,clamp(.238+pitch+autoTilt*(1-smooth(0,.5,orbit))*(1-smooth(.05,.6,Math.abs(pitch))),-1.08,1.27),1-Math.exp(-dt*12));
  camera.fov=lerp(camera.fov,54+fast*17+smooth(210,630,h.p.y)*5,k);
  let d=forward(cameraYaw).multiplyScalar(-Math.cos(camTilt));d.y=Math.sin(camTilt);
  let base=h.p.clone().add(V(0,1.24,0)),focus=base.clone().addScaledVector(h.v,.012);
  camFocus.lerp(focus,1-Math.exp(-dt*23));camFocus.sub(base).clampLength(0,.6).add(base);
  if(hit(base,camFocus.clone().sub(base).normalize(),camFocus.distanceTo(base),.08))camFocus.copy(base);
  let ideal=4.23+fast*2.36-(h.dive?1.35:0),obstacle=hit(camFocus,d,ideal,.17),limit=obstacle?obstacle.dist:ideal;
  if(d.y<0)limit=Math.min(limit,(camFocus.y-(islandAt(h.p.x,h.p.z)?.36:-1.7))/-d.y);
  camDist=Math.max(.15,Math.min(limit,lerp(camDist,ideal,k)));
  camera.position.copy(camFocus).addScaledVector(d,camDist);
  camera.lookAt(camFocus);camera.rotateZ(camRoll+fast*fast*.002*Math.sin(time*29))
 }
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
