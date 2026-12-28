const cityBlocks=[],foliage=[],buildings=[],lots=new Map(),chunks=[],traffic=[],birds=[],signs=[];
const spawn=V(0,142,24),summit=V(210,282,-294);
function addBuilding(x,z,w,d,y,h,b=0){
 const o={x,z,w:w*.5,d:d*.5,y,h,b};
 buildings.push(o);
 for(let i=Math.floor((x-w/2)/84);i<=Math.floor((x+w/2)/84);i++)
 for(let j=Math.floor((z-d/2)/84);j<=Math.floor((z+d/2)/84);j++){
  let k=i*100+j;if(!lots.has(k))lots.set(k,[]);lots.get(k).push(o)
 }
 return o
}
function near(p,r,fn){
 for(let i=Math.floor((p.x-r)/84);i<=Math.floor((p.x+r)/84);i++)
 for(let j=Math.floor((p.z-r)/84);j<=Math.floor((p.z+r)/84);j++){
  let l=lots.get(i*100+j);if(l)for(let b of l)fn(b)
 }
}
function contains(b,p,m=0){
 let dx=Math.abs(p.x-b.x)-b.w,dz=Math.abs(p.z-b.z)-b.d;
 return dx<m&&dz<m&&dx+dz<1.414*m-b.b
}
// Horizontal sections of a tank lid are scaled copies of its octagonal rim.
function lidHeight(b,p,radius=0){
 const x=Math.abs(p.x-b.x),z=Math.abs(p.z-b.z);
 const scale=Math.max((x-radius)/b.w,(z-radius)/b.d,(x+z-Math.SQRT2*radius)/(b.w+b.d-b.b));
 return b.y+(b.h-b.y)*clamp((1-scale)/(1-b.tip),0,1)
}
// Convex slab intersection including chamfered corners. Used by camera and thread.
function hit(from,dir,length,pad=0){
 let best=length,obj;
 near(from,length+2,b=>{
  let x=from.x-b.x,z=from.z-b.z;
  if(Math.abs(x)>b.w+best+pad||Math.abs(z)>b.d+best+pad)return;
  let lo=0,hi=best;
  function cut(d,t,a){
   if(Math.abs(t)<.00001)return Math.abs(d)<=a;
   let l=(-a-d)/t,h=(a-d)/t;lo=Math.max(lo,Math.min(l,h));hi=Math.min(hi,Math.max(l,h));return lo<=hi
  }
  if(!cut(x,dir.x,b.w+pad)||!cut(z,dir.z,b.d+pad))return;
  if(b.slope){
   if(!cut(from.y-b.mid-b.slope*x+.73,dir.y-b.slope*dir.x,.73+pad))return
  }else if(!cut(from.y-(b.h+b.y)/2,dir.y,(b.h-b.y)/2+pad))return;
  let width=b.w+b.d-b.b+1.414*pad;
  if(b.b&&(!cut(x+z,dir.x+dir.z,width)||!cut(x-z,dir.x-dir.z,width)))return;
  if(b.tip){
   // Intersect all sloped faces as well as the flat cap and bottom.
   const rate=(1-b.tip)/(b.h-b.y);
   function taper(value,velocity,width,margin){
    const room=width*(1-rate*(from.y-b.y))+margin;
    for(const side of [-1,1]){
     const speed=velocity*side+width*rate*dir.y,remaining=room-value*side;
     if(Math.abs(speed)<1e-7){if(remaining<0)return false}
     else if(speed>0)hi=Math.min(hi,remaining/speed);
     else lo=Math.max(lo,remaining/speed);
    }
    return hi>=lo
   }
   if(!taper(x,dir.x,b.w,pad)||!taper(z,dir.z,b.d,pad)||
      !taper(x+z,dir.x+dir.z,width-1.414*pad,1.414*pad)||
      !taper(x-z,dir.x-dir.z,width-1.414*pad,1.414*pad))return
  }
  if(lo<best&&hi>0){best=lo;obj=b}
 });
 return obj?{dist:best,obj,at:from.clone().addScaledVector(dir,best)}:null
}

