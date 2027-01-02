/* Magnolia Golf • Swedish stroke play, practice, pass-and-play and paired rounds */
(() => {
'use strict';
const $=id=>document.getElementById(id),html=(id,s)=>$(id).innerHTML=s,show=(id,yes=true)=>$(id).hidden=!yes;
const icon=id=>'<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>';
const {sin,cos,hypot,atan2,abs,min,max,PI}=Math,T=THREE,F=GolfPhysics,A=GolfSound,clubs=F.clubs;
const clamp=(x,l,h)=>min(h,max(l,x)),wrap=a=>atan2(sin(a),cos(a)),vec=(...a)=>new T.Vector3(...a);
const distance=(u,v)=>hypot(u.x-v.x,u.d-v.d),bearing=(u,v)=>atan2(v.x-u.x,v.d-u.d);
const toM=n=>(n<10?n.toFixed(n<1?2:1).replace('.',','):Math.round(n))+' m';
const fmt=n=>n===0?'E':(n>0?'+':'')+n;
const surfaces={tee:'Tee',fairway:'Fairway',green:'Green',rough:'Ruff',sand:'Bunker',water:'Vatten',out:'Utanför banan'};
const makePlayer=()=>({ball:{x:0,d:0},n:0,scores:Array(18).fill(null),done:false});
const newRound=(count=1,i=0,practice=false)=>({i,turn:0,practice,players:Array.from({length:count},makePlayer),phase:'ready',rev:0});
const sum=p=>p.scores.reduce((a,b)=>a+(b||0),0),vs=p=>p.scores.reduce((a,b,i)=>a+(b?b-holes[i].par:0),0);
const storage='magnolia-round-1';
const art=i=>'background-image:url("'+window.art('h'+(1+Math.floor(i/6)))+'");background-position:'+[0,50,100][i%3]+'% '+(i%6<3?0:100)+'%';
const photo=i=>"<div class='photo' style='"+art(i)+"'></div>";
const click=(id,fn)=>$(id).onclick=fn;
const action=(id,label,cls='primary')=>'<button class="'+cls+'" id="'+id+'">'+label+'</button>';
const title=(label,headline)=>'<small>'+label+'</small><h2>'+headline+'</h2>';
const stat=(key,value)=>'<div class="stat"><span>'+key+'</span><b>'+value+'</b></div>';
document.documentElement.style.setProperty('--cover','url("'+window.art('cover')+'")');
let G=null,S=null,h,radar,p,flag,config,aim,muted=false,menu='',phase='home',closeFn=null;
let sw,car,route,dest,clock=0,elapsed=0,toastTimer,drag,held={},fast=false,room=null,my=0,waiting=false,loading=null;
let viewMode=0,cartCam=false,tour=null;
let incoming=[],busy=false,localSave=null,changed=0,animating=false,netAt=0,revQueued=-1;
const canAct=()=>!room||room.connected&&S.turn===my&&!waiting;
const isHost=()=>!room||room.host;
// Keep names out of saved rounds, room codes and score state. Each player
// sends only their own nickname over the existing paired game channel.
let names=[];
function playerName(i){
 const name=names[i];
 if(!name)return 'Spelare '+(i+1);
 return name.toLowerCase()===names[1-i]?.toLowerCase()?name+' '+(i+1):name;
}
const nameHTML=i=>playerName(i).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function soundIcon(){document.querySelectorAll('.mute').forEach(el=>{
 el.innerHTML=icon(muted?'muted':'volume');el.setAttribute('aria-label',muted?'Slå på ljudet':'Stäng av ljudet');
 el.onclick=()=>{muted=!muted;A.mute(muted);if(S&&!muted)A.start();soundIcon()}
})}
function controls(){
 soundIcon();
 document.querySelectorAll('.full').forEach(el=>{
  const root=document.documentElement;
  el.hidden=!(root.requestFullscreen||root.webkitRequestFullscreen);
  el.onclick=async()=>{try{if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)}catch{}};
 })
}
controls();
function hideToast(){clearTimeout(toastTimer);show('toast',false)}
function toast(str,ms=3000){hideToast();$('toast').textContent=str;show('toast');toastTimer=setTimeout(hideToast,ms)}
function close(){
 show('overlay',false);closeFn=null;menu='';held={};drag=null;
}
function panel(key,body,back=close,wide=false){
 held={};drag=null;menu=key;closeFn=back;
 $('panel').className=wide?'wide':'';
 html('panel',(back?'<button class="round close" aria-label="Stäng" id="dismiss">'+icon('close')+'</button>':'')+body);
 show('overlay');$('panel').scrollTop=0;if(back)click('dismiss',back);
}
function help(back=close){
 panel('help',title('MAGNOLIA GOLF','Så spelar du')+
 '<p><b>Se hålet före utslaget.</b> Välj Flyg över hålet eller tryck F. Pausa med pausknappen eller P. Hoppa över med mellanslag.</p>'+
 '<p><b>1. Sikta.</b> Dra i bilden eller använd ← och →. Tryck på kartan för att välja en punkt. Siktet föreslår klubba, riktning och kraft.</p>'+
 '<p><b>2. Slå.</b> Justera kraften med reglaget eller ↑ och ↓. Tryck på Svinga och sedan på Träffa när strecket når mitten. Mellanslag fungerar också. På greenen väljer spelet puttern.</p>'+
 '<p><b>Kamera.</b> Tryck på kamerasymbolen eller C för att växla mellan vyerna. Du kan se svingen från sidan och hela hålet uppifrån. Tryck på banan under bollflykten för att spola framåt.</p><p><b>3. Kör.</b> Styr med pilarna på skärmen, piltangenterna eller WASD. Följ den gula pilen till bollen och kör över broarna. Nära hålet går du direkt till nästa slag.</p>'+
 '<p><b>4. Räkna slag.</b> Lägst antal slag vinner. Vatten och slag utanför banan ger ett pliktslag. Du får som mest tolv slag per hål. E betyder lika med par.</p>'+
 action('understood','Jag förstår'),back);click('understood',back);
}
click('how',()=>help());
function preview(i,back=gallery){
 const a=holes[i];panel('preview',photo(i)+title('HÅL '+(i+1)+' &nbsp; / &nbsp; PAR '+a.par+' &nbsp; / &nbsp; '+a.length+' M',a.name)+
 '<p>'+a.tip+'</p>'+action('practiceOne','Träna på hålet '+icon('go'))+
 (window.golfFlight?action('previewFly',icon('fly')+' Flyg över hålet','secondary'):'')+action('browse','Visa alla hål','ghost'),back);
 if(window.golfFlight)click('previewFly',()=>begin(newRound(1,i,true),true));
 click('practiceOne',()=>begin(newRound(1,i,true)));click('browse',gallery)
}
function gallery(){
 panel('gallery',title('BANGUIDE','Välj träningshål')+'<div class="grid">'+holes.map((a,i)=>"<button class='tile' style='"+art(i)+"' data-hole='"+i+"'><small>"+(i+1)+' &nbsp; / &nbsp; PAR '+a.par+' · '+a.length+' M</small><strong>'+a.name+'</strong></button>').join('')+'</div>',close,true);
 document.querySelectorAll('[data-hole]').forEach(b=>b.onclick=()=>preview(+b.dataset.hole))
}
click('practice',gallery);click('featured',()=>preview(11,close));
function readSave(){
 try{localSave=JSON.parse(localStorage.getItem(storage));if(!valid(localSave))localSave=null}catch{localSave=null}
 show('resume',!!localSave);if(localSave)html('resume','Fortsätt på hål '+(localSave.i+1)+icon('go'))
}
function save(){
 if(!S||S.practice||room)return;
 try{if(S.i===17&&S.phase==='summary')localStorage.removeItem(storage);else localStorage.setItem(storage,JSON.stringify(S))}catch{}
}
function fresh(n,players=[]){
 const start=()=>{names=players;begin(newRound(n))};
 if(!localSave)return start();
 panel('fresh',title('SPARAD RUNDA','Starta om?')+'<p>En ny runda ersätter ditt sparade spel på hål '+(localSave.i+1)+'.</p>'+action('freshYes','Starta ny runda')+action('keep','Fortsätt sparad runda','secondary'));
 click('freshYes',start);click('keep',()=>begin(localSave));
}
click('start',()=>fresh(1));click('resume',()=>begin(localSave));
function disconnect(){
 room?.close();room=null;incoming=[];waiting=false;my=0;revQueued=-1
}
function home(){
 endFly(false);
 names=[];
 ++changed;save();close();disconnect();S=null;phase='home';A.stop();held={};hideToast();show('home');show('hud',false);show('loading',false);readSave()
}
function together(initial=''){
 disconnect();panel('together',title('TVÅ SPELARE','Spela tillsammans')+
 '<div id="golfName"></div>'+
 action('local',icon('people')+' Dela samma skärm')+action('host','Skapa rum','secondary')+
 '<p>Har du redan en rumskod?</p><input id="code" class="code" autocomplete="off" autocapitalize="characters" maxlength="6" placeholder="Rumskod" aria-label="Rumskod">'+action('join','Gå med i rum','secondary')+'<p id="reason" role="status"></p>');
 const picker=window.FPPlayerName?.mount($('golfName'),{maxLength:12,initial});
 click('local',()=>{
  if(!picker)return fresh(2);
  const first=picker.value(),back=()=>together(first);
  panel('localNames',title('DELA SAMMA SKÄRM','Spelare 2')+
   '<p>Du och <b id="golfFirst"></b> turas om efter varje slag.</p><div id="golfSecond"></div>'+
   action('startTwo','Börja spela')+action('backTwo','Tillbaka','ghost'),back);
  $('golfFirst').textContent=first;
  const second=window.FPPlayerName.mount($('golfSecond'),{maxLength:12,initial:first.toLowerCase()==='uttern'?'Räven':'Uttern'});
  click('startTwo',()=>fresh(2,[first,second.value()]));
  click('backTwo',back);
 });
 click('host',()=>pair('',picker?.value()));
 click('join',()=>{let code=$('code').value.toUpperCase().trim();if(!/^[A-Z2-9]{6}$/.test(code))return html('reason','Ange koden med sex tecken.');pair(code,picker?.value())});
 $('code').onkeydown=e=>{if(e.key==='Enter')$('join').click()}
}
click('multi',()=>together());
function pair(code,name=''){
 disconnect();my=code?1:0;names=[];names[my]=name;A.start();
 const r=new GolfRoom({code,onState(status){
   if(r!==room)return;
   if(status==='connected'){
    if(name)r.send({k:'name',name});
    if(!S&&r.host){const state=newRound(2);r.send({k:'sync',state});begin(state)}
    else if(S&&r.host){r.send({k:'sync',state:S});if(menu==='lost')close();paintHeader()}
    else if(!S)html('network','Ni är anslutna. Banan laddas …');
    else if(menu==='lost')close();
   }else if(['disconnected','busy','error'].includes(status)){
    waiting=false;if(S)lost();else if($('network'))$('network').textContent=status==='busy'?'Rummet är fullt.':status==='disconnected'?'Anslutningen bröts.':'Rummet kunde inte nås. Kontrollera koden och anslutningen.';
   }
 },onNetwork(yes){if(!S&&$('network'))$('network').textContent=yes?'Ansluten till speltjänsten. Väntar på spelare …':'Internetanslutningen saknas. Försöker igen …'},
 onMessage(obj){if(r===room)receive(obj)}});
 const back=()=>{names=[];together(name)};
 room=r;panel('pair',title(name?'DU SPELAR SOM '+nameHTML(my):'SPELA TILLSAMMANS',code?'Ansluter till rum':'Din rumskod')+'<div class="roomcode">'+r.code+'</div>'+
 '<p>'+(code?'Vänta medan ni kopplas ihop.':'Låt din vän öppna spelet och skriva in koden under Spela tillsammans.')+'</p><p id="network">Väntar på anslutning …</p>'+action('cancel','Avbryt','secondary'),back);
 click('cancel',back);r.open();setTimeout(()=>{if(room===r&&r.state==='waiting'&&!r.online&&$('network'))$('network').textContent='Ingen kontakt med nätet än. Ni kan också dela samma skärm.'},6000)
}
function lost(){
 if(!room)return;
 endFly();
 panel('lost',title('RUM '+room.code,'Kontakten bröts')+'<p>Väntar på den andra spelaren. Ni kan fortsätta turas om på den här skärmen.</p>'+action('offline','Dela skärmen nu')+action('leave','Till startmenyn','ghost'),null);
 click('offline',()=>{disconnect();close();enter()});click('leave',home)
}
function valid(s){
 return !!s&&Number.isInteger(s.i)&&s.i>=0&&s.i<18&&Array.isArray(s.players)&&s.players.length>=1&&s.players.length<=2&&Number.isInteger(s.turn)&&s.turn>=0&&s.turn<s.players.length&&Number.isSafeInteger(s.rev)&&['ready','drive','transfer','summary'].includes(s.phase)&&s.players.every(p=>Number.isSafeInteger(p?.n)&&p.n>=0&&p.n<=12&&Array.isArray(p.scores)&&p.scores.length===18&&p.scores.every(n=>n===null||Number.isInteger(n)&&n>=1&&n<=12)&&pos(p.ball))&&(!['drive','transfer'].includes(s.phase)||pos(s.origin));
}
const posOK=v=>Number.isFinite(v)&&abs(v)<800;readSave();
function pos(b){return b&&posOK(b.x)&&posOK(b.d)}
function receive(m){
 if(!m||typeof m!=='object')return;
 if(m.k==='name'){
  const name=typeof m.name==='string'&&window.FPPlayerName?.clean(m.name,12);
  if(name&&name!==names[1-my]){
   names[1-my]=name;
   if(S&&!busy&&p&&h)paintHeader();
  }
  return;
 }
 if(m.k==='sync'&&!room.host&&valid(m.state)&&m.state.players.length===2){
  if(S&&m.state.rev<S.rev)return;
  if(S&&['swing','flight','land'].includes(phase)&&m.state.rev===S.rev+1&&!waiting){revQueued=m.state.rev;incoming.push(m);return}
  waiting=false;revQueued=-1;incoming=incoming.filter(v=>v.k==='shoot'&&v.rev===m.state.rev);close();
  if(!S||S.i!==m.state.i||busy)begin(m.state);else{S=m.state;enter()}return
 }
 if(!S)return;
 if((busy||revQueued===m.rev)&&m.k==='shoot'&&!room.host){
  if(incoming.length<4)incoming.push(m);return
 }
 if(m.rev!==S.rev||busy)return;
 if(m.k==='shoot'&&phase==='ready'&&my!==S.turn&&checkShot(m)){
  if(room.host)room.send(m);animateShot(m);
 }else if(m.k==='drive'&&phase==='drive'&&my!==S.turn&&pos(m)&&[m.angle,m.speed,m.steer].every(Number.isFinite)){
  car.remote=m;
 }else if(m.k==='arrived'&&room.host&&S.turn===1&&phase==='drive')arrive();
}
function sync(){if(room?.host)room.send({k:'sync',state:S})}
function advance(next){
 if(!isHost()){
  waiting=true;
  const msg=incoming.shift();if(msg){phase='sync';receive(msg)}return;
 }
 S.rev++;S.phase=next;save();sync();enter()
}
async function begin(state,autoFly=false){
 endFly(false);
 const id=++changed;busy=true;close();hideToast();S=state;phase='loading';held={};waiting=false;fast=false;
 show('home',false);show('hud',false);show('loading');$('loadingName').textContent=(S.i+1)+' · '+holes[S.i].name;A.start();
 try{
  if(!loading)loading=loadGarden($('world'));
  G=await loading;
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));if(id!==changed)return;
  h=holes[S.i];flag={x:h.pinX,d:h.length};G.setHole(h);radar=makeRadar($('radar'),h);
  busy=false;show('loading',false);show('hud');save();enter();if(autoFly)startFly();
  if(!animating){animating=true;requestAnimationFrame(tick)}
 }catch(e){
  console.error(e);busy=false;loading=null;show('loading',false);show('hud',false);show('home');disconnect();S=null;phase='home';
  panel('error',title('3D-GRAFIK','Kunde inte öppna banan')+'<p>Öppna den nedladdade HTML-filen i en aktuell version av Safari eller Chrome med WebGL påslaget.</p><p id="why"></p>'+action('errorOK','Tillbaka'));$('why').textContent=e.message;click('errorOK',close);
 }
}
function enter(){
 endFly(false);
 if(menu&&menu!=='lost')close();
 p=S.players[S.turn];elapsed=0;held={};drag=null;fast=false;waiting=false;hideToast();show('timing',false);
 ['greenInfo','wheel','nav','readout','swingbar','pin','target','tracer'].forEach(id=>show(id,false));G.setDriving(false);G.place(p.ball);G.shadow.scale.setScalar(1);
 $('power').disabled=false;phase=S.phase;paintHeader();A.drive(0);sw=null;
 show('fly',canFly());
 if(phase==='ready'){
  config=F.recommend(h,p.ball);setConfig();show('swingbar',canAct());show('pin');
  if(canAct()&&!p.n)toast(h.tip,4100);
  if(room&&incoming.length)receive(incoming.shift());
 }else if(phase==='summary'){summary()}
 else driveStart();
}
function paintHeader(){
 html('hole','<strong>'+String(h.number).padStart(2,'0')+'</strong><div><b>'+h.name+'</b><small>PAR '+h.par+' &nbsp;·&nbsp; '+h.length+' M</small></div>');
 html('card',icon('card')+fmt(vs(p)));
 const wind=atan2(...h.wind)-(config?.angle||0);
 html('wind','<svg style="transform:rotate('+wind+'rad)"><use href="#i-up"/></svg>'+hypot(...h.wind).toFixed(1).replace('.',',')+' m/s '+icon('wind'));
 let turn=S.practice?'Träning · ':'';
 if(S.players.length>1){
  if(room&&S.turn===my)turn=names[my]?'Din tur, '+playerName(my):'Din tur';
  else turn=room&&!names[S.turn]?'Vännens tur':playerName(S.turn);
  turn+=' · ';
 }
 $('turn').textContent=turn+'Slag '+min(12,p.n+(S.phase==='ready'?1:0));
}
function setConfig(){
 const {idx,angle,power}=config,club=clubs[idx],b=p.ball,r=F.range(h,b,idx,power);
 aim={x:b.x+r*sin(angle),d:b.d+r*cos(angle)};
 const lie=surfaces[h.lie(b.x,b.d)];
 const putting=club.type==='putter';
 G.puttLine?.(b,angle,putting?r:0);
 show('greenInfo',putting);
 if(putting){
  const dh=Math.round(100*(h.pinY-h.height(b.x,b.d)));
  html('greenInfo',toM(distance(b,flag))+' &nbsp;·&nbsp; '+(abs(dh)<1?'Plant':abs(dh)+' cm '+(dh>0?'uppför':'nedför')));
 }
 html('club',club.name+'<small>'+lie+'</small>');html('metres','≈ '+toM(r));html('pct',(power<.01?(power*100).toFixed(1).replace('.',','):Math.round(power*100))+' %');
 $('power').value=Math.round(power*1000);$('power').style.setProperty('--pct',(100*power)+'%');
 $('prev').disabled=idx===0;$('next').disabled=idx===clubs.length-1;
 html('hit',idx===clubs.length-1?'Putta':'Svinga');
 html('pin','<span>'+icon('flag')+toM(distance(b,flag))+'</span>');
 html('target','<span>'+toM(r)+'</span>');
 G.aim(aim.x,aim.d,clamp(r*.013,.08,2.4));G.pose(b,angle,0,club.type,power);
 radar.draw(b,aim);paintHeader()
}
function changeClub(idx){
 if(phase!=='ready'||!canAct())return;config.idx=clamp(idx,0,clubs.length-1);config.power=1;setConfig()
}
click('prev',()=>changeClub(config.idx-1));click('next',()=>changeClub(config.idx+1));
click('reset',()=>{if(phase==='ready'){config=F.recommend(h,p.ball);setConfig()}});
$('power').oninput=e=>{if(phase!=='ready')return;config.power=+e.target.value/1000;setConfig()};
click('club',()=>{
 if(phase!=='ready')return;
 panel('bag',title('BERÄKNAD LÄNGD VID FULL KRAFT','Välj klubba')+'<div class="list">'+clubs.map((c,i)=>'<button data-c="'+i+'" class="'+(config.idx===i?'selected':'')+'">'+c.name+'<small>'+toM(F.range(h,p.ball,i,1))+'</small></button>').join('')+'</div>');
 document.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{close();changeClub(+b.dataset.c)})
});
$('radar').onpointerdown=e=>{
 if(!S||phase!=='ready'||!canAct())return;
 const u=radar.toWorld(e.clientX,e.clientY),D=distance(p.ball,u);
 if(D<.1)return;
 config.angle=bearing(p.ball,u);let idx=0;
 while(idx<clubs.length-1&&F.range(h,p.ball,idx+1,1)>D)idx++;
 config.idx=idx;config.power=clamp(D/F.range(h,p.ball,idx,1),.002,1);setConfig()
};
function checkShot(o){return Number.isInteger(o.idx)&&clubs[o.idx]&&Number.isFinite(o.angle)&&Number.isFinite(o.error)&&abs(o.error)<=1&&Number.isFinite(o.power)&&o.power>=.002&&o.power<=1}
function hit(){
 if(!S||menu||tour||!canAct())return;
 if(phase==='ready'){
  show('fly',false);
  phase='timing';elapsed=0;drag=null;held={};hideToast();show('timing');$('needle').style.left='0';
  $('power').disabled=true;html('hit','Träffa!');return
 }
 if(phase!=='timing')return;
 let n=-cos(elapsed*3.25),error=Math.sign(n)*max(0,(abs(n)-.16)/.84);
 const m={k:'shoot',rev:S.rev,...config,error};
 if(room&&!room.send(m)){phase='ready';enter();toast('Vänta på anslutningen och försök igen.');return}animateShot(m)
}
click('hit',hit);
function animateShot(m){
 endFly(false);show('fly',false);
 config={idx:m.idx,angle:m.angle,power:m.power};setConfig();phase='swing';elapsed=0;fast=false;if(viewMode===1)viewMode=0;
 hideToast();show('timing',false);show('swingbar',false);show('target',false);show('greenInfo',false);G.puttLine?.(p.ball,0,0);$('power').disabled=false;
 const club=clubs[config.idx];sw={type:club.type,duration:club.type==='putter'?1.18:club.type==='driver'?1.84:1.55,
  error:m.error,result:F.shoot(h,p.ball,config.idx,config.angle,config.power,m.error),idx:0,time:0,hit:false,whoosh:false,bounced:false};
 G.guide.visible=false;G.pose(p.ball,config.angle,0,sw.type,config.power);
 if(abs(m.error)<.001)toast('Perfekt träff!',1250);
}
function stepShot(dt){
 const {result:r,type,duration}=sw,pp=r.points,end=pp[pp.length-1],swingT=elapsed/duration;
 if(!sw.hit&&swingT>=.62){
  G.pose(p.ball,config.angle,.62,type,config.power);
  sw.time=-dt*(fast?6:type==='putter'?1.17:1.54);
 }else if(swingT<1.1)G.pose(p.ball,config.angle,min(1,swingT),type,config.power);
 if(!sw.whoosh&&elapsed>=duration*.62-.17){A.swing(type,config.power);sw.whoosh=true}
 if(swingT<.62)return;
 if(!sw.hit){
  const lie=h.lie(p.ball.x,p.ball.d);
  if(lie==='sand')G.spray?.(p.ball.x,p.ball.d,false,config.angle);
  A.hit(type,config.power,lie,sw.error);sw.hit=true;phase='flight';show('readout');show('pin',false)
 }
 sw.time+=dt*(fast?6:type==='putter'?1.17:1.54);
 let t=min(sw.time,end.t);while(sw.idx<pp.length-2&&pp[sw.idx+1].t<t)sw.idx++;
 const i=sw.idx,a=pp[i],b=pp[i+1],k=clamp((t-a.t)/max(.00001,b.t-a.t),0,1);
 let v=sw.point={x:a.x+(b.x-a.x)*k,d:a.d+(b.d-a.d)*k,y:a.y+(b.y-a.y)*k};
 G.track(v,pp,i);radar.draw(v);html('readout','<b>'+toM(distance(p.ball,v))+'</b> &nbsp; · &nbsp; '+toM(distance(flag,v))+' kvar');
 if(!sw.bounced&&r.bounceTime>0&&t>=r.bounceTime&&!r.hazard){A.bounce(h.lie(v.x,v.d));sw.bounced=true}
 if(sw.time>=end.t){
  phase='land';elapsed=0;show('tracer',false);if(r.hazard==='water'){G.spray?.(v.x,v.d,true);A.splash();G.ball.visible=G.shadow.visible=false}
  if(r.holed){G.ball.visible=G.shadow.visible=false;A.cup()}
  let msg=r.holed?nameScore(p.n+1):r.hazard?surfaces[r.hazard]+' · +1 pliktslag':surfaces[h.lie(r.end.x,r.end.d)];
  html('readout','<b>'+msg+'</b> &nbsp; · &nbsp; '+toM(r.total));fast=false
 }
}
function nameScore(strokes){let diff=strokes-h.par;return strokes===1?'Hole-in-one!':diff<=-3?'Albatross!':diff===-2?'Eagle!':diff===-1?'Birdie!':diff===0?'Par':diff===1?'Bogey':diff===2?'Dubbelbogey':strokes+' slag'}
function nextTurn(){
 for(let off=1;off<=S.players.length;off++){
  let t=(S.turn+off)%S.players.length;
  if(!S.players[t].done){S.turn=t;return 'ready'}
 }
 return 'summary'
}
function settle(){
 if(!isHost()){
  if(waiting)return;
  waiting=true;phase='sync';if(incoming.length)receive(incoming.shift());return;
 }
 const r=sw.result;S.origin={...p.ball};p.ball={...r.end};p.n=min(12,p.n+1+r.penalty);p.done=r.holed||p.n>=12;
 if(p.done){p.scores[S.i]=p.n;advance(nextTurn());return}
 const walk=distance(S.origin,p.ball)<10||h.lie(S.origin.x,S.origin.d)==='green';
 advance(walk?nextTurn():'drive')
}


