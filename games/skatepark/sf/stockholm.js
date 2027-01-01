// The route is compressed along the same centreline as the rider. The landmark meshes,
// track beds, ferry traffic and park rides share that coordinate system and simulation clock.
import {V,PI,TAU,group,mat,put,box,oval,rod,line,loft,batch,canvas,tile,geo} from './mesh.js?v=sto1';
import {BLOCK,END,height,turn,center,names,clamp,rng,ground,walls,pedestrian} from './course.js?v=room2';
const T=window.THREE;
const iron=0x28413e,blue=0x0061a4,cream=0xffefd0,gold=0xf5b436,copper=0x548478,slate=0x424650,
 stone=0xcabda6,granite=0x827e79,glass=0x274251,red=0xa83428,ivory=0xf4ead8;
const sides=[-1,1];
const col=(g,c,x,z,y,h,r,a=r,n=8)=>rod(g,c,V(x,y,z),V(x,y+h,z),r,a,n);
function glassWindow(g,x,y,z,w,h,trim=stone){
 box(g,trim,x,y,z,w+.19,h+.24,.143);
 box(g,glass,x,y,z+.08,w,h,.051);
 box(g,trim,x,y,z+.12,.07,h,.06);
 box(g,trim,x,y+h*.17,z+.12,w,.079,.06);
 box(g,trim,x,y-h*.51,z+.163,w+.29,.144,.28);
}
function dome(g,x,y,z,r,h,c=copper){
 const profile=[[0,1],[.08,1.05],[.16,.94],[.27,.93],[.49,.79],[.68,.56],[.79,.32],[.87,.21],[1,.18]];
 const o=loft(g,c,profile,24,([v,u],a)=>[Math.sin(a)*r*u,h*v,Math.cos(a)*r*u,.9+.09*Math.cos(a*12)]);
 o.position.set(x,y,z);
 col(g,iron,x,z,y+h,.15*h,r*.22,r*.21,12);
 col(g,c,x,z,y+h*1.14,h*.28,r*.26,.03,12);
 col(g,gold,x,z,y+h*1.31,h*.29,.056,.031,7);
}
function flag(g,x,y,z,h=7,span=2.65){
 col(g,ivory,x,z,y,h,.075,.039);
 col(g,gold,x,z,y+h,.14,.088,.032);
 const a=[0,.3125,.4375,.64,.85,1],p=(u,v)=>V(x+span*u,y+h-.21-span*(v*.625+.088*u-.04*Math.sin(7*u)),z+span*.046*Math.sin(8*u));
 for(let k=0;k<a.length-1;k++){
   const u=a[k],v=a[k+1];
   for(const [top,bottom] of [[0,.4],[.4,.6],[.6,1]]){
     const pts=[p(u,top),p(u,bottom),p(v,top),p(v,bottom)];
     const color=top===.4||k===1?0xffce29:blue;
     for(const idx of [[0,1,2,1,3,2],[0,2,1,1,2,3]])put(g,geo(pts.flatMap(pt=>pt.toArray()),idx),color);
   }
 }
}
export function stockholm(scene,t,m,{C,quad,strip,surface,specials,details,flowers}){
 const at=(g,s,x,y=0)=>group(g,...C(s,x,y));
 const map=(texture,c=0xffffff,opts={})=>new T.MeshLambertMaterial({map:texture,color:c,...opts});
 const grass=map(tile(t.lawns.image,.005,.005,.49,.49),0xb2c698);
 const slabs=map(tile(t.lawns.image,.505,.505,.49,.49),0xf0f0ee);
 const graniteWall=map(tile(t.lawns.image,.505,.005,.49,.49));
 const stripes=map(m.stripe.map,0xffffff);
 const brick=map(t.asphalt,0xbb6c50);
 const strand=map(t.strand),museum=map(t.nordiska,0xffffff,{alphaTest:.49,side:T.DoubleSide});
 const shadow=new T.MeshBasicMaterial({map:t.soft,transparent:true,opacity:.66,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const movements=[];
 // All signs share a type atlas. Street signs are Stockholm white enamel with black text.
 const labels=[...new Set([...names,'Djurgården','Stadsbiblioteket','Gustaf Vasa kyrka','SKANSEN','GRÖNA LUND','KONSERTHUSET','DRAMATEN','NORDISKA MUSEET','STUREGALLERIAN','KONDITORI','KAFFE','BAGERI','BLOMMOR','KULTURHUSET','DJURGÅRDSFÄRJAN','STOCKHOLM','T','7  Skansen','Östermalm','HAMNEN','SKATE','TIVOLI'])];
 const atlas=canvas(2048,2048,c=>{
  for(let k=0;k<labels.length;k++){
   const label=labels[k],x=(k%4)*512,y=Math.floor(k/4)*144;
   const sw=label===label.toUpperCase(),sky=label.startsWith('7 ')||label==='T',fun=label==='GRÖNA LUND'||label==='TIVOLI';
   c.save();c.translate(x,y);
   c.fillStyle=sky?'#04549e':fun?'#9b2518':sw?'#153b3e':'#f1ece2';c.fillRect(0,0,512,144);
   c.strokeStyle=sw||sky?'#ffde84':'#18232b';c.lineWidth=4;c.strokeRect(6,6,500,132);
   c.fillStyle=sw||sky?'#fff5d5':'#0e151c';c.font=sw?'bold 89px Georgia,serif':'bold 91px Arial,sans-serif';
   c.textAlign='center';c.fillText(label,256,103,472);c.restore();
  }
 });
 const enamel=map(atlas);
 function sign(g,label,x,y,z,w,h,angle=0){
   const k=labels.indexOf(label);
   if(k<0)throw Error('Missing street plate '+label);
   const p=group(g,x,y,z);p.rotation.y=angle;
   const u=(k%4)/4,v=1-Math.floor(k/4)*144/2048;
   box(p,iron,0,0,-.055,w+.045,h+.045,.082);
   quad(p,enamel,V(-w/2,-h/2,0),V(w/2,-h/2,0),V(-w/2,h/2,0),V(w/2,h/2,0),u+.001,v-142/2048,u+.249,v-.001);
 }
 const Tsign=canvas(256,256,(c,w,h)=>{
   c.fillStyle='#094da1';c.fillRect(0,0,w,h);c.fillStyle='#fbfcf4';c.beginPath();c.arc(128,128,112,0,TAU);c.fill();
   c.fillStyle='#094da1';c.fillRect(48,64,160,40);c.fillRect(105,92,46,124);
 });
 const Tmat=new T.MeshBasicMaterial({map:Tsign});
 function metro(g,s,side,label){
   const p=at(g,s,side*12.46,.13);
   col(p,iron,0,0,0,5.91,.121,.078);
   put(p,new T.CircleGeometry(.99,40),Tmat,0,5.56,.122);
   sign(p,label,0,4.118,.16,3.98,.812,-side*.25);
   const l=group(p,2.4*side,0,-6.7);l.rotation.y=-side*.136;
   box(l,0x293f47,0,1.56,0,5,3.14,10);
   for(let j=0;j<=4;j++){
     const x=-2.25+j*1.13;
     box(l,0x7d9191,x,1.73,5.032,.053,3.04,.086);
     box(l,0xb7bdaf,x,.149,5.01,1.15,.297,.31);
   }
   for(const a of sides){
     box(l,0x8c9791,a*2.52,2.704,0,.099,.098,10.22);
     box(l,0xb1b5b4,a*2.52,.39,0,.099,.582,10.22);
   }
   box(l,0x839fa1,0,2.488,5.109,4.947,.103,.119);
   for(let j=0;j<=6;j++)box(l,iron,-2.523*side,1.6,5-j*1.65,.098,3.23,.085);
   for(let j=0;j<=10;j++){
     const x=-2.7+j*.54;
     box(l,ivory,x,3.25+x*x*.105,0,.564,.29,10.92).rotation.z=x*.188;
   }
 }
 function shadowOval(g,s,x,w,d){
   const o=put(g,new T.PlaneGeometry(w,d),shadow,...C(s,x,ground(s,x)-height(s)+.039));
   o.rotation.x=Math.atan((height(s+1)-height(s-1))/2)-PI/2;
 }
 function tree(g,R,s,x,h,pink=false){
   const side=Math.sign(x),p=at(g,s,x,ground(s,x)-height(s)-.14);
   const w=Math.min(h*(pink?1.18:.91)*(1+R()*.18),Math.abs(x)<14?11.33:27),u=pink?.001:.502,a=R()*.95-.48;
   for(let j=0;j<2;j++){
     const b=a+j*PI/2,f=(t,y)=>V(Math.cos(b)*t*w,h*y,Math.sin(b)*t*w);
     quad(p,m.trees,f(-.5,0),f(.5,0),f(-.5,1),f(.5,1),u,.004,u+.496,.996,.67,1);
   }
   if(Math.abs(x)>23)return;
   col(p,0x563925,0,0,-.21,h*.36,h*.029,h*.014);
   for(let j=0;j<3;j++){
     const d=TAU*j/3+a;
     rod(p,0x57402b,V(0,h*.22,0),V(Math.cos(d)*w*.17,h*.513,Math.sin(d)*w*.158),.114,.042,6);
   }
   shadowOval(g,s,x-side*.36,w*.93,w*.724);
 }
 function lamp(g,s,x,h=6.47,ornate=false){
   const p=at(g,s,x,.13);
   col(p,iron,0,0,-.1,h,.121,.061);
   for(const [y,r,d,r2] of [[0,.253,.34,.23],[.33,.203,.63,.127],[.93,.164,.142,.137],[h-.53,.141,.32,.073]])col(p,iron,0,0,y,d,r,r2);
   const n=ornate?3:1;
   for(let j=0;j<n;j++){
     const k=[0,1,-1][j],a=h-.64*Math.abs(k),b=.72*k;
     if(k)line(p,iron,[V(0,a-.58,0),V(b*.7,a-.54,0),V(b,a,0)],.046);
     col(p,iron,b,0,a-.11,.166,.212,.126);
     oval(p,0xffedc4,b,a+.252,0,.24,.347,.24);
     col(p,iron,b,0,a+.503,.24,.303,.062);
     col(p,gold,b,0,a+.731,.136,.047,.015);
   }
 }
 function trafficLight(g,s,side,next){
  const p=at(g,s,side*11.325);
  col(p,0x596566,0,0,0,4.43,.082,.062);
  box(p,0x172023,0,3.17,.144,.424,1.207,.336);
  for(let j=0;j<3;j++){
   const y=3.54-j*.361;
   rod(p,[0x541e19,0x493523,0x13db8b][j],V(0,y,.31),V(0,y,.334),.141,.135,14);
   box(p,iron,0,y+.159,.405,.33,.051,.23);
  }
  sign(p,next,0,4.38,.19,Math.max(3,next.length*.32),.787,-side*.25)
 }
 // Kerb and pavement heights follow the same functions as the wheels, including the park entrances.
 function road(g,i){
  const b=i*BLOCK,e=b+BLOCK,plaza=pedestrian(i),bridge=i===17,water=i>=14&&i<17;
  const rails=(i===6||i>=14&&i<=19),flower=i===7||i===8;
  const floor=(s,x)=>ground(s,x)-height(s);
  surface(g,plaza&&!flower?m.asphalt:flower?slabs:m.asphalt,b,e,-7.65,7.65,0,flower?4.4:5.7,120);
  for(const a of sides){
    const limit=bridge?12.14:water&&a>0?18.4:97;
    const edge=(x,d,h,c)=>surface(g,c,b,e,x-d*.5,x+d*.5,h,2.5,120);
    const pave=(x1,x2,material,h=floor)=>surface(g,material,b,e,a<0?-x2:x1,a<0?-x1:x2,h,4.6,120);
    pave(7.65,limit<14?limit:14,slabs);
    if(limit>14)pave(14,limit,(i===10||i>=18)&&i!==20?grass:slabs);
    if(!plaza){
     strip(g,m.concrete,b,e,(s,j)=>[C(s,7.65*a,floor(s,9)*(a===1?j:1-j)),s/3,j*.12,.58],120);
     edge(a*7.75,.197,(s,x)=>floor(s,x)+.007,0xbcbeba);
     if(!bridge&&i<14)surface(g,brick,b+10,e-10,a*5.15-.52,a*5.15+.52,.008,4.1,100);
     if(i<14&&!rails)edge(a*4.58,.103,.015,stripes);
     if(rails){
       for(const dx of [-.718,.718]){
         const x=a*1.72+dx;
         edge(x,.197,.012,0x32353a);edge(x,.089,.019,0xa5a9a8);
         edge(x+.019,.02,.023,0xe6e1d7);
       }
     }
     if(!rails||i<14)for(let j=0;j<9;j++){
       const s=b+14+11*j,x=rails?a*3.47:a*2.35;
       surface(g,stripes,s,s+2.86,x-.067,x+.067,.014,2,3);
     }
     if(!bridge&&i<17){
       for(const d of [6.8,113.2])for(let n=0;n<7;n++){
         const x=a*(.549+1.092*n);
         surface(g,stripes,b+d-1.534,b+d+1.534,x-.31,x+.31,.029,3,4)
       }
     }
    }else{
      edge(a*7.36,.137,.018,i>=20?gold:cream);
      if(flower)edge(a*6.92,.17,.013,0x897a6d);
    }
    if(i<14&&!plaza){
      if(![0,3,4,5,6,9,10,13].includes(i))for(let j=0;j<4;j++){
        const s=e+16+j*1.1,x=center(e)+(35.07+j*13.4)*a,base=height(e)-1.4,H=16+(i+j)%3*3;
        const id=(i+j+3)%6;
        box(g,stone,x,base+H/2,-s-2,13.43,H,13.966);
        const point=(dx,dy)=>V(x+dx,base+dy,-s+5.016);
        quad(g,m.facade,point(-6.715,0),point(6.715,0),point(-6.715,H),point(6.715,H),(id+.006)/6,0,(id+.992)/6,1,.61,.82);
        const side=(z,y)=>V(x-6.731*a,base+y,-s-2+z*a);
        quad(g,m.facade,side(-7,0),side(7,0),side(-7,H),side(7,H),(id+.006)/6,0,(id+.992)/6,1,.62,.9);
        if(j%2===0)tree(g,rng(i+j+14),e+6.6,a*(25+j*12),10);
      }
      for(const s of [b,e])surface(g,m.asphalt,s+(s===b?0:-7.9),s+(s===b?7.9:0),a<0?-91:7.65,a<0?-7.65:91,.012,6,8);
      trafficLight(g,e-10.2,a,names[i+1]);
    }
  }
  if(!rails&&!plaza)surface(g,stripes,b+10,e-10,-.071,.071,.016,2,100);
  if([5,6,13].includes(i))for(const d of [-.719,.719]){
    box(g,iron,center(e),height(e)+.021,-e+d,68,.019,.172);
    box(g,0xbcc0bc,center(e),height(e)+.036,-e+d,68,.021,.078);
  }
  if(!plaza&&i!==17){
   for(let j=0;j<3;j++){
    const s=b+18+40*j;
    for(const a of sides){
     const x=11.58*a;
     col(g,iron,center(s)+x,-s,height(s),9.37,.104,.056);
     line(g,iron,[C(s,x,9.3),C(s,x*.52,8.94),C(s,0,8.822)],.016,3);
    }
    if(rails)for(const d of sides){
      const k=Math.min(e,s+22);
      line(g,iron,[C(s-18,d*1.72,8.754),C(s,d*1.72,8.83),C(k,d*1.72,8.754)],.018,3);
    }
    col(g,slate,center(s),-s,height(s)+8.48,.325,.413,.136,12);
    col(g,ivory,center(s),-s,height(s)+8.409,.071,.291,.343,12);
   }
  }
  specials(g,m,i)
 }

 // Apartment fronts are cut at bay windows. Facade returns cap both ends of a block.
 function house(g,s,x,w,h,id,fancy,corner,R){
   const side=Math.sign(x),a=s-w/2,b=s+w/2;
   const lo=height(b)-.315,hi=lo+h,X=side*Math.abs(x)+(center(a)+center(b))*.5;
   const p=group(g,X,lo,-s),yaw=-Math.atan((center(b)-center(a))/w);
   p.rotation.y=-side*PI/2+yaw;
   const W=Math.hypot(w,center(b)-center(a))+.025;
   const skin=fancy?strand:m.facade,base=fancy?4:6,u=(id+.007)/base,d=.986/base;
   const light=[0xe7d2ab,0xeccab0,0xedd7b8,0xd7daca,0xe7b698,0xf5ebd9][id];
   const floor=h*(fancy?.203:.245);
   const proj=fancy&&id%2===0?1.14:.16;
   const points=fancy?[[0,0],[.294,0],[.36,.71*proj],[.43,proj],[.566,proj],[.64,.71*proj],[.7,0],[1,0]]:[[0,0],[.302,0],[.329,proj],[.671,proj],[.698,0],[1,0]];
   box(p,light,0,h*.5,-6.2,W-.1,h,12.25);
   const F=(q,y,z)=>V((q-.5)*W,y,z);
   for(let j=1;j<points.length;j++){
    const [l,z]=points[j-1],[r,Z]=points[j];
    quad(p,skin,F(l,0,z),F(r,0,Z),F(l,h,z),F(r,h,Z),u+l*d,.002,u+r*d,.998,.73,1);
   }
   for(const a of sides){
    const P=(d,y)=>V(a*W/2,y,-6.2-a*d);
    quad(p,skin,P(-6.19,0),P(6.19,0),P(-6.19,h),P(6.19,h),u,.002,u+d,.998,.71,.96)
   }
   box(p,light,0,floor,.03,W+.046,.236,.619);
   for(const y of [h-.57,h]){
    box(p,light,0,y,-5.917,W+.125,.255,12.56);
    box(p,light,0,y,proj*.57,.387*W,.253,proj+.518)
   }
   const roof=fancy&&id!==1?copper:slate;
   const ends=s=>[V(s*W/2,h-.096,.363),V(s*W/2,h+4.49,-4.41),V(s*W/2,h+4.49,-7.91),V(s*W/2,h-.096,-12.53)];
   const left=ends(-1),right=ends(1);
   for(let j=0;j<3;j++)quad(p,roof,left[j],right[j],left[j+1],right[j+1]);
   for(const edge of [left,right])put(p,geo(edge.flatMap(v=>v.toArray()),edge===left?[0,1,3,1,2,3]:[0,3,1,1,3,2]),light);
   for(const x of [-.316*W,.316*W]){
    box(p,roof,x,h+1.25,-.68,1.675,2.1,1.63);
    box(p,glass,x,h+1.2,.154,1.17,1.43,.08);
    box(p,stone,x,h+1.2,.202,.068,1.43,.082);
    col(p,roof,x,-.682,h+2.269,.906,1.28,.086,4).rotation.y=PI/4;
   }
   box(p,0x754133,1.14,h+3.89,-4.954,1.02,2.62,1.137);
   if(corner){
     const x=corner*(W*.5-1.6);
     col(p,light,x,-.79,floor,h-floor+.9,2.217,2.246,10);
     for(const y of [floor,floor+3.83,floor+7.61,h-.3,h+.8])col(p,stone,x,-.79,y,.255,2.46,2.391,10);
     for(let j=-1;j<=1;j++){
       const q=group(p,x,0,-.79);q.rotation.y=j*.63;
       for(let n=0;n<3;n++)glassWindow(q,0,floor+2.14+n*3.76,2.17,.947,2.33,ivory);
     }
     if(id%2)dome(p,x,h+.95,-.79,2.535,5.044,roof);
     else{col(p,roof,x,-.79,h+.9,6.2,2.712,.035,10);col(p,gold,x,-.79,h+6.65,1.952,.082,.021)}
   }else if(!fancy||id%2){
     const y=h*(fancy?.416:.433);
     box(p,light,0,y,proj+.487,W*.35,.217,1.266);
     for(const Y of [y+.12,y+1.017])box(p,iron,0,Y,proj+.99,W*.35,.055,.076);
     for(let j=0;j<=9;j++)box(p,iron,(j/9-.5)*W*.35,y+.56,proj+.99,.039,.9,.047);
   }
   if(R()<.66){
     const canvasColor=[0x752924,0x173d40,0xc38953,0x233349,0x4c5f49][Math.floor(R()*5)];
     const z=proj+.56;
     for(const j of sides){
       const x=j*W*.309;
       box(p,canvasColor,x,floor-.683,z,W*.315,.159,1.604).rotation.x=.32;
       box(p,canvasColor,x,floor-1,z+.745,W*.315,.345,.09);
     }
     if(R()<.47)sign(p,['BAGERI','KAFFE','BLOMMOR','KONDITORI'][Math.floor(R()*4)],0,floor-.531,proj+.239,3.98,.845);
   }
 }
 function row(g,R,i,side,a=8,b=112,dist=14.32){
   const rich=i>=9||i===6||i===7||i===8,n=Math.max(2,Math.round((b-a)/(rich?15:11.2)));
   const w=(b-a)/n,base=Math.floor(R()*6);
   for(let j=0;j<n;j++){
    const id=(base+j)%(rich?4:6),corner=j===0?side:j===n-1?-side:0;
    const h=(rich?21.16:17.916)+R()*3.24;
    house(g,i*BLOCK+a+(j+.5)*w,side*dist,w,h,id,rich,rich&&i!==8?corner:0,R)
   }
 }
 function cityStreet(g,i,R){
   const b=i*BLOCK;
   for(const side of sides){
     const wall=walls.find(w=>w.s>b&&w.s<b+BLOCK&&Math.sign(w.x)===side);
     const clear=s=>!wall||s<wall.s-2||s>wall.end+1;
     const right=side===1,quay=i>=14&&i<=16&&right;
     if(i===0){if(right)row(g,R,i,side,9,112,19.5);else for(const s of [57,79])tree(g,R,s,-14.28,7.89)}
     else if(i===1&&right)row(g,R,i,side,8,52,15.2);
     else if(i===4){if(!right)row(g,R,i,side,8,112,20.6)}
     else if(i===5||i===10||i>=17){} // separate civic buildings, museum and park
     else if(i===7||i===8)row(g,R,i,side,0,120,right?30:46);
     else if(i===11&&right){}
     else if(i===12)row(g,R,i,side,9,112,right?16:27);
     else if(i===14&&!right)row(g,R,i,side,75,112,17.2);
     else if(!quay)row(g,R,i,side,8,112,i===6||i>=15||i===9?16.63:14.33);
     if(i===17||i===7||i===8||i>=20)continue;
     const park=i===10||i===11&&right||i>=18;
     if(park){
       for(let j=0;j<20;j++){
         const s=b+R()*117+2,x=18+R()*32;
         if(i===18&&right)continue;
         tree(g,R,s,x*side,9+R()*13,j%9===1)
       }
     }
     for(let j=0;j<5;j++){
       const s=b+13+j*21+R()*4;
       if(!clear(s))continue;
       if(i===0&&(!right||j<3)||i===5||i===12||i===14&&j<3||i===1&&j>1&&right||i===4&&right)continue;
       if(quay&&j%2)continue;
       if(i!==18||!right)tree(g,R,s,(quay?13.5:12.18)*side,quay?10.97:7.03+R()*4.21,i===10&&j%3===0);
       if(park||quay||i%2===1)details(g,m,s+4.42,side,j%2?2:4);
       if(j%2&&clear(s+8))flowers(g,m,s+7.48,side*11.643,R)
     }
     for(let j=0;j<3;j++){
       const s=b+24+j*35;
       if(clear(s))lamp(g,s,side*11.447,quay?5.7:6.44,i>=12);
     }
     if(i>=2&&i<=4)for(let k=0;k<4;k++){
       const s=b+16+k*26,x=center(s)+side*(31+R()*9);
       box(g,m.tower,x,height(s)+9,-s,14,29+R()*5,18);
     }
   }
   if(i===0)metro(g,b+28,1,'Odenplan');
   if(i===3)metro(g,b+15,1,'Rådmansgatan');
   if(i===4)metro(g,b+73,-1,'Hötorget');
   if(i===5)metro(g,b+89,1,'Sergels torg');
   if(i===12)metro(g,b+21,1,'Östermalm');
   if([7,9,10,14,15,16,17,18,19,20,21].includes(i)){
     const p=at(g,b+9.57,-11.99);col(p,iron,0,0,0,4,.075,.05);
     sign(p,names[i],0,3.625,.117,4.45,.894,.33);
     if(i>=14&&i<20)sign(p,'7  Skansen',0,2.639,.122,3.61,.775,.33);
   }
 }
 // Finials, copper cupola and rusticated stone at Odenplan.
 function odenplan(g){
   const p=at(g,108,-38.53,-1.34);p.rotation.y=.383;
   const pale=0xe6d7bd,skin=map(t.gustav,0xffffff,{alphaTest:.47}),W=39.68;
   box(p,pale,0,6.41,0,35.799,13.43,35.796);
   // Wrap the upper part of the elevation around the drum and curve the copper-panel dome.
   const rows=[[.378,.217],[.46,.221],[.607,.219],[.662,.214],[.70,.191],[.747,.174],[.785,.132],[.831,.054],[.91,.039],[.94,.015]];
   for(let j=1;j<rows.length;j++){
    const [y,r]=rows[j-1],[Y,R]=rows[j];
    for(let k=0;k<48;k++){
     const a=k*TAU/48,b=(k+1)*TAU/48;
     const P=(d,y,r)=>V(Math.sin(d)*W*r,y*W,Math.cos(d)*W*r);
     const u=k%12/12;
     quad(p,skin,P(a,y,r),P(b,y,r),P(a,Y,R),P(b,Y,R),.351+u*.298,y,.351+(u+1/12)*.298,Y,.91,1);
    }
   }
   for(const a of [0,PI/2]){
     const q=group(p);q.rotation.y=a;
     const faces=[[.004,17.92],[.065,19.84],[.118,19.76],[.146,18.86],[.284,18.86],[.309,21.146],[.394,21.146],[.42,19.868],[.58,19.868],[.606,21.146],[.691,21.146],[.716,18.86],[.854,18.86],[.882,19.76],[.935,19.84],[.996,17.92]];
     for(let j=1;j<faces.length;j++){
       const [u,z]=faces[j-1],[v,Z]=faces[j];
       const h=u<.28||u>.71?.487:.516;
       const pt=(u,z,v)=>V((u-.5)*W,v*W,z);
       quad(q,skin,pt(u,z,0),pt(v,Z,0),pt(u,z,h),pt(v,Z,h),u,.003,v,h);
     }
     for(const side of sides){
       for(const x of [4.3,6.942]){
         col(q,ivory,x*side,21.164,3.54,10.893,.427,.416,12);
         col(q,stone,x*side,21.164,3.454,.56,.675,.578,12);
       }
       dome(q,side*15.46,13.66,15.46,2.77,3.547);
     }
     for(let j=0;j<12;j++)box(q,granite,0,j*.212-.125,26.86-j*.495,19.82,.224,1.053);
   }
   box(p,gold,0,37.412,0,.187,4.27,.211);
   box(p,gold,0,38.67,0,1.616,.203,.191);
   const q=at(g,50,-12.6);col(q,iron,0,0,0,3.88,.085);sign(q,'Gustaf Vasa kyrka',0,3.48,.129,4.77,.793,.35);
 }
 function library(g){
   const p=at(g,207,36,-1.68);p.rotation.y=-1.173;
   const sienna=0xd97f3e;
   box(p,sienna,0,5.62,0,44.31,12.04,30.36);
   box(p,granite,0,1.732,0,44.51,3.88,30.57);
   box(p,slate,0,11.69,0,44.66,.47,30.76);
   col(p,0xdd8a46,0,0,11.61,15.61,13.61,13.61,58);
   for(const [h,c] of [[11.86,granite],[22.247,stone],[26.928,slate]])col(p,c,0,0,h,.452,13.746,13.778,58);
   for(let j=0;j<40;j++){
     const o=group(p);o.rotation.y=j*TAU/40;
     glassWindow(o,0,24.45,13.545,1.036,2.783,0x9b6242);
   }
   for(let j=-7;j<=7;j++)if(Math.abs(j)>1)glassWindow(p,j*2.898,7.654,15.18,1.354,4.433,0xb06941);
   for(let j=0;j<17;j++)box(p,granite,0,j*.235-.078,21.21-j*.339,11.16,.239,1.35);
   box(p,0x42281b,0,7.584,15.31,7.861,8.348,.56);
   sign(p,'Stadsbiblioteket',0,10.56,15.742,7.596,1.331);
   flag(p,-15,11.991,13.86);
 }

 function civic(g,s,x,yaw,label,w,h,body,cols,columns=true){
  const p=at(g,s,x,-2.14);p.rotation.y=yaw;
  box(p,body,0,h*.5,-4,w,h,19);
  for(const a of sides){
    const q=group(p,a*(w*.5-.07),0,-3.9);q.rotation.y=a*PI/2;
    for(let n=-2;n<=2;n++)for(const r of [.33,.64])glassWindow(q,n*3.4,h*r,0,1.56,3.54);
  }
  for(const z of [-5,5])box(p,slate,0,h+.5,z*.86-4,w,1.32,10.5).rotation.x=.15*Math.sign(z);
  for(let n=0;n<cols;n++){
    const x=(n/(cols-1)-.5)*(w-4);
    if(columns){
      col(p,stone,x,7.53,3.2,h-4,.61,.471,14);
      for(const y of [3.38,h-1.11])col(p,ivory,x,7.53,y,.52,.78,.785,14);
    }
    glassWindow(p,x,h*.657,5.51,1.94,h*.385);
    box(p,glass,x,4.409,5.57,2.52,4.73,.26);
    if(n%2===1&&n<cols-1)flag(p,x,h+.54,5.42,5.05,2.346);
  }
  for(const y of [3.34,h-1,h+.25])box(p,stone,0,y,6.65,w+.75,.645,3.931);
  for(let n=0;n<20;n++)box(p,granite,0,n*.202-.42,13.43-n*.25,w+1.9,.211,1.75);
  sign(p,label,0,h-.245,8.676,12.19,1.946);
  return p;
 }
 function downtown(g){
   civic(g,535,32,-1.342,'KONSERTHUSET',39.8,20.92,0x4583a6,10);
   // Five parallel towers with glazed curtain walls mark the approach to Sergels torg.
   for(let j=0;j<5;j++){
     const p=at(g,557+j*18.6,38+2*j,-3);p.rotation.y=-.428;
     const h=48+j*1.6;
     box(p,0x506671,0,h*.5,0,34,h,10);
     for(const a of sides)box(p,0xbdc1bc,a*16.96,h/2,0,.546,h+.963,10.38);
     for(let k=0;k<16;k++){
       box(p,k%2?0xbfc6bf:0xa7b2b1,0,h*k/16,0,34.46,.913,10.35);
       box(p,0xced1ca,0,h*k/16+.52,5.236,34.58,.15,.392);
     }
     for(let k=-13;k<=13;k++)box(p,stone,k*1.25,h*.5,5.14,.074,h,.138);
     box(p,0xdee2dd,0,h,0,34.55,.59,10.2);
   }
   for(let j=0;j<10;j++){
     const p=at(g,497+j*6.92,-14.821,.63);
     const cloth=[0xb24334,0xeab347,0x466447][j%3];
     box(p,0x654834,0,.545,0,3.426,1.155,4.833);
     for(const a of sides)for(const d of sides)col(p,iron,a*1.64,d*2.365,0,2.393,.052);
     col(p,cloth,0,0,2.395,1.268,3.554,.255,4).rotation.y=PI/4;
   }
 }
 // Live spouts deliberately update from the run clock to stop with the pause dialog.
 const waterLamp=new T.MeshBasicMaterial({color:0xbfe9fc,transparent:true,opacity:.825,depthWrite:false,side:T.DoubleSide});
 function jets(s,x,count,step){
   const g=group(scene),a=[];
   for(let j=0;j<count;j++){
     const d=s+j*step;
     for(const side of sides){
       const jet=put(g,new T.CylinderGeometry(.026,.106,1,7),waterLamp);
       const base=C(d,x+side*2.217,.312);
       jet.position.copy(base);a.push([jet,base,side,j])
     }
   }
   movements.push([s-194,s+count*step+35,g,p=>{
     for(const [jet,v,side,j] of a){
       const h=1.986+.704*Math.sin(p.clock*2.54-j*.853);
       jet.scale.y=h;jet.rotation.z=side*.16;jet.position.y=v.y+h*.48;jet.position.x=v.x-side*h*.079;
     }
   }])
 }
 function sergel(g){
   const p=at(g,664,-20,.146);
   for(const [r,h,c] of [[8.111,.46,granite],[7.614,.522,0x48a7bb],[2.491,.854,stone]])col(p,c,0,0,0,h,r,r,48);
   for(let j=0;j<22;j++){
     const o=group(p);o.rotation.y=j*.517;
     for(const d of sides){
       const y=1+j*1.524,h=2.28+Math.sin(j)*.9;
       box(o,[0x81d0dd,0xbdd5da,0x589ac2,0x74b8cd,0x3882a6,0xb3ecff][j%6],1.036*d,y+h*.5,0,1.384,h,1.697).rotation.y=j*.806;
       box(o,0x9fe0f3,1.172*d,y+h*.5,.833,.96,h,.14);
     }
   }
   jets(659,-20,4,3);
   const triangles=canvas(256,256,(c,w,h)=>{
     c.fillStyle='#eeeeeb';c.fillRect(0,0,w,h);c.fillStyle='#212631';
     c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(0,h);c.fill();
   });
   triangles.wrapT=triangles.wrapS=T.RepeatWrapping;
   surface(g,map(triangles),609,712,10.92,71,.153,4.761,103);
   const q=at(g,675,41.051,-1.19);q.rotation.y=-1.426;
   box(q,0x416275,0,11,0,71,22,18);
   for(let n=0;n<6;n++)box(q,0xacb2b0,0,1+n*4.244,9.3,71.79,.889,1.285);
   for(let n=-15;n<=15;n++)box(q,iron,n*2.232,11,9.053,.125,22,.174);
   sign(q,'KULTURHUSET',-14,18.3,9.93,15.66,2.951);
   for(let k=0;k<8;k++)house(g,613+k*13,-37.4,13,21.88,k%4,true,0,()=>1);
 }
 function clock(g){
   const p=at(g,798,17.332,22);p.rotation.y=-.562;
   for(const d of sides)rod(p,iron,V(d*2.136,0,0),V(d*.916,4.14,0),.081);
   const face=canvas(384,384,c=>{
     c.fillStyle='#13242e';c.fillRect(0,0,384,384);c.translate(192,192);
     c.strokeStyle='#e7c56e';c.lineWidth=7;c.beginPath();c.arc(0,0,186,0,TAU);c.stroke();
     for(let k=0;k<60;k++){c.fillStyle='#ffe9b6';c.fillRect(-2,-174,k%5?2:6,k%5?9:24);c.rotate(PI/30)}
     c.fillStyle='#fff2ca';c.rotate(.92);c.fillRect(-4,-135,8,145);c.rotate(-1.846);c.fillRect(-6,-98,12,109)
   });
   put(p,new T.CircleGeometry(3.425,48),map(face),0,5.83,.21);
   rod(p,iron,V(0,5.83,-.18),V(0,5.83,.16),3.49,3.49,48);
 }
 function blossom(g,i,R){
   const b=i*BLOCK;
   // Recessed reflecting pool runs beside the riding line. Steps and flowers continue to the south end.
   const a=b+(i===7?8:0),e=b+(i===8?109:120);
   surface(g,graniteWall,a,e,-27.1,-13.6,.245,4);
   surface(g,0x459baa,a,e,-26.44,-14.147,.291,5);
   for(const x of [-26.77,-13.881])surface(g,stone,a,e,x-.318,x+.318,.37,4);
   for(const s of [i===7?a:e])box(g,stone,center(s)-20.475,height(s)+.218,-s,13.986,.476,.98);
   jets(a+5,-20.4,11,9.27);
   for(let j=0;j<13;j++){
     const s=b+5+j*9.163;
     for(const x of [-31.1,-11.902,11.828,21.874])tree(g,R,s+R()*.882,x,9.877+R()*2.374,true);
     if(j%2===0)for(const d of sides){
       const s1=s+4.815;
       flowers(g,m,s1,d*11.879,R);
       lamp(g,s+2.139,d*11.413,4.54,true)
     }
   }
   if(i===7){
     const q=at(g,b+40,13.542);col(q,iron,0,0,0,4,.075,.05);
     sign(q,names[i],0,3.658,.117,4.59,.898,-.35)
   }
 }
 function sture(g,R){
   // Svampen, the circular rain shelter at Stureplan.
   const p=at(g,1486,-17.413,.083);
   for(const [y,h,r,u,c] of [[0,.28,2.11,1.76,granite],[.28,3.178,.777,.634,ivory],[3.41,.701,.617,1.27,ivory],[4.106,.738,1.215,4.92,ivory],[4.827,.177,4.97,4.998,stone],[5.01,.18,4.98,2.378,copper]])col(p,c,0,0,y,h,r,u,48);
   for(let k=0;k<18;k++){
     const a=TAU*k/18;
     rod(p,stone,V(Math.sin(a),4.09,Math.cos(a)),V(Math.sin(a)*4.744,4.744,Math.cos(a)*4.744),.069)
   }
   sign(p,'Stureplan',0,2.813,.813,3.288,.644,.256);
   const q=at(g,1519,-14.174,.142);
   sign(q,'STUREGALLERIAN',-1,6.44,-.389,9.07,1.431,1.322);
   for(const s of [1472,1504,1522,1540]){
     tree(g,R,s,-21,9.2);details(g,m,s+4,-1,3)
   }
 }
 // The white marble theatre looks out over Nybroviken.
 function theatre(g){
   const p=civic(g,1723,-34.06,1.217,'DRAMATEN',44.312,21.6,0xe6dcc6,6);
   for(const a of sides){
     const x=a*18.366;
     box(p,ivory,x,12.035,5.58,7.915,24.334,6.136);
     for(let j=-1;j<2;j++)glassWindow(p,x+j*2.276,13.115,8.701,1.413,7.77);
     col(p,stone,x,5.68,24.12,.8,5.728,4.1,4).rotation.y=PI/4;
     dome(p,x,24.923,5.68,3.79,3.355);
     box(p,gold,x,19.24,8.702,4.111,1.798,.347);
   }
   box(p,ivory,0,22.64,4.846,18.82,3.02,6.455);
   for(let j=-6;j<=6;j++)col(p,gold,j*1.297,7.972,21.97,1.761,.48,.175);
 }

 // Harbour water. The panorama supplies reflections, modulated by two travelling wave trains.
 function harbour(){
   const shader=new T.ShaderMaterial({
     uniforms:{clock:{value:0},viewTex:{value:t.skargard}},
     vertexShader:`varying vec3 world;
       void main(){vec4 wp=modelMatrix*vec4(position,1.);world=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`,
     fragmentShader:`uniform float clock; uniform sampler2D viewTex;
       varying vec3 world;
       void main(){
         vec3 v=cameraPosition-world;
         float d=length(v);
         vec2 p=world.xz*.87;
         float ripple=sin(p.x*3.+p.y*.61+clock*2.+cos(.7*p.y));
         float swell=sin(p.y*1.73-p.x*.34+clock*.95+sin(p.x*.62+clock));
         float flake=cos(11.13*p.x+3.48*p.y+sin(p.y*1.84+clock)+2.3*clock);
         vec3 n=normalize(vec3(.051*ripple+.033*swell+.03*flake,1.,.04*swell+.014*flake));
         vec3 eye=v/d;vec3 r=reflect(-eye,n);
         float u=1.-abs(1.-mod(.24+atan(r.x,-r.z)/1.46+4.,2.));
         vec3 reflected=texture2D(viewTex,vec2(u,clamp(.377+r.y*.66,.31,.881))).rgb;
         float f=pow(clamp(1.-dot(n,eye),0.,1.),3.);
         float bright=pow(max(0.,dot(r,normalize(vec3(1.,.25,-.53)))),175.);
         vec3 col=mix(vec3(.013,.127,.165),reflected, .19+.45*f)+vec3(1.,.83,.5)*bright;
         gl_FragColor=vec4(mix(col,vec3(.445,.65,.76),smoothstep(80.,290.,d)),1.);
         #include <tonemapping_fragment>
         #include <colorspace_fragment>
       }`
   });
   const sea=put(scene,new T.PlaneGeometry(696,628),shader,0,height(2040)-1.81,-1958);sea.rotation.x=-PI/2;
   movements.push([1450,2250,sea,p=>{shader.uniforms.clock.value=p.clock}]);
 }
 function quay(g,i,R){
   const b=i*BLOCK,e=b+BLOCK;
   strip(g,graniteWall,b,e,(s,j)=>[C(s,18.4,j?.047:-4.427),s/3.5,j],60);
   for(let j=0;j<20;j++){
     const s=b+6*j;
     const a=at(g,s,17.711);
     col(a,iron,0,0,.065,.75,.121,.113);
     col(a,iron,0,0,.79,.092,.175);
     line(g,iron,[C(s,17.71,.769),C(s+3,17.71,.442),C(s+6,17.71,.769)],.029,4);
   }
   for(let j=0;j<4;j++){
     const s=b+15+j*30;
     if(i!==14)tree(g,R,s+2,-12.452,11.947);
     if(j===0||j===3)lamp(g,s,16.76,5.646,true);
     if(j===2)flag(at(g,s,16.4),0,0,0,7.976,3.051);
   }
   if(i===14){
     const signpost=at(g,b+40,13.445);
     col(signpost,iron,0,0,0,4,.083);
     sign(signpost,'DJURGÅRDSFÄRJAN',0,3.33,.16,4.769,.945,-.368);
   }
   for(let j=0;j<4;j++){
     const s=b+j*29.31+15;
     ship(s,24.634+R()*3.106,j===2||i===14&&j===0,R()-.5,false)
   }
   if(i===16)ship(2068,51.47,true,.53,true)
 }
 function ship(s,x,steam,angle,moving){
   const y=height(2040)-1.81,g=group(scene,center(s)+x,y,-s);
   g.rotation.y=angle;
   const hull=steam?ivory:0xe9e6d9,L=steam?12.574:6.16,W=steam?2.894:1.858;
   // Bow and transom taper independently around a V-shaped keel.
   loft(g,hull,[[-.62,.525,.84],[.2,.891,.947],[1.35,1,1],[1.47,.998,1],[1.478,.01,.01]],36,([v,u,l],a)=>{
     const z=Math.cos(a);
     return [Math.sin(a)*W*u*(1-.46*z),v,l*L*z,.83+v*.083]
   });
   for(const side of sides){
    const pts=Array.from({length:15},(_,j)=>{
     const a=PI*j/14;
     return V(side*W*1.002*Math.sin(a)*(1-.46*Math.cos(a)),1.28,L*Math.cos(a))
    });
    line(g,steam?iron:0x1e4368,pts,.104,6);
    for(let n=0;n<5;n++){
     const z=(n/2-1)*L*.64;
     const xx=side*W*Math.sqrt(1-(z/L)**2)*(1-.46*z/L);
     rod(g,iron,V(xx*.826,.851,z),V(xx*1.042,.851,z),.211,.191,12);
    }
   }
   if(steam){
     for(const [a,w,h,y] of [[ivory,5.62,1.24,2.053],[glass,5.37,1.42,3.268],[ivory,5.76,.25,4.06],[ivory,4.04,.853,4.57],[glass,3.989,.94,5.37],[ivory,4.266,.2,5.889]]){
       box(g,a,0,y,y>4.21?2.28:-.98,w,h,y>4.21?8.82:15.87)
     }
     for(const side of sides){
       for(let j=0;j<15;j++){
        const z=6.779-1.11*j;
        box(g,ivory,side*2.693,3.24,z,.135,1.67,.071);
        col(g,iron,side*2.793,z,4.142,1.126,.034);
       }
       rod(g,iron,V(2.795*side,5.21,6.897),V(2.795*side,5.21,-8.984),.046);
       for(let j=0;j<7;j++)box(g,ivory,side*2.001,5.473,-1.986+1.416*j,.103,.971,.093);
     }
     for(const z of [-8.958,6.965])for(let n=-2;n<=2;n++)box(g,ivory,n*1.136,3.26,z,.085,1.45,.094);
     for(const [c,y,h] of [[gold,4.17,2.19],[iron,6.34,.638],[gold,6.98,.454],[iron,7.416,.255]])col(g,c,0,-4.132,y,h,.753,.719,16);
     col(g,iron,0,4.8,5.936,3.163,.111,.064);flag(g,0,1.48,-10.51,5.13,2.071);
     sign(g,'STOCKHOLM',0,2.143,6.997,4.284,.75)
   }else{
     box(g,ivory,0,1.76,-.57,2.637,.614,6.01);box(g,glass,0,2.23,-.597,2.487,.411,5.66);box(g,ivory,0,2.48,-.62,2.65,.17,5.848);
     col(g,iron,0,.738,1.87,L*2.93,.079,.041);
     for(const side of sides){
       rod(g,slate,V(0,L*3+.97,.731),V(0,1.456,side*L*.95),.024,.018,4);
       rod(g,slate,V(0,L*2.29,.732),V(W*side,1.45,-1.466),.023,.016,4)
     }
     rod(g,iron,V(0,3,.73),V(0,3.23,-5.074),.083);
     rod(g,0x36638c,V(0,3.174,.73),V(0,3.354,-5.074),.229,.106);
     flag(g,0,1.463,-5.54,2.294,1.082)
   }
   batch(g,true);
   const cx=g.position.x;
   movements.push([s-230,s+69,g,p=>{
     g.rotation.z=.022*Math.sin(p.clock*.931+s);
     g.position.y=y+.089*Math.cos(p.clock*1.554+s);
     if(moving){g.position.x=cx+.568*(p.clock-110);g.position.z=-s+1.97*(p.clock-110)}
   }]);
 }
 function bridge(g){
   const b=2040;
   for(const d of sides){
     const p=at(g,b,11.784*d);
     box(p,ivory,0,-.443,-60,.518,1.163,120);
     for(const y of [.196,1.043,1.302])box(p,y===1.302?iron:ivory,0,y,-60,.231,.117,120);
     for(let j=0;j<=60;j++){
       const z=-2*j;
       col(p,ivory,0,z,0,1.321,.076);
       if(j<60){
         const loop=put(p,new T.TorusGeometry(.396,.037,4,12),ivory,0,.609,z-1);
         loop.rotation.y=PI/2;loop.scale.x=1.927;
         for(const k of [.395,1.61])col(p,ivory,0,z-k,.948,.374,.03);
       }
     }
     for(let j=0;j<5;j++)lamp(g,b+10+25*j,d*11.132,6.122,true);
     for(const delta of [2,118]){
       const a=at(g,b+delta,d*12.69);
       for(const [y,h,r,u,c] of [[-.27,1.23,1.634,1.563,granite],[.96,1.886,1.347,1.18,stone],[2.841,.459,1.315,1.341,granite],[3.3,4.531,.812,.663,granite],[7.811,.324,.893,.978,stone],[8.108,.346,1.137,1.074,granite]])col(a,c,0,0,y,h,r,u,12);
       // Bronze figures above each bridge abutment
       col(a,iron,0,0,8.448,1.682,.658,.337,11);
       oval(a,iron,0,10.297,0,.571,.772,.388);
       oval(a,iron,0,11.234,0,.297,.389,.297);
       col(a,iron,0,0,11.439,.315,.425,.079);
       for(const k of sides){
         rod(a,iron,V(k*.419,10.68,0),V(k*.71,10.148,-.067),.189,.137);
         rod(a,iron,V(k*.71,10.148,-.067),V(k*.845,10.405,.398),.14,.095)
       }
       col(a,iron,d*.856,.419,8.473,3.632,.043);
       col(a,gold,d*.856,.419,12.061,.451,.121,.01)
     }
   }
   box(g,0x888684,center(b),height(b)-.649,-b-60,24.21,1.261,120.24);
   for(const delta of [0,120]){
     const z=-(b+delta);
     box(g,granite,center(b),height(b)-1.31,z,217,2.587,.74);
   }
 }
 function nordic(g){
   const p=at(g,2226,42.59,-.76);p.rotation.y=-1.118;
   // Fold the facade texture over the projecting corner pavilions, towers and entrance.
   const slices=[[0,0],[.019,1.91],[.056,2.666],[.086,1.91],[.104,0],[.35,0],[.362,2.01],[.384,2.743],[.411,2.12],[.433,1.746],[.44,4.35],[.563,4.35],[.57,1.746],[.593,2.12],[.617,2.743],[.638,2.01],[.65,0],[.896,0],[.914,1.91],[.944,2.666],[.981,1.91],[1,0]];
   const w=91.32,H=46.43;
   for(let i=1;i<slices.length;i++){
     const [a,z]=slices[i-1],[b,v]=slices[i],x=(a-.5)*w,u=(b-.5)*w;
     quad(p,museum,V(x,0,z),V(u,0,v),V(x,H,z),V(u,H,v),a,.001,b,.999,.92,1.04);
   }
   box(p,0xb5967b,0,8.32,-8.77,w-.904,17,17.42);
   box(p,slate,0,21.587,-9.173,w-16.77,9.966,16.873);
   box(p,0xbb9573,0,21,-4.516,13.29,17.114,9.008);
   for(const d of sides){
     const a=group(p,d*(w/2-.371),0,-8.75);a.rotation.y=d*PI/2;
     quad(a,strand,V(-8.66,0,.13),V(8.66,0,.13),V(-8.66,16.85,.13),V(8.66,16.85,.13),.002,.015,.248,.972);
     dome(p,d*40.124,15.72,-5.648,4.712,10.337);
     col(p,0xc3a17e,d*40.124,-5.648,0,16.4,4.585,4.574,12);
     for(const x of [3.33,8.192])col(p,stone,d*x,4.49,.784,7.36,.281,.274,12)
   }
   for(let n=0;n<11;n++)box(p,granite,0,n*.138-.143,10.614-n*.598,20.686,.181,1.15);
   for(const x of [-14,14])flag(p,x,0,6.214,11.91);
   const q=at(g,2201,13.263,.138);
   col(q,iron,0,0,0,3.726,.066);sign(q,'NORDISKA MUSEET',0,3.226,.164,5.091,.926,-.353);
 }

 function rideTower(g,s,x,h,swing){
   const p=at(g,s,x,-2);
   const accent=swing?0xb81b47:0xe9a735;
   const tint=swing?0x306399:0x9d2629;
   col(p,ivory,0,0,0,5,4.49,3.98,20);
   col(p,accent,0,0,5,3.26,5.2,1.98,18);
   col(p,ivory,0,0,7,h-8,1.33,.84,20);
   for(let j=0;j<8;j++){
     const a=j*PI/4;
     rod(p,j%2?accent:tint,V(Math.sin(a)*1.424,5,Math.cos(a)*1.424),V(Math.sin(a)*.952,h,Math.cos(a)*.952),.134);
   }
   for(let k=4;k<h-2;k+=5.92)col(p,tint,0,0,k,.266,1.62,1.56,14);
   col(p,accent,0,0,h-2,2,2.994,2.41,16);
   col(p,cream,0,0,h,1.97,2.94,.764,16);
   flag(p,0,h+.84,0,6.544,4.88);
   const hub=at(scene,s,x),r=swing?7.46:2.923;
   col(hub,accent,0,0,0,1.128,r,r,26);col(hub,tint,0,0,1,1.33,r+.22,1.96,26);
   for(let n=0;n<16;n++){
     const q=group(hub);q.rotation.y=n*PI/8;
     const a=swing?r+5:r;
     if(swing)for(const d of sides)rod(q,iron,V(d*.517,.154,r-.46),V(d*.548,-7.941,a),.044,.044,4);
     const z=swing?-8:0;
     box(q,n%2?gold:red,0,z,a,1.14,.287,.82);
     box(q,n%2?red:gold,0,z+.55,a-.394,1.142,1.12,.177);
     box(q,cream,0,z+.211,a+.429,.972,.154,.166);
     box(q,cream,0,.57,r,.559,.547,.567);
   }
   batch(hub,true);
   const y=height(s);
   movements.push([s-244,s+54,hub,p=>{
     const u=(p.clock%7)/7;
     const up=u<.6?u/.6:u<.74?1:u<.94?1-((u-.74)/.2)**2:0;
     hub.position.y=y+(swing?h*.62+h*.193*Math.sin(p.clock*.462):9+(h-16)*clamp(up));
     hub.rotation.y=p.clock*(swing?.81:.144);
   }])
 }
 function coaster(g){
   // Continuous spline for both track rails, sleepers and the articulated train.
   const root=at(g,2491,0,0);
   const points=[[24,7,51],[26,18,31],[34,24,16],[42,8,-11],[36,11,-31],[25,15,-52],[21,11,-74],[29,6,-94],[43,9,-96],[56,25,-61],[48,7,-24],[54,14,-4],[52,17,27],[45,5,60],[28,4,71]];
   // Anchor every control point to the bend, including the return run. Keep both
   // gantry feet clear of the pavement along the full spline, not just at its origin.
   const track=new T.CatmullRomCurve3(points.map(([x,y,z])=>{
     const s=2491-z;
     return V(center(s)-center(2491)+x+6.41,height(s)-height(2491)+y,z)
   }),true);
   const up=V(0,1,0),P=(u,d=0,h=0)=>{
    u=(u+1)%1;
    const point=track.getPointAt(u),forward=track.getTangentAt(u),right=V().crossVectors(forward,up).normalize();
    return point.addScaledVector(right,d).addScaledVector(V().crossVectors(right,forward),h)
   };
   for(const side of sides){
    const pts=Array.from({length:132},(_,i)=>P(i/131,.845*side));
    line(root,0xe94022,pts,.141,7);
    for(let j=0;j<36;j++){
      const a=P(j/36,side*.781,-.216);
      const base=2491-a.z,edge=center(base)-center(2491)+22.15;
      const b=V(Math.max(edge,a.x+2.656*side),height(base)-height(2491)-.37,a.z);
      rod(root,0x1c4866,a,b,.246,.357,7);
      if(j%2)rod(root,0x366680,b,P((j+1)/36,side*.781,-.236),.132,.136,6)
    }
   }
   line(root,0x802829,Array.from({length:111},(_,k)=>P(k/110,0,-.394)),.361,7);
   for(let j=0;j<210;j++)rod(root,0xe06339,P(j/210,-1.052,-.106),P(j/210,1.052,-.106),.097,.098,6);
   const train=at(scene,2491,0);
   const carts=Array.from({length:8},(_,k)=>{
     const car=group(train);
     box(car,red,0,0,0,1.89,.492,2.02);
     box(car,gold,0,.432,0,1.926,.543,2.06);
     for(const side of sides){
       box(car,iron,.45*side,.802,0,.724,.191,1.462);
       box(car,red,.45*side,1.184,-.61,.732,1.067,.257);
       box(car,cream,.973*side,.446,0,.033,.216,1.745);
     }
     return batch(car,true)
   });
   const length=track.getLength();
   movements.push([2194,2631,train,p=>{
     for(let k=0;k<carts.length;k++){
       const u=(p.clock*19/length+1-k*2.311/length)%1,car=carts[k];
       car.position.copy(P(u,0,.456));
       car.quaternion.setFromUnitVectors(V(0,0,1),track.getTangentAt(u))
     }
   }])
 }
 const stalls=map(t.bodar);
 function kiosk(g,s,x,angle,hue){
   const p=at(g,s,x,-.21);p.rotation.y=angle;
   box(p,hue,0,1.996,0,6.714,4.636,5.21);
   const skin=(q,d,id)=>{
      const u=(id+.009)/4;
      for(let j=0;j<2;j++){
        const a=(j-1)*d,b=j*d;
        quad(q,stalls,V(a,-.087,0),V(b,-.087,0),V(a,4.303,0),V(b,4.303,0),u,.003,u+.245,.996,.82,1);
      }
   };
   const id=Math.floor(s/9)%4;
   skin(group(p,0,0,2.634),3.313,id);
   for(const d of sides){
     box(p,ivory,d*3.296,2.218,2.63,.193,4.283,.241);
     const face=group(p,d*3.38,0,0);face.rotation.y=d*PI/2;
     skin(face,2.57,(id+1)%4)
   }
   for(let j=0;j<12;j++)box(p,j%2?hue:ivory,(j-5.5)*.615,3.719,3.123,.615,.134,1.16).rotation.x=.246;
   col(p,iron,0,0,4.184,2.284,5.629,.28,4).rotation.y=PI/4;
   col(p,gold,0,0,6.398,1.92,.109,.067);
 }
 function funfair(g,R){
   coaster(g);rideTower(g,2510,24.83,49,true);rideTower(g,2449,64.874,69,false);
   for(let j=0;j<11;j++){
     const s=2411+j*9.952;
     kiosk(g,s,17.573,-1.488,[0xaa3e33,0x345962,0xd78f32][j%3]);
     tree(g,R,s,-13.437,10.36+R()*3.56,j%3===0);
     if(j%2===0)lamp(g,s,-11.684,5.686,true);
     if(j%3===0)flag(at(g,s,12.493),0,0,0,7.92);
   }
   for(let j=0;j<5;j++)tree(g,R,2437+j*19,-22.455,19);
 }
 function bulbChain(g,s){
   const r=x=>C(s,x,9.12+x*x*.01628);
   for(const side of sides){
     const x=side*12.254;rod(g,iron,C(s,x),r(x),.086);
     col(g,cream,center(s)+x,-s,height(s)+11.568,.362,.154,.111,10);
   }
   line(g,iron,[-12.25,-8,-4,0,4,8,12.25].map(r),.031);
   for(let j=-14;j<=14;j++){
     const a=r(j*.844);
     col(g,[0xfce094,0xff8167,0xfff0c1,0x3dccd5][(j+16)%4],a.x,a.z,a.y-.279,.274,.134,.078);
   }
 }
 function redCottage(g,s,x,w,H){
   const p=at(g,s,x,H);p.rotation.y=.973;
   box(p,0x983023,0,2.943,0,w,5.91,7.993);
   for(const d of sides){
     box(p,slate,0,7.083,2.142*d,w+1,.503,5.754).rotation.x=d*.574;
     box(p,ivory,d*(w/2-.144),3,3.986,.269,6.08,.256);
     for(const y of [1.667,4.42])for(const x of [w*.206,w*.376])glassWindow(p,d*x,y,4.049,1.183,1.686,ivory)
   }
   box(p,0x4a2d23,0,1.456,4.171,2.285,2.862,.291);
   box(p,red,3.221,7.64,-1.113,1.114,4.249,1.143)
 }
 function entrance(g,s,x,which){
   const p=at(g,s,x,-.319);p.rotation.y=x<0?.94:-1.137;
   if(which==='fair'){
     const gate=map(t.tivoli,0xffffff,{alphaTest:.49,side:T.DoubleSide});
     const w=30.182,H=w*t.tivoli.image.height/t.tivoli.image.width;
     const z=u=>Math.abs(u-.5)>.258?1.17:0;
     const cuts=[0,.19,.24,.286,.716,.76,.81,1];
     for(let j=1;j<cuts.length;j++){
       const a=cuts[j-1],b=cuts[j],x=(a-.5)*w,u=(b-.5)*w;
       quad(p,gate,V(x,0,z(a)),V(u,0,z(b)),V(x,H,z(a)),V(u,H,z(b)),a,0,b,1)
     }
     for(const d of sides){
       box(p,0xd8a650,d*11.41,3.41,-2.61,6.92,7.22,5.53);
       col(p,slate,d*11.41,-2.31,6.928,4.86,4.64,.171,8);
       flag(p,d*11.41,10.958,-2.441,3.88,2.14)
     }
     return;
   }
   const ochre=0xe5ac46;
   // The yellow courtyards frame a curved, pierced iron arch with individual raised letters.
   for(const side of sides){
     const gate=group(p,side*13.164,0,0);
     gate.rotation.y=-side*.22;
     box(gate,ochre,0,2.809,0,8.485,5.981,6.667);
     for(const x of [-4.02,-1.38,1.38,4.02])box(gate,ivory,x,3,3.35,.405,6.08,.479);
     for(const x of [-2.711,0,2.711])glassWindow(gate,x,2.905,3.439,1.644,2.832,ivory);
     for(const y of [.451,4.934,5.71])box(gate,ivory,0,y,3.473,8.866,.337,.531);
     col(gate,slate,0,0,5.874,3.257,6.57,.571,4).rotation.y=PI/4;
     col(gate,iron,0,0,9.01,1.02,.244,.04);
     flag(gate,-4.531*side,0,4.462,13.114,3.389);
     for(let j=0;j<4;j++)col(p,iron,side*(3.28+1.5*j),2.589,0,5.627,.131);
     for(const x of [7.942,8.44]){
       col(p,iron,x*side,2.504,.138,6.613,.252,.148);
       col(p,gold,x*side,2.504,6.734,.691,.156,.016)
     }
   }
   const Y=x=>6.772+2.392*(1-(x/8.469)**2);
   for(const offset of [-.566,1.248]){
     const pts=Array.from({length:17},(_,j)=>V((j-8)*1.063,Y((j-8)*1.063)+offset,2.493));
     line(p,iron,pts,.097,6)
   }
   for(let j=-15;j<=15;j++){
     const x=j*.53;rod(p,iron,V(x,Y(x)-.54,2.507),V(x+.479,Y(x+.479)+1.219,2.506),.038,.036,4)
   }
   const lettering=canvas(1536,256,c=>{
     c.fillStyle='#ffdf86';c.strokeStyle='#4b2e14';c.lineWidth=7;c.font='900 222px Arial';c.textAlign='center';
     for(const [j,l] of Array.from('SKANSEN').entries()){const x=(j+.5)*1536/7;c.strokeText(l,x,209);c.fillText(l,x,209)}
   });
   const letters=new T.MeshBasicMaterial({map:lettering,alphaTest:.395,side:T.DoubleSide});
   for(let j=0;j<7;j++){
     const a=(j-3.5)*2.141,b=a+2.14;
     quad(p,letters,V(a,Y(a)-.86,2.699),V(b,Y(b)-.86,2.699),V(a,Y(a)+1.653,2.699),V(b,Y(b)+1.653,2.699),j/7,.014,(j+1)/7,.986);
   }
   for(let j=0;j<7;j++){
     const x=(j-3)*2.244;
     box(p,ochre,x,3.31,-8.422,2.292,6.622,.417);
     box(p,ivory,x,3.31,-8.178,.242,6.84,.438)
   }
   box(p,ivory,0,6.62,-8.381,16.42,.325,.92);
   for(let n=0;n<5;n++)box(p,granite,0,n*.156,5.753-n*.381,32.443,.181,1.17);
 }
 function finish(g,R){
   // Continue beyond the timing mat. The camera looks back across both gates during the victory glide.
   surface(g,m.asphalt,END,END+88,-14,14,0,5.7,44);
   for(const a of sides){
     surface(g,slabs,END,END+88,a<0?-104:14,a<0?-14:104,0,4.6,44);
     surface(g,gold,END,END+88,a*7.36-.068,a*7.36+.068,.015,2,44);
     for(let j=0;j<6;j++){
       const s=END+6+j*9.493;
       if(j>2||j===0)tree(g,R,s,a*16.96,11.86+R()*3.293,j===0);
       lamp(g,s+2,a*11.536,5.325,true);
       flowers(g,m,s+5.623,a*11.852,R)
     }
     for(let j=0;j<9;j++)tree(g,R,END+56+R()*24,a*(R()*45+.7),10+R()*17);
   }
   for(const s of [2528,2572,2619,2677])bulbChain(g,s);
   // Skansen rises to the left of Djurgårdsvägen.
   strip(g,grass,2520,END+54,(s,j)=>[C(s,j?-28:-64,j?.095:16.412),j*7,s/6],71);
   for(let j=0;j<23;j++){
     const s=2527+j*6.168,x=41+R()*19;
     tree(g,R,s,-x,18.21+R()*19,false)
   }
   for(let j=0;j<6;j++)if(j!==3&&j!==4)redCottage(g,2536+j*22,-36.873,14.4,3.68);
   const belfry=at(g,2583,-44.3,6.1);
   col(belfry,0x633827,0,0,0,15,4.5,2.75,8);
   col(belfry,slate,0,0,14.83,4.277,4.115,1.235,8);dome(belfry,0,18,0,2.34,4.11,slate);
   entrance(g,2611,-27.1,'zoo');
   entrance(g,2605,23.058,'fair');
   for(const s of [2531,2543,2555,2567,2579,2633,2643,2658,2669]){
     kiosk(g,s,17.6,-1.41,s%3?0x3a6962:red);
     if(s<2590){if(s<2554)tree(g,R,s,-15.27,8.183,s%3===0);flowers(g,m,s+4,-11.78,R)}
     if(s%3!==0)lamp(g,s-2,11.499,6.02,true);
   }
   rideTower(g,2647,32.57,43.84,true);
   rideTower(g,2570,27.472,58.64,false);
   for(let j=0;j<9;j++){
     const x=36+R()*31;tree(g,R,2538+j*14,x,12.57+R()*7.514)
   }
   for(const a of sides){
     for(const s of [2541,2577,2642,2665])if(s>=2642||a>0)flag(at(g,s,a*12.175),0,0,0,7.662);
   }
 }
 // Falling petals stay in a small moving volume around the player.
 function petals(){
   const geo=new T.OctahedronGeometry(1),mat=new T.MeshBasicMaterial({color:0xffbfd3});
   const petals=new T.InstancedMesh(geo,mat,172),o=new T.Object3D();
   const R=rng(4689),seeds=Array.from({length:petals.count},()=>[R()*26-13,R()*9,R()*51,R()*PI]);
   scene.add(petals);petals.frustumCulled=false;
   movements.push([812,1080,petals,p=>{
     const time=p.clock;
     seeds.forEach(([x,y,a,l],i)=>{
       const s=a+Math.ceil((p.s-5-a)/51)*51;
       o.position.copy(C(s,x+1.874*Math.sin(l+time),.21+(9+y-time*.683%9)%9));
       o.rotation.set(l+time*1.431,time*.82+l,time*1.372);o.scale.set(.048,.011,.077);o.updateMatrix();petals.setMatrixAt(i,o.matrix)
     });
     petals.instanceMatrix.needsUpdate=true
   }])
 }
 harbour();petals();
 return {
  block(i){
    const g=group(),R=rng(845+i);
    road(g,i);cityStreet(g,i,R);
    if(i===0)odenplan(g);
    if(i===1)library(g);
    if(i===4)downtown(g);
    if(i===5)sergel(g);
    if(i===6)clock(g);
    if(i===7||i===8)blossom(g,i,R);
    if(i===12)sture(g,R);
    if(i===14)theatre(g);
    if(i>=14&&i<=16)quay(g,i,R);
    if(i===17)bridge(g);
    if(i===18)nordic(g);
    if(i===20)funfair(g,R);
    if(i===21)finish(g,R);
    return batch(g,true)
  },
  animate(p){
    for(const [a,b,g,update] of movements){
      g.visible=p.s>a&&p.s<b;
      if(g.visible)update(p)
    }
  }
 }
}
