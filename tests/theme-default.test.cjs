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
    showModal(){this.open=true},value:'', dataset:{}, style:{setProperty(){}}, hidden:true,
    addEventListener(name,fn){ this[name] = fn; },
    setAttribute(name,value){ this[name] = value; }, focus(){}, select(){}
  };
}

// Run both real entry points with the same storage and Stockholm clock.
function load({local={}, session={}, date='2027-01-01T10:00:00Z', path='/',search='', referrer='https://fritidsparken.se/', navigation='navigate'}={}, lesson=false) {
  const nodes = new Map();
  function get(selector) {
    if (!nodes.has(selector)) nodes.set(selector,element());
    return nodes.get(selector);
  }
  const document = {referrer,body:element(),documentElement:element(),querySelector:get,querySelectorAll:()=>[],addEventListener(){}};
  const nativeOpen=()=>{};
  const page = {
    open:nativeOpen,
    document, performance:{getEntriesByType:()=>[{type:navigation}]}, location:{origin:'https://fritidsparken.se',pathname:path,search}, URLSearchParams, setTimeout(){},
    FPCategoryRoutes:{fromPath: p => ({key:p==='/spel/'?'Spel':p==='/julpyssel/'?'Julpyssel':'Alla'})},
    Audio:class {constructor(){this.paused=true;} pause(){} play(){return Promise.resolve();}},
    Date:class extends Date {constructor(){super(date);}},
    mandalas:[], activities:[], cats:[], activityIcons:{image:()=>''}, christmasCrafts:[], halloweenCrafts:[],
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
  assert.equal(page.open,nativeOpen, 'Opening activity details must not replace window.open for print previews');
  return {page, get, theme:()=>lesson?document.documentElement.dataset.tema:
    document.body.classList.contains('dark')?'dark':page.currentTheme()};
}

function expectBoth(options,expected) {
  assert.equal(load(options).theme(),expected);
  assert.equal(load({...options,path:'/spel/'}).theme(),expected);
  assert.equal(load(options,true).theme(),expected);
}

test('Standard is the unsaved default, even with a leftover dark setting',()=>{
  const local={fpDark:'1'};
  expectBoth({local},'standard-v2');
  assert.equal(local.fpSeasonTheme,undefined);
  const {get}=load();
  assert.match(get('#seasonMenu').innerHTML,/data-season-action="standard-v2" aria-pressed="true"/);
  assert.equal(get('#theme').hidden,true);
});

test('Valid choices survive category links, lesson navigation and a return from page cache',()=>{
  const session={};
  const park=load({session}), lesson=load({session},true);
  for(const name of ['standard','neon','standard-v2']){
    park.page.applySeasonTheme(name);
    assert.equal(session.fpSeasonTheme,name);
    lesson.page.pageshow();
    assert.equal(lesson.theme(),name);
    expectBoth({session},name);
    assert.equal(park.page.document.documentElement.dataset.fpTheme,name);
  }
  expectBoth({local:{fpDark:'1'},session:{fpSeasonTheme:'standard'}},'dark');
  expectBoth({local:{fpDark:'1'},session:{fpSeasonTheme:'neon'}},'neon');
  expectBoth({local:{fpSeasonTheme:'standard'},session:null},'standard-v2');
});

test('An obsolete preference or expired unlock never exposes a locked theme',()=>{
  for(const name of ['obsolete','halloween','christmas']){
    expectBoth({session:{fpSeasonTheme:name,fpThemeCodeUnlocked:'1',fpThemeSelectionSaved:'1'}},'standard-v2');
  }
  expectBoth({session:{fpSeasonTheme:'christmas',[christmasKey]:'1'}},'christmas');
  expectBoth({session:{fpSeasonTheme:'halloween',fpHalloweenThemeUnlocked:'1'}},'halloween');
  const {page,get,theme}=load();
  page.applySeasonTheme('christmas');
  assert.equal(get('#themeCodeGate').hidden,false);
  assert.equal(theme(),'standard-v2');
});

test('Standard always starts a fresh visit, even in October and after an older saved choice',()=>{
  for(const date of ['2027-01-02T12:00:00Z','2027-09-30T22:30:00Z']){
    expectBoth({date},'standard-v2');
    for(const name of ['standard','neon','halloween','christmas']){
      expectBoth({date,local:{fpSeasonTheme:name,fpDark:'1'}},'standard-v2');
    }
  }
  expectBoth({date:'2027-10-10T12:00:00Z',session:{fpSeasonTheme:'halloween'}},'halloween');
});

test('Direct visits, external links and reloads reset the theme even in an existing tab',()=>{
  for(const entry of [{referrer:''},{referrer:'https://elsewhere.test/'},{navigation:'reload'}]){
    for(const [path,lesson] of [['/',false],['/spel/',false],['/ritskolan/',true]]){
      const session={fpSeasonTheme:'standard'};
      const {get,theme}=load({...entry,path,local:{fpDark:'1',fpSeasonTheme:'neon'},session},lesson);
      assert.equal(theme(),'standard-v2');
      assert.equal(session.fpSeasonTheme,undefined);
      if(!lesson){
        assert.equal(get('#seasonPicker')['aria-label'],'Välj tema · Standard');
        assert.match(get('#seasonMenu').innerHTML,/aria-pressed="true"[^]*?Standard<\/button>/);
        assert.doesNotMatch(get('#seasonMenu').innerHTML,/Lekfull|Svartvitt/);
      }
    }
  }
  for(const search of ['?season=standard','?season=lekfull','?season=standard-v2']){
    assert.equal(load({search,session:{fpSeasonTheme:'neon'}}).theme(),'standard-v2');
  }
  assert.equal(load({referrer:'',navigation:'back_forward',session:{fpSeasonTheme:'neon'}}).theme(),'neon');
});

test('Svartvit also covers images and dialogs, with a neutral browser bar',()=>{
  for(const search of ['?season=svartvit','?season=svartvitt']){
    const {page,get,theme}=load({search});
    assert.equal(theme(),'standard');
    assert.match(get('#seasonMenu').innerHTML,/Svartvit<\/button>/);
    assert.equal(get('#seasonPicker').title,'Välj tema · Svartvit');
    assert.equal(page.document.documentElement.dataset.fpTheme,'standard');
    assert.equal(get('meta[name="theme-color"]').content,'#111111');
    get('#theme').click({preventDefault(){}});
    assert.equal(theme(),'dark');
    assert.equal(page.document.documentElement.dataset.fpTheme,'standard');
    page.applySeasonTheme('standard-v2');
    assert.equal(page.document.documentElement.dataset.fpTheme,'standard-v2');
    assert.equal(get('meta[name="theme-color"]').content,'#44abff');
  }
  for(const file of ['index.html','ritskolan/index.html'])assert.match(source(file),/filter:grayscale\(1\)/);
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
    const {page,theme}=load({session:{fpSeasonTheme:name,[christmasKey]:'1',fpHalloweenThemeUnlocked:'1'}});
    assert.equal(page.document.documentElement.dataset.fpLoading,name);
    assert.equal(theme(),name);
    page.FPThemeStart.ready();
    assert.equal(page.document.documentElement.dataset.fpLoading,undefined);
  }
});

