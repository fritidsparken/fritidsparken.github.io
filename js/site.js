// The same activity always uses the same artwork on the home page, in lists
// and in search. Instruction photos belong to createPreview() and open().
const activityIcons = (() => {
  const aliases = new Map([
    ['how-to-draw','rita'],
    ['hinderbanan','hinderbana'],
    ['klippdockor-farglagg-och-klipp-ut','klippdockor']
  ]);
  const themed = new Map([
    ['toarullefigurer','peach'], ['parlmonster','lilac'], ['rita','sun'],
    ['hinderbana','sky'], ['minifigurscen','mint'], ['klippdockor','lilac']
  ]);
  const variant = () => document.body.classList.contains('fp-neon') ? 'neon' : 'light';
  const src = key => themed.has(key)
    ? './assets/category-icons/' + key + '-' + variant() + '.webp'
    : './assets/activity-icons/' + key + '.webp';

  function image(title, className = '') {
    const slug = rastActivitySlug(title);
    const key = aliases.get(slug) || slug;
    const tone = themed.get(key) || activityIconTone(key);
    return `<img class="${className ? className + ' ' : ''}fp-activity-icon" data-activity-icon="${key}" data-icon-tone="${tone}" src="${src(key)}" loading="lazy" decoding="async" alt="">`;
  }

  let previous = variant();
  function syncTheme() {
    if (previous === variant()) return;
    previous = variant();
    for (const img of document.querySelectorAll('img.fp-activity-icon')) {
      const key = img.dataset.activityIcon;
      if (themed.has(key)) img.src = src(key);
    }
  }
  return {image, syncTheme};
})();

function christmasGallery(q) {
  const items = christmasCrafts.filter(craft =>
    (craft[2] + " " + craft[3]).toLocaleLowerCase("sv").includes(q)
  );
  if (!items.length) return '<p class="empty">Inga julpyssel matchar sökningen.</p>';

  const cards = items.map(craft => {
    const index = christmasCrafts.indexOf(craft);
    const [icon, , title, , duration] = craft;
    return `<article class="halloween-craft-card">
      <button type="button" class="halloween-craft-open" data-ccraft="${index}">
        ${activityIcons.image(title, "craft-photo")}
        <span class="halloween-craft-title"><span>${icon}</span><strong>${title}</strong><small>${duration}</small></span>
      </button>
    </article>`;
  });
  return '<div class="halloween-craft-grid christmas-craft-grid">' + cards.join("") + '</div>';
}
function halloweenGallery(q){
 const items=halloweenCrafts.filter(a=>(a[2]+" "+a[3]).toLocaleLowerCase("sv").includes(q));
 return '<div class="halloween-craft-grid halloween-craft-sheet">'+items.map(a=>{const index=halloweenCrafts.indexOf(a);return '<article class="halloween-craft-card"><button type="button" class="halloween-craft-open" data-hcraft="'+index+'">' + activityIcons.image(a[2], 'craft-photo') + '<span class="halloween-craft-title"><span>'+a[0]+'</span><strong>'+a[2]+'</strong><small>'+a[4]+'</small></span></button></article>'}).join("")+'</div>'+(items.length?'':'<p class="empty">Inga Halloweenpyssel matchar sökningen.</p>')
}