function driveStart(){
 phase='drive';const transfer=S.phase==='transfer';
 dest=transfer?{x:h.pinX+(h.number%2?17:-17),d:h.length+26}:p.ball;
 car={...S.origin,speed:0,steer:0,angle:0};
 route=cartRoute(h,car,dest);
 if(!canDrive(h,car.x,car.d)&&route.length)Object.assign(car,route.shift());
 car.angle=bearing(car,route[0]||dest);car.old={x:car.x,d:car.d};
 G.setDriving(true);G.drive(car,0);
 G.ball.visible=G.shadow.visible=!transfer;
 show('wheel',canAct());show('nav');show('target');html('target','<span>'+(transfer?'Nästa tee':'Din boll')+'</span>');
 if(canAct())toast(transfer?'Kör till nästa tee':'Kör till bollen med pilarna eller WASD',2800);
 drawRoute()
}
function drawRoute(){
 html('target','<span>'+(route.length>1?'Vägpunkt':S.phase==='transfer'?'Nästa tee':'Din boll')+'</span>');
 const tip=route[0]||dest,a=wrap(bearing(car,tip)-car.angle);
 html('nav','<svg style="transform:rotate('+a+'rad)"><use href="#i-up"/></svg>'+(S.phase==='transfer'?'Nästa tee':'Till bollen')+' · '+toM(distance(car,dest))+(route.length>1?' &nbsp; / &nbsp; Sväng om '+toM(distance(car,tip)):''));
 html('speed',Math.round(abs(car.speed)*3.6)+' km/h');
 radar.draw(dest,null,car,tip)
}
function arrive(){
 if(phase!=='drive'||waiting)return;
 A.drive(0);held={};show('wheel',false);
 if(!isHost()){waiting=room.send({k:'arrived',rev:S.rev});if(!waiting)show('wheel');return}
 if(S.phase==='transfer'){
  S.i++;S.rev++;S.phase='ready';S.turn=S.i%S.players.length;
  for(let pl of S.players)Object.assign(pl,{ball:{x:0,d:0},done:false,n:0});
  sync();begin(S)
 }else advance(nextTurn())
}
click('skip',()=>{if(canAct())arrive()});
const key=(a,b)=>held[a]||held[b]?1:0;
function stepDrive(dt){
 const c=car,old={x:c.x,d:c.d};
 if(canAct()){
  const throttle=key('ArrowUp','KeyW')-key('ArrowDown','KeyS'),steer=key('ArrowRight','KeyD')-key('ArrowLeft','KeyA');
  const brake=throttle*c.speed<0;
  c.speed=clamp(c.speed+(throttle?throttle*(brake?14:7.5):-Math.sign(c.speed)*min(abs(c.speed)/dt,5.7))*dt,-6.5,15);
  c.steer+=(steer-c.steer)*(1-Math.exp(-11*dt));
  c.angle=wrap(c.angle+c.steer*dt*(1.9-.045*abs(c.speed))*(c.speed<-.2?-1:1));
  const dist=c.speed*dt,n=max(1,Math.ceil(abs(dist)/.2));
  for(let j=0;j<n;j++){
   let x=c.x+sin(c.angle)*dist/n,d=c.d+cos(c.angle)*dist/n;
   if(canDrive(h,x,d)){c.x=x;c.d=d}
   else{
    c.speed=0;
    if(clock-(c.warning||-10)>1.65){
     toast(h.water(x,d)<2?'Här är det vatten. Följ pilen runt eller över bron.':'Sväng och kör runt hindret.',1600);
     c.warning=clock;route=cartRoute(h,c,dest);
    }
    break
   }
  }
  if(room&&clock-netAt>.135&&room.out.length<3){
   room.send({k:'drive',rev:S.rev,x:c.x,d:c.d,speed:c.speed,angle:c.angle,steer:c.steer});netAt=clock
  }
  if(distance(c,c.old)>13){route=cartRoute(h,c,dest);c.old={x:c.x,d:c.d}}
  if(distance(c,dest)<5||route.length===1&&distance(c,route[0])<3&&distance(route[0],dest)<6){arrive();return}
 }else if(c.remote){
  let factor=1-Math.exp(-dt*12);
  for(let k of ['x','d','speed','steer'])c[k]+=(c.remote[k]-c[k])*factor;
  c.angle+=wrap(c.remote.angle-c.angle)*factor
 }
 if(route.length>1&&distance(c,route[0])<3.6)route.shift();
 A.drive(c.speed);G.drive(c,dt);drawRoute();
}
function summary(){
 const final=S.i===17||S.practice;
 const tie=S.players.length>1&&sum(S.players[0])===sum(S.players[1]);
 let headline=S.players.length===1?(S.practice?nameScore(p.n):final?'Rundan klar':nameScore(p.n)):
   final?tie?'Oavgjort':nameHTML(sum(S.players[0])<sum(S.players[1])?0:1)+' vann!':'Hål '+(S.i+1)+' klart';
 const txt=S.players.map((v,i)=>stat((S.players.length>1?nameHTML(i)+' · ':'')+(final&&!S.practice?'Totalt':h.name),final&&!S.practice?sum(v)+' slag ('+fmt(vs(v))+')':v.n+' slag ('+fmt(v.n-h.par)+')')).join('');
 panel('summary',photo(S.i)+title(h.name.toUpperCase()+' &nbsp; / &nbsp; PAR '+h.par,headline)+txt+
 (S.practice?action('again','Spela hålet igen')+action('selectHole','Välj annat hål','secondary'):final?'':isHost()?action('continue','Kör till hål '+(S.i+2)+' '+icon('go')):'<p>Väntar på spelaren som skapade rummet.</p>')+
 action('view','Visa scorekort','secondary')+action('return','Till startmenyn','ghost'),null);
 click('view',()=>scores(summary));click('return',home);
 if(S.practice){click('again',()=>begin(newRound(1,S.i,true)));click('selectHole',()=>{home();gallery()})}
 if($('continue'))click('continue',()=>{close();S.origin={x:h.pinX,d:h.length};S.turn=0;advance('transfer')});
 if(final&&!S.practice)A.drive(0)
}
function scores(back=close){
 const row=(vals,cls='')=>'<tr class="'+cls+'">'+vals.map(v=>'<td>'+v+'</td>').join('')+'</tr>';
 let cols=S.players.map((v,i)=>S.players.length===1?'Slag':nameHTML(i));
 panel('scores',title('AUGUSTA NATIONAL','Scorekort')+'<table><thead><tr>'+['Hål','Meter','Par',...cols].map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+
 holes.map((a,i)=>S.practice&&i!==S.i?'':row([(i+1)+' · '+a.name,a.length,a.par,...S.players.map(pl=>pl.scores[i]??(S.i===i&&pl.n?pl.n+'*':'–'))],i===S.i?'active':'')).join('')+
 row(['Totalt',S.practice?h.length:6916,S.practice?h.par:72,...S.players.map(pl=>sum(pl)+' ('+fmt(vs(pl))+')')])+'</tbody></table><p>* Pågående hål. Totalen räknar färdigspelade hål.</p>'+action('back','Tillbaka'),back,true);click('back',back);
}
function pause(){
 if(!S||menu||busy)return;
 if(phase==='timing'){phase='ready';$('power').disabled=false;show('timing',false);setConfig();show('fly',canFly())}
 A.drive(0);
 panel('pause',title(room?'RUM '+room.code:'MAGNOLIA GOLF','Spelmeny')+
 '<div class="row"><button class="round mute" aria-label="Ljud"></button><button class="round full" aria-label="Helskärm">'+icon('full')+'</button></div>'+
 '<p>'+h.tip+'</p>'+action('continueGame','Fortsätt')+action('table','Scorekort','secondary')+action('instructions','Så spelar du','secondary')+
 (phase==='drive'?action('redirect','Visa vägen igen','secondary'):'')+action('quit',room?'Lämna rummet':S.practice?'Avsluta träningen':'Spara och avsluta','ghost'));
 controls();click('continueGame',close);click('table',()=>scores(()=>{close();pause()}));click('instructions',()=>help(()=>{close();pause()}));
 if($('redirect'))click('redirect',()=>{route=cartRoute(h,car,dest);car.angle=bearing(car,route[0]||dest);car.speed=0;close()});click('quit',home)
}
click('pause',pause);click('card',()=>scores());click('hole',()=>{
 panel('hole',photo(S.i)+title('HÅL '+h.number+' &nbsp; / &nbsp; PAR '+h.par+' &nbsp; / &nbsp; '+h.length+' M',h.name)+'<p>'+h.tip+'</p>'+action('backGame','Fortsätt'));click('backGame',close)
});
function marker(id,v,offset=0){
 const m=v.clone().project(G.camera),x=(m.x+1)*innerWidth*.5,y=(1-m.y)*innerHeight*.5+offset,el=$(id);
 const ok=m.z<1&&m.z>-1&&x>12&&x<innerWidth-12&&y>20&&y<innerHeight-8;
 if(ok){el.style.left=clamp(x,30,innerWidth-30)+'px';el.style.top=y+'px'}
 el.hidden=!ok;return {x,y}
}
const look=vec(),eye=vec();let lastPhase='',lastTime=0;
function camera(dt){
 const cam=G.camera,b=p.ball,at=G.ball.position,ar=innerWidth/innerHeight;
 let fov=ar<.75?53:42,rate=12,instant=false;
 function view(u,a,back,side,y,focus,focusY){
  const c=cos(a),s=sin(a),cx=u.x-back*s+side*c,cd=u.d-back*c-side*s;
  const ground=G.ground(u.x,u.d);
  eye.set(cx,max(ground+y,G.ground(cx,cd)+.59),-cd);
  look.set(u.x+s*focus,ground+focusY,-u.d-c*focus)
 }
 if(phase==='drive'){
  if(cartCam)view(car,car.angle,8.65,.05,6.6,4,.63);
  else view(car,car.angle,ar<.75?6.9:6.42,.25,3.16,1.5,.87);rate=8;
  const aimAt=route[0]||dest;
  G.aim(aimAt.x,aimAt.d,1.25)
 }else if(phase==='summary'){
  view(flag,.6+clock*.026,16,2,5.5,1,1.6);rate=5;
 }else if(sw?.hit){
  const angle=config.angle,pt=sw.point,fly=sw.time;
  if(viewMode===2&&fly<.62){
   view(b,angle,.51,ar<.82?6.2:4.7,1.23,.03,1.02);
   look.x-=cos(angle)*.49;look.z-=sin(angle)*.49;
  }else if(sw.result.total<12){
   view(b,angle,3.8,1.3,2.12,min(4,sw.result.total*.4),.15);fov=ar<.75?58:47;rate=6
  }else if(fly<.44){view(b,angle,ar<.78?4.95:4.3,ar<.78?.26:.80,1.62,.44,.84);rate=6}
  else{
   const k=clamp((fly-.44)*1.6,0,1),base=G.ground(pt.x,pt.d);
   const length=clamp(sw.result.total*.11,4,10),behind=length+max(0,1-k)*5;
   let cx=pt.x-sin(angle)*behind+cos(angle)*2.1,cd=pt.d-cos(angle)*behind-sin(angle)*2.1;
   let land=clamp((sw.result.points.at(-1).t-fly)/1.5,0,1);
   eye.set(cx,max(G.ground(cx,cd)+1.55,pt.y+2.55+land*2.15),-cd);
   look.set(pt.x,max(base,pt.y)-.3,-pt.d);rate=10;fov=ar<.75?54:43;
  }
 }else{
  const a=config.angle,putt=clubs[config.idx].type==='putter';
  if(viewMode===1&&phase!=='swing'){
   const dist=distance(b,aim);
   view(b,a,max(9,dist*.14),.08,min(92,5+dist*.29),max(3,dist*.27),.15);
   fov=ar<.75?61:54
  }else if(viewMode===2){
   view(b,a,.51,ar<.82?6.2:4.7,1.23,.03,1.02);
   look.x-=cos(a)*.49;look.z-=sin(a)*.49;
  }else view(b,a,ar<.78?4.95:4.3,ar<.78?.26:.80,putt?1.84:1.62,putt?.81:.44,putt?.72:.84);
  instant=phase==='ready'||phase==='timing'||phase==='swing'
 }
 const mix=instant||elapsed<.05||phase==='drive'&&lastPhase!=='drive'?1:1-Math.exp(-dt*rate);
 cam.position.lerp(eye,mix);
 cam.fov+=(fov-cam.fov)*mix;cam.updateProjectionMatrix();cam.lookAt(look);cam.updateMatrixWorld();
 if(phase==='flight'&&sw.time>.15&&sw.result.total>10)marker('tracer',at);
 if(phase==='ready'||phase==='timing'||phase==='swing'){
  const pos=marker('pin',vec(flag.x,h.pinY+2.2,-flag.d),-3);
  if(distance(b,flag)<8)show('pin',false);
  if(phase!=='swing'&&distance(aim,flag)>4&&distance(aim,b)>6){
   let a=marker('target',G.guide.position,0);
   if(abs(pos.x-a.x)<84&&abs(pos.y-a.y)<62)show('target',false);
  }else show('target',false)
 }else if(phase==='drive')marker('target',G.guide.position,0);
 lastPhase=phase;
}
click('cam',()=>{
 if(!S||menu||busy)return;
 if(phase==='drive'){cartCam=!cartCam;toast(cartCam?'Hög kamera':'Följ bilen',1050)}
 else if(phase==='ready'){viewMode=(viewMode+1)%3;toast(['Bakom bollen','Överblick','Från sidan'][viewMode],1050)}
});
// A local camera only. Do not advance play or broadcast a preview to a partner.
function canFly(){return phase==='ready'&&!p.n&&typeof window.golfFlight==='function'}
function startFly(){
 if(!S||menu||busy||tour||!canFly())return;
 tour={t:0,duration:clamp(7.5+h.length*.015,10,16),paused:false};
 drag=null;held={};hideToast();G.guide.visible=false;G.puttLine?.(p.ball,0,0);
 $('flyDetails').textContent='HÅL '+h.number+'  ·  PAR '+h.par+'  ·  '+h.length+' M';
 $('flyName').textContent=h.name;
 $('flyProgress').style.transform='scaleX(0)';
 show('hud',false);show('overflight');flyControl();
 $('pauseFly').focus?.({preventScroll:true});
}
function flyControl(){
 html('pauseFly',icon(tour.paused?'play':'pause'));
 $('pauseFly').setAttribute('aria-label',tour.paused?'Fortsätt flygningen':'Pausa flygningen');
}
function pauseFly(){if(tour){tour.paused=!tour.paused;flyControl()}}
function endFly(restore=true){
 if(!tour)return;
 tour=null;drag=null;held={};show('overflight',false);show('hud');
 if(restore){setConfig();camera(0);$('fly').focus?.({preventScroll:true})}
}
function stepFly(dt){
 if(!tour.paused)tour.t+=dt;
 if(tour.t>=tour.duration){endFly();return}
 const u=tour.t/tour.duration,cam=G.camera,frame=window.golfFlight(h,u);
 cam.position.set(...frame.eye);cam.lookAt(...frame.look);cam.fov=frame.fov;
 cam.updateProjectionMatrix();cam.updateMatrixWorld();
 $('flyProgress').style.transform='scaleX('+u+')';
}
click('fly',startFly);click('skipFly',()=>endFly());click('pauseFly',pauseFly);
function tick(time){
 if(!S||phase==='home'){animating=false;return}
 requestAnimationFrame(tick);
 const dt=max(.001,min(.065,(time-lastTime)*.001||.016));lastTime=time;
 if(busy||!G||document.hidden||menu&&menu!=='summary'&&!room)return;
 clock+=dt;
 if(tour){stepFly(dt);G.render(clock,dt);return}
 elapsed+=dt;
 if(phase==='ready'&&canAct()&&!menu){
  const turn=key('ArrowRight','KeyD')-key('ArrowLeft','KeyA'),power=key('ArrowUp','KeyW')-key('ArrowDown','KeyS');
  if(turn||power){
   config.angle=wrap(config.angle+dt*turn*(held.ShiftLeft?.07:.45));config.power=clamp(config.power+dt*power*.35,.002,1);setConfig()
  }
 }else if(phase==='timing'){
  $('needle').style.left=((1-cos(elapsed*3.25))*50)+'%'
 }else if(phase==='swing'||phase==='flight')stepShot(dt);
 else if(phase==='land'&&elapsed>1.3)settle();
 else if(phase==='drive')stepDrive(dt);
 if(busy||!S)return;
 show('cam',phase==='drive'||phase==='ready');camera(dt);G.render(clock,dt);
}
$('world').onpointerdown=e=>{
 if(menu||!S||busy||tour)return;
 if(phase==='flight'){fast=true;return}
 if(phase!=='ready'||!canAct())return;
 drag={x:e.clientX,angle:config.angle};$('world').setPointerCapture(e.pointerId)
};
$('world').onpointermove=e=>{if(!drag||phase!=='ready')return;config.angle=wrap(drag.angle+(e.clientX-drag.x)*.0032);setConfig()};
$('world').onpointerup=$('world').onpointercancel=()=>{drag=null};
document.querySelectorAll('[data-key]').forEach(el=>{
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);held[el.dataset.key]=true};
 el.onpointerup=el.onlostpointercapture=el.onpointercancel=()=>{held[el.dataset.key]=false}
});
addEventListener('keydown',e=>{
 if(tour){
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(['Space','Escape','KeyF','KeyP'].includes(e.code)||e.key==='Escape'){
   e.preventDefault();if(!e.repeat){if(e.code==='KeyP')pauseFly();else endFly()}
  }
  return
 }
 if(e.key==='Escape'){if(menu)closeFn?.();else pause();return}
 if(menu||!S||busy||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='KeyF'&&!e.repeat)startFly();
 if(e.code==='Space'){e.preventDefault();if(!e.repeat){if(phase==='flight')fast=true;else hit()}return}
 if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','KeyW','KeyS','KeyA','KeyD','ShiftLeft'].includes(e.code)){
  e.preventDefault();held[e.code]=true
 }
 if(e.code==='KeyQ'&&phase==='ready')changeClub(config.idx-1);
 if(e.code==='KeyE'&&phase==='ready')changeClub(config.idx+1);
 if(e.code==='KeyC'&&!e.repeat)$('cam').click();if(e.code==='KeyM')scores();
});
addEventListener('keyup',e=>{held[e.code]=false});
addEventListener('blur',()=>{held={};drag=null;A.drive(0)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)A.stop();else if(S)A.start()});
addEventListener('pagehide',()=>{save();room?.close();A.stop()});
$('world').addEventListener('webglcontextlost',e=>{e.preventDefault();save();A.stop();panel('gpu',title('3D-GRAFIK','Grafiken pausades')+'<p>Öppna spelet igen för att starta om grafiken.</p>'+action('reload','Ladda om'),null);click('reload',()=>location.reload())});
})();
