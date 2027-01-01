import {environments} from './environments.mjs?v=premium-2';
import {courses,worlds,totalPar} from './courses.mjs';
import {Physics,R} from './physics.mjs';
import {View} from './view.mjs?v=green-20270101';
import {fresh,clean,key,balls,unlocked,result} from './state.mjs?v=premium-2';
import {Audio} from './audio.mjs?v=ljud-20270101-1';
const $=id=>document.getElementById(id);let s;try{s=clean(JSON.parse(localStorage.getItem(key)));}catch{s=fresh();}
let view,p,active=false,paused=false,intro=0,overview=false,aim=[0,-1],drag=null,power=0,swing=0,clock=0,acc=0,messageTime=0,completed=false;
let finishedRound=null,charging=false,match=null;
const tracks=worlds.map((name,i)=>({id:String(i*3+1),label:`Hål ${i*3+1}–${i*3+3} · ${name}`}));
const togetherButton=document.createElement('button');
togetherButton.id='golfTogether';
togetherButton.type='button';
togetherButton.setAttribute('aria-haspopup','dialog');
togetherButton.innerHTML=`<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 5 0 0 1 14 0v1M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 4 5v1"/></svg>Spela tillsammans`;
togetherButton.addEventListener('click',()=>audio.unlock());
const leaderboard='<button data-action="records" aria-haspopup="dialog">Topplista</button>';
const audio=new Audio();audio.setVolumes(s.effectVolume,s.musicVolume);
function save(){if(match)return;try{localStorage.setItem(key,JSON.stringify(s));}catch{$('warning').hidden=false;}}
function panel(html){$('overlay').hidden=false;$('overlay').innerHTML=`<section class="panel">${html}</section>`;paused=true;drag=null;charging=false;power=0;}
function close(){ $('overlay').hidden=true;paused=false;}
function msg(text){$('message').textContent=text;messageTime=2;}
function hud(){
 const c=courses[s.hole];
 $('worldName').textContent=environments[c.id].name.toUpperCase();
 $('holeName').textContent=c.name;
 $('numbers').textContent=match
  ?`HÅL ${s.hole+1}　 SLAG ${s.strokes}　 TOTALT ${totalStrokes()}`
  :`HÅL ${s.hole+1} / 18　 PAR ${c.par}　 SLAG ${s.strokes}`;
}
function load(resume=false){
 p=new Physics(courses[s.hole]);
 if(resume&&s.position){const q=s.position;if(q.every(Number.isFinite)){[p.x,p.y,p.z]=q;p.safe=q.slice();}}
 view.build(courses[s.hole],match?.color??balls[s.selected][1]);
 if(match)buildPeers();
 aim=[0,-1];completed=false;intro=match?0:2.8;overview=false;active=true;
 drag=null;charging=false;power=swing=acc=messageTime=0;$('message').textContent='';
 close();$('hud').hidden=false;$('score').hidden=!!match;hud();
}
function home(){
 panel(`<p>18 BANOR · ETT STORT ÄVENTYR</p><h1>MINIGOLF</h1><p>18 hål. 18 unika miljöer.<br>Hur få slag klarar du?</p>
  <div class="startModes"><button class="primary" data-action="play">${s.strokes||s.hole?'FORTSÄTT':'SPELA'} →</button></div>
  <div class="actions">${leaderboard}<button data-action="balls">Välj boll</button><button data-action="settings">Inställningar</button>${s.hole||s.strokes?'<button data-action="new">Ny runda</button>':''}</div>
  <p><small>${s.best?'DITT REKORD: '+s.best+' SLAG':'Dra bakåt från bollen. Släpp och se den rulla.'}</small></p>`);
 if(window.FPTogether)$('overlay').querySelector('.startModes').append(togetherButton);
}

