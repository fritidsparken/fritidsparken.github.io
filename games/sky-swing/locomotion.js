function shoeOffset(h){
 return h.ground&&h.p.y===spawn.y&&Math.abs(h.p.x)<5.5&&Math.abs(h.p.z-28)<6?.049:0
}
// The same world-space two-link solve fits the different bind axes of
// the legs and arms. The pole keeps knees and elbows bending outwards.
function locomotion(limbs){
 const v=V(),dir=V(),pole=V(),mid=V(),tip=V(),at=V(),q=new T.Quaternion(),inv=new T.Quaternion();
 const axis=V(),rest=V(),rotation=new T.Euler();
 const lengths=new Map();
 for(const l of limbs)for(const b of [l.elbow,l.hand,l.knee,l.foot])lengths.set(b,b.position.length());
 function aim(b,child,d,weight){
  b.parent.getWorldQuaternion(inv).invert();
  axis.copy(d).normalize().applyQuaternion(inv);
  rest.copy(child.position).normalize();
  q.setFromUnitVectors(rest,axis);
  b.quaternion.slerp(q,weight);b.updateWorldMatrix(false,false)
 }
 function solve(a,b,c,target,bend,weight){
  a.getWorldPosition(at);
  const L=lengths.get(b),R=lengths.get(c);
  dir.subVectors(target,at);
  const d=clamp(dir.length(),Math.abs(L-R)+.001,L+R-.001);
  dir.normalize();
  pole.copy(bend).addScaledVector(dir,-bend.dot(dir)).normalize();
  const along=(d*d+L*L-R*R)/(2*d);
  mid.copy(dir).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,L*L-along*along)));
  tip.copy(dir).multiplyScalar(d).sub(mid);
  aim(a,b,mid,weight);aim(b,c,tip,weight)
 }
 function orient(b,face,x,y,z,weight){
  b.parent.getWorldQuaternion(inv).invert();
  q.setFromEuler(rotation.set(x,face+y,z,'YXZ')).premultiply(inv);
  b.quaternion.slerp(q,weight)
 }
 let mix=0,last=null;
 return (dt,h,menu,run,sprint,crouch,stance,reach,phase)=>{
  const climb=!!h.wall,active=!menu&&!h.sit&&!h.spin&&(h.ground||climb);
  if(last!==h){last=h;mix=0}
  mix=lerp(mix,+active,1-Math.exp(-dt*32));
  if(!active)return;
  const face=climb?Math.atan2(h.wall.x,h.wall.z):h.face;
  const ahead=forward(face),side=right(face);
  function point(x,y,z){v.copy(h.p).addScaledVector(ahead,z).addScaledVector(side,x);v.y+=y;return v}
  function bend(x,y,z){const p=side.clone().multiplyScalar(x).addScaledVector(ahead,z);p.y=y;return p}
  for(const {s,thigh,knee,foot,arm,elbow,hand} of limbs){
   const t=(phase+(s>0?.5:0))%1;
   if(climb){
    // One hand stays fixed on the wall as the opposite knee lifts.
    const c=(t+.5)%1,raise=Math.max(0,(c-.5)*2),lift=Math.sin(raise*Math.PI);
    const lip=h.lip,grip=1-smooth(.38,.93,lip);
    const y=Math.max(.444,Math.min(lip+.04,1.716-.52*(c<.5?c*2:1-smooth(0,1,raise))));
    solve(arm,elbow,hand,point(s*(.226+.052*lift),y,.288-.135*lift*smooth(1.0,1.7,lip)+.108*grip),bend(s*.86,-.8,-1),mix);
    orient(hand,face,.04-1.36*grip,0,s*2.15,mix);
    const u=Math.max(0,(t-.5)*2),sweep=Math.sin(u*Math.PI);
    const height=.642-.52*(t<.5?2*t:1-smooth(0,1,u));
    // A lead foot plants above the lip while the other leg pushes off.
    const step=s<0?1-smooth(.16,.71,lip):1-smooth(0,.27,lip);
    const up=lerp(height,lip+.13,step)+.19*Math.sin(Math.PI*step);
    const depth=lerp(.113-.146*sweep,s<0?.46:.18,step);
    solve(thigh,knee,foot,point(s*(.169+.065*sweep),up,depth),bend(s*(1.03-.9*step),.04,.68),mix);
    orient(foot,face,(.36+.26*sweep)*(1-step),-s*.2,0,mix)
   }else{
    // During stance, world travel cancels the backward motion of the ankle.
    const u=clamp((t-stance)/(1-stance),0,1),lift=Math.sin(Math.PI*u);
    const stride=t<stance?1-2*t/stance:2*smooth(0,1,u)-1;
    const settling=smooth(0,.19,h.crest);
    const z=lerp(run*(stride*reach-.12*sprint*lift),s<0?.46:.18,settling),x=s*(.148-.032*run);
    const ground=point(x,0,z);
    let ankle=.116+shoeOffset(h)+run*lift*(.115+.28*sprint),tilt=-run*lift*(.38+.62*sprint);
    if(h.lid){
     const surface=lidHeight(h.lid,ground,.09);
     ankle+=clamp(surface-h.p.y,-.32,.32);
     const toe=lidHeight(h.lid,ground.clone().addScaledVector(ahead,.19));
     tilt+=Math.atan2(toe-lidHeight(h.lid,ground),.19)
    }
    solve(thigh,knee,foot,point(x,ankle,z),bend(s*.10,0,1),mix);
    orient(foot,face,tilt,-s*.085,0,mix);
    const swing=-Math.cos(2*Math.PI*(t-stance*.5+.25));
    const forwardReach=.064+run*(.07+.33*swing)+crouch*.18;
    const handY=.887+.07*run+run*(.12+.17*sprint)*(.5+.5*swing)-.21*crouch;
    solve(arm,elbow,hand,point(s*(.292+.032*run),lerp(handY,.444,settling),lerp(forwardReach,.396,settling)),bend(s*.15,-.65,-1),mix);
    orient(hand,face,lerp(run*(.35+.32*swing),-1.32,settling),0,s*lerp(-.87+.34*run,2.15,settling),mix)
   }
  }
  return true
 }
}
