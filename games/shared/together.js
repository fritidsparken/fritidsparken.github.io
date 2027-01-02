// One temporary room per tab. Credentials and game data stay in memory.
(()=>{
'use strict';
const endpoint='wss://fritidsparken-github-io.th8kdfmyr7.workers.dev/together/';
const settings=import('./together-settings.mjs?v=motor1').catch(()=>null);
const namePicker=import('./player-name.js?v=namn1').then(()=>globalThis.FPPlayerName).catch(()=>null);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const random=a=>Math.floor(Math.random()*a.length);
const button=(id,label,style='',attrs='')=>`<button type="button" class="${style}" data-act="${id}" ${attrs}>${label}</button>`;
const option=(id,label,selected)=>`<option value="${escape(id)}"${id===selected?' selected':''}>${escape(label)}</option>`;
const personIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 5 0 0 1 14 0v1M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 4 5v1"/></svg>';
const reasons={
 missing:'Hittar inget rum med den koden. Kolla koden och att ni har valt samma spel.',
 full:'Rummet är fullt. Be en kompis skapa ett nytt rum.',
 locked:'Rummet är låst eller så har spelet redan börjat.',
 kicked:'Värden tog bort dig ur rummet.',
 expired:'Rummet har stängts. Starta ett nytt för att spela igen.',
 settings:'Välj bana och antal spelare igen.',
 slow:'Alla hann inte ladda banan. Välj en annan bana eller försök igen.',
 alone:'Du är ensam kvar. Bjud in en kompis för att spela igen.',
 invalid:'Resultatet gick inte att läsa. Försök igen.',
 network:'Kan inte öppna rummet. Kontrollera uppkopplingen och försök igen.'
};
const pretty=code=>code.slice(0,4)+' '+code.slice(4);
const clean=code=>code.toUpperCase().replace(/[\s-]/g,'');
const duration=ms=>Math.floor(ms/60000)+':'+(Math.floor(ms%60000/10)/100).toFixed(2).padStart(5,'0').replace('.',',');
function register(adapter){
 const {game,tracks}=adapter;
 const swing=game==='empire-swing',golf=game==='minigolf',wash=game==='hogtryckstvatten';
 const race=['midnight-syndicate','rift-atv','downhill','kart-racing','fjallglod','monster-truck-legends','vattenparken'].includes(game);
 const free=()=>state?.track==='park'||state?.track==='free';
 const team=()=>wash||rules?.team||free();
 let disposed=false;
 const host=document.createElement('div');
 host.id='fp-together';
 const root=host.attachShadow({mode:'open'}),$=selector=>root.querySelector(selector);
 root.innerHTML=`<link rel="stylesheet" href="/games/shared/together.css?v=namn1">
 <dialog aria-labelledby="fp-title"><div id="panel"></div><div id="note" role="status" hidden></div></dialog>
 <aside hidden class="${wash||game==='4-i-rad'?'wash':race?'race':''}"><button type="button" data-act="board" aria-label="Visa spelare och lämna rum">${personIcon}<b></b></button></aside>
 <div id="toast" role="status" hidden></div>`;
 document.body.append(host);
 const dialog=$('dialog'),panel=$('#panel'),hud=$('aside');
 let data,rules,profile,track,limit,code='',link='',screen='',variant='create',qr=false;
 const nameBox=document.createElement('div');
 let picker=null;
 let socket,token,id,state,session,pending,ready=false,live=false,offset=0,rtt=Infinity,loaded=false;
 let disconnectedAt=0,heartbeat,retry,timeout,ticker,lastSeen=0,noted,sayTimer;
 const poses=new Map();
 const self=()=>state?.players.find(p=>p.id===id);
 const owner=()=>state?.host===id;
 const done=p=>p.score!==null&&(!swing||p.tries>=3);
 const currentTrack=()=>{
   const label=tracks.find(t=>t.id===state?.track)?.label||'';
   return escape((rules?.label?.startsWith('Värdens')?rules.label+' · ':'')+label);
 };
 const selectTrack=which=>`<select id="track" aria-label="Välj bana">${tracks.map(t=>option(t.id,t.label,which)).join('')}</select>`;
 const send=msg=>{if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify(msg))};
 const invites=()=>`https://fritidsparken.se${adapter.path||'/games/'+game+'/'}#rum=${code}`;
 const phrasing=()=>`<div class="phrases">${data.phrases.map((p,i)=>button('say',p,'small',`data-n="${i}"`)).join('')}</div>`;
 function note(message){
   const el=$(dialog.open?'#note':'#toast');
   clearTimeout(noted);
   $('#toast').hidden=$('#note').hidden=true;
   el.textContent=message;el.hidden=false;
   noted=setTimeout(()=>{el.hidden=true},3500);
 }
 function show(type,title,html,close='leave'){
   const same=screen===type&&dialog.open;
   const focus=same?root.activeElement:null;
   const scroll=same?dialog.scrollTop:0;
   screen=type;hud.hidden=true;
   panel.innerHTML=`<header><div class="logo">${personIcon}</div><div><small>${escape(rules?.title||'Fritidsparken')}</small><h2 id="fp-title">${title}</h2></div>
    ${button(close,'×','x',`aria-label="${close==='play'?'Tillbaka till spelet':state?'Lämna rummet':'Stäng'}"`)}</header>${html}`;
   if(!dialog.open){if(session)adapter.onDialog?.();$('#toast').hidden=$('#note').hidden=true;dialog.showModal()}
   if(focus?.dataset.act){
     const next=[...root.querySelectorAll('button[data-act]')].find(el=>el.dataset.act===focus.dataset.act&&el.dataset.id===focus.dataset.id&&el.dataset.n===focus.dataset.n);
     next?.focus({preventScroll:true});
   }
   dialog.scrollTop=scroll;
 }
 function hide(){
   screen='';dialog.close();hud.hidden=true;
 }
 function choose(error=''){
   const join=variant==='join';
   const profileOptions=(list,which)=>list.map((name,i)=>option(i,name,which)).join('');
   show('setup','Spela tillsammans',`
    <p class="desc">${rules.goal}</p>
    <div class="tabs">${button('createTab','Skapa rum',join?'':'on')}${button('joinTab','Gå med',join?'on':'')}</div>
    ${join?`<label>Rumskod<input id="code" placeholder="ABCD 2345" inputmode="text" spellcheck="false" maxlength="12" value="${escape(code)}" autocapitalize="characters" autocomplete="off"></label>`:
    `<div class="row"><label>${rules.label||'Bana'}${selectTrack(track)}</label><label class="cap">Platser<select id="limit">${Array.from({length:rules.max-1},(_,i)=>option(i+2,i+2,limit)).join('')}</select></label></div>`}
    <div id="name-slot"></div>
    <fieldset><legend>Figur och färg</legend><div class="appearance">
    <select id="avatar" aria-label="Din figur">${profileOptions(data.names.map((n,i)=>data.avatars[i]+' '+n),profile.avatar)}</select>
    <div id="colors" aria-label="Välj färg">${data.colors.map((c,i)=>button('color','<i></i>','color',`data-n="${i}" style="--c:${c}" aria-label="${['Turkos','Korall','Gul','Lila','Grön','Rosa','Blå','Orange'][i]}" aria-pressed="${i===profile.color}"`)).join('')}</div></div></fieldset>
    ${error?`<p class="error" role="alert">${error}</p>`:''}
    ${button('connect',join?'Gå med i rummet':'Skapa rum','primary')}
    <footer>Spela med kompisar du känner. Bara de som har koden kan gå med. <a href="/integritet/" target="_blank" rel="noopener">Om spelrum</a></footer>`);
   $('#name-slot').append(nameBox);
 }
 async function open(incoming){
   if(disposed||socket||dialog.open)return;
   const [config,names]=await Promise.all([settings,namePicker]);
   if(disposed||dialog.open||socket)return;
   data=config;rules=data?.games[game];
   if(!rules||!names)return show('error','Spela tillsammans','<p>Spelet behöver internet för att öppna ett rum. Ladda om sidan och försök igen.</p>');
   picker=names.mount(nameBox,{maxLength:16});
   profile??={avatar:random(data.avatars),title:random(data.titles),color:random(data.colors)};
   track=String(adapter.selected?.()??'');if(!rules.tracks.includes(track))track=tracks[0].id;
   limit=rules.max;variant=incoming?'join':'create';code=incoming||'';
   choose();
 }
 const points=n=>n+' '+(n===1?({käglor:'kägla',träffar:'träff'}[rules.unit]||rules.unit||'p'):rules.unit||'p');
 function scoreOf(p){
   if(!p.online&&state.phase!=='results')return 'Ansluter…';
   if(state.phase==='lobby')return p.id===state.host?'Värd':p.ready?'✓ Redo':'Väntar';
   if(state.phase==='prepare')return p.loaded?'✓ Klar':'Laddar…';
   const v=poses.get(p.id);
   if(team())return state.teamTime?'✓ Klart':state.phase==='results'?'–':wash?'Tvättar':p.score!==null?'Framme':'Spelar';
   if(rules.points){
     if(p.score!==null)return rules.points===1?(state.players.every(q=>q.score===p.score)?'Lika':p.score?'Vinst':'Förlust'):points(p.score);
     if(state.phase==='results')return '–';
     if(game==='basket-legends-3d'||game==='skatepark')return points(Math.max(0,Math.floor(v?.[1]||0)));
     return 'Spelar';
   }
   if(swing)return (p.score===null?'':(p.score/10).toFixed(1).replace('.',',')+' m · ')+p.tries+'/3';
   if(p.score!==null)return golf?p.score+' slag':duration(p.score);
   if(state.phase==='results')return 'Ej i mål';
   if(golf)return `Hål ${v?.[1]||state.track} · ${v?.[0]||0} slag`;
   return Math.floor((v?.[0]||0)*100)+' %';
 }
 function list(manage=false){
   const ranked=state.phase==='results'&&!team();
   const arr=state.players.slice();
   if(ranked)arr.sort((a,b)=>a.score===null?Number(b.score!==null):b.score===null?-1:(a.score-b.score)*(swing||rules.points?-1:1));
   return `<ul>${arr.map(p=>{
     const rank=ranked&&p.score!==null?arr.findIndex(q=>q.score===p.score)+1:0;
     return `<li style="--c:${p.color}" class="${p.id===id?'mine':''}">
      ${rank?`<b class="rank">${['🥇','🥈','🥉'][rank-1]||rank}</b>`:''}
      <span class="avatar">${p.avatar}</span><strong>${escape(p.name)}${p.id===id?' <em>(du)</em>':''}</strong>
      <span class="score" data-score="${p.id}">${scoreOf(p)}</span>
      ${manage&&owner()&&p.id!==id?button('kick','×','remove',`data-id="${p.id}" aria-label="Ta bort ${escape(p.name)}"`):''}</li>`;
    }).join('')}</ul>`;
 }
 function lobby(){
   const me=self(),n=state.players.length,ok=n>1&&state.players.every(p=>p.ready&&p.online);
   show('lobby','Väntar på spelare',`
     <div class="ticket"><div><small>Rumskod</small><b id="room-code">${pretty(code)}</b></div>
     ${button('qr','QR-kod','small')}${button('copy','Kopiera länk','small')}</div>
     <div id="qr" hidden></div>
     ${owner()?selectTrack(state.track):`<h3>${currentTrack()}</h3>`}
     <div class="sub"><span>Spelare · ${n}/${state.limit}</span>
     ${owner()?button('lock',state.lock?'🔒 Lås upp':'Lås rummet','small'):(state.lock?'Låst':'')}</div>
     ${list(true)}
     ${owner()?button('start',n<2?'Bjud in en kompis':ok?'Starta spelet':'Väntar på att alla är redo','primary',ok?'':'disabled'):
        button('ready',me.ready?'✓ Redo · Ångra':'Jag är redo',me.ready?'wide':'primary')}
     ${button('leave','Lämna rum','quiet')}`);
   if(qr)showQR();
 }
 async function showQR(){
   const box=$('#qr');if(!box)return;
   box.hidden=!qr;if(!qr)return;
   try{
     const {default:build}=await import('./room-qr.mjs?v=1');
     const symbol=build(0,'M');symbol.addData(link);symbol.make();
     box.innerHTML=symbol.createSvgTag({scalable:true})+'<p>Skanna med kameran för att gå med.</p>';
   }catch{box.textContent='Använd rumskoden eller länken.'}
 }
 function board(){
   const results=state.phase==='results',waiting=done(self());
   const title=results?(free()?'Tack för idag!':team()?(state.teamTime?'Ni klarade det!':'Tiden är ute'):'Resultat'):waiting?'Du är klar!':'Spelare';
   show(results?'results':waiting?'wait':'board',title,`
    <h3>${currentTrack()}</h3>
    ${team()&&!free()&&results&&state.teamTime?`<div class="victory">🏆 ${duration(state.teamTime)}</div>`:''}
    ${list(!results)}
    ${results?(owner()?button('reset','Spela igen','primary'):'<p>Vänta på att värden startar en ny omgång.</p>'):
       waiting?'<p>Vi väntar på de andra spelarna.</p>':button('play','Tillbaka till spelet','primary')}
    ${phrasing()}
    ${button('leave','Lämna rum','quiet')}`,results||waiting?'leave':'play');
 }
 function play(){
   hide();hud.hidden=game==='pingis'||game==='billiards';updateBadge();
 }
 function updateBadge(){
   if(!state||hud.hidden)return;
   const mine=poses.get(id)?.[0]??0;
   const position=1+state.players.filter(p=>p.id!==id&&(done(p)||(poses.get(p.id)?.[0]??0)>mine)).length;
   const label=(race&&!free()?position+'/':'')+state.players.length;
   if($('aside b').textContent!==label){
     $('aside b').textContent=label;
     $('aside button').setAttribute('aria-label',(race&&!free()?'Placering '+position+' av ':'')+state.players.length+' spelare. Visa rummet');
   }
 }
 function stop(){
   clearInterval(ticker);live=false;loaded=false;pending=null;poses.clear();
   if(session){session=null;adapter.stop?.()}
 }
 function exit(error){
   clearTimeout(retry);clearTimeout(timeout);clearInterval(heartbeat);
   if(ready)send({t:'leave'});
   const previous=socket;socket=null;previous?.close();
   state=token=id=null;qr=ready=false;disconnectedAt=0;
   hide();stop();
   if(error)choose(error);
 }
 function prepare(){
   const round=state.round;
   const current=session={
     track:state.track,id,host:state.host,
     elapsed:()=>Math.max(0,Math.floor(Date.now()+offset-(state?.at||Infinity))),
     act:v=>{if(current.started())send({t:'act',round,v})},
     players:state.players.map(({id,name,color,avatar})=>({id,name,color,avatar})),
     started:()=>session===current&&live&&ready&&state?.phase==='play'&&!done(self()),
     leave:()=>{if(session===current)exit()},
     board:()=>{if(session===current&&live&&ready&&state.phase==='play')board()},
     send:v=>{
       if(!current.started()||pending)return;
       poses.set(id,v);send({t:'pose',round,v});
     },
     finish:(value,proof)=>{
       if(session!==current||!live||pending||state?.phase!=='play'||done(self()))return;
       pending={t:'finish',round,attempt:self().tries+1,value,proof};
       send(pending);
     }
   };
   Promise.resolve().then(()=>adapter.start(current)).then(()=>{
     if(session===current){loaded=true;send({t:'loaded',round})}
   }).catch(error=>{
     if(session===current){console.warn(error);exit('Banan kunde inte laddas. Försök med en annan bana.')}
   });
 }
 function countdown(){
   clearInterval(ticker);
   show('count','Gör dig redo',`<div id="number"></div><h3>${currentTrack()}</h3><p>${rules.goal}</p>`);
   function tick(){
     const left=Math.ceil((state.at-Date.now()-offset)/1000);
     if(left<=0){
       clearInterval(ticker);live=true;play();note('Kör!');adapter.go?.(session);return;
     }
     const next=left>3?'•':String(left);
     if($('#number').textContent!==next)$('#number').textContent=next;
   }
   ticker=setInterval(tick,30);tick();
 }
 function update(next){
   const prev=state;state=next;
   const me=self();if(!me)return exit(reasons.expired);
   if(rtt===Infinity)offset=state.now-Date.now();
   if(prev&&session)for(const p of prev.players)if(!state.players.some(q=>q.id===p.id))adapter.left?.(p.id);
   if(state.phase==='lobby'){
     if(session){hide();stop()}
     lobby();return;
   }
   qr=false;
   if(state.phase==='prepare'){
     show('prepare','Laddar banan',`<h3>${currentTrack()}</h3>${list()}<p>${rules.goal}</p>`);
     if(!session)prepare();
     else if(loaded&&!me.loaded)send({t:'loaded',round:state.round});
     return;
   }
   if(pending&&me.tries>=pending.attempt){pending=null;adapter.accepted?.(me.tries,me.score)}
   if(state.phase==='results'||done(me)){clearInterval(ticker);board();return}
   if(!live){countdown();return}
   if(screen==='board')board();else play();
   if(swing&&prev)for(const p of state.players){
     if(p.id!==id&&p.tries>prev.players.find(q=>q.id===p.id)?.tries)note(p.avatar+' '+p.name+' · '+scoreOf(p));
   }
 }
 function receive(m){
   lastSeen=Date.now();
   if(m.t==='error')return exit(reasons[m.reason]||reasons.network);
   if(m.t==='welcome'){
     token=m.token;id=m.id;code=m.code;link=invites();
     clearTimeout(timeout);disconnectedAt=0;ready=true;
     send({t:'ping',echo:Date.now()});return;
   }
   if(!ready)return;
   if(m.t==='pong'){
     const latency=Date.now()-m.echo;
     if(latency>=0&&latency<rtt){rtt=latency;offset=m.now-m.echo-latency/2}
   }else if(m.t==='state')update(m);
   else if(m.t==='act'&&session){adapter.act?.(m.v)}
   else if(m.t==='pose'&&session){
     poses.set(m.id,m.v);adapter.peer?.(m.id,m.v);
   }else if(m.t==='notice')note(reasons[m.reason]);
   else if(m.t==='invalid'){
     pending=null;adapter.invalid?.();
     if(!adapter.invalid)board();
     note(reasons.invalid);
   }else if(m.t==='say'){
     const p=state?.players.find(p=>p.id===m.id);
     if(p&&data.phrases[m.n])note(p.avatar+' '+p.name+' · '+data.phrases[m.n]);
   }
 }
 function connect(){
   const returning=!!token,create=!returning&&variant==='create';
   show('connecting',returning?'Ansluter igen…':'Ansluter…',`<p>${returning?'Vi försöker hitta ditt rum igen.':'Öppnar spelrummet.'}</p>${button('leave','Avbryt','quiet')}`);
   rtt=Infinity;
   let ws,syncAfterReturn=returning;
   try{ws=socket=new WebSocket(endpoint+game+'/'+(create?'create':code))}
   catch{return exit(reasons.network)}
   timeout=setTimeout(()=>{if(ws===socket)ws.close()},9000);
   ws.onopen=()=>{
     if(ws!==socket)return;
     send(returning?{t:'hello',token}:{t:'hello',...profile,name:picker.value(),track,limit});
     heartbeat=setInterval(()=>{
       if(Date.now()-lastSeen>24000)ws.close();
       else send({t:'ping',echo:Date.now()});
     },8000);
   };
   ws.onmessage=e=>{
     if(ws!==socket)return;
     const m=JSON.parse(e.data);receive(m);
     if(syncAfterReturn&&m.t==='state'){
       syncAfterReturn=false;
       if(!pending||state?.phase!=='play')return;
       if(wash&&poses.get(id))send({t:'pose',round:state.round,v:poses.get(id)});
       send(pending);
     }
   };
   ws.onclose=()=>{
     if(ws!==socket)return;
     clearTimeout(timeout);clearInterval(ticker);clearInterval(heartbeat);ready=false;
     if(!token)return exit(create||!navigator.onLine?reasons.network:reasons.missing);
     disconnectedAt||=Date.now();
     if(Date.now()-disconnectedAt>26000)return exit(reasons.expired);
     show('connecting','Ansluter igen…','<p>Vi försöker hitta ditt rum igen.</p>');
     retry=setTimeout(connect,1100);
   };
 }
 for(const type of ['pointerdown','pointermove','pointerup','touchstart','touchend','touchmove','mousedown','mouseup','wheel','keyup','keydown','keypress','click']){
   root.addEventListener(type,e=>{
     e.stopPropagation();
     if(type==='keydown'&&e.key==='Enter'&&e.target.id==='code')$('[data-act="connect"]')?.click();
   });
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(screen==='board')play();else exit()});
 root.addEventListener('change',e=>{
   const el=e.target;
   if(el.id==='track'){
     track=el.value;
     if(state)send({t:'track',track});
   }else if(el.id==='limit')limit=Number(el.value);
   else if(el.id==='avatar')profile.avatar=Number(el.value);
 });
 root.addEventListener('input',e=>{if(e.target.id==='code')code=clean(e.target.value)});
 root.addEventListener('click',async e=>{
   const b=e.target.closest('button[data-act]');if(!b||b.disabled)return;
   const action=b.dataset.act,n=Number(b.dataset.n);
   switch(action){
    case 'joinTab':case 'createTab':
      variant=action==='joinTab'?'join':'create';choose();break;
    case 'color':
      profile.color=n;
      root.querySelectorAll('.color').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));break;
    case 'connect':
      if(variant==='join'&&!data.codePattern.test(code))return note('Skriv de åtta tecknen i rumskoden.');
      connect();break;
    case 'copy':
      try{await navigator.clipboard.writeText(link);note('Länken är kopierad!')}
      catch{const box=$('#qr');if(box){box.hidden=false;box.innerHTML='<input aria-label="Länk" readonly>';box.firstChild.value=link;box.firstChild.select()}}break;
    case 'qr':qr=!qr;showQR();break;
    case 'ready':send({t:'ready',value:!self().ready});break;
    case 'lock':send({t:'lock',value:!state.lock});break;
    case 'kick':
      if(b.classList.contains('confirm'))send({t:'kick',id:b.dataset.id});
      else{
        b.classList.add('confirm');b.textContent='Ta bort?';note('Tryck igen för att ta bort spelaren och låsa rummet.');
        setTimeout(()=>{b.classList.remove('confirm');b.textContent='×'},4000);
      }break;
    case 'reset':case 'start':send({t:action});break;
    case 'board':board();break;
    case 'play':play();break;
    case 'say':
      if(!sayTimer){send({t:'say',n});sayTimer=setTimeout(()=>{sayTimer=null},2250)}
      else note('Vänta lite innan du skickar igen.');
      break;
    case 'leave':exit();break;
   }
 });
 const refresh=setInterval(()=>{
   if(!session)return;
   if(race)updateBadge();
   if(screen!=='board'&&screen!=='wait')return;
   for(const p of state.players){
     const score=$('[data-score="'+p.id+'"]');
     if(score)score.textContent=scoreOf(p);
   }
 },450);
 const launch=()=>open();
 const closeRoom=()=>{if(socket||dialog.open||session)exit()};
 adapter.button.addEventListener('click',launch);
 adapter.button.hidden=false;
 addEventListener('pagehide',closeRoom);
 function cleanup(){
   disposed=true;closeRoom();clearInterval(refresh);clearTimeout(noted);clearTimeout(sayTimer);
   removeEventListener('pagehide',closeRoom);adapter.button.removeEventListener('click',launch);
   host.remove();
 }
 cleanup.open=launch;
 const incoming=new URLSearchParams(location.hash.slice(1)).get('rum');
 if(incoming&&/^[a-z0-9 -]{1,14}$/i.test(incoming)){
   history.replaceState(history.state,'',location.pathname+location.search);
   open(clean(incoming).slice(0,8));
 }
 return cleanup;
}
window.FPTogether={register};
})();
