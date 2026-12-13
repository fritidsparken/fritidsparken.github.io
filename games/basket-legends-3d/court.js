'use strict';
let seed=84;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function courtTexture(id){
 const [, ,base,trim,city]=locations[id], inside=id<4;
 return paint(2048,4096,(c,w,h)=>{
 c.translate(1024,512);c.scale(120,120);
 c.fillStyle=inside?'#dca864':['#6e746f','#77acae','#414c6e','#cf8876'][id-4];c.fillRect(-10,-5,20,36);
 if(inside){
 const n=surfaces.image.width/2-5;
 if(id===3){
 for(let x=-10;x<10;x++)for(let y=-5;y<31;y++){
 c.save();c.translate(x+.5,y+.5);if((x+y)%2)c.rotate(PI/2);
 c.drawImage(surfaces.image,2+rand()*n*.56,2+rand()*n*.6,n*.39,n*.36,-.502,-.502,1.005,1.005);
 c.fillStyle=rand()<.5?'#5c240e26':'#ffeeae1e';c.fillRect(-.5,-.5,1,1);
 c.strokeStyle='#35180658';c.lineWidth=.006;c.strokeRect(-.5,-.5,1,1);
 c.restore()
 }
 }else{
 for(let y=-5;y<31;y+=3.8)for(let x=-11-rand()*5;x<9;x+=5.2){
 c.drawImage(surfaces.image,2,2,n,n,x,y,5.21,3.81)
 }
 c.fillStyle=['#fff5ce2a','#ffca6010','#902d0d10'][id];c.fillRect(-10,-5,20,36)
 }
 }
 c.fillStyle=base;c.fillRect(-9,-5,18,3.425);c.fillRect(-9,27.076,18,4);
 for(let s of [-1,1])c.fillRect(s*7.62,-2,s*2,30);
 const arc=(x,y,r,a=0,b=2*PI)=>{c.beginPath();c.arc(x,y,r,a,b);c.stroke()};
 const path=(...a)=>{c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.stroke()};
 c.textAlign='center';c.textBaseline='middle';
 for(let end=0;end<2;end++){
 c.save();if(end){c.translate(0,25.5016);c.rotate(PI)}
 c.fillStyle='#fff';c.font='bold .78px Barlow';c.save();c.scale(.01,.01);c.font='bold 80px Barlow';c.fillText(city.split('').join(' '),0,-224);c.restore();
 c.fillStyle=base;c.globalAlpha=inside?.91:.84;c.fillRect(-2.4384,-1.575,4.8768,5.7912);c.globalAlpha=1;
 c.strokeStyle='#fff9eb';c.lineWidth=.051;c.strokeRect(-7.62,-1.575,15.24,14.326);
 c.strokeRect(-2.4384,-1.575,4.8768,5.7912);arc(0,4.216,1.829,0,PI);
 c.setLineDash([.38,.29]);arc(0,4.216,1.829,PI,2*PI);c.setLineDash([]);
 for(let s of [-1,1]){
 path(1.829*s,-1.575,1.829*s,4.216);path(1.219*s,-.38,1.219*s,0);
 for(let z of [.54,1.76,2.68,3.6])path(s*2.44,z,s*2.64,z);
 path(s*6.706,-1.575,s*6.706,Math.sqrt(7.239**2-6.706**2))
 }
 const ang=Math.acos(6.706/7.239);
 arc(0,0,7.239,ang,PI-ang);arc(0,0,1.219,0,PI);
 c.strokeStyle=trim;c.lineWidth=.08;c.strokeRect(-7.71,-1.66,15.42,14.411);
 c.restore()
 }
 c.translate(0,12.75);c.fillStyle=base;c.beginPath();c.arc(0,0,2.1,0,PI*2);c.fill();c.strokeStyle=trim;c.lineWidth=.09;arc(0,0,1.98);c.strokeStyle='white';c.lineWidth=.035;arc(0,0,1.829);
 c.scale(.01,.01);c.fillStyle='white';c.font='italic 100px Barlow';c.fillText('LEGENDS',0,0);
 c.resetTransform();
 if(!inside){
 c.globalCompositeOperation='overlay';c.globalAlpha=.54;
 const n=surfaces.image.width/2;
 for(let y=0;y<h;y+=512)for(let x=0;x<w;x+=512)
 c.drawImage(surfaces.image,n+2,2,n-5,n-5,x,y,512,512)
 }
 // Fine scuffs over the markings are denser along the lane and arcs.
 c.globalAlpha=1;c.globalCompositeOperation='source-over';
 for(let i=0;i<3200;i++){
 const x=rand()*w,y=rand()*h;
 if(x<350||x>w-350)continue;
 c.strokeStyle=i%3?'#1e193310':'#fffde614';
 c.beginPath();c.arc(x,y,rand()*21+3,rand()*3,rand()*3+.24);c.stroke()
 }
 })
}
const mirror=new T.WebGLRenderTarget(640,360,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),reflectionCam=camera.clone();
const grain=noiseNormal(512,80);grain.repeat.set(5,10);
function court(p,id){
 const m=mat(0xffffff,{map:courtTexture(id),normalMap:grain,normalScale:new T.Vector2(.27,.27),roughness:id<4?.32:.94});
 if(id<4)m.onBeforeCompile=s=>{
 s.uniforms.reflected={value:mirror.texture};
 s.vertexShader='varying vec4 screen;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nscreen=gl_Position;');
 s.fragmentShader='uniform sampler2D reflected; varying vec4 screen;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 proj=screen.xy/screen.w*vec2(.5,-.5)+.5;
 float f=1.-abs(dot(normal,normalize(vViewPosition)));
 vec2 ripples=(texture2D(normalMap,vNormalMapUv).xy-.5)*vec2(.014,.044);
 vec3 refl=texture2D(reflected,proj+ripples,1.85).rgb;
 vec2 p=(vMapUv-vec2(.5,.875))*vec2(17.06,34.13);
 float pool=smoothstep(.0,1.,1.-length(p*vec2(.12,.077)));
 outgoingLight*=.73+.43*pool;
 vec3 viewRay=inverseTransformDirection(normalize(-vViewPosition),viewMatrix);
 vec2 lightSpot=normalize(vec2(viewRay.x,viewRay.z));
 float glints=pow(max(0.,cos(atan(lightSpot.x,lightSpot.y)*12.)),24.);
 outgoingLight+=vec3(.62,.69,.79)*glints*pow(f,4.)*clamp(.65+ripples.y*32.,.14,1.);
 outgoingLight=mix(outgoingLight,min(refl,vec3(1.)),.058+.33*f*f);
 #include <opaque_fragment>`)
 };
 if(id===6)m.onBeforeCompile=s=>{
 // A broad specular lobe follows the sunset across rough concrete.
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 ray=inverseTransformDirection(normalize(-vViewPosition),viewMatrix);
 vec3 dir=normalize(vec3(ray.x,.0001,ray.z));
 float scatter=texture2D(normalMap,vNormalMapUv).x;
 float sunset=pow(max(0.,dot(dir,normalize(vec3(.218,0.,-.963)))),32.);
 float blue=pow(max(0.,dot(dir,normalize(vec3(-.72,0.,-.68)))),12.);
 float graze=pow(max(0.,1.+ray.y),3.);
 vec3 city=vec3(.042,.057,.206)+vec3(1.,.207,.067)*sunset+vec3(.065,.127,.48)*blue;
 outgoingLight+=city*graze*(.21+.53*scatter);
 #include <opaque_fragment>`)
 };
 courtMesh=plane(p,m,0,0,12.8,2048/120,4096/120);courtMesh.rotation.x=-PI/2;courtMesh.receiveShadow=true;
}
let courtMesh,courtBase;
function reflect(){
 courtBase.visible=courtMesh.visible=false;
 reflectionCam.copy(camera);reflectionCam.position.y*=-1;let d=camera.getWorldDirection(V());d.y*=-1;reflectionCam.lookAt(d.add(reflectionCam.position));
 renderer.setRenderTarget(mirror);renderer.shadowMap.autoUpdate=false;renderer.render(S,reflectionCam);renderer.shadowMap.autoUpdate=true;renderer.setRenderTarget(null);courtBase.visible=courtMesh.visible=true
}
const white=flat(0xfffcf4),steel=mat(0x54637a,{roughness:.37,metalness:.36}),dark=mat(0x101729),orange=mat(0xff410b,{emissive:0xe32a02,roughness:.25});
const post=group(S),hoopH=3.048;
function makeHoop(root){
 const glass=mat(0xbde7ff,{roughness:.16,transparent:true,opacity:.145,side:T.DoubleSide,depthWrite:false});
 contact(root,2.4,3.8,.89).position.z=-2.76;
 box(root,dark,0,.39,-2.76,.94,.78,1.8);
 for(let side of [-1,1]){
 box(root,steel,side*.457,.17,-2.76,.034,.057,1.83);
 box(root,steel,side*.458,.748,-2.76,.04,.034,1.84);
 box(root,steel,side*.46,.46,-1.89,.036,.58,.04);
 box(root,orange,side*.323,.63,-1.851,.18,.027,.02)
 }
 box(root,dark,0,1.06,-2.25,.48,1.64,.52);
 const badge=flat(0xffffff,{map:paint(256,768,(c,w,h)=>{
 c.fillStyle='#19283c';c.fillRect(0,0,w,h);c.fillStyle='#fc682f';
 for(let i=0;i<3;i++){c.beginPath();c.moveTo(0,i*69);c.lineTo(w,i*69+74);c.lineTo(w,i*69+110);c.lineTo(0,i*69+36);c.fill()}
 c.translate(128,465);c.rotate(-PI/2);c.fillStyle='#f9ebce';c.font='italic bold 131px sans-serif';c.textAlign='center';c.fillText('LEGENDS',0,45,468)
 })});
 plane(root,badge,0,1.06,-1.981,.467,1.595);
 for(let s of [-1,1])plane(root,badge,s*.247,1.06,-2.25,.504,1.595).rotation.y=s*PI/2;
 box(root,steel,0,2.04,-2.25,.33,1.26,.32);
 for(let s of [-1,1]){
 rod(root,steel,V(s*.14,2.51,-2.25),V(s*.14,3.19,-.45),.073);
 rod(root,steel,V(s*.14,1.84,-2.25),V(s*.14,3.1,-.46),.055);
 rod(root,dark,V(s*.14,2.69,-1.82),V(s*.78,3.89,-.424),.031);
 box(root,dark,s*.846,3.43,-.431,.04,1.03,.055);
 for(let y of [2.993,3.87])egg(root,steel,s*.833,y,-.378,.025,.025,.012)
 }
 box(root,dark,0,3.04,-.48,.45,.28,.14);
 plane(root,glass,0,3.429,-.386,1.829,1.067);
 function rect(w,h,y,t,z,m){for(let s of [-1,1]){
 box(root,m,0,y+s*h/2,z,w+t,t,.022);
 box(root,m,s*w/2,y,z,t,h,.022)
 }}
 rect(1.81,1.06,3.429,.04,-.41,dark);rect(1.715,.956,3.429,.039,-.379,white);rect(.56,.41,3.27,.041,-.372,white);
 box(root,dark,0,2.89,-.39,1.86,.084,.093);
 box(root,orange,0,3.021,-.305,.17,.061,.17);box(root,orange,0,2.976,-.36,.18,.145,.037);
 let ring=make(root,new T.TorusGeometry(.238,.010,12,80),orange,0,3.038,0);ring.rotation.x=PI/2;
 for(let i=0;i<12;i++)egg(root,orange,sin(i*PI/6)*.234,3.019,cos(i*PI/6)*.234,.01,.014,.01);
 batch(root);
 root.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true})
}
makeHoop(post);
const farPost=post.clone();S.add(farPost);farPost.position.z=25.5016;farPost.rotation.y=PI;
const twine=flat(0xfff9ea,{side:T.DoubleSide}),net=new T.BufferGeometry(),nets=[];
for(let j=0;j<9;j++)for(let i=0;i<12;i++)for(let s of [-1,1])nets.push([j,i*2+j,s]);
const vertices=new T.BufferAttribute(new Float32Array(nets.length*36),3);net.setAttribute('position',vertices);
let meshNet=make(S,net,twine);meshNet.frustumCulled=false;
function flex(depth,dx,dz,flutter){
 let n=0;
 function knot(j,i){
 let t=j/9,a=i*PI/12,r=.233-.132*Math.pow(t,.69)+.019*t**5;
 let stretch=Math.exp(-((t-depth)**2)*14),shift=stretch*min(1,t*3);
 r=max(r,(.148+.014*flutter)*stretch);
 return V(sin(a)*r+dx*shift+flutter*t*.026,3.02-.435*t-.062*t*stretch,cos(a)*r+dz*shift)
 }
 for(let [j,i,s] of nets){
 const a=knot(j,i),b=knot(j+1,i+s),r=j<2?.0045:.0026;
 for(let d=0;d<2;d++)for(let k of [0,1,2,2,1,3]){
 let p=k<2?a:b,u=k%2?r:-r;vertices.setXYZ(n++,p.x+(d?0:u),p.y,p.z+(d?u:0))
 }}
 vertices.needsUpdate=true
}
flex(-2,0,0,0);const backNet=make(farPost,net.clone(),twine);
