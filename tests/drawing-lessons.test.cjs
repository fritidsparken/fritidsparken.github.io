// Behavioral contract for all lessons, using a deterministic animation clock.
// The reference pixel renderer is exercised separately with the source artwork.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('js/drawing-guides.js','utf8').split('// Paced drawing lessons:')[1];
const script=source.slice(source.indexOf('(()=>{'));
const site=fs.readFileSync('js/site.js','utf8');
const newSource=fs.readFileSync('js/drawing-new-100.js','utf8');
const window={};vm.runInNewContext(newSource,{window});vm.runInNewContext(fs.readFileSync('js/drawing-reference-30.js','utf8'),{window});
window.prepareDrawingReference=(source,index)=>({
 canvas:documentForReference.createElement('canvas'),
 duration:1800,
 paint(progress){this.canvas.dataset.panel=index;if(progress===1)this.canvas.dataset.complete='1';return {x:20,y:20}}
});
let documentForReference;
const registry=site.slice(site.indexOf('const drawingAnimals='),site.indexOf('function drawingStepCount'));
const ids=vm.runInNewContext(registry+'drawingAnimals.map(a=>a.id)',{window});
const gallery=site.slice(site.indexOf('function drawingGallery('),site.indexOf('function pearlSvg('));
// Exercise the actual dialog builder; this caught the missing a.steps.concat crash.
for(const id of ids){
 const html=vm.runInNewContext(registry+gallery+'activeDrawing='+JSON.stringify(id)+';drawingGallery("")', {window,drawingGuideSprite:a=>'<canvas data-drawing-guide="'+a.id+'"></canvas>'});
 assert.ok(html.includes('role="dialog"'),id+' opens a dialog');
 assert.ok(!html.includes('undefined'),id+' has complete instructions');
}
assert.equal(new Set(Object.values(window.newDrawingLessons).map(l=>JSON.stringify(l.groups))).size,30,'all new motifs have distinct artwork');
assert.equal(window.referenceDrawingCount,30,'all 30 use authored reference strokes');
for(const [id,lesson] of Object.entries(window.newDrawingLessons)){
 assert.ok(lesson.groups[0].length<=15,id+' starts with a small set of complete construction lines');
 for(const group of lesson.groups)for(const [d] of group){
  assert.equal((d.match(/[Mm]/g)||[]).length,1,id+' never jumps between disconnected fragments within a stroke');
  assert.ok(!/NaN|undefined/.test(d),id+' has valid coordinates');
 }
}
function setup(id){
 const observers=[],frames=new Map();let seq=0,clock=100;
 class El{
  constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.style={};this.dataset={};this.listeners={};this.hidden=false;this.disabled=false;this.className='';this.textContent='';this.classList={add:c=>this.className+=' '+c}}
  setAttribute(k,v){this.attrs[k]=String(v);if(k==='class')this.className=v}
  getAttribute(k){return this.attrs[k]??null}
  removeAttribute(k){delete this.attrs[k]}
  append(...els){for(const e of els){e.parent=this;this.children.push(e)}}
  get isConnected(){return this===document.body||this===document.head||!!this.parent?.isConnected}
  matches(s){if(s.startsWith('.'))return this.className.split(' ').includes(s.slice(1));if(s.startsWith('canvas['))return this.tagName==='canvas'&&this.dataset.drawingGuide;return this.tagName===s}
  closest(s){return this.matches(s)?this:this.parent?.closest(s)}
  querySelectorAll(s){if(s.includes(' ')){const [p,...rest]=s.split(' ');return this.querySelectorAll(p).flatMap(e=>e.querySelectorAll(rest.join(' ')))}return this.children.flatMap(e=>[...(e.matches(s)?[e]:[]),...e.querySelectorAll(s)])}
  querySelector(s){return this.querySelectorAll(s)[0]??null}
  addEventListener(k,fn){(this.listeners[k]??=[]).push(fn)}
  click(){if(!this.disabled)this.listeners.click?.forEach(fn=>fn({stopPropagation(){}}))}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(e=>e!==this);this.parent=null}}
  replaceWith(e){const p=this.parent;p.children.splice(p.children.indexOf(this),1,e);e.parent=p;this.parent=null}
  focus(){}scrollIntoView(){}
  getTotalLength(){return 150}getPointAtLength(n){return {x:n,y:n}}
  set innerHTML(s){this.children.forEach(e=>e.parent=null);this.children=[];if(s.includes('draw-lesson-grid')){const grid=new El('div');grid.className='draw-lesson-grid';const status=new El('p');status.className='draw-lesson-status';this.append(grid,status)}}
 }
 const document={body:new El('body'),head:new El('head'),hidden:false,createElement:t=>new El(t),createElementNS:(_,t)=>new El(t),getElementById:()=>null,querySelectorAll:s=>document.body.querySelectorAll(s)};
 const modal=new El('article');modal.className='draw-modal';const holder=new El('div');holder.className='draw-modal-guides';const canvas=new El('canvas');canvas.dataset.drawingGuide=id;canvas.dataset.drawingName=id;holder.append(canvas);modal.append(holder);document.body.append(modal);
 documentForReference=document;
 vm.runInNewContext(script,{window,document,MutationObserver:class{constructor(fn){this.fn=fn;observers.push(this)}observe(){}disconnect(){this.stopped=true}},requestAnimationFrame:fn=>{frames.set(++seq,fn);return seq},cancelAnimationFrame:n=>frames.delete(n)});
 assert.equal(holder.querySelector('.draw-lesson'),null,id+' waits for its source image');
 canvas.dataset.rendered='1';
 canvas.listeners['draw-guide-ready'][0]();
 const lesson=()=>holder.querySelector('.draw-lesson'),cards=()=>holder.querySelectorAll('.draw-lesson-board'),next=()=>holder.querySelector('.draw-lesson-wait')?.querySelector('button');
 function finish(){let guard=0;while(frames.size){assert.ok(guard++<1000,'animation terminates');clock+=16;const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(clock))}}
 return {document,holder,modal,observers,frames,lesson,cards,next,finish};
}
for(const id of ids){
 const t=setup(id);assert.ok(t.lesson(),id+' mounted');assert.equal(t.cards().length,1);assert.equal(t.next(),undefined);
 for(let i=0;i<5;i++){
  t.finish();
  assert.equal(t.cards()[i].tagName,'canvas',id+' uses the reference pixel renderer');
  assert.equal(t.cards()[i].dataset.panel,i,id+' uses the matching original panel');
  assert.equal(t.cards()[i].dataset.complete,'1',id+' finishes the reference');
  assert.equal(t.cards().length,i+1,id+' remains paused');assert.equal(t.frames.size,0);
  const repeats=t.holder.querySelectorAll('.draw-lesson-replay');assert.equal(repeats.length,i+1);
  repeats[i].click();assert.equal(t.holder.querySelector('.draw-lesson-wait')?.hidden,i<4?true:undefined);t.finish();assert.equal(t.cards().length,i+1,id+' replay adds no steps');
  if(i<4){const button=t.next();assert.ok(button);button.click();button.click();assert.equal(t.cards().length,i+2,id+' double-click advances once');assert.equal(t.next(),undefined,id+' button replaced')}
  else{assert.equal(t.next(),undefined);assert.match(t.holder.querySelector('.draw-lesson-status').textContent,/Alla fem steg/)}
 }
 const close=setup(id);close.modal.remove();close.observers.forEach(o=>!o.stopped&&o.fn());assert.equal(close.frames.size,0,id+' close cancels animation');
}
assert.equal(ids.length,63);console.log('PASS: all 63 dialogs open; 63 motifs × 5 steps, pause gates, replay, double-click protection, and close cleanup.');