// Each player has independent physics. Only the local player's ball can score or collide.
function started(){return !match||match.session.started();}
function totalStrokes(){return match.previous+s.strokes;}
function startMatch(session){
 if(!tracks.some(t=>t.id===session.track))throw new Error('Okänd minigolfbana');
 const first=Number(session.track)-1;
 const peers=new Map();
 for(const player of session.players){
  if(player.id!==session.id)peers.set(player.id,{color:player.color,target:new THREE.Vector3()});
 }
 match={session,first,solo:s,color:session.players.find(player=>player.id===session.id)?.color,previous:0,peers};
 s={...s,hole:first,strokes:0,scores:Array(18).fill(null),position:null};
 load();
}
function stopMatch(){
 if(!match)return;
 s=match.solo;match=null;
 load(true);active=false;intro=0;$('hud').hidden=true;home();
}
function buildPeers(){
 // View.build disposes all meshes from the previous hole, including these.
 for(const peer of match.peers.values()){
  const color=peer.color;
  const ball=new THREE.Mesh(new THREE.SphereGeometry(R,16,12),
   new THREE.MeshStandardMaterial({color,roughness:.38,emissive:color,emissiveIntensity:.3}));
  const ring=new THREE.Mesh(new THREE.RingGeometry(.29,.36,20),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.035-R;
  ball.add(ring);ball.visible=false;view.scene.add(ball);peer.mesh=ball;
 }
 match.lastSend=-Infinity;
}
function receiveBall(id,pose){
 const peer=match?.peers.get(id);
 if(!peer||!Array.isArray(pose)||pose.length!==6||!pose.every(Number.isFinite))return;
 const [,hole,x,y,z,sunk]=pose;
 if(!Number.isInteger(hole)||hole<=match.first||hole>match.first+3||Math.max(Math.abs(x),Math.abs(y),Math.abs(z))>500)return;
 peer.hole=hole;peer.sunk=!!sunk;peer.target.set(x,y,z);
}
function removeBall(id){
 const peer=match?.peers.get(id);
 if(!peer)return;
 view.scene.remove(peer.mesh);
 peer.mesh.traverse(o=>{o.geometry.dispose();o.material.dispose();});
 match.peers.delete(id);
}
function updatePeers(dt){
 let waiting=0;
 const [x,y,z]=courses[s.hole].path[0];
 for(const {mesh,target,hole,sunk} of match.peers.values()){
  if(hole!==s.hole+1||sunk){mesh.visible=false;continue;}
  // Line up waiting balls behind the tee so the player's own ball stays visible.
  if(target.x===x&&target.z===z){
   mesh.position.set(x+[-.6,.6,-1.2,1.2,0][waiting++],y+R,z+.78);
  }else if(!mesh.visible||mesh.position.distanceToSquared(target)>25)mesh.position.copy(target);
  else mesh.position.lerp(target,1-Math.exp(-dt*20));
  mesh.visible=Math.hypot(mesh.position.x-p.x,mesh.position.y-p.y,mesh.position.z-p.z)>R*1.6;
 }
}
function sendBall(now){
 if(now-match.lastSend<100)return;
 match.lastSend=now;
 match.session.send([totalStrokes(),s.hole+1,p.x,p.y,p.z,p.sunk?1:0]);
}
function finishMatchHole(){
 const current=match;
 match.lastSend=-Infinity;sendBall(performance.now());
 if(s.hole===match.first+2){
  paused=true;
  match.session.finish(totalStrokes());
  return;
 }
 setTimeout(()=>{
  if(match!==current)return;
  match.previous=totalStrokes();
  s.hole++;s.strokes=0;
  load();
 },1400);
}
function setupTogether(){
 window.FPTogether?.register({
  game:'minigolf',button:togetherButton,tracks,selected:()=>tracks[Math.floor(s.hole/3)].id,
  start:async session=>startMatch(session),stop:stopMatch,peer:receiveBall,left:removeBall
 });
}
function scoreboard(){panel(`<p>DITT SCORECARD</p><h2>18 hål · Par ${totalPar}</h2><table><thead><tr><th>Hål</th><th>Par</th><th>Slag</th></tr></thead><tbody>${courses.map((c,i)=>`<tr><td>${i+1}. ${c.name}</td><td>${c.par}</td><td>${s.scores[i]??'–'}</td></tr>`).join('')}</tbody><tfoot><tr><th>Totalt</th><th>${totalPar}</th><th>${s.scores.reduce((a,b)=>a+(b||0),0)}</th></tr></tfoot></table><button class="primary" data-action="back">Tillbaka</button>`);}
function finish(){
 completed=true;
 view.burst(p);
 const title=result(s.strokes,courses[s.hole].par);
 msg(title);
 if(match){finishMatchHole();return;}
 const ball=p;
 window.FPDaily?.record('hole');s.scores[s.hole]=s.strokes;s.completed=Math.max(s.completed,s.hole+1);if(s.strokes===1)s.hio++;s.position=null;save();setTimeout(()=>{if(!completed||ball!==p)return;if(s.hole===17){const total=s.scores.reduce((a,b)=>a+(b||0),0);s.best=s.best===null?total:Math.min(s.best,total);save();panel(`<p>ALLA 18 BANOR ÄR KLARA</p><h1>DU KLARADE MINIGOLF!</h1><p>🏆 ${total} slag · Par ${totalPar}</p><p>Mästarbollen är upplåst!</p><button class="primary" data-action="new">Spela igen</button><button data-action="score">Scorecard</button>${leaderboard}`);
 // A saved game may be resumed, but an incomplete scorecard never qualifies.
 if(s.scores.length===18&&s.scores.every(n=>Number.isInteger(n)&&n>0)){
  finishedRound={course:'round',value:total};
  window.FPRecords?.finish(finishedRound)
 }
}else panel(`<p>HÅL ${s.hole+1} KLART</p><h1 style="font-size:40px;letter-spacing:-1px">${title}</h1><p>${s.strokes} slag · Par ${courses[s.hole].par}</p><button class="primary" data-action="next">Nästa hål →</button><button data-action="score">Scorecard</button>`);},1200);}
function shot(){if(!started()||paused||intro>0||overview||completed)return;if(p.shoot(aim[0],aim[1],power)){s.strokes++;s.position=p.safe.slice();save();hud();swing=1;audio.play('hit',s.sound,power);}power=0;drag=null;}
$('overlay').addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;audio.unlock();const a=b.dataset.action;
 if(match){
  if(a==='resume')close();
  if(a==='leave')match.session.leave();
  return;
 }
 if(a==='play'){if(s.scores[s.hole]!==null){if(s.hole<17){s.hole++;s.strokes=0;s.position=null;save();load();}else scoreboard();}else load(true);}if(a==='back'){if(completed){panel(`<h2>Hål ${s.hole+1} klart!</h2><button class="primary" data-action="${s.hole===17?'new':'next'}">${s.hole===17?'Spela igen':'Nästa hål'}</button><button data-action="score">Scorecard</button>${finishedRound?leaderboard:''}`);}else if(active)close();else home();}
 if(a==='new'){panel('<h2>Börja en ny runda?</h2><p>Din pågående runda ersätts. Rekord och upplåsta bollar finns kvar.</p><button class="primary" data-action="confirmNew">Ny runda</button><button data-action="back">Tillbaka</button>');}
 if(a==='records'){
  if(finishedRound)window.FPRecords?.finish(finishedRound);
  else window.FPRecords?.open('round');
 }
 if(a==='confirmNew'){finishedRound=null;s={...s,hole:0,strokes:0,scores:Array(18).fill(null),position:null};save();load();}
 if(a==='next'){s.hole++;s.strokes=0;s.position=null;save();load();}
 if(a==='score')scoreboard();if(a==='balls'){panel(`<p>DIN GOLFBAG</p><h2>Välj din favorit</h2><div class="balls">${balls.map((b,i)=>`<button data-action="ball" data-id="${i}" ${unlocked(s,i)?'':'disabled'} class="${s.selected===i?'selected':''}"><i style="background:${b[1]}"></i>${b[0]}${unlocked(s,i)?'':`<br>🔒 ${b[2]===99?'Hole in One':'Hål '+b[2]}`}</button>`).join('')}</div><button data-action="back">Tillbaka</button>`);}
 if(a==='ball'){s.selected=+b.dataset.id;save();if(view.ball)view.ball.material.color.set(balls[s.selected][1]);home();}
 if(a==='settings'||a==='sound'||a==='music'){if(a!=='settings'){s[a]=!s[a];save();}panel(`<h2>Inställningar</h2><div class="actions"><button data-action="sound">Ljud ${s.sound?'På':'Av'}</button><button data-action="music">Musik ${s.music?'På':'Av'}</button></div><p><label>Grafik <select id="quality">${Object.entries({auto:'Automatisk',low:'Låg',medium:'Medel',high:'Hög / Ultra'}).map(([q,label])=>`<option value="${q}" ${s.quality===q?'selected':''}>${label}</option>`).join('')}</select></label></p><div class="volume-controls"><label>Musikvolym <input id="musicVolume" type="range" min="0" max="1" step=".01" value="${s.musicVolume}" /></label><label>Effektvolym <input id="effectVolume" type="range" min="0" max="1" step=".01" value="${s.effectVolume}" /></label></div><p><a href="assets/audio/credits.html" target="_blank" rel="noopener">Musik och ljud · källor och licenser ↗</a></p><button data-action="back">Tillbaka</button>`);}
});
$('overlay').addEventListener('input',e=>{if(['musicVolume','effectVolume'].includes(e.target.id)){s[e.target.id]=Number(e.target.value);audio.setVolumes(s.effectVolume,s.musicVolume);save();}});
$('overlay').addEventListener('change',e=>{if(e.target.id==='quality'){s.quality=e.target.value;view.quality(s.quality);save();}});
function menu(){
 if(match){
  if(completed)return;
  if(paused){close();return;}
  panel('<h2>Matchen pågår</h2><p>De andra spelarna kan fortsätta spela.</p><button class="primary" data-action="resume">Fortsätt</button><button data-action="leave">Lämna matchen</button>');
  return;
 }
 if(active){s.position=p.rest?[p.x,p.y,p.z]:p.safe.slice();save();}
 home();
}
$('menu').onclick=menu;
$('score').onclick=()=>{if(!match)scoreboard();};
$('overview').onclick=()=>{if(!started()||paused||completed)return;intro=0;overview=!overview;msg(overview?'Studera banan':'Dra bakåt och släpp');};
$('rescue').onclick=()=>{if(!active||completed||paused||!started())return;p.reset();s.position=p.safe.slice();save();hud();};
try{view=new View($('world'));view.quality(s.quality);p=new Physics(courses[s.hole]);view.build(courses[s.hole],balls[s.selected][1]);home();}catch(e){console.error(e);panel('<h2>3D-grafiken kunde inte starta</h2><p>Spelets grafik kunde inte laddas. Ladda om sidan för att försöka igen.</p><a href="../../?view=games" target="_top">Till spelmenyn</a>');throw e;}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setupTogether,{once:true});
else setupTogether();
const canvas=view.renderer.domElement;
canvas.addEventListener('pointerdown',e=>{if(!active||paused||!p.rest||completed||!started())return;audio.unlock();if(intro>0){intro=0;return;}if(overview)return;const point=view.point(e.clientX,e.clientY,p.y);if(!point)return;drag={id:e.pointerId,start:point};canvas.setPointerCapture(e.pointerId);power=0;e.preventDefault();});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const q=view.point(e.clientX,e.clientY,p.y);if(!q)return;const dx=drag.start.x-q.x,dz=drag.start.z-q.z,l=Math.hypot(dx,dz);if(l>.05)aim=[dx/l,dz/l];power=Math.min(1,l/5);});
canvas.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId)shot();});canvas.addEventListener('pointercancel',()=>{drag=null;power=0;});
addEventListener('keydown',e=>{
 if(e.defaultPrevented||!active||!started()||completed)return;
 if(e.code==='Escape'&&match){if(!e.repeat)menu();return;}
 if(paused)return;
 if(e.code==='Space'){e.preventDefault();if(!e.repeat&&p.rest){audio.unlock();intro=0;charging=true;power=.02;}}if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();const angle=Math.atan2(aim[0],-aim[1])+(e.code==='ArrowLeft'?-.055:.055);aim=[Math.sin(angle),-Math.cos(angle)];}if(e.code==='Escape'){drag=null;power=0;charging=false;menu();}});addEventListener('keyup',e=>{if(e.code==='Space'&&charging){charging=false;shot();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){charging=false;drag=null;power=0;if(active&&!match)menu();}});
