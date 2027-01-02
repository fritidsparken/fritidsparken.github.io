'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {stripTypeScriptTypes}=require('node:module');
const source=file=>fs.readFileSync(path.resolve(__dirname,'../supabase/functions',file),'utf8');

const helper=stripTypeScriptTypes(source('_shared/score-name.ts').replace(/^export /gm,''));
const {scoreName,validateScoreName}=vm.runInNewContext(helper+'\n({scoreName,validateScoreName})');
const family='👨🏽‍🤝‍👨🏾';
// Reserved .invalid domains and synthetic, non-working numbers only.
const contacts=[
  'a@b.invalid','a+b@x.invalid','a @ b . invalid','@x.invalid','猫@例.invalid',
  'a＠b。invalid','a@b\u200b.invalid','a(at)b(dot)invalid','a[at]b[dot]x','a at b dot invalid',
  '0000000','000 000 0000','+46 (0)00 000 00 00','+1 202 555 0100',
  '000-000-0000','000.000.0000','000/000/0000','☎️000 000 000',
  'Räv0000000000','000\u00a0000\u20110000','０００００００','٠٠٠ ٠٠٠ ٠٠٠',
  '0\u200b00 0000','0️⃣0️⃣0️⃣0️⃣0️⃣0️⃣0️⃣',
  'very.long.address@fiction.invalid'
];
test('score labels retain visible text and count joined emoji as one character',()=>{
  for(const name of ['✌️','9','🚀 🏁','🥇  🐈‍⬛','李 小龍','🌙 نور','A&B <3','🍎!@#$%&*()','🏳️‍🌈',family.repeat(20),'Svala123456','2027','R2-D2','A @ B','At Home','Dot Star','Núria','O’Connor','Åsa-Li','अर्जुन','한글 별','مريم','星。空','Rymdräven 🚀'])
    assert.equal(scoreName(' '+name+' '),name);
  assert.equal(scoreName(' A\u030A  B '),'Å  B');
});
test('score labels reject empty, invalid and oversized names and keep moderation',()=>{
  for(const name of [null,undefined,123,{},'\u2800','  ','\u200d\ufe0f','\u0301','a\nb','x\u2066b','\ud800',family.repeat(21),'x'+'\u0301'.repeat(300),'A D M I N','moderator!','f r i t i d s p a r k e n','f u c k','bajs','skit7'])
    assert.equal(scoreName(name),null);
});

test('contact details are rejected without changing allowed display names',()=>{
  for(const name of contacts){
    assert.equal(scoreName(name),null,JSON.stringify(name));
    const result=validateScoreName(name);
    assert.equal(result.name,null,JSON.stringify(name));
    assert.equal(result.reason,'contact',JSON.stringify(name));
  }
  assert.equal(validateScoreName('A D M I N').reason,'invalid');
  assert.equal(validateScoreName('Rymdräven 🚀').reason,null);
});

// Node 22.13+ can execute both TypeScript handlers against local RPC doubles.
for(const slug of ['game-records','swing-scores']){
  test(slug+' forwards normalized text and never writes an invalid name',async()=>{
    const calls=[];
    let handler;
    const deno={serve:fn=>handler=fn,env:{get:k=>({
      SUPABASE_PUBLISHABLE_KEYS:'{"default":"test"}', SUPABASE_SECRET_KEYS:'{"default":"test"}', SUPABASE_URL:'https://test.invalid'
    })[k]}};
    const js=stripTypeScriptTypes(source(slug+'/index.ts').replace(/^import .*$/gm,''));
    vm.runInNewContext(js,{
      Deno:deno, Response, URL, TextEncoder, AbortSignal, crypto:require('node:crypto').webcrypto,
      FPRecordGames:{demo:{courses:[{key:'test',min:1,max:10,step:1}]}},
      Swing:{replayDecimetres:proof=>proof==='valid'?10:null},
      validateScoreName,
      fetch:async(url,params)=>{calls.push(JSON.parse(params.body));return Response.json({result:'saved'})}
    });
    const post=name=>{
      const attempt='00000000-0000-4000-8000-000000000001';
      const run=slug==='game-records'?{course:'test',value:5}:{city:'stockholm',proof:'valid',dm:10};
      const body=JSON.stringify({...run,attempt,name});
      return handler(new Request('https://test.invalid/?game=demo',{method:'POST',headers:{
        'content-type':'application/json','content-length':String(Buffer.byteLength(body)),apikey:'test'},body}));
    };
    assert.equal((await post(' 👩‍🚀  A\u030A #1 ')).status,200);
    assert.equal(calls[0].p_name,'👩‍🚀  Å #1');
    assert.equal((await post('\u200b')).status,400);
    assert.equal((await post('💫'.repeat(21))).status,400);
    for(const name of contacts){
      const res=await post(name);
      assert.equal(res.status,400,JSON.stringify(name));
      assert.deepEqual(await res.json(),{error:'nickname',reason:'contact'});
    }
    const blocked=await post('A D M I N');
    assert.equal(blocked.status,400);
    assert.deepEqual(await blocked.json(),{error:'nickname',reason:'invalid'});
    assert.equal(calls.length,1,'no rejected name reaches the save RPC');
    assert.equal((await post('李 小龍 🐉')).status,200);
    assert.equal(calls[1].p_name,'李 小龍 🐉');
    assert.equal(calls[0].p_attempt,calls[1].p_attempt,'retry keeps the same attempt');
  });
}
