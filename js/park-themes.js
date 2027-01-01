/* Two optional front pages. Navigation, search, game launches and counters
   all use the same controls and data as Standard. */
(() => {
  'use strict';
  const body = document.body;
  const header = document.querySelector('.std-topbar');
  const categories = document.querySelector('.std-categories');
  const hub = window.FPGameHub;
  if (!header || !categories || !hub) return;

  const icons = {
    game: '<path d="M8 6c-3-1-4 0-5 4l-1.6 7a2 2 0 0 0 3.6 1l3-3h8l3 3a2 2 0 0 0 3.6-1L21 10c-1-4-2-5-5-4a14 14 0 0 1-8 0Z"/><path d="M5.5 10.5h4m-2-2v4M16 11h.2M18.5 9h.2"/>',
    craft: '<circle cx="6" cy="6" r="3.1"/><circle cx="6" cy="18" r="3.1"/><path d="m8 8 13 13M8 16 21 3"/>',
    leaf: '<path d="M12 22v-6C12 7 3 8 2 8c0 7 4 9 10 9m0-4C12 4 17 2 22 2c0 6-1 11-10 11Z"/>',
    cup: '<path d="M6 3h12v5c0 9-12 9-12 0ZM6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 3v5m-5 1h10"/>',
    home: '<path d="m2 11 10-9 10 9M5 9v12h5v-6h4v6h5V9"/>',
    star: '<path d="m12 2 3.2 6.5 7.2 1-5.2 5 1.2 7.1L12 18.3l-6.4 3.3 1.2-7.1-5.2-5 7.2-1Z"/>',
    play: '<path d="M4 4c0-1.7 1-2.1 2.5-1.4l14 8a1.6 1.6 0 0 1 0 2.8l-14 8C5 22.1 4 21.7 4 20Z"/>',
    next: '<path d="m9 5 7 7-7 7"/>',
    prev: '<path d="m15 5-7 7 7 7"/>'
  };
  const icon = key => `<svg class="park-ico park-${key}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`;
  const button = (action, label, content, cls='') =>
    `<button type="button" class="${cls}" ${action} aria-label="${label}">${content}</button>`;
  const links = [
    ['game', 'Spel', 'data-standard-category="Spel"'],
    ['craft', 'Pyssel', 'data-standard-category="Pyssel"'],
    ['leaf', 'Aktiviteter', 'data-park-target="park-all"'],
    ['cup', 'Topplistan', 'data-standard-category="ranking"']
  ];
  const categoryArt = {game:'spel',craft:'pyssel',cup:'topplistan',leaf:'aktiviteter',outdoor:'rastlekar',drawing:'rita',daily:'dagens',create:'skapa',origami:'origami',tools:'verktyg',star:'farglagga'};
  const categoryIcon = key => categoryArt[key] ? `<svg class="park-ico park-${key} fp-category-art" aria-hidden="true" viewBox="0 0 100 100"><g class="fp-category-motion"><image class="fp-category-light" href="./assets/category-icons/${categoryArt[key]}-light.webp" width="100" height="100"/><image class="fp-category-neon" href="./assets/category-icons/${categoryArt[key]}-neon.webp" width="100" height="100"/></g></svg>` : icon(key);
  const navButton = ([key,label,action]) => {
    const cat=action.match(/data-standard-category="([^"]+)"/)?.[1];
    const content=categoryIcon(key)+`<span>${label}</span>`+icon('next');
    return cat?`<a href="${FPCategoryRoutes.parkPath(cat)}" class="park-link link-${key}" ${action} aria-label="${label}">${content}</a>`:button(action,label,content,'park-link link-'+key);
  };
  const outdoor = ['outdoor','Rastlekar','data-standard-category="Rast"'];
  const drawing = ['drawing','How to Draw','data-standard-category="Rita steg-för-steg"'];
  const daily = ['daily','Dagens utmaning','data-standard-category="daily"'];
  const mobileShortcuts = [
    daily,
    ['create','Skapa','data-standard-category="Skapa"'],
    ['origami','Origami','data-standard-category="origami"'],
    ['tools','Verktyg','data-standard-category="Roliga verktyg"'],
    outdoor
  ];
  const coloring = ['star','Färglägga','data-standard-category="Mandala"'];
  header.insertAdjacentHTML('afterbegin',`
    <a class="park-brand" aria-label="Fritidsparken.se" href="/" data-standard-category="Alla">${icon('play')}${icon('game')}<span>Fritidsparken<small>.se</small></span></a>`);
  const lastBrand = header.querySelector('.std-plugg') || header.querySelector('.park-brand');
  header.querySelector('.std-plugg')?.setAttribute('aria-label','Pluggparken.se');
  lastBrand.insertAdjacentHTML('afterend',`
    <nav class="park-nav" aria-label="Huvudmeny">${[['home','Hem','data-standard-category="Alla"'],...links,daily,drawing].map(navButton).join('')}</nav>`);
  // Keep the full accessible name, with a shorter caption on phones.
  lastBrand.insertAdjacentHTML('afterend',`<nav class="park-quick" aria-label="Snabbval">
    ${mobileShortcuts.map(navButton).join('')}</nav>`);
  header.querySelector('.park-quick .link-daily span').textContent='Utmaning';
  header.parentElement.classList.add('park-header');
  const portal = document.createElement('div');
  portal.className='park-landing';
  const arrow = (delta, noun) => button(`data-step="${delta}"`, (delta>0?'Nästa ':'Föregående ')+noun,
    icon(delta>0?'next':'prev'),'park-arrow');
  const shelf = (type,title) => `<section class="park-shelf park-${type}" aria-label="${title}">
    <div class="park-heading"><h2>${icon('game')}<span>${title}</span>${icon('star')}</h2>
      <button type="button" data-standard-category="Spel">Visa alla spel ${icon('next')}</button></div>
    <div class="park-deck">${arrow(-1,'spel')}<div class="park-track"></div>${arrow(1,'spel')}</div>
    <div class="park-pages"></div>
  </section>`;
  portal.innerHTML=`
    <section class="park-feature" aria-label="Utvalda spel" aria-roledescription="bildspel">
      <div class="park-scene"></div>
      <div class="park-story" aria-live="polite">
        <span class="park-sticker">${icon('star')} Speltips</span>
        <h1></h1><p></p>
        <div class="park-actions">
          <button type="button" class="park-primary" data-standard-game="fjallglod">${icon('play')}Spela nu</button>
          <button type="button" data-park-info>Läs mer</button>
        </div>
      </div>
      ${arrow(-1,'speltips')}${arrow(1,'speltips')}<div class="park-pages"></div>
    </section>
    <section class="park-welcome">
      <h1>Välkommen till <strong>Fritidsparken!</strong></h1>
      <p>Spel · Pyssel · Aktiviteter</p>
      <button type="button" class="park-primary" data-standard-category="Spel">${icon('play')} Utforska spelen</button>
    </section>
    <nav class="park-tiles" aria-label="Genvägar">${[...links,outdoor,drawing,coloring].map(navButton).join('')}</nav>
    <div class="park-layout">
      ${shelf('latest','Spelnyheter')}
      ${shelf('popular','Populära spel')}
      <section class="fp-board" id="fp-board" aria-label="Topplistan"></section>
      <section class="park-tip">
        <h2>${icon('star')}Dagens tips</h2>
        <p>Vik en figur av papper i Origamistudion.</p>
        <button type="button" class="park-more" data-standard-category="origami">Välj figur ${icon('next')}</button>
      </section>
    </div>`;
  const all=document.createElement('div');
  all.className='park-all';
  all.id='park-all';
  all.tabIndex=-1;
  all.innerHTML='<h2>Alla aktiviteter</h2>';
  categories.parentElement.before(portal,all);
  const search=header.querySelector('.std-header-search');
  const searchPanel=document.querySelector('.std-search-panel');
  document.addEventListener('click',e=>{
    if(searchPanel.hidden||e.target.closest('.std-header-search,.std-search-panel'))return;
    if(e.target.closest('#seasonPicker,[data-park-target]')){
      searchPanel.hidden=true;
      search.setAttribute('aria-expanded','false');
    }
  });
  const get=id=>hub.games.find(game=>game.id===id);
  const cover=game=>game.id==='pingis'?'./assets/park-themes/pingis.webp':'./assets/'+game.image;

  // Slides change on request, never on a timer.
  const slides = [
    ['fjallglod','Skidspelet','Åk skidor i en öppen fjällvärld, klara utmaningar och ta dig an Fjällcupen!'],
    ['formula-legends','Racing','Välj ditt team och slå ditt varvrekord på tio banor.'],
    ['nova','Plattformsäventyr','Svinga dig i lianer och utforska fyra världar.'],
    ['skatepark','Skateboard','Gör trick på gatorna i Stockholm, San Francisco och New York.'],
    ['downhill','Mountainbike','Cykla utför berget och håll balansen över träbroarna.']
  ].filter(([id])=>get(id));
  const feature=portal.querySelector('.park-feature');
  const info=document.createElement('dialog');
  info.className='park-info';
  info.setAttribute('aria-labelledby','park-info-title');
  info.innerHTML='<form method="dialog"><button aria-label="Stäng">×</button></form><h2 id="park-info-title"></h2><p></p><button class="park-primary" type="button" data-standard-game>Spela nu</button>';
  body.append(info);
  info.querySelector('[data-standard-game]').addEventListener('click',()=>info.close());
  function dots(target,count,at,labels) {
    if(target.childElementCount!==count) {
      target.innerHTML=Array.from({length:count},(_,i)=>button(`data-page="${i}"`, labels?.[i]||'Visa sida '+(i+1),'')).join('');
    }
    [...target.children].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===at)));
  }
  let index=0;
  function showSlide(next){
    index=(next+slides.length)%slides.length;
    const [id,kind,summary]=slides[index], game=get(id);
    const scene=feature.querySelector('.park-scene');
    scene.classList.toggle('ski',id==='fjallglod');
    scene.style.backgroundImage=id==='fjallglod'?'':`url("${cover(game)}")`;
    const heading=feature.querySelector('h1'), label=document.createElement('small');
    label.textContent=kind;
    heading.replaceChildren(game.title,label);
    feature.querySelector('p').textContent=summary;
    feature.querySelector('[data-standard-game]').dataset.standardGame=id;
    dots(feature.querySelector('.park-pages'),slides.length,index,slides.map(([key])=>'Visa '+get(key).title));
  }
  feature.addEventListener('click',e=>{
    const action=e.target.closest('button');
    if(!action)return;
    if(action.hasAttribute('data-step'))showSlide(index+Number(action.dataset.step));
    if(action.hasAttribute('data-page'))showSlide(Number(action.dataset.page));
    if(action.hasAttribute('data-park-info')){
      const game=get(slides[index][0]);
      info.querySelector('h2').textContent=game.title;
      info.querySelector('p').textContent=game.text;
      info.querySelector('[data-standard-game]').dataset.standardGame=game.id;
      info.showModal();
    }
  });
  const motion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
  function deck(name){
    const row=portal.querySelector('.park-'+name);
    const track=row.querySelector('.park-track');
    const pages=row.querySelector('.park-pages');
    const count=()=>Number(getComputedStyle(track).getPropertyValue('--per-page'))||1;
    const step=()=>track.children[1]?.offsetLeft-track.children[0]?.offsetLeft||track.clientWidth;
    const maxPage=()=>Math.ceil(track.childElementCount/count())-1;
    const currentPage=()=>track.scrollLeft+track.clientWidth>=track.scrollWidth-2?maxPage():Math.round(track.scrollLeft/(count()*step()));
    const refresh=()=>{
      if(!track.clientWidth||!track.children.length)return;
      row.classList.toggle('one-page',!maxPage());
      if(name==='latest')dots(pages,maxPage()+1,currentPage());
    };
    new ResizeObserver(refresh).observe(track);
    track.addEventListener('scroll',refresh,{passive:true});
    row.addEventListener('click',e=>{
      const control=e.target.closest('[data-step],[data-page]');
      if(!control)return;
      const {step:delta,page}=control.dataset;
      const destination=delta?(currentPage()+Number(delta)+maxPage()+1)%(maxPage()+1):Number(page);
      track.scrollTo({left:step()*destination*count(),behavior:motion()});
    });
    let last='';
    return games=>{
      const signature=games.map(g=>g.id).join(',');
      if(signature===last)return;
      last=signature;
      const focused=track.contains(document.activeElement)?document.activeElement.dataset.standardGame:null;
      const cards=games.map(game=>{
        const card=document.createElement('button');
        card.type='button';
        card.dataset.standardGame=game.id;
        card.className='park-game-card';

        const img=new Image();
        img.loading='lazy';
        img.decoding='async';
        img.alt='';
        img.src=cover(game);
        const title=document.createElement('span');
        title.textContent=game.title;
        card.append(img,title);
        card.insertAdjacentHTML('beforeend',hub.releaseBadge(game));
        return card;
      });
      track.replaceChildren(...cards);
      if(focused)cards.find(btn=>btn.dataset.standardGame===focused)?.focus({preventScroll:true});
      refresh();
    };
  }
  const latest=deck('latest'),popular=deck('popular');
  function populate(){
    if(!body.matches('.fp-neon,.fp-v2'))return;
    latest(hub.games.slice(0,15));
    const ranked=new Map(hub.games.map(g=>[g.statsId||g.id,g]));
    const hits=(window.FPRankingRows||[]).filter(row=>row.opens>0).map(row=>ranked.get(row.activity_id)).filter(Boolean);
    const fallback=['blockvarlden','formula-legends','basket-legends-3d','rymdaventyret','downhill','skatepark','kart','minigolf','nova','fjallglod','bingo','prince-of-persia'].map(get).filter(Boolean);
    const data=hits.length>=3?hits.slice(0,18):fallback;
    const label=hits.length>=3?(body.matches('.fp-neon')?'Populära spel just nu':'Populära spel'):'Utvalda spel';
    portal.querySelector('.park-popular h2 span').textContent=label;
    popular(data);
  }
  document.addEventListener('fp:ranking-update',populate);
  // The original themes show the category grid without the shelf heading.
  categories.tabIndex=-1;
  function showActivities(){
    if(!all.getClientRects().length&&!categories.getClientRects().length){
      if(location.pathname!=='/' || location.search){
        location.assign('/#park-all');
        return;
      }
      const searchInput=document.getElementById('standardSearch');
      searchInput.value='';
      searchInput.dispatchEvent(new Event('input'));
    }
    const section=all.getClientRects().length ? all : categories;
    section.focus({preventScroll:true});
    section.scrollIntoView({block:'start',behavior:motion()});
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-park-target="park-all"]'))showActivities();
  });
  if(location.hash==='#park-all'&&body.classList.contains('std-home'))requestAnimationFrame(showActivities);
  function sync(atHome,category){
    const active=body.matches('.fp-neon,.fp-v2');
    if(!active&&info.open)info.close();
    for(const link of header.querySelectorAll(':is(.park-nav,.park-quick) [data-standard-category]')){
      const selected=link.dataset.standardCategory===category && (category!=='Alla'||atHome);
      link.classList.toggle('active',selected);
      if(selected)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    header.querySelector('.link-leaf').classList.toggle('active',!atHome&&!['Spel','Pyssel','Alla','ranking','daily','Rita steg-för-steg'].includes(category));
    header.querySelector('.link-game').classList.toggle('featured',atHome);
    if(atHome)populate();
  }
  showSlide(0);
  window.FPParkHome={sync};
  sync(body.classList.contains('std-home'),category);
})();
