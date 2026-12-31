/* The same chase path is used by the live scene and by both halves of
   each baked frame. Positive dir moves into the scene along -Z. */
function flySample(j){
  const t=j<16?-1:(j-16)*.2;
  const runOut=1.65*Math.sin(Math.min(1,Math.max(0,t)/.86)*Math.PI*.5);
  return {progress:Math.min(1,j/16),landTime:t,dir:1,y:0,z:0,speed:55,
    runOut,duration:2.6,pose:.9,landing:runOut,baked:true};
}
function positionDrone(camera,jump,aspect){
  const u=jump.progress,t=Math.max(0,jump.landTime),dir=jump.dir;
  function smooth(x){x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
  const pull=smooth(u/.65),approach=smooth((u-.39)/.61);
  const orbit=smooth(t/.8),speed=Math.min(1,(jump.speed??55)/83);
  // Start close to the departing seat, sweep outside the trailing foot,
  // then carry the camera's angular velocity into a banked rising orbit.
  const omega=Math.PI*2/9.6;
  const turn=t<.8?t*t/.8*.5:t-.4;
  const a=.23+.30*pull+.48*approach+turn*omega;
  const bank=(1-Math.cos((t-.8)*omega))*.5;
  const trail=jump.runOut??(t>0&&Number.isFinite(jump.landing)?dir*(jump.landing-jump.z):0);
  const peak=Math.sin(u*Math.PI)**2;
  const distance=3.38+1.69*pull+speed*.61*peak+.36*approach+orbit*(.21-1.42*bank);
  const dive=jump.baked?0:smooth((-(jump.vy||0)-6)/38)*peak;
  const lensHeight=1.43+.58*pull+.65*approach+orbit*(.66+3.46*bank)+1.85*dive;
  // Decelerate the rig in the last half metre instead of dragging the lens
  // into the ground. Keep subject and contact patch in view on portrait too.
  const cushion=jump.baked?0:.45*Math.exp(-Math.max(0,jump.y)/.45)*(1-smooth(t/.65))*approach;
  const centre=jump.z+dir*trail*.39*orbit;
  camera.position.set(dir*distance*Math.sin(a),jump.y+lensHeight+cushion,centre+dir*distance*Math.cos(a));
  camera.fov=(aspect<.75?57:49)+peak*speed*4;camera.near=.09;
  const focus=.88-.10*approach-.21*orbit-.105*(1-smooth(u/.2));
  camera.lookAt(0,jump.y+focus,centre-dir*(.19+.44*peak)*(1-approach));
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
  // Project the rig's animated joints onto a small ground decal. A single
  // silhouette keeps overlapping limbs from darkening each other. It costs
  // one quad and updates only near the ground, outside the static sun map.
  const projected=document.createElement('canvas');
  projected.width=128;projected.height=224;
  const ink=projected.getContext('2d'),texture=new T.CanvasTexture(projected);
  texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
  cast.material.map=texture;cast.material.color.set(0x201c2b);
  cast.scale.set(4.5,1,7.8);cast.position.z=2.75;
  const bones=[];
  const thickness={'Lår':.21,'Knä':.205,'Vrist':.155,'Axel':.148,'Armbåge':.134,'Handled':.105,'Fingrar':.093,'Huvud':.235,'Hår':.154,'Bröstkorg':.36};
  actor.root.traverse(n=>{
    if(n.isMesh)n.castShadow=false;
    if(!n.isGroup)return;
    n.userData.proj=new T.Vector2();
    if(thickness[n.name])bones.push(n);
  });
  let lastInk=-1;
  function silhouette(m,time,light){
    const y=m.y;
    cast.visible=y<2.8;
    if(!cast.visible)return;
    const slope=1.65+.65*fx.dusk.value;
    cast.position.set(-light.x*slope*y,.006,2.75-light.z*slope*y);
    cast.material.opacity=.42*(1-fx.dusk.value*.61)*Math.exp(-y*.8);
    if(time-lastInk<1/24&&time>lastInk)return;
    lastInk=time;actor.root.updateMatrixWorld(true);
    function project(j){
      const e=j.matrixWorld.elements;
      return j.userData.proj.set(e[12]-light.x*slope*(e[13]-y),
        e[14]-m.z-light.z*slope*(e[13]-y));
    }
    ink.setTransform(1,0,0,1,0,0);ink.clearRect(0,0,128,224);
    ink.setTransform(128/4.5,0,0,224/7.8,64,33);
    ink.lineCap='round';ink.strokeStyle='#fff';
    ink.shadowColor='white';ink.shadowBlur=2.6;
    for(const n of bones){
      const end=project(n),from=project(n.parent);
      const head=n.name==='Huvud';
      ink.lineWidth=head?.265:n.name==='Bröstkorg'?.345:thickness[n.name];
      ink.beginPath();
      ink.moveTo(head?end.x:from.x,head?end.y:from.y);
      ink.lineTo(end.x,end.y+(head?.24:0));ink.stroke();
      if(n.name==='Bröstkorg'){
        const top=project(n);
        ink.lineWidth=.34;ink.beginPath();ink.moveTo(top.x,top.y);
        ink.lineTo(top.x-.41*light.x*slope,top.y-.41*light.z*slope);ink.stroke();
      }
    }
    texture.needsUpdate=true;
  }
  // Gravel lifted by the shoes. One instanced burst with ballistic falloff.
  const chips=new T.InstancedMesh(new T.IcosahedronGeometry(.012,0),
    new T.MeshLambertMaterial({color:fx.paris?0xb58a5d:0x9a8673}),34);
  ground.add(chips);chips.frustumCulled=false;
  const transform=new T.Matrix4(),spray=Array.from({length:34},(_,i)=>{
    const a=2.39996*i;
    return {x:(i%2?1:-1)*.14,l:Math.sin(a),z:Math.cos(a),
      h:.83+1.6*Math.abs(Math.sin(7.21*i)),v:.68+2.35*Math.abs(Math.cos(i*13.39))};
  });
  function debris(m){
    const t=m.landTime;
    chips.visible=!fx.stockholm&&t>=0&&t<.51&&Math.abs(m.z)<174;
    chips.position.z=(m.landing??m.z)-m.z;
    if(!chips.visible)return;
    let n=0;
    for(const k of spray){
      const y=t*(k.h-4.905*t);
      if(y<=0)continue;
      transform.makeRotationX(t*21+k.v).setPosition(k.x+t*k.l*k.v,y,t*(k.z*k.v-m.dir*.9));
      chips.setMatrixAt(n++,transform);
    }
    chips.count=n;chips.instanceMatrix.needsUpdate=true;
  }
  const marker=new T.Group();ground.add(marker);
  for(const [r,w,col,alpha] of [[2.04,.017,0xfff0cb,.94],[2.09,.062,0xffbd30,.85],[2.26,.013,0xffedc4,.85]]){
    const mat=new T.MeshBasicMaterial({color:col,transparent:true,depthWrite:false,opacity:alpha,side:T.DoubleSide});
    const geo=new T.RingGeometry(r,r+w,144).rotateX(-Math.PI/2);
    const ring=new T.Mesh(geo,mat);ring.renderOrder=15;marker.add(ring);
  }
  for(const k of [-1,1]){
    const tick=new T.Mesh(flat,new T.MeshBasicMaterial({color:0xffe6a3}));
    tick.scale.set(.74,1,.045);tick.position.x=k*2.65;marker.add(tick);
  }
  function update(m,time,camera,aspect,clean){
    positionDrone(camera,m,aspect);
    actor.root.visible=!clean;
    const inPark=fx.stockholm||Math.abs(m.z)<=174;
    const floor=inPark?0:fx.paris?-.06:-.048;
    const puddle=!fx.stockholm&&inPark&&[-57.2,-81.4,-126].some(z=>Math.abs(m.z-z)<2);
    actor.root.position.set(0,m.y+floor+(puddle?.022:.002),m.z);
    actor.root.rotation.y=m.dir<0?Math.PI:0;
    actor.pose(m.progress,m.landTime,time,m.velocity??35,m);
    ground.position.set(0,floor+(inPark?.023:.003),m.z);
    const a=fx.lightDir.value;
    shade.material.opacity=.8*Math.exp(-m.y*1.1);
    ground.visible=m.y<20;
    if(ground.visible){silhouette(m,time,a);debris(m)}
    marker.visible=m.landTime>=0;
    if(marker.visible){
      // Scoring ends at first contact. The two recovery steps and their
      // shadows travel on while the distance ring stays at the landing.
      marker.position.z=(m.landing??m.z)-m.z;
      const q=Math.min(1,Math.max(0,m.landTime)*2.6);
      marker.scale.setScalar(.19+.81*(1-(1-q)**3));
    }
  }
  return {root,update};
}
