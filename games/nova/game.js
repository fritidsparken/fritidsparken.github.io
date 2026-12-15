'use strict';
const key='fp.nova.1',fineStep=1/90;
function read(k){try{return JSON.parse(localStorage.getItem(key+k))}catch{return null}}
function write(k,v){try{localStorage.setItem(key+k,JSON.stringify(v));return true}catch{return false}}
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cfg=Object.assign({quality:-1,sensitivity:90,music:61,sfx:84,steady:calm,impact:!calm,reduce:calm,mobile:matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0,mute:false},read('options')||{});
let state='boot',sheet='',hasProgress=false,player=newPlayer(),bot,t=0,age=0,last=0,clock=0,viewZone=-1,noticeEnd=0,areaEnd=0,sequence=0,losing=0,autoQ=cfg.mobile?1:2,resolution=1,frames=[],fps=0,canSave=true;
const saved=()=>{let a=read('save');return a&&road[a.at]&&road[a.at].check&&a.sets?.length===6?a:null};
const sets=[loot,pads,switches,buds,foes,boxes];
function save(){
 if(player.won||state==='title'||state==='boot')return;
 canSave=write('save',{at:player.checkpoint,elapsed:player.elapsed,sets:sets.map(a=>a.map(e=>!!e.on))})
}
function quality(){return cfg.quality<0?autoQ:cfg.quality}
function resize(){
 let q=quality(),dpr=min(devicePixelRatio||1,[.74,1,1.35,2][q]);
 let w=innerWidth,h=innerHeight;
 let ratio=min(dpr*resolution,Math.sqrt([720000,1180000,2140000,4190000][q]/(w*h)));
 U.low.value=q===0?1:0;detailLevel(q);
 for(let p of lands)for(let container of [p.node,p.decor]){
   for(let o of container.children)if(o.userData.density){
    o.count=Math.ceil(o.userData.density*[.33,.68,1,1][q]);
    if(q===0)o.layers.disable(1);else if(o.geometry!==grass)o.layers.enable(1)
   }
 }
 bot.root.traverse(o=>{if(o.isMesh){if(q===0)o.layers.disable(1);else o.layers.enable(1)}});
 R.setSize(Math.round(w*ratio),Math.round(h*ratio),false);shadowSize([384,768,1280,2048][q]);
 camera.aspect=w/h;camera.updateProjectionMatrix();frames=[]
}
let adjusted=0;
function adapt(elapsed){
 if(elapsed<=0||document.hidden||cfg.quality>=0)return;
 if(elapsed>.21&&autoQ>0&&frames.filter(v=>v>.14).length>=4){autoQ=0;adjusted=t;resize();return}
 frames.push(elapsed);if(frames.length<27)return;
 fps=frames.length/frames.reduce((a,b)=>a+b,0);frames=[];
 if(cfg.quality>=0||t-adjusted<1.4)return;
 if(fps<26&&(autoQ>0||resolution>.66)){
   if(autoQ>0)autoQ--;else resolution=max(.64,resolution-.14);
   adjusted=t;resize()
 }else if(fps>55&&t-adjusted>10&&(resolution<1||autoQ<2)){
  if(resolution<1)resolution=min(1,resolution+.13);else autoQ++;
  adjusted=t;resize()
 }
}
let held={},pending={},stick={x:0,z:0},joystick=null,drag=null,mode=cfg.mobile?'touch':'key',padOld=[],padAxes=[0,0,0,0],gpIndex=0;
let yaw=0,pitch=.459,manual=0,follow=V(),radius=7,direction=0;
function clear(){
 held={};pending={};padAxes=[0,0,0,0];drag=null;joystick=null;stick.x=stick.z=0;
 $('stick').firstElementChild.style.transform='';document.querySelectorAll('.pressed').forEach(b=>b.classList.remove('pressed'))
}
function pause(){
 if(state==='intro'){skip();return}
 if(state!=='play')return;
 save();clear();state='pause';musicBox.stop();openSheet('paused')
}
function resume(){
 if(state!=='pause')return;
 state='play';sheet='';clear();musicBox.init();last=performance.now();ui()
}
function cancel(){
 if(['settings','guide','confirm'].includes(sheet)){
   if(state==='pause'){musicBox.stop();openSheet('paused')}else{sheet='';ui();musicBox.stop();$('new').focus({preventScroll:true})}
 }else if(state==='pause')resume();
 else if(state==='play'||state==='intro')pause();
 else if(state==='end')home()
}
function ui(){
 let start=state==='title',play=state==='play';
 $('title').hidden=!start;$('bar').hidden=!(start||play)||!!sheet;$('hud').hidden=!play;$('touch').hidden=!cfg.mobile;
 $('back').hidden=!start;$('counts').hidden=!play;$('freeze').hidden=!play;
 hasProgress=!!saved();$('resume').hidden=!hasProgress;$('overlay').hidden=!sheet;
 $('cinema').hidden=!['intro','outro'].includes(state);
 $('introText').textContent=state==='intro'?'Följ kristallerna till Energitemplet':'Molnöarna vaknar!';
 $('skip').hidden=state!=='intro';$('loader').hidden=state!=='boot';
 $('sound').querySelector('use').setAttribute('href',cfg.mute?'#quiet':'#speaker');
 $('sound').setAttribute('aria-label',cfg.mute?'Slå på ljud':'Stäng av ljud');
 $('full').hidden=!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
 $('brand').inert=!!sheet;$('dismiss').hidden=!['guide','settings','confirm'].includes(sheet);
}
function openSheet(id){
 sheet=id;
 document.querySelectorAll('.dialog').forEach(el=>el.hidden=el.id!==id);
 $('heading').textContent=({guide:'Kontroller',paused:'Paus',settings:'Inställningar',confirm:'Börja om?',finish:'Templet lyser!'})[id];
 $('close').hidden=id==='finish'||id==='paused';
 ui();document.querySelector('.sheet').scrollTop=0;
 document.querySelector('.sheet .dialog:not([hidden]) :is(button,input,select),.sheet #close:not([hidden])')?.focus({preventScroll:true})
}
function applyData(data){
 player=newPlayer();player.checkpoint=player.farthest=data?.at||0;player.elapsed=data?.elapsed||0;
 sets.forEach((g,j)=>g.forEach(e=>e.on=!!data?.sets?.[j]?.[e.id]));
 for(let b of bridges){
  b.opened=!!switches.find(e=>e.p===b.p)?.on;b.prog=b.opened?1:0
 }
 if(data)respawn(player);
}
function home(){
 save();state='title';sheet='';age=0;applyData(null);readyView();ui();clear();musicBox.stop();
}
function begin(data=null){
 if(!bot)return;
 clear();musicBox.init();applyData(data);viewZone=-1;sequence=0;
 state=data||cfg.steady?'play':'intro';sheet='';age=0;last=performance.now();
 readyView();ui();save();if(state==='play')announce()
}
function readyView(){
 clock=0;manual=0;yaw=0;pitch=.458;radius=7;follow.set(player.x,player.y+1,player.z);
 $('notice').style.opacity=0;$('area').style.opacity=0;areaEnd=noticeEnd=0;
}
function skip(){
 if(state!=='intro')return;
 state='play';age=0;clear();readyView();ui();announce()
}
function announce(){
 viewZone=road[player.loc].zone;$('area').textContent=names[viewZone];$('area').style.opacity=1;areaEnd=t+2.34
}
function notice(m,d=2.3){$('notice').textContent=m;$('notice').style.opacity=1;noticeEnd=t+d}
function total(g){return g.filter(e=>e.on).length}
function timeText(seconds){return Math.floor(seconds/60)+' min '+Math.floor(seconds%60)+' s'}
function complete(){
 state='end';$('result').textContent='Du väckte Energitemplet på '+timeText(player.elapsed)+' och hittade '+total(loot)+' av '+loot.length+' kristaller och '+total(buds)+' av 5 vänner.';
 try{localStorage.removeItem(key+'save')}catch{}
 openSheet('finish')
}
function emit(k,e){
 const s=player,spot=e?.p?pointOf(e):s,col=[0xffbd19,0xff6f32,0xffff63],aqua=[0x5cffff,0x33dffd,0xeaffff],many=cfg.reduce?.26:1;
 musicBox.play(k,e);
 switch(k){
 case 'coin':burst(spot,8*many,col,.72,1);break;
 case 'jump':case 'double':case 'bounce':burst(s,10*many,aqua,.81,.11);if(s.wet||k==='bounce')ripple(s);break;
 case 'land':case 'step':case 'splash':
  if(k==='splash'||s.wet){ripple(s);burst(s,12*many,aqua,.63,.03)}
  else if(!cfg.reduce)burst(s,k==='step'?2:7,s.ground?.has?.('sand')||s.ground?.zone>=3?[0xf8ba68,0xffe4ae]:[0xadf661,0xffe374],.35,.04);
  break;
 case 'box':case 'foe':burst(spot,22*many,col,1.25);if(k==='box')notice('Full energi!');break;
 case 'locked':notice('Landa på båda orange knapparna först.');break;
 case 'pad':burst(spot,19*many,aqua,1.13);notice(allowed(road[e.p.i].bridge)?'Båda knapparna lyser! Starta bron i mitten.':'En till! Hoppa till andra sidan.');break;
 case 'bud':burst(spot,27*many,col,1.21);notice(total(buds)===5?'Du hittade alla fem vännerna!':'En gömd vän!  '+total(buds)+' av 5');break;
 case 'save':if(e.zone!==viewZone)announce();break;
 case 'open':burst(spot,26*many,aqua,1.4);sequence=1;notice('Bron är öppen!',1.7);break;
 case 'fall':notice('Nytt försök!',1.37);break;
 case 'reset':readyView();if(road[s.loc].zone!==viewZone)announce();break;
 case 'ouch':burst(s,12*many,col,.8);break;
 case 'win':state='outro';age=0;clear();ui();burst(s,94*many,[...col,...aqua,0xff58a6],1.96,2);
  try{localStorage.removeItem(key+'save')}catch{}break
 }
 if(['save','coin','foe','box','bud','pad','open'].includes(k))save()
}
function hud(){
 const s=player,p=road[s.loc],q=road[min(s.loc+1,road.length-1)],f=s.ground;
 if(viewZone!==p.zone)announce();
 if(t>areaEnd)$('area').style.opacity=0;if(t>noticeEnd)$('notice').style.opacity=0;
 function set(id,str){let el=$(id);if(el.textContent!==str)el.textContent=str}
 set('score',total(loot)+'/'+loot.length);set('pals',total(buds)+'/5');
 [...$('life').children].forEach((el,i)=>el.style.opacity=i<s.energy?1:.22);
 let hop=mode==='touch'?'hoppknappen':mode==='pad'?'A':'mellanslag',spin=mode==='touch'?'virveln':mode==='pad'?'X':'F';
 let prompt='',task='Följ de gula kristallerna';
 let nextPoint=q;
 if(p.has('final'))task='Väck energikärnan';
 else if(p.bridge&&!p.bridge.opened){
  if(!allowed(p.bridge)){
   let left=pads.filter(e=>e.p.i===p.i&&!e.on);
   task='Tänd sidoknapparna  '+(2-left.length)+'/2';nextPoint=f?.side?p:left[0].p
  }else{task='Starta bron vid den gula ringen';nextPoint=p}
 }else if(p.bridge)task='Gå över bron';
 else if(p.has('bounce')||q.has('bounce'))task='Ta sats mitt på studsplattan';
 else if((p.has('foe')||q.has('foe'))&&foes.some(e=>!e.on&&(e.p===p||e.p===q)))task='Snurra med '+spin+' nära vakten';
 else if(boxes.some(e=>e.p===p&&!e.on))task='Öppna lådan med '+spin;
 else if(!p.i)task=mode==='touch'?'Styr med spaken och tryck på ↑':mode==='pad'?'Styr med vänster spak och hoppa med A':'Gå med WASD eller pilar. Hoppa med mellanslag.';
 else if(p.i<4||p.mover)task='Dubbelhoppa med '+hop+' två gånger';
 else if(p.has('secret')&&!buds.find(e=>e.p.i===p.i)?.on)task='En vän gömmer sig på en ö bredvid!';
 if(!canSave&&s.elapsed<5)task='Webbläsaren tillåter inte sparning';
 let switchHere=switches.find(e=>!e.on&&gapTo(s,pointOf(e))<2.66&&abs(e.p.y-s.y)<1.53);
 if(switchHere&&(!switchHere.p.bridge||allowed(switchHere.p.bridge)))prompt=(mode==='touch'?'':mode==='pad'?'B  ·  ':'E  ·  ')+(switchHere.type==='final'?'Tänd kärnan':'Starta bron');
 set('mission',task);set('actionHint',prompt);$('actionHint').hidden=!prompt;
 if(p.has('secret')&&!f?.side){let hidden=buds.find(e=>e.p.i===p.i&&!e.on);if(hidden)nextPoint=hidden.p}
 let a=wrap(atan2(nextPoint.x-s.x,s.z-nextPoint.z)+yaw);
 let off=abs(a)>(nextPoint.side?.62:1.16)&&gapTo(nextPoint,s)>2.6&&!prompt;
 $('direction').hidden=!off;
 if(off)$('direction').style.transform='translateX(-50%) rotate('+(a-PI/2)+'rad)'
}
function cameraInput(x,y){
 if(state!=='play')return;
 yaw-=x*cfg.sensitivity*.000051;pitch=clamp(pitch+y*cfg.sensitivity*.000039,.106,1.08);manual=3.36
}
function bind(){
 for(let [id,v] of Object.entries(cfg)){
  let el=$(id);if(!el)continue;
  const check=typeof v==='boolean';if(check)el.checked=v;else el.value=v;
  el.oninput=()=>{cfg[id]=check?el.checked:Number(el.value);if(id==='quality'){resolution=1;resize()}if(id==='music'||id==='sfx'){cfg.mute=false;musicBox.init();musicBox.levels();musicBox.play('menu')}if(id==='mobile')mode=cfg.mobile?'touch':'key';write('options',cfg);ui()}
 }
 $('new').onclick=()=>saved()?openSheet('confirm'):begin();$('restart').onclick=$('replay').onclick=()=>begin();
 $('resume').onclick=()=>begin(saved());$('freeze').onclick=pause;$('again').onclick=resume;$('close').onclick=$('dismiss').onclick=cancel;
 $('restore').onclick=()=>{respawn(player);readyView();resume()};
 $('skip').onclick=skip;
 $('sound').onclick=()=>{cfg.mute=!cfg.mute;musicBox.init();musicBox.levels();write('options',cfg);ui()};
 $('full').onclick=async()=>{let el=document.documentElement;try{
  if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)
 }catch{notice('Helskärm är inte tillgänglig här.')}};
 document.querySelectorAll('[data-ui]').forEach(b=>b.onclick=()=>b.dataset.ui==='title'?home():openSheet(b.dataset.ui));
 window.addEventListener('keydown',e=>{
  let k=e.code;if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(k==='Escape'){e.preventDefault();if(!e.repeat)cancel();return}
  if(sheet)return;
  if(state==='title'&&['Enter','Space'].includes(k)&&document.activeElement===document.body){e.preventDefault();if(!e.repeat)begin(saved());return}
  if(state==='intro'&&['Enter','Space'].includes(k)){e.preventDefault();if(!e.repeat)skip();return}
  if(state!=='play')return;
  if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();mode='key';held[k]=1;
  if(!e.repeat){if(k==='Space')pending.jump=true;if(k==='KeyF')pending.attack=true;if(k==='KeyE')pending.use=true}
 });
 window.addEventListener('keyup',e=>{delete held[e.code]});
 window.addEventListener('blur',()=>{clear();if(state==='play')pause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(state==='play')pause();musicBox.stop()}last=performance.now()});
 addEventListener('pagehide',event=>{save();musicBox.stop();if(!event.persisted){musicBox.close();R.dispose();R.forceContextLoss()}});
 addEventListener('resize',resize);
 canvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();pause()});
 canvas.addEventListener('webglcontextrestored',()=>{sunTarget?.dispose();sunTarget=null;resize()});
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onpointerdown=e=>{
  if(state!=='play')return;
  if(e.pointerType==='touch'){mode='touch';if(!cfg.mobile){cfg.mobile=true;$('touch').hidden=false;$('mobile').checked=true}}
  if(drag)return;
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,d:0,attack:e.pointerType==='mouse'&&e.button===0};
  canvas.setPointerCapture(e.pointerId)
 };
 canvas.onpointermove=e=>{if(drag?.id!==e.pointerId)return;let x=e.clientX-drag.x,y=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.d+=abs(x)+abs(y);cameraInput(x,y)};
 canvas.onpointerup=e=>{if(e.pointerId===drag?.id){if(drag.attack&&drag.d<7)pending.attack=true;drag=null}};
 canvas.onpointercancel=()=>drag=null;
 let pad=$('stick'),knob=pad.firstElementChild;
 pad.onpointerdown=e=>{mode='touch';joystick=e.pointerId;pad.setPointerCapture(joystick);pad.onpointermove(e)};
 pad.onpointermove=e=>{
   if(joystick!==e.pointerId)return;
   let b=pad.getBoundingClientRect(),r=b.width*.338,x=e.clientX-b.x-b.width/2,z=e.clientY-b.y-b.height/2,d=max(r,hypot(x,z));stick={x:x/d,z:z/d};
   knob.style.transform='translate('+stick.x*r+'px,'+stick.z*r+'px)'
 };
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===joystick){joystick=null;stick.x=stick.z=0;knob.style.transform=''}};
 for(let [id,k] of [['jumpBtn','jump'],['spinBtn','attack'],['useBtn','use']]){
  const el=$(id);el.onpointerdown=e=>{mode='touch';pending[k]=true;el.setPointerCapture(e.pointerId);el.classList.add('pressed')};
  el.onpointercancel=el.onlostpointercapture=el.onpointerup=()=>el.classList.remove('pressed')
 }
 $('actionHint').onclick=()=>pending.use=true;
 for(let k of ['gesturestart','gestureend','gesturechange'])document.addEventListener(k,e=>e.preventDefault(),{passive:false});
}
function controller(dt){
 let gp;try{gp=Array.from(navigator.getGamepads?.()||[]).find(x=>x?.connected)}catch{}
 if(!gp){padAxes.fill(0);padOld=[];return}
 const btn=gp.buttons.map(b=>b.pressed),down=i=>btn[i]&&!padOld[i];
 let axes=[0,1,2,3].map(i=>{let v=gp.axes[i]||0;return Math.sign(v)*max(0,(abs(v)-.16)/.84)});
 if(axes.some(v=>v)||btn.some(Boolean))mode='pad';
 if(state==='play'){
  padAxes=axes;
  if(axes[2]||axes[3])cameraInput(axes[2]*dt*574,axes[3]*dt*395);
  if(down(0))pending.jump=true;if(down(1)||down(3))pending.use=true;if(down(2))pending.attack=true;
  if(down(9))pause()
 }else if(state==='intro'){if(down(0)||down(9))skip()}
 else if(sheet||state==='title'){
  const buttons=[...(sheet?$('overlay'):$('title')).querySelectorAll('button,select,input,a')].filter(o=>o.offsetWidth);
  let i=buttons.indexOf(document.activeElement);
  if(down(12)||down(13)){i=(i<0?0:(i+(down(12)?-1:1)+buttons.length)%buttons.length);buttons[i]?.focus()}
  if(down(14)||down(15)){
   let v=buttons[i];if(v?.type==='range'){v.value=+v.value+(down(14)?-5:5);v.oninput()}else if(v?.tagName==='SELECT'){v.selectedIndex=clamp(v.selectedIndex+(down(14)?-1:1),0,v.length-1);v.oninput()}
  }
  if(down(9)&&state==='pause')resume();else if(down(1)&&sheet)cancel();else if(down(0)) (buttons[max(0,i)]||$('new')).click()
 }
 padOld=btn
}
function controls(){
 let x=+(held.KeyD||held.ArrowRight||0)-(held.KeyA||held.ArrowLeft||0)+stick.x+padAxes[0];
 let z=+(held.KeyS||held.ArrowDown||0)-(held.KeyW||held.ArrowUp||0)+stick.z+padAxes[1];
 let d=max(1,hypot(x,z)),a={...pending,x:(x*cos(yaw)+z*sin(yaw))/d,z:(z*cos(yaw)-x*sin(yaw))/d};pending={};return a
}
function homeView(time){
 let small=camera.aspect<=1,still=cfg.steady?0:sin(time*.36);
 camera.fov=small?55:46;
 if(small){
  camera.position.set(.66+still*.15,1.53,4.96);camera.lookAt(0,.965,0);
  camera.updateProjectionMatrix();camera.projectionMatrix.elements[9]=hasProgress?-.5:-.437
 }else{
  let a=clamp((camera.aspect-1)/.8);
  camera.position.set(.83+still*.129,1.27+.044*still,3.98-a*.43);
  camera.lookAt(-.98-a*.22,.952,0);camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[8]=.39/camera.aspect-.227
 }
}
function view(dt){
 const s=player,p=road[s.loc],now=s.ground||p;
 U.cut.value=state==='play'?1:0;
 let m=state==='title',opening=state==='intro',winning=state==='outro'||state==='end',small=camera.aspect<1;
 U.time.value=t;U.hero.value.set(s.x,s.y,s.z);U.focus.value.copy(U.hero.value);U.cave.value=caveMix(s.z);U.lit.value=winning?ease(clamp(age*.63))*.83:0;
 if(m)homeView(t);
 else{
   let q=road[min(s.loc+1,road.length-1)];
   manual=max(0,manual-dt);sequence=max(0,sequence-dt*.72);
   let puzzle=p.has('pair')&&!allowed(p.bridge),branch=puzzle||p.has('secret')&&!buds.find(e=>e.p.i===p.i)?.on;
   let walking=hypot(s.vx,s.vz)>.18,launch=p.has('bounce')||q.has('bounce');
   if(!manual&&!drag&&!cfg.steady&&!now.side){
     let target=.76*atan2(p.x-q.x,p.z-q.z);
     yaw=turn(yaw,target,walking?1.08:.62,dt);
     pitch=damp(pitch,branch?.663:launch?.381:.449,2.4,dt)
   }
   let anchor=now.y??s.y,base=anchor+clamp(s.y-anchor,-.84,6)*.52;
   let dx=sin(yaw),dz=cos(yaw),lift=cfg.impact&&!cfg.steady?.064*sin(PI*s.land/.2):0;
   let dist=small?8.23:7.01;if(branch&&!manual&&!cfg.steady)dist=small?9.3:11.5;
   follow.x=damp(follow.x,s.x,14,dt);follow.z=damp(follow.z,s.z,14,dt);
   follow.y=damp(follow.y,base+1.01-lift,9,dt);
   let target=follow.clone();target.x-=dx*1.39;target.z-=dz*1.39;
   let ray=V(dx*cos(pitch),sin(pitch),dz*cos(pitch));
   let wanted=dist;
   for(let o of solids){
    if(o.gone||o.h<1.6||abs(o.z-follow.z)>10)continue;
    let a=(o.x-follow.x)*dx+(o.z-follow.z)*dz,side=abs((o.x-follow.x)*dz-(o.z-follow.z)*dx);
    if(a>.12&&a<dist&&side<o.r+.62&&follow.y+a*Math.tan(pitch)<o.y+o.h+.23)
     wanted=min(wanted,max(2.07,(a-o.r-.42)/cos(pitch)))
   }
   for(let i=1.5;i<wanted;i+=.42){
     let probe=follow.clone().addScaledVector(ray,i);
     if(support(probe,probe.y+2)?.y>probe.y-.35){wanted=max(1.86,i-.41);break}
   }
   radius=damp(radius,wanted,wanted<radius?26:5,dt);
   camera.position.copy(follow).addScaledVector(ray,radius);
   if(radius<3.51)target.lerp(follow,clamp(1.49-radius*.39));
   if(!cfg.steady)camera.position.y+=sin(PI*sequence)*.62;
   camera.fov=small?67:56.2;
   if(opening){
    let u=ease(clamp(age/4.15)),a=(1-u);
    camera.position.lerp(V(-12+u*6,13-5*u,17+u*2),a);
    target.lerp(V(1,2,-23),a);camera.fov+=a*6
   }else if(winning){
    let u=cfg.steady?0:ease(clamp(age/5)),a=u*2.35;
    camera.position.set(s.x+1.67*sin(a*2.4),s.y+1.68+u*7.7,s.z+5.33+u*11);
    target.set(s.x,s.y+1.2+u*2.66,s.z-u*2.68)
   }
   camera.lookAt(target);camera.updateProjectionMatrix()
 }
 U.focus.value.z-=m?0:2;
 let v=clamp(hypot(s.vx,s.vz)/5.84),happy=winning?1:s.joy;
 bot.root.position.set(s.x,s.y,s.z);bot.root.visible=s.fall<=0;
 bot.root.rotation.y=m?-.215+.096*sin(t*.71):winning?atan2(camera.position.x-s.x,camera.position.z-s.z):s.dir;
 let near=loot.find(e=>!e.on&&gapTo(s,pointOf(e))<3.7);
 pose(bot,t,{speed:v,phase:s.phase,vy:s.vy,hop:s.ground?0:1,land:s.land/.2,spin:s.spin>0?ease(1-s.spin/.4):0,
  hurt:clamp((s.inv-1.6)*2.5),hang:s.hang?1:0,interact:s.action*1.61,bank:clamp(wrap(s.dir-direction)*3,-1,1)*v,
  water:s.wet?v:0,win:happy,menu:m?1:0,edge:s.ground?.len&&v<.29?1:0,brake:max(0,losing-v),
  look:m?.134+.156*sin(t*.763):near?clamp(wrap(atan2(near.p.x+near.x-s.x,near.p.z+near.z-s.z)-s.dir),-.31,.31):0},dt);
 losing=damp(losing,v,5,dt);direction=turn(direction,s.dir,8,dt);
 showWorld(t,s,quality(),m);fxFrame(t,dt,s,quality(),m);
 renderWorld()
}
function frame(ms){
 requestAnimationFrame(frame);
 let raw=max(0,(ms-last)/1000),dt=min(state==='play'?.09:.21,raw);last=ms;
 controller(dt);if(document.hidden||state==='pause'||state==='end')return;
 if(state==='boot')return;
 age+=dt;t+=dt;adapt(raw);
 if(state==='intro'&&age>4.2)skip();
 if(state==='play'){
  clock+=dt;
  while(clock>=fineStep&&state==='play'){moveLand(player.elapsed+fineStep);solve(player,controls(),fineStep,emit);clock-=fineStep}
  hud()
 }else if(state==='outro'){
  if(!cfg.reduce&&age<4.2&&Math.floor(age*6)>Math.floor((age-dt)*6))burst(player,14,[0x40ffff,0xffcb12,0xff6464],2.08,3.9);
  if(age>5.43)complete()
 }
 if(state!=='title'||sheet==='settings')musicBox.update(road[player.loc].zone,t);
 view(dt)
}
async function boot(){
 try{
  [bot]=await Promise.all([makeNova(),loadSky()]);
  buildWorld();effects();bind();resize();home();view(.51);
  window.ready=true;last=performance.now();requestAnimationFrame(frame)
 }catch(e){console.error(e);$('loader').hidden=false;$('load').textContent='Kunde inte läsa in NOVA. Uppdatera webbläsaren och försök igen.'}
}
boot()
