// Kör med node ritskolan/test-rost.cjs från projektet. Inga paket krävs.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8');
const env={URL,document:{currentScript:{src:'https://test.invalid/ritskolan/rost.js'},
  createElement:()=>({getContext:()=>({})})}};
env.window=env;
vm.createContext(env);
for(const file of ['motiv','../js/drawing-new-100','linjer','linjer-a','linjer-b','linjer-c','linjer-d','linjer-e','lektioner','kurs','rost-sv','rost']){
  vm.runInContext(read(file+'.js'),env,{filename:file+'.js'});
}
const {RitKurs,RitLektioner,RitRost}=env;
const lessons=[...RitKurs,...RitLektioner.library.flat()];
const seen=new Set(),pending=new Set(),used=new Set();
let total=0,silent=0;
for(const item of JSON.parse(read('rost-kvar.json'))){
  assert(!RitRost.choose(item.text));
  for(const u of item.uses)pending.add(JSON.stringify([u.lesson,u.step,item.text]));
}
for(const l of lessons){
  const key=l.id+'-'+(l.track||'kurs');
  let combos=[[]];
  for(const s of l.steps)combos=combos.flatMap(a=>(s.choices||[0]).map((_,i)=>[...a,i]));
  for(const a of combos)l.steps.forEach((s,i)=>{
    const text=typeof s.text==='function'?s.text(a):s.text;
    const id=JSON.stringify([key,i+1,text]),clip=RitRost.choose(text);
    total++;
    if(!clip)silent++;
    if(seen.has(id))return;
    seen.add(id);
    if(clip)used.add(text);
    else assert(pending.delete(id),'Oväntat tyst steg '+id);
  });
}
assert.equal(pending.size,0);
assert.equal(used.size,RitRost.entries.size);
assert.equal(RitRost.choose('saknas'),null);
assert(!/speechSynthesis|SpeechSynthesisUtterance/.test(read('ritskolan.js')+read('rost.js')));
const ends=new Map();
for(const {file,offset,duration} of RitRost.entries.values()){
  const name=path.basename(file);
  assert(fs.statSync(path.join(__dirname,'rost',name)).size>1000);
  assert(offset>=(ends.get(name)||0)&&duration>0,name);
  ends.set(name,offset+duration);
}
console.log({lessons:lessons.length,steps:lessons.reduce((n,l)=>n+l.steps.length,0),variants:seen.size,total,silent,recordings:used.size});

// Verifiera uppspelning, paus och sena svar med en styrbar ljudklocka.
async function playbackTest(){
  const starts=[],stops=[];
  const clock={currentTime:0,state:'running',resume:async()=>{},
    createBufferSource:()=>({
      connect(){},disconnect(){},start(...args){starts.push(args)},stop(t){stops.push(t)}
    }),
    createGain:()=>({connect(){},disconnect(){},gain:{cancelScheduledValues(){},setTargetAtTime(){},
      setValueAtTime(){},linearRampToValueAtTime(){}}}),
    decodeAudioData:async data=>({duration:data,length:data*24000,numberOfChannels:1})
  };
  let release;
  Object.assign(env,{AbortController,setTimeout,clearTimeout,AudioContext:function(){return clock},
    fetch:async file=>{
      if(file==='missing')return {ok:false};
      if(file==='slow')await new Promise(r=>{release=r});
      return {ok:true,arrayBuffer:async()=>file==='short'?1:50};
    }});
  const clip={file:'demo',offset:17,duration:4};
  assert.equal(await RitRost.play(clip),4);
  clock.currentTime=1.5;
  const from=RitRost.position();
  assert.equal(from,1.5);
  RitRost.stop();
  assert.equal(RitRost.position(),null);
  clock.currentTime=6;
  await RitRost.play(clip,from);
  assert.deepEqual(starts.at(-1),[6,18.5,2.5]);
  clock.currentTime=7;
  assert.equal(RitRost.position(),2.5);
  const old=RitRost.play({...clip,file:'slow'});
  assert.equal(RitRost.position(),0);
  await RitRost.play(clip);
  release();
  await old;
  assert.equal(starts.length,3);
  assert.deepEqual(starts.at(-1),[7,17,4]);
  await assert.rejects(RitRost.play({...clip,file:'missing'}),/unavailable/);
  await assert.rejects(RitRost.play({...clip,file:'short'}),/Incomplete/);
  assert.equal(starts.length,3);
  assert.equal(stops.length,3);
  console.log('OK: paus, fortsättning, stegbyte, saknad och ofullständig fil');
}
playbackTest().catch(error=>{console.error(error);process.exitCode=1});
