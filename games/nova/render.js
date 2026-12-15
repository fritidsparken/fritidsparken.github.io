'use strict';
// A packed repeatable field for fine grain, broad gradients, water and foam.
function noiseField(){
 const N=256,m=new Uint8Array(N*N*4),lattice=Array.from({length:N*N},()=>rnd());
 function noise(x,y,k){
   let i=Math.floor(x),j=Math.floor(y),a=ease(x-i),b=ease(y-j),l=(u,v)=>lattice[(v&(k-1))*N+(u&(k-1))];
   return lerp(lerp(l(i,j),l(i+1,j),a),lerp(l(i,j+1),l(i+1,j+1),a),b)
 }
 for(let i=0;i<N*N;i++){
   let x=i%N/N,y=(i/N|0)/N,n=k=>noise(x*k,y*k,k);
   m[4*i]=255*(.45*n(8)+.3*n(16)+.15*n(32)+.1*n(64));m[4*i+1]=255*n(32);m[4*i+2]=255*lattice[i];m[4*i+3]=255
 }
 const a=new T.DataTexture(m,N,N);a.wrapS=a.wrapT=T.RepeatWrapping;a.generateMipmaps=true;a.minFilter=T.LinearMipmapLinearFilter;a.magFilter=T.LinearFilter;a.needsUpdate=true;return a
}
const lightCam=new T.OrthographicCamera(-16,16,16,-16,1,80),sunMatrix=new T.Matrix4(),silhouette=new T.MeshBasicMaterial({side:T.DoubleSide});
let sunTarget;
U.noiseTex={value:noiseField()};U.skyTex={value:null};U.shadows={value:null};U.shadowMatrix={value:sunMatrix};U.texel={value:1/1024};U.focus={value:V()};
function shadowSize(w){
 if(sunTarget?.width===w)return;
 sunTarget?.dispose();previousLight.set(1e3,0,0);sunTarget=new T.WebGLRenderTarget(w,w);sunTarget.depthTexture=new T.DepthTexture(w,w,T.UnsignedIntType);U.shadows.value=sunTarget.depthTexture;U.texel.value=1/w
}
const skyFn=`
 uniform sampler2D skyTex,noiseTex;
 vec3 skyColor(vec3 d){
   vec2 uv=vec2(atan(d.z,d.x)*.15915494+.00068*time,(asin(clamp(d.y,-.99,.99))+.1)/1.12);
   vec3 col=texture2D(skyTex,uv).rgb;
   float light=sat(dot(d,normalize(vec3(.71,.55,-.83))));
   col+=vec3(1.,.85,.56)*(.22*pow(light,14.)+.66*pow(light,256.)+smoothstep(.9986,.999,light));
   return mix(col,vec3(.11,.2,.39),cave*.87);
 }
`;
let sky=mesh(new T.SphereGeometry(490,42,18),shader(`varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}`,lightCode+skyFn+`
 varying vec3 dir;void main(){gl_FragColor=vec4(skyColor(normalize(dir)),1.);}
`,{side:T.BackSide,depthWrite:false}));sky.renderOrder=80;sky.frustumCulled=false;
async function loadSky(){
 let tex=await new T.TextureLoader().loadAsync('sky.webp');tex.wrapS=T.RepeatWrapping;U.skyTex.value=tex
}
const landVert=`
 attribute vec3 pigment;attribute float mode;
 varying vec3 N,P,C;varying float M;
 uniform float time;
 uniform vec3 hero;
 void main(){
   vec4 pos=vec4(position,1.);vec3 n=normal;
   #ifdef USE_INSTANCING
   pos=instanceMatrix*pos;n=mat3(instanceMatrix)*n;
   #endif
   pos=modelMatrix*pos;
   vec2 delta=pos.xz-hero.xz;
   if(mode>.02&&mode<1.6){
    float flex=mode*mode;
    pos.x+=flex*(.085*sin(pos.z*1.7+pos.x*.84+time*2.35)+.055*cos(time*3.1+pos.z));
    pos.xz+=delta*flex*.68*max(0.,1.-length(delta)*1.25);
   }
   P=pos.xyz;N=normalize(mat3(modelMatrix)*n);C=pigment;M=mode;
   #ifdef USE_INSTANCING
   #ifdef USE_INSTANCING_COLOR
   C*=instanceColor;
   #endif
   #endif
   gl_Position=projectionMatrix*viewMatrix*pos;
 }`;
