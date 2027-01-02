/*
 * Offline integration test. From the repository root run:
 *   node tests/magnolia-golf.test.cjs
 *
 * Drive the actual game.js buttons, keyboard controls, animation clock,
 * physics, course and pathfinder. Only rendering, audio output, storage
 * and the browser shell are stand-ins. No browser, GPU or network needed.
 */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {webcrypto}=require('node:crypto');
const {BroadcastChannel}=require('node:worker_threads');
const root=path.join(__dirname,'..');
const source=name=>fs.readFileSync(path.join(root,'games','magnolia-golf',name),'utf8');
const readScript=name=>new vm.Script(source(name),{filename:name});
const three=new vm.Script(fs.readFileSync(path.join(root,'js/vendor/three.min.js'),'utf8'),{filename:'three.min.js'});
const game=readScript('game.js');
const modules=['course.js','physics.js','route.js','flyover.js'].map(readScript);
const frameMs=60;
const saveKey='magnolia-round-1';
const noop=()=>{};

function browser(storage,paired=false){
  const elements=new Map(), listeners={}, groups={};
  let dynamic=[],raf=[],time=0,scene,loaded=0;
  let impact=null,poseTime=0;
  const stats={cups:0,hits:0,tracked:0,distance:0,frames:0};
  const get=id=>elements.get(id)||null;
  const html=source('index.html');
  function parse(markup,panel){
    if(panel){
      for(const id of dynamic) elements.delete(id);
      dynamic=[];
      groups['[data-hole]']=[];groups['[data-c]']=[];
    }
    for(const [tag] of markup.matchAll(/<[a-zA-Z][^>]*>/g)){
      const id=tag.match(/\bid=["']([^"']+)["']/)?.[1];
      if(!id&&!tag.includes('<button'))continue;
      const el={id,hidden:/\shidden\b/.test(tag),disabled:false,style:{setProperty:noop},
        dataset:{},value:'',textContent:'',addEventListener:noop,setAttribute:noop,setPointerCapture:noop,
        click(){assert.equal(typeof this.onclick,'function','missing click handler '+id);this.onclick()},
        set innerHTML(v){this.markup=v;if(id==='panel')parse(v,true)},
        get innerHTML(){return this.markup||''}
      };
      if(id){elements.set(id,el);if(panel)dynamic.push(id)}
      for(const [,name,value] of tag.matchAll(/data-(key|hole|c)=["']([^"']+)["']/g)){
        el.dataset[name]=value;(groups['[data-'+name+']']??=[]).push(el);
      }
    }
  }
  parse(html,false);
  const localStorage={
    getItem:k=>storage.get(k)??null,
    setItem:(k,v)=>storage.set(k,String(v)),
    removeItem:k=>storage.delete(k)
  };
  const doc={hidden:false,getElementById:get,querySelectorAll:s=>groups[s]||[],
    documentElement:{style:{setProperty:noop}},addEventListener:noop};
  const errors=[];
  const ctx=vm.createContext({
    console:{...console,warn:noop,error:e=>errors.push(e)},Math,JSON,localStorage,document:doc,
    innerWidth:1280,innerHeight:720,art:name=>name+'.webp',setTimeout:noop,clearTimeout:noop,
    addEventListener:(type,fn)=>listeners[type]=fn,
    requestAnimationFrame:fn=>raf.push(fn),
    makeRadar:()=>({draw:noop}),
    GolfSound:{start:noop,stop:noop,mute:noop,drive:noop,bounce:noop,splash:noop,
      swing(type,power){
        assert(impact&&!impact.swing,'unexpected or duplicate swing sound');
        assert.deepEqual([type,power],[impact.args.type,impact.args.power]);
        impact.swing=time;
      },
      hit(type,power,lie,error){
        assert(impact?.swing<time,'impact sound must follow a single swing');
        assert.equal(poseTime,.62,'impact sound out of sync with contact pose');
        assert.deepEqual({type,power,lie,error},impact.args,'impact audio does not match shot physics');
        stats.lastError=error;
        stats.hits++;impact=null;
      },
      cup:()=>stats.cups++}
  });
  ctx.window=ctx;
  if(paired){
    // No WebSocket in this context. Exercise the same pairing, encryption,
    // routing and acknowledgement paths using the local transport only.
    Object.assign(ctx,{crypto:webcrypto,BroadcastChannel,TextEncoder,TextDecoder,atob,btoa,setInterval,clearInterval});
    readScript('rooms.js').runInContext(ctx);
  }
  three.runInContext(ctx);
  for(const s of modules)s.runInContext(ctx);
  // Capture the actual launch parameters, including remote shots, before
  // the game translates them into a club sound and a surface sound.
  const {shoot,clubs}=ctx.GolfPhysics;
  ctx.GolfPhysics.shoot=(h,b,idx,angle,power,error)=>{
    assert(!impact,'next shot began before previous impact sound');
    const type=clubs[idx].type;
    impact={args:{type,power,lie:h.lie(b.x,b.d),error}};
    return shoot(h,b,idx,angle,power,error);
  };
  const T=ctx.THREE;
  ctx.loadGarden=()=>{
    let hole,prev;
    const ball=new T.Object3D(),guide=new T.Object3D();
    const camera=new T.PerspectiveCamera(42,16/9,.02,1100);
    scene={guide,ball,camera,shadow:new T.Object3D(),
      setHole(h){hole=h;loaded=h.number},
      ground:(x,d)=>hole.height(x,d),
      place(b){ball.position.set(b.x,hole.height(b.x,b.d)+.021,-b.d)},
      aim(x,d){guide.position.set(x,hole.height(x,d)+.18,-d)},
      pose(b,a,t,type,power){
        assert(t>=0&&t<=1&&power>=.002&&power<=1&&Number.isFinite(a));
        poseTime=t;
      },
      setDriving(){prev=null},
      drive(c){
        assert(ctx.canDrive(hole,c.x,c.d),'cart on blocked ground');
        if(prev) stats.distance+=Math.hypot(c.x-prev.x,c.d-prev.d);
        prev={x:c.x,d:c.d};
      },
      track(point){
        assert(!impact,'ball moved before impact audio');
        assert(Number.isFinite(point.x+point.y+point.d));
        ball.position.set(point.x,point.y,-point.d);
        stats.tracked++;
      },
      render(){
        stats.frames++;
        assert(camera.matrixWorld.elements.every(Number.isFinite),'invalid camera transform');
      }
    };
    return scene;
  };
  game.runInContext(ctx);
  const click=id=>{
    const el=get(id);
    assert(el,'button missing: '+id);
    assert(!el.disabled&&!el.hidden,'button unavailable: '+id);
    el.click();
  };
  const key=(code,down=true)=>listeners[down?'keydown':'keyup']({code,key:code,repeat:false,preventDefault:noop});
  const visible=id=>!!get(id)&&!get(id).hidden;
  const saved=()=>JSON.parse(storage.get(saveKey)||'null');
  const step=(steps=1)=>{
    while(steps--){
      const current=raf;raf=[];time+=frameMs;
      for(const fn of current)fn(time);
      if(errors.length)throw errors[0];
    }
  };
  async function loadedHole(number){
    for(let i=0;i<15;i++){
      await Promise.resolve();
      if(errors.length)throw errors[0];
      if(loaded===number&&(visible('hud')||visible('overflight'))&&!visible('loading'))return;
      step();
    }
    throw Error('loading failed at hole '+number+' '+get('panel').innerHTML);
  }
  function shot({miss=false,keyboard=false,early=false}={}){
    assert(visible('swingbar')&&!visible('overlay'),'not ready to hit');
    const before=stats.hits;
    if(miss){
      // Aim almost perpendicular to the fairway, deliberately out of bounds.
      get('world').onpointerdown({clientX:0,pointerId:1});
      get('world').onpointermove({clientX:485});
      get('world').onpointerup();
    }
    const fire=()=>keyboard?key('Space'):click('hit');
    fire();
    assert(visible('timing')&&get('power').disabled&&!visible('fly'));
    step(early?4:8);
    if(!early)assert(Math.abs(parseFloat(get('needle').style.left)-50)<5,'missed the perfect timing window');
    fire();
    assert(!visible('timing')&&!get('power').disabled&&!visible('swingbar'));
    let fast=false;
    for(let i=0;i<500;i++){
      step();
      if(!fast&&visible('readout')){key('Space');fast=true}
      if(visible('wheel')||visible('swingbar')||visible('overlay')){
        assert.equal(stats.hits,before+1);
        assert(early?stats.lastError<0:stats.lastError===0,'wrong timing error passed to audio');
        assert(fast,'shot never entered flight');
        return;
      }
    }
    throw Error('shot got stuck at '+get('hole').innerHTML);
  }
  function drive(){
    assert(visible('wheel'));
    const before=stats.distance;
    key('KeyW');
    for(let i=0;i<520&&visible('wheel');i++)step();
    key('KeyW',false);
    assert(stats.distance-before>15,'cart did not move');
    assert(!visible('wheel'),'cart failed to arrive');
  }
  const view=()=>[...scene.camera.matrixWorld.elements,scene.camera.fov];
  const position=()=>scene.camera.position;
  const setup=()=>[get('club').innerHTML,get('power').value,...scene.guide.position.toArray()];
  return {ctx,get,click,key,visible,saved,step,loadedHole,shot,drive,stats,view,position,setup,close:()=>listeners.pagehide()};
}

