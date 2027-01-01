(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const icons={
    star:'M12 2l3 6.4 7 1-5 5 .9 7-5.9-3.3L6 21.4l1-7-5-5 7-1Z',
    left:'M20 12H4m7-7-7 7 7 7', right:'M4 12h16m-7-7 7 7-7 7',
    pencil:'M4 16 17 3Q18 2 21 5Q22 6 21 7L8 20 3 21ZM14 6l4 4M4 16l4 4',
    gallery:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l6-6 7 7m-2-2 3-3 4 4M17 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
    paper:'M5 3h10l4 4v14H5ZM14 3v5h5M9 12h6m-6 4h6',
    screen:'M2 4h20v13H2ZM8 21h8m-4-4v4',
    sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q6 7 0 14',
    camera:'M2 7h5l2-3h6l2 3h5v13H2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    replay:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
    close:'M5 5l14 14M19 5 5 19', play:'M6 3l14 9-14 9Z',pause:'M8 5v14m8-14v14',
    check:'M3 12l6 6L21 5',exit:'M3 9h6V3M21 9h-6V3M3 15h6v6m12-6h-6v6'
  };
  function icon(key){
    return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[key]+'"/></svg>';
  }
  document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
  if(!window.RitKurs||!window.RitLektioner||!window.RitStudio||!window.RitLinjer){
    $('load-error').hidden=false;$('home').hidden=true;return;
  }
  const groups=[...RitKurs.map(a=>[a]),...RitLektioner.library.filter(g=>g[0].isNew),...RitLektioner.library.filter(g=>!g[0].isNew)];
  const levels=['','Nybörjare','Fortsättning','Avancerad','Mästare'];
  const tracks={rita:'Rita',farg:'Färg',ljus:'Ljus och skugga'};
  const key=l=>l.id+'-'+(l.track||'kurs');
  const label=l=>l.title+(l.track?' · '+tracks[l.track]:'');
  const groupsById=new Map(groups.map(g=>[g[0].id,g]));
  const lessons=groups.flat();
  const dictionary=new Map(lessons.map(l=>[key(l),l]));
  const lower=s=>s.trim().toLocaleLowerCase('sv');
  function button(parent,title,action){
    const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=title;b.onclick=action;parent.appendChild(b);return b;
  }
  let toastTimer,storageWarning=false;
  function notice(text){
    clearTimeout(toastTimer);
    $('toast').textContent=text;$('toast').hidden=false;
    toastTimer=setTimeout(()=>$('toast').hidden=true,4200);
  }
  const storageKey='fp-ritskolan-v1';
  function load(){
    try{return JSON.parse(localStorage.getItem(storageKey))||{}}catch{return {}}
  }
  const saved=load(),done=new Set((Array.isArray(saved.done)?saved.done:[]).filter(k=>dictionary.has(k)));
  let resume=saved.resume,pace=[.5,.75,1,1.5,2].includes(saved.pace)?saved.pace:1;
  const urls=window.FPCategoryRoutes;
  const categoryFromUrl=()=>urls.fromPath(location.pathname)?.filter||'Alla';
  let category=categoryFromUrl(),current=null,step=0,mode='paper',picks=[],pad=null,paint=null,loadToken=0;
  let scroll=0,animation=0,playing=false,progress=0,previousTime=0,voiceOn=false,voiceToken=0;
  const compact=matchMedia('(max-width:700px) and (orientation:portrait)');
  function focusPad(){
    if(mode==='screen'&&compact.matches){
      requestAnimationFrame(()=>$('lesson-grid').scrollIntoView({block:'start'}));
    }
  }
  function syncGuide(){
    if(!pad||!paint||mode!=='screen')return;
    const running=compact.matches&&progress<1;
    $('pad').classList.toggle('animating',running);
    pad.setGuide(running?guide:preview);
  }
  compact.addEventListener?.('change',syncGuide);
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const guide=$('guide'),preview=document.createElement('canvas');
  preview.width=preview.height=800;
  function save(){
    try {
      const latest=load();
      if(Array.isArray(latest.done))latest.done.forEach(k=>{if(dictionary.has(k))done.add(k)});
      localStorage.setItem(storageKey,JSON.stringify({done:[...done],resume,pace}));
    }catch{if(!storageWarning)notice('Dina steg finns bara kvar tills du lämnar sidan.');storageWarning=true}
    $('stars').querySelector('span').textContent=done.size;
  }
  function resumable(){return resume && dictionary.get(resume.key)}
  function remember(){
    if(!current)return;
    resume={key:key(current),step,picks:[...picks],version:current.version||1};
    save();
  }
  function fillCover(canvas,l){
    return RitLektioner.cover(canvas,l).catch(()=>{
      if(l.track)RitLektioner.outline(canvas,l.id);
      else canvas.hidden=true;
    });
  }
  function categoryButtons(){
    const cat=$('categories');cat.replaceChildren();
    for(const word of ['Alla','Djur','Saker','Figurer','Natur','Teknik']){
      const b=document.createElement('a');b.href=urls.drawingPath(word);b.className='btn';b.textContent=word;
      if(word===category){b.setAttribute('aria-current','page');b.setAttribute('aria-pressed','true');}
      b.onclick=e=>{
        if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
        e.preventDefault();if(word===category)return;
        category=word;history.pushState(null,'',b.href);updateHomeTitle();renderList();
      };
      cat.appendChild(b);
    }
  }
  const visible=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){
      visible.unobserve(e.target);
      const lesson=dictionary.get(e.target.dataset.cover);
      if(lesson)fillCover(e.target,lesson);
    }
  },{rootMargin:'220px'});
  function renderList(){
    const level=Number($('level').value),q=lower($('query').value);
    const matches=groups.map(g=>g.filter(l=>(!level||level===l.level)&&(category==='Alla'||l.category===category)
      && lower([l.title,l.isNew?'nytt nya motiv':'',l.id==='kurs-katt'?'Katt med känslor':l.id==='katt'?'Sittande katt':'',l.category,levels[l.level],tracks[l.track]||'kurs',l.id.replace('kurs-','')].join(' ')).includes(q))).filter(g=>g.length);
    categoryButtons();
    const host=$('cards');host.replaceChildren();visible.disconnect();
    $('empty').hidden=!!matches.length;
    $('results').textContent=matches.length+' motiv · '+matches.flat().length+' övningar';
    for(const group of matches){
      const l=group[0],all=groupsById.get(l.id);
      const a=document.createElement('a');
      a.href=link(l);a.className='tile';a.dataset.id=l.id;
      const complete=all.filter(x=>done.has(key(x))).length;
      const title=l.id==='kurs-katt'?'Katt med känslor':l.id==='katt'?'Sittande katt':l.title;
      a.innerHTML='<div class="art"><canvas width="336" height="336" aria-hidden="true"></canvas>'+
        (complete?'<span class="earned">'+icon('star')+complete+'</span>':'')+'</div>'+
        '<div class="tile-copy"><strong>'+title+(l.isNew?' <span class="new-mark">Nytt</span>':'')+'</strong><span class="difficulty l'+l.level+'"><b></b>'+levels[l.level]+
        (level&&l.track?' · '+tracks[l.track]:'')+'</span></div>';
      const c=a.querySelector('canvas');c.dataset.cover=key(l);visible.observe(c);
      a.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();enter(l)};
      host.appendChild(a);
    }
  }
  function renderHome(){
    const r=resumable();
    $('start').querySelector('span').textContent=r&&(category==='Alla'||r.category===category)?'Fortsätt med '+r.title:'Börja rita';
    $('stars').querySelector('span').textContent=done.size;
    if(!$('hero1').dataset.ready){
      ['kurs-fisk','kurs-glass','nyrit004'].forEach((id,i)=>fillCover($('hero'+(i+1)),groupsById.get(id)[0]));
      $('hero1').dataset.ready='1';
    }
    renderList();
  }
  $('query').oninput=renderList;
  $('level').onchange=renderList;
  $('showall').onclick=()=>{$('query').value='';$('level').value='0';category='Alla';history.pushState(null,'',urls.drawingPath(category));updateHomeTitle();renderList()};
  $('start').onclick=()=>{const r=resumable();enter(r&&(category==='Alla'||r.category===category)?r:(groups.find(g=>category==='Alla'||g[0].category===category)||groups[0])[0])};
  $('gallery').onclick=()=>{pauseStep();RitStudio.gallery()};
  $('camera').onclick=()=>{pauseStep();RitStudio.photo({title:current.title,notice})};
  let voiceDuration=0, waitingForVoice=false, pausedVoice=null;
  function silence(){
    voiceToken++;
    pausedVoice=null;
    voiceStatus();
    waitingForVoice=false;
    voiceDuration=0;
    window.RitRost?.stop();
  }
  function voiceStatus(message=''){
    $('voice-info').textContent=message;
    $('voice-info').hidden=!message;
  }
  function voiceState(on,available){
    voiceOn=on;
    const button=$('voice');
    button.hidden=!available&&!on;
    button.setAttribute('aria-pressed',String(on));
    button.innerHTML=icon('sound')+(on?'Stäng av':'Lyssna');
    button.title=on?'Stäng av uppläsning':'Lyssna på hela steget';
    $('read-all').hidden=!on||!available;
  }
  // Match the exact, rendered instruction including all previous choices.
  // Never send the text to a system voice when a recording is unavailable.
  function speak(sync=false,from=0){
    silence();
    if(!current)return;
    const token=voiceToken,clip=window.RitRost?.choose($('tip').textContent);
    voiceState(voiceOn,!!clip);
    voiceStatus(!clip?'Det här steget finns bara som text. Tryck på Visa igen för att följa pennan.':'');
    if(!voiceOn||!clip)return;
    waitingForVoice=sync;
    const unlockPen=()=>{
      if(token!==voiceToken)return;
      waitingForVoice=false;
      previousTime=0;
    };
    // A slow connection must not keep the pencil waiting indefinitely.
    const delayed=setTimeout(()=>{
      if(token!==voiceToken)return;
      voiceStatus('Hämtar ljud …');unlockPen();
    },550);
    RitRost.play(clip,from).then(duration=>{
      if(token!==voiceToken||!duration)return;
      voiceDuration=duration*1000;
      voiceStatus();
    }).catch(()=>{
      if(token!==voiceToken)return;
      voiceStatus('Ljudet kunde inte spelas. Tryck på Lyssna igen.');
    }).finally(()=>{clearTimeout(delayed);unlockPen()});
  }
  $('voice').onclick=()=>{
    voiceOn=!voiceOn;
    if(voiceOn)window.RitRost?.unlock();
    speak();
  };
  $('read-all').onclick=()=>speak();
  function toggleLabel(){
    $('toggle').setAttribute('aria-label',playing?'Pausa':progress>=1?'Spela från början':'Spela');
    $('toggle').innerHTML=icon(playing?'pause':'play');
  }
  function pause(){
    cancelAnimationFrame(animation);playing=false;previousTime=0;toggleLabel();
  }
  function frame(){
    paint(guide,step,progress,picks);
    if(pad&&mode==='screen'&&(compact.matches||progress>=1))syncGuide();
    $('timeline').firstElementChild.style.transform='scaleX('+progress+')';
  }
  function tick(now){
    if(!playing||!paint)return;
    if(waitingForVoice){animation=requestAnimationFrame(tick);return}
    const entry=current.steps[step];
    const duration=Math.max(voiceDuration*pace,entry.duration||(step===current.steps.length-1?3300:current.track==='rita'?6300:4800));
    if(previousTime)progress=Math.min(1,progress+Math.min(80,now-previousTime)*pace/duration);
    previousTime=now;frame();
    if(progress>=1)pause();else animation=requestAnimationFrame(tick);
  }
  function play(){
    if(!paint)return;
    pause();if(progress>=1)progress=0;
    playing=true;toggleLabel();animation=requestAnimationFrame(tick);
  }
  function pauseStep(){
    const at=window.RitRost?.position?.() ?? pausedVoice;
    pause();
    if(at!==null){
      silence();
      pausedVoice=at;
    }
  }
  $('toggle').onclick=()=>{
    if(playing){pauseStep();return}
    const restart=progress>=1;
    play();
    if(restart)speak(true);
    else if(pausedVoice!==null)speak(true,pausedVoice);
  };
  $('replay').onclick=()=>{progress=0;play();speak(true)};
  $('speed').value=String(pace);
  $('speed').onchange=()=>{pace=Number($('speed').value);save()};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseStep()});
  addEventListener('pagehide',pauseStep);
  function setStep(n,animate=true){
    if(!paint||n<0||n>=current.steps.length)return;
    pause();step=n;
    const entry=current.steps[step],last=step===current.steps.length-1;
    $('task').textContent=entry.title;
    $('tip').textContent=typeof entry.text==='function'?entry.text(picks):entry.text;
    guide.setAttribute('aria-label',current.title+', steg '+(step+1)+'. '+$('tip').textContent);
    $('counter').textContent='Steg '+(step+1)+' av '+current.steps.length;
    $('prev').disabled=step===0;
    $('next').innerHTML=last?'Klar '+icon('check'):'Nästa '+icon('right');
    $('dots').replaceChildren();$('dots').dataset.many=String(current.steps.length>8);$('choices').replaceChildren();
    current.steps.forEach((s,i)=>{
      const b=button($('dots'),String(i+1),()=>setStep(i));
      b.setAttribute('aria-label','Steg '+(i+1)+', '+s.title);
      if(i===step)b.setAttribute('aria-current','step');
      if(i<step)b.classList.add('past');
    });
    (entry.choices||[]).forEach((choice,i)=>{
      const b=button($('choices'),choice,()=>{picks[step]=i;setStep(step);$('choices').children[i].focus({preventScroll:true})});
      b.setAttribute('aria-pressed',String(i===picks[step]));
    });
    paint(preview,step,1,picks);
    if(!current.track)paint($('reference'),current.steps.length-1,1,picks);
    progress=motion.matches||!animate?1:0;
    frame();if(progress<1)play();else toggleLabel();
    remember();speak(true);focusPad();
  }
  $('prev').onclick=()=>setStep(step-1,false);
  $('next').onclick=()=>{if(!paint)return;if(step===current.steps.length-1)reward(true);else setStep(step+1)};
  function layout(m){
    mode=m;
    $('app').dataset.mode=m;
    document.querySelectorAll('[data-mode].btn').forEach(button=>{
      button.setAttribute('aria-pressed',String(button.dataset.mode===m));
      if(button.dataset.mode==='class'){
        button.innerHTML=m==='class'?icon('exit')+'Avsluta':icon('screen')+'Klassrum';
      }
    });
    $('pad').hidden=m!=='screen';
    if(m==='screen'&&!pad){
      pad=RitStudio.mount($('pad'),{id:current.id,title:current.title,notice});
    }
    if(m==='screen'&&paint)syncGuide();
  }
  function leaveFull(){
    if(document.fullscreenElement)document.exitFullscreen()?.catch(()=>{});
    else if(document.webkitFullscreenElement)document.webkitExitFullscreen?.();
  }
  let beforeClass='paper';
  document.querySelectorAll('.btn[data-mode]').forEach(b=>b.onclick=()=>{
    const target=b.dataset.mode;
    if(target==='class'&&mode!=='class'){
      beforeClass=mode;layout('class');
      const el=$('app'),request=el.requestFullscreen||el.webkitRequestFullscreen;
      try{request?.call(el)?.catch(()=>{})}catch{}
    }else{
      layout(target==='class'?beforeClass:target);
      leaveFull();
    }
    window.scrollTo(0,0);focusPad();
  });
  const exitClass=()=>{
    if(!document.fullscreenElement&&!document.webkitFullscreenElement&&mode==='class')layout(beforeClass);
  };
  for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,exitClass);
  function reward(completed){
    pause();silence();
    const first=completed&&!done.has(key(current));
    if(completed){
      progress=1;frame();
      done.add(key(current));resume=null;save();
    }
    $('reward-title').textContent=completed?(first?'En stjärna till dig!':'Fint jobbat!'):'Mina stjärnor';
    $('reward-text').textContent=(completed?label(current)+' är klar. ':'')+
      (done.size?'Du har klarat '+done.size+' av '+lessons.length+' övningar.':'Gör klart en övning så får du din första stjärna.');
    const list=$('badges');list.replaceChildren();
    for(const k of [...done].reverse()){
      const l=dictionary.get(k);
      const b=button(list,label(l),()=>{if(current&&key(current)===k){$('reward').close();return}enter(l)});
      b.prepend(Object.assign(document.createElement('span'),{textContent:'★ '}));
    }
    const nextInGroup=current&&groupsById.get(current.id).find(l=>l!==current&&!done.has(key(l)));
    const next=nextInGroup||lessons.find(l=>l!==current&&!done.has(key(l)))||lessons[0];
    $('recommend').textContent='Prova '+label(next);
    $('recommend').onclick=()=>enter(next);
    $('save').hidden=!pad?.hasInk();
    $('save').onclick=async()=>{if(await pad.save()){$('save').textContent='Sparad ✓';$('save').disabled=true}};
    $('save').textContent='Spara teckningen';$('save').disabled=false;
    $('all').hidden=!current;$('reward').showModal();
  }
  $('stars').onclick=()=>reward(false);
  $('reward').querySelector('[data-close]').onclick=()=>$('reward').close();
  $('all').onclick=()=>home();
  function link(l){
    return urls.drawingPath(category)+'?motiv='+encodeURIComponent(l.id)+(l.track&&l.track!=='rita'?'&ovning='+l.track:'');
  }
  function allowChange(){
    return !pad?.hasInk()||confirm('Teckningen är inte sparad. Vill du lämna den utan att spara?');
  }
  function clear(){
    pause();silence();loadToken++;paint=null;
    if($('reward').open)$('reward').close();
    pad?.destroy();pad=null;$('pad').replaceChildren();
    if(mode==='class')leaveFull();
  }
  function updateHomeTitle(){
    const route=urls.drawings.find(a=>a.filter===category);
    const heading=route?route.title:'Välj ett motiv';
    $('heading').textContent=heading;
    document.title=route?route.title+' – How to Draw | Fritidsparken':'How to Draw – lär dig rita steg för steg | Fritidsparken';
    document.querySelector('link[rel="canonical"]').href=urls.base+urls.drawingPath(category);
  }
  function home(push=true){
    if(!allowChange())return false;
    clear();current=null;mode='paper';delete $('app').dataset.mode;
    $('back').href='/';$('back').querySelector('span').textContent='Fritidsparken';
    $('home').hidden=false;$('lesson').hidden=true;
    if(push)history.replaceState(null,'',urls.drawingPath(category));
    updateHomeTitle();
    renderHome();window.scrollTo(0,scroll);return true;
  }
  $('back').onclick=e=>{if(current){e.preventDefault();home()}};
  async function loadLesson(l){
    const token=++loadToken;
    paint=null;pause();silence();
    $('retry').hidden=true;$('loading').hidden=false;$('loading').textContent='Hämtar bilden …';
    $('instructions').hidden=true;$('playback').hidden=true;
    guide.getContext('2d').clearRect(0,0,800,800);
    pad?.setGuide(null);
    const ref=$('reference');ref.hidden=false;ref.getContext('2d').clearRect(0,0,132,132);
    try{
      const draw=await RitLektioner.prepare(l);
      if(token!==loadToken)return;
      paint=draw;
      if(l.track)await fillCover(ref,l);
      if(token!==loadToken)return;
      $('loading').hidden=true;$('instructions').hidden=false;$('playback').hidden=false;
      setStep(step);
    }catch(err){
      if(token!==loadToken)return;
      console.error(err);
      $('loading').textContent='Bilden gick inte att öppna.';$('loading').hidden=false;
      $('retry').hidden=false;$('retry').onclick=()=>loadLesson(l);
    }
  }
  function enter(l,push=true){
    const same=current&&current.id===l.id;
    if(!same&&!allowChange())return false;
    if(!current)scroll=window.scrollY;
    if(same){pause();silence();if($('reward').open)$('reward').close()}
    else {clear();if(mode==='class')mode=beforeClass}
    current=l;
    if(push)history[same?'replaceState':'pushState'](null,'',link(l));
    const continuation=resumable()===l && (resume.version||1)===(l.version||1);
    step=continuation&&Number.isInteger(resume.step)&&l.steps[resume.step]?resume.step:0;
    picks=l.steps.map((s,i)=>continuation&&s.choices?.[resume.picks?.[i]]?Number(resume.picks[i]):0);
    $('home').hidden=true;$('lesson').hidden=false;
    $('back').href=urls.drawingPath(category);$('back').querySelector('span').textContent=category==='Alla'?'Alla motiv':category;
    $('subject').textContent=l.title;$('course').textContent='How to Draw · '+levels[l.level];
    document.title=label(l)+' – How to Draw | Fritidsparken';
    const group=groupsById.get(l.id);$('tracks').replaceChildren();
    if(group.length>1)for(const item of group){
      const b=button($('tracks'),tracks[item.track],()=>{if(current!==item)enter(item)});
      b.setAttribute('aria-pressed',String(l===item));
    }
    layout(mode);loadLesson(l);window.scrollTo(0,0);return true;
  }
  function route(){
    const params=new URLSearchParams(location.search);
    category=categoryFromUrl();
    const group=groupsById.get(params.get('motiv'));
    const ok=group?enter(group.find(l=>l.track===params.get('ovning'))||group[0],false):home(false);
    if(!ok&&current)history.pushState(null,'',link(current));
  }
  addEventListener('popstate',route);
  addEventListener('beforeunload',event=>{
    if(pad?.hasInk()){event.preventDefault();event.returnValue=true}
  });
  addEventListener('keydown',e=>{
    if(!current||document.querySelector('dialog[open]')||e.target.matches('input,select,textarea')||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key==='ArrowRight'&&step+1<current.steps.length)setStep(step+1);
    if(e.key==='ArrowLeft')setStep(step-1,false);
    if(e.key==='Escape'&&mode==='class'){leaveFull();layout(beforeClass)}
  });
  $('stars').querySelector('span').textContent=done.size;
  route();
})();