// A small break in chalk must not send the pen to a different line mid-stroke.
{
 const width=372,height=498;
 const panel=new Uint8ClampedArray(width*height*4);
 for(let i=0;i<panel.length;i+=4) panel.set([14,47,30,255],i);
 const horizontal=(target,y,from,to)=>{
  for(let dy=0;dy<4;dy++)for(let x=from;x<to;x++)target.set([228,221,192,255],((y+dy)*width+x)*4);
 };
 horizontal(panel,90,45,144);horizontal(panel,90,146,295);
 horizontal(panel,300,85,215);
 const panels=[panel];
 for(let index=1;index<5;index++){
  const next=panels[index-1].slice();
  horizontal(next,120+index*30,45,295);
  // The actual references sometimes adjust existing lines between steps.
  horizontal(next,300+index*2,85,215);
  panels.push(next);
 }

 let pixels;
 const document={createElement:()=>{
  let input=panel;
  return {getContext:()=>({
   drawImage(_,x){input=panels[x/388]},
   getImageData:()=>({data:input,width,height}),
   createImageData:()=>({data:new Uint8ClampedArray(panel.length),width,height}),
   putImageData:image=>{pixels=image.data.slice()}
  })};
 }};
 const animation={};
 vm.runInNewContext(fs.readFileSync('js/drawing-reference-animation.js','utf8'),{window:animation,document});
 const lesson=animation.prepareDrawingReference({},0);
 const colorAt=(x,y)=>pixels[(y*width+x)*4];
 lesson.paint(.28);
 assert.equal(colorAt(150,91),228,'the pen continues across a chalk gap on the same line');
 assert.equal(colorAt(150,301),14,'the second line waits until the first is done');
 let previous=null,lifted=false,sawSecond=false;
 for(let time=.28*lesson.duration;time<lesson.duration;time+=16){
  const pen=lesson.paint(time/lesson.duration);
  if(!pen) lifted=true;
  if(pen&&previous) assert.ok(Math.hypot(pen.x-previous.x,pen.y-previous.y)<7,'a visible pen cannot jump across the panel');
  if(pen&&pen.y>250){assert.ok(lifted,'the pen lifts between independent lines');sawSecond=true;}
  previous=pen;
 }
 assert.ok(sawSecond);
 assert.equal(lesson.paint(1),null);
 assert.deepEqual(pixels,panel,'the completed animation is the unmodified reference panel');
 for(let index=1;index<5;index++){
  const continued=animation.prepareDrawingReference({},index);
  assert.deepEqual(pixels,panels[index-1],`step ${index+1} is initialized with the preceding panel`);
  continued.paint(0);
  assert.deepEqual(pixels,panels[index-1],`step ${index+1} starts exactly where step ${index} finished`);
  continued.paint(.5);
  assert.equal(colorAt(150,91),228,'an already drawn line stays visible');
  if(index===1){
   assert.equal(colorAt(80,151),228,'the next line is already being drawn');
   assert.equal(colorAt(285,151),14,'the far end of the next line is still waiting for the pen');
  }
  continued.paint(1);
  assert.deepEqual(pixels,panels[index],`step ${index+1} finishes at its own reference`);
 }

 // Two close lines and a guide that disappears must each have their own pass.
 panels[1]=panel.slice();
 for(let y=300;y<304;y++)for(let x=85;x<215;x++)panels[1].set([14,47,30,255],(y*width+x)*4);
 horizontal(panels[1],145,55,285);
 horizontal(panels[1],159,55,235);
 const next=animation.prepareDrawingReference({},1);
 let newChalk=0,erasedChalk=0;
 for(let time=8;time<next.duration;time+=16){
  const before=pixels;
  const tip=next.paint(time/next.duration);
  for(let y=145;y<=303;y++)for(let x=55;x<285;x++){
   const at=(y*width+x)*4;
   if(before[at]===pixels[at])continue;
   assert.ok(tip,'a visible change in either mark has a tool on the board');
   assert.ok(Math.hypot(x-tip.x,y-tip.y)<13,'each changed pixel belongs to the mark at the tip');
   if(pixels[at]===228){assert.equal(tip.erase,false);newChalk++;}
   if(pixels[at]===14){assert.equal(tip.erase,true);erasedChalk++;}
  }
 }
 assert.equal(newChalk,(230+180)*4,'both near-parallel lines are traced in full');
 assert.equal(erasedChalk,130*4,'the old guide is removed along the eraser path');
 next.paint(1);
 assert.deepEqual(pixels,panels[1]);

 // A large oval must close as one form. Its crossing guide and small details
 // belong to later passes, even though the guide touches both sides of the oval.
 panels[0]=new Uint8ClampedArray(panel.length);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const oval=Math.abs(Math.hypot((x-140)/1.15,y-125)-57)<2;
  const guide=Math.abs(y-125)<2&&x>=74&&x<=206;
  const detail=Math.hypot(x-172,y-111)<4;
  panels[0].set(oval||guide||detail?[228,221,192,255]:[14,47,30,255],(y*width+x)*4);
 }
 const phased=animation.prepareDrawingReference({},0);
 const phases=[];
 for(let time=8;time<phased.duration;time+=16){
  phased.paint(time/phased.duration);
  const phase=phased.phase;
  if(!phase||phases.at(-1)===phase)continue;
  phases.push(phase);
  if(phase==='Mindre former'){
   for(const [x,y] of [[74,125],[206,125],[140,68],[140,182]]){
    assert.equal(colorAt(x,y),228,'the outline is complete before starting the guide');
   }
   assert.equal(colorAt(140,125),14,'the guide has not been drawn across an unfinished oval');
   assert.equal(colorAt(172,111),14,'the small detail waits for its stage');
  }
 }
 assert.deepEqual(phases,['Stora former','Mindre former','Detaljer']);
 phased.paint(1);
 assert.deepEqual(pixels,panels[0]);
}