function checkFlyControls(ui){
  // Change club, aim and power so rebuilding the recommended shot would be observable.
  ui.click('next');
  ui.key('ArrowRight');ui.key('ArrowDown');ui.step(4);
  ui.key('ArrowRight',false);ui.key('ArrowDown',false);
  const saved=ui.saved(),setup=ui.setup(),tee=ui.view();
  const ready=()=>{
    ui.step();
    assert(!ui.visible('overflight')&&ui.visible('hud')&&ui.visible('swingbar')&&!ui.visible('timing'));
    assert.deepEqual(ui.saved(),saved);
    assert.deepEqual(ui.setup(),setup,'preview changed shot settings');
    assert.deepEqual(ui.view(),tee,'preview did not restore the tee camera');
    assert.equal(ui.stats.hits,0);
  };
  ui.click('fly');ui.step(40);
  assert(ui.visible('overflight')&&!(ui.visible('hud')&&ui.visible('swingbar')));
  assert.deepEqual(ui.saved(),saved);
  assert.notDeepEqual(ui.view(),tee);
  ui.click('pauseFly');
  const paused=ui.view();
  ui.step(40);
  assert.deepEqual(ui.view(),paused,'camera moved while paused');
  ui.click('pauseFly');ui.step(16);
  assert.notDeepEqual(ui.view(),paused,'camera did not resume');
  ui.click('skipFly');ready();
  ui.key('KeyF');ui.step();
  assert(ui.visible('overflight'));
  ui.key('KeyP');
  const frame=ui.view();
  ui.step(8);assert.deepEqual(ui.view(),frame);
  ui.key('KeyP');ui.step(8);assert.notDeepEqual(ui.view(),frame);
  ui.key('Space');ready();
  ui.click('reset');
}

