const T=THREE,$=s=>document.querySelector(s),V=(...v)=>new T.Vector3(...v),clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b),
 forward=a=>V(-Math.sin(a),0,-Math.cos(a)),right=a=>V(Math.cos(a),0,-Math.sin(a));
let time=0,seed=15461;
function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[Math.floor(rnd()*a.length)],rgb=h=>new T.Color(h).convertLinearToSRGB();
let settings={assist:true,quality:matchMedia('(pointer:coarse)').matches?1:2,env:1,rain:false,mist:false,reflect:true,suit:0,sound:true,music:true,records:{},wins:[]};
try{Object.assign(settings,JSON.parse(localStorage.getItem('skySwing.v1')))}catch{}
function save(){try{localStorage.setItem('skySwing.v1',JSON.stringify(settings))}catch{}}
const renderer=new T.WebGLRenderer({canvas:$('#world'),alpha:false,antialias:false,powerPreference:'high-performance'}),
 scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.065,4900),loader=new T.TextureLoader();
const surfaces=[];
function cityTexture(url){
 let tex;
 surfaces.push(new Promise((resolve,reject)=>{tex=loader.load(url,resolve,undefined,reject)}));
 return tex
}
const skyTex=cityTexture('cirrus.webp'),grainTex=cityTexture('grain.webp'),baysTex=cityTexture('bays.webp');
skyTex.wrapS=grainTex.wrapS=grainTex.wrapT=T.RepeatWrapping;
baysTex.anisotropy=grainTex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
const ambient=new T.HemisphereLight(0xfffaff,0xb6b8ff,1.35),sun=new T.DirectionalLight(0xffebce,2.4);
scene.add(ambient,sun);
const themes=[
 ['Soluppgång',0x5684ae,0xffd5a5,0xc0ad9e,0xffc183,0x8994ac,.29,.07],
 ['Klar dag',0x3886c7,0xf6ebd9,0xc3ced4,0xffedcf,0xaec1e2,1.04,0],
 ['Solnedgång',0x5c6286,0xffb489,0xc59483,0xffa364,0x8981a1,.20,.30],
 ['Neonnatt',0x071329,0x595675,0x3c465e,0x73a8ef,0x444867,.42,1]
];
const U={bays:{value:baysTex},grain:{value:grainTex},blocks:{value:null},quality:{value:settings.quality},texelSize:{value:0},clock:{value:0},cloud:{value:skyTex},ray:{value:V()},fog:{value:0},wet:{value:0},night:{value:0},reflection:{value:1},shadeTex:{value:null},shadowMat:{value:new T.Matrix4()},shadowOn:{value:0}};
for(let k of ['topColor','horizon','haze','sunColor','shade'])U[k]={value:new T.Color()};
const sky=new T.Mesh(new T.SphereGeometry(4100,40,26),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:outdoor+'varying vec3 dir;void main(){gl_FragColor=vec4(skyColor(normalize(dir)),1.);}'}));
sky.renderOrder=10;scene.add(sky);
const cityMat=new T.ShaderMaterial({uniforms:U,
 vertexShader:`attribute vec3 paint;attribute float mode;
 varying vec3 P,N,C;varying vec2 st;varying float kind;
 void main(){P=position;N=normal;C=paint;kind=mode;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:outdoor+architecture});
// The far shoreline is always hundreds of metres away. Light and haze per vertex.
const shorelineMat=new T.ShaderMaterial({uniforms:U,
 vertexShader:outdoor+`
  attribute vec3 paint;attribute float mode;
  varying vec3 tint;varying vec2 panes;varying float lights;
  void main(){
   vec3 d=position-cameraPosition;
   float dist=length(d),direct=max(0.,dot(normal,ray));
   vec3 c=paint*lightAt(normal,direct,.78);
   tint=aerial(c*(mode>20.?.75:.87),dist,d/dist);
   lights=mode>20.?night*exp(-dist*.00135):0.;
   panes=uv;
   gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
  }`,
 fragmentShader:`
  varying vec3 tint;varying vec2 panes;varying float lights;
  void main(){
   vec2 i=floor(panes);
   float square=step(.73,fract(52.982*fract(dot(i,vec2(.06711,.005837)))));
   gl_FragColor=vec4(tint+vec3(.69,.46,.31)*square*lights,1.);
  }`});
const target=new T.WebGLRenderTarget(1,1),screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
const post={sunUV:{value:new T.Vector3()},tex:{value:target.texture},pixel:{value:new T.Vector2()},speed:{value:0},quality:{value:2},t:U.clock,wet:U.wet};
screen.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:post,
 vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D tex;uniform vec2 pixel;uniform vec3 sunUV; uniform float speed,quality,t,wet;varying vec2 st;
 float noise(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.54);}
 void main(){
 vec2 d=st-.5;float r=dot(d,d);
 vec3 c=texture2D(tex,st).rgb;
 if(quality>.5&&quality<1.5){
  // On touch devices without MSAA, smooth hard edges along their tangent.
  vec3 weights=vec3(.299,.587,.114);
  float x0=dot(texture2D(tex,st-vec2(pixel.x,0.)).rgb,weights);
  float x1=dot(texture2D(tex,st+vec2(pixel.x,0.)).rgb,weights);
  float y0=dot(texture2D(tex,st-vec2(0.,pixel.y)).rgb,weights);
  float y1=dot(texture2D(tex,st+vec2(0.,pixel.y)).rgb,weights);
  vec2 slope=vec2(y1-y0,x0-x1);
  float edge=smoothstep(.094,.36,length(slope));
  vec2 stepUV=pixel*slope/(length(slope)+.045);
  vec3 filtered=(texture2D(tex,st-stepUV).rgb+texture2D(tex,st+stepUV).rgb)*.5;
  c=mix(c,filtered,edge*.61);
 }
 if(quality>0.){
  vec3 bloom=vec3(0.);
  for(int i=0;i<8;i++){if(quality<1.5&&i==4)break;float a=float(i)*2.39996;vec2 q=vec2(cos(a),sin(a))*pixel*(float(i)+1.)*1.52;
   vec3 tap=texture2D(tex,st+q).rgb;bloom+=max(tap-.81,0.);}
  c+=bloom*.049;
  if(quality>1.5&&sunUV.z>.0){
    vec2 dir=sunUV.xy-st;float shafts=0.;
    for(int j=0;j<7;j++){
     vec3 col=texture2D(tex,st+dir*(float(j)+.6)*.080).rgb;
     shafts+=smoothstep(.72,.99,dot(col,vec3(.55,.35,.10)));
    }
    c+=vec3(1.,.61,.3)*shafts*.009*max(0.,1.-length(dir)*1.76)*sunUV.z;
  }
  if(speed>.04){
   vec2 off=d*r*speed*.048;
   vec3 drift=texture2D(tex,st-off).rgb+texture2D(tex,st+off).rgb;
   drift+=texture2D(tex,st-.5*off).rgb+texture2D(tex,st+.5*off).rgb;
   c=mix(c,drift*.25,.74*speed);
  }
 }
 c=(c-.4)*1.045+.40;
 c*=1.025-.26*r;
 c+=.007*(noise(gl_FragCoord.xy)-.5);
 if(wet>.5){
 vec2 a=vec2(st.x*126.+st.y*17.,st.y*14.+t*12.);
 float drop=noise(floor(a));
 float line=abs(fract(a.x)-.5)/max(fwidth(a.x),.001);
 c+=vec3(.65,.83,1.)*step(.88,drop)*(1.-smoothstep(.0,.91,line))*pow(fract(a.y),2.)*.38;}
 gl_FragColor=vec4(c,1.);}` })));