const landFrag=lightCode+`
 varying vec3 N,P,C;varying float M;
 uniform sampler2D noiseTex,shadows;
 uniform mat4 shadowMatrix;uniform float texel;
 float shade(vec3 p){
   vec3 q=(shadowMatrix*vec4(p,1.)).xyz*.5+.5;
   float b=smoothstep(.04,.125,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
   if(b==0.||q.z<0.||q.z>1.)return 1.;
   vec2 off=texel*vec2(.59,.38);
   float d=q.z-.00072-texel*.65;
   float val=step(d,texture2D(shadows,q.xy+off).r)+step(d,texture2D(shadows,q.xy-off).r);
   off=vec2(-off.y,off.x);
   val+=step(d,texture2D(shadows,q.xy+off).r)+step(d,texture2D(shadows,q.xy-off).r);
   return mix(1.,val*.25,b);
 }
 void main(){
  vec3 v=normalize(cameraPosition-P),n=normalize(N);
  if(!gl_FrontFacing)n=-n;
  float dist=length(cameraPosition-P);
  if(cut>.5 && dist<14. && P.y>hero.y+.13){
    vec3 cam=hero+vec3(0.,1.,0.)-cameraPosition;
    float u=dot(P-cameraPosition,cam)/max(.001,dot(cam,cam));
    if(u<.939 && length(P-cameraPosition-cam*clamp(u,0.,1.))<1.12+.32*(1.-u))discard;
  }
  float light=shade(P+n*.043);
  vec3 col=C;
  float d=sat(dot(n,sun)*.8+.26);
  bool leaf=M>.01&&M<1.59,metal=M>1.8&&M<2.2,em=M>2.65&&M<3.45;
  vec3 s=vec3(.465,.618,.83)+n.y*vec3(.09,.084,.093);
  if(M>3.7||M<.01){
    vec2 uv=P.xz+P.y*vec2(.373,.78);
    vec3 a=texture2D(noiseTex,uv*.096).rgb;
    float f=texture2D(noiseTex,uv*.44).r;
    float mm=(a.r-.5)*.51+(a.g-.5)*.108+(a.b-.5)*.13+(f-.5)*.23;
    if(M>3.7&&M<4.4){col=mix(col,vec3(.92,.9,.28),max(0.,mm*2.));col+=vec3(.4,.25,.08)*mm;}
    else if(M<.01)col*=1.+mm*.83;
    else if(M<6.45)col*=1.+mm*.37;
  }
  if(leaf){d=sat(.49+dot(n,sun)*.44);s+=vec3(.028,.045,.009);col+=vec3(.25,.135,.021)*pow(sat(dot(-v,sun)),4.);}
  vec3 value=col*(s+vec3(.566,.422,.258)*d*light)+vec3(.042,.065,.11)*(1.-d*light);
  float rim=pow(1.-sat(dot(v,n)),3.);
  vec3 h=normalize(v+sun);
  float spec=sat(dot(h,n));
  if(metal||M>6.5){
    value+=vec3(.98,.912,.78)*light*pow(spec,48.)*.78+rim*vec3(.23,.36,.4);
    value+=smoothstep(.32,.68,reflect(-v,n).y)*vec3(.07,.1,.132);
  }
  if(M>6.5)value+=C*(.31+.14*sin(time*1.5+P.y))+.45*vec3(.63,.94,1.)*pow(spec,17.);
  float pool=1.-smoothstep(1.,10.,length(P-hero));
  vec3 cavern=col*(vec3(.23,.221,.51)+vec3(.36,.57,.65)*pool)+vec3(.053,.081,.19)+rim*.12;
  cavern+=mix(vec3(.21,.018,.32),vec3(.015,.38,.45),.5+.5*sin(P.z*.49+P.x*.26))*max(.0,.56+.42*n.y)*(.7+.3*sin(time+P.x));
  if(M>6.5)cavern=value*1.14;
  value=mix(value,cavern,cave);
  if(M>6.5)value+=.07*vec3(.39,.66,.97)*cave;
  if(em)value=C*(1.07+.085*sin(time*2.3+P.y*2.))+.07;
  gl_FragColor=vec4(atmosphere(value+lit*vec3(.10,.119,.024),P),1.);
 }`;