function finishFlyover(ui,hole){
  assert(ui.visible('overflight'),'missing flyover on hole '+hole.number);
  let distance=0;
  for(let ms=0;ms<18000&&ui.visible('overflight');ms+=frameMs){
    ui.step();
    const {x,y,z}=ui.position();
    assert(y>hole.height(x,-z),'camera entered the ground on hole '+hole.number);
    distance=Math.max(distance,-z); // Course distance increases along -Z.
  }
  assert(distance>hole.length-20,'flyover did not reach the green');
  assert(!ui.visible('overflight')&&ui.visible('hud')&&ui.visible('swingbar'),'flyover failed to finish within 18 s');
}

async function practice(){
  const ui=browser(new Map());
  ui.click('featured');ui.click('previewFly');
  await ui.loadedHole(12);
  finishFlyover(ui,ui.ctx.holes[11]);
  assert(ui.get('turn').textContent.includes('Träning'));
  assert.equal(ui.stats.hits,0);
  ui.shot({early:true});
  assert.equal(ui.saved(),null,'practice wrote a saved round');
  console.log('PASS practice preview and shot');
}

async function recoveryShots(){
  // The recommended shots in a clean round can miss both types of terrain.
  const seed=browser(new Map());
  seed.click('start');await seed.loadedHole(1);
  const hole=seed.ctx.holes[0],{x,d}=hole.bunkers[0];
  for(const [lie,ball] of [['sand',{x,d}],['rough',{x:hole.center(d)-38,d}]]){
    assert.equal(hole.lie(ball.x,ball.d),lie);
    const state=seed.saved();
    Object.assign(state.players[0],{ball,n:1});
    const ui=browser(new Map([[saveKey,JSON.stringify(state)]]));
    ui.click('resume');await ui.loadedHole(1);
    assert(!ui.visible('fly'),'preview available after tee shot');
    ui.key('KeyF');assert(!ui.visible('overflight'));
    ui.shot();
  }
  console.log('PASS impact arguments from sand and rough');
}