test('Going back reconciles a cached document before exposing it',()=>{
  const session={fpSeasonTheme:'neon'};
  const {page,theme}=load({session,local:{fpDark:'1'}});
  page.FPThemeStart.ready();
  for(const [name,expected] of [['standard','dark'],['halloween','standard-v2'],['neon','neon']]){
    page.pagehide({persisted:true});
    assert.ok(page.document.documentElement.dataset.fpLoading);
    session.fpSeasonTheme=name;
    page.pageshow({persisted:true});
    assert.equal(theme(),expected);
    assert.equal(page.document.documentElement.dataset.fpLoading,undefined);
    assert.equal(session.fpSeasonTheme,name);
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

test('Julpyssel checks the current theme for both ranking links and direct craft visits',()=>{
  const session={[christmasKey]:'1'};
  const {page,get}=load({session,path:'/julpyssel/',search:'?aktivitet=Kottegran'});
  const notice=get('#christmasNotice');
  const activate=(type='click')=>{
    let blocked=false;
    page.guardChristmasLink({type,button:type==='click'?0:1,
      target:{closest:q=>q==='a[href="/julpyssel/"]'},preventDefault(){blocked=true},stopImmediatePropagation(){}});
    return blocked;
  };
  const craft=['🎄','Julpyssel','Kottegran','En julgran','15 min'];
  page.christmasCrafts.push(craft);
  for(const type of ['click','auxclick']){
    notice.open=false;
    assert.equal(activate(type),true);
    assert.equal(notice.open,true);
  }
  assert.match(get('#catalog').innerHTML,/Jultemat öppnar 1 december/);
  notice.open=false;
  page.openParkActivity(craft);
  assert.equal(notice.open,true);
  assert.equal(get('#modalback').classList.contains('show'),false);
  notice.open=false;
  page.applySeasonTheme('christmas');
  assert.match(get('#catalog').innerHTML,/Kottegran/);
  assert.equal(activate(),false);
  assert.equal(notice.open,false);
  page.applySeasonTheme('standard-v2');
  assert.doesNotMatch(get('#catalog').innerHTML,/Kottegran/);
  assert.equal(activate(),true);
});

test('Static category pages do not expose Christmas craft links before theme selection',()=>{
  const {content}=require('../tools/category-pages/build.cjs');
  const fallback=content({key:'Julpyssel',path:'/julpyssel/'},{});
  assert.match(fallback.heading,/1 december/);
  assert.doesNotMatch(fallback.html,/aktivitet=/);
  assert.doesNotMatch(content({key:'Pyssel',path:'/pyssel/'},{activities:[]}).html,/julpyssel/);
});
