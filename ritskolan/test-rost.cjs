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
