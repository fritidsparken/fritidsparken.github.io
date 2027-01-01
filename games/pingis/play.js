(()=>{
'use strict';
const $=id=>document.getElementById(id);
const levels=['Lätt','Medel','Proffs'],keys=new Set();
let game,arena,paused=false,level=0,best=0,muted=false,dialog,flash=0;
const practiceIds=['easy','medium','pro'];
let room,side,prevLevel,oldAim,sentAt=0,frame,freshTouch=false;
let practiceResult=null,autoShown=false;
function nextPractice(id){
 const i=practiceIds.indexOf(id);
 if(i<0)return;
 buttons[i].click();start(true)
}
function showPracticeResult(){
 if(!practiceResult)return;
 window.FPRecords?.finish(practiceResult)
}
$('practiceList').onclick=()=>window.FPRecords?.open(practiceIds[level]);
$('postPractice').onclick=$('pauseRecord').onclick=showPracticeResult;
let ctx,bus,ambience,alternate=0,legacy=false;
const audio={},fallback={};
const effects={cheer:'cheer.mp3',crowd:'../strafflaggaren/sound/crowd.mp3'};
try{best=Number(localStorage.getItem('fp-pingis-record'))||0;muted=localStorage.getItem('fp-pingis-mute')==='1'}catch{}
function mix(){
 $('sound').setAttribute('aria-label',muted?'Slå på ljudet':'Stäng av ljudet');
 $('sound').setAttribute('aria-pressed',String(!muted));
 $('waves').setAttribute('d',muted?'M16 9l6 6m-6 0 6-6':'M16 8q4 4 0 8m3-11q6 7 0 14');
 const off=muted||paused||!game||document.hidden;
 if(bus)bus.gain.setTargetAtTime(off?0:.91,ctx.currentTime,.009);
 if(off)for(const a of Object.values(fallback)){a.muted=true;a.pause()}
}
function media(name,gain,rate){
 const a=fallback[name]??=new Audio(effects[name]||'data:audio/wav;base64,'+pingisClips[name]);
 a.muted=false;a.volume=gain;a.preservesPitch=false;a.playbackRate=rate;
 if(name==='crowd'){a.loop=true;if(!a.paused)return}
 else a.currentTime=0;
 a.play().catch(()=>{})
}
function sample(name,gain,rate=1){
 if(muted||paused||!game||document.hidden)return;
 if(legacy||!ctx||ctx.state!=='running'||!audio[name]){
  if(name!=='crowd'||legacy)media(name,gain,rate);
  return
 }
 const src=ctx.createBufferSource(),vol=ctx.createGain();
 src.buffer=audio[name];src.playbackRate.value=rate;src.connect(vol);vol.gain.value=gain;
 // Keep the audience centred and pan contact with the ball across the table.
 if(name!=='crowd' && name!=='cheer' && game.ball && ctx.createStereoPanner){
  const pan=ctx.createStereoPanner();
  pan.pan.value=Math.max(-.75,Math.min(.75,game.ball.x*.82));
  vol.connect(pan).connect(bus);
 }else vol.connect(bus);
 if(name==='crowd'){src.loop=true;ambience=src}
 src.start()
}
function ensureCrowd(){
 if(!ambience&&(legacy||audio.crowd))sample('crowd',.1)
}
function sound(){
 if(muted)return;
 try{
  if(!ctx&&!legacy){
   ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
   bus=ctx.createGain();bus.connect(globalThis.FPGameAudio?.output(ctx) || ctx.destination);
   // The short WAV samples ship with the game. No network or MP3 decoder on the contact path.
   for(const [name,encoded] of Object.entries(pingisClips)){
    const bytes=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0));
    const pcm=new DataView(bytes.buffer,44);
    const clip=ctx.createBuffer(1,pcm.byteLength/2,24000),data=clip.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=pcm.getInt16(2*i,true)/32768;
    audio[name]=clip
   }
   for(const [name,url] of Object.entries(effects)){
    fetch(url).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
     .then(b=>ctx.decodeAudioData(b)).then(buf=>{audio[name]=buf;ensureCrowd()})
     .catch(()=>{if(name==='crowd'&&game&&!paused&&!muted&&!document.hidden)media(name,.1,1)})
   }
   ctx.onstatechange=()=>{if(ctx.state==='running')ensureCrowd()}
  }
  if(ctx&&ctx.state!=='running')ctx.resume().then(ensureCrowd).catch(()=>{legacy=true;ensureCrowd()})
 }catch{legacy=true}
 mix();ensureCrowd()
}
function wake(){
 if(game&&!paused&&!muted&&(!ctx||ctx.state!=='running'))sound()
}
window.addEventListener('pointerdown',wake,true);
window.addEventListener('keydown',wake,true);
$('sound').onclick=()=>{
 muted=!muted;
 try{localStorage.setItem('fp-pingis-mute',muted?'1':'0')}catch{}
 sound();mix();
 if(!muted&&game)sample('tap',.65,1.12)
};
function record(){$('record').textContent='Rekord '+best+(best===1?' retur':' returer')}
function board(){
 const [a,b]=game.score;
 $('score').innerHTML=game.practice?'<span>RETURER</span><b>'+game.streak+'</b><i></i> BÄST <b>'+best+'</b>':'<span>DU</span><b>'+a+'</b><i></i><b>'+b+'</b> '+(room?'KOMPIS':'CPU');
 $('mode').textContent=(game.practice?'Träning':(a>=10&&a===b?'Lika · vinn med två':Math.max(a,b)>=10?'Matchboll':'Först till 11'))+'  ·  '+levels[level]
}
function event(e){
 if(!game)return;
 if(e==='ready'){
  // Practice always waits for the player's serve. Prompt between rallies
  // only once per session, and leave the best completed rally accessible.
  $('postPractice').hidden=!practiceResult;
  if(practiceResult?.value>=5&&!autoShown){
   autoShown=true;showPracticeResult()
  }
  board();$('call').textContent=game.server>0?'Din serve':room?'Din kompis servar':'Datorn servar';
  $('tip').textContent=game.server>0?'Tryck eller använd mellanslag för att serva':'Flytta racket dit bollen kommer'
 }
 if(e==='return'){
  if(game.practice&&game.streak>best){
   best=game.streak;try{localStorage.setItem('fp-pingis-record',best)}catch{}
  }
  board()
 }
 if(e==='hit'||e==='smash'){
  $('postPractice').hidden=true;
  $('call').textContent='';$('tip').textContent=game.hits<=1&&game.score[0]+game.score[1]<2?(game.level===2&&!game.practice?'Följ bollen i sidled':'Följ ringen och svep för att skruva'):'';
  const hard=e==='smash',near=game.direction<0;
  const clip=hard?'smash':Math.abs(game.spin)>.48?'spin':game.serving?'tap':near?'drive':'tap2';
  sample(clip,hard?.98:near?.88:.73,(near?1.18:1.04)+Math.random()*.07);
  if(e==='smash'){flash=.44;$('power').hidden=false}
 }
 if(e==='bounce'){arena.bounce(game.ball);sample(alternate++%2?'bounce':'bounce2',game.ball.z>0?.69:.58,1.54+Math.random()*.08)}
 if(e==='point'){
  if(game.practice&&game.streak>(practiceResult?.value||0)){
   practiceResult={course:practiceIds[level],value:game.streak,next:nextPractice};
   $('postPractice').textContent=$('pauseRecord').textContent='Topplista · '+game.streak+(game.streak===1?' retur':' returer')
  }
  board();$('tip').textContent='';
  $('call').textContent=game.practice?(game.streak===1?'1 retur':game.streak+' returer'):(game.winner>0?'Din poäng!':room?'Poäng till din kompis':'Poäng till datorn');
  if(game.winner>0||game.streak>5)sample('cheer',.43)
 }
 if(e==='done'&&!room)show('done')
}
function start(practice){
 practiceResult=null;autoShown=false;$('postPractice').hidden=true;
 paused=false;game=null;keys.clear();flash=0;$('power').hidden=true;
 game=new Rally(level,practice,event);
 $('menu').hidden=$('overlay').hidden=true;$('hud').hidden=$('pause').hidden=false;
 document.body.classList.add('playing');document.activeElement?.blur();arena.resize();event('ready');sound();mix()
}
function menu(){
 paused=false;game=null;keys.clear();$('menu').hidden=false;$('hud').hidden=$('pause').hidden=$('overlay').hidden=true;
 document.body.classList.remove('playing');$('help').hidden=false;record();mix()
}
function show(kind){
 if(room){keys.clear();return room.board()}
 paused=true;dialog=kind;keys.clear();mix();$('overlay').hidden=false;
 const end=kind==='done',help=kind==='help';
 $('heading').textContent=help?'Så spelar du':end?(game.score[0]>game.score[1]?'Du vann!':'Datorn vann'):'Paus';
 $('detail').innerHTML=help?
 '<p><b>Serva</b> med ett tryck eller mellanslag. Följ sedan bollen i sidled med fingret, musen eller piltangenterna. Racket slår automatiskt.</p><p><b>Skruva</b> med ett kort svep åt vänster eller höger när bollen närmar sig racket. Håll still för att slå rakt. Du kan också använda piltangenterna.</p><p><b>Sikta</b> med den ljusblå ringen på andra sidan nätet. Den närmaste ringen visar var du ska möta bollen. På Proffs visas ringarna bara i träning.</p><p><b>Smasha</b> med ett svep uppåt, ett klick eller mellanslag strax före träffen.</p><p>Först till 11 vinner. Du behöver vinna med två poäng.</p>':
 end?'<p><b>'+game.score.join(' – ')+'</b> · '+levels[level]+'</p>Längsta serie med egna returer · '+game.best:
 '<p>Flytta racket i sidled. Svep uppåt eller tryck precis innan träffen för att smasha.</p><p>'+levels[level]+' · '+(game.practice?'Träning':'Match till 11')+'</p>';
 $('resume').textContent=end?'Spela igen':game?'Fortsätt':'Tillbaka';
 $('pauseRecord').hidden=!game?.practice||!practiceResult;
 $('quit').hidden=!game;$('resume').focus({preventScroll:true})
}
function resume(){
 if(dialog==='done'){start(false);return}
 paused=false;$('overlay').hidden=true;mix();if(game)sound()
}
$('pause').onclick=()=>show('pause');$('help').onclick=()=>show('help');$('resume').onclick=resume;$('quit').onclick=menu;
$('full').hidden=!document.documentElement.requestFullscreen;
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
const buttons=[...$('levels').children];buttons.forEach((b,i)=>b.onclick=()=>{level=i;buttons.forEach((a,j)=>a.setAttribute('aria-pressed',j===i))});
$('play').onclick=()=>start(false);$('train').onclick=()=>start(true);
function action(){
 if(!game||paused)return;
 if(room){if(game.phase==='ready'&&game.server>0)$('call').textContent=$('tip').textContent='';return sendInput(true)}
 if(game.phase==='ready'&&game.server>0){$('postPractice').hidden=true;game.serve();$('call').textContent=$('tip').textContent=''}
 else game.smash()
}
let touchY=0,touchOffset=0;
function move(e,fresh=false){
 if(!game||paused||!e.isPrimary)return;
 if(room&&fresh)freshTouch=true;
 game.move((2*e.clientX/innerWidth-1)*arena.span+touchOffset,fresh);
 if(e.buttons&&touchY-e.clientY>26){if(room)sendInput(true);else game.smash();touchY=e.clientY}
}
$('court').onpointerdown=e=>{
 if(!game||paused||!e.isPrimary)return;
 $('court').setPointerCapture(e.pointerId);touchY=e.clientY;
 touchOffset=0;
 if(e.pointerType==='touch'){
  if(game.phase==='ready')touchOffset=game.user-(2*e.clientX/innerWidth-1)*arena.span;
  move(e,true)
 }else move(e);
 action()
};
$('court').onpointermove=move;
$('court').onlostpointercapture=()=>{touchOffset=0};
window.addEventListener('keydown',e=>{
 if(document.querySelector('#fp-records[open]'))return;
 if(e.code==='Space'&&e.target===$('postPractice'))return;
 if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat){if(paused&&dialog!=='done')resume();else if(game&&!paused)show('pause')}return}
 if(!game||paused)return;
 if(['ArrowLeft','ArrowRight','KeyA','KeyD','Space'].includes(e.code)){
  e.preventDefault();keys.add(e.code);if(e.code==='Space'&&!e.repeat)action()
 }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
