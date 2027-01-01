/* Grodhoppet visual world. Gameplay dimensions are supplied by game.js. */
(()=>{'use strict';
window.FrogVisuals={create(T,renderer,scene,camera,rows){
 const art=window.FrogParkArt.create(T,renderer);
 const coarse=matchMedia('(pointer:coarse)').matches;
 const tiers={high:{dpr:1.8,shadow:2048,range:60,plants:42},medium:{dpr:1.35,shadow:1024,range:46,plants:26},low:{dpr:1,shadow:512,range:34,plants:14}};
 let automatic=true,tier=coarse?'medium':((navigator.hardwareConcurrency||4)>4?'high':'medium'),quality=tiers[tier];
 if((navigator.deviceMemory||8)<=2)tier='low';quality=tiers[tier];
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 renderer.shadowMap.enabled=!renderer.isSoftware;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const hemi=new T.HemisphereLight(0xc8e3ff,0x71674c,.8);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffdfad,2.5);sun.position.set(-9,18,10);sun.castShadow=true;sun.shadow.bias=-.00015;sun.shadow.normalBias=.035;sun.shadow.radius=3;
 Object.assign(sun.shadow.camera,{left:-18,right:18,top:22,bottom:-22,near:1,far:65});scene.add(sun,sun.target);
 scene.background=new T.Color(0xa8c9d4);scene.fog=new T.Fog(0xa8c9d4,24,60);camera.far=160;camera.updateProjectionMatrix();
 let seed=92831;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const caches=new Map(),geometry=(key,fn)=>{if(!caches.has(key))caches.set(key,fn());return caches.get(key)};
 // Seamlessly tiled, deterministic material maps; no remote texture dependency.
 const texture=kind=>art.texture(kind);
 const maps={};Object.keys({grass:1,road:1,wood:1,track:1,stone:1,skin:1,leaf:1,water:1}).forEach(k=>maps[k]=texture(k));
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.72});
 function surface(kind,repeatX=1,repeatY=1,opts={}){const map=maps[kind].map.clone(),bump=maps[kind].bump.clone(),normal=maps[kind].normal.clone(),rough=maps[kind].roughness.clone();map.repeat.set(repeatX,repeatY);bump.repeat.copy(map.repeat);normal.repeat.copy(map.repeat);rough.repeat.copy(map.repeat);const fallback={grass:0x647b42,road:0x414647,wood:0x70502e,track:0x8a806a,stone:0x8e9189,skin:0x5b8f2e,leaf:0x3a662c,water:0x487e85};return new T.MeshPhysicalMaterial({map,normalMap:normal,normalScale:new T.Vector2(kind==='skin'?.32:.7,kind==='skin'?.32:.7),roughnessMap:rough,roughness:1,clearcoat:kind==='skin'?.32:kind==='road'?.4:0,clearcoatRoughness:.24,...opts,...(renderer.isSoftware?{color:fallback[kind]}:{})})}
 const materials={grass:surface('grass',18,1),grass2:surface('grass',18,1),road:surface('road',18,1),water:surface('water',16,1),track:surface('track',18,1),wood:surface('wood',2,1),leaf:surface('leaf'),white:mat(0xece6ce),dark:mat(0x202b2b),yellow:mat(0xeac65c),green:surface('skin',1,1,{roughness:.95}),belly:mat(0xd4d9a1),pink:mat(0xd58182)};
 const stone=surface('stone',1,1),metal=new T.MeshStandardMaterial({color:0x626c70,metalness:.8,roughness:.28}),glass=new T.MeshPhysicalMaterial({color:0x8bb2bd,metalness:.2,roughness:.12,clearcoat:1}),rubber=mat(0x202323);
 const landscape=window.FPAdventureLight;
 if(!renderer.isSoftware && landscape){
   // Share PBR data across all strips of the river, railway and road.
   const albedo=(m,name,repeat,base)=>{m.map.dispose();m.map=landscape.map(name,repeat,1,base,.9)};
   albedo(materials.road,'asphalt',18,'#404a4e');
   albedo(materials.grass,'grass',18,'#718641');
   materials.grass2.map=materials.grass.map;materials.grass2.color.setHex(0xf1edd5);
   albedo(materials.track,'rock',18,'#90877b');
   albedo(materials.wood,'walnut',2,'#82592e');
   albedo(stone,'rock',1,'#79867b');
   metal.map=landscape.map('steel',2,1,'#cecfcc',.54);
   materials.green.clearcoat=.69;materials.green.clearcoatRoughness=.19;
   materials.road.clearcoat=.17;materials.road.clearcoatRoughness=.37;
 }

 const box=(w,h,d,m,x,y,z,parent=scene)=>{const o=new T.Mesh(geometry(`b${w},${h},${d}`,()=>new T.BoxGeometry(w,h,d)),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o};
 const ball=(r,m,x,y,z,parent=scene,sx=1,sy=1,sz=1)=>{const o=new T.Mesh(geometry('s'+r,()=>new T.SphereGeometry(r,24,16)),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=o.receiveShadow=true;parent.add(o);return o};
 const cylinder=(r1,r2,h,m,x,y,z,parent=scene)=>{const o=new T.Mesh(geometry(`c${r1},${r2},${h}`,()=>new T.CylinderGeometry(r1,r2,h,24)),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o};
 function rounded(w,h,d,r,m,x,y,z,parent){const shape=new T.Shape(),a=-w/2,b=-h/2;shape.moveTo(a+r,b);shape.lineTo(a+w-r,b);shape.quadraticCurveTo(a+w,b,a+w,b+r);shape.lineTo(a+w,b+h-r);shape.quadraticCurveTo(a+w,b+h,a+w-r,b+h);shape.lineTo(a+r,b+h);shape.quadraticCurveTo(a,b+h,a,b+h-r);shape.lineTo(a,b+r);shape.quadraticCurveTo(a,b,a+r,b);
 const geo=geometry(`r${w},${h},${d},${r}`,()=>{const v=new T.ExtrudeGeometry(shape,{depth:Math.max(.01,d-r*2),bevelEnabled:true,bevelThickness:r,bevelSize:r*.5,bevelSegments:2,steps:1,curveSegments:4});v.translate(0,0,-(d-r*2)/2);return v});const mesh=new T.Mesh(geo,m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;}
 // Sky also supplies a filtered environment map for paint, wet skin and water.
 const skyCanvas=document.createElement('canvas');skyCanvas.width=512;skyCanvas.height=256;const skyCtx=skyCanvas.getContext('2d'),gradient=skyCtx.createLinearGradient(0,0,0,256);gradient.addColorStop(0,'#5794bb');gradient.addColorStop(.48,'#c7dde1');gradient.addColorStop(.6,'#cbd1b8');gradient.addColorStop(1,'#79785a');skyCtx.fillStyle=gradient;skyCtx.fillRect(0,0,512,256);
 for(let n=0;n<32;n++){skyCtx.fillStyle='#ffffff25';skyCtx.beginPath();skyCtx.ellipse(rand()*512,35+rand()*65,12+rand()*40,2+rand()*8,0,0,Math.PI*2);skyCtx.fill()}
 const skyTexture=new T.CanvasTexture(skyCanvas);skyTexture.colorSpace=T.SRGBColorSpace;skyTexture.mapping=T.EquirectangularReflectionMapping;
 if(!renderer.isSoftware){const pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(skyTexture).texture;pmrem.dispose()}
 const sky=new T.Mesh(new T.SphereGeometry(100,32,16),new T.MeshBasicMaterial({map:skyTexture,side:T.BackSide,fog:false,depthWrite:false}));sky.material.map=skyTexture.clone();sky.material.map.mapping=T.UVMapping;scene.add(sky);
 if(!renderer.isSoftware) landscape?.horizon(sky.material.map,'alpine',.78,.44,.47);
 sky.visible=!renderer.isSoftware;const chunks=[],objects=[],flies=[],checkpoints=[],signals=[],waterMeshes=[],plants=[];
 const waterMaterial=new T.MeshPhysicalMaterial({color:0x458e91,roughness:.22,metalness:.12,transparent:true,opacity:.84,clearcoat:1,clearcoatRoughness:.16,bumpMap:maps.water.bump,bumpScale:.1,envMapIntensity:1.4,depthWrite:false});
 // Wave normal perturbation uses world position, so neighbouring river strips join cleanly.
 const clock={value:0};waterMaterial.onBeforeCompile=shader=>{shader.uniforms.frogTime=clock;shader.vertexShader='uniform float frogTime; varying vec3 riverPosition;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nriverPosition=(modelMatrix*vec4(position,1.0)).xyz; transformed.z += .018*sin(riverPosition.x*2.1+riverPosition.z*1.2+frogTime*.7);');shader.fragmentShader='uniform float frogTime; varying vec3 riverPosition;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+vec3(.045*cos(riverPosition.x*2.1+frogTime*.7),0.,.035*sin(riverPosition.z*3.-frogTime*.5)));');};
 art.init({materials,box,ball,cylinder});
 const tree=(x,z,parent)=>art.tree(x,z,parent),bench=(x,z,parent)=>art.bench(x,z,parent);
 const lampLocations=[],lampMaterials=[];
 function lamp(x,z,parent){
  cylinder(.045,.09,2.35,metal,x,1.175,z,parent);cylinder(.15,.2,.15,metal,x,.075,z,parent);
  box(.38,.06,.38,metal,x,2.35,z,parent);const bulb=new T.MeshStandardMaterial({color:0xffe5ab,emissive:0xffca72,emissiveIntensity:.7});ball(.1,bulb,x,2.55,z,parent,.7,1.35,.7);
  const lanternGlass=new T.MeshPhysicalMaterial({color:0xffeac4,transparent:true,opacity:.28,roughness:.1,depthWrite:false});box(.26,.34,.26,lanternGlass,x,2.55,z,parent);
  for(const dx of [-.15,.15])for(const dz of [-.15,.15])cylinder(.015,.015,.36,metal,x+dx,2.55,z+dz,parent);
  const roof=new T.Mesh(geometry('lantern-roof',()=>new T.ConeGeometry(.3,.2,4)),metal);roof.rotation.y=Math.PI/4;roof.position.set(x,2.82,z);parent.add(roof);ball(.035,metal,x,2.96,z,parent);
  lampLocations.push(new T.Vector3(x,2.55,z));lampMaterials.push(bulb);return bulb;
 }

 const wheelGeo=geometry('tire',()=>new T.TorusGeometry(.165,.068,8,20));
 function vehicle(row,x,dir,kind){const g=new T.Group();scene.add(g);const len=kind===2?3.1:2.15,variant=kind===2?(row%2?'bus':'truck'):(row%3===0?'van':kind===1?'suv':'car');
 const paint=new T.MeshPhysicalMaterial({color:[0xa84939,0xc39b48,0x376d87,0xd8d8c8,0x556659,0x6d5983][(row+kind)%6],metalness:.38,roughness:.27,clearcoat:1,clearcoatRoughness:.18});
 rounded(len-.15,.46,.86,.09,paint,0,.55,0,g);box(len-.25,.10,.76,materials.dark,0,.29,0,g);
 const tall=variant==='bus'||variant==='van'||variant==='truck';
 if(variant==='truck'){rounded(1.65,.85,.91,.035,metal,-.55,.94,0,g);for(const side of [-1,1])for(let rib=0;rib<9;rib++)box(.025,.72,.025,materials.white,-1.25+rib*.18,.96,side*.465,g);rounded(.85,.7,.85,.08,paint,.97,.88,0,g);box(.03,.32,.7,glass,1.4,1.05,0,g)}
 else{const roofLen=variant==='bus'?len-.38:variant==='van'?len-.55:len*.55;rounded(roofLen,tall?.68:variant==='suv'?.58:.45,.76,.08,paint,-.13,tall?.98:.91,0,g);for(const side of [-1,1]){box(roofLen-.23,tall?.37:.26,.012,glass,-.13,tall?1.06:.98,side*.393,g);for(let p=-1;p<=1;p++){box(.045,tall?.43:.32,.026,paint,p*roofLen*.29-.13,tall?1.06:.98,side*.407,g)}box(.22,.025,.025,metal,-.12,.75,side*.462,g);box(.12,.08,.14,paint,roofLen*.45,.86,side*.49,g)}const wind=box(.04,.34,.67,glass,roofLen/2-.08,.99,0,g);wind.rotation.z=-.25;box(.15,.03,.6,metal,roofLen/2,.83,0,g);for(const side of [-1,1]){box(len*.62,.018,.018,metal,-.12,.48,side*.454,g);box(.025,.3,.015,materials.dark,-.12,.65,side*.46,g)}}
 for(const end of [-1,1]){rounded(.07,.12,.76,.025,metal,end*(len/2-.03),.4,0,g);for(const side of [-1,1]){const light=new T.MeshStandardMaterial({color:end>0?0xffefd0:0xab2524,emissive:end>0?0xffde94:0xb32916,emissiveIntensity:.55});rounded(.035,.12,.2,.02,light,end*(len/2-.005),.58,side*.29,g)}box(.015,.085,.2,materials.white,end*(len/2+.02),.38,0,g)}
 const wheels=[];for(const a of [-len*.31,len*.31])for(const b of [-.45,.45]){const pivot=new T.Group();pivot.position.set(a,.25,b);g.add(pivot);const tire=new T.Mesh(wheelGeo,rubber);tire.castShadow=true;pivot.add(tire);const hub=cylinder(.11,.11,.045,metal,0,0,b<0?-.045:.045,pivot);hub.rotation.x=Math.PI/2;for(let k=0;k<5;k++){const spoke=box(.14,.022,.025,materials.white,0,0,b<0?-.07:.07,pivot);spoke.rotation.z=k*Math.PI/5}wheels.push(pivot)}
 g.rotation.y=dir<0?Math.PI:0;g.position.set(x,-.08,-row*2);objects.push({mesh:g,row,type:'car',dir,speed:(1.7+row*.035)*dir,len,wheels});}
 function platform(row,x,dir,kind){const g=new T.Group();scene.add(g);const len=kind?2.8:2.4;if(kind){const log=cylinder(.35,.38,len,materials.wood,0,.15,0,g);log.rotation.z=Math.PI/2;for(const side of [-1,1]){const cut=cylinder(.32,.32,.012,materials.track,side*(len/2+.01),.15,0,g);cut.rotation.z=Math.PI/2;for(let r=.07;r<.31;r+=.065){const ring=new T.Mesh(geometry('ring'+r,()=>new T.TorusGeometry(r,.008,4,24)),materials.wood);ring.rotation.y=Math.PI/2;ring.position.set(side*(len/2+.022),.15,0);g.add(ring)}}const twig=cylinder(.08,.13,.42,materials.wood,.4,.42,-.08,g);twig.rotation.z=-.55;}
 else{const geo=art.lilyGeometry(2.4,1.24+rand()*.16);const leaf=new T.Mesh(geo,materials.leaf);leaf.rotation.x=-Math.PI/2;leaf.position.y=.18;leaf.receiveShadow=true;g.add(leaf);for(let n=0;n<8;n++){const petal=ball(.1,materials.pink,.35+Math.sin(n*.785)*.12,.28,.15+Math.cos(n*.785)*.12,g,1,.6,2);petal.rotation.y=n*.785}ball(.075,materials.yellow,.35,.31,.15,g);art.lilyFlower(.35,.15,g,.65)}g.position.set(x,0,-row*2);objects.push({mesh:g,row,type:'platform',dir,speed:dir*(.65+row*.01),len});}
 const vegetation=(row,parent)=>art.meadow(row,parent);
 rows.forEach((type,row)=>{const z=-row*2,g=new T.Group();scene.add(g);chunks.push({g,z});art.dress(row,rows,g);
 const ground=box(72,.3,2,type==='grass'?materials[row%2?'grass':'grass2']:type==='water'?materials.track:materials[type],0,type==='water'?-.7:type==='grass'?-.15:-.22,z,g);ground.castShadow=false;
 if(type==='water'){const water=new T.Mesh(geometry('river-plane',()=>new T.PlaneGeometry(72,2,36,2)),waterMaterial);water.rotation.x=-Math.PI/2;water.position.set(0,-.04,z);g.add(water);water.castShadow=false;water.receiveShadow=true;waterMeshes.push(water);for(let n=0;n<4;n++)platform(row,-9+n*5.3,row%2?1:-1,n%2);for(const side of [-1,1]){for(let n=0;n<5;n++){const xx=side*(9.5+rand()*3);const reed=cylinder(.018,.025,.7+rand()*.4,materials.leaf,xx,.3,z+rand()*1.5-.75,g);reed.rotation.z=(rand()-.5)*.25;ball(.07,materials.wood,xx,.8,z,g,.5,2,.5)}ball(.55,stone,side*10,-.1,z,g,1.4,.65,1)} }
 if(type==='road'){for(let x=-34;x<35;x+=3.4)box(1.5,.008,.065,materials.white,x,-.063,z-.86,g);for(let n=0;n<3;n++)vehicle(row,-8+n*7,row%2?1:-1,n%3);for(const side of [-1,1]){box(1.8,.22,2,stone,side*10.1,-.08,z,g);box(.14,.28,2,stone,side*9.15,-.045,z,g);if(row%3===0){lamp(side*10.8,z,g);const grate=box(.5,.012,.42,metal,side*8.8,-.06,z+.55,g);for(let n=0;n<6;n++)box(.025,.013,.35,materials.dark,side*8.8-.2+n*.08,-.05,z+.55,g)}}}
 if(type==='track'){for(let xx=-34;xx<35;xx+=.9)box(.27,.13,1.5,materials.wood,xx,-.02,z,g);for(const zz of [-.55,.55])box(72,.13,.08,metal,0,.06,z+zz,g);const train=new T.Group();scene.add(train);rounded(5.9,1.2,1.16,.12,new T.MeshPhysicalMaterial({color:0x9f3f32,metalness:.3,roughness:.32}),0,.8,0,train);for(let xx=-2;xx<=2;xx++)rounded(.62,.45,.025,.04,glass,xx,1.02,.59,train);for(let xx=-2.2;xx<=2.2;xx+=1.1)for(const side of [-1,1]){const w=cylinder(.23,.23,.1,rubber,xx,.25,side*.5,train);w.rotation.x=Math.PI/2}rounded(5.7,.18,1.12,.07,metal,0,1.47,0,train);for(let xx=-2;xx<=2;xx+=2){box(.28,.08,.5,materials.dark,xx,1.6,0,train);for(const side of [-1,1])box(.035,.85,.025,metal,xx+.4,.83,side*.61,train)}train.position.set(-20,.1,z);objects.push({mesh:train,row,type:'train',dir:1,len:6,phase:row*1.7});for(const side of [-1,1]){cylinder(.07,.08,1.8,metal,side*8.7,.9,z,g);const bulb=ball(.2,mat(0x763638),side*8.7,1.7,z,g);signals.push({lamp:bulb,row,phase:row*1.7})}}
 if(type==='grass'){vegetation(row,g);for(const side of [-1,1]){if(row%3===0)tree(side*(10.8+rand()*3),z+rand(),g);ball(.4,stone,side*(9.4+rand()),.05,z,g,1.4,.6,1);for(let n=0;n<3;n++){const xx=side*(8.8+rand()*2),zz=z+rand()-.5;cylinder(.018,.02,.22,materials.leaf,xx,.1,zz,g);ball(.08,n%2?materials.white:materials.yellow,xx,.25,zz,g)}if(row%7===0)bench(side*9.8,z+.25,g)}if([7,14,21,26,30,38,46,54].includes(row)){const ring=new T.Mesh(new T.TorusGeometry(.65,.1,12,32),materials.yellow);ring.rotation.x=Math.PI/2;ring.position.set(0,.05,z);g.add(ring);checkpoints.push({row,ring})}}
 if(row>=14&&row<30&&row%3===0){for(const side of [-1,1]){const h=2.5+rand()*3,x=side*(15+rand()*3),facade=mat([0xb8a890,0xa7b5b2,0xc0a19a][row%3]);box(3.5,h,3,facade,x,h/2,z,g);box(3.7,.16,3.2,stone,x,h+.08,z,g);for(let y=.8;y<h-.3;y+=.9)for(let dz=-1;dz<=1;dz++)box(.025,.5,.5,glass,x-side*1.76,y,z+dz,g);lamp(side*11,z,g)}}
 if(row%5===0)for(const side of [-1,1]){tree(side*(20+rand()*4),z,g)}
 if(row>1&&row<rows.length-1&&row%3===0){const f=new T.Group();ball(.16,materials.dark,0,.65,0,f);ball(.14,materials.white,-.1,.73,0,f,1,.3,1.5);ball(.14,materials.white,.1,.73,0,f,1,.3,1.5);f.position.set((row%5-2)*2,.1,z);scene.add(f);flies.push({mesh:f,row,taken:false})}
 });
 // Foreground lawn carries the same 3D ground cover all the way to the camera.
 for(const r of [-1,-2,-3,-4,-5,-6,63,64,65,66]){const g=new T.Group(),z=-r*2;scene.add(g);chunks.push({g,z});box(72,.3,2,materials.grass,0,-.15,z,g);art.meadow(r,g);if(r===-2)for(const side of [-1,1]){bench(side*7.8,z,g);tree(side*10.3,z-3,g);art.rock(side*8.7,z+.5,.85,g);art.fern(side*8.8,z+1,g,1.4)}}
 const {frog,frogEyes,frogLegs,tongue}=art.frog();scene.add(frog);
 // Soft local contact occlusion complements the shadow map, including low quality.
 const aoCanvas=document.createElement('canvas');aoCanvas.width=aoCanvas.height=64;const ac=aoCanvas.getContext('2d'),ag=ac.createRadialGradient(32,32,3,32,32,32);ag.addColorStop(0,'rgba(12,25,18,.35)');ag.addColorStop(1,'rgba(12,25,18,0)');ac.fillStyle=ag;ac.fillRect(0,0,64,64);const shadow=new T.Mesh(new T.PlaneGeometry(1.8,1.6),new T.MeshBasicMaterial({map:new T.CanvasTexture(aoCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;scene.add(shadow);

 // Batch immutable decoration and vehicle body panels by material. Wheels stay independent.
 function batch(parent){for(const child of parent.children)if(child.isGroup)batch(child);const buckets=new Map();for(const child of [...parent.children]){if(checkpoints.some(c=>c.ring===child)||!child.isMesh||child.isInstancedMesh||child.material===waterMaterial||Array.isArray(child.material))continue;const material=child.material;if(!buckets.has(material))buckets.set(material,[]);buckets.get(material).push(child)}
 for(const [material,meshes] of buckets){if(meshes.length<2)continue;const sources=meshes.map(mesh=>{mesh.updateMatrix();const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();geo.applyMatrix4(mesh.matrix);return geo});const merged=new T.BufferGeometry();for(const name of ['position','normal','uv']){const first=sources[0].getAttribute(name);if(!first||sources.some(g=>!g.getAttribute(name)))continue;const values=new Float32Array(sources.reduce((n,g)=>n+g.getAttribute(name).array.length,0));let offset=0;for(const geo of sources){values.set(geo.getAttribute(name).array,offset);offset+=geo.getAttribute(name).array.length}merged.setAttribute(name,new T.BufferAttribute(values,first.itemSize))}merged.computeBoundingSphere();const mesh=new T.Mesh(merged,material);mesh.castShadow=meshes.some(m=>m.castShadow);mesh.receiveShadow=true;parent.add(mesh);meshes.forEach(m=>parent.remove(m));sources.forEach(g=>g.dispose())}}
 for(const c of chunks)batch(c.g);for(const o of objects)batch(o.mesh);
 art.reflections(scene,waterMaterial,waterMeshes);
 function setQuality(name){automatic=name==='auto';tier=automatic?((navigator.deviceMemory||8)<=2?'low':coarse||(navigator.hardwareConcurrency||4)<=4?'medium':'high'):name;quality=tiers[tier]||tiers.medium;renderer.setPixelRatio(Math.min(devicePixelRatio||1,quality.dpr));renderer.setSize(innerWidth,innerHeight);sun.shadow.mapSize.set(quality.shadow,quality.shadow);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}art.quality(tier);plants.forEach(p=>p.count=quality.plants);scene.fog.near=quality.range*.9;scene.fog.far=quality.range+18;waterMaterial.envMapIntensity=tier==='low'?.7:1.4;return tier}
 const pools=Array.from({length:4},()=>{const light=new T.PointLight(0xffc77a,0,8,2);scene.add(light);return light});setQuality(tier);automatic=true;let slow=0,sample=0,nightAmount=0;
 function update(dt,time,row,activeFrog,hop,respawn,playing){clock.value=time;const target=-row*2;art.update(time,hop,activeFrog,respawn);sky.position.copy(camera.position);const night=playing&&((row>=22&&row<30)||row>=54);nightAmount=T.MathUtils.lerp(nightAmount,night?1:0,Math.min(dt,1));sky.material.color.setRGB(1-nightAmount*.66,1-nightAmount*.58,1-nightAmount*.4);scene.fog.color.set(0xa8c9d4).lerp(new T.Color(0x405874),nightAmount);sun.intensity=3.15-nightAmount*2.25;hemi.intensity=.82-nightAmount*.22;renderer.toneMappingExposure=.98-nightAmount*.06;
 lampMaterials.forEach(m=>m.emissiveIntensity=.25+nightAmount*1.5);const nearest=lampLocations.slice().sort((a,b)=>Math.abs(a.z-target)-Math.abs(b.z-target));pools.forEach((light,i)=>{if(nearest[i])light.position.copy(nearest[i]);light.intensity=i<(tier==='high'?4:tier==='medium'?2:0)?nightAmount*3:0});
 sun.position.set(activeFrog.position.x-12,16,target-6);sun.target.position.set(activeFrog.position.x,0,target-3);
 for(const chunk of chunks)chunk.g.visible=Math.abs(chunk.z-target)<quality.range+18;
 for(const o of objects){o.mesh.visible=Math.abs(o.row-row)*2<quality.range+18;if(o.wheels&&o.mesh.visible)for(const w of o.wheels)w.rotation.z=-time*Math.abs(o.speed)/.23;if(o.type==='platform')o.mesh.position.y=Math.sin(time*1.1+o.row)*.018}
 flies.forEach(f=>f.mesh.visible=!f.taken&&Math.abs(f.row-row)*2<quality.range+18);shadow.position.set(activeFrog.position.x,.005,activeFrog.position.z);shadow.visible=!renderer.isSoftware&&rows[row]!=='water'&&!respawn;shadow.material.opacity=1-Math.min(.6,activeFrog.position.y*.4);
 if(respawn){activeFrog.scale.y=Math.max(.15,respawn);if(rows[row]==='water')activeFrog.position.y=-(1-respawn)*.65}else if(!hop){activeFrog.scale.x=activeFrog.scale.z=1}
 if(automatic&&playing){sample+=dt;if(dt>.029)slow+=dt;if(sample>6){if(slow>3&&tier!=='low'){setQuality(tier==='high'?'medium':'low');automatic=true}sample=slow=0}}
 }
 return {materials,mat,box,ball,cylinder,objects,flies,checkpoints,signals,frog,frogEyes,frogLegs,tongue,sun,update,renderReflection:camera=>art.reflect(camera),setQuality,getQuality:()=>tier,waterHighlights:[],waterGlow:materials.water};
}};
})();
