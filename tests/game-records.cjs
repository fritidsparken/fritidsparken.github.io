const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const vm=require('node:vm');
const {stripTypeScriptTypes}=require('node:module');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const env={SUPABASE_URL:'https://test.invalid',SUPABASE_PUBLISHABLE_KEYS:'{"default":"test-key"}',SUPABASE_SECRET_KEYS:'{"default":"test-secret"}'};
let handler;
const calls=[];
const runtime=vm.createContext({Deno:{serve:fn=>handler=fn,env:{get:name=>env[name]}},crypto:require('node:crypto').webcrypto,Response,URL,TextEncoder,AbortSignal,
  fetch:async (url,opt)=>{
    assert.equal(opt.headers.apikey,'test-secret');
    calls.push({url,args:JSON.parse(opt.body)});
    return Response.json({week:{},all:{},result:'saved'});
  }
});
vm.runInContext(read('js/rekord-banor.js'),runtime);
const games=runtime.FPRecordGames;
vm.runInContext(stripTypeScriptTypes(read('supabase/functions/_shared/score-name.ts').replace(/^export /gm,'')),runtime);
const code=read('supabase/functions/game-records/index.ts').replace(/^import .*$/gm,'');
vm.runInContext(stripTypeScriptTypes(code),runtime);
const request=(game,body,origin='https://fritidsparken.se')=>handler(new Request('https://test.invalid/game-records?game='+game,{
  headers:{origin,apikey:'test-key','Content-Type':'application/json'},
  method:body?'POST':'GET',body:body?JSON.stringify(body):undefined
}));
const attempt={name:'Örnen7',attempt:'d51581b4-9eb3-404f-bb3a-18b91499be8a'};
test('every ranked course has a distinct server-validated ID, unit and direction',async()=>{
  assert.equal(Object.keys(games).length,12);
  assert.equal(games['rift-atv'].courses.length,36);
  for(const [id,g] of Object.entries(games)){
    assert.equal(new Set(g.courses.map(c=>c.key)).size,g.courses.length);
    assert.equal((await request(id)).status,200);
    for(const c of g.courses){
      const input={...attempt,course:c.key,value:c.min};
      if(id==='empire-swing'){
        assert.equal((await request(id,input)).status,400);
        continue;
      }
      assert.equal((await request(id,input)).status,200);
      const {url,args}=calls.at(-1);
      assert.match(url,/\/rpc\/fp_records_save$/);
      assert.equal(args.p_points,c.lower?-c.min:c.min);
      assert.equal(args.p_course,c.key);
      assert.equal(args.p_game,id);
      for(const value of [0,c.max+1,c.min+0.5,c.min-1]){
        assert.equal((await request(id,{...input,value})).status,400);
      }
    }
  }
});
test('ATV accepts only completed times in hundredths and real trick point increments',async()=>{
  const atv=body=>request('rift-atv',{...attempt,...body});
  for(const mode of ['race','solo','cup']){
    const time='mud-'+mode+'-time',trick='mud-'+mode+'-trick';
    assert.equal((await atv({course:time,value:53210})).status,200);
    assert.equal(calls.at(-1).args.p_points,-53210);
    assert.equal((await atv({course:trick,value:525})).status,200);
    assert.equal(calls.at(-1).args.p_points,525);
    for(const value of [9990,53211])assert.equal((await atv({course:time,value})).status,400);
    for(const value of [0,524,9999995])assert.equal((await atv({course:trick,value})).status,400);
  }
});
test('rejects unknown boards, wrong step, invalid names and off-site submissions before RPC',async()=>{
  const count=calls.length;
  const input={...attempt,course:'hard-1',value:1520};
  for(const bad of [{value:1519},{value:'1520'},{name:'a@b.invalid'},{name:'000-000-0000'},{name:'\u200b'},{name:'admin'},{course:'unused'},{attempt:'abc'}]){
    assert.equal((await request('grodhoppet',{...input,...bad})).status,400);
  }
  assert.equal((await request('constructor')).status,400);
  assert.equal((await request('grodhoppet',input,'https://bad.invalid')).status,403);
  assert.equal(calls.length,count);
});
