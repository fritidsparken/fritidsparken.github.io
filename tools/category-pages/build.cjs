'use strict';
// Generate real, crawlable category HTML from the same UI and content used by
// the interactive app. No redirect-only SEO pages and no duplicate asset trees.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const routes=require('../../js/category-routes.js');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const anchor=(url,label)=>`<a href="${esc(url)}">${esc(label)}</a>`;
const nav=(items,label)=>`<nav aria-label="${esc(label)}">${items.map(a=>anchor(a.path,a.title)).join(' · ')}</nav>`;
const list=(items)=>items.length?'<ul>'+items.map(x=>'<li>'+anchor(x.url,x.name)+(x.detail?' – '+esc(x.detail):'')+'</li>').join('')+'</ul>':'';
const query=(p,k,v)=>p+'?'+k+'='+encodeURIComponent(v);
function loadCatalog(root){
  const window={RitLinjer:{add(){},s(){},o(){return []},eye(){return []}}};
  const context=vm.createContext({window,document:{querySelector:()=>null}});
  const read=f=>fs.readFileSync(path.join(root,f),'utf8');
  const get=(source,filename)=>vm.runInContext(source,context,{filename,timeout:3000});
  const scripts=['activities','catalogs','stora-maskiner','christmas-coloring','squishy-coloring','football-coloring','makeup-coloring','game-coloring','pokemon-coloring','coloring-expansion'].map(f=>'js/data/'+f+'.js');
  for(const f of [...scripts,'ritskolan/motiv.js','js/drawing-new-100.js','ritskolan/linjer-e.js','ritskolan/kurs.js','js/game-hub.js'])get(read(f),f);
  // Pärlplattorna are declared as data inside site.js; only evaluate the array.
  const source=read('js/site.js');
  const start=source.indexOf('const pearlPatterns='),end=source.indexOf('\nconst $=',start);
  get(source.slice(start,end),'pearl-data');
  const data=get('({activities,gymGames,mandalas,paperDolls,christmasCrafts,halloweenCrafts,pearlPatterns})','catalog');
  const drawingSubjects=[...window.RitKurs.map(a=>({id:a.id,name:a.id==='kurs-katt'?'Katt med känslor':a.title,category:a.category})),
    ...[...window.RitMotiv,...window.newDrawingSubjects,...window.RitExtraMotiv].map(a=>({id:a.id,name:a.id==='katt'?'Sittande katt':a.name,category:a.subjectKind||'Djur'}))];
  if(new Set(drawingSubjects.map(x=>x.id)).size!==drawingSubjects.length)throw Error('Duplicate drawing motif IDs');
  return {...data,drawingSubjects,games:window.FPGameHub.games};
}
function content(route,d){
  const {key,path:p,kind,filter}=route;
  if(kind==='drawing'||key==='Rita steg-för-steg'){
    const items=d.drawingSubjects.filter(a=>!filter||a.category===filter);
    return {heading:route.title,html:nav([{path:routes.drawingPath('Alla'),title:'Alla motiv'},...routes.drawings],'Motivgrupper')+
      list(items.map(a=>({name:a.name,url:query(p,'motiv',a.id)})))};
  }
  if(key==='Mandala'){
    const subnav=nav([{title:'Alla målarbilder',path:'/farglagga/'},...routes.colors],'Kategorier för färgläggning');
    const choices=d.mandalas.filter(a=>filter?(a.type===filter||a.types?.includes(filter)):!['Jul','Blommor & blad'].includes(a.type));
    const unique=[...new Map(choices.map(a=>[a.title,a])).values()];
    return {heading:route.title,html:subnav+list(unique.slice(0,20).map(a=>({name:a.title,url:query(p,'q',a.title)})))};
  }
  if(key==='Spel')return {heading:'Välj spel',html:list(d.games.map(a=>({name:a.title,url:a.url||a.statsPage||query(p,'spel',a.id),detail:a.type||''})))};
  if(key==='Klippdockor')return {heading:'Välj klippdockor',html:list(d.paperDolls.map(a=>({name:a.title,url:query(p,'q',a.title)})))};
  if(key==='pearl')return {heading:'Pärlplattor',html:list(d.pearlPatterns.map(a=>({name:a.name,url:query(p,'q',a.name),detail:a.level})))};
  if(key==='daily')return {heading:'Dagens tre spel',html:list([
    {name:'Grodhoppet',url:'/games/grodhoppet/',detail:'Samla flugor'},
    {name:'Minigolf',url:'/games/minigolf/',detail:'Klara hål'},
    {name:'Straffläggaren',url:'/games/strafflaggaren/',detail:'Gör mål'}])};
  if(key==='ranking')return {heading:'Populära aktiviteter',html:nav(routes.park.filter(a=>['Spel','Mandala','Rita steg-för-steg','Pyssel','pearl'].includes(a.key)),'Utforska kategorier')};
  if(key==='Roliga verktyg')return {heading:'Välj ett verktyg',html:list([
    {name:'Ansiktsloppan',url:'/ansiktsloppan/'},{name:'Hitta fem skillnader',url:'/hitta-fem-skillnader/'},{name:'Hitta snöleoparden',url:'/hitta-snoleoparden/'},{name:'Snurrhjulet',url:p+'?verktyg=wheel'}])};
  if(key==='Julpyssel')return {heading:'Jultemat öppnar 1 december.',html:'<p>Välkommen tillbaka!</p>'};
  const data=key==='Halloweenpyssel'?d.halloweenCrafts:key==='Fritidsgympa'?d.gymGames.map(a=>[a.emoji,key,a.name,a.description,a.minutes+' min']):d.activities.filter(a=>a[1]===key);
  return {heading:route.title+' – välj aktivitet',html:list(data.map(a=>({name:a[2],detail:a[3],url:query(p,'aktivitet',a[2])})))+(key==='Pyssel'?nav([{title:'Pärlmönster',path:'/parlmonster/'},{title:'Halloweenpyssel',path:'/halloweenpyssel/'}],'Mer pyssel'):'')};
}
function metadata(html,route,basePath){
  const title=route.title+(route.kind==='drawing'?' – How to Draw':'')+' | Fritidsparken';
  const canonical=routes.base+route.path,description=route.description;
  html=html.replace(/<head>/i,'<head>\n<base href="'+basePath+'">');
  html=html.replace(/<title[^>]*>[^<]*<\/title>/i,'<title>'+esc(title)+'</title>');
  html=html.replace(/<meta\b[^>]*name="description"[^>]*>/i,'<meta name="description" content="'+esc(description)+'">');
  html=html.replace(/<link\b[^>]*rel="canonical"[^>]*>/i,'<link rel="canonical" href="'+canonical+'">');
  // Replace homepage-specific social and structured data with collection-specific metadata.
  html=html.replace(/<meta\b[^>]*(?:property="og:(?:title|description|url)"|name="twitter:(?:title|description)")[^>]*>\s*/gi,'');
  html=html.replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>\s*/gi,'');
  const nodes=[{'@type':'CollectionPage','@id':canonical+'#page',url:canonical,name:title,description,inLanguage:'sv-SE',isPartOf:{'@type':'WebSite',name:'Fritidsparken',url:routes.base+'/'}},
    {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Fritidsparken',item:routes.base+'/'},...(route.kind==='drawing'||route.kind==='color'?[{'@type':'ListItem',position:2,name:route.kind==='drawing'?'How to Draw':'Färglägga',item:routes.base+(route.kind==='drawing'?'/how-to-draw/':'/farglagga/')}]:[]),{'@type':'ListItem',position:route.kind==='drawing'||route.kind==='color'?3:2,name:route.title,item:canonical}]}];
  const tags=`<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}">\n<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':nodes}).replace(/</g,'\\u003c')}</script>\n`;
  return html.replace('</head>',tags+'</head>');
}
function sitemap(root){
  const target=path.join(root,'sitemap.xml');
  let xml=fs.readFileSync(target,'utf8').replace(/\s*<url><loc>https:\/\/fritidsparken\.se\/ritskolan\/<\/loc>[\s\S]*?<\/url>/,'');
  const locs=new Set([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]));
  const add=routes.all.map(a=>routes.base+a.path).filter(u=>!locs.has(u));
  xml=xml.replace('</urlset>',add.map(u=>'  <url><loc>'+u+'</loc></url>\n').join('')+'</urlset>');
  fs.writeFileSync(target,xml);return add.length;
}
// The generated category pages share this shell. Give local CSS, scripts
// and header images a stable URL until their bytes change on the next deploy.
function versionShell(root,html){
  const {createHash}=require('node:crypto');
  const versions=new Map();
  return html.replace(/(<(?:script|link|img)\b[^>]*?\s(?:src|href)=")((?:\.\/|\/)?[\w./-]+\.(?:css|js|jpg|svg))(?:\?v=[\w.-]+)?"/gi,(tag,prefix,url)=>{
    const file=path.resolve(root,url.replace(/^\//,''));
    if(!file.startsWith(path.resolve(root)+path.sep)||!fs.existsSync(file))return tag;
    if(!versions.has(file))versions.set(file,createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0,16));
    return prefix+url+'?v='+versions.get(file)+'"';
  });
}
function build(root){
  const entry=path.join(root,'index.html');
  const source=fs.readFileSync(entry,'utf8');
  const main=versionShell(root,source);
  if(main!==source)fs.writeFileSync(entry,main);
  const draw=fs.readFileSync(path.join(root,'ritskolan/index.html'),'utf8'),d=loadCatalog(root);
  for(const route of routes.generated){
    const c=content(route,d),isDraw=route.key==='Rita steg-för-steg';
    let html=metadata(isDraw?draw:main,route,isDraw?'/ritskolan/':'/');
    if(isDraw){
      html=html.replace('<h2 id="heading">Välj ett motiv</h2>','<h2 id="heading">'+esc(route.title)+'</h2>');
      html=html.replace('<div id="cards"></div>','<div id="cards"><section class="fp-static-collection"><p>'+esc(route.description)+'</p>'+c.html+'</section></div>');
    }else{
      // Fallback content is replaced by the corresponding interactive category.
      // It is useful without JS and not merely an SEO redirect or hidden text.
      html=html.replace('<div id="catalog"></div>','<div id="catalog"><section class="fp-static-collection"><h1>'+esc(route.title)+'</h1><p>'+esc(route.description)+'</p><h2>'+esc(c.heading)+'</h2>'+c.html+'</section></div>');
    }
    const target=path.join(root,route.path.slice(1),'index.html');
    fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,html);
  }
  const added=sitemap(root);
  return {pages:routes.generated.length,added,subjects:d.drawingSubjects.length};
}
module.exports={versionShell,build,loadCatalog,content,sitemap};
if(require.main===module)console.log('Category pages:',build(path.resolve(process.argv[2]||path.join(__dirname,'../..'))));
