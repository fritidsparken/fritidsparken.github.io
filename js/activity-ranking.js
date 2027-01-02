(() => {
  'use strict';
  const names = {"pingis":"Pingis Legends","monster-truck-legends":"Monster Truck Legends","construction-legends":"Construction Legends","rift-atv":"RIFT ATV","cat-escape":"Cat Escape","billiards":"Billiards","formula-legends":"Formula Legends","sky-swing":"Sky Swing – City Legends","basket-legends-3d":"Basket Legends","prince-of-persia":"The Lost World","rymdaventyret":"Rymdäventyret","blockvarlden":"Blockvärlden","skatepark":"Skatepark","downhill":"Downhill","kart-racing":"Kart Racing","minigolf":"Minigolf","strafflaggaren":"Straffläggaren","crazy-bowling":"Crazy Bowling","byggarbetsplatsen":"Byggarbetsplatsen","vattenparken":"Vattenparken","grodhoppet":"Grodhoppet","djurkliniken":"Djurkliniken","4-i-rad":"4 i rad","flygpilot":"Flygpilot","stuntcykel":"Stuntcykel","ansiktsloppan":"Ansiktsloppan","mala-online":"Färglägga","rita-steg-for-steg":"How to Draw","klippdockor":"Klippdockor","parlmonster":"Pärlmönster","julpyssel":"Julpyssel","halloweenpyssel":"Halloweenpyssel","fjallglod":"Fjällglöd","nova":"NOVA","bingo":"Tivolibingo","hemlyckan":"Hemlyckan","midnight-syndicate":"Midnight Motor Syndicate","min-matbutik":"Min matbutik","hogtryckstvatten":"Högtryckstvätten"};
  const aliases = {"kart":"kart-racing","penalty":"strafflaggaren","bowling":"crazy-bowling","construction":"byggarbetsplatsen","waterpark":"vattenparken","frog":"grodhoppet","clinic":"djurkliniken","four":"4-i-rad","plane":"flygpilot","bike":"stuntcykel","skogsdrift":"midnight-syndicate"};
  // The Pages build generates the registry from the hub and game directories.
  // The static names/aliases above are fallbacks for older cached/offline pages.
  const registeredGames = Array.isArray(window.FPActivityRegistry) ? window.FPActivityRegistry : [];
  for (const game of [...(window.FPGameHub?.games || []),...registeredGames]) {
    const id = game.statsId || (Object.hasOwn(aliases,game.id) ? aliases[game.id] : game.id);
    if (typeof id !== 'string' || !/^[a-z0-9-]{1,60}$/.test(id) || typeof game.title !== 'string') continue;
    // Generated IDs take precedence over both legacy aliases and menu IDs.
    names[id] = game.title;
    aliases[id] = id;
    aliases[game.id] = id;
    if (game.directory) aliases[game.directory] = id;
  }
  const categories = {'Mandala':'mala-online','Rita steg-för-steg':'rita-steg-for-steg','Klippdockor':'klippdockor','Julpyssel':'julpyssel','Halloweenpyssel':'halloweenpyssel'};
  const endpoint = 'https://bglrvlswqsuahqyytvny.supabase.co/functions/v1/activity-stats';
  // The gateway validates the project's public anon JWT.
  const headers = {Authorization:'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJnbHJ2bHN3cXN1YWhxeXl0dm55Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM1NjIxNDAsImV4cCI6MjEwOTEzODE0MH0.up5SnyIovOqOuORFWLwS6Q0mBNDEFNSkjhPBgmxhbY8','Content-Type':'application/json'};
  const path = location.pathname.split('/').filter(Boolean);
  // How to Draw inherits the original category's statistics and history.
  const standalone = path[0]==='games' ? path[1] : path[0]==='ansiktsloppan' ? 'ansiktsloppan'
    : ['ritskolan','how-to-draw'].includes(path[0]) ? 'rita-steg-for-steg' : null;
  const canonical = id => Object.hasOwn(aliases,id) ? aliases[id] : id;
  // Embedded standalone games own their telemetry only when the parent hub opts in.
  // Never count an external embed, and keep compatibility with cached older hubs.
  let trackingAllowed = window.self === window.top;
  if (!trackingAllowed && standalone && path[0] === 'games') {
    try {
      const parentHub = window.parent.FPGameHub;
      trackingAllowed = window.parent.location.origin === location.origin &&
        parentHub?.tracksEmbeddedPages === true && !parentHub.activeStatsId;
    } catch { /* Cross-origin frame. */ }
  }
  // Adopt a game that actually started during page parsing. Never infer
  // visits from a query parameter: the user may have left or switched games.
  let inlineGame=window.FPGameHub?.activeStatsId || null, visit=null, lastInput=Date.now();
  function current() {
    if (standalone) return canonical(standalone);
    if (inlineGame) return canonical(inlineGame);
    if (typeof funTool!=='undefined' && funTool==='ansiktsloppa') return 'ansiktsloppan';
    if (typeof pearlPage!=='undefined' && pearlPage) return 'parlmonster';
    if (typeof category!=='string') return null;
    if (category==='Julpyssel' && !document.body?.classList.contains('christmas')) return null;
    return categories[category];
  }
  window.fpStatsGame = id => {inlineGame=id; lastInput=Date.now(); sync();};

  // Serialize events per visit. In particular, a slow open must not be overtaken by a tick.
  // No persistent identifiers or offline storage; delivery at unload is best-effort.
  function send(v,action) {
    const request = async action => {
      try {
        const response = await fetch(endpoint,{method:'POST',headers,
          body:JSON.stringify({activity:v.id,session:v.session,action}),keepalive:true});
        return response.ok;
      } catch { return false; }
    };
    const deliver = async () => {
      if (action==='open') {
        v.opened=await request('open');
      } else if ((action==='tick' || action==='resume') && !v.opened) {
        // Retry an unconfirmed opening with the same idempotent session. Never
        // invent elapsed time while the network was down.
        v.opened=await request('open');
        if (v.opened) v.needsResume=!(await request('resume'));
      } else if (action==='tick' && v.needsResume) {
        v.needsResume=!(await request('resume'));
      } else {
        const ok=await request(action);
        if (action==='resume') v.needsResume=!ok;
      }
    };
    const previous = v.pending;
    const pending = previous ? previous.then(deliver) : deliver();
    v.pending = pending;
    pending.finally(() => { if (v.pending === pending) v.pending=null; });
  }
  function finish() {
    if (!visit) return;
    send(visit,'stop');
    visit=null;
  }
  function sync(forceInactive=false) {
    if (!trackingAllowed) return;
    const id=current(), now=Date.now();
    const active=!forceInactive && !document.hidden && document.hasFocus() && now-lastInput<90000;
    if (visit && visit.id!==id) finish();
    if (id && Object.hasOwn(names,id) && active && !visit) {
      // Older/insecure browser contexts must not break gameplay.
      if (typeof globalThis.crypto?.randomUUID !== 'function') return;
      visit={id,session:crypto.randomUUID(),active:true,lastTick:now,pending:null,opened:false,needsResume:false};
      send(visit,'open');
      return;
    }
    if (!visit) return;
    if (visit.active && !active) {
      send(visit,'pause');
      visit.active=false;
    } else if (!visit.active && active) {
      // Resume resets the server clock without incrementing openings.
      send(visit,'resume');
      visit.active=true;
      visit.lastTick=now;
    } else if (active && now-visit.lastTick>=30000) {
      send(visit,'tick');
      visit.lastTick=now;
    }
  }
  for(const event of ['keydown','pointerdown','pointermove','touchstart','focus']) {
    addEventListener(event,()=>{lastInput=Date.now();if (!visit || !visit.active) sync();},{passive:true});
  }
  addEventListener('blur',()=>sync(true));
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden) lastInput=Date.now();
    sync();
  });
  addEventListener('pagehide',finish);
  addEventListener('pageshow',()=>{lastInput=Date.now();sync();});
  setInterval(sync,1000);sync();
  const board=document.getElementById('fp-ranking');
  if(!board)return;
  const list = board.querySelector('ol');
  const symbols = {'mala-online':'🎨','rita-steg-for-steg':'✏️',klippdockor:'✂️',parlmonster:'🟣',julpyssel:'🎄',halloweenpyssel:'🎃'};
  const activityArt = {
    'mala-online':'Färglägga', 'rita-steg-for-steg':'How to Draw', klippdockor:'Klippdockor',
    parlmonster:'Pärlmönster', ansiktsloppan:'Ansiktsloppan',
    julpyssel:'Kottegran', halloweenpyssel:'Pumpa av papperstallrik'
  };
  function formatDuration(seconds) {
    const total = Math.floor(Number(seconds));
    if (!Number.isFinite(total) || total < 0) return 'tid saknas';
    if (total < 60) return total + ' s';
    const minutes = Math.floor(total / 60);
    if (minutes < 60) return minutes + ' min';
    const rest = minutes % 60;
    return Math.floor(minutes / 60) + ' h' + (rest ? ' ' + rest + ' min' : '');
  }
  // The dropdown and the optional home panel share icons, routes and inline game actions.
  function rankingLink(row) {
    const slug = row.activity_id;
    const game = registeredGames.find(entry => canonical(entry.statsId || entry.id) === slug) ||
      window.FPGameHub?.games.find(entry => canonical(entry.statsId || entry.id) === slug);
    const gameId = game?.id;
    const link = document.createElement('a');
    const duration = formatDuration(row.seconds);
    const caption = names[slug] + ' (' + duration + ')';
    link.title = caption + ' · ' + Number(row.opens) + ' öppningar';
    if (game && !game.url && !game.statsPage) {
      link.href = '/spel/?spel=' + encodeURIComponent(gameId);
    } else if (slug === 'ansiktsloppan') link.href = '/ansiktsloppan/';
    else if (slug === 'rita-steg-for-steg') link.href = '/how-to-draw/';
    else if (symbols[slug]) {
      const mapped={'mala-online':'/farglagga/','klippdockor':'/klippdockor/','parlmonster':'/parlmonster/','julpyssel':'/julpyssel/','halloweenpyssel':'/halloweenpyssel/'};
      link.href = mapped[slug] || '/';
    } else if (game?.url || game?.statsPage) {
      const url = new URL(game.url || game.statsPage, location.origin + '/');
      link.href = url.pathname + url.search + url.hash;
    } else link.href = '/games/' + slug + '/';
    const art = !game?.image && activityArt[slug] && typeof activityIcons !== 'undefined'
      ? activityIcons.describe(activityArt[slug]) : null;
    const icon = document.createElement('span');
    icon.className = 'ranking-icon';
    icon.setAttribute('aria-hidden', 'true');
    if (game?.image || art) {
      const image = document.createElement('img');
      if (art) {
        image.className = 'fp-activity-icon';
        image.dataset.activityIcon = art.key;
        image.dataset.iconTone = art.tone;
        image.src = art.path;
      } else image.src = '/assets/' + game.image;
      image.alt = '';
      icon.append(image);
    } else icon.textContent = symbols[slug] || '🎮';
    return {link, icon, caption, title: names[slug], duration};
  }
  function render(rows) {
    const items = document.createDocumentFragment();
    const ranked = rows.filter(row => row && Object.hasOwn(names, row.activity_id) &&
      Number.isFinite(Number(row.opens)) && Number(row.opens)>=0 &&
      Number.isFinite(Number(row.seconds)) && Number(row.seconds)>=0)
      .sort((a,b) => b.opens-a.opens || b.seconds-a.seconds);
    ranked.slice(0,5).forEach(row => {
      const {link, icon, caption} = rankingLink(row);
      const item = document.createElement('li');
      const label = document.createElement('span');
      label.textContent = caption;
      link.append(icon, label);
      item.append(link);
      items.append(item);
    });
    list.replaceChildren(items);
    window.FPThemeRanking?.update(ranked, rankingLink);
  }
  let refreshing = false;
  async function refresh() {
    if (refreshing) return;
    refreshing = true;
    try {
      const response = await fetch(endpoint,{headers});
      const rows = response.ok ? await response.json() : null;
      if (Array.isArray(rows)) render(rows);
      else window.FPThemeRanking?.unavailable(refresh);
    } catch {
      // Keep the last available icons during a network interruption.
      window.FPThemeRanking?.unavailable(refresh);
    } finally {
      refreshing = false;
    }
  }
  refresh();
  setInterval(() => { if (!document.hidden) refresh(); },60000);
})();
