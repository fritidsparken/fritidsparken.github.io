let atlas,waypoint,miniBounds;
const mapView={x:0,z:0,zoom:1,scale:1};
function baseMap(){
 if(atlas)return atlas;
 atlas=document.createElement('canvas');atlas.width=2048;atlas.height=1024;
 const c=atlas.getContext('2d');c.translate(1024,512);c.scale(.5,.5);
 for(const a of islands){
  c.fillStyle='#414665';c.fillRect(a.lo,a.n,a.hi-a.lo,a.s-a.n);
  c.fillStyle='#757796';
  for(let x=Math.ceil(a.lo/84)*84;x<a.hi;x+=84)c.fillRect(x-6,a.n,12,a.s-a.n);
  for(let z=-840;z<=840;z+=84)c.fillRect(a.lo,z-6,a.hi-a.lo,12)
 }
 c.fillStyle='#398573';for(const [x,z] of parks)c.fillRect(x-33,z-33,66,66);
 for(const b of buildings){
  if(b.deck||b.y>0)continue;
  c.fillStyle=b.skyscraper?'#ba9753':b.h>100?'#9b93bc':'#656789';
  c.fillRect(b.x-b.w,b.z-b.d,2*b.w,2*b.d)
 }
 for(const b of bridges){
  c.fillStyle='#aaa9c3';c.fillRect(b.start*b.side,b.z-15,b.side*(b.end-b.start),30);
  c.fillStyle='#443f60';c.fillRect(b.start*b.side,b.z-9,b.side*(b.end-b.start),18)
 }
 return atlas
}
function mapDot(c,x,y,r,color){
 c.fillStyle=color;c.strokeStyle='#111129';c.lineWidth=1.6;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.stroke()
}
function mapLayer(c,x,z,unit,r=0){
 c.drawImage(baseMap(),(-2048-x)*unit,(-1024-z)*unit,4096*unit,2048*unit);
 for(const [i,j] of skyline){
  const X=(i*84+42-x)*unit,Z=(j*84+42-z)*unit;
  if(r&&X*X+Z*Z>r*r)continue;
  mapDot(c,X,Z,r?2.6:clamp(unit*8,2.4,6),session.seen?.has((i*84+42)+','+(j*84+42))?'#aab0cb':'#ffbf20')
 }
 if(!r){
  c.font='18px Barlow';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#10112b';c.fillStyle='#f8efd9';
  for(const a of islands){
   const X=((a.lo+a.hi)*.5-x)*unit,Y=(-650-z)*unit;
   c.strokeText(a.name,X,Y);c.fillText(a.name,X,Y)
  }
  if(session.goals.length>1){
   c.beginPath();c.strokeStyle='#ffdc80';c.lineWidth=1.7;c.setLineDash([5,4]);
   for(const g of session.goals.slice(session.index))c.lineTo((g.x-x)*unit,(g.z-z)*unit);
   c.stroke();c.setLineDash([])
  }
 }
 for(const [name,X,Y,Z] of landmarks){
  let a=(X-x)*unit,b=(Z-z)*unit;
  mapDot(c,a,b,r?3:5,session.seen?.has(name)?'#8887a7':'#ffffff');
  if(!r&&(unit>.165||Y===650)){
   c.font='14px Barlow';c.textAlign='center';c.lineWidth=3.5;
   const label=name+(Y?' · 650 m':'');c.strokeText(label,a,b-11);c.fillText(label,a,b-11)
  }
 }
 for(const [goal,color] of [[session.goals[session.index],'#ffb11b'],[waypoint,'#ff669b']]){
  if(!goal)continue;
  let a=(goal.x-x)*unit,b=(goal.z-z)*unit;
  const k=r?Math.min(1,(r-6)/(Math.hypot(a,b)||1)):1;
  mapDot(c,a*k,b*k,r?5:7,color)
 }
}
function playerArrow(c,x,y,a){
 c.save();c.translate(x,y);c.rotate(-a);c.fillStyle='#50fff2';c.strokeStyle='#111129';c.lineWidth=1.7;c.beginPath();c.moveTo(0,-12);c.lineTo(8,8);c.lineTo(0,5);c.lineTo(-8,8);c.closePath();c.fill();c.stroke();c.restore()
}
function minimap(c,W,H){
 const r=touch?(H<410?31:37):W<700?44:62;
 const x=r+19,y=touch?(H<510?59:96)+r:H-26-r;
 miniBounds={x,y,r};
 c.save();c.translate(x,y);c.beginPath();c.arc(0,0,r,0,7);c.fillStyle='#163a56';c.fill();c.strokeStyle='#fff9';c.lineWidth=2;c.stroke();c.clip();c.rotate(cameraYaw);
 mapLayer(c,h.p.x,h.p.z,r/(215+h.p.y*.35),r);c.restore();
 playerArrow(c,x,y,0);
 if(waypoint){
  const X=waypoint.x-h.p.x,Z=waypoint.z-h.p.z,d=Math.hypot(X,Z);
  if(d<15){waypoint=null;notice('Framme!');return}
  const a=Math.atan2(X,-Z)+cameraYaw,px=W/2+Math.sin(a)*W*.31,py=H/2-Math.cos(a)*H*.26;
  c.save();c.translate(px,py);c.rotate(a);c.fillStyle='#ff669b';c.beginPath();c.moveTo(0,-24);c.lineTo(9,-10);c.lineTo(-9,-10);c.fill();c.restore();
  c.fillStyle='#311b36';c.fillRect(px-32,py-10,64,22);c.fillStyle='#ff96c0';c.font='15px Barlow';c.textAlign='center';c.fillText(Math.round(d)+' m',px,py+6)
 }
}
function renderMap(){
 const el=$('#atlas');if(page!=='atlas'||!el)return;
 const W=el.clientWidth,H=el.clientHeight,v=mapView;
 if(!W||!H)return;
 const d=Math.min(devicePixelRatio,2);
 el.width=W*d;el.height=H*d;
 const c=el.getContext('2d');c.scale(d,d);c.translate(W/2,H/2);
 v.scale=Math.min(W/4080,H/1920)*v.zoom;
 mapLayer(c,v.x,v.z,v.scale);
 playerArrow(c,(h.p.x-v.x)*v.scale,(h.p.z-v.z)*v.scale,cameraYaw);
 $('#pin').textContent=waypoint?'Rensa mål':'Tryck för mål';$('#pin').disabled=!waypoint
}
function openMap(){
 if(mode==='play')pause();if(mode!=='pause')return;
 page='atlas';returnPage='pause';dialog.classList.add('map');
 dialog.innerHTML='<header><h2>Stadskarta</h2><button data-act="resume" aria-label="Fortsätt">×</button></header>'+
 '<canvas id="atlas"></canvas><div class="tools"><button id="minus" aria-label="Zooma ut">−</button><button id="plus" aria-label="Zooma in">+</button><button id="center">Kite</button><button id="pin"></button><button data-act="resume">Spela</button></div>'+
 (session.type==='free'?'<div class="travel"><span>Res direkt</span>'+[['Start',0,142,24,0],...landmarks].map(([n],i)=>'<button data-trip="'+i+'">'+n+'</button>').join('')+'</div>':'');
 const el=$('#atlas'),v=mapView;
 Object.assign(v,{x:0,z:0,zoom:1});dialog.scrollTop=0;visible();renderMap();
 function zoom(f){v.zoom=clamp(v.zoom*f,1,16);if(v.zoom===1)v.x=v.z=0;renderMap()}
 $('#minus').onclick=()=>zoom(.67);$('#plus').onclick=()=>zoom(1.5);
 $('#center').onclick=()=>{v.x=h.p.x;v.z=h.p.z;v.zoom=4;renderMap()};
 $('#pin').onclick=()=>{waypoint=null;renderMap()};
 el.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.28:.78)};
 let drag;
 el.onpointerdown=e=>{
  if(drag)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:v.x,b:v.z,moved:false};el.setPointerCapture(e.pointerId)
 };
 el.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)>5)drag.moved=true;
  if(drag.moved){
   v.x=clamp(drag.a-dx/v.scale,-1940,1940);v.z=clamp(drag.b-dy/v.scale,-848,848);renderMap()
  }
 };
 el.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(!drag.moved){
   const r=el.getBoundingClientRect();
   waypoint=V(clamp(v.x+(e.clientX-r.left-r.width/2)/v.scale,-1940,1940),0,clamp(v.z+(e.clientY-r.top-r.height/2)/v.scale,-848,848));renderMap()
  }
  drag=null
 };
 el.onpointercancel=()=>{drag=null};
 for(const btn of dialog.querySelectorAll('[data-trip]'))btn.onclick=()=>{
  const n=+btn.dataset.trip;reset();if(n)positionKite(landmarks[n-1].slice(1));
  waypoint=null;resume();notice(n?landmarks[n-1][0]:'City')
 }
}
addEventListener('resize',renderMap);
