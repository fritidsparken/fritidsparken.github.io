import {LEVELS,BALLS,Match,cleanSave,finishLevel,starsFor,clamp} from './core.mjs';
import {BowlingPhysics} from './physics.mjs?v=20261102-recorded';
import {loadAssets} from './assets.mjs?v=20261103-fixed-reflection';
import {BowlingView} from './world.mjs?v=maple-20270101';
import {Audio} from './audio.mjs?v=ljud-20270101-1';
const $=s=>document.querySelector(s),overlay=$('#overlay'),hud=$('#hud');
const KEY='fritidsparken.crazy-bowling.v1';let save;try{save=cleanSave(JSON.parse(localStorage.getItem(KEY)));}catch{save=cleanSave();}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(save));}catch{$('#saveWarning').hidden=false;}}
const audio=new Audio(save.sound);let view,physics,match,level=0,phase='home',paused=false,spin=0,feedbackTime=0,transition=0,accumulator=0,shake=0,slow=0,celebrated=false,drag=null,oldTime=performance.now(),resumePhase='ready';
const totalStars=()=>save.stars.reduce((a,b)=>a+b,0);
function updateSound(){$('#music').textContent=audio.musicEnabled?'♫ Musik':'♫ Av';$('#music').setAttribute('aria-pressed',String(audio.musicEnabled));$('#sound').textContent=audio.enabled?'🔊':'🔇';$('#sound').setAttribute('aria-label',audio.enabled?'Stäng av ljudeffekter':'Slå på ljudeffekter');$('#sound').setAttribute('aria-pressed',String(audio.enabled));}
function panel(html,cls=''){overlay.hidden=false;overlay.innerHTML=`<section class="panel ${cls}" role="dialog" aria-modal="true" aria-label="Crazy Bowling meny">${html}</section>`;overlay.querySelector('button:not(:disabled)')?.focus({preventScroll:true});}
function head(title){return `<div class="panel-head"><div><span class="eyebrow">CRAZY BOWLING</span><h2>${title}</h2></div><button data-action="back" aria-label="Tillbaka">×</button></div>`;}
let seriesResult;
function playLane(id){
 const i=LEVELS.findIndex(l=>l.kind===id);
 if(i>=0&&i<=save.unlocked)start(i);
}
const together=document.createElement('button');
together.id='bowlingTogether';together.className='primary';together.hidden=true;
together.setAttribute('aria-haspopup','dialog');together.textContent='Spela tillsammans';
let party=null;
function home(){phase='home';paused=false;hud.hidden=true;audio.rolling(0);panel(`<span class="eyebrow">FRITIDSPARKEN PRESENTERAR</span><h1>CRAZY<br><em>BOWLING</em></h1><p>Kan du slå alla käglor?</p><span class="pill">${totalStars()} / 30 stjärnor samlade</span><p class="starts"><button class="primary" data-action="play">SPELA <span>→</span></button></p><div class="menu-grid"><button class="secondary" data-action="levels">Välj bana</button><button class="secondary" data-action="balls">Mina klot</button><button class="secondary" data-action="records" aria-haspopup="dialog">Topplista</button><button class="secondary" data-action="help">Så spelar du</button></div><div class="home-foot"><span>10 GALNA BANOR</span><span>•</span><span>6 UNIKA KLOT</span></div>`,'home-panel');$('.starts').append(together);}
const icons=['🎳','↗','↔','❄','✦','◉','≈','✣','⇗','⚡'];
function levels(){panel(`${head('Välj din bana')}<p>Spela klart en serie för att låsa upp nästa bana.</p><div class="cards">${LEVELS.map((l,i)=>`<button class="level-card" style="--tint:${l.color}" data-level="${i}" ${i>save.unlocked?'disabled':''}><div class="level-art"><div class="mini-lane"><span class="mini-pins">•••</span></div><span class="mini-symbol">${i>save.unlocked?'🔒':icons[i]}</span></div><strong>${i+1}. ${l.name}</strong><small>${i>save.unlocked?'Klara bana '+i:save.stars[i]?'Bästa: '+save.best[i]+' poäng':l.tag}</small><div class="level-stars">${'★'.repeat(save.stars[i])}${'☆'.repeat(3-save.stars[i])}</div></button>`).join('')}</div>`);}
function balls(){panel(`${head('Mina klot')}<p>Samla stjärnor på banorna för att låsa upp fler klot. Du har <b>${totalStars()} stjärnor</b>.</p><div class="cards">${BALLS.map((b,i)=>`<button class="ball-card ${save.selected===i?'selected':''}" style="--tint:${b.color}" data-ball="${i}" ${totalStars()<b.cost?'disabled':''}><div class="ball-art"></div><strong>${b.name}</strong><small>${b.text}</small><div class="level-stars">${totalStars()<b.cost?'🔒 '+b.cost+' ★':save.selected===i?'✓ Valt klot':'Välj klot'}</div></button>`).join('')}</div>`);}
function help(){panel(`${head('Så spelar du')}<ul class="help"><li><b>1. Placera & sikta.</b> Flytta startpositionen och sikta med reglagen. Välj ↶, ↑ eller ↷ för skruv.</li><li><b>2. Dra & kasta.</b> Tryck på klotet eller i den nedre delen av banan. Dra bakåt (nedåt på skärmen) och släpp, eller svep framåt. Längre drag och snabbare svep ger mer fart. Dra snett för att sikta.</li><li><b>Du kan också trycka KASTA.</b> Då får klotet lagom fart. På dator fungerar mellanslag, piltangenter och A/D för sikte.</li><li><b>Tio rutor per bana.</b> Två kast i varje ruta. Alla tio på första kastet = strike (X). Alla tio på två kast = spare (/).</li><li><b>Riktiga bowlingpoäng.</b> Strike ger 10 + nästa två kast. Spare ger 10 + nästa kast. Bonuskast i ruta 10. Högst 300 poäng! Poängen väntar tills bonuskasten är gjorda.</li><li><b>★ Spela klart · ★★ 60 poäng · ★★★ 120 poäng.</b> Nästa bana låses upp när serien är klar. Dina klot och personliga rekord sparas på den här enheten. Du kan också spara en färdig serie på topplistan med ett smeknamn.</li></ul><p class=audio-credits>Musik: <a href="https://www.youtube.com/watch?v=a7nnob_ZpZI" target="_blank" rel="noopener">Funk Game Loop</a> av Kevin MacLeod (<a href="https://incompetech.com/" target="_blank" rel="noopener">incompetech.com</a>), <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Volymanpassad och komprimerad. Inspelade bowlingljud: Directory.Audio, CC0. <a href="assets/audio/LICENSES.md" target="_blank" rel="noopener">Ljudkällor och licenser</a>.</p>`,'help');}
function pause(){if(party)return;if(phase==='home'){home();return;}if(phase==='result'){home();return;}if(paused){back();return;}paused=true;resumePhase=phase;audio.silence();panel(`${head('Ta en liten paus')}<p>Din pågående serie väntar här.</p><div class="menu-grid"><button class="primary" data-action="resume">Fortsätt</button><button class="secondary" data-action="restart">Börja om banan</button><button class="secondary" data-action="home">Till startskärmen</button></div>`);}
function back(){if(paused){audio.start();paused=false;phase=resumePhase;overlay.hidden=true;oldTime=performance.now();}else home();}
function setup(n){const ball=party?0:save.selected;level=n;physics=new BowlingPhysics(level,ball);view.build(physics,LEVELS[level],BALLS[ball]);}
function start(n){if(!party&&n>save.unlocked)return;audio.start();setup(n);match=new Match();phase='ready';paused=false;transition=0;accumulator=0;spin=0;$('#position').value='0';$('#aim').value='0';overlay.hidden=true;hud.hidden=false;$('#levelTag').textContent=`BANA ${level+1} / 10 • ${LEVELS[level].tag}`;$('#levelName').textContent=LEVELS[level].name;$('#hint').textContent=LEVELS[level].hint;$('#feedback').textContent='';controls();scoreboard();}
function controls(){const ready=phase==='ready';for(const e of $('#controls').querySelectorAll('button,input'))e.disabled=!ready;$('#controls').style.opacity=ready||party?'1':'.45';$('#controls').classList.toggle('spectating',!!party&&!ready);document.querySelectorAll('[data-spin]').forEach(b=>{b.classList.toggle('selected',Number(b.dataset.spin)===spin);b.setAttribute('aria-pressed',String(Number(b.dataset.spin)===spin));});if(party)partyHud();else if(match){$('#turn').textContent=`Ruta ${match.frame+1} / 10 · Kast ${match.frames.at(-1).length+1}`;}$('#power').style.width='0%';}
function scoreboard(){if(party){partyHud();return}view.score(match);const scores=match.scores();$('#score').textContent=match.total;$('#scoreboard').innerHTML=Array.from({length:10},(_,i)=>{const f=match.frames[i]||[];const marks=f.map((n,j)=>{if(j&&f[j-1]!==10&&n+f[j-1]===10&&(j===1||f[0]===10&&f[1]!==10))return '/';if(n===10)return 'X';return n||'–';}).join(' ');return `<div class="frame ${i===match.frame?'active':''}"><b>${i+1}</b><span>${marks}</span><strong>${scores[i]??'·'}</strong></div>`;}).join('');}
function say(text,seconds=1.8){$('#feedback').textContent=text;$('#feedback').classList.remove('show');void $('#feedback').offsetWidth;$('#feedback').classList.add('show');feedbackTime=seconds;}
function launch(power=.65,aim=Number($('#aim').value)){if(phase!=='ready'||paused)return;
 if(party){
   if(!party.session.started()||party.slot!==party.me)return;
   phase='waiting';controls();
   party.pending=[0,party.seq,Number($('#position').value),aim,power,spin,physics.time];
   party.last=performance.now();party.session.act(party.pending);
   return;
 }
 audio.start();if(!physics.launch({x:Number($('#position').value),aim,power,spin}))return;audio.play('release',{impact:2+power*4,x:physics.ball.position.x});phase='rolling';celebrated=false;controls();$('#hint').textContent='Heja klotet!';}
