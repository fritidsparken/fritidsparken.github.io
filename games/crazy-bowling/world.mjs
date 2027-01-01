import {LaneReflection} from './reflections.mjs?v=maple-20270101';
import {buildHall} from './hall.mjs?v=20261103-fixed-reflection';
import {FinishPass} from './post.mjs?v=20261103-fixed-reflection';
const T=window.THREE;
// Direct rendering is the fallback; only capable High devices use the HDR finish pass.
const QUALITY={high:{ratio:1.5,shadow:1024,probe:256,detail:true,post:true},medium:{ratio:1.15,shadow:512,probe:128,detail:true,post:false},low:{ratio:1,shadow:0,probe:64,detail:false,post:false}};
export class BowlingView{
 constructor(host,assets){
 this.host=host;this.assets=assets;this.geometries=new Set();this.materials=new Set();this.textures=new Set();this.models=assets.models;this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{antialias:true})||canvas.getContext('webgl',{antialias:true});
 this.renderer=gl?new T.WebGLRenderer({canvas,context:gl,antialias:true,powerPreference:'high-performance'}):window.BowlingSoftware.create(T);
 this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.1;this.renderer.shadowMap.type=T.PCFSoftShadowMap;
 this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(49,1,.1,180);this.camera.position.set(0,4.4,13);this.look=new T.Vector3(0,.3,-24);host.append(this.renderer.domElement);
 this.clock=0;this.samples=[];this.auto=true;this.quality=innerWidth<600?'low':'medium';
 this.resize=()=>{const q=QUALITY[this.quality];this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,q.ratio));this.renderer.setSize(innerWidth,innerHeight);this.camera.aspect=innerWidth/innerHeight;this.camera.fov=innerWidth<600?64:52;this.camera.updateProjectionMatrix();if(this.post){const s=this.renderer.getDrawingBufferSize(new T.Vector2());this.post.resize(s.x,s.y);}};addEventListener('resize',this.resize);this.setQuality(this.quality);
 if(this.renderer.debug)this.renderer.debug.onShaderError=()=>{this.finishFailed=true;queueMicrotask(()=>{if(this.reflection){this.reflection.dispose();this.reflection=null;this.wood.onBeforeCompile=()=>{};this.wood.customProgramCacheKey=()=> 'safe-polish';this.wood.needsUpdate=true;}});};
 host.dataset.renderer=this.renderer.isSoftware?'canvas':'webgl';
 }
 setQuality(name,manual=false){if(!QUALITY[name])return;this.quality=name;if(manual)this.auto=false;const q=QUALITY[name];this.renderer.shadowMap.enabled=!!q.shadow&&!this.renderer.isSoftware;
 if(this.sun){this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.sun.shadow.mapSize.set(q.shadow||512,q.shadow||512);}if(this.decor)this.decor.visible=true;for(const l of this.detailLights||[])l.visible=name==='high';for(const l of this.accentSpots||[])l.visible=name==='high';if(this.laneLight){this.laneLight.castShadow=false;this.laneLight.shadow.map?.dispose();this.laneLight.shadow.map=null;}
 this.post?.dispose();this.post=null;if(q.post&&!this.finishFailed&&this.renderer.capabilities?.isWebGL2&&this.renderer.extensions.has('EXT_color_buffer_float'))this.post=new FinishPass(this.renderer);
 this.reflection?.resize(name);for(const m of this.materials)m.needsUpdate=true;this.samples=[];this.resize();this.host.dataset.quality=name;
 }
 mat(color,opts={}){const m=new T.MeshPhysicalMaterial({color,roughness:.45,metalness:0,...opts});this.materials.add(m);return m;}
 map(name,repeat=[1,1]){const t=this.assets.textures[name].clone();t.repeat.set(...repeat);t.needsUpdate=true;t.anisotropy=Math.min(8,this.renderer.capabilities?.getMaxAnisotropy?.()||1);this.textures.add(t);return t;}
 pbr(name,color,roughness,repeat=[1,1],extra={}){const orm=this.map(name+'-orm',repeat);return this.mat(color,{map:this.map(name,repeat),normalMap:this.map(name+'-normal',repeat),normalScale:new T.Vector2(.18,.18),roughnessMap:orm,roughness,aoMap:orm,aoMapIntensity:.25,...extra});}
 mesh(geo,mat,parent=this.scene){this.geometries.add(geo);const m=new T.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 box(w,h,d,mat,x=0,y=0,z=0,parent=this.scene){const m=this.mesh(new T.BoxGeometry(w,h,d),mat,parent);m.position.set(x,y,z);return m;}
 asset(name,parent=this.scene,materials=this.palette){const root=this.models.get(name).clone(true);root.traverse(o=>{if(o.isMesh){o.material=materials[o.material.name]||o.material;o.castShadow=true;o.receiveShadow=true;}});parent.add(root);return root;}
 resin(color){return this.pbr('resin',color,.34,[1,1],{metalness:.09,vertexColors:true,clearcoat:1,clearcoatRoughness:.07,envMapIntensity:1.3});}
 clear(){this.scene.traverse(o=>{if(o.isLight&&o.shadow)o.shadow.map?.dispose();});for(const g of this.geometries)g.dispose();for(const m of this.materials)m.dispose();for(const t of this.textures)t.dispose();this.geometries.clear();this.materials.clear();this.textures.clear();this.environment?.dispose();this.environment=null;this.scene.environment=null;this.reflection?.dispose();this.reflection=null;this.scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()});this.scene.clear();}
 build(physics,level,spec){
 this.clear();this.physics=physics;this.level=level;this.parts=[];this.pinMeshes=[];this.particles=[];this.contacts=[];this.monitors=[];this.clock=0;this.resetAge=2;this.renderer.configure?.(physics,level,spec);this.scene.background=new T.Color('#090c17');this.scene.fog=new T.Fog('#101121',80,160);
 const neon=['neon','final'].includes(level.kind);this.scene.add(new T.HemisphereLight('#a9bbeb','#69503a',.8));this.sun=new T.DirectionalLight('#ffe0af',1.1);this.sun.position.set(-7,10,8);this.sun.castShadow=true;Object.assign(this.sun.shadow.camera,{left:-13,right:13,top:27,bottom:-27,near:1,far:65});this.sun.shadow.bias=-.00012;this.sun.shadow.normalBias=.035;this.sun.shadow.mapSize.set(QUALITY[this.quality].shadow||512,QUALITY[this.quality].shadow||512);this.scene.add(this.sun);
 const fill=new T.DirectionalLight('#a3b9ff',.75);fill.position.set(12,8,10);this.scene.add(fill);
 this.palette={pin:this.mat('#ffffff',{map:this.map('pin'),roughness:.25,clearcoat:1,clearcoatRoughness:.13}),resin:this.resin(spec.color),shell:this.mat('#131724',{metalness:.15,roughness:.3,side:T.DoubleSide}),rubber:this.mat('#13191c',{roughness:.94}),metal:this.mat('#9aadb5',{metalness:.85,roughness:.27,side:T.DoubleSide}),led:this.mat(neon?'#c27cdb':'#84e1ca',{emissive:neon?'#9c40c0':'#3bbd9c',emissiveIntensity:1.5}),fabric:this.pbr('fabric','#b6efdf',1,[2,2]),walnut:this.pbr('maple','#674333',1,[1,1]),warmLight:this.mat('#ffefcc',{emissive:'#ffe7b0',emissiveIntensity:2}),screen:this.mat('#fff',{roughness:.26})};
 const p=this.palette;Object.assign(p,{
 leather:this.pbr('fabric','#a85329',.6,[3,3],{clearcoat:.35,clearcoatRoughness:.3}),stitch:this.mat('#53301e',{roughness:.75}),soil:this.mat('#18110e',{roughness:1}),bronze:this.mat('#b17b45',{metalness:.82,roughness:.27}),leaf:this.mat('#417c25',{roughness:.55,side:T.DoubleSide}),gold:this.mat('#d0efff',{metalness:.05,roughness:.25,emissive:'#56aaff',emissiveIntensity:3.2}),blueNeon:this.mat('#8cdbff',{emissive:'#185aff',emissiveIntensity:4}),pinkNeon:this.mat('#ffc2f9',{emissive:'#db18cc',emissiveIntensity:3})});
 this.wood=this.pbr('oak','#ffe0a9',.4,[3,11],{normalScale:new T.Vector2(.12,.12),clearcoat:.95,clearcoatRoughness:.13,envMapIntensity:.9});const ice=this.pbr('resin','#9ce5ec',.5,[2,8],{metalness:.15,clearcoat:1});
 for(const o of physics.solids){let m;if(o.type==='bumper'){const profile=[new T.Vector2(0,-.65),new T.Vector2(.68,-.65),new T.Vector2(.8,-.5),new T.Vector2(.76,.4),new T.Vector2(.6,.65),new T.Vector2(0,.65)];m=this.mesh(new T.LatheGeometry(profile,48),p.shell);const ring=this.mesh(new T.TorusGeometry(.77,.04,8,48),p.led,m);ring.rotation.x=Math.PI/2;ring.position.y=.25;
 }else{let material=o.type==='wood'?this.wood:o.type==='ice'?ice:o.type==='rail'?p.metal:o.type==='ramp'?this.wood:o.type==='back'?p.rubber:o.type==='soft'?p.fabric:p.shell;m=this.box(o.w,o.h,o.d,material);}
 m.position.copy(o.body.position);m.quaternion.copy(o.body.quaternion);this.parts.push({body:o.body,mesh:m});}
 buildHall(this);this.floorMeshes.push(...this.parts.filter(p=>p.mesh.material===this.wood).map(p=>p.mesh));
 this.sweep=this.asset('sweep');this.sweep.position.set(0,2.25,-29.9);
 this.ball=this.asset('ball');this.syncPins(false);this.ballContact=this.contact(0,.014,2,.6,.35);
 this.aim=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0,.04,1),new T.Vector3(0,.04,-7)]),new T.LineDashedMaterial({color:'#ffe6a5',dashSize:.23,gapSize:.22,transparent:true,opacity:.85}));this.geometries.add(this.aim.geometry);this.materials.add(this.aim.material);this.aim.computeLineDistances();this.scene.add(this.aim);
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;this.scoreCanvas=canvas;this.scoreTexture=new T.CanvasTexture(canvas);this.scoreTexture.colorSpace=T.SRGBColorSpace;this.textures.add(this.scoreTexture);this.screenMat=this.mat('#fff',{map:this.scoreTexture,emissiveMap:this.scoreTexture,emissive:'#fff',emissiveIntensity:.5,roughness:.22});for(const screen of this.monitors)screen.traverse(o=>{if(o.isMesh&&o.material===p.screen)o.material=this.screenMat;});this.score({frame:0,total:0,frames:[[]]});
 this.particleGeo=new T.PlaneGeometry(.08,.14);this.geometries.add(this.particleGeo);this.particleMats=['#ffce7e','#8cdec8','#f1abb7'].map(c=>this.mat(c,{emissive:c,emissiveIntensity:.4,side:T.DoubleSide}));
 if(!this.renderer.isSoftware){this.buildLights(neon);this.captureEnvironment();if(this.renderer.capabilities.isWebGL2&&this.renderer.extensions.has('EXT_color_buffer_float'))this.reflection=new LaneReflection(this.wood,this.ball.position,spec.color);}this.setQuality(this.quality);this.host.dataset.assets='ready';
 }
 // Bake a row of frosted strip fixtures into the environment probe. All five
 // lanes share one housing draw call and one diffuser draw call.
 buildLights(neon){
  const casing=this.mat('#233041',{metalness:.55,roughness:.29});
  const light=this.mat('#fffef6',{emissive:neon?'#76c9ff':'#ffebc4',emissiveIntensity:neon?2.8:1.9});
  for(const [w,h,d,y,mat] of [[5.2,.22,.93,9.82,casing],[5,.061,.72,9.68,light]]){
   const geometry=new T.BoxGeometry(w,h,d);
   const models=new T.InstancedMesh(geometry,mat,20);
   this.geometries.add(geometry);
   let i=0;
   for(const x of [-20,-10,0,10,20])for(const z of [-27,-17,-7,3]){
    models.setMatrixAt(i++,new T.Matrix4().makeTranslation(x,y,z));
   }
   this.scene.add(models);
  }
  const ceiling=this.scene;
  // Texture axes on the top of a lane run across, then along its length.
  const scan=new T.TextureLoader().load('/games/shared/surface/maple.webp',map=>{
   if(ceiling!==this.scene||!this.textures.has(map))return;
   map.colorSpace=T.SRGBColorSpace;
   map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
   map.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());
   map.rotation=Math.PI/2;map.repeat.set(5.8,1.8);
   this.wood.map=map;this.wood.color.set('#fff4e0');this.wood.needsUpdate=true;
   // Refresh the static hall once the varnished wood has loaded.
   if(this.reflection)this.reflection.dirty=true;
  });
  this.textures.add(scan);
 }
 captureEnvironment(){const r=this.renderer,hdr=r.capabilities.isWebGL2&&r.extensions.has('EXT_color_buffer_float');const rt=new T.WebGLCubeRenderTarget(QUALITY[this.quality].probe,{type:hdr?T.HalfFloatType:T.UnsignedByteType});const probe=new T.CubeCamera(.1,100,rt);probe.position.set(0,3,-12);this.ball.visible=false;this.scene.add(probe);const tone=r.toneMapping;try{r.toneMapping=T.NoToneMapping;probe.update(r,this.scene);const pmrem=new T.PMREMGenerator(r);this.environment=pmrem.fromCubemap(rt.texture);this.scene.environment=this.environment.texture;pmrem.dispose();}finally{r.toneMapping=tone;this.scene.remove(probe);rt.dispose();this.ball.visible=true;}}
 label(text,w,h,x,y,z){const c=document.createElement('canvas');c.width=256;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#20363f';ctx.fillRect(0,0,256,128);ctx.fillStyle='#f6d8a3';ctx.font='bold 90px sans-serif';ctx.textAlign='center';ctx.fillText(text,128,98);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;this.textures.add(t);const m=this.mesh(new T.PlaneGeometry(w,h),this.mat('#fff',{map:t,emissiveMap:t,emissive:'#fff',emissiveIntensity:.25}));m.position.set(x,y,z);return m;}
 markings(cx){const mat=this.mat('#5d4934',{roughness:.55});const shape=new T.Shape();shape.moveTo(0,.19);shape.lineTo(.11,-.11);shape.lineTo(-.11,-.11);shape.closePath();const g=new T.ShapeGeometry(shape);for(let i=-3;i<=3;i++){const m=this.mesh(g,mat);m.rotation.x=-Math.PI/2;m.position.set(cx+i*.7,.012,-5-Math.abs(i)*.28);for(const z of [-1.5,-3]){const dot=this.mesh(new T.CircleGeometry(.045,12),mat);dot.rotation.x=-Math.PI/2;dot.position.set(cx+i*.7,.012,z);}}}
 contact(x,y,z,r,opacity){if(!this.shadowTexture){const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(0,0,0,.8)');g.addColorStop(.4,'rgba(0,0,0,.35)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);this.shadowTexture=new T.CanvasTexture(c);}const m=this.mesh(new T.PlaneGeometry(r*2,r*2),this.mat('#000',{map:this.shadowTexture,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));m.castShadow=false;m.rotation.x=-Math.PI/2;m.position.set(x,y,z);return m;}
 syncPins(animate=true){const bodies=new Set(this.physics.pins.map(p=>p.body));for(const p of this.pinMeshes)if(!bodies.has(p.body)){this.scene.remove(p.mesh);this.scene.remove(p.shadow);}this.pinMeshes=this.pinMeshes.filter(p=>bodies.has(p.body));for(const p of this.physics.pins)if(!this.pinMeshes.some(m=>m.body===p.body)){this.pinMeshes.push({mesh:this.asset('pin'),body:p.body,shadow:this.contact(p.x,.012,p.z,.44,.3)});}this.resetAge=animate?0:2;}
 score(match){if(!this.scoreCanvas)return;const c=this.scoreCanvas.getContext('2d');c.fillStyle='#101e29';c.fillRect(0,0,1024,512);c.fillStyle='#7ed7c0';c.font='bold 40px sans-serif';c.fillText('FRITIDSPARKEN / SPELARE 1',48,64);c.fillStyle='#f5dab0';c.font='bold 100px sans-serif';c.fillText(String(match.total),50,190);c.fillStyle='#d6e6e6';c.font='30px sans-serif';c.fillText('POÄNG',235,173);c.fillText('RUTA '+Math.min(10,match.frame+1)+' / 10',670,173);for(let i=0;i<10;i++){c.fillStyle=i===match.frame?'#315b62':'#21343e';c.fillRect(35+i*96,260,90,175);c.fillStyle='#9ab9bb';c.font='24px sans-serif';c.fillText(String(i+1),65+i*96,295);c.fillStyle='#fff0d1';c.font='bold 30px sans-serif';c.fillText((match.frames[i]||[]).map((n,j)=>n===10?'X':j&&n+match.frames[i][0]===10?'/':String(n)).join(' '),42+i*96,370);}this.scoreTexture.needsUpdate=true;}
 burst(kind='strike'){if(this.reduced)return;const count=kind==='spare'?16:40;for(let i=0;i<count;i++){let mesh=this.mesh(this.particleGeo,this.particleMats[i%3]);mesh.castShadow=false;mesh.position.set((Math.random()-.5)*3,1.3,-27);this.particles.push({mesh,v:new T.Vector3((Math.random()-.5)*5,2+Math.random()*4,(Math.random()-.5)*3),life:1.5});}}
 update(dt,{home=false,aim=0,x=0,ready=false,shake=0,paused=false}={}){
 if(!paused){this.clock+=dt;this.resetAge+=dt;}for(const o of this.parts){o.mesh.position.copy(o.body.position);o.mesh.quaternion.copy(o.body.quaternion);}this.ball.position.copy(this.physics.ball.position);this.ball.quaternion.copy(this.physics.ball.quaternion);
 const resetting=this.resetAge<1.4&&!this.reduced,age=this.resetAge;this.sweep.position.y=resetting?2.25-Math.sin(Math.min(1,age/1.4)*Math.PI)*1.85:2.25;this.sweep.position.z=resetting?-29+Math.sin(age/1.4*Math.PI)*1.5:-29.9;
 for(const p of this.pinMeshes){p.mesh.position.copy(p.body.position);p.mesh.quaternion.copy(p.body.quaternion);p.mesh.visible=!resetting||age>.7;if(resetting&&age>.7)p.mesh.position.y+=Math.max(0,1-(age-.7)/.6)*1.4;p.shadow.position.x=p.body.position.x;p.shadow.position.z=p.body.position.z;p.shadow.visible=p.mesh.visible&&p.body.position.y>0&&p.body.position.y<1.2;const rise=Math.max(0,p.mesh.position.y-.55);p.shadow.material.opacity=.53*Math.exp(-rise*2.7);p.shadow.scale.setScalar(1+rise*.54);}
 this.ballContact.position.x=this.ball.position.x;this.ballContact.position.z=this.ball.position.z;this.ballContact.visible=this.ball.position.y>0&&this.ball.position.y<1.5;this.ballContact.material.opacity=.57*Math.max(0,1-this.ball.position.y/1.88);this.ballContact.scale.setScalar(.92+.36*Math.max(0,this.ball.position.y-.43));
 this.aim.visible=ready;this.aim.position.x=x;this.aim.rotation.y=-aim;
 if(!paused)for(let i=this.particles.length-1;i>=0;i--){const p=this.particles[i];p.life-=dt;p.v.y-=dt*5;p.mesh.position.addScaledVector(p.v,dt);p.mesh.rotation.x+=dt*3;p.mesh.rotation.y+=dt*2;p.mesh.scale.setScalar(Math.min(1,Math.max(0,p.life)*2));if(p.life<=0){this.scene.remove(p.mesh);this.particles.splice(i,1);}}
 let pos,look;const portrait=innerWidth<600;
 if(home||ready){pos=new T.Vector3(0,portrait?4.6:innerHeight<550?3.7:4.4,portrait?16:innerHeight<550?14:13);look=new T.Vector3(0,portrait?.2:.3,-24);}
 else{const travel=Math.max(0,Math.min(24,2-this.ball.position.z));pos=new T.Vector3(travel>21?1.1:0,(portrait?4.6:4.4)+travel*.025,(portrait?16:13)-travel*.72);look=new T.Vector3(0,1.4,-24-travel*.15);}
 const t=1-Math.exp(-dt*3.5);this.camera.position.lerp(pos,t);this.look.lerp(look,t);if(shake&&!this.reduced)this.camera.position.x+=Math.sin(this.clock*40)*Math.min(.025,shake*.02);this.camera.lookAt(this.look);
 if(this.reflection){const excluded=this.reflection.dirty?[this.ball,this.ballContact,this.sweep,this.aim,...this.pinMeshes.flatMap(p=>[p.mesh,p.shadow]),...this.parts.filter(p=>p.body.type!==2).map(p=>p.mesh)]:[];this.reflection.render(this.renderer,this.scene,this.camera,this.floorMeshes,this.quality,excluded);}
 if(this.post&&!this.finishFailed)this.post.render(this.scene,this.camera);else this.renderer.render(this.scene,this.camera);
 if(this.auto&&!paused&&!document.hidden&&this.clock>2){this.samples.push(dt);if(this.samples.length>=90){const avg=this.samples.reduce((a,b)=>a+b)/this.samples.length;if(avg>.026&&this.quality!=='low')this.setQuality(this.quality==='high'?'medium':'low');this.samples=[];}}
 }
}
