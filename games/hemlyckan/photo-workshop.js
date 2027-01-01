// Tools share one local atlas. The room photos remain intact, including
// the before/after preview for each of the three material choices.
const tools=['clear','remove','hammer','install','paint','connect'];
let atlas;
const tiles=new Map();
function toolImage(tool) {
 if(!atlas?.naturalWidth)return null;
 if(tiles.has(tool))return tiles.get(tool);
 const i=tools.indexOf(tool);
 if(i<0)return null;
 const tile=document.createElement('canvas');
 tile.width=tile.height=320;
 tile.getContext('2d').drawImage(atlas,i%3*320,Math.floor(i/3)*320,320,320,0,0,320,320);
 tiles.set(tool,tile);
 return tile;
}
export class PhotoWorkshop {
 constructor({canvas,room,step,tier,work,onWork,onReady}){
  Object.assign(this,{canvas,room,step,tier,work,onWork,onReady});this.ctx=canvas.getContext('2d');this.task=room.tasks[step];this.active=null;this.pointer=null;this.selected=null;this.hints=true;this.disposed=false;
  if(!atlas){atlas=new Image();atlas.src='workshop.webp';}
  this.result=new Image();
  this.result.onload=()=>{if(!this.disposed)this.draw();};
  this.result.src='assets/'+room.id+'-'+tier+'.webp';
  this.image=new Image();this.image.onload=()=>{if(!this.disposed){this.draw();onReady?.();}};this.image.onerror=()=>{if(!this.disposed){this.draw();onReady?.();}};this.image.src=`assets/${room.id}-0.webp`;
  this.handlers={pointerdown:e=>this.down(e),pointermove:e=>this.move(e),pointerup:e=>this.up(e),pointercancel:()=>this.cancel(),lostpointercapture:()=>this.cancel()};Object.entries(this.handlers).forEach(([name,fn])=>canvas.addEventListener(name,fn));
  this.key=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();for(let i=0;i<this.count();i++)if((this.work[i]||0)<1){this.onWork(i,1);break;}}};canvas.addEventListener('keydown',this.key);canvas.tabIndex=0;this.blur=()=>this.cancel();window.addEventListener('blur',this.blur);this.draw();
 }
 count(){return this.task.tool==='connect'?3:6;}
 cells(){const [x,y,w,h]=this.task.area;return Array.from({length:6},(_,i)=>({x:x+(i%3+.5)*w/3,y:y+(Math.floor(i/3)+.5)*h/2,w:w/3,h:h/2}));}
 pairs(){return [0,1,2].map(i=>({a:{x:.18,y:.35+i*.2},b:{x:.82,y:.35+[1,2,0][i]*.2}}));}
 point(e){const r=this.canvas.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};}
 hit(p){if(this.task.tool==='connect'){let hit=null,best=.14;this.pairs().forEach((pair,i)=>['a','b'].forEach(side=>{const q=pair[side],d=Math.hypot((p.x-q.x)*1.6,p.y-q.y);if(d<best&&(this.work[i]||0)<1){best=d;hit={i,side};}}));return hit;}const i=this.cells().findIndex(c=>Math.abs(c.x-p.x)<=c.w*.58&&Math.abs(c.y-p.y)<=c.h*.6);return i<0?null:{i};}
 down(e){if(this.active!==null||e.button>0)return;e.preventDefault();this.canvas.setPointerCapture(e.pointerId);this.active=e.pointerId;this.pointer=this.point(e);this.apply(this.pointer,true);this.last=performance.now();this.frame=requestAnimationFrame(t=>this.tick(t));}
 move(e){if(this.active!==e.pointerId)return;const p=this.point(e),old=this.pointer,steps=Math.max(1,Math.ceil(Math.hypot((p.x-old.x)*1.6,p.y-old.y)/.025));for(let i=1;i<=steps;i++)this.apply({x:old.x+(p.x-old.x)*i/steps,y:old.y+(p.y-old.y)*i/steps});this.pointer=p;this.draw();}
 up(e){if(e.pointerId!==this.active)return;const p=this.point(e);if(this.task.tool==='connect')this.apply(p,true);else{const h=this.hit(p);if(h)this.onWork(h.i,1);}this.cancel();}
 cancel(){this.active=null;this.pointer=null;cancelAnimationFrame(this.frame);this.draw();}
 apply(p,tap=false){const h=this.hit(p);if(!h)return;if(this.task.tool==='connect'){if(!tap)return;if(this.selected&&this.selected.i===h.i&&this.selected.side!==h.side){this.onWork(h.i,1);this.selected=null;}else if(!this.selected||this.selected.i!==h.i)this.selected=h;}else this.onWork(h.i,.4);this.draw();}
 tick(now){if(this.disposed||this.active===null)return;const dt=Math.min(.1,(now-this.last)/1000);this.last=now;if(this.pointer&&this.task.tool!=='connect'){const h=this.hit(this.pointer);if(h)this.onWork(h.i,dt*2.5);}this.frame=requestAnimationFrame(t=>this.tick(t));}
 sync(work){this.work=work;this.draw();}hint(){this.hints=true;this.draw();}
 draw(){if(this.disposed)return;const c=this.ctx;c.clearRect(0,0,1200,750);c.globalAlpha=1;c.fillStyle='#e9eee9';c.fillRect(0,0,1200,750);if(this.image.complete&&this.image.naturalWidth)c.drawImage(this.image,0,0,1200,750);else return;
  // Becoming brighter and cleaner as the renovation proceeds. Both photos
  // are always sampled over their full aperture to preserve room perspective.
  const fraction=(this.step+this.work.reduce((a,b)=>a+Math.min(1,b||0),0)/this.count())/this.room.tasks.length;
  if(this.result.naturalWidth && fraction>.75) {
    c.save();c.globalAlpha=Math.min(.94,Math.pow((fraction-.75)*4,3));
    c.drawImage(this.result,0,0,1200,750);c.restore();
  }
  if(this.task.tool==='connect'){this.connections();this.drawTool();return;}
  for(const [i,cell]of this.cells().entries()){const v=this.work[i]||0,x=cell.x*1200,y=cell.y*750,w=cell.w*1200,h=cell.h*750;c.save();c.lineWidth=3;c.shadowColor='#263d2b';c.shadowBlur=3;c.strokeStyle=v>=1?'#a9d89a':'#fff6d8';const n=Math.min(w,h)*.19;
   if(v>0&&v<1) {
     const gleam=c.createLinearGradient(x-w*.45,y,x+w*.45,y);
     gleam.addColorStop(0,'#e1ffd927');gleam.addColorStop(v,'#fcfff5a8');
     gleam.addColorStop(Math.min(1,v+.05),'#ffffff00');
     c.fillStyle=gleam;c.fillRect(x-w*.45,y-h*.42,w*.9,h*.84);
   }
   if(v<1){c.beginPath();for(const [dx,dy]of [[-1,-1],[1,-1],[-1,1],[1,1]]){const px=x+dx*w*.46,py=y+dy*h*.44;c.moveTo(px-dx*n,py);c.lineTo(px,py);c.lineTo(px,py-dy*n);}c.stroke();}else{c.fillStyle='#365e42';c.beginPath();c.arc(x,y,19,0,7);c.fill();c.fillStyle='#fff9e7';c.font='bold 23px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('✓',x,y+1);}c.restore();}
  this.drawTool();
 }
 drawTool(){
  if(!this.pointer)return;
  const tool=this.task.tool,image=toolImage(tool);if(!image)return;
  const c=this.ctx,p=this.pointer;
  const slow=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const strike=slow?0:Math.sin(performance.now()*(tool==='hammer'?.021:.011));
  const size=tool==='connect'?118:163;
  const object=window.FPPhotoMesh?.frame(image,'tool',Math.round(strike*2));
  c.save();
  c.translate(p.x*1200,p.y*750);
  c.rotate((p.x>.84?1.52:0)+(tool==='hammer'?.26:.067)*strike);
  c.shadowBlur=10;c.shadowOffsetX=4;c.shadowOffsetY=9;c.shadowColor='#17202f67';
  if(object)c.drawImage(object,-size*.22,-size*.27,size*1.2,size*1.2);
  else c.drawImage(image,-size*.12,-size*.17,size,size);
  c.restore();
 }
 connections(){const c=this.ctx,colors=['#d7a34c','#5f97b7','#9d81b5'],labels=['●','▲','■'];this.pairs().forEach((p,i)=>{const done=(this.work[i]||0)>=1;if(done){c.lineWidth=12;c.strokeStyle=colors[i];c.beginPath();c.moveTo(p.a.x*1200,p.a.y*750);c.bezierCurveTo(450,p.a.y*750,750,p.b.y*750,p.b.x*1200,p.b.y*750);c.stroke();}for(const side of ['a','b']){const q=p[side];c.save();c.shadowColor='#192e2a66';c.shadowBlur=12;c.fillStyle=done?'#41674b':colors[i];c.beginPath();c.arc(q.x*1200,q.y*750,34,0,7);c.fill();c.lineWidth=4;c.strokeStyle='#fff9e9';c.stroke();c.shadowBlur=0;c.fillStyle='#fff9e9';c.font='bold 32px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(done?'✓':labels[i],q.x*1200,q.y*750+1);c.restore();}});if(this.selected&&this.pointer){const start=this.pairs()[this.selected.i][this.selected.side];c.strokeStyle=colors[this.selected.i];c.lineWidth=9;c.beginPath();c.moveTo(start.x*1200,start.y*750);c.lineTo(this.pointer.x*1200,this.pointer.y*750);c.stroke();}}
 dispose(){this.disposed=true;cancelAnimationFrame(this.frame);Object.entries(this.handlers).forEach(([name,fn])=>this.canvas.removeEventListener(name,fn));this.canvas.removeEventListener('keydown',this.key);window.removeEventListener('blur',this.blur);this.result.onload=null;this.image.onload=null;this.image.onerror=null;}
}
