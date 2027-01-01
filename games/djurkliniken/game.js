(() => {
'use strict';
const {CareGame,patients,anchors}=ClinicData;
const game=new CareGame(),$=id=>document.getElementById(id),canvas=$('animal'),ctx=canvas.getContext('2d'),ASSETS='../../assets/djurkliniken/';
const labels={heart:'Stetoskop',temp:'Termometer',lens:'Förstoringsglas',ear:'Öronlampa',lamp:'Lampa',tweezers:'Pincett',sponge:'Svamp',plaster:'Plåster',bandage:'Bandage',shower:'Dusch',soap:'Schampo',towel:'Handduk',dryer:'Hårfön',brush:'Borste',food:'Matskål',water:'Vatten'};
const icons={
 heart:'<path d="M16 8v15q0 18 17 18t17-18V8" fill="none" stroke="#4b9e90" stroke-width="6"/><path d="M33 41v8q0 10 12 10t12-13" fill="none" stroke="#4b9e90" stroke-width="5"/><circle cx="56" cy="40" r="9" fill="#cadad6"/><circle cx="56" cy="40" r="5" fill="#70968d"/><path d="M13 7h7M46 7h7" stroke="#48665e" stroke-width="6"/>',
 temp:'<path d="M19 49L34 12q3-9 12-5t5 12L36 56q-4 9-13 5t-4-12" fill="#f6f7eb" stroke="#8caaa0" stroke-width="3"/><path d="M29 43l8-20" stroke="#dc958c" stroke-width="5"/><circle cx="27" cy="50" r="5" fill="#d68c80"/><path d="M41 18l4-8" stroke="#4f917b" stroke-width="7"/>',
 lens:'<path d="M39 41l17 18" stroke="#b48c62" stroke-width="12" stroke-linecap="round"/><circle cx="28" cy="28" r="21" fill="#c9e9e6a0" stroke="#5d9e8a" stroke-width="6"/><path d="M16 25q1-11 13-12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
 ear:'<path d="M28 28v30q7 7 14 0V28" fill="#7dbea9" stroke="#528c7a" stroke-width="3"/><path d="M22 11h24v20H22z" fill="#c2d7d0"/><path d="M45 14l17-8v16l-17 8" fill="#586e67"/><circle cx="32" cy="18" r="8" fill="#fff1b9"/>',
 lamp:'<path d="M24 25l-8 32q12 9 21 1l8-31" fill="#86bbaa" stroke="#568e7a" stroke-width="3"/><path d="M21 22l3-17h29l-6 22z" fill="#c3d9ce"/><ellipse cx="39" cy="8" rx="14" ry="6" fill="#ffedb3"/><path d="M28 43l12 3" stroke="#eef8e5" stroke-width="4"/>',
 tweezers:'<path d="M30 6L11 57M34 6l19 51M30 6q2-4 4 0" fill="none" stroke="#8aa59d" stroke-width="7" stroke-linecap="round"/><path d="M18 41l-7 16m35-16 7 16" stroke="#dce7e0" stroke-width="4"/>',
 sponge:'<path d="M9 17Q7 9 20 9h28q14 0 12 13l-4 27Q52 60 40 59H17Q5 57 6 46Z" fill="#e8cb7e" stroke="#c6a958" stroke-width="3"/><path d="M10 45q25 8 46-2" fill="none" stroke="#bfa04b" stroke-width="5"/><g fill="#c8ab60"><circle cx="20" cy="22" r="3"/><circle cx="40" cy="20" r="4"/><circle cx="30" cy="34" r="3"/><circle cx="48" cy="33" r="3"/></g>',
 plaster:'<rect x="3" y="20" width="62" height="27" rx="13" fill="#dfbd89" stroke="#bd996a" stroke-width="2" transform="rotate(-25 34 34)"/><rect x="23" y="19" width="21" height="29" rx="4" fill="#f5d8ac" transform="rotate(-25 34 34)"/><path d="M27 32q0-7 6-4q5-6 9 0q2 5-6 12Z" fill="#cb7e78"/>',
 bandage:'<path d="M24 16h24v38H24z" fill="#fff9df" stroke="#c5c7a7" stroke-width="2"/><ellipse cx="25" cy="35" rx="16" ry="22" fill="#f8f5dd" stroke="#c5c7a7" stroke-width="3"/><ellipse cx="25" cy="35" rx="7" ry="12" fill="#d9d8ba"/><path d="M48 38h15v20H46" fill="#f7f3d9" stroke="#c5c7a7" stroke-width="2"/>',
 shower:'<path d="M18 61V31q0-20 18-20h6" fill="none" stroke="#819f96" stroke-width="8"/><path d="M36 12q15-5 20 12l-25 5q-1-11 5-17" fill="#b7d1c6" stroke="#779a8b" stroke-width="2"/><path d="M35 36l-2 9m12-11v10m10-12 2 9m-17 9-1 7m11-10 2 10" stroke="#79bdd1" stroke-width="3" stroke-linecap="round"/>',
 soap:'<rect x="17" y="20" width="35" height="42" rx="10" fill="#e2a8a0" stroke="#bf8179" stroke-width="2"/><path d="M27 20V9h15v11M28 7h26" stroke="#99b7a8" stroke-width="5"/><ellipse cx="35" cy="42" rx="11" ry="12" fill="#fae7d5"/><circle cx="35" cy="42" r="5" fill="#e4bfa1"/>',
 towel:'<path d="M9 15q20-7 48-2l3 43q-25 10-48 0Z" fill="#ead6a7" stroke="#cbb580" stroke-width="3"/><path d="M17 18l3 35M49 17l3 35M13 48q24 8 44-2" fill="none" stroke="#f8edd0" stroke-width="4"/>',
 dryer:'<path d="M29 33l-8 27q6 5 14 2l10-26" fill="#7ab39d" stroke="#558d79" stroke-width="3"/><path d="M7 15q30-14 44-3v27q-22 9-44-4Z" fill="#a1cbb5" stroke="#669e86" stroke-width="3"/><ellipse cx="51" cy="25" rx="8" ry="14" fill="#577f70"/><path d="M60 14l7-4m-6 15h7m-8 10 7 5" stroke="#b9cbb2" stroke-width="3"/>',
 brush:'<path d="M28 38v22q5 7 12 0V38" fill="#cda776" stroke="#a77e4f" stroke-width="3"/><rect x="14" y="7" width="42" height="37" rx="17" fill="#d7b37e" stroke="#ab895b" stroke-width="3"/><path d="M23 15v19m8-20v20m8-20v20m8-19v19" stroke="#6d7b65" stroke-width="3" stroke-linecap="round"/>',
 food:'<path d="M7 31h54l-6 25H13Z" fill="#dca58d" stroke="#b78168" stroke-width="3"/><ellipse cx="34" cy="31" rx="27" ry="9" fill="#9a7850"/><g fill="#cfaa73"><circle cx="20" cy="28" r="5"/><circle cx="30" cy="31" r="5"/><circle cx="42" cy="27" r="5"/><circle cx="50" cy="33" r="4"/></g>',
 water:'<path d="M7 31h54l-6 25H13Z" fill="#98c6bf" stroke="#659d92" stroke-width="3"/><ellipse cx="34" cy="31" rx="27" ry="9" fill="#88cdd9"/><path d="M17 30q9-5 17 0t17 0" fill="none" stroke="#e0f6ef" stroke-width="2"/>'
};
const patterns=[
 {name:'Hjärtan',color:'#dba6a0',path:'M17 29Q5 16 14 12Q22 7 27 15Q34 6 41 13Q49 20 27 39Z'},
 {name:'Tassar',color:'#82b7a4',path:'M16 30Q16 20 27 20T38 30Q40 39 27 35Q14 39 16 30M11 17a4 6 0 1 0 8 0a4 6 0 1 0-8 0M22 10a4 6 0 1 0 8 0a4 6 0 1 0-8 0M33 17a4 6 0 1 0 8 0a4 6 0 1 0-8 0'},
 {name:'Stjärnor',color:'#deb967',path:'M26 5L32 18L46 20L36 30L38 44L26 37L13 44L16 30L5 20L20 18Z'},
 {name:'Regnbågar',color:'#b29bca',path:'M7 36Q7 8 26 8T45 36H37Q37 17 26 17T15 36ZM20 36Q20 24 26 24T32 36Z'},
 {name:'Kanin',color:'#87b6cf',path:'M17 24Q5 0 16 3L24 23H29L35 3Q46 0 37 25Q47 45 27 45Q7 45 17 24Z'}
];
const roomNames={reception:'RECEPTIONEN',exam:'UNDERSÖKNINGSRUMMET',treat:'BEHANDLINGSRUMMET',bath:'BAD & PÄLSVÅRD',reward:'FRISK & GLAD'};
const svg=s=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 68 68" aria-hidden="true">${s}</svg>`;
let saved={};try{const s=JSON.parse(localStorage.getItem('fp-djurkliniken-v1')||'{}');if(s&&typeof s==='object'&&!Array.isArray(s))saved=s;}catch{}
// Keep the room in the same 1000x700 coordinate space as each patient's
// examination points. The inline room remains the fallback while loading.
const clinic=new Image();
clinic.onload=()=>{const stage=$('stage');stage.style.backgroundImage='url("clinic.webp")';
 stage.style.backgroundSize='100% 100%';stage.querySelector('.room-art').style.visibility='hidden';};
clinic.src='clinic.webp';
function stamp(kind){
 const c=document.createElement('canvas');c.width=c.height=128;
 const g=c.getContext('2d'),v=g.createRadialGradient(40,34,2,64,64,62);
 const ramp=kind==='shadow'?['#301d13a6','#43251967','#201a0f26','#31180800']:
  kind==='mud'?['#a77b51','#90643d','#764923e8','#5f3d1700']:
  ['#fff','#eafaffc4','#abdddcc9','#fff'];
 ramp.forEach((s,i)=>v.addColorStop([0,.36,.78,1][i],s));
 g.fillStyle=v;g.beginPath();g.arc(64,64,62,0,Math.PI*2);g.fill();
 if(kind==='foam'){g.fillStyle='white';g.beginPath();g.ellipse(39,31,16,8,-.52,0,7);g.fill();}
 return c;
}
const contact=stamp('shadow'),mud=stamp('mud'),foam=stamp('foam');
function tub(front) {
 const g=ctx.createLinearGradient(0,504,0,651);
 g.addColorStop(0,'#ddfffc');g.addColorStop(.24,'#81cecd');g.addColorStop(.84,'#3a8887');g.addColorStop(1,'#366463');
 if(!front) {
   ctx.drawImage(contact,192,598,640,87);
   ellipse(500,509,292,64,'#eafff8');
   ellipse(500,512,277,49,'#97dce6');
   ellipse(500,515,269,41,'#77c3d6');
 }else{
   ctx.save();ctx.beginPath();ctx.moveTo(208,509);
   ctx.bezierCurveTo(221,588,779,588,792,509);
   ctx.lineTo(752,620);ctx.bezierCurveTo(668,675,330,675,248,620);
   ctx.closePath();ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#efffff';ctx.lineWidth=4;ctx.stroke();
   for(let i=0;i<34;i++){const a=i*.19,r=10+Math.sin(i*81)*5;
     ctx.drawImage(foam,500+258*Math.cos(a)-r,508+Math.sin(a)*39-r,r*2,r*2);}
   ctx.restore();
 }
}
const petImages=new Map(),toolImages=new Map();let token=0,ready=false,raf=0,lastFrame=0,lastDraw=0,frameDuration=16,holdClock=0,pointerId=null,particles=[],floatUntil=0,reaction=0,noticedCompletion=false,renderedProgress=-1;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let audio=null,musicOn=false,soundOn=true,musicTimer=null,note=0,lastEffect=0,lastHeart=0;
function unlock(){try{audio??=new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}}
function tone(freq,duration=.12,type='sine',volume=.035,delay=0){if(!audio||audio.state!=='running')return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay;o.type=type;o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(globalThis.FPGameAudio?.output(audio) || audio.destination);o.start(t);o.stop(t+duration+.03);}
function fx(kind='tap'){if(!soundOn||document.hidden)return;unlock();if(kind==='win'){[523,659,784,1047].forEach((f,i)=>tone(f,.5,'sine',.035,i*.14));return;}if(kind==='heart'){tone(75,.11,'sine',.12);tone(65,.13,'sine',.09,.18);return;}if(kind==='animal'){const cat=['milo','maja'].includes(game.patient.id);tone(cat?135:210,.22,cat?'triangle':'sine',.035);tone(cat?141:290,.17,'sine',.025,.2);return;}if(['water','dryer','brush'].includes(kind)&&audio){const b=audio.createBuffer(1,Math.ceil(audio.sampleRate*.09),audio.sampleRate),v=b.getChannelData(0);for(let i=0;i<v.length;i++)v[i]=(Math.random()*2-1)*(1-i/v.length);const s=audio.createBufferSource(),g=audio.createGain(),f=audio.createBiquadFilter();s.buffer=b;f.type=kind==='dryer'?'lowpass':'bandpass';
f.frequency.value=kind==='water'?2200:kind==='brush'?1150:520;
f.Q.value=kind==='dryer'?-2:.78;
g.gain.setValueAtTime(0,audio.currentTime);
g.gain.linearRampToValueAtTime(kind==='water'?.068:.052,audio.currentTime+.007);
g.gain.linearRampToValueAtTime(0,audio.currentTime+.088);s.connect(f);f.connect(g);g.connect(globalThis.FPGameAudio?.output(audio) || audio.destination);s.start();return;}tone(kind==='bubble'?720+Math.random()*250:490,.1,'sine',.025);}
function updateMusic(){clearInterval(musicTimer);musicTimer=null;if(musicOn&&!document.hidden){unlock();const notes=[261.63,329.63,392,329.63,293.66,349.23,440,349.23];musicTimer=setInterval(()=>tone(notes[note++%notes.length],1.1,'sine',.018),720);} $('music').setAttribute('aria-pressed',String(musicOn));$('music').querySelector('span').textContent='Musik '+(musicOn?'på':'av');}
function showFloat(text,duration=2500){$('floatText').textContent=text;$('floatText').classList.add('show');floatUntil=performance.now()+duration;}
function burst(x,y,color='#e0b569',count=12){if(reduced)count=Math.min(count,3);for(let i=0;i<count;i++)particles.push({x,y,vx:(Math.random()-.5)*180,vy:-40-Math.random()*160,life:1+Math.random(),color,size:4+Math.random()*8});particles=particles.slice(frameDuration>45?-60:-160);}
function count(){return patients.filter(p=>saved[p.id]).length;}
function updateCount(){$('bookCount').textContent=count()+'/8';}
function savePatient(){saved[game.patient.id]={treated:true,visits:(Number(saved[game.patient.id]?.visits)||0)+1};try{localStorage.setItem('fp-djurkliniken-v1',JSON.stringify(saved));}catch{showFloat('Djurboken sparas bara under den här spelstunden.',5000);}updateCount();}
async function receive(id){const ticket=++token;ready=false;game.cancel();pointerId=null;$('loading').hidden=false;try{if(!petImages.has(id)){const im=new Image();im.src=ASSETS+id+'.webp';await im.decode();petImages.set(id,im);}if(ticket!==token)return;game.start(id);ready=true;noticedCompletion=false;particles=[];$('welcome').hidden=true;$('game').hidden=false;window.scrollTo({top:0,behavior:'instant'});render();fx('animal');canvas.focus({preventScroll:true});}catch{if(ticket!==token)return;showFloat('Bilden kunde inte laddas. Prova igen.',6000);$('play').textContent='Prova igen';}finally{if(ticket===token)$('loading').hidden=true;}}
Object.entries(icons).forEach(([id,s])=>{const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg(s));toolImages.set(id,im);});
function render(){const p=game.patient,a=game.action,reward=game.phase==='reward',reception=game.phase==='reception';$('stage').dataset.room=game.phase;$('roomLabel').textContent=roomNames[game.phase];$('roomPlaque').textContent=roomNames[game.phase];$('patientName').textContent=p.name;$('personality').textContent=p.kind+' · '+p.personality;$('careEyebrow').textContent=reward?'FANTASTISK VETERINÄR!':reception?'EN NY LITEN VÄN':'DIN OMSORG GÖR SKILLNAD';$('taskTitle').textContent=reward?p.name+' är frisk!':reception?'Säg hej till '+p.name:a.title;$('taskTitle').classList.toggle('reward-title',reward);$('instruction').textContent=reward?'Du lyssnade, hjälpte och tog hand om din vän. Nu är '+p.name+' glad igen!':reception?p.story:a.instruction;$('taskProgressWrap').hidden=reception||reward;$('taskProgressText').textContent='Välj ett verktyg. Följ sedan den glittrande ringen.';$('stepNumber').textContent=reception?'EN NY VÄN':reward?'ALLT KLART!':`${game.index+1} AV ${p.steps.length}`;$('patientNote').innerHTML=reward?`<div class="before-after"><div class="before"><img src="${ASSETS+p.id}.webp" alt="${p.name} före vården">Före: behövde hjälp</div><div><img src="${ASSETS+p.id}.webp" alt="${p.name} efter vården">Efter: frisk & glad</div></div><strong>Veterinärmärke ${count()} av 8</strong><br>${p.name} finns nu i din Djurbok.`:reception?'Ta emot din vän. Undersök först – sedan vet du hur du kan hjälpa.':game.index<2?'Varje vän är unik. Vi tittar och lyssnar i lugn och ro.':p.problem+'. En liten insats i taget!';$('tools').innerHTML='';$('patterns').hidden=true;$('next').hidden=!reception&&!reward;$('next').innerHTML=reward?(count()===8?'Alla hjälpta! Spela igen <span>→</span>':'Nästa lilla vän <span>→</span>'):'Hej, lilla vän! <span>→</span>';
 if(a&&!reward){const ids=a.room==='exam'?['heart','temp','lens','ear','lamp']:[a.tool];$('tools').className='tools'+(ids.length===1?' one':'');$('tools').innerHTML=ids.map(id=>`<button class="tool ${id===a.tool?'suggested':''}" data-tool="${id}" aria-pressed="false">${svg(icons[id])}<span>${labels[id]}</span></button>`).join('');if(game.key==='plaster'){$('patterns').hidden=false;$('patterns').innerHTML=patterns.map((p,i)=>`<button class="pattern ${i===game.pattern?'selected':''}" data-pattern="${i}" aria-label="${p.name}" aria-pressed="${i===game.pattern}"><svg viewBox="0 0 52 52"><path d="${p.path}" fill="${p.color}"/></svg></button>`).join('');}}
 const order=['reception','exam','treat','bath','reward'];document.querySelectorAll('.journey [data-room]').forEach(el=>{el.classList.toggle('active',el.dataset.room===game.phase);el.classList.toggle('done',order.indexOf(el.dataset.room)<order.indexOf(game.phase));});renderedProgress=-1;updateProgress();}
function updateProgress(){const progress=Math.round(game.progress*100);if(progress===renderedProgress)return;renderedProgress=progress;const m=game.mood;$('moodProgress').value=m;$('moodText').textContent=m>85?'Superglad':m>40?'Lugn & trygg':'Lite orolig';$('moodMouth').setAttribute('d',m>40?'M12 24 Q20 34 28 24':'M13 28 Q20 22 27 28');$('taskProgress').value=progress;$('overall').style.width=(game.phase==='reward'?100:Math.max(0,game.index+game.progress)/game.patient.steps.length*100)+'%';}
function feedback(){updateProgress();if(game.complete&&!noticedCompletion){noticedCompletion=true;fx('win');burst(game.target.x,game.target.y);showFloat(game.action.result,3500);$('taskProgressText').textContent='Fint jobbat! Fortsätt när du vill.';$('next').hidden=false;$('next').innerHTML=game.index===game.patient.steps.length-1?'Färdig! <span>→</span>':'Nästa moment <span>→</span>';}}
function choose(tool){if(game.complete)return;unlock();game.choose(tool);document.querySelectorAll('[data-tool]').forEach(b=>{b.classList.toggle('selected',b.dataset.tool===tool);b.setAttribute('aria-pressed',String(b.dataset.tool===tool));});if(tool!==game.action?.tool)showFloat('Prova '+labels[game.action?.tool]?.toLowerCase()+' till det här momentet.');else{$('taskProgressText').textContent=game.action.mode==='hold'?'Håll verktyget i ringen.':'Följ markeringarna på din vän.';fx();}}
function point(e){const r=canvas.getBoundingClientRect(),scale=Math.min(r.width/1000,r.height/700);return{x:(e.clientX-r.left-(r.width-1000*scale)/2)/scale,y:(e.clientY-r.top-(r.height-700*scale)/2)/scale};}
function accrue(){const now=performance.now();if(game.pointer.down&&game.action?.mode==='hold')game.tick((now-holdClock)/1000);holdClock=now;feedback();}
function cancel(){game.cancel();pointerId=null;}
function down(e){if(!ready||e.button!==undefined&&e.button!==0||$('bookDialog').open||$('restartDialog').open)return;const tool=e.target.closest('[data-tool]');if(!tool&&e.target!==canvas)return;if(pointerId!==null)return;e.preventDefault();if(tool)choose(tool.dataset.tool);else unlock();const p=point(e);pointerId=e.pointerId;holdClock=performance.now();game.down(p.x,p.y);try{e.target.setPointerCapture(e.pointerId);}catch{}if(!game.selected||game.phase==='reception'||game.phase==='reward'){reaction=performance.now();fx('animal');burst(p.x,p.y,'#e5b4a1',5);}}
function move(e){if(pointerId!==null&&e.pointerId!==pointerId)return;if(!game.pointer.down&&e.target!==canvas)return;accrue();const p=point(e),before=game.progress;game.move(p.x,p.y);if(game.pointer.down){e.preventDefault();if(game.progress>before){reaction=performance.now();if(performance.now()-lastEffect>130){lastEffect=performance.now();const k=game.key;fx(['wet','rinse'].includes(k)?'water':k==='dryer'?'dryer':k==='soap'?'bubble':'brush');if(['wet','rinse','soap'].includes(k))burst(p.x,p.y,k==='soap'?'#fffdf0':'#b9e4e5',2);}}}feedback();}
function up(e){if(e.pointerId!==pointerId)return;if(e.type==='pointerup')accrue();game.up(e.type!=='pointerup');pointerId=null;feedback();}
function ellipse(x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
function line(points,color,width=2){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();}
function leaf(x,y){ctx.save();ctx.translate(x,y);ctx.rotate(-.4);ctx.fillStyle='#c5a56e';ctx.beginPath();ctx.moveTo(0,-22);ctx.bezierCurveTo(35,-12,24,19,0,24);ctx.bezierCurveTo(-22,12,-27,-12,0,-22);ctx.fill();line([[0,-16],[0,29]],'#927343',2);ctx.restore();}
function drawPet(t){const im=petImages.get(game.patient.id);if(!im)return;const reward=game.phase==='reward',breath=reduced?0:Math.sin(t*2)*.006,hop=reward&&!reduced?-Math.abs(Math.sin(t*3))*16:0,tilt=reduced?0:Math.sin(t*.8)*.012+(performance.now()-reaction<450?Math.sin(t*20)*.018:0);if(game.phase==='bath')tub(false);
 else{ctx.drawImage(contact,302,505,442,61);ctx.drawImage(contact,351,511,306,39);}ctx.save();ctx.translate(500,540+hop);ctx.rotate(tilt);ctx.scale(1+breath,1-breath);if(game.brushed.length>20)ctx.filter='brightness(1.025) saturate(1.06)';const step=reduced||game.phase==='exam'?0:Math.round(Math.max(-2,Math.min(2,(game.pointer.x-500)/80)));
 const pet=window.FPPhotoMesh?.frame(im,'pet',step);
 if(pet)ctx.drawImage(pet,-300,-530,600,600);
 else ctx.drawImage(im,-250,-480,500,500);ctx.filter='none';const anchor=anchors[game.patient.id];if(!reduced&&frameDuration<45&&t%5.7>.03&&t%5.7<.17){for(const [x,y]of anchor.eyes){ellipse(x-500,y-540,19,24,anchor.fur);ctx.strokeStyle='#5c4838';ctx.lineWidth=2.7;ctx.beginPath();ctx.ellipse(x-500,y-542,12,5,0,0,Math.PI);ctx.stroke();}}ctx.restore();
 for(const d of game.dirt)if(d.opacity>0){ctx.globalAlpha=d.opacity;ctx.drawImage(mud,d.x-d.r,d.y-d.r*.78,d.r*2,d.r*1.56);
 ctx.drawImage(mud,d.x-1.1*d.r,d.y-.93*d.r,d.r,d.r*.7);}ctx.globalAlpha=1;
 if(game.thorn&&game.phase!=='reception'&&!reward){line([[455,507],[470,478]],'#8c6941',5);line([[468,481],[462,482]],'#6c553c',2);}
 if(game.patient.steps.includes('clean')&&!game.plastered&&!game.wrapped&&!reward)line([[442,502],[454,506],[464,500]],'#d3a0a080',4);
 for(const w of game.wet)ellipse(w.x,w.y,w.r,w.r*.7,'#699ba50d');
 for(const f of game.foam){ctx.drawImage(foam,f.x-f.r,f.y-f.r,2*f.r,2*f.r);}
 if(game.key==='brush')for(const s of game.spots)if(s.value>.5){ctx.globalAlpha=s.value*.8;line([[s.x-13,s.y+4],[s.x,s.y-4],[s.x+10,s.y+2]],'#fff1c6',2);}ctx.globalAlpha=1;
 if(game.wrapped){ctx.save();ctx.translate(455,505);ctx.rotate(-.1);for(let i=0;i<Math.ceil(game.wrapped*5);i++){ctx.fillStyle=i%2?'#eee9cf':'#fff8df';ctx.fillRect(-30,-23+i*9,60,12);ctx.strokeStyle='#d5d0b7';ctx.lineWidth=1;ctx.strokeRect(-30,-23+i*9,60,12);}ctx.restore();}
 if(game.plastered){ctx.save();ctx.translate(455,503);ctx.rotate(-.28);ctx.fillStyle='#ecd0a0';ctx.beginPath();ctx.roundRect(-37,-16,74,32,12);ctx.fill();ctx.fillStyle=patterns[game.pattern].color;ctx.translate(-14,-14);ctx.scale(.55,.55);ctx.fill(new Path2D(patterns[game.pattern].path));ctx.restore();}
 if(game.patient.id==='kotten'&&!reward)for(const s of game.leaves)if(s.value<1)leaf(s.x,s.y);
 if(game.mood>45){const [x,y]=anchor.mouth;ctx.strokeStyle='#624d3c';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(x-10,y+10);ctx.quadraticCurveTo(x,y+20,x+10,y+10);ctx.stroke();}
 if(game.brushed.length>25)for(let i=0;i<4;i++){const x=400+i*65,y=350+i%2*70;ctx.globalAlpha=.4+Math.sin(t*3+i)*.25;line([[x-5,y],[x+5,y]],'#fff8d2',2);line([[x,y-5],[x,y+5]],'#fff8d2',2);}ctx.globalAlpha=1;
 if(reward){ctx.fillStyle='#d9a95c';ctx.font='bold 24px Trebuchet MS';ctx.textAlign='center';ctx.fillText('Tack för hjälpen!',500,100);}
}
function hints(t){const a=game.action;if(!a||game.complete||['reward','reception'].includes(game.phase))return;const target=game.target,pulse=reduced?1:1+Math.sin(t*4)*.05;ctx.save();ctx.strokeStyle='#fffbea';ctx.lineWidth=4;ctx.setLineDash([7,7]);const rings=['scrub','leaves'].includes(a.mode)?game.spots.filter(s=>s.value<1).map(s=>[s.x,s.y,a.mode==='scrub'?25:31]):[[target.x,target.y,a.mode==='wrap'?66:37]];for(const [x,y,r]of rings){ctx.shadowColor='#4b887a';ctx.shadowBlur=6;ctx.beginPath();ctx.arc(x,y,r*pulse,0,Math.PI*2);ctx.stroke();}ctx.shadowBlur=0;ctx.setLineDash([]);
 if(['pull','leaves'].includes(a.mode)){const p=a.mode==='pull'?target:game.spots.find(s=>s.value<1);if(p)line([[p.x+40,p.y],[p.x+40,p.y-60],[p.x+29,p.y-48],[p.x+40,p.y-60],[p.x+51,p.y-48]],'#fffbea',4);}
 if(a.mode==='wrap'){ctx.beginPath();ctx.arc(target.x,target.y,65,.1,4.8);ctx.strokeStyle='#77b9a0';ctx.lineWidth=7;ctx.stroke();line([[target.x+4,target.y-49],[target.x+7,target.y-65],[target.x-9,target.y-66]],'#77b9a0',5);}
 if(a.mode==='scrub')for(const s of game.spots){if(s.value>=1)continue;ctx.globalAlpha=1-s.value;if(['clean','earclean'].includes(game.key))ellipse(s.x,s.y,14,10,'#a58a61');else if(game.key==='soap')ellipse(s.x,s.y,8,8,'#d8b8ce80');else if(['towel','dryer','wet'].includes(game.key)){ctx.fillStyle='#77b7cb';ctx.beginPath();ctx.moveTo(s.x,s.y-10);ctx.quadraticCurveTo(s.x+14,s.y+13,s.x,s.y+14);ctx.quadraticCurveTo(s.x-14,s.y+13,s.x,s.y-10);ctx.fill();}else if(game.key==='brush')line([[s.x-10,s.y],[s.x-4,s.y-8],[s.x+3,s.y+2],[s.x+9,s.y-5]],'#b69b72',3);}ctx.restore();
}
function frame(now){raf=requestAnimationFrame(frame);frameDuration=frameDuration*.9+(now-lastFrame)*.1;lastFrame=now;if(document.hidden||$('game').hidden||!ready)return;if(game.pointer.down){accrue();if(game.key==='heart'&&game.selected==='heart'&&!game.complete&&Math.hypot(game.pointer.x-game.target.x,game.pointer.y-game.target.y)<70&&now-lastHeart>680){lastHeart=now;fx('heart');burst(game.target.x,game.target.y,'#dc9c96',2);}}if(now-lastDraw<1000/45)return;const dt=Math.min(.1,(now-lastDraw)/1000);lastDraw=now;ctx.clearRect(0,0,1000,700);drawPet(now/1000);if(game.phase==='bath')tub(true);hints(now/1000);for(const p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=150*dt;ctx.globalAlpha=Math.max(0,Math.min(1,p.life));ellipse(p.x,p.y,p.size,p.size*.7,p.color);}ctx.globalAlpha=1;particles=particles.filter(p=>p.life>0);if(game.pointer.down&&game.selected&&!game.complete){const im=toolImages.get(game.selected);if(im?.complete){ctx.save();ctx.translate(game.pointer.x,game.pointer.y);ctx.rotate(-.2);ctx.drawImage(im,-34,-36,76,76);ctx.restore();}}if(now>floatUntil)$('floatText').classList.remove('show');}
function openBook(){cancel();$('bookIntro').textContent=count()===8?'Alla åtta vänner mår bra! Du kan hälsa på dem och spela igen.':`${count()} av 8 vänner har fått hjälp. Välj en vän att ta hand om.`;$('bookGrid').innerHTML=patients.map(p=>`<article class="book-card ${saved[p.id]?'':'waiting'}"><img src="${ASSETS+p.id}.webp" alt="${p.name}, ${p.kind.toLowerCase()}" loading="lazy"><h3>${p.name}</h3><span class="status">${saved[p.id]?'Frisk & glad · Behandlad':'Väntar på din hjälp'}</span><p>${p.problem}</p><button data-patient="${p.id}">${saved[p.id]?'Hälsa på igen':'Ta emot '+p.name}</button></article>`).join('');$('bookDialog').showModal();}
$('play').onclick=()=>{unlock();receive(patients.find(p=>!saved[p.id])?.id||'bella');};
$('next').onclick=()=>{unlock();if(!ready)return;if(game.phase==='reward'){receive(patients.find(p=>!saved[p.id])?.id||patients[(patients.indexOf(game.patient)+1)%patients.length].id);return;}if(game.next()){noticedCompletion=false;if(game.phase==='reward'){savePatient();fx('win');burst(500,220,'#deb565',60);}render();}};
$('tools').onclick=e=>{const b=e.target.closest('[data-tool]');if(b)choose(b.dataset.tool);};
$('patterns').onclick=e=>{const b=e.target.closest('[data-pattern]');if(!b||game.complete)return;game.pattern=Number(b.dataset.pattern);document.querySelectorAll('[data-pattern]').forEach(el=>{el.classList.toggle('selected',el===b);el.setAttribute('aria-pressed',String(el===b));});fx();};
document.addEventListener('pointerdown',down);document.addEventListener('pointermove',move,{passive:false});document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(e.key))return;e.preventDefault();unlock();if(!game.selected&&game.action)choose(game.action.tool);accrue();if([' ','Enter'].includes(e.key)&&!game.pointer.down){holdClock=performance.now();game.down(game.pointer.x,game.pointer.y);}let {x,y}=game.pointer;if(e.key==='ArrowLeft')x-=12;if(e.key==='ArrowRight')x+=12;if(e.key==='ArrowUp')y-=12;if(e.key==='ArrowDown')y+=12;game.move(Math.max(0,Math.min(1000,x)),Math.max(0,Math.min(700,y)));feedback();});canvas.addEventListener('keyup',e=>{if([' ','Enter'].includes(e.key)){accrue();game.up();feedback();}});
$('book').onclick=openBook;$('closeBook').onclick=()=>$('bookDialog').close();$('bookGrid').onclick=e=>{const b=e.target.closest('[data-patient]');if(b){$('bookDialog').close();unlock();receive(b.dataset.patient);}};
$('restart').onclick=()=>{cancel();$('restartDialog').showModal();};$('cancelRestart').onclick=()=>$('restartDialog').close();$('confirmRestart').onclick=()=>{$('restartDialog').close();receive(game.patient.id);};
$('sound').onclick=()=>{unlock();soundOn=!soundOn;$('sound').setAttribute('aria-pressed',String(soundOn));$('sound').querySelector('span').textContent='Ljud '+(soundOn?'på':'av');if(soundOn)fx();};$('music').onclick=()=>{unlock();musicOn=!musicOn;updateMusic();};
function exit(){if(parent!==window)parent.postMessage({type:'fp-clinic-close'},location.origin);else location.href='../../index.html';}
$('exit').onclick=exit;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('bookDialog').open&&!$('restartDialog').open)exit();});window.addEventListener('blur',cancel);window.addEventListener('resize',cancel);document.addEventListener('visibilitychange',()=>{cancel();holdClock=performance.now();if(document.hidden)audio?.suspend().catch(()=>{});else audio?.resume().catch(()=>{});updateMusic();});window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);clearInterval(musicTimer);audio?.close().catch(()=>{});});updateCount();raf=requestAnimationFrame(frame);
})();
