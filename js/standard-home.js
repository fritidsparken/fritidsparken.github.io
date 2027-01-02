/* Shared Fritidsparken presentation. Games, painter and calendar retain their lifecycles. */
(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const isStandard = () => true;
  const currentSeason = () => document.body.classList.contains('halloween') ? 'halloween' : document.body.classList.contains('christmas') ? 'christmas' : 'standard';
  const originalDraw = draw, originalFilters = drawFilters;
  const routes=window.FPCategoryRoutes;
  const href=cat=>routes.parkPath(cat);
  const simpleClick=e=>e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey;
  const legacyTop = document.querySelector('.topin');
  const controls = ['theme','seasonPicker','halloweenSound'].map(id => document.getElementById(id));
  const palettes = ['#dcf2d6','#fff0cb','#ffe5c6','#fff0b6','#ffdeea','#d4efff','#d7f2df','#e9dfff','#e1e4ff','#ffdeeb','#d2f4ee','#e6f5da'];
  const categories = [['Topplistan','ranking','trophy'],['Dagens utmaning','daily','daily'],['Skapa','Skapa','create'],['Pyssel','Pyssel','palette'],['Färglägga','Mandala','pencils'],['Klippdockor','Klippdockor','dolls'],['How to Draw','Rita steg-för-steg','draw'],['Rastlekar','Rast','ball'],['Fritidsgympa','Fritidsgympa','gym'],['Spel','Spel','game'],['Roliga verktyg','Roliga verktyg','tools'],['Origami','origami','origami']];
  const categoryArt = {
    trophy:'topplistan', daily:'dagens', create:'skapa', palette:'pyssel', pencils:'farglagga',
    dolls:'klippdockor', draw:'rita', ball:'rastlekar', gym:'gympa',
    game:'spel', tools:'verktyg', origami:'origami'
  };
  const categoryImages = name => ['light','neon'].map(variant =>
    `<image class="fp-category-${variant}" href="./assets/category-icons/${name}-${variant}.webp" width="100" height="100"/>`
  ).join('');
  let iconId = 0, browseAll = false;
  function icon(kind) {
    if (categoryArt[kind]) return `<svg class="std-icon" data-icon="${kind}" viewBox="0 0 100 100" aria-hidden="true"><g class="std-icon-motion">${categoryImages(categoryArt[kind])}</g></svg>`;
    const id = 'std-icon-' + (++iconId);
    const shapes = {
      gift:'<rect x="16" y="40" width="68" height="43" rx="6" fill="#c93f3f"/><rect x="12" y="31" width="76" height="14" rx="5" fill="#e7514a"/><path d="M47 31v52h9V31Z" fill="#f6d363"/><path d="M50 30C17 29 31 8 41 15q9 5 9 15Zm0 0C83 29 69 8 59 15q-9 5-9 15Z" fill="none" stroke="#f6d363" stroke-width="6"/>',
      pumpkin:'<path d="M48 26c-4-10 0-17 7-20" fill="none" stroke="#528341" stroke-width="6" stroke-linecap="round"/><ellipse cx="50" cy="57" rx="35" ry="27" fill="#f19b32"/><path d="M50 30c-13 7-13 48 0 54m0-54c13 7 13 48 0 54" fill="none" stroke="#c96c22" stroke-width="3"/><path d="m31 52 7-8 6 8Zm25 0 7-8 6 8ZM32 63q18 17 36 0" fill="#58371f"/>',
      brick:'<path d="m13 42 37-19 38 20v30L50 91 13 72Z" fill="#58b864"/><path d="m13 42 37 19 38-18-38-20Z" fill="#8cce76"/><path d="M50 61v30l38-18V43Z" fill="#359652"/><g fill="#64b75f"><ellipse cx="37" cy="39" rx="10" ry="5"/><ellipse cx="61" cy="39" rx="10" ry="5"/><path d="M27 31h20v8H27m24-8h20v8H51"/></g><g fill="#a2dc87"><ellipse cx="37" cy="31" rx="10" ry="5"/><ellipse cx="61" cy="31" rx="10" ry="5"/></g>',
      bulb:'<path d="M36 67c0-13-16-17-12-36 5-25 44-25 50 0 5 19-13 25-13 36Z" fill="#f5c43c"/><path d="M36 65h25v15H36Z" fill="#70818b"/><path d="M40 81h17l-3 7h-11Z" fill="#3e5263"/><path d="m43 64-6-22 12 8 12-8-6 22" fill="none" stroke="#fff1a1" stroke-width="3"/><path d="M49 2v8M15 14l6 7M4 42h10m72 0h10M77 17l7-7" stroke="#e9b12e" stroke-width="4" stroke-linecap="round"/>',
      chair:'<rect x="25" y="19" width="51" height="49" rx="16" fill="#59a6d8"/><rect x="27" y="55" width="47" height="24" rx="9" fill="#83bfe4"/><rect x="13" y="46" width="19" height="35" rx="9" fill="#3c91c6"/><rect x="69" y="46" width="19" height="35" rx="9" fill="#3c91c6"/><path d="M23 79v10m55-10v10" stroke="#485d6d" stroke-width="6"/><path d="M35 26q16-5 32 0" stroke="#c2e5f5" stroke-width="3" fill="none"/>',
    };
    return `<svg class="std-icon" data-icon="${kind}" viewBox="0 0 100 100" aria-hidden="true"><defs><filter id="${id}" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="4" stdDeviation="2" flood-color="#244331" flood-opacity=".18"/></filter></defs><g filter="url(#${id})"><g class="std-icon-motion">${shapes[kind]}</g></g></svg>`;
  }
  const searchIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>';
  const header = document.createElement('header');
  header.className = 'std-header standard-only';
  header.innerHTML = `<div class="std-topbar"><div class="std-christmas-slot"></div><button class="std-menu-toggle" aria-expanded="false" aria-controls="stdNavigation" aria-label="Öppna huvudmenyn"><span></span><span></span><span></span></button><nav id="stdNavigation" aria-label="Huvudmeny">${[['Hem','Alla','⌂'],['Skapa','Skapa','✂'],['Pyssel','Pyssel','◉'],['Färglägga','Mandala','✎'],['Fritidsgympa','Fritidsgympa','↗'],['Spel','Spel','⊞'],['Roliga verktyg','Roliga verktyg','⚒']].map(([label,cat,symbol])=>`<a href="${href(cat)}" data-standard-category="${cat}"><span aria-hidden="true">${symbol}</span>${label}</a>`).join('')}</nav><div class="std-controls"></div><div class="fp-visitor-tools"><button type="button" class="std-header-search" aria-label="Sök aktiviteter">${searchIcon}</button></div></div>`;
  // Keep the original brand and Pluggparken control when enhancing the header.
  header.querySelector('.std-topbar').prepend(legacyTop.querySelector('.fp-sites'));
  document.body.prepend(header);
  const hero = document.createElement('section');
  hero.className = 'std-hero standard-only';
  hero.setAttribute('aria-labelledby','stdTitle');
  hero.innerHTML = `<img class="std-hero-image" alt="Barn och en hund vid en trädkoja med utsikt över en svensk sjö" width="1536" height="1024" fetchpriority="high"><div class="std-hero-copy"><h1 id="stdTitle">Fritidsparken<span>.se</span></h1><p>Aktiviteter, pyssel, spel och inspiration<br>för en rolig fritid!</p><div class="std-hero-benefits"><span>💡 Massor av idéer</span><span>💚 En roligare fritid</span><span>👋 För 6–12 år</span></div></div>`;
  document.querySelector('main').before(hero);
  const home = document.createElement('div');
  home.id = 'standardHome';home.className = 'standard-only';
  document.querySelector('.hero').after(home);
  const categoryPanel = () => `<section class="std-categories" aria-label="Utforska kategorier">${categories.map(([label,cat,symbol],i)=>`<a href="${href(cat)}" data-standard-category="${cat}" style="--tile:${palettes[i]};--icon-delay:-${i*.43}s;--icon-period:${2.5+(i%3)*.4}s">${icon(symbol)}<span class="std-category-label">${(cat==='Rita steg-för-steg'?['How to','Draw']:label.split(' ')).map(word=>`<span>${esc(word)}</span>`).join(' ')}</span></a>`).join('')}</section>`;
  const categoryNavigation = document.createElement('div');
  categoryNavigation.innerHTML = categoryPanel();
  home.before(categoryNavigation);
  const ranking = document.getElementById('fp-ranking');
  // The ranking data source is the same on the home page and the new ranking URL.
  const rankParent=ranking?.parentNode;
  const rankMarker=document.createComment('rank-home');
  rankParent?.insertBefore(rankMarker,ranking);
  let boardMarker=null;
  function showRankingPage(active){
    const board=document.getElementById('fp-board');
    if(active){
      if(board&&!boardMarker){boardMarker=document.createComment('board-home');board.parentNode.insertBefore(boardMarker,board);}
      const panel=board||ranking;
      if(panel){panel.hidden=false;panel.style.display='';document.getElementById('catalog').replaceChildren(panel);}
      if(board&&ranking){rankParent?.insertBefore(ranking,rankMarker);ranking.hidden=true;}
    }else{
      if(boardMarker&&board){boardMarker.parentNode?.insertBefore(board,boardMarker);boardMarker.remove();boardMarker=null;}
      if(ranking&&rankParent){rankParent.insertBefore(ranking,rankMarker);ranking.hidden=true;}
    }
  }
  document.addEventListener('DOMContentLoaded',()=>{if(category==='ranking')showRankingPage(true);});
  const searchPanel = document.createElement('form');
  searchPanel.className = 'std-search-panel standard-only';
  searchPanel.setAttribute('role', 'search');
  searchPanel.hidden = true;
  searchPanel.innerHTML = `<label for="standardSearch">Sök på Fritidsparken</label><input type="search" id="standardSearch" placeholder="Sök aktivitet, pyssel eller spel..." autocomplete="off">`;
  header.append(searchPanel);
  header.querySelector('.std-header-search').setAttribute('aria-expanded', 'false');
  const gameHub = window.FPGameHub;
  const gameItems = gameHub.games.map(g=>({...g,tag:g.type}));
  const shuffle = items => {const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;};
  const activityCard = (title,label,src,action,kind='craft',game=null) => {
    const artwork = src === null ? activityIcons.image(title) : typeof src === 'string'
      ? `<img src="${esc(src)}" alt="${esc(title)}" loading="lazy" decoding="async">`
      : drawingGuideSprite(src.motif,src.view);
    return `<button type="button" class="std-activity-card" ${action}>${artwork}${game?gameHub.releaseBadge(game):''}<span class="std-card-copy"><strong>${esc(title)}<span aria-hidden="true">›</span></strong><small class="std-label std-label-${kind}">${esc(label)}</small></span></button>`;
  };
  const sectionHead = (title,cat,symbol) => `<div class="std-section-heading"><h2><span aria-hidden="true">${symbol}</span>${title}</h2><button type="button" data-standard-category="${cat}" ${cat==='Alla'?'data-standard-browse-all':''}>Visa alla <span aria-hidden="true">→</span></button></div>`;
  function coloringCard(m) {
    const fullSizeReference = (m.type === "Fotbollsproffs" || m.type === "Superhjältar" || m.type === "Spel") && m.reference;
    const expansionReference = m.img?.startsWith("./assets/coloring-expansion-20261124/") && m.reference;
    const reference = fullSizeReference || expansionReference || (m.type === 'Bilar' ? m.img.replace('-preview.webp','-reference.webp') : m.type === 'Bakverk' ? m.img.replace('bakverk-uploads-20261020/','bakverk-coloring-20261024/').replace('.webp','-reference.webp') : '');
    return `<article class="mandala-card std-color-card"${fullSizeReference ? ` data-paint-image="${esc(m.img)}"` : ""} data-color-reference="${esc(reference)}"><button class="std-color-open" type="button" aria-label="Färglägg ${esc(m.title)} online"><img src="${esc(m.preview||m.img)}" alt="${esc(m.title)}" loading="lazy" decoding="async"></button><div class="mandala-info"><span class="mandala-label">${esc(m.type)}</span><h3>${esc(m.title)}</h3><div class="mandala-links"><a href="${esc(m.pdf||m.img)}" target="_blank" rel="noopener">Skriv ut</a></div></div></article>`;
  }
  const schoolCard=()=>activityCard('How to Draw','Lär dig rita',null,'data-standard-category="Rita steg-för-steg"','color');
  function homeMarkup() {
    const popular = [
      activityCard('Toarullefigurer','Pyssel',null,'data-standard-activity="Toarullefigurer"'),
      activityCard('Pärlmönster','Pyssel',null,'data-standard-pearl'),
      schoolCard(),
      activityCard('Hinderbana','Fritidsgympa',null,'data-standard-gym="Hinderbanan"','move'),
      activityCard('Minifigurscen','Pyssel',null,'data-standard-activity="Minifigurscen"','build')
    ].join('');
    const season=currentSeason();
    const colorPool=season==='standard'?mandalas.filter(m=>!['Halloween','Jul'].includes(m.type)&&!m.types?.some(t=>['Halloween','Jul'].includes(t))):mandalas.filter(m=>m.type===(season==='halloween'?'Halloween':'Jul')||m.types?.includes(season==='halloween'?'Halloween':'Jul'));
    const uniqueColors=[...new Map(colorPool.filter(m=>m.preview||m.img).map(m=>[m.preview||m.img,m])).values()];
    const newColors=shuffle(uniqueColors).slice(0,6);
    return `<section class="std-panel std-popular">${sectionHead('Populära aktiviteter','Alla','★')}<div class="std-popular-grid">${popular}</div></section><div class="std-discover"><section class="std-panel std-games">${sectionHead('Spela direkt i webbläsaren','Spel','🎮')}<div class="std-game-grid">${gameItems.slice(0,6).map(g=>`<button type="button" class="std-game-card" data-standard-game="${g.id}"><span class="std-game-art"><img src="./assets/${g.image}?v=game-covers-20261025-1" alt="" loading="lazy">${gameHub.releaseBadge(g)}<span class="std-play" aria-hidden="true">▶</span></span><span class="std-game-copy"><small>${g.tag}</small><strong>${g.title}</strong><span>Spela nu →</span></span></button>`).join('')}</div><div class="std-games-note">En liten spelpaus. Ett nytt äventyr. Välj ditt spel!</div></section><section class="std-panel std-coloring">${sectionHead('Nya färgläggningsbilder','Mandala','🖌️')}<div class="std-color-grid">${newColors.map(coloringCard).join('')}</div></section></div><section class="std-inspiration"><div>${icon('bulb')}</div><div><h2>Vad vill ni hitta på idag?</h2><p>En stund att skapa, en lek tillsammans eller något nytt att prova.</p></div><button type="button" data-standard-category="Roliga verktyg">Hitta en idé <span aria-hidden="true">→</span></button></section>`;
  }
  let presentedSeason = null;
  const results = document.createElement('div');results.className='std-results-heading standard-only';results.setAttribute('aria-live','polite');
  document.getElementById('catalog').before(results);
  // Course previews are only painted on a matching search, never on page load.
  const coursePreviews=new Map();
  function coursePreview(a){
    if(!coursePreviews.has(a.id)){
      const c=document.createElement('canvas');
      c.width=c.height=256;
      a.paint(c,a.steps.length-1,1);
      coursePreviews.set(a.id,c.toDataURL('image/webp',.88));
    }
    return coursePreviews.get(a.id);
  }
  function renderSearch(q) {
    const matches=value=>String(value).toLocaleLowerCase('sv').includes(q);
    const act=activities.filter(a=>matches(a.join(' ')));
    const gym=gymGames.filter(g=>matches(g.name+' '+g.description));
    const season=currentSeason();
    const colors=mandalas.filter(m=>(m.type!=='Jul'||season==='christmas')&&(season!=='standard'||(!['Halloween','Jul'].includes(m.type)&&!m.types?.some(t=>['Halloween','Jul'].includes(t))))&&matches(m.title+' '+m.type));
    const school=['How to Draw','Ritskolan','Rita steg för steg','Rita steg-för-steg'].some(matches);
    const motifQuery=q.replace(/^(?:rita steg[ -]för[ -]steg|ritskolan|rita|how to draw) +/,'');
    const extra=(window.RitKurs||[]).map(a=>({...a,name:a.id==='kurs-katt'?'Katt med känslor':a.title}));
    const fresh=(window.RitExtraMotiv||[]).map(a=>({...a,steps:[0],paint(canvas){
      const count=RitLinjer.plans.get(a.id).length;RitLinjer.prepare(a.id,'rita')(canvas,count,1,[]);
    }}));
    const drawings=[...drawingAnimals,...extra,...fresh].filter(a=>a.name.toLocaleLowerCase('sv').includes(motifQuery));
    const dolls=paperDolls.filter(m=>!matchesHoliday(m.title+' '+m.img)&&matches('Klippdockor '+m.title));
    const tools=funTools.filter(t=>matches('Roliga verktyg '+t.name+' '+t.desc));
    const games=gameItems.filter(g=>matches(g.title+' '+g.tag));
    const count=act.filter(a=>a[1]!=='Spel').length+games.length+gym.length+colors.length+Number(school)+drawings.length+dolls.length+tools.length;
    results.innerHTML=`<h2>${count} ${count===1?'träff':'träffar'} för ”${esc(document.getElementById('search').value)}”</h2><button type="button" data-standard-category="Alla">Rensa sökning ×</button>`;
    const activityHtml=act.filter(a=>a[1]!=='Spel').map(a=>activityCard(a[2],a[1],null,
      a[2]==='Pärlmönster'?'data-standard-pearl':`data-standard-activity="${esc(a[2])}"`)).join('');
    const gymHtml=gym.map(g=>activityCard(g.name,'Fritidsgympa',null,`data-standard-gym="${esc(g.name)}"`,'move')).join('');
    const drawingHtml=drawings.map(a=>activityCard('Rita '+a.name,'How to Draw',a.paint?coursePreview(a):{motif:a,view:'finished'},`data-standard-drawing="${esc(a.id)}"`)).join('');
    document.getElementById('catalog').innerHTML=count?`<div class="std-collection-grid">${school?schoolCard():''}${games.map(g=>activityCard(g.title,'Spel','./assets/'+g.image,`data-standard-game="${g.id}"`,'game',g)).join('')}${activityHtml}${gymHtml}${drawingHtml}${dolls.map(m=>activityCard(m.title,'Klippdockor',m.img,'data-standard-category="Klippdockor"')).join('')}${tools.map(t=>activityCard(t.name,'Roliga verktyg',null,`data-standard-tool="${esc(t.key)}"`)).join('')}</div>${colors.length?'<h3 class="std-search-subtitle">Färgläggningsbilder</h3><div class="std-search-color-grid">'+colors.map(coloringCard).join('')+'</div>':''}`:'<p class="empty">Inga träffar ännu. Prova exempelvis katt, pärlor eller flygpilot.</p>';
  }
  const matchesHoliday=value=>/halloween|mini-jul|jultomte|julgran/i.test(value);
  function syncPresentation() {
    const season=currentSeason();
    document.body.classList.add('std-design');
    const target=header.querySelector('.std-controls');
    for(const control of controls)if(control.parentNode!==target)target.append(control);
    // Never queue the monochrome theme picture behind Neon, Standard or a holiday.
    const picture=hero.querySelector('.std-hero-image');
    const art=document.body.classList.contains('fp-v2')||document.body.classList.contains('fp-neon')?'':season;
    if(picture.dataset.art!==art){
      picture.dataset.art=art;
      if(art){
        picture.alt=art==='halloween'?'Halloweenmiljö':art==='christmas'?'Julmiljö':'Barn och en hund vid en trädkoja med utsikt över en svensk sjö';
        picture.src=art==='standard'?'./assets/standard/nature-hero.jpg':'./assets/embedded/'+art+'-hero.jpg';
      }else if(picture.hasAttribute?.('src'))picture.removeAttribute('src');
    }
    if(presentedSeason!==season){
      presentedSeason=season;
      header.querySelector('.std-christmas-slot').innerHTML=season==='christmas'?'<a class="std-christmas-crafts" aria-label="Julpyssel" href="/julpyssel/" data-standard-category="Julpyssel">Julpyssel</a>':'';
      home.innerHTML=homeMarkup();
      const grid=home.querySelector('.std-color-grid');
      const fallback=shuffle(mandalas.filter(m=>(m.preview||m.img) && (season==='standard'?!['Halloween','Jul','Blommor & blad'].includes(m.type):m.type===(season==='halloween'?'Halloween':'Jul'))));
      const used=new Set([...grid.querySelectorAll('img')].map(img=>new URL(img.getAttribute('src'),location.href).href));
      grid.addEventListener('error',e=>{const img=e.target;if(img.tagName!=='IMG')return;const card=img.closest('.std-color-card');if(!card)return;let next;while((next=fallback.pop())&&used.has(new URL(next.preview||next.img,location.href).href)){}if(next){used.add(new URL(next.preview||next.img,location.href).href);card.outerHTML=coloringCard(next);}else card.remove();},true);
      const shortcut=document.getElementById('advent-today-shortcut');if(shortcut)hero.append(shortcut);
      hero.querySelector('.std-hero-copy p').innerHTML=season==='halloween'?'Kusligt roliga pyssel, spel och aktiviteter<br>för en spännande Halloween!':season==='christmas'?'Julpyssel, spel och aktiviteter<br>för en mysig jul!':'Aktiviteter, pyssel, spel och inspiration<br>för en rolig fritid!';
      header.querySelector('[data-seasonal-nav]')?.remove();
      if(season!=='standard'){
        const b=document.createElement('a');b.dataset.seasonalNav='';b.dataset.standardCategory=season==='halloween'?'Halloweenpyssel':'Julpyssel';b.href=href(b.dataset.standardCategory);b.textContent=season==='halloween'?'🎃 Halloweenpyssel':'🎄 Julpyssel';header.querySelector('#stdNavigation').append(b);
      }
    }
    return true;
  }
  draw=function(){
    if(!syncPresentation()){originalDraw();return;}
    const q=document.getElementById('search').value.trim().toLocaleLowerCase('sv');
    const atHome=category==='Alla'&&!q&&!pearlPage&&!browseAll;
    document.body.classList.toggle('std-home',atHome);document.body.classList.toggle('std-browsing',!atHome);
    home.hidden=!atHome;results.hidden=atHome;
    if(category!=='ranking')showRankingPage(false);
    window.FPParkHome?.sync(atHome,category);
    const categoryLinks = document.querySelectorAll(
      '.std-header [data-standard-category], .std-categories [data-standard-category]'
    );
    categoryLinks.forEach(link => {
      const active = link.dataset.standardCategory === category;
      link.classList.toggle('active', active);
      if (link.tagName === 'BUTTON'||link.tagName==='A') {
        if (active) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
    });
    document.getElementById('standardSearch').value=document.getElementById('search').value;
    if(atHome){window.FPGameHub?.stop();document.getElementById('catalog').innerHTML='';return;}
    results.innerHTML=`<h1>${esc(pearlPage?'Pärlmönster':category==='Mandala'&&mandalaStyle!=='Alla'?(routes.colors.find(a=>a.filter===mandalaStyle)?.title||mandalaStyle):routes.park.find(a=>a.key===category)?.title||category)}</h1><a class="category-home-link" href="/" data-standard-category="Alla">← Till startsidan</a>`;
    if(category==='daily'){
      window.FPGameHub?.stop();
      window.FPDaily.mount(document.getElementById('catalog'));
      return;
    }
    if(category==='ranking'){window.FPGameHub?.stop();showRankingPage(true);return;}
    if(category==='Alla'&&q&&!pearlPage){window.FPGameHub?.stop();renderSearch(q);return;}
    if(category==='origami'){
      window.FPGameHub?.stop();
      // Keep the title/back button in their dedicated heading row.
      // The gallery belongs in the same full-width catalog as other activities.
      document.getElementById('catalog').innerHTML='<div class="std-origami-embed"><iframe id="std-origami-frame" src="/origami/?embedded=1&amp;v=stable-grid-20261123" title="Origamistudion – välj en modell och vik papper" loading="eager" allow="fullscreen"></iframe></div>';
      return;
    }
    originalDraw();
  };
  // Scroll to the opened category content, not back to the icon grid.
  // Recalculate the header offset for portrait, landscape and desktop widths.
  function scrollToActivity(target){
    if(!target)return;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const headerHeight=header.getBoundingClientRect().height;
    const offset=(getComputedStyle(header).position==='fixed'||getComputedStyle(header).position==='sticky')?headerHeight+12:12;
    const top=Math.max(0,window.scrollY+target.getBoundingClientRect().top-offset);
    window.scrollTo({top,behavior:reduced?'instant':'smooth'});
  }
  function navigate(cat,scroll=true){
    if(cat==='Rita steg-för-steg'){location.assign(href(cat));return;}
    category=cat;pearlPage=false;selectedPearl=null;funTool=null;browseAll=false;
    document.getElementById('search').value='';document.getElementById('standardSearch').value='';
    header.classList.remove('menu-open');header.querySelector('.std-menu-toggle').setAttribute('aria-expanded','false');
    drawFilters();draw();
    if(scroll)scrollToActivity(cat==='Alla'?document.body:results);
  }
  header.querySelector('.std-menu-toggle').addEventListener('click',e=>{const expanded=header.classList.toggle('menu-open');e.currentTarget.setAttribute('aria-expanded',String(expanded));});
  header.addEventListener('keydown',e=>{if(e.key==='Escape'){header.classList.remove('menu-open');header.querySelector('.std-menu-toggle').setAttribute('aria-expanded','false');header.querySelector('.std-menu-toggle').focus();}});
  const searchInput=document.getElementById('standardSearch');
  const searchButton=header.querySelector('.std-header-search');
  function closeSearch(){searchPanel.hidden=true;searchButton.setAttribute('aria-expanded','false');}
  searchButton.addEventListener('click',()=>{searchPanel.hidden=!searchPanel.hidden;searchButton.setAttribute('aria-expanded',String(!searchPanel.hidden));if(!searchPanel.hidden)searchInput.focus();});
  function search(){category='Alla';pearlPage=false;funTool=null;selectedPearl=null;browseAll=false;document.getElementById('search').value=searchInput.value;drawFilters();draw();}
  searchInput.addEventListener('input',search);
  searchPanel.addEventListener('submit',e=>{e.preventDefault();search();closeSearch();results.scrollIntoView({behavior:'smooth',block:'start'});});
  searchPanel.addEventListener('keydown',e=>{if(e.key==='Escape'){closeSearch();searchButton.focus();}});
  document.getElementById('search').addEventListener('input',()=>{if(isStandard()){searchInput.value=document.getElementById('search').value;draw();}});
  document.addEventListener('click',e=>{
    if(!isStandard())return;
    const nav=e.target.closest('[data-standard-category]');if(nav){
      if(nav.tagName==='A'&&!simpleClick(e))return;
      // Home is already mounted. Preserve normal links on category pages,
      // including opening the logo in a new tab.
      if(nav.dataset.standardCategory==='Alla' && nav.tagName==='A' && location.pathname==='/' && !location.search && !e.defaultPrevented){
        e.preventDefault();
        closeSearch();
        if(location.hash)history.replaceState(history.state,'','/');
        if(!document.body.classList.contains('std-home'))navigate('Alla',false);
        header.classList.remove('menu-open');
        header.querySelector('.std-menu-toggle').setAttribute('aria-expanded','false');
        window.scrollTo({top:0,behavior:'instant'});
        return;
      }
      if(nav.hasAttribute('data-standard-browse-all')){e.preventDefault();closeSearch();navigate('Alla',false);browseAll=true;draw();scrollToActivity(results);return;}
      if(nav.tagName==='A'&&nav.getAttribute('href')===href(nav.dataset.standardCategory))return;
      e.preventDefault();location.assign(href(nav.dataset.standardCategory));return;
    }
    const game=e.target.closest('[data-standard-game]');if(game){navigate('Spel',false);window.FPGameHub?.open(game.dataset.standardGame);return;}
    const activity=e.target.closest('[data-standard-activity]');if(activity){const title=activity.dataset.standardActivity;if(title==='Pärlmönster'){location.assign('/parlmonster/');return;}if(title==='Klippdockor – färglägg och klipp ut'){navigate('Klippdockor');return;}const item=activities.find(a=>a[2]===title);if(item)openParkActivity(item);return;}
    const gym=e.target.closest('[data-standard-gym]');if(gym){const g=gymGames.find(g=>g.name===gym.dataset.standardGym);if(g)openParkActivity([g.emoji,'Fritidsgympa',g.name,g.description,g.minutes+' min',g.steps]);return;}
    if(e.target.closest('[data-standard-pearl]')){location.assign('/parlmonster/');return;}
    const drawing=e.target.closest('[data-standard-drawing]');if(drawing){openRitSchool(drawing.dataset.standardDrawing);return;}
    const tool=e.target.closest('[data-standard-tool]');if(tool){navigate('Roliga verktyg',false);funTool=tool.dataset.standardTool;draw();return;}
    const color=e.target.closest('.std-color-open');if(color){const paint=color.closest('.mandala-card').querySelector('.fp-online-actions button');if(paint)paint.click();else navigate('Mandala');}
  });
  // Theme changes run through the existing draw() call. Attribute observation
  // also covers theme changes from extensions without watching catalog churn.
  new MutationObserver(()=>{
    if(!document.body.classList.contains('std-design')||presentedSeason!==currentSeason()){
      drawFilters();draw();
    }
    activityIcons.syncTheme();
  }).observe(document.body,{attributes:true,attributeFilter:['class']});
  drawFilters();draw();
  // Standalone activity pages submit to the site's existing search and themes.
  const entry = new URLSearchParams(location.search);
  const direct=routes.fromPath(location.pathname);
  const requestedCategory=entry.get('category');
  // Keep old query-string bookmarks working, without generating duplicate SEO pages.
  if(requestedCategory==='Rita steg-för-steg'||requestedCategory==='How to Draw'||requestedCategory==='Ritskolan'){
    openRitSchool(entry.get('motiv'),true);return;
  }
  if(direct&&direct.key!=='Alla'){
    if(direct.key==='pearl'){navigate('Pyssel',false);pearlPage=true;pearlLevel='Alla';draw();}
    else {if(direct.kind==='color')mandalaStyle=direct.filter;category=direct.key;drawFilters();draw();}
    if(entry.has('q')){document.getElementById('search').value=entry.get('q');draw();}
    if(category==='Spel'&&entry.has('spel'))window.FPGameHub?.open(entry.get('spel'));
    if(category==='Roliga verktyg'&&entry.has('verktyg')&&funTools.some(t=>t.key===entry.get('verktyg'))){funTool=entry.get('verktyg');draw();}
    if(category==='Julpyssel'&&!christmasCraftsActive()){
      if(window.FPThemeStart.requested!=='christmas')showChristmasNotice();
    }else if(entry.has('aktivitet')){
      const wanted=entry.get('aktivitet');
      const list=category==='Julpyssel'?christmasCrafts:category==='Halloweenpyssel'?halloweenCrafts:activities.filter(a=>a[1]===category);
      const item=list.find(a=>a[2]===wanted);
      if(item)openParkActivity(item);
      else if(category==='Fritidsgympa'){const g=gymGames.find(g=>g.name===wanted);if(g)openParkActivity([g.emoji,'Fritidsgympa',g.name,g.description,g.minutes+' min',g.steps]);}
    }
  }else if(routes.park.some(r=>r.key===requestedCategory)){
    const target=new URL(requestedCategory==='Mandala'?routes.colorPath(entry.get('tema')):href(requestedCategory),location.origin);
    for(const [key,value] of entry)if(key!=='category'&&key!=='tema')target.searchParams.append(key,value);
    location.replace(target.href);return;
  }else if(entry.has('q')){searchInput.value=entry.get('q');search();}
  const requestedSeason=window.FPThemeStart?.requested??entry.get('season');
  if(['standard','christmas','halloween','neon','standard-v2'].includes(requestedSeason)){
    // Apply a theme link once. A reload starts with the default palette.
    const url=new URL(location.href);
    url.searchParams.delete('season');
    history.replaceState(history.state,'',url);
    if(requestedSeason===currentTheme()){
      applySeasonTheme(requestedSeason);
      return;
    }
    document.getElementById('seasonPicker').click();
    document.querySelector(`[data-season-action="${requestedSeason}"]`)?.click();
  }
})();




