'use strict';
const T=THREE,$=s=>document.getElementById(s), PI=Math.PI,TAU=PI*2,
 {sin,cos,hypot,atan2,abs,min,max,sqrt,pow}=Math, clamp=(x,a=0,b=1)=>max(a,min(b,x)),
 lerp=(a,b,t)=>a+(b-a)*t, ease=t=>t*t*(3-2*t), damp=(a,b,k,t)=>lerp(a,b,1-Math.exp(-k*t)),
 wrap=a=>atan2(sin(a),cos(a)),turn=(a,b,k,t)=>a+damp(0,wrap(b-a),k,t),
 V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rgb=c=>new T.Color(c).convertLinearToSRGB(),
 canvas=$('game'),scene=new T.Scene(),camera=new T.PerspectiveCamera(54,innerWidth/innerHeight,.055,640);
let seed=42919;
function rnd(a=0,b=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return lerp(a,b,seed/4294967296)}
function pick(a){return a[Math.floor(rnd(0,a.length))]}
function group(parent=scene,x=0,y=0,z=0){let obj=new T.Group(); obj.position.set(x,y,z);parent.add(obj);return obj}
function geo(data,index){let g=new T.BufferGeometry(); for(let [k,[arr,n]] of Object.entries(data))g.setAttribute(k,new T.Float32BufferAttribute(arr,n));if(index)g.setIndex(index);return g}
function mesh(g,m,p=scene){const o=new T.Mesh(g,m);p.add(o);return o}
let R;
try {R=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',stencil:false})}catch(e){if($('load'))$('load').textContent='Spelet behöver WebGL. Prova att starta om webbläsaren och slå på grafikacceleration.';throw e}
R.setSize(innerWidth,innerHeight,false);
R.setClearColor(0x71ceff);
const U={time:{value:0},sun:{value:V(.59,.78,.28).normalize()},cave:{value:0},lit:{value:0},cut:{value:0},hero:{value:V()},fog:{value:1},low:{value:0}};
function shader(vertexShader,fragmentShader,props={},uniforms={}){
 return new T.ShaderMaterial({uniforms:{...U,...uniforms},vertexShader,fragmentShader,...props})
}
const lightCode=`
 uniform vec3 sun,hero;
 uniform float time,cave,lit,fog,low,cut;
 float sat(float a){return clamp(a,0.,1.);}
 vec3 atmosphere(vec3 c,vec3 p){
   vec3 v=p-cameraPosition;
   float l=length(v);
   float haze=1.-exp(-pow(l*.0102*fog,1.42));
   vec3 sky=mix(vec3(.39,.75,.99),vec3(.89,.974,1.),smoothstep(70.,285.,l));
   sky+=vec3(.14,.08,.04)*pow(max(0.,dot(normalize(v),sun)),6.);
   return mix(c,mix(sky,vec3(.13,.135,.435),cave),mix(haze,1.-exp(-l*.038),cave));
 }
`;
const rigMat=shader(`
attribute vec3 tone,optics;
varying vec3 N,P,C,M;
void main(){
 vec4 w=modelMatrix*vec4(position,1.);
 N=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
 P=w.xyz;C=tone;M=optics;
 gl_Position=projectionMatrix*viewMatrix*w;
}`, lightCode+`
varying vec3 N,P,C,M;
void main(){
 vec3 n=normalize(N),v=normalize(cameraPosition-P),r=reflect(-v,n);
 float fr=pow(1.-sat(dot(n,v)),3.);
 float ao=smoothstep(-.4,.85,n.y)*.3+.7;
 vec3 tint=mix(vec3(.56,.71,.83),vec3(.91,.994,1.08),.5+.5*n.y);
 float d=sat(dot(n,sun)*.83+.24);
 vec3 c=C*(tint*.76+vec3(.49,.425,.29)*d)*(.8+.2*ao);
 float metal=M.x,rough=M.y;
 vec3 env=mix(vec3(.44,.55,.42),vec3(.53,.81,1.),smoothstep(-.3,.24,r.y));
 float box1=smoothstep(.88,.96,dot(r,normalize(vec3(-.57,.79,.32))));
 float box2=smoothstep(.938,.98,dot(r,normalize(vec3(.82,.43,-.48))));
 float strip=pow(sat(1.-abs(r.y-.5)*8.),3.)*.28;
 float spec=pow(sat(dot(normalize(v+sun),n)),6./(rough*rough));
 c=mix(c,c*vec3(.6,.65,1.2)+C*vec3(.1,.18,.23),cave);
 c+=env*(.038+fr*.49+metal*.15)*ao;
 c+=mix(vec3(1.,.98,.94),C,.85*metal)*(box1*.50+box2*.76+spec*1.12+strip)*max(.15,1.-rough*1.95);
 c+=vec3(.55,.93,1.)*pow(sat(dot(n,normalize(vec3(-.73,.27,-.67)))),5.)*(.25+.3*cave);
 c+=vec3(1.,.86,.46)*fr*sat(dot(n,sun)+.3)*.65;
 c=mix(c,C*(.91+.14*M.z)+.065,min(1.,M.z));c+=lit*.12;
 gl_FragColor=vec4(c,1.);
}`);
async function makeNova(){
 const bytes=Uint8Array.from(atob(novaPack),v=>v.charCodeAt(0)),src=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 const view=new DataView(await new Response(src).arrayBuffer()), rig={root:group()},[joints,palette]=novaRig;let off=0;
 const colors=palette.map(([hex,...opt])=>[rgb('#'+hex).toArray(),opt]);
 for(let [name,pos,parent,n,k] of joints){
   const b=rig[name]=group(rig[parent||'root'],...pos),vs=[],ns=[],cs=[],ms=[],ix=[];
   for(let i=0;i<n;i++,off+=10){
    for(let j=0;j<3;j++){vs.push(view.getInt16(off+j*2,true)/30000);ns.push(view.getInt8(off+6+j)/127)}
    let [col,mat]=colors[view.getUint8(off+9)];cs.push(...col);ms.push(...mat)
   }
   for(let i=0;i<k;i++,off+=2) ix.push(view.getUint16(off,true));
   const part=mesh(geo({position:[vs,3],normal:[ns,3],tone:[cs,3],optics:[ms,3]},ix),rigMat,b);part.castShadow=true;part.layers.enable(1);
 }
 return rig;
}
function pose(b,t,s,dt=.016){
 const {speed=0,phase=0,vy=0,land=0,spin=0,bank=0,hop=0,hurt=0,edge=0,hang=0,interact=0,win=0,water=0,look=0,menu=0,brake=0}=s;
 let bob=sin(t*3),sw=sin(phase),stride=speed*(1-hop)*(1-hang),rise=clamp(vy*.15,-1,1)*hop,jump=hop*(1-hang),fall=clamp(-vy*.15)*hop;
 const blink=clamp((abs((t+1.15)%4.65-2.25)-.018)*13,.05,1);
 function rot(o,x,y,z,k=16){o.rotation.set(damp(o.rotation.x,x,k,dt),damp(o.rotation.y,y,k,dt),damp(o.rotation.z,z,k,dt))}
 b.hips.position.y=.515+.014*bob+.065*abs(sw)*stride-.107*land-.056*brake+win*(.1+.1*sin(t*9));
 b.hips.rotation.y=spin*TAU;
 rot(b.chest,.26*speed-.19*brake-.24*hurt+.17*land+.22*hang,sw*.13*stride+sin(t*2)*.08*menu,-bank*.19+sin(t*6)*.13*win);
 rot(b.head,-.16*speed+.028*bob+.07*fall+.29*hang-.04*menu,look+.064*cos(t*1.2),-.09*menu+.046*sin(t*1.8)-bank*.1+.14*interact,8);
 b.smile.scale.y=1+.8*win+.6*interact-.8*hurt;
 b.smile.scale.x=1+.21*menu-.44*fall;
 for(let d of [-1,1]){
  const i=d<0?'L':'R',wave=menu*(d>0?clamp(.65+sin(.95*t)*1.25):0),sp=spin>0?.95:0;
  b['eye'+i].scale.y=blink*(1-.59*hurt-.32*win+.14*fall);
  rot(b['ear'+i],-.14*speed+.04*sin(t*4+d)+land*.26,0,d*(-.045*sin(t*3+d)-.1*jump+.24*hurt));
  rot(b['arm'+i],d*sw*.81*stride-.23*jump-.7*hang-.52*interact-.3*wave,-.11*d,d*(.23+.032*bob+1.86*wave+.68*jump+.55*fall+1.24*edge+1.39*sp+1.89*hang+2.06*win+.32*water));
  rot(b['hand'+i],-.16-.59*stride-.64*wave-.55*interact-.68*hang,0,d*(-.065+wave*(.30*sin(t*10)+.23)));
  const lift=max(0,d*sw)*stride;
  rot(b['leg'+i],-d*sw*.86*stride-.49*land-(d<0?.94:.18)*jump-.43*hang+.22*brake,0,d*(.044+.065*jump));
  rot(b['foot'+i],.76*lift+.86*land+.39*jump+.5*hang,d*.105,0);
  rot(b['flag'+(d>0?1:0)],.15+.91*speed+.18*sin(t*5+d)+jump*.49,-.48,.15*cos(t*4+d)-.31)
 }
}
