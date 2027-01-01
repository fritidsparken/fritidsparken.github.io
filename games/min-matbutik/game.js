import {GOODS,SHELF_GOODS,total,canAdd} from './logic.js';
import {START_MONEY,WAGE,restoreProfile,settle,SHELF_X,route,advance,makeBelt,stepBelt,beltReady} from './simulation.js';
import {ArtRenderer,shelfSlots} from './art-renderer.js?v=scen-20270101-1';
import {SCAN_SECONDS,checkoutPose} from './presentation.js';
const $=id=>document.getElementById(id),panel=$('panel'),canvas=$('world');const SAVE_KEY='min-matbutik-3d-v1';let raw={};try{raw=JSON.parse(localStorage.getItem(SAVE_KEY))||{}}catch{}
let profile=restoreProfile(raw),mode='menu',phase='walk',basket=profile.basket.slice(),hasCart=profile.cartTaken,selectedShelf=0,pick=null,keys={},stick={x:0,y:0},path=[],arrival=null,near={kind:'cart'},elapsed=0,last=performance.now(),toastTimer,audio;
let player={x:-8,z:7.8,angle:0,distance:0,speed:0,moving:false},receiptItems=[],belt=[],scanned=0,scanBusy=false,clock=0,beltMotion=0,beltMoving=false,sessionPaid=false,ready=false;
document.querySelectorAll('.modecard').forEach(b=>b.disabled=true);
const renderer=new ArtRenderer(canvas);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
function save(){if(team)return;profile.basket=basket.slice();profile.cartTaken=hasCart;try{localStorage.setItem(SAVE_KEY,JSON.stringify(profile))}catch{}}
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2300)}
function sound(freq=600,duration=.09){if(!profile.sound)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=freq;o.connect(g);g.connect(globalThis.FPGameAudio?.output(audio) || audio.destination);g.gain.setValueAtTime(.0001,audio.currentTime);g.gain.linearRampToValueAtTime(.042,audio.currentTime+.004);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.start();o.stop(audio.currentTime+duration)}catch{}}
// Local ElevenLabs recordings; the game never calls a voice service or needs an API key.
const voiceFiles=['cashier-question.mp3','customer-yes.mp3'];
const voiceData=Promise.all(voiceFiles.map(f=>fetch('./assets/'+f).then(r=>{if(!r.ok)throw Error('Voice unavailable');return r.arrayBuffer();}))).catch(()=>null);
let voiceBuffers=[],voiceSource=null,dialogueLine=-1;
function stopVoice(){if(voiceSource){try{voiceSource.stop();}catch{}voiceSource=null;}}
async function prepareVoices(){try{audio??=new(window.AudioContext||window.webkitAudioContext)();await audio.resume();const data=await voiceData;if(data&&!voiceBuffers.length)voiceBuffers=await Promise.all(data.map(b=>audio.decodeAudioData(b.slice(0))));}catch{}}
function speakLine(index){stopVoice();if(!profile.sound||document.hidden||!voiceBuffers[index]||!audio)return;voiceSource=audio.createBufferSource();voiceSource.buffer=voiceBuffers[index];voiceSource.connect(globalThis.FPGameAudio?.output(audio) || audio.destination);voiceSource.start();}
function btn(text,act,cls='primary',disabled=false){return `<button class="${cls}" data-act="${act}" ${disabled?'disabled':''}>${text}</button>`}
function objective(title,text){if($('objectiveTitle').textContent!==title)$('objectiveTitle').textContent=title;if($('objectiveText').textContent!==text)$('objectiveText').textContent=text}
function hud(){document.body.dataset.mode=mode;document.body.dataset.phase=phase; $('wallet').textContent=profile.wallet+' kr';$('menuMoney').textContent=`Dina pengar: ${profile.wallet} kr · Lön: ${WAGE} kr per kund`;$('cartCount').textContent=mode==='work'?`${profile.customers} kunder hjälpta`:`${basket.length} ${basket.length===1?'vara':'varor'}`;$('cartValue').textContent=mode==='work'?`Lön +${WAGE} kr`:total(basket)+' kr';$('checkoutShortcut').hidden=mode!=='shop'||!basket.length||phase!=='walk';$('sound').textContent=profile.sound?'♫':'♪';$('shelfItems').hidden=phase!=='shelf'||mode!=='shop';document.body.classList.toggle('shelf-view',phase==='shelf'&&mode==='shop');document.body.classList.toggle('checkout-view',mode==='work'||(mode==='shop'&&!['walk','shelf'].includes(phase)));document.body.classList.toggle('shopping-view',mode==='shop'&&phase==='walk');}
function closePanel(){panel.hidden=true;panel.innerHTML='';keys={};stick.x=stick.y=0;}
function sheet(html){keys={};stick.x=stick.y=0;path=[];arrival=null;panel.innerHTML=`<section class="sheet" role="dialog" aria-modal="true">${html}</section>`;panel.hidden=false;panel.querySelector('button')?.focus()}
function head(title,text=''){return `<div class="sheethead"><h2>${title}</h2><button class="close" data-act="close" aria-label="Stäng">×</button></div><p>${text}</p>`}
function syncShelf(){const r=renderer.layout({mode,phase,player});Object.assign($('shelfItems').style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});}
function resize(){renderer.setSize(innerWidth,innerHeight);syncShelf();if(phase==='shelf')renderShelf();}addEventListener('resize',resize);resize();
function openShelf(index){if(!hasCart){toast('Ta en kundvagn vid entrén först.');return}phase='shelf';selectedShelf=index;path=[];arrival=null;pick=null;player.moving=false;keys={};stick.x=stick.y=0;renderShelf();objective(['Frukt & grönt','Kylen','Skafferi & bröd'][index],'Tryck direkt på varan på hyllan. Du ser när den läggs i vagnen.');hud();}
function renderShelf(){syncShelf();const slots=shelfSlots(selectedShelf,renderer.rect.portrait);$('shelfItems').innerHTML=slots.map((slot,k)=>{const id=SHELF_GOODS[selectedShelf][k],g=GOODS[id],inStock=profile.stock[id]&&pick?.slot!==k,afford=canAdd(basket,id,profile.wallet);return `<button class="shelf-product ${inStock?'':'empty'}" data-act="pick:${k}" aria-label="${inStock?'Plocka':'Slut på'} ${g.name}, ${g.price} kronor" style="left:${slot.x*100}%;top:${slot.y*100}%;width:${slot.w*100}%;height:${slot.h*100}%" ${!inStock||!afford||pick?'disabled':''}><span class="shelf-food" style="background-image:url(${renderer.productURLs[id]});background-position:center bottom"></span><span class="shelf-price">${g.name} <b>${inStock?g.price+' kr':'Tomt'}</b></span></button>`}).join('');}
function startPick(slotIndex){if(phase!=='shelf'||pick)return;const id=SHELF_GOODS[selectedShelf]?.[slotIndex];if(!profile.stock[id])return;if(!canAdd(basket,id,profile.wallet)){toast('Pengarna räcker inte. Jobba i kassan för att tjäna mer.');return}const slot=shelfSlots(selectedShelf,renderer.rect.portrait)[slotIndex];pick={id,t:0,x:slot.x+slot.w/2,y:slot.y+slot.h*.45,slot:slotIndex};renderShelf();$('shelfItems').children[slotIndex].classList.add('picked');sound(480);}
function finishPick(){profile.stock[pick.id]=false;basket.push(pick.id);toast(GOODS[pick.id].name+' ligger i vagnen');pick=null;save();hud();renderShelf();sound(720);}
function leaveShelf(){if(pick){toast('Vänta tills varan ligger i vagnen.');return}phase='walk';objective('Fortsätt upptäcka butiken','Alla gångar är öppna. Kylen finns längst bak, över tvärgången.');hud();}
function goTo(x,z,callback){const next=route(player,{x,z});if(!next.length&&Math.hypot(x-player.x,z-player.z)>.7){toast('Tryck på den fria gången bredvid hyllan.');return}path=next;arrival=callback;if(!path.length){arrival?.();arrival=null;}}
function start(which){if(!ready)return;stopVoice();prepareVoices();if(pick){toast('Vänta tills varan ligger i vagnen.');return}if(which==='shop'&&profile.restockPending){profile.stock=GOODS.map((_,id)=>!profile.basket.includes(id));profile.restockPending=false;}closePanel();mode=which;phase='walk';pick=null;path=[];arrival=null;keys={};stick={x:0,y:0};player={x:-8,z:7.8,angle:0,distance:0,speed:0,moving:false};basket=profile.basket.slice();hasCart=profile.cartTaken;belt=[];receiptItems=[];scanned=0;scanBusy=false;sessionPaid=false;$('menu').hidden=true;$('hud').hidden=false;$('modeTitle').textContent=which==='shop'?'HANDLA I DIN EGEN TAKT':'DITT PASS I KASSAN';if(which==='work')nextCustomer();else objective(hasCart?'Vad vill du handla?':'Börja med en kundvagn',hasCart?'Tryck på en hylla eller gå runt. Du kan också gå bakom hyllorna till kylen.':`Ta en vagn vid entrén. Du har ${profile.wallet} spelkronor.`);sound(540);hud();}
function nextCustomer(){if(team){phase="waiting";hud();return}phase='waiting';clock=0;scanBusy=false;scanned=0;sessionPaid=false;const pool=GOODS.map((_,id)=>id);for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}receiptItems=pool.slice(0,3+Math.floor(Math.random()*3));belt=[];objective('En kund kommer till kassan',`Du får ${WAGE} kr i lön när du har skannat alla varor och tagit betalt.`);hud();}
function beginCheckout(linked=false){
 if(team&&!linked){
   if(stockMask!==7)return toast('Vänta tills alla tre hyllor är påfyllda.');
   if(basket.length)team.act([1,...basket]);else toast('Välj varor först.');
   return;
 }
 if(mode==='shop'&&!basket.length){toast('Välj några varor först.');return}receiptItems=mode==='shop'?basket.slice():receiptItems;phase='scanning';belt=makeBelt(receiptItems);scanned=0;scanBusy=false;clock=0;sessionPaid=false;objective(mode==='work'?'Varorna rullar fram':'Lägg varorna på bandet',mode==='work'?'Bandet för fram nästa vara till skannern.':'Följ kassörskans händer när varorna skannas och packas.');hud();}
