import {V,PI,TAU,group,mat,put,box,oval,rod,line,loft,batch,canvas,shadow} from './mesh.js';
import {carColors,traffic,center,height,slope,turn,vehicle} from './course.js';
const T=window.THREE;
const chrome=mat(0xe0ded8,.2,.81),rubber=0x1e1b1a,dark=0x30292b;
function sign(g,text,base,ink,w,h,x,y,z,angle=0){
 const t=canvas(512,128,(c,W,H)=>{
   c.fillStyle=base;c.fillRect(0,0,W,H);c.font='900 95px sans-serif';c.fillStyle=ink;c.textAlign='center';c.fillText(text,256,98,480);
 });
 const o=put(g,new T.PlaneGeometry(w,h),mat(0xffffff,.55,.09,{map:t}),x,y,z);o.rotation.y=angle;
}
function wheel(g,x,z){
 const s=Math.sign(x),a=(off=0)=>V(x+off*s,.362,z);
 rod(g,rubber,a(-.112),a(.103),.344,.344,24);
 const o=put(g,new T.TorusGeometry(.288,.065,7,24),rubber,x+.073*s,.362,z);o.rotation.y=PI/2;
 rod(g,chrome,a(.105),a(.137),.236,.221,24);
 rod(g,dark,a(.138),a(.14),.186,.186,20);
 for(let i=0;i<8;i++){
   const r=i*PI/4;
   const o=box(g,chrome,x+.144*s,.362+.126*Math.sin(r),z+.126*Math.cos(r),.018,.046,.138);
   o.rotation.x=-r;
 }
 rod(g,chrome,a(.14),a(.159),.087,.077,12);
}
const power=(a,n)=>Math.sign(a)*Math.pow(Math.abs(a),n);
function car(t,id){
 const g=group(),paint=mat(carColors[id],.26,.27);
 const van=[3,6].includes(id),sport=[1,4,7].includes(id),roof=sport?1.31:1.47;
 const glass=mat(0x384b59,.103,.58);
 function shell(m,profile){
  return loft(g,m,profile,36,([y,w,len,z,n=.33,shadow=1],a)=>{
    const x=power(Math.sin(a),n),d=power(Math.cos(a),n);
    return [w*x,y,z+len*d,shadow*(.95+.1*Math.cos(a*2))]
  })
 }
 shell(paint,[[.202,.68,1.86,0,.4,.32],[.27,.838,2.104,0,.31,.52],[.334,.91,2.19,0],[.524,.942,2.24,0],[.68,.939,2.239,0],[.738,.926,2.24,0],[.81,.92,2.194,.013],[.851,.89,2.14,.02],[.867,.762,2.066,.022],[.876,.001,.001,0]]);
 shell(glass,[[.84,.867,van?1.706:1.444,van?.366:.132],[.91,.854,van?1.661:1.364,van?.387:.148],[roof-.08,.731,van?1.319:.927,van?.522:.19],[roof-.02,.695,van?1.244:.846,van?.51:.2]]);
 shell(paint,[[roof-.054,.737,van?1.35:.934,van?.51:.19],[roof-.004,.699,van?1.295:.888,van?.50:.19],[roof+.04,.598,van?1.198:.791,van?.506:.194],[roof+.055,.02,.02,.18]]);
 shell(chrome,[[.778,.924,2.209,0],[.796,.924,2.209,0]]);
 for(const s of [-1,1]){
   const x=.857*s,X=.721*s;
   for(const z of [-1.46,1.46]){
     const arch=[];
     for(let j=0;j<=12;j++){
       const a=PI*j/12;
       arch.push(V((.944-.027*Math.cos(a)**2)*s,.341+.419*Math.sin(a),z+.422*Math.cos(a)));
     }
     line(g,paint,arch,.031,5);
     rod(g,0x141418,V(.874*s,.362,z),V(.939*s,.362,z),.379,.378,26);
     wheel(g,.848*s,z);
   }
   box(g,chrome,.948*s,.393,0,.015,.022,2.1);
   box(g,rubber,.931*s,.302,0,.045,.042,2.164);
   if(id===0)for(let j=0;j<20;j++){
     box(g,dark,.941*s,.713,-.99+j*.097,.016,.046,.048);
     box(g,dark,.941*s,.667,-.942+j*.097,.016,.046,.048);
   }
   for(const [z1,z2,r] of [[-1.153,-.59,.036],[.23,.25,.057],[van?1.897:1.424,van?1.755:1,.068]]){
     rod(g,z1===.23?rubber:paint,V(x,.856,z1),V(X,roof-.032,z2),r);
   }
   for(const z of [.14,1.05])box(g,chrome,.93*s,.735,z,.03,.031,.18);
   rod(g,chrome,V(.856*s,.907,-.852),V(1.002*s,.968,-.83),.016);
   oval(g,paint,1.009*s,.982,-.829,.106,.064,.092);
   oval(g,chrome,1.008*s,.984,-.767,.089,.048,.041);
   box(g,dark,.902*s,.334,0,.032,.069,2.42);
   for(const z of [-.87,.318,1.173])box(g,0x35312d,.942*s,.542,z,.007,.302,.009);
   const lamp=mat(0xcd1b10,.27,.15,{emissive:0x870b04});
   const front=mat(0xe4efed,.19,.3,{emissive:0x736e5c});
   for(const face of [-1,1]){
     // Mount the reflectors just proud of the curved nose. The outer lens wraps onto the wing.
     const housing=group(g,.598*s,.651,2.214*face);
     housing.rotation.y=.212*face*s;
     const h=sport?.133:.173;
     box(housing,rubber,0,0,0,.481,h+.029,.092);
     box(housing,face===1?lamp:chrome,0,0,.049*face,.442,h,.022);
     if(face<0){
       for(const a of [-.103,.052]){
         rod(housing,dark,V(a*s,0,-.061),V(a*s,0,-.066),h*.46,h*.46,12);
         rod(housing,front,V(a*s,0,-.067),V(a*s,0,-.074),h*.364,h*.291,12);
       }
     }
     box(housing,face===1?lamp:front,-.031*s,.36*h,.068*face,.365,.023,.015);
     box(housing,face===1?front:0xff9d2c,.171*s,0,.066*face,.072,h*.87,.011);
   }
 }
 for(const s of [-1,1]){
   box(g,chrome,0,.409,2.229*s,1.63,.085,.077);
   box(g,rubber,0,.332,2.221*s,1.52,.053,.079);
   if(s<0){
    box(g,dark,0,.655,-2.253,.711,.191,.037);
    for(let i=0;i<4;i++)box(g,chrome,0,.589+i*.044,-2.277,.692,.012,.017);
    oval(g,chrome,0,.664,-2.29,.072,.044,.014);
    box(g,rubber,0,.485,-2.25,1.08,.056,.021);
    box(g,0xf3edda,0,.417,-2.277,.373,.136,.015);
    for(let i=-3;i<=3;i++)box(g,dark,.04*i,.415,-2.286,.021,.058,.006);
   }else{
    box(g,0xffedca,0,.57,2.258,.389,.15,.038);
    for(let i=-3;i<=3;i++)box(g,dark,.041*i,.55,2.28,.018,.064,.01);
    oval(g,chrome,0,.751,2.254,.075,.031,.024);
   }
 }
 if(id===0){box(g,dark,0,roof+.095,.123,.458,.133,.16);box(g,0xffd060,0,roof+.112,.126,.42,.119,.162);sign(g,"TAXI","#ffdc79","#241e14",.423,.102,0,roof+.113,.21)}
 if(sport){box(g,paint,0,.932,2,1.78,.054,.21);for(const s of [-1,1])box(g,dark,.568*s,.89,2,.07,.095,.102)}
 batch(g);shadow(g,t,3.65,6.78,.94);return g;
}
function cable(t){
 const g=group(),red=mat(0x8c211f,.42,.14),ivory=0xffe6b2,gold=mat(0xe8b664,.34,.45),wood=0x7d3e21;
 // Cable car with open end platforms, glazed hardwood saloon and double clerestory roof.
 box(g,dark,0,.47,0,9.37,.38,1.94);box(g,wood,0,.73,0,10.06,.21,2.34);
 box(g,red,0,1.304,0,5.31,1.01,2.183);box(g,wood,0,1.22,0,9.29,.87,.27);
 box(g,0x49332b,0,1.84,0,5.33,.16,2.216);
 const glass=mat(0x39454a,.18,.27);
 box(g,glass,0,2.319,0,5.22,.96,2.048);
 for(const s of [-1,1]){
   for(const a of [-1,1])for(const x of [2.28,3.52]){
     rod(g,dark,V(a*x,.343,s*.609),V(a*x,.343,s*.89),.35,.35,18);
     rod(g,chrome,V(a*x,.343,s*.891),V(a*x,.343,s*.929),.224,.216,16);
   }
   box(g,0x313139,0,.62,s*1.162,10.19,.084,.085);
   for(const a of [-1,1]){
     box(g,wood,3.75*a,1.077,s*.615,1.96,.14,.67);
     for(let j=0;j<4;j++)box(g,0xae6734,3.75*a,1.24+j*.118,s*.255,1.992,.091,.092);
     box(g,dark,3.86*a,.435,s*1.16,2.285,.094,.344);
     for(const k of [3.09,3.94,4.76])rod(g,gold,V(k*a,.737,s*1.064),V(k*a,2.937,s*1.064),.033);
   }
   for(let j=0;j<=7;j++){
     const x=-2.653+j*.758;
     box(g,ivory,x,2.305,1.065*s,.089,1.068,.134);
     if(j<7)box(g,wood,x+.377,2.593,1.057*s,.679,.035,.075);
     if(j%2===0)box(g,gold,x,1.318,s*1.1,.015,.805,.021);
   }
   for(const y of [.891,1.71,1.82,2.78,2.89])box(g,y===1.82?ivory:gold,0,y,1.111*s,5.41,.039,.037);
   box(g,red,s*4.94,1.268,0,.16,.897,2.078);
   box(g,ivory,s*4.94,1.788,0,.17,.19,2.08);
   box(g,0x352c2a,s*5.028,.77,0,.183,.16,2.28);
   for(const z of [-.99,-.345,.345,.99])box(g,ivory,s*4.944,2.36,z,.109,1.15,.095);
   rod(g,gold,V(s*5,1.373,0),V(s*5.093,1.373,0),.208,.197,18);
   rod(g,0xfff6d2,V(s*5.092,1.373,0),V(s*5.111,1.373,0),.151,.151,18);
   for(let j=0;j<17;j++)box(g,wood,-3.288+j*.411,3.278,s*.739,.048,.211,.051);
   sign(g,'POWELL    &    HYDE','#841f19','#ffdb95',2.24,.39,0,1.327,s*1.132,s<0?PI:0);
 }
 box(g,ivory,0,2.878,0,10.154,.197,2.336);
 box(g,red,0,3.025,0,10.282,.124,2.522);
 box(g,0x392d2a,0,3.111,0,10.206,.089,2.429);
 box(g,0x514138,0,3.249,0,6.678,.243,1.466);
 box(g,red,0,3.403,0,6.953,.114,1.787);box(g,0x3c3530,0,3.484,0,6.843,.07,1.745);
 for(const x of [-2.7,-1.34,0,1.34,2.7]){
   box(g,0x706452,x,3.532,0,.043,.039,1.732);
   for(const z of [-.703,.703])oval(g,gold,x,3.552,z,.035,.017,.035);
 }
 for(const x of [-2.113,.638,2.113]){
   rod(g,0x4e463d,V(x,3.511,0),V(x,3.618,0),.143,.139,12);
   rod(g,0x6a5940,V(x,3.611,0),V(x,3.692,0),.207,.065,14);
 }
 batch(g);shadow(g,t,13.8,4.31,.91);return g
}
export function vehicles(scene,t){
 // Static radiance from the same skyline and coloured houses used by the street.
 const faces=Array.from({length:6},(_,n)=>canvas(256,256,(c,w,h)=>{
   const blue=c.createLinearGradient(0,0,0,h);
   blue.addColorStop(0,'#91c7fa');blue.addColorStop(.58,'#fff4cf');blue.addColorStop(.61,'#5d5957');blue.addColorStop(1,'#615652');
   c.fillStyle=blue;c.fillRect(0,0,w,h);
   if(n===2)c.drawImage(t.bay.image,0,0,1024,546,0,0,256,256);
   else if(n===3)c.drawImage(t.asphalt.image,0,0,256,256);
   else if(n===0||n===1)c.drawImage(t.facades.image,0,52,256,121);
   else c.drawImage(t.bay.image,0,0,256,167);
 }).image);
 const env=new T.CubeTexture(faces);env.colorSpace=T.SRGBColorSpace;env.needsUpdate=true;
 const fleet=carColors.map((_,i)=>car(t,i));const tram=cable(t);
 for(const item of [...fleet,tram])item.traverse(o=>{
   if(o.material?.isMeshStandardMaterial){
     o.material.envMap=env;o.material.envMapIntensity=o.material.roughness<.4?1.57:.51;
   }
 });
 const units=traffic.map(o=>{
   const g=(o.type==='tram'?tram:fleet[o.paint]).clone();
   scene.add(g);return [o,g];
 });
 return p=>{
   for(const [o,g] of units){
    const d=o.s-p.s;g.visible=d>-18&&d<160;
    if(!g.visible)continue;
    const {s,x}=vehicle(o,p);
    if(Math.abs(x)>19||s<p.s-15){g.visible=false;continue}
    g.position.set(center(s)+x,height(s)+.007,-s);
    const r=o.cross?(o.type==='tram'?0:-o.cross*PI/2): -Math.atan(turn(s));
    const reverse=o.move||o.park&&o.x<0;
    g.rotation.set((reverse?-1:1)*Math.atan(slope(s)/Math.hypot(1,turn(s))),r+(reverse?PI:0),0,'YXZ');
   }
 }
}