function suspend(){keys.clear();if(game&&!paused&&!room)show('pause')}
window.addEventListener('blur',suspend);document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
let last=0,acc=0;
function loop(now){
 const dt=Math.max(0,Math.min(.066,(now-last)/1000));last=now;
 if(game&&!paused){
  const dir=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
  if(dir)game.move(game.aim+dir*dt*2.35);
  if(room){
   if(room.started()&&now-sentAt>38&&(oldAim!==game.aim||now-sentAt>1000))sendInput(false);
   game.stepPaddle(dt*game.speed);
   if(frame){
    const t=Math.min(1,(now-frame.at)/34);
    for(const key of ['x','y','z'])game.ball[key]=frame.prev[key]+t*(frame.next[key]-frame.prev[key]);
    game.bot+=Math.min(1,dt*38)*(frame.bot-game.bot)
   }
  }else{
   acc+=dt*game.speed;
   while(acc>=1/240){game.tick(1/240);acc-=1/240}
  }
  if(flash>0){flash-=dt;if(flash<=0)$('power').hidden=true}
  arena.render(game,dt)
 }
 requestAnimationFrame(loop)
}
function sendInput(tap){
 if(!room.started())return;
 const serving=game.phase==='ready'&&game.server>0;
 room.act([game.aim,+freshTouch,+(tap&&!serving),+(tap&&serving)]);
 freshTouch=false;sentAt=performance.now();oldAim=game.aim
}
function multiplayer(){
 window.FPTogether?.register({
  game:'pingis',button:$('pingTogether'),
  tracks:practiceIds.map((id,i)=>({id,label:levels[i]})),selected:()=>practiceIds[level],
  start(s){
   room=s;prevLevel=level;level=practiceIds.indexOf(s.track);
   side=s.players[0].id===s.id?1:-1;frame=null;oldAim=null;freshTouch=false;
   start(false);game.server=side;game.bot=0;game.ball.z=1.41*side;
   $('help').hidden=true;$('pause').setAttribute('aria-label','Visa spelrummet');event('ready')
  },
  go(){sendInput(false)},
  act(v){
   if(!room)return;
   const [phase,server,dir,a,b,left,right,x,y,z,spin,time,hits,target,stage,tangent,winner,serving]=v;
   const near=side===1?0:1,far=1-near;
   frame={at:performance.now(),prev:{...game.ball},next:{x:x*side,y,z:z*side},bot:side*(near===0?right:left)};
   Object.assign(game,{phase:['ready','toss','play','point','done'][phase],server:side*server,direction:dir*side,
    score:near===0?[a,b]:[b,a],spin:side*spin,time,hits,target:side*target,stage:['own','other','receive'][stage],
    tangent:()=>side*tangent,winner:winner*side,serving:!!serving,swings:[v[18+near],v[18+far]]});
   game.contact=[near,far].map(i=>{
    const j=20+i*5;
    return {x:v[j]*side,y:v[j+1],spin:v[j+2]*side,yaw:v[j+3],smash:!!v[j+4]}
   });
   for(const n of v.slice(30)){
    if(n===0||n===1||n===2)game.resetStroke();
    event(['ready','hit','smash','bounce','point','done'][n])
   }
   if(game.score.join()!==game.lastScore){board();game.lastScore=game.score.join()}
  },
  stop(){room=null;level=prevLevel;frame=null;$('pause').setAttribute('aria-label','Pausa');menu()}
 })
}
record();mix();
buildArena($('court')).then(a=>{
 arena=a;a.render(new Rally(0,false,()=>{}),0);$('play').disabled=$('train').disabled=false;
 $('play').querySelector('span').textContent='Spela match';multiplayer();requestAnimationFrame(loop)
}).catch(err=>{console.error(err);$('play').querySelector('span').textContent='Ladda om';$('play').disabled=false;$('play').onclick=()=>location.reload();$('intro').textContent='Arenan kunde inte laddas. Kontrollera anslutningen och att WebGL är aktiverat.'})
})();