let last=performance.now();function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;clock+=dt;const wasRest=p.rest;const playing=!paused&&started();if(playing){intro=Math.max(0,intro-dt);if(charging)power=Math.min(1,power+dt*.7);if(active&&intro===0){acc+=dt;while(acc>=1/120){p.step(1/120);acc-=1/120;}}else p.time+=dt;}
 for(const event of p.events.splice(0)){audio.play(event,s.sound);if(event==='weak')msg('Lite mer kraft för loopen!');if(event==='reset'){s.strokes++;s.position=p.safe.slice();save();hud();msg('Försök igen! +1 slag');}if(event==='cannon')msg('BOOM!');if(event==='portal')msg('WHOOSH!');}
 if(!wasRest&&p.rest&&!p.sunk){audio.play('stop',s.sound);s.position=[p.x,p.y,p.z];save();}if(p.sunk&&!completed)finish();
 if(match){
  if(playing&&!completed)sendBall(now);
  updatePeers(dt);
 }
 if(messageTime>0){messageTime-=dt;if(messageTime<=0)$('message').textContent='';}swing=Math.max(0,swing-dt*4);$('power').style.width=`${power*100}%`;$('hint').textContent=match&&completed?'Hål klart!':!started()?'Gör dig redo!':intro>0?'Tryck på banan för att hoppa över':overview?'Tryck på Se banan för att spela':p.rest?'Dra bakåt från bollen och släpp för att slå':'Bollen rullar…';view.update(dt,p,{aim,ready:active&&playing&&p.rest&&!completed&&intro===0&&!overview,intro,overview,home:!active,swing});audio.update(p.rest||p.travel?0:Math.hypot(p.vx,p.vz),s.hole,s.sound&&active&&playing&&!document.hidden);audio.music(clock,courses[s.hole].world,s.music&&active&&playing&&!document.hidden);requestAnimationFrame(frame);}
requestAnimationFrame(frame);