function rollDone(){
 if(party){
   phase='waiting';audio.rolling(0);
   const count=physics.fallen;
   if(count===10){say('STRIKE! 🎳');audio.play('strike')}
   else if(party.second&&count===physics.pins.length){say('SPARE! ✨');audio.play('spare');view.burst('spare')}
   else say(count+' '+(count===1?'kägla':'käglor'));
   if(party.slot===party.me){
     party.fallen=physics.pins.reduce((mask,p)=>physics.isDown(p)?mask|p.bit:mask,0);
     submitPins();
   }
   return;
 }
 const rackBefore=match.rack,n=physics.fallen,f=match.frames.at(-1);const fresh=f.length===0||(match.frame===9&&(f.length===1&&f[0]===10||f.length===2&&(f[0]===10&&f[1]===10||f[0]!==10&&f[0]+f[1]===10)));const strike=fresh&&n===10,spare=!fresh&&n===rackBefore;match.add(n);scoreboard();phase='between';transition=1.6;audio.rolling(0);if(strike){say('STRIKE! 🎳',2);audio.play('strike');if(!celebrated)view.burst();}else if(spare){say('SPARE! ✨',2);audio.play('spare');view.burst('spare');}else say(n?`${n} ${n===1?'kägla':'käglor'}!`:'Nytt kast, ny chans!',1.4);if(match.done){transition=2;return;}
 // Rack 10 always means a fresh rack (new frame or tenth-frame bonus).
 if(match.rack===10){physics.resetPins();}else physics.clearFallen();view.syncPins();physics.prepare(Number($('#position').value));}