function verifyScorecard(ui,players){
  ui.click('view');
  const table=ui.get('panel').innerHTML;
  const rows=Array.from(table.matchAll(/<tr class="[^"]*">(.+?)<\/tr>/g),
    row=>Array.from(row[1].matchAll(/<td>(.*?)<\/td>/g),cell=>cell[1]));
  assert.equal(rows.length,19);
  const totals=Array(players).fill(0);
  ui.ctx.holes.forEach((h,i)=>{
    const row=rows[i];
    assert.deepEqual(row.slice(0,3),[(i+1)+' · '+h.name,String(h.length),String(h.par)]);
    assert.equal(row.length,players+3);
    for(let j=0;j<players;j++){
      const n=Number(row[3+j]);
      assert(Number.isInteger(n)&&n>=1&&n<12,'hole unfinished or reached stroke limit');
      totals[j]+=n;
    }
  });
  const expected=totals.map(n=>n+' ('+(n===72?'E':(n>72?'+':'')+(n-72))+')');
  assert.deepEqual(rows[18],['Totalt',String(ui.ctx.holes.reduce((a,h)=>a+h.length,0)),'72',...expected]);
  ui.click('back');
  const outcome=players===1?'Rundan klar':totals[0]===totals[1]?'Oavgjort':'Spelare '+(totals[0]<totals[1]?1:2)+' vann!';
  assert(ui.get('panel').innerHTML.includes(outcome),'wrong winner');
  return totals;
}

async function round(players){
  const storage=new Map();
  let ui=browser(storage);
  const sessions=[ui.stats];
  assert(!ui.visible('resume'));
  if(players===1)ui.click('start');
  else {ui.click('multi');ui.click('local')}
  let shots=0,drives=0,skips=0,transfers=0,penalties=0;
  async function reload(){
    const state=ui.saved();
    ui.click('pause');ui.click('quit');
    assert(ui.visible('home')&&ui.visible('resume'));
    ui=browser(storage);sessions.push(ui.stats);
    assert(ui.visible('resume'));
    ui.click('resume');await ui.loadedHole(state.i+1);
    assert.deepEqual(ui.saved(),state,'resuming changed a saved round');
  }
  for(let i=0;i<18;i++){
    await ui.loadedHole(i+1);
    let st=ui.saved();
    assert.equal(st.i,i);
    assert.equal(st.phase,'ready');
    assert.equal(st.turn,i%players);
    assert.equal(st.players.length,players);
    assert(st.players.every(p=>!p.done&&p.n===0&&p.ball.d===0&&p.ball.x===0));
    assert(ui.visible('fly')&&!ui.visible('overflight')&&ui.visible('swingbar'),'flyover must be optional');
    if(players===1){
      if(i===0)checkFlyControls(ui);
      ui.click('fly');finishFlyover(ui,ui.ctx.holes[i]);
      assert.deepEqual(ui.saved(),st,'preview changed round state');
      assert.equal(sessions.reduce((sum,s)=>sum+s.hits,0),shots);
    }
    let count=0;
    while(!ui.visible('overlay')){
      assert(++count<=12*players,'hole did not end');
      st=ui.saved();
      assert.equal(st.phase,'ready');
      assert(!st.players[st.turn].done);
      if(players>1)assert(ui.get('turn').textContent.includes('Spelare '+(st.turn+1)));
      const miss=players===2&&i===0&&count===2;
      if(miss)penalties++;
      ui.shot({miss,keyboard:shots++%3===0});
      if(ui.visible('wheel')){
        const driving=ui.saved();
        assert.equal(driving.phase,'drive');
        assert.equal(driving.turn,st.turn);
        assert.deepEqual(driving.origin,st.players[st.turn].ball);
        if(i===0&&count===1){await reload();ui.drive();drives++}
        else {ui.click('skip');skips++}
      }
      if(ui.visible('overlay')){
        assert(ui.get('view'),'expected hole summary');
        break;
      }
      const result=ui.saved();
      assert.equal(result.phase,'ready');
      const struck=result.players[st.turn];
      assert.equal(struck.n,st.players[st.turn].n+(miss?2:1));
      if(miss)assert.deepEqual(struck.ball,st.players[st.turn].ball);
      if(players===2){
        const other=1-st.turn;
        assert.deepEqual(result.players[other],st.players[other]);
        assert.equal(result.turn,result.players[other].done?st.turn:other);
      }
    }
    if(i===17)break;
    const done=ui.saved();
    assert.equal(done.phase,'summary');
    assert(done.players.every(p=>p.done&&p.n===p.scores[i]));
    ui.click('continue');
    assert.equal(ui.saved().phase,'transfer');
    assert(ui.visible('wheel')&&ui.get('nav').innerHTML.includes('Nästa tee'));
    if(i===1){await reload();ui.drive();drives++}
    else {ui.click('skip');skips++}
    transfers++;
  }
  assert.equal(transfers,17);
  assert.equal(ui.saved(),null,'completed round should clear save');
  assert(!ui.get('continue'),'extra hole after 18');
  const totals=verifyScorecard(ui,players);
  assert.equal(totals.reduce((a,b)=>a+b),shots+penalties);
  assert.equal(sessions.reduce((sum,s)=>sum+s.cups,0),18*players);
  assert.equal(sessions.reduce((sum,s)=>sum+s.hits,0),shots);
  ui.click('return');assert(ui.visible('home')&&!ui.visible('resume'));
  console.log('PASS',players===1?'solo':'local multiplayer',{holes:18,totals,shots,penalties,drives,skips,transfers,reloads:sessions.length-1});
}

