const courses=[
 ['Första flyget',[[0,143,-27],[0,141,-87],[0,117,-162],[0,86,-234],[0,61,-308]]],
 ['Raka spåret',[[0,136,-41],[0,100,-132],[0,80,-218],[0,45,-330],[0,27,-442],[0,22,-560]]],
 ['Västvinden',[[0,137,-53],[0,99,-168],[-84,80,-168],[-168,60,-168],[-252,45,-168],[-336,22,-168]]],
 ['Parkstråket',[[0,131,-54],[0,105,-84],[-84,80,-84],[-168,61,-84],[-210,42,-42],[-210,31,42],[-210,20,126]]],
 ['Östra slingan',[[0,124,-65],[84,98,-84],[168,74,-84],[168,56,0],[168,45,84],[84,38,84],[0,26,84]]],
 ['Vid kanalen',[[0,133,-84],[84,110,-84],[168,81,-84],[252,66,-84],[336,44,-84],[420,59,-84],[504,36,-84],[588,22,-84],[672,19,-84]]],
 ['Neonkurvan',[[0,129,-84],[0,82,-168],[-84,73,-168],[-84,57,-252],[-84,40,-336],[0,52,-336],[84,42,-336],[84,24,-252]]],
 ['Broarna',[[0,138,-75],[0,92,-168],[0,68,-252],[-84,53,-252],[-252,47,-252],[-420,31,-252],[-588,39,-252],[-672,23,-252],[-756,19,-252]]],
 ['Takjakten',[[0,139,-42],[0,88,-126],[0,48,-168],[84,76,-168],[168,99,-168],[252,84,-168],[252,56,-252],[252,83,-336],[168,52,-336],[84,32,-336]]],
 ['City Legends',[[0,136,-42],[0,95,-126],[-84,71,-168],[-168,41,-168],[-168,62,-252],[-84,88,-252],[0,51,-252],[84,34,-252],[84,59,-168],[84,32,-84],[84,18,0],[0,24,0]]]
];
const missions=[
 ['Stadens topp','Nå det gamla landmärket i City. Håll framåt mot väggen för att klättra.'],
 ['Energijakten','Samla de fem lysande energikloten i ordning.'],
 ['Full fart','Nå 160 km/h. Dyk medan du faller.'],
 ['Luftakrobat','Gör tre olika trick innan du landar.'],
 ['Rör inte marken','Färdas 300 meter i luften med minst tre svingar.'],
 ['Portvakten','Passera sex ringar på under 90 sekunder.']
];
courses.push(...tours);missions.push(...extraTasks);
let hero,session,mode='menu',page='',returnPage='',acc=0,last=0,toastUntil=0,started=false;
const fmt=t=>Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0'),home=$('#home'),hud=$('#hud'),dialog=$('article'),overlay=$('#overlay'),nav=$('nav'),ink=$('#ink'),ctx2=ink.getContext('2d');
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
document.body.classList.toggle('touch',touch);
function notice(msg){$('#toast').textContent=msg;toastUntil=time+1.6}
function best(key,value,low=false){
 let r=settings.records;
 if(r[key]==null||(low?value<r[key]:value>r[key])){r[key]=value;save();return true}return false
}
function fresh(type='free',i=0){
 let list=type==='race'?courses[i][1]:type==='mission'?([null,courses[0][1],null,null,null,courses[1][1]][i]):null;
 session={type,i,goals:(list||[]).map(v=>V(...v)),index:0,t:0,combo:0,comboTimer:0,score:0,fast:0,air:0,swings:0,tricks:new Set(),peak:0,begin:false};
 if(type==='mission'&&!i)session.goals=[summit.clone().add(V(0,14,0))];
 clearKeys();resetPointers();reset();waypoint=null;prepareTrip(session);acc=0;$('#toast').textContent='';$('#goal').textContent='';$('#stats').textContent='';$('#stats').dataset.last='';
}
function visible(){
 home.hidden=mode!=='menu';hud.hidden=mode!=='play';nav.hidden=mode==='pause'||mode==='end';
 $('[data-act=pause]').hidden=mode!=='play';overlay.hidden=!page;
 $('[data-act=sound]').innerHTML=icon(settings.sound?'sound':'mute')
}
function start(type,i=0){
 page='';mode='play';fresh(type,i);visible();camera.fov=55;started=true;audioStart();sfx('star');
 if(type==='mission')notice(missions[i][0]);else if(type==='free')notice(touch?'Tryck på kartan för att resa':'M öppnar stadskartan')
}
function restart(msg){
 let {type,i}=session;start(type,i);if(msg)notice(msg)
}
function toMenu(){
 page='';mode='menu';fresh();h.face=2.83;visible()
}
function pause(){
 if(mode!=='play')return;
 mode='pause';clearKeys();resetPointers();panel('pause')
}
function resume(){dialog.classList.remove('map');page='';mode='play';visible();last=performance.now()}
function end(won){
 if(mode!=='play')return;
 const s=session;
 mode='end';clearKeys();
 if(won){
  s.record=best(s.type+s.i,s.type==='tricks'?s.score:s.t,s.type!=='tricks');
  if(s.type==='mission'&&!settings.wins.includes(s.i)){settings.wins.push(s.i);save()}
  sfx('win')
 }
 panel(won?'win':'loss')
}
function trick(style){
 const s=session;s.combo=Math.min(8,s.combo+1);s.comboTimer=3.2;s.tricks.add(style);
 let reward=[120,100,180][style]*s.combo;s.score+=reward;
 notice(['Framåtvolt','Skruv','Korkskruv'][style]+'  +'+reward)
}
function bankCombo(v){
 let s=session,n=100*s.combo*(v>-18?2:1);s.score+=n;notice((v>-18?'Mjuk landning':'Landning')+'  +'+n);s.combo=0
}
function progress(dt,distance){
 let s=session;
 if(!s.begin){if(h.v.length()<.1&&h.ground&&s.type!=='tricks')return;s.begin=true}
 s.t+=dt;s.fast=Math.max(s.fast,Math.round(h.v.length()*3.6));
 if(h.ground){s.air=0;s.swings=0;s.tricks.clear()}
 else{s.air+=distance;if(h.rope&&h.rope.age<=dt+.00001)s.swings++;s.peak=Math.max(s.peak,s.air)}
 if((s.comboTimer-=dt)<0)s.combo=0;
 if(s.type==='tricks'&&s.t>=60){end(true);return}
 if(s.type==='mission'&&s.i===5&&s.t>=90){end(false);return}
 if(s.type==='mission'&&[false,false,s.fast>=160,s.tricks.size>=3,s.air>=300&&s.swings>=3,false][s.i]){end(true);return}
 if(s.type==='mission'&&s.i>=6&&challenge(s,dt))return;
 let goal=s.goals[s.index];
 if(!goal)return;
 let reach=s.type==='race'?s.i<2?19:s.i<6?15:11:17;
 if(s.type==='mission'&&s.i===0){
  if(h.p.y>=281.6&&Math.hypot(h.p.x-210,h.p.z+294)<16&&h.ground)end(true);
  return
 }
 if(h.p.distanceTo(goal)<reach){
  dust(goal);s.index++;s.score+=250;sfx('star');notice(s.index+' / '+s.goals.length+'   +250');
  if(s.index===s.goals.length&&!(s.type==='mission'&&[8,13].includes(s.i)))end(true)
 }
}
const icon=n=>'<svg><use href="#sym-'+n+'"/></svg>';
function row(name,key,value='',sel=false,disabled=false){
 return '<button class="row '+(sel?'sel':'')+'" data-act="'+key+'" '+(disabled?'disabled':'')+'><span>'+name+'</span><small>'+value+'</small></button>'
}
function panel(key){
 if(!page)returnPage=mode==='pause'?'pause':'';
 if(page==='pause'||page==='settings')returnPage=page;
 if(key==='pause'||key==='settings')returnPage=mode==='pause'?'pause':'';
 page=key;let t='',content='',s=session,r=settings.records,button=(k,name)=>'<button class="go" data-act="'+k+'">'+name+'</button>';
 switch(key){
 case 'pause':t='Paus';content=button('resume','Fortsätt')+row('Stadskarta','atlas',touch?'›':'M')+row('Börja om','restart')+row('Kontroller','controls')+row('Välj figur','suits')+row('Välj miljö','sky')+row('Inställningar','settings')+row('Huvudmeny','home');break;
 case 'win':case 'loss':{
  t=key==='loss'?'Tiden är ute':s.record?'Nytt rekord!':'Snyggt jobbat!';
  let race=s.type==='race',mis=s.type==='mission';
  content='<p>'+(race?courses[s.i][0]:mis?missions[s.i][0]:'Trick Mode')+'<span>'+(race||mis?fmt(s.t):s.score+' poäng')+'</span></p><p>Toppfart <span>'+s.fast+' km/h</span></p>';
  if(mis&&key==='win')content+='<p>Avklarade utmaningar <span>'+settings.wins.length+' / '+missions.length+'</span></p>';
  if(key==='win'&&(race&&s.i<courses.length-1||mis&&s.i<missions.length-1))content+=button('next','Nästa '+(race?'bana':'utmaning'));
  content+=row('Spela igen','restart')+row('Huvudmeny','home');break}
 case 'races':t='Checkpoint Race';content='<div class="info">Följ ringarna i ordning. Tiden startar när du rör dig. Sikta på den gula ringen. Håll svingknappen utan att styra för banhjälp.</div>'+courses.map(([n],i)=>row((i+1)+'. '+n,'race'+i,r['race'+i]?fmt(r['race'+i]):i<3?'Lätt':i<7?'Medel':'Svår')).join('');break;
 case 'missions':t='Utmaningar';content=missions.map(([n],i)=>row(n,'task'+i,settings.wins.includes(i)?'Klar ✓':'›')).join('');break;
 case 'tricks':t='Trick Mode';content='<div class="info">Du har 60 sekunder. Släpp tråden och tryck på '+(touch?'Trick':'Q')+' i luften. Kedja ihop volter och skruvar inom tre sekunder för upp till åtta gånger poängen. Landa mjukt för bonus!</div>'+button('trickplay','Starta');break;
 case 'suits':t='Välj figur';content=[5,0,1,2,3,4].map(i=>{
  const [name,a,b]=suits[i];
  let lock=i>1&&i<5&&settings.wins.length<[0,0,1,3,6][i];
  return row('<i class="swatch" style="background:linear-gradient(45deg,'+a+' 52%,'+b+' 52%)"></i>'+name,'suit'+i,lock?(i===2?'Klara 1 utmaning':'Klara '+[0,0,1,3,6][i]+' utmaningar'):settings.suit===i?'Vald ✓':'Välj',settings.suit===i,lock)
 }).join('');break;
 case 'sky':t='Välj miljö';content=row('Neonregn','storm','Regn + dimma',settings.env===3&&settings.rain&&settings.mist&&settings.reflect)+themes.map(([n],i)=>row(n,'env'+i,i===settings.env?'✓':'',i===settings.env)).join('')+toggles([['rain','Regn och våta gator'],['mist','Dimma'],['reflect','Reflektioner']]);break;
 case 'settings':t='Inställningar';content=['Låg','Medium','Hög','Ultra'].map((n,i)=>row(n,'level'+i,settings.quality===i?'✓':'',settings.quality===i)).join('')+toggles([['sound','Ljud'],['music','Musik'],['assist','Banhjälp']])+row('Helskärm','full','⛶');break;
 case 'controls':t='Kontroller';content=(touch?[['Stadskarta','Tryck på minikartan'],['Rör dig','Vänster spak'],['Titta runt','Svep eller håll på en kamerapil'],['Centrera','Tryck mitt på kameran'],['Svinga','Håll Svinga'],['Sprint eller dyk','Håll Dyk'],['Dra till fästet','Dra'],['Lufttrick','Trick'],['Hoppa','Hopp']]:[['Rör dig','W A S D'],['Kamera','Håll en kamerapil, högerdra eller använd piltangenterna'],['Centrera','C eller tryck på kameran'],['Svinga','Håll vänster musknapp eller F'],['Hoppa','Mellanslag'],['Sprint eller dyk','Skift'],['Dra till fästet','E'],['Lufttrick','Q'],['Börja om','R'],['Stadskarta','M'],['Paus','Esc']]).map(([a,b])=>'<p>'+a+'<span>'+b+'</span></p>').join('')+'<div class="info">Dra stannar dig vid fästet. Hoppa eller svinga vidare. Tryck på Dra igen för att släppa. Släpp Svinga på väg upp för att flyga vidare. Håll kvar för att automatiskt byta fäste. Spring mot en vägg för att klättra och hoppa för att skjuta ifrån. Stå still vid en kant för att sätta dig.</div>';break;
 case 'records':t='Rekord';content='<p>Högsta fart <span>'+(r.speed||0)+' km/h</span></p><p>Trick Mode <span>'+(r.tricks0||0)+' poäng</span></p><p>Utmaningar <span>'+settings.wins.length+' / '+missions.length+'</span></p>'+courses.map(([name],i)=>'<p>'+name+'<span>'+(r['race'+i]?fmt(r['race'+i]):'–')+'</span></p>').join('');break;
 default:if(key.startsWith('task')){let i=+key.slice(4);t=missions[i][0];content='<div class="info">'+missions[i][1]+'</div>'+button('mission'+i,'Starta');returnPage='missions'}
 }

 dialog.innerHTML='<header><h2>'+t+'</h2><button aria-label="Stäng" data-act="close">×</button></header>'+content;
 visible();dialog.scrollTop=0
}
function toggles(pairs){return pairs.map(([key,n])=>row(n,key,settings[key]?'På':'Av',settings[key])).join('')}
function closePanel(){
 if(mode==='end'){toMenu();return}
 if(page==='pause'||page==='atlas'){resume();return}
 if(returnPage&&returnPage!==page){let back=returnPage;returnPage=back==='missions'?'':mode==='pause'?'pause':'';panel(back);return}
 page='';visible()
}
async function action(key){
 audioStart();sfx('click');let n=+(key.match(/\d+$/)||[0])[0],s=session;
 if(['races','missions','suits','sky','controls','settings','records','tricks'].includes(key)||/^task\d/.test(key))return panel(key);
 if(/^race\d/.test(key))return start('race',n);
 if(/^mission\d/.test(key))return start('mission',n);
 switch(key){
 case 'free':return start('free');
 case 'trickplay':return start('tricks');
 case 'restart':return restart();
 case 'next':return start(s.type,s.i+1);
 case 'close':return closePanel();
 case 'home':return toMenu();
 case 'pause':return pause();
 case 'atlas':return openMap();
 case 'resume':return resume();
 case 'full':
  try{
   if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
   else{let d=document.documentElement;await (d.requestFullscreen||d.webkitRequestFullscreen).call(d)}
  }catch{dialog.innerHTML='<header><h2>Helskärm</h2><button data-act="close">×</button></header><div class="info">Webbläsaren tillåter inte helskärm här. På iPhone kan du välja Dela och Lägg till på hemskärmen i Safari.</div>';if(!page&&mode==='play'){mode='pause';clearKeys();returnPage='pause'}page='full';visible()}return;
 default:
  if(key==='storm'){Object.assign(settings,{env:3,rain:true,mist:true,reflect:true});environment()}
  if(key.startsWith('level')){settings.quality=n;scale=1;resize();environment()}
  if(key.startsWith('suit')){settings.suit=n;hero.dress(n)}
  if(key.startsWith('env')){settings.env=n;environment()}
  if(['sound','rain','mist','reflect','music','assist'].includes(key)){settings[key]=!settings[key];if(key==='sound')audioStart();else if(key!=='music'&&key!=='assist')environment()}
  save();if(page){let scroll=dialog.scrollTop;panel(page);dialog.scrollTop=scroll}else visible()
 }
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-act]');if(b)action(b.dataset.act);else if(e.target===overlay)closePanel()});
let lookId=null,prevX,prevY,stick=null,viewId=null,viewMoved=false,viewX,viewY,arrowStart=null;
const viewPad=$('#viewPad'),viewKnob=$('#viewPad i');
function releaseView(){
 viewId=arrowStart=null;input.lookX=input.lookY=0;viewKnob.style.transform='';viewPad.classList.remove('dragging')
}
function aimView(e){
 const r=viewPad.getBoundingClientRect().width*.34;
 const x=e.clientX-viewX,y=e.clientY-viewY;
 const distance=Math.hypot(x,y),dir=1/Math.max(.001,distance);
 const amount=clamp((distance-6)/(r-6),0,1);
 if(distance>9)viewMoved=true;
 input.lookX=x*dir*amount**1.5;input.lookY=y*dir*amount**1.5;
 const d=Math.min(distance,r)*dir;
 viewKnob.style.transform='translate('+x*d+'px,'+y*d+'px)'
}
viewPad.addEventListener('click',e=>{if(!e.detail&&mode==='play')centerView()});
viewPad.addEventListener('lostpointercapture',e=>{if(viewId===e.pointerId)releaseView()});
function resetPointers(){
 releaseView();stick=lookId=null;$('#pad i').style.transform='none';document.querySelectorAll('.down').forEach(b=>b.classList.remove('down'))
}
function joystick(e){
 let r=$('#pad').getBoundingClientRect(),a=V(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,0).clampLength(0,38);
 input.joyX=a.x/38;input.joyY=-a.y/38;$('#pad i').style.transform='translate('+a.x+'px,'+a.y+'px)'
}
document.addEventListener('pointerdown',e=>{
 if(mode!=='play'||e.target.closest('[data-act],article'))return;
 const b=e.target.closest('[data-key]');e.preventDefault();
 if(e.target.closest('#viewPad')){
  if(viewId!==null)return;
  const box=viewPad.getBoundingClientRect();
  const cx=box.left+box.width/2,cy=box.top+box.height/2;
  const edge=Math.hypot(e.clientX-cx,e.clientY-cy)>box.width*.255;
  arrowStart=edge?e.timeStamp:null;
  viewId=e.pointerId;viewMoved=edge;viewX=edge?cx:e.clientX;viewY=edge?cy:e.clientY;
  viewPad.setPointerCapture(viewId);
  viewPad.classList.add('dragging');aimView(e);return
 }
 if(b){b.setPointerCapture(e.pointerId);b.classList.add('down');input[b.dataset.key]=true;return}
 if(e.target.closest('#pad')){stick=e.pointerId;$('#pad').setPointerCapture(stick);joystick(e);return}
 if(miniBounds&&Math.hypot(e.clientX-miniBounds.x,e.clientY-miniBounds.y)<miniBounds.r){openMap();return}
 if(e.pointerType==='mouse'&&e.button===0)input.swing=true;
 lookId=e.pointerId;prevX=e.clientX;prevY=e.clientY;$('#world').setPointerCapture(lookId)
});
document.addEventListener('pointermove',e=>{
 if(mode!=='play')return;
 if(e.pointerId===viewId){aimView(e);return}
 if(e.pointerId===stick)joystick(e);
 if(e.pointerId===lookId){
  const gain=e.pointerType==='touch'?clamp(780/Math.min(innerWidth,innerHeight),1.15,2.1):1;
  steer((e.clientX-prevX)*gain,(e.clientY-prevY)*Math.sqrt(gain));
  prevX=e.clientX;prevY=e.clientY
 }
});
function up(e){
 if(e.pointerId===viewId){
  if(e.type==='pointerup'&&!viewMoved&&mode==='play')centerView();
  if(e.type==='pointerup'&&mode==='play'&&arrowStart!==null){
   // A quick tap still gives one small, predictable turn.
   const extra=Math.max(0,.12-(e.timeStamp-arrowStart)/1000);
   if(extra>0)steer(input.lookX*510*extra,input.lookY*365*extra)
  }
  releaseView();return
 }
 let b=e.target.closest?.('[data-key]');
 if(b){b.classList.remove('down');if(['swing','shift'].includes(b.dataset.key))input[b.dataset.key]=false}
 if(e.pointerId===stick){stick=null;input.joyX=input.joyY=0;$('#pad i').style.transform='none'}
 if(e.pointerId===lookId){lookId=null;if(e.pointerType==='mouse')input.swing=false}
}
for(let event of ['pointerup','pointercancel'])document.addEventListener(event,up);
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
addEventListener('keydown',e=>{
 if(e.code==='KeyM'&&!e.repeat&&!e.metaKey&&!e.ctrlKey){page==='atlas'?resume():openMap();return}
 if(e.code==='Escape'&&!e.repeat){page?closePanel():pause();return}
 if(mode!=='play')return;
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 e.preventDefault();input.keys[e.code]=true;if(e.repeat)return;
 if(e.code==='Space')input.jump=true;if(e.code==='KeyE')input.pull=true;if(e.code==='KeyQ')input.trick=true;
 if(e.code==='KeyC')centerView();
 if(e.code==='KeyR')restart()
});
addEventListener('keyup',e=>input.keys[e.code]=false);
addEventListener('blur',()=>{pause();resetPointers()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();ctx?.suspend()}else if(settings.sound)ctx?.resume()});
const ringGroup=new T.Group(),nextRing=new T.Group(),orb=new T.Mesh(new T.IcosahedronGeometry(2.2,1),new T.MeshStandardMaterial({color:0x93ffff,emissive:0x28bfb9,flatShading:true}));
scene.add(ringGroup,nextRing,orb);
for(let group of [ringGroup,nextRing]){
 const active=group===ringGroup;
 for(let i=0;i<4;i++){
  const m=new T.Mesh(new T.TorusGeometry(1+i*.019,i===0?.032:.009,8,90,i<2?Math.PI*2:2.67),
  new T.MeshBasicMaterial({color:active?(i===0?0xffbe20:0xfffcd3):0x54f7f0,transparent:true,opacity:active?.96:.44}));
  if(i===3)m.rotation.z=Math.PI;group.add(m)
 }
}
const energy=new T.Group(),cord=new T.CylinderGeometry(1,1,1,8);
for(let i=0;i<3;i++)energy.add(new T.Mesh(cord,new T.MeshBasicMaterial({color:i?0x10ffff:0xffffff,transparent:!!i,opacity:[1,.49,.15][i],blending:i?T.AdditiveBlending:T.NormalBlending,depthWrite:!i})));
scene.add(energy);
const shadow=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({transparent:true,opacity:.24,color:0x090521,depthWrite:false}));
shadow.rotation.x=-Math.PI/2;scene.add(shadow);
const dusts=[];
function dust(p){
 for(let i=0;i<19;i++)dusts.push({p:p.clone(),v:V(Math.random()-.5,Math.random(),Math.random()-.5).multiplyScalar(5+Math.random()*10),t:.48})
}
function runway(){
 // Combine the launch pad markings into a single static mesh.
 const pos=[],tints=[];
 function add(shape,x,z,angle,col){
  const v=shape.rotateY(angle).translate(x,0,z).toNonIndexed().attributes.position;
  const c=new T.Color(col);
  for(let i=0;i<v.count;i++){pos.push(v.getX(i),v.getY(i),v.getZ(i));tints.push(c.r,c.g,c.b)}
 }
 for(let [r,c,w] of [[2.93,0xffbc2c,.066],[2.75,0x151327,.18],[2.48,0xb79575,.024],[1.98,0x161a31,.12],[1.80,0x678098,.027],[1.38,0xffffbf,.018]]){
  add(new T.RingGeometry(r-w,r,96).rotateX(-Math.PI/2),0,0,0,c)
 }
 for(let i=0;i<48;i++){
  const a=i*Math.PI/24;
  add(new T.BoxGeometry(.061,.007,i%6?.12:.49),Math.sin(a)*2.22,Math.cos(a)*2.22,a,i%6?0x769db3:0xffcf55)
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 const pad=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true}));
 pad.position.set(0,142.062,24.9);scene.add(pad)
}
function fx(dt,hand,menu){
 const s=session,goal=s.goals[s.index];
 const hunt=s.type==='mission'&&s.i===1;
 for(let [j,g] of [ringGroup,nextRing].entries()){
  const a=s.goals[s.index+j],b=s.goals[s.index+j+1];
  g.visible=!!a&&!hunt&&!menu;
  if(g.visible){
   g.position.copy(a);g.lookAt(b||h.p);g.rotateZ(time*.91);
   g.scale.setScalar(s.type==='race'?(s.i<2?18:s.i<6?14:10):15)
  }
 }
 orb.visible=!!goal&&hunt;if(orb.visible){orb.position.copy(goal);orb.rotation.set(time,time*2,.4)}
 energy.visible=!!h.rope&&!menu;
 if(energy.visible){
  let d=h.rope.at.clone().sub(hand),l=d.length();
  energy.position.copy(hand).addScaledVector(d,.5);energy.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());
  energy.children.forEach((m,i)=>m.scale.set([.012,.020,.039][i],l,[.012,.020,.039][i]))
 }
 shadow.visible=h.ground&&!h.lid||menu;shadow.position.copy(h.p);shadow.position.y+=h.p.y===142?.078:h.p.y===0?.18:.04;
 shadow.position.z+=.03;shadow.scale.set(.34,.18,1);
 hero.pivot.visible=menu||camDist>.77
}
function project(p,W,H){
 let q=p.clone().project(camera);return [(q.x+1)*W/2,(1-q.y)*H/2,q.z<1&&q.z>0]
}
function paint(dt,menu){
 let c=ctx2,W=innerWidth,H=innerHeight;
 if(ink.width!==W||ink.height!==H){ink.width=W;ink.height=H}
 c.clearRect(0,0,W,H);if(menu||mode!=='play')return;
 let s=session,speed=h.v.length(),km=Math.round(speed*3.6),goal=s.goals[s.index],cx=W/2,cy=H/2;
 for(let i=dusts.length-1;i>=0;i--){
  let d=dusts[i];d.p.addScaledVector(d.v,dt);d.t-=dt;
  if(d.t<0){dusts.splice(i,1);continue}
  let [x,y,ok]=project(d.p,W,H);if(ok){c.fillStyle=i%2?'#ffe557':'#76fffb';c.fillRect(x,y,4*d.t,13*d.t)}
 }
 if(h.rope){
  let [x,y,ok]=project(h.rope.at,W,H);
  if(ok){c.strokeStyle='#6bffff';c.lineWidth=2;c.beginPath();c.arc(x,y,6+Math.sin(time*16)*2,0,7);c.stroke()}
 }
 if(goal){
  let [x,y,ok]=project(goal,W,H),dist=Math.round(h.p.distanceTo(goal));
  if(!ok){x=goal.clone().sub(h.p).dot(right(cameraYaw))>0?W:0;y=cy}
  let ax=clamp(x,50,W-50),ay=clamp(y-39,110,H-(touch?164:52));
  // Keep the hero, hands and rope readable even with the goal straight ahead.
  if(Math.abs(ax-cx)<W*.09+32&&Math.abs(ay-cy)<H*.22){
   ax=clamp(cx+(ax<cx?-1:1)*Math.max(92,W*.155),48,W-48);
   ay=clamp(ay,112,Math.max(116,H-(touch?188:64)))
  }
  c.save();c.translate(ax,ay);c.fillStyle='#ffcb31';c.strokeStyle='#130e2b';c.lineWidth=3;
  c.rotate(Math.atan2(y-ay,x-ax));c.beginPath();c.moveTo(29,0);c.lineTo(13,-9);c.lineTo(13,9);c.closePath();c.stroke();c.fill();c.restore();
  c.fillStyle='#12102a';c.fillRect(ax-32,ay-14,64,26);c.fillStyle='#ffda54';c.font='18px Barlow';c.textAlign='center';c.fillText(dist+' m',ax,ay+5)
 }
 minimap(c,W,H);
 if(time>toastUntil&&$('#toast').textContent)$('#toast').textContent='';
 const numbers='<b>'+km+'</b> km/h &nbsp; '+Math.max(0,Math.round(h.p.y))+' m &nbsp; '+s.score+' p'+(s.combo?' <em>×'+s.combo+'</em>':'');
 if($('#stats').dataset.last!==numbers){$('#stats').innerHTML=numbers;$('#stats').dataset.last=numbers}
 let status='';
 if(s.type==='race')status=(s.index+1)+' / '+s.goals.length+'　'+fmt(s.t);
 if(s.type==='mission')status=['Nå tornet i City',s.index+' / 5 klot',s.fast+' / 160 km/h',s.tricks.size+' / 3 trick',Math.floor(s.air)+' m / 300 m · '+s.swings+' / 3 svingar',s.index+' / 6 · '+Math.ceil(90-s.t)+' s'][s.i];
 if(s.type==='mission'&&s.i>=6)status=taskStatus(s);
 if(s.type==='tricks')status='Trick Mode　'+Math.ceil(60-s.t)+' s';
 if($('#goal').textContent!==status)$('#goal').textContent=status;
 const hint=h.rope?.locked?(touch?'Hopp eller Svinga för att fortsätta':'Mellanslag för hopp · F för sving · E för att släppa'):s.t<6?(!s.manual&&s.goals.length&&settings.assist&&!(s.type==='mission'&&!s.i)?(touch?'Håll Svinga för banhjälp':'Håll vänster musknapp för banhjälp'):touch?'Svep för att titta. Håll på en kamerapil för att vrida.':'WASD styr  ·  Vänsterklick svingar  ·  Håll en kamerapil eller högerdra  ·  C centrerar'):h.wall?'Håll framåt för att klättra':h.ground&&s.type==='free'?'Hoppa eller håll '+(touch?'Svinga':'vänster musknapp'):'';
 if($('#hint').textContent!==hint)$('#hint').textContent=hint
}
function loop(ms){
 let elapsed=last?Math.max(.001,(ms-last)/1000):1/60;last=ms;
 let dt=Math.min(.085,elapsed),menu=mode==='menu';
 if(mode==='play'){
  acc+=dt;
  while(acc>=1/120&&mode==='play'){acc-=1/120;simulate(1/120)}
  if(session.fast>(settings.records.speed||0))best('speed',session.fast)
 }
 soundscape(mode==='play');
 if(menu||mode==='play'){
  time+=dt;
  frameCamera(dt,menu);animateCity(dt,h.p);let hand=hero.pose(dt,h,menu);fx(dt,hand,menu);paint(dt,menu);draw(menu?0:h.v.length(),elapsed*1000)
 }
 requestAnimationFrame(loop)
}
async function boot(){
 try{
  const ready=createHero();await build();runway();[hero]=await Promise.all([ready,...surfaces]);environment();toMenu();
  loop(performance.now());$('#load').hidden=true
 }catch(e){console.error(e);$('#load span').textContent='Staden kunde inte laddas. Ladda om sidan för att försöka igen.'}
}
boot();
