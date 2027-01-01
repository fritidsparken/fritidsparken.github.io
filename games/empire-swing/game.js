(()=>{
'use strict';
const ui=Object.create(null),$=id=>ui[id]||(ui[id]=document.getElementById(id));
const update=(id,value)=>{const node=$(id);if(node.textContent!==String(value))node.textContent=value};
const T=window.THREE,state=new Swing(true),recorder=window.makeRecorder?.();
const pad=[$('back'),$('forward')];
const keys={ArrowUp:1,KeyW:1,ArrowDown:-1,KeyS:-1};
const pressed=new Map();
let sync=()=>{},pressStart=0,active=0,started=false,audio,time=0,noticeUntil=0,goal=false;
let best=0,saved=0,lastSaved=0,longJump=0,jump=null,replay=false;
let session=null,tries=0,pending=false,menuMap,disposeRound,generation=0;
const towerNY=$('sil').getAttribute('d');
const recordLabel=document.querySelector('.record-label');
const mode=name=>{document.body.dataset.mode=name};
const running=()=>started&&(!session||session.started());
const playing=()=>running()&&!jump;
let shownEstimate=-1,previousHeight=-1,prevDirection=0;
const format=metres=>metres.toFixed(1).replace('.',',');
function read(key){try{return localStorage.getItem('empireSwing'+key)}catch{return null}}
function write(key,value){try{localStorage.setItem('empireSwing'+key,value)}catch{}}
const maps={
  stockholm:{name:'Stockholm',height:121,target:'Eclipse',record:'StockholmRecord'},
  paris:{name:'Paris',height:330,target:'Eiffeltornet',record:'ParisRecord'},
  ny:{name:'New York',height:443,target:'Empire State Building',record:'Record'}
};
const params=new URLSearchParams(location.search);
const requested=params.get('bana'),savedMap=read('Map');
const known=id=>Object.prototype.hasOwnProperty.call(maps,id);
let map=known(requested)?requested:known(savedMap)?savedMap:'stockholm';
// Consume the one-shot rider parameter before launching. Reloading or
// sharing the resulting ?bana= link should still open the selection screen.
const nextRider=params.get('startaMed');
const direct=!location.hash.startsWith('#rum=')&&known(requested)&&(nextRider==='leo'||nextRider==='mila');
let person=direct?nextRider:read('Player')==='leo'?'leo':'mila';
if(direct){
  const address=new URL(location.href);
  address.searchParams.delete('startaMed');
  history.replaceState(history.state,'',address);
}
let recordKey,distKey,summit;
function select(){
  document.querySelectorAll('[data-map],[data-person]').forEach(b=>{
    b.setAttribute('aria-pressed',String(b.dataset.map===map||b.dataset.person===person));
  });
  const base=map+'-'+person;
  $('smallCover').srcset=base+'-mobile.webp?v=saltsjon5';$('cover').src=base+'-cover.webp?v=saltsjon5';
}
document.querySelectorAll('[data-map],[data-person]').forEach(b=>b.onclick=()=>{
  if(b.dataset.map)map=b.dataset.map;
  if(b.dataset.person)person=b.dataset.person;
  select();
});
select();
function save(){
  if(session||!recordKey||best<=saved)return;
  best=Math.max(best,Number(read(recordKey))||0);
  write(recordKey,best);saved=best;lastSaved=time;
}
function notice(msg,duration=2.65){
  $('award').textContent=msg;
  $('award').classList.add('on');
  noticeUntil=time+duration;
}
function event(type,value) {
  if(type==='turn'){
    if(audio)audio.clink(Math.min(1,.17+value/350));
    save();
  }
  if(type==='summit'&&!goal){
    goal=true;notice('Över '+maps[map].target+'!');
  }
  if(type==='loop'){
    notice(value===1?'Hela vägen runt!':value+' varv',1.8);
    if(audio)audio.clink(.57);
  }
}
function hop(){
  if(!playing())return;
  releaseAll();hud();save();
  replay=false;jump=new JumpFlight(state);
  $('longest').textContent=Math.round(jump.speed*3.6)+' km/h vid hoppet';$('cameraName').textContent='DRÖNARE';
  $('measure').textContent='HOPPLÄNGD';$('distance').textContent='0,0';
  playClink(.48);
  mode('flight');
  if(!session){
    window.SwingScores?.prepare();
    recorder?.start($('game'),map,person);
  }
}
function land(){
  mode('land');$('measure').textContent='DU FLÖG';
  audio?.landing(jump.speed);
  if(session){
    // Keep an attempt pending until the server has replayed and confirmed it.
    const proof=state.proof();
    pending=true;
    $('again').disabled=true;
    update('again','Mäter hoppet …');
    update('longest','Hopp '+(tries+1)+' av 3');
    if(proof===null)retryHop();
    else session.finish(Math.round(jump.total*10),proof);
    return;
  }
  const score=Math.round(jump.total*10)/10;
  longJump=Math.max(longJump,Number(read(distKey))||0);
  const win=!replay&&score>longJump;
  if(win){longJump=score;write(distKey,longJump)}
  $('longest').textContent=win?'Nytt hopprekord!':'Hopprekord '+format(longJump)+' m';
  if(!replay)window.SwingScores?.landed(map,Math.round(jump.total*10),state.proof());
}
function acceptHop(count,dm){
  if(!session||!pending||count!==tries+1)return;
  pending=false;tries=count;
  update('longest','Hopp '+tries+' av 3 · Ditt bästa '+format(dm/10)+' m');
  update('best',format(dm/10));
  $('again').disabled=tries===3;
  update('again',tries===3?'Tre hopp klara!':'Nästa hopp · '+(tries+1)+'/3');
}
function retryHop(){
  if(!session||!pending)return;
  pending=false;
  update('longest','Hoppet kunde inte mätas.');
  update('again','Gör om hopp '+(tries+1));
  $('again').disabled=false;
}
// Capture the speed on contact, not on finger lift. Also support keyboard
// and assistive technologies that dispatch a click without a pointer event.
$('hop').addEventListener('pointerdown',e=>{
  if(e.button===0){e.preventDefault();hop()}
});
$('hop').addEventListener('click',hop);
$('again').onclick=()=>{
  if(!jump||jump.landTime<0||pending||tries>=3||!running())return;
  sync();recorder?.reset();jump=null;goal=false;noticeUntil=0;
  Object.assign(state,new Swing(true));pressed.clear();control();mode('swing');hud();
};
$('rewind').onclick=()=>{
  if(session||!jump||jump.landTime<0)return;
  sync();replay=true;jump.sample(0);
  $('cameraName').textContent='REPRIS';$('longest').textContent=Math.round(jump.speed*3.6)+' km/h vid hoppet';
  $('measure').textContent='HOPPLÄNGD';$('distance').textContent='0,0';
  mode('flight');
};
function leaveCity(next){
  if(session)return session.leave();
  releaseAll();recorder?.reset();started=false;audio?.ctx.close().catch(()=>{});
  // Release the two render targets and the entire city when changing maps.
  if(!next)return location.reload();
  const address=new URL(location.href);
  address.searchParams.set('bana',next);
  address.searchParams.set('startaMed',person);
  location.replace(address);
}
document.querySelectorAll('.choose-again').forEach(button=>button.onclick=()=>leaveCity());
$('scoresNext')?.addEventListener('click',e=>{
  const button=e.target.closest('button[data-play-city]');
  const next=button?.dataset.playCity;
  if(!started||!jump||jump.landTime<0||!known(next)||next===map||button.disabled)return;
  leaveCity(next);
});
let soundOff=read('Muted')==='1';
const soundButton=document.createElement('button');
soundButton.type='button';
soundButton.className='games-link';
soundButton.style.cssText='position:absolute;right:0;top:calc(100% + 10px);margin:0';
function showSound(){
  soundButton.title=soundOff?'Slå på ljudet':'Stäng av ljudet';
  soundButton.setAttribute('aria-label','Ljud');
  soundButton.setAttribute('aria-pressed',String(!soundOff));
  soundButton.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z '+(soundOff?'M16 9l6 6M22 9l-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14')+'"/></svg>';
}
showSound();
soundButton.addEventListener('click',e=>{
  soundOff=!soundOff; write('Muted',soundOff?'1':'0'); showSound();
  audio?.mix.gain.setTargetAtTime(soundOff?0:1,audio.ctx.currentTime,.012);
  if(!soundOff)playClink(.3);
  if(e.detail)soundButton.blur();
});
document.querySelector('#stage header')?.append(soundButton);
// Air, bearing and metal-chain noises vary with the speed of the swing.
function sound(){
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return;
  const ctx=new AC(),mix=ctx.createGain();
  mix.gain.value=soundOff?0:1;
  mix.connect(globalThis.FPGameAudio?.output(ctx) || ctx.destination);
  const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  function air(freq,q){
    const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),v=ctx.createGain();
    src.buffer=noise;src.loop=true;f.type='lowpass';f.frequency.value=freq;f.Q.value=q;
    v.gain.value=0;src.connect(f).connect(v).connect(mix);src.start(0,Math.random()*2);
    return {f,v};
  }
  const low=air(155,.6),hi=air(890,.4);
  return {ctx,mix,update(spd){
      const k=Math.min(spd/130,1),t=ctx.currentTime;
      low.v.gain.setTargetAtTime(.017+.63*k,t,.12);
      hi.v.gain.setTargetAtTime(.005+.11*k*k,t,.08);
      hi.f.frequency.setTargetAtTime(420+k*1140,t,.08);
    },
    landing(speed){
      // Sole contact, weight transfer and the two shortening recovery steps.
      // Filter the existing wind buffer into a soft wood or gravel impact.
      const force=.56+.44*Math.min(1,speed/52);
      for(const [offset,strength] of [[0,1],[.218,.61],[.514,.36]]){
        const t=ctx.currentTime+offset;
        const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain();
        source.buffer=noise;filter.type='lowpass';filter.Q.value=map==='stockholm'?3.4:1.75;
        filter.frequency.setValueAtTime(map==='paris'?1450:790,t);
        filter.frequency.exponentialRampToValueAtTime(map==='stockholm'?103:166,t+.036);
        amp.gain.setValueAtTime(.0001,t);
        amp.gain.exponentialRampToValueAtTime(.59*strength*force,t+.006);
        amp.gain.exponentialRampToValueAtTime(.0001,t+.24);
        source.connect(filter).connect(amp).connect(mix);
        source.start(t,.2+offset*2);source.stop(t+.25);
      }
    },
    clink(level){
      for(const dt of [0,.072]){
        const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),v=ctx.createGain(),t=ctx.currentTime+dt;
        s.buffer=noise;f.type='bandpass';f.frequency.value=1650+Math.random()*1450;f.Q.value=10;
        v.gain.setValueAtTime(.22*level,t);v.gain.exponentialRampToValueAtTime(.0001,t+.21);
        s.connect(f).connect(v).connect(mix);
        s.start(t,Math.random());s.stop(t+.22);
      }
    }};
}
function control(){
  active=0;
  pressed.forEach(v=>active=v);
  pad.forEach(b=>b.classList.toggle('pressed',Number(b.dataset.d)===active));
}
function playClink(level){
  if(soundOff)return;
  try{
    if(!audio)audio=sound();
    if(audio?.ctx.state==='suspended')audio.ctx.resume().catch(()=>{});
    audio?.clink(level);
  }catch{}
}
function press(id,d){
  if(!playing())return;
  sync();
  if(active!==d)playClink(.36);
  state.stroke=0;pressStart=time;pressed.delete(id);pressed.set(id,d);control();
}
function release(id,allowTap=true){
  if(!pressed.has(id))return;
  sync();
  const d=pressed.get(id);
  pressed.delete(id);control();
  if(allowTap&&!active&&time-pressStart<.34)state.tap(d);
}
function releaseAll(){sync();state.stroke=0;pressed.clear();control();save()}
pad.forEach(el=>{
  el.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    e.preventDefault();el.setPointerCapture(e.pointerId);press(e.pointerId,+el.dataset.d);
  });
  el.addEventListener('pointermove',e=>{
    if(!pressed.has(e.pointerId))return;
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('button[data-d]');
    if(target&&+target.dataset.d!==pressed.get(e.pointerId))press(e.pointerId,+target.dataset.d);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])
    el.addEventListener(name,e=>release(e.pointerId,name==='pointerup'));
  el.addEventListener('click',e=>{
    if(playing()&&e.detail===0&&!active)state.tap(+el.dataset.d);
  });
  el.addEventListener('contextmenu',e=>e.preventDefault());
});
function key(e,down){
  if(!playing()||e.ctrlKey||e.altKey||e.metaKey||e.target===soundButton&&e.code==='Space')return;
  if(e.code==='Space'){e.preventDefault();if(down&&!e.repeat)hop();return}
  const n=keys[e.code]||(['Space','Enter'].includes(e.code)?Number(e.target?.dataset?.d):0);
  if(!n||e.ctrlKey||e.altKey||e.metaKey)return;
  e.preventDefault();
  if(!e.repeat){if(down)press(e.code,n);else release(e.code);}
}
addEventListener('keydown',e=>key(e,true));
addEventListener('keyup',e=>key(e,false));
addEventListener('blur',releaseAll);
addEventListener('pagehide',releaseAll);
document.addEventListener('visibilitychange',()=>{
  sync();
  if(document.hidden){releaseAll();audio?.ctx.suspend().catch(()=>{})}
  else if(audio)audio.ctx.resume().catch(()=>{});
});
function hud(){
  const height=state.height, h=Math.round(height),speed=Math.round(state.speed*3.6);
  if(+$('height').textContent!==h)$('height').textContent=h;
  if(+$('speed').textContent!==speed)$('speed').textContent=speed;

  if(height>=summit&&!goal)event('summit');
  const estimated=Math.round(JumpFlight.launch(state));
  if(shownEstimate!==estimated){
    shownEstimate=estimated;
    update('estimate','≈ '+estimated+' m');
  }
  if(state.direction!==prevDirection){
    prevDirection=state.direction;
    pad.forEach(b=>b.classList.toggle('cue',Number(b.dataset.d)===prevDirection));
  }
  $('tips').style.opacity=state.running&&state.time>5.8?'0':'1';
  if(time>noticeUntil)$('award').classList.remove('on');
  if(!session&&h>best){best=h;update('best',best)}
  if(time-lastSaved>1)save();
  // Avoid rebuilding an entire SVG clip path on every animation callback.
  if((Math.abs(height-previousHeight)<.22&&height!==0)||height===previousHeight)return;
  previousHeight=height;
  const level=height<summit?height/summit:1+(height-summit)/(886-summit),t=Math.max(0,Math.min(1,(level-.83)/.18)),mix=t*t*(3-2*t);
  const a=1-.51*mix,b=.49*mix;
  const pct=Math.min(1,level)*a+Math.max(0,level-1)*.51;
  $('baseTower').setAttribute('transform','translate('+(30*(1-a))+' '+(215*(1-a))+') scale('+a+')');
  $('extraTower').setAttribute('opacity',mix);
  $('extraTower').setAttribute('transform','translate('+(30*(1-b))+' 0) scale('+b+')');
  $('rise2').setAttribute('transform','translate(0 '+(213*(2-Math.max(1,level)))+')');
  update('target',mix<.5?summit+' m':'886 m');
  $('reading').style.top=(100-99*pct)+'%';
  $('rise').setAttribute('transform','translate(0 '+(213*(1-Math.min(1,level)))+')');
  $('target').parentElement.style.opacity=pct>.87||mix>.05&&mix<.92?'0':'1';
}
async function loadAsset(name) {
  if(name.endsWith('.bin')){
    const res=await fetch(name);
    if(!res.ok)throw Error('Modellen kunde inte laddas');
    return await res.arrayBuffer();
  }
  const img=await new T.TextureLoader().loadAsync(name);
  img.anisotropy=name==='sky.webp'?1:4;
  return img;
}
async function build3D(canvas,context,current){
  const r=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false,powerPreference:'high-performance'});
  // A device can expose WebGL 2 but reject a material program. Stop the
  // first paint in that case so the compatibility renderer can take over.
  r.debug.onShaderError=(gl,program)=>{
    throw Error('WebGL shader: '+(gl.getProgramInfoLog(program)||'link failed'));
  };
  const mobile=matchMedia('(pointer:coarse)').matches;
  const constrained=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4;
  const limit=constrained?1:2;
  let aspect,step=constrained?.84:1,lastChange=0,busy=0,spare=0,overloaded=0;
  let previousWidth=0,previousHeight=0,disposed=false;
  function resize(){
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);aspect=w/h;
    const budget=constrained?860000:mobile?1370000:2200000;
    const density=Math.min(Math.sqrt(budget/(w*h)),devicePixelRatio||1,2.4)*step;
    const W=Math.max(2,2*Math.round(w*density*.5)),H=Math.max(2,2*Math.round(h*density*.5));
    if(W===previousWidth&&H===previousHeight)return;
    previousWidth=W;previousHeight=H;
    // Keep an even framebuffer size for hardware video encoders. Size the
    // drawing buffer once, avoiding a second allocation via setPixelRatio.
    r.setSize(W,H,false);
  }
  let total=0;
  const loading=n=>{if(current())$('loading').style.width=n+'%'};
  const files={sky:'sky.webp',portrait:person+'.webp',...(map==='ny'?
    {walls:'walls.webp',roofs:'roofs.webp',empire:'empire.bin'}:map==='stockholm'?
    {sthlmWall:'sthlm-wall.webp',deck:'deck.webp'}:{parisWall:'paris-wall.webp'})};
  const assets={map,person};
  const entries=Object.entries(files);
  await Promise.all(entries.map(async ([key,name])=>{
    assets[key]=await loadAsset(name);loading(8+ ++total*51/entries.length);
  }));
  assets.portrait.colorSpace=T.SRGBColorSpace;
  await new Promise(resolve=>requestAnimationFrame(resolve));
  const engine=await makeEmpireScene(r,assets,limit,loading);
  function draw(time,jump){
    engine.paint(time,state.a,state.pose,state.speed,aspect,'all',false,jump);
  }
  // Warm the otherwise invisible flight and landing materials before the
  // controls are enabled. Small frames compile the same pipelines.
  const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  r.setSize(144,100,false);aspect=1.44;
  const warm=new JumpFlight(state);
  warm.sample(warm.duration+.16);
  draw(0,warm);
  await next();
  engine.paint(.01,-.65,-.7,62,aspect);
  loading(97);await next();
  engine.reset();resize();
  draw(time,null);
  if(context.isContextLost()||context.getError()!==context.NO_ERROR)throw Error('WebGL initialization failed');
  r.debug.onShaderError=null;
  addEventListener('resize',resize);
  canvas.addEventListener('webglcontextlost',e=>{if(disposed)return;e.preventDefault();started=false;releaseAll()});
  canvas.addEventListener('webglcontextrestored',()=>{
    if(disposed)return;
    r.shadowMap.autoUpdate=false;
    engine.reset();resize();started=true;
  });
  return {draw,dispose(){
    disposed=true;removeEventListener('resize',resize);
    r.dispose();r.forceContextLoss();
  },adapt(sample,dt,time){
    // Step down quickly during sustained pressure. Recover slowly so a
    // glance at open sky cannot cause resolution oscillation in the park.
    busy=sample>23.5?busy+dt:Math.max(0,busy-dt*1.7);
    spare=sample<18?spare+dt:0;
    overloaded=step<=.55&&sample>55?overloaded+dt:0;
    if(overloaded>2.2)return true;
    if(time-lastChange<.72)return false;
    const prev=step;
    if(busy>(sample>38?.28:.78))step=Math.max(.50,step-(sample>38?.20:.105));
    else if(spare>6.5&&time-lastChange>6.5)step=Math.min(1,step+.085);
    if(step!==prev){
      engine.fx.quality.value=Math.min(limit,step<.72?0:step<.92?1:2);
      resize();busy=spare=0;lastChange=time;
    }
    return false;
  }};
}
async function main(current){
  let canvas=$('game'),renderer,clock,raf;
  const context=T&&canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance',failIfMajorPerformanceCaveat:true});
  if(context){
    try{
      renderer=await build3D(canvas,context,current);
    }catch(error){
      console.warn('3D',error);
      context.getExtension('WEBGL_lose_context')?.loseContext();
      if(!current())return;
      const next=canvas.cloneNode(false);canvas.replaceWith(next);ui.game=canvas=next;
      renderer=null;
    }
  }
  if(!renderer){
    $('loading').style.width='47%';
    renderer={draw:await makeLite(canvas,state,map,person)};
  }
  let switching=false,backup=null;
  function dispose(){
    cancelAnimationFrame(raf);clearInterval(clock);
    renderer.dispose?.();renderer.draw.dispose?.();backup?.draw.dispose?.();
  }
  // The host can return to the lobby while a slow device is loading.
  if(!current()){dispose();return}
  disposeRound=dispose;
  async function prepareBackup(){
    // If even half resolution is too slow, preload the compatibility view
    // offscreen. Switch only on a complete frame and never during recording.
    switching=true;
    const next=canvas.cloneNode(false);
    try{
      const draw=await makeLite(next,state,map,person);
      if(!current())draw.dispose?.();else backup={next,draw};
    }
    catch(error){console.warn('Reservläge',error)}
  }
  function draw(){
    if(backup&&!jump){
      backup.draw(time,null);
      renderer.dispose();canvas.replaceWith(backup.next);
      ui.game=canvas=backup.next;renderer={draw:backup.draw};backup=null;
      ensureClock();return;
    }
    renderer.draw(time,jump);
    if(jump){
      if(!session)recorder?.frame(jump,avg);
      update('distance',format(jump.distance));
    }else hud();
  }
  let avg=19;
  if(!renderer.adapt)draw();else hud();
  $('loading').style.width='100%';
  let then=performance.now(),painted=then;
  // Flush partial movement before acting on a press. Switching apps pauses time.
  sync=()=>{
    const now=performance.now(),dt=(now-then)*.001;
    then=now;
    if(document.hidden||!running()){
      // Releasing a key over the reconnect dialog may not reach the game.
      if(pressed.size){pressed.clear();control()}
      return;
    }
    if(dt<=0||dt>2)return;
    time+=dt;
    if(jump){
      const flying=jump.landTime<0;
      jump.sample(jump.elapsed+dt);
      if(flying&&jump.landTime>=0)land();
    }else state.step(dt,active,event);
  };
  function render(){
    sync();
    const delta=then-painted;
    if(!started||document.hidden||delta<6)return;
    painted=then;
    audio?.update(jump?jump.velocity:state.speed);
    draw();
    const ms=Math.min(120,delta);
    avg+=(1-Math.exp(-ms/355))*(ms-avg);
    if(renderer.adapt?.(avg,ms*.001,time)&&!switching&&!jump)prepareBackup();
  }
  function frame(){if(current()){render();raf=requestAnimationFrame(frame)}}
  $('load').setAttribute('aria-hidden','true'); $('load').classList.add('done');
  started=true;mode('swing');
  raf=requestAnimationFrame(frame);
  function ensureClock(){
    clock=setInterval(()=>{
      if(!document.hidden&&performance.now()-painted>40)render();
    },22);
  }
  if(!renderer.adapt)ensureClock();
}
async function begin(){
  const id=++generation,current=()=>id===generation;
  $('begin').disabled=true;
  $('load').className='';$('load').removeAttribute('aria-hidden');
  $('loading').style.width='5%';
  const paris=map==='paris',city=maps[map].name;
  if(!session&&known(requested)&&requested!==map){
    const address=new URL(location.href);address.searchParams.set('bana',map);
    history.replaceState(null,'',address);
  }
  if(!session){write('Map',map);write('Player',person)}
  recordKey=maps[map].record;distKey='Jump-'+map;summit=maps[map].height;
  best=saved=session?0:Number(read(recordKey))||0;
  recordLabel.textContent=session?'BÄSTA HOPP':'HÖJDREKORD';
  $('best').textContent=best;
  $('location').textContent=city.toUpperCase();
  $('game').setAttribute('aria-label','Gunga i '+city+' med '+(person==='leo'?'Leo':'Mila'));
  $('sil').setAttribute('d',towerNY);
  $('sil').removeAttribute('fill-rule');$('sil').removeAttribute('clip-rule');
  if(map==='stockholm'){
    $('sil').setAttribute('d','M11 214L14 204H22V67L18 60L2 66L0 61L17 50H22V31H16L21 23L24 15L28 12L30 1L32 12L36 15L39 23L44 31H38V50H43L60 61L58 66L42 60L38 67V204H46L49 214Z');
  }else if(paris){
    $('sil').setAttribute('d','M1 214Q11 185 15 160H12V153H16Q21 129 23 98H20V91H23L27 32H25V27H28L30 1L32 27H35V32H33L37 91H40V98H37Q39 129 44 153H48V160H45Q49 185 59 214H46Q30 144 14 214ZM24 153H36L30 104Z');
    $('sil').setAttribute('fill-rule','evenodd');
    $('sil').setAttribute('clip-rule','evenodd');
  }
  $('loadText').textContent='Bygger '+city;
  mode('loading');
  try{await main(current)}catch(e){
    if(!current())return;
    if(session)throw e;
    console.error(e);
    $('loadText').textContent='Det gick inte att ladda '+city+'. Försök igen.';
    $('load').className='error';
  }
}
function stopMatch(){
  if(!session)return;
  generation++;started=false;sync=()=>{};
  disposeRound?.();disposeRound=null;
  const canvas=$('game'),next=canvas.cloneNode(false);
  canvas.replaceWith(next);ui.game=next;
  audio?.ctx.close().catch(()=>{});audio=null;
  recorder?.reset();pressed.clear();control();
  jump=null;replay=goal=pending=false;
  recordKey=distKey=null;
  time=lastSaved=best=saved=longJump=noticeUntil=tries=prevDirection=0;
  shownEstimate=previousHeight=-1;
  Object.assign(state,new Swing(true));
  $('begin').disabled=$('again').disabled=false;
  $('award').classList.remove('on');update('again','Gunga igen');
  session=null;map=menuMap;select();
  document.body.classList.remove('in-room');mode('menu');
}
addEventListener('DOMContentLoaded',()=>{
  if(!window.FPTogether)return;
  window.FPTogether.register({
    game:'empire-swing',button:$('together'),
    tracks:Object.entries(maps).map(([id,m])=>({id,label:m.name})),selected:()=>map,
    start(match){
      stopMatch();menuMap=map;map=match.track;session=match;
      document.body.classList.add('in-room');
      return begin();
    },
    accepted:acceptHop,invalid:retryHop,stop:stopMatch
  });
  $('together').hidden=false;
});
$('begin').onclick=begin;
if(direct)begin();
})();