const landMat=shader(landVert,landFrag,{side:T.DoubleSide});
const seaMat=shader(`
varying vec3 W;uniform float time;
void main(){
 vec4 w=modelMatrix*vec4(position,1.);
 w.y+=.23*sin(.46*w.x+.31*w.z+time*1.13)+.112*cos(w.z*.53+time*1.56);
 W=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
}`, lightCode+skyFn+`
varying vec3 W;
void main(){
 vec2 uv=W.xz;
 float l=distance(W,cameraPosition);
 vec3 a=texture2D(noiseTex,uv*.014+time*vec2(.006,.009)).rgb;
 vec3 b=texture2D(noiseTex,uv*.042+time*vec2(.009,-.007)).rgb;
 vec3 v=normalize(cameraPosition-W);
 vec3 n=normalize(vec3((a.r+b.g-1.)*.37,1.,(a.g+b.r-1.)*.33));
 vec3 r=reflect(-v,n);
 float fr=.055+.68*pow(1.-sat(dot(v,n)),4.);
 float f=texture2D(noiseTex,uv*.006+vec2(.001*time)).r;
 vec3 base=mix(vec3(.008,.37,.71),vec3(.026,.87,.82),smoothstep(.14,.79,f));
 vec3 c=mix(base,skyColor(r),fr);
 c+=vec3(.92,.952,.93)*pow(sat(dot(r,normalize(vec3(.48,.57,-.85)))),110.);
 c+=vec3(.86,.95,1.)*(smoothstep(.765,.822,b.r)*smoothstep(.42,.68,a.g)+.1*pow(a.r,4.));
 c=mix(c,vec3(.73,.918,.975),smoothstep(42.,260.,l));
 gl_FragColor=vec4(mix(c,vec3(.119,.18,.365),cave),1.);
}`);
let sea=mesh(new T.PlaneGeometry(990,990,98,98).rotateX(-PI/2),seaMat);sea.position.y=-20;sea.renderOrder=75;
const waterVert=`varying vec3 W;varying vec2 st;uniform float time;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 st=uv;
 #ifdef RIVER
 p.y+=.018*sin(p.z*4.6+p.x*2.2+time*2.3);
 #else
 p.z+=.073*sin(p.x*3.6+time*1.4+p.y*.13);
 #endif
 W=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
}`;
const waterFrag=lightCode+skyFn+`
 varying vec3 W;varying vec2 st;
 void main(){
 #ifdef RIVER
 vec2 uv=W.xz*.147;
 vec3 a=texture2D(noiseTex,uv+time*vec2(.05,.022)).rgb;
 vec3 b=texture2D(noiseTex,uv*.68-time*vec2(.033,.011)).rgb;
 vec3 v=normalize(cameraPosition-W);
 vec3 n=normalize(vec3((a.g-.5)*.37,1.,(b.g-.5)*.31));
 vec3 r=reflect(-v,n);
 float fr=pow(1.-sat(dot(v,n)),3.);
 float ring=length(st-.5)*2.;
 float caustic=1.-smoothstep(.008,.06,abs(a.r+b.r-1.));
 vec3 base=mix(vec3(.045,.65,.76),vec3(.28,.984,.878),ring);
 vec3 c=mix(base,skyColor(r),.17+fr*.62);
 c+=.11*caustic+smoothstep(.74,.97,ring+a.r*.123)*.36+pow(sat(dot(r,sun)),65.);
 c=mix(c,vec3(.081,.116,.46)+vec3(.1,.88,.96)*(a.r*.52+fr*.61+caustic*.24),cave);
 gl_FragColor=vec4(atmosphere(c,W),.88);
 #else
 float t=time*.52;
 vec2 p=vec2(st.x*1.55,W.y*.024+t);
 vec3 a=texture2D(noiseTex,p).rgb,b=texture2D(noiseTex,p*vec2(.43,1.58)+t*.53).rgb;
 float k=abs(st.x-.5)*2.;
 float foam=smoothstep(.79,.977,k+a.r*.16)+smoothstep(.91,1.,st.y+.055*b.g);
 float str=smoothstep(.4,.9,a.r*.47+a.g*.2+b.r*.33);
 vec3 c=mix(vec3(.052,.669,.878),vec3(.599,.996,.981),a.r);
 c=mix(c,vec3(.913,.99,1.),sat(foam+1.6*str+.25*(1.-smoothstep(.0,.01,st.y))));
 float alpha=(1.-smoothstep(.92,1.06,k+.08*a.g))*(.82+.18*b.r)*smoothstep(.0,.23,st.y);
 gl_FragColor=vec4(atmosphere(c,W),alpha);
 #endif
}`;
const riverMat=shader(waterVert,waterFrag,{transparent:true,defines:{RIVER:1}}),
 fallMat=shader(waterVert,waterFrag,{side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true});
