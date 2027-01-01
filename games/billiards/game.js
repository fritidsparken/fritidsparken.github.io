'use strict';
const $=id=>document.getElementById(id);
const icons={
 play:'M6 4L20 12 6 20Z',users:'M15 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M16 4q6 3.5 0 7 M17 14q5 1 5 6',
 aim:'M21 12a9 9 0 1 1-9-9 M17 12a5 5 0 1 1-5-5 M12 12l8-8 M16 8V5l4-3v3h3l-3 3Z',
 cup:'M6 3h12v5a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 2v5m-5 2h10m-8-2h6',
 gear:'M9 5l1-3h4l1 3 2 1 3-.2 2 3.5-2 2v2l2 2-2 3.5-3-.5-2 1-1 2.7h-4l-1-3-2-1-3 .5-2-3.5 2-2v-2L2 9l2-3.5L7 6Z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3v.2',
 sound:'M3 9h4l5-4v14l-5-4H3Z M16 8q4 4 0 8m3-11q6 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3Z M16 9l6 6m0-6-6 6',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 pause:'M8 5v14m8-14v14',camera:'M3 7h4l2-3h6l2 3h4v13H3Z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 undo:'M3 12l6-6m-6 6 6 6m-6-6h11q7 0 7 7',
 edit:'M3 21l1-5L17 3l4 4L8 20Z M14 6l4 4',
 replay:'M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6M10 9l5 3-5 3Z',
 restart:'M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6'
};
const icon=k=>'<svg viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(k==='pause'?3:1.65)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>';
document.querySelectorAll('[data-i]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.i)));
let opt={aim:0,quality:0,vol:76,air:18,mute:false,level:1,game:0,stars:[],intro:true};
try{Object.assign(opt,JSON.parse(localStorage.getItem('billiards-se-v1')))}catch{}
function save(){try{localStorage.setItem('billiards-se-v1',JSON.stringify(opt))}catch{}}
let mode='',nine=false,turn=0,teams=[0,0],opening=false,bs=[],shot=null,before=[],aim=0,power=.91,sx=0,sy=0,call=-1,hand=false,edit=false,drag=null,task=0,strokes=0,ended=false,modal='',cam=0,yaw=0,pitch=1.03,zoom=1,prep=0,thinking=0,ai=null,record=[],replaying=false,rtick=0,message='',until=0,clock=0,dirty=true,acc=0;
let poolRoom=null,seat,pending=false,settled,sourceReady=false,nextShot,sharedAim=0;
const waiting=()=>poolRoom&&(turn!==seat||pending||!poolRoom.started());
const vsBot=()=>mode==='solo'&&turn===1,freeze=()=>waiting()||!!modal||ended||!!shot||!!prep||replaying||vsBot();
const names=()=>poolRoom?poolRoom.players.map((p,i)=>i===seat?'Du':p.avatar+' Kompis'):mode==='solo'?['Du','Datorn']:['Spelare 1','Spelare 2'];
function tell(text,sec=2.6){message=text;until=clock+sec;dirty=true}
let timeout=0;
function note(t){$('notice').textContent=t;$('notice').hidden=false;clearTimeout(timeout);timeout=setTimeout(()=>$('notice').hidden=true,2500)}
let ac,vol,air,buf,echo,rolling,sounds=0;
function soundInit(){
 if(!ac)try{
  ac=new (window.AudioContext||window.webkitAudioContext)();
  vol=ac.createGain();vol.gain.value=0;vol.connect(globalThis.FPGameAudio?.output(ac) || ac.destination);air=ac.createGain();air.gain.value=0;air.connect(globalThis.FPGameAudio?.output(ac) || ac.destination);
  buf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);let arr=buf.getChannelData(0);
  for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1;
  let src=ac.createBufferSource(),filter=ac.createBiquadFilter();filter.frequency.value=245;
  src.buffer=buf;src.loop=true;src.connect(filter).connect(air);src.start();
  let rub=ac.createBufferSource(),low=ac.createBiquadFilter();rolling=ac.createGain();rolling.gain.value=0;
  rub.buffer=buf;rub.loop=true;low.type='bandpass';low.frequency.value=390;rub.connect(low).connect(rolling).connect(vol);rub.start();
  echo=ac.createConvolver();let ir=ac.createBuffer(1,ac.sampleRate*.42,ac.sampleRate),data=ir.getChannelData(0);
  for(let i=400;i<data.length;i++)data[i]=(Math.random()-.5)*exp(-6*i/data.length);
  echo.buffer=ir;let wet=ac.createGain();wet.gain.value=.18;echo.connect(wet).connect(vol)
 }catch{}
 if(ac){ac.resume().catch(()=>{});mix()}
}
function mix(){
 if(ac){vol.gain.setTargetAtTime(opt.mute?0:opt.vol*.009,ac.currentTime,.012);air.gain.setTargetAtTime(opt.mute?0:opt.air*.00048,ac.currentTime,.022)}
 document.querySelector('[data-a=sound]').innerHTML=icon(opt.mute?'mute':'sound')
}
function fx(kind,v,b){
 if(!ac||opt.mute||sounds++>13)return;
 let pan=ac.createStereoPanner?ac.createStereoPanner():ac.createGain(),pos=V(b.x,0,b.y).project(camera);
 if(pan.pan)pan.pan.value=clamp(pos.x,-.94,.94);pan.connect(vol);pan.connect(echo);
 let t=ac.currentTime+(shot?shot.t%H:0)+sounds*.001;
 for(let i=0;i<3;i++){
  let gain=ac.createGain(),o,f=[540,1710,164,293][kind]*(.95+.10*Math.random()),duration=[.068,.033,.11,.21][kind];
  if(i===2){
   o=ac.createBufferSource();o.buffer=buf;
   let filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.value=f*2.7;o.connect(filter).connect(gain)
  }else{
   o=ac.createOscillator();o.frequency.value=f*(i?2.54:1);o.connect(gain)
  }
  let when=t+(kind===3&&i?i*.048:0);
  gain.gain.setValueAtTime(max(.0002,min(.25,.114*sqrt(v))*(i===0?1:i===1?.44:1.47)),when);
  gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
  gain.connect(pan);o.start(when);o.stop(when+duration+.01)
 }
}
const btn=(a,t,g='')=>'<button data-a="'+a+'" class="'+g+'">'+t+'</button>';
function dialog(id,title,content,closable=true){
 if(rolling)rolling.gain.setTargetAtTime(0,ac.currentTime,.03);modal=id;$('cover').hidden=false;$('pop').hidden=true;
 $('panel').innerHTML=(closable?btn('close','×','close'):'')+'<h2>'+title+'</h2>'+content;$('panel').scrollTop=0;drag=null
}
function close(){modal='';$('cover').hidden=true;dirty=true}
function select(k,t,items){return '<label>'+t+'<select data-key="'+k+'">'+items.map((s,i)=>'<option value="'+i+'" '+(opt[k]===i?'selected':'')+'>'+s+'</option>').join('')+'</select></label>'}
function range(k,t){return '<label>'+t+'<input type="range" min="0" max="100" data-key="'+k+'" value="'+opt[k]+'"></label>'}
function setup(m){
 dialog(m,m==='solo'?'Mot datorn':'Två spelare',select('game','Spelform',['8-ball','9-ball'])+(m==='solo'?select('level','Svårighetsgrad',['Lätt','Medel','Svår','Expert']):'<p>Turas om på samma skärm.</p>')+select('aim','Sikthjälp',['Full','Begränsad','Av'])+btn('start','Starta match','gold'))
}
function settings(){
 dialog('settings','Inställningar',select('quality','Grafik',['Auto','Ultra','Hög','Medel','Låg'])+select('aim','Sikthjälp',['Full','Begränsad','Av'])+range('vol','Ljudeffekter')+range('air','Rumsljud')+(!mode?btn('intro','Visa intro'):'')+btn('sound',opt.mute?'Slå på ljudet':'Stäng av ljudet')+btn('close','Klar','gold'))
}
function help(){
 dialog('help','Så spelar du','<div class="help"><p><b>Sikta</b> genom att trycka på bordet eller dra med ett finger. Finjustera med pilarna. Dra i reglaget och tryck på Stöt eller mellanslag. Med mus kan du också dra bakåt från det vita klotet och släppa.</p><p><b>Skruv</b> väljer du på det vita klotet bredvid reglaget. Över mitten ger medskruv, under ger underskruv. Flytta åt sidan för sidoskruv.</p><p><b>Kamera</b> byter vy. Nyp med två fingrar eller använd mushjulet för att zooma. Rotera med två fingrar eller höger musknapp. I fri vy kan du också dra med ett finger. I kövyn ändrar du siktet genom att dra i sidled.</p><p><b>8-ball</b> • Bordet är öppet efter sprängningen. Första sänkta färgklotet i en godkänd stöt därefter avgör hel eller halv. Sänk din grupp och välj sedan ficka för åttan genom att trycka nära den. För tidig åtta, fel ficka eller felstöt när åttan går i ger förlust. Åttan läggs tillbaka vid sprängning.</p><p><b>9-ball</b> • Träffa lägsta numret först. En korrekt sänkt nia vinner direkt, även via kombination.</p><p><b>Husregler</b> • Vid sprängning krävs ett sänkt klot eller fyra olika färgklot i vall. Efter första träffen ska ett klot gå i eller nå vall. Vid fel får motståndaren flytta vitt fritt. Du fortsätter när du sänker rätt klot. Bara åttans ficka behöver anges. Ingen push-out eller regel om tre fel.</p></div>'+btn('close','Jag förstår','gold'))
}
function tasks(){
 dialog('tasks','Utmaningar','<p>'+opt.stars.reduce((s,n)=>s+(n||0),0)+' av 90 stjärnor</p><div class="grid">'+puzzles.map((p,i)=>btn('task'+i,(i+1)+'<small>'+'★'.repeat(opt.stars[i]||0)+'☆'.repeat(3-(opt.stars[i]||0))+'</small>')).join('')+'</div>')
}
function pause(){
 if(poolRoom)return poolRoom.board();
 dialog('pause','Paus',btn('close','Fortsätt','gold')+btn('restart','Börja om')+(mode==='task'?btn('tasks','Alla utmaningar'):'')+btn('settings','Inställningar')+btn('help','Så spelar du')+btn('home','Huvudmeny')+'<a class="park" href="/?view=games">← Fritidsparken</a>')
}
function setPow(p){power=clamp(p,.01,1);$('power').value=Math.round(power*100);$('pct').textContent=$('power').value+' %';dirty=true}
function spinDot(){
 document.querySelectorAll('.orb i').forEach(e=>{e.style.left=(50+40*sx)+'%';e.style.top=(50-40*sy)+'%'});dirty=true
}
let glide=null;
function setCam(k,smooth=false){
 glide=smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches?{p:camera.position.clone(),q:camera.quaternion.clone(),f:camera.fov,t:clock}:null;
 cam=k;yaw=innerHeight>innerWidth? -pi/2:0;pitch=1.03;zoom=1;dirty=true}