class Batch{
 constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.k=[];this.i=[]}
 quad(a,b,c,d,col,mode=0,w=1,h=1,o=0){
  let normal=b.clone().sub(a).cross(d.clone().sub(a)).normalize(),i=this.k.length;
  for(let p of [a,b,c,d]){this.p.push(p.x,p.y,p.z);this.n.push(normal.x*127,normal.y*127,normal.z*127);this.c.push(col>>16,(col>>8)&255,col&255);this.k.push(mode)}
  this.u.push(o,o,w+o,o,w+o,h+o,o,h+o);this.i.push(i,i+1,i+2,i,i+2,i+3)
 }
 slab(x,y,z,w,h,d,col,mode=0,ch=0,roof=0x85827c,ratio=1){
  let a=w/2,l=d/2,b=Math.min(ch,a*.96,l*.96);
  let profile=b?[[a-b,l],[a,l-b],[a,-l+b],[a-b,-l],[-a+b,-l],[-a,-l+b],[-a,l-b],[-a+b,l]]:[[a,l],[a,-l],[-a,-l],[-a,l]];
  let top=profile.map(([u,v])=>V(x+u*ratio,y+h,z+v*ratio)),base=profile.map(([u,v])=>V(x+u,y,z+v));
  for(let i=0;i<profile.length;i++){
   let j=(i+1)%profile.length;
   this.quad(base[i],base[j],top[j],top[i],col,mode,Math.max(1,Math.round(base[i].distanceTo(base[j])/(mode==3||mode==19?3.05:3.52))),Math.max(1,Math.round(h/3.45)),Math.floor(x+z+i*17))
  }
  if(b){for(let i=0;i<8;i+=2)this.quad(top[i],top[i+1],top[(i+2)%8],V(x,y+h,z),roof,mode===23?23:5)}
  else this.quad(...top,mode===0||mode===6?col:roof,(mode>0&&mode<5)||mode>=17?5:mode)
 }
 beam(a,b,w,c,mode=0){
  let d=b.clone().sub(a).normalize(),u=d.clone().cross(Math.abs(d.y)>.9?V(0,0,1):V(0,1,0)).normalize().multiplyScalar(w/2),v=d.clone().cross(u);
  for(let k=0;k<4;k++){
   let l=u.clone().add(v),r=u.clone().sub(v);
   this.quad(a.clone().add(r),a.clone().add(l),b.clone().add(l),b.clone().add(r),c,mode);
   [u,v]=[v,u.negate()]
  }
 }
 finish(detail=false,x=0,z=0){
  if(!this.p.length)return;
  let g=new T.BufferGeometry();
  // Detail coordinates are local centimetres. Physics stays in world metres.
  if(detail){
   const local=new Int16Array(this.p.length);
   for(let i=0;i<local.length;i+=3){
    local[i]=Math.round((this.p[i]-x)*96);
    local[i+1]=Math.round((this.p[i+1]-325)*96);
    local[i+2]=Math.round((this.p[i+2]-z)*96)
   }
   g.setAttribute('position',new T.BufferAttribute(local,3))
  }else g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
  g.setAttribute('normal',new T.Int8BufferAttribute(this.n,3,true));
  g.setAttribute('paint',new T.Uint8BufferAttribute(this.c,3,true));
  g.setAttribute('uv',new T.Int16BufferAttribute(this.u,2));
  g.setAttribute('mode',new T.Uint8BufferAttribute(this.k,1));
  g.setIndex(this.i);g.computeBoundingSphere();
  let m=new T.Mesh(g,cityMat);
  if(detail){m.scale.setScalar(1/96);m.position.set(x,325,z)}
  scene.add(m);if(!detail){m.layers.enable(1);if(x||z)cityBlocks.push({m,x,z})}else chunks.push({m,x,z});return m
 }
}
// Keep the generator for playable lots independent of all decoration.
function detailSeed(x,z){
 let n=Math.sin(789.713*x+56.231*z)*16543.629;
 return n-Math.floor(n)
}
const stone=[0xae6f55,0x985942,0xd3a782,0xdaa880,0x835546,0xae8674,0xb58a71],
 glass=[0x697074,0x9ea5a4,0xbbb5a7,0x696e73,0xabb7b5,0x535f68,0xb5a798],
 neon=[0xffac45,0x34edff,0xff558d,0xc189ff,0xffec96];
