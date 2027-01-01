(function(){'use strict';
 const $=s=>document.querySelector(s),overlay=$('#overlay'),hud=$('#hud'),touch=$('#touch'),hint=$('#parkHint');
 const T=window.THREE,C=window.WaterparkCore;
 if(!T||!C||!window.WaterparkWorld){overlay.innerHTML='<section class="panel compact"><h2>En fil kunde inte laddas</h2><p>Ladda om sidan och prova igen.</p><button class="button" onclick="location.reload()">Ladda om</button></section>';return;}
 let save;try{save=C.cleanSave(JSON.parse(localStorage.getItem('fp-waterpark-v1')||'null'))}catch(e){save=C.cleanSave(null)}
 let storageAvailable=true;function persist(){if(team)return;try{localStorage.setItem('fp-waterpark-v1',JSON.stringify(save))}catch(e){storageAvailable=false}}
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const autoTier=()=>navigator.hardwareConcurrency<=2||navigator.deviceMemory<=2?'low':innerWidth<760||navigator.hardwareConcurrency<=4?'medium':'high';
 let quality=save.quality==='auto'?autoTier():save.quality;
 let renderer;try{renderer=new T.WebGLRenderer({antialias:quality!=='low',powerPreference:'high-performance',alpha:false})}catch(e){renderer=window.WaterparkSoftware?.create(T)}
 if(!renderer){overlay.innerHTML='<section class="panel compact"><h2>3D-grafiken kunde inte starta</h2><p>Prova att ladda om sidan eller öppna spelet i en annan webbläsare.</p><a class="button" href="../../">Till Fritidsparken</a></section>';return;}
 if(renderer.isSoftware)quality='low';renderer.setPixelRatio(renderer.isSoftware?1:Math.min(devicePixelRatio||1,quality==='high'?1.7:quality==='medium'?1.25:1));renderer.setSize(innerWidth,innerHeight);
 if(!renderer.isSoftware){renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;}
 $('#world').appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-label','Spelvärld');
 let world=window.WaterparkWorld.create(renderer,quality);const camera=new T.PerspectiveCamera(57,innerWidth/innerHeight,.25,700),audio=new window.WaterparkAudio();
 $('#qualityBadge').hidden=!renderer.isSoftware;audio.effects=save.sound;audio.music=save.music;
 const keys={left:false,right:false,forward:false,brake:false},pointers=new Map();let dragPointer=null,dragX=0,dragSteer=0;
 let mode='title',returnMode='title',pauseMode='park',current=0,ride=null,lastResult=null,unlockedNow=false,climbTime=0,countTime=0,lastCount=0,landingTime=0,clock=0,last=performance.now(),accumulator=0,lastDraw=0,raf=0,toastTime=0,landingFrom=null;
 let firstPerson=false,waterStep=0;let walk={x:0,z:131,angle:0},nearby=-1,jumpClock=0,secretNotice=false,renderSlow=0;
 const aim=new T.Vector3(),desired=new T.Vector3();
 const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
 function release(){for(const k of Object.keys(keys))keys[k]=false;pointers.clear();dragPointer=null;dragSteer=0;document.querySelectorAll('#touch button').forEach(b=>b.classList.remove('held'))}
 function setMode(next){mode=next;if(['map','result','title','briefing'].includes(next)){$('#eventToast').classList.remove('show');toastTime=0;}$('#cameraButton').hidden=next!=='ride';document.body.dataset.mode=next;if(['map','result','title','briefing'].includes(next)){$('#eventToast').classList.remove('show');toastTime=0;}$('#cameraButton').hidden=next!=='ride';document.body.dataset.course=String(current);release();hud.hidden=!['ride','landing','countdown','climb'].includes(next);touch.hidden=!['ride','park'].includes(next);hint.hidden=next!=='park';$('#pauseButton').hidden=!['ride','park','climb','countdown','landing'].includes(next);$('#mapButton').hidden=next==='title';$('#countdown').textContent='';if(next!=='landing')$('#splash-screen').classList.remove('active');}
 function panel(html,kind=''){overlay.className=kind;overlay.innerHTML=html;overlay.scrollTop=0;const button=overlay.querySelector('button');if(button)button.focus({preventScroll:true});}
 function clearPanel(){overlay.innerHTML='';overlay.className='';}
 function toast(text){$('#eventToast').textContent=text;$('#eventToast').classList.add('show');toastTime=2.3;}
 function soundUI(){audio.soundLevel=save.soundLevel;audio.musicLevel=save.musicLevel;audio.effects=save.sound;audio.music=save.music;$('#soundButton').textContent=save.sound?'♪':'♩';$('#soundButton').setAttribute('aria-label',save.sound?'Stäng av ljud':'Slå på ljud');}
 function home(){camera.fov=57;camera.updateProjectionMatrix();setMode('title');world.avatar.group.visible=false;world.select(-1);ride=null;
  panel(`<section class="hero"><div class="eyebrow">Ett äventyr från Fritidsparken</div><h1>Vattenparken<span>Den tropiska ön</span></h1><p>Sex rutschkanor. En tropisk ö.<br>Samla stjärnor, hitta farten och kasta dig ut i Vattenparken.</p><div class="actions"><button class="button" data-action="play">Välj rutschbana <span aria-hidden="true">↗</span></button><button class="button ghost" data-action="park">Gå till stranden</button><button class="button" id="waterTogether" hidden>Spela tillsammans</button><button class="hero-help" data-action="help">Så spelar du</button></div><div class="hero-badges"><span>★ 6 ÄVENTYR</span><span>☀ EN HEL PARK</span><span>✓ SPARAS AUTOMATISKT</span></div><p class="footnote"></p></section>`,'is-title');
  rooms();
 }
 function mapSVG(){
  const mx=x=>150+x*.93,mz=z=>142+z*1.06;
  const here=['ride','climb','countdown','landing'].includes(pauseMode)&&ride?world.avatar.group.position:walk;
  return `<svg viewBox="0 0 300 300" aria-label="Parkkarta med din plats, trappor och bassänger"><rect width="300" height="300" fill="#8accca"/><ellipse cx="150" cy="146" rx="153" ry="146" fill="#f2dfab"/>${world.courseData.map((c,i)=>{
    const path=Array.from({length:70},(_,j)=>{const p=c.frame(j/69).position;return (j?'L':'M')+mx(p.x).toFixed(1)+' '+mz(p.z).toFixed(1)}).join(' ');
    const x=mx(c.x);return `<g data-map-course="${i}" style="cursor:pointer"><path d="${path}" fill="none" stroke="#fff9ec" stroke-width="8"/><path d="${path}" fill="none" stroke="${c.color}" stroke-width="5"/><ellipse cx="${x}" cy="${mz(76)}" rx="18" ry="19" fill="#43bad0"/><circle cx="${x}" cy="${mz(-96)}" r="11" fill="#174d52"/><text x="${x}" y="${mz(-96)+4}" fill="white" text-anchor="middle" font-size="12">${i+1}</text></g>`;
  }).join('')}<ellipse cx="${mx(-4)}" cy="${mz(111)}" rx="46" ry="15" fill="#43bad0"/><circle cx="${mx(here.x)}" cy="${mz(here.z)}" r="5" stroke="white" stroke-width="2" fill="#b63746"/></svg>`;
 }
 function courseArt(c){return `<img src="references/${c.id}.webp" alt="" loading="lazy">`;}
 function showMap(){returnMode=['park','title','result'].includes(mode)?mode:'park';setMode('map');world.avatar.group.visible=false;world.select(-1);
  panel(`<section class="panel"><div class="panel-head"><div><span class="eyebrow">Din biljett till äventyret</span><h2>Vilken bana blir din favorit?</h2><p>Åk klart en bana för att låsa upp nästa. Stjärnorna är en extra utmaning.</p></div><button class="close-panel" data-action="close-map" aria-label="Stäng kartan">×</button></div><button type="button" class="map-switch" data-action="toggle-map" aria-expanded="false">Visa översiktskarta</button><div class="map-layout"><div class="park-map">${mapSVG()}<div class="map-caption">● Din plats · ① Trappor · Blå ytor är bassänger</div></div><div class="course-list">${C.courses.map((c,i)=>{const r=save.records[i],open=i<save.unlocked;return `<button class="course-card" data-course="${i}" ${open?'':'disabled'} aria-label="${open?'Välj':'Låst:'} ${c.name}"><div class="course-art" style="--tint:${c.accent}">${courseArt(c,i)}<span class="course-number">${i+1}</span><span class="course-status">${open?'ÅK →':'🔒'}</span></div><div class="course-copy"><strong>${c.name}</strong><small>${open?c.label:'Klara föregående bana först'}</small><div class="course-record"><span>${r?'★'.repeat(r.rating)+'☆'.repeat(3-r.rating):'☆☆☆'}</span><small>${r?fmt(r.time)+' · '+r.stars+'/24':'Nytt äventyr'}</small></div></div></button>`}).join('')}</div></div><div class="map-footer"><p>${save.secret?'★ Hemliga stjärnan hittad!':'★ Styr genom stjärnor · ϟ Träffa gula boostzoner'}</p><button class="button primary" data-action="park">Utforska parken 🌴</button></div></section>`);
 }
 function briefing(index){if(!Number.isInteger(index)||index<0||index>=save.unlocked||index>=6)return;current=index;setMode('briefing');world.select(index);world.avatar.group.visible=false;const c=C.courses[index];
  panel(`<section class="panel compact"><div class="panel-head"><span class="eyebrow">Bana ${index+1} / 6</span><button class="close-panel" data-action="map" aria-label="Till kartan">×</button></div><img class="brief-art" src="references/${c.id}.webp" alt="Vy över ${c.name}"><h2>${c.name}</h2><p>${c.description}</p><div class="instruction-grid"><div><b>← → / A D</b>Styr till stjärnorna.<br>Dra på skärmen eller använd knapparna.</div><div><b>↑ ↓ / W S</b>Luta framåt för mer fart.<br>Bromsa om det går för fort.</div></div><p>★ 24 stjärnor &nbsp; ϟ 4 boostzoner<br>Undvik de rosa badringarna. Du kan alltid åka klart!</p><div class="actions"><button class="button" data-action="start">Till starten →</button><button class="button secondary" data-action="map">Välj annan</button></div></section>`);
 }
 function begin(){audio.unlock();audio.play('count');ride=new C.Ride(world.courseData[current]);world.select(current);world.tracks[current].stars.forEach(o=>o.visible=true);world.avatar.group.visible=true;world.avatar.pose('walk');climbTime=0;setMode('climb');clearPanel();$('#rideLabel').textContent='PÅ VÄG TILL STARTEN';$('#rideName').textContent=C.courses[current].name;$('#stars').textContent='0';$('#boosts').textContent='0';$('#time').textContent='0:00';$('#speed').textContent='0';$('#progressFill').style.width='0%';camera.position.copy(world.tracks[current].entry).add(new T.Vector3(13,12,20));$('#countdown').textContent='Till starten…';}
 function enterPark(reset=true){setMode('park');clearPanel();world.select(-1);world.avatar.group.visible=true;ride=null;if(reset){walk={x:0,z:131,angle:0};camera.position.set(walk.x,6,walk.z+15);camera.lookAt(walk.x,4,walk.z-10);camera.fov=65;camera.updateProjectionMatrix()}world.avatar.pose('idle');world.secret.visible=!save.secret;hint.querySelector('strong').textContent='En ö att upptäcka';hint.querySelector('small').textContent='Pilar / WASD: gå · E: välj · Mellanslag: hoppa';audio.unlock();}
 function help(){const previous=mode;returnMode=previous==='title'?'title':'park';setMode('help');panel(`<section class="panel compact"><span class="eyebrow">Lätt att lära sig</span><h2>Styr. Samla. Plaska!</h2><div class="instruction-grid"><div><b>★ Stjärnor</b>Styr åt sidorna. Samla så många du kan.</div><div><b>ϟ Boost</b>Gula zoner ger extra fart.</div><div><b>◉ Badringar</b>Väj för rosa hinder. En krock bromsar bara lite.</div><div><b>🌴 Parken</b>Bada i vågpoolen. Leta bakom vattenfallet.</div></div><p>Dator: pilar eller WASD. Mobil: knappar eller dra i sidled under åket. Escape pausar. Allt sparas i den här webbläsaren.</p><button class="button primary" data-action="close-help">Nu kör vi!</button></section>`)}
 function pause(){if(team){release();team.board();return}if(!['ride','park','climb','countdown','landing'].includes(mode))return;pauseMode=mode;setMode('paused');audio.suspend();pausePanel();}
 function pausePanel(){panel(`<section class="panel compact"><span class="eyebrow">En liten andningspaus</span><h2>Vattnet väntar på dig.</h2><div class="setting-row"><span>Ljudeffekter</span><button data-action="sound">${save.sound?'På':'Av'}</button></div><div class="setting-row"><span>Musik</span><button data-action="music">${save.music?'På':'Av'}</button></div><div class="setting-row"><label for="soundLevel">Effektvolym</label><input id="soundLevel" type="range" min="0" max="100" value="${Math.round(save.soundLevel*100)}"></div><div class="setting-row"><label for="musicLevel">Musikvolym</label><input id="musicLevel" type="range" min="0" max="100" value="${Math.round(save.musicLevel*100)}"></div><div class="setting-row"><label for="quality">Grafikkvalitet</label><select id="quality"><option value="auto" ${save.quality==='auto'?'selected':''}>Automatisk</option><option value="high" ${save.quality==='high'?'selected':''}>Hög</option><option value="medium" ${save.quality==='medium'?'selected':''}>Medel</option><option value="low" ${save.quality==='low'?'selected':''}>Låg</option></select></div><p class="credits">Musik: <a href="https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400037" target="_blank" rel="noopener">Carefree · Kevin MacLeod</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Bearbetat utdrag.</p><div class="pause-actions"><button class="button" data-action="resume">Fortsätt →</button>${ride?'<button class="button secondary" data-action="restart">Börja om åket</button>':''}<button class="button secondary" data-action="map">Välj bana</button><button class="button secondary" data-action="exit">Avsluta spelet</button></div></section>`);}
 function resume(){setMode(pauseMode);clearPanel();audio.unlock();last=performance.now();accumulator=0;}
 function finish(){lastResult=ride.result();unlockedNow=C.record(save,current,lastResult);persist();audio.play('win');world.avatar.pose('celebrate');setMode('result');const r=lastResult;
  panel(`<section class="panel result-panel"><span class="eyebrow">${current===5?'PARKENS STORA FINAL':'ETT RIKTIGT BRA PLASK'}</span><h2>${r.rating===3?'Helt fantastiskt!':r.rating===2?'Snyggt åkt!':'Du klarade banan!'}</h2><div class="result-stars" aria-label="${r.rating} av 3 stjärnor">${'★'.repeat(r.rating)}<span class="empty">${'☆'.repeat(3-r.rating)}</span></div><div class="result-values"><div><small>TID</small><strong>${fmt(r.time)}</strong></div><div><small>STJÄRNOR</small><strong>${r.stars}<small style="display:inline"> /24</small></strong></div><div><small>BOOST</small><strong>${r.boosts}/4</strong></div><div><small>POÄNG</small><strong>${r.score.toLocaleString('sv-SE')}</strong></div></div>${unlockedNow?`<div class="unlock-banner">🎉 <b>Ny rutschkana upplåst!</b><br>${C.courses[current+1].name} väntar på dig.</div>`:current===5?'<div class="unlock-banner">🏆 Du har klarat alla sex banor! Kan du få tre stjärnor på varje?</div>':''}<p>${r.rating<3?'Tips: minst 18 stjärnor och ett snabbt åk ger toppbetyget.':'Vilken stjärnjakt! Ditt bästa resultat finns sparat.'}${!storageAvailable?'<br>Webbläsaren blockerar sparning. Resultaten finns kvar under den här spelstunden.':''}</p><div class="actions"><button class="button" data-action="restart">Åk igen</button>${current<5?'<button class="button primary" data-action="next">Nästa bana →</button>':''}<button class="button secondary" data-action="map">Vattenparken</button></div></section>`);
 }
 function exit(){audio.dispose();cancelAnimationFrame(raf);release();if(window.parent!==window){try{if(typeof window.parent.FPWaterpark?.close==='function'){window.parent.FPWaterpark.close();return;}}catch(e){}window.parent.postMessage({type:'fp-game-close'},location.origin);}else location.href='../../';}
 function action(name){
  if(team&&name==='home')return team.leave();
  if(team&&['map','park','play','restart','start','next','help','interact','close-map'].includes(name))return team.board();
  switch(name){case'toggle-map':{const button=$('.map-switch'),open=button.getAttribute('aria-expanded')!=='true';button.setAttribute('aria-expanded',String(open));button.textContent=open?'Dölj översiktskartan':'Visa översiktskarta';$('.park-map').classList.toggle('visible-map',open);break;}case'camera':firstPerson=!firstPerson;$('#cameraButton').textContent=firstPerson?'1P':'3P';toast(firstPerson?'Förstapersonsvy':'Följkamera');break;case'jump':if(mode==='park'&&jumpClock<=0)jumpClock=.7;break;case'play':audio.unlock();showMap();break;case'home':home();break;case'map':showMap();break;case'close-map':returnMode==='title'?home():enterPark(false);break;case'park':enterPark();break;case'help':help();break;case'close-help':returnMode==='title'?home():enterPark(false);break;case'start':begin();break;case'restart':begin();break;case'next':briefing(current+1);break;case'pause':pause();break;case'resume':resume();break;case'sound':save.sound=!save.sound;persist();soundUI();if(mode==='paused')pausePanel();break;case'music':save.music=!save.music;persist();soundUI();if(mode==='paused')pausePanel();break;case'interact':nearby>=0?briefing(nearby):showMap();break;case'exit':exit();break;}}
 document.addEventListener('click',e=>{const marker=e.target.closest('[data-map-course]');if(marker?.dataset?.mapCourse!==undefined){const i=Number(marker.dataset.mapCourse);if(i<save.unlocked)briefing(i);else toast('Klara föregående bana för att låsa upp.');return;}const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.course!==undefined){audio.unlock();briefing(Number(b.dataset.course))}else if(b.dataset.action)action(b.dataset.action)});
 document.addEventListener('change',e=>{if(['soundLevel','musicLevel'].includes(e.target.id)){save[e.target.id]=C.clamp(Number(e.target.value)/100,0,1);persist();soundUI();}if(e.target.id==='quality'){save.quality=e.target.value;persist();const q=renderer.isSoftware?'low':save.quality==='auto'?autoTier():save.quality;
 if(q!==quality){
   const old=world;const at=old.avatar.group.position.clone(),visible=old.avatar.group.visible;
   quality=q;renderer.shadowMap.enabled=q!=='low';world=window.WaterparkWorld.create(renderer,q);
   world.select(ride?current:-1);world.avatar.group.position.copy(at);world.avatar.group.visible=visible;world.secret.visible=!save.secret;
   if(ride){ride.course=world.courseData[current];ride.stars.forEach(i=>world.tracks[current].stars[i].visible=false);}
   old.dispose();
 }
 renderer.setPixelRatio(renderer.isSoftware?1:q==='high'?Math.min(devicePixelRatio||1,1.7):q==='medium'?1.25:.85);resize();toast('Grafikkvaliteten har uppdaterats')}});
 function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}window.addEventListener('resize',resize);
 const keyMap={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowUp:'forward',w:'forward',W:'forward',ArrowDown:'brake',s:'brake',S:'brake'};
 window.addEventListener('keydown',e=>{const k=keyMap[e.key];if(k&&['ride','park'].includes(mode)){e.preventDefault();keys[k]=true}if(e.code==='KeyC'&&mode==='ride'&&!e.repeat)action('camera');if(e.key==='Escape'){e.preventDefault();mode==='paused'?resume():pause()}if((e.key==='e'||e.key==='E')&&mode==='park'){e.preventDefault();action('interact')}if(e.code==='Space'&&mode==='park'&&jumpClock<=0){e.preventDefault();jumpClock=.7;audio.play('splash')}});
 window.addEventListener('keyup',e=>{if(keyMap[e.key])keys[keyMap[e.key]]=false});window.addEventListener('blur',()=>{release();pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden){release();pause();audio.suspend()}last=performance.now();accumulator=0});
 document.querySelectorAll('#touch button').forEach(b=>{const k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();audio.unlock();pointers.set(e.pointerId,k);keys[k]=true;b.classList.add('held');b.setPointerCapture(e.pointerId)});for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,e=>{pointers.delete(e.pointerId);keys[k]=Array.from(pointers.values()).includes(k);b.classList.toggle('held',keys[k])})});
 renderer.domElement.addEventListener('pointerdown',e=>{if(mode!=='ride')return;e.preventDefault();dragPointer=e.pointerId;dragX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId)});
 renderer.domElement.addEventListener('pointermove',e=>{if(e.pointerId!==dragPointer)return;dragSteer=C.clamp((e.clientX-dragX)/55,-1,1);dragX+= (e.clientX-dragX)*.08});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(type,e=>{if(e.pointerId===dragPointer){dragPointer=null;dragSteer=0}});
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();toast('Grafiken pausades. Ladda om om bilden inte återkommer.')});renderer.domElement.addEventListener('webglcontextrestored',()=>toast('Grafiken är tillbaka. Du kan fortsätta.'));
 function ridePose(dt){const c=ride.course,u=ride.distance/c.length,f=c.frame(u),jump=C.jumpHeight(c,u);world.avatar.group.position.copy(f.position).addScaledVector(f.right,ride.lane).addScaledVector(f.up,.28+jump+C.laneHeight(ride.lane));
  world.avatar.group.rotation.set(0,Math.atan2(-f.tangent.x,-f.tangent.z),0);world.avatar.pose('ride',clock,reduced?0:-ride.lateral*.045);
  const behind=c.frame(Math.max(0,u-7.5/c.length)),ahead=c.frame(Math.min(1,u+4/c.length));desired.copy(behind.position).addScaledVector(behind.up,c.tunnel&&u>c.tunnel[0]&&u<c.tunnel[1]?4.2:5.5).addScaledVector(behind.right,ride.lane*.75);if(u<.025)desired.addScaledVector(f.tangent,-4);desired.y+=jump*.55;aim.copy(ahead.position).addScaledVector(f.up,1.65+jump*.7).addScaledVector(f.right,ride.lane*.75);
  world.avatar.group.visible=!firstPerson;
  if(firstPerson){desired.copy(world.avatar.group.position).addScaledVector(f.up,1.44).addScaledVector(f.tangent,.27);
    aim.copy(c.frame(Math.min(1,u+5/c.length)).position).addScaledVector(f.up,1.6).addScaledVector(f.right,ride.lane);
    if(!reduced)desired.addScaledVector(f.up,.019*Math.sin(clock*13)*Math.min(1,ride.speed/26));}
  camera.position.lerp(desired,1-Math.exp(-dt*(firstPerson?32:9)));camera.lookAt(aim);const fov=57+(reduced?0:Math.max(0,ride.speed-12)*.43);camera.fov+=(fov-camera.fov)*Math.min(1,dt*3);camera.updateProjectionMatrix();
 }
 function hudUpdate(){if(!ride)return;$('#stars').textContent=ride.stars.size;$('#boosts').textContent=ride.boosts.size;$('#time').textContent=fmt(ride.time);$('#speed').textContent=Math.round(ride.speed*3.6);$('#progressFill').style.width=(ride.distance/ride.course.length*100)+'%'}
 function parkUpdate(dt){let turn=C.turnInput(keys.left,keys.right),move=(keys.forward?1:0)-(keys.brake?1:0);walk.angle+=turn*dt*2.1;const nx=walk.x+Math.sin(walk.angle)*move*dt*9,nz=walk.z-Math.cos(walk.angle)*move*dt*9;if((nx/163)**2+(nz/137)**2<.96){walk.x=nx;walk.z=nz}const bridge=Math.abs(walk.z-111)<2.35&&Math.abs(walk.x+4)<24;
  const swim=!bridge&&(((walk.x+4)/49)**2+((walk.z-110)/18)**2<1||C.courses.some(c=>((walk.x-c.x)/19.7)**2+((walk.z-76)/24)**2<1));
  waterStep-=dt;if(swim&&waterStep<=0&&(move||jumpClock>0)){world.splash(new T.Vector3(walk.x,1.14,walk.z),jumpClock>0?10:3,.32);waterStep=.41;}

  const onPlaza=(walk.x/138)**2+((walk.z-94)/29)**2<1;
  const onIsland=(walk.x/151)**2+((walk.z+19)/112)**2<1;
  const ground=bridge?1.42:onPlaza?.95:onIsland?.75:.4;
  jumpClock=Math.max(0,jumpClock-dt);world.avatar.group.position.set(walk.x,swim?.55+Math.sin(clock*2.2)*.13+(jumpClock>0?Math.sin(jumpClock/.7*Math.PI)*1.1:0):ground+(jumpClock>0?Math.sin(jumpClock/.7*Math.PI)*1.7:0),walk.z);world.avatar.group.rotation.set(0,-walk.angle,0);world.avatar.pose(swim?'swim':move?'walk':'idle',clock);
  desired.set(walk.x-Math.sin(walk.angle)*7,4.5,walk.z+Math.cos(walk.angle)*7);camera.position.lerp(desired,1-Math.exp(-dt*5));camera.lookAt(walk.x+Math.sin(walk.angle)*10,3.1,walk.z-Math.cos(walk.angle)*10);camera.fov=65;camera.updateProjectionMatrix();
  nearby=-1;let distance=Infinity;world.tracks.forEach((t,i)=>{const d=Math.hypot(walk.x-t.entry.x,walk.z-t.entry.z);if(d<distance&&d<12){distance=d;nearby=i}});
  const title=hint.querySelector('strong'),sub=hint.querySelector('small'),button=$('#interact');if(nearby>=0){title.textContent=C.courses[nearby].name;sub.textContent=nearby<save.unlocked?'Trappan leder till starten.':'Klara föregående bana för att låsa upp.';button.textContent=nearby<save.unlocked?'Gå upp och åk →':'Låst 🔒';button.disabled=nearby>=save.unlocked;}else{title.textContent=swim?(walk.z>97?'Vågpoolen':'Landningsbassäng'):'Utforska vattenparken';sub.textContent=swim?'Flyt med vågorna. Mellanslag: hoppa!':'Pilar / WASD: gå · E: karta · Mellanslag: hoppa';button.textContent='Parkkarta →';button.disabled=false}
  if(team){button.textContent="Spelare";button.disabled=false;sub.textContent="Upptäck ön med dina kompisar."}
  if(!save.secret&&Math.hypot(walk.x+143,walk.z-36)<4){save.secret=true;world.secret.visible=false;persist();audio.play('secret');toast('★ Hemliga stjärnan hittad!');world.splash(world.avatar.group.position,35,1.3)}
 }
 function tick(dt){
  if(team&&!team.started())return;
  clock+=dt;if(team)waterFrame(dt);if(toastTime>0){toastTime-=dt;if(toastTime<=0)$('#eventToast').classList.remove('show')}
  if(mode==='paused'||['briefing','help','map'].includes(mode))return;
  world.update(dt,mode==='ride'?ride:null);audio.update(dt,['park','ride','climb','countdown','landing'].includes(mode),mode==='ride'?ride.speed:0,world.avatar.group.position,mode==='park'?walk.angle:-world.avatar.group.rotation.y);
  if(mode==='title'){const a=Math.sin(clock*.045)*.12;camera.position.set(-18+Math.sin(a)*35,10.5,134);camera.lookAt(1,16,9);world.avatar.group.visible=false;}
  else if(mode==='park')parkUpdate(dt);
  else if(mode==='climb'){climbTime+=dt;const points=world.tracks[current].stairPoints,k=Math.min(points.length-1,climbTime/3.4*(points.length-1)),i=Math.floor(k);world.avatar.group.position.copy(points[i]).lerp(points[Math.min(i+1,points.length-1)],k-i);const next=points[Math.min(i+1,points.length-1)];world.avatar.group.rotation.y=Math.atan2(world.avatar.group.position.x-next.x,world.avatar.group.position.z-next.z);world.avatar.pose('walk',clock);const p=world.avatar.group.position;camera.position.lerp(new T.Vector3(p.x+13,p.y+8,p.z+16),Math.min(1,dt*4));camera.lookAt(p.x,p.y+1.5,p.z);if(climbTime>=3.4){setMode('countdown');countTime=3;lastCount=0;$('#rideLabel').textContent='REDO ATT ÅKA';ridePose(1);}}
  else if(mode==='countdown'){countTime-=dt;const n=Math.ceil(countTime);if(n!==lastCount&&n>0){lastCount=n;audio.play('count')}$('#countdown').textContent=n>0?n:'ÅK!';ridePose(dt);if(countTime<=0){setMode('ride');$('#rideLabel').textContent=C.courses[current].label;toast('★ Samla stjärnor · ϟ Hitta boostarna')}}
  else if(mode==='ride'){const events=ride.step(dt,{steer:dragPointer!==null?dragSteer:(keys.right?1:0)-(keys.left?1:0),forward:keys.forward,brake:keys.brake});ridePose(dt);events.forEach(e=>{if(e.type==='star'){world.tracks[current].stars[e.index].visible=false;audio.play('star')}if(e.type==='boost'){audio.play('boost');toast('ϟ WHOOSH!');world.splash(world.avatar.group.position,12,.6)}if(e.type==='bump'){audio.play('bump');toast('Hoppsan! Du kan fortsätta.');world.splash(world.avatar.group.position,12,.5)}if(e.type==='splash'){audio.play('splash');world.splash(world.avatar.group.position,20,.7)}if(e.type==='finish'){landingFrom=world.avatar.group.position.clone();landingTime=0;setMode('landing');}});hudUpdate();}
  else if(mode==='landing'){world.avatar.group.visible=true;landingTime+=dt;const u=Math.min(1,landingTime/1.6),target=ride.course.pool;const travel=1-(1-u)*(1-u);world.avatar.group.position.copy(landingFrom).lerp(target,travel);world.avatar.group.position.y=T.MathUtils.lerp(landingFrom.y,target.y,u*u)+Math.sin(u*Math.PI)*.65;world.avatar.pose(u<1?'ride':'swim',clock);desired.set(target.x+13,12,target.z+15);camera.position.lerp(desired,1-Math.exp(-dt*2.2));camera.lookAt(world.avatar.group.position);if(landingTime>=1.6&&landingTime-dt<1.6){world.splash(target,80,1.5);audio.play('splash');$('#splash-screen').classList.add('active');toast('SPLASH! 💦')}if(landingTime>1.95)$('#splash-screen').classList.remove('active');if(landingTime>3){if(team)team.finish(Math.round(ride.time*1000));else finish();}}
  else if(mode==='result'){world.avatar.pose('celebrate',clock);world.avatar.group.position.y=1+Math.sin(clock*2)*.1;}
 }
 function frame(now){const raw=Math.min(.3,Math.max(0,(now-last)/1000));last=now;if(!document.hidden){accumulator+=raw;let steps=0;while(accumulator>=1/60&&steps<18){tick(1/60);accumulator-=1/60;steps++;}if(!renderer.isSoftware||now-lastDraw>90){lastDraw=now;const start=performance.now();world.reflect?.(camera,raw);renderer.render(world.scene,camera);if(!renderer.isSoftware&&save.quality==='auto'&&mode!=='paused'){
    const slow=raw>.040||performance.now()-start>34;
    renderSlow=slow?Math.min(90,renderSlow+2):Math.max(-220,renderSlow-1);
    const ratio=renderer.getPixelRatio?.()||1,max=Math.min(devicePixelRatio||1,quality==='high'?1.7:quality==='medium'?1.25:1);
    if(renderSlow>=90&&ratio>.69){renderer.setPixelRatio(Math.max(.68,ratio-.12));resize();renderSlow=0;}
    else if(renderSlow<=-220&&ratio<max){renderer.setPixelRatio(Math.min(max,ratio+.08));resize();renderSlow=0;}
  }}}raf=requestAnimationFrame(frame);}
 window.addEventListener('pagehide',()=>{audio.dispose();cancelAnimationFrame(raf);release()},{once:true});
 // The park and all six runs share one simulation per device. Other swimmers
 // are visual only, so slow packets never knock a player off the slide.
 let team=null,waterMenu,packetAt=0,ownSave;
 const peers=new Map();
 function removeVisitor(id){
   const peer=peers.get(id);
   if(peer){peer.group.removeFromParent();peers.delete(id)}
 }
 function visitor(id,v){
   if(!team||v.length!==6)return;
   const player=team.players.find(p=>p.id===id);
   if(!player)return;
   let a=peers.get(id);
   if(!a){
     a=world.visitor(player.color);peers.set(id,a);world.scene.add(a.group);
     a.group.position.set(v[1],v[2],v[3]);
   }
   a.target=new T.Vector3(v[1],v[2],v[3]);a.yaw=v[4];a.action=v[5];
 }
 function waterFrame(dt){
   const mine=world.avatar.group;
   if(team.started()&&clock>=packetAt){
     packetAt=clock+.066;
     team.send([ride?Math.min(1,ride.distance/ride.course.length):0,...mine.position.toArray(),mine.rotation.y,
       mode==='ride'?2:mode==='landing'||mine.position.y<.62?3:keys.forward||keys.brake?1:0]);
   }
   for(const a of peers.values()){
     a.group.position.lerp(a.target,1-Math.exp(-dt*13));
     a.group.rotation.y+=Math.atan2(Math.sin(a.yaw-a.group.rotation.y),Math.cos(a.yaw-a.group.rotation.y))*(1-Math.exp(-dt*12));
     a.group.visible=mine.position.distanceToSquared(a.group.position)>.64;
     a.pose(['idle','walk','ride','swim'][a.action]||'idle',clock);
   }
 }
 function rooms(){
   const button=$('#waterTogether');
   if(!window.FPTogether||!button)return;
   button.hidden=false;
   if(waterMenu){button.onclick=waterMenu.open;return}
   waterMenu=window.FPTogether.register({
     game:'vattenparken',button,tracks:C.courses.map(c=>({id:c.id,label:c.name})).concat({id:'park',label:'Fri lek på stranden'}),
     selected:()=>C.courses[current].id,
     start(session){
       team=session;packetAt=0;ownSave=save;save=structuredClone(save);
       if(team.track==='park'){
         enterPark();walk.x=(team.players.findIndex(p=>p.id===team.id)-(team.players.length-1)/2)*2.1;
       }else{
         current=C.courses.findIndex(c=>c.id===team.track);
         begin();setMode('countdown');ridePose(1);$('#rideLabel').textContent=C.courses[current].label;
       }
     },
     go(){if(ride)setMode('ride');last=performance.now();accumulator=0},
     peer:visitor,left:removeVisitor,
     stop(){
       for(const id of peers.keys())removeVisitor(id);
       if(ownSave)save=ownSave;
       team=null;firstPerson=false;soundUI();home();
     }
   });
 }
 soundUI();home();resize();camera.position.set(0,115,210);camera.lookAt(0,17,-10);document.body.dataset.renderer=renderer.isSoftware?'canvas':'webgl';raf=requestAnimationFrame(frame);
})();
