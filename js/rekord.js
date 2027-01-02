// One entry point for the home page and the standalone games.
// The game's own finish screen stays underneath the modal.
(() => {
  'use strict';
  if(window.FPRecords)return;
  const here=location.pathname.match(/^\/games\/([\w-]+)\//)?.[1];
  const api='https://bglrvlswqsuahqyytvny.supabase.co/functions/v1/game-records?game=';
  const apikey='sb_publishable_6IU6ykRQuyEQ6KuVUFd6pg_RCE-83Gw';
  const attempts=new WeakMap();
  const dialog=document.createElement('dialog');
  dialog.id='fp-records';
  dialog.setAttribute('aria-label','Rekordhallen');
  const styles=document.createElement('style');
  styles.textContent=`
    dialog#fp-records{position:fixed;inset:0;box-sizing:border-box;padding:0;overflow:auto;overscroll-behavior:contain;
      border:1px solid #6382ba;border-radius:22px;color:white;background:#0e1c38;margin:auto;
      width:min(660px,calc(100vw - 22px - env(safe-area-inset-left) - env(safe-area-inset-right)));
      max-width:none;max-height:calc(100vh - 24px);max-height:calc(100dvh - 22px - env(safe-area-inset-top) - env(safe-area-inset-bottom));
      transform:none;box-shadow:0 20px 70px #0009;scrollbar-width:thin;touch-action:auto;pointer-events:auto}
    dialog#fp-records[open]{display:block}dialog#fp-records:not([open]){display:none!important}
    dialog#fp-records::backdrop{background:#020b20bb}
    dialog#fp-records>div{display:block;position:static;touch-action:auto}
  `;
  document.head.append(styles);
  const host=document.createElement('div');
  dialog.append(host);
  document.body.append(dialog);
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`
    <link rel="stylesheet" href="/css/rekord.css?v=namn1">
    <div id="shell">
      <div class="top">
        <svg id="cup" aria-hidden="true" viewBox="0 0 64 64">
          <defs><linearGradient id="gold"><stop stop-color="#f8a823"/><stop offset=".35" stop-color="#fff5a1"/><stop offset="1" stop-color="#ffab18"/></linearGradient></defs>
          <path d="M17 12H5Q5 33 23 32M47 12H59Q59 33 41 32M32 36V49M22 51H42" fill="none" stroke="#ffd04a" stroke-linecap="round" stroke-width="5"/>
          <path fill="url(#gold)" d="M14 6H50Q50 40 32 40Q14 40 14 6M16 54H48V60H16Z"/>
          <path fill="#9a4e0a" d="M32 12L35 19L43 20L37 25L39 33L32 29L25 33L27 25L21 20L29 19Z"/>
        </svg>
        <div><small id="overline">FRITIDSPARKEN</small><h2 id="heading">Rekordhallen</h2></div>
        <button id="refresh" title="Uppdatera" aria-label="Uppdatera topplistan" hidden>↻</button>
        <button id="close" aria-label="Stäng topplistan" autofocus>×</button>
      </div>
      <section id="gallery" hidden>
        <h3>Välj spel för att se topp 5</h3>
        <div id="cards"></div>
      </section>
      <section id="content" hidden>
        <div id="toolbar">
          <button id="back" hidden>‹ Alla spel</button>
          <span id="rule"></span>
          <a id="play" hidden>Spela ›</a>
        </div>
        <div id="selectors">
          <select aria-label="Spelläge och hjälp" id="group"></select>
          <div class="course">
            <button id="prev" aria-label="Föregående lista">‹</button>
            <select id="track" aria-label="Välj bana eller nivå"></select>
            <button id="next" aria-label="Nästa lista">›</button>
          </div>
        </div>
        <div id="periods" role="group" aria-label="Tidsperiod">
          <button data-period="week">Den här veckan</button>
          <button data-period="all">Genom tiderna</button>
        </div>
        <div id="layout">
          <div id="result" hidden>
            <div class="outcome"><h3 id="place" role="status"></h3><b id="score"></b></div>
            <button type="button" id="alternate" hidden></button>
            <p id="note"></p>
            <form id="form" autocomplete="off" novalidate hidden>
              <label for="nick">Vill du spara ditt resultat?</label>
              <p id="privacy">Alla kan se ditt smeknamn. Hitta på ett namn med 1–20 tecken. Mellanslag och emojis går bra! Skriv inte e-postadress eller telefonnummer.</p>
              <div><input id="nick" dir="auto" aria-label="Smeknamn" aria-describedby="privacy feedback" placeholder="Smeknamn" spellcheck="false" autocorrect="off" autocapitalize="off" enterkeyhint="send" required>
              <button id="save" type="submit">Spara</button></div>
            </form>
            <p id="feedback" role="status"></p>
            <button id="skip">Fortsätt</button>
          </div>
          <div id="board">
            <div id="message" role="status"></div>
            <ol id="rows" aria-label="Topp 5"></ol>
          </div>
        </div>
        <div id="more" hidden><label for="target" id="nextLabel">Nästa bana</label>
          <select id="target"></select><button id="go">Spela ›</button>
        </div>
      </section>
      <p id="failure" role="alert"></p>
    </div>`;
  const $=id=>root.getElementById(id);
  const make=(tag,txt,cls)=>{
    const node=document.createElement(tag);node.textContent=txt;
    if(cls)node.className=cls;
    return node;
  };
  const periods=[...root.querySelectorAll('[data-period]')];
  // Count user-perceived characters only on submission. Native maxlength
  // counts UTF-16 units and can cut an emoji or interrupt IME composition.
  function recordName(raw){
    const name=raw.trim().normalize('NFC');
    if([...name].length>256||/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Bidi_Control}]/u.test(name)||
       !/[^\p{Default_Ignorable_Code_Point}\p{White_Space}\p{M}\u2800]/u.test(name))return '';
    // Older browsers defer the grapheme limit to the server.
    if(typeof Intl.Segmenter==='function'){
      const segments=new Intl.Segmenter('sv',{granularity:'grapheme'}).segment(name);
      if([...segments].length>20)return '';
    }
    return name;
  }
  let catalog,loading,game,course,entry,pair,data,period='week',error=false,version=0,interval;
  const valid=(c,value)=>Number.isSafeInteger(value)&&value>=c.min&&value<=c.max&&(value-c.min)%c.step===0;
  function format(c,v){
    if(c.unit==='dm')return (v/10).toFixed(1).replace('.',',')+' m';
    if(c.unit==='ms'){
      const ms=String(v%1000).padStart(3,'0').slice(0,c.step===10?2:3);
      return Math.floor(v/60000)+':'+String(Math.floor(v/1000)%60).padStart(2,'0')+','+ms;
    }
    return v.toLocaleString('sv-SE')+' '+(v===1&&c.unit==='returer'?'retur':c.unit);
  }
  async function request(id,body){
    const c=new AbortController(),timer=setTimeout(()=>c.abort(),15000);
    try {
      const r=await fetch(api+encodeURIComponent(id),{
        credentials:'omit',cache:'no-store',signal:c.signal,method:body?'POST':'GET',
        headers:body?{apikey,'Content-Type':'application/json'}:{apikey},
        body:body?JSON.stringify(body):undefined
      });
      const json=await r.json();
      if(!r.ok)throw Error(json.error==='nickname'&&json.reason==='contact'?'nickname_contact':json.error||'network');
      for(const key of ['week','all']){
        if(!json[key]||typeof json[key]!=='object'||Array.isArray(json[key]))throw Error('network');
        for(const [code,rows] of Object.entries(json[key])){
          const spec=catalog[id].courses.find(c=>c.key===code);
          if(!spec||!Array.isArray(rows)||rows.length>5||!rows.every(r=>typeof r.name==='string'&&valid(spec,r.value)))throw Error('network');
        }
      }
      return json;
    }finally{clearTimeout(timer)}
  }
  function options(select,items,value){
    select.replaceChildren(...items.map(([v,t])=>new Option(t,v)));
    select.value=value;
  }
  function change(c){
    course=c;
    if(pair?.has(c.key)){
      const selected=pair.get(c.key);
      if(entry!==selected){
        $('nick').value=selected.draft??entry.draft??'';
        $('nick').removeAttribute('aria-invalid');
        entry=selected;
      }
    }
    const courses=catalog[game].courses;
    const groups=[...new Set(courses.map(c=>c.group))];
    $('group').hidden=groups.length===1;
    options($('group'),groups.map(g=>[g,g]),c.group);
    const same=courses.filter(x=>x.group===c.group);
    options($('track'),same.map(x=>[x.key,x.label]),c.key);
    $('track').disabled=$('prev').hidden=$('next').hidden=same.length===1;
    $('rows').setAttribute('aria-label','Topp 5 · '+c.label+' '+c.group);
    $('rule').textContent=game==='downhill'||game==='rift-atv'?(c.lower?'Snabbast i mål':'Flest trickpoäng'):catalog[game].description;
    if(!here){
      let path='/games/'+game+'/';
      const route=c.key.split('-')[0];
      if(game==='rift-atv'){
        const mode=c.key.split('-')[1];
        path+=mode==='cup'?'?lage=cup':'?bana='+route+'&lage='+mode;
      }
      if(game==='empire-swing'||game==='downhill'||(game==='skatepark'&&route!=='sf'))path+='?bana='+route;
      $('play').href=path;
    }
    draw();dialog.scrollTop=0;
  }
  function rank(key){
    const rows=data[key][course.key]||[];
    if(entry.saved)return rows.findIndex(row=>row.value===entry.value&&row.name===entry.saved)+1;
    return 1+rows.filter(r=>course.lower?r.value<=entry.value:r.value>=entry.value).length;
  }
  const inFive=r=>r>0&&r<=5;
  function draw(){
    const match=!!entry&&course.key===entry.course;
    const rows=data?.[period][course.key]||[];
    for(const button of periods)button.setAttribute('aria-pressed',String(button.dataset.period===period));
    $('result').hidden=!match;
    $('layout').classList.toggle('split',match);
    $('go').disabled=$('target').disabled=!!entry?.busy;
    const locked=!!entry?.busy;
    $('group').disabled=$('prev').disabled=$('next').disabled=$('alternate').disabled=locked;
    $('track').disabled=locked||$('track').length===1;
    const otherResult=pair&&[...pair.values()].find(r=>r!==entry);
    $('alternate').hidden=!otherResult;
    if(otherResult){
      const alt=catalog[game].courses.find(c=>c.key===otherResult.course);
      $('alternate').textContent=(alt.lower?'Se tid':'Se trickpoäng')+' · '+format(alt,otherResult.value)+' ›';
    }
    $('back').hidden=$('play').hidden=!!here;
    $('rows').replaceChildren();
    $('message').textContent=error?(data?'Visar senaste listan. Tryck ↻ för att försöka igen.':'Ingen kontakt med listan. Tryck ↻ för att försöka igen.'):
      !data?'Hämtar topp 5 …':!rows.length?'Ingen har sparat ett resultat här än.':'';
    if(data){
      for(let i=0;i<Math.max(3,rows.length);i++){
        const row=rows[i],item=make('li','');
        if(!row){item.className='empty';item.setAttribute('aria-hidden','true')}
        else if(match&&entry.saved===row.name&&entry.value===row.value)item.className='mine';
        const label=make('strong',row?.name||'Ledig');
        label.dir='auto';
        item.append(make('span',i+1,'medal'),label,make('b',row?format(course,row.value):'—'));
        $('rows').append(item);
      }
    }
    if(!match)return;
    const current=data&&rank(period),other=data&&rank(period==='week'?'all':'week');
    const qualifies=inFive(current)||inFive(other);
    const canSave=qualifies&&!entry.saved&&!entry.done;
    $('place').textContent=!data?(error?'Ditt resultat':'Kollar placering …'):inFive(current)?'Plats '+current+' av 5':'Utanför topp 5';
    $('score').textContent=format(course,entry.value);
    $('result').classList.toggle('saved',!!entry.saved);
    const second=inFive(other)?'Plats '+other+(period==='week'?' genom tiderna.':' den här veckan.'):'';
    if(entry.saved)$('note').replaceChildren('Sparat som ',make('bdi',entry.saved),'! '+second);
    else $('note').textContent=!data?'':canSave?
      'Preliminär plats tills du sparar. '+second:!qualifies&&rows.length===5?
      'Femte plats har '+format(course,rows[4].value)+'.':'';
    $('form').hidden=!canSave;
    $('skip').textContent=canSave&&!entry.busy?'Nej tack':'Fortsätt';
    $('save').disabled=$('nick').disabled=!!entry.busy;
    $('save').textContent=entry.busy?'Sparar …':'Spara';
    $('feedback').textContent=entry.message||'';
  }
  async function refresh(){
    if(!dialog.open||!game||entry?.busy||document.hidden)return;
    const token=++version;
    $('refresh').disabled=true;
    try{
      const payload=await request(game);
      if(token!==version)return;
      data=payload;error=false;
    }catch{if(token!==version)return;error=true}
    $('refresh').disabled=false;
    draw();
  }
  function launch(id,key,run,alternative){
    if(!Object.hasOwn(catalog,id))return;
    pair=alternative?new Map([run,alternative].map(r=>[r.course,r])):null;
    game=id;entry=run;data=null;error=false;period='week';
    $('gallery').hidden=true;$('content').hidden=false;$('refresh').hidden=false;
    $('heading').textContent=catalog[id].title;
    $('overline').textContent='REKORDHALLEN  /  TOPP\u00a05';
    $('nick').value=run?.draft||'';$('nick').removeAttribute('aria-invalid');
    const courses=catalog[id].courses;
    const initial=courses.find(c=>c.key===key)||courses[0];
    const others=courses.filter(c=>c.group===initial.group&&c.key!==initial.key&&(!run?.available||run.available.includes(c.key)));
    $('more').hidden=!run?.next||!others.length;
    $('nextLabel').textContent=id==='pingis'?'Nästa nivå':'Nästa bana';
    if(!$('more').hidden){
      const after=others.find(c=>courses.indexOf(c)>courses.indexOf(initial))||others[0];
      options($('target'),others.map(c=>[c.key,c.label]),after.key);
    }
    change(initial);refresh();clearInterval(interval);interval=setInterval(refresh,30000);
  }
  function gallery(){
    version++;game=null;entry=null;pair=null;clearInterval(interval);
    $('overline').textContent='FRITIDSPARKEN';$('heading').textContent='Rekordhallen';
    $('gallery').hidden=false;$('content').hidden=$('refresh').hidden=true;
    if(!$('cards').children.length)for(const [id,g] of Object.entries(catalog)){
      const button=make('button',''),image=new Image();
      image.alt='';image.src=g.icon;image.loading='lazy';
      button.append(image,make('span',g.title));button.onclick=()=>launch(id);
      $('cards').append(button);
    }
    dialog.scrollTop=0;
  }
  function attemptFor(result){
    if(!result)return;
    const spec=catalog[here].courses.find(c=>c.key===result.course);
    if(!spec||!valid(spec,result.value))return;
    if(!attempts.has(result))attempts.set(result,{...result,attempt:crypto.randomUUID()});
    return attempts.get(result);
  }
  function open(key,result){
    if(!dialog.open)dialog.showModal();
    $('failure').textContent='';
    if(!catalog){
      if(!loading){
        loading=true;
        const script=document.createElement('script');
        script.src='/js/rekord-banor.js?v=hall2';
        script.onload=()=>{loading=false;catalog=window.FPRecordGames;if(dialog.open&&catalog)open(key,result)};
        script.onerror=()=>{loading=false;script.remove();$('failure').textContent='Kunde inte hämta banorna. Stäng och försök igen.'};
        document.head.append(script);
      }
      return;
    }
    if(!here)return gallery();
    if(!catalog[here])return dialog.close();
    if(!result)return launch(here,key);
    const run=attemptFor(result),alternative=attemptFor(result.alternate);
    if(!run&&!alternative)return dialog.close();
    launch(here,(run||alternative).course,run||alternative,run&&alternative);
  }
  $('form').onsubmit=async e=>{
    e.preventDefault();
    if(!entry||entry.busy||entry.saved||entry.done||entry.course!==course.key||$('form').hidden)return;
    const name=recordName($('nick').value);
    if(!name){
      entry.message=$('feedback').textContent='Skriv ett synligt smeknamn med 1–20 tecken, inte e-postadress eller telefonnummer.';
      $('nick').setAttribute('aria-invalid','true');$('nick').focus();return;
    }
    const run=entry;
    version++;run.busy=true;run.message='';$('refresh').disabled=true;draw();
    try{
      const {attempt,value}=run;
      const response=await request(game,{attempt,course:run.course,value,name});
      if(!['saved','shorter','outside'].includes(response.result))throw Error('network');
      if(response.result==='saved')run.saved=name;
      if(response.result==='shorter')run.message='Smeknamnet har redan ett lika bra eller bättre resultat. Välj ett annat om det inte är ditt.';
      if(response.result==='outside'){run.done=true;run.message='Listan ändrades innan du hann spara.'}
      if(entry===run){
        data=response;error=false;
        const other=period==='week'?'all':'week';
        if(run.saved&&course.key===run.course&&!inFive(rank(period))&&inFive(rank(other)))period=other;
      }
    }catch(err){
      run.message=({wait:'Många sparar samtidigt. Försök igen om en minut.',nickname:'Prova ett annat smeknamn, till exempel Rymdräven 🚀.',nickname_contact:'Använd ett smeknamn i stället för e-postadress eller telefonnummer. Prova gärna Rymdräven 🚀!',score:'Resultatet gick inte att bekräfta.',used:'Resultatet är redan sparat.'})[err.message]||'Kunde inte bekräfta att det sparades. Försök igen.';
      if(entry===run&&(err.message==='nickname'||err.message==='nickname_contact')){
        $('nick').setAttribute('aria-invalid','true');
      }
    }finally{
      run.busy=false;
      if(entry===run){
        $('refresh').disabled=false;
        if(!data)refresh();
        draw();
        if(run.saved&&entry.course===course.key){
          $('skip').focus({preventScroll:true});dialog.scrollTop=0;
          if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
            for(let i=0;i<22;i++){
              const bit=make('i','','confetti');
              bit.style.left=(i+.5)*100/22+'%';bit.style.animationDelay=(i*67%400)+'ms';
              bit.onanimationend=()=>bit.remove();root.querySelector('.top').append(bit);
            }
          }
        }
      }
    }
  };
  $('nick').oninput=()=>{entry.draft=$('nick').value;entry.message=$('feedback').textContent='';$('nick').removeAttribute('aria-invalid')};
  $('track').onchange=()=>change(catalog[game].courses.find(c=>c.key===$('track').value));
  $('alternate').onclick=()=>{
    const alt=catalog[game].courses.find(c=>pair?.has(c.key)&&c.key!==entry.course);
    if(alt&&!entry.busy)change(alt);
  };
  $('group').onchange=()=>{
    const same=catalog[game].courses.filter(c=>c.group===$('group').value);
    change(same.find(c=>c.label===course.label)||same[0]);
  };
  function cycle(n){
    const select=$('track');
    select.selectedIndex=(select.selectedIndex+n+select.length)%select.length;
    select.onchange();
  }
  $('prev').onclick=()=>cycle(-1);$('next').onclick=()=>cycle(1);
  $('go').onclick=()=>{
    if(!entry?.next||entry.busy)return;
    const target=$('target').value,play=entry.next;
    dialog.close();play(target);
  };
  for(const button of periods)button.onclick=()=>{period=button.dataset.period;draw()};
  $('close').onclick=$('skip').onclick=()=>dialog.close();
  $('refresh').onclick=refresh;$('back').onclick=gallery;
  for(const event of ['pointerdown','pointermove','pointerup','keydown','keyup','keypress','touchstart','touchend','click','wheel'])
    dialog.addEventListener(event,e=>e.stopPropagation());
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    version++;clearInterval(interval);entry=null;pair=null;game=null;data=null;
    $('nick').value='';$('content').hidden=$('gallery').hidden=$('refresh').hidden=true;
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  window.addEventListener('online',refresh);
  document.addEventListener('click',e=>{if(e.target.closest('[data-fp-records]'))open()});
  window.FPRecords={open,finish:result=>open(result.course,result)};
})();