// Storage can be blocked in a private or embedded browser. The picker
// and favourites must still work for the lifetime of the current page.
function readParkPreference(key) {
  try { return localStorage[key]; } catch { return null; }
}
function writeParkPreference(key,value) {
  try { localStorage[key]=value; } catch {}
}
function readParkFavourites() {
  try {
    const saved=JSON.parse(readParkPreference("fpFavs") || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch { return []; }
}
const initialRoute=window.FPCategoryRoutes?.fromPath(location.pathname);
let mandalaStyle=initialRoute?.kind==='color'?initialRoute.filter:"Alla",footballLeague=["Allsvenskan","Premier League","La Liga"].includes(new URLSearchParams(location.search).get("liga"))?new URLSearchParams(location.search).get("liga"):"Alla";let category=initialRoute?.key==='pearl'?'Pyssel':initialRoute?.key||"Alla",selected=null,favs=readParkFavourites();
let pearlPage=initialRoute?.key==="pearl",pearlLevel="Alla",selectedPearl=null;
const pearlColors={R:"#ee5f62",P:"#f4a6c0",Y:"#f5cc50",O:"#f39745",G:"#68b982",D:"#359a72",B:"#67b9df",U:"#7188d9",V:"#a47bd0",W:"#fffdf7",K:"#4b5664"};
const pearlPatterns=[
{id:"hjarta",name:"Hjärta",level:"Lätt",palette:"Rosa, röd och vit",rows:["....RRRR....","..RRWWRR..",".RRWWWWRR.","RRWWWWWWRR","RRWWWWWWRR",".RRWWWWRR..","..RRWWRR...","...RRRR....","....RR.....",".....R......"]},
{id:"stjarna",name:"Stjärna",level:"Lätt",palette:"Gul och orange",rows:[".....Y.....",".....Y.....","....YYY....","YYYYYYYYYYY",".YYYYYYYYY..","..YYYYYYY...","...YYYYY....","..YY...YY...","YY.......YY."]},
{id:"blomma",name:"Blomma",level:"Lätt",palette:"Rosa, gul och grön",rows:["...PPP...","..PPPPP..",".PPPYPPP.",".PPYYYPP.",".PPPYPPP..","..PPPPP...","...PGP....","...PGP....","..GGGGG..."]},
{id:"fjaril",name:"Fjäril",level:"Medel",palette:"Lila, rosa och gul",rows:["VVV...VVV","VVVV.VVVV",".VVVVVVV..","..VVYVV...","...VYV....","..PPYPP...",".PPPPPPP..","PPPP.PPPP.","PPP...PPP.."]},
{id:"fisk",name:"Fisk",level:"Lätt",palette:"Blå, gul och vit",rows:["....B......","..BBBBB....","BBBBWBBBB..","BBBYWBBBBB.","BBBBWBBBB..","..BBBBB....","....B......"]},
{id:"nyckelpiga",name:"Nyckelpiga",level:"Medel",palette:"Röd, svart och vit",rows:["....KKK....","..KKRRRKK..",".KRRRRRRRK.","KRRKRRRKRRK","KRRRRRRRRRK","KRRKRRRKRRK",".KRRRRRRRK.","..KKKKKKK..","....KKK...."]},

{id:"kaktus",name:"Kaktus",level:"Medel",palette:"Grön och rosa",rows:[".....PP......",".....G.......","....GGG......",".....G..GG...","..GGGGG.GG...","..G.GGG.G....","..GGGGGGG....","....GGG......","....GGG......","...GGGGG....."]},
{id:"spok",name:"Spöke",level:"Lätt",palette:"Vit, svart och lila",rows:["....WWWW....","..WWWWWWWW..",".WWWWWWWWWW.",".WWKWWWWKWW.","WWWWWWWWWWWW","WWWWWWWWWWWW","WWWWWWWWWWWW","WWWWWWWWWWWW","WWWWWWWWWWWW","WWWWWWWWWWWW",".WW.WW.WW.WW."]},
{id:"skoldpadda",name:"Sköldpadda",level:"Medel",palette:"Grön och gul",rows:["...GGGGG...","..GGGGGGG..",".GGGGGGGGG.","GGGYYYYYGGG","GGYYYYYYYGG","GGYYGYYYGYY","GGYYYYYYYGG","GGGYYYYYGGG",".GGGGGGGGG.","..GGGGGG...","..G..G..G..."]},
{id:"glass",name:"Glass",level:"Medel",palette:"Rosa, gul och blå",rows:["...PPPP...","..PPPPPP..",".PPPPPPPP.","PPPPPPPPPP","PPPPPPPPPP",".YYYYYYYY.","..YYYYYY..","...YYYY...","....Y.....","....B....."]},
{id:"drake",name:"Drake",level:"Svårt",palette:"Grön, gul och röd",rows:["....RR......","...RRR......","..GGGGG.....","GGGGGGGGGG..","GGYGGGGGGGGR","GGGGGGGGGGGR",".GGGGGGGGGR..","..GGGGGGG....","...G...G.....","..GG...GG...."]},
{id:"uggla",name:"Uggla",level:"Svårt",palette:"Brun, gul och vit",rows:["B...........B","BB.........BB",".BBB.....BBB.","..BBBBBBBBB..","..BWWB.BWWB..","..BWWB.BWWB..","...BYYBYYB...","....BBBBB....","...BB...BB....","..BB.....BB..."]},
{id:"raket",name:"Raket",level:"Medel",palette:"Röd, blå, gul och vit",rows:[".....R.....","....RRR....","...RWWW R...".replaceAll(" ",""),"..RRWWWRR...","..RRWWWRR...","..RRWWWRR...","...RRRRR....","....YYY.....","...O...O....","..OO...OO..."]},
{id:"peacock",name:"Påfågel",level:"Svårt",palette:"Blå, grön, lila och gul",rows:["...GGG...","..GUYUG..",".GUYYYUG.","..GUYUG..","...GGG...","GGGGGGGGG.","GGGGGGGGG.","GGGGGGGGG.","..GGGGG..","...BBB..."]},
{id:"varg",name:"Varg",level:"Svårt",palette:"Grå, vit och svart",rows:["K.........K","KK.......KK",".KK.....KK..","..KKKKKKK...","..KWWKWWK...","..KWWKWWK...","...KWWWK....","....KKK.....","...KK.KK...."]},
{id:"delfin",name:"Delfin",level:"Svårt",palette:"Blå, vit och lila",rows:["........BB..",".....BBBBB...","..BBBBBBBBBB.","BBBBWBBBBBBBB","BBBBBBBBBBBBB",".BBBBBBBBBB..","..BBBBBBBB...","...BBBBB......","...BB..BB......"]},
{id:"pingvin",name:"Pingvin",level:"Lätt",palette:"Svart, vit och orange",rows:["....KKKK....","...KKKKKK...","..KKWWKKKK..",".KKKWWWWKKK.","KKKKWWWWKKKK","KKKKWWWWKKKK","KKKKWWWWKKKK",".KKKKKKKKKK.","..KKKKKKKK..","...OO..OO...."]},
{id:"fox",name:"Räv",level:"Svårt",palette:"Orange, vit och svart",rows:["K.........K","OK.......KO","OOK.....KOO",".OOKKKKKOO..","..OKWWKWO...","..OKWWKWO...","...OKKKO....","....K.K....."]},
{id:"bee",name:"Bi",level:"Medel",palette:"Gul, svart och vit",rows:["..BB...BB..","...BB.BB...","...YYYYY...","..YYYYYYY..","YYKKYYKKYY.","YYKKYYKKYY.","..YYYYYYY..","...YYKKYY...","....KKK...."]},
{id:"phoenix",name:"Fenix",level:"Svårt",palette:"Röd, orange, gul och svart",rows:["....RR......","...ROR......","..ROOOR.....","RROOOOORR...","RRROYYORRR..",".RRROORRR....","..RRRRR......","...R.R.......","..RR.RR......"]}
];
const $=s=>document.querySelector(s);function save(){writeParkPreference("fpFavs",JSON.stringify(favs))}
function drawFilters(){$("#filters").innerHTML=cats.map(c=>'<a href="'+FPCategoryRoutes.parkPath(c)+'" class="filter '+(c===category?"active":"")+'" data-cat="'+c+'">'+(FPCategoryRoutes.park.find(a=>a.key===c)?.title||c)+"</a>").join("")}
mandalas.push(...[{"title":"Bana-racer","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-01-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-01-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-01.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-01.pdf","sourceLabel":"Egen färgläggningsbild"},{"title":"Rallybil","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-02-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-02-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-02.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-02.pdf","sourceLabel":"Egen färgläggningsbild"},{"title":"Muskelbil","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-03-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-03-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-03.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-03.pdf","sourceLabel":"Egen färgläggningsbild"},{"title":"Elektrisk hyperbil","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-04-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-04-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-04.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-04.pdf","sourceLabel":"Egen färgläggningsbild"},{"title":"Klassisk roadster","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-05-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-05-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-05.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-05.pdf","sourceLabel":"Egen färgläggningsbild"},{"title":"Terrängbil","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-06-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-06-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-06.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-06.pdf","sourceLabel":"Egen färgläggningsbild"},{"title":"Formelbil","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-07-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-07-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-07.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-07.pdf","sourceLabel":"Egen färgläggningsbild"},{"title":"Driftingbil","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-08-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-08-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-08.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-08.pdf","sourceLabel":"Egen färgläggningsbild"},{"title":"Supersportbil","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-09-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-09-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-09.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-09.pdf","sourceLabel":"Egen färgläggningsbild"},{"title":"Rund veteranbil","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-10-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-10-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-10.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-10.pdf","sourceLabel":"Egen färgläggningsbild"},{"title":"Monstertruck","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-11-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-11-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-11.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-11.pdf","sourceLabel":"Egen färgläggningsbild"},{"title":"Gammaldags taxi","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-12-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-12-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-12.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-12.pdf","sourceLabel":"Egen färgläggningsbild"},{"title":"Äventyrsbil","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-13-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-13-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-13.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-13.pdf","sourceLabel":"Egen färgläggningsbild"},{"title":"Lyxsedan","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-14-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-14-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-14.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-14.pdf","sourceLabel":"Egen färgläggningsbild"},{"title":"Le Mans-racer","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-15-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-15-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-15.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-15.pdf","sourceLabel":"Egen färgläggningsbild"},{"title":"Husbil","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-16-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-16-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-16.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-16.pdf","sourceLabel":"Egen färgläggningsbild"},{"title":"Hot rod","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-17-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-17-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-17.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-17.pdf","sourceLabel":"Egen färgläggningsbild"},{"title":"Vinterrallybil","type":"Bilar","img":"./assets/coloring-originals-2026/bilar-20261020/bil-18-preview.webp","preview":"./assets/coloring-originals-2026/bilar-20261020/bil-18-preview.webp","pdf":"./assets/coloring-originals-2026/bilar-20261020/bil-18.pdf","src":"./assets/coloring-originals-2026/bilar-20261020/bil-18.pdf","sourceLabel":"Egen färgläggningsbild"}]);

function mandalaGallery(q){
const christmasOn=document.body.classList.contains("christmas")||mandalaStyle==="Jul";const styles=["Alla",...FPCategoryRoutes.colors.map(a=>a.filter)].filter(v=>(v==="Alla"||mandalas.some(m=>m.type===v||m.types?.includes(v))));
const football=mandalaStyle==="Fotbollslag",leagues=["Alla","Allsvenskan","Premier League","La Liga"];
const leagueFilters=football?'<div class="mandala-intro"><p>Klubbmärken att färglägga - en bild per sida. Välj liga eller sök efter ditt lag.</p></div><div class="mandala-types coloring-types" role="group" aria-label="Ligor">'+leagues.map(v=>'<a href="/farglagga/fotbollslag/'+(v==="Alla"?"":"?liga="+encodeURIComponent(v))+'" class="mandala-type '+(v===footballLeague?"active":"")+'" data-football-league="'+v+'"'+(v===footballLeague?' aria-current="page"':'')+'>'+v+"</a>").join("")+"</div>":"";
let shown=mandalas.filter(m=>(!football||footballLeague==="Alla"||m.league===footballLeague)&&m.type!=="Blommor & blad"&&!m.types?.includes("Blommor & blad")&&(m.type!=="Jul"||christmasOn)&&(mandalaStyle==="Alla"||m.type===mandalaStyle||m.types?.includes(mandalaStyle))&&(m.title+" "+m.type+" "+(m.league||"")).toLocaleLowerCase("sv").includes(q));
return '<div class="mandala-intro"><strong>Välj ett tema att färglägga</strong></div><div class="mandala-types coloring-types" role="group" aria-label="Kategorier för färgläggning">'+styles.map(v=>'<a href="'+FPCategoryRoutes.colorPath(v)+'" class="mandala-type '+(v===mandalaStyle?"active":"")+'" data-mstyle="'+v+'"'+(v===mandalaStyle?' aria-current="page"':'')+'>'+v+"</a>").join("")+'</div>'+leagueFilters+(window.FPColoringPrint?.toolbarMarkup()||"")+'<div class="mandala-grid">'+shown.map(m=>'<article class="mandala-card"'+((m.type==="Fotbollsproffs"||m.type==="Superhjältar"||m.type==="Spel")&&m.reference?' data-paint-image="'+m.img+'"':'')+' data-color-reference="'+(m.reference|| (m.type==="Bilar"?m.img.replace("-preview.webp","-reference.webp"):m.type==="Bakverk"?m.img.replace("bakverk-uploads-20261020/","bakverk-coloring-20261024/").replace(".webp","-reference.webp"):""))+'"><a href="'+(m.pdf||m.img)+'" target="_blank" rel="noopener"><img loading="lazy" decoding="async" src="'+(m.preview||m.img)+'" alt="Helsidesförhandsvisning av '+m.title+'"></a>'+(window.FPColoringPrint?.checkboxMarkup(m)||"")+'<div class="mandala-info"><span class="mandala-label">'+(m.league?m.league+" · "+m.season:(mandalaStyle!=="Alla"&&m.types?.includes(mandalaStyle)?mandalaStyle:m.type))+'</span><h3>'+m.title+'</h3><div class="mandala-links"><a href="'+(m.pdf||m.img)+'" target="_blank" rel="noopener">Öppna / skriv ut</a><a href="'+m.src+'" target="_blank" rel="noopener">'+(m.sourceLabel|| (m.pdf?"Källa: Monday Mandala":"Källa & licens"))+'</a>'+(m.src2?'<a href="'+m.src2+'" target="_blank" rel="noopener">Super Coloring</a>':"")+'</div></div></article>').join("")+'</div>'+(shown.length?"":'<div class="empty">Inga bilder i den här gruppen.</div>')
}function dollGallery(q){return '<div class="mandala-intro"><strong>Färglägg, klipp ut och klä på</strong><p>Markera rutorna i hörnen för att skriva ut flera mallar samtidigt. Skriv gärna ut på lite tjockare papper. Klipp ut dockan och kläderna längs ytterlinjerna.</p></div>'+(window.FPColoringPrint?.toolbarMarkup("dolls")||"")+'<div class="mandala-grid">'+paperDolls.filter(m=>(m.title+" "+m.type+" "+(m.league||"")).toLocaleLowerCase("sv").includes(q)).map(m=>'<article class="mandala-card"><a href="'+m.img+'" target="_blank" rel="noopener"><img loading="lazy" src="'+m.img+'" alt="'+m.title+'"></a>'+(window.FPColoringPrint?.checkboxMarkup(m,"dolls")||"")+'<div class="mandala-info"><span class="mandala-label">'+m.type+'</span><h3>'+m.title+'</h3><div class="mandala-links"><a href="'+m.img+'" target="_blank" rel="noopener">Skriv ut</a>' + (m.src?'<a href="'+m.src+'" target="_blank" rel="noopener">Källa &amp; licens</a>':'') + '</div></div></article>').join("")+'</div>'}

// Keep the main search and the standalone lessons on one set of motif IDs.
const drawingAnimals=(window.RitMotiv||[]).map(a=>({...a}));
drawingAnimals.push(...(window.newDrawingSubjects||[]));
drawingAnimals.forEach(a=>{a.subjectKind=a.subjectKind||"Djur";});
function drawingGuideSprite(a,view="steps"){
 const description=view==="finished"?"Färglagt ritmotiv":"Fem ritsteg";
 return '<canvas class="draw-guide-sprite" data-drawing-guide="'+a.id+'" data-drawing-name="'+a.name+'" data-drawing-view="'+view+'" width="1924" height="498" role="img" aria-label="'+description+' för '+a.name+'"></canvas>';
}
function openRitSchool(motif,replace=false){
 const url=new URL(motif?"/ritskolan/":"/how-to-draw/",location.origin);
 if(motif)url.searchParams.set("motiv",motif);
 if(replace)location.replace(url.href);
 else location.assign(url.href);
}
function pearlSvg(p){let w=Math.max(...p.rows.map(r=>r.length)),h=p.rows.length,step=22,pad=15,parts=['<svg class="pearl-svg" viewBox="0 0 '+(w*step+pad*2)+' '+(h*step+pad*2)+'" role="img" aria-label="Pärlplatta: '+p.name+'"><defs><filter id="pearlShadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="2" stdDeviation="1.2" flood-color="#203a2d" flood-opacity=".2"/></filter></defs><rect x="2" y="2" width="'+(w*step+pad*2-4)+'" height="'+(h*step+pad*2-4)+'" rx="18" class="pearl-board"/>'];p.rows.forEach((row,y)=>{let offset=(w-row.length)/2;[...row].forEach((ch,x)=>{if(ch==="."||!pearlColors[ch])return;let cx=pad+(offset+x+.5)*step,cy=pad+(y+.5)*step;parts.push('<circle cx="'+cx+'" cy="'+cy+'" r="8.8" fill="'+pearlColors[ch]+'" class="pearl-bead" filter="url(#pearlShadow)"/><circle cx="'+(cx-2.2)+'" cy="'+(cy-2.6)+'" r="2" class="pearl-glint"/>')})});return parts.join("")+"</svg>"}
function pearlGallery(q){let visible=pearlPatterns.filter(p=>(pearlLevel==="Alla"||p.level===pearlLevel)&&(p.name+" "+p.palette).toLocaleLowerCase("sv").includes(q));if(selectedPearl){let p=pearlPatterns.find(x=>x.id===selectedPearl);if(!p){selectedPearl=null;return pearlGallery(q)}return '<div class="pearl-detail"><button class="secondary" data-pearl-back>← Alla mönster</button><div class="pearl-detail-grid">'+pearlSvg(p)+'<div><span class="pearl-level">'+p.level+'</span><h2>'+p.name+'</h2><p>Färger: '+p.palette+'</p><ol class="pearl-steps"><li>Placera pärlorna på en fyrkantig pärlplatta och följ bilden rad för rad.</li><li>Räkna från mitten så att mönstret hamnar rakt.</li><li>Be en vuxen stryka pärlorna enligt pärlornas instruktioner.</li><li>Låt mönstret svalna helt innan du lyfter det från plattan.</li></ol><button class="primary" data-pearl-print>Skriv ut mönstret</button></div></div></div>'}return '<div class="mandala-intro"><strong>Välj ett mönster och pärla bilden</strong><p>Varje bild visar exakt vilka färger du ska lägga på pärlplattan. Välj nivå för att hitta ett mönster som passar.</p></div><div class="drawing-filters">'+["Alla","Lätt","Medel","Svårt"].map(v=>'<button class="mandala-type '+(pearlLevel===v?'active':'')+'" data-pearl-level="'+v+'">'+v+'</button>').join("")+'</div><div class="mandala-grid pearl-grid">'+visible.map(p=>'<button class="mandala-card pearl-card" data-pearl="'+p.id+'">'+pearlSvg(p)+'<span class="pearl-card-title">'+p.name+'<small>'+p.level+' · '+p.palette+'</small></span></button>').join("")+'</div>'+(visible.length?'':'<div class="empty">Inga mönster hittades.</div>')}


function gymGallery(q){let games=gymGames.filter(g=>g.min<=gymStudents&&g.max>=gymStudents&&g.minutes<=gymMinutes&&(g.name+" "+g.description).toLocaleLowerCase("sv").includes(q));return '<div class="gym-intro"><strong>Fritidsgympa – lekar som passar er grupp</strong><p>Ange hur många elever ni är och hur lång tid ni har. Listan visar lekar som ryms inom tiden och fungerar för gruppstorleken. Tiderna inkluderar kort instruktion och flera rundor.</p></div><form class="gym-planner" id="gymPlanner"><label class="gym-field" for="gymStudents">Antal elever<input id="gymStudents" name="students" type="number" min="2" max="60" step="1" required value="'+gymStudents+'"></label><label class="gym-field" for="gymMinutes">Tid i minuter<input id="gymMinutes" name="minutes" type="number" min="5" max="120" step="5" required value="'+gymMinutes+'"></label><button class="primary" type="submit">Visa passande lekar</button></form><div class="gym-results">'+games.length+' lekar passar '+gymStudents+' elever på '+gymMinutes+' minuter</div><div class="grid gym-grid">'+games.map(g=>'<button type="button" class="card gym-card" data-gymgame="'+gymGames.indexOf(g)+'">' + activityIcons.image(g.name, 'gym-icon') + '<span class="ctext"><strong>'+g.name+'</strong><small>'+g.description+'</small><small>⏱ '+g.minutes+' min · '+g.min+'–'+g.max+' elever · '+g.materials+'</small></span><span class="arrow">›</span></button>').join("")+'</div>'+(games.length?'':'<div class="empty">Inga lekar passar just nu. Öka tiden eller ändra antalet elever.</div>')}


const funTools=[
{key:"skillnader",icon:"🔎",name:"Hitta 5 skillnader",image:"hitta-fem-skillnader-icon.webp",desc:"Hitta fem saknade saker i elva banor som blir svårare och svårare."},
{key:"snoleopard",icon:"🐾",name:"Hitta snöleoparden",image:"snow-leopard-icon-20261117.jpg",desc:"Leta efter den välkamouflerade snöleoparden i kluriga bergslandskap."},
{key:"ansiktsloppa",icon:"👄",name:"Ansiktsloppan",image:"tool_ansiktsloppa.svg",desc:"Skapa en vikloppa med ett eget ansikte och skriv ut arket."},
{key:"wheel",icon:"🎡",name:"Snurrhjulet",image:"tool_wheel.svg",desc:"Spin the wheel – låt hjulet välja bland era egna alternativ."}
];
let funTool=null, challengeSeen=[];
const challengeList=["Gå som en krabba till nästa kon och tillbaka.","Gör en lagstaty som föreställer ett djur.","Hitta fem saker på gården som har olika färger.","Kasta en mjuk boll i en låda tre gånger.","Hitta på en hemlig hälsning med en kompis.","Gör tio gemensamma hopp utan att tappa takten.","Bygg det högsta tornet av naturmaterial.","Gå en mini-skattjakt och hitta något runt, mjukt och grönt.","Balansera en ärtpåse på huvudet till mållinjen.","Gör en rörelse som alla i gruppen härmar."];
const musicGames=[["Dansstopp","Dans när musiken spelar. Frys som en staty när den stannar."],["Dans som…","Dra ett djur eller en figur och dansa som den tills musiken tystnar."],["Musikaliska öar","Lägg ut tidningar eller mattor. Dansa runt och hitta en ö när musiken stannar."],["Följ ledaren","En ledare visar dansrörelser som alla härmar. Byt ledare efter varje låt."],["Rytm-ekot","En person klappar en rytm och gruppen klappar tillbaka."],["Dans genom salen","Rör er på olika sätt genom salen: smyg, hoppa, gå stort eller snurra."]];
const calmIdeas=[["Fyrkantsandning","Andas in medan ni räknar till fyra, håll mjukt till fyra, andas ut till fyra och vila till fyra."],["Fem saker","Sitt bekvämt. Lägg märke till fem saker ni ser, fyra ni känner och tre ni hör."],["Långsam ballong","Låtsas blåsa upp en ballong med ett lugnt andetag och släpp sedan ut luften långsamt."],["Spänn och slappna av","Krama händerna mjukt i tre sekunder och släpp. Upprepa med axlarna och fötterna."],["Tyst minut","Lyssna efter så många olika ljud ni kan under en minut."]];
function funHub(){return '<div class="fun-intro"><strong>Små verktyg som gör fritidsdagen ännu roligare</strong><p>Hitta fem skillnader, leta efter snöleoparden, skapa en ansiktsloppa eller prova snurrhjulet.</p></div><div class="grid fun-grid">'+funTools.map(t=>'<button class="card fun-card" data-funtool="'+t.key+'"><span class="fun-photo">' + activityIcons.image(t.name) + '</span><span class="ctext"><strong>'+t.name+'</strong><small>'+t.desc+'</small></span><span class="arrow">›</span></button>').join("")+'</div>'}
function funPage(){
 const back='<button class="secondary fun-back" data-funback>← Alla verktyg</button>';
 if(!funTool)return funHub();
 if(funTool==="skillnader")return '<section class="snow-leopard-overlay differences-overlay" role="dialog" aria-modal="true" aria-label="Hitta 5 skillnader"><header class="snow-leopard-overlay-bar"><button type="button" class="snow-leopard-close" data-funback>← Alla verktyg</button><strong>Hitta 5 skillnader</strong></header><iframe title="Hitta 5 skillnader" src="./hitta-fem-skillnader/?embedded=1&v=levels-20261118-2" allow="fullscreen"></iframe></section>';
 if(funTool==="snoleopard")return '<section class="snow-leopard-overlay" role="dialog" aria-modal="true" aria-label="Hitta snöleoparden"><header class="snow-leopard-overlay-bar"><button type="button" class="snow-leopard-close" data-funback>← Alla verktyg</button><strong>Hitta snöleoparden</strong></header><iframe title="Hitta snöleoparden" src="./hitta-snoleoparden/" allow="fullscreen"></iframe></section>';
 if(funTool==="ansiktsloppa")return back+'<div class="fun-panel"><h2>Ansiktsloppan</h2><p>Skapa en loppa med ett ansikte som öppnar och stänger munnen.</p><iframe title="Ansiktsloppan" src="./ansiktsloppan/?v=20261109" allow="camera" style="width:100%;height:1600px;border:0;border-radius:16px;background:var(--paper)"></iframe><p><a href="./ansiktsloppan/">Öppna Ansiktsloppan på en egen sida</a></p></div>';
 if(funTool==="wheel")return back+window.FPWheel.page();
 if(funTool==="challenge")return back+'<div class="fun-panel"><span class="fun-icon">🎯</span><h2>Rastutmaningar</h2><p>Dra ett kort när ni vill få en ny idé till rasten.</p><div class="fun-result" id="challengeResult">Redo för en utmaning?</div><button class="primary" data-challenge>Ge oss en utmaning!</button></div>';
 if(funTool==="hunt")return back+'<div class="fun-panel"><span class="fun-icon">🗺️</span><h2>Skattjaktsskapare</h2><p>Välj plats och antal ledtrådar så skapar vi en skattjakt att följa.</p><form class="fun-form" id="huntForm"><label>Var ska ni leta?<select name="place"><option>inomhus</option><option>på skolgården</option><option>i gympasalen</option><option>i naturen</option></select></label><label>Antal ledtrådar<select name="count"><option>3</option><option selected>5</option><option>7</option></select></label><button class="primary">Skapa skattjakt</button></form><div id="huntResult"></div></div>';
 if(funTool==="today")return back+'<div class="fun-panel"><span class="fun-icon">🎲</span><h2>Dagens aktivitet</h2><p>Tryck för ett nytt förslag som passar en vanlig fritidsgrupp.</p><div class="fun-result" id="todayResult">Vad ska vi hitta på?</div><button class="primary" data-today>Slumpa en aktivitet</button></div>';
 if(funTool==="music")return back+'<div class="fun-panel"><span class="fun-icon">🎵</span><h2>Musiklekar</h2><p>Enkla lekar som behöver en spellista och lite plats att röra sig.</p><div class="fun-list">'+musicGames.map((g,i)=>'<article><h3>'+g[0]+'</h3><p>'+g[1]+'</p><button class="secondary" data-music="'+i+'">Visa lek</button></article>').join("")+'</div>';
 if(funTool==="calm")return back+'<div class="fun-panel calm-panel"><span class="fun-icon">🌿</span><h2>Lugn hörna</h2><p>Välj en kort paus. Alla får delta på sitt sätt och kan avbryta när de vill.</p><div class="calm-choices">'+calmIdeas.map((x,i)=>'<button class="secondary" data-calm="'+i+'">'+x[0]+'</button>').join("")+'</div><div class="fun-result" id="calmResult">Välj en övning för att börja.</div><button class="primary" data-breathe>Starta lugn andning</button></div>';
 if(funTool==="teams")return back+'<div class="fun-panel"><span class="fun-icon">👥</span><h2>Lagindelare</h2><p>Skriv in namn, ett per rad, och välj antal lag. Namnen blandas slumpmässigt.</p><form class="fun-form" id="teamsForm"><label>Namn, ett per rad<textarea name="names" rows="6" placeholder="Ali&#10;Kim&#10;Sam"></textarea></label><label>Antal lag<input type="number" name="count" min="2" max="20" value="2"></label><button class="primary">Blanda och dela in</button></form><div id="teamsResult"></div></div>';
 if(funTool==="cards")return back+'<div class="fun-panel"><span class="fun-icon">🃏</span><h2>Aktivitetskort att skriva ut</h2><p>Skriv ut sidan och klipp ut korten. Dra ett kort för att välja aktivitet.</p><button class="primary print-button" onclick="window.print()">Skriv ut korten</button><div class="print-cards">'+challengeList.slice(0,8).map((x,i)=>'<article><small>FRITIDSPARKEN · KORT '+(i+1)+'</small><p>'+x+'</p></article>').join("")+'</div></div>';
 const month=new Date().getMonth(),season=month===11||month<2?"Vinter":month<4?"Vår":month<7?"Sommar":"Höst";
 const seasonal=season==="Vinter"?["Snöskulpturer eller inomhusbygge med papper och kartong","Vinterbingo: leta efter spår, frost och fåglar","Varm rörelsepaus med dansstopp i gympasalen"]:season==="Vår"?["Vårspaning: hitta knoppar, fåglar och vårtecken","Så frön i små krukor och följ hur de växer","Hoppa en bana som en groda mellan koner"]:season==="Sommar"?["Vattenstafett med muggar och hinkar","Skuggbingo under träd och lekredskap","Rita med gatukritor och gör en gemensam bana"]:["Lövjakt efter färg och form","Bygg små naturfigurer av pinnar och löv","Inomhus-skattjakt en regnig dag"];
 return back+'<div class="fun-panel"><span class="fun-icon">🍂</span><h2>Säsongstips · '+season+'</h2><p>Idéer för den här tiden på året. Anpassa efter väder och plats.</p><ul class="season-list">'+seasonal.map(x=>'<li>'+x+'</li>').join("")+'</ul><button class="secondary" data-seasons>Visa fler tips</button><div id="seasonMore"></div></div>'
}
function renderFun(){if(category==="Roliga verktyg"){$("#catalog").innerHTML=funPage();if(funTool==="wheel")window.FPWheel.mount($("#fpWheel"))}}

function rastActivityPath(activity) {
  return activity[1] === "Rast" ? "/rastlekar/" + rastActivitySlug(activity[2]) + "/" : "";
}

const rastActivityCovers=new Map(activities.filter(a=>a[1]==="Rast").map(a=>[a[2],a[7]]));
function createPreview(name){
if(rastActivityCovers.has(name)){
const slug=rastActivitySlug(name);
const src="./assets/rast/"+(rastActivityCovers.get(name)||slug+".svg?v=rast-style-20261106");
return '<img class="recess-activity-photo" src="'+src+'" alt="Bild som visar aktiviteten: '+name+'" loading="lazy" decoding="async">';
}
const images={
  "Papperssquishy": "pyssel-2026/papperssquishy.webp",
  "Flätade vänskapsarmband": "pyssel-2026/vanskapsarmband.webp",
  "Monsterbokmärken": "pyssel-2026/monsterbokmarken.webp",
  "Blommor av piprensare": "pyssel-2026/piprensarblommor.webp",
  "Dag och natt i samma bild": "pyssel-2026/dag-och-natt.webp",
  "Sprattelräv av kartong": "pyssel-2026/sprattelrav.webp",
  "Minibok av ett papper": "pyssel-2026/minibok-av-ett-papper.webp",
  "Kullabyrint i kartong": "pyssel-2026/kullabyrint-i-kartong.webp",
  "Pop-up-kort": "pyssel-2026/popup-kort.webp",
  "Fönsterbilder av silkespapper": "pyssel-2026/fonsterbilder-av-silkespapper.webp",
  "Saltmålning": "skapa-2026/saltmalning.webp", "Tejpkonst": "skapa-2026/tejpkonst.webp", "Symmetrifjärilar": "skapa-2026/symmetrifjarilar.webp", "Pappersvävning": "skapa-2026/pappersvavning.webp", "Pappersmosaik": "skapa-2026/pappersmosaik.webp", "Små lerfigurer": "skapa-2026/lerfigurer.webp", "Min egen serie": "skapa-2026/serieteckning.webp", "Skuggteater": "skapa-2026/skuggteater.webp","Toarullefigurer":"toarullefigurer.jpg","Äggkartongens små världar":"aggkartong.jpg","Garnbokstäver":"garnbokstaver.jpg","Pärlmönster":"parlmonster.jpg","Lövfigurer":"lovfigurer.jpg","Klippdockor – färglägg och klipp ut":"klippdockor.jpg","Gemensam väggmandala":"gemensam_vaggmandala.jpg","Geometrisk mandala":"geometrisk_mandala.jpg","Prickboll":"prickboll.jpg","Garnfigurer":"garnfigurer.jpg","Tidningscollage":"tidningscollage.jpg","Mönsterstenar":"monsterstenar.jpg","Minifigurscen":"minifigurscen.jpg","Mandala av naturmaterial":"mandala_natur.jpg","Pappersmandala med vikning":"pappermandala.jpg","Prickmandala":"prickmandala.jpg","Mandala – färglägg i egen takt":"mandala_farglagg.jpg","Färgkull":"fargkull.jpg","Dansstopp":"dansstopp.jpg","Djur-yoga":"djur_yoga.jpg","Naturspanarna":"naturspanarna.jpg","Skattjakt på gården":"skattjakt.jpg","Bygg en minivärld":"minivarld.jpg","Önspelet":"onspelet.jpg","Högsta tornet":"hogsta_tornet.jpg","Kulbanan":"kulbanan.jpg","Ja-nej-detektiven":"ja_nej_detektiven.jpg","Kodknäckarna":"kodknackarna.jpg","Berättelse-stafetten":"berattelse_stafetten.jpg","Rita och gissa":"rita_och_gissa.jpg","Namn-boll":"namn_boll.jpg","Hjälparuppdraget":"hjalparuppdraget.jpg","Naturtryck":"naturtryck.jpg","Pappersbroar":"pappersbroar.jpg","Gissa känslan":"kanslokort.jpg","4 i rad":"game-icons-2026/new-four.webp","Flygpilot: Molnjakten":"game-icons-2026/new-plane.webp","Stuntcykel: Stadens tak":"game-icons-2026/new-bike.webp","Min drömfigur":"dromfigur.jpg"};
const file=images[name];
return file?'<img src="./assets/'+file+'" alt="Fotografi av resultatet för '+name+'">':'';
}
function renderActivityCard(activity) {
  const [, section, title, description] = activity;
  const isRast = section === "Rast";
  const artwork = isRast
    ? activityIcons.image(title, "rast-icon")
    : '<span class="create-preview">' + activityIcons.image(title) + '</span>';
  const cardClass = isRast ? ' rast-card' : ' create-card';
  const href = rastActivityPath(activity) || "#";
  return '<a class="card' + cardClass + '" href="' + href + '" data-title="' + title + '">' +
    artwork + '<span class="ctext"><strong>' + title + '</strong><small>' + description +
    '</small></span><span class="arrow">›</span></a>';
}

function draw(){document.documentElement.classList.toggle("snow-leopard-open",category==="Roliga verktyg"&&["snoleopard","skillnader"].includes(funTool));window.FPGameHub?.stop();if(category==="Spel"){if(window.FPGameHub)window.FPGameHub.render();return}if(category==="Halloweenpyssel"){$("#catalog").innerHTML=halloweenGallery($("#search").value.toLocaleLowerCase("sv"));return}if(category==="Julpyssel"){$("#catalog").innerHTML=christmasGallery($("#search").value.toLocaleLowerCase("sv"));return}if(category==="Roliga verktyg"){renderFun();return}if(pearlPage){$("#catalog").innerHTML=pearlGallery($("#search").value.toLocaleLowerCase("sv"));return}let q=$("#search").value.toLocaleLowerCase("sv");if(category==="Klippdockor"){$("#catalog").innerHTML=dollGallery(q);return}if(category==="Fritidsgympa"){$("#catalog").innerHTML=gymGallery(q);return}if(category==="Rita steg-för-steg"){openRitSchool();return}if(category==="Mandala"){$("#catalog").innerHTML=mandalaGallery(q);return}let list=activities.filter(a=>(category==="Alla"||a[1]===category)&&a.join(" ").toLocaleLowerCase("sv").includes(q));let groups=category==="Alla"?cats.slice(1).filter(g=>g!=="Mandala"&&g!=="Klippdockor"):[category];let html="";groups.forEach(g=>{let subgroups=[g];subgroups.forEach(sub=>{let entries=list.filter(a=>a[1]===g&&(a[6]==="Klippdockor"?"Pyssel":(a[6]||g))===sub);if(entries.length){let icon={Skapa:"🎨",Pyssel:"✂️",Mandala:"🌀",Spel:"🎮",Rast:"🛝",Ute:"🌿",Bygga:"🧱",Klurigt:"🧠",Lugnt:"☁️",Tillsammans:"🤝"}[sub]||"✂️";html+='<section class="group"><h3>'+icon+" "+sub+'</h3><div class="grid'+(sub==="Rast"?' rast-grid':'')+'">'+entries.map(renderActivityCard).join("")+"</div></section>"}})});$("#catalog").innerHTML=html||'<div class="empty">Hittade inget – prova ett annat ord 🌱</div>'}
function open(a){selected=a;
const rastLink = $("#rastActivityLink");
const rastPath = rastActivityPath(a);
rastLink.hidden = !rastPath;
if (rastPath) rastLink.firstElementChild.href = rastPath;
const modal = $("#modalback .modal");
const steps = modal.querySelector(".steps");
const scrollCraft = a[1] === "Pyssel" || a[1] === "Skapa" ||
  halloweenCrafts.some(craft => craft[2] === a[2]) || christmasCrafts.some(craft => craft[2] === a[2]);
modal.classList.toggle("craft-scroll", scrollCraft);
modal.classList.toggle("gym-detail", a[1] === "Fritidsgympa");
modal.classList.toggle("activity-photo-detail", ["Skapa", "Pyssel", "Ute", "Bygga", "Klurigt", "Lugnt"].includes(a[1]));
if (scrollCraft) steps.tabIndex = 0;
else steps.removeAttribute("tabindex");
$("#memoji").textContent=a[0];$("#mcat").textContent=a[1];$("#mtitle").textContent=a[2];$("#mdesc").textContent=a[3];const gymGame=a[1]==="Fritidsgympa"?gymGames.find(g=>g.name===a[2]):null,standardPreview=gymGame?'<img class="gym-popup-photo" src="./assets/'+gymGame.image+'" alt="Fotografi av '+gymGame.name+'" loading="eager" decoding="async">':createPreview(a[2]),christmasIndex=christmasCrafts.findIndex(x=>x[2]===a[2]),halloweenIndex=halloweenCrafts.findIndex(x=>x[2]===a[2]),craftIndex=christmasIndex>=0?christmasIndex:halloweenIndex,craftPreview=craftIndex<0?"":'<img class="craft-photo modal-craft-photo" src="./assets/seasonal/'+seasonalCraftImages[a[2]]+'" alt="Så kan resultatet se ut: '+a[2]+'" loading="'+(christmasIndex>=0?"eager":"lazy")+'" decoding="async">';$("#mPreview").innerHTML=standardPreview?'<strong>'+(a[1]==="Rast"?"Aktiviteten i bild":"Så kan resultatet se ut")+'</strong>'+standardPreview:craftPreview?"<strong>Så kan resultatet se ut</strong>"+craftPreview:"";$("#mPreview").classList.toggle("hide",!standardPreview&&!craftPreview);$("#mtime").textContent="⏱ "+a[4];$("#msteps").innerHTML=a[5].map(s=>"<li>"+s+"</li>").join("");$("#fav").textContent=favs.includes(a[2])?"★ Sparad favorit":"☆ Spara favorit";$("#progress").textContent="";$("#modalback").classList.add("show");
if (scrollCraft) steps.scrollTop = 0;
}
drawFilters();draw();save();
document.querySelector("[data-open-seasonal]").addEventListener("click",e=>{e.preventDefault();location.assign(document.body.classList.contains("christmas")?"/julpyssel/":"/halloweenpyssel/")});$("#filters").addEventListener("click",e=>{let b=e.target.closest("[data-cat]");if(b){if(b.tagName==="A")return;if(b.dataset.cat==="Rita steg-för-steg"){openRitSchool();return}category=b.dataset.cat;pearlPage=false;selectedPearl=null;funTool=null;drawFilters();draw()}});
$("#catalog").addEventListener("click",e=>{let cc=e.target.closest("[data-ccraft]");if(cc){open(christmasCrafts[Number(cc.dataset.ccraft)]);return}let hc=e.target.closest("[data-hcraft]");if(hc){open(halloweenCrafts[Number(hc.dataset.hcraft)]);return}let ft=e.target.closest("[data-funtool]");if(ft){funTool=ft.dataset.funtool;draw();return}if(e.target.closest("[data-funback]")){funTool=null;draw();return}if(e.target.closest("[data-challenge]")){let pool=challengeList.filter((_,i)=>!challengeSeen.includes(i));if(!pool.length){challengeSeen=[];pool=challengeList}let item=pool[Math.floor(Math.random()*pool.length)],idx=challengeList.indexOf(item);challengeSeen.push(idx);$("#challengeResult").textContent=item;return}if(e.target.closest("[data-today]")){let options=["Spökboll","Naturbingo","Dansstopp","Bygg en pappersbro","Svanskull","Rita ett djur steg för steg","Skattjakt","Hinderbana","Pärlmönster","Hajarna kommer"];$("#todayResult").textContent=options[Math.floor(Math.random()*options.length)];return}let m=e.target.closest("[data-music]");if(m){$("#rastActivityLink").hidden=true;let x=musicGames[Number(m.dataset.music)];$("#mdesc").textContent=x[1];$("#memoji").textContent="🎵";$("#mcat").textContent="Musiklekar";$("#mtitle").textContent=x[0];$("#mtime").textContent="⏱ 5–15 min";$("#msteps").innerHTML="<li>Samla gruppen och förklara leken.</li><li>Prova en kort omgång och byt sedan ledare.</li>";$("#fav").textContent="☆ Spara favorit";$("#progress").textContent="";$("#modalback").classList.add("show");return}let calm=e.target.closest("[data-calm]");if(calm){$("#calmResult").textContent=calmIdeas[Number(calm.dataset.calm)][1];return}if(e.target.closest("[data-breathe]")){let el=$("#calmResult");el.textContent="Andas in lugnt… 1 · 2 · 3 · 4";let n=0;const phases=["Andas in lugnt… 1 · 2 · 3 · 4","Håll mjukt… 1 · 2 · 3 · 4","Andas ut långsamt… 1 · 2 · 3 · 4"];const timer=setInterval(()=>{if(!document.body.contains(el)){clearInterval(timer);return}n++;el.textContent=phases[n%phases.length]},4000);setTimeout(()=>clearInterval(timer),32000);return}if(e.target.closest("[data-seasons]")){$("#seasonMore").innerHTML="<ul><li>Gör en årstidstavla med dagens väder.</li><li>Skapa en naturbingo med saker ni själva väljer.</li><li>Hitta på en rörelselek med årstidens tema.</li></ul>";return}let gymCard=e.target.closest("[data-gymgame]");if(gymCard){let g=gymGames[Number(gymCard.dataset.gymgame)];open(["🏃","Fritidsgympa",g.name,g.description,g.minutes+" min",g.steps]);return}let plev=e.target.closest("[data-pearl-level]");if(plev){pearlLevel=plev.dataset.pearlLevel;draw();return}let pcard=e.target.closest("[data-pearl]");if(pcard){selectedPearl=pcard.dataset.pearl;draw();return}if(e.target.closest("[data-pearl-back]")){selectedPearl=null;draw();return}if(e.target.closest("[data-pearl-print]")){window.print();return}let league=e.target.closest("[data-football-league]");if(league){if(league.tagName==="A")return;footballLeague=league.dataset.footballLeague;draw();return}let style=e.target.closest("[data-mstyle]");if(style){if(style.tagName==="A")return;mandalaStyle=style.dataset.mstyle;draw();return}let c=e.target.closest("[data-title]");if(c){if(c.getAttribute("href")?.startsWith("/rastlekar/")&&(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey))return;e.preventDefault();if(c.dataset.title==="4 i rad"||c.dataset.title==="Flygpilot: Molnjakten"||c.dataset.title==="Stuntcykel: Stadens tak"){const game=c.dataset.title==="4 i rad"?"four":c.dataset.title==="Flygpilot: Molnjakten"?"plane":"bike";category="Spel";drawFilters();draw();if(window.FPGameHub)window.FPGameHub.open(game);else window.FPPendingGame=game;return}if(c.dataset.title==="Klippdockor – färglägg och klipp ut"){category="Klippdockor";drawFilters();draw();return}if(c.dataset.title.toLocaleLowerCase("sv").includes("pärlmönster")){pearlPage=true;pearlLevel="Alla";selectedPearl=null;draw();return}const activity=activities.find(a=>a[2]===c.dataset.title)||christmasCrafts.find(a=>a[2]===c.dataset.title)||halloweenCrafts.find(a=>a[2]===c.dataset.title);if(activity)open(activity);else console.warn("Aktivitet saknas:",c.dataset.title)}});
$("#catalog").addEventListener("submit",e=>{if(e.target.id==="huntForm"){e.preventDefault();let fd=new FormData(e.target),place=fd.get("place"),n=Number(fd.get("count")),clues=["Leta där vi hänger våra jackor.","Nästa ledtråd finns nära något som visar tiden.","Gå till platsen där böcker eller spel väntar.","Titta under ett bord nära väggen.","Sök där vi brukar samlas tillsammans.","Följ färgen grön till nästa plats.","Räkna tre steg från dörren och titta försiktigt."];$("#huntResult").innerHTML="<h3>Skattjakt "+place+"</h3><ol>"+clues.slice(0,n).map(x=>"<li>"+x+"</li>").join("")+"</ol><p>Göm skatten på en trygg och tillåten plats. En vuxen kan lägga ut ledtrådarna i ordning.</p>";return}if(e.target.id==="teamsForm"){e.preventDefault();const fd=new FormData(e.target);let names=String(fd.get("names")||"").split(/\r?\n|,/).map(x=>x.trim()).filter(Boolean);if(names.length<2){$("#teamsResult").innerHTML='<p class="team-warning">Skriv in minst två namn för att dela in i lag.</p>';return}let count=Math.max(2,Math.min(names.length,Number(fd.get("count"))||2));for(let i=names.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[names[i],names[j]]=[names[j],names[i]]}let teams=Array.from({length:count},()=>[]);names.forEach((n,i)=>teams[i%count].push(n));const safe=n=>n.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");$("#teamsResult").innerHTML="<div class=\"team-grid\">"+teams.map((t,i)=>"<article><h3>Lag "+(i+1)+"</h3><p>"+t.map(safe).join(", ")+"</p></article>").join("")+"</div>";return}if(e.target.id==="gymPlanner"){e.preventDefault();gymStudents=Math.max(2,Math.min(60,Number($("#gymStudents").value)||20));gymMinutes=Math.max(5,Math.min(120,Number($("#gymMinutes").value)||30));draw()}});$("#search").addEventListener("input",draw);$("#close").onclick=()=>$("#modalback").classList.remove("show");$("#modalback").addEventListener("click",e=>{if(e.target.id==="modalback")$("#modalback").classList.remove("show")});
$("#complete").onclick=()=>{$("#progress").textContent="Bra jobbat, hoppas ni hade kul!";$("#toast").textContent="Aktivitet klar!";$("#toast").classList.add("show");setTimeout(()=>$("#toast").classList.remove("show"),1800)};
$("#fav").onclick=()=>{if(!selected)return;if(favs.includes(selected[2]))favs=favs.filter(x=>x!==selected[2]);else favs.push(selected[2]);save();$("#fav").textContent=favs.includes(selected[2])?"★ Sparad favorit":"☆ Spara favorit"};
const halloweenPictures={hero:"./assets/embedded/halloween-hero.jpg",web:"./assets/embedded/halloween-web.jpg",mark:"./assets/embedded/halloween-mark.jpg",tiles:{naturtryck:"./assets/embedded/naturtryck.jpg",broar:"./assets/embedded/broar.jpg",kanslan:"./assets/embedded/kanslan.jpg",dromfigur:"./assets/embedded/dromfigur.jpg"}};
document.documentElement.style.setProperty("--halloween-hero","url('"+halloweenPictures.hero+"')");
document.documentElement.style.setProperty("--halloween-web","url('"+halloweenPictures.web+"')");
document.documentElement.style.setProperty("--halloween-mark","url('"+halloweenPictures.mark+"')");
function stockholmDateCode(){const parts=new Intl.DateTimeFormat("en-US",{timeZone:"Europe/Stockholm",month:"numeric",day:"numeric"}).formatToParts(new Date());return Number(parts.find(p=>p.type==="month").value)*100+Number(parts.find(p=>p.type==="day").value)}
const todayCode=stockholmDateCode(),autoHalloween=todayCode>=1001&&todayCode<=1031;
// Christmas is code-only until deliberately re-enabled. Version the session unlock to invalidate old previews.
const christmasUnlockKey="fpChristmasThemeUnlocked-20261228";
const savedTheme=readParkPreference("fpSeasonTheme");
let christmasThemeUnlocked=false,christmasPreviewSession=false;try{christmasThemeUnlocked=sessionStorage.getItem(christmasUnlockKey)==="1";christmasPreviewSession=christmasThemeUnlocked&&sessionStorage.getItem("fpChristmasPreview")==="1";if(!christmasThemeUnlocked)sessionStorage.removeItem("fpChristmasPreview")}catch{}
window.FPChristmasPreview=christmasPreviewSession;
const initialChristmas=christmasThemeUnlocked&&savedTheme==="christmas";
const parkThemes = ["neon","standard-v2"];
// Retain a manually unlocked Halloween theme across same-tab lessons.
let halloweenUnlocked=false;
try{halloweenUnlocked=sessionStorage.getItem("fpHalloweenThemeUnlocked")==="1"}catch{}
// An explicit year-round theme always wins. The automatic October
// theme and Lekfull are defaults only and are never saved as choices.
const regularTheme=["standard",...parkThemes].includes(savedTheme) ? savedTheme : "";
const initialHalloween=!initialChristmas && !regularTheme &&
  ((autoHalloween && savedTheme!==null) || (halloweenUnlocked && savedTheme==="halloween"));
const initialTheme=initialChristmas ? "christmas" : initialHalloween ? "halloween" : regularTheme || "standard-v2";
function setParkTheme(theme) {
  document.body.classList.toggle("fp-neon",theme==="neon");
  document.body.classList.toggle("fp-v2",theme==="standard-v2");
}
function currentTheme() {
  const classes=document.body.classList;
  if(classes.contains("christmas"))return "christmas";
  if(classes.contains("halloween"))return "halloween";
  if(classes.contains("fp-neon"))return "neon";
  if(classes.contains("fp-v2"))return "standard-v2";
  return "standard";
}
setParkTheme(initialTheme);
document.body.classList.toggle("halloween",initialHalloween&&!initialChristmas);
document.body.classList.toggle("christmas",initialChristmas);
if(!initialRoute||initialRoute.key==="Alla"){if(initialChristmas)category="Julpyssel";if(initialHalloween&&!initialChristmas&&category==="Julpyssel")category="Halloweenpyssel";}
document.body.classList.toggle("dark",initialTheme==="standard" && readParkPreference("fpDark")==="1");
let halloweenTrack=null,spookyMuted=readParkPreference("fpHalloweenMuted")==="1",christmasMuted=readParkPreference("fpChristmasMuted")==="1",christmasContext=null,christmasTimer=null,christmasNote=0;
halloweenTrack=new Audio("./assets/halloween-theme.mp3");halloweenTrack.loop=true;halloweenTrack.preload="auto";halloweenTrack.volume=.52;
function startSpookyAudio(){if(!halloweenTrack||!halloweenTrack.paused)return;halloweenTrack.play().catch(err=>console.warn("Halloween-ljudet kunde inte starta",err))}
function stopSpookyAudio(){if(!halloweenTrack)return;halloweenTrack.pause();halloweenTrack.currentTime=0}
function startChristmasMusic(){if(christmasMuted||!document.body.classList.contains("christmas")||christmasTimer)return;const AudioContextClass=window.AudioContext||window.webkitAudioContext;if(!AudioContextClass)return;christmasContext=christmasContext||new AudioContextClass();christmasContext.resume();const melody=[659.25,659.25,659.25,659.25,659.25,659.25,659.25,783.99,523.25,587.33,659.25,698.46,698.46,698.46,698.46,698.46,659.25,659.25,659.25,659.25,587.33,587.33,659.25,587.33,783.99];const playBell=()=>{if(christmasMuted||!document.body.classList.contains("christmas"))return;const now=christmasContext.currentTime,frequency=melody[christmasNote++%melody.length],osc=christmasContext.createOscillator(),gain=christmasContext.createGain(),harmonic=christmasContext.createOscillator(),harmonicGain=christmasContext.createGain();osc.type="sine";osc.frequency.setValueAtTime(frequency,now);gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.13,now+.025);gain.gain.exponentialRampToValueAtTime(.0001,now+.62);harmonic.type="sine";harmonic.frequency.setValueAtTime(frequency*2,now);harmonicGain.gain.setValueAtTime(.0001,now);harmonicGain.gain.exponentialRampToValueAtTime(.035,now+.02);harmonicGain.gain.exponentialRampToValueAtTime(.0001,now+.4);osc.connect(gain).connect(christmasContext.destination);harmonic.connect(harmonicGain).connect(christmasContext.destination);osc.start(now);harmonic.start(now);osc.stop(now+.65);harmonic.stop(now+.42)};playBell();christmasTimer=setInterval(playBell,420)}function stopChristmasMusic(){if(christmasTimer){clearInterval(christmasTimer);christmasTimer=null}if(christmasContext&&christmasContext.state==="running")christmasContext.suspend()}let christmasAudioTrack=new Audio("./assets/jul.mp3");christmasAudioTrack.loop=true;christmasAudioTrack.preload="auto";christmasAudioTrack.volume=.55;
function startChristmasMusic(){if(christmasMuted||!document.body.classList.contains("christmas"))return;if(christmasAudioTrack.paused)christmasAudioTrack.play().catch(err=>console.warn("Julljudet kunde inte starta",err))}
function stopChristmasMusic(){christmasAudioTrack.pause();christmasAudioTrack.currentTime=0}
function stopSeasonalAudio(){stopSpookyAudio();stopChristmasMusic()}
document.addEventListener("visibilitychange",()=>{if(document.hidden)stopSeasonalAudio()});window.addEventListener("pagehide",stopSeasonalAudio);window.addEventListener("blur",stopSeasonalAudio);
const seasonChoices = [
  ["standard","Standard",""],
  ["neon","Neon","🌌"],
  ["standard-v2","Lekfull","🎮"],
  ["christmas","Jul","🎄"],
  ["halloween","Halloween","🎃"]
];
function updateSeasonMenu(){
  const current=currentTheme();
  $("#seasonMenu").innerHTML=seasonChoices.map(([key,label,icon])=>{
    const art=icon ? '<span class="theme-option-icon" aria-hidden="true">'+icon+'</span>' :
      '<img class="theme-option-icon" src="./assets/fritidsparken-logo.jpg?v=park-logo-20270102-1" alt="">';
    return '<button type="button" data-season-action="'+key+'" aria-pressed="'+(current===key)+'">'+art+label+'</button>';
  }).join("");
}
function placeSeasonMenu(){
  const menu=$("#seasonMenu");
  if(menu.hidden)return;
  const anchor=$("#seasonPicker").getBoundingClientRect();
  menu.style.top=(window.scrollY+anchor.bottom+6)+"px";
  const width=document.documentElement.clientWidth;
  menu.style.right=Math.max(8,Math.min(width-anchor.right,width-menu.offsetWidth-8))+"px";
  menu.style.maxHeight=Math.max(140,window.innerHeight-Math.max(anchor.bottom,0)-16)+"px";
}
window.addEventListener("resize",placeSeasonMenu);
document.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&!$("#seasonMenu").hidden){
    $("#seasonMenu").hidden=true;
    $("#seasonPicker").setAttribute("aria-expanded","false");
    $("#seasonPicker").focus();
  }
});
function updateHalloweenControls(){const halloweenOn=document.body.classList.contains("halloween"),christmasOn=document.body.classList.contains("christmas"),holidayOn=halloweenOn||christmasOn,muted=christmasOn?christmasMuted:spookyMuted,label=christmasOn?"julljud":"Halloween-ljud",themeBtn=$("#theme"),soundBtn=$("#halloweenSound"),seasonBtn=$("#seasonPicker"),craftCta=$("#seasonalCraftCta");if(craftCta){craftCta.textContent=christmasOn?"Julpyssel":"Halloweenpyssel";craftCta.classList.toggle("is-halloween-cta",!christmasOn);craftCta.hidden=!holidayOn}const selected=currentTheme(),fixedPalette=parkThemes.includes(selected);themeBtn.hidden=fixedPalette;themeBtn.style.display=holidayOn||fixedPalette?"none":"inline-grid";themeBtn.style.visibility="visible";themeBtn.setAttribute("aria-pressed",String(document.body.classList.contains("dark")));themeBtn.textContent=document.body.classList.contains("dark")?"☀️":"🌙";seasonBtn.hidden=false;if(christmasOn)seasonBtn.textContent="🎄";else if(halloweenOn)seasonBtn.textContent="🎃";else seasonBtn.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a9 9 0 1 0 0 18c4 0-1-6 3-6h2c6 0 5-12-5-12Z"/><circle cx="7" cy="12" r="1"/><circle cx="10" cy="8" r="1"/><circle cx="15" cy="8" r="1"/></svg>';
  seasonBtn.title="Välj tema · "+seasonChoices.find(([id])=>id===selected)[1];
  seasonBtn.setAttribute("aria-label",seasonBtn.title);
  seasonBtn.setAttribute("aria-controls","seasonMenu");seasonBtn.setAttribute("aria-expanded",!$("#seasonMenu").hidden?"true":"false");soundBtn.hidden=false;soundBtn.style.display=holidayOn?"inline-grid":"none";soundBtn.style.visibility="visible";soundBtn.disabled=!holidayOn;soundBtn.textContent=muted?"🔇":"🔊";soundBtn.setAttribute("aria-pressed",(!muted&&holidayOn)?"true":"false");soundBtn.setAttribute("aria-label",muted?"Sätt på "+label:"Stäng av "+label);soundBtn.title=muted?"Sätt på "+label:"Stäng av "+label;document.querySelector('meta[name="theme-color"]')?.setAttribute("content",halloweenOn?"#100d0d":christmasOn?"#071b13":selected==="neon"?"#050919":selected==="standard-v2"?"#44abff":"#f6f4ec")}
function applySeasonTheme(theme){if(theme==="christmas"&&!christmasThemeUnlocked){requestThemeCode("christmas");return}if(theme!=="christmas"){christmasThemeUnlocked=false;window.FPChristmasPreview=false;try{sessionStorage.removeItem(christmasUnlockKey);sessionStorage.removeItem("fpChristmasPreview")}catch{}}if(theme!=="halloween"){try{sessionStorage.removeItem("fpHalloweenThemeUnlocked")}catch{}}setParkTheme(theme);writeParkPreference("fpThemeSelectionSaved","1");writeParkPreference("fpSeasonTheme",theme==="auto"?"":theme);writeParkPreference("fpHalloweenManual",theme==="halloween"?"1":"0");const halloweenOn=theme==="auto"?autoHalloween:theme==="halloween",christmasOn=theme==="christmas";document.body.classList.toggle("halloween",halloweenOn&&!christmasOn);document.body.classList.toggle("christmas",christmasOn);if(!christmasOn&&mandalaStyle==="Jul"&&initialRoute?.filter!=="Jul")mandalaStyle="Alla";document.body.classList.toggle("dark",!halloweenOn&&!christmasOn&&!parkThemes.includes(theme)&&readParkPreference("fpDark")==="1");if(!initialRoute||initialRoute.key==="Alla"){if(christmasOn){category="Julpyssel";pearlPage=false;selectedPearl=null;funTool=null;$("#search").value="";}if(halloweenOn&&!christmasOn&&category==="Julpyssel")category="Halloweenpyssel";if(!halloweenOn&&!christmasOn&&(category==="Halloweenpyssel"||category==="Julpyssel"))category="Alla";}drawFilters();if(halloweenOn&&!christmasOn){stopChristmasMusic();if(!spookyMuted)startSpookyAudio()}else{stopSpookyAudio();if(christmasOn&&!christmasMuted)startChristmasMusic();else stopChristmasMusic()}updateSeasonMenu();updateHalloweenControls();draw()} function setHalloweenMode(on){applySeasonTheme(on?"halloween":"standard")}
updateSeasonMenu();updateHalloweenControls();drawFilters();draw();
$("#seasonPicker").addEventListener("click",()=>{updateSeasonMenu();const menu=$("#seasonMenu");menu.hidden=!menu.hidden;updateHalloweenControls();placeSeasonMenu()});
function closeThemeCodeGate(){const gate=$("#themeCodeGate");gate.hidden=true;$("#themeCodeInput").value="";$("#themeCodeError").textContent=""}
function requestThemeCode(theme){const gate=$("#themeCodeGate");gate.dataset.theme=theme;$("#themeCodeTitle").textContent=theme==="christmas"?"Lås upp jultemat":"Byt till Halloween";$("#themeCodeInput").value="";$("#themeCodeError").textContent="";gate.hidden=false;setTimeout(()=>$("#themeCodeInput").focus(),0)}
$("#themeCodeForm").addEventListener("submit",e=>{e.preventDefault();const gate=$("#themeCodeGate"),theme=gate.dataset.theme,code=$("#themeCodeInput").value.trim().toLocaleLowerCase("sv"),correct=theme==="christmas"?"julafton":"halloween";if(code!==correct){$("#themeCodeError").textContent="Koden stämmer inte. Försök igen.";$("#themeCodeInput").select();return}writeParkPreference("fpThemeCodeUnlocked","1");if(theme==="halloween"){try{sessionStorage.setItem("fpHalloweenThemeUnlocked","1")}catch{}}if(theme==="christmas"){christmasThemeUnlocked=true;window.FPChristmasPreview=true;try{sessionStorage.setItem(christmasUnlockKey,"1");sessionStorage.setItem("fpChristmasPreview","1")}catch{}}closeThemeCodeGate();applySeasonTheme(theme);if(theme==="christmas")window.dispatchEvent(new Event("fp:christmas-preview"))});
$("#themeCodeCancel").addEventListener("click",closeThemeCodeGate);
$("#themeCodeGate").addEventListener("click",e=>{if(e.target===$("#themeCodeGate"))closeThemeCodeGate()});
$("#seasonMenu").addEventListener("click",e=>{const option=e.target.closest("[data-season-action]");if(!option||option.disabled)return;const action=option.dataset.seasonAction,christmasOn=document.body.classList.contains("christmas");$("#seasonMenu").hidden=true;if(action==="standard"||parkThemes.includes(action))applySeasonTheme(action);else if(action==="christmas"&&!christmasOn)requestThemeCode("christmas");else if(action==="halloween"&&autoHalloween)applySeasonTheme("halloween");else if(action==="halloween")requestThemeCode("halloween");updateHalloweenControls();if($("#themeCodeGate").hidden)$("#seasonPicker").focus({preventScroll:true})});
document.addEventListener("pointerdown",()=>{if(!spookyMuted&&document.body.classList.contains("halloween"))startSpookyAudio();if(!christmasMuted&&document.body.classList.contains("christmas"))startChristmasMusic()},{passive:true});
document.addEventListener("click",e=>{if(!e.target.closest("#seasonMenu")&&!e.composedPath().includes($("#seasonPicker"))&&!$("#seasonMenu").hidden){$("#seasonMenu").hidden=true;updateHalloweenControls()}});
$("#halloweenSound").addEventListener("click",()=>{if(document.body.classList.contains("christmas")){christmasMuted=!christmasMuted;writeParkPreference("fpChristmasMuted",christmasMuted?"1":"0");if(christmasMuted)stopChristmasMusic();else startChristmasMusic()}else if(document.body.classList.contains("halloween")){spookyMuted=!spookyMuted;writeParkPreference("fpHalloweenMuted",spookyMuted?"1":"0");if(spookyMuted)stopSpookyAudio();else startSpookyAudio()}updateHalloweenControls()});
$("#theme").addEventListener("click",e=>{e.preventDefault();document.body.classList.toggle("dark");let dark=document.body.classList.contains("dark");writeParkPreference("fpDark",dark?"1":"0");$("#theme").textContent=dark?"☀️":"🌙";$("#theme").setAttribute("aria-pressed",dark?"true":"false")});

document.querySelectorAll("[data-jump]").forEach(b=>b.onclick=()=>document.getElementById(b.dataset.jump).scrollIntoView({behavior:"smooth"}));


window.addEventListener("fp:advent-preview-request",()=>requestThemeCode("christmas"));