let shadowAngle=-1,shadows,shadowCam=new T.OrthographicCamera(-1020,1020,1020,-1020,1,3600),depthMat=new T.MeshBasicMaterial({side:T.DoubleSide});
function environment(){
 for(let l of cityBlocks)l.m.visible=true;
 const [,top,skyline,mist,sunlight,dark,elev,night]=themes[settings.env];
 [top,skyline,mist,sunlight,dark].forEach((v,i)=>U[['topColor','horizon','haze','sunColor','shade'][i]].value.copy(rgb(v)));
 scene.fog=new T.FogExp2(new T.Color(mist).convertLinearToSRGB(),settings.mist?.006:.0028);
 U.night.value=night;U.wet.value=+settings.rain;U.fog.value=+settings.mist;U.reflection.value=+settings.reflect;
 if(settings.env===1)U.ray.value.set(.62,elev,.82).normalize();
 else U.ray.value.set(settings.env===0?-.69:.55,elev,-.87).normalize();
 U.quality.value=settings.quality;sun.position.copy(U.ray.value);sun.color.set(sunlight);
 U.shadowOn.value=+(settings.quality>0);
 if(!U.shadowOn.value){
  shadows?.dispose();shadows=null;U.shadeTex.value=null;return
 }
 let sz=Math.min(renderer.capabilities.maxTextureSize,[0,1024,2048,4096][settings.quality]);
 if(shadows?.width===sz && shadowAngle===settings.env)return;
 shadowAngle=settings.env;
 U.texelSize.value=1/sz;
 if(shadows?.width!==sz){
  shadows?.dispose();shadows=new T.WebGLRenderTarget(sz,sz);shadows.depthTexture=new T.DepthTexture(sz,sz);
 }
 shadowCam.position.copy(U.ray.value).multiplyScalar(1800);shadowCam.lookAt(0,0,0);shadowCam.layers.set(1);
 scene.overrideMaterial=depthMat;renderer.setRenderTarget(shadows);renderer.render(scene,shadowCam);
 renderer.setRenderTarget(null);scene.overrideMaterial=null;
 U.shadowMat.value.multiplyMatrices(shadowCam.projectionMatrix,shadowCam.matrixWorldInverse);
 U.shadeTex.value=shadows.depthTexture;
}
let scale=1,avg=16,samples=0;
function resize(){
 let q=settings.quality,ratio=Math.min(devicePixelRatio,[.78,1,1.4,2][q],Math.sqrt([650000,1250000,2250000,4100000][q]/innerWidth/innerHeight))*scale;
 let w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(w,h,false);target.setSize(w,h);
 const aa=renderer.capabilities.isWebGL2&&q>1?Math.min(q===2?2:4,renderer.capabilities.maxSamples):0;
 if(target.samples!==aa){target.dispose();target.samples=aa}
 post.pixel.value.set(1/w,1/h);post.quality.value=q;
}
function draw(speed,ms){
 let light=U.ray.value.clone().multiplyScalar(2600).add(camera.position).project(camera);
 post.sunUV.value.set(.5+.5*light.x,.5+.5*light.y,light.z<1?(1-U.night.value)*(1-U.wet.value):0);
 U.clock.value=time;sky.position.copy(camera.position);post.speed.value=smooth(24,56,speed);
 renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(screen,ortho);
 avg=lerp(avg,ms,.055);
 if(++samples%110===0){
  let next=clamp(scale+(avg>25?-.1:avg<17.3?.05:0),.61,1);
  if(Math.abs(next-scale)>.01){scale=next;resize()}
 }
}
addEventListener('resize',resize);resize();
