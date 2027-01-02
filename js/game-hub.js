(() => {
  // First playable appearance, newest first. Prepend new games, keep updates in place.
  const games=[
    {id:'magnolia-golf',graphicsUpdate:false,title:'Magnolia Golf',tag:'18 HÅL · 1–2 SPELARE',type:'3D · Golf',image:'../games/magnolia-golf/icon-drive.webp',text:'Slå över bäcken, undvik bunkrarna och kör golfbilen till bollen. Spela själv eller utmana en kompis på samma skärm eller med rumskod!',url:'./games/magnolia-golf/'},
    {id:'empire-swing',graphicsUpdate:true,title:'Empire Swing',tag:'GRÖNA LUND',type:'3D · Gunga',image:'../games/empire-swing/icon-stockholm.webp',text:'Gunga framför Gröna Lund i Stockholm, Eiffeltornet i Paris eller New Yorks skyline. Ta fart, hoppa och se hur långt du flög!',url:'./games/empire-swing/'},
    {id:'pingis',graphicsUpdate:true,title:'Pingis Legends',tag:'MATCH · TRÄNING',type:'3D · Bordtennis',image:'../games/pingis/icon.png',text:'Följ bollen, placera returerna och smasha! Spela till 11 mot datorn eller slå ditt rekord i träning.',url:'./games/pingis/'},
    {id:'monster-truck-legends',graphicsUpdate:true,title:'Monster Truck Legends',tag:'TIDJAKT · DUELL · 1–2 SPELARE',type:'3D · Monstertruck',image:'../games/monster-truck-legends/icon.webp',text:'Krossa 24 bilar på tid, kör fritt eller möt datorn eller en kompis i en duell på samma skärm.',url:'./games/monster-truck-legends/' },
    {id:'construction-legends',graphicsUpdate:true,title:'Construction Legends',tag:'FRI LEK · FÖRSTA LASSET',type:'3D · Byggmaskiner',image:'../games/construction-legends/icon.webp',text:'Kör grävmaskin och dumper i Kvarnvik. Gräv gropar, bygg högar och lasta flaket. Lek fritt eller prova ditt första uppdrag!',url:'./games/construction-legends/'},
    {id:'rift-atv',graphicsUpdate:true,title:'RIFT ATV',tag:'6 BANOR · TURNERING',type:'3D · Racing',image:'../games/rift-atv/icon.webp',text:'Kör i solnedgång och skymning, vinn RIFT-cupen och se ditt bästa hopp i slowmotion.',url:'./games/rift-atv/' },
    {id:'cat-escape',graphicsUpdate:true,title:'Cat Escape',tag:'18 VÄRLDAR · 72 GYLLENE TASSAR',type:'3D · Kattäventyr',image:'../games/cat-escape/icon.webp',text:'Följ kartan, lås upp superkrafter och ta dig förbi musen Morris. Hittar du hem från labyrinten, neonstaden och fjällen?',url:'./games/cat-escape/' },
    {id:'fjallglod',graphicsUpdate:true,title:'Fjällglöd',tag:'FRÅN TOPPEN TILL BYN',type:'3D · Skidåkning',image:'../games/fjallglod/icon-slopestyle.webp',text:'Susa nerför tolv backar, gör trick i parken och tävla i Fjällcupen. Åk själv, turas om med kompisar eller bygg en egen skidort!',url:'./games/fjallglod/'},
    {id:'nova',graphicsUpdate:true,title:'NOVA',tag:'FEM VÄRLDAR',type:'3D · Plattformsäventyr',image:'../games/nova/icon.webp',text:'Svinga i lianer, hoppa på monster och flyg med jetpack. Utforska molnöarna, snöriket, vulkanen, djungeln och Stjärnhamnen i rymden.',url:'./games/nova/'},
    {id:'billiards',graphicsUpdate:true,title:'Billiards',tag:'SIKTA OCH SÄNK ÅTTAN',type:'3D · Biljard',image:'../games/billiards/icon.webp',text:'Spela 8-ball eller 9-ball mot datorn eller en kompis. Träna på att skruva klotet och klara 30 utmaningar!',url:'./games/billiards/'},
    {id:'formula-legends',graphicsUpdate:true,title:'Formula Legends',tag:'TA POLE POSITION',type:'Racing',image:'../games/formula-legends/icon.webp',text:'Välj team och tävla på tio banor. Kör från Monacos hamn till Las Vegas i neon, utmana ditt rekord eller vinn mästerskapet!',url:'./games/formula-legends/'},
    {id:'sky-swing',graphicsUpdate:true,title:'Sky Swing – City Legends',tag:'SVINGA DIG ÖVER STADEN',type:'3D · Superhjälte',image:'../games/sky-swing/icon-choice1-20261217.webp',text:'Följ med Kite över hustaken! Svinga dig fritt, jaga rekord på tio banor och lås upp nya dräkter med lufttrick och utmaningar.',url:'./games/sky-swing/'},
    {id:'basket-legends-3d',graphicsUpdate:true,title:'Basket Legends',tag:'TRÄFFA GRÖNT OCH SÄTT SKOTTET',type:'Basket',image:'../games/basket-legends-3d/icon.webp',text:'Sätt tio straffkast eller skjut trepoängare från fem platser. Välj bland åtta planer och försök slå ditt rekord!',url:'./games/basket-legends-3d/'},
    {id:'bingo',graphicsUpdate:true,title:'Tivolibingo',tag:'VEM FÅR FÖRST EN RAD?',type:'Bingo tillsammans',image:'../games/bingo/assets/icon.webp',text:'Skriv ut bingobrickor till alla, dra ett nummer och kryssa på brickan. Spela var för sig eller i två lag.',url:'./games/bingo/'},
    {id:'hemlyckan',graphicsUpdate:true,title:'Hemlyckan',tag:'RENOVERA DITT DRÖMHUS',type:'Renovera & skapa',image:'../games/hemlyckan/assets/finale.webp',text:'Ge ett gammalt hus nytt liv! Välj billiga, medel eller dyra material, renovera alla rum och fixa hundkojan.',url:'./games/hemlyckan/'},
    {id:'skogsdrift',graphicsUpdate:true,statsId:'midnight-syndicate',title:'Midnight Motor Syndicate',tag:'26 NATTBANOR · FYRA ÅRSTIDER',type:'Racing',image:'../games/midnight-syndicate/midnight.webp',text:'Kör över is och asfalt, tävla mot elva bilar och hitta snabbaste linjen genom natten.',url:'./games/midnight-syndicate/'},
    {id:'min-matbutik',graphicsUpdate:true,title:'Min matbutik',tag:'HANDLA, SKANNA OCH PACKA',type:'Butik & rollspel',image:'min-matbutik-checkout-20261123.webp',text:'Gå runt i butiken, plocka varor och handla. Jobba i kassan, skanna och packa för att tjäna fler spelkronor!',url:'./games/min-matbutik/'},
    {id:'hogtryckstvatten',graphicsUpdate:true,title:'Högtryckstvätten',tag:'SMUTSIGT IN. SKINANDE UT.',type:'Städa & upptäck',image:'../games/hogtryckstvatten/assets/house-wide-v2.webp',text:'Tvätta hus, pooler, skolor, slott, flygplan och bilar. Slå tidsmålen och lås upp kraftfullare munstycken!',url:'./games/hogtryckstvatten/'},
    {id:'prince-of-persia',graphicsUpdate:true,title:'The Lost World',tag:'SOLPORTENS VÄG',type:'Plattformsäventyr',image:'game-icons-2026/prince-of-persia.webp',text:'Hoppa över palatsets falluckor och undvik spjuten. Klarar du Solportens väg väntar nya utmaningar i djungeln.',url:'./games/prince-of-persia/'},
    {id:'rymdaventyret',graphicsUpdate:true,title:'Rymdäventyret',tag:'HELA RYMDEN. DIN UPPTÄCKT.',type:'3D · Rymdäventyr',image:'space/rocket/saturn-model-study.png',text:'Flyg genom solsystemet, landa på månar, kör månbil och följ elva expeditioner bland stjärnorna.',url:'./games/rymdaventyret/'},
    {id:'blockvarlden',graphicsUpdate:true,title:'Blockvärlden',tag:'BYGG DIN EGEN VÄRLD',type:'3D · Bygg & äventyr',image:'blockvarlden/art/icon.webp',text:'Gräv, samla och bygg i en helt egen färgglad kubvärld. Välj kreativt läge eller överlevnad!',url:'./games/blockvarlden/'},
    {id:'skatepark',graphicsUpdate:true,title:'Skatepark',tag:'STOCKHOLM · SF · NEW YORK',type:'3D · Skateboard',image:'../games/skatepark/sf/icon.webp',text:'Skata från Odenplan till Djurgården, hoppa över spårvagnar i San Francisco och gör volter på Manhattan. Åk tillsammans i tre skateparker!',url:'./games/skatepark/'},
    {id:'downhill',graphicsUpdate:true,title:'Downhill',tag:'WORLD SERIES',type:'3D · Mountainbike',image:'game-icons-2026/new-downhill.webp',text:'Cykla genom London, över Alptoppens träbroar eller mellan träden i Tallpasset. Luta mobilen för att öka farten.',url:'./games/downhill/'},
    {id:'kart',statsId:'kart-racing',graphicsUpdate:true,title:'Kart Racing',tag:'DIN PLATS PÅ STARTLINJEN',type:'3D · Racing',image:'game-icons-2026/new-kart.webp',text:'Drifta genom tolv världar, samla föremål och tävla om tre cuper med åtta gokarts.',url:'./games/kart-racing/'},
    {id:'minigolf',graphicsUpdate:true,title:'Minigolf',tag:'18 HÅL. SEX VÄRLDAR.',type:'3D · Minigolf',image:'game-icons-2026/new-minigolf.webp',text:'Spela 18 galna minigolfhål genom piratvärldar, djungel, godisland, rymden och vulkaner!',statsPage:'./games/minigolf/',module:'FPMinigolf'},
    {id:'penalty',statsId:'strafflaggaren',graphicsUpdate:true,title:'Straffläggaren',tag:'ETT SKOTT. EN RÄDDNING.',type:'3D · Fotboll',image:'game-icons-2026/new-penalty.webp',text:'Svep, skruva och rädda! Avgör straffläggningen, lås upp arenor och hitta ditt perfekta skott.',statsPage:'./games/strafflaggaren/',module:'FPStrafflaggaren'},
    {id:'bowling',graphicsUpdate:true,statsId:'crazy-bowling',title:'Crazy Bowling',tag:'SIKTA. SKRUVA. STRIKE!',type:'3D · Bowling',image:'game-icons-2026/new-bowling.webp',text:'Tio galna banor, sex unika klot och massor av strikes. Hur många stjärnor kan du samla?',statsPage:'./games/crazy-bowling/',module:'FPCrazyBowling'},
    {id:'construction',graphicsUpdate:true,statsId:'byggarbetsplatsen',title:'Byggarbetsplatsen',tag:'DET DÄR BYGGDE JAG!',type:'3D · Byggspel',image:'byggarbetsplatsen/cover.webp',text:'Kör stora byggmaskiner, gräv, lyft och bygg fantastiska saker från grunden!',statsPage:'./games/byggarbetsplatsen/',module:'FPConstruction'},
    {id:'waterpark',graphicsUpdate:true,statsId:'vattenparken',title:'Vattenparken',tag:'ETT BLÖTT ÄVENTYR',type:'Äventyr',image:'game-icons-2026/new-waterpark.webp',text:'Åk enorma vattenrutschbanor, samla stjärnor och kasta dig genom vattenparkens galnaste äventyr!',statsPage:'./games/vattenparken/',module:'FPWaterpark'},
    {id:'frog',graphicsUpdate:true,statsId:'grodhoppet',title:'Grodhoppet',tag:'ÖVER VÄGEN!',type:'3D · Äventyr',image:'game-icons-2026/new-frog.webp',text:'Hoppa över vägar, floder och järnvägar och hjälp grodan hela vägen till målet!',statsPage:'./games/grodhoppet/',module:'FPGrodhoppet'},
    {id:'clinic',graphicsUpdate:true,statsId:'djurkliniken',title:'Djurkliniken',tag:'SMÅ TASSAR. STOR OMSORG.',type:'Djur & omsorg',image:'game-icons-2026/new-clinic.webp',text:'Ta emot åtta gulliga vänner. Undersök, plåstra om, bada och fyll din Djurbok.',statsPage:'./games/djurkliniken/',module:'FPDjurkliniken'},
    {id:'bike',graphicsUpdate:true,statsId:'stuntcykel',title:'Stuntcykel',tag:'STADENS TAK',type:'Fysik & balans',image:'game-icons-2026/new-bike.webp',text:'Sju stadsbanor i 3D. Hoppa, gör volter och slå ditt trickrekord.',module:'FPStuntBike'},
    {id:'plane',graphicsUpdate:true,statsId:'flygpilot',title:'Flygpilot',tag:'MOLNJAKTEN',type:'Skicklighet',image:'game-icons-2026/new-plane.webp',text:'Lyft över dalen, väj för vindhjulen och sätt nästa landning.',module:'FPPlanePilot'},
    {id:'four',graphicsUpdate:true,statsId:'4-i-rad',title:'4 i rad',tag:'TÄNK ETT DRAG LÄNGRE',type:'1–2 spelare',image:'game-icons-2026/new-four.webp',text:'Utmana datorn eller en kompis. Fyra brickor i rad avgör allt.',module:'FPConnectFour'}
  ];
  // A release changes the badge only. All themes use the same catalog order.
  const releases = /* game-releases */ [];
  const badges=new Map(releases.map(({id,graphics})=>[id,graphics]));
  for(const game of games){
    if(badges.has(game.id))game.graphicsUpdate=badges.get(game.id);
  }
  const releaseLabel=game=>game.graphicsUpdate===true?'Ny grafik':game.graphicsUpdate===false?'Nytt':'';
  const releaseBadge=game=>{
    const label=releaseLabel(game);
    return label?`<span class="fp-game-release-badge" data-release="${game.graphicsUpdate?'graphics':'new'}">${label}</span>`:'';
  };
  // A direct link can open a game before the deferred tracker runs.
  // Keep the current owner only. A game already closed must not be replayed.
  let current=null, activeStatsId=null;
  function gallery(){return `<section class="games-page"><header class="games-heading"><span class="games-eyebrow">EN LITEN SPELPAUS</span><h2>Redo för en omgång?</h2><p>Välj en utmaning och sätt igång.</p></header><div class="games-grid">${games.map(g=>`<article class="game-card game-card-${g.id}"><button class="game-cover" data-game-launch="${g.id}" aria-label="Spela ${g.title}${releaseLabel(g)?' · '+releaseLabel(g):''}"><img src="./assets/${g.image}?v=${g.id==='nova'?'nova-4-20261216':'game-icons-20261102'}" alt=""/><span class="game-type">${g.type}</span>${releaseBadge(g)}<span class="game-cover-play" aria-hidden="true">▶</span></button><div class="game-card-copy"><span class="game-card-tag">${g.tag}</span><h3>${g.title}</h3><p>${g.text}</p><button class="game-launch" data-game-launch="${g.id}">Spela nu <span aria-hidden="true">→</span></button></div></article>`).join('')}</div><div class="game-stage" id="gameStage"></div></section>`;}
  function stop(){
    const wasOpen=current!==null;
    current=null;
    activeStatsId=null;
    if(wasOpen)window.fpStatsGame?.(null);
    window.FPGameNavigation?.remove();
    for(const g of games)window[g.module]?.destroy?.();
  }
  function render(){stop();const root=document.querySelector('#catalog');if(!root)return;root.innerHTML=gallery();mount();window.fpDrawWashCover?.();}
  function mount(){const root=document.querySelector('#catalog');if(!root||root.dataset.gameHubBound)return;root.dataset.gameHubBound='true';root.addEventListener('click',e=>{const game=e.target.closest('[data-game-launch]');if(game){open(game.dataset.gameLaunch);return;}if(e.target.closest('[data-game-back]')){render();document.querySelector('.games-heading')?.scrollIntoView({behavior:'smooth',block:'start'});}});}
  function ownsEmbeddedPage(game,stage){
    if(game.statsPage)return true;
    // A standalone version in the registry does not imply the module
    // actually uses it. Check the frame created by this particular launch.
    const frame=stage.querySelector?.('iframe[src],iframe[data-src]');
    if(!frame)return false;
    try{
      const url=new URL(frame.dataset?.src || frame.src,document.baseURI || location.href);
      const dir=url.pathname.match(/^\/games\/([a-z0-9-]+)\//)?.[1];
      return url.origin===location.origin && !!dir &&
        (!window.FPActivityRegistry || window.FPActivityRegistry.some(entry=>entry.directory===dir));
    }catch{return false;}
  }
  function open(id){
    const game=games.find(g=>g.id===id);
    if(!game)return;
    if(game.url){stop();window.location.assign(game.url);return;}
    const api=window[game.module];
    if(!api)return;
    stop();
    const root=document.querySelector('#catalog'),stage=root?.querySelector('#gameStage');
    if(!stage)return;
    current=id;
    root.querySelector('.games-heading').hidden=true;
    root.querySelector('.games-grid').hidden=true;
    stage.innerHTML=`<div class="game-running"><button class="game-back" data-game-back>← Tillbaka till spelmenyn</button>${api.gallery()}</div>`;
    api.start();
    if(current!==id)return;
    if(!ownsEmbeddedPage(game,stage)){
      activeStatsId=game.statsId || id;
      window.fpStatsGame?.(activeStatsId);
    }
    // A full-screen frame with no exit of its own needs a return button.
    // Other frames have their own header. Inline games use data-game-back.
    if(stage.querySelector?.('iframe')&&!['bowling','construction','minigolf','penalty','clinic'].includes(id))window.FPGameNavigation?.mount();
    stage.scrollIntoView({behavior:'smooth',block:'start'});
  }
  window.FPGameHub={games,gallery,mount,render,open,stop,releaseLabel,releaseBadge,
    tracksEmbeddedPages:true,get activeStatsId(){return activeStatsId;}};
  if(document.querySelector('#filters .active')?.dataset.cat==='Spel'){render();if(window.FPPendingGame){open(window.FPPendingGame);delete window.FPPendingGame;}}
})();