async function pairedRound(){
  const host=browser(new Map(),true),guest=browser(new Map(),true);
  const pair=[host,guest];
  const yieldIO=()=>new Promise(resolve=>setImmediate(resolve));
  async function until(predicate,description){
    const deadline=Date.now()+7000;
    while(!predicate()){
      if(Date.now()>deadline)throw Error('paired round stalled: '+description);
      for(const ui of pair) ui.step();
      await yieldIO();
    }
  }
  const active=()=>pair.find(ui=>ui.visible('swingbar'));
  const driver=()=>pair.find(ui=>ui.visible('wheel'));
  const summary=()=>pair.every(ui=>ui.visible('overlay')&&ui.get('view'));
  const synced=()=>pair.every(ui=>ui.visible('hud')&&!ui.visible('loading')&&
    !ui.visible('readout')&&!ui.visible('timing')&&!ui.visible('overlay'));
  let shots=0,drives=0;
  try{
    host.click('multi');host.click('host');
    const code=host.get('panel').innerHTML.match(/roomcode">([A-Z2-9]{6})</)?.[1];
    assert(code,'missing room code');
    guest.click('multi');guest.get('code').value=code;guest.click('join');
    for(let i=0;i<18;i++){
      const name=host.ctx.holes[i].name;
      await until(()=>synced()&&pair.every(ui=>ui.get('hole').innerHTML.includes(name))&&active(),'opening '+name);
      assert.equal(active()===host,i%2===0,'wrong starting player in room');
      if(i===0){
        guest.click('fly');guest.step(20);guest.click('pauseFly');
        assert(guest.visible('overflight')&&!guest.visible('swingbar'));
        assert(!host.visible('overflight')&&host.visible('swingbar'));
      }
      let count=0;
      while(!summary()){
        assert(++count<=24,'two clients failed to finish '+name);
        const ui=active();
        assert.equal(pair.filter(client=>client.visible('swingbar')).length,1);
        assert(ui.get('turn').textContent.includes('Din tur'));
        ui.click('hit');ui.step(8);ui.click('hit');
        shots++;
        await until(()=>pair.every(client=>client.stats.hits===shots),'both peers hitting');
        assert(!guest.visible('overflight'),'incoming shot failed to interrupt the preview');
        for(const client of pair) if(client.visible('readout'))client.key('Space');
        await until(()=>summary()||synced()&&(driver()||active()),'shot landing on '+name);
        if(driver()){
          assert(driver()===ui,'driver changed before reaching the ball');
          driver().click('skip');drives++;
          await until(()=>synced()&&active(),'next player on '+name);
        }
      }
      if(i<17){
        assert(!guest.get('continue'),'guest should wait for the host');
        host.click('continue');
        await until(()=>synced()&&driver()===host&&guest.visible('nav'),'transfer from '+name);
        host.click('skip');
      }
    }
    const totals=verifyScorecard(host,2);
    assert.deepEqual(verifyScorecard(guest,2),totals);
    assert.equal(totals[0]+totals[1],shots);
    for(const ui of pair){
      assert.equal(ui.stats.cups,36);
      assert.equal(ui.saved(),null,'paired rounds must not overwrite local games');
    }
    console.log('PASS paired offline BroadcastChannel',{holes:18,totals,shots,drives});
  }finally{for(const ui of pair)ui.close()}
}

(async()=>{
  await practice();
  await recoveryShots();
  await round(1);
  await round(2);
  await pairedRound();
})().catch(err=>{console.error(err);process.exitCode=1});