let B,F;
function tree(x,y,z){
 F.slab(x,y,z,.26,4.4,.26,0x544539);
 foliage.push([x,y,z]);for(let i=0;i<9;i++)rnd();
}
function sign(x,y,z,w){
 const can=document.createElement('canvas');can.width=512;can.height=224;
 let c=can.getContext('2d'),accent=pick(['#ff5187','#84ffeb','#ffe860']);
 c.fillStyle='#252041';c.fillRect(0,0,512,224);c.strokeStyle=accent;c.lineWidth=9;c.strokeRect(6,6,500,212);
 for(let i=0;i<50;i++){c.fillStyle=accent+'40';c.fillRect(i*12,155-rnd()*60,8,83)}
 c.textAlign='center';c.font='italic 900 96px sans-serif';c.fillStyle=accent;c.fillText(pick(['KITE','NOVA','SKY 77','DISCO','ZIPP','LUMO']),256,139,446);
 c.font='bold 21px sans-serif';c.fillStyle='white';c.fillText('★    C I T Y    L I G H T S    ★',256,187);
 let tex=new T.CanvasTexture(can);tex.colorSpace=T.SRGBColorSpace;
 let m=new T.Mesh(new T.PlaneGeometry(w,w*.4375),new T.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);scene.add(m);m.userData.ad=true;signs.push(m)
}
// Tapered ribs and illuminated mullions sit against the existing stepped crown.
// The same lot always gets the same profile, without advancing the course RNG.
function swingTowerRibs(x,z,w,d,y,h,cut,tint){
 const count=3+Math.floor(detailSeed(z+12,x)*4);
 for(const side of [-1,1])for(const axis of [0,1]){
  const half=(axis?d:w)*.5-cut;
  const point=(along,rise,out)=>axis?V(x+side*(w*.5+out),y+rise,z+along):V(x+along,y+rise,z+side*(d*.5+out));
  for(let i=0;i<=count;i++){
   const off=half*(2*i/count-1);
   const shift=off*(.83+.14*detailSeed(z,x));
   F.beam(point(off,0,.12),point(shift,h,.12),.29,0x939fa8,15);
   if(i===0||i===count||i*2===count)
    F.beam(point(off,.09,.29),point(shift,h-.1,.29),.105,tint,14)
  }
  F.beam(point(-half,h*.86,.07),point(half,h*.86,.07),.19,0x404963,15)
 }
}
// A distant shoreline closes the horizon beyond the playable islands.
function skylineBanks(){
 for(const side of [-1,1]){
  const batch=new Batch();
  batch.slab(0,-4,side*1480,5420,7,410,0x566a7c);
  for(let i=-49;i<=49;i++){
   const r=detailSeed(i,side+9),x=i*54,z=side*(1360+245*r);
   const w=30+22*r, h=32+Math.pow(detailSeed(i,side*27),2)*195+104*Math.pow(Math.sin(i*.27+.9),6);
   const tint=r>.5?0x476483:0x70849b;
   batch.slab(x,2,z,w,h-4,49,tint,3);
   batch.slab(x,2,side*(1316+r*27),54.1,10+detailSeed(i,side)*37,70,0x677a89,2);
   if(h>119){
    batch.slab(x,h-2,z,w*.76,h*.09,36,tint,4);
    if(r>.57)batch.slab(x,h*1.09-2,z,2,h*.2,2,0x61748d)
   }
  }
  const bank=batch.finish();bank.layers.disable(1);bank.renderOrder=3
 }
}
function tower(x,z,w,d,H,style){
 const older=style<3,tint=pick(older?stone:glass),edge=pick([0x474543,0x696660,0x889399,0xbca897]),light=pick(neon),
 tiers=H>130?3:H>66&&rnd()>.42?2:1;
 const r=detailSeed(x,z),facade=style===1?(r<.61?1:17):style===2?(r<.42?2:r<.81?18:20):style===3?(r<.36?3:r<.67?19:18):r<.63?4:20;
 const col=[2,4,18,20].includes(facade)?[0xc4b49e,0xd0c3b0,0xafa08b,0x98989a,0xd5cdbd,0xb7b5af][Math.floor(detailSeed(z,x+4)*6)]:tint;
 let y=0,b=older?.45:Math.min(w,d)*pick([.05,.12,.19,.28]);
 for(let i=0;i<tiers;i++){
  let top=i===tiers-1?H:H*(i?.89:.72);
  B.slab(x,y,z,w,top-y,d,col,facade,b);
  if(top-y>13){
   const h=top-y-1,glass=facade===3||facade===19;
   const uprights=facade===4||facade===20||r<.37;
   for(const side of [-1,1]){
    if(uprights){
     // Shallow pilasters follow the actual window spacing even on stepped storeys.
     for(const axis of [0,1]){
      const len=(axis?d:w)-2*b, bays=Math.max(1,Math.round(len/(glass?3.05:3.52)));
      for(let j=0;j<=bays;j+=glass?3:2){
       const off=(j/bays-.5)*len;
       F.slab(x+(axis?side*w/2:off),y,z+(axis?off:side*d/2),axis?.31:.44,h,axis?.44:.31,glass?0x798188:col,15)
      }
     }
    }
   }
   if(!glass&&r>.52&&facade!==4&&top-y>21){
    for(let side of [-1,1]){
     let half=(w-2*b)*.5;
     const count=Math.max(2,Math.round(half/3.52));
     for(let q=0;q<=count;q++){
      let offset=(2*q/count-1)*half;
      F.slab(x+offset,y,z+side*d*.5,.34,h,.36,col,15)
     }
    }
   }
   if(glass&&r>.44){
    const floorH=(top-y)/Math.max(1,Math.round((top-y)/3.45));
    for(let n=4;n*floorH<h;n+=4)F.slab(x,y+n*floorH-.16,z,w+.33,.28,d+.33,0x697077,15,b)
   }
  }
  addBuilding(x,z,w,d,y,top,b).paint=col;
  B.slab(x,top-.87,z,w+.48,.87,d+.48,edge,0,b,0x79746e);
  if(!older||rnd()>.76)B.slab(x,top-1.42,z,w+.23,.27,d+.23,light,14,b);
  if(top-y>7){
   // Model the cap and recessed mechanical floor separately from the glass.
   B.slab(x,top-.24,z,w+.76,.19,d+.76,0xbcb8af,15,b);
   // Continuous raised edge with a visible inner reveal, including the chamfers.
   const a=w/2,l=d/2,u=Math.min(b,a*.96,l*.96);
   const p=[[a-u,l],[a,l-u],[a,-l+u],[a-u,-l],[-a+u,-l],[-a,-l+u],[-a,l-u],[-a+u,l]];
   const at=(j,t,k)=>V(x+p[j][0]*k,top+t,z+p[j][1]*k);
   for(let j=0;j<8;j++){
    const next=(j+1)%8,k=1-.54/Math.min(w,d);
    F.quad(at(j,0,1),at(next,0,1),at(next,.26,1),at(j,.26,1),edge);
    F.quad(at(next,0,k),at(j,0,k),at(j,.26,k),at(next,.26,k),0x6a6561);
    F.quad(at(j,.26,1),at(next,.26,1),at(next,.26,k),at(j,.26,k),0xb7b6ac,15);
   }
   B.slab(x,top-1.1,z,w+.34,.23,d+.34,0x474643,0,b);
  }
  if(!older&&top-y>25&&r>.24){
   // Slim fins overlap the joints on the outside of glass bays.
   for(const side of [-1,1]){
    const len=(w-2*b)*.5;
    for(const dir of [-1,1]){
     const X=x+dir*len;
     F.slab(X,y,z+side*(d*.5+.15),.62,top-y,.37,0x657484,15);
     F.slab(X,y+.38,z+side*(d*.5+.37),.14,top-y-.93,.12,light,14)
    }
   }
  }
  if(i===0&&older){
   for(let q=6;q<top-2;q+=(top-y)/Math.max(1,Math.round((top-y)/3.45))*4)F.slab(x,q,z,w+.4,.26,d+.4,edge,0,b);
   let X=x+w*.19,Z=z+d*.5+.67;
   for(let f=4;f<Math.min(top-3,32);f+=3.45){
    F.slab(X,f,Z,4.1,.19,1.5,0x3e3936);F.slab(X,f+.97,Z+.69,4.1,.085,.085,0x373738);
    for(let n=-2;n<=2;n++)F.slab(X+n,f,Z+.68,.065,1,.065,0x373738);
    F.beam(V(X-1.8,f,Z),V(X+1.8,f+3.45,Z),.29,0x423e39)
   }
  }
  if(style===4||H===282)for(let s of [-1,1])for(let r of [-1,1])B.slab(x+s*(w/2-b*.5),y,z+r*(d/2-b*.5),.63,top-y,.63,col,15);
  y=top;if(i<tiers-1){w*=.79;d*=.79;b*=.79}
 }
 let tank=false;
 if(H>139){
  let height=8+rnd()*11;
  for(let n=0;n<3;n++){
   const k=[.69,.55,.44][n],y=H+n*height/3;
   B.slab(x,y,z,w*k,height/3,d*k,col,4,b*k);
   swingTowerRibs(x,z,w*k,d*k,y,height/3,b*k,light);
   B.slab(x,y+height/3-.31,z,w*k+.09,.23,d*k+.09,light,14,b*k);
   addBuilding(x,z,w*k,d*k,y,y+height/3,b*k)
  }
  const mastX=x+w*.138;
  B.slab(mastX,H+height,z,.34,height,.34,edge,15);
  B.slab(mastX,H+height*2,z,.38,.48,.38,0xff4257,6);

 }else if(rnd()>.58){
  tank=true;
  let X=x-3,Z=z-2;
  for(let s of [-1,1]){
   F.beam(V(X-2,H+.2,Z+2*s),V(X+2,H+3,Z+2*s),.17,0x413a37);
   F.beam(V(X+2,H+.2,Z+2*s),V(X-2,H+3,Z+2*s),.17,0x413a37);
   F.beam(V(X+2*s,H+.2,Z-2),V(X+2*s,H+3,Z+2),.17,0x413a37)
  }
  B.slab(X,H+2.85,Z,6.45,.21,6.45,0x49443e,0,1.9);
  for(let u of [-2,2])for(let v of [-2,2])B.slab(X+u,H,Z+v,.38,4,.38,0x353048);
  const barrel=addBuilding(X,Z,6,6,H+3,H+9,1.78);B.slab(X,H+3,Z,6,6,6,r>.45?0x97644c:0x73584a,12,1.78);
  const lid=addBuilding(X,Z,6.8,6.8,H+9,H+11,2);
  lid.tip=.05;barrel.cover=lid;
  B.slab(X,lid.y,Z,2*lid.w,lid.h-lid.y,2*lid.d,0x434844,0,lid.b,0x574d42,lid.tip);
  for(let j of [3.24,4.1,5.3,6.6,7.9,8.8])F.slab(X,H+j,Z,6.14,.104,6.14,0x393733,0,1.78)
 }else if(rnd()>.75)for(let j=0;j<3;j++)tree(x-w*.3,H,z-4+j*4);
 const count=1+Math.floor(detailSeed(z+1,x)*3);
 const ventX=x+w*(tank?.245:r>.51?.23:-.23);
 if(H<=139){
 for(let k=0;k<count;k++){
  let X=ventX,Z=z+(k-(count-1)*.5)*3.3;
  F.slab(X,H,Z,3.35,.20,2.81,0x403e39);
  B.slab(X,H+.2,Z,3,.82,2.47,0x858686,11);
  F.slab(X,H+1,Z,3.12,.09,2.57,0xbcb9b3,11)
 }
 if(d>22||w>21){
  const ductZ=z+Math.min(d*.34,6.3);
  F.slab(ventX,H+.08,(z+ductZ)*.5,.76,.53,ductZ-z,0xa9a9a2,15);
  F.slab(x,H+.08,ductZ,2*Math.abs(ventX-x)+.76,.53,.73,0xaaa79d,15);
  F.slab(x,H,ductZ,2.1,1.15,1.17,0x64645f,11);
 }
 if(!tank && w>17 && r<.75){
  const sx=x-(ventX-x),sz=z-d*.14;
  F.slab(sx,H,sz,w*.245,.54,d*.28,0x4d5250);
  for(let j=0;j<4;j++)F.slab(sx,H+.53,sz+(j-1.5)*d*.067,w*.228,.056,d*.059,0x79919c,15)
 }
 }
 if(rnd()<.042)sign(x,Math.min(H*.61,26),z+d/2+.24,Math.min(18,w*.69))
}
async function build(){
 B=new Batch();B.quad(V(-6800,-2,6800),V(6800,-2,6800),V(6800,-2,-6800),V(-6800,-2,-6800),0x295a6c,7);
 B.quad(V(-680,0,848),V(680,0,848),V(680,0,-848),V(-680,0,-848),0x585651,8);const ground=B.finish();ground.layers.disable(1);ground.renderOrder=4;
 // The permanent skyline is submitted in groups of four blocks. Near details
 // retain single-block culling, including the independent street-level layer.
 const pairs=new Map();
 for(let i=-8;i<8;i++)for(let j=-10;j<10;j++){
  if(j===-10&&i%4===0)await new Promise(r=>setTimeout(r,0));
  const x=i*84+42,z=j*84+42,key=Math.floor(j/2);
  if(i%2===0&&j%2===0)pairs.set(key,new Batch());
  B=pairs.get(key);F=new Batch();
  let park=(i===-3&&Math.abs(j)<3)||rnd()<.045;
  if((x===210&&z===-294)||(Math.abs(x)===42&&Math.abs(z)<200))park=false;
  B.slab(x,0,z,68,.16,68,park?0x828944:0xb1aba3,park?10:9);
  if(park){parks.push([x,z]);
   for(let k=0;k<35;k++)tree(x+rnd()*56-28,.2,z+rnd()*56-28);
   F.slab(x,.17,z,5,.05,68,0xeba871);F.slab(x,.17,z,68,.05,5,0xefa878)
  }else if(x===210&&z===-294)tower(x,z,54,54,282,4);
  else{
   let center=Math.exp(-(x*x+z*z)/260000),big=rnd()<.12;
   let cols=big?1:2,rows=big||rnd()<.37?1:2;
   for(let a=0;a<cols;a++)for(let b=0;b<rows;b++){
    let X=x+(a-(cols-1)/2)*32,Z=z+(b-(rows-1)/2)*32;
    let h=Math.round(17+rnd()*25+(big?.85:rnd()**2)*center*154+rnd()*13);
    if(Math.abs(X)<84&&z===-42)h=X<0?187:75;
    if(Math.abs(X)<84&&z===42)h=60;
    if(z===-126&&Math.abs(X)<84)h=X>0?127:95;
    tower(X,Z,64/cols-3-rnd()*3,64/rows-3-rnd()*3,h,h<61?pick([1,1,2,3]):pick([2,3,3,4]))
   }
  }
  streetFurniture(x,z);
  if(i%2!==0&&j%2!==0){B.finish(false,x-42,z-42);pairs.delete(key)}
  F.finish(true,x,z)
 }
 B=new Batch();B.slab(0,0,28,12,142,13,0xbab5a8,4,2.6);addBuilding(0,28,12,13,0,142,2.6);
 for(let y of [122,133,138,141.6])B.slab(0,y,28,12.4,.4,13.4,0x84bccc,14,2.7);
 for(let n=0;n<3;n++)B.slab(0,142+n*.015,28,11-n, .013,12-n,n===1?0xffba39:0x5a5d60,n===1?6:n===2?23:0,2,0x566779);
 // Inset perimeter lamps sit below the pad markings and the foot shadow.
 for(const side of [-1,1])for(let n=0;n<6;n++){
  const X=side*(.6+n*.45);
  B.slab(X,142.02,21.82,.38,.032,.12,n===5?0xffaf3f:0x61edff,6)
 }
 B.finish();skylineBanks();
 const saved=seed;
 for(const bridge of bridges)suspension(bridge);
 await districts();seed=saved;distantBlocks();
 U.blocks.value=districtMap();streetLife();makeTraffic()
}
function makeTraffic(){
 const dummy=new T.Object3D();
 const advance=actors();
 cableLights();
 const flock=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0x211c36}),120);scene.add(flock);flock.frustumCulled=false;
 for(let i=0;i<60;i++)birds.push(V((i%3-1)*1260+rnd()*580-290,58+rnd()*146,rnd()*880-440));
 return animateCity=(dt,p)=>{
  {
   let distance=[940,1270,1800,2300][settings.quality]+Math.min(1900,p.y*3);
   const full=[285,380,550,800][settings.quality]+p.y*.4;
   for(let l of cityBlocks){
    const d=(p.x-l.x)**2+(p.z-l.z)**2;
    const visible=d<distance*distance||l.high;
    l.m.visible=!!(visible&&(!l.far||d<full*full));
    if(l.far)l.far.visible=!!visible&&!l.m.visible
   }
  }
  const radius=[118,165,240,345][settings.quality];
  for(let l of chunks){
   const cutoff=l.span?365:l.storefront?Math.max(92,radius*.73):radius+(l.trees?94:0);
   const d=(p.x+h.v.x*.34-l.x)**2+(p.z+h.v.z*.34-l.z)**2+(l.storefront?p.y*p.y:0);
   l.m.visible=d<cutoff*cutoff;
   if(l.m.visible)l.resident=true;
   else if(l.resident&&!l.trees&&d>(cutoff+180)**2){
    // Retain CPU geometry so revisiting a block only requires a GPU upload.
    l.m.geometry.dispose();l.resident=false
   }
  }
  for(let m of signs)m.visible=m.position.distanceToSquared(p)<110000;
  dummy.rotation.set(0,0,0);
  for(const m of signs)if(m.userData.ad)m.material.color.setScalar(.85+.15*Math.sin(time*2+m.position.x));
  advance(p,camera);
  birds.forEach((a,i)=>{
   for(let j=0;j<2;j++){let s=j*2-1;
    dummy.rotation.z=s*Math.sin(time*8+i)*.56;dummy.scale.set(.73,.055,.23);
    dummy.position.set(a.x+Math.sin(time*.25+i)*36+s*.34,a.y+Math.cos(i+time)*2,a.z+Math.cos(time*.25+i)*36);
    dummy.updateMatrix();flock.setMatrixAt(i*2+j,dummy.matrix)}
  });flock.instanceMatrix.needsUpdate=true
 }
}
let animateCity;
// Repeated street furniture, independent of the landmark random sequence.
function streetLife(){
 plantTrees();
 // A set of nearby shop windows, lit canopies and projecting blade signs.
 for(let i=-23;i<23;i++)for(let j=-10;j<10;j++){
  const x=i*84+42,z=j*84+42,L=new Batch();
  for(let b of lots.get(i*100+j)||[]){
   if(b.deck||b.y!==0||b.x===0||Math.abs(x-b.x)>35||Math.abs(z-b.z)>35)continue;
   let width=(b.d-b.b)*1.44,side=Math.sign(b.x-x)||1,X=b.x+side*b.w;
   let color=pick([0x923c32,0x255e54,0x946636,0x3e5364]);
   L.slab(X,0,b.z,.19,4.59,width,0x26243d);
   for(let q=0;q<5;q++){
    let Z=b.z+(q-2)*width*.20;
    L.slab(X+side*.12,.37,Z,.14,3.54,width*.188,0x344653,3);
    L.slab(X+side*.65,3.76,Z,1.67,.33,width*.2,color,13);
    L.slab(X+side*.59,3.59,Z,1,.065,width*.17,0xffd692,14)
   }
   L.slab(X+side*.3,4.54,b.z,.56,.25,width+.3,color,14);
   L.slab(X+side*.73,5.6,b.z+width*.37,1.5,2.23,.27,color,14)
  }
  if(L.finish(true,x,z))chunks[chunks.length-1].storefront=true
 }
}

