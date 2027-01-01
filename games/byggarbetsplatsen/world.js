/* Original procedural construction world, articulated machines and stable arcade driving. */
(()=>{'use strict';const T=THREE,C=BuildCore,materials=new Map(),geometries=new Map();let simple=false;
const yellow=0xffbf12,dark=0x293f48,steel=0x9aaeb1,glass=0x69bcd1;
function mat(c){if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:c===steel?.32:c===dark?.85:.62,metalness:c===steel?.55:0}));return materials.get(c)}
function geometry(k,f){if(!geometries.has(k))geometries.set(k,f());return geometries.get(k)}
function mesh(p,g,c,x=0,y=0,z=0){const m=new T.Mesh(g,mat(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m}
function box(p,w,h,d,c,x=0,y=0,z=0){return mesh(p,geometry(`b${w},${h},${d}`,()=>new T.BoxGeometry(w,h,d)),c,x,y,z)}
function cyl(p,r,h,c,x=0,y=0,z=0,top=r){return mesh(p,geometry(`c${r},${top},${h}`,()=>new T.CylinderGeometry(top,r,h,simple?6:24)),c,x,y,z)}
function ball(p,r,c,x=0,y=0,z=0){return mesh(p,geometry('s'+r,()=>new T.IcosahedronGeometry(r,simple?1:2)),c,x,y,z)}
function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function link(p,a,b,r,c){const d=new T.Vector3().subVectors(b,a),m=cyl(p,r,d.length(),c);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m}
function tree(p,x,z,scale=1){const asset=window.BuildAssets?.prop("tree");if(asset){asset.position.set(x,0,z);asset.scale.setScalar(scale);p.add(asset);return asset;}const g=group(p,x,0,z);g.scale.setScalar(scale);cyl(g,.2,2.2,0x80634c,0,1,0);for(let i=0;i<3;i++)cyl(g,1.8-i*.35,2.7,i%2?0x4d8764:0x356d53,0,2.1+i*.95,0,0);return g}
function label(p,text,x,y,z){const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#fff8e9';ctx.beginPath();ctx.roundRect(4,4,504,120,24);ctx.fill();ctx.fillStyle='#24434a';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 36px sans-serif';ctx.fillText(text,256,64);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false}));s.position.set(x,y,z);s.scale.set(7,1.75,1);p.add(s)}
function cab(p,x,y,z,color=yellow){box(p,1.65,.65,1.8,color,x,y-.6,z);box(p,1.5,1.3,1.65,glass,x,y+.35,z);box(p,1.75,.17,1.9,color,x,y+1.05,z);for(const a of [-.76,.76])for(const b of [-.84,.84])box(p,.1,1.25,.1,dark,x+a,y+.3,z+b);box(p,1.1,.14,.12,0xfff0ba,x,y-.5,z-.97)}
function wheel(p,x,z,r=.73){const w=group(p,x,r,z);cyl(w,r,.48,dark).rotation.z=Math.PI/2;cyl(w,r*.46,.51,steel).rotation.z=Math.PI/2;for(let i=0;i<12;i++){const a=i*Math.PI/6,b=box(w,.52,.12,.2,0x35484e,0,Math.sin(a)*r,Math.cos(a)*r);b.rotation.x=-a}return w}
function bucket(p,w=1.7){const g=group(p);box(g,w,.17,1.4,steel,0,0,.15);box(g,w,.9,.18,yellow,0,.4,.8);for(const x of [-w/2,w/2])box(g,.15,.78,1.45,yellow,x,.35,.15);for(let i=0;i<4;i++)box(g,.17,.15,.4,steel,-w*.37+i*w*.25,-.04,-.69);return g}
function vehicle(i){if(window.BuildAssets){const v=window.BuildAssets.vehicle(i);if(v)return v;}const root=new T.Group(),upper=group(root,0,1.1,0),wheels=[],legs=[];let boom,stick,scoop,bed,hook,drum;
if(i===0){for(const x of [-1.25,1.25]){box(root,.65,.75,3.9,dark,x,.55,0);for(let j=0;j<5;j++)cyl(root,.38,.7,steel,x,.53,-1.48+j*.74).rotation.z=Math.PI/2;for(let j=0;j<12;j++)for(const y of [.14,.96])box(root,.74,.1,.25,0x46585e,x,y,-1.8+j*.32)}cyl(upper,1.1,.35,dark);box(upper,2.7,.8,2.5,yellow,0,.5,0);cab(upper,-.63,1.45,.15);ball(upper,1,yellow,.55,.65,1).scale.set(.9,.7,1);boom=group(upper,.6,.9,-.75);boom.rotation.x=-.7;box(boom,.52,3.4,.55,yellow,0,1.7,0);link(boom,new T.Vector3(.35,.3,.3),new T.Vector3(.35,2.8,.3),.09,steel);stick=group(boom,0,3.4,0);stick.rotation.x=-1.65;box(stick,.4,2.7,.43,yellow,0,1.35,0);link(stick,new T.Vector3(.27,.3,.2),new T.Vector3(.27,2.4,.2),.065,steel);scoop=bucket(stick);scoop.position.y=2.7;scoop.rotation.x=1.5;
}else{box(root,2.35,.5,i===3?6:4.6,dark,0,1,0);for(const x of [-1.25,1.25])for(const z of (i===3?[-2.1,0,2.1]:[-1.5,1.5]))wheels.push(wheel(root,x,z));cab(upper,0,1,-1.3,i===1?0xe98a45:yellow);
if(i===1){bed=group(root,0,1.15,2.1);box(bed,2.6,.22,3,0xe98a45,0,0,-1.4);for(const x of [-1.28,1.28]){box(bed,.16,1.1,3,0xf4a34d,x,.52,-1.4);for(let j=0;j<3;j++)box(bed,.07,.85,.12,yellow,x,.5,-.4-j)}box(bed,2.6,1.1,.15,0xf4a34d,0,.52,-2.9)}
if(i===2){boom=group(root,0,1.3,-1.1);for(const x of [-.85,.85]){box(boom,.18,.22,2.9,yellow,x,.3,-1);link(boom,new T.Vector3(x,0,.3),new T.Vector3(x,.4,-1.8),.08,steel)}scoop=bucket(boom,2.5);scoop.position.set(0,.1,-2.7)}
if(i===3){upper.position.z=.8;cab(upper,-.3,1,0);boom=group(upper,.4,1.5,0);boom.rotation.x=-.9;for(let j=0;j<3;j++)box(boom,.6-j*.12,3.5,.65-j*.12,yellow,0,1.75+j*2.4,0);hook=group(boom,0,8.6,0);cyl(hook,.035,4,dark,0,-2,0);box(hook,.45,.45,.35,yellow,0,-4,0);mesh(hook,new T.TorusGeometry(.21,.065,6,12,Math.PI*1.6),dark,0,-4.32,0).rotation.z=.5;for(const x of [-1,1])for(const z of [-1.9,1.9]){const l=group(root,x*1.1,1,z);box(l,1.5,.22,.25,steel,x*.6,0,0);cyl(l,.13,1,yellow,x*1.2,-.35,0);box(l,.6,.12,.6,dark,x*1.2,-.85,0);legs.push(l)}}
if(i===4){drum=group(root,0,2.15,.9);drum.rotation.x=Math.PI/2+.25;cyl(drum,1.13,2.8,0xf1eee0);for(const y of [-.75,0,.75])cyl(drum,1.15,.17,yellow,0,y,0);cyl(drum,.55,.8,yellow,0,-1.7,0,1.13);scoop=group(root,0,1.7,2.2);box(scoop,.6,.1,3,steel,0,0,1.5);for(const x of [-.3,.3])box(scoop,.08,.25,3,steel,x,.1,1.5);scoop.rotation.x=.35}
if(i===5){box(root,2.2,.7,2.5,yellow,0,1.2,.2);const roll=cyl(root,1,2.65,steel,0,1,-2);roll.rotation.z=Math.PI/2;wheels.push(roll);box(root,2.9,.15,.3,yellow,0,1.7,-2.3)}}
const beacon=cyl(upper,.15,.28,0xff8c25,.65,2.2,.5);cyl(upper,.09,.9,dark,.9,1.1,.6);let load;if(i===3){load=group(root);box(load,3,2.6,.3,0xd8b37f);box(load,3.2,.12,.4,dark,0,1.35,0)}else load=ball(root,.85,0x926142,0,1.8,.7);load.visible=false;return {root,upper,wheels,legs,boom,stick,scoop,bed,hook,drum,beacon,load,heading:0,speed:0,joint:0,arm:0}}
// Static scenery is merged by material to keep GPU draw calls low.
function batchStatic(scene,excluded){scene.updateMatrixWorld(true);const batches=new Map(),remove=[];scene.traverse(o=>{if(!o.isMesh||excluded.some(g=>{for(let p=o;p;p=p.parent)if(p===g)return true;return false}))return;const m=o.material;if(Array.isArray(m)||m.map||!o.geometry.attributes.normal)return;let b=batches.get(m);if(!b){b={p:[],n:[]};batches.set(m,b)}const g=o.geometry,a=g.attributes.position,n=g.attributes.normal,idx=g.index,v=new T.Vector3(),normal=new T.Matrix3().getNormalMatrix(o.matrixWorld);for(let j=0;j<(idx?idx.count:a.count);j++){const k=idx?idx.getX(j):j;v.fromBufferAttribute(a,k).applyMatrix4(o.matrixWorld);b.p.push(v.x,v.y,v.z);v.fromBufferAttribute(n,k).applyMatrix3(normal).normalize();b.n.push(v.x,v.y,v.z)}remove.push(o)});remove.forEach(o=>o.parent.remove(o));for(const [material,b] of batches){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));const m=new T.Mesh(g,material);m.castShadow=m.receiveShadow=true;scene.add(m)}}
// Real-world repeats use metres. Dust, tarmac and rolled asphalt are
// independent materials so a finished road stays visible throughout play.
function siteDetail(scene,soil,lawn,quality,renderer,clouds){
 const art=window.FPAdventureLight;
 if(!art||simple)return;
 function coat(m,name,u,v,base,opacity,bump){
   if(!m)return;
   m.map=art.map(name,u,v,base,opacity);m.color.set(0xffffff);
   if(quality!=='low'&&bump){m.bumpMap=m.map;m.bumpScale=bump;}
   m.needsUpdate=true;
 }
 if(soil.material.map)soil.material.map.dispose();
 coat(soil.material,'sand',.155,.155,'#ab7547',.77,.035);
 coat(lawn.material,'grass',39,39,'#94ad64',.80,.018);
 for(let i=0;i<3;i++)coat(mat(0xab8055+i*0x030202),'sand',.74,.74,'#9b613b',.65+i*.036,.042);
 coat(mat(0xae946f),'sand',.83,.62,'#af8253',.66,.025);
 coat(mat(0x535c61),'asphalt',1,.75,'#72645e',.86,.015);
 coat(mat(0x354d59),'asphalt',1,.75,'#2c3032',.63,.008);
 coat(mat(0xadb0a5),'rock',1,.75,'#b3a68e',.62,.038);
 coat(mat(0xa8aca2),'rock',1.25,1.25,'#aba499',.64,.045);
 if(quality==='low')return;
 // Craggy ridge beyond the playable area sampled from the rock photograph.
 const wall=new T.PlaneGeometry(1,1,144,20);
 const position=wall.attributes.position;
 const cliff=new T.MeshStandardMaterial({roughness:1,color:0x9ca49a,
   map:art.map('rock',27,2,'#bfb9aa',.68),side:T.DoubleSide});
 const ridge=new T.Mesh(wall,cliff);
 ridge.receiveShadow=true;ridge.visible=false;scene.add(ridge);
 art.image('rock').then(photo=>{
   if(!photo)return;
   const tmp=document.createElement('canvas');tmp.width=144;tmp.height=21;
   const c=tmp.getContext('2d');c.drawImage(photo,0,0,144,21);
   const p=c.getImageData(0,0,144,21).data;
   for(let j=0;j<=20;j++)for(let i=0;i<=144;i++){
     const a=i/144*Math.PI*2,t=1-j/20,k=4*(144*j+i%144);
     const z=(p[k]+2*p[k+1]+p[k+2])/1020;
     const r=67+7*z+t*10+5*Math.sin(5*a);
     position.setXYZ(j*145+i,Math.cos(a)*r,-4+t*(10+z*13+3*Math.sin(a*7)+4*Math.cos(4*a)),Math.sin(a)*r);
   }
   position.needsUpdate=true;wall.computeVertexNormals();wall.computeBoundingSphere();ridge.visible=true;
 });
 art.image('alpine').then(photo=>{
   if(!photo)return;
   const c=document.createElement('canvas');c.width=2048;c.height=1024;
   const g=c.getContext('2d'),v=g.createLinearGradient(0,0,0,1024);
   v.addColorStop(0,'#4184bd');v.addColorStop(.48,'#d7e3e3');v.addColorStop(.6,'#8a9678');v.addColorStop(1,'#968365');
   g.fillStyle=v;g.fillRect(0,0,2048,1024);
   const tex=new T.CanvasTexture(c);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;
   scene.background=tex;art.horizon(tex,'alpine',.98,.49,.453);
   clouds.forEach(m=>m.visible=false);
 });
}
// One instanced canopy for the entire perimeter. Read the changing crown
// width from the cutout so branch depth tapers toward the treetop.
function forest(scene,stands,quality){
 const art=window.FPAdventureLight;
 if(!art||simple||!stands.length)return;
 art.image('spruce').then(photo=>{
  if(!photo){for(const [x,z,s] of stands)tree(scene,x,z,s);return;}
  const grid=document.createElement('canvas'),rows=18;
  grid.width=64;grid.height=rows+1;
  const g=grid.getContext('2d');g.drawImage(photo,0,0,64,rows+1);
  const pixels=g.getImageData(0,0,64,rows+1).data;
  const pos=[],uv=[],col=[],indices=[],cols=6,faces=quality==='low'?2:3;
  for(let f=0;f<faces;f++){
   const yaw=f*Math.PI/faces,c=Math.cos(yaw),s=Math.sin(yaw);
   for(let j=0;j<=rows;j++){
    const t=j/rows;
    let radius=0;
    for(let k=0;k<64;k++)if(pixels[(j*64+k)*4+3]>100)radius=Math.max(radius,Math.abs((k+.5)/64-.5));
    for(let i=0;i<=cols;i++){
     const u=i/cols,x=(u-.5)*.57;
     const depth=Math.sin((j+f*3)*1.6)*Math.sin(Math.PI*u)*radius*.11;
     const n=pos.length/3,shade=.99-.32*t+.06*Math.sin((j+f)*2.1);
     pos.push(x*c-depth*s,1-t,x*s+depth*c);
     uv.push(f%2?1-u:u,1-t);col.push(shade,shade,shade);
     if(i&&j)indices.push(n-cols-2,n-1,n,n-cols-2,n,n-cols-1);
    }
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(indices);geo.computeVertexNormals();
  const map=new T.Texture(photo);map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
  const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.40,vertexColors:true,toneMapped:false});
  const trees=new T.InstancedMesh(geo,mat,stands.length),dummy=new T.Object3D();
  trees.name='Granskog';trees.castShadow=quality!=='low';
  stands.forEach(([x,z,scale],i)=>{
    const h=scale*5.6;
    dummy.position.set(x,-1.08,z);dummy.rotation.y=i*2.39996;
    dummy.scale.set(h*(.8+.07*(i%5)),h,h);dummy.updateMatrix();
    trees.setMatrixAt(i,dummy.matrix);
    trees.setColorAt(i,new T.Color([0xffffff,0xdfefdc,0xc0dfef,0xf7eed4,0xc9f0e2][i%5]));
  });
  trees.computeBoundingSphere();scene.add(trees);
 });
}
// Contact directly below the chassis remains visible with dynamic shadows off.
function contactShadows(vehicles){
 const c=document.createElement('canvas');c.width=c.height=128;
 const g=c.getContext('2d'),fade=g.createRadialGradient(64,64,0,64,64,64);
 fade.addColorStop(0,'rgba(24,16,8,.64)');fade.addColorStop(.42,'rgba(25,18,8,.46)');
 fade.addColorStop(.72,'rgba(32,23,10,.21)');fade.addColorStop(1,'rgba(32,23,10,0)');
 g.fillStyle=fade;g.fillRect(0,0,128,128);
 const map=new T.CanvasTexture(c),geo=new T.PlaneGeometry(1,1);
 const material=new T.MeshBasicMaterial({transparent:true,map,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false});
 vehicles.forEach((v,i)=>{
  const m=new T.Mesh(geo,material);m.rotation.x=-Math.PI*.5;m.scale.set(5.4,[6.7,7.6,7.4,9.3,8.2,6.8][i],1);
  m.position.y=.018;m.name='Markskugga';v.root.add(m);
 });
}
function make(host,quality){const scene=new T.Scene();scene.background=new T.Color(0x89cfe9);scene.fog=new T.Fog(0xccdee4,38,132);let renderer;const probe=document.createElement('canvas');try{if(probe.getContext('webgl2')||probe.getContext('webgl'))renderer=new T.WebGLRenderer({antialias:quality!=='low',powerPreference:'high-performance'});else renderer=window.FPSoftware3D?.create(T)}catch{renderer=window.FPSoftware3D?.create(T)}if(!renderer)throw new Error('Ingen grafikmotor tillgänglig');simple=!!renderer.isSoftware;renderer.setPixelRatio(Math.min(devicePixelRatio||1,quality==='low'?1:1.5));renderer.shadowMap.enabled=quality!=='low';renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;host.appendChild(renderer.domElement);const camera=new T.PerspectiveCamera(48,1,.2,220);if(!simple){const c=document.createElement('canvas');c.width=256;c.height=128;const ctx=c.getContext('2d');if(ctx.createLinearGradient){const gradient=ctx.createLinearGradient(0,0,0,128);gradient.addColorStop(0,'#8dc8ef');gradient.addColorStop(.48,'#f3f5ea');gradient.addColorStop(.54,'#b8a27b');gradient.addColorStop(1,'#806441');ctx.fillStyle=gradient;ctx.fillRect(0,0,256,128);const tex=new T.CanvasTexture(c);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;const pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(tex).texture;tex.dispose();pmrem.dispose()}}scene.add(new T.HemisphereLight(0xc8e8ff,0xb49360,1.28));const sun=new T.DirectionalLight(0xffebce,3.10);sun.position.set(-25,45,-25);sun.castShadow=true;sun.shadow.mapSize.set(quality==='low'?1024:2048,quality==='low'?1024:2048);Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:120});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0003;sun.shadow.normalBias=.035;scene.add(sun);
const lawn=box(scene,230,2,230,0x8fbb55,0,-2,0);const shape=new T.Shape();shape.moveTo(-38,-33);shape.lineTo(38,-33);shape.lineTo(38,34);shape.lineTo(-38,34);shape.closePath();const hole=new T.Path();hole.moveTo(-8,-4);hole.lineTo(-8,8);hole.lineTo(8,8);hole.lineTo(8,-4);hole.closePath();shape.holes.push(hole);const soil=mesh(scene,new T.ShapeGeometry(shape),0xc29468);soil.rotation.x=-Math.PI/2;if(!simple){const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');if(ctx.createImageData){const pixels=ctx.createImageData(256,256);let seed=37;for(let n=0;n<pixels.data.length;n+=4){seed=(seed*1664525+1013904223)>>>0;const noise=(seed/4294967296-.5)*20;pixels.data[n]=195+noise;pixels.data[n+1]=148+noise;pixels.data[n+2]=104+noise;pixels.data[n+3]=255}ctx.putImageData(pixels,0,0);const tex=new T.CanvasTexture(canvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(.2,.2);tex.colorSpace=T.SRGBColorSpace;soil.material=new T.MeshStandardMaterial({map:tex,roughness:1,color:0xffffff})}}box(scene,16,.15,12,0x675542,0,-.95,-2);
let seed=912;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const stands=[];
 for(let i=0;i<(simple?18:65);i++){
  const a=rand()*Math.PI*2,r=39+rand()*24,scale=1.3+rand()*1.2;
  const x=Math.cos(a)*r,z=Math.sin(a)*r;
  if(simple||!window.FPAdventureLight)tree(scene,x,z,scale);
  else {
   const outside=Math.max(1,Math.min(40/Math.max(.1,Math.abs(x)),36/Math.max(.1,Math.abs(z))));
   stands.push([x*outside,z*outside,scale]);
  }
 }
 if(!simple)forest(scene,stands,quality);
 for(let i=0;i<9;i++)ball(scene,15+rand()*10,0x7d9b7a,-95+i*24,-3,-85-rand()*20).scale.y=.55;
const clouds=[];for(let i=0;i<7;i++){const g=group(scene,-70+i*22,26+rand()*12,-45+rand()*35);for(let j=0;j<4;j++)ball(g,2+rand()*2,0xffffff,j*3).scale.y=.5;clouds.push(g)}
function put(name,x,y,z,ry=0,scale=1){const o=window.BuildAssets?.prop(name);if(o){o.position.set(x,y,z);o.rotation.y=ry;o.scale.setScalar(scale);scene.add(o)}return o}
for(const z of [-30,31])for(let x=-32.5;x<35;x+=5)put('fence',x,0,z);
for(const x of [-36,36])for(let z=-27.5;z<30;z+=5)put('fence',x,0,z,Math.PI/2);
put('office',-26,0,23);label(scene,'BYGGKONTORET',-26,4.5,23);
for(let i=0;i<6;i++){const x=18+i%3*2.2,z=-17+Math.floor(i/3)*3;put('pallet',x,0,z);put('bricks',x,.3,z)}
put('lumber',20,0,-23);put('lumber',23,0,-23);for(let i=0;i<3;i++)put('pipe',27+i*1.5,0,-20);
for(let i=0;i<10;i++)put('cone',-14+i*3,0,-11);
put('soil',21,0,8,0,1.4);for(let i=0;i<18;i++)put('bush',-34+rand()*68,0,-33-rand()*4,0,.7+rand());
for(let i=0;i<16;i++)put('rock',17+rand()*8,0,6+rand()*5,0,.2+rand()*.3);
label(scene,'MATERIAL',21,4,8);const dumpPile=put('soil',-23,-1,-13,0,1.6)||ball(scene,3,0x926142,-23,-1,-13);label(scene,'JORDUPPLAG',-23,3.5,-13);
// Embedded clay walls remain visible after individual excavation cells disappear.
for(const x of [-8.05,8.05])box(scene,.1,1,12,0x98623e,x,-.5,-2);
for(const z of [-8.05,4.05])box(scene,16,1,.1,0x98623e,0,-.5,z);
// Deterministic surface pebbles, never collision obstacles.
for(let i=0;i<(simple?0:320);i++){const x=-34+rand()*68,z=-28+rand()*56;if(Math.abs(x)<9&&z>-9&&z<6)continue;const r=.025+rand()*.065;ball(scene,r,i%2?0xb68155:0xd7ac7c,x,.01,z).scale.y=.3}
if(!simple){siteDetail(scene,soil,lawn,quality,renderer,clouds);batchStatic(scene,[...clouds,dumpPile]);}const parked=[[-11,-6],[-15,-5],[21,17],[15,-12],[24,-4],[-9,22]],vehicles=C.machines.map((_,i)=>{const v=vehicle(i);v.root.position.set(parked[i][0],0,parked[i][1]);if(v.blender){v.heading=i===1?2.8:0;v.root.rotation.y=v.heading;if(i===0){v.joint=0;v.upper.rotation.y=0}}scene.add(v.root);return v});
if(!simple)contactShadows(vehicles);
const tiles=C.cells.map((p,i)=>box(scene,3.94,.95,3.94,0xab8055+i%3*0x030202,p.x,-.475,p.z)),gravel=Array.from({length:6},(_,i)=>box(scene,5.2,.3,5.8,0xa8aca2,-5.3+i%3*5.3,-.75,-5+Math.floor(i/3)*6)),slab=box(scene,16,.3,12,0xd5d3bd,0,-.5,-2);for(const x of [-8.2,8.2])box(scene,.2,.5,12.4,0xd9b582,x,.1,-2);for(const z of [-8.2,4.2])box(scene,16.6,.5,.2,0xd9b582,0,.1,z);for(const x of [-8.2,8.2])for(let z=-8;z<=4;z+=3){box(scene,.31,.55,.22,steel,x,.15,z);ball(scene,.045,dark,x,.25,z+.13)}const roads=C.road.map(p=>box(scene,4,.12,2.92,0xae946f,p.x,.06,p.z)),building=group(scene),parts=[];let project=-1;
function roof(p,w,d,x,y,z,color=0x506d77){const g=group(p,x,y,z);for(const side of [-1,1])box(g,w/2+1,.25,d,color,side*w/4).rotation.z=side*-.38;return g}
function setupProject(id){for(const c of [...building.children])building.remove(c);parts.length=0;project=id;const asset=window.BuildAssets?.project(id);if(asset){building.add(asset);for(let i=0;i<9;i++)parts.push(window.BuildAssets.find(asset,'part_'+i));if(id===2)box(building,24,.08,5,0x65b7c6,0,-.65,-2);return;}const color=C.projects[id].color;if(id===1){for(let i=0;i<4;i++){const g=group(building),x=i%2*9-4.5,z=Math.floor(i/2)*6-5;for(const a of [-1,1])for(const b of [-1,1])cyl(g,.12,3.4,0xd5a663,x+a,1.7,z+b);box(g,2.4,.25,2.4,color,x,2,z);roof(g,2.8,2.8,x,3.8,z,0xe8a33f);parts.push(g)}for(let i=0;i<2;i++){const g=group(building),x=i?4.5:-4.5;box(g,1.4,.15,5,0xf2b941,x,1,0).rotation.x=.4;for(const a of [-.8,.8])box(g,.12,.5,5,0xe7923b,x+a,1.3,0).rotation.x=.4;parts.push(g)}for(let i=0;i<3;i++){const g=group(building),x=-4+i*4;for(const a of [-1,1])cyl(g,.1,2.5,0x5ba6b5,x+a,1.2,-9);box(g,2.2,.15,.15,color,x,2.5,-9);for(const a of [-.4,.4])cyl(g,.025,1.8,dark,x+a,1.5,-9);box(g,1,.15,.6,0xee9866,x,.65,-9);parts.push(g)}}
else if(id===2){box(building,24,.08,5,0x65b7c6,0,-.65,-2);for(let i=0;i<4;i++){const g=group(building);box(g,2,3,4,0x9ca9a5,-6+i*4,1,-2);parts.push(g)}for(let i=0;i<2;i++){const g=group(building);box(g,16,.6,2.5,0x6d8590,0,2.5,-3.25+i*2.5);parts.push(g)}for(let i=0;i<3;i++){const g=group(building);for(const z of [-4.6,.6]){box(g,5.3,.13,.13,color,-5.3+i*5.3,4,z);for(let k=0;k<5;k++)box(g,.1,1.3,.1,steel,-7.8+i*5.3+k,3.4,z)}parts.push(g)}}
else{const h=id===5?9:id===3?5:3.5;for(let i=0;i<4;i++){const g=group(building),side=i<2;box(g,side?15:.28,h,side?.28:11.7,color,side?0:i===2?-7.5:7.5,h/2+.3,side?(i===0?-7.8:3.8):-2);for(let n=0;n<(id===5?3:1);n++)for(let k=0;k<(side?5:3);k++){const x=side?-5.6+k*2.8:i===2?-7.68:7.68,z=side?(i===0?-7.98:3.98):-5.5+k*3.4;box(g,side?1.65:.1,1.7,side?.1:1.65,glass,x,1.8+n*2.7,z);box(g,side?1.85:.16,.12,side?.16:1.85,0xf5efdb,x,2.65+n*2.7,z)}parts.push(g)}for(let i=0;i<2;i++){const g=group(building);roof(g,16,6.5,0,h+1.65,-5+i*6);parts.push(g)}for(let i=0;i<3;i++){const g=group(building);if(i===2)box(g,id===4?4:1.7,2.65,.22,id===4?0xebe3cd:0x406b72,0,1.6,4.02);else{box(g,2,.15,.5,0xece2c5,i?-4.5:4.5,.7,4.1);for(let j=0;j<5;j++)ball(g,.2,0xeb997c,(i?-4.5:4.5)-.7+j*.35,.96,4.2)}parts.push(g)}if(id===3)label(building,'SKOLAN',0,6,4);if(id===4)label(building,'BRANDSTATION',0,5.4,4)}}
const gardens=[[-11,6],[11,6],[-11,-10],[11,-10]].map(([x,z])=>{const g=group(scene);tree(g,x,z,.7);box(g,4,.07,4,0x74a85f,x,.03,z);return g});const ring=mesh(scene,new T.RingGeometry(2.35,2.85,4,1,Math.PI/4),0x07397c);ring.rotation.x=-Math.PI/2;ring.material=new T.MeshBasicMaterial({color:0x07397c,side:T.DoubleSide});const ringAccent=new T.Mesh(new T.RingGeometry(2.53,2.67,4,1,Math.PI/4),new T.MeshBasicMaterial({color:0x71ecff,side:T.DoubleSide}));ringAccent.position.z=.01;ring.add(ringAccent);const arrow=mesh(scene,new T.ConeGeometry(.65,1.2,4),0xffdc65);arrow.rotation.z=Math.PI;const pathLine=new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({color:0x07397c,dashSize:.7,gapSize:.5}));scene.add(pathLine);let pathKey='';
const particles=Array.from({length:30},()=>({mesh:ball(scene,.14,0xbb9770,0,-10,0),life:0,v:new T.Vector3()}));particles.forEach(p=>p.mesh.visible=false);let pi=0;function puff(p,n=12,color=0xb9976b){for(let i=0;i<n;i++){const v=particles[pi++%particles.length];v.mesh.visible=true;v.mesh.position.copy(p);v.mesh.material=mat(color);v.v.set((rand()-.5)*4,1+rand()*4,(rand()-.5)*4);v.life=.7+rand()*.7}}
const people=Array.from({length:5},(_,i)=>{const g=group(scene);cyl(g,.2,.65,[0xe9945a,0x4e93b4,0xecc65e][i%3],0,.7,0);ball(g,.22,0xe9bd98,0,1.25,0);for(const x of [-.12,.12])cyl(g,.07,.5,dark,x,.25,0);return g});const traffic=Array.from({length:3},(_,i)=>{const g=group(scene);box(g,2,.7,1,[0xc75d4b,0xeac354,0x588b9a][i],0,.5,0);box(g,1,.5,.9,glass,0,1.1,0);for(const x of [-.65,.65])for(const z of [-.55,.55])cyl(g,.25,.17,dark,x,.25,z).rotation.x=Math.PI/2;return g});
let state=C.fresh(),animation=null,orbit=-.55,camDistance=17;
function sync(s){state=s;if(project!==s.project)setupProject(s.project);if(s.step>=4)vehicles.forEach((v,i)=>{const p=v.root.position;if((Math.abs(p.x)<10&&p.z>-11&&p.z<7)||(s.step>=10&&i!==5&&Math.abs(p.x)<5&&p.z>7)){p.set(parked[i][0],0,parked[i][1]);v.speed=0}});tiles.forEach((m,i)=>m.visible=!s.dug.includes(i));gravel.forEach((m,i)=>m.visible=i<s.counts[2]);slab.visible=s.counts[3]>0;slab.scale.y=Math.max(.05,s.counts[3]/6);slab.position.y=-.35+s.counts[3]/6*.5;parts.forEach((g,i)=>g.visible=i<4?i<s.counts[4]:i<6?i-4<s.counts[5]:i-6<s.counts[6]);gardens.forEach((g,i)=>g.visible=i<s.counts[11]);roads.forEach((m,i)=>{m.position.y=s.roadDug.includes(i)?-.12:.06;m.material=mat(s.rolled.includes(i)?0x354d59:i<s.counts[9]?0x535c61:i<s.counts[8]?0xadb0a5:0xae946f);m.scale.y=s.rolled.includes(i)?1:1.5});dumpPile.position.y=-1+s.removed*.12;vehicles[0].load.visible=!!s.soil;vehicles[1].load.visible=!!(s.truck||s.asphalt);vehicles[1].load.scale.set(1,s.truck/4||.7,1.6);vehicles[2].load.visible=s.gravel;vehicles[3].load.visible=s.cargo;if(!vehicles[3].blender)vehicles[3].load.children[0].material=mat(C.projects[s.project].color);if(vehicles[3].blender){const load=vehicles[3].load;load.clear();const idx=s.step===4?s.counts[4]:s.step===5?4+s.counts[5]:6+s.counts[6];const source=parts[Math.min(8,idx)];if(source){const copy=source.clone(true);const bounds=new T.Box3().setFromObject(copy),center=bounds.getCenter(new T.Vector3());copy.position.sub(center);copy.scale.setScalar(.35);copy.position.multiplyScalar(.35);load.add(copy)}}people.forEach(p=>p.visible=s.done);traffic.forEach(p=>p.visible=s.done&&s.project===2)}
function update(dt,time,input,playing,selected,target,cinematic,draw=true){const v=vehicles[selected];clouds.forEach((g,i)=>g.position.x+=dt*(.12+i*.008));for(const p of particles)if(p.life>0){p.life-=dt;p.mesh.position.addScaledVector(p.v,dt);p.v.y-=6*dt;p.mesh.scale.setScalar(Math.max(.1,p.life));p.mesh.visible=p.life>0}
vehicles.forEach((a,i)=>{a.beacon.material=mat(Math.sin(time*7+i)>0?0xffc344:0xb87523);if(a.drum)a.drum.rotation.y+=dt*.7;if(a.load.visible&&a.scoop&&(i===0||i===2)){a.scoop.getWorldPosition(a.load.position);a.root.worldToLocal(a.load.position);a.load.position.y+=.4;a.load.scale.set(i===0?.65:.9,.4,.7)}if(i===3&&a.load.visible){a.hook.getWorldPosition(a.load.position);a.root.worldToLocal(a.load.position);a.load.position.y-=3.7}});
if(playing&&!animation){const throttle=(input.forward?1:0)-(input.back?1:0);v.speed+=(throttle*(input.slow?3.2:8)-v.speed)*Math.min(1,dt*2.2);v.heading+=((input.left?1:0)-(input.right?1:0))*dt*(.65+Math.abs(v.speed)*.065);const old=v.root.position.clone();v.root.position.x=T.MathUtils.clamp(old.x-Math.sin(v.heading)*v.speed*dt,-33,33);v.root.position.z=T.MathUtils.clamp(old.z-Math.cos(v.heading)*v.speed*dt,-27,29);const inside=p=>state.step>=4&&Math.abs(p.x)<9&&p.z>-9.5&&p.z<5.5;if(inside(v.root.position)){const next=v.root.position.clone();v.root.position.z=old.z;if(inside(v.root.position)){v.root.position.copy(next);v.root.position.x=old.x;if(inside(v.root.position))v.root.position.copy(old)}}for(let i=0;i<6;i++)if(i!==selected&&v.root.position.distanceTo(vehicles[i].root.position)<(v.blender?3.6:2.8)){v.root.position.copy(old);v.speed=0}v.root.rotation.y=v.heading;v.root.rotation.z=Math.sin(time*7)*Math.abs(v.speed)*.0018;v.wheels.forEach(w=>w.rotation.x-=v.speed*dt/(w.userData.wheel_radius||.73));v.legs.forEach(g=>g.visible=Math.abs(v.speed)<.3);if(Math.abs(v.speed)>3&&rand()<dt*8)puff(v.root.position.clone().add(new T.Vector3(0,.25,1)),2);v.joint+=((input.rotateLeft?1:0)-(input.rotateRight?1:0))*dt*.8;if(v.boom){v.arm=T.MathUtils.clamp(v.arm+((input.raise?1:0)-(input.lower?1:0))*dt,-.5,.6);v.boom.rotation.x=(selected===0?-.7:selected===3?-.9:0)+v.arm}if(selected===0||selected===3)v.upper.rotation.y=v.joint;if(v.stick)v.stick.rotation.x=T.MathUtils.clamp(v.stick.rotation.x+((input.extend?1:0)-(input.retract?1:0))*dt,-2.3,-.5);if(input.bucket&&v.scoop)v.scoop.rotation.x+=dt;if(v.hook&&!v.blender)v.hook.scale.y=T.MathUtils.clamp(v.hook.scale.y+((input.hookDown?1:0)-(input.hookUp?1:0))*dt*.4,.35,1.4);if(v.blender&&v.hook)v.ropeLength=T.MathUtils.clamp(v.ropeLength+((input.hookDown?1:0)-(input.hookUp?1:0))*dt*1.6,1.4,7);if(v.front)v.front.rotation.y=((input.left?1:0)-(input.right?1:0))*.25;}else v.speed*=Math.max(0,1-dt*5);
if(animation){const a=animation;a.time+=dt;const u=Math.min(1,a.time/1.65),wave=Math.sin(u*Math.PI);if(v.bed)v.bed.rotation.x=(v.blender?1:-1)*wave*.95;if(v.boom){if(a.event==='dig'||a.event==='roadDig'){const dx=a.target.x-v.root.position.x,dz=a.target.z-v.root.position.z;v.upper.rotation.y=Math.atan2(-dx,-dz)-v.heading;const distance=T.MathUtils.clamp(Math.hypot(dx,dz)-.75,1.1,5.7),r=Math.hypot(distance,-1.6),bend=-Math.acos(T.MathUtils.clamp((r*r-3.4*3.4-2.7*2.7)/(2*3.4*2.7),-1,1)),theta=Math.atan2(-distance,-1.6)+Math.acos(T.MathUtils.clamp((r*r+3.4*3.4-2.7*2.7)/(2*r*3.4),-1,1));v.boom.rotation.x=T.MathUtils.lerp(-.7,theta,wave);v.stick.rotation.x=T.MathUtils.lerp(-1.65,bend,wave);v.scoop.rotation.x=-(v.boom.rotation.x+v.stick.rotation.x)}else if(selected===3){if(v.blender){const dx=a.target.x-v.root.position.x,dz=a.target.z-v.root.position.z,reach=Math.hypot(dx,dz),height=8;v.upper.rotation.y=Math.atan2(-dx,-dz)-v.heading;v.boom.rotation.x=-Math.atan2(reach,height);v.boom.scale.setScalar(Math.hypot(reach,height)/8.6);v.ropeLength=4+wave*1.4}else{v.upper.rotation.y=v.joint+wave*.8;v.hook.scale.y=1+wave*.35}v.legs.forEach(g=>g.visible=true)}else v.boom.rotation.x=-wave*.35}if(a.event==='place'&&!v.blender){v.load.visible=true;const p=new T.Vector3();v.hook.getWorldPosition(p);p.y-=4;p.lerp(new T.Vector3(a.target.x,3,a.target.z),u);p.y+=wave*3;v.root.worldToLocal(p);v.load.position.copy(p)}if(a.event==='unload'){const dx=a.target.x-v.root.position.x,dz=a.target.z-v.root.position.z;v.upper.rotation.y=Math.atan2(-dx,-dz)-v.heading;v.boom.rotation.x=-.7-wave*.3;v.stick.rotation.x=-1.65+wave*.4;v.scoop.rotation.x=1.5+wave;if(u>.4&&u<.8)puff(new T.Vector3(a.target.x,2,a.target.z),2)}if(a.event==='asphalt'){if(v.bed)v.bed.rotation.x=wave*.9;if(u>.4)puff(new T.Vector3(a.target.x,.3,a.target.z),2,0x49484a)}if(a.event==='dump'){puff(v.root.position.clone().add(new T.Vector3(0,1,2)),2);v.load.scale.y=Math.max(.03,1-u)}if(a.event==='pour'){const destination=new T.Vector3(6,.1,-3),delta=destination.clone().sub(v.root.position);v.heading=Math.atan2(delta.x,delta.z);v.root.rotation.y=v.heading;v.scoop.rotation.x=.35;const outlet=new T.Vector3(0,0,3).applyMatrix4(v.scoop.matrixWorld);const stream=outlet.clone().lerp(destination,rand());puff(stream,2,0xd0cdbb);slab.visible=true;slab.scale.y=Math.max(.05,(state.counts[3]+u)/6)}if((a.event==='dig'||a.event==='roadDig')&&u>.6){v.load.visible=true}if(u===1){animation=null;if(v.bed)v.bed.rotation.x=0}}
vehicles.forEach(a=>{if(a.blender)window.BuildAssets.mechanical(a,dt)});
const show=playing&&target&&!state.done;ring.visible=pathLine.visible=show;arrow.visible=false;if(show){ring.position.set(target.x,.13,target.z);arrow.position.set(target.x,4.2+Math.sin(time*3)*.3,target.z);arrow.rotation.y=time;const k=[selected,target.x,target.z,v.root.position.x.toFixed(1),v.root.position.z.toFixed(1)].join(',');if(k!==pathKey){pathLine.geometry.dispose();pathLine.geometry=new T.BufferGeometry().setFromPoints([v.root.position.clone().setY(.2),new T.Vector3(target.x,.2,target.z)]);pathLine.computeLineDistances();pathKey=k}}
const focus=v.root.position.clone().add(new T.Vector3(0,1.6,0));let desired;if(cinematic){focus.set(0,2,-2);desired=new T.Vector3(Math.sin(time*.11)*36,23,Math.cos(time*.11)*36)}else{const angle=v.heading+orbit;desired=focus.clone().add(new T.Vector3(Math.sin(angle)*camDistance,selected===3?12:8.5,Math.cos(angle)*camDistance));if(Math.abs(desired.x)<10&&desired.z>-10&&desired.z<6)desired.y=Math.max(desired.y,18);if((selected===0||selected===3)&&target)focus.lerp(new T.Vector3(target.x,2,target.z),.22)}camera.position.lerp(desired,1-Math.exp(-dt*4));camera.lookAt(focus);people.forEach((p,i)=>{p.position.set(Math.sin(time*.5+i)*9,0,7+Math.cos(time*.5+i));p.rotation.z=Math.sin(time*6+i)*.06});traffic.forEach((p,i)=>p.position.set((time*2+i*8)%22-11,2.85,-2));if(draw)renderer.render(scene,camera)}
function resize(){renderer.setSize(host.clientWidth,host.clientHeight,false);camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix()}resize();camera.position.set(-30,23,30);return {scene,renderer,camera,vehicles,sync,update,resize,puff,busy:()=>!!animation,animate:(event,target)=>{animation={event,target,time:0};puff(new T.Vector3(target.x,1,target.z))},stopAnimation:()=>{animation=null;vehicles.forEach(v=>{if(v.bed)v.bed.rotation.x=0;v.speed=0})},orbit:n=>orbit+=n,zoom:n=>camDistance=T.MathUtils.clamp(camDistance+n,12,32),low:()=>{renderer.setPixelRatio(1);renderer.shadowMap.enabled=false},resetVehicles:()=>vehicles.forEach((v,i)=>{v.root.position.set(parked[i][0],0,parked[i][1]);v.heading=v.blender&&i===1?2.8:0;v.joint=0;v.upper.rotation.y=0;v.speed=0;v.root.rotation.set(0,v.heading,0)}),dispose:()=>renderer.dispose()}}
window.BuildWorld={make};})();
