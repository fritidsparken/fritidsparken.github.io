'use strict';
// node --test tests/rift-atv-physics.cjs — no WebGL, network or saved scores.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const html=read('games/rift-atv/index.html');

// RIFT bundles its track and vehicle code inline alongside the 3D renderer.
// Extract the original functions by name so line numbers and asset sizes can change.
function excerpt(start,end){
  const a=html.indexOf('\n'+start),b=html.indexOf('\n'+end,a+1);
  assert.ok(a>=0&&b>a,`Missing RIFT code between ${start} and ${end}`);
  return html.slice(a,b);
}
const game=vm.runInThisContext([
  '(() => {',
  excerpt('const TAU=','function ground('),
  excerpt('const STEP=','function makeQuad('),
  excerpt('function completeRound(','function cupTable('),
  excerpt('const timeLabel=','const rank='),
  'return {courses,createTrack,raceField,STEP,tapTrick,runStep,completeRound,timeLabel};',
  '})()'
].join('\n'),{filename:'rift-atv-physics.js'});
const catalogue={};
vm.runInNewContext(read('js/rekord-banor.js'),catalogue);
const boards=catalogue.FPRecordGames['rift-atv'].courses;
const modes={race:'Tävling',solo:'Tidsträning',cup:'Turnering'};

test('RIFT has a separate time and trick board for each track and mode',()=>{
  assert.equal(game.courses.length,6);
  assert.equal(boards.length,36);
  assert.equal(new Set(boards.map(b=>b.key)).size,36);
  assert.equal(new Set(boards.map(b=>b.group)).size,6);
});

for(const spec of game.courses){
  test(`RIFT ${spec.name} accepts real race, solo and cup finishes`,()=>{
    const track=game.createTrack(null,spec.id);
    for(const [mode,label] of Object.entries(modes)){
      const field=game.raceField(track,mode==='solo'),rider=field[0];
      const controls={gas:true,steer:0,brake:false,trick:true};
      for(let tick=0;tick<150/game.STEP&&!rider.finishTime;tick++){
        if(tick%15===0)game.tapTrick(rider);
        game.runStep(field,controls,track);
      }
      assert.ok(rider.finishTime>0&&rider.s>=track.length,`${mode} did not finish`);
      if(mode==='cup'){
        const round=game.completeRound(field,track);
        assert.equal(round.id,spec.id);
        assert.equal(round.times.length,4);
        assert.equal(round.times[0],rider.finishTime);
      }
      // Use the hundredths printed in the result panel, including minute rollover.
      const [,min,sec,cs]=/^(\d+):(\d{2}),(\d{2})$/.exec(game.timeLabel(rider.finishTime));
      const ms=Number(min)*60000+Number(sec)*1000+Number(cs)*10;
      assert.equal(ms,Math.floor(rider.finishTime*100)*10);
      assert.ok(rider.points>0);
      for(const [kind,value,unit,step] of [['time',ms,'ms',10],['trick',rider.points,'p',5]]){
        const key=`${track.id}-${mode}-${kind}`;
        const board=boards.find(b=>b.key===key);
        assert.ok(board,key);
        assert.equal(board.label,spec.name,key);
        assert.equal(board.group,label+' · '+(kind==='time'?'Tid':'Trickpoäng'),key);
        assert.equal(board.unit,unit,key);
        assert.equal(board.step,step,key);
        assert.equal(board.lower,kind==='time',key);
        assert.ok(Number.isSafeInteger(value)&&value>=board.min&&value<=board.max,`${key}: ${value}`);
        assert.equal(value%step,0,key);
        assert.equal((value-board.min)%step,0,key);
      }
    }
  });
}
