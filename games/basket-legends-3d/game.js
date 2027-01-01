'use strict';
const modes=['Straffkast','Three Point Contest'],icon=id=>'<svg><use href="#'+id+'"/></svg>';
const now=()=>performance.now()*.001;
let state='menu',mode=0,paused=false,clock=0,elapsed=0,readyAt=0,pauseAt=0,station=2,flight=null,decision=null;
let stats,results=[],lastDraw=now(),frameTime=0,frames=0,resolution=1,lastStep=-1;
const handBall=basketball(S),handShadow=contact(S,.44,.44,.41),loose=[];
const recordKey=(m,d)=>'best.'+m+'.'+d;
// Retain the last 3D venue render only while the camera is stationary on slow devices.
// Moving geometry, hoop, ball and net remain live. Camera and arena changes invalidate the pass.
let low=false,refreshVenue=true;
const cachedCourt=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
const copyScene=new T.Scene(),copyCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
const cachedMaterial=new T.ShaderMaterial({
 uniforms:{frame:{value:cachedCourt.texture}},
 vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 coord;uniform sampler2D frame;
 void main(){
 gl_FragColor=texture2D(frame,coord);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,depthWrite:false,depthTest:false
});
make(copyScene,new T.PlaneGeometry(2,2),cachedMaterial);
const lastView=new T.Matrix4();
function adjust(){
 const aspect=innerWidth/innerHeight;
 camera.aspect=aspect;
 low=quality===1||quality===0&&resolution<.78;
 refreshVenue=true;
 let cap=quality===1?.79:quality===2?1.8:resolution;
 let scale=min(devicePixelRatio||1,cap,sqrt((quality===2?3600000:2100000)/(innerWidth*innerHeight)));
 renderer.setSize(Math.round(innerWidth*scale),Math.round(innerHeight*scale),false);
 renderer.shadowMap.enabled=!low;
 cachedCourt.setSize(renderer.domElement.width,renderer.domElement.height);
 mirror.setSize(Math.round(296*clamp(aspect,.6,2)),296);mirrorTick=0
}
function draw(){
 seaTime.value=clock;
 if(!low||state==='run'){
 refreshVenue=true;
 if(arena<4&&mirrorTick++%(low?8:2)===0)reflect();
 renderer.render(S,camera);
 return
 }
 camera.updateMatrixWorld();
 if(refreshVenue||!lastView.equals(camera.matrixWorld)){
 lastView.copy(camera.matrixWorld);refreshVenue=false;
 if(arena<4)reflect();
 const hidden=S.children.filter(o=>o!==venue&&o.visible);
 for(const o of hidden)o.visible=false;
 renderer.setRenderTarget(cachedCourt);renderer.render(S,camera);renderer.setRenderTarget(null);
 for(const o of hidden)o.visible=true
 }
 const bgcolor=S.background;S.background=null;
 renderer.render(copyScene,copyCam);
 renderer.autoClear=false;
 const visible=venue.children.filter(o=>!o.isLight&&o.visible);
 for(const o of visible)o.visible=false;
 renderer.render(S,camera);
 for(const o of visible)o.visible=true;
 renderer.autoClear=true;S.background=bgcolor
}
function position(){
 player.position.copy(mode?site(station):V(0,0,4.521));
 player.rotation.y=mode?bearing(station):0
}
function frameCamera(){
 let portrait=camera.aspect<.93;
 let t=state==='shot'?elapsed:0;
 if(state==='menu'){
 let a=low?0:sin(clock*.265);
 camera.fov=portrait?62:42;
 camera.position.set(portrait?-.56:-.95+.32*a,portrait?1.41:1.5+(low?0:.09*sin(clock*.32)),portrait?6.74:6.42+.18*a);
 camera.lookAt(portrait?-.20:mix(-.58,-.8,clamp((camera.aspect-1)*.92))+.106*a,portrait?.95:1.72,4.37)
 }else{
 let angle=Math.atan2(player.position.x,player.position.z);
 let swing=low?.63:ramp(.37,1.25,t)*(1-ramp(1.75,2.45,t));
 let back=portrait?4.12:3.88;
 let side=1;
 let v=V((portrait?.91:1.94)*side*(1-.056*swing),1.36+swing*.28,back-.126*swing).applyAxisAngle(rotationY,angle);
 camera.position.copy(player.position).add(v);
 let aim=V((portrait?-.26:-.43)*side,1.57+swing*.56,-2.61).applyAxisAngle(rotationY,angle).add(player.position);
 camera.fov=(portrait?55:48.5)+5.6*swing;camera.lookAt(aim)
 }
 camera.updateProjectionMatrix()
}
function menuInfo(){
 $('venueName').textContent=locations[arena][0];
 $('city').innerHTML='<small>PLAN '+String(arena+1).padStart(2,'0')+' &nbsp; / &nbsp; 08</small>'+locations[arena][1];
 [...$('difficulty').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(level===i)));
 $('audioBtn').innerHTML=icon(sound?'audio':'mute');$('audioBtn').setAttribute('aria-label',sound?'Stäng av ljud':'Slå på ljud');
 $('expand').hidden=!(document.fullscreenEnabled||document.webkitFullscreenEnabled)
}
function dialog(title,content,kind=''){
 $('overlay').hidden=false;$('dialog').className=kind;
 $('dialog').innerHTML=(title?'<h2 id="heading">'+title+'</h2>':'')+(kind==='result'?'':'<button class="close" aria-label="Stäng">'+icon('close')+'</button>')+content;
 if(kind!=='result')$('dialog').querySelector('.close').onclick=closeDialog;
 $('dialog').scrollTop=0;$('menu').inert=$('hud').inert=$('tools').inert=true;
 $('dialog').querySelector('button')?.focus({preventScroll:true})
}
function closeDialog(){
 if(paused){readyAt+=now()-pauseAt;paused=false;lastDraw=now();if(state==='ready')animateMeter();if(sound)ac?.resume()}
 $('overlay').hidden=true;$('hud').inert=$('tools').inert=$('menu').inert=false
}
function showMenu(){
 closeDialog();cancelMeter();state='menu';mode=0;station=2;clearShots();position();rig.visible=false;
 $('hud').hidden=$('pause').hidden=true;$('menu').hidden=$('tools').hidden=false;
 updateScoreboard(0,0);document.body.classList.remove('play');menuInfo();handBall.visible=true;handBall.material=balls[0];handBall.rotation.set(0,0,0)
}
function selectArena(){
 dialog('Välj arena','<div class="grid">'+locations.map(([name,town],i)=>'<button data-court="'+i+'" aria-pressed="'+(i===arena)+'"><img alt="" src="arena'+i+'.webp?v=athlete3"><span>'+name+'</span><small>'+town+'</small></button>').join('')+'</div>','arenas');
 for(let b of $('dialog').querySelectorAll('[data-court]'))b.onclick=()=>{
 let n=+b.dataset.court;
 if(n!==arena){loadWorld(n);save('arena',n);ambience();adjust()}
 closeDialog();menuInfo()
 }
}
function row(name,data){return '<div class="row"><span>'+name+'</span><b>'+data+'</b></div>'}
function records(){
 dialog('Personliga rekord',modes.map((name,i)=>'<h3>'+name+'</h3>'+levels.map((d,k)=>row(d,read(recordKey(i,k))+' / '+(i?30:10))).join('')).join('')+'<p>Rekorden sparas i den här webbläsaren.</p>')
}
function toggleSound(){
 sound=1-sound;save('sound',sound);if(sound)audioInit();else ac?.suspend();
 menuInfo();if($('soundChoice'))$('soundChoice').textContent=sound?'På':'Av'
}
function configure(){
 dialog('Inställningar','<div class="row">Ljud<button id="soundChoice">'+(sound?'På':'Av')+'</button></div><label class="row">Grafikkvalitet<select id="quality"><option>Automatisk</option><option>Prestanda</option><option>Hög</option></select></label><p>Tryck en gång när markören är på grönt. Mitt i det ljusgröna fältet får du en perfekt träff.</p><p>Använd mellanslag, musklick eller knappen Skjut. I Three Point Contest ger den gyllene bollen två poäng.</p>');
 $('soundChoice').onclick=toggleSound;$('quality').selectedIndex=quality;
 $('quality').onchange=e=>{quality=e.target.selectedIndex;save('quality',quality);resolution=1;adjust()}
}
function controls(){
 return '<button class="action primary" id="replay">Spela igen</button><button class="action" id="returnMenu">Huvudmeny</button>'
}
function bindActions(){$('replay').onclick=()=>start(mode);$('returnMenu').onclick=showMenu}
function pause(){
 if(contest)return;
 if(paused||state==='menu'||state==='result')return;
 paused=true;pauseAt=now();meterMotion?.pause();ac?.suspend();
 dialog('Paus',row(modes[mode],levels[level])+'<p>Tryck på grönt för att träffa. Använd mellanslag, klick eller Skjut.</p><button class="action primary" id="resume">Fortsätt</button>'+controls().replace('Spela igen','Börja om')+'<a class="action" href="/?view=games">Till Fritidsparken</a>');
 $('resume').onclick=closeDialog;bindActions()
}
function metric(a,b){return '<div><small>'+a+'</small>'+b+'</div>'}
function accuracy(){return (results.length?Math.round(100*stats.hits/results.length):0)+'%'}
function dots(i){
 return '<span class="dots">'+Array.from({length:5},(_,k)=>'<i class="'+(results[i*5+k]===undefined?'':results[i*5+k]?'yes':'no')+'"></i>').join('')+'</span>'
}
function tally(){
 if(contest){
   $('tally').innerHTML=metric('Sekunder','<span id="seconds"></span>')+metric('Träffar',stats.hits)+metric('Skott',results.length);
   $('spot').innerHTML='<small>Bäst just nu</small><span id="leader"></span>';
   if(contest.session.started())contest.session.send([stats.hits/40,stats.hits]);
   if(scoreDisplay){
     const c=scoreDisplay.image.getContext('2d');
     c.fillStyle=locations[arena][2];c.fillRect(0,0,512,192);c.fillStyle='#fff';
     c.textAlign='center';c.textBaseline='middle';c.font='bold 48px Barlow';c.fillText('TRÄFFAR',256,38);
     c.font='bold 106px Barlow';c.fillText(String(stats.hits),256,124);
     scoreDisplay.needsUpdate=true;
   }
   contestHud();return;
 }
 updateScoreboard(stats.score,mode);
 $('tally').innerHTML=metric('Poäng',stats.score)+metric('Kvar',(mode?25:10)-results.length)+metric('Träffar',stats.hits)+metric('Missar',results.length-stats.hits)+metric('Andel',accuracy());
 $('spot').innerHTML=mode?'<small>'+ (station+1)+' / 5 · '+levels[level]+'</small>'+spots[station]+dots(station):'<small>'+levels[level]+'</small>Straffkast';
}
function finish(){
 state='result';let best=read(recordKey(mode,level)),score=stats.score;
 if(score>best)save(recordKey(mode,level),score);fx('finish');
 let detail=mode?'<div class="breakdown">'+spots.map((s,i)=>{let hit=results.slice(5*i,5*i+5).filter(Boolean).length;return row(s+' · '+hit+' '+(hit===1?'träff':'träffar')+' · '+(5-hit)+(hit===4?' miss':' missar'),dots(i))}).join('')+'</div>':'';
 let html='<div><h2 id="heading">'+(score>best?'Nytt rekord!':'Resultat')+'</h2>'+modes[mode]+' · '+levels[level]+'<div class="score">'+score+' <span>/ '+(mode?30:10)+' poäng</span></div><div class="summary">'+metric('Träffar',stats.hits)+metric('Missar',results.length-stats.hits)+metric('Andel',accuracy())+metric('Bäst svit',stats.best)+metric('Perfekta',stats.perfect)+'</div>'+row('Personligt rekord',max(best,score)+' poäng')+'</div><div>'+detail+controls()+'</div>';
 dialog('',html,'result');bindActions()
}
function clearShots(){
 while(loose.length){let f=loose.pop();f.b.removeFromParent();if(f.b.material.transparent)f.b.material.dispose();f.shadow.removeFromParent();f.shadow.material.dispose()}
 flight=null;flex(-2,0,0,0);$('response').textContent=''
}
function start(m){
 audioInit();closeDialog();clearShots();mode=m;station=m?0:2;
 stats={score:0,hits:0,run:0,best:0,perfect:0};results=[];rig.visible=!!m;stock(0,0);position();
 $('menu').hidden=true;$('hud').hidden=$('pause').hidden=false;document.body.classList.add('play');
 $('green').style.width=halfWidth[level]*200+'%';tally();prepare();lastDraw=now()
}
function prepare(){
 state='prep';elapsed=0;handBall.visible=false;handBall.material=balls[+(mode&&results.length%5===4)];
 cancelMeter();$('shoot').disabled=true;$('cue').textContent='Gör dig redo';$('needle').style.left='0%';$('response').textContent='';
 flight=null;decision=null;lastStep=-1;flex(-2,0,0,0);
}
let meterMotion;
function cancelMeter(){meterMotion?.cancel();meterMotion=null}
function animateMeter(){
 cancelMeter();
 const span=$('needle').parentElement.getBoundingClientRect().width;
 meterMotion=$('needle').animate([{transform:'translateX(-50%)'},{transform:'translateX(calc('+span+'px - 50%))'}],{iterations:Infinity,duration:period[level]*1000,direction:'alternate',easing:'linear'});
 meterMotion.startTime=readyAt*1000
}
function ready(){
 state='ready';elapsed=0;readyAt=now();animateMeter();$('shoot').disabled=false;
 $('cue').textContent=mode&&results.length%5===4?'MONEY BALL · 2 POÄNG':matchMedia('(pointer:coarse)').matches?'Tryck på Skjut':'Klicka eller tryck på mellanslag'
}
function fire(stamp){
 if(contest&&(!contest.session.started()||contest.session.elapsed()>=60000))return;
 if(state!=='ready'||paused||!$('overlay').hidden)return;
 let instant=stamp*.001;if(!instant||abs(instant-now())>2)instant=now();if(instant<readyAt)return;
 let reading=marker(instant-readyAt,level);
 decision=grade(reading,level);cancelMeter();$('needle').style.left=reading*100+'%';state='shot';elapsed=0;lastDraw=now();
 $('shoot').disabled=true;$('cue').textContent='Skott '+(results.length+1);fx('step',.37)
}
function score(){
 const worth=mode&&results.length%5===4?2:1;
 results.push(decision.hit);stats.hits+=+decision.hit;stats.run=decision.hit?stats.run+1:0;stats.best=max(stats.best,stats.run);
 if(decision.hit){stats.score+=worth;stats.perfect+=+decision.perfect;fx('cheer',arena<4?1:.27);if(decision.perfect)fx('perfect')}
 let r=$('response');r.className=decision.hit?'hit':'miss';
 r.innerHTML=(decision.perfect?'Swish!':decision.hit?'Träff!':decision.drift<0?'För tidigt':'För sent')+(decision.hit?'<small>+'+worth+' poäng</small>':'');
 r.animate([{opacity:0,transform:'scale(.64)'},{opacity:1,transform:'scale(1.13)',offset:.22},{transform:'scale(1)',opacity:1}],{duration:380});
 tally()
}
function launch(origin){
 let angle=mode?bearing(station):0;
 let b=basketball(S,handBall.material===balls[1]);handBall.visible=false;
 flight={...trajectory(origin,angle,decision,!!mode),b,age:0,event:0,shadow:contact(S,.57,.53),angle,scored:false};
 loose.push(flight);fx('throw')
}
function fly(dt){
 for(let f of loose){
 f.age+=dt;
 let t=f.age*hz,i=min(Math.floor(t),f.samples.length-2);
 f.b.position.copy(f.samples[i]).lerp(f.samples[i+1],clamp(t-i));
 f.b.rotation.set(-f.age*14,f.angle,0,'YXZ');
 f.shadow.position.set(f.b.position.x,.009,f.b.position.z);f.shadow.material.opacity=.58/(1+f.b.position.y*2);
 while(f.events[f.event]?.t<=f.age){let e=f.events[f.event++];fx(e.kind,e.power*(f===flight?1:.32))}
 if(f===flight){
 if(!f.scored&&f.age>=f.contactTime){score();f.scored=true}
 if(f.netTime&&f.age>=f.netTime&&f.age<f.netTime+1){
 let u=f.age-f.netTime;flex((3.02-f.b.position.y)/.435,f.b.position.x,f.b.position.z,sin(u*28)*Math.exp(-u*4.7))
 }}
 if(f.age>f.firstFloor+1.32){
 let opacity=1-ramp(1.32,1.9,f.age-f.firstFloor);
 if(!f.b.material.transparent){f.b.material=f.b.material.clone();f.b.material.transparent=true;f.b.material.depthWrite=false}
 f.b.material.opacity=opacity;f.shadow.material.opacity*=opacity
 }
 }
 while(loose[0]&&loose[0].age>loose[0].firstFloor+1.91){
 let f=loose.shift();f.b.removeFromParent();if(f.b.material.transparent)f.b.material.dispose();f.shadow.removeFromParent();f.shadow.material.dispose()
 }
}
function shooting(t){
 let bend=ramp(0,.19,t)*(1-ramp(.19,.43,t))+.27*ramp(.69,.78,t)*(1-ramp(.78,.97,t))*mode;
 let raise=ramp(.18,.5,t)*(1-ramp(.97,1.48,t));
 let jump=mode*.238*max(0,1-((t-.52)/.221)**2);
 return pose(clock,bend,raise,0,jump,ramp(.463,.65,t)*(1-ramp(.88,1.41,t)),ramp(.96,1.49,t),0,0,-1,(decision.hit?.51:-.79)*sin(PI*ramp(1.66,2.22,t)))
}
function update(dt){
 const wasShooting=state==='shot';clock+=dt;let prev=elapsed;elapsed+=dt;let t=elapsed;
 if(state==='menu'||state==='ready'){
 let dribble=state==='menu'&&clock%5.6>4.65?(clock%5.6-4.65)/.95:-1;
 if(dribble>=.5&&dribble-dt/.95<.5)fx('bounce',.5);
 handBall.position.copy(pose(clock,state==='ready'?.048*sin(t*PI*2/period[level])**2:0,0,0,0,0,0,0,0,dribble,0));
 
 }else if(state==='prep'){
 let reach=mode?ramp(0,.32,t)*(1-ramp(.32,.83,t)):0;
 let dribble=!mode&&t>.19&&t<1.09?(t-.19)/.90:-1;
 let pt=pose(clock,0,0,reach,0,0,1-ramp(0,mode?.31:.21,t),0,0,dribble,0);
 handBall.visible=!mode||t>=.32;
 if(mode)stock(results.length+(t>=.32?1:0),t<.32?0:1-ramp(.32,.85,t));
 else if(t<.19)pt.x+=mix(2.1,0,t/.19);
 if(!mode&&prev<.64&&t>=.64)fx('bounce');
 handBall.position.copy(pt);
 if(t>(mode?.9:1.16))ready()
 }else if(state==='shot'){
 if(!flight&&t>=.5){launch(shooting(.5));dt=t-.5}
 let pt=shooting(t);if(!flight)handBall.position.copy(pt);
 if(mode&&t>=.76&&prev<.76)fx('step',.47);
 fly(dt);
 if(flight&&flight.scored&&flight.age>max(flight.firstFloor+.17,flight.contactTime+.88)){
 if(!contest&&results.length===(mode?25:10))finish();
 else if(mode&&results.length%5===0){state='run';elapsed=0;lastStep=-1;$('cue').textContent='Nästa position';$('response').textContent=''}
 else prepare()
 }
 }else if(state==='run'){
 let u=clamp(t/2.63),q=u<.15?u*u/.255:u>.85?1-(1-u)**2/.255:(u-.075)/.85;
 let a=mix(bearing(station),bearing(station+1),q),r=mix(distance(station),distance(station+1),q)-1.50*sin(PI*q);
 let step=q*7,run=ramp(0,.16,u)*(1-ramp(.82,1,u));
 player.position.set(sin(a)*r,0,cos(a)*r);
 let dr=distance(station+1)-distance(station)-1.5*PI*cos(PI*q);
 player.rotation.y=a+(-PI/2-Math.atan2(dr,r*PI/4))*run;
 pose(clock,0,0,0,0,0,1,step,run,-1,0);
 if(Math.floor(step)>lastStep){lastStep=Math.floor(step);fx('step',.37)}
 if(u===1){station++;position();prepare();tally()}
 }
 if(!wasShooting&&loose.length)fly(dt);
 handShadow.visible=handBall.visible;handShadow.position.set(handBall.position.x,.01,handBall.position.z);
 handShadow.material.opacity=.48/(1+handBall.position.y*2);
 frameCamera()
}
function animate(){
 requestAnimationFrame(animate);
 let time=now(),dt=time-lastDraw;lastDraw=time;
 if(contest){
   if(!contest.session.started()||state==='result')return;
   contestHud();
   // Count a shot released before the buzzer, even if it is still in flight.
   if(contest.session.elapsed()>=60000&&(state!=='shot'||flight?.scored)){
     state='result';cancelMeter();$('shoot').disabled=true;fx('finish');
     contest.session.finish(stats.hits);return;
   }
 }
 if(paused||document.hidden||state==='result')return;
 update(min(dt,.25));
 if(!quality&&state!=='run'){
 frameTime+=min(dt,.6);frames++;
 if(frameTime>2){
 let fps=frames/frameTime;
 let next=clamp(resolution+(fps<12?-.26:fps<43?-.13:fps>57?.065:0),.5,1.5);
 if(next!==resolution){resolution=next;adjust()}
 frameTime=frames=0
 }}
 draw();
}
$('free').onclick=()=>start(0);$('three').onclick=()=>start(1);
$('venueBtn').onclick=selectArena;$('config').onclick=configure;$('records').onclick=records;
[...$('difficulty').children].forEach((b,i)=>b.onclick=()=>{level=i;save('level',i);menuInfo()});
$('pause').onclick=pause;$('audioBtn').onclick=toggleSound;
$('expand').onclick=async()=>{
 try{let el=document.documentElement;
 if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
 else await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)
 }catch{$('expand').hidden=true}
};
document.addEventListener('pointerdown',e=>{
 if(e.button!==0||!e.isPrimary||paused||!$('overlay').hidden)return;
 if(e.target.closest('#shoot')||e.pointerType==='mouse'&&e.target.closest('#hud')){e.preventDefault();fire(e.timeStamp)}
});
$('shoot').onclick=e=>{if(e.detail===0)fire(e.timeStamp)};
document.addEventListener('click',e=>{if(e.target.closest('button')&&!paused&&e.target.closest('button').id!=='shoot'){audioInit();fx('ui')}});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(!$('overlay').hidden){if(state!=='result')closeDialog()}else pause()}
 if(e.code==='Space'&&state!=='menu'&&state!=='result'&&!paused){e.preventDefault();if(!e.repeat)fire(e.timeStamp)}
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){pause();ac?.suspend()}else if(sound&&!paused)ac?.resume()
});
addEventListener('resize',()=>{adjust();frameCamera();if(state==='ready'&&!paused)animateMeter();if(paused||state==='result')draw()});
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
let contest=null;
function contestHud(){
 const seconds=String(Math.max(0,60-Math.floor(contest.session.elapsed()/1000)));
 if($('seconds').textContent!==seconds)$('seconds').textContent=seconds;
 const best=String(Math.max(stats.hits,...contest.scores.values()));
 if($('leader').textContent!==best)$('leader').textContent=best;
}
function multiplayer(){
 window.FPTogether?.register({
   game:'basket-legends-3d',button:$('basketTogether'),
   tracks:locations.map(([name],i)=>({id:String(i),label:name})),selected:()=>arena,
   start(session){
     contest={session,arena,level,scores:new Map()};
     level=1;
     if(arena!==Number(session.track)){loadWorld(Number(session.track));adjust();ambience()}
     start(0);$('pause').hidden=true;update(0);draw();
   },
   go(){lastDraw=now();contestHud()},
   peer(id,v){if(contest&&Number.isInteger(v[1])&&v[1]>=0&&v[1]<=40)contest.scores.set(id,v[1])},
   left(id){contest?.scores.delete(id)},
   invalid(){if(contest)state='ready'},
   stop(){
     if(!contest)return;
     const previous=contest;contest=null;level=previous.level;
     if(arena!==previous.arena){loadWorld(previous.arena);adjust();ambience()}
     showMenu();lastDraw=now()
   }
 })
}
async function boot(){
 await Promise.all([document.fonts.load('bold 64px Barlow'),artReady]);adjust();loadWorld(arena);showMenu();update(0);draw();
 $('load').hidden=true;multiplayer();lastDraw=now();requestAnimationFrame(animate)
}
boot().catch(err=>{console.error(err);$('load').querySelector('span').textContent='Kunde inte ladda planen. Prova att ladda om sidan.'});