function start(m){
 mode=m;close();$('home').hidden=$('utility').hidden=true;$('hud').hidden=false;$('pop').hidden=true;
 turn=0;teams=[0,0];nine=poolRoom?poolRoom.track==='9':!!opt.game&&['solo','two'].includes(m);opening=['solo','two'].includes(m);
 bs=m==='task'?puzzleBalls(task):rack(nine);shot=ai=drag=null;before=[];record=[];replaying=ended=edit=hand=false;thinking=prep=acc=strokes=until=0;
 for(let b of bs){
  let a=b.n*7.2;b.q=new T.Quaternion().setFromEuler(new T.Euler(-.6-.42*sin(a),.58*cos(a),a,'YXZ')).toArray()
 }
 if(opening||m==='practice')bs[0].y=-.25;
 aim=m==='task'?atan2(bs[1].y-bs[0].y,bs[1].x-bs[0].x):atan2(.25,X);call=-1;sx=sy=0;
 setPow(m==='task'?.37:.97);spinDot();setCam(0);pointers.clear();hud()
}
function mini(n){let c=colors[n>8?n-8:n];return '<span class="ball" style="--c:'+(n>8?'linear-gradient(#fff 18%,'+c+' 19% 81%,white 82%)':c)+'"><i>'+n+'</i></span>'}
function onBlack(){return !nine&&!!teams[turn]&&goals(bs,false,teams[turn])[0]?.n===8}
function hud(){
 let txt='',tools='';
 if(mode==='practice'){
  const sunk=bs.filter(b=>b.n&&b.p>=0).length;
  txt='<b>Träning</b> '+sunk+(sunk===1?' sänkt':' sänkta');
  if(before.length)tools+=tool('undo','Ångra stöt');tools+=tool('edit','Flytta eller lägg till klot')
 }else if(mode==='task'){
  let p=puzzles[task];txt=(task+1)+'. '+p[0]+' <em>'+strokes+' / '+(p[2]+2)+'</em>';tools+=tool('restart','Börja om')
 }else{
  let p=names().map((n,i)=>'<div class="player '+(turn===i?'on':'')+'">'+n+(nine?'':teams[i]?'<div class="row">'+goals(bs,false,teams[i]).map(b=>mini(b.n)).join('')+'</div>':'')+'</div>');
  txt=p[0]+'<b>'+(nine?'9-ball':'8-ball')+'</b>'+p[1]+(nine&&goals(bs,true)[0]?mini(goals(bs,true)[0].n):'')
 }
 if(!poolRoom&&record.length&&!shot)tools+=tool('replay','Repris');
 $('tools').innerHTML=tools;$('score').innerHTML=txt;
 $('controls').hidden=!!waiting()||!!shot||vsBot()||replaying||edit||ended||!!prep;
 $('tools').hidden=!!shot||replaying||ended||!!prep||vsBot();
 $('endReplay').hidden=!replaying;dirty=true;status()
}
function tool(k,t){return '<button data-a="'+k+'" title="'+t+'">'+icon(k)+'</button>'}
function status(){
 let p=puzzles[task],goal={combo:'Sänk klot '+(p[1].length/2-1)+' via klot 1',bank:'Sänk färgklotet via en vall',zone:'Sänk klotet och stanna med vitt i ringen'}[p[3]];
 let s=replaying?'Repris · slowmotion':shot||prep?'':clock<until?message:waiting()?(seat===turn?'Väntar på bordet…':'Din kompis siktar…'):vsBot()?'Datorn siktar …':edit?'Dra klot för att flytta • Tryck för att ta bort':onBlack()&&call<0?'Välj ficka för åttan':hand?'Boll i hand · dra vitt till önskad plats':mode==='task'?goal||'Sänk alla färgklot':opening?'Sikta och stöt för att spränga':mode==='practice'&&!strokes?'Tryck på pennan för att placera klot':poolRoom?'Din tur':'';
 if(s!==$('status').textContent)$('status').textContent=s
}
function finish(title,reason){
 ended=true;hud();dialog('end',title,'<p>'+reason+'</p>'+(mode==='task'?((task<29?btn('next','Nästa utmaning','gold'):'')+btn('restart','Försök igen')+btn('tasks','Alla utmaningar')):btn('restart','Spela igen','gold'))+btn('replay','Visa repris')+btn('home','Huvudmeny'),false)
}
function hit(){
 if(freeze()||!mode||edit)return;
 if(onBlack()&&call<0)return note('Tryck på en ficka för åttan');
 if(poolRoom){
  const previous=poolRoom,sequence=strokes;
  pending=true;hud();poolRoom.act([strokes,aim%(2*pi),power,sx,sy,call,bs[0].x,bs[0].y]);
  setTimeout(()=>{
   if(previous===poolRoom&&sequence===strokes&&pending&&!shot&&!prep){pending=false;hud()}
  },2500);
  return
 }
 prepare()
}
function prepare(){prep=.19;hand=false;$('pop').hidden=true;hud()}
function launch(){
 before=copy(bs);shot=strike(bs,aim,power,sx,sy,fx);record=[copy(bs)];acc=0;prep=0;strokes++;
 if(cam===1)setCam(0);
 hud()
}
function resolve(){
 if(rolling)rolling.gain.setTargetAtTime(0,ac.currentTime,.055);
 let g=shot;shot=null;sx=sy=0;spinDot();setPow(.38);
 if(poolRoom){
  sourceReady=true;pending=true;syncTable();return
 }
 let c=bs[0],scratch=c.p>=0;
 if(scratch)place(bs,c,-X/2,0);
 if(mode==='task'){
  let [,coords,par,rule,zone]=puzzles[task];
  let hit=bs.slice(1).every(b=>b.p>=0);
  if(rule==='bank')hit=hit&&g.bank.has(1);
  if(rule==='combo')hit=g.first===1&&bs[bs.length-1].p>=0&&g.pots.indexOf(bs.length-1)>=0;
  if(rule==='zone')hit=hit&&hypot(c.x-zone[0],c.y-zone[1])<=zone[2];
  if(hit&&!scratch){
   let stars=clamp(3+par-strokes,1,3);opt.stars[task]=max(opt.stars[task]||0,stars);save();
   return finish('Bra spelat!','★'.repeat(stars)+'☆'.repeat(3-stars)+' · '+strokes+(strokes===1?' stöt':' stötar'))
  }
  if(strokes>=par+2||scratch||rule&&g.pots.length){
   ended=true;hud();return dialog('end','Försök igen', '<p>'+(scratch?'Vita klotet gick i.':rule&&g.pots.length?'Stöten uppfyllde inte målet.':'Stötarna är slut.')+'</p>'+btn('restart','Försök igen','gold')+btn('replay','Visa repris')+btn('tasks','Utmaningar')+btn('home','Huvudmeny'),false)
  }
 }else if(mode==='practice'){
  if(scratch)tell('Vitt är tillbaka på bordet');
  if(bs.slice(1).every(b=>b.p>=0))tell('Bordet är rensat!')
 }else{
  let r=ruling(g,before,nine,teams[turn],opening,call);
  if(r.win){
   let winner=r.win===1?turn:1-turn;
   return finish(names()[winner]+' vann!',r.foul||'Matchen är avgjord.')
  }
  if(r.spot)place(bs,bs.find(b=>b.n===r.spot),.635,0);
  if(r.team){teams[turn]=r.team;teams[1-turn]=3-r.team}
  if(!r.keep)turn=1-turn;
  hand=!!r.foul;
  let who=names()[turn];
  tell(r.foul?r.foul+' · '+who+' får boll i hand':who+(r.keep?' fortsätter':' börjar nästa tur')+(teams[turn]?teams[turn]===1?' · Hel':' · Halv':''),2.2);
  opening=false;call=-1;
  if(vsBot()){
   if(hand)place(bs,c,-.49,-.13);
   thinking=1.6;ai=null
  }else if(nine){
   let b=goals(bs,true)[0];aim=atan2(b.y-c.y,b.x-c.x)
  }
 }
 hud()
}
function startReplay(){
 if(!record.length||shot)return;
 if(!ended)close();else{modal='';$('cover').hidden=true}
 $('pop').hidden=true;replaying=true;rtick=0;hud()
}
function endReplay(){
 $('pop').hidden=true;
 replaying=false;hud();if(ended){modal='end';$('cover').hidden=false}
}
function togglePop(k,html){
 let p=$('pop');if(!p.hidden&&p.dataset.kind===k){p.hidden=true;return}
 p.dataset.kind=k;p.innerHTML=html;p.hidden=false
}
function editBar(){
 $('tools').innerHTML=tool('edit','Avsluta redigering')+'<button data-a="add" title="Lägg till klot">+</button><button data-a="clear" title="Rensa bordet">−</button>'
}
function action(a){
 if(a==='skip'){stopIntro();return}
 if(a==='intro'){close();playIntro();return}
 if(a==='endReplay')return endReplay();
 if(a==='close'){
  if(mode&&['settings','help','tasks'].includes(modal)&&!ended)return pause();
  if(ended){modal='end';$('cover').hidden=false;return finish('Avslutat','Välj en ny omgång')}
  return close()
 }
 if(a==='sound'){opt.mute=!opt.mute;save();mix();if(modal==='settings')settings();return}
 if(a==='full'){
  try{
   let d=document.documentElement;
   let p=document.fullscreenElement?document.exitFullscreen():d.requestFullscreen?d.requestFullscreen():d.webkitRequestFullscreen?d.webkitRequestFullscreen():note('Helskärm stöds inte här');
   if(p)p.catch(()=>note('Helskärm stöds inte här'))
  }catch{note('Helskärm stöds inte här')}return
 }
 if(a==='settings')return settings();
 if(a==='help')return help();
 if(a==='solo'||a==='two')return setup(a);
 if(a==='start')return start(modal);
 if(a==='practice')return start(a);
 if(a==='tasks')return tasks();
 if(a.startsWith('task')){task=+a.slice(4);return start('task')}
 if(a==='next'){task++;return start('task')}
 if(a==='restart')return start(mode);
 if(a==='home'){
  mode='';replaying=ended=false;shot=null;close();guides.visible=false;$('home').hidden=$('utility').hidden=false;$('hud').hidden=true;return
 }
 if(a==='pause'){if(replaying)return endReplay();return pause()}
 if(a==='replay')return startReplay();
 if(a==='cam')return togglePop(a,['Klassisk 3D','Bakom kön','Ovanifrån','Fri kamera'].map((s,i)=>btn('view'+i,s,cam===i?'gold':'')).join('')+btn('resetCam','Återställ zoom'));
 if(a.startsWith('view')||a==='resetCam'){setCam(a==='resetCam'?cam:+a.slice(4),true);$('pop').hidden=true;return}
 if(freeze())return;
 if(a==='spin'){togglePop(a,'<b>Skruv</b><div class="orb" id="spin"><i></i></div>'+btn('center','Centrera')+btn('ok','Klar','gold'));spinDot();return}
 if(a==='center'){sx=sy=0;spinDot();return}
 if(a==='ok'){$('pop').hidden=true;return}
 if(a==='minus'||a==='plus'){aim+=a==='minus'?-.0015:.0015;dirty=true}
 if(a==='hit')hit();
 if(a==='undo'&&before.length){bs=copy(before);before=[];record=[];strokes--;hud()}
 if(a==='edit'){edit=!edit;$('pop').hidden=true;hud();if(edit)editBar()}
 if(a==='clear'){bs=bs.slice(0,1);before=[];record=[];dirty=true;hud();editBar()}
 if(a==='add'){
  let nums=Array.from({length:15},(_,i)=>i+1).filter(n=>!bs.some(b=>b.n===n&&b.p<0));
  if(!nums.length)return note('Alla klot är på bordet');
  togglePop(a,'<b>Lägg till klot</b><div class="grid">'+nums.map(n=>btn('ball'+n,mini(n))).join('')+'</div>')
 }
 if(a.startsWith('ball')){
  let n=+a.slice(4),b=bs.find(b=>b.n===n)||make(n,0,0);
  if(!bs.includes(b))bs.push(b);place(bs,b,0,0);$('pop').hidden=true;before=[];record=[];dirty=true
 }
}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(b){soundInit();if(b.dataset.a)action(b.dataset.a)}});
document.addEventListener('input',e=>{
 let k=e.target.dataset.key;if(k){opt[k]=+e.target.value;if(k==='quality')dynamicScale=1;save();mix();if(k==='quality')resize(opt.quality);dirty=true}
 if(e.target.id==='power')setPow(e.target.value/100)
});
function setSpin(e){
 let r=$('spin').getBoundingClientRect(),x=((e.clientX-r.left)/r.width-.5)/.4,y=(.5-(e.clientY-r.top)/r.height)/.4,m=max(1,hypot(x,y));
 sx=x/m;sy=y/m;spinDot()
}
$('pop').onpointerdown=e=>{if(e.target.closest('#spin')){$('spin').setPointerCapture(e.pointerId);setSpin(e)}};
$('pop').onpointermove=e=>{if($('spin')?.hasPointerCapture(e.pointerId))setSpin(e)};
const guides=group(),zring=new T.RingGeometry(.9,1,72),beam=new T.BoxGeometry(1,1,1);
let marks=[];
function mark(geo,x,z,w,d,a,color,opacity,y=R){
 let i=marks.length;
 let m=guides.children[i]||mesh(geo,new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide}),guides);
 m.visible=true;m.geometry=geo;m.position.set(x,y,z);m.material.color.set(color);m.material.opacity=opacity;
 m.rotation.set(geo===beam?0:-pi/2,geo===beam?-a:0,0);
 m.scale.set(w,geo===beam?.0016:w,d);marks.push(m)
}
function ring(x,z,r,c=0xffe6a3,h=R){mark(zring,x,z,r,r,0,c,.94,h)}
function line(a,b,c=0xfff8de,alpha=.72,w=.0033){
 let u=b.x-a.x,v=b.y-a.y;mark(beam,(a.x+b.x)/2,(a.y+b.y)/2,hypot(u,v),w,atan2(v,u),c,alpha)
}
function guide(){
 guides.visible=!replaying;marks=[];for(let m of guides.children)m.visible=false;
 let c=bs[0];
 if(mode==='task'&&puzzles[task][4]){let [x,y,r]=puzzles[task][4];ring(x,y,r,0xffdb76,.001)}
 if(shot||edit||ended||replaying)return;
 if(hand)ring(c.x,c.y,.043);
 if(onBlack())holes.forEach(([x,y],i)=>ring(x,y,.056,i===call?0xffbc2b:0xf8f2d5,.055));
 if(opt.aim===2||vsBot())return;
 let t=trace(bs,c,aim);line(c,t);
 if(!opt.aim){
  let b=t.obj;
  if(b){
   ring(t.x,t.y,R,0xffffff);
   let a=atan2(b.y-t.y,b.x-t.x),d=min(trace(bs,b,a,c).d,.68);
   line(b,{x:b.x+d*cos(a),y:b.y+d*sin(a)},0xffda7f,.94,.004);
   let v=sin(aim-a)*.22;line(t,{x:t.x-v*sin(a),y:t.y+v*cos(a)},0xffffff,.5);
  }else if(!holes.some(([x,y])=>hypot(t.x-x,t.y-y)<.106)){
   let d=min(.32,trace(bs,t,t.reflect,c).d);
   line(t,{x:t.x+d*cos(t.reflect),y:t.y+d*sin(t.reflect)},0xffffff,.39)
  }
 }
}
function stick(){
 stickA.value.y=stickB.value.y=-5;
 cue.visible=!(edit||ended||replaying||(shot&&shot.t>.14));
 if(!cue.visible)return;
 let a=cos(aim),b=sin(aim),c=shot?before[0]:bs[0],h=R+sy*.016,side=sx*.016;
 let lift=.044;
 for(let o of bs){
  if(!o.n||o.p>=0)continue;
  let u=c.x-o.x,v=c.y-o.y,d=u*a+v*b,l=abs(u*b-v*a-side);
  if(d>.018&&l<R+.009&&d<1.46)lift=max(lift,(R-h+sqrt((R+.009)**2-l*l))/d)
 }
 let wallDist=min((X+Math.sign(a)*c.x)/abs(a),(Y+Math.sign(b)*c.y)/abs(b));
 lift=max(lift,(.057-h)/wallDist);
 let dir=V(-a,lift,-b).normalize(),pull=.007+.105*power;
 if(prep)pull=(.12*power+.023)*(1-(1-prep/.19)**3);
 if(shot){
  let gap=trace(before,before[0],aim).d;
  pull=-min(.054,gap*.84)*sin(shot.t*pi/.14)
 }
 cue.position.set(c.x-side*b,h,c.y+side*a).addScaledVector(dir,sqrt(R*R-side*side-(h-R)**2)+pull);
 cue.quaternion.setFromUnitVectors(V(0,1,0),dir);stickA.value.copy(cue.position);stickB.value.copy(cue.position).addScaledVector(dir,1.45)
}
function cameraView(){
 let w=innerWidth,h=innerHeight,asp=w/h;
 if(cam===1){
  let c=bs[0],dx=cos(aim),dy=sin(aim);
  camera.position.set(c.x-.49*dx,.218,c.y-.49*dy);camera.lookAt(c.x+dx*.49,0,c.y+dy*.49);camera.fov=52/zoom
 }else{
  let theta=cam===2?pi/2-.0001:pitch;
  let angle=cam===2?(asp<1?-pi/2:0):yaw;
  let fov=cam===2?15:36;
  let vec=V(sin(angle)*cos(theta),sin(theta),cos(angle)*cos(theta));
  let dist=0;
  let availH=h-(h<550?96:156),availW=w-(w<550?22:62);
  for(let x of [-1.452,1.452])for(let z of [-.815,.815]){
   let u=abs(x*cos(angle)-z*sin(angle)),v=x*sin(angle)+z*cos(angle);
   dist=max(dist,max(u*h/availW,abs(v)*sin(theta)*h/availH)/Math.tan(fov*pi/360)+v*cos(theta))
  }
  let target=V(0,0,0);
  if(cam===3)dist=3.0;
  camera.position.copy(vec).multiplyScalar(dist/zoom);camera.lookAt(target);camera.fov=fov
 }
 if(glide){
  let t=clamp((clock-glide.t)/.38,0,1),k=1-t*t*(3-2*t);
  camera.position.lerp(glide.p,k);camera.quaternion.slerp(glide.q,k);camera.fov+=(glide.f-camera.fov)*k;
  if(t===1)glide=null
 }
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
function boardPoint(e,height=R){
 let v=V(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2,.4).unproject(camera).sub(camera.position);
 return camera.position.clone().addScaledVector(v,(height-camera.position.y)/v.y)
}
const pointers=new Map(),canvas=$('view');
canvas.oncontextmenu=e=>e.preventDefault();
function pair(){
 let [u,v]=Array.from(pointers.values());
 return {x:(u.x+v.x)/2,y:(u.y+v.y)/2,d:hypot(u.x-v.x,u.y-v.y)||1}
}
canvas.onpointerdown=e=>{
 soundInit();$('pop').hidden=true;if(!mode||modal||replaying||glide)return;
 canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size>=2){drag={type:'pair',...pair()};return}
 let p=boardPoint(e),c=bs[0],d=hypot(p.x-c.x,p.z-c.y);
 let target=bs.filter(b=>b.p<0).find(b=>hypot(p.x-b.x,p.z-b.y)<.058);
 let pocket=holes.findIndex(([x,y])=>hypot(x-p.x,y-p.z)<.147);
 let type=e.button===2||cam===3?'orbit':freeze()?'none':edit?'edit':hand&&d<.079?'place':onBlack()&&pocket>=0?'pocket':cam===1?'fine':d<.045&&e.pointerType==='mouse'?'pull':'aim';
 drag={type,p,x:e.clientX,y:e.clientY,old:aim,power,target,moved:false,pocket};
};
canvas.onpointermove=e=>{
 if(!pointers.has(e.pointerId)||!drag)return;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 let g=drag,dx=e.clientX-g.x,dy=e.clientY-g.y;
 if(hypot(dx,dy)>5)g.moved=true;
 if(g.type==='pair'&&pointers.size>=2){
  let m=pair();zoom=clamp(zoom*m.d/g.d,.8,2.4);orbit(m.x-g.x,m.y-g.y);Object.assign(g,m)
 }else if(g.type==='orbit'){orbit(dx,dy);g.x=e.clientX;g.y=e.clientY}
 else if(!freeze()&&g.moved){
  let p=boardPoint(e),c=bs[0];
  if(g.type==='aim')aim=atan2(p.z-c.y,p.x-c.x);
  if(g.type==='fine')aim=g.old+dx*.0023;
  if(g.type==='pull')setPow(((g.p.x-p.x)*cos(aim)+(g.p.z-p.z)*sin(aim))/.4);
  if(g.type==='place'||g.type==='edit'){
   let b=g.type==='place'?c:g.target;
   if(b&&legalPos(bs,b,p.x,p.z)){b.x=p.x;b.y=p.z;if(edit){record=[];before=[]}}
  }
 }
 dirty=true
};
function orbit(x,y){
 if(cam!==3){if(cam===1)yaw=atan2(-cos(aim),-sin(aim));cam=3}
 yaw-=x*.007;pitch=clamp(pitch+y*.006,.096,pi/2-.001)
}
canvas.onpointerup=e=>{
 pointers.delete(e.pointerId);let g=drag;drag=null;
 if(!g||freeze())return;
 let p=boardPoint(e),c=bs[0];
 if(g.type==='aim'&&!g.moved){
  let b=opt.aim===0&&bs.find(o=>o.p<0&&o.n&&hypot(o.x-p.x,o.y-p.z)<R*.64);
  aim=b?atan2(b.y-c.y,b.x-c.x):atan2(p.z-c.y,p.x-c.x)
 }
 if(g.type==='pull'&&g.moved&&power>.025)hit();
 if(g.type==='pocket'){call=g.pocket;until=0;tell('Ficka vald',1)}
 if(g.type==='edit'&&!g.moved&&g.target?.n){bs=bs.filter(b=>b!==g.target);record=[];before=[]}
 dirty=true
};
canvas.onpointercancel=e=>{pointers.delete(e.pointerId);drag=null};
canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*exp(-e.deltaY*.001),.8,2.4);dirty=true};
document.onkeydown=e=>{
 if(e.target.id==='fp-together')return;
 if(intro){stopIntro();return}
 if(e.key==='Escape'){
  if(modal&&!ended)action('close');else if(mode&&!modal)action('pause');return
 }
 if(!mode||freeze()||edit||e.target.tagName==='SELECT')return;
 if(e.key===' '){e.preventDefault();soundInit();hit()}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();aim+=(e.key==='ArrowRight'?1:-1)*(e.shiftKey?.0005:.002)}
 if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();setPow(power+(e.key==='ArrowUp'?.02:-.02))}
 dirty=true
};
function tick(dt){
 clock+=dt;status();
 if(poolRoom&&!freeze()&&clock-sharedAim>=.08){
  sharedAim=clock;
  poolRoom.send([power,aim%(2*pi),sx,sy,call,bs[0].x,bs[0].y,strokes])
 }
 if(replaying){
  rtick+=dt*30;if(rtick>=record.length){endReplay();return}
  let frame=record[Math.floor(rtick)],b=frame[0],t=rtick/record.length;
  let target=frame.find(o=>o.fall>0&&o.fall<.16)||frame.filter(o=>o.p<0).sort((a,b)=>hypot(b.vx,b.vy)-hypot(a.vx,a.vy))[0]||b;
  let a=.38+t*1.7;
  if(!rtick||rtick<=4)replayAim.set(b.x,0,b.y);
  replayAim.lerp(V(target.x,.015,target.y),1-exp(-4*dt));
  camera.position.copy(replayAim).add(V(sin(a)*.69,.36,cos(a)*.69));camera.lookAt(replayAim);camera.fov=46;camera.updateProjectionMatrix();
  drawBalls(frame);cue.visible=guides.visible=false;render(.77);return
 }
 if(!ended){
  if(prep>0){prep-=dt;if(prep<=0)launch();dirty=true}
  else if(shot){
   dirty=true;acc+=dt;sounds=0;
   if(rolling&&!modal)rolling.gain.setTargetAtTime(min(.055,bs.reduce((s,b)=>s+(b.p<0?hypot(b.vx,b.vy):0),0)*.009),ac.currentTime,.065);
   while(acc>=H&&shot){
    acc-=H;
    let more=step(shot,H/2)&&step(shot,H/2);
    if(shot.t*60>=record.length)record.push(copy(bs));
    if(!more)resolve()
   }
  }else if(vsBot()){
   thinking-=dt;
   if(!ai&&thinking<1.16){ai=plan(bs,nine,teams[turn],opening,opt.level);call=ai.call}
   if(ai){
    aim+=atan2(sin(ai.a-aim),cos(ai.a-aim))*min(1,dt*6);setPow(power+(ai.p-power)*min(1,dt*5));
    if(thinking<=0){aim=ai.a;sy=ai.sy;sx=ai.sx;setPow(ai.p);prepare();ai=null}
   }
  }
 }
 if(!dirty)return;
 cameraView();drawBalls(bs);stick();guide();render();dirty=!!glide
}
const replayAim=V();
let prev=0,lastTitle=-1,intro=null,homeTime=0,frameCost=0,timing=0;
function playIntro(){
 homeTime=-999;intro={t:0,bs:rack(),strike:null};$('home').hidden=$('utility').hidden=true;$('skip').hidden=false;
 guides.visible=false
}
function stopIntro(){
 intro=null;opt.intro=false;save();$('home').hidden=$('utility').hidden=false;$('skip').hidden=true;dirty=true
}
function movie(dt){
 let u=intro,t=u.t+=dt;
 if(t>9.75){stopIntro();titleScene(0);return}
 if(t<2.1){
  titleScene(t*2);return
 }
 let c=u.bs[0];cue.visible=false;stickA.value.y=stickB.value.y=-5;
 let focus=0;
 if(t<4.2){
  let k=(t-2.1)/2.1;
  camera.position.set(.366+k*.15,.099,-.225+k*.085);
  camera.lookAt(.737,.031,-.018);camera.fov=33;focus=.379-.151*k
 }else if(t<6){
  camera.position.set(-.84,.086,.143);camera.lookAt(-.691,.021,.0);camera.fov=32;focus=.207;
  let m=.054+.065*(1-((t-4.2)/1.8)**4)-.025*(max(0,t-5.8)/.2);
  cue.position.set(c.x-m,R+.002,0);cue.quaternion.setFromUnitVectors(V(0,1,0),V(-1,.08,0).normalize());cue.visible=true;
  stickA.value.copy(cue.position);stickB.value.set(-1.8,.12,0)
 }else{
  if(!u.strike){sounds=0;u.strike=strike(u.bs,0,.97,0,0,fx)}
  let k=t-6;
  let current=k<.2?k:.2+(k-.2)*(.16+.064*k);
  sounds=0;
  while(u.strike.t<current)step(u.strike,H/2);
  let move=clamp((k-1.11)/2.63,0,1);move=move*move*(3-2*move);
  camera.position.set(.32-move*2.15,.161+.875*move,.435+move*1.72);
  camera.lookAt(.687*(1-move),.018,0);camera.fov=33+move*18;focus=k<1.17?.53:0
 }
 camera.updateProjectionMatrix();drawBalls(u.bs);render(focus)
}
for(let event of ['pointerdown','keydown','pointermove'])document.addEventListener(event,()=>{homeTime=0});

