'use strict';
// The source catalog already reflects the games published through this commit.
// Replay newer changes in main's integration order, including merged PRs.
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const baseline='c07a6f4248b8b707e15deb2c947cb17d9134edff';

function history(root,base=baseline){
  const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',timeout:90000,
    maxBuffer:32*1024*1024,stdio:['ignore','pipe','pipe']}).trim();
  if(git('rev-parse','--is-shallow-repository')==='true' && process.env.GITHUB_ACTIONS==='true'){
    // Pages checks out just the tip. Use only commits and trees, never old game media.
    git('fetch','--no-tags','--filter=blob:none','--shallow-since=2026-12-31T00:00:00Z','origin',git('rev-parse','HEAD'));
  }
  git('merge-base','--is-ancestor',base,'HEAD');
  const log=git('log','--first-parent','--diff-merges=first-parent','--no-renames',
    '--name-status','--format=%x1e%B%x1f',base+'..HEAD');
  return log.split('\x1e').filter(Boolean).map(block=>{
    const [message,paths='']=block.split('\x1f');
    const files=paths.split('\n').filter(line=>/^[AM]\t/.test(line));
    return {message:message.trim(),files};
  });
}

const artwork=/\.(?:glb|gltf|fbx|obj|hdr|exr|ktx2?|webp|avif|png|jpe?g|svg|glsl|vert|frag|wgsl)$/i;
const code=/\.(?:[cm]?js|tsx?|html)$/i;
const visualFile=/(?:^|[/_.-])(?:render(?:er|ing)?|scenes?|shaders?|materials?|lighting|textures?|sprites?|graphics|models?|animations?|vfx|art|visuals?)(?:[/_.-]|$)/i;
const visualMessage=/grafik|graphics|visual overhaul|new visuals|relight|redesign|remodel|blender|3d[- ]?(?:modell?|miljö|värld|arena)|textur|skuggor|ljussätt|belysning|lighting|shader|detaljrik|reflektion|reflection|banmiljö|ny(?:a|tt)? (?:arena|miljö|utseende|karaktär|figur|animation|värld)|animat|animer|kaross|snösprut|skymningsljus|nya banor|ny bana|världar|new (?:arena|world|scenery|character|model|environment|track|level)/i;
const ignored=/(?:^|\/)(?:docs?|tests?|qa|vendor|credits?|references?)(?:\/|\.)|(?:^|[/_.-])(?:icon\w*|favicon|cover|thumb(?:nail)?|preview|logo|menu|poster|splash|og|readme|tests?|spec)(?:[._/-]|$)/i;
const aliases={'4-i-rad':['four-in-row'],flygpilot:['plane-pilot','plane-pilot-3d','flight-software-renderer'],stuntcykel:['stunt-bike']};

function releases(games,commits){
  const promoted=new Map();
  const bySlug=new Map();
  const titles=new Map(games.map(game=>[game.id,(game.title||game.id).toLowerCase()]));
  for(const game of games){
    for(const key of [game.id,game.statsId,game.directory,...(aliases[game.statsId]||[])]){
      if(key)bySlug.set(key,game.id);
    }
  }
  function identify(line){
    const file=line.slice(2);
    const m=file.match(/^(?:games|assets)\/([^/]+)\//) || file.match(/^js\/([^/]+)\.[cm]?js$/);
    if(!m || !bySlug.has(m[1]))return null;
    return {file,slug:m[1],id:bySlug.get(m[1]),added:line[0]==='A'};
  }
  // Oldest first so a later promotion supersedes the earlier one.
  for(const {message,files} of [...commits].reverse()){
    const changed=new Map();
    const publish=(id,graphics)=>{
      if(id && changed.get(id)!==false)changed.set(id,graphics);
    };
    const matches=files.map(identify).filter(Boolean);
    const onlyOneGame=new Set(matches.map(item=>item.id)).size===1;
    for(const {file,slug,id,added} of matches){
      if(added && (file==='games/'+slug+'/index.html' ||
          (file.startsWith('js/') && files.includes('M\tjs/game-hub.js')))){
        publish(id,false);
        continue;
      }
      if(ignored.test(file))continue;
      // A shared maintenance commit should not mark every instrumented page
      // as a graphical change just because one game has new visuals.
      const mentionsGame=message.toLowerCase().includes(slug) ||
        message.toLowerCase().includes(titles.get(id));
      const descriptive=visualMessage.test(message) && (onlyOneGame || mentionsGame);
      if(artwork.test(file) || (code.test(file) && (visualFile.test(file) || descriptive))){
        publish(id,true);
      }
    }
    // Optional commit trailers cover procedural visuals and unusual file layouts.
    for(const [,kind,slug] of message.matchAll(/^Game-(Graphics|Release|Skip):\s*([a-z0-9-]+)\s*$/gim)){
      const id=bySlug.get(slug.toLowerCase());
      if(!id)continue;
      if(kind.toLowerCase()==='skip')changed.delete(id);
      else changed.set(id,kind.toLowerCase()==='graphics');
    }
    for(const [id,graphics] of changed){
      promoted.delete(id);
      promoted.set(id,{id,graphics});
    }
  }
  return [...promoted.values()].reverse();
}

// Only change the Pages artifact. Browsers never have to query GitHub.
function write(root,updates){
  const hub=path.join(root,'js/game-hub.js');
  const index=path.join(root,'index.html');
  const source=fs.readFileSync(hub,'utf8');
  const slot=/\/\* game-releases \*\/ \[[^\]]*\]/;
  if(!slot.test(source))throw Error('Missing game-releases data slot');
  const js=source.replace(slot,'/* game-releases */ '+JSON.stringify(updates));
  const version=require('node:crypto').createHash('sha256').update(js).digest('hex').slice(0,16);
  fs.writeFileSync(hub,js);
  // Category pages are generated before releases. Keep their script URLs
  // synchronized with the home page even when only promotions have changed.
  const routes=path.join(path.resolve(root),'js/category-routes.js');
  const pages=[index];
  if(fs.existsSync(routes)){
    for(const route of require(routes).generated){
      const file=path.join(root,route.path.slice(1),'index.html');
      if(fs.existsSync(file))pages.push(file);
    }
  }
  for(const file of pages){
    const original=fs.readFileSync(file,'utf8');
    const html=original.replace(/js\/game-hub\.js(?:\?v=[^"']*)?/g,'js/game-hub.js?v='+version);
    if(html!==original)fs.writeFileSync(file,html);
  }
}
function build(root,games){
  let commits;
  try {commits=history(root);}
  catch(error){
    console.warn('Game release history unavailable. Using checked-in order.',error.code||error.status);
    write(root,[]);
    return;
  }
  const updates=releases(games,commits);
  write(root,updates);
  console.log('Game releases: '+commits.length+' commits since baseline. Promotions: '+JSON.stringify(updates));
}
module.exports={history,releases,write,build};
