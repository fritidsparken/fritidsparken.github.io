'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const {releases,history,write}=require('../tools/game-releases.cjs');
const games=[
  {id:'ski',title:'Skidor'}, {id:'kart',statsId:'kart-racing',title:'Kart Racing'},
  {id:'ski2',directory:'winter',title:'Vinter'}, {id:'bike',statsId:'stuntcykel'}
];
const event=(message,...paths)=>({message,files:paths.map(p=>'M\t'+p)});
function temp(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'fp-releases-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  return root;
}

test('replays graphics and launches, latest per game first, including aliases and embedded games',()=>{
  const results=releases(games,[
    event('uppdatera','games/kart-racing/art/driver.glb'),
    event('Ny grafik i Stuntcykel','js/stunt-bike.js'),
    {message:'Nytt spel',files:['A\tgames/winter/scene.js','A\tgames/winter/index.html','A\tgames/winter/a.png']},
    event('Skidor – ny belysning','games/ski/index.html'),
    event('bytt bana','games/kart-racing/render.js')
  ]);
  assert.deepEqual(results,[{id:'kart',graphics:true},{id:'bike',graphics:true},
    {id:'ski2',graphics:false},{id:'ski',graphics:true}]);
});

test('audio, controls, icons, stats, tests and deleted games cannot promote unrelated cards',()=>{
  assert.deepEqual(releases(games,[
    event('Byt spelikon','games/ski/icon-v2.webp','games/ski/index.html','js/game-hub.js'),
    event('Ny volymknapp','games/ski/audio.js','games/ski/game.js','games/ski/style.css'),
    event('Statistics','games/kart-racing/index.html','games/winter/index.html','js/activity-ranking.js'),
    event('Testa grafik','games/ski/test/demo.png','games/ski/tests/shaders.js','games/unknown/model.glb'),
    event('Kontroller','js/stunt-bike.js','games/kart-racing/controls.js')
  ]),[]);
  assert.deepEqual(releases(games,[event('Kart Racing – nya kartar och ljussättning',
    'games/kart-racing/main.js','games/winter/index.html')]),[{id:'kart',graphics:true}]);
});

test('explicit release, graphics and skip trailers handle unusual file layouts',()=>{
  assert.deepEqual(releases(games,[
    event('Manuell kontroll\n\nGame-Skip: kart-racing','games/kart-racing/scene.js'),
    event('Ny version\n\nGame-Graphics: winter\nGame-Release: ski\nGame-Graphics: removed','other.js')
  ]),[{id:'ski',graphics:false},{id:'ski2',graphics:true}]);
});

test('game badges change without reordering the catalog or breaking launch routes',t=>{
  const root=temp(t);
  fs.mkdirSync(path.join(root,'js'));
  for(const name of ['js/game-hub.js','index.html'])fs.copyFileSync(path.join(__dirname,'..',name),path.join(root,name));
  const read=file=>fs.readFileSync(path.join(root,file),'utf8');
  function load(){
    const window={};
    vm.runInNewContext(read('js/game-hub.js'),{window,document:{querySelector:()=>null}});
    return window.FPGameHub;
  }
  const before=load().games;
  // The original catalog, newest first. Further releases may precede it.
  const original=[
    'empire-swing','pingis','monster-truck-legends','construction-legends','rift-atv','cat-escape',
    'fjallglod','nova','billiards','formula-legends','sky-swing','basket-legends-3d',
    'bingo','hemlyckan','skogsdrift','min-matbutik','hogtryckstvatten','prince-of-persia',
    'rymdaventyret','blockvarlden','skatepark','downhill','kart','minigolf',
    'penalty','bowling','construction','waterpark','frog','clinic',
    'bike','plane','four'
  ];
  assert.deepEqual(Array.from(before.slice(-original.length),g=>g.id),original);
  const last=before.at(-1),first=before[0];
  const updates=[{id:last.id,graphics:true},{id:first.id,graphics:false}];
  const old=read('index.html');
  fs.copyFileSync(path.join(__dirname,'../js/category-routes.js'),path.join(root,'js/category-routes.js'));
  fs.mkdirSync(path.join(root,'spel'));
  fs.writeFileSync(path.join(root,'spel/index.html'),old);
  write(root,updates);
  const html=read('index.html');
  assert.notEqual(html,old);
  assert.equal(read('spel/index.html'),html);
  const hub=load();
  assert.equal(hub.games.at(-1).graphicsUpdate,true);
  assert.equal(hub.games[0].graphicsUpdate,false);
  assert.equal(hub.releaseLabel(hub.games.at(-1)),'Ny grafik');
  assert.equal(hub.releaseLabel(hub.games[0]),'Nytt');
  assert.match(hub.releaseBadge(hub.games.at(-1)),/data-release="graphics">Ny grafik<\/span>/);
  assert.match(hub.releaseBadge(hub.games[0]),/data-release="new">Nytt<\/span>/);
  assert.equal(hub.releaseBadge({id:'older-game'}),'');
  assert.equal(hub.releaseLabel(before.find(g=>g.id==='pingis')),'Ny grafik');
  assert.equal(hub.releaseLabel(before.find(g=>g.id==='sky-swing')),'Ny grafik');
  assert.match(hub.gallery(),/data-release="graphics">Ny grafik<\/span>/);
  assert.match(hub.gallery(),/data-release="new">Nytt<\/span>/);
  const key=g=>[g.id,g.url,g.module,g.statsId];
  assert.deepEqual(Array.from(hub.games,key),Array.from(before,key));
  const rendered=Array.from(hub.gallery().matchAll(/<article class="game-card [^"]+"[^>]*><button [^>]*data-game-launch="([^"]+)"/g),m=>m[1]);
  assert.deepEqual(rendered,Array.from(before,g=>g.id));
  write(root,updates);
  assert.equal(read('index.html'),html);
});

test('uses main integration order including graphics from a merged branch',t=>{
  const cwd=temp(t);
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
  git('init','-b','main');
  git('config','user.name','Local test');
  git('config','user.email','test@example.invalid');
  function add(file,message){
    const target=path.join(cwd,file);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.writeFileSync(target,message);
    git('add',file);
    git('commit','-m',message);
  }
  add('index.html','Base');
  const base=git('rev-parse','HEAD');
  git('checkout','-qb','art');
  add('games/ski/scene.js','Lighting');
  git('checkout','-q','main');
  add('games/winter/index.html','New release');
  git('merge','--no-ff','-m','Merge winter art','art');
  add('games/winter/audio.js','Adjust volume');
  assert.deepEqual(releases(games,history(cwd,base)),[{id:'ski',graphics:true},{id:'ski2',graphics:false}]);
});
