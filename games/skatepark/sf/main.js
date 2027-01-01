import {selectCity,nyc,sthlm,STEP,END,FINISH,names,tick,makeRun,ramps,goals,goalNames,clamp} from './course.js?v=room2';
import {build} from './scene.js?v=room2';
import {makeSound} from './sound.js?v=ljud-20270101-1';
const $=id=>document.getElementById(id),fmt=n=>Math.round(n).toLocaleString('sv-SE');
const dataKey=sthlm?'fp-skate-sthlm-v1':nyc?'fp-skate-ny-v1':'fp-skate-sf-v1',sound=makeSound(),dialog=$('panel'),stick=$('stick');
$(sthlm?'sto':nyc?'ny':'sf').setAttribute('aria-current','page');
document.title='Skatepark – '+(sthlm?'Stockholm':nyc?'Manhattan, New York':'San Francisco Downhill')+' | Fritidsparken';
if(sthlm){
 $('citytitle').textContent='Sverige';
 document.querySelector('#copy h1').textContent='Stockholm';
 document.querySelector('.sub').innerHTML='Odenplan <span>⟶</span> Djurgården <b>·</b> 2,64 km';
 $('other').textContent='San Francisco ↗';$('other').href='./';
 $('street').setAttribute('aria-label','Skateboard genom Stockholm från Odenplan till Djurgården');
 $('eyebrow').textContent='Skatepark / Stockholm';
 $('loader').querySelector('span').textContent='Bygger Stockholm';
 const tip=document.createElement('p');
 tip.textContent='På Strandvägen kommer spårvagnen rakt emot dig. Följ pilarna på spåret för att hoppa över den eller grinda längs kajen.';
 $('instructions').children[0].after(tip);
}else if(nyc){
 $('citytitle').textContent='New York City';
 document.querySelector('#copy h1').textContent='Manhattan';
 document.querySelector('.sub').innerHTML='Flatiron <span>⟶</span> Central Park <b>·</b> 1,92 km';
 $('alternate').textContent='San Francisco ↗';$('alternate').href='./';
 $('street').setAttribute('aria-label','Skateboard på Manhattan i New York');
 $('eyebrow').textContent='Skatepark / Manhattan';
 $('loader').querySelector('span').textContent='Bygger Manhattan';
}
const scoreCity=sthlm?'stockholm':nyc?'manhattan':'sf';
const scoreCourse=help=>scoreCity+(help?'-assist':'-manual');
function nextCourse(id){
 const route=/^(stockholm|manhattan|sf)-(assist|manual)$/.exec(id);
 if(!route)return;
 state.help=route[2]==='assist';
 renderSettings();
 if(route[1]===scoreCity){back();return}
 // Reload so only one city's textures are held in memory at a time.
 location.assign($(route[1]==='stockholm'?'sto':route[1]==='manhattan'?'ny':'sf').href);
}
const state={rider:0,camera:0,help:true,audio:true,best:0};
try{
 const saved=JSON.parse(localStorage.getItem(dataKey));
 if(saved){state.rider=saved.rider===1?1:0;state.audio=saved.audio!==false;state.help=saved.help!==false;
 state.best=Number(saved.best)||0;state.camera=[0,1,2].includes(saved.camera)?saved.camera:0}
 const prefs=JSON.parse(localStorage.getItem('fp-downhill-prefs'));
 if(prefs)for(const prop of ['rider','audio','help','camera'])if(typeof prefs[prop]===typeof state[prop]&&[true,false,0,1,2].includes(prefs[prop]))state[prop]=prefs[prop];
 if(state.rider!==1)state.rider=0;
}catch{}
let skateRoom,sceneCity=scoreCity;
let scene,run,mode='menu',last=0,stashed=0,frame=0,notice='',expiry=0,awardUntil=0,loading=false;
const queue=[];
let keySet=new Set(),controlId=null,cx=0,cy=0,analogX=0,analogY=0;
const mobile=matchMedia('(pointer:coarse)');
function touch(v){document.body.classList.toggle('touch',v)}
touch(mobile.matches);
mobile.addEventListener('change',()=>touch(mobile.matches));
function renderSettings(){
 for(const b of document.querySelectorAll('[data-rider]'))b.setAttribute('aria-pressed',String(+b.dataset.rider===state.rider));
 $('sound').textContent=state.audio?'Ljud på':'Ljud av';
 $('assist').textContent=state.help?'Hopphjälp på':'Hopphjälp av';
 $('view').textContent=['Trickkamera','Följkamera','Överblick'][state.camera];
 $('record').textContent=state.best?'Rekord '+fmt(state.best)+' p':'';
 try{localStorage.setItem(dataKey,JSON.stringify(state));const {best,...preferences}=state;localStorage.setItem("fp-downhill-prefs",JSON.stringify(preferences))}catch{}
}
renderSettings();
const board=$('skateBoard');
board.hidden=!window.FPRecords;
board.onclick=()=>window.FPRecords?.open(scoreCourse(state.help));
for(const b of document.querySelectorAll('[data-rider]'))b.onclick=()=>{state.rider=+b.dataset.rider;renderSettings()};
function clear(){
 keySet.clear();controlId=null;queue.length=0;analogX=analogY=0;stick.querySelector('i').style.transform='';
}
function setMode(m){
 mode=m;clear();cancelAnimationFrame(frame);sound.mute(m!=='play'||!state.audio);
 $('home').hidden=m!=='menu'&&m!=='guide';
 $('hud').hidden=m!=='play';$('glass').hidden=m!=='play'&&m!=='paused';
 if(m==='play'){last=0;stashed=0;frame=requestAnimationFrame(loop)}
}
function note(txt,time=1.1){notice=txt;expiry=run.clock+time}
function pop(txt,val=''){
 $('trick').textContent=txt;$('gain').textContent=val;
 awardUntil=run.clock+1.33;
 $('award').animate([{transform:'translateX(-22px) skewX(-6deg)',opacity:0},{transform:'skewX(-6deg)',opacity:1}],{duration:142});
}
function event(type,value,bonus){
 if(type==='points'){pop(value,'+'+fmt(bonus));return}
 if(type==='chain')note(value,.77);
 if(type==='line'){
   clear();$('hud').classList.add('crossed');$('arrival').hidden=false;
   $('arrival').querySelector('span').textContent=timeText(run.finishTime);
 }
 if(type==='hit'){pop('Upp igen!','Kombon bröts')}
 if(type==='finish'){finish();return}
 sound.event(type,value);
}
function ui(){
 const p=run;
 $('place').textContent=names[p.region];
 $('distance').textContent=fmt(Math.max(0,FINISH-p.s))+' m';
 $('dot').style.transform='scaleX('+clamp((p.s-14)/END)+')';
 $('kmh').textContent=fmt(p.v*3.6);$('points').textContent=fmt(p.points);
 $('combo').textContent=p.combo>1?'×'+p.combo:'';
 $('power').style.transform='scaleX('+p.special+')';
 $('power').style.background=p.special>=.999?'#ffcd53':'';
 $('powertext').textContent=p.special>=.999?'Special klar':'Special';
 $('super').disabled=p.special<.999;
 $('award').style.opacity=clamp((awardUntil-p.clock)*4);
 $('keys').hidden=p.clock>9;
 let text=p.clock<expiry?notice:'';
 if(!text&&!p.air&&!p.wall){
   const r=ramps.find(r=>r.s>p.s+5&&r.s<p.s+51&&r.big);
   const roof=ramps.find(r=>r.roof&&r.s-r.len>p.s&&r.s-r.len<p.s+30);
   if(roof)text=roof.x>0?'Takhopp åt höger →':'← Takhopp åt vänster';
   else if(r){
     const d=r.x-p.x;
     text=Math.abs(d)<r.w/2-.17?'Rakt på rampen!':d>0?'Ramp åt höger  →':'←  Ramp åt vänster';
   }else if(sthlm&&p.s>839&&p.s<866)text='← Grinda vid körsbärsträden';else if(sthlm&&p.s>1800&&p.s<1836)text='Grinda längs kajen →';else if(p.s<28)text='Sikta på pilarna!';else if(p.s>152&&p.s<183)text='Prova Volt + 360°';
 }
 $('advice').textContent=text;
}
function play(){
 run=makeRun(skateRoom?true:state.help);run.usedHelp=run.assist;expiry=awardUntil=0;notice='';$('arrival').hidden=true;$('hud').classList.remove('crossed');ui();
 if(dialog.open)dialog.close();
 scene.resize();scene.draw(run,state.rider,state.camera,0);setMode('play');
}
async function start(room=null){
 if(loading||mode!=='menu')throw Error('Ett åk pågår.');
 loading=true;
 const city=room?.session.track||scoreCity;
 if(sceneCity!==city){
   scene?.dispose();scene=null;
   sceneCity=city;selectCity(city);
 }
 if(state.audio)try{sound.unlock()}catch{state.audio=false;renderSettings()}
 $('fault').textContent='';$('skateTogether').disabled=$('start').disabled=true;$('showguide').disabled=board.disabled=true;
 try{
   if(!scene){
     $('loader').hidden=false;
     scene=await build($('street'),v=>$('loader').querySelector('progress').value=v);
   }
   if(!room || room===skateRoom)play();
 }catch(e){
   console.error(e);setMode('menu');
   if(room)throw e;
   $('fault').textContent=/WebGL/i.test(String(e))?'Spelet behöver WebGL. Öppna sidan i en webbläsare med grafikacceleration.':'3D-vyn kunde inte starta. Ladda om sidan eller öppna skateparkerna.';
 }finally{
   $('loader').hidden=true;$('skateTogether').disabled=$('start').disabled=$('showguide').disabled=board.disabled=false;loading=false
 }
}
function loop(ms){
 if(mode!=='play')return;
 const dt=last?Math.min(.1,(ms-last)/1000):0;last=ms;
 if(skateRoom && !skateRoom.session.started()){frame=requestAnimationFrame(loop);return}
 const k={axis:analogX||(+keySet.has('right')-+keySet.has('left')),go:keySet.has('up')||analogY<-.55,brake:keySet.has('down')||analogY>.45};
 let slow=1;
 if(run.air?.big&&state.camera===0)slow=1-.39*Math.sin(Math.PI*clamp(run.air.t/run.air.span))**2;
 stashed+=dt*slow;
 while(stashed>=STEP&&mode==='play'){
   k.jump=queue.shift()||0;tick(run,k,STEP,event);stashed-=STEP;
 }
 if(mode==='play'){
  if(skateRoom)syncSkaters(dt);
  sound.update(run);
  scene.draw(run,state.rider,state.camera,dt);ui();
  frame=requestAnimationFrame(loop);
 }
}
function panel(m){
 if(skateRoom){
   if(!document.hidden && skateRoom.session.started())skateRoom.session.board();
   return;
 }
 if(dialog.open||loading)return;
 setMode(m);$('heading').textContent=m==='guide'?'Så spelar du':m==='paused'?'Paus':sthlm?'I mål på Djurgården!':nyc?'I mål i Central Park!':'Framme vid Pier 39!';
 $('instructions').hidden=m==='finish';$('results').hidden=m!=='finish';$('extra').hidden=m==='guide';
 $('restart').hidden=m==='finish';$('resume').textContent=m==='guide'?'Tillbaka':m==='paused'?'Fortsätt':'Åk igen';
 $('breakdown').hidden=m!=='finish';
 dialog.showModal();dialog.scrollTop=0;
 if(m==='finish'){$('results').scrollTop=0;scoreNav()}
}
function scoreNav(){
 const list=$('results'),button=$('breakdown');
 if(mode!=='finish'||!dialog.open)return;
 button.hidden=list.scrollHeight<=list.clientHeight+1;
 button.textContent=list.scrollTop>1?'Översikt ↑':'Alla poäng ↓';
}
$('breakdown').onclick=()=>{
 const list=$('results');
 list.scrollTop=list.scrollTop>1?0:list.querySelector('table').getBoundingClientRect().top-list.getBoundingClientRect().top-32;
 scoreNav();
};
$('results').onscroll=scoreNav;
window.addEventListener('resize',scoreNav);
function back(){
 if(!dialog.open)return;
 dialog.close();if(mode==='finish'){play();return}
 if(mode==='paused'){if(state.audio)sound.unlock();setMode('play')}else setMode('menu')
}
function timeText(seconds){
 const t=Math.round(seconds*100);
 return Math.floor(t/6000)+':'+String(Math.floor(t/100)%60).padStart(2,'0')+','+String(t%100).padStart(2,'0');
}
function finish(){
 if(skateRoom){
   skateRoom.session.finish(Math.round(run.points));
   setMode('roomFinish');return;
 }
 const p=run,win=p.points>state.best;
 if(win){state.best=p.points;renderSettings()}
 const g=goals(p);
 const rows=Object.entries(p.ledger).sort((a,b)=>b[1].points-a[1].points);
 const stats=[['Tid',timeText(p.finishTime)],['Toppfart',fmt(p.peak*3.6)+' km/h'],['Bästa kombo','×'+p.maxCombo],['Längst i luften',p.longest.toFixed(2).replace('.',',')+' s'],
 ['Hopp',p.jumps],['Bilar',p.cars],...(sthlm?[['Spårvagnar',p.trams],['Bussar',p.buses],['Bänkar',p.benches],['Avancerade',p.stunts]]:nyc?[['Taxi',p.taxis],['Bussar',p.buses],['Bänkar',p.benches],['Avancerade',p.stunts]]:[['Spårvagnar',p.trams]]),['Räcken',p.grinds],['Takhopp',p.roofs],['Wallrides',p.slides],['Special',p.specials],['Krockar',p.crashes]];
 $('results').innerHTML='<div class="total"><strong>'+fmt(p.points)+' p</strong><span>'+(win?'Nytt rekord!':'Rekord '+fmt(state.best)+' p')+'</span></div>'+
   '<div class="summary">'+(state.rider?'Maya':'Leo')+' · '+fmt(END)+' m · Hopphjälp '+(p.usedHelp?'på':'av')+'</div>'+
   '<div class="stats">'+stats.map(([name,value])=>'<div>'+name+'<b>'+value+'</b></div>').join('')+'</div>'+
   '<h3>Uppdrag <span>'+g.filter(Boolean).length+' / 3</span></h3><ul>'+goalNames.map((text,i)=>'<li class="'+(g[i]?'ok':'')+'">'+(g[i]?'✓ ':'○ ')+text+'</li>').join('')+'</ul>'+
   '<h3>Alla poäng <span>inkl. kombobonus</span></h3>'+
   '<table><thead><tr><th>Trick eller hinder</th><th>Antal</th><th>Poäng</th></tr></thead><tbody>'+
   rows.map(([name,r])=>'<tr><td>'+name+'</td><td>'+r.count+'</td><td>'+fmt(r.points)+'</td></tr>').join('')+
   '</tbody><tfoot><tr><th colspan="2">Totalt</th><th>'+fmt(p.points)+' p</th></tr></tfoot></table>';
 scene.draw(p,state.rider,state.camera,STEP);
 panel('finish');dialog.scrollTop=0;
 window.FPRecords?.finish({course:scoreCourse(p.usedHelp),value:Math.round(p.points),next:nextCourse});
}
function changeCamera(){
 state.camera=(state.camera+1)%3;renderSettings();if(mode==='play')note($('view').textContent)
}
function jump(n){
 if(mode!=='play')return;
 if(n===5&&run.special<.999){note('Fyll mätaren med trick');return}
 if(run.air&&n===5){note('Tryck på special på marken');return}
 if(run.crossed)return;
 if(n===6&&(analogY<-.55||keySet.has('up')))n=7;
 if(n===2&&(analogY>.45||keySet.has('down')))n=3;
 if(queue.length<2)queue.push(n);
}
const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down'};
const flips={Space:1,KeyX:2,KeyV:3,KeyZ:4,KeyF:5,KeyB:6,KeyN:7};
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 const c=e.code;
 if(dialog.open){
   if(c==='KeyP'&&!e.repeat&&mode==='paused')back();return
 }
 if(mode!=='play')return;
 if(c in keys||c in flips||['KeyP','Escape','KeyC'].includes(c))e.preventDefault();
 if(c in keys){touch(false);keySet.add(keys[c])}
 if(e.repeat)return;
 if(c in flips)jump(flips[c]);
 if(c==='Escape'||c==='KeyP')panel('paused');
 if(c==='KeyC')changeCamera();
});
window.addEventListener('keyup',e=>keySet.delete(keys[e.code]));
window.addEventListener('blur',()=>{clear();if(mode==='play')panel('paused')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')panel('paused')});
window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touch(true)},{capture:true});
function move(e){
 if(e.pointerId!==controlId)return;
 const x=e.clientX-cx,y=e.clientY-cy,r=stick.offsetWidth*.32;
 const f=Math.max(r,Math.hypot(x,y));analogX=Math.abs(x/r)<.1?0:clamp(x/r,-1,1);analogY=y/r;
 stick.querySelector('i').style.transform='translate('+x*r/f+'px,'+y*r/f+'px)';
}
stick.onpointerdown=e=>{
 if(controlId!==null)return;e.preventDefault();controlId=e.pointerId;
 stick.setPointerCapture(e.pointerId);
 const r=stick.getBoundingClientRect();cx=r.x+r.width/2;cy=r.y+r.height/2;move(e)
};
stick.onpointermove=move;
stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{
 if(controlId===e.pointerId){controlId=null;analogX=analogY=0;stick.querySelector('i').style.transform=''}
};
for(const b of document.querySelectorAll('[data-act]')){
 b.onpointerdown=e=>{e.preventDefault();jump(+b.dataset.act)};
 b.onclick=e=>{if(!e.detail&&!e.pointerType)jump(+b.dataset.act)};
}
$('camera').onclick=$('view').onclick=changeCamera;
$('start').onclick=()=>start();$('showguide').onclick=()=>panel('guide');$('pause').onclick=()=>panel('paused');
$('sound').onclick=()=>{state.audio=!state.audio;if(state.audio)sound.unlock();renderSettings()};
$('assist').onclick=()=>{
 state.help=!state.help;
 // Turning help off before the line cannot turn an assisted run into a manual one.
 if(mode==='paused'){run.assist=state.help;run.usedHelp ||= state.help}
 renderSettings()
};
$('resume').onclick=back;$('restart').onclick=play;$('quit').onclick=()=>{dialog.close();setMode('menu')};
dialog.oncancel=e=>{e.preventDefault();if(mode==='finish')$('quit').click();else back()};
$('street').addEventListener('webglcontextlost',e=>{e.preventDefault();if(mode==='play')panel('paused')});
$('street').addEventListener('webglcontextrestored',()=>scene?.resize());