function streetFurniture(x,z){
  for(let s of [-1,1]){
   let X=x+s*32;
   for(let k of [-28,0,28]){
    F.slab(X,.14,z+k,.145,6,.145,0x272d47);F.slab(X+s,6,z+k,2.25,.17,.28,0x353249);F.slab(X+s*2,5.87,z+k,.8,.18,.43,0xffe399,6)
   }
   // Signals face the two roads, with a housing and post at each corner.
   for(const end of [-1,1]){
    const Z=z+end*32;
    F.slab(X,.14,Z,.16,4.83,.16,0x343338);
    F.slab(X,3.44,Z,.59,1.54,.59,0x262528);
    for(const axis of [0,1]){
     const dir=axis?end:s,a=axis?0:dir*.30,b=axis?dir*.30:0;
     F.quad(V(X+a-.255*dir*axis,3.5,Z+b+.255*dir*(1-axis)),
            V(X+a+.255*dir*axis,3.5,Z+b-.255*dir*(1-axis)),
            V(X+a+.255*dir*axis,4.91,Z+b-.255*dir*(1-axis)),
            V(X+a-.255*dir*axis,4.91,Z+b+.255*dir*(1-axis)),0x252326,16)
    }
   }
   if(rnd()<.52)tree(X,.16,z+15);
   const other=x+s*33.3;
   F.slab(other,0,z,.21,.205,67.9,0xaaa79c);
   F.slab(x,0,z+s*33.3,67.9,.205,.21,0xaaa79c);
   // Planted strips and street furniture follow the block, not the shopping frontage.
   for(let v of [-20,14]){
    let Z=z+s*31.7;
    F.slab(x+v,.16,Z,2.4,.21,1.48,0x57524b);
    F.slab(x+v,.37,Z,2.22,.04,1.27,0x49392d);
    foliage.push([x+v,.36,Z]);
    F.slab(x+v,.37,Z,.32,4,.32,0x5a4a39)
   }
   F.slab(X,.16,z-12,1.83,.41,1.36,0x5a5352);
   foliage.push([X,.55,z-12]);
   F.slab(X,.55,z-12,.3,4,.3,0x64503b);
   F.slab(X,.16,z+5,.67,1.01,.67,0x485551,0,.14);
   F.slab(X,1.17,z+5,.75,.115,.75,0x303636);
   F.slab(X,.53,z-23,.68,.12,2.34,0x936745);
   for(let n of [-1,1])F.slab(X,.16,z-23+n*.91,.59,.37,.11,0x4d4a47)
  }
}

// Build one inexpensive silhouette per lot for the horizon. Keep the same facade
// atlas and the full height of the roof. Full geometry is retained for shadows.
function distantBlocks(){
 for(const block of cityBlocks){
  const {x,z,m}=block;
  if(block.high)continue;
  const radius=Math.abs(x)<800?84:42;
  const proxy=new Batch(),seen=new Set();
  near({x,z},radius,b=>{
   if(seen.has(b)||b.deck||b.y!==0||Math.abs(x-b.x)>=radius||Math.abs(z-b.z)>=radius||b.x===0)return;
   seen.add(b);
   proxy.slab(b.x,0,b.z,b.w*2,b.h,b.d*2,b.paint||0x948b83,b.h>66?3:1,b.b)
  });
  if(!proxy.p.length)continue;
  block.far=proxy.finish();
  block.far.layers.disable(1);block.far.visible=false;
  block.far.renderOrder=2;
  block.far.frustumCulled=m.frustumCulled
 }
}