function results(){phase='result';hud.hidden=true;audio.rolling(0);const oldStars=totalStars(),oldUnlocked=save.unlocked;finishLevel(save,level,match.total);persist();const unlocked=BALLS.filter(b=>b.cost>oldStars&&b.cost<=totalStars());audio.play(unlocked.length?'unlock':'stars');panel(`<span class="eyebrow">${level===9?'FINALEN ÄR KLAR':'SNYGGT SPELAT'}</span><h2>BANA KLAR!</h2><p>${LEVELS[level].name}</p><div class="stars-big">${'★'.repeat(starsFor(match.total))}${'☆'.repeat(3-starsFor(match.total))}</div><div class="result-stats"><div><strong>${match.total}</strong><small>Poäng</small></div><div><strong>${match.strikes}</strong><small>Strikes</small></div><div><strong>${match.spares}</strong><small>Spares</small></div></div><p>Ditt rekord: <b>${save.best[level]}</b> · Nästa stjärna: ${match.total<60?'60 poäng':match.total<120?'120 poäng':'alla stjärnor tagna!'}</p>${oldUnlocked<save.unlocked?`<div class="unlock">🔓 ${LEVELS[level+1].name} är upplåst!</div>`:''}${unlocked.map(b=>`<div class="unlock">Nytt klot: ${b.name}!</div>`).join('')}<div class="menu-grid">${level<9?'<button class="primary" data-action="next">Nästa bana →</button>':'<button class="primary" data-action="levels">Alla banor</button>'}<button class="secondary" data-action="restart">Spela igen</button><button class="secondary" data-action="records" aria-haspopup="dialog">Topplista</button><button class="secondary" data-action="home">Till startskärmen</button></div>`,'results');
 // Keep one attempt for the entire ten-frame series, including bonus rolls.
 seriesResult=match.done&&match.total>0?{
  course:LEVELS[level].kind,value:match.total,next:playLane,
  available:LEVELS.slice(0,save.unlocked+1).map(l=>l.kind)
 }:null;
 if(seriesResult)window.FPRecords?.finish(seriesResult);
}
overlay.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;audio.play('button');if(b.dataset.level!==undefined){start(Number(b.dataset.level));return;}if(b.dataset.ball!==undefined){save.selected=Number(b.dataset.ball);persist();setup(level);balls();return;}switch(b.dataset.action){
 case'records':
  if(phase==='result'&&seriesResult)window.FPRecords?.finish(seriesResult);
  else window.FPRecords?.open(LEVELS[phase==='home'?save.unlocked:level].kind);
  break;
 case'play':start(save.unlocked);break;case'levels':levels();break;case'balls':balls();break;case'help':help();break;case'back':back();break;case'resume':back();break;case'home':home();break;case'restart':start(level);break;case'next':start(Math.min(9,level+1));break;}});
