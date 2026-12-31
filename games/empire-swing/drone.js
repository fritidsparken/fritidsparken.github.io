/* A camera fitted to the entire person, never farther sideways than the
   centre of the boulevard. Local forward is -Z in the direction of travel. */
function flySample(j){
  return {progress:Math.min(1,j/16),landTime:j<16?-1:j<20?(j-16)*.2:.8+(j-20)*.20,dir:1,y:0,z:0};
}
function positionDrone(camera,jump,aspect){
  const u=jump.progress,t=Math.max(0,jump.landTime),dir=jump.dir;
  const ease=x=>x*x*(3-2*x);
  const a=.27+.90*ease(u)+t*(2*Math.PI/9.6);
  const lift=2.1+1.27*Math.sin(u*Math.PI)+.55*u;
  const dolly=ease(Math.min(1,t/.8));
  const tilt=(1-Math.cos((t-.8)*Math.PI*2/9.6))*.5;
  const distance=3.45+1.28*u+Math.sin(Math.PI*u)*1.7+dolly*(.7-1.6*tilt);
  const y=lift+dolly*(.28+3.45*tilt);
  camera.position.set(dir*distance*Math.sin(a),jump.y+y,jump.z+dir*distance*Math.cos(a));
  camera.fov=aspect<.75?56:49;camera.near=.09;
  camera.lookAt(0,jump.y+.76-.41*dolly,jump.z);
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
function makeJumpRig(scene,fx,assets){
  const T=THREE;
  const root=new T.Group();scene.add(root);
  const actor=makeAthlete(root,fx,assets.person,assets);
  const ground=new T.Group();root.add(ground);
  // A soft contact patch and a projected shadow derived from the sun.
  const pad=document.createElement('canvas');pad.width=pad.height=256;
  const c=pad.getContext('2d'),g=c.createRadialGradient(128,128,0,128,128,128);
  g.addColorStop(0,'rgba(22,14,24,.92)');g.addColorStop(.58,'rgba(22,14,24,.36)');g.addColorStop(1,'rgba(22,14,24,0)');
  c.fillStyle=g;c.fillRect(0,0,256,256);
  const shadow=new T.CanvasTexture(pad),flat=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  function patch(w,d,y){
    const part=new T.Mesh(flat,new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));
    ground.add(part);part.position.y=y;part.scale.set(w,1,d);part.renderOrder=14;return part;
  }
  const shade=patch(1.13,.77,.007),cast=patch(1,5.3,.005);
  const marker=new T.Group();ground.add(marker);
  for(const [r,w,col,alpha] of [[1.50,.017,0xfff0cb,.94],[1.55,.062,0xffbd30,.85],[1.76,.013,0xffedc4,.85]]){
    const mat=new T.MeshBasicMaterial({color:col,transparent:true,depthWrite:false,opacity:alpha,side:T.DoubleSide});
    const geo=new T.RingGeometry(r,r+w,144).rotateX(-Math.PI/2);
    const ring=new T.Mesh(geo,mat);ring.renderOrder=15;marker.add(ring);
  }
  for(const k of [-1,1]){
    const tick=new T.Mesh(flat,new T.MeshBasicMaterial({color:0xffe6a3}));
    tick.scale.set(.74,1,.045);tick.position.x=k*2.15;marker.add(tick);
  }
  function update(m,time,camera,aspect,clean){
    positionDrone(camera,m,aspect);
    actor.root.visible=!clean;
    const inPark=Math.abs(m.z)<=174;
    const floor=inPark?0:fx.paris?-.06:-.048;
    const puddle=inPark&&[-57.2,-81.4,-126].some(z=>Math.abs(m.z-z)<2);
    actor.root.position.set(0,m.y+floor+(puddle?.022:.002),m.z);
    actor.root.rotation.y=m.dir<0?Math.PI:0;
    if(!clean)actor.pose(m.progress,m.landTime,time,m.velocity??35);
    ground.position.set(0,floor+(inPark?.023:.003),m.z);
    const a=fx.lightDir.value;
    shade.material.opacity=.8*Math.exp(-m.y*1.1);
    cast.rotation.y=-Math.atan2(a.x,-a.z);
    cast.position.set(-a.x*2.5,cast.position.y,-a.z*2.5);
    cast.material.opacity=.49*Math.exp(-m.y*.4)*(1-.5*fx.dusk.value);
    ground.visible=m.y<20;
    marker.visible=m.landTime>=0;
    marker.scale.setScalar(.85+.15*Math.min(1,Math.max(0,m.landTime)*2));
  }
  return {root,update};
}
