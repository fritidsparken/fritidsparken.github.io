import assert from 'node:assert/strict';
import worker from '../tools/blockvarlden/server/worker.mjs';
import {Match} from '../tools/blockvarlden/server/together.mjs';
import {games,codePattern} from '../games/shared/together-settings.mjs';
const request=(path,origin='https://fritidsparken.se')=>new Request('https://worker'+path,{headers:{origin,Upgrade:'websocket'}});
const env={TOGETHER:{idFromName:name=>name,get:name=>({fetch:url=>({url,name})})}};
assert.equal((await worker.fetch(request('/together/downhill/create','https://invalid.example'),env)).status,403);
assert.equal((await worker.fetch(request('/together/fake/create'),env)).status,404);
assert.equal((await worker.fetch(request('/together/minigolf/A'),env)).status,404);
const created=await worker.fetch(request('/together/rift-atv/create'),env);
assert.ok(codePattern.test(created.name.split('/')[1]));
assert.equal(created.url,'https://room/'+created.name+'?create=1');
const real=Date.now;
let now=real();
Date.now=()=>now;
const socket=()=>({log:[],send(s){this.log.push(JSON.parse(s))},close(){this.closed=true}});
const setup=(game,limit=2)=>{
 const r=new Match(game,'ABCDEF23'),join={t:'hello',title:0,color:0,avatar:0,limit,track:games[game].tracks[0]};
 const a=r.join(socket(),join,true),b=r.join(socket(),join,false);
 assert.notEqual(a.color,b.color);assert.notEqual(a.name,b.name);
 assert.ok(!JSON.stringify(b.ws.log).includes(a.token));
 return {r,join,a,b,send:(p,t,m={})=>r.receive(p,p.ws,{t,round:r.round,...m})};
};
for(const g of Object.keys(games)){
 {
  const room=new Match(g,'ABCDEF23');
  const start={t:'hello',title:0,avatar:0,color:0,limit:2,track:games[g].tracks[0]};
  const host=room.join(socket(),{...start,name:'  Vilda   Åsa '},true);
  const guest=room.join(socket(),{...start,name:'Räven'},false);
  for(const p of [host,guest])assert.deepEqual(p.ws.log.at(-1).players.map(x=>x.name),['Vilda Åsa','Räven'],g);
  room.disconnect(guest,guest.ws);
  const back=room.join(socket(),{t:'hello',token:guest.token,name:'Ny'},false);
  assert.equal(back.name,'Räven');
 }
 const {r,join,a,b,send}=setup(g);
 const full=socket();r.join(full,join,false);assert.equal(full.log.at(-1).reason,'full');
 send(b,'lock',{value:true});assert.equal(r.lock,false);
 send(a,'lock',{value:true});const locked=socket();r.join(locked,join,false);assert.equal(locked.log.at(-1).reason,'locked');
 send(a,'start');assert.equal(r.phase,'lobby');
 send(b,'ready',{value:true});send(a,'track',{track:games[g].tracks.at(-1)});assert.equal(b.ready,false);
 send(b,'ready',{value:true});send(a,'start');assert.equal(r.phase,'prepare');
 send(a,'loaded');assert.equal(r.phase,'prepare');send(b,'loaded');
 assert.equal(r.phase,'play');assert.equal(r.at-now,3500);
 send(a,'finish',{value:40000,attempt:1});assert.equal(a.score,null);
 now+=3650;
 const stroke=[100,1,1,20,333,444];
 if(g==='midnight-syndicate'){
   assert.equal(games[g].tracks.length,26);
   send(a,'pose',{v:[.2,300,200,0,0,1]});assert.equal(a.pose,null);
 }
 const v=g==='midnight-syndicate'?[.5,300,200,1.3,1,0]:g==='hogtryckstvatten'?stroke:g==='minigolf'?[2,16,2,2,2,0]:[.5,0];
 send(a,'pose',{v:[Infinity]});assert.ok(!a.pose);
 send(a,'pose',{v});if(g!=='empire-swing')assert.deepEqual(b.ws.log.at(-1).v,v);
 r.disconnect(b,b.ws);const back=socket();
 assert.equal(r.join(back,{t:'hello',token:b.token},false),b);
 if(g==='hogtryckstvatten'){
   assert.deepEqual(back.log.at(-1).v,stroke);
   const count=back.log.length;send(a,'pose',{v:stroke});assert.equal(back.log.length,count);
   send(a,'finish',{attempt:1,value:40000});assert.equal(r.teamTime,150);
 }else if(g==='empire-swing'){
   send(a,'finish',{attempt:1,value:182,proof:''});assert.equal(a.tries,0);
   for(let i=1;i<=3;i++){
     now+=1600;for(const p of [a,b])send(p,'finish',{attempt:i,value:23,proof:''});
   }
   assert.equal(a.score,23);assert.equal(b.tries,3);
 }else if(['4-i-rad','billiards','pingis','crazy-bowling','strafflaggaren','min-matbutik','construction-legends','hemlyckan'].includes(g)){
   const act=(p,...v)=>send(p,'act',{v});
   send(a,'finish',{attempt:1,value:1});assert.equal(a.score,null);
   act(a,NaN);act(a,'bad');act(b,...Array(97).fill(0));
   if(g==='4-i-rad'){
     act(b,0,1);act(a,0,7);assert.equal(r.shared.moves.length,0);
     act(a,0,1);act(a,1,1);act(b,1,2);assert.deepEqual(r.shared.moves,[1,2]);
   }else if(g==='crazy-bowling'){
     act(b,0,0,0,0,1,0,0);assert.equal(r.shared.shot,null);
     for(let i=0;i<6;i++){
       const p=[a,b][i%2];act(p,0,i,0,0,1,0,0);now+=3000;act(p,1,i,1023);
     }
     assert.equal(a.score,30);assert.equal(b.score,30);
   }else if(g==='min-matbutik'){
     // In this variant the guest shops. Only their cashier may scan.
     act(b,1,1,2);assert.equal(r.shared.ready,false);
     for(let i=0;i<3;i++)act(a,0,i);
     act(b,1,1,1);assert.equal(r.shared.ready,false);
     act(b,1,1,2);act(b,2,1);act(b,3);assert.equal(r.shared.scanned,0);
     act(a,2,1);act(a,2,2);act(b,3);assert.equal(r.phase,'results');
   }else if(g==='construction-legends'){
     act(a,0,1);assert.equal(r.shared.load,0);
     act(b,0,1);act(a,1,15,15);assert.equal(r.phase,'play');
     act(a,1,-5,-23);assert.equal(r.phase,'results');
   }else if(g==='hemlyckan'){
     act(a,0,2);act(b,0,3);assert.equal(r.shared.tier,2);
     for(let i=0;i<12&&r.phase==='play';i++){
       for(let j=0;j<6;j++)act(j%2?a:b,1,i,j,1000);
       act(b,2);now+=1500;
     }
     assert.equal(r.phase,'results');
   }
   if(r.phase==='play'){now+=910000;for(const p of [a,b])p.seen=now;r.sweep()}
 }else if(g==='rymdaventyret'||g==='vattenparken'){
   // Last track in both games is free exploration.
   send(a,'finish',{attempt:1,value:1});assert.equal(a.score,null);
   now+=2700001;for(const p of [a,b])p.seen=now;r.sweep();
 }else{
   if(g==='basket-legends-3d'){send(a,'finish',{attempt:1,value:16});assert.equal(a.score,null);now+=61000}
   const value=g==='minigolf'?5:games[g].points?15:56000;
   send(a,'finish',{attempt:1,value,round:0});assert.equal(a.score,null);
   send(a,'finish',{attempt:1,value});assert.equal(a.score,value);assert.equal(r.phase,'play');
   send(b,'finish',{attempt:1,value:value+5});
 }
 assert.equal(r.phase,'results');send(b,'reset');assert.equal(r.phase,'results');
 send(a,'reset');assert.equal(r.phase,'lobby');assert.equal(b.score,null);assert.equal(a.tries,0);
 send(a,'leave');assert.equal(b.id,r.host);assert.ok(b.ready);send(b,'leave');assert.ok(r.closed);
}
{
 const {r,a,b,send,join}=setup('downhill',4),c=r.join(socket(),join,false);
 send(a,'kick',{id:c.id});assert.ok(r.lock);assert.equal(r.players.length,2);
 send(b,'ready',{value:true});send(a,'start');r.disconnect(a,a.ws);now+=31000;r.sweep();
 assert.equal(r.phase,'lobby');assert.equal(r.host,b.id);
 now+=3600001;r.sweep();assert.ok(r.closed);
}
Date.now=real;
{
 const match=new Match('downhill','ABCDEF23');
 const join={t:'hello',title:0,avatar:0,color:0,limit:4,track:'forest'};
 assert.equal(match.join(socket(),{...join,name:'Isbjörn'},true).name,'Isbjörn');
 assert.equal(match.join(socket(),{...join,name:'isbjörn'},false).name,'isbjörn 2');
 assert.equal(match.join(socket(),{...join,name:'a@example.org'},false).name,'Snabba Räven');
 assert.equal(match.join(socket(),join,false).name,'Snabba Räven 2');
}
console.log('Private rooms passed for '+Object.keys(games).length+' games.');
