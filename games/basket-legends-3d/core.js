'use strict';
const T=THREE, V=(...a)=>new T.Vector3(...a), PI=Math.PI, {sin,cos,sqrt,abs,min,max}=Math;
const clamp=(a,b=0,c=1)=>max(b,min(c,a)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>(t=clamp(t),t*t*(3-2*t)), ramp=(a,b,t)=>ease((t-a)/(b-a));
const $=s=>document.getElementById(s);
const locations=[
 ['Madison Square Garden','New York','#104696','#f46924','NEW YORK'],
 ['Crypto.com Arena','Los Angeles','#522181','#ffbe32','LOS ANGELES'],
 ['United Center','Chicago','#a10b27','#131520','CHICAGO'],
 ['TD Garden','Boston','#087047','#eac485','BOSTON'],
 ['Rucker Park','Harlem','#214147','#e37a42','HARLEM'],
 ['Venice Beach','Kalifornien','#137d97','#ffe290','VENICE'],
 ['Manhattan Rooftop','New York','#29344f','#f4ac59','MANHATTAN'],
 ['Miami Beach','Florida','#107480','#fd759b','MIAMI']
];
const levels=['Lätt','Medel','Svår'], spots=['Vänster hörn','Vänster 45°','Mitten','Höger 45°','Höger hörn'];
const read=(k,d=0)=>{try{return Number(localStorage.getItem('basket3d.'+k)??d)}catch{return d}};
function save(k,v){try{localStorage.setItem('basket3d.'+k,v)}catch{}}
let arena=clamp(read('arena',6),0,7), level=clamp(read('level'),0,2), quality=read('quality'), sound=read('sound',1);
const S=new T.Scene(), camera=new T.PerspectiveCamera(42,1,.045,190);
const renderer=new T.WebGLRenderer({canvas:$('game'),antialias:true,alpha:false,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
function group(p,x=0,y=0,z=0){let g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
function paint(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
const mat=(color,opt)=>new T.MeshStandardMaterial({color,roughness:.72,...opt});
const flat=(color,opt)=>new T.MeshBasicMaterial({color,toneMapped:false,...opt});
const solid=new Map();
function make(p,geo,m,x=0,y=0,z=0){
 if(!m.isMaterial){if(!solid.has(m))solid.set(m,mat(m));m=solid.get(m)}
 let o=new T.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o
}
const cube=new T.BoxGeometry(), orb=new T.SphereGeometry(1,16,12), panel=new T.PlaneGeometry(), pole=new T.CylinderGeometry(1,1,1,12);
function scaled(g,p,m,x,y,z,w,h,d){let o=make(p,g,m,x,y,z);o.scale.set(w,h,d);return o}
const box=(...a)=>scaled(cube,...a), egg=(...a)=>scaled(orb,...a);
const plane=(p,m,x,y,z,w,h)=>scaled(panel,p,m,x,y,z,w,h,1);
function rod(p,m,a,b,r){
 let d=b.clone().sub(a), o=scaled(pole,p,m,...a.clone().lerp(b,.5).toArray(),r,d.length(),r);
 o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o
}
function line(p,m,points,r=.01,closed=false){
 return make(p,new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),points.length*3,r,7,closed),m)
}
// Combine static objects with identical materials, preserving local transforms.
function batch(root){
 const bins=new Map();root.updateWorldMatrix(true,true);
 const inv=root.matrixWorld.clone().invert();
 root.traverse(o=>{if(!o.isMesh||o.material.transparent||o.geometry.attributes.color)return;
 let k=o.geometry.uuid+o.material.uuid;
 if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o)});
 for(let a of bins.values()){
 if(a.length<3)continue;
 let b=new T.InstancedMesh(a[0].geometry,a[0].material,a.length);
 a.forEach((o,i)=>{b.setMatrixAt(i,inv.clone().multiply(o.matrixWorld));o.removeFromParent()});root.add(b)
 }
}
function noiseNormal(n,scale=1){
 const t=paint(n,n,(c,w,h)=>{let im=c.createImageData(w,h);
 for(let i=0;i<im.data.length;i+=4){im.data[i]=128+(Math.random()-.5)*scale;im.data[i+1]=128+(Math.random()-.5)*scale;im.data[i+2]=im.data[i+3]=255}c.putImageData(im,0,0)});
 t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
const soft=paint(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);[1,.61,.22,.05,0].forEach((a,i)=>g.addColorStop(i/4,'rgba(255,255,255,'+a+')'));c.fillStyle=g;c.fillRect(0,0,128,128)});
function contact(p,w,d,opacity=.7){
 let o=plane(p,flat(0x160d17,{map:soft,transparent:true,opacity,depthWrite:false}),0,.009,0,w,d);o.rotation.x=-PI/2;return o
}
const leather=noiseNormal(512,110);
function ballMaterial(gold){
 let map=paint(1024,512,(c,w,h)=>{
 c.fillStyle=gold?'#ffc03a':'#bf4e19';c.fillRect(0,0,w,h);
 for(let i=0;i<40000;i++){c.fillStyle=i%2?'#36170b42':'#fff4c633';c.fillRect(Math.random()*w,Math.random()*h,2,2)}
 const stripe=()=>{c.strokeStyle='#ffcb8270';c.lineWidth=11;c.stroke();c.strokeStyle='#211813';c.lineWidth=7;c.stroke()};
 for(let x=0;x<=w;x+=256){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);stripe()}
 c.beginPath();c.moveTo(0,256);c.lineTo(w,256);stripe();
 for(let side of [-1,1]){
 c.beginPath();for(let x=0;x<=w;x++)c.lineTo(x,256+side*(64+136*Math.pow(cos(x*PI/256),2)));stripe()}
 c.fillStyle='#26190d';c.font='italic 52px Barlow';c.textAlign='center';c.fillText(gold?'MONEY':'LEGENDS',384,209)
 });
 return mat(0xffffff,{map,normalMap:leather,roughness:gold?.33:.63,metalness:gold?.46:.02})
}
const balls=[ballMaterial(false),ballMaterial(true)],ballGeo=new T.SphereGeometry(.120,32,20),spareGeo=new T.SphereGeometry(.120,18,12);
function basketball(p,gold=false){let b=make(p,ballGeo,balls[+gold]);b.castShadow=true;return b}
const bearing=i=>(i-2)*PI/4, distance=i=>(i===0||i===4?6.706:7.239)+.305;
function site(i){let a=bearing(i),d=distance(i);return V(sin(a)*d,0,cos(a)*d)}
const rig=group(S),racks=[];
function rack(i){
 let g=group(rig),f=group(g),steel=mat(0x898d98,{metalness:.36,roughness:.34});
 g.position.copy(site(i));g.rotation.y=bearing(i);g.translateX(-.68);g.translateZ(.54);
 for(let s of [-1,1]){
  for(let k of [-1,1]){
   box(f,steel,.086*k,.88,.62*s,.03,.77,.037);
   egg(f,0x151622,.18*k,.066,.57*s,.038,.065,.065);
   box(f,steel,.184*k,.26,.57*s,.03,.34,.03)
  }
  box(f,steel,0,.43,.57*s,.43,.035,.038);
  box(f,0x191f2c,0,1.16,.62*s,.21,.17,.036);
  box(f,steel,.082*s,1.04,0,.03,.04,1.28).rotation.x=-.06;
  box(f,steel,.15*s,.42,0,.03,.034,1.2)
 }
 box(f,0x252731,-.115,.86,0,.02,.22,1.24);
 box(f,0x192844,0,.88,.647,.39,.189,.016);
 const plate=paint(256,128,c=>{c.fillStyle='#142137';c.fillRect(0,0,256,128);c.fillStyle='#ff8146';c.fillRect(0,115,256,13);c.fillStyle='#fff';c.font='italic bold 68px sans-serif';c.textAlign='center';c.fillText('0'+(i+1),128,85)});
 plane(f,flat(0xffffff,{map:plate}),0,.88,.659,.389,.184);
 for(let k of [-1,1])box(f,0x485879,k*.084,.89,.599,.03,.35,.03);
 batch(f);
 let shade=contact(g,.96,2.2,.39);shade.position.y=.008;
 let a=Array.from({length:5},(_,k)=>{let b=basketball(g,k===4);b.geometry=spareGeo;return b});racks.push({g,a});
}
for(let i=0;i<5;i++)rack(i);
function stock(taken,roll){
 racks.forEach(({a},i)=>a.forEach((b,k)=>{
 b.visible=i*5+k>=taken;
 let z=-.49+(k-clamp(taken-i*5,0,5)+((taken>i*5&&taken<i*5+5)?roll:0))*.245;
 b.position.set(0,1.15+.06*z,z);b.rotation.x=z*8;
 }))
}
stock(0,0);rig.visible=false;