function loop(ms){
 requestAnimationFrame(loop);
 let dt=min(.12,(ms-prev)/1000);prev=ms;
 if(document.hidden)return;
 if(opt.quality===0&&(shot||intro||replaying)&&!modal){
  frameCost+=dt;timing++;
  if(timing>=24){
   if(frameCost/timing>.029&&dynamicScale>.68){dynamicScale=max(.68,dynamicScale*.82);resize(0);dirty=true}
   timing=0;frameCost=0
  }
 }
 if(!mode){
  if(intro){movie(dt);return}
  if(!modal&&!document.getElementById('fp-together')?.shadowRoot?.querySelector('dialog[open]')&&opt.intro&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&(homeTime+=dt)>12){playIntro();return}
  if(dirty||(!modal&&ms-lastTitle>42)){lastTitle=ms;titleScene(ms/1000);dirty=false}
 }else if(!modal||dirty){tick(modal?0:dt);if(modal)dirty=false}
}
window.onresize=()=>{resize(opt.quality);if(cam!==3)yaw=innerHeight>innerWidth?-pi/2:0;dirty=true};
canvas.addEventListener('webglcontextrestored',()=>{dirty=true});
document.addEventListener('visibilitychange',()=>{if(ac){if(document.hidden)ac.suspend();else ac.resume()}prev=performance.now()});
mix();resize(opt.quality);requestAnimationFrame(loop);window.billiardsReady=true;

