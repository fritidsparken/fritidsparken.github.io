'use strict';
// Run on the Pages checkout before uploading the static artifact. The hub and
// actual game directories are the sources of truth; no per-game stats edits.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const slugPattern=/^[a-z0-9-]{1,60}$/;
const origin='https://fritidsparken.se';
const TRACKER_TAG=/<script\b[^>]*\bsrc\s*=\s*["'][^"']*activity-(?:ranking|game-registry)\.js(?:\?[^"']*)?["'][^>]*>\s*<\/script\s*>/i;
const TRACKER=new RegExp(TRACKER_TAG.source+'(?:\\s*'+TRACKER_TAG.source+')*','gi');
const VISITOR=/<script\b[^>]*?\s+src\s*=\s*["'](?:\.{1,2}\/|\/)*(?:js\/)?visitor-time\.js(?:[?#][^"']*)?["'][^>]*>\s*<\/script\s*>/gi;
const nonPlay=/^(?:credits?|references?|readme|docs?|test(?:s|[-_].*)?|preview|license|legal|about|help|privacy)\.html$/i;
const nonPlayDir=/^(?:[._].*|assets?|vendor|node_modules|docs?|credits?|references?|examples?|qa|tests?|previews?|licenses?|legal|help|privacy)$/i;

function loadGames(root){
  const window={};
  vm.runInNewContext(fs.readFileSync(path.join(root,'js/game-hub.js'),'utf8'),{
    window,document:{querySelector:()=>null}
  },{timeout:1000,filename:'game-hub.js'});
  if(!Array.isArray(window.FPGameHub?.games))throw Error('Missing FPGameHub.games');
  return window.FPGameHub.games;
}
function routeInfo(value){
  const url=new URL(value,origin+'/');
  const match=url.pathname.match(/^\/games\/([a-z0-9-]{1,60})\/(?:[a-zA-Z0-9_-]+\/)*(?:[a-zA-Z0-9._-]+\.html)?$/);
  if(url.origin!==origin||!match)throw Error('Game URL must identify a local game page: '+value);
  return {directory:match[1],url:url.pathname+url.search+url.hash,file:url.pathname.endsWith('/')?url.pathname.slice(1)+'index.html':url.pathname.slice(1)};
}
function titleFrom(html,id){
  const title=html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.replace(/\s*[|·–-]\s*Fritidsparken.*$/i,'').trim();
  return title||id.replace(/-/g,' ');
}
function isRedirect(html,dir){
  // A legacy alias is not another playable game. Conditional same-game
  // navigation (e.g. Skatepark) is not a redirect-only page.
  const canonical=html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1];
  if(!canonical)return false;
  try {
    const target=routeInfo(canonical);
    return target.directory!==dir&&/(?:location\.replace\s*\(|http-equiv=["']refresh["'])/i.test(html);
  }catch{return false;}
}
function collect(root){
  const categoryPages=require('../../js/category-routes.js').generated.map(a=>a.path.slice(1)+'index.html');
  const games=[],pages=new Set(['index.html','ansiktsloppan/index.html','ritskolan/index.html',...categoryPages].filter(f=>fs.existsSync(path.join(root,f))));
  const byAlias=new Map(),dirs=new Set();
  function add(g){
    if(typeof g.id!=='string'||typeof g.statsId!=='string'||!slugPattern.test(g.id)||!slugPattern.test(g.statsId)||typeof g.title!=='string'||!g.title.trim())throw Error('Invalid game metadata: '+g.id);
    // Hub IDs, statistics IDs and page directories share one lookup in the browser.
    for(const key of new Set([g.id,g.statsId,g.directory].filter(Boolean))){
      if(byAlias.has(key))throw Error('Conflicting game statistics ID: '+key+' ('+byAlias.get(key).title+' / '+g.title+')');
      byAlias.set(key,g);
    }
    games.push(g);
  }
  function addDirectory(dir){
    if(dirs.has(dir))return;
    dirs.add(dir);
    // All levels below a game share its activity ID. Skip supporting material.
    function visit(folder){
      for(const entry of fs.readdirSync(path.join(root,folder),{withFileTypes:true})){
        const file=folder+'/'+entry.name;
        if(entry.isDirectory()&&!nonPlayDir.test(entry.name))visit(file);
        if(entry.isFile()&&entry.name.endsWith('.html')&&!nonPlay.test(entry.name))pages.add(file);
      }
    }
    visit('games/'+dir);
  }
  for(const g of loadGames(root)){
    const route=g.url||g.statsPage?routeInfo(g.url||g.statsPage):null;
    if(route&&!fs.existsSync(path.join(root,route.file)))throw Error('Missing game page: '+route.file);
    add({id:g.id,statsId:g.statsId||route?.directory||g.id,title:g.title,
      ...(g.url?{url:route.url}:g.statsPage?{statsPage:route.url}:{}),
      ...(route?{directory:route.directory}:{}),...(g.image?{image:g.image}:{})});
    if(route){pages.add(route.file);addDirectory(route.directory);}
  }
  // Also register real standalone games even if their hub card is added later.
  for(const entry of fs.readdirSync(path.join(root,'games'),{withFileTypes:true})){
    if(!entry.isDirectory()||dirs.has(entry.name))continue;
    const file=path.join(root,'games',entry.name,'index.html');
    if(!fs.existsSync(file))continue;
    const html=fs.readFileSync(file,'utf8');
    if(isRedirect(html,entry.name))continue;
    if(!slugPattern.test(entry.name))throw Error('Invalid game directory: '+entry.name);
    if(byAlias.has(entry.name)){
      // Hub declares an inline module with this ID, but the game also has a
      // playable page. Keep one canonical activity for either entry.
      const g=byAlias.get(entry.name);
      if(g.url||g.statsPage)throw Error('Conflicting game directory: '+entry.name);
      g.directory=entry.name;g.statsPage='/games/'+entry.name+'/';
    }else{
      add({id:entry.name,statsId:entry.name,title:titleFrom(html,entry.name),
        url:'/games/'+entry.name+'/',directory:entry.name});
    }
    addDirectory(entry.name);
  }
  return {games:games.sort((a,b)=>a.statsId.localeCompare(b.statsId)),pages:[...pages].sort()};
}
function inject(html,version){
  // Keep the home page's synchronous counter before the theme scripts.
  // New standalone pages can safely start the timer after parsing.
  const visitor='/js/visitor-time.js?v='+version;
  let hasVisitor=false;
  html=html.replace(VISITOR,tag=>{
    if(hasVisitor)return '';
    hasVisitor=true;
    return tag.replace(/(\ssrc\s*=\s*["'])[^"']*/i,'$1'+visitor);
  });
  const tags='<script defer src="/js/activity-game-registry.js?v='+version+'"></script>\n<script defer src="/js/activity-ranking.js?v='+version+'"></script>'+
    (hasVisitor?'':'\n<script defer src="'+visitor+'"></script>');
  let inserted=false;
  html=html.replace(TRACKER,()=>{if(inserted)return '';inserted=true;return tags;});
  if(inserted)return html;
  const closing=/<\/(?:head|body|html)\s*>/i;
  return closing.test(html)?html.replace(closing,m=>tags+'\n'+m):html+'\n'+tags+'\n';
}
// Attach the records adapter without rewriting the multi-megabyte game source.
function attachTruckRecords(html){
  const records=/<script\b[^>]*\ssrc\s*=\s*["']\/(?:js|games\/monster-truck-legends)\/rekord\.js(?:\?[^"']*)?["'][^>]*>\s*<\/script\s*>\r?\n?/gi;
  const scripts='<script defer src="/js/rekord.js?v=hall1"></script>\n'+
    '<script defer src="/games/monster-truck-legends/rekord.js?v=namn1"></script>\n';
  return html.replace(records,'').replace(/<\/head>/i,closing=>scripts+closing);
}
function build(root){
  const {games,pages}=collect(root);
  const registry='window.FPActivityRegistry='+JSON.stringify(games)+';\n';
  const manifest=JSON.stringify({version:1,activities:games.map(g=>g.statsId)},null,2)+'\n';
  // Match the limits enforced by the deployed activity-stats endpoint.
  if(games.length>2000||Buffer.byteLength(manifest)>131072)throw Error('Activity manifest exceeds server limits');
  const version=crypto.createHash('sha256').update(registry)
    .update(fs.readFileSync(path.join(root,'js/activity-ranking.js')))
    .update(fs.readFileSync(path.join(root,'js/visitor-time.js')))
    .digest('hex').slice(0,16);
  fs.writeFileSync(path.join(root,'js/activity-game-registry.js'),registry);
  fs.writeFileSync(path.join(root,'activity-games.json'),manifest);
  // Inline and standalone games must agree on nickname validation after an update.
  const recordFile=path.join(root,'js/rekord.js');
  const recordVersion=fs.existsSync(recordFile)
    ?crypto.createHash('sha256').update(fs.readFileSync(recordFile)).digest('hex').slice(0,16):null;
  for(const file of pages){
    const target=path.join(root,file);
    const original=fs.readFileSync(target,'utf8');
    // Publish the room client consistently, including large inline game pages.
    const tracked=inject(original,version).replace(
      /(<script\b[^>]*\bsrc=["'][^"']*\/shared\/together\.js)(?:\?[^"']*)?(?=["'])/gi,
      '$1?v=namn1'
    );
    const attached=file==='games/monster-truck-legends/index.html'?attachTruckRecords(tracked):tracked;
    const changed=recordVersion?attached.replace(
      /(<script\b[^>]*\bsrc=["'](?:\.{1,2}\/|\/)*js\/rekord\.js)(?:\?[^"']*)?(?=["'])/gi,
      (_,src)=>src+'?v='+recordVersion
    ):attached;
    for(const name of ['activity-game-registry','activity-ranking']){
      const tag='<script defer src="/js/'+name+'.js?v='+version+'"></script>';
      if(changed.split(tag).length!==2)throw Error('Missing or duplicate '+name+': '+file);
    }
    if((changed.match(VISITOR)||[]).length!==1)throw Error('Missing or duplicate visitor timer: '+file);
    if(changed!==original)fs.writeFileSync(target,changed);
  }
  return {games,pages,version};
}
module.exports={collect,inject,build};
if(require.main===module){
  const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
  const categoryResult=require('../category-pages/build.cjs').build(root);
  console.log('Category pages: '+categoryResult.pages+', '+categoryResult.subjects+' drawing motifs');
  const result=build(root);
  require('../game-releases.cjs').build(root,result.games);
  console.log('Activity stats: '+result.games.length+' games, '+result.pages.length+' tracked HTML pages, '+result.version);
}