function syncSkaters(dt){
 const p=run;
 if(performance.now()>=skateRoom.next){
   skateRoom.next=performance.now()+67;
   skateRoom.session.send([clamp((p.s-14)/END),Math.round(p.points),p.s,p.x,p.y,p.v,p.vx,p.lean,p.ride,p.clock,
     p.landing,p.fall,p.air?.trick||0,p.air?clamp(p.air.t/p.air.span):-1,p.rail?1:0,p.wall?1:0]);
 }
 scene.showRiders(skateRoom.peers.values(),p,dt);
}
window.FPTogether?.register({
 game:'skatepark',button:$('skateTogether'),selected:()=>scoreCity,
 tracks:[{id:'sf',label:'San Francisco'},{id:'manhattan',label:'New York'},{id:'stockholm',label:'Stockholm'}],
 start(session){
   skateRoom={session,peers:new Map(),next:0};
   for(const player of session.players)if(player.id!==session.id)skateRoom.peers.set(player.id,{color:player.color});
   return start(skateRoom);
 },
 peer(id,v){
   const peer=skateRoom?.peers.get(id);
   if(!peer||v.length!==16)return;
   const [,,s,x,y,speed,vx,lean,ride,clock,landing,fall,trick,u,rail,wall]=v;
   if(s<0||s>FINISH+100||Math.abs(x)>14||Math.abs(y)>900||!Number.isInteger(trick)||trick<0||trick>15)return;
   peer.to={s,x,y,v:speed,vx,lean};
   peer.now??={...peer.to};
   Object.assign(peer.now,{v:speed,ride,clock,landing,fall,slamSide:1,roll:0,grinds:1,
     air:u>=0?{trick,t:clamp(u),span:1}:null,rail:!!rail,wall:wall?{x}:null});
 },
 left(id){skateRoom?.peers.delete(id)},
 stop(){
   skateRoom=null;
   scene?.showRiders([],run,0);
   setMode('menu');
 }
});
