'use strict';
// Run with node --test tests/empire-swing-replay.cjs. No network or WebGL.
const test=require('node:test');
const assert=require('node:assert/strict');
const Swing=require('../games/empire-swing/physics.js');
const {JumpFlight}=Swing;
const score=s=>Math.round(new JumpFlight(s).total*10);
function verify(s){
  const proof=s.proof();
  assert.equal(typeof proof,'string');
  assert.equal(Swing.replayDecimetres(proof),score(s));
}

test('replay measures the horizontal flight, including an immediate jump',()=>{
  const s=new Swing(true);
  for(let i=0;i<2000;i++)s.step(1/60,0);
  assert.equal(s.proof(),'');
  verify(s);
  for(let i=0;i<1800;i++)s.step(1/60,s.w>=0?1:-1);
  const proof=s.proof();
  assert.equal(proof.length,7200);
  const jump=new JumpFlight(s);
  jump.sample(jump.duration+.7);
  assert.equal(Swing.replayDecimetres(proof),Math.round(jump.distance*10));
  assert.notEqual(Swing.replayDecimetres(proof),Math.round(s.top*10));
  jump.sample(0);
  jump.sample(jump.duration);
  assert.equal(s.proof(),proof);
  Object.assign(s,new Swing(true));
  assert.equal(s.proof(),'');
  verify(s);
});

test('recording preserves physics for regular frame rates and coarse mobile clocks',()=>{
  for(const dt of [1/30,1/60,1/90,1/120,1/144,1/180,1/240,.0167,.02345]){
    const s=new Swing(true),reference=new Swing();
    for(let i=0;i<1900;i++){
      const direction=s.w>=0?1:-1;
      s.step(dt,direction);
      reference.step(dt,direction);
    }
    assert.equal(s.a,reference.a);
    assert.equal(s.w,reference.w);
    verify(s);
  }
});

test('short taps, interrupted taps, held controls, tab changes and irregular frames',()=>{
  let seed=41;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<40;i++){
    const s=new Swing(true);
    let direction=0;
    for(let j=0;j<800;j++){
      const action=rand();
      if(action<.1){s.tap(rand()<.5?1:-1);direction=0}
      else if(action<.2){s.stroke=0;direction=rand()<.5?1:-1}
      else if(action<.25){s.stroke=0;direction=0}
      else if(action<.3)direction=0;
      const dt=j===250?2:j%41===0?.00001:.002+.035*rand();
      s.step(dt,direction);
      if(j%187===0)verify(s);
    }
    verify(s);
  }
});

test('verification bounds memory and physics work, rejecting invalid input',()=>{
  const word=n=>btoa(String.fromCharCode(n>>>16,(n>>>8)&255,n&255));
  const twoSeconds=word(1800000*8+1);
  for(const bad of [false,null,{},[],123,' ','a','%%%%','YQ==','ABCD\n   ',word(0),
    word(5),word(8+5),word(8+6),word(8+7),word(1800001*8+1),
    twoSeconds.repeat(301),word(9).repeat(100001)]){
    assert.equal(Swing.replayDecimetres(bad),null);
  }
  const s=new Swing(true);
  for(let i=0;i<300;i++)s.step(2,1);
  verify(s);
  s.step(.016,1);
  assert.equal(s.proof(),null);
  assert.ok(Number.isFinite(score(s)));
});