function radial(hole=false){
 let el=document.createElement('canvas');el.width=el.height=96;let ctx=el.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
 for(let [t,a] of (hole?[[0,0],[.82,0],[.94,.96],[1,0]]:[[0,1],[.21,.69],[.51,.27],[.78,.059],[1,0]]))g.addColorStop(t,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96);return new T.CanvasTexture(el)
}
const blur=radial(),circle=radial(true),plane=new T.PlaneGeometry(1,1).rotateX(-PI/2);
function glow(parent,x,y,z,size,color,opacity=.56,kind=T.AdditiveBlending){
 const sp=new T.Sprite(new T.SpriteMaterial({map:blur,color,transparent:true,depthWrite:false,opacity,blending:kind}));sp.scale.setScalar(size);sp.position.set(x,y,z);parent.add(sp);return sp
}
function shadeBlob(parent,x,y,z,w=1.55){
 let o=mesh(plane,new T.MeshBasicMaterial({map:blur,color:0x102331,transparent:true,depthWrite:false,opacity:.81}),parent);o.position.set(x,y+.022,z);o.scale.set(w,1,w*.89);return o
}
let previousLight=V(1e3),shadowTicks=0;
function renderWorld(){
 sky.position.copy(camera.position);sea.position.x=Math.round(camera.position.x/10)*10;sea.position.z=Math.round(camera.position.z/10)*10;
 const f=U.focus.value;
 if(U.low.value===0||++shadowTicks%4===0||previousLight.distanceToSquared(f)>3.24){
 previousLight.copy(f);
 lightCam.position.copy(f).addScaledVector(U.sun.value,40);lightCam.lookAt(f);lightCam.updateMatrixWorld();sunMatrix.multiplyMatrices(lightCam.projectionMatrix,lightCam.matrixWorldInverse);
 scene.overrideMaterial=silhouette;lightCam.layers.set(1);
 R.setRenderTarget(sunTarget);R.render(scene,lightCam);
 scene.overrideMaterial=null;R.setRenderTarget(null)}R.render(scene,camera)
}

// Low-power path. Compute broad lighting per vertex, keep the shadow test,
// water, animated surface detail and camera clearance in the pixel shader.
const cheapVert=lightCode+landVert.replace('uniform float time;','').replace('uniform vec3 hero;','').replace('gl_Position=projectionMatrix*viewMatrix*pos;',`
 float k=clamp(dot(N,sun)*.74+.28,0.,1.);
 if(mode>.02 && mode<1.6)k=.55+.35*abs(dot(N,sun));
 vec3 base=C*(vec3(.53,.69,.91)+vec3(.59,.451,.269)*k);
 if(cave>.001)base=mix(base,vec3(.05,.085,.23)+C*vec3(.36,.43,.85),cave);
 if(mode>6.5||abs(mode-3.)<.25)base=C*1.14+.047;
 C=atmosphere(base+lit*.11,P);
 gl_Position=projectionMatrix*viewMatrix*pos;`);
const cheapMat=shader(cheapVert,lightCode+`
 varying vec3 N,P,C;varying float M;
 uniform mat4 shadowMatrix;uniform sampler2D shadows,noiseTex;
 void main(){
   vec3 col=C;
   if(cut>.5 && P.y>hero.y+.13){
    vec3 cam=hero+vec3(0.,1.,0.)-cameraPosition;
    float u=dot(P-cameraPosition,cam)/max(.001,dot(cam,cam));
    if(u<.939 && length(P-cameraPosition-cam*clamp(u,0.,1.))<1.12+.32*(1.-u))discard;
   }
   vec3 q=(shadowMatrix*vec4(P+N*.05,1.)).xyz*.5+.5;
   if(q.x>.02&&q.y>.02&&q.x<.98&&q.y<.98&&q.z<1.&&abs(M-3.)>.24){
    col*=mix(vec3(.64,.77,.9),vec3(1.),step(q.z-.0022,texture2D(shadows,q.xy).x));
   }
   if(M>3.7&&M<6.45){
    vec3 a=texture2D(noiseTex,P.xz*.169).rgb;
    col+=(a.r-.5)*.167+(a.b-.5)*.039;
   }
   gl_FragColor=vec4(col,1.);
 }`,{side:T.DoubleSide});
const seaFine=sea.geometry,seaLite=new T.PlaneGeometry(990,990,22,22).rotateX(-PI/2);
const liteSeaMat=shader(seaMat.vertexShader,lightCode+`uniform sampler2D noiseTex;varying vec3 W;
void main(){
 vec2 uv=W.xz*.016;
 vec3 a=texture2D(noiseTex,uv+.005*time).rgb,b=texture2D(noiseTex,uv*2.7-.014*time).rgb;
 vec3 c=mix(vec3(.04,.44,.69),vec3(.0,.879,.89),a.r);
 c+=vec3(.72,.96,1.)*(smoothstep(.72,.91,b.r)*smoothstep(.48,.73,a.g)+.14*a.b);
 gl_FragColor=vec4(mix(c,vec3(.76,.922,.996),smoothstep(42.,229.,distance(W,cameraPosition))),1.);
}`);
function detailLevel(q){
 sea.geometry=q===0?seaLite:seaFine;sea.material=q===0?liteSeaMat:seaMat;
 scene.traverse(o=>{if(o.material===landMat||o.material===cheapMat)o.material=q===0?cheapMat:landMat})
}
