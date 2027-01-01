'use strict';
const T=THREE,V=(...a)=>new T.Vector3(...a),scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.009,36);
const gl=new T.WebGLRenderer({canvas:document.querySelector('#view'),antialias:true,alpha:false,powerPreference:'high-performance'});
scene.background=new T.Color(0x171518);
const colors=['#fff9e8','#ffb900','#1451d0','#e62119','#642392','#ff6505','#008852','#8c0c2e','#0a0b10'];
const pal=colors.map(c=>V(...new T.Color(c).convertLinearToSRGB().toArray()));
const centers=Array.from({length:16},()=>V(0,-10,0)),palette=Array.from({length:16},(_,i)=>pal[i>8?i-8:i]);
let seed=86526;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function tex(w,h,draw){
 let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 let m=new T.CanvasTexture(c);m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=min(8,gl.capabilities.getMaxAnisotropy());return m
}
const grain=tex(512,512,(g,w,h)=>{
 let img=g.createImageData(w,h);
 for(let i=0;i<w*h;i++){
  let x=i%w,y=i>>9;
  img.data[i*4]=rand()*255;img.data[i*4+1]=128+60*cos((x+y)*pi/2)+45*sin((x-y)*pi/3)+42*(rand()-.5);img.data[i*4+2]=rand()*255;img.data[i*4+3]=255
 }g.putImageData(img,0,0)
});
// The cloth, veneer and machined brass shaders run in display space, like the
// existing ball ray tracer. Read the swatches as unconverted material data.
function swatch(name){
 const slot={value:grain},ready={value:0};
 new T.TextureLoader().load('/games/shared/surface/'+name+'.webp',map=>{
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
  map.anisotropy=min(8,gl.capabilities.getMaxAnisotropy());
  slot.value=map;ready.value=1
 });
 return {swatch:slot,ready}
}
const baizeScan=swatch('felt'),woodScan=swatch('walnut'),metalScan=swatch('steel');
const vertexShader=`
varying vec3 wp,wn,lp;
void main(){
 lp=position;
 wp=(modelMatrix*vec4(position,1.)).xyz;
 wn=normalize(mat3(modelMatrix)*normal);
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;
const pre=`
varying vec3 wp,wn,lp;
uniform vec3 centers[16],palette[16];
uniform sampler2D grain;
uniform sampler2D swatch;
uniform float ready;
uniform vec3 tint;
const float R=.028575;
float sat(float f){return clamp(f,0.,1.);}
float sq(float f){return f*f;}
float hash(vec2 p){return fract(sin(dot(mod(p,200.),vec2(41.35,289.12)))*4375.541);}
float rect(vec2 p,vec2 size,float e){
 vec2 a=smoothstep(size-e,size+e,abs(p));return (1.-a.x)*(1.-a.y);
}
`;
const quality={value:1};
function shade(src,uni={},c=0xffffff){
 return new T.ShaderMaterial({vertexShader,fragmentShader:pre+src,uniforms:{centers:{value:centers},palette:{value:palette},grain:{value:grain},tint:{value:V(...new T.Color(c).convertLinearToSRGB().toArray())},quality,...uni}})
}
const ballSource=`
uniform sampler2D label;
uniform int id;
uniform float quality;
void main(){
 vec3 n=normalize(wn),p=normalize(lp),v=normalize(cameraPosition-wp),r=reflect(-v,n);
 float nv=sat(dot(n,v)),f=pow(1.-nv,3.);
 vec3 ivory=vec3(1.,.98,.915),base=tint;
 float aa=max(.002,fwidth(p.y)*.65);
 if(id>8)base=mix(base,ivory,smoothstep(.525-aa,.525+aa,abs(p.y)));
 vec2 uv=vec2(p.x*sign(p.z),p.y);
 float l=length(uv);
 float ink=texture2D(label,uv/.88+.5).r;
 // Fine pigmented resin below the transparent polished coat.
 vec2 resinUV=vec2(atan(p.z,p.x)*.15915494,asin(clamp(p.y,-1.,1.))*.31830989);
 float marbling=texture2D(grain,resinUV*1.6).r-.5;
 base*=1.+marbling*.034;
 if(id>0&&abs(p.z)>.70)base=mix(base,mix(vec3(.028,.021,.022),ivory,ink),1.-smoothstep(.418-aa,.418+aa,l));
 // Project the specular ray onto the ceiling luminaire and side windows.
 vec2 q=wp.xz+r.xz*(1.17-wp.y)/max(.001,r.y);
 float blur=.033+.59*length(fwidth(r));
 vec2 pane=q;
 pane.x=mod(q.x+.335,.67)-.335;
 float panels=rect(q,vec2(.921,.225),blur)*rect(pane,vec2(.305,.204),blur)*step(.0,r.y);
 vec3 refl=vec3(.064,.061,.061);
 float sun=0.;
 if(r.y>0.){
   refl+=vec3(.4,.36,.29)*rect(q,vec2(1.02,.315),blur);
   sun+=.88*panels+.21*exp(-dot(q*vec2(.75,2.),q*vec2(.75,2.))*2.);
 }
 float a=atan(r.z,r.x);
 vec2 w=vec2(a,r.y);
 float arch=rect(w-vec2(1.01,.21),vec2(.41,.19),.018)+rect(w-vec2(2.94,.27),vec2(.36,.20),.018)+rect(w-vec2(-1.7,.16),vec2(.3,.13),.012);
 float slats=smoothstep(.08,.14,abs(sin(a*23.)))*smoothstep(.07,.16,abs(sin(r.y*17.)));
 refl+=vec3(.38,.46,.54)*arch*slats*(.14+.86*(1.-nv));
 float lamps=pow(abs(cos(a*6.)),64.)*exp(-sq((r.y-.18)*23.));
 // Long bevel of the hanging brass frame and recessed dividers,
 // reflected in the clear coat. The highlights follow the camera.
 float trim=rect(q,vec2(1.022,.32),blur*.58)-rect(q,vec2(.975,.28),blur*.58);
 refl+=vec3(.39,.243,.088)*trim*step(0.,r.y);
 refl+=vec3(.076,.103,.155)*exp(-sq((r.y-.33)*4.))*f;
 refl+=vec3(1.,.73,.40)*lamps*1.22;
 refl+=vec3(.38,.22,.11)*exp(-sq((r.y-.025)*40.));
 refl=mix(refl,vec3(.022,.20,.27)*(.62+.25*abs(r.y)),1.-smoothstep(-.38,.09,r.y));
 float ao=1.,nearest=2.;
 if(quality>.1){
 for(int i=0;i<16;i++){
   vec3 dif=centers[i]-wp;
   float dd=dot(dif,dif);
   if(i!=id&&dd<.15){
     float along=dot(dif,r),m=dd-along*along;
     ao*=1.-.63*max(0.,dot(n,dif))*R*R/(dd*sqrt(dd));
     if(along>0.&&along<nearest&&m<R*R){
       nearest=along;
       vec3 h=normalize(r*(along-sqrt(R*R-m))-dif);
       vec3 other=palette[i];
       if(i>8)other=mix(other,ivory,smoothstep(.48,.57,abs(h.x*.45+h.y*.88)));
       other=other*(.17+.59*sat(h.y+.37))+vec3(.44,.42,.37)*pow(sat(dot(h,normalize(vec3(.1,1.,.0)-r))),50.);
       refl=mix(refl,other,smoothstep(0.,.24,1.-m/(R*R)));
       sun=0.;
     }
   }
 }}
 
 float ground=smoothstep(-1.,-.51,n.y);
 vec3 bounce=vec3(.012,.114,.157)*max(0.,-n.y)*(.7+.4*nv);
 vec3 col=base*(.66+.36*n.y+.09*dot(n,normalize(vec3(-.6,.6,.35))))+bounce;
 col=col*(1.-.32*f)+refl*(.56+.42*f)+vec3(1.,.984,.94)*sun;
 col+=vec3(.089,.092,.098)*f;
 col*=ao*(.21+.79*ground);
 col+=(hash(gl_FragCoord.xy)-.5)*.009;
 gl_FragColor=vec4(col,1.);
}`;
const sphere=new T.SphereGeometry(R,88,56),balls=[];
function mesh(geo,mat,parent=scene,x=0,y=0,z=0){
 let m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);return m
}
for(let n=0;n<16;n++){
 const label=tex(384,384,g=>{
  g.fillStyle='white';g.fillRect(0,0,384,384);g.fillStyle='black';g.textAlign='center';g.textBaseline='middle';
  g.font='900 '+(n>9?218:266)+'px Arial, sans-serif';
  g.save();g.translate(192,n===9||n===6?181:198);g.scale(n>9?.99:1,1.04);g.fillText(n,0,0);g.restore();
  if([6,9].includes(n))g.fillRect(138,294,108,13)
 });
 let mat=shade(ballSource,{id:{value:n},label:{value:label}},colors[n>8?n-8:n]);
 balls.push(mesh(sphere,mat))
}
const stickA={value:V(0,-5,0)},stickB={value:V(1,-5,0)};
const felt=shade(`
uniform vec3 ca,cb;
void main(){
 vec3 v=normalize(cameraPosition-wp),n=normalize(wn);
 vec2 d=vec2(1.27,.635)-abs(wp.xz);
 vec2 uv=wp.xz+wp.y*vec2(.91,1.);
 vec3 micro=texture2D(grain,uv*3.1).rgb;
 float lint=texture2D(grain,uv*1.08).r-.5;
 float value=(micro.r-.5)*.17+(micro.g-.5)*.23+lint*.109+(hash(gl_FragCoord.xy)-.5)*.046;
 // Directional nap changes with view angle, with a second mirrored
 // frequency to break up repetition without touching the rail silhouettes.
 float fibres=texture2D(swatch,uv*2.7).g-.26;
 float nap=texture2D(swatch,vec2(uv.x+uv.y,uv.y-uv.x)*.91).g-.26;
 value+=ready*(.43*fibres+.18*nap);
 float light=1.125-.152*sq(wp.x)-.582*sq(wp.z);
 light+=.046*dot(v.xz,vec2(.46,.79))*smoothstep(-.8,.85,wp.x);
 float edge=min(d.x,d.y),h=1.;
 if(wp.y<.001){
   h=(.69+.31*smoothstep(-.016,.053,edge))*(.84+.16*smoothstep(0.,.165,edge));
   float corner=length(d+.022),mid=length(vec2(wp.x,d.y+.042));
   h*=.34+.66*smoothstep(.054,.10,min(corner,mid));
   if(corner<.059||mid<.061)discard;
   for(int i=0;i<16;i++){
    vec2 l=wp.xz-centers[i].xz;
    float k=dot(l,l)/.00081653;
    if(k<20.&&centers[i].y>-.01){
      float a=dot(l-.019*centers[i].xz,l-.019*centers[i].xz)/.00081653;
      h*=1.-.69*exp(-k*1.31)-.28*exp(-k*.26)-.20*exp(-a*.57);
    }
   }
   vec3 delta=cb-ca;
   float t=sat(dot(wp.xz-ca.xz,delta.xz)/max(.00001,dot(delta.xz,delta.xz)));
   vec3 c=ca+t*delta;
   if(c.y>0.) h*=1.-.36*exp(-sq(length(c.xz-wp.xz)/(.01+.39*c.y)))*exp(-c.y*10.);
   // Elliptical shadow cast by the chalk at opposite rails.
   h*=1.-.15*exp(-sq((wp.x+.93)/.036)-sq((wp.z+.65)/.037));
   float spot=length(wp.xz-vec2(.635,0.));
   h*=.5+.5*smoothstep(.005,.007,spot);
 }else h=.55+.47*n.y+.12*n.z+.04*n.x;
 vec3 col=(vec3(.036,.488,.615)+vec3(.065,.057,.032)*pow(1.-abs(dot(v,n)),3.)+vec3(.39,.92,1.)*value)*light;
 gl_FragColor=vec4(col*h,1.);
}`,{ca:stickA,cb:stickB,...baizeScan});
function surface(c,kind=0,axis=0){
 return shade(`
 void main(){
  vec3 n=normalize(wn),v=normalize(cameraPosition-wp),r=reflect(-v,n);
  vec2 uv=vec2(${axis?'wp.z':'wp.x'},${axis?'wp.x':'wp.z'}+wp.y);
  float f=pow(1.-sat(dot(v,n)),3.);
  vec2 q=wp.xz+r.xz*(1.17-wp.y)/max(.001,r.y);
  float spec=rect(q,vec2(1.,.28),.19)*step(.01,r.y);
  float sun=dot(n,normalize(vec3(-wp.x*.55,1.,-.9*wp.z)));
  vec3 col=tint*(.42+.48*max(0.,sun)+.12*n.y);
  float g=texture2D(grain,uv*1.8).r-.5;
  ${kind===1?`
   float s=uv.y*480.+sin(uv.x*9.+uv.y*24.)*2.+3.*sin(uv.y*58.+uv.x*4.);
   float wood=.045*sin(s)+.064*sin(s*.39)+.026*sin(s*2.7)+.32*(texture2D(grain,vec2(uv.x*.034,s*.0023)).b-.5);
   vec3 veneer=texture2D(swatch,uv*vec2(.87,2.4)).rgb;
   vec3 grainTone=clamp(veneer*vec3(2.4,3.8,5.1),vec3(.5),vec3(1.8));
   col*=mix(vec3(1.+wood+g*.16),grainTone*(1.+wood*.29),.72*ready);
   float clearcoat=pow(1.-sat(dot(v,n)),4.);
   col+=vec3(.11,.144,.17)*clearcoat*(.5+.5*abs(r.z));
   col+=vec3(1.,.86,.68)*(.039+.38*spec+.13*f+.17*pow(abs(r.x),14.)+.22*pow(max(0.,dot(r,normalize(vec3(.8,.52,.33)))),27.));
  `:kind===2?`
   col=tint*(.4+.53*n.y+.4*abs(sin(r.x*9.+r.z*3.))+.16*g+.6*pow(abs(r.z),9.));
   float brush=texture2D(swatch,uv*vec2(.62,3.16)).r;
   col*=(1.+ready*.43*(brush-.6));
   col+=vec3(1.,.84,.6)*(.57*spec+.31*f+.28*pow(abs(r.y),9.));
  `:`col+=.028*g+.04*f+.11*spec;`}
  gl_FragColor=vec4(col,1.);
 }`,kind===1?woodScan:kind===2?metalScan:{},c)
}
const wood=surface(0x6a2e12,1),crossWood=surface(0x6a2e12,1,1),dark=surface(0x271819,1),metal=surface(0xd19a50,2),hide=surface(0x201c1a),ivory=surface(0xffedc1),ink=new T.MeshBasicMaterial({color:0x060506});
function group(parent=scene,x=0,y=0,z=0){let m=new T.Group();m.position.set(x,y,z);parent.add(m);return m}
function box(w,h,d,x,y,z,mat,parent){return mesh(new T.BoxGeometry(w,h,d),mat,parent,x,y,z)}
function cyl(a,b,h,x,y,z,mat,parent,count=48){return mesh(new T.CylinderGeometry(a,b,h,count),mat,parent,x,y,z)}
function plate(coords,y,h,m,r=.002,parent){
 let s=new T.Shape(coords.map(([x,z])=>new T.Vector2(x,-z)));s.closePath();
 let geo=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:!!r,bevelSegments:4,bevelSize:r,bevelThickness:r,curveSegments:16});
 geo.rotateX(-pi/2);return mesh(geo,m,parent,0,y,0)
}
function board(w,h,d,x,y,z,m,r=.002,parent){
 let b=plate([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]],y-h/2,h,m,r,parent);
 b.position.x=x;b.position.z=z;return b
}
box(2*X+.09,.03,2*Y+.09,0,-.015,0,felt);
for(let [a,b,c,d] of rails){
 let dx=d[0]-a[0],dy=d[1]-a[1],u=c[0]-b[0],v=c[1]-b[1];
 plate([a,b,c,d],.007,.032,felt,.002);
 plate([[a[0]+dx*.16,a[1]+dy*.16],[b[0]+u*.16,b[1]+v*.16],c,d],.001,.011,felt,.002);
}
for(let j of [-1,1]){
 for(let i of [-1,1]){
  let x=.646*i,z=j*.738;
  board(1.128,.085,.109,x,-.002,z,wood,.005);
  box(1.13,.003,.003,x,.043,j*.771,metal);
  board(1.123,.013,.008,x,-.03,j*.796,metal,.001);
  for(let f of [.111,1.182])cyl(.003,.003,.001,i*f,.046,j*.77,metal);
 }
 board(.109,.085,1.161,1.373*j,-.002,0,crossWood,.005);
 box(.003,.003,1.161,j*1.407,.043,0,metal);
 board(.008,.013,1.16,j*1.431,-.03,0,metal,.001);
 for(let k=-3;k<=3;k++){
  if(k)plate([[-.006,0],[0,-.012],[.006,0],[0,.012]].map(([x,z])=>[x+k*.3175,z+.727*j]),.045,.0003,ivory,.0003);
  if(abs(k)<2)plate([[-.012,0],[0,-.006],[.012,0],[0,.006]].map(([x,z])=>[x+1.362*j,z+k*.3175]),.045,.0003,ivory,.0003)
 }
}
for(let [x,z,r] of holes){
 let i=Math.sign(x),j=Math.sign(z);
 let cap=group(scene,x,0,z);
 cap.scale.set(i||1,1,j);
 // Leather castings with a round, recessed throat.
 let pts=i?[[-.078,.137],[.04,.137],[.087,.125],[.125,.087],[.137,.04],[.137,-.078],[.022,-.078]]:[[-.078,.115],[.078,.115],[.078,.005]];
 for(let k=0;k<=40;k++){
  let t=(i?-.55:-.025)*pi+(i?1.6:1.05)*pi*k/40;
  pts.push([r*cos(t),r*sin(t)])
 }
 if(i)pts.push([-.078,.022]);else pts.push([-.078,.005]);
 plate(pts,-.054,.097,hide,.003,cap);
 let well=new T.MeshBasicMaterial({color:0x130e0d,side:T.DoubleSide});
 cyl(r,r*.85,.13,0,-.065,0,well,cap);
 cyl(r*.96,r,.005,0,-.064,0,ink,cap);
 for(let k=0;k<22;k++){
  let t=(i?-.38:.05)*pi+(i?1.26:.9)*pi*k/21;
  box(.005,.001,.0008,.073*cos(t),.046,.073*sin(t),metal,cap).rotation.y=-t-pi/2
 }
 if(i){
  let p=[[-.078,.141],[.05,.141],[.10,.121],[.121,.10],[.141,.05],[.141,-.078],[.095,-.078],[.095,.055],[.055,.095],[-.078,.095]];
  plate(p,-.054,.021,metal,.002,cap)
 }else board(.16,.018,.016,0,-.042,.112,metal,.002,cap);
}
board(2.79,.165,1.52,0,-.13,0,dark,.018);
board(2.77,.013,1.50,0,-.175,0,metal);
board(2.65,.094,1.41,0,-.232,0,wood,.015);
for(let i of [-1,1])for(let j of [-1,1]){
 let g=group(scene,i*1.12,-.485,j*.505);
 board(.2,.48,.2,0,0,0,dark,.015,g);
 for(let y of [-.21,.17])board(.218,.02,.218,0,y,0,metal,.003,g);
 cyl(.092,.112,.053,0,-.25,0,hide,g)
}
// Chalk, inset top and paper band.
for(let [x,z,r] of [[-.93,-.754,.18],[1.381,.408,-.3]]){
 let chalk=group(scene,x,.046,z);chalk.rotation.y=r;
 board(.022,.021,.022,0,.011,0,surface(0x28839b),.001, chalk);
 box(.0245,.015,.0245,0,.009,0,surface(0x1b3555),chalk);
 for(let y of [.003,.015])box(.0246,.001,.0246,0,y,0,ivory,chalk);
 cyl(.007,.005,.0003,0,.0226,0,surface(0x16465b),chalk,28)
}
const cue=group();
for(let [start,end,r,s,m] of [[0,.005,.0058,.006,surface(0x28738b)],[.005,.025,.006,.0064,ivory],[.025,.779,.0064,.0106,surface(0xf1c98d,1)],[.779,.81,.0107,.011,metal],[.81,1.44,.011,.016,dark],[.99,1.27,.015,.016,hide],[1.44,1.47,.016,.015,hide]]){
 cyl(s,r,end-start,0,(start+end)/2,0,m,cue)
}
for(let y of [.815,.824,.98,1.28,1.389,1.4,1.43])cyl(.016,.016,.004,0,y,0,metal,cue);
for(const y of [.029,.033])cyl(.00654,.00654,.0016,0,y,0,metal,cue,32);
for(const y of [.841,.955,1.31,1.36])cyl(.0151,.0151,.003,0,y,0,ivory,cue,32);
function drawBalls(bs){
 for(let i=0;i<16;i++){centers[i].set(0,-10,0);balls[i].visible=false}
 for(let b of bs){
  let m=balls[b.n];if(b.p>=0&&b.fall>=.21)continue;
  m.visible=true;m.position.set(b.x,R,b.y);m.quaternion.fromArray(b.q);
  if(b.p>=0){
   let [x,y]=holes[b.p];m.position.lerp(V(x,R,y),min(1,b.fall*8));m.position.y-=4.9*b.fall*b.fall
  }
  centers[b.n].copy(m.position)
 }
}
// Merge furniture into a single draw call with vertex colours.
const room=group(),lamp=group(),flat=c=>new T.MeshBasicMaterial({color:c});
const walnut=flat(0x653c28),black=flat(0x221814),brass=flat(0xc18946),red=flat(0x713421),linen=flat(0xc78b50),luminous=flat(0xffc06d),blue=flat(0x37698b);
const ambient=shade(`
 varying vec3 pigment;
 void main(){
  vec3 n=normalize(wn),p=wp;
  if(p.y>2.19&&cameraPosition.y>2.15)discard;
  if(dot(cameraPosition.xz,p.xz)>10.0&&length(cameraPosition.xz)>3.1&&p.y>-.752)discard;
  vec3 col=pigment;
  vec2 uv=vec2(p.x+p.z,p.y);
  float noise=texture2D(grain,uv*.5).r-.5;
  float u=abs(n.x)>.7?p.z:p.x;
  vec2 room=abs(n.x)>.7?vec2(4.6,4.):vec2(4.,4.6);
  float d=length(vec2(mod(u+1.,2.)-1.,p.y-.94));
  float power=.19+.37*exp(-d*d*3.)+.12*abs(n.y);
  power+=.13*max(0.,dot(n,normalize(vec3(-p.x,1.,-p.z))));
  if(p.y<-.752){
   vec2 k=vec2(p.x*.62+floor(p.z*7.)*.368,p.z*7.);
   vec2 a=fract(k);
   float b=hash(floor(k));
   float v=sin(p.z*184.+sin(p.x*3.+p.z*24.)*2.+b*6.);
   float sh=smoothstep(.01,.7,length(max(abs(p.xz)-vec2(1.13,.53),0.)));
   float sp=exp(-sq((abs(p.z)-2.)*.93)-sq((abs(p.x)-2.)*.92));
   col=vec3(.28,.167,.112)*(.51+.37*b+.032*v+noise*.17)*(.11+.52*sh+.22*sp);
   vec3 oak=texture2D(swatch,vec2(p.x*.62,p.z*.85)).rgb;
   col*=mix(vec3(1.),vec3(.74)+oak*.81,ready);
   col+=vec3(.135,.076,.044)*sp*sh*(.85+.22*v);
   col*=.52+.48*smoothstep(.0,.015,min(min(a.x,1.-a.x)*7.,min(a.y,1.-a.y)));
  }else if(pigment.b>.51&&pigment.r<.4){
   vec2 s=vec2(u*19.,p.y*23.);
   col=vec3(.075,.163,.24)*(.55+p.y*.47);
   if(hash(floor(s))>.923)col+=vec3(.79,.52,.24)*rect(fract(s)-.5,vec2(.17,.18),.1);
  }else if(pigment.r>.98)col=vec3(1.,.94,.69);
  else{
   if(abs(p.y-.94)<1.36&&(abs(p.x)>4.58||abs(p.z)>3.98)){
    vec2 k=vec2(u*3.1+floor(p.y*9.)*.5,p.y*9.);
    vec2 j=abs(fract(k)-.5);
    col*=.64+.42*hash(floor(k))+.23*noise;
    col*=.5+.5*rect(j,vec2(.493,.474),.016);
   }
   col*=power*(1.+.12*noise);
   col+=vec3(1.,.56,.20)*(.38*exp(-d*d*5.)+.58*exp(-d*7.));
  }
  gl_FragColor=vec4(col,1.);
 }`.replace('varying vec3 pigment;', 'varying vec3 pigment;'),woodScan);
ambient.vertexShader='attribute vec3 tone; varying vec3 pigment;\n'+vertexShader.replace('lp=position;', 'lp=position; pigment=tone;');
box(10,.12,9,0,-.82,0,walnut,room);box(10,.1,9,0,2.52,0,black,room);
for(let k=-4;k<=4;k++)box(.125,.24,8,k,2.36,0,walnut,room);
for(let l=0;l<4;l++){
 let wall=group(room);wall.rotation.y=l*pi/2;
 let z=l%2?-4.6:-4;
 box(9.3,3.55,.1,0,.84,z-.05,red,wall);
 box(9.2,1.05,.072,0,-.25,z+.02,walnut,wall);
 for(let y of [.29,-.65,2.24])box(9.2,.073,.15,0,y,z+.055,black,wall);
 for(let x=-4;x<=4;x+=.5)box(.048,1,.08,x,-.21,z+.054,black,wall);
 for(let x=-4;x<=4;x+=2){
  cyl(.075,.075,.42,x,.88,z+.13,brass,wall,12);
  cyl(.107,.165,.22,x,.96,z+.18,luminous,wall,24);
  for(let y of [.841,1.08])cyl(.154,.154,.018,x,y,z+.18,brass,wall,20)
 }
 for(let x of [-3,-1,1,3]){
  let s=group(wall,x,.98,z+.062);
  if(l%2&&abs(x)===1||!l&&x===-3){
   box(1.55,1.97,.055,0,.1,0,blue,s);
   for(let i=-2;i<=2;i++)box(.036,2,.079,i*.38,.1,.036,black,s);
   for(let j=-2;j<=2;j++)box(1.59,.04,.091,0,.1+j*.48,.035,black,s);
  }else if(x===3){
   for(let y of [-.89,.29])box(1.27,.09,.16,0,y,.09,walnut,s);
   for(let i=-4;i<=4;i++)cyl(.008,.025,1.5,.125*i,-.12,.13,linen,s,10)
  }else{
   box(1.24,.92,.065,0,.13,0,brass,s);box(1.19,.87,.065,0,.13,.01,black,s);
   for(let i=-2;i<=2;i++){
    let j=(l+(x===1?2:0)),offset=.126+.105*cos(2*i+j);
    cyl(.087,.087,.03,.177*i,offset,.069,[red,blue,brass][(i+j+3)%3],s,28).rotation.x=pi/2;
    cyl(.032,.032,.01,.177*i,offset,.086,linen,s,22).rotation.x=pi/2;
   }
   for(let y of [-.126,.40])box(.83,.003,.012,0,y,.057,brass,s)
   for(let i of [-1,1])box(.78,.009,.012,.05*i,.13,.06,brass,s).rotation.z=i*.48;
   let sofa=group(wall,x,-.46,z+.59);
   board(1.83,.21,.76,0,-.05,0,black,.058,sofa);
   board(1.85,.54,.2,0,.215,-.33,red,.066,sofa);
   for(let i of [-1,1]){
    board(.17,.4,.7,i*.91,.091,0,red,.057,sofa);
    board(.748,.105,.55,i*.411,.135,.11,red,.054,sofa)
   }
   for(let j=-4;j<=4;j++)for(let y of [.29,.42])box(.019,.019,.02,j*.17,y,-.149,black,sofa);
   cyl(.32,.33,.041,0,.21,1.03,walnut,sofa);
   cyl(.044,.094,.47,0,-.046,1.03,brass,sofa)
  }
 }
}
// Turned brass clock with raised markers and two hands.
let clockFace=group(room,0,1.79,-3.78);
for(let [r,z,m] of [[.263,0,brass],[.245,.024,black],[.22,.041,linen]]){
 cyl(r,r,.028,0,0,z,m,clockFace,48).rotation.x=pi/2;
}
for(let k=0;k<12;k++){
 let a=k*pi/6;
 box(.008,.034,.01,.183*sin(a),.183*cos(a),.06,black,clockFace).rotation.z=-a
}
for(let [a,l] of [[-.94,.118],[1.23,.158]])box(.011,l,.01,.5*l*sin(a),.5*l*cos(a),.07,black,clockFace).rotation.z=-a;
// Planters and a second playing table along the rear wall.
for(let side of [-1,1]){
 let pot=group(room,side*3.48,-.59,-2.61);
 cyl(.22,.15,.34,0,0,0,black,pot);
 cyl(.228,.225,.025,0,.159,0,brass,pot);
 for(let i=0;i<32;i++){
  let a=rand()*6.28,rad=rand()*.22;
  let m=mesh(new T.SphereGeometry(1,6,6),flat(i%2?0x345033:0x486736),pot,rad*cos(a),.29+rand()*.43,rad*sin(a));
  m.scale.set(.075,.37,.025);m.rotation.set(0,-a,-rad*4.8,'YXZ')
 }
}
const sideTable=group(room,0,-.021,2.77);
board(2.46,.21,1.34,0,-.13,0,walnut,.028,sideTable);
box(2.30,.025,1.18,0,0,0,flat(0x107564),sideTable);
for(let i of [-1,1]){
 board(2.36,.055,.086,0,.014,i*.624,walnut,.012,sideTable);
 board(.09,.055,1.2,i*1.193,.014,0,walnut,.012,sideTable);
 for(let j of [-1,1])box(.16,.63,.16,i*1.018,-.43,.524*j,black,sideTable)
}
for(let s of [-1,1]){
 for(let i of [-1,1])cyl(.005,.005,1.24,s*.865,1.84,i*.21,black,lamp,8);
 box(.03,.065,.63,s*1.01,1.197,0,brass,lamp);
 box(2,.065,.03,0,1.197,s*.3,brass,lamp)
}
box(2,.058,.58,0,1.205,0,black,lamp);
for(let x of [-.667,0,.667])box(.635,.009,.531,x,1.17,0,luminous,lamp);
function batch(root){
 root.updateMatrixWorld(true);
 let pos=[],nor=[],tone=[];
 root.traverse(m=>{
  if(!m.isMesh)return;
  let a=m.geometry.index?m.geometry.toNonIndexed():m.geometry;a.applyMatrix4(m.matrixWorld);
  pos.push(...a.attributes.position.array);nor.push(...a.attributes.normal.array);
  let c=m.material.color.clone().convertLinearToSRGB();
  for(let i=0;i<a.attributes.position.count;i++)tone.push(c.r,c.g,c.b);
  a.dispose()
 });
 root.clear();
 let geo=new T.BufferGeometry();
 for(let [n,a] of [['position',pos],['normal',nor],['tone',tone]])geo.setAttribute(n,new T.Float32BufferAttribute(a,3));
 mesh(geo,ambient,root)
}
batch(room);batch(lamp);
const postScene=new T.Scene(),postCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
let rt=new T.WebGLRenderTarget(1,1);rt.depthTexture=new T.DepthTexture(1,1);
const post=new T.ShaderMaterial({uniforms:{img:{value:rt.texture},depth:{value:rt.depthTexture},focus:{value:.26},aspect:{value:1}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 v;uniform sampler2D img,depth;uniform float focus,aspect;
 float z(vec2 uv){return .009/(1.-texture2D(depth,uv).r*(1.-.009/36.));}
 void main(){
  float d=z(v);
  vec3 col=texture2D(img,v).rgb;
  float coc=min(.011,abs(1.-focus/d)*.018);
  if(coc>.00065){
   vec3 acc=col;float w=1.;
   vec2 p=vec2(1.,0.);
   for(int i=1;i<=28;i++){
    p=mat2(-.73737,.67549,-.67549,-.73737)*p;
    vec2 uv=v+p*vec2(1./aspect,1.)*sqrt(float(i)/28.)*coc;
    vec3 c=texture2D(img,uv).rgb;
    float a=1.+4.*c.r*c.r;
    acc+=c*a;w+=a;
   }
   col=acc/w;
  }
  col*=1.015-.70*dot(v-.5,v-.5);
  gl_FragColor=vec4(col,1.);
 }`});