$('#music').onclick=()=>{audio.toggleMusic();updateSound();};$('#sound').onclick=()=>{audio.enabled=!audio.enabled;save.sound=audio.enabled;persist();audio.start();if(!audio.enabled)audio.rolling(0);else audio.play('button');updateSound();};$('#menu').onclick=()=>party?party.session.board():pause();$('#throw').onclick=()=>launch();$('#position').oninput=()=>{if(phase==='ready')physics.prepare(Number($('#position').value));};document.querySelectorAll('[data-spin]').forEach(b=>b.onclick=()=>{spin=Number(b.dataset.spin);controls();audio.play('button');});
const host=$('#world');host.addEventListener('pointerdown',e=>{if(phase!=='ready'||paused||!e.isPrimary)return;if(e.clientY<innerHeight*.3)return;audio.start();drag={id:e.pointerId,x:e.clientX,y:e.clientY,farY:e.clientY,lastY:e.clientY,lastTime:performance.now(),velocity:0};host.setPointerCapture(e.pointerId);$('#hint').textContent='Dra bakåt … släpp för att kasta!';});host.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const now=performance.now();drag.velocity=(drag.lastY-e.clientY)/Math.max(16,now-drag.lastTime);drag.lastY=e.clientY;drag.lastTime=now;drag.farY=Math.max(drag.farY,e.clientY);const distance=Math.max(drag.farY-drag.y,drag.y-e.clientY);$('#power').style.width=`${clamp(distance/(innerHeight*.2),0,1)*100}%`;});host.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;const distance=Math.max(d.farY-d.y,d.y-e.clientY);if(distance<12){$('#power').style.width='0%';return;}const dx=e.clientX-d.x;const aim=clamp(Number($('#aim').value)+dx/innerWidth*.45,-.23,.23);launch(clamp(Math.max(distance/(innerHeight*.22),d.velocity*.22),.05,1),aim);});host.addEventListener('pointercancel',()=>{drag=null;$('#power').style.width='0%';});host.addEventListener('lostpointercapture',()=>{drag=null;});
addEventListener('keydown',e=>{if(document.querySelector('#fp-records[open]'))return;if(e.key==='Escape'){e.preventDefault();pause();return;}if(phase!=='ready'||paused||['INPUT','BUTTON'].includes(document.activeElement.tagName))return;if(e.code==='Space'){e.preventDefault();launch();}if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();$('#position').value=clamp(Number($('#position').value)+(e.key==='ArrowLeft'?-.2:.2),-2.8,2.8);physics.prepare(Number($('#position').value));}if(e.key==='a'||e.key==='d')$('#aim').value=clamp(Number($('#aim').value)+(e.key==='a'?-.01:.01),-.16,.16);});
addEventListener('blur',()=>{drag=null;if(['ready','rolling','between'].includes(phase)&&!paused)pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden){audio.silence();if(['ready','rolling','between'].includes(phase)&&!paused)pause();}oldTime=performance.now();accumulator=0;});
overlay.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const buttons=[...overlay.querySelectorAll('button:not(:disabled)')];const first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){last?.focus();e.preventDefault();}else if(!e.shiftKey&&document.activeElement===last){first?.focus();e.preventDefault();}});
function loop(now){requestAnimationFrame(loop);const dt=Math.min((now-oldTime)/1000,.05);oldTime=now;if(document.hidden)return;if(!paused){if(party?.fallen!==undefined&&now-party.last>1200)submitPins();if(party?.pending&&now-party.last>1200){party.last=now;party.session.act(party.pending)}accumulator+=dt*(slow>0&&!view.reduced?.5:1);slow=Math.max(0,slow-dt);while(accumulator>=1/120){physics.step(1/120);accumulator-=1/120;}if(phase==='rolling'){for(const event of physics.events.splice(0)){audio.play(event.kind,event);if(event.impact>3)shake=.2;}audio.rolling(physics.ball.position.y<.65?physics.ball.velocity.length():0,physics.ball.position.x);if(!celebrated&&physics.fallen===10){celebrated=true;audio.play('rack');view.burst();slow=.65;}if(physics.settled)rollDone();}else physics.events.length=0;if(phase==='between'){transition-=dt;if(transition<=0){if(match.done)results();else{phase='ready';controls();$('#hint').textContent='Dra bakåt och släpp, eller tryck KASTA';}}}if(feedbackTime>0){feedbackTime-=dt;if(feedbackTime<=0)$('#feedback').textContent='';}}shake=Math.max(0,shake-dt);view.update(dt,{home:phase==='home'||phase==='result',x:Number($('#position').value),aim:Number($('#aim').value),ready:phase==='ready',shake,paused});}
audio.preload();
try{const assets=await loadAssets();view=new BowlingView(host,assets);if(view.renderer.isSoftware){const note=document.createElement('aside');note.className='renderer-notice';note.textContent='Förenklad grafik: WebGL saknas. Aktivera maskinvaruacceleration för 3D-hallen.';document.body.append(note);}$('#quality').onchange=e=>{if(e.target.value==='auto'){view.auto=true;view.setQuality(innerWidth<600?'low':'medium');}else view.setQuality(e.target.value,true);};setup(0);home();room();updateSound();requestAnimationFrame(loop);host.querySelector('canvas').addEventListener('webglcontextlost',e=>{e.preventDefault();paused=true;audio.rolling(0);panel('<h2>Grafiken tog en paus</h2><p>Ladda om spelet för att starta grafiken igen. Sparade rekord finns kvar.</p><button class="primary" onclick="location.reload()">Starta om</button>');});}catch(error){console.error(error);overlay.innerHTML='<section class="panel"><h2>3D-grafiken kunde inte starta</h2><p>Prova att aktivera maskinvaruacceleration eller öppna spelet i en annan modern webbläsare.</p><a class="primary" href="../../?view=games" target="_top">Tillbaka till Fritidsparken</a></section>';}

