const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');

const source = path => readFileSync(join(__dirname, '..', path), 'utf8');
const startScript = new vm.Script(source('index.html').match(/<script id="fp-theme-start">([\s\S]*?)<\/script>/)[1]);
const parkScript = new vm.Script(source('js/site.js'), {filename:'js/site.js'});
const lessonScript = new vm.Script(source('ritskolan/index.html').match(/<script>([^<]*function ritTema\(\)[\s\S]*?)<\/script>/)[1]);
const christmasKey = 'fpChristmasThemeUnlocked-20261228';

function element() {
  const classes = new Set();
  return {
    classList:{
      contains: key => classes.has(key),
      toggle(key, on = !classes.has(key)) { on ? classes.add(key) : classes.delete(key); },
      remove: key => classes.delete(key)
    },
    value:'', dataset:{}, style:{setProperty(){}}, hidden:true,
    addEventListener(name,fn){ this[name] = fn; },
    setAttribute(name,value){ this[name] = value; }, focus(){}, select(){}
  };
}

// Run both real entry points with the same storage and Stockholm clock.
function load({local={}, session={}, date='2027-01-01T10:00:00Z', path='/'}={}, lesson=false) {
  const nodes = new Map();
  function get(selector) {
    if (!nodes.has(selector)) nodes.set(selector,element());
    return nodes.get(selector);
  }
  const document = {body:element(),documentElement:element(),querySelector:get,querySelectorAll:()=>[],addEventListener(){}};
  const page = {
    document, location:{pathname:path,search:''}, URLSearchParams, setTimeout(){},
    FPCategoryRoutes:{fromPath: p => ({key:p==='/spel/'?'Spel':'Alla'})},
    Audio:class {constructor(){this.paused=true;} pause(){} play(){return Promise.resolve();}},
    Date:class extends Date {constructor(){super(date);}},
    mandalas:[], activities:[], cats:[], christmasCrafts:[], halloweenCrafts:[],
    addEventListener(name,fn){ page[name]=fn; },
    get localStorage(){ if (!local) throw new Error('Storage disabled'); return local; },
    get sessionStorage(){
      if (!session) throw new Error('Storage disabled');
      return {...session, getItem:k=>session[k], setItem:(k,v)=>session[k]=v, removeItem:k=>delete session[k]};
    }
  };
  page.window=page;
  if(!lesson){
    startScript.runInNewContext(page);
    page.FPThemeStart.apply(page.FPThemeStart.initial);
  }
  (lesson?lessonScript:parkScript).runInNewContext(page);
  return {page, get, theme:()=>lesson?document.documentElement.dataset.tema:
    document.body.classList.contains('dark')?'dark':page.currentTheme()};
}

function expectBoth(options,expected) {
  assert.equal(load(options).theme(),expected);
  assert.equal(load({...options,path:'/spel/'}).theme(),expected);
  assert.equal(load(options,true).theme(),expected);
}

test('Lekfull is the unsaved default, even with a leftover dark setting',()=>{
  const local={fpDark:'1'};
  expectBoth({local},'standard-v2');
  assert.equal(local.fpSeasonTheme,undefined);
  const {get}=load();
  assert.match(get('#seasonMenu').innerHTML,/data-season-action="standard-v2" aria-pressed="true"/);
  assert.equal(get('#theme').hidden,true);
});

test('Valid choices survive reloads, lesson navigation and a return from page cache',()=>{
  const local={};
  const park=load({local}), lesson=load({local},true);
  for(const name of ['standard','neon','standard-v2']){
    park.page.applySeasonTheme(name);
    assert.equal(local.fpSeasonTheme,name);
    lesson.page.pageshow();
    assert.equal(lesson.theme(),name);
    expectBoth({local},name);
  }
  expectBoth({local:{fpSeasonTheme:'standard',fpDark:'1'}},'dark');
  expectBoth({local:{fpSeasonTheme:'neon',fpDark:'1'}},'neon');
  expectBoth({local:{fpSeasonTheme:'standard'},session:null},'standard');
});

