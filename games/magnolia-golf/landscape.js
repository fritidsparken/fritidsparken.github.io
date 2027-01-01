/* Magnolia. Course renderer and environment. World axes x east, -z down the fairway. */
(() => {
'use strict';
const T=THREE,{sin,cos,abs,min,max,sqrt,PI}=Math, V=(...a)=>new T.Vector3(...a);
const clamp=(v,l,h)=>max(l,min(h,v));
function buffer(arr,size){return new T.Float32BufferAttribute(arr,size)}
function geo(pos,ix,uv){
  let g=new T.BufferGeometry();g.setAttribute('position',buffer(pos,3));
  if(ix) g.setIndex(ix);if(uv) g.setAttribute('uv',buffer(uv,2));return g;
}
function mesh(parent,g,m,x=0,y=0,z=0){
  let obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj;
}
function rand(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function clear(root){
  const materials=new Set(); root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();if(o.material)materials.add(o.material)});
  materials.forEach(m=>{m.dispose();if(m.userData.dispose)m.userData.dispose()});root.clear();
}
function planar(scene,camera,renderer,sky){
  let target=new T.WebGLRenderTarget(768,432,{depthBuffer:true});
  const mirror=camera.clone(), up=V(),dir=V(),vp=new T.Matrix4(),old=new T.Vector4();
  function reflect(water,y){
    if(camera.position.y<=y+.05)return;
    target.setSize(768,Math.floor(clamp(768/camera.aspect,320,960)));
    mirror.copy(camera); mirror.position.y=2*y-camera.position.y;
    dir.set(0,0,-1).applyQuaternion(camera.quaternion);dir.y*=-1;
    up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1;mirror.up.copy(up);
    mirror.lookAt(dir.add(mirror.position));mirror.updateMatrixWorld();
    vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const prev=renderer.getRenderTarget(),sh=renderer.shadowMap.autoUpdate;
    const was=renderer.clippingPlanes;renderer.clippingPlanes=[new T.Plane(V(0,1,0),-y+.01)];
    renderer.shadowMap.autoUpdate=false;water.visible=false;sky.position.copy(mirror.position);
    renderer.setRenderTarget(target);renderer.render(scene,mirror);renderer.setRenderTarget(prev);
    renderer.clippingPlanes=was;renderer.shadowMap.autoUpdate=sh;water.visible=true;
  }
  return {reflect,vp,texture:target.texture};
}
const waterVert=`varying vec3 wp; varying vec4 refl;
uniform mat4 mirror;
void main(){
 wp=position;refl=mirror*vec4(wp,1.0);gl_Position=projectionMatrix*modelViewMatrix*vec4(wp,1.0);
}`;
const waterFrag=`varying vec3 wp; varying vec4 refl;
uniform float time;uniform sampler2D reflection; uniform sampler2D fine;
void main(){
 vec2 uv=wp.xz*vec2(.036,.16);
 vec2 a=texture2D(fine,uv+time*vec2(.011,-.014)).rg-.34;
 vec2 b=texture2D(fine,uv*.4+time*vec2(-.008,.009)).gr-.35;
 float small=sin(wp.z*24.+wp.x*1.7+time*2.7)*.001;
 vec2 ripple=(a+b)*vec2(.013,.031)+small*.69;
 vec3 eye=normalize(cameraPosition-wp);
 float f=.31+.63*pow(1.-clamp(eye.y,0.,1.),3.);
 vec3 sky=texture2D(reflection,clamp(.5+.5*refl.xy/refl.w+ripple,.001,.999)).rgb;
 vec3 lake=mix(vec3(.016,.095,.085),vec3(.024,.185,.165),eye.y);
 vec3 light=normalize(vec3(-.84,.85,.39));
 vec3 n=normalize(vec3(ripple.x*8.,1.,ripple.y*6.));
 float glint=pow(max(0.,dot(reflect(-light,n),eye)),160.);
 gl_FragColor=vec4(mix(lake,sky,f)+vec3(1.,.96,.79)*glint*1.9,1.);
 #include <colorspace_fragment>
}`;
function waterLayer(root,h,mirror,assets,clock){
  if(!h.ponds.length)return null;
  let p=[],i=[],level=h.ponds[0].level, n=0;
  let lower=min(...h.ponds.map(p=>p.d-p.bound-4)),upper=max(...h.ponds.map(p=>p.d+p.bound+4));
  for(let d=Math.floor(lower);d<upper;d++) for(let x=-124;x<124;x++){
    if(h.water(x+.5,d+.5)>1.65)continue;
    p.push(x,level,-d,x+1,level,-d,x+1,level,-d-1,x,level,-d-1);i.push(n,n+1,n+2,n,n+2,n+3);n+=4;
  }
  const mat=new T.ShaderMaterial({vertexShader:waterVert,fragmentShader:waterFrag,uniforms:{time:clock,reflection:{value:mirror.texture},mirror:{value:mirror.vp},fine:{value:assets.grass}}});
  return mesh(root,geo(p,i),mat);
}
// Trees combine planted 3D trunks with two intersecting, curved crown meshes.
// The same image alphas are projected into a persistent course shadow texture.
function gardens(root,h,assets,bounds,clock){
 const rng=rand(h.number*1643), {x0,d0,w,l}=bounds;
 const shade=canvas(1536,Math.min(4096,Math.round(l*6.2))),ctx=shade.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,shade.width,shade.height);
 ctx.setTransform(shade.width/w,0,0,shade.height/l,-x0*shade.width/w,-d0*shade.height/l);
 let trees=[],bushes=[],trunks=[];
 function add(x,d,type,ht,span,bush=false){
  if(bush&&h.bridges.some(b=>d>b.start-35&&d<b.end+12&&abs(x-b.x)<7.5+max(0,b.start-d)*.27))return;
  if(bush&&d>h.length-2&&abs(x-h.pinX-(h.number%2?17:-17)*min(1,(d-h.length)/26))<6)return;
  if(h.water(x,d)<1||h.sand(x,d)<.4||h.deck(x,d)!=null)return;
  if(h.bridges.some(b=>abs(x-b.x)<4.4&&d>b.start-6&&d<b.end+6))return;
  let y=h.height(x,d)-(bush?.20:.41);
  const a=rng()*PI;
  (bush?bushes:trees).push({x,y,d,ht,span,type,a,f:bush?.55+rng()*.46:.47+rng()*.54});
  if(!bush&&type<2)trunks.push({x,y,d,ht});
  let img=assets[bush?'shrubs':'trees'].image;
  const iw=img.width/2,ih=img.height/2;
  ctx.save();ctx.translate(x,d);ctx.transform(.39,-.92,-1.05,-.46,0,0);
  ctx.globalAlpha=bush?.53:.63;
  ctx.drawImage(img,(type%2)*iw+1,Math.floor(type/2)*ih+1,iw-2,ih-2,-span*.5,-ht,span,ht);
  ctx.restore();
  let r=(bush?.54:.27)*span,g=ctx.createRadialGradient(x,d,0,x,d,r);
  g.addColorStop(0,'#1c2312cd');g.addColorStop(1,'#101f0a00');ctx.fillStyle=g;ctx.fillRect(x-r,d-r,2*r,2*r)
 }
 for(let s of [-1,1]){
  for(let row=0; row<5;row++)for(let d=-38+rng()*6;d<h.length+69;d+=5+rng()*5){
   let gap=h.width(d)+14+row*11+rng()*12;
   if(d<30)gap=17+row*10+rng()*10;
   if(d>h.length-38)gap=max(gap,33+row*8);
   let x=h.center(d)+s*gap;
   const type=rng()<.5?0:rng()<.5?1:rng()<.82?2:3;
   let ht=type===0?18+rng()*15:type===1?15+rng()*13:type===2?10+rng()*8:7+rng()*4;
   if(h.green(x,d)<12)continue;
   add(x,d,type,ht,ht*(type===0?.81:.91+rng()*.35));
   if(row<2){
    let t=rng()<.5?2:rng()<.6?0:rng()<.5?1:3;
    for(let k=0;k<6;k++)add(x-s*(5+rng()*4),d+k*1.55,t,1.25+rng()*1.85,3+rng()*2.8,true);
   }
  }
  for(let i=0;i<34;i++){
    let d=-6+rng()*25;
    add(s*(12+rng()*6+d*.24),d,i%6===0?1:i%4===0?3:i%5===0?2:0,1.3+rng()*1.25,2.4+rng()*2.5,true)
  }
 }
 for(let i=0;i<145;i++){
   let x=h.pinX+94*(rng()-.5),d=h.length+30+rng()*39;
   add(x,d,i%3,15+rng()*16,14+rng()*9)
 }
 for(let i=0;i<158;i++){
   let a=(rng()-.5)*3.95, r=23+rng()*10,x=h.pinX+sin(a)*r,d=h.length+cos(a)*r;
   if(h.green(x,d)>4)add(x,d,i%7===0?2:i%3===0?1:i%6===5?3:0,1.25+rng()*2.48,2.7+rng()*3.5,true);
 }
 for(let i=0;i<36;i++)add(90*(rng()-.5),-17-rng()*17,i%3,17+rng()*12,13+rng()*8);
 function leaves(list,atlas){
   const p=[],uv=[],ix=[],factors=[],flow=[],plane=[],centers=[];
   for(let q of list){
     for(let k=0;k<2;k++){
      let a=q.a+k*PI*.5,o=p.length/3;
      for(let j=0;j<=2;j++) for(let i=0;i<=4;i++){
       let t=i/4-.5,bend=t*t*.47*q.span;
       p.push(q.x+cos(a)*t*q.span-sin(a)*bend,q.y+j*.5*q.ht,-q.d+sin(a)*t*q.span+cos(a)*bend);
       uv.push(.003+.494*i/4+(q.type%2)*.5,.503+.494*j/2-Math.floor(q.type/2)*.5);
       centers.push(q.x,-q.d);plane.push(-sin(a),cos(a));factors.push(q.f*(.55+.25*j));flow.push(j*j*.25*q.ht);
       if(i<4&&j<2){let v=o+i+j*5;ix.push(v,v+1,v+6,v,v+6,v+5)}
      }
     }
   }
   const g=geo(p,ix,uv);g.setAttribute('axis',buffer(plane,2));g.setAttribute('planted',buffer(centers,2));g.setAttribute('shade',buffer(factors,1));g.setAttribute('flex',buffer(flow,1));
   const mat=new T.MeshBasicMaterial({map:atlas,alphaTest:.41,side:T.DoubleSide});
   mat.onBeforeCompile=s=>{
     s.uniforms.time=clock;
     s.vertexShader='uniform float time;attribute float flex,shade;attribute vec2 axis,planted;varying float sh,facing;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       vec2 ray=cameraPosition.xz-planted;
       float clearance=smoothstep(7.2,9.3,length(ray));
       facing=abs(dot(axis,normalize(ray)))*clearance;
       sh=shade; transformed.x += flex*(.0038*sin(time*1.31+position.z*.14)+.0023*cos(time*.72+position.x*.4));`);
     s.fragmentShader='varying float sh,facing;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
       if(facing<.31) discard; diffuseColor.rgb*=vec3(sh*.96,sh*1.02,sh*1.04);`)
   };
   mesh(root,g,mat);
 }
 h.trees=trees; leaves(trees,assets.trees); leaves(bushes,assets.shrubs);
 const trunk=new T.InstancedMesh(new T.CylinderGeometry(.13,.25,1,10),new T.MeshStandardMaterial({color:0x524033}),trunks.length);
 const temp=new T.Object3D();
 trunks.forEach(({x,y,d,ht},i)=>{temp.position.set(x,y+ht*.255,-d);temp.scale.set(ht*.037,ht*.51,ht*.037);temp.updateMatrix();trunk.setMatrixAt(i,temp.matrix)});
 trunk.material.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   if(length(cameraPosition.xz-instanceMatrix[3].xz)<7.65)gl_Position=vec4(2.,2.,2.,1.);`)};
 root.add(trunk);
 return new T.CanvasTexture(shade);
}
function fairways(root,h,assets,clock){
 const d0=-48,l=h.length+130,x0=-158,w=316,bounds={x0,d0,w,l};
 let shade=gardens(root,h,assets,bounds,clock);shade.anisotropy=4;
 let xy=[],index=[],dist=[],uv=[];
 // Smooth dense sampling around greens, bunkers and playable ground, coarse outside.
 let columns=[],rows=[];
 for(let i=-157;i<158;i+=abs(i)>98?3:abs(i-h.pinX)<38?.57:.83)columns.push(i);
 for(let d=d0;d<d0+l;d+=d<-11||d>h.length+34?2.45:d>h.length-46?.46:.96)rows.push(d);
 const N=columns.length;
 for(let j=0;j<rows.length;j++){
  const d=rows[j];for(let i=0;i<N;i++){
   const x=columns[i],n=i+N*j;
   xy.push(x,h.height(x,d),-d);uv.push((x-x0)/w,1-(d-d0)/l);
   dist.push(clamp(h.fairway(x,d),-6,32),clamp(h.green(x,d),-6,6),clamp(h.sand(x,d),-7,7),clamp(h.tee(x,d),-6,6));
   if(i&&j)index.push(n-N-1,n-N,n,n-N-1,n,n-1);
  }
 }
 const g=geo(xy,index,uv);g.setAttribute('dist',buffer(dist,4));g.computeVertexNormals();
 const mat=new T.MeshLambertMaterial({color:0xffffff});
 mat.userData.dispose=()=>shade.dispose();
 mat.onBeforeCompile=s=>{
   s.uniforms.grassMap={value:assets.grass};s.uniforms.shadeMap={value:shade};
   s.vertexShader='attribute vec4 dist; varying vec4 sd; varying vec2 turf,coord;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     sd=dist;turf=position.xz;coord=uv;`);
   s.fragmentShader=`uniform sampler2D grassMap,shadeMap; varying vec4 sd; varying vec2 turf,coord;
    float field(float d){float aa=max(fwidth(d)*.62,.038);return 1.-smoothstep(-aa,aa,d);}
    `+s.fragmentShader.replace('#include <color_fragment>',`
     float fair=field(sd.x),gr=field(sd.y),bunker=field(sd.z),tee=field(sd.w);
     float n1=texture2D(grassMap,turf*.414).g;
     float n2=texture2D(grassMap,turf.yx*.073).g;
     float n3=texture2D(grassMap,turf*.016).g;
     float grain=(n1-.45)*1.13+(n2-.45)*.55+(n3-.45)*.58;
     float stripe=sin(dot(turf,vec2(.301,.18)));
     float crossCut=sin(dot(turf,vec2(-.19,.359)));
     vec3 rough=mix(vec3(.163,.308,.045),vec3(.062,.156,.033),smoothstep(4.,28.,sd.x));
     vec3 shortGrass=vec3(.164,.352,.058)*(.89+.19*smoothstep(-.13,.13,stripe)+.13*smoothstep(-.1,.1,crossCut));
     vec3 green=vec3(.284,.477,.082)*(1.+.022*sin(turf.x*1.33));
     vec3 c=mix(rough,shortGrass,fair);
     c=mix(c,vec3(.161,.315,.046),field(sd.y-1.6));
     c=mix(c,green,gr);
     c=mix(c,shortGrass*1.04,tee);
     c*=1.+grain*(1.55-.53*fair-.44*gr-.22*tee);
     c*=1.-.33*exp(-abs(sd.z-.11)*3.);
     vec3 sand=vec3(.805,.741,.618)*(1.+grain*.33+.022*sin(87.*sd.z))*(.68+.34*smoothstep(.0,1.1,-sd.z));
     c=mix(c,sand,bunker);
     float shade=texture2D(shadeMap,coord).r;
     diffuseColor.rgb=c*mix(vec3(.29,.36,.48),vec3(1.),smoothstep(.0,.99,shade));`)
 };
 mesh(root,g,mat).receiveShadow=true;
 // Match triangle interpolation when resting the ball and shoes on a slope.
 function lower(a,k){let lo=0,hi=a.length-1;while(hi-lo>1){let m=(hi+lo)>>1;if(k<a[m])hi=m;else lo=m}return lo}
 return (x,d)=>{
  let i=lower(columns,x),j=lower(rows,d),n=(i+N*j)*3+1;
  let a=(x-columns[i])/(columns[i+1]-columns[i]),b=(d-rows[j])/(rows[j+1]-rows[j]);
  const y=xy[n],end=xy[n+3*N+3];
  return a>b?y*(1-a)+xy[n+3]*(a-b)+end*b:y*(1-b)+xy[n+3*N]*(b-a)+end*a;
 };
}


