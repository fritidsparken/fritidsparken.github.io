const T=THREE,$=s=>document.querySelector(s),V=(...v)=>new T.Vector3(...v),clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b),
 forward=a=>V(-Math.sin(a),0,-Math.cos(a)),right=a=>V(Math.cos(a),0,-Math.sin(a));
let time=0,seed=15461;
function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[Math.floor(rnd()*a.length)],rgb=h=>new T.Color(h).convertLinearToSRGB();
let settings={assist:true,quality:matchMedia('(pointer:coarse)').matches?1:2,env:2,rain:false,mist:false,reflect:true,suit:0,sound:true,music:true,records:{},wins:[]};
try{Object.assign(settings,JSON.parse(localStorage.getItem('skySwing.v1')))}catch{}
function save(){try{localStorage.setItem('skySwing.v1',JSON.stringify(settings))}catch{}}
const renderer=new T.WebGLRenderer({canvas:$('#world'),alpha:false,antialias:false,powerPreference:'high-performance'}),
 scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.065,4000),skyTex=new T.TextureLoader().load('sky.webp');
skyTex.wrapS=T.MirroredRepeatWrapping;
const ambient=new T.HemisphereLight(0xfffaff,0xb6b8ff,1.35),sun=new T.DirectionalLight(0xffebce,2.4);
scene.add(ambient,sun);
const themes=[
 ['Soluppgång',0x467cba,0xffd49a,0xd3989a,0xffb76b,0x444375,.23,.17],
 ['Klar dag',0x1465c7,0xfff9df,0x98c9e6,0xfff3c7,0x47638a,.67,0],
 ['Solnedgång',0x543d9c,0xffab7a,0xc3789e,0xff8857,0x342f61,.14,.53],
 ['Neonnatt',0x070b2c,0x6659a6,0x403579,0x5ca7fa,0x171738,.28,1]
];
const U={clock:{value:0},cloud:{value:skyTex},ray:{value:V()},fog:{value:0},wet:{value:0},night:{value:0},reflection:{value:1},shadeTex:{value:null},shadowMat:{value:new T.Matrix4()},shadowOn:{value:0}};
for(let k of ['topColor','horizon','haze','sunColor','shade'])U[k]={value:new T.Color()};
const common=`uniform vec3 topColor,horizon,haze,sunColor,shade,ray;
uniform float night,wet,clock,fog,reflection;
uniform sampler2D cloud;
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
vec3 skyColor(vec3 d){
 float y=clamp(d.y,0.,1.),s=length(d-ray);
 vec3 c=mix(horizon,topColor,smoothstep(.0,.68,y));
 vec2 uv=vec2(atan(d.z,d.x)*.477+clock*.0009,y*1.35+.078);
 float clouds=texture2D(cloud,uv).r*smoothstep(.0,.14,y);
 c=mix(c,mix(horizon*1.13,vec3(1.,.52,.62),night*.77)*(1.-night*.71),clouds*.94);
 c+=vec3(.61,.71,1.)*step(.998,hash(floor(uv*560.)))*smoothstep(.72,1.,night)*y;
 c=mix(c,haze,.69*wet+.25*fog);
 c+=(sunColor*.84+vec3(.04,.1,.19))*(.54*exp(-s*3.)+.77*exp(-s*13.))*(1.-wet*.9);
 c+=vec3(1.,1.,.77)*(1.-smoothstep(.049,.051,s))*(1.-wet);
 return c;
}`;
const sky=new T.Mesh(new T.SphereGeometry(2900,40,26),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:common+'varying vec3 dir;void main(){gl_FragColor=vec4(skyColor(normalize(dir)),1.);}'}));
sky.renderOrder=-5;scene.add(sky);
const cityMat=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,
 vertexShader:`attribute vec3 paint;attribute float mode;
 varying vec3 P,N,C;varying vec2 st;varying float kind;
 void main(){P=position;N=normal;C=paint;kind=mode;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:common+`
 varying vec3 P,N,C;varying vec2 st;varying float kind;
 uniform sampler2D shadeTex; uniform mat4 shadowMat;uniform float shadowOn;
 float stripe(float x,float w){return 1.-smoothstep(w,w+.015,abs(x));}
 void main(){
 vec3 D=P-cameraPosition;float dist=length(D);D/=dist;
 vec3 n=normalize(N);float light=max(0.,dot(n,ray));
 vec3 proj=(shadowMat*vec4(P+n*.19,1.)).xyz*.5+.5;
 if(shadowOn>.5&&light>0.&&max(abs(proj.x-.5),abs(proj.y-.5))<.5){
 float dep=texture2D(shadeTex,proj.xy).x;light*=mix(.12,1.,step(proj.z-.00058,dep));}
 float lift=smoothstep(-10.,145.,P.y),ao=.64+.36*lift;
 float key=light*(1.-.86*night)*(1.-wet*.56);
 vec3 color=C*(shade*1.25+vec3(.18,.15,.18)+sunColor*key*1.32)*ao;
 vec3 emit=vec3(0.);
 float fac=hash(floor(st*vec2(.8,2.7)));
 if(kind>.5&&kind<4.5){
  vec2 cell=floor(st);vec2 a=fract(st)-.5;
  float r=hash(cell),r2=hash(cell.yx+11.),glass=step(2.5,kind);
  vec2 size=mix(vec2(.267,.298),vec2(.469,.417),glass);
  if(kind>1.5&&kind<2.5)size=vec2(.34,.36);
  float mask=step(abs(a.x),size.x)*step(abs(a.y),size.y);
  float frame=step(abs(a.x),size.x+.048)*step(abs(a.y),size.y+.054);
  if(glass<.5){
   vec2 brick=st*vec2(6.,13.);brick.x+=floor(brick.y)*.5;
   color*=.91+hash(floor(brick))*.16;
   color+=.048*step(fract(brick.y),.08);
   color*=1.-.32*frame;
   color+=vec3(.12,.085,.064)*stripe(a.y+size.y+.03,.021)*step(abs(a.x),size.x+.089);
  }
  vec3 refl=reflect(D,n);
  float beam=pow(max(0.,dot(refl,ray)),22.);
  vec3 pane=mix(shade*.44,mix(haze,topColor,.6),(.2+lift*.43+r*.15)*(.53+.47*glass));
  pane+=sunColor*(key*.21+beam*1.17*(1.-night));
  pane*=.78+.22*r2+.18*step(.65,fract(st.x*.25));
  float on=step(.94-night*.47,r);
  vec3 bulb=mix(vec3(1.,.57,.23),vec3(.32,.75,1.),step(.64,r2));
  float blind=step(a.y,r2*.81-.26);
  pane+=bulb*on*(.36+.7*blind)*(.44+.6*night);
  pane*=.68+.32*step(.019,abs(a.x));
  pane+=.09*stripe(a.y-.26,.016);
  if(kind>3.5)color+=sunColor*.5*stripe(a.x,.064);
  if(kind>2.5)color+=vec3(.12,.23,.32)*stripe(a.y+.46,.018);
  float ledge=step(.453,abs(a.y));
  pane*=.82+.18*smoothstep(-.4,.15,a.y);
  float floors=step(.79,hash(vec2(cell.y,.0)));
  pane+=.055*floors;
  pane*=1.-.33*step(.91,fract(st.x*2.))*step(.74,r);
  pane+=vec3(.11,.075,.05)*step(.89,fract(st.y*13.))*step(.7,r2);
  color=mix(color,pane,mask);
  color*=1.-.25*ledge;
  color+=max(0.,1.-abs(a.y-.44)*138.)*.065;
  color+=.042*(fac-.5);
 }else if(kind>4.5&&kind<5.5){
  vec2 tile=fract(P.xz*.285);
  color*=.82+.13*hash(floor(P.xz*.285))+.09*step(.02,min(tile.x,tile.y));
  color+=.03*fac;
 }else if(kind>5.5&&kind<6.5){color=C*(.88+.67*night);}
 else if(kind>6.5&&kind<8.5){
  vec2 a=abs(mod(P.xz+42.,84.)-42.);
  float lane=min(a.x,a.y),along=max(a.x,a.y);
  vec3 refl=reflect(D,vec3(0.,1.,0.));
  float ripple=hash(floor(P.xz*vec2(1.7,6.)+clock*2.));
  vec3 rc=skyColor(refl)*.64+sunColor*pow(max(0.,dot(refl,ray)),38.)*(ripple+.3);
  if(kind<7.5){color=mix(color,rc,.48*reflection+.15*ripple)+ripple*.043;}
  else{
   color*=.88+.14*fac;
   if(along>10.){
    color+=vec3(.61,.38,.07)*stripe(lane-.19,.06);
    color+=vec3(.44)*max(stripe(lane-7.5,.075),stripe(lane-3.8,.075)*step(.48,fract(along*.2)));
    if(along<13.&&lane<7.2)color+=.43*step(.46,fract(lane*.8));}
   float lt=exp(-.094*pow(abs(lane-6.),2.)-.035*pow(abs(mod(along,28.)-14.),2.));
   color+=vec3(.3,.18,.08)*lt*(.43+night);
   float gleam=pow(abs(sin(P.x*.83+P.z*.173)),14.);
   rc+=mix(vec3(.8,.21,.08),vec3(.04,.31,.8),step(4.,lane))*gleam;
   color=mix(color,rc,wet*reflection*(.14+ripple*.37));
  }
 }
 float mist=1.-exp(-dist*(.00165+.004*fog+.0016*wet));
 vec3 air=mix(haze,horizon,pow(max(dot(ray,D),0.),4.)*.88);
 color=mix(color,air,mist);
 color+=sunColor*pow(max(0.,dot(ray,D)),12.)*mist*(1.-night)*.42;
 gl_FragColor=vec4(color,1.);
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
 if(quality>0.){
  vec3 bloom=vec3(0.);
  for(int i=0;i<8;i++){float a=float(i)*2.39996;vec2 q=vec2(cos(a),sin(a))*pixel*(float(i)+1.)*1.52;
   vec3 tap=texture2D(tex,st+q).rgb;bloom+=max(tap-.64,0.);}
  c+=bloom*.095;
  if(quality>1.5&&sunUV.z>.0){
    vec2 dir=sunUV.xy-st;float shafts=0.;
    for(int j=0;j<7;j++){
     vec3 col=texture2D(tex,st+dir*(float(j)+.6)*.13).rgb;
     shafts+=smoothstep(.72,.99,dot(col,vec3(.55,.35,.10)));
    }
    c+=vec3(1.,.61,.3)*shafts*.019*max(0.,1.-length(dir)*1.76)*sunUV.z;
  }
  if(speed>.04){vec2 off=d*r*speed*.061;
    c=mix(c,texture2D(tex,st-off).rgb,.3*speed);c.r=mix(c.r,texture2D(tex,st+off*.21).r,.47);}
 }
 float dots=sin(gl_FragCoord.x*1.48+gl_FragCoord.y*.7)*sin(gl_FragCoord.y*1.49-gl_FragCoord.x*.7);
 c=(c-.4)*1.089+.394;c*=1.055-.48*r;
 c+=.026*dots*(1.-c.g)+.032*(noise(gl_FragCoord.xy)-.5);
 if(wet>.5){
 vec2 a=vec2(st.x*165.+st.y*24.,st.y*9.+t*13.);
 c+=vec3(.65,.83,1.)*step(.88,noise(floor(a)))*step(fract(a.x),.104)*fract(a.y)*.46;}
 gl_FragColor=vec4(c,1.);}` })));
let shadows,shadowCam=new T.OrthographicCamera(-1020,1020,1020,-1020,1,3600),depthMat=new T.MeshBasicMaterial({side:T.DoubleSide});
function environment(){
 for(let l of cityBlocks)l.m.visible=true;
 const [,top,skyline,mist,sunlight,dark,elev,night]=themes[settings.env];
 [top,skyline,mist,sunlight,dark].forEach((v,i)=>U[['topColor','horizon','haze','sunColor','shade'][i]].value.copy(rgb(v)));
 scene.fog=new T.FogExp2(new T.Color(mist).convertLinearToSRGB(),settings.mist?.006:.0028);
 U.night.value=night;U.wet.value=+settings.rain;U.fog.value=+settings.mist;U.reflection.value=+settings.reflect;
 U.ray.value.set(.31,elev,-1).normalize();sun.position.copy(U.ray.value);sun.color.set(sunlight);
 U.shadowOn.value=+(settings.quality>0);
 if(!U.shadowOn.value)return;
 let sz=[0,1024,2048,4096][settings.quality];
 shadows?.dispose();shadows=new T.WebGLRenderTarget(sz,sz);shadows.depthTexture=new T.DepthTexture(sz,sz);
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
 target.samples=renderer.capabilities.isWebGL2&&q>1?(q===2?2:4):0;post.pixel.value.set(1/w,1/h);post.quality.value=q;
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
