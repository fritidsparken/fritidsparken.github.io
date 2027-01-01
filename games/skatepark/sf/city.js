import {V,PI,TAU,group,mat,put,box,oval,rod,line,loft,batch,canvas,paint,geo,shadow} from './mesh.js?v=sto1';
import {nyc,sthlm,BLOCK,COUNT,END,clamp,ease,rng,names,center,height,slope,turn,ground,ramps,rampY,rails,railY,walls,cones,vehicle,traffic} from './course.js?v=room2';
import {manhattan} from './manhattan.js?v=room2';
import {stockholm} from './stockholm.js?v=room2';
import {vehicles} from './vehicles.js?v=room2';
const T=window.THREE;
const C=(s,x,y=0)=>V(center(s)+x,height(s)+y,-s);
const pole=0x304044,dark=0x343338;
function strip(g,m,a,b,point,N=Math.ceil((b-a)/2)){
 const pos=[],uv=[],col=[],idx=[];
 for(let j=0;j<=N;j++){
  const f=j/N,s=a+f*(b-a);
  for(let i=0;i<2;i++){
    const [v,u,t,shade=1]=point(s,i,f);
    pos.push(v.x,v.y,v.z);uv.push(u,t);col.push(shade,shade,shade);
  }
  const k=j*2;if(j<N)idx.push(k,k+1,k+2,k+2,k+1,k+3)
 }
 return put(g,geo(pos,idx,uv,col),m);
}
function surface(g,m,begin,end,x1,x2,h,scale=1,seg){
 return strip(g,m,begin,end,(s,i)=>{
   const x=i?x2:x1;return [C(s,x,typeof h==='function'?h(s,x):h),x/scale,s/scale]
 },seg)
}
function quad(g,m,a,b,c,d,u=0,v=0,w=1,h=1,bottom=1,top=1){
 const p=[...a,...b,...c,...d];
 const colors=[bottom,bottom,top,top].flatMap(f=>[f,f,f]);
 return put(g,geo(p,[0,1,2,2,1,3],[u,v,w,v,u,h,w,h],colors),m);
}
function materials(t){
 const diff=(map,color=0xffffff,extra)=>new T.MeshLambertMaterial({map,color,vertexColors:true,...extra});
 const flower=new T.MeshBasicMaterial({map:t.flowers,alphaTest:.47,side:T.DoubleSide,color:0xfff8eb,vertexColors:true});
 const foliage=new T.MeshBasicMaterial({map:t.trees,alphaTest:.47,side:T.DoubleSide,color:0xfff8eb,vertexColors:true});
 const texture=canvas(1024,1024,(c,W,H)=>{
    c.drawImage(t.wood.image,0,0,W,H);
    c.strokeStyle='#fff9d6';c.lineWidth=44;c.lineJoin='miter';
    for(let i=0;i<3;i++){c.beginPath();c.moveTo(244,305+i*238);c.lineTo(512,146+i*238);c.lineTo(780,305+i*238);c.stroke()}
    c.fillStyle='#ff5a1b';c.fillRect(0,0,39,H);c.fillRect(W-39,0,39,H);
    c.fillStyle='#343233';c.fillRect(39,0,14,H);c.fillRect(W-53,0,14,H);
 });
 const painted=canvas(512,512,(c,W,H)=>{
    c.drawImage(t.asphalt.image,0,0,W,H);c.fillStyle='#fff4c4a8';c.fillRect(0,0,W,H);
    const R=rng(141);for(let n=0;n<5600;n++){c.fillStyle='#39332867';c.fillRect(R()*W,R()*H,1+R()*5,1+R()*5)}
 });
 painted.wrapS=painted.wrapT=T.RepeatWrapping;
 const concrete=diff(t.paving,0xd4c5b7);
 const decal=canvas(1024,256,(c,W,H)=>{
   c.fillStyle='#19535b';c.fillRect(0,0,W,H);c.strokeStyle='#f0b666';c.lineWidth=11;c.strokeRect(14,14,W-28,H-28);
   c.font='900 158px sans-serif';c.fillStyle='#fce4b5';c.textAlign='center';c.fillText(sthlm?'STHLM   /   SKATE':nyc?'BROOKLYN   /   SKATE':'PACIFIC   /   SKATE',512,181,937);
 });
 const metal=diff(null,0x737576);
 const sign=canvas(256,256,(c,W,H)=>{
  c.fillStyle='#f3ecdb';c.fillRect(0,0,W,H);c.fillStyle='#bb2c20';c.fillRect(8,8,240,240);
  c.fillStyle='#fff9ec';c.font='900 68px sans-serif';c.fillText('STOP',24,152,208);
 });
 const tower=canvas(512,512,(c,W,H)=>{
   const rand=rng(9945);c.fillStyle='#dad2bc';c.fillRect(0,0,W,H);
   for(let j=0;j<10;j++)for(let i=0;i<10;i++){
    c.fillStyle=['#7b8b92','#415464','#3e4e53','#566974','#4b5d68'][Math.floor(rand()*5)];
    c.fillRect(i*51.2+6,j*51.2+6,42,38);
    c.fillStyle='#18181552';c.fillRect(i*51.2+6,j*51.2+6,42,8);
    c.fillStyle='#c2d5cf5c';c.fillRect(i*51.2+9,j*51.2+15,6,26);
   }
 });
 tower.wrapS=tower.wrapT=T.RepeatWrapping;
 return {flower,shops:diff(t.shops),facade:diff(t.facades),trees:foliage,asphalt:diff(t.asphalt,0xece9e9),concrete,wood:diff(t.wood),ramp:diff(texture),
  brick:diff(t.brick),rail:metal,red:diff(t.asphalt,0xd58068),stripe:diff(painted,0xffebc3),yellow:diff(painted,0xffb52c),
  mural:diff(decal,0xffffff,{side:T.DoubleSide}),stop:diff(sign,0xffffff,{side:T.DoubleSide}),tower:diff(tower)};
}
function roads(g,i,m){
 const b=BLOCK*i,e=b+BLOCK,garden=!nyc&&(i===3||i===4),track=!nyc&&i>=6&&i<=10;
 const street=garden?m.brick:m.asphalt;
 surface(g,street,b,e,-7.65,7.65,0,garden?3.5:5.7,120);
 for(const side of [-1,1]){
   const l=side<0?-14:7.65,r=side<0?-7.65:14;
   surface(g,m.concrete,b+8,e-8,l,r,s=>ground(s,9)-height(s),3.7,104);
   // Extend the lot under the houses, including the gaps on the hairpin bends.
   surface(g,m.concrete,b+8,e-8,side<0?-50:14,side<0?-14:50,s=>ground(s,9)-height(s),3.7,104);
   surface(g,m.asphalt,b,b+8,l,r,0,5.7,8);
   surface(g,m.asphalt,e-8,e,l,r,0,5.7,8);
   const v1=7.65*side,v2=7.92*side;
   strip(g,m.concrete,b+8,e-8,(s,j)=>{
     const h=ground(s,9)-height(s);return [C(s,v1,side===1?h*j:h*(1-j)),s/3,j*.12,.7]
   },104);
   for(let j=0;j<4;j++){
    const a=b+8+j*26;
    surface(g,j===0||j===3?0xab3729:0xbaad97,a,a+26,Math.min(v1,v2),Math.max(v1,v2),s=>ground(s,9)-height(s)+.006,1,26);
   }
   if(!garden){
     surface(g,m.yellow,b+9,e-9,side*.123-.054,side*.123+.054,.009,2,102);
     surface(g,m.stripe,b+9,e-9,side*5.25-.041,side*5.25+.041,.009,3,102);
     for(let q=0;q<7;q++){
       const s=b+14+q*14;
       surface(g,m.stripe,s,s+2.55,side*2.568-.048,side*2.568+.048,.012,1.7,3);
     }
     if(track){
       surface(g,m.red,b+8,e-8,side*1.48-1.23,side*1.48+1.23,.006,5,104);
       for(const dx of [-.614,.614]){
         const x=side*1.48+dx;
         surface(g,dark,b+8,e-8,x-.09,x+.09,.017,1,104);
         surface(g,0xb7b5af,b+8,e-8,x-.038,x+.038,.021,1,104);
       }
     }
   }
   surface(g,m.asphalt,e-8,e+8,side>0?14:-94,side>0?94:-14,-.013,5.7,2);
   const cx=center(e);
   if(e!==END){
   box(g,0x897d6c,cx+side*80,height(e)+9,-e,13,28,63);
   for(let n=-2;n<=2;n++){
     const x=cx+side*73.42,y=height(e)-.6,z=-e+n*10.4;
     const id=(n+4+i)%6;
     quad(g,m.facade,V(x,y,z-side*5.2),V(x,y,z+side*5.2),V(x,y+21,z-side*5.2),V(x,y+21,z+side*5.2),id/6,0,(id+1)/6,1);
   }
   }
   for(const sideStreet of e===END?[1]:[-1,1]){
    const z=-e+sideStreet*6.86;
    box(g,0xb7ac9a,cx+side*45,height(e)+.043,z,60,.082,2.77);
    box(g,0xaf4730,cx+side*45,height(e)+.046,-e+sideStreet*5.47,60,.1,.152);
    for(let n=0;n<3;n++){
     const x=cx+side*(21.6+17*n);
     const treeRoot=group(g,x,height(e)+.08,z);
     const q=n===0?8.5:10.1;
     quad(treeRoot,m.trees,V(0,0,-q*.5),V(0,0,q*.5),V(0,q,-q*.5),V(0,q,q*.5),0,0,nyc?.46:.643,1);
     rod(treeRoot,pole,V(4,0,0),V(4,5,0),.097,.05,6);
    }
    for(let n=0;n<5;n++){
     const x=center(e)+side*(28+10.2*n),z=-e+sideStreet*15.3;
     const h=14.1+((n*3+i)%5),pt=(dx,y)=>V(x+dx,height(e)+y,z-sideStreet*6.8);
     const id=(n*2+i)%6;
     box(g,0xb7a798,x,height(e)+h/2,z,10.25,h,13.43);
     quad(g,m.facade,pt(5.15*sideStreet,0),pt(-5.15*sideStreet,0),pt(5.15*sideStreet,h),pt(-5.15*sideStreet,h),id/6,0,(id+1)/6,1,.62,1);
     if(!n){
       const endPt=(d,y)=>V(x-5.176*side,height(e)+y,z+side*d);
       quad(g,m.facade,endPt(-6.72,0),endPt(6.72,0),endPt(-6.72,h),endPt(6.72,h),id/6,0,(id+1)/6,1,.65,1);
     }
    }
   }
   for(let j=0;j<2;j++){
    const zz=e+6.6*(j?1:-1);
    for(let q=0;q<7;q++){
     const x=side*(.56+q*1.063);
     surface(g,m.stripe,zz-1.166,zz+1.166,x-.324,x+.324,.019,2.1,1);
    }
   }
 }
 if(!nyc)for(const x of [-.75,.75]){
   box(g,dark,center(e),height(e)+.014,-e+x,145,.014,.15);
   box(g,0xb1aaa0,center(e),height(e)+.028,-e+x,145,.012,.075);
 }
 for(let q=0;q<4;q++){
  const s=b+18+q*26;
  for(const a of [-1,1]){
   const x=a*7.404;
   const o=box(g,dark,center(s)+x,height(s)+.006,-s,.349,.017,.552);
   o.rotation.x=Math.atan(slope(s));o.rotation.y=-Math.atan(turn(s));
  }
 }
}
// Bay windows project from the wall. Breaking the elevation into strips preserves continuous UVs over the bevels.
function house(g,m,R,s,side,width,H,id,push){
 const base=height(s)-width*.106-.28;
 const u0=(id+.007)/6,uw=.986/6;
 const shop=R()<(s>720?.59:.32),shopId=Math.floor(R()*3);
 const rise=shop?H*.316:H*.243;
 const dist=12.8+push+Math.abs(turn(s))*width*.61;
 const x=center(s)+side*dist;
 const front=(f,y,d)=>V(x-side*d,base+y,-s+side*(f-.5)*width);
 const trim=[0xefe1c9,0xead8b8,0xdae2e4,0xb38066,0xe6cc9a,0xd4d8c8][id];
 const depth=id===3?.24:.78;
 const split=[0,.185,.338,.668,.823,1],projection=[0,0,depth,depth,0,0];
 if(shop){
  const u=[.002,.316,.686,.998];
  quad(g,m.shops,front(0,0,0),front(1,0,0),front(0,rise,0),front(1,rise,0),u[shopId],0,u[shopId+1]-.006,.574,.72,1);
 }else quad(g,m.facade,front(0,0,0),front(1,0,0),front(0,rise,0),front(1,rise,0),u0,0,u0+uw,.243,.53,.91);
 for(let j=0;j<5;j++){
   const a=split[j],b=split[j+1],A=projection[j],B=projection[j+1];
   quad(g,m.facade,front(a,rise,A),front(b,rise,B),front(a,H,A),front(b,H,B),u0+a*uw,.243,u0+b*uw,.998,.86,1);
 }
 box(g,trim,x+side*5.58,base+H*.47,-s,11.115,H*1.055,width-.014);
 // Return façades face the upcoming intersection.
 for(const n of [-1,1]){
   const a=V(x,base,-s+n*width/2),b=a.clone().add(V(10.98*side,0,0)),up=V(0,H,0);
   if(n*side===1)quad(g,m.facade,a,b,a.clone().add(up),b.clone().add(up),u0,0,u0+uw,.998,.6,.91);
   else quad(g,m.facade,b,a,b.clone().add(up),a.clone().add(up),u0,0,u0+uw,.998,.6,.91);
 }
 for(const dy of [rise,H-.29,H]){
  box(g,trim,x+side*4.74,base+dy,-s,10.03,dy===rise?.164:.212,width+.09);
  if(id!==3)box(g,trim,x-side*.43,base+dy,-s,.915,.166,width*.52);
 }
 if(id!==3)for(let k=1;k<3;k++){
   box(g,trim,x-side*.711,base+rise+k*H*.213,-s,.21,.091,width*.377);
 }
 if(R()>.63)box(g,0x7d5240,x+side*3.59,base+H+.46,-s+1.8,.99,1.54,1.21);
 if(!shop&&R()>.53){
   const aw=box(g,[0x963c33,0x2a5b56,0x253b43,0xc17b35][Math.floor(R()*4)],x-side*.613,base+rise-.4,-s+side*width*.19,1.29,.168,width*.53);
   aw.rotation.z=.33*side;
   box(g,aw.material,x-side*1.18,base+rise-.68,-s+side*width*.19,.095,.244,width*.54);
 }
}
function tree(g,m,s,x,h,isPalm,twist){
 const root=group(g,...C(s,x,.105)),w=h*(isPalm?.535:1);
 const u=isPalm?.66:.003,U=isPalm?.999:.644;
 const y=isPalm?.415:.207;
 
 // Crossed foliage layers with a solid trunk and branching core for parallax and shadows.
 const shift=isPalm?.139*w:0;
 rod(root,0x6c4b35,V(),V(shift*.65,h*y,0),h*.021,h*.012,8);
 if(!isPalm)for(let i=0;i<3;i++){
   const a=i*TAU/3+.7;
   rod(root,0x655039,V(0,h*.15,0),V(Math.sin(a)*h*.18,h*.39,h*.16*Math.cos(a)),.105,.036,7);
 }
 for(let k=0;k<2;k++){
   const a=twist+k*PI/2;
   const f=(xx,yy)=>V(xx*Math.cos(a),yy,xx*Math.sin(a));
   quad(root,m.trees,f(-w*.5+shift,0),f(w*.5+shift,0),f(-w*.5+shift,h),f(w*.5+shift,h),u,.004,U,.996,.76,1);
 }
}
function lamp(g,s,x){
 const d=-Math.sign(x),p=group(g,...C(s,x,.13));
 rod(p,pole,V(),V(0,5.51,0),.108,.06);
 for(let j=0;j<3;j++)rod(p,pole,V(0,j*.21,0),V(0,(j+1)*.21,0),.231-j*.041,.215-j*.04);
 line(p,pole,[V(0,5.47,0),V(.23*d,5.99,0),V(.83*d,6.14,0),V(1.37*d,6,0),V(1.56*d,5.701,0)],.059);
 rod(p,pole,V(1.56*d,5.49,0),V(1.56*d,5.817,0),.303,.082);
 oval(p,0xffe6aa,1.56*d,5.476,0,.179,.159,.179);
}
function details(g,m,s,side,n){
 const p=group(g,...C(s,side*11.39,.144));
 switch(n%5){
 case 0:{
   rod(p,0xbb3425,V(),V(0,.691,0),.158,.142);
   for(const y of [.04,.52,.728])rod(p,0xaa2c20,V(0,y-.039,0),V(0,y+.021,0),.194);
   oval(p,0xe34c2d,0,.731,0,.166,.146,.166);
   rod(p,0xa92416,V(0,.462,-.229),V(0,.462,.229),.093);
   break;
 }
 case 1:{
   rod(p,pole,V(),V(0,1.27,0),.038);
   oval(p,0x666766,0,1.325,0,.128,.213,.108);
   box(p,dark,0,1.383,.085,.141,.082,.065);break
 }
 case 2:{
   for(let j=0;j<4;j++){
    box(p,0x9b5934,side*j*.131,.52,0,.127,.087,2.477);
    box(p,0x9b5934,side*(.39+j*.01),.68+j*.112,0,.081,.099,2.477);
   }
   for(const n of [-1,1])box(p,pole,.2*side,.244,n*.96,.343,.524,.096);
   break
 }
 case 3:{
  rod(p,0x673f26,V(),V(0,2.673,0),.037);rod(p,0xb73d2b,V(0,2.326,0),V(0,2.823,0),1.248,.075,12);
  rod(p,pole,V(),V(0,.889,0),.069);rod(p,0xd6aa77,V(0,.83,0),V(0,.883,0),.655);
  break
 }
 default:
  rod(p,pole,V(),V(0,.873,0),.118,.08);oval(p,pole,0,.866,0,.095,.11,.095);
  rod(p,0xf5c858,V(0,.691,0),V(0,.74,0),.105);
 }
}
function flowers(g,m,s,x,R){
 const p=group(g,...C(s,x,.11));p.rotation.set(Math.atan(slope(s)/Math.hypot(1,turn(s))), -Math.atan(turn(s)),0,'YXZ');
 p.scale.z=Math.hypot(1,turn(s));
 box(p,0x977057,0,.248,0,1.15,.496,3.8);
 box(p,0xc1ab8a,0,.501,0,1.246,.125,3.901);
 const top=1.48+R()*.22;
 for(let j=0;j<3;j++){
   const z=j*1.21-1.21;
   const bush=put(p,shrub,0x36532d,0,.66,z);bush.scale.set(.51,.28,.8);
   quad(p,m.flower,V(-.63,.43,z-.65),V(.63,.43,z-.65),V(-.61,top,z+.65),V(.61,top,z+.65),0,.23,1,.72,.56,1);
 }
 for(const i of [-1,1]){
  const off=i*.54;
  quad(p,m.flower,V(off,.39,-2),V(off,.39,2),V(off*.78,top,-2),V(off*.78,top,2),0,.23,1,.72,.61,1);
 }
}
const shrub=new T.DodecahedronGeometry(1,0);
function wires(g,b,garden){
 if(garden)return;
 for(let j=0;j<=2;j++){
  const s=b+14+j*42;
  for(const a of [-1,1]){
   const x=11.6*a,L=C(s,x,8.3);
   rod(g,0x664938,C(s,x),L,.128,.088,7);
   box(g,0x4c3a2f,L.x,L.y-.312,L.z,1.72,.123,.114);
   if(j===1)rod(g,0x797b76,L.clone().add(V(-a*.31,-1.685,0)),L.clone().add(V(-a*.31,-.87,0)),.232);
   const end=s+(j===2?36:42);
   for(const k of [-.6,.6]){
    const f=(t)=>C(s+t*(end-s),x+k,8.2-4*t*(1-t)*1.44);
    line(g,0x292c2d,[f(0),f(.25),f(.5),f(.75),f(1)],.014,3);
   }
  }
  rod(g,0x323535,C(s,-11.63,7.881),C(s,11.63,7.881),.016,.016,4);
 }
}
function specials(g,m,i){
 const b=i*BLOCK,e=b+BLOCK;
 for(const r of ramps.filter(r=>r.s>b&&r.s<e)){
   const a=r.s-r.len,l=r.x-r.w/2,u=r.x+r.w/2;
   if(r.roof){
     strip(g,m.ramp,a,a+13,(s,j,f)=>[C(s,j?u:l,rampY(r,s)+.008),j,f],13);
     strip(g,m.concrete,a+13,r.s-4,(s,j,f)=>[C(s,j?u:l,rampY(r,s)+.008),j,f*7],26);
     strip(g,m.ramp,r.s-4,r.s,(s,j,f)=>[C(s,j?u:l,rampY(r,s)+.008),j,f],6);
   }else strip(g,m.ramp,a,r.s,(s,j,f)=>[C(s,j?u:l,rampY(r,s)+.008),j,f],16);
   for(const x of [l,u]){
    const side=x===l;
    strip(g,r.roof?m.brick:m.wood,a,r.s,(s,j,f)=>[C(s,x,(j===+side)?rampY(r,s):0),f*(r.roof?12:1),j],r.roof?43:16);
    if(r.roof)for(let k=a;k<r.s;k++)rod(g,0xe29d4f,C(k,x,rampY(r,k)),C(k+1,x,rampY(r,k+1)),.066,.066,6);
    for(const n of [.4,.72,.968]){
      const s=a+r.len*n;
      rod(g,dark,C(s,x),C(s,x,rampY(r,s)),.065,.065,5);
    }
   }
   rod(g,0x352f28,C(r.s,l,r.h),C(r.s,u,r.h),.06);
   quad(g,m.wood,C(r.s,u),C(r.s,l),C(r.s,u,r.h),C(r.s,l,r.h));
 }
 for(const r of rails.filter(r=>r.s>b&&r.s<e)){
   const P=s=>V(center(s)+r.x,railY(r,s)-.052,-s);
   const n=Math.ceil((r.end-r.s-3.2)/3.3);
   const points=[r.s,...Array.from({length:n+1},(_,i)=>r.s+3.2+(r.end-r.s-3.2)*i/n)];
   for(let j=1;j<points.length;j++){
    const s=points[j];rod(g,0xdee0d8,P(points[j-1]),P(s),.058,.058,8);
    if(j%2||j===n+1){
      rod(g,0xe54f23,C(s,r.x),P(s),.055,.055,7);
      box(g,dark,center(s)+r.x,ground(s,r.x)+.026,-s,.4,.052,.23);
    }
   }
 }
 for(const w of walls.filter(w=>w.s>b&&w.s<e)){
  const l=w.x<0;
  strip(g,m.brick,w.s,w.end,(s,j)=>[C(s,w.x,j!==+l?4.7:0),s/5,j],51);
  strip(g,m.brick,w.s,w.end,(s,j)=>[C(s,w.x+(l?j-1:j)*1.65,4.7),s/5,j],51);
  for(const s of [w.s,w.end]){
    box(g,0x915241,center(s)+w.x+(l?-.793:.793),height(s)+2.38,-s,1.67,4.813,.115);
  }
  const x=w.x+(l?.03:-.03);
  strip(g,m.mural,w.s+11,w.s+24,(s,j,f)=>[C(s,x,j!==+l?4.21:1.04),l?f:1-f,j!==+l?1:0],13);
  for(let s=w.s;s<w.end;s+=5.1)rod(g,0xc9a577,C(s,w.x,4.7),C(s+5.1,w.x,4.7),.12,.12,6);
 }
}
function block(i,m){
 const g=group(),b=i*BLOCK,e=b+BLOCK,R=rng(87421+i*7489),garden=i===3||i===4;
 roads(g,i,m);wires(g,b,garden);specials(g,m,i);
 for(const side of [-1,1]){
   const wall=walls.find(w=>w.s>b&&w.s<e&&Math.sign(w.x)===side);
   for(let j=0;j<10;j++){
     const s=b+13.3+j*10.36;
     const tower=i>=6&&i<=9,high=tower?1.27:1;
     const w=10.4+(garden?1.92:0);
     house(g,m,R,s,side,w,(12.7+R()*4.6)*high,Math.floor(R()*6),R()*.731+(garden?1.4:0));
     if(j%2===0&&tower){
       const x=center(s)+side*29;
       const H=25+R()*25, y=height(s)-4;
       const mesh=box(g,m.tower,x,y+H/2,-s,17,H,19);
       mesh.geometry=mesh.geometry.clone();
       const uv=mesh.geometry.attributes.uv;for(let k=0;k<uv.count;k++)uv.setY(k,uv.getY(k)*2);
     }
   }
   for(let j=0;j<5;j++){
     const s=b+14+j*22+R()*3;
     const roofSide=garden&&side===(i===3?-1:1);
     const palm=roofSide||(!garden&&(i>10||j%4===1&&i%2===1));
     if(!wall||s<wall.s-2||s>wall.end+1){
      const crown=palm?11.2+R()*3:8.55+R()*3.32,twist=(R()-.5)*1.56;
      if(!roofSide||j===0||j===4)tree(g,m,s,11.53*side,crown,palm,twist);
      details(g,m,s+3.6,side,i+j);
      if(!garden&&j%2)flowers(g,m,s+7,side*11.74,R);
     }
   }
   if(garden)for(let j=0;j<21;j++)flowers(g,m,b+12+j*4.68,side*(11.46+.33*Math.sin(j)),R);
   lamp(g,b+29,11.39*side);
   if(!wall)lamp(g,b+86,11.39*side);
   const s=e-9.577,x=11.13*side;
   rod(g,pole,C(s,x),C(s,x,3.4),.051);
   const stop=put(g,new T.CircleGeometry(.468,8,PI/8),m.stop,...C(s,x,2.73));stop.position.z+=.063;
   const road=canvas(512,92,(c,w,h)=>{
     c.fillStyle='#124c3b';c.fillRect(0,0,w,h);c.lineWidth=4;c.strokeStyle='#f3edce';c.strokeRect(4,4,w-8,h-8);
     c.fillStyle='#fff8e4';c.font='bold 54px Arial';c.textAlign='center';c.fillText((names[i+1]||'PIER 39').toUpperCase(),256,65,461);
   });
   const tag=put(g,new T.PlaneGeometry(3,.53),new T.MeshLambertMaterial({map:road}),...C(s,x,3.622));tag.rotation.y=-side*.26;
 }
 return batch(g,true)
}
function skyline(scene,t,m){
 const sky=group(scene),tex=t.bay;
 // A distant panorama on a curved horizon, behind fully modelled city blocks.
 const q=strip(sky,new T.MeshBasicMaterial({map:tex,fog:false,side:T.DoubleSide,depthWrite:false}),-PI,PI,(a,i)=>{
   return [V(330*Math.sin(a),sthlm?(i?259:-146):nyc?(i?309:-128):(i?320:-170),-330*Math.cos(a)),1-Math.abs(1-((.24+a/(sthlm?1.46:1.76)+4)%2)),sthlm?(i?1.84:-.378):i]
 },128);
 q.renderOrder=-10;q.frustumCulled=false;
 if(sthlm)return (p,camera)=>{
  const waterfront=ease((p.s-1560)/151);
  q.material.color.setRGB(.69+.31*waterfront,.775+.225*waterfront,.84+.16*waterfront);
  sky.position.copy(camera.position);sky.position.y-=10*(1-waterfront);
 };
 const city=group(scene),R=rng(844);
 for(let k=0;k<30;k++){
  const x=(k%2?1:-1)*(29+R()*127),s=125+R()*75,H=21+R()*53;
  const b=box(city,m.tower,x,H/2-51,-s,11+R()*15,H,12+R()*13);
  b.geometry=b.geometry.clone();const uv=b.geometry.attributes.uv;for(let j=0;j<uv.count;j++)uv.setY(j,uv.getY(j)*3);
  box(city,0x8e8883,x,H-51,-s,9,3.7,11);
 }
 batch(city,true);city.traverse(o=>o.castShadow=false);
 if(nyc)return (p,camera)=>{
  sky.position.copy(camera.position);
  city.position.set(center(p.s)*.43,height(p.s)+11,-p.s*.995);city.visible=p.s<1140;
 };
 const water=group(scene,0,height(END)-1.77,-END-152);
 const sea=put(water,new T.PlaneGeometry(730,400,2,2),mat(0x418197,.32,.23));sea.rotation.x=-PI/2;
 const bridge=group(scene,1,height(END),-END-95);
 for(const x of [-31,31]){
   for(const dx of [-2.46,2.46])rod(bridge,0xb24630,V(x+dx,-6,0),V(x+dx,35,0),1.192,.801,4);
   for(const y of [5,12,21,28,33])box(bridge,0xc35436,x,y,0,5.22,1.51,1.01);
 }
 box(bridge,0xbc5032,0,7,0,726,1.65,5.4);
 const cable=x=>12+22*((Math.abs(x)-62*Math.round(x/62))/31)**2;
 for(let x=-188;x<188;x+=2){
    rod(bridge,0xbe5c3c,V(x,cable(x),1),V(x+2,cable(x+2),1),.213);
    rod(bridge,0xb34b31,V(x,7,1),V(x,cable(x),1),.089);
 }
 for(const x of [-155,-93,93,155]){
   box(bridge,0xad4837,x,12,0,3.8,46,3.319);
 }
 batch(bridge,true);bridge.traverse(o=>o.castShadow=false);
 return (p,camera)=>{
  sky.position.copy(camera.position);city.position.set(center(p.s)*.48,height(p.s),-p.s*.995);
  city.visible=p.s<END-75;
 };
}
export async function buildCity(scene,t,progress){
 const m=materials(t),sky=skyline(scene,t,m),cars=vehicles(scene,t),blocks=[];
 const sto=sthlm?stockholm(scene,t,m,{C,quad,strip,surface,specials,details,flowers}):null;
 const ny=nyc?manhattan(scene,t,m,{C,quad,strip,surface,specials,roads,lamp,details,flowers}):null;
 if(ny)ny.terrace();
 for(let i=0;i<COUNT;i++){
   const o=sto?sto.block(i):nyc?ny.block(i):block(i,m);scene.add(o);blocks.push(o);progress((i+1)/COUNT);
   if(i%2===0)await new Promise(r=>setTimeout(r,0))
 }
 const c=group();
 box(c,dark,0,.038,0,.436,.075,.436);
 for(const [a,b,col] of [[.06,.269,0xf36427],[.269,.378,0xffeedd],[.378,.56,0xf45c21]])
   rod(c,col,V(0,a,0),V(0,b,0),.186-a*.251,.186-b*.251,9);
 batch(c,true);
 const models=cones.map(o=>{const mesh=c.clone();scene.add(mesh);return [o,mesh]});
 const end=group(scene,0,height(END),-END);
 if(!nyc&&!sthlm){
 // The far half of the last crossing does not have a following city block.
 const apron=group(scene);surface(apron,m.asphalt,END,END+8.025,-14,14,0,5.7,4);batch(apron,true);
 // Continuous waterfront foundations, arcades and boats remain visible when the camera turns.
 box(end,0x775f4d,0,-1.47,5,212,2.77,26);
 for(const side of [-1,1]){
   for(let j=0;j<6;j++){
     const x=side*(21.41+12*j),z=-6;
     box(end,j%2?0xa35d49:0x867a62,x,3.872,1.13,12.096,8.06,14.18);
     const k=(j+1)%3;
     quad(end,m.shops,V(x+6,0,z-.063),V(x-6,0,z-.063),V(x+6,7.88,z-.063),V(x-6,7.88,z-.063),(k+.01)/3,0,(k+.99)/3,.98);
     if(!j){
       const pt=(d,y)=>V(x-side*6.085,y,1.13+d*side);
       quad(end,m.facade,pt(-7,0),pt(7,0),pt(-7,7.89),pt(7,7.89),.3334,0,.499,.48);
     }
     box(end,0x364b48,x,8.02,z+.14,12.133,.399,1.206)
   }
   for(let j=0;j<4;j++){
     const boat=group(end,side*(24+13*j),-1.687,-25-8*j);boat.rotation.y=side*(j*.38-.8);
     oval(boat,j%2?0xc94528:0xedece2,0,0,0,3.01,.649,1.022);
     rod(boat,0x283434,V(),V(0,7.936,0),.059);
     quad(boat,new T.MeshLambertMaterial({color:0xfff0cc,side:T.DoubleSide}),V(.11,.681,0),V(2.782,.681,0),V(.11,7.77,0),V(.149,7.77,0));
   }
 }
 for(const side of [-1,1]){
    for(let n=0;n<15;n++){
      const x=side*11.48,z=-10-3.44*n;
      rod(end,0x5d4930,V(x,1.16,z),V(x,1.16,z-3.44),.048,.048,6);
      if(!(n%3)){
        rod(end,0x303b39,V(x,0,z),V(x,3.98,z),.081);
        oval(end,0xffe6ae,x,4.21,z,.236,.326,.236);
        rod(end,0x36423e,V(x,4.44,z),V(x,4.68,z),.31,.04);
      }
    }
 }
 for(let j=0;j<32;j++){
   const x=(j%2?1:-1)*11.48;
   rod(end,0x725031,V(x,-2,-10-j*1.72),V(x,1.42,-10-j*1.72),.171,.158);
 }
 box(end,mat(0xc39561,.86,0,{map:t.wood}),0,-.183,-36.48,24,.356,56.98);
 for(let j=0;j<152;j++)box(end,0x705038,0,-.011,-8.25-j*.37,23.98,.016,.019);
 }
 for(let j=0;j<44;j++)for(let row=0;row<3;row++)
   box(end,(row+j)%2?0x202426:0xfff3d9,(j-21.5)*.49,.004,-14+(row-1)*.49,.49,.012,.49);
 batch(end,true);
 
 for(const s of [-1,1])rod(end,pole,V(10.88*s,0,-14),V(10.88*s,9.23,-14),.192);
 const banner=canvas(1536,192,(c,w,h)=>{
   c.fillStyle=sthlm?'#0068a8':'#f95524';c.fillRect(0,0,w,h);c.fillStyle='#fff2c5';c.textAlign='center';c.font='bold 129px sans-serif';c.fillText(sthlm?'DJURGÅRDEN    /    MÅL':nyc?'CENTRAL PARK    /    MÅL':'PIER 39    /    MÅL',768,141);
   for(const x of [0,1344])for(let i=0;i<4;i++)for(let j=0;j<4;j++) if((i+j)%2)c.fillRect(x+48*i,j*48,48,48);
 });
 for(const side of [1,-1]){
   const sign=put(end,new T.PlaneGeometry(21.79,2.06),new T.MeshLambertMaterial({map:banner}),0,8.23,-14+side*.025);
   if(side<0)sign.rotation.y=PI;
 }
 return (p,cam)=>{
   sky(p,cam);cars(p);ny?.animate(p,cam);sto?.animate(p,cam);
   for(let i=0;i<COUNT;i++){
     const b=blocks[i];b.visible=i*BLOCK<p.s+(sthlm?251:204)&&(i+1)*BLOCK>p.s-(p.s>END?72:27);
     if(!b.visible)continue;
     const near=i*BLOCK<p.s+45;
     if(near!==b.userData.near){
       b.userData.near=near;
       for(const item of b.children)item.castShadow=near&&!item.material.transparent;
     }
   }
   for(const [o,g] of models){
     const d=o.s-p.s;g.visible=d>-13&&d<105;if(!g.visible)continue;
     const f=p.started.has(o)?clamp(p.clock-p.started.get(o)):0;
     g.position.copy(C(o.s+f*7,o.x+Math.sign(o.x)*f*1.25,Math.max(0,Math.sin(f*PI)*1.53)+f*.16));
     g.rotation.set(slope(o.s)-f*7.84,0,f*PI*2);
   }
 }
}
