(()=>{
'use strict';
const $=id=>document.getElementById(id);
const levels=['Lätt','Medel','Proffs'],keys=new Set();
let game,arena,paused=false,level=0,best=0,muted=false,ctx,bus,crowd,dialog,flash=0;
const audio={},assets={hit:'../minigolf/assets/audio/putt-2.mp3',bounce:'../minigolf/assets/audio/impact-1.mp3',crowd:'../strafflaggaren/sound/crowd.mp3',applause:'../strafflaggaren/sound/applause.mp3'};
try{best=Number(localStorage.getItem('fp-pingis-record'))||0;muted=localStorage.getItem('fp-pingis-mute')==='1'}catch{}
function mix(){
 $('sound').setAttribute('aria-label',muted?'Slå på ljudet':'Stäng av ljudet');
 $('waves').setAttribute('d',muted?'M16 9l6 6m-6 0 6-6':'M16 8q4 4 0 8m3-11q6 7 0 14');
 if(bus)bus.gain.value=muted||paused||!game?0:.8
}
function sample(name,gain,rate=1){
 if(!audio[name]||muted)return;
 const src=ctx.createBufferSource(),vol=ctx.createGain();
 src.buffer=audio[name];src.playbackRate.value=rate;src.connect(vol);vol.connect(bus);vol.gain.value=gain;
 if(name==='crowd'){src.loop=true;crowd=src}
 if(name==='applause'){vol.gain.setTargetAtTime(0,ctx.currentTime+1,.32);src.start();src.stop(ctx.currentTime+2.6)}else src.start()
}
function sound(){
 if(muted)return;
 try{
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)();bus=ctx.createGain();bus.connect(ctx.destination);
   for(const [name,url] of Object.entries(assets))fetch(url).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(buf=>{audio[name]=buf;if(name==='crowd'&&!crowd)sample('crowd',.085)}).catch(()=>{})
  }
  ctx.resume().catch(()=>{});if(audio.crowd&&!crowd)sample('crowd',.085)
 }catch{}
 mix()
}
$('sound').onclick=()=>{muted=!muted;try{localStorage.setItem('fp-pingis-mute',muted?'1':'0')}catch{}sound();mix()};
function record(){$('record').textContent='Rekord '+best+(best===1?' retur':' returer')}
function board(){
 const [a,b]=game.score;
 $('score').innerHTML=game.practice?'<span>RETURER</span><b>'+game.streak+'</b><i></i> BÄST <b>'+best+'</b>':'<span>DU</span><b>'+a+'</b><i></i><b>'+b+'</b> CPU';
 $('mode').textContent=(game.practice?'Träning':(a>=10&&a===b?'Lika · vinn med två':Math.max(a,b)>=10?'Matchboll':'Först till 11'))+'  ·  '+levels[level]
}
function event(e){
 if(!game)return;
 if(e==='ready'){
  board();$('call').textContent=game.server>0?'Din serve':'Datorn servar';
  $('tip').textContent=game.server>0?'Tryck eller använd mellanslag för att serva':'Flytta racket dit bollen kommer'
 }
 if(e==='return'){
  if(game.practice&&game.streak>best){
   best=game.streak;try{localStorage.setItem('fp-pingis-record',best)}catch{}
  }
  board()
 }
 if(e==='hit'||e==='smash'){
  $('call').textContent='';$('tip').textContent=game.hits<=1&&game.score[0]+game.score[1]<2?(game.level===2&&!game.practice?'Följ bollen i sidled':'Flytta racket till ringen'):'';
  sample('hit',e==='smash'?.82:.55,1.52+Math.random()*.15);
  if(e==='smash'){flash=.44;$('power').hidden=false}
 }
 if(e==='bounce'){arena.bounce(game.ball);sample('bounce',.41,1.39+Math.random()*.08)}
 if(e==='point'){
  board();$('tip').textContent='';
  $('call').textContent=game.practice?(game.streak===1?'1 retur':game.streak+' returer'):(game.winner>0?'Din poäng!':'Poäng till datorn');
  if(game.winner>0||game.streak>5)sample('applause',.41)
 }
 if(e==='done')show('done')
}
function start(practice){
 paused=false;game=null;keys.clear();flash=0;$('power').hidden=true;
 game=new Rally(level,practice,event);
 $('menu').hidden=$('overlay').hidden=true;$('hud').hidden=$('pause').hidden=false;
 document.body.classList.add('playing');document.activeElement?.blur();arena.resize();event('ready');sound();mix()
}
function menu(){
 paused=false;game=null;keys.clear();$('menu').hidden=false;$('hud').hidden=$('pause').hidden=$('overlay').hidden=true;
 document.body.classList.remove('playing');record();mix()
}
function show(kind){
 paused=true;dialog=kind;keys.clear();mix();$('overlay').hidden=false;
 const end=kind==='done',help=kind==='help';
 $('heading').textContent=help?'Så spelar du':end?(game.score[0]>game.score[1]?'Du vann!':'Datorn vann'):'Paus';
 $('detail').innerHTML=help?
 '<p><b>Serva</b> med ett tryck eller mellanslag. Följ sedan bollen i sidled med fingret, musen eller piltangenterna. Racket slår automatiskt.</p><p><b>Styr slaget</b> genom att röra racket i sidled vid träffen. På Lätt och Medel visar ringen var du ska möta bollen.</p><p><b>Smasha</b> genom att svepa uppåt, klicka eller trycka på mellanslag precis före träffen.</p><p>Först till 11 vinner. Du behöver vinna med två poäng.</p><small>Studsljud från <a style="display:inline;padding:0;border:0" href="../minigolf/assets/audio/credits.html" target="_blank" rel="noopener">Mike Koenig, CC BY 3.0</a> i ändrad tonhöjd.</small>':
 end?'<p><b>'+game.score.join(' – ')+'</b> · '+levels[level]+'</p>Längsta serie med egna returer · '+game.best:
 '<p>Flytta racket i sidled. Svep uppåt eller tryck precis innan träffen för att smasha.</p><p>'+levels[level]+' · '+(game.practice?'Träning':'Match till 11')+'</p>';
 $('resume').textContent=end?'Spela igen':game?'Fortsätt':'Tillbaka';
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
 if(game.phase==='ready'&&game.server>0){game.serve();$('call').textContent=$('tip').textContent=''}
 else game.smash()
}
let touchY=0;
function move(e){
 if(!game||paused||!e.isPrimary)return;
 game.move((2*e.clientX/innerWidth-1)*arena.span);
 if(e.buttons&&touchY-e.clientY>26){game.smash();touchY=e.clientY}
}
$('court').onpointerdown=e=>{
 if(!game||paused||!e.isPrimary)return;
 $('court').setPointerCapture(e.pointerId);touchY=e.clientY;
 if(game.phase!=='ready'||e.pointerType==='mouse')move(e);action()
};
$('court').onpointermove=move;
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat){if(paused&&dialog!=='done')resume();else if(game&&!paused)show('pause')}return}
 if(!game||paused)return;
 if(['ArrowLeft','ArrowRight','KeyA','KeyD','Space'].includes(e.code)){
  e.preventDefault();keys.add(e.code);if(e.code==='Space'&&!e.repeat)action()
 }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
function suspend(){keys.clear();if(game&&!paused)show('pause')}
window.addEventListener('blur',suspend);document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
let last=0,acc=0;
function loop(now){
 const dt=Math.max(0,Math.min(.066,(now-last)/1000));last=now;
 if(game&&!paused){
  const dir=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
  if(dir)game.move(game.aim+dir*dt*2.35);
  acc+=dt*game.speed;
  while(acc>=1/240){game.tick(1/240);acc-=1/240}
  if(flash>0){flash-=dt;if(flash<=0)$('power').hidden=true}
  arena.render(game,dt)
 }
 requestAnimationFrame(loop)
}
record();mix();
buildArena($('court')).then(a=>{
 arena=a;a.render(new Rally(0,false,()=>{}),0);$('play').disabled=$('train').disabled=false;
 $('play').querySelector('span').textContent='Spela match';requestAnimationFrame(loop)
}).catch(err=>{console.error(err);$('play').querySelector('span').textContent='Ladda om';$('play').disabled=false;$('play').onclick=()=>location.reload();$('intro').textContent='Arenan kunde inte laddas. Kontrollera anslutningen och att WebGL är aktiverat.'})
})();