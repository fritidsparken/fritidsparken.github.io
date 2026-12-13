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
  if(!cut(x,dir.x,b.w+pad)||!cut(z,dir.z,b.d+pad)||!cut(from.y-(b.h+b.y)/2,dir.y,(b.h-b.y)/2+pad))return;
  let width=b.w+b.d-b.b+1.414*pad;
  if(b.b&&(!cut(x+z,dir.x+dir.z,width)||!cut(x-z,dir.x-dir.z,width)))return;
  if(lo<best&&hi>0){best=lo;obj=b}
 });
 return obj?{dist:best,obj,at:from.clone().addScaledVector(dir,best)}:null
}
const paints=new Map();
class Batch{
 constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.k=[];this.i=[]}
 quad(a,b,c,d,col,mode=0,w=1,h=1,o=0){
  if(!paints.has(col))paints.set(col,rgb(col).toArray());
  let paint=paints.get(col),normal=b.clone().sub(a).cross(d.clone().sub(a)).normalize(),i=this.k.length;
  for(let p of [a,b,c,d]){this.p.push(p.x,p.y,p.z);this.n.push(normal.x,normal.y,normal.z);this.c.push(...paint);this.k.push(mode)}
  this.u.push(o,o,w+o,o,w+o,h+o,o,h+o);this.i.push(i,i+1,i+2,i,i+2,i+3)
 }
 slab(x,y,z,w,h,d,col,mode=0,ch=0,roof=0x5d637a,ratio=1){
  let a=w/2,l=d/2,b=Math.min(ch,a*.96,l*.96);
  let profile=b?[[a-b,l],[a,l-b],[a,-l+b],[a-b,-l],[-a+b,-l],[-a,-l+b],[-a,l-b],[-a+b,l]]:[[a,l],[a,-l],[-a,-l],[-a,l]];
  let top=profile.map(([u,v])=>V(x+u*ratio,y+h,z+v*ratio)),base=profile.map(([u,v])=>V(x+u,y,z+v));
  for(let i=0;i<profile.length;i++){
   let j=(i+1)%profile.length;
   this.quad(base[i],base[j],top[j],top[i],col,mode,Math.max(1,Math.round(base[i].distanceTo(base[j])/(mode==3?2.45:3.18))),Math.max(1,Math.round(h/3.45)),Math.floor(x+z+i*17))
  }
  if(b){for(let i=0;i<8;i+=2)this.quad(top[i],top[i+1],top[(i+2)%8],V(x,y+h,z),roof,5)}
  else this.quad(...top,mode===0||mode===6?col:roof,mode>0&&mode<5?5:mode)
 }
 beam(a,b,w,c,mode=0){
  let d=b.clone().sub(a).normalize(),u=d.clone().cross(Math.abs(d.y)>.9?V(0,0,1):V(0,1,0)).normalize().multiplyScalar(w/2),v=d.clone().cross(u);
  for(let k=0;k<4;k++){
   let l=u.clone().add(v),r=u.clone().sub(v);
   this.quad(a.clone().add(l),a.clone().add(r),b.clone().add(r),b.clone().add(l),c,mode);
   [u,v]=[v,u.negate()]
  }
 }
 finish(detail=false,x=0,z=0){
  if(!this.p.length)return;
  let g=new T.BufferGeometry();
  for(let [k,d,n] of [['position',this.p,3],['normal',this.n,3],['paint',this.c,3],['uv',this.u,2],['mode',this.k,1]])g.setAttribute(k,new T.Float32BufferAttribute(d,n));
  g.setIndex(this.i);g.computeBoundingSphere();
  let m=new T.Mesh(g,cityMat);scene.add(m);if(!detail){m.layers.enable(1);if(x||z)cityBlocks.push({m,x,z})}else chunks.push({m,x,z});return m
 }
}
const stone=[0xa66757,0xa94939,0xde9574,0xeca887,0x64404b,0x835b61,0xaf897b],glass=[0x3f679b,0x6683a3,0x71879f,0x53608c,0x417588,0x334363,0x865570],neon=[0xffac45,0x34edff,0xff558d,0xc189ff,0xffec96];
let B,F;
function tree(x,y,z){
 F.slab(x,y,z,.38,3,.38,0x563647);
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
 let m=new T.Mesh(new T.PlaneGeometry(w,w*.4375),new T.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);scene.add(m);signs.push(m)
}
function tower(x,z,w,d,H,style){
 const older=style<3,col=pick(older?stone:glass),edge=pick([0x242944,0x514258,0x7991a7,0xbca597]),light=pick(neon),
 tiers=H>130?3:H>66&&rnd()>.42?2:1;
 let y=0,b=older?.45:Math.min(w,d)*pick([.05,.12,.19,.28]);
 for(let i=0;i<tiers;i++){
  let top=i===tiers-1?H:H*(i?.89:.72);
  B.slab(x,y,z,w,top-y,d,col,style,b);
  addBuilding(x,z,w,d,y,top,b);
  B.slab(x,top-.87,z,w+.48,.87,d+.48,edge,0,b,0x5b5265);
  if(!older||rnd()>.76)B.slab(x,top-1.42,z,w+.23,.27,d+.23,light,6,b);
  if(i===0&&older){
   for(let q=6;q<top-2;q+=10.4)F.slab(x,q,z,w+.4,.36,d+.4,edge);
   let X=x+w*.19,Z=z+d*.5+.67;
   for(let f=4;f<Math.min(top-3,32);f+=3.45){
    F.slab(X,f,Z,4.1,.19,1.5,0x392937);F.slab(X,f+.97,Z+.69,4.1,.085,.085,0x312741);
    for(let n=-2;n<=2;n++)F.slab(X+n,f,Z+.68,.065,1,.065,0x312741);
    F.beam(V(X-1.8,f,Z),V(X+1.8,f+3.45,Z),.29,0x3e3448)
   }
  }
  if(style===4||H===282)for(let s of [-1,1])for(let r of [-1,1])B.slab(x+s*(w/2-b*.5),y,z+r*(d/2-b*.5),.72,top-y,.72,light,6);
  y=top;if(i<tiers-1){w*=.79;d*=.79;b*=.79}
 }
 if(H>139){
  let height=8+rnd()*11;
  for(let n=0;n<3;n++){
   const k=[.69,.55,.44][n],y=H+n*height/3;
   B.slab(x,y,z,w*k,height/3,d*k,edge,4,b*k);
   B.slab(x,y+height/3-.31,z,w*k+.09,.23,d*k+.09,light,6,b*k);
   addBuilding(x,z,w*k,d*k,y,y+height/3,b*k)
  }
  B.slab(x,H+height,z,.55,height,.55,edge);B.slab(x,H+height*2,z,.86,1.45,.86,0xff4257,6);

 }else if(rnd()>.58){
  let X=x-3,Z=z-2;
  for(let u of [-2,2])for(let v of [-2,2])F.slab(X+u,H,Z+v,.38,4,.38,0x353048);
  addBuilding(X,Z,6,6,H+3,H+9,1.78);F.slab(X,H+3,Z,6,6,6,0x995641,0,1.78);F.slab(X,H+9,Z,6.8,2,6.8,0x36324a,0,2,0x574462,.05);
  for(let j of [3.4,6,8.5])F.slab(X,H+j,Z,6.18,.2,6.18,0x2d233c,0,1.8)
 }else if(rnd()>.75)for(let j=0;j<3;j++)tree(x-w*.3,H,z-4+j*4);
 for(let k=0;k<3;k++){
  let X=x+w*.22,Z=z-4+k*3.3;
  F.slab(X,H,Z,3,.98,2.47,0x96939a);F.slab(X,H+1,Z,1.94,.04,1.94,0x363247,0,.57)
 }
 if(rnd()<.042)sign(x,Math.min(H*.61,26),z+d/2+.24,Math.min(18,w*.69))
}
function build(){
 B=new Batch();B.quad(V(-2200,-2,2200),V(2200,-2,2200),V(2200,-2,-2200),V(-2200,-2,-2200),0x1d5482,7);
 B.quad(V(-680,0,848),V(680,0,848),V(680,0,-848),V(-680,0,-848),0x414059,8);B.finish();
 for(let i=-8;i<8;i++)for(let j=-10;j<10;j++){
  const x=i*84+42,z=j*84+42;B=new Batch();F=new Batch();
  let park=(i===-3&&Math.abs(j)<3)||rnd()<.045;
  if((x===210&&z===-294)||(Math.abs(x)===42&&Math.abs(z)<200))park=false;
  B.slab(x,0,z,68,.16,68,park?0x458461:0x85829a);
  if(park){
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
  for(let s of [-1,1]){
   let X=x+s*32;
   for(let k of [-28,0,28]){
    F.slab(X,.14,z+k,.145,6,.145,0x272d47);F.slab(X+s,6,z+k,2.25,.17,.28,0x353249);F.slab(X+s*2,5.87,z+k,.8,.18,.43,0xffe399,6)
   }
   F.slab(X,3.6,z+32,.7,1.67,.43,0x232332);F.slab(X,4.1,z+32.24,.46,.39,.09,s>0?0xff3940:0x28ffa1,6)
   if(rnd()<.52)tree(X,0,z+15)
  }
  B.finish(false,x,z);F.finish(true,x,z)
 }
 B=new Batch();B.slab(0,0,28,12,142,13,0x46639a,4,2.6);addBuilding(0,28,12,13,0,142,2.6);
 for(let y of [122,133,138,141.6])B.slab(0,y,28,12.4,.4,13.4,0x5dffff,6,2.7);
 for(let n=0;n<3;n++)B.slab(0,142+n*.015,28,11-n, .013,12-n,n===1?0xffba39:0x333756,n===1?6:0,2);
 for(let side of [-1,1]){
  let z=side*252;
  B.slab(side*864,-1,z,384,1,21,0x574863);
  for(let a of [-8,8]){
   let prev;
   for(let k=0;k<=32;k++){
    let x=side*(672+k*12),y=8+58*Math.pow(Math.sin(k*Math.PI/16),4);
    let at=V(x,y,z+a);if(prev)B.beam(prev,at,1.05,0xcd6046);
    B.slab(x,0,z+a,k%16===8?4:.3,y,k%16===8?4:.3,0xb04842);prev=at
   }
  }
  B.slab(side*1128,-1,z,160,1,174,0x40775c);
  for(let k=-1;k<=1;k++){B.slab(side*1128,0,z+k*48,42,71+k*29,37,0x7286a8,3,6);addBuilding(side*1128,z+k*48,42,37,0,71+k*29,6)}
 }
 B.finish();
 for(let k=0;k<16;k++){
  B=new Batch();
  for(let j=0;j<46;j++){
   let a=(k+j/46)*Math.PI/8,x=Math.cos(a)*1420,z=Math.sin(a)*1420;
   B.slab(x,-5,z,25+rnd()*46,22+rnd()**3*191,45,pick(glass),3)
  }B.finish()
 }
 streetLife();makeTraffic()
}
function makeTraffic(){
 const dummy=new T.Object3D();
 const fleet=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({emissive:0x090914}),5760);fleet.frustumCulled=false;scene.add(fleet);
 for(let k=0;k<640;k++){
  let s=pick([-1,1]);traffic.push({s,axis:k%2,lane:(k<34?0:Math.floor(rnd()*15)-7)*84+s*pick([2,5.7]),p:rnd()*1340-670,speed:s*(9+rnd()*8)});
  [pick([0xfbc238,0xfcc331,0xc34051,0x2988a6,0xe3e6ee,0x565463]),0x22334b,0xfffdb3,0xff4037,0x121322,0x121322,0x121322,0x121322,0x090820].forEach((c,j)=>fleet.setColorAt(k*9+j,new T.Color(c).convertLinearToSRGB()))
 }
 const flock=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0x211c36}),120);scene.add(flock);flock.frustumCulled=false;
 for(let i=0;i<60;i++)birds.push(V(rnd()*240-120,58+rnd()*112,rnd()*380-260));
 return animateCity=(dt,p)=>{
  if(settings.quality<2){
   let distance=settings.quality===0?550:805;
   for(let l of cityBlocks)l.m.visible=Math.hypot(p.x-l.x,p.z-l.z)<distance
  }
  for(let l of chunks)l.m.visible=Math.hypot(p.x-l.x,p.z-l.z)<[118,165,240,345][settings.quality]+(l.trees?94:0);
  for(let m of signs)m.visible=m.position.distanceToSquared(p)<110000;
  dummy.rotation.set(0,0,0);
  traffic.forEach((v,i)=>{
   v.p+=dt*v.speed;if(Math.abs(v.p)>670)v.p=-v.s*669;
   let x=v.axis?v.lane:v.p,z=v.axis?v.p:v.lane;
   for(let k=0;k<9;k++){
    let a=k===0?4.25:k===1?2.57:.12,b=k===1?1.54:1.9,c=k<2?0:v.s*(k===2?2.14:-2.14);
    let off=0,y=k===1?1.19:.65,t=k===0?.79:k===1?.54:.17;
    if(k>3){a=.66;b=.22;c=k<6?-1.27:1.27;off=k%2?.91:-.91;y=.34;t=.63}
    if(k===8){a=4.51;b=2.14;y=.022;t=.02;off=c=0}
    dummy.position.set(x+(v.axis?off:c),y,z+(v.axis?c:off));dummy.scale.set(v.axis?b:a,t,v.axis?a:b);dummy.updateMatrix();fleet.setMatrixAt(i*9+k,dummy.matrix)
   }
  });fleet.instanceMatrix.needsUpdate=true;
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
 const leaves=new T.IcosahedronGeometry(1,1);
 let a=leaves.getAttribute('position');
 for(let i=0;i<a.count;i++){
  const d=1+.09*Math.sin(91*a.getX(i)+58*a.getZ(i)+42*a.getY(i));a.setXYZ(i,a.getX(i)*d,a.getY(i)*d,a.getZ(i)*d)
 }
 leaves.computeVertexNormals();
 const trees=new T.InstancedMesh(leaves,new T.MeshLambertMaterial({flatShading:true}),foliage.length*5);
 const obj=new T.Object3D();
 for(let i=0;i<foliage.length;i++){
  let [x,y,z]=foliage[i],hue=pick([0x3c8972,0x538957,0x588965,0xf18632,0xc79934,0x2d836c]);
  for(let n=0;n<5;n++){
   let size=1.28+rnd()*.66;
   obj.scale.set(size,size*.96,size);obj.position.set(x+Math.sin(n*1.57)*(n?1.13:0),y+3.46+(n?rnd():1.32),z+Math.cos(n*1.57)*(n?1.13:0));obj.rotation.y=rnd()*6;obj.updateMatrix();
   trees.setMatrixAt(5*i+n,obj.matrix);trees.setColorAt(5*i+n,new T.Color(hue).multiplyScalar(.69+rnd()*.65))
  }
 }
 // Group trees by neighbourhood so the renderer can cull whole parks.
 const zones=new Map();
 for(let [i,[x,y,z]] of foliage.entries()){
  let id=Math.floor(x/168)*100+Math.floor(z/168);
  if(!zones.has(id))zones.set(id,[]);
  zones.get(id).push(i)
 }
 const mat=new T.MeshLambertMaterial({emissive:0x101326});
 for(let indices of zones.values()){
  const m=new T.InstancedMesh(leaves,mat,indices.length*5);let q=0;
  for(let i of indices)for(let k=0;k<5;k++){
   let c=new T.Color();trees.getColorAt(i*5+k,c);trees.getMatrixAt(i*5+k,obj.matrix);
   m.setMatrixAt(q,obj.matrix);m.setColorAt(q++,c.convertLinearToSRGB())
  }
  m.computeBoundingSphere();scene.add(m);chunks.push({m,x:m.boundingSphere.center.x,z:m.boundingSphere.center.z,trees:true})
 }
 trees.dispose();trees.material.dispose();
 // A set of nearby shop windows, lit canopies and projecting blade signs.
 for(let i=-8;i<8;i++)for(let j=-10;j<10;j++){
  const x=i*84+42,z=j*84+42,L=new Batch();
  for(let b of lots.get(i*100+j)||[]){
   if(b.y!==0||b.x===0||Math.abs(x-b.x)>35||Math.abs(z-b.z)>35)continue;
   let width=(b.d-b.b)*1.44,side=Math.sign(b.x-x)||1,X=b.x+side*b.w;
   let color=pick([0xea4659,0x299483,0xf9aa35,0x5177aa]);
   L.slab(X,0,b.z,.19,4.59,width,0x26243d);
   for(let q=0;q<5;q++){
    let Z=b.z+(q-2)*width*.20;
    L.slab(X+side*.12,.37,Z,.14,3.54,width*.188,0x356288,3);
    L.slab(X+side*.65,3.76,Z,1.67,.43,width*.2,q%2?0xf9d3a2:color);
    L.slab(X+side*.59,3.59,Z,1,.065,width*.17,0xffd692,6)
   }
   L.slab(X+side*.3,4.54,b.z,.56,.25,width+.3,color,6);
   L.slab(X+side*.73,5.6,b.z+width*.37,1.5,3.3,.27,color,6)
  }
  L.finish(true,x,z)
 }
}
