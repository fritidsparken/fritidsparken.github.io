// Coordinates in metres. Roads run on the 84 m grid. Shores include the outside lanes.
const islands=[
 {name:'City',lo:-680,hi:680,n:-848,s:848},
 {name:'Downtown Heights',lo:1084,hi:1940,n:-848,s:848},
 {name:'Brookhaven',lo:-1940,hi:-1084,n:-848,s:848}
];
const bulbs=[],parks=[],bridges=[1,-1].map(side=>({side,z:side*252,start:672,end:1092,half:13,nodes:[]}));
const islandAt=(x,z)=>islands.find(a=>x>=a.lo&&x<=a.hi&&z>=a.n&&z<=a.s);
const bridgeAt=(x,z,pad=0)=>bridges.find(b=>Math.abs(z-b.z)<b.half+pad&&x*b.side>=b.start-pad&&x*b.side<=b.end+pad);
function grade(b,x){return clamp(Math.min(x*b.side-b.start-8,b.end-x*b.side-8)/84,0,1)*17}
function rescue(){
 const {p}=h;
 let best=Infinity,spot;
 function consider(x,y,z){
  const d=(p.x-x)**2+(p.z-z)**2;
  if(d<best){best=d;spot=V(x,y,z)}
 }
 for(const a of islands){
  const x=clamp(p.x,a.lo+6,a.hi-6),z=clamp(p.z,a.n+6,a.s-6);
  consider(x,0,z)
 }
 for(const b of bridges){
  const x=clamp(p.x*b.side,b.start,b.end)*b.side;
  consider(x,grade(b,x),b.z)
 }
 if(session.type==='mission'&&[7,10].includes(session.i)){restart('Försök igen från startpunkten');return}
 p.copy(spot);h.v.set(0,0,0);h.rope=h.wall=null;h.ground=true;h.dive=h.sit=false;h.spin=h.hang=0;
 session.air=session.swings=0;session.crossing=false;session.tricks.clear();
 camFocus.copy(p).y+=1.24;notice('Tillbaka på fast mark')
}
function solid(x,y,z,w,height,d,color,material=0,cut=0){
 B.slab(x,y,z,w,height,d,color,material,cut);
 const b=addBuilding(x,z,w,d,y,y+height,cut);b.paint=color;
 if(y>0)B.quad(V(x+w/2,y,z+d/2),V(x-w/2,y,z+d/2),V(x-w/2,y,z-d/2),V(x+w/2,y,z-d/2),0x565960);
 return b
}
function placard(x,y,z,w,angle,title,line,tone='#13595c'){
 const c=document.createElement('canvas');c.width=512;c.height=160;
 const g=c.getContext('2d');g.fillStyle=tone;g.fillRect(0,0,512,160);
 g.strokeStyle=g.fillStyle='#fffae9';g.lineWidth=5;g.strokeRect(6,6,500,148);
 g.font='bold 54px Arial';g.textAlign='center';g.fillText(title,256,75,465);g.font='bold 29px Arial';g.fillText(line,256,126,460);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const m=new T.Mesh(new T.PlaneGeometry(w,w*.3125),new T.MeshBasicMaterial({map:tex}));m.rotation.y=angle;
 m.position.set(x,y,z);scene.add(m);signs.push(m)
}
function suspension(b){
 const {side:s,z,start,end,nodes}=b,steel=s>0?0xa64630:0x406078,rim=s>0?0xf08b4c:0x8db9c2;
 const X=t=>s*(start+t),Y=t=>grade(b,X(t)),Vt=(t,y,u)=>V(X(t),y,z+u);
 B=new Batch();F=new Batch();
 function surface(t,r,a,l,e,color,mode=0){
  let q=[Vt(t,Y(t)+e,a),Vt(r,Y(r)+e,a),Vt(r,Y(r)+e,l),Vt(t,Y(t)+e,l)];
  if((l-a)*s>0)q.reverse();
  B.quad(...q,color,mode)
 }
 for(const t of [0,8,92,328,412]){
  const r=t===0?8:t===8?92:t===92?328:t===328?412:420;
  if(r<=8||t>=412)continue;
  surface(t,r,8,-8,.018,0x585457,22);
  surface(t,r,-13,13,-1.4,0x514b49);
  for(const u of [-1,1]){
   surface(t,r,8*u,13*u,.16,0xc0b5a3,9);
   for(const k of [8,13])B.beam(Vt(t,Y(t)-.58,k*u),Vt(r,Y(r)-.58,k*u),1.42,steel,15);
   for(const k of [8.14,12.7])for(let h of [.48,.87,1.26])
    B.beam(Vt(t,Y(t)+h,k*u),Vt(r,Y(r)+h,k*u),.10,0xa7a49b,15);
   for(let j=t;j<r;j+=3)for(let k of [8.14,12.7])F.slab(X(j),Y(j),z+u*k,.13,1.3,.13,0x353942)
  }
  if(t===92)addBuilding(X(210),z,236,26,15.54,17).deck=true;
  else if(r-t===84){
   let deck=addBuilding(X((t+r)/2),z,84,26,-1.46,17);
   deck.deck=true;deck.slope=s*(t===8?1:-1)*17/84;deck.mid=8.5
  }
 }
 for(const t of [98,322]){
  for(const u of [-1,1]){
   const x=X(t),a=z+u*11;
   solid(x,-5,a,15,12,10,0x91857a,0,1.5);
   solid(x,7,a,10,129,5.6,steel,15,.55);
   for(let k of [-1,1])for(let j of [-1,1])B.slab(x+4.4*k,7,a+2.56*j,.85,129,.75,rim,15);
   for(let y=13;y<136;y+=10)B.slab(x,y,a,10.36,.63,5.94,steel,15,.5);
   B.slab(x,136,a,1.12,1.53,1.12,0xff3925,21);
   for(let k of [-1,1])B.slab(x+k*5,10,a,.19,125,.53,0xffc15e,14);
   for(let y=27;y<136;y+=12)nodes.push(V(x,y,a))
  }
  solid(X(t),114,z,8,5,17,steel,15);solid(X(t),131,z,9,5,17,steel,15);
  for(let y of [114,131])nodes.push(Vt(t,y,0));
  for(let u=-8;u<8;u+=4){
   B.beam(Vt(t,119,u),Vt(t,131,u+4),.65,rim,15);
   B.beam(Vt(t,131,u),Vt(t,119,u+4),.65,rim,15)
  }
 }
 for(let u of [-1,1]){
  let prev;
  for(let t=14;t<=406;t+=7){
   const y=t<98||t>322?12+122*(Math.min(t,420-t)/98)**1.52:64+70*((t-210)/112)**2;
   const node=Vt(t,y,11*u);
   if(prev)B.beam(prev,node,1.15,rim,15);
   if(t===14||t===406)B.beam(node,Vt(t,Y(t),11*u),1.25,steel,15);
   prev=node;
   B.slab(node.x,y+.46,node.z,.58,.47,.58,0xffd69a,6);bulbs.push(node.x,y+.84,node.z);
   if(t%14===0){
    nodes.push(node);const x=X(t),H=Y(t);
    if(t!==98&&t!==322){
     B.slab(x,H,node.z,.234,y-H,.234,steel,15);
     for(let q=H+13;q<y-5;q+=14)nodes.push(Vt(t,q,11*u));
     B.slab(x,H,node.z,1.25,2.4,1.27,steel,15)
    }
    if(t%28===0){
     B.slab(x,H,z+8.41*u,.21,8.5,.21,0x363741);
     B.beam(Vt(t,H+8.4,8.41*u),Vt(t,H+9,5*u),.16,0x69655e);
     B.slab(x,H+8.81,z+5*u,.66,.2,1.32,0xffe6ae,6);
    }
    if(t<406){
     B.beam(Vt(t,H-1.6,-12.7),Vt(t,H-1.6,12.7),.68,steel,15);
     if(u===1)for(let v of [-10,0,10])nodes.push(Vt(t,H-1.94,v));
     for(let j=0;j<14;j+=7)for(let k of [0,1])B.beam(Vt(t+j,Y(t+j)-1-3*k,u*12.7),Vt(t+j+7,Y(t+j+7)-4+3*k,u*12.7),.33,rim,15);
     B.beam(Vt(t,H-4,12.7*u),Vt(t+14,Y(t+14)-4,12.7*u),.6,steel,15)
    }
   }
  }
  const t=u<0?28:392;
  B.slab(X(t),Y(t)+8,z,1,2.9,9.25,0x414347);
  B.beam(Vt(t,Y(t)+8.3,8.5),Vt(t,Y(t)+8.3,-8.5),.43,0x64645b);
  placard(X(t)+.53*s*u,Y(t)+9.45,z,9,s*u*Math.PI/2,u<0?(s>0?'Downtown Heights':'Brookhaven'):'City','↑    SKYWAY    ↑')
 }
 B.finish();F.finish(true,X(210),z);chunks[chunks.length-1].span=true
}
function cableAnchor(from,dir,pull,limit,candidates){
 const b=bridgeAt(from.x,from.z,105);
 if(!b)return;
 const under=Math.abs(from.z-b.z)<14&&from.y<grade(b,from.x)-1;
 const speed=h.v.length(),ahead=under?22:clamp(35+speed*.65,38,72);
 for(const at of b.nodes){
  const dy=at.y-from.y;
  if(dy<(under?1:4)||under&&at.y>grade(b,at.x)-1.5)continue;
  const dx=at.x-from.x,dz=at.z-from.z,along=dx*dir.x+dz*dir.z;
  if(along<3||along>limit)continue;
  const len=Math.hypot(dx,dy,dz);if(len>limit||len<6)continue;
  const across=dx*dir.z-dz*dir.x;
  const rank=Math.abs(along-ahead)*.98+Math.abs(across)*1.12+Math.abs(dy-(under?12:pull?85:46))*.68-22;
  candidates.push({rank,d:V(dx,dy,dz).divideScalar(len),len,node:at})
 }
}
// Block indices, absolute roof height. The last entry is the crown of the city.
const skyline=[
 [13,2,223],[14,4,236],[16,5,251],[21,1,289],[19,-4,227],[15,-4,242],[17,-7,268],[14,-1,261],[22,-5,276],
 [-14,-3,214],[-16,1,245],[-18,-6,282],[-19,4,239],[-20,0,254],[-22,6,221],
 [14,2,334],[16,3,378],[17,1,345],[18,-3,375],[20,5,313],[21,-2,352],[-17,-4,326],[-21,2,307],
 [15,1,415],[18,4,464],[19,-1,428],[17,-3,487],[-16,-2,404],
 [16,-2,549],[19,2,516],[16,0,650]
];
const crown=V(1386,650,42),vents=[],flags=[],sprays=[];
function terrace(x,z,H,w,k){
 if(k===0){
  for(let n of [-1,1]){
   F.slab(x+3*n,H,z,.6,.07,8,0xfffcdd);F.slab(x,H,z,6,.07,.63,0xfffcdd);
   if(n===1)for(let i=0;i<32;i++){
    const at=a=>V(x+8*Math.cos(a*Math.PI/16),H+.09,z+8*Math.sin(a*Math.PI/16));
    F.beam(at(i),at(i+1),.18,0xffc124)
   }
  }
 }else if(k===1){
  B.slab(x,H,z,14,.18,8,0xdfd5bd);
  B.slab(x,H+.18,z,13.4,.08,7.3,0x218fa9,7,0,0x28839d);
  for(let j of [-1,1])for(let i=-1;i<=1;i++)F.slab(x+i*4,H,z+j*5.7,2.4,.4,1.1,0xe3cdab)
 }else if(k===2){
  for(let j of [-1,1]){
   F.slab(x+j*w*.29,H,z,3.8,.56,w*.48,0x594941);
   for(let i of [-5,0,5])tree(x+j*w*.29,H+.56,z+i)
  }
  F.slab(x,H,z,4,.09,w*.7,0xdfceaf,9)
 }else{
  for(let j of [-1,1]){
   B.slab(x+6*j,H,z,4,1.26,3.6,0xa4a3a0,11,0,0x8e9193);
   F.slab(x+6*j,H,z+3,.73,.68,3,0xaaa79a,15);
   for(let q=0;q<4;q++)F.slab(x+j*5,H+.1,z-4-q*1.3,6,.36,1.2,0x324764,15,0,0x48677c)
  }
  vents.push([x+6,H+1.3,z]);
  B.slab(x,H,z-5,4,3.5,4,0x959698,5);
  F.slab(x,H,z-2.95,1.4,2.54,.1,0x403f3d);
  F.slab(x,H,z+5,3,.83,2,0x8daec5,3,0,0x657a89)
 }
}
function pinnacle(x,z,H){
 const star=H===650,r=detailSeed(x,z),cut=star?.17:.045+r*.248,
 tint=pick([0x97aaa9,0x707e87,0x93a4ad,0xbfb8aa,0x76808d]),rim=star?0xeed4a6:pick([0x616564,0xb7bbb4,0x9ca6aa,0xc3ac8a]),
 glass=star?19:pick([3,3,19,4,20]),steps=star?[42,183,321,467,572,630,650]:r>.5?[H*.14,H*.68,H*.9,H]:[H*.45,H*.85,H];
 let y=0;
 for(let j=0;j<steps.length;j++){
  const top=steps[j],w=star?60-6*j:56-j*(5+3*r),d=star?w:w*(.72+.28*r),b=d*cut;
  const block=solid(x,y,z,w,top-y,d,tint,j===0&&star?4:glass,b);block.skyscraper=x+','+z;
  for(let k of [-1,1])for(let l of [-1,1]){
   const X=x+k*(w/2-b*.5),Z=z+l*(d/2-b*.5);
   B.slab(X,y,Z,1.21,top-y,1.21,rim,15);
   B.slab(X+k*.46,y,Z+l*.46,.34,top-y,.34,star?0xffc660:0x60baff,14);
   if(star||r>.4)for(let q=1;q<=3;q++){
    F.slab(x+k*(w*.5-b)*q/3,y,z+l*d*.5,.41,top-y,.53,rim,15);
    F.slab(x+k*w*.5,y,z+l*(d*.5-b)*q/3,.53,top-y,.41,rim,15)
   }
  }
  for(let q=y+15;q<top-4;q+=star?16:27){
   F.slab(x,q,z,w+.46,.43,d+.46,rim,15,b)
  }
  for(let k=0;k<3;k++)B.slab(x,top-2.9+k*.95,z,w+.39+k*.21,.92,d+.39+k*.21,k===1?(star?0xffcb71:0x61ceff):rim,k===1?14:15,b);
  if(star&&j>0&&j<6)for(let k of [-1,1]){
   for(let i=-1;i<=1;i++)tree(x+i*6,top,z+k*(d/2-1.6));
   F.beam(V(x-w*.3,top+1,z+k*d*.5),V(x+w*.3,top+1,z+k*d*.5),.09,0xccb58d,15);
   for(let i=-3;i<=3;i++)F.slab(x+i*w*.1,top,z+k*d*.5,.09,1,.09,0x897463)
  }
  if(j===steps.length-1){
   if(!star)terrace(x,z,top,d,Math.floor(r*4));
   else{
    for(let k of [-1,1])for(let l of [-1,1]){
     B.slab(x+10*k,630,z+15.2*l,.53,17,.53,0x777e84,15);
     B.slab(x+10*k,647,z+15.2*l,.77,.91,.77,0xff220d,21);
     B.slab(x+9*k,650,z+9*l,2,.75,2,0x929193,11)
    }
    for(let n=0;n<36;n++){
     let a=n*Math.PI/18;F.slab(x+Math.cos(a)*7,650,z+Math.sin(a)*7,.37,.045,.37,0xffc366,6)
    }
    placard(x,13,z+30.14,25,0,'L E G E N D S','T O W E R    •    650 M','#172f41')
   }
  }
  y=top
 }
}
function crane(x,z,y){
 const c=0xe7a43c;
 solid(x,0,z,2.7,y,2.7,0xb57d2f,15);
 for(let i=0;i<y-3;i+=4)for(let s of [-1,1])F.beam(V(x-1.39,i,z+s*1.39),V(x+1.39,i+4,z+1.39*s),.27,c);
 solid(x+10,y,z,42,1.05,2.4,c,15);
 B.slab(x-9,y-2,z,4,2,3,0x646161);
 B.slab(x,y+1,z,1,7,1,c);
 B.slab(x+3,y+1,z,4,3,2.5,0xe6b443,3);
 for(let i of [-10,28])B.beam(V(x,y+8,z),V(x+i,y+1,z),.2,0x434a4c);
 B.slab(x+26,y-13,z,.16,13,.16,0x46474a);B.slab(x+26,y-14,z,1,1,1,c)
}
function square(x,z,east){
 parks.push([x,z]);B.slab(x,.16,z,54,.04,52,0xc0ad95,9);
 for(let j of [-1,1])for(let k=-3;k<=3;k++){
  tree(x+j*27,.2,z+7*k);tree(x+7*k,.2,z+j*27);
  F.slab(x+7*k,.16,z+j*24,4,.61,.63,0x795b48)
 }
 if(east){
  for(let n=0;n<3;n++){
   const w=17-5*n;
   B.slab(x,.2+n*.49,z,w,.45,w,0xe8dac1,0,w*.29);
   B.slab(x,.65+n*.49,z,w-.6,.06,w-.6,0x448393,7,0,0x468f94)
  }
  sprays.push([x,1.69,z])
 }else{
  B.slab(x-6,.2,z,16,.06,29,0xb76349);
  for(let s of [-1,1]){
   F.slab(x-6+s*7.6,.26,z,.11,.016,28,0xffedce);
   for(let k of [0,14])F.slab(x-6,.26,z+s*k,15,.018,.12,0xffedce);
   F.slab(x-6,.27,z+11*s,5,.018,6,0x537387);
   F.slab(x-6,.2,z+14*s,.2,3.8,.2,0x3e4c54);
   F.slab(x-6,3,z+13*s,2.3,1.3,.12,0xfef5df);
   for(let i=0;i<12;i++){
    let pt=n=>V(x-6+Math.cos(n*.5236)*.38,3.12,z+12.5*s+Math.sin(n*.5236)*.38);
    F.beam(pt(i),pt(i+1),.058,0xcc5629)
   }
   for(let n of [-1,1])F.beam(V(x+14+3*s,.2,z+2*n),V(x+14+3*s,4,z),.18,0xc15331)
  }
  F.slab(x+14,4,z,6.6,.2,.2,0xf2bc48);
  for(let n of [-1,1]){
   F.slab(x+14+1.5*n,.95,z,1.2,.12,.65,0x4981af);
   for(let q of [-1,1])F.slab(x+14+1.5*n+q*.5,1,z,.05,3,.05,0x53463f)
  }
 }
}
function waterfront(){
 for(let z of [84,168,336,504,-504]){
  B=new Batch();F=new Batch();
  for(let j of [-1,1]){
   let Z=z+j*19;
   solid(-1054,-2,Z,60,2,5,0x896e55,12);
   for(let n=0;n<6;n++){
    B.slab(-1078+n*10,0,Z+1.9,.45,.6,.45,0x414044);
    F.slab(-1078+n*10,.51,Z+1.9,.64,.12,.64,0x554847)
   }
   for(let n=0;n<16;n++){
    let pt=i=>V(-1034+Math.cos(i*.393)*.54,.8+Math.sin(i*.393)*.54,Z-2);
    F.beam(pt(n),pt(n+1),.19,n%4?0xf66a34:0xffe6c6)
   }
  }
  if(z!==84)crane(-1078,z,39+12*rnd());
  B.finish();F.finish(true,-1050,z)
 }
}
async function districts(){
 for(const a of islands.slice(1)){
  B=new Batch();B.slab((a.lo+a.hi)/2,-4,0,a.hi-a.lo,4,1696,0x948e87,8,0,0x585651);B.finish()
 }
 for(let side of [1,-1])for(let col=13;col<=22;col++)for(let j=-10;j<10;j++){
  if(j===-10&&col%4===1)await new Promise(r=>setTimeout(r,0));
  const east=side>0,i=east?col:-col-1,x=i*84+42,z=j*84+42;
  const big=skyline.find(a=>a[0]===i&&a[1]===j);
  const dock=!east&&col===13&&j>=0&&j<=6;
  const plaza=!big&&((i===14&&j===3)||(i===-15&&j===-4)||(!dock&&rnd()<.09));
  B=new Batch();F=new Batch();
  B.slab(x,0,z,68,.16,68,plaza?0x72874d:0xb6b0a7,plaza?10:9);
  if(big)pinnacle(x,z,big[2]);
  else if(plaza)square(x,z,east);
  else if(dock){
   solid(x-7,0,z,39,13,51,0xa5775d,1,.4);
   for(let n=-2;n<=2;n++){
    F.slab(x+12.6,.2,z+9*n,.36,6,6,0x545e62,11);
    for(let k=0;k<2;k++)solid(x+21,3*k,z+9*n,7,3,4,pick([0x9c4638,0x496a75,0xd18d37]),12)
   }
  }else if(east&&col===21&&j===3){
   // The parking garage is open on four sides, with split-level ramps.
   for(let n=0;n<6;n++){
    solid(x,n*4,z,50,.39,51,0xa39e92);
    for(let k of [-1,1])for(let j of [-2,-1,0,1,2]){
     F.slab(x+k*22,n*4+.4,z+j*10,1,3.8,1,0x96948f);
     F.slab(x+k*16,n*4+.41,z+j*10,5,.06,.12,0xffe6ba)
    }
    F.beam(V(x-15,n*4+.29,z),V(x+15,(n+1)*4,z),.42,0xcac1b2)
   }
   placard(x,6,z+25.6,10,0,'PARK','24 H','#254685')
  }else if(east&&col===20&&j===1){
   for(let n=0;n<9;n++)solid(x-6,n*4,z,35,.44,45,0x938b7f);
   for(let k of [-1,1])for(let l of [-1,1])solid(x-6+16*k,0,z+21*l,1,32,1,0x95918a);
   crane(x+16,z,87)
  }else if(east&&i===15&&j===3){
   for(let n of [-1,1])tower(x+n*19,z,21,49,133+n*13,3);
   for(let y of [42,88])solid(x,y,z,17,5,7,0x97a8b2,19)
  }else{
   const count=east?(rnd()<.53?1:2):2;
   for(let n=0;n<count;n++){
    const X=x+(n-(count-1)/2)*33,old=!east&&rnd()<.81;
    const H=Math.round(east?55+rnd()*99:old?21+rnd()*40:65+rnd()*65);
    const w=(count===1?52:24)+rnd()*4,d=41+rnd()*15;
    tower(X,z,w,d,H,old?pick([1,1,2]):pick([3,4]));
    if(n===0&&j%4===0){
     flags.push([X,9,z+d/2+2]);
     F.beam(V(X,8,z+d/2),V(X,10,z+d/2+2),.1,0x686b72);
     placard(X,5,z+d/2+.24,11,0,pick(east?['HOTEL','ARIA','GALLERIA','BISTRO']:['ROAST','BAKERY','CAFFÈ','VINYL']),east?'DOWNTOWN   •   5TH AVE':'B R O O K H A V E N','#313847')
    }
    if(count===1&&H<134)terrace(X,z,H,30,Math.floor(rnd()*3))
   }
   if(!east&&j%5===0&&col%3===2){
    F.slab(x,.17,z+23,4,.2,8,0x272531);
    for(let k of [-1,1])F.slab(x+k*2,.17,z+23,.19,2.55,8,0x21544b);
    placard(x,2.6,z+27,4.2,0,'Metro','●   BROOKHAVEN','#17362d')
   }
  }
  streetFurniture(x,z);B.finish(false,x,z);if(big)cityBlocks[cityBlocks.length-1].high=true;
  F.finish(true,x,z)
 }
 waterfront();
 B=new Batch();solid(799,-2,252,6,3,5,0x806e5d,12);B.finish()
}
function cableLights(){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(bulbs,3));
 const m=new T.Points(g,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying float fade;uniform float night;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*p;
   gl_PointSize=clamp(2100./max(1.,-p.z),3.,32.);
   fade=night*(1.-smoothstep(600.,1510.,-p.z));
  }`,
  fragmentShader:`varying float fade;void main(){
    float r=length(gl_PointCoord-.5);
    gl_FragColor=vec4(1.,.72,.38,fade*(1.-smoothstep(.0,.5,r))*(.45+1.6*exp(-16.*r)));
  }`}));
 scene.add(m)
}