test('An obsolete preference or expired unlock never exposes a locked theme',()=>{
  for(const name of ['obsolete','halloween','christmas']){
    expectBoth({local:{fpSeasonTheme:name,fpThemeCodeUnlocked:'1',fpThemeSelectionSaved:'1'}},'standard-v2');
  }
  expectBoth({local:{fpSeasonTheme:'christmas'},session:{[christmasKey]:'1'}},'christmas');
  expectBoth({local:{fpSeasonTheme:'halloween'},session:{fpHalloweenThemeUnlocked:'1'}},'halloween');
  const {page,get,theme}=load();
  page.applySeasonTheme('christmas');
  assert.equal(get('#themeCodeGate').hidden,false);
  assert.equal(theme(),'standard-v2');
});

test('Only visitors without an active choice receive automatic Halloween in Stockholm',()=>{
  const date='2027-09-30T22:30:00Z';
  expectBoth({date},'halloween');
  expectBoth({date,local:{fpSeasonTheme:'standard'}},'standard');
  expectBoth({date,local:{fpSeasonTheme:'neon'}},'neon');
  expectBoth({date,local:{fpSeasonTheme:'standard-v2'}},'standard-v2');
});

test('Denied reads or writes leave the picker usable in the current page',()=>{
  expectBoth({local:null,session:null},'standard-v2');
  for(const local of [null,new Proxy({},{set(){throw new Error('Quota exceeded');}})]){
    const {page,theme}=load({local,session:null});
    assert.equal(theme(),'standard-v2');
    page.applySeasonTheme('neon');
    assert.equal(theme(),'neon');
  }
});

test('The head chooses a single palette before any external scripts or banner markup',()=>{
  const shell=source('index.html');
  assert.ok(shell.indexOf('id="fp-theme-start"')<shell.indexOf('<script src='));
  assert.ok(shell.indexOf('FPThemeStart.apply(')<shell.indexOf('<header'));
  assert.ok(shell.indexOf('FPThemeStart.ready()')>shell.indexOf('js/park-themes.js'));
  assert.doesNotMatch(shell.match(/<header[\s\S]*?<\/header>/)[0],/🎃|Halloween-ljud/);
  for(const name of ['standard','standard-v2','neon','christmas','halloween']){
    const {page,theme}=load({local:{fpSeasonTheme:name},session:{[christmasKey]:'1',fpHalloweenThemeUnlocked:'1'}});
    assert.equal(page.document.documentElement.dataset.fpLoading,name);
    assert.equal(theme(),name);
    page.FPThemeStart.ready();
    assert.equal(page.document.documentElement.dataset.fpLoading,undefined);
  }
});

test('Going back reconciles a cached document before exposing it',()=>{
  const local={fpSeasonTheme:'neon',fpDark:'1'};
  const {page,theme}=load({local});
  page.FPThemeStart.ready();
  for(const [name,expected] of [['standard','dark'],['halloween','standard-v2'],['neon','neon']]){
    page.pagehide({persisted:true});
    assert.ok(page.document.documentElement.dataset.fpLoading);
    local.fpSeasonTheme=name;
    page.pageshow({persisted:true});
    assert.equal(theme(),expected);
    assert.equal(page.document.documentElement.dataset.fpLoading,undefined);
    assert.equal(local.fpSeasonTheme,name);
  }
  assert.equal(page.FPThemeStart.read('standard').dark,true);
  assert.equal(page.FPThemeStart.read('christmas').theme,'neon');
});
test('Versioned styles and scripts match the built files and survive repeated builds',()=>{
  const {versionShell}=require('../tools/category-pages/build.cjs');
  const root=join(__dirname,'..');
  const html=versionShell(root,source('index.html'));
  assert.equal(versionShell(root,html),html);
  for(const path of ['js/standard-home.js','js/park-themes.js','js/site.js','css/park-themes.css','css/standard-home.css','site.css']){
    const digest=require('node:crypto').createHash('sha256').update(source(path)).digest('hex').slice(0,16);
    assert.ok(html.includes('./'+path+'?v='+digest+'"'),path);
  }
});
