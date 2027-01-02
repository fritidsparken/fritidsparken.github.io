'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {stripTypeScriptTypes}=require('node:module');
const source=file=>fs.readFileSync(path.resolve(__dirname,'../supabase/functions',file),'utf8');

const helper=source('_shared/score-name.ts').replace('export function scoreName(raw: unknown): string | null','function scoreName(raw)');
const scoreName=vm.runInNewContext(helper+'\nscoreName');
const family='👨🏽‍🤝‍👨🏾';
test('score labels retain visible text and count joined emoji as one character',()=>{
  for(const name of ['✌️','9','🚀 🏁','🥇  🐈‍⬛','李 小龍','🌙 نور','A&B <3','🍎!@#$%&*()','🏳️‍🌈',family.repeat(20)])
    assert.equal(scoreName(' '+name+' '),name);
  assert.equal(scoreName(' A\u030A  B '),'Å  B');
});
test('score labels reject empty, invalid and oversized names and keep moderation',()=>{
  for(const name of [null,undefined,123,{},'\u2800','  ','\u200d\ufe0f','\u0301','a\nb','x\u2066b','\ud800',family.repeat(21),'x'+'\u0301'.repeat(300),'A D M I N','moderator!'])
    assert.equal(scoreName(name),null);
});

// Node 22.13+ can execute both TypeScript handlers against local RPC doubles.
for(const slug of ['game-records','swing-scores']){
  test(slug+' forwards normalized text and never writes an invalid name',{skip:!stripTypeScriptTypes},async()=>{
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
      scoreName,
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
    assert.equal(calls.length,1);
  });
}