function submitPins(){
 party.last=performance.now();
 party.session.act([1,party.seq,party.fallen]);
}
function partyHud(){
 const {session,me,slot,totals,frame,second,absent}=party;
 const active=session.players[slot];
 if(view.scoreCanvas){
   const c=view.scoreCanvas.getContext('2d');
   c.fillStyle='#101e29';c.fillRect(0,0,1024,512);c.fillStyle='#7ed7c0';
   c.font='bold 46px sans-serif';c.fillText('CRAZY BOWLING  ·  RUTA '+(frame+1)+' / 3',45,69);
   session.players.forEach((p,i)=>{
     if(absent.has(p.id))return;
     const x=45+(i%2)*480,y=166+Math.floor(i/2)*126;
     c.fillStyle=p.color;c.font='bold 37px sans-serif';c.fillText((i===slot?'▶ ':'')+p.name,x,y,340);
     c.fillStyle='#fff';c.fillText(String(totals[i]),x+365,y);
   });
   view.scoreTexture.needsUpdate=true;
 }
 $('#score').textContent=totals[me];
 $('#scoreboard').innerHTML=session.players.map((p,i)=>absent.has(p.id)?'':`<div class="frame ${i===slot?'active':''}" aria-label="${p.name}, ${totals[i]} käglor" style="border-color:${p.color}"><b>${p.avatar}</b><strong>${totals[i]}</strong></div>`).join('');
 $('#levelTag').textContent=LEVELS[level].name+' · RUTA '+(frame+1)+' / 3';
 $('#levelName').textContent=active.avatar+' '+(slot===me?'Din tur':active.name);
 $('#turn').textContent='Ruta '+(frame+1)+' / 3 · Kast '+(second+1);
 $('#hint').textContent=phase==='ready'?'Sikta och kasta!':phase==='rolling'?'Heja klotet!':slot===me?'Vänta lite…':active.name+' siktar…';
}
function partyState(v){
 if(!party)return;
 const [kind,seq,slot,frame,second,pins]=v;
 const offset=6+party.session.players.length,rolling=v.length>offset;
 if(rolling&&party.seq===seq&&phase==='rolling')return;
 if(rolling&&party.seq===seq&&party.fallen!==undefined){submitPins();return}
 drag=null;accumulator=slow=shake=0;audio.rolling(0);
 Object.assign(party,{pending:null,seq,slot,frame,second,totals:v.slice(6,offset),fallen:undefined});
 // Restore only the pins still standing according to the host. The positions
 // of moving obstacles are taken from the thrower's clock, also on reconnect.
 physics.resetPins();
 physics.pins=physics.pins.filter((pin,i)=>{
   pin.bit=1<<i;if(pin.bit&pins)return true;
   physics.world.removeBody(pin.body);return false;
 });
 view.syncPins(!rolling&&seq>0);physics.prepare();
 if(rolling){
   const [x,aim,power,curve,time]=v.slice(offset);
   physics.time=time;
   for(const m of physics.movers){
     if(m.kind==='slide')m.body.position.x=Math.sin((time+1/120)*.9+m.phase)*2.6;
     else m.body.quaternion.setFromAxisAngle({x:0,y:1,z:0},time*.85);
   }
   physics.launch({x,aim,power,spin:curve});phase='rolling';celebrated=false;
   audio.play('release',{impact:2+power*4,x});
 }else{
   phase=slot===party.me?'ready':'watch';
   spin=0;$('#position').value=$('#aim').value='0';
 }
 controls();
}
function room(){
 window.FPTogether?.register({
   game:'crazy-bowling',button:together,
   tracks:LEVELS.map(l=>({id:l.kind,label:l.name})),selected:()=>LEVELS[save.unlocked].kind,
   start(session){
     const n=LEVELS.findIndex(l=>l.kind===session.track);
     party={session,me:session.players.findIndex(p=>p.id===session.id),slot:0,frame:0,second:0,seq:0,
       totals:session.players.map(()=>0),absent:new Set()};
     $('#menu').setAttribute('aria-label','Visa spelrummet');$('#scoreboard').classList.add('party');
     $('.total small').textContent='MINA KÄGLOR';
     start(n);phase='waiting';controls();
   },
   go(){if(party&&party.seq===0&&phase==='waiting')partyState([0,0,0,0,0,1023,...party.totals])},
   act:partyState,
   left(id){if(party){party.absent.add(id);partyHud()}},
   stop(){
     party=null;drag=null;match=null;spin=0;slow=0;shake=0;transition=0;
     $('#menu').setAttribute('aria-label','Pausa och öppna menyn');$('#scoreboard').classList.remove('party');
     $('.total small').textContent='POÄNG';$('#controls').classList.remove('spectating');
     setup(0);home();
   }
 });
}