// Room shots are authorised by the referee. Render the stroke with the
// existing fixed-step simulation, then snap to the referee's settled table.
function syncTable(){
 if(!settled||!sourceReady)return;
 const [tag,n,who,t0,t1,foul,winner,...balls]=settled;
 settled=null;sourceReady=false;pending=false;turn=who;teams=[t0,t1];hand=!!foul;
 strokes=n;call=-1;opening=n===0;shot=null;prep=0;sx=sy=0;
 for(let i=0;i<bs.length;i++){
  const [x,y,p]=balls.slice(i*3,i*3+3);
  bs[i]={...make(bs[i].n,x,y),q:bs[i].q,p,fall:p>=0?.3:0}
 }
 if(winner>=0){ended=true;tell(winner===seat?'Du vann!':'Din kompis vann!')}
 else if(tag===2){
  if(nine){
   const target=goals(bs,true)[0];if(target)aim=atan2(target.y-bs[0].y,target.x-bs[0].x)
  }
  tell((turn===seat?'Din tur':'Din kompis tur')+(hand?' · Boll i hand':teams[turn]===1?' · Hel':teams[turn]===2?' · Halv':''),2.6)
 }
 spinDot();hud();
 if(nextShot){const v=nextShot;nextShot=null;onlineStroke(v)}
}
function onlineStroke(v){
 if(!poolRoom)return;
 if(v[0]===1){
  // Catch up if a backgrounded tab still animates a previous shot.
  if((shot||prep)&&settled){sourceReady=true;syncTable()}
  if(shot||prep){nextShot=v;return}
  const [,n,a,p,x,y,c,bx,by]=v;
  if(n!==strokes)return;
  drag=null;pointers.clear();aim=a;setPow(p);sx=x;sy=y;call=c;bs[0].x=bx;bs[0].y=by;
  pending=true;prepare();return
 }
 if(v[0]===3){
  nextShot=null;sourceReady=true;
  if(rolling)rolling.gain.setTargetAtTime(0,ac.currentTime,.055)
 }
 settled=v;syncTable()
}
window.FPTogether?.register({
 game:'billiards',button:$('poolTogether'),tracks:[{id:'8',label:'8-ball'},{id:'9',label:'9-ball'}],
 selected:()=>opt.game?'9':'8',
 start(s){
  if(intro)stopIntro();
  document.querySelector('#hud [data-a="pause"]').title='Visa spelrummet';
  poolRoom=s;seat=s.players.findIndex(p=>p.id===s.id);
  pending=sourceReady=false;settled=nextShot=null;start('two')
 },
 go(){hud()},act:onlineStroke,
 peer(id,v){
  if(!poolRoom||turn===seat||v.length!==8||shot||prep||ended||v[7]!==strokes)return;
  if(v[0]<.01||abs(v[1])>7||hypot(v[2],v[3])>1.00001||abs(v[5])>1.35||abs(v[6])>.73)return;
  aim=v[1];setPow(v[0]);sx=v[2];sy=v[3];call=v[4];
  if(hand){bs[0].x=v[5];bs[0].y=v[6]}
 },
 stop(){
  document.querySelector('#hud [data-a="pause"]').title='Paus';
  poolRoom=null;prep=0;drag=null;pointers.clear();$('pop').hidden=true;
  if(rolling)rolling.gain.setTargetAtTime(0,ac.currentTime,.055);
  action('home')
 }
});
