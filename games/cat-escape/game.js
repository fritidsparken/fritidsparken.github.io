import {levels,powers} from './chapters.js?v=2'
import * as T from './three.js'
import {garden,checks as firstChecks,platforms} from './world.js?v=2'
import {animal} from './animals.js?v=3'
const $=id=>document.getElementById(id),{min,max,abs,sin,cos,hypot,PI}=Math,clamp=(x,a,b)=>max(a,min(x,b))
const key='fp-cat-escape-01', read=(s,d)=>{try{return JSON.parse(localStorage.getItem(key+s))??d}catch{return d}},write=(s,data)=>{try{localStorage.setItem(key+s,JSON.stringify(data))}catch{}}
let config=read('options',{sound:true,calm:false,guide:true,quality:'Auto'}),save=read('',null),mobile=matchMedia('(pointer:coarse)').matches||'ontouchstart'in window
let level=1,checks=firstChecks,record=read('scores',{}),effect='',effectTime=0,slowTime=0,chapter=null
let hemi,fill,failed=0,autoJump=0,shove=false,assist=false,halo,hitDelay=0
const intro=$('intro'),hud=$('hud'),ov=$('overlay'),panel=$('panel')
const art=$('art')
function portrait(){
 if(!art.naturalWidth)return
 const crop=art.naturalWidth<art.naturalHeight?[218,45,530]:[865,33,472]
 $('portrait').getContext('2d').drawImage(art,...crop,crop[2],0,0,120,120)
}
art.addEventListener('load',portrait)
if(art.complete)portrait()
const objectives=['Följ den gyllene tassen','Hitta ut ur labyrinten','Flytta lådan till plattan','Ta dig till trädkojan','Nå kattluckan']
const abilities=['','Superhopp','Superstyrka','Dubbelhopp','Blixtfart'],icons=['♪','↟','✊','⏫︎','ϟ'],texts=['','Hoppa över muren vid labyrinten.','Gå fram till lådan och skjut den mot plattan.','Tryck på hopp igen i luften.','Använd blixtfart för att springa ifrån Morris.']
let mode='menu',audio,scene,camera,renderer,world,cat,mouse,pSun,shadow,ratShadow,routeDots=[],cp=0,count=0,rare=0,clock=0,levelTime=0,catches=0,opened=false,keys={},yaw=0,pitch=.38,inv=0,fast=0,energy=1,buffer=0,grace=0,meow=0,infoEnd=0,lastText='',stuck=0,peak=0,mousePath=[],pathTimer=0,used=0,rolling=0,lastStep=0
let player={},rat={},moveX=0,moveZ=0,frame=0,last=0,first=true,checkpointTime=0
function chapterList(){
 modal('CAT ESCAPE  •  '+Object.keys(record).length+' av 18 avklarade','Välj värld','<div id="levels"></div>',[['Tillbaka',menu]])
 const grid=$('levels')
 levels.forEach((v,i)=>{if(!i)return
 let b=document.createElement('button'),stars=record[i]?.stars||0,slot=read('slot'+i,null)
 b.innerHTML='<small>'+String(i).padStart(2,'0')+'  ·  '+v[1]+'</small><strong>'+v[0]+'</strong><span>'+(stars?'★'.repeat(stars)+'  ':'')+(slot?.cp?slot.cp+'/4 tassar':v[2])+'</span>'
 b.onclick=()=>slot?.cp?modal('Värld '+i,v[0],'<p>Du har hittat '+slot.cp+' av 4 tassar.</p>',[['Fortsätt',()=>start(true,i)],['Börja om',()=>start(false,i)],['Välj värld',chapterList]]):start(false,i)
 grid.append(b)
 })
}
function active(){return chapter?.parts[cp]}
function objective(){
 let a=active(),k=a.items.filter(u=>u.done).length
 return a.items.length?(k===a.items.length?(cp===4?'Nå utgången':'Följ den gyllene tassen'):a.title+' · '+k+'/'+a.items.length):a.title
}
function power(){return cp&&level>1?levels[level][6].split(' ')[cp-1]:''}
function menu(){
 mode='menu';ov.hidden=hud.hidden=true;intro.hidden=false;clear()
 $('resume').textContent=save?'Spela vidare  ·  '+levels[save.level||1][0]+'  ·  '+save.cp+'/4 tassar':''
}
function clear(){keys={};moveX=moveZ=buffer=0;$('stick').firstChild.style.transform=''}
function modal(label,title,body,buttons){
 clear();ov.hidden=false;panel.innerHTML='<small>'+label+'</small><h2>'+title+'</h2>'+body
 buttons.forEach(([text,fn],i)=>{let b=document.createElement('button');b.textContent=text;b.onclick=fn;if(!i)b.className='primary';panel.append(b)});panel.scrollTop=0
}
function opts(back){
 const again=()=>{write('options',config);resize();opts(back)}
 modal('Cat Escape','Inställningar','<p>Lugnt läge ger dig mer tid och låter Morris följa efter utan att fånga dig.</p>',[
 ['Ljud  ·  '+(config.sound?'På':'Av'),()=>{config.sound=!config.sound;again();tone(640)}],
 ['Jakt  ·  '+(config.calm?'Lugnt':'Normal'),()=>{config.calm=!config.calm;again()}],
 ['Visa vägen  ·  '+(config.guide?'På':'Av'),()=>{config.guide=!config.guide;again()}],
 ['Grafik  ·  '+config.quality,()=>{config.quality=({Auto:'Hög','Hög':'Låg','Låg':'Auto'})[config.quality];again()}],['Tillbaka',back]])
}
function resume(){clear();mode='play';ov.hidden=intro.hidden=true;hud.hidden=false;last=performance.now();audio?.resume().catch(()=>{})}
function pause(){
 if(mode==='menu'||mode==='end')return
 mode='pause';modal('Värld '+level+'   •   '+cp+'/4 tassar','Paus',help(),[['Fortsätt',resume],['Visa karta',map],['Till senaste tassen',()=>{respawn();resume()}],['Inställningar',()=>opts(pause)],['Huvudmeny',menu]])
}
function help(){return '<p>'+(mobile?'Styr till vänster och dra på bilden för att se dig omkring. Tryck på Hoppa och håll Spring för högre fart.':'Gå med WASD eller piltangenterna. Dra för att se dig omkring. Hoppa med mellanslag, spring med Shift, jama med F och använd kraften med Q. M öppnar kartan och R tar dig till senaste tassen.')+'</p>'}
$('world').onclick=chapterList
$('play').onclick=()=>start(!!save);$('settings').onclick=()=>opts(menu);$('pause').onclick=pause;$('mapbtn').onclick=map
function tone(f,d=.14,vol=.035,end=f,type='sine',delay=0){
 if(!config.sound||!audio)return
 let now=audio.currentTime+delay,osc=audio.createOscillator(),gain=audio.createGain()
 osc.type=type;osc.frequency.setValueAtTime(f,now);osc.frequency.exponentialRampToValueAtTime(end,now+d)
 gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(vol,now+.017);gain.gain.exponentialRampToValueAtTime(.0001,now+d)
 osc.connect(gain);gain.connect(globalThis.FPGameAudio?.output(audio) || audio.destination);osc.start(now);osc.stop(now+d+.01)
}
function jingle(){[523,659,784,1047].forEach((f,i)=>tone(f,.38,.06,f,'sine',i*.102))}
function resize(){
 if(!renderer)return
 let scale=config.quality==='Hög'?1.5:config.quality==='Låg'?.68:mobile?.95:1.13
 renderer.setPixelRatio(min(scale,devicePixelRatio,Math.sqrt(2350000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
window.addEventListener('resize',resize)
function init(){
 scene=new T.Scene();scene.fog=new T.FogExp2(0xffe9c2,.033)
 renderer??=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 $('stage').append(renderer.domElement);camera=new T.PerspectiveCamera(57,1,.046,76);resize()
 hemi=new T.HemisphereLight(0xe7f2ff,0xd7bba4,1.17);scene.add(hemi)
 fill=new T.DirectionalLight(0xfff1d7,1.35);fill.position.set(-7,8,5);scene.add(fill);pSun=new T.DirectionalLight(0xffdf9f,3.18);scene.add(pSun,pSun.target);pSun.castShadow=true
 Object.assign(pSun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:1,far:87})
 pSun.shadow.mapSize.setScalar(mobile?1024:2048);pSun.shadow.bias=-.0002;pSun.shadow.normalBias=.018
 world=garden(scene,level);chapter=world.chapter
 cat=animal();mouse=animal(true);world.root.add(cat.root,mouse.root)
 for(let a of [cat.root,mouse.root,world.door,world.crate,...world.hazards,...world.swings,...world.fish.map(f=>f.g)])a.traverse(o=>o.castShadow=false)
 let bitmap=document.createElement('canvas');bitmap.width=bitmap.height=64
 let ctx=bitmap.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,32)
 g.addColorStop(0,'#1c0903de');g.addColorStop(1,'#29150800');ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
 shadow=new T.Mesh(new T.PlaneGeometry(1.16,1.78),new T.MeshBasicMaterial({map:new T.CanvasTexture(bitmap),transparent:true,depthWrite:false}));shadow.rotation.x=-PI/2;ratShadow=shadow.clone();ratShadow.scale.setScalar(.61)
 world.root.add(shadow,ratShadow)
 halo=new T.Mesh(new T.RingGeometry(.54,.6,48),new T.MeshBasicMaterial({transparent:true,opacity:.91,side:T.DoubleSide,depthWrite:false}))
 halo.rotation.x=-PI/2;world.root.add(halo)
 for(let i=0;i<16;i++){let x=new T.Mesh(new T.RingGeometry(.055,.105,12),new T.MeshBasicMaterial({color:0x5dfff1,side:T.DoubleSide}));x.rotation.x=PI/2;world.root.add(x);routeDots.push(x)}
 if(first){first=false;requestAnimationFrame(loop)}
}
function destroyWorld(){
 if(!scene)return
 let seen=new Set()
 function dispose(obj){if(obj&&!seen.has(obj)){seen.add(obj);obj.dispose?.()}}
 scene.traverse(o=>{dispose(o.geometry);if(o.material){dispose(o.material.map);dispose(o.material.normalMap);dispose(o.material)}if(o.isInstancedMesh)dispose(o);if(o.shadow)dispose(o.shadow)})
 dispose(scene.background);renderer?.renderLists.dispose();routeDots=[];world=scene=null;frame=0
}
function start(load,target=load?save?.level||1:level){
 if(mode==='load')return
 mode='load';try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{})}catch{}
 modal('Värld '+target+'  •  '+levels[target][1],levels[target][0],'<p>'+levels[target][3]+'</p>',[])
 setTimeout(()=>{
 try{
 if(renderer&&level!==target)destroyWorld()
 level=target;checks=level===1?firstChecks:[23,46,69,92,115].map(z=>[0,0,z])
 if(!world)init()
 }catch(e){console.error(e);modal('WebGL 2','Kunde inte starta 3D','<p>Öppna filen i en webbläsare med hårdvaruacceleration.</p>',[['Tillbaka',menu]]);return}
 let s=load?(read('slot'+level,null)||(save?.level||1)===level&&save):null
 cp=s?.cp||0;count=s?.count||0;rare=s?.rare||0;levelTime=s?.time||0;catches=s?.catches||0;opened=cp>=3
 world.fish.forEach(({g},i)=>g.visible=!s?.found?.includes(i))
 failed=0;lastStep=meow=0;respawn();resume();saveNow()
 if(chapter)banner('Värld '+level+'   •   '+levels[level][1],levels[level][0],cp?powers[power()][1]:levels[level][3],2.65)
 else 
 if(!cp){banner('Värld 1   •   Den bortglömda trädgården','Hitta hem!',mobile?'Använd spaken och hoppa över lådorna.':'Gå med WASD eller pilarna. Hoppa med mellanslag.',3.5)}
 else banner('Fortsätt   •   '+cp+'/4',abilities[cp],texts[cp])
 jingle()
 },50)
}
function respawn(){
 let [x,y,z]=cp?checks[cp-1]:[0,0,0]
 player={x,y,z,vy:0,angle:0,ground:true,jumps:0,speed:0}
 rat={x:-.64,z:Math.max(-3.8,z-5),angle:0}
 inv=4;energy=1;fast=0;yaw=0;pitch=.38;buffer=0;stuck=0;peak=z;infoEnd=0;grace=.13;checkpointTime=clock
 opened=cp>=3;world.block.z=world.crate.position.z=opened?55:50;world.block.h=opened?0:1.35;world.crate.position.y=opened?-1.35:0;world.door.position.y=opened?4:0;world.gate.off=opened
 effect='';effectTime=slowTime=autoJump=0;shove=false;assist=false;hitDelay=1;meow=0
 if(chapter){for(let a of chapter.parts)for(let it of a.items){it.done=a.index<cp;it.g.visible=!it.done}
 if(passive(kind()))effect=kind()
 }
 mousePath=[];pathTimer=0;setCheckpoint();regrid()
 if(blocked(rat.x,rat.z,.32)){
  let pts=path(x,z,x,rat.z),spot=pts[Math.min(9,pts.length-1)]
  if(spot)[rat.x,rat.z]=spot
 }
}
function saveNow(){save={level,cp,count,rare,time:levelTime,catches,found:world.fish.flatMap(({g},i)=>g.visible?[]:[i])};write('',save);write('slot'+level,save)}
function setCheckpoint(){
 world.marker.position.set(...checks[cp]);$('score').textContent=count
 if(chapter){
 $('mission').textContent=objective()
 let label=power()
 $('power').innerHTML=label?powers[label][0]+'<small>'+label+'</small>':'♪<small>Jama</small>'
 return
 }
 $('mission').textContent=opened&&cp===2?'Gå genom grinden':objectives[cp]
 $('power').innerHTML=icons[cp]+'<small>'+(abilities[cp]||'Jama')+'</small>'
}
function banner(tag,title,body,d=2.5){$('tag').textContent=tag;$('message').textContent=title;$('sub').textContent=body;infoEnd=clock+d}
function finish(){
 mode='end';hud.hidden=true;clear()
 let stars=1+(rare===3?1:0)+(rare===3&&levelTime<=300&&!catches&&!config.calm?1:0)
 record[level]={stars:max(stars,record[level]?.stars||0),time:min(levelTime,record[level]?.time||Infinity)}
 write('scores',record);write('slot'+level,null)
 save=level===18?null:read('slot'+(level+1),null)||{level:level+1,cp:0};write('',save)
 jingle()
 modal('Värld '+level+'   •   '+levels[level][0],level===18?'Hemma tillsammans!':level===1?'Du hittade kattluckan!':'Du klarade banan!','<div class="stars">'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'</div><p>'+count+' fiskar  ·  '+rare+'/3 gyllene  ·  '+time(levelTime)+'<br>Fångad '+catches+' gånger  ·  Bästa tid '+time(record[level].time)+'</p><p>'+levels[level][4]+'</p>',[...(level<18?[['Nästa värld · '+levels[level+1][0],()=>start(true,level+1)]]:[]),['Spela igen',()=>start(false)],['Välj värld',chapterList],['Huvudmeny',menu]])
}
const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
function kind(){
 return chapter?(cp?powers[power()][2]:''):['','jump','push','double','dash'][cp]
}
function passive(k){return ['jump','spring','double','balance','grip'].includes(k)}
function action(){
 if(mode!=='play')return
 const k=kind(),p=player
 if(!k||k==='friend'){sing();return}
 if(k==='push'){
  if(opened){banner('Grinden är öppen','Fortsätt till tassen','',1);return}
  if(abs(p.x)>=.95||p.z<world.block.z-2.8||p.z>world.block.z-.85||p.y>.31){
   banner('Superstyrka','Ställ dig bakom lådan','Tryck på kraften nära lådan.',1.4);return
  }
  shove=true;tone(170,.35,.06,420);return
 }
 if(['jump','spring','double'].includes(k)){
  autoJump=k==='double'&&(p.ground||grace>0) ? .36 : 0
  buffer=.17;return
 }
 if(passive(k)){
  effect=k;effectTime=2.5;slowTime=0;tone(430,.22,.04,930);return
 }
 if(effectTime>0&&effect===k)return
 if(energy<.29){banner('Vila lite','Laddar kraften','Släpp Spring så fylls mätaren.',1);return}
 energy-=.29;effect=k;effectTime=k==='dash'?2.2:5.1;pathTimer=0
 if(k==='dash'){fast=effectTime;slowTime=0}
 if(k==='glide'&&p.ground)buffer=.17
 if(k==='fly'){p.ground=false;p.vy=6.7;grace=0}
 if(k==='shield')slowTime=0
 tone(420,.32,.053,1120)
}
function sing(){if(clock<meow)return;meow=clock+.6;tone(490,.13,.06,770,'triangle');tone(770,.36,.065,398,'triangle',.11)}
addEventListener('keydown',e=>{
 if(e.repeat)return
 if(e.code==='Escape'){if(mode==='menu'||mode==='end')menu();else if(mode==='play')pause();else if(mode==='pause'||mode==='map')resume();return}
 if(e.code==='KeyM'&&mode==='map'){resume();return}
 if(mode!=='play')return
 keys[e.code]=1
 if(e.code==='Space'){e.preventDefault();buffer=.16}
 if(e.code==='KeyM')map()
 if(e.code==='KeyQ')action()
 if(e.code==='KeyF')sing()
 if(e.code==='KeyE')action()
 if(e.code==='KeyR')respawn()
})
addEventListener('keyup',e=>keys[e.code]=0)
addEventListener('blur',()=>{if(mode==='play')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pause()})
if(mobile)hud.classList.add('mobile')
let drag,stick
$('stage').onpointerdown=e=>{if(mode!=='play')return;drag=[e.pointerId,e.clientX,e.clientY];e.target.setPointerCapture(e.pointerId)}
$('stage').onpointermove=e=>{if(e.pointerId!==drag?.[0])return;yaw-=(e.clientX-drag[1])*.006;pitch=clamp(pitch+(e.clientY-drag[2])*.005,.07,1.1);drag=[e.pointerId,e.clientX,e.clientY]}
$('stage').onlostpointercapture=()=>drag=null
$('stick').onpointerdown=e=>{stick=e.pointerId;$('stick').setPointerCapture(stick);joystick(e)}
function joystick(e){if(e.pointerId!==stick)return;let b=$('stick').getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2,k=max(37,hypot(x,y));moveX=x/k;moveZ=-y/k;$('stick').firstChild.style.transform='translate('+moveX*33+'px,'+(-moveZ*33)+'px)'}
$('stick').onpointermove=joystick;$('stick').onlostpointercapture=()=>{stick=null;moveX=moveZ=0;$('stick').firstChild.style.transform=''}
$('power').onclick=action;$('jump').onpointerdown=e=>{e.preventDefault();buffer=.16};$('use').onclick=()=>action()
$('dash').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);keys.ShiftLeft=1};$('dash').onlostpointercapture=()=>keys.ShiftLeft=0
function inside(w,x,z,r=.29){return !w.off&&abs(x-w.x)<w.w/2+r&&abs(z-w.z)<w.d/2+r}
function collide(x,z,y){return world.walls.some(w=>inside(w,x,z)&&y<w.h-.025&&y+.86>w.base+.03)}
function floor(x,z,y){let v=0;for(let w of world.walls)if(w.h<=y+.04&&w.h>v&&inside(w,x,z,.245))v=w.h;return v}
const W=43,H=249,N=W*H,grid=new Uint8Array(N),prev=new Int32Array(N),q=new Int32Array(N)
const cell=(x,z)=>clamp(Math.round(x*2)+21,0,W-1)+clamp(Math.round(z*2)+8,0,H-1)*W
const xy=i=>[(i%W-21)/2,(Math.floor(i/W)-8)/2]
function regrid(){
 for(let i=0;i<N;i++){let [x,z]=xy(i);grid[i]=world.walls.some(w=>w.base<.5&&w.h>1.45&&inside(w,x,z,.32))?1:0}
}
function path(x,z,tx,tz){
 const A=cell(x,z),B=cell(tx,tz);let end=A,dist=Infinity;prev.fill(-1);prev[A]=A;q[0]=A
 for(let a=0,b=1;a<b;a++){
 let i=q[a],d=(i%W-B%W)**2+(Math.floor(i/W)-Math.floor(B/W))**2
 if(d<dist){dist=d;end=i}if(!d)break
 for(let j of [i+W,i+1,i-1,i-W]){if(j>=0&&j<N&&prev[j]<0&&!grid[j]&&abs(j%W-i%W)<=1){q[b++]=j;prev[j]=i}}
 }
 let pts=[];for(let i=end;i!==A;i=prev[i])pts.push(xy(i));return pts.reverse()
}
function goal(){let {x,z,y}=player
 if(chapter){
 let a=active(),it=a.items.find(e=>!e.done)
 if(it)return [it.x,it.z]
 let next=a.route.find(pt=>pt[1]>z+.48)
 if(next)return next
 return [0,a.end]
 }
 if(cp===2&&!opened)return [0,world.block.z-1]
 if(cp===3){let next=platforms.find(p=>p[1]>y+.1&&z<p[2]+1.6);if(next)return [next[0],next[2]]}
 return [checks[cp][0],checks[cp][2]]
}
function map(){
 mode='map';modal(levels[level][0],'Karta','<canvas id="fullmap" width="370" height="760"></canvas><p>Turkos pil visar dig. Följ prickarna till målet.<br>Rött är Morris och guld är nästa tass.</p>',[['Fortsätt',resume]])
 radar($('fullmap'),true)
}
function radar(canvas,full=false){
 let ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,p=player,scale=full?14:12
 let center=full?clamp(p.z+10,22,93):p.z
 ctx.fillStyle='#193826';ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2)
 if(!full)ctx.rotate(-yaw)
 ctx.scale(scale,-scale);ctx.translate(full?0:-p.x,-center)
 ctx.fillStyle='#bfad80';ctx.fillRect(-11,-4,22,121)
 for(let a of world.walls){if(a.off)continue;ctx.fillStyle=a.kind==='platform'?'#9c652e':a.kind==='crate'?'#ad5525':a.h<2?'#846947':'#234329';ctx.fillRect(a.x-a.w/2,a.z-a.d/2,a.w,a.d)}
 function dot(x,z,r,c){ctx.beginPath();ctx.arc(x,z,r,0,7);ctx.fillStyle=c;ctx.fill()}
 if(chapter){for(let a of chapter.parts){
 if(a.pads.length){ctx.fillStyle='#17576a';ctx.fillRect(-11,a.start+2.5,22,18)
 for(let pad of a.pads){ctx.fillStyle='#cbab71';ctx.fillRect(pad.x-pad.w/2,pad.z-pad.d/2,pad.w,pad.d)}}
 for(let it of a.items)if(a===active()&&!it.done)dot(it.x,it.z,.53,'#0affd1')
 }}
 if(full){for(let f of world.fish)if(f.rare&&f.g.visible)dot(f.x,f.z,.4,'#fff686')}
 for(const h of chapter?.haz||[])if(h.target===active())dot(h.g.position.x,h.z,.34,'#ff8047')
 for(const b of world.hazards)dot(b.position.x,b.position.z,.34,'#ff8047')
 let [gx,gz]=goal()
 if(config.guide||full||effect==='sense'||effect==='vision')path(p.x,p.z,gx,gz).forEach(([x,z],i)=>{if(i%2===0)dot(x,z,.155,'#eafff6')})
 dot(gx,gz,.96,'#684021');dot(gx,gz,.72,'#ffcc2d')
 for(let a of [-.77,-.27,.27,.77])dot(gx+a,gz+1-abs(a)*.5,.216,'#ffe04d')
 if(hypot(p.x-rat.x,p.z-rat.z)<12)dot(rat.x,rat.z,.87,'#e2392c')
 ctx.translate(p.x,p.z);ctx.rotate(-p.angle);ctx.beginPath();ctx.moveTo(0,1.4);ctx.lineTo(-.97,-1);ctx.lineTo(0,-.55);ctx.lineTo(.97,-1);ctx.closePath();ctx.fillStyle='#1af9ee';ctx.fill();ctx.lineWidth=.13;ctx.strokeStyle='#03453e';ctx.stroke();ctx.restore()
}
function chapterEvents(a,p,m,dt){
 let start=a.start
 if(level===18&&cp===3){m.z=start+11;m.x=-2;m.angle=PI}
 if(level===18&&cp===4){m.z=p.z-1;m.x=p.x+.85;m.angle=p.angle}
 for(let it of a.items)if(!it.done&&hypot(it.x-p.x,it.z-p.z)<(effect==='pulse'?6:effect==='magnet'?4:1.24)){
 if(a.type==='together'&&meow<=clock)continue
 it.done=true;it.g.visible=false;m.wait=1.35;inv=max(inv,2);tone(608,.32,.065,1300)
 $('mission').textContent=objective()
 if(a.items.every(o=>o.done)){
 let story=a.type==='rescue'?'Morris räckte dig namnbrickan!':a.type==='together'?'Morris har öppnat luckan!':'Alla hittade!'
 banner('Bra jobbat!',story,cp===4?'Nå utgången.':'Följ den gyllene tassen.',1.8);inv=3
 }
 }
 if(a.pads.length){
 let pad=a.pads.find(q=>inside(q,p.x,p.z,effect==='balance'?.63:.26))
 if(p.z>start+2.53&&p.z<a.end-2.53&&p.y<.06&&effect!=='water'&&!pad){
 failed++;respawn();tone(254,.23,.053,91)
 banner('Upp igen!',a.slim?'Håll dig på vägen':'Sikta på nästa plattform',failed>=2?'Extra hjälp är aktiverad.':'Försök igen från tassen.',1.3)
 if(failed>=2)assist=true
 return true}
 }
 for(let h of chapter.haz){
 if(h.target!==a||hitDelay>0||effect==='shield'||effect==='grip'&&(h.type==='snow'||effectTime>0)||effect==='balance'&&effectTime>0)continue
 let x=p.x-h.g.position.x,z=p.z-h.z,ang=h.g.rotation.y
 if(abs(z)>4.4)continue
 let hit=h.track?(hypot(x,z)<.69&&p.y<h.g.position.y+.38&&p.y+.8>h.g.position.y-.42):h.spin?(abs(x*cos(ang)-z*sin(ang))<3.96&&abs(z*cos(ang)+x*sin(ang))<.46&&p.y<.76):hypot(x,z)<.97&&p.y<(h.steam?h.g.scale.y*3.1+.52:.96)
 if(hit){if(!h.track?.pad&&p.ground)p.vy=4.4;hitDelay=1.42;slowTime=h.track?.pad ? .49 : .9;energy=max(0,energy-.17);tone(182,.22,.07,60)}
 }
 return false
}
// A fixed close-up keeps both animals visible in narrow corridors.
let closeup,elapsed=0
function caught(){
 catches++;clear();mode='caught';hud.hidden=true;elapsed=0;cat.fade(false)
 if(!closeup){
  closeup=new T.Scene()
  const backdrop=document.createElement('canvas');backdrop.width=backdrop.height=256
  const ctx=backdrop.getContext('2d'),g=ctx.createRadialGradient(128,140,0,128,140,174)
  g.addColorStop(0,'#39747b');g.addColorStop(1,'#08172c')
  ctx.fillStyle=g;ctx.fillRect(0,0,256,256)
  closeup.background=new T.CanvasTexture(backdrop);closeup.background.colorSpace=T.SRGBColorSpace
  const light=new T.DirectionalLight(0xffe6c9,2.7),rim=new T.DirectionalLight(0xffbe71,3)
  light.position.set(-2,4,3);rim.position.set(1,2,-4)
  closeup.add(new T.HemisphereLight(0xfff1de,0xacebff,1.8),light,rim)
 }
 closeup.add(mouse.root,cat.root,shadow,ratShadow)
 tone(260,.31,.06,670,'triangle')
}
function cutscene(dt){
 let prev=elapsed,t=elapsed+=dt
 if(t>=1.94){
  world.root.add(mouse.root,cat.root,shadow,ratShadow)
  cat.root.visible=shadow.visible=true;cat.root.scale.setScalar(1)
  cat.root.rotation.set(0,0,0);mouse.root.scale.setScalar(.6);mouse.gulp(0,0)
  ratShadow.scale.setScalar(.61)
  respawn();resume();saveNow()
  banner('Mums!', 'Morris slukade dig!',mobile?'Håll Spring för att komma undan.':'Håll Shift för att springa ifrån Morris.',1.9)
  draw(.01)
  if(document.hidden)pause()
  return
 }
 const ease=(a,b)=>{let k=clamp((t-a)/(b-a),0,1);return k*k*(3-2*k)}
 const open=ease(.13,.56)-ease(1.02,1.23),pull=ease(.49,1.09),full=ease(1,1.24)-.4*ease(1.4,1.91)
 const size=1.1+1.08*ease(0,.52)+.1*full,hop=.16*sin(PI*ease(1.17,1.65))
 let z=-1.24+.32*ease(.24,.91)
 mouse.root.position.set(0,hop,z);mouse.root.scale.setScalar(size);mouse.root.rotation.y=0
 mouse.animate(t,0,0,false,false,dt);mouse.gulp(open,full)
 ratShadow.position.set(0,.01,z);ratShadow.scale.setScalar(size)
 const target=mouse.bitePoint()
 const scale=.86*(1-pull),center=1.05+(target.z-1.05)*pull
 cat.root.position.set(0,target.y*pull+.32*sin(pull*PI),center)
 cat.root.rotation.set(-.3*sin(PI*pull),-.16-.57*pull,.17*pull)
 cat.root.scale.setScalar(scale);cat.root.visible=shadow.visible=pull<.994
 cat.animate(t,4.4*(1-pull),pull*2,false,true,dt)
 shadow.position.set(0,.01,center);shadow.rotation.y=0;shadow.scale.setScalar(scale)
 if(prev<1.1&&t>=1.1){tone(460,.19,.09,97,'triangle');tone(160,.22,.07,320,'sine',.16)}
 let d=max(2.79,2.49/camera.aspect)
 camera.position.set(d*.68,1.38,d*.78+.2);camera.lookAt(0,1.04,.22-.35*full)
 renderer.render(closeup,camera)
}
const blocked=(x,z,r)=>world.walls.some(w=>w.base<.5&&w.h>1.45&&inside(w,x,z,r))
function chase(dt,p,m,safe,dist){
 // Allow a short run-up at each new landing, without slowing flat chases.
 if(chapter?active().pads.length:cp===3){
  const next=chapter?active().pads.slice(0,5).map(o=>o.z):platforms.map(o=>o[2])
  const landing=next.find(z=>z>m.z&&z-m.z<2.6)
  if(landing&&landing!==m.lastPad){m.lastPad=landing;m.wait=chapter ? .37 : .68}
 }
 if(m.wait>0){m.wait-=dt;return}
 if(safe||(!cp&&p.z<2&&peak<2)||(clock-checkpointTime<1.6&&dist<8)||dist<(config.calm||inv>0?2.45:.38))return
 // Spend the full movement budget across path nodes.
 let travel=(config.calm?2.25:dist>10?5.65:4.7)*dt*(effect==='slow'?.25:1)
 while(travel>.00001){
  let [x,z]=mousePath[0]||[p.x,p.z],l=hypot(x-m.x,z-m.z)
  if(l<.001){if(!mousePath.length)break;mousePath.shift();continue}
  m.angle=Math.atan2(x-m.x,z-m.z)
  let step=min(l,travel),nx=m.x+step*sin(m.angle),nz=m.z+step*cos(m.angle)
  if(blocked(nx,nz,.17))break
  m.x=nx;m.z=nz;travel-=step
  if(step>=l)mousePath.shift()
 }
}
function mouseHeight(m){
 return floor(m.x,m.z,chapter?3.5:cp>=3?6:1.42)
}
function step(dt){
 let p=player,m=rat
 const tempo=2.5+level%5*.25,tick=Math.floor(clock*tempo)
 if(Math.floor((clock+dt)*tempo)!==tick){
  let track=cp===1||cp===4?[220,330,392,440,494,392,330,247]:[262,330,392,494,523,392,330,294]
  if(tick%2===0||cp===1||cp===4)tone(track[(tick+level)%8]*(1+level%4*.12),.38,.018,track[(tick+level)%8]*(1+level%4*.12))
  if(tick%8===0)tone(track[0]/2,1.91,.022)
  if(tick%23===0){tone(1900,.12,.02,2600);tone(2150,.16,.017,1600,'sine',.17)}
 }
 clock+=dt;levelTime+=dt;inv-=dt;fast-=dt;buffer-=dt;pathTimer-=dt
 let a=active()
 hitDelay-=dt;slowTime-=dt;effectTime=max(0,effectTime-dt)
 if(!effectTime&&!passive(effect))effect=''
 if(chapter)chapter.update(dt,effect==='slow'?.23:1)
 if(autoJump>0&&(autoJump-=dt)<=0&&p.jumps===1)buffer=.15
 let side=moveX+!!(keys.KeyD||keys.ArrowRight)-!!(keys.KeyA||keys.ArrowLeft),fwd=moveZ+!!(keys.KeyW||keys.ArrowUp)-!!(keys.KeyS||keys.ArrowDown)
 let dx=side*cos(yaw)+fwd*sin(yaw),dz=fwd*cos(yaw)-side*sin(yaw),len=hypot(dx,dz)
 let sprint=(keys.ShiftLeft||keys.ShiftRight)&&energy>.02&&len>.1
 let v=(fast>0?8.2:sprint?5.8:keys.KeyC?1.66:4.15)/max(1,len)
 if(a?.type==='belt'&&p.z>a.start+2&&p.z<a.end-2)dz-=.2
 if((a?.type==='ice'||a?.type==='slalom'||a?.type==='cavern'||a?.type==='snow')&&effect!=='grip'){
 p.slideX=(p.slideX||0)+(dx-(p.slideX||0))*min(1,dt*6.4);dx=p.slideX
 }
 if(effect==='balance'&&a.pads.length&&abs(dx)<.47&&dz>.1){
  const next=a.pads.slice(0,5).find(pad=>pad.z>p.z-.2)
  if(next)dx+=clamp((next.x-p.x)*.44,-.56,.56)
 }
 if(slowTime>0)v*=.61
 if(fast<=0)energy=clamp(energy+dt*(sprint?-.117:.17),0,1)
 if(len>.1)p.angle+=Math.atan2(sin(Math.atan2(dx,dz)-p.angle),cos(Math.atan2(dx,dz)-p.angle))*min(1,dt*17)
 if(fast>0&&p.ground&&len>.3&&world.walls.some(w=>w.base===0&&w.h>0&&w.h<=1.12&&p.y<w.h&&inside(w,p.x+dx*1.52,p.z+dz*1.52,.23)))buffer=.13
 if(p.ground)grace=.135;else grace-=dt
 if(buffer>0&&(grace>0||(chapter?effect==='double'||effect==='glide'||assist:cp>=3)&&p.jumps===1)){
 p.vy=grace>0?(chapter?(effect==='jump'?10.1:effect==='spring'?(p.y>.1?10.9:10):8.69):cp?8.9:6.14):8.3;p.ground=false;p.jumps=grace>0?1:2;grace=buffer=0;tone(255,.16,.03,p.jumps===2?840:510)}
 let x=p.x+v*dx*dt,z=p.z+v*dz*dt,ox=p.x,oz=p.z
 let box=world.block
 if(shove){dz=2.25;x=p.x;z=min(box.z-1.10,p.z+dt*5.25);p.angle=0}
 p.push=!chapter&&cp===2&&!opened&&abs(p.x)<.95&&dz>.1&&p.y<.3&&p.z>=box.z-1.17&&p.z<=box.z-.88
 if(p.push){
 box.z=min(55,box.z+dt*2.35*dz);world.crate.position.z=box.z
 if(box.z>=54.99){shove=false;opened=world.gate.off=true;box.h=0;box.z=55;jingle();regrid();setCheckpoint();banner('Superstyrka','Grinden är öppen!','Gå till nästa tass.',1.8)}}
 if(abs(x)<10.7&&!collide(x,p.z,p.y))p.x=x
 if(z>-4.12&&z<116.72&&!collide(p.x,z,p.y))p.z=z
 if(!chapter){
 if(p.z>13&&cp===0||p.z>44&&cp===1||p.z>60&&cp===2||p.z>87&&cp===3)p.z=oz
 if(cp===3&&p.y<.08&&p.z>66){p.x=0;p.z=61.1;p.vy=0;inv=3;banner('Försök igen','Dubbelhopp','Hoppa igen när du är som högst.',1.55)}
 }else if(p.z>a.end+1.68){p.z=oz}
 p.speed=hypot(p.x-ox,p.z-oz)/dt
 if(p.speed>.3&&p.ground&&clock>lastStep){tone(115+Math.random()*18,.061,.019,54);lastStep=clock+Math.max(.074,.81/p.speed)}
 p.vy-=22*dt;if(effect==='glide'||assist)p.vy=max(-1.75,p.vy)
 if(effect==='fly')p.vy=clamp((2.35-p.y)*4,-1.7,6.7)
 let ground=floor(p.x,p.z,p.y),ny=p.y+p.vy*dt
 if(effect==='balance'&&p.vy<=0){
  for(const pad of a.pads)if(inside(pad,p.x,p.z,.59)&&p.y>=pad.h-.05)ground=max(ground,pad.h)
 }
 if(ny<=ground&&p.vy<=0){p.vy=0;p.y=ground;p.ground=true;p.jumps=0}else{p.y=ny;p.ground=false}
 if(chapter&&chapterEvents(a,p,m,dt))return
 if(p.z>peak+.8){peak=p.z;stuck=0}else stuck+=dt
 let [cx,cy,cz]=checks[cp]
 if(hypot(p.x-cx,p.z-cz)<1.36&&abs(p.y-cy)<1.26&&(chapter?a.items.every(i=>i.done):cp!==2||opened)){
 if(cp===4){finish();return}
 cp++;inv=3.6;energy=1;assist=false;effect='';effectTime=fast=autoJump=slowTime=0;pathTimer=0;checkpointTime=clock;saveNow();setCheckpoint();jingle()
 if(chapter){let [,desc,k]=powers[power()]
 effect=passive(k)?k:'';effectTime=0;failed=0
 banner('Gyllene tass   •   '+cp+'/4',power(),(effect?'':mobile?'Tryck på kraften. ':'Q · ')+desc)
 }else banner('Gyllene tass   •   '+cp+'/4',abilities[cp],texts[cp])
 }
 const dist=hypot(p.x-m.x,p.z-m.z)
 if(pathTimer<0){pathTimer=.17;mousePath=path(m.x,m.z,p.x,p.z)
 if(dist<2.1&&!blocked((p.x+m.x)/2,(p.z+m.z)/2,.23)&&mousePath.length<=5)mousePath=[]
 let [gx,gz]=goal(),way=path(p.x,p.z,gx,gz)
 routeDots.forEach((v,i)=>{let pt=way[1+2*i];v.visible=!!(pt&&(config.guide||effect==='sense'||effect==='vision')&&(chapter?!active().pads.length:cp!==3&&(stuck>7||cp===1)));if(v.visible)v.position.set(pt[0],.055+floor(...pt,1.42),pt[1])})}
 const safe=level===18&&cp>=3||effect==='hide'||effect==='sense'||effect==='shield'
 chase(dt,p,m,safe,dist)
 if(!config.calm&&!safe&&inv<=0&&hypot(p.x-m.x,p.z-m.z)<.81&&abs(p.y-mouseHeight(m))<.7&&!blocked((p.x+m.x)/2,(p.z+m.z)/2,.09)){
  caught();return
 }
 for(let f of world.fish)if(f.g.visible&&hypot(p.x-f.x,p.z-f.z,p.y+.57-f.y)<(effect==='magnet'?4.6:.95)){
 f.g.visible=false;count++;if(f.rare){rare++;banner('Hemlig skatt','Gyllene fisk   '+rare+'/3','',1.45);jingle()}else tone(830,.19,.055,1270)
 $('score').textContent=count}
 for(let ball of world.hazards){const track=ball.userData.track
 ball.position.x=(track?.x||0)+sin(clock*1.89+ball.position.z)*(track?.span||3.9);ball.rotation.z=-ball.position.x*1.7
 if(p.y<.93&&hypot(p.x-ball.position.x,p.z-ball.position.z)<.82&&hitDelay<=0){p.vy=4.1;hitDelay=1.3;slowTime=.62;tone(200,.19,.067,70)}}
 for(let g of world.swings){
 let a=sin(clock*1.86+g.position.z)*.89
 if(hitDelay<=0&&abs(p.z-g.position.z)<.83&&abs(p.x-3*sin(a))<.61&&abs(p.y+.36-(3.7-3*cos(a)))<.52){hitDelay=1.1;slowTime=.62;p.vy=4.5;tone(150,.16,.05,89);energy=max(0,energy-.14)}
 }
 let hint='' 
 if(chapter){
 let name=power()
 hint=a.pads.length?(a.slim?'Följ den smala vägen':'Hoppa mellan plattformarna'):a.items.some(o=>!o.done)?'Följ kartan till de lysande målen':'Följ den gyllene tassen'
 if(a.type==='together')hint=mobile?'Tryck på Tass nära varje hjärta':'Jama med F nära varje hjärta'
 else if(name)hint=effectTime>0?name+' · '+Math.ceil(effectTime)+' s':(passive(kind())?name+' aktiv':mobile?'Tryck på kraften':'Q · '+name)+'  /  '+hint
 if(p.z>a.end+.8)hint='Följ kartan till målet'
 }else if(cp===0&&p.z>2.1&&p.z<6.45)hint=mobile?'Hoppa över lådorna':'Mellanslag · Hoppa över lådorna'
 else if(cp===1&&p.z<14)hint='Superhopp över muren'
 else if(cp===1)hint=mobile?'Tryck på kartan för att se vägen':'M · Karta   /   Shift · Spring'
 else if(cp===2&&!opened)hint=mobile?'Tryck på Superstyrka bakom lådan':'Q bakom lådan · Superstyrka'
 else if(cp===3)hint=mobile?'Hoppa två gånger':'Mellanslag två gånger · Dubbelhopp'
 else if(cp===4)hint=fast>0?'Blixtfart · '+Math.ceil(fast)+' s':mobile?'Tryck på blixten':'Q · Blixtfart'
 else if(!mobile)hint='WASD · Gå    /    Dra · Kamera    /    Esc · Paus'
 if(!chapter&&((cp===0&&p.z>=12.8)||(cp===1&&p.z>=43.65)||(cp===2&&p.z>=59.6)||(cp===3&&p.z>86.6)))hint='Ta den gyllene tassen först!'
 if(hint!==lastText){lastText=hint;$('hint').textContent=hint}
 $('threat').hidden=dist>3.32||config.calm||inv>0||safe
}
function draw(dt){
 let p=player,m=rat,t=clock;world.weather(t);world.crate.position.y=opened?max(-1.35,world.crate.position.y-3*dt):0
 if(chapter){
 chapter.stepPrint(p);let f=chapter.environment(t,p.z,dt)
 pSun.intensity=2.19*f;hemi.intensity=effect==='vision'?2.4:1.04+f*.42;fill.intensity=1.1*f+.43
 world.marker.visible=active().items.every(i=>i.done)
 for(let part of chapter.parts)for(let it of part.items)it.g.visible=part===active()&&!it.done
 }
 world.door.position.y=clamp(world.door.position.y+(opened?dt*4.5:0),0,4)
 world.marker.rotation.y=t*.66;world.paw.rotation.y=yaw-world.marker.rotation.y;world.paw.position.y=1+.104*sin(t*3);world.dust.position.x=sin(t*.46)
 for(let f of world.fish){f.g.rotation.y=t*1.83;f.g.position.y=f.y+.077*sin(3*t+f.z)}
 cat.root.position.set(p.x,p.y,p.z);cat.root.rotation.y=p.angle;cat.animate(t,min(8,p.speed),p.vy,p.push,t<meow,dt)
 cat.fade(effect==='hide')
 const powered=effectTime>0||shove||cp&&p.jumps>0&&['jump','spring','double'].includes(kind())
 halo.visible=!!powered;halo.position.set(p.x,p.y+.065,p.z);halo.scale.setScalar(1+.1*sin(t*7))
 halo.material.color.set(effect==='shield'?0xffd770:0x42ffef)
 $('power').classList.toggle('active',!!powered)
 let my=mouseHeight(m)
 mouse.root.position.set(m.x,my,m.z);mouse.root.rotation.y=m.angle;mouse.animate(t,2.6,0,false,false,dt)
 shadow.scale.setScalar(1);shadow.position.set(p.x,floor(p.x,p.z,p.y)+.032,p.z);shadow.rotation.order='YXZ';shadow.rotation.y=p.angle;ratShadow.position.set(m.x,my+.035,m.z)
 for(let o of world.root.children)if(o.userData.zone!==undefined)o.visible=abs(o.userData.zone*16+8-p.z)<(mobile?35:43);let dist=innerWidth<innerHeight?5.28:4.06,back=dist*cos(pitch),elev=dist*sin(pitch),y=p.y+.59
 if(chapter?active().pads.length:cp===3||p.y>2)elev+=1.13
 // Shorten the boom at walls. Raise it when a hedge stands directly behind the player.
 for(let k=.22;k<=1;k+=.065){let x=p.x-sin(yaw)*back*k,z=p.z-cos(yaw)*back*k
 if(world.walls.some(w=>w.kind!=='platform'&&w.base<y+elev*k+.1&&w.h>y+elev*k-.1&&inside(w,x,z,.17))){back*=max(.15,k-.08);elev+=1.17;break}}
 camera.position.set(p.x-sin(yaw)*back,y+elev,-p.z+cos(yaw)*back)
 let look=min(1.31,back*.36);camera.lookAt(p.x+sin(yaw)*look,y+.055,-p.z-cos(yaw)*look)
 let q=Math.round(p.z/4)*4;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=pSun.target.position.z!==-q-4||frame<4
 pSun.position.set(17,23,-q-15);pSun.target.position.set(0,0,-q-4)
 $('energy').style.width=energy*100+'%';$('banner').hidden=t>=infoEnd
 if(frame++%3===0||frame<4)radar($('radar'))
 renderer.render(scene,camera)
}
function loop(ms){
 requestAnimationFrame(loop)
 if(mode!=='play'&&mode!=='caught')return
 let dt=clamp((ms-last)/1000,.001,.12);last=ms
 if(mode==='caught'){cutscene(dt);return}
 let n=Math.ceil(dt*90)
 for(let j=0;j<n&&mode==='play';j++)step(dt/n)
 if(mode==='play')draw(dt)
}
menu()
