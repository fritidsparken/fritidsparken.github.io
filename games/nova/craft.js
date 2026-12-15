'use strict';
// Surface workshop. Build one indexed mesh per static cluster in local space.
const jade=0x14cfba,skyLED=0x5cffff,copper=0xf1853b,brass=0xffbf4f,ivory=0xffefd2,lagoon=0x096980,ink=0x233d55;
const cache=new Map();
function shade(c,k=1){if(typeof c==='number'){if(!cache.has(c))cache.set(c,rgb(c));c=cache.get(c)}return c.clone().multiplyScalar(k)}
class Batch{
 constructor(){this.v=[];this.c=[];this.m=[];this.f=[]}
 vert(x,y,z,c,m=0){this.v.push(x,y,z);this.c.push(c.r,c.g,c.b);this.m.push(m);return this.m.length-1}
 quad(a,b,c,d){this.f.push(a,b,d,b,c,d)}
 // closed section lofts with independent tint, offset and controlled radial roughness
 lathe(x,y,z,rows,color,n=16,mode=0,rough=0,phase=0){
  let start=this.m.length,radii=Array.from({length:n},()=>rnd(1-rough,1+rough));
  rows.forEach(([h,r,k=1,w=r,dx=0,dz=0],j)=>{
   const c=shade(color,k);
   for(let i=0;i<n;i++){
    let a=phase+i*TAU/n,rr=radii[i],v=this.vert(x+dx+cos(a)*r*rr,y+h,z+dz-sin(a)*w*rr,rough?shade(c,.74+rr*.26):c,mode);
    if(j){let b=start+n*j+(i+1)%n;this.quad(v-n,b-n,b,v)}
   }
  });
  const a=start+n*(rows.length-1);
  for(let i=1;i<n-1;i++)this.f.push(a,a+i,a+i+1,start,start+i+1,start+i);
 }
 pillar(x,y,z,r,h,c=ivory,n=12,m=2,top=.9){
  let b=min(h*.15,r*.13);this.lathe(x,y,z,[[0,r*.91,.65],[b,r,.87],[h-b,r*top],[h,r*top*.92,1.08]],c,n,m)
 }
 egg(x,y,z,w,h,d,c,n=8,m=0,noise=.06){
  this.lathe(x,y,z,[[-h,.21*w,.44,.2*d],[-h*.59,.87*w,.72,.84*d],[.08*h,w,.97,d],[.72*h,.73*w,1.05,.74*d],[h,.29*w,1.08,.29*d]],c,n,m,noise)
 }
 hoop(x,y,z,r,t,c,m=2,plane='xy',a0=0,a1=TAU,n=40,thick=1){
  let l=8;
  for(let i=0;i<=n;i++){
   let a=lerp(a0,a1,i/n);
   for(let j=0;j<l;j++){
    let q=j*TAU/l,rr=r+cos(q)*t,xx=cos(a)*rr,yy=sin(a)*rr,zz=sin(q)*t*thick;
    let v=this.vert(x+xx,y+(plane==='xy'?yy:zz),z+(plane==='xy'?zz:-yy),shade(c,.91+.09*cos(q)),m);
    if(i){let b=j===l-1?v-j:v+1;this.quad(v-l,v,b,b-l)}
   }
  }
 }
 rod(p,q,r,c,m=2,n=7,r2=r){
  let dir=q.clone().sub(p).normalize(),u=dir.clone().cross(abs(dir.y)>.96?V(0,0,1):V(0,1,0)).normalize(),w=dir.clone().cross(u);
  for(let j=0;j<2;j++)for(let i=0;i<n;i++){
   let a=i*TAU/n,v=(j?q:p).clone().addScaledVector(u,(j?r2:r)*cos(a)).addScaledVector(w,(j?r2:r)*sin(a));
   let k=this.vert(v.x,v.y,v.z,shade(c,j?1:.86),m);if(j){let b=i===n-1?k-i:k+1;this.quad(k-n,b-n,b,k)}
  }
 }
 block(x,y,z,w,h,d,c,m=2,ang=0,bevel=.08){
  let b=min(w*.21,h*.25,d*.21,bevel),a=w*.5,f=d*.5;
  let outline=[[a,f-b],[a,-f+b],[a-b,-f],[-a+b,-f],[-a,-f+b],[-a,f-b],[-a+b,f],[a-b,f]];
  let base=this.m.length;
  for(let [j,l] of [[-h/2,b],[-h/2+b,0],[h/2-b,0],[h/2,b]])for(let i=0;i<8;i++){
   let [u,v]=outline[i];u*=1-l/a;v*=1-l/f;
   let k=this.vert(x+u*cos(ang)+v*sin(ang),y+j,z+v*cos(ang)-u*sin(ang),shade(c,j<0?.77:1),m);
   if(k-base>=8){let s=i===7?k-7:k+1;this.quad(k-8,s-8,s,k)}
  }
  for(let i=1;i<7;i++)this.f.push(base+24,base+24+i,base+25+i,base,base+i+1,base+i)
 }
 surface(){
   const g=geo({position:[this.v,3],pigment:[this.c,3],mode:[this.m,1]},this.f);g.computeVertexNormals();return g
 }
 build(p,x=0,y=0,z=0,shadow=true){
  if(!this.v.length)return;
  const o=mesh(this.surface(),landMat,p);o.position.set(x,y,z);if(shadow)o.layers.enable(1);return o
 }
}
function instances(p,g,placements,shadow=false){
 if(!placements.length)return;
 const o=new T.InstancedMesh(g,landMat,placements.length),tmp=new T.Object3D();
 placements.forEach(([x,y,z,a,s,c=0xffffff,sy=s],i)=>{tmp.position.set(x,y,z);tmp.rotation.set(0,a,0);tmp.scale.set(s,sy,s);tmp.updateMatrix();o.setMatrixAt(i,tmp.matrix);o.setColorAt(i,shade(c))});
 p.add(o);if(shadow)o.layers.enable(1);o.userData.density=placements.length;return o
}
function leaf(b,x,y,z,a,l,h,w,c,arch=.28,n=5,sw=1){
 const dx=cos(a),dz=sin(a),tilt=rnd(-.19,.19);
 for(let i=0;i<=n;i++){
  const t=i/n,ww=w*(.02+pow(sin(t*PI),.69)),drift=l*t,px=x+dx*drift,pz=z+dz*drift,py=y+t*h+sin(t*PI)*arch;
  for(let j=-1;j<2;j++){
   let k=b.vert(px-dz*ww*j,py+ww*(j?j*tilt:.44),pz+dx*ww*j,shade(c,(.58+.52*t)*(j?.97:1.21)),.05+.9*sw*t);
   if(j>-1&&i)b.quad(k-4,k-3,k,k-1)
  }
 }
}
function palm(b,x,y,z,h,a=0,detail=true){
 let ex=cos(a)*h*.235,ez=sin(a)*h*.235,r=h*.049;
 let rows=[];
 for(let i=0;i<=10;i++){
  let t=i/10,u=sin(t*1.52),w=r*(1.09-.55*t+.4*pow(1-t,6));rows.push([t*h,w,.68+.23*t,w,ex*u,ez*u]);
  if(detail&&i<10)rows.push([(t+.022)*h,w*1.065,1.18,w*1.065,ex*sin((t+.022)*1.52),ez*sin((t+.022)*1.52)])
 }
 b.lathe(x,y-.05,z,rows,0xba7140,detail?10:6,0,.066); x+=ex;y+=h;z+=ez;
 for(let i=0;i<(detail?13:9);i++){
  let t=a+i*2.4,dx=cos(t),dz=sin(t),l=h*rnd(.38,.66),hh=h*(i*.033-.217),c=pick([0x13ab69,0x68c638,0x9bd92c,0x1fbb58,0x22934a]),w=l*.154;
  if(!detail){leaf(b,x,y,z,t,l,hh,w,c,h*.138,5);continue}
  for(let j=0;j<14;j++){
   let p=j/14,q=(j+1)/14;
   for(let s of [-1,1]){
    let start=b.m.length;
    for(let v of [p,q]){
     let wid=w*pow(max(0,sin(v*PI)),.66),cx=x+dx*l*v,cz=z+dz*l*v,cy=y+hh*v+sin(v*PI)*h*.168;
     b.vert(cx,cy,cz,shade(c,.57+.8*v),.07+v);
     let k=v===p&&j%3===0?.34:1,fall=wid*rnd(.3,.73);
     b.vert(cx+wid*(.55*dx-s*dz)*k,cy-fall*k,cz+wid*(.55*dz+s*dx)*k,shade(c,.78+.37*v),.07+v)
    }
    b.quad(start,start+1,start+3,start+2)
   }
  }
 }
 if(detail)for(let i=0;i<5;i++)b.egg(x+cos(i*2.5)*r*.9,y-.12-rnd(0,.15),z+sin(i*2.5)*r*.93,r*.78,r*.94,r*.79,i%2?0xa64c19:0xe69715)
}
function grassGeometry(){
 let b=new Batch();
 for(let i=0;i<19;i++){
  let x=rnd(-.25,.25),z=rnd(-.25,.25),h=rnd(.085,.29),a=rnd(0,TAU),w=rnd(.014,.032),u=cos(a)*w,v=sin(a)*w,c=pick([0x9cdb39,0xd1ed38,0x63c62a,0x9be94d,0x51b830]);
  let k=b.vert(x-u,-.026,z-v,shade(0x349334),.01);b.vert(x+u,-.026,z+v,shade(0x55a428),.01);b.vert(x+v*3,h,z-u*3,shade(c,1.14),.54);b.f.push(k,k+1,k+2)
 }
 return b.surface()
}
function rosette(col,flower=false){
 let b=new Batch();
 for(let i=0;i<10;i++)leaf(b,0,-.025,0,i*2.4,rnd(.12,.55),rnd(.07,.55),rnd(.06,.129),flower?0x2cab53:col,.14,4,.79);
 if(flower)for(let j=0;j<3;j++){
   let x=cos(j*2.4)*.26,y=rnd(.43,.73),z=sin(j*2.4)*.27;
   b.rod(V(0,0,0),V(x,y,z),.017,0x63bd4c,.13,4);
   for(let i=0;i<6;i++)leaf(b,x,y,z,i*TAU/6,.165,.082,.077,col,.017,3,.18);
   b.egg(x,y+.045,z,.083,.073,.083,0xffbb27,6,2,0)
 }
 return b.surface()
}
let grass=grassGeometry(),herbs=[0x08b985,0x58b533,0xcced21,0xee4e5e,0xff9827,0xfffbea,0xd762fc].map((c,i)=>rosette(c,i>=3));
function plant(p,r,first=false,low=false){
 let list=[],l=herbs.map(()=>[]);
 for(let i=0;i<r*r*(first?18:7);i++){
   const a=rnd(0,TAU),d=r*sqrt(rnd(.035,.977)),x=d*cos(a),z=d*sin(a);
   if(abs(x)<1.33&&rnd()<.81)continue;
   list.push([x,0,z,a,rnd(.52,1.33),pick([0xffffef,0xeaffc4,0xefffff]),rnd(.42,1.18)*(abs(x)<1.18?.5:1)])
 }
 instances(p,grass,list);
 for(let i=0;i<r*(first?13:5.7);i++){
  let a=rnd(0,TAU),d=r*rnd(.58,.98),x=d*cos(a),z=d*sin(a);if(abs(x)<min(r*.55,1.9))continue;
  let k=Math.floor(rnd(0,7)),s=rnd(.6,1.54);
  l[k].push([x,0,z,a,s]);
 }
 if(first)for(let s of [-1,1])for(let i=0;i<10;i++)l[i%7].push([s*rnd(.94,2.52),0,rnd(-1.6,.68),rnd(0,TAU),rnd(.47,1.05)]);
 l.forEach((v,i)=>instances(p,herbs[i],v,true))
}
function gemstones(b,x,y,z,h,c){
 for(let j=0;j<6;j++){
  let a=j*2.4,k=j===0?h:h*rnd(.19,.62),t=j===0?.12:.49,u=k*cos(a)*t,v=k*sin(a)*t,w=.154*k;
  b.lathe(x+u*.44,y-.16,z+v*.44,[[0,w,.41],[.24*k,w*1.32,.8,w*1.32,u*.3,v*.3],[k*.82,w,1.05,w,u,v],[k,.005,1.65,.005,u*1.14,v*1.14]],j%3===1?0x9781ff:c,5,7,.13,a)
 }
}
function spire(b,x,y,z,w,h){
 b.pillar(x,y,z,w,h*.24,ink);b.pillar(x,y+h*.175,z,w*1.04,h*.056,brass);
 b.lathe(x,y+h*.22,z,[[0,w*.91,.72],[h*.07,w],[h*.59,w*.6],[h*.69,w*.36]],ivory,8,2);
 b.pillar(x,y+h*.85,z,w*.54,h*.045,copper); b.pillar(x,y+h*.88,z,w*.37,h*.09,skyLED,8,3);
 b.lathe(x,y+h*.935,z,[[0,w*.52],[h*.21,.017]],brass,8,2);
}
function solar(b,x,y,z,r,detail=true){
 b.hoop(x,y,z,r,.082*r,ivory,2,'xy',0,TAU,detail?56:28,1.65);
 b.hoop(x,y,z,r*.873,.019*r,skyLED,3);
 b.hoop(x,y,z,r*1.071,.024*r,brass);
 for(let j=0;j<8;j++){
  let a=j*PI*.25;
  b.hoop(x,y,z,r*1.02,.108*r,j%2?copper:lagoon,2,'xy',a-.081,a+.081,4,1.37);
  if(detail)b.hoop(x,y,z,r*1.02,.114*r,brass,2,'xy',a-.023,a+.023,2,1.41)
 }
}
function cascade(p,x,y,z,w,h,ang=0,mist=true){
 let g=new T.PlaneGeometry(w,h,16,14),a=g.attributes.position;
 for(let i=0;i<a.count;i++){let u=a.getX(i)/w,v=.5-a.getY(i)/h;a.setXYZ(i,a.getX(i)*(1+.22*v),a.getY(i)-h*.5,-u*u*w*.61+min(1,sqrt(max(0,v))*2.71)*.81+v*.88)}
 g.computeBoundingSphere();let o=mesh(g,fallMat,p);o.position.set(x,y+.072,z);o.rotation.y=ang;
 if(mist)for(let j=0;j<5;j++)glow(p,x+rnd(-w*.5,w*.5),y-h*rnd(.58,.93),z+1,w*rnd(1.37,2.63),0xbfffff,.45,T.NormalBlending)
}
function pool(p,x,y,z,w,d){
 let o=mesh(new T.CircleGeometry(1,42).rotateX(-PI/2),riverMat,p);o.position.set(x,y+.044,z);o.scale.set(w,1,d);return o
}
function bluff(b,x,y,z,r,depth,far=false,top=0x71bf3b){
 let n=far?16:32,rock=pick([0x83624f,0x655563,0x966851,0x71646b]),d=depth;
 b.lathe(x,y,z,[[-d,r*.136,.52],[-d*.81,r*.46,.68],[-d*.34,r*.83,.74],[-.56,r*.953,.58],[-.1,r*.97,.46]],rock,n,0,.091);
 for(let i=0;i<(far?12:19);i++){
  let a=i*2.4,k=r*rnd(.093,.263),h=d*rnd(.43,1.064),u=x+.814*r*cos(a),v=z+.814*r*sin(a);
  b.lathe(u,y-.31,v,[[-h,k*.21,.52,k*.21,-r*.15*cos(a),-r*.15*sin(a)],[-h*.6,k*.94,.74],[-h*.18,k,1.13],[-.23,k*.97,.61],[0,k*.73,.5]],rock,far?5:7,0,.23,a);
  if(i%3===0&&top===0x71bf3b)b.egg(u,y-.36,v,k*1.27,rnd(.27,.57),k*1.12,0x29913f,7,0,.18)
 }
 b.lathe(x,y,z,[[-.6,r*.974,.51],[-.36,r*1.014,.86],[-.122,r*1.013,1],[-.03,r*.997,1.02],[0,r*.975,1],[0,.87*r,.96],[0,.41*r,1.06],[0,r*.17,1]],top,n,top===0x71bf3b?4:top===0xffdc91?6:5,far?.062:0)
}
function runway(b,x,y,z,r,spring=false){
 b.lathe(x,y,z,[[-1.12,r*.37,.56],[-.68,r*.84,.88],[-.49,r,.95],[-.16,r],[0,r*.94]],lagoon,24,2);
 b.pillar(x,y-.41,z,r*1.013,.11,spring?0xff822c:skyLED,24,3,1);
 b.pillar(x,y-.18,z,r,.184,spring?brass:ivory,32,2,.97);
 b.hoop(x,y+.014,z,r*.82,.046,spring?copper:brass,2,'xz');
 b.hoop(x,y+.024,z,r*.68,.032,spring?0xffed57:jade,3,'xz');
 for(let i=0;i<8;i++)b.block(x+cos(i*PI/4)*r*.907,y+.025,z+sin(i*PI/4)*r*.907,.23,.047,.46,ink,2,-i*PI/4)
}
function tropic(p,r,first=false){
 let b=new Batch();bluff(b,0,0,0,r,r*1.14);
 for(let s of [-1,1]){
  let x=s*r*.676,z=first?-.46*r:r*rnd(-.38,.36);
  palm(b,x,0,z,rnd(4.05,5.75),s<0?3.5:-.71);
  for(let j=0;j<8;j++){
   let w=rnd(.17,.74);
   b.egg(x+rnd(-.94,.97),w*.184,z+rnd(-1,1),w,w*.74,w*.91,pick([0x8c8173,0xba9575,0x607a55,0x706269]),8,0,.16)
  }
 }
 b.build(p);plant(p,r,first)
}
