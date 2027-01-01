import './physics.js';
import './rules.js';
const {X,H,rack,copy,strike,step,legalPos,place,ruling}=globalThis.billiardsSim;
function table(nine){
 const bs=rack(nine);
 bs[0].y=-.25;
 return {bs,nine,n:0,turn:0,teams:[0,0],hand:false,winner:-1};
}
// A settled snapshot re-aligns even devices with different floating point math.
const snapshot=(s,tag)=>[tag,s.n,s.turn,...s.teams,+s.hand,s.winner,...s.bs.flatMap(b=>[b.x,b.y,b.p])];
export function duel(m,p,v){
 const s=m.shared??=table(m.track==='9');
 const current=()=>m.phase==='play'&&!m.closed&&s===m.shared;
 if(v===null){
   p.ws.send(JSON.stringify({t:'act',v:snapshot(s,3)}));
   if(s.shot)p.ws.send(JSON.stringify({t:'act',v:s.shot}));
   return
 }
 const [n,a,power,sx,sy,call,x,y]=v;
 if(s.shot||s.winner>=0||v.length!==8||s.turn!==m.players.indexOf(p)||n!==s.n||
    Math.abs(a)>7||power<.01||power>1||Math.hypot(sx,sy)>1.00001||
    !Number.isInteger(call)||call< -1||call>5)return;
 if(s.hand){
   const b=s.bs[0];
   if((x!==b.x||y!==b.y)&&!legalPos(s.bs,b,x,y))return;
   b.x=x;b.y=y
 }
 const bs=copy(s.bs),g=strike(bs,a,power,sx,sy);
 s.shot=[1,n,a,power,sx,sy,call,bs[0].x,bs[0].y];
 m.broadcast({t:'act',v:s.shot});
 const start=Date.now();
 // Bound CPU work per event and never advance a room that has been reset.
 function simulatePart(){
   if(!current())return;
   for(let i=0;i<130;i++){
     if(!step(g,H/2,false)){
       setTimeout(settle,Math.max(0,Math.ceil(g.t*1000)+180-(Date.now()-start)));
       return;
     }
   }
   setTimeout(simulatePart,10)
 }
 function settle(){
   if(!current())return;
   const r=ruling(g,s.bs,s.nine,s.teams[s.turn],!n,call);
   if(bs[0].p>=0)place(bs,bs[0],-X/2,0);
   if(r.spot)place(bs,bs.find(b=>b.n===r.spot),.635,0);
   if(r.team){s.teams[s.turn]=r.team;s.teams[1-s.turn]=3-r.team}
   if(r.win)s.winner=r.win===1?s.turn:1-s.turn;
   else if(!r.keep)s.turn=1-s.turn;
   s.hand=!!r.foul;s.n++;s.bs=bs;s.shot=null;
   m.broadcast({t:'act',v:snapshot(s,2)});
   if(s.winner>=0)setTimeout(()=>{
     if(!current())return;
     m.players.forEach((q,i)=>{q.tries=1;q.score=Number(i===s.winner)});
     m.state();m.advance()
   },1400)
 }
 simulatePart()
}
