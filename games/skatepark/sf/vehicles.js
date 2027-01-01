import {V,PI,TAU,group,mat,put,box,oval,rod,line,loft,batch,canvas,shadow} from './mesh.js?v=sto1';
import {nyc,sthlm,carColors,traffic,center,height,slope,turn,vehicle} from './course.js?v=room2';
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
function car(t,id,distant=false){
 const g=group(),paint=mat(carColors[id],.26,.27);
 const van=[3,6].includes(id),sport=[1,4,7].includes(id),roof=sport?1.31:1.47;
 const glass=mat(0x384b59,.103,.58);
 function shell(m,profile){
  return loft(g,m,profile,distant?16:36,([y,w,len,z,n=.33,shadow=1],a)=>{
    const x=power(Math.sin(a),n),d=power(Math.cos(a),n);
    return [w*x,y,z+len*d,shadow*(.95+.1*Math.cos(a*2))]
  })
 }
 shell(paint,[[.202,.68,1.86,0,.4,.32],[.27,.838,2.104,0,.31,.52],[.334,.91,2.19,0],[.524,.942,2.24,0],[.68,.939,2.239,0],[.738,.926,2.24,0],[.81,.92,2.194,.013],[.851,.89,2.14,.02],[.867,.762,2.066,.022],[.876,.001,.001,0]]);
 shell(glass,[[.84,.867,van?1.706:1.444,van?.366:.132],[.91,.854,van?1.661:1.364,van?.387:.148],[roof-.08,.731,van?1.319:.927,van?.522:.19],[roof-.02,.695,van?1.244:.846,van?.51:.2]]);
 shell(paint,[[roof-.054,.737,van?1.35:.934,van?.51:.19],[roof-.004,.699,van?1.295:.888,van?.50:.19],[roof+.04,.598,van?1.198:.791,van?.506:.194],[roof+.055,.02,.02,.18]]);
 // On the far side of the next junction these cars are only a few dozen pixels wide.
 // Retain the same lofts, paint and wheel positions but omit the grille, hubs and trim.
 if(distant){
   for(const a of [-1,1]){
     for(const z of [-1.46,1.46]){
       rod(g,rubber,V(.79*a,.362,z),V(.969*a,.362,z),.369,.369,10);
       rod(g,chrome,V(.97*a,.362,z),V(.99*a,.362,z),.216,.216,8);
     }
     box(g,0xb51a0f,.59*a,.654,2.203,.466,.172,.07);
     box(g,0xffefd0,.59*a,.654,-2.203,.466,.172,.07);
     box(g,0xf5f6ef,0,a>0?.57:.417,2.265*a,.538,.13,.033);
   }
   batch(g);shadow(g,t,3.65,6.78,.94);return g;
 }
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
 if(sthlm)for(const d of [-1,1]){
   box(g,0xf5f6ef,0,d<0?.417:.57,2.289*d,.538,.13,.016);
   box(g,0x1553af,-.241*d,d<0?.417:.57,2.301*d,.05,.131,.013);
   for(const j of [-3,-2,-1,1,2,3])box(g,0x222930,d*(.027+j*.054),d<0?.417:.57,2.302*d,.026,.067,.013);
 }
 if(nyc&&id===0){for(const side of [-1,1]){sign(g,'NYC  ◉','#efaa1f','#161819',.705,.194,-.263,.536,.954*side,side<0?PI:0)}}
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
// Northbound crosstown bus and NYC Parks cast iron benches.
function transit(t){
 const g=group(),blue=mat(sthlm?0xb72a28:0x125599,.33,.31),ivory=sthlm?0xd52722:0xf0f0e2,glass=mat(0x232e36,.14,.57);
 box(g,0x151d27,0,.524,0,9.91,.54,2.24);
 box(g,blue,0,.965,0,10.05,1.18,2.408);
 box(g,ivory,0,1.33,0,10.114,.745,2.41);
 box(g,glass,0,2.096,0,10.12,1.228,2.376);
 box(g,ivory,0,2.826,0,10.08,.245,2.43);
 box(g,blue,0,2.957,0,9.97,.055,2.427);
 box(g,0xcacbc3,-.93,3.073,0,5.749,.28,2.097);
 for(const x of [-2.4,.51]){
  rod(g,0x3d474e,V(x,3.19,0),V(x,3.247,0),.64,.64,24);
  for(let j=0;j<7;j++)box(g,0x707980,x,3.25,(j-3)*.153,1-.041*Math.abs(j),.024,.048)
 }
 for(const s of [-1,1]){
  const z=s*1.216;
  box(g,0xf5c62a,0,1.033,z,10.14,.074,.029);
  box(g,blue,0,1.407,z,10.13,.073,.03);
  for(let n=0;n<11;n++){
   const x=-4.988+.996*n;
   box(g,dark,x,2.11,s*1.193,.08,1.24,.043);
   if(n<10){box(g,chrome,x+.499,2.433,s*1.196,.971,.025,.02);
    box(g,0xffdba0,x+.49,2.823,s*1.222,.135,.051,.035)}
  }
  for(const x of [-3.34,3.34]){
   const pin=v=>V(x,.502,s*v);
   rod(g,0x161a1c,pin(.928),pin(1.235),.524,.524,24);
   rod(g,chrome,pin(1.236),pin(1.264),.327,.304,24);
   rod(g,0x556166,pin(1.264),pin(1.293),.15,.137,18);
   for(let j=0;j<8;j++){
    const a=PI*j/4,u=x+Math.sin(a)*.23,y=.503+Math.cos(a)*.23;
    rod(g,dark,V(u,y,1.265*s),V(u,y,1.27*s),.036,.036,6)
   }
  }
  for(const x of [-1.4,4.433]){
   box(g,0x202830,x,1.513,z,.988,2.14,.056);
   for(const a of [-1,1])box(g,glass,x+a*.237,1.543,s*1.249,.381,1.845,.023);
  }
  sign(g,sthlm?'2    SVEAVÄGEN':'M42    •    CROSSTOWN','#131b1c','#ffbe42',2.52,.328,.87,2.461,1.228*s,s<0?PI:0);
  sign(g,sthlm?'STOCKHOLM':'NEW YORK CITY   /   TRANSIT',sthlm?'#be2928':'#0a5299','#faf4d5',2.66,.35,.951,1.235,1.245*s,s<0?PI:0);
  box(g,0x263646,5.077*s,.499,0,.098,.25,2.403);
  for(const j of [-1,1]){box(g,0xffe6a2,5.074*s,.947,j*.818,.09,.16,.41);box(g,dark,5.095*s,2.127,1.337*j,.12,.324,.19)}
 }
 batch(g);shadow(g,t,13.4,4.55,.93);return g;
}
// Short low-floor tram. Its full rounded nose, windows, doors and roof fit the collision envelope.
function cityTram(t){
 const g=group(),blue=mat(0x0866b6,.28,.3),white=mat(0xe4e8e7,.35,.32),glass=mat(0x172b3b,.139,.47);
 const trim=0x141f29;
 function shell(m,profile){
  loft(g,m,profile,54,([y,len,width,n=.29,shade=1],a)=>[len*power(Math.sin(a),n),y,width*power(Math.cos(a),n),shade]);
 }
 shell(trim,[[.13,4.45,1.04,.38,.35],[.24,4.95,1.146],[.39,5.08,1.21]]);
 shell(blue,[[.31,5.03,1.18],[.43,5.105,1.217],[.81,5.115,1.222],[1.14,5.035,1.215]]);
 shell(white,[[1.11,5.047,1.216],[1.28,5.024,1.219],[1.34,4.996,1.211]]);
 shell(glass,[[1.317,5,1.21],[1.48,4.98,1.22],[2.45,4.688,1.214],[2.84,4.444,1.172],[2.978,4.236,1.139]]);
 shell(white,[[2.9,4.38,1.16],[3.017,4.285,1.14],[3.117,4.124,1.083],[3.133,.01,.01]]);
 box(g,trim,0,3.185,0,6.248,.131,1.676);
 for(const x of [-2.26,2.26]){
   box(g,0xabadad,x,3.279,0,1.634,.182,1.711);
   for(let j=0;j<6;j++)box(g,0x45535e,x-.6+j*.236,3.369,0,.112,.014,1.49);
 }
 for(const s of [-1,1]){
   const z=s*1.225;
   for(const x of [-2.21,2.21]){
    box(g,trim,x,1.51,z,1.391,2.376,.043);
    for(const a of [-1,1]){
      box(g,blue,x+.34*a,1.495,z*1.022,.622,2.248,.017);
      box(g,glass,x+.34*a,1.74,z*1.033,.509,1.681,.019);
      box(g,0xffd854,x+.347*a,.39,z*1.035,.627,.058,.018);
    }
   }
   for(const x of [-3.589,-.569,.569,3.589])box(g,trim,x,2.093,z,.057,1.636,.03);
   for(const x of [-1.144,1.144,-3.422,3.422]){
     const pin=v=>V(x,.316,v*s);
     rod(g,trim,pin(.719),pin(1.094),.321,.321,16);
     rod(g,chrome,pin(1.094),pin(1.124),.201,.196,16)
   }
   sign(g,'7   DJURGÅRDEN','#12191e','#ffc250',1.597,.259,0,2.521,s*1.249,s<0?PI:0);
   sign(g,'SPÅRVÄG CITY','#0061b0','#ffffff',1.743,.311,0,.823,s*1.25,s<0?PI:0);
   const screen=group(g,s*4.642,2.612,0);screen.rotation.y=s*PI/2;screen.rotation.x=0;
   screen.rotateX(-.452);
   box(screen,trim,0,0,0,1.814,.41,.09);
   sign(screen,'7  SKANSEN','#0c1820','#ffc52f',1.686,.307,0,0,.061);
   box(g,trim,5.111*s,.571,0,.11,.187,.846);
   for(const side of [-1,1]){
    const target=group(g,5.003*s,.893,.757*side);target.rotation.y=s*(PI/2-.23*side);
    box(target,trim,0,0,.02,.487,.22,.123);
    for(const j of [-1,1])rod(target,0xfff9d1,V(.106*j,0,.09),V(.106*j,0,.119),.077,.069,14);
    rod(g,trim,V(s*4.946,1.48,.526*side),V(4.794*s,2.096,side*.17),.016);
   }
 }
 batch(g);shadow(g,t,13.4,4.55,.93);return g;
}
function parkBench(t){
 const g=group();
 for(let j=0;j<5;j++)box(g,0x995026,0,.493,j*.116-.232,3.02,.054,.107);
 for(let j=0;j<4;j++)box(g,0xba6637,0,.584+j*.116,-.224-j*.022,3.02,.099,.063).rotation.x=-.14;
 for(const x of [-1.28,1.28]){
   for(const a of [-1,1])rod(g,0x174139,V(x,0,a*.256),V(x,.496,a*.151),.06,.044,8);
   line(g,0x174139,[V(x,.16,.215),V(x,.71,.216),V(x,.746,-.162),V(x,.76,-.28),V(x,.501,-.213)],.035);
   rod(g,0x214037,V(x,.433,-.2),V(x,.958,-.341),.039,.044,8)
 }
 batch(g);shadow(g,t,4.1,1.72,.88);return g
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
 const distant=sthlm?carColors.map((_,i)=>car(t,i,true)):[];
 const fleet=carColors.map((_,i)=>car(t,i));const tram=sthlm?cityTram(t):nyc?transit(t):cable(t),bus=sthlm?transit(t):tram,bench=nyc||sthlm?parkBench(t):null;
 for(const item of new Set([...fleet,...distant,tram,bus]))item.traverse(o=>{
   if(o.material?.isMeshStandardMaterial){
     o.material.envMap=env;o.material.envMapIntensity=o.material.roughness<.4?1.57:.51;
   }
 });
 const units=traffic.map(o=>{
   const g=(o.type==='bench'?bench:o.type==='tram'?tram:o.type==='bus'?bus:fleet[o.paint]).clone();
   const far=sthlm&&o.type==='car'?distant[o.paint].clone():null;
   scene.add(g);if(far)scene.add(far);
   return [o,g,far];
 });
 return p=>{
   for(const [o,near,far] of units){
    near.visible=false;if(far)far.visible=false;
    const d=o.s-p.s;if(d<=-18||d>=160)continue;
    const {s,x}=vehicle(o,p);
    if(Math.abs(x)>19||s<p.s-15)continue;
    const g=far&&s-p.s>55?far:near;
    g.visible=true;
    g.position.set(center(s)+x,height(s)+.007,-s);
    if(o.along){g.rotation.set(Math.atan(slope(s)),-Math.atan(turn(s))-PI/2,0,'YXZ');continue}
   const r=o.cross?(o.type==='tram'||o.type==='bus'?0:-o.cross*PI/2): -Math.atan(turn(s));
    const reverse=o.move||o.park&&o.x<0;
    g.rotation.set((reverse?-1:1)*Math.atan(slope(s)/Math.hypot(1,turn(s))),r+(reverse?PI:0),0,'YXZ');
   }
 }
}
