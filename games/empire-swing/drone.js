/* A camera fitted to the entire person, never farther sideways than the
   centre of the boulevard. Local forward is -Z in the direction of travel. */
function flySample(j){
  return {progress:Math.min(1,j/16),landTime:j<16?-1:j<20?(j-16)*.2:.8+(j-20)*.20,dir:1,y:0,z:0};
}
function positionDrone(camera,jump,aspect){
  const u=jump.progress,t=Math.max(0,jump.landTime),dir=jump.dir;
  const ease=x=>x*x*(3-2*x);
  const a=.40+.77*ease(u)+t*(2*Math.PI/9.6);
  const lift=1.44+1.21*ease(u);
  const dolly=ease(Math.min(1,t/.8));
  const tilt=(1-Math.cos((t-.8)*Math.PI*2/9.6))*.5;
  const distance=3.75+.98*u+Math.sin(Math.PI*u)*.94+dolly*(.7-1.6*tilt);
  const y=lift+dolly*(.28+3.45*tilt);
  camera.position.set(dir*distance*Math.sin(a),jump.y+y,jump.z+dir*distance*Math.cos(a));
  camera.fov=aspect<.75?56:49;camera.near=.09;
  camera.lookAt(0,jump.y+.76-.41*dolly,jump.z-dir*.46*(1-u));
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
    chips.visible=t>=0&&t<.51&&Math.abs(m.z)<174;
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
    actor.pose(m.progress,m.landTime,time,m.velocity??35);
    ground.position.set(0,floor+(inPark?.023:.003),m.z);
    const a=fx.lightDir.value;
    shade.material.opacity=.8*Math.exp(-m.y*1.1);
    ground.visible=m.y<20;
    if(ground.visible){silhouette(m,time,a);debris(m)}
    marker.visible=m.landTime>=0;
    marker.scale.setScalar(.85+.15*Math.min(1,Math.max(0,m.landTime)*2));
  }
  return {root,update};
}