function scan(){if(team&&mode==='shop'&&scanned>=approved)return;if(phase!=='scanning'||scanBusy||!beltReady(belt,scanned))return;scanBusy=true;belt[scanned].scan=.001;objective('Skannar '+GOODS[receiptItems[scanned]].name,`${scanned+1} av ${receiptItems.length} varor`);}
function pay(){if(team){if(mode==='shop'&&phase==='payment')team.act([3]);return}if(phase!=='payment'||sessionPaid)return;if(!settle(profile,mode,receiptItems)){toast('Pengarna räcker inte. Ta bort en vara ur vagnen.');return}sessionPaid=true;phase='complete';if(mode==='shop'){basket=[];hasCart=false;}save();hud();sound(900,.22);setTimeout(()=>sound(1150,.18),150);sheet(`<div class="success"><div class="star">✦</div><span class="eyebrow">${mode==='shop'?'Betalningen är klar':'Bra jobbat i kassan'}</span><h2>${mode==='shop'?'Tack för ditt köp!':`Du tjänade ${WAGE} kr!`}</h2><p>Dina pengar: <b>${profile.wallet} kr</b>${mode==='work'?'<br>Lönen går att handla för direkt.':''}</p></div><div class="receipt"><b>MIN MATBUTIK</b>${receiptItems.map(i=>`<div class="line"><span>${GOODS[i].name}</span><span>${GOODS[i].price} kr</span></div>`).join('')}<div class="line sum"><span>Betalat med kort</span><span>${total(receiptItems)} kr</span></div>${mode==='work'?`<div class="line"><span>Din lön</span><b>+${WAGE} kr</b></div>`:''}</div><div class="sheetfooter">${btn(mode==='shop'?'Jobba och tjäna pengar':'Handla för pengarna',mode==='shop'?'work':'shop','secondary')}${btn(mode==='shop'?'Handla igen':'Nästa kund',mode==='shop'?'shop':'next')}</div>`);}
function showCart(){if(pick){toast('Vänta tills varan ligger i vagnen.');return}if(mode==='work'){sheet(head('Dina pengar',`Du har ${profile.wallet} kr. Du har tjänat ${profile.salary} kr i lön och hjälpt ${profile.customers} kunder.`)+btn('Fortsätt jobba','close'));return}sheet(head('Din kundvagn',`Dina pengar: ${profile.wallet} kr · Kvar efter köpet: ${profile.wallet-total(basket)} kr`)+GOODS.map((g,i)=>{const n=basket.filter(id=>id===i).length;return n?`<div class="cartrow"><span>${n} ×</span><strong>${g.name}</strong><span>${n*g.price} kr</span><button data-act="remove:${i}" aria-label="Lämna tillbaka ${g.name}" ${!['walk','shelf'].includes(phase)?'disabled':''}>−</button></div>`:''}).join('')+`<div class="sheetfooter"><b>${total(basket)} kr</b>${btn('Till kassan','walkCheckout','primary',!basket.length||!['walk','shelf'].includes(phase))}</div>`);}
function context(){if(phase==='shelf')return {kind:'back'};if(phase==='payment')return {kind:'pay'};if(phase==='complete')return {kind:'complete'};if(mode==='work')return {kind:phase==='scanning'?'scan':'wait'};if(phase!=='walk')return {kind:'wait'};if(!hasCart&&Math.hypot(player.x+8,player.z-7.2)<2.4)return {kind:'cart'};if(hasCart&&Math.hypot(player.x-3,player.z-8)<2.1)return {kind:'checkout'};if(Math.abs(player.x)<3.4&&player.z< -5.3)return {kind:'fridge'};for(let i=0;i<3;i++)if(Math.abs(player.x-SHELF_X[i])<3.1&&player.z>-4.4&&player.z<2.9)return {kind:'shelf',index:i};return {kind:'walk'};}
function interact(){near=context();if(near.kind==='cart'){hasCart=true;save();hud();sound(400);objective('Välj dina favoriter','Gå fram till en hylla eller kylen. Tryck på en vara i närbilden för att plocka den.');toast('Kundvagnen är din!');}else if(near.kind==='shelf')openShelf(near.index);else if(near.kind==='fridge')openShelf(1);else if(near.kind==='checkout')beginCheckout();else if(near.kind==='back')leaveShelf();else if(near.kind==='scan')scan();else if(near.kind==='pay')pay();else if(near.kind==='walk')toast('Tryck på en hylla för att gå dit, eller på golvet för att gå runt.');}
function act(action){const [key,arg]=action.split(':');
 if(team){
   if(key==='home')return team.leave();
   if(key==='stock')return team.act([0,Number(arg)]);
   if(mode==='work'&&stockMask!==7){stockRoom();return}
   if(key==='help')return toast(mode==='shop'?'Ta en vagn, välj varor och gå till kassan.':'Skanna kompisens varor när de kommer fram.');
   if(key==='cart'&&mode==='work')return team.board();
 }
 if(key==='shop'||key==='work'){start(key);return}if(key==='home'){stopVoice();pick=null;closePanel();mode='menu';phase='walk';keys={};stick={x:0,y:0};path=[];$('menu').hidden=false;$('hud').hidden=true;save();hud();}else if(key==='close')closePanel();else if(key==='interact')interact();else if(key==='cart')showCart();else if(key==='pick')startPick(Number(arg));else if(key==='sound'){profile.sound=!profile.sound;if(!profile.sound)stopVoice();else prepareVoices();save();hud();}else if(key==='remove'&&['walk','shelf'].includes(phase)){const n=basket.indexOf(Number(arg));if(n>=0){basket.splice(n,1);profile.stock[Number(arg)]=!basket.includes(Number(arg));}save();hud();showCart();if(phase==='shelf')renderShelf();}else if(key==='walkCheckout'){if(pick)return;if(!basket.length||!['walk','shelf'].includes(phase))return;closePanel();phase='walk';hud();goTo(3,8,()=>{objective('Du är framme vid kassan','Lägg upp varorna på bandet när du är redo.');});}else if(key==='next'){closePanel();nextCustomer();}else if(key==='help'){sheet(head('Så spelar du')+`<p><b>Handla:</b> ta en vagn, gå till en hylla eller till kylen längst bak. Tryck direkt på en vara för att plocka den. Gå till kassan och betala.</p><p><b>Jobba:</b> varorna rullar in från vänster. Skanna när nästa vara nått skannern. Ta betalt efter sista varan och få ${WAGE} kr i lön.</p><p>Du börjar med ${START_MONEY} spelkronor. Pengar, kundvagn och lön sparas på den här enheten. Inga riktiga pengar används.</p><div class="help-keys"><div><b>Gå</b>WASD, piltangenter, joystick eller tryck på golvet.</div><div><b>Gör något</b>E, mellanslag eller den gula knappen.</div></div>${btn('Fortsätt spela','close')}`);}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&!b.disabled)act(b.dataset.act);});
addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','w','a','s','d','W','A','S','D','e','E','Escape'].includes(e.key))return;e.preventDefault();if(e.key==='Escape'){if(phase==='complete')return;if(team&&mode==='work'&&stockMask!==7)team.board();else if(!panel.hidden)closePanel();else if(phase==='shelf')leaveShelf();else act('home');return}if(!panel.hidden||mode==='menu')return;keys[e.key.toLowerCase()]=true;if(!e.repeat&&['e',' '].includes(e.key.toLowerCase()))interact();});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);addEventListener('blur',()=>{keys={};stick={x:0,y:0};});document.addEventListener('visibilitychange',()=>{keys={};stick={x:0,y:0};last=performance.now();});
let joyPointer=null;const joy=$('joystick');function joyMove(e){if(e.pointerId!==joyPointer)return;const r=joy.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,l=Math.max(32,Math.hypot(dx,dy));stick={x:dx/l,y:dy/l};$('stick').style.transform=`translate(${stick.x*32}px,${stick.y*32}px)`;path=[];arrival=null;}joy.addEventListener('pointerdown',e=>{joyPointer=e.pointerId;joy.setPointerCapture(e.pointerId);joyMove(e)});joy.addEventListener('pointermove',joyMove);function joyEnd(){joyPointer=null;stick={x:0,y:0};$('stick').style.transform='';}joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);
let pointerDown;canvas.addEventListener('pointerdown',e=>pointerDown={x:e.clientX,y:e.clientY});canvas.addEventListener('pointerup',e=>{if(!pointerDown||Math.hypot(e.clientX-pointerDown.x,e.clientY-pointerDown.y)>12||mode==='menu'||!panel.hidden)return;if(phase==='scanning'){scan();return}if(phase==='payment'){pay();return}if(mode!=='shop'||phase!=='walk')return;const hit=renderer.hit(e.clientX,e.clientY);if(!hit)return;if(hit.kind==='shelf'){if(!hasCart){toast('Ta en kundvagn först.');return}const x=SHELF_X[hit.index],side=player.x<x?-1:1;goTo(x+side*2.6,Math.max(-2.8,Math.min(1.5,player.z)),()=>openShelf(hit.index));}else if(hit.kind==='fridge'){goTo(0,-6.8,()=>openShelf(1));}else if(hit.kind==='cart'){goTo(-8,7.5,()=>{if(!hasCart)interact();else showCart();});}else if(hit.kind==='checkout')act('walkCheckout');else goTo(hit.x,hit.z);});
function update(dt){elapsed+=dt;player.moving=false;if(mode!=='menu'&&panel.hidden){if(mode==='shop'&&phase==='walk'){const input={x:(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+stick.x,z:(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+stick.y};if(Math.hypot(input.x,input.z)>.08)arrival=null;let moved=false;for(let left=dt;left>0;left-=.04){moved=advance(player,path,input,Math.min(.04,left))>0||moved;}player.moving=moved;if(!path.length&&arrival){const fn=arrival;arrival=null;fn();}}
 if(pick){pick.t+=dt;if(pick.t>=1.25)finishPick();}
 clock+=dt;if(!team&&mode==='work'&&phase==='waiting'&&clock>1.1)beginCheckout();
 if(phase==='scanning'){if(team&&mode==='shop'&&scanned>=approved)objective('I kassan','Din kompis skannar varorna.');beltMoving=stepBelt(belt,scanned,dt);if(beltMoving)beltMotion+=dt*.15;if(scanBusy){const item=belt[scanned];item.scan+=dt/SCAN_SECONDS;const pose=checkoutPose(item.scan,renderer.rect.portrait);objective(pose.stage+' '+GOODS[item.id].name,`${scanned+1} av ${receiptItems.length} varor · ${total(receiptItems.slice(0,scanned))} kr`);if(item.scan>.43&&!item.beep){item.beep=true;sound(1050);}if(item.scan>=1){item.done=true;scanBusy=false;scanned++;clock=0;
 if(team&&mode==='work')team.act([2,scanned]);
 if(team&&mode==='work'&&scanned===receiptItems.length){phase='waiting';objective('Alla varor skannade','Vänta på att din kompis betalar.');hud()}
 else if(scanned===receiptItems.length){phase=mode==='work'?'dialogue':'payment';dialogueLine=-1;objective(mode==='work'?'Alla varor är packade':'Dags att betala',mode==='work'?`Ta betalt för att få ${WAGE} kr i lön.`:`${total(receiptItems)} kr dras från dina ${profile.wallet} kr.`);hud();}else objective('Nästa vara rullar fram',`${scanned} av ${receiptItems.length} skannade · ${total(receiptItems.slice(0,scanned))} kr`);}}else if(mode==='shop'&&beltReady(belt,scanned)&&clock>.3)scan();}}
 if(phase==='dialogue'){const line=clock<1.85?0:1;if(line!==dialogueLine){dialogueLine=line;speakLine(line);}objective(clock<1.85?'Kassörskan: Var det bra så?':'Kunden: Ja',clock<1.85?'Kassörskan frågar kunden.':'Kunden nickar.');if(clock>=3.4){phase='payment';objective('Alla varor är packade','Ta betalt för att avsluta kundens köp.');hud();}}
 near=context();let label={cart:'Ta kundvagnen',shelf:'Titta på hyllan',fridge:'Öppna kylen',checkout:'Lägg upp varorna',back:pick?'Lägger i vagnen…':'Tillbaka till butiken',scan:scanBusy?'Skannar…':beltReady(belt,scanned)?'Skanna nästa vara':'Bandet rullar…',pay:mode==='work'?'Ta betalt':'Betala med kort',wait:'Kassören tar hand om varorna…',walk:'Gå till en hylla',complete:'Köpet är klart'}[near.kind];const disabled=['wait','complete'].includes(near.kind)||(near.kind==='scan'&&(scanBusy||!beltReady(belt,scanned)))||(near.kind==='back'&&!!pick);if($('interact').dataset.label!==label){$('interact').dataset.label=label;$('interact').innerHTML='<kbd>E</kbd>'+label;}$('interact').disabled=disabled;
 renderer.render({mode,phase,dialogueTime:clock,player,hasCart,basket,t:elapsed,near,destination:path.at(-1),receiptItems,belt,scanned,scanBusy,beltMotion,beltMoving,selectedShelf,pick});}
function frame(now){const dt=document.hidden?0:Math.min((now-last)/1000,.05);last=now;if(!document.hidden&&mode!=='menu')update(dt);requestAnimationFrame(frame);}
try{await renderer.load();ready=true;document.querySelectorAll('.modecard').forEach(b=>b.disabled=false);$('loading').hidden=true;hud();requestAnimationFrame(frame);}catch(e){$('loading').textContent='Bilderna kunde inte laddas. Ladda om sidan.';console.error(e);}

// The cashier restocks all three sections, then scans the other player's basket.
let team=null,ownProfile,stockMask=0,approved=0;
function stockRoom(){
  const products=['Frukt & grönt','Mejeri & kyl','Bröd & skafferi'];
  sheet('<span class="eyebrow">Ditt pass i butiken</span><h2>Fyll på hyllorna</h2><p>Din kompis tar en vagn. Öppna alla tre avdelningar så att ni kan handla klart.</p>'+
    products.map((name,i)=>'<div class="cartrow"><span>'+['🍎','🥛','🥖'][i]+'</span><strong>'+name+'</strong>'+btn(stockMask&(1<<i)?'✓ Klart':'Fyll på','stock:'+i,'secondary',!!(stockMask&(1<<i)))+'</div>').join(''));
}
function receiveStore([mask,count,...items]){
  if(!team)return;
  stockMask=mask;approved=count;
  if(!items.length){
    if(mode==='work'){
      if(mask===7){closePanel();objective('Kassan är öppen','Väntar på att din kompis ska lägga varorna på bandet.')}
      else stockRoom();
    }else{
      profile.stock=GOODS.map((_,id)=>!!(mask&(1<<(Math.floor(id/4)%3)))&&!basket.includes(id));
      if(phase==='shelf')renderShelf();
      if(mask===7)toast('Alla hyllor är påfyllda!');
    }
    return;
  }
  if(mode==='work'&&scanned===items.length&&phase==='waiting'){if(count<scanned)team.act([2,count+1]);return}
  if(phase!=='scanning'&&phase!=='payment'){
    closePanel();receiptItems=items;basket=mode==='shop'?items:[];beginCheckout(true);
  }
  if(mode==='work'&&scanned>count)team.act([2,count+1]);
}
function enterStore(session){
  team=session;ownProfile=profile;
  profile=restoreProfile({sound:profile.sound});
  profile.stock.fill(false);stockMask=approved=0;
  start((team.host===team.id)===(team.track==='shop')?'shop':'work');
  if(mode==='work')stockRoom();
  else objective('Du handlar · Ta en vagn','Din kompis fyller hyllorna och öppnar kassan.');
}
if(ready)window.FPTogether?.register({
  button:$('shopTogether'),game:'min-matbutik',
  tracks:[{id:'shop',label:'Handla'},{id:'work',label:'Hyllor och kassa'}],
  start:enterStore,act:receiveStore,
  stop(){
    if(!team)return;
    profile=ownProfile;basket=profile.basket.slice();hasCart=profile.cartTaken;
    team=null;act('home');
  }
});
