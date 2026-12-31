// Behavioral contract for all lessons, using a deterministic animation clock.
// Preview, finished canvases, and animation all use the same clean paths.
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
vm.runInNewContext(fs.readFileSync('ritskolan/motiv.js','utf8'),{window});
const registry=site.slice(site.indexOf('const drawingAnimals='),site.indexOf('function drawingGuideSprite'));
const ids=vm.runInNewContext(registry+'drawingAnimals.map(a=>a.id)',{window});
// Rendering the home search thumbnail and launching it must agree on ID.
const gallery=site.slice(site.indexOf('function drawingGuideSprite('),site.indexOf('function pearlSvg('));
const calls=[];
const location={origin:'https://fritidsparken.se',assign:url=>calls.push(url),replace:url=>calls.push(url)};
const home=vm.createContext({window,location,URL});
vm.runInContext(registry+gallery,home);
assert.equal(ids.length,63);
for(const id of ids){
 const html=vm.runInContext('drawingGuideSprite(drawingAnimals.find(a=>a.id==='+JSON.stringify(id)+'),"finished")',home);
 assert.ok(html.includes('data-drawing-guide="'+id+'"'),id+' has a thumbnail');
 assert.ok(!html.includes('undefined'),id+' has a name');
 home.openRitSchool(id);
 assert.equal(calls.pop(),location.origin+'/ritskolan/?motiv='+encodeURIComponent(id));
}
home.openRitSchool(null,true);
assert.equal(calls.pop(),location.origin+'/how-to-draw/');
vm.runInNewContext(fs.readFileSync('js/drawing-line-plans.js','utf8'),{window});
assert.deepEqual(Object.keys(window.drawingLinePlans).sort(),[...ids].sort(),'every motif has a clean contour plan');
for(const [id,[outline,groups]] of Object.entries(window.drawingLinePlans)){
 assert.ok(outline.length&&groups.length===4&&groups.every(group=>group.length),id+' has four complete line stages');
 const paths=groups.flat().map(entry=>typeof entry==='number'?outline[entry]:entry);
 assert.ok(paths.every(path=>typeof path==='string'&&Buffer.from(path,'base64').length>=4),id+' has valid paths');
 assert.equal(new Set(paths).size,paths.length,id+' does not draw the same path twice');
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
  assert.equal(t.cards()[i].tagName,'canvas',id+' uses the shared drawing canvas');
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
assert.equal(ids.length,63);console.log('PASS: all 63 search thumbnails and lesson URLs; 63 motifs × 5 steps, pause gates, replay, double-click protection, and close cleanup.');

// The same finished drawing is used on the guide sprite, playback, and thumbnail.
function canvas(){
 const context={
  beginPath(){this.path=[]},
  moveTo(x,y){this.path.push({x,y})},lineTo(x,y){this.path.push({x,y})},
  stroke(){this.lastStroke=this.path.slice()},closePath(){},
  clearRect(){this.draws=[]},drawImage(source,...args){(this.draws??=[]).push({source,args})},
  createRadialGradient(){return {addColorStop(){}}},
  roundRect(){},arc(){},fill(){},fillText(){},save(){},restore(){},
  getImageData(x,y,width,height){
   const data=new Uint8ClampedArray(width*height*4);
   const grid=width===93;
   const final=this.draws?.at(-1)?.args[0]===4*388;
   if(grid||final){
    for(let row=0;row<height;row++)for(let col=0;col<width;col++){
     if(row<height*.15||row>height*.7)continue;
     if(col>=width*.1&&col<width*.44)data.set([209,51,54,255],(row*width+col)*4);
     if(col>=width*.61&&col<width*.8)data.set([75,136,224,255],(row*width+col)*4);
    }
   }
   return {data};
  },
  putImageData(frame){this.colored=frame.data.slice()}
 };
 return {dataset:{},getContext:()=>context,closest:()=>true};
}
const encode=(start,steps)=>Buffer.from([...start,...steps]).toString('base64');
const shape=encode([0,24,90],[0xc8,0xc8,0x8c,0x8c,0x48,0x48,0x84,0x84]);
const secondary=encode([0,80,170],[0xc8,0xc8,0xc8,0xc8]);
const detail=encode([0,90,200],[0xc8,0xcc]);
const fineDetail=encode([0,120,204],[0x8c,0x8b,0xcb]);
const secondShape=encode([0,140,110],[0xc8,0x8c,0x48,0x84]);
const program={drawingLinePlans:{fixture:[[shape],[[0,secondShape],[secondary],[detail],[fineDetail]]]}};
vm.runInNewContext(fs.readFileSync('js/drawing-reference-animation.js','utf8'),{
 window:program,document:{createElement:canvas},atob
});
const sourcePicture=canvas();
for(const [mode,expected] of [['finished',372],['steps',1924]]){
 const sprite=canvas();
 sprite.dataset={drawingGuide:'fixture',drawingView:mode};
 assert.equal(program.renderCleanDrawingGuide(sprite,sourcePicture),true);
 assert.equal(sprite.width,expected);
 const exampleCount=mode==='steps'?5:1;
 assert.equal(sprite.getContext().draws.length,exampleCount);
 if(mode!=='steps')continue;
 const intro=program.prepareDrawingReference(sprite,0);
 const tip=intro.paint(40/intro.duration);
 assert.ok(tip);
 assert.deepEqual({...tip},intro.canvas.getContext().lastStroke.at(-1),'the tip is the current stroke endpoint');
 intro.paint(170/intro.duration);
 assert.equal(intro.paint(245/intro.duration),null,'the tip lifts before a separate line starts');
 assert.ok(intro.paint(320/intro.duration).x>=140,'the later motion starts on the second shape');
 const labels=['Stora former','Mindre former','Detaljer','Sista detaljerna','Färgläggning'];
 for(let index=0;index<5;index++){
  const playing=program.prepareDrawingReference(sprite,index);
  assert.equal(playing.phase,labels[index]);
  if(index){
   assert.deepEqual(playing.canvas.getContext().draws.at(-1).args,[(index-1)*388,0,372,498,0,0,372,498]);
   assert.equal(playing.paint(0),null);
  }
  if(index===3){
   const tip=playing.paint(40/playing.duration);
   assert.ok(tip&&tip.x>=120&&tip.y>204,'step four draws its own previously undrawn detail');
  }
  if(index===4){
   const colorAt=(x,y)=>playing.canvas.getContext().colored[(y*372+x)*4+3];
   assert.equal(playing.paint(.48),null);
   assert.equal(colorAt(70,143),255,'the first section is already being colored');
   assert.equal(colorAt(250,143),0,'the second area waits for its own coloring pass');
   playing.paint(.96);
   assert.equal(colorAt(250,143),255,'the second area fills later');
  }
  assert.equal(playing.paint(1),null);
  assert.equal(playing.canvas.getContext().draws.at(-1).source,sprite);
  assert.deepEqual(playing.canvas.getContext().draws.at(-1).args,[index*388,0,372,498,0,0,372,498]);
 }
}
console.log('PASS: clean plans have no repeated paths; playback follows its own stroke, lifts between marks and matches each preview.');