function marker(root,h,ground){
 const x=h.pinX,z=-h.length,y=ground(x,-z),r=new T.Group();root.add(r);r.position.set(x,y,z);
 const m=(c)=>new T.MeshStandardMaterial({color:c,side:T.DoubleSide});
 let cup=mesh(r,new T.CircleGeometry(.058,40),new T.MeshBasicMaterial({color:0x151b12}),0,.006,0);cup.rotation.x=-PI/2;
 let pole=mesh(r,new T.CylinderGeometry(.010,.012,2.24,14),m(0xf5c321),0,1.13,0);pole.castShadow=true;
 const cloth=mesh(r,new T.PlaneGeometry(.61,.39,24,8),m(0xffcb16),.31,2.04,0);
 const a=cloth.geometry.attributes.position;
 const wind=h.wind[0]<0?-1:1;
 return t=>{cloth.position.x=.31*wind;cloth.rotation.y=wind<0?PI:0;for(let i=0;i<a.count;i++){let x=a.getX(i)+.305;a.setZ(i,x*.15*sin(14*x-t*4.5+a.getY(i)*3)+x*.08*sin(4*x+t*2.7))}a.needsUpdate=true;cloth.geometry.computeVertexNormals()}
}
function smallGrass(group,ground,h,b){
 clear(group);
 let p=[],cols=[],rng=rand(h.number*127);
 for(let i=0;i<12200;i++){
  const a=rng()*2*PI,r=.05+sqrt(rng())*4.8,x=b.x+r*sin(a),d=b.d+r*cos(a),lie=h.lie(x,d);
  if(lie==='sand'||lie==='water'||lie==='green')continue;
  const y=ground(x,d)-.003,len=(lie==='rough'?.068:.018)*(.6+rng()*.6),w=.002+rng()*.004;
  let c=.55+rng()*.66,j=rng()*.02-.01;
  p.push(x-w,y,-d+j*.55,x+w,y,-d-j*.55,x+j,y+len,-d-.008);
  cols.push(.11*c,.22*c,.026*c,.13*c,.25*c,.026*c,.37*c,.551*c,.091*c)
 }
 if(p.length){
  let g=geo(p);g.setAttribute('color',buffer(cols,3));g.computeVertexNormals();
  mesh(group,g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
 }
}
function shadowBlob(root,w,l,opacity){
 let c=canvas(96,96),ctx=c.getContext('2d'),gr=ctx.createRadialGradient(48,48,1,48,48,47);
 gr.addColorStop(0,'#000');gr.addColorStop(.52,'#0008');gr.addColorStop(1,'#0000');ctx.fillStyle=gr;ctx.fillRect(0,0,96,96);
 const o=mesh(root,new T.PlaneGeometry(w,l),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:0x141c14,opacity,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
 o.rotation.x=-PI/2;return o;
}
function newBall(scene){
 let g=new T.SphereGeometry(.02135,112,72);
 const p=g.attributes.position,q=V(),centers=[];
 for(let i=0;i<332;i++){
   let phi=i*2.399963,cy=2*i/332-1,r=sqrt(1-cy*cy);
   centers.push(V(r*cos(phi),cy,r*sin(phi)));
 }
 for(let i=0;i<p.count;i++){
   q.fromBufferAttribute(p,i).normalize();let nd=.996;
   for(let c of centers)nd=max(nd,c.dot(q));
   q.multiplyScalar(.02135-.00032*((nd-.996)/.004)**2);p.setXYZ(i,q.x,q.y,q.z);
 }
 g.computeVertexNormals();
 let ball=mesh(scene,g,new T.MeshStandardMaterial({color:0xffffff,emissive:0x454239,roughness:.36}));
 ball.castShadow=true;return ball
}
function skyDome(scene,assets){
 const g=new T.SphereGeometry(1020,80,40);
 const sky=mesh(scene,g,new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{tex:{value:assets.sky}},vertexShader:`varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 dir;uniform sampler2D tex;
 void main(){vec3 v=normalize(dir);float phi=atan(v.x,-v.z)*.31831+.5;
 vec3 c=texture2D(tex,vec2(phi,clamp(.142+asin(v.y)*.994,.004,.994))).rgb;
 float sun=max(0.,dot(normalize(vec3(-.84,.85,.39)),v));
 c+=vec3(1.,.88,.64)*(.24*pow(sun,8.)+.7*pow(sun,96.)+2.*pow(sun,1200.));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}));
 sky.renderOrder=-99;sky.frustumCulled=false;return sky
}
window.loadGarden=async function(element){
 const renderer=new T.WebGLRenderer({canvas:element,antialias:true,powerPreference:'high-performance',alpha:false});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.045,1340),clock={value:0};
 scene.background=new T.Color(0xc3dfe9);scene.fog=new T.FogExp2(0xcadcd9,.00202);
 const loader=new T.TextureLoader(),assets={};
 await Promise.all(['grass','sky','trees','shrubs'].map(async name=>{
   let tex=await loader.loadAsync(window.art(name));assets[name]=tex;
   if(name!=='grass')tex.colorSpace=T.SRGBColorSpace;
   if(name==='grass'){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=min(12,renderer.capabilities.getMaxAnisotropy())}
   if(name==='sky')tex.wrapS=T.MirroredRepeatWrapping;
 }));
 const sky=skyDome(scene,assets),mirror=planar(scene,camera,renderer,sky);
 // Filter an outdoor reflection probe for the polished metals and cart body.
 let pm=new T.PMREMGenerator(renderer),env=assets.sky.clone();env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true;
 scene.environment=pm.fromEquirectangular(env).texture;env.dispose();pm.dispose();
 const sun=new T.DirectionalLight(0xffefd0,2.68);sun.castShadow=true;
 sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-4,right:4,bottom:-4,top:4,near:1,far:45});
 sun.shadow.bias=-.00015;sun.shadow.normalBias=.007;
 scene.add(sun,sun.target,new T.HemisphereLight(0xfff8e5,0xa9a67c,1.36));
 const course=new T.Group(),tufts=new T.Group(),golfer=makeGolfer(T),cart=makeCart(T),ball=newBall(scene),shadow=shadowBlob(scene,.11,.08,.8);
 const feet=shadowBlob(scene,.76,1.14,.42),wheels=shadowBlob(scene,2.25,3.54,.69);
 scene.add(course,tufts,golfer.root,cart.root);
 // Subtle procedural cloth normal and fibre variation on the moving kit.
 const textile=new Set();
 golfer.root.traverse(o=>{if(o.isMesh&&o.material?.roughness>.74)textile.add(o.material)});
 for(const m of textile){
  m.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 fabric;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n fabric=position;');
   s.fragmentShader='varying vec3 fabric;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float twill=sin(dot(fabric,vec3(716.,832.,650.)))*sin(dot(fabric,vec3(650.,-761.,692.))); diffuseColor.rgb*=1.0+twill*.06;');
  }
 }
 const guide=mesh(scene,new T.RingGeometry(.79,1,64),new T.MeshBasicMaterial({color:0xffdc64,transparent:true,opacity:.83,side:T.DoubleSide,depthWrite:false}));
 guide.rotation.x=-PI/2;
 const lineGeo=geo(new Float32Array(3*60));
 const rollLine=new T.LineSegments(lineGeo,new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.66,depthWrite:false}));
 rollLine.frustumCulled=false;rollLine.visible=false;scene.add(rollLine);
 function puttLine(b,ang,dist){
  rollLine.visible=dist>.25;if(!rollLine.visible)return;
  const attr=lineGeo.attributes.position;
  for(let i=0;i<60;i++){
    const r=(.04+.95*i/60)*dist,x=b.x+r*sin(ang),d=b.d+r*cos(ang);
    attr.setXYZ(i,x,ground(x,d)+.019,-d)
  }
  attr.needsUpdate=true
 }
 const particles=new T.InstancedMesh(new T.SphereGeometry(1,6,5),new T.MeshBasicMaterial({color:0xe4f6fb,transparent:true,opacity:.78}),68);
 particles.frustumCulled=false;particles.visible=false;scene.add(particles);
 const ring=mesh(scene,new T.RingGeometry(.947,1,80),new T.MeshBasicMaterial({color:0xe1fafc,transparent:true,opacity:.54,depthWrite:false}));
 ring.rotation.x=-PI/2;ring.visible=false;
 let fxTime=0;
 function spray(x,d,water,angle=0){
  particles.position.set(x,water?h.ponds[0].level+.01:ground(x,d)+.02,-d);particles.visible=true;
  ring.position.copy(particles.position);ring.visible=water;particles.material.color.set(water?0xe4f6fb:0xe6d9bb);
  fxTime=0;particles.userData={angle,water};
 }
 const drop=new T.Object3D();
 function effects(dt){
   if(!particles.visible)return;
   fxTime+=dt;let t=fxTime;
   const {angle,water}=particles.userData;
   const rng=rand(6842);
   for(let i=0;i<particles.count;i++){
    let a=water?i*2.39:angle+rng()*.91-.455,v=water?.25+rng()*1.45:1.55+rng()*3.2;
    let vy=(water?1.55:.26)+rng()*(water?3.7:3.1),y=vy*t-4.9*t*t;
    let size=(water?.024:.008)*(.53+rng());
    drop.position.set(sin(a)*v*t,y,-cos(a)*v*t);drop.scale.set(size,size*(1+abs(vy-9.8*t)*.46),size);
    if(y<=0)drop.scale.setScalar(0);drop.updateMatrix();particles.setMatrixAt(i,drop.matrix)
   }
   particles.instanceMatrix.needsUpdate=true;ring.scale.setScalar(.12+1.6*t);ring.material.opacity=max(0,.64-t*.51);
   if(t>1.3)particles.visible=ring.visible=false
 }
 const trail=new T.Line(geo(new Float32Array(3*110)),new T.LineBasicMaterial({color:0xffe6a3,transparent:true,opacity:.91,depthWrite:false}));trail.frustumCulled=false;scene.add(trail);
 let water,h,ground,flutter,frame=0,quality=1,avg=0;
 function resize(){
  let w=innerWidth,h=innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();
  renderer.setPixelRatio(clamp(min(devicePixelRatio||1.25,2.25,Math.sqrt(4.4e6/(w*h)))*quality,1,2.25));renderer.setSize(w,h,false);
 }
 resize();addEventListener('resize',resize);
 function setHole(hole){
  if(h===hole)return;
  clear(course);clear(tufts);h=hole;ground=fairways(course,h,assets,clock);
  water=waterLayer(course,h,mirror,assets,clock);makeBridge(course,h,assets);flutter=marker(course,h,ground);
  for(let s of [-1,1]){
    let m=mesh(course,new T.SphereGeometry(.082,32,20),new T.MeshStandardMaterial({color:0xb6923d,metalness:.63,roughness:.29}),s*2.55,.062,0);m.castShadow=true;
    mesh(course,new T.CylinderGeometry(.065,.078,.044,32),new T.MeshStandardMaterial({color:0x143d2f}),s*2.55,.021,0);
  }
  if(h.number<18){
    const teeX=h.pinX+(h.number%2?17:-17),d=h.length+26;
    const c=canvas(256,144),ctx=c.getContext('2d');ctx.fillStyle='#15382b';ctx.fillRect(0,0,256,144);ctx.strokeStyle='#ffdf88';ctx.lineWidth=4;ctx.strokeRect(6,6,244,132);
    ctx.fillStyle='#ffdf88';ctx.textAlign='center';ctx.font='bold 30px Helvetica, sans-serif';ctx.fillText('NÄSTA TEE',128,46);ctx.fillStyle='white';ctx.font='78px Georgia, serif';ctx.fillText(String(h.number+1),128,120);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    const m=new T.MeshStandardMaterial({map:tex,roughness:.65});m.userData.dispose=()=>tex.dispose();
    const y=ground(teeX,d);
    let sign=mesh(course,new T.BoxGeometry(1.42,.8,.075),m,teeX,y+1.12,-d);
    sign.rotation.y=h.number%2?-.56:.56;
    mesh(course,new T.CylinderGeometry(.057,.071,1.1,14),new T.MeshStandardMaterial({color:0x473225}),teeX,y+.43,-d);
  }
  frame=0;trail.visible=false;guide.visible=false
 }
 function slope(obj,x,d,a,dy=0){
  let y=ground(x,d)+dy,c=cos(a),s=sin(a);
  obj.position.set(x,y,-d);obj.rotation.order='YXZ';
  obj.rotation.y=-a;
  obj.rotation.x=Math.atan2(ground(x+s*.3,d+c*.3)-ground(x-s*.3,d-c*.3),.6);
  obj.rotation.z=Math.atan2(ground(x+c*.3,d-s*.3)-ground(x-c*.3,d+s*.3),.6);
 }
 function place(b){
  rollLine.visible=particles.visible=ring.visible=false;
  smallGrass(tufts,ground,h,b);
  ball.position.set(b.x,ground(b.x,b.d)+.02135,-b.d);ball.scale.setScalar(1);
  shadow.position.set(b.x,ground(b.x,b.d)+.003,-b.d);
  trail.visible=false;guide.visible=false;golfer.root.visible=feet.visible=tufts.visible=ball.visible=shadow.visible=true;
 }
 function pose(b,angle,t,type,power){
  slope(golfer.root,b.x,b.d,angle);golfer.pose(t,type,power);
  const x=b.x-.81*cos(angle),d=b.d+.81*sin(angle);
  feet.position.set(x,ground(x,d)+.009,-d);feet.rotation.order='YXZ';feet.rotation.y=-angle;
  sun.target.position.copy(golfer.root.position);
 }
 function drive(c,dt){
  let r=cart.root,x=c.x,d=c.d,a=c.angle;
  let top=(x,d)=>h.deck(x,d)??ground(x,d);
  const delta=(u,v)=>top(x+u,d+v)-top(x-u,d-v);
  r.position.set(x,top(x,d)+.002,-d);r.rotation.order='YXZ';r.rotation.y=-a;
  r.rotation.x=clamp(Math.atan2(delta(sin(a)*.67,cos(a)*.67),1.34),-.34,.34);
  r.rotation.z=clamp(Math.atan2(delta(cos(a)*.45,-sin(a)*.45),.9),-.34,.34);
  cart.drive(c.speed,c.steer,dt);wheels.position.copy(r.position);wheels.position.y+=.014;wheels.rotation.copy(r.rotation);wheels.rotateX(-PI/2);sun.target.position.copy(r.position);
 }
 function setDriving(yes){cart.root.visible=wheels.visible=yes;golfer.root.visible=feet.visible=tufts.visible=!yes;guide.visible=trail.visible=false}
 setDriving(false);
 function track(p,path,idx){
  let y=ground(p.x,p.d);
  ball.position.set(p.x,max(p.y,y+.0215),-p.d);
  shadow.position.set(p.x,y+.006,-p.d);shadow.scale.setScalar(clamp(camera.position.distanceTo(ball.position)*.17,1,6));
  ball.scale.setScalar(clamp(camera.position.distanceTo(ball.position)*.135,1,7));ball.rotation.x-=.4;
  let start=max(0,idx-108),attr=trail.geometry.attributes.position;
  for(let j=start;j<=idx;j++){let v=path[j];attr.setXYZ(j-start,v.x,v.y,-v.d)}
  attr.needsUpdate=true;trail.visible=idx>1&&p.y-y>.2;trail.geometry.setDrawRange(0,idx-start+1)
 }
 function render(t,dt){
   clock.value=t;effects(dt);flutter(t);sky.position.copy(camera.position);sun.position.copy(sun.target.position).add(V(-12,13,6));
   if(water&&(frame%2===0||camera.position.distanceToSquared(ball.position)<25))mirror.reflect(water,h.ponds[0].level);
   renderer.render(scene,camera);frame++;avg=.96*avg+.04*dt;
   if(frame%120===0&&avg>.033&&quality>.7){quality-=.1;resize()}
 }
 return {scene,camera,ball,shadow,puttLine,spray,cart:cart.root,golfer:golfer.root,feet,guide,setHole,place,pose,drive,setDriving,track,render,ground:(x,d)=>ground(x,d),aim(x,d,r){guide.position.set(x,max(ground(x,d),h.water(x,d)<0?h.ponds[0].level:-100)+.18,-d);guide.scale.setScalar(r);guide.visible=true}};
};
})();
