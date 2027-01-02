/* Shared weekly and all-time boards per city. Local jump records stay separate. */
(()=>{
  'use strict';
  const endpoint='https://bglrvlswqsuahqyytvny.supabase.co/functions/v1/swing-scores';
  const apikey='sb_publishable_6IU6ykRQuyEQ6KuVUFd6pg_RCE-83Gw';
  const cities={stockholm:'Stockholm',paris:'Paris',ny:'New York'};
  const $=id=>document.getElementById('scores'+id);
  const dialog=$(''),form=$('Form'),input=$('Name'),list=$('List');
  const feedback=$('Feedback'),status=$('Status'),refresh=$('Refresh'),submit=$('Submit');
  const metres=dm=>(dm/10).toFixed(1).replace('.',',')+' m';
  const tabs=[...$('Tabs').querySelectorAll('[data-city]')];
  const periods=[...$('Periods').querySelectorAll('[data-period]')];
  const destinations=[...$('Next').querySelectorAll('[data-play-city]')];
  const sparks=dialog.querySelector('.scores-sparks');
  let landing=null,view=null,city='stockholm',boards=null,readToken=0,poll=0;
  let weekly=null,period='all';
  let loadError=false,flightRead=null;
  function uuid(){
    if(crypto.randomUUID)return crypto.randomUUID();
    const b=crypto.getRandomValues(new Uint8Array(16));
    b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
    return Array.from(b,(v,i)=>([4,6,8,10].includes(i)?'-':'')+v.toString(16).padStart(2,'0')).join('');
  }
  async function request(body){
    const c=new AbortController(),timer=setTimeout(()=>c.abort(),15000);
    try{
      const response=await fetch(endpoint,{
        method:body?'POST':'GET',credentials:'omit',cache:'no-store',signal:c.signal,
        headers:body?{apikey,'Content-Type':'application/json'}:{apikey},
        body:body?JSON.stringify(body):undefined
      });
      const data=await response.json();
      if(!response.ok)throw Error(data.error==='nickname'&&data.reason==='contact'?'nickname_contact':data.error||'unavailable');
      const sets=data.weekly==null?[data.boards]:[data.boards,data.weekly];
      for(const set of sets)for(const key of Object.keys(cities)){
        const rows=set?.[key];
        if(!Array.isArray(rows)||rows.length>5||!rows.every((row,i)=>
          typeof row.name==='string'&&row.city===key&&Number.isInteger(row.dm)&&
          row.dm>0&&(!i||row.dm<=rows[i-1].dm)
        ))throw Error('unavailable');
      }
      return data;
    }finally{clearTimeout(timer)}
  }
  function text(tag,value,cls){
    const el=document.createElement(tag);el.textContent=value;
    if(cls)el.className=cls;
    return el;
  }
  function celebrate(){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    for(let i=0;i<24;i++){
      const piece=document.createElement('i');
      piece.style.left=(i+.5)*100/24+'%';
      piece.style.animationDelay=(i*173%430)+'ms';
      piece.addEventListener('animationend',()=>piece.remove(),{once:true});
      sparks.append(piece);
    }
  }
  // Earlier jumps win ties. Only the server can confirm the place when saving.
  const possibleRank=(rows,dm)=>1+rows.filter(row=>row.dm>=dm).length;
  const savedRank=(rows,entry)=>rows.findIndex(r=>r.name===entry.savedName&&r.dm===entry.dm)+1;
  const activeRows=(key=city,which=period)=>(which==='weekly'?weekly:boards)?.[key];
  function updateBoards(data){
    const first=!boards;
    boards=data.boards;weekly=data.weekly||null;loadError=false;
    if(!weekly){period='all';return}
    if(!view||(!first&&data.result!=='saved'))return;
    // Show a qualifying period on touchdown, after a save or on reopening.
    // Polls and manual refreshes must respect the player's period selection.
    const qualifies=rows=>view.savedName?savedRank(rows,view)>0:possibleRank(rows,view.dm)<=5;
    if(!qualifies(activeRows(view.city))){
      const other=period==='all'?'weekly':'all';
      if(qualifies(activeRows(view.city,other)))period=other;
    }
  }
  function showResult(rows){
    $('Next').hidden=!view;
    for(const button of destinations){
      button.hidden=button.dataset.playCity===view?.city;
      button.disabled=!!view?.busy;
    }
    const active=view?.city===city;
    $('Result').hidden=!active;
    if(!active)return;
    const {dm,busy,done,savedName}=view;
    const eligible=rows&&possibleRank(rows,dm)<=5;
    const other=weekly&&(period==='all'?weekly:boards)[city];
    const otherRank=other&&(savedName?savedRank(other,view):possibleRank(other,dm));
    const qualifiesElsewhere=otherRank>0&&otherRank<=5;
    const otherPlace='Plats '+otherRank+(period==='all'?' den här veckan.':' genom tiderna.');
    const canSave=(eligible||qualifiesElsewhere)&&!done&&view.proof!==null;
    let place='Kollar placering…',note='';
    if(!rows){
      if(loadError)place='Ingen kontakt';
    }else if(savedName){
      const rank=savedRank(rows,view);
      place=rank?'Plats '+rank+' av 5':'Utanför topp 5';
      if(rank&&qualifiesElsewhere)note='Du syns som '+savedName+' på båda listorna! '+otherPlace;
      else if(rank)note='Sparat! Du syns som '+savedName+' på listan.';
      else note=qualifiesElsewhere?'Sparat som '+savedName+'. '+otherPlace:'Ditt hopp har passerats.';
    }else if(!eligible){
      place='Utanför topp 5';
      note=qualifiesElsewhere?otherPlace:'Hoppa '+metres(rows[4].dm+1-dm)+' längre för att nå plats 5.';
    }else{
      place='Plats '+possibleRank(rows,dm)+' av 5';
      if(canSave)note=qualifiesElsewhere?'Du kan nå båda listorna! '+otherPlace:'Din plats är preliminär tills du sparar.';
    }
    $('Place').textContent=place;
    $('Result').classList.toggle('is-saved',!!savedName&&!!rows&&savedRank(rows,view)>0);
    $('Note').textContent=note;
    $('Jump').textContent=metres(dm);
    $('City').textContent=cities[city];
    $('SaveLabel').textContent=canSave?'Spara på topplistan':'Visa topplistan';
    form.hidden=!canSave;
    feedback.textContent=view.message||'';
    submit.disabled=input.disabled=!!busy;
    submit.textContent=busy?'Sparar …':'Spara';
    $('Skip').textContent=canSave&&!busy?'Nej tack':'Fortsätt';
  }
  function podiumStep(rank,row){
    const item=document.createElement(row?'li':'div');
    item.dataset.rank=rank;
    const number=text('span',rank,'score-rank');
    if(rank===1){
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      const use=document.createElementNS(svg.namespaceURI,'use');
      svg.setAttribute('viewBox','0 0 44 31');
      svg.setAttribute('aria-hidden','true');
      use.setAttribute('href','#scoreCrown');
      svg.append(use);number.append(svg);
    }
    const player=text('strong',row?.name||'Ledig','score-runner');
    player.dir='auto';
    if(row?.name.length>9)player.classList.add('long-name');
    item.append(number,player,text('b',row?metres(row.dm):'—'));
    if(row&&view?.savedName===row.name&&view.dm===row.dm&&view.city===city)item.className='mine';
    return item;
  }
  function render(){
    const rows=activeRows();
    $('Periods').hidden=!weekly;
    for(const button of periods)button.setAttribute('aria-pressed',String(button.dataset.period===period));
    list.setAttribute('aria-label','Längsta hoppen i '+cities[city]+(period==='weekly'?' den här veckan':' genom tiderna'));
    showResult(rows);
    status.textContent=loadError?(rows?'Kunde inte uppdatera. Visar senaste listan.':
      'Kunde inte hämta listan. Tryck på uppdatera för att försöka igen.'):
      !rows?'Hämtar topplistan …':rows.length?'':'Ingen har sparat ett hopp i '+cities[city]+(period==='weekly'?' den här veckan.':' än.');
    list.replaceChildren(...(rows||[]).map((row,i)=>podiumStep(i+1,row)));
    $('Vacant').replaceChildren();
    if(rows)for(let rank=rows.length+1;rank<=3;rank++)$('Vacant').append(podiumStep(rank));
  }
  function select(key){
    city=key;
    dialog.dataset.city=city;
    for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.city===key));
    $('Scope').textContent='Topp 5 · '+cities[key];
    render();
    dialog.scrollTop=0;
  }
  async function load(){
    if(!dialog.open||document.hidden||view?.busy||refresh.disabled)return;
    const token=++readToken;
    refresh.disabled=true;
    try{
      const prepared=flightRead;
      flightRead=null;
      const data=(prepared&&await prepared)||await request();
      if(token!==readToken)return;
      updateBoards(data);
    }catch{
      if(token!==readToken)return;
      loadError=true;
    }
    refresh.disabled=false;render();
  }
  function open(jump){
    view=jump;boards=null;weekly=null;period='all';loadError=false;readToken++;
    refresh.disabled=!!jump?.busy;
    input.value=jump?.draft||'';input.removeAttribute('aria-invalid');
    select(jump?.city||document.querySelector('[data-map][aria-pressed=true]')?.dataset.map||'stockholm');
    dialog.showModal();dialog.scrollTop=0;
    load();clearInterval(poll);poll=setInterval(load,30000);
  }
  function step(direction,focus){
    const from=tabs.findIndex(tab=>tab.dataset.city===city);
    const tab=tabs[(from+direction+tabs.length)%tabs.length];
    select(tab.dataset.city);
    if(focus)tab.focus({preventScroll:true});
  }
  for(const tab of tabs)tab.onclick=()=>select(tab.dataset.city);
  for(const button of periods)button.onclick=()=>{
    if(!weekly)return;
    period=button.dataset.period;render();dialog.scrollTop=0;
  };
  $('Tabs').addEventListener('keydown',e=>{
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.preventDefault();step(e.key==='ArrowRight'?1:-1,true);
  });
  // Leave form controls and vertical scrolling to the browser.
  let start=null;
  dialog.addEventListener('touchstart',e=>{
    start=e.touches.length===1&&!e.target.closest('input,button')?e.touches[0]:null;
  },{passive:true});
  dialog.addEventListener('touchcancel',()=>{start=null});
  dialog.addEventListener('touchend',e=>{
    const end=e.changedTouches[0],origin=start;
    start=null;
    if(!origin||origin.identifier!==end.identifier)return;
    const dx=end.clientX-origin.clientX,dy=end.clientY-origin.clientY;
    if(Math.abs(dx)>Math.max(55,2*Math.abs(dy)))step(dx<0?1:-1,false);
  },{passive:true});
  $('Menu').onclick=()=>open(null);
  $('Save').onclick=()=>open(landing);
  $('Close').onclick=$('Skip').onclick=()=>dialog.close();
  refresh.onclick=load;
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    clearInterval(poll);readToken++;view=null;input.value='';
    sparks.replaceChildren();
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
  window.addEventListener('online',load);
  input.addEventListener('input',()=>{
    if(view){view.draft=input.value;view.message=''}
    feedback.textContent='';input.removeAttribute('aria-invalid');
  });
  // Match Rekordhallen and both score services. A joined emoji is one character.
  function recordName(raw){
    const name=raw.trim().normalize('NFC');
    if([...name].length>256||/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Bidi_Control}]/u.test(name)||!/[^\p{Default_Ignorable_Code_Point}\p{White_Space}\p{M}\u2800]/u.test(name))return '';
    if(typeof Intl.Segmenter==='function'){
      const segments=new Intl.Segmenter('sv',{granularity:'grapheme'}).segment(name);
      if([...segments].length>20)return '';
    }
    return name;
  }
  // Do not let game controls consume Space or move the player while editing.
  for(const key of ['keydown','keyup','keypress'])input.addEventListener(key,e=>e.stopPropagation());
  form.onsubmit=async e=>{
    e.preventDefault();
    const entry=view;
    if(!entry||entry.busy||entry.done||entry.proof===null||entry.city!==city||form.hidden)return;
    const name=recordName(input.value);
    if(!name){
      input.setAttribute('aria-invalid','true');input.focus();
      entry.message=feedback.textContent='Skriv ett synligt smeknamn med 1–20 tecken, inte e-postadress eller telefonnummer.';
      return;
    }
    const {attempt,dm,proof}=entry;
    entry.draft=name;entry.busy=true;entry.message='Kontrollerar hoppet …';readToken++;
    refresh.disabled=true;showResult(activeRows());
    try{
      const data=await request({attempt,city:entry.city,dm,proof,name});
      if(!['saved','shorter','outside'].includes(data.result))throw Error('unavailable');
      entry.message='';
      if(data.result==='shorter'){
        entry.message='Det smeknamnet har redan ett lika långt eller längre hopp här. Välj ett annat om det inte är ditt.';
      }else{
        entry.done=true;entry.proof=null;
        if(data.result==='saved'){
          entry.savedName=name;
          if(view===entry&&city===entry.city)celebrate();
        }
      }
      if(view===entry)updateBoards(data);
    }catch(err){
      entry.message=({
        nickname:'Prova ett annat smeknamn, till exempel Rymdräven 🚀.',
        nickname_contact:'Använd ett smeknamn i stället för e-postadress eller telefonnummer. Prova gärna Rymdräven 🚀!',
        wait:'Många sparar just nu. Vänta en minut och försök igen.',
        jump:'Hoppet gick inte att bekräfta. Ladda om spelet och gör ett nytt hopp.',
        used:'Det här hoppet är redan sparat.'
      })[err.message]||'Kunde inte bekräfta att hoppet sparades. Kontrollera nätet och försök igen.';
      if(err.message==='used'||err.message==='jump')entry.done=true;
      if(view===entry&&(err.message==='nickname'||err.message==='nickname_contact'))input.setAttribute('aria-invalid','true');
    }finally{
      entry.busy=false;
      if(landing===entry&&entry.done)$('SaveLabel').textContent='Visa topplistan';
      if(view===entry){
        refresh.disabled=false;render();
        if(entry.done&&city===entry.city){dialog.scrollTop=0;$('Skip').focus({preventScroll:true})}
        if(!boards)load();
      }
    }
  };
  window.SwingScores={
    // Fetch during the flight so the result is usually ready at touchdown.
    prepare(){flightRead=request().catch(()=>null)},
    landed(city,dm,proof){
      landing={city,dm,proof,attempt:uuid(),message:proof===null?
        'Omgången var för lång för att kunna kontrolleras. Prova ett kortare försök.':''};
      open(landing);
    }
  };
})();