mesh(new T.PlaneGeometry(2,2),post,postScene);
let dynamicScale=1;
function resize(q=0){
 let w=innerWidth,h=innerHeight;
 let d=min(sqrt(4600000/(w*h)),[min(devicePixelRatio,1.85,sqrt(2160000/(w*h)))*dynamicScale,2.25,1.55,1.12,.8][q]);
 quality.value=q===4?0:1;
 gl.setPixelRatio(d);gl.setSize(w,h,false);camera.aspect=w/h;
 rt.setSize(Math.floor(w*d),Math.floor(h*d));post.uniforms.aspect.value=w/h;camera.updateProjectionMatrix()
}
function render(focus=0){
 lamp.visible=camera.position.y<1.125;
 if(focus&&gl.capabilities.isWebGL2&&quality.value){
  gl.setRenderTarget(rt);gl.render(scene,camera);gl.setRenderTarget(null);
  post.uniforms.focus.value=focus;gl.render(postScene,postCam)
 }else gl.render(scene,camera)
}
const display=[[8,0,0,.13,-.23,-.17],[3,.059,-.025,-.25,-.48,.46],[9,-.055,-.042,.16,-.32,-.54],[2,.003,-.077,-.41,-.49,.23],[14,.102,.033,-.81,-.32,.42],[1,-.114,-.106,-.44,-.38,.13],[4,.048,-.139,1,-.6,.32],[10,-.021,-.162,-.77,-.31,-.42],[5,.144,-.118,-1,-.66,.47],[0,-.258,-.291,0,0,0]].map(([n,x,y,a,b,c])=>{
 let obj=make(n,x,y);obj.q=new T.Quaternion().setFromEuler(new T.Euler(b,a,c,'YXZ')).toArray();return obj
});
function titleScene(time){
 let small=camera.aspect<.94,angle=.26+.066*sin(time*.18);
 let distance=small?.323:.304,tx=small?0:-.052*camera.aspect/1.65;
 let target=V(tx,small?-.016:.033,0);
 camera.position.set(tx+distance*sin(angle),.087,distance*cos(angle));camera.lookAt(target);
 camera.fov=small?39:28;camera.updateProjectionMatrix();
 drawBalls(display);cue.visible=true;cue.position.set(-.044,.009,.058);cue.quaternion.setFromUnitVectors(V(0,1,0),V(-1,.11,.58).normalize());
 stickA.value.copy(cue.position);stickB.value.set(-1.044,.119,.638);
 render(camera.position.length()-.024)
}
