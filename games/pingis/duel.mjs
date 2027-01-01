import './rally.js';
const phases=['ready','toss','play','point','done'];
const stages=['own','other','receive'];
const clips=['ready','hit','smash','bounce','point','done'];
const limit=n=>Math.round(n*10000)/10000;
function arena(m){
 const level=['easy','medium','pro'].indexOf(m.track),events=[];
 const g=new globalThis.PingisRally(level,false,e=>{
   const n=clips.indexOf(e);if(n>=0)events.push(n)
 });
 g.rival=new globalThis.PingisRally(level,false,()=>{});
 g.bot=0;
 const s={game:g,stamp:Date.now(),elapsed:0,events};
 function frame(){
   if(m.phase!=='play'||m.closed||m.shared!==s)return;
   const now=Date.now(),dt=Math.max(0,Math.min(.1,(now-s.stamp)/1000));
   s.stamp=now;
   // Freeze the table for both people if a device temporarily disconnects.
   if(m.players.every(p=>p.ws)){
     s.elapsed+=dt*g.speed;
     while(s.elapsed>=1/240){g.tick(1/240);s.elapsed-=1/240}
     const b=g.ball;
     const v=[phases.indexOf(g.phase),g.server,g.direction,...g.score,g.user,g.bot,
       b.x,b.y,b.z,g.spin,g.time,g.hits,g.target??0,stages.indexOf(g.stage),g.tangent(),
       g.winner||0,Number(g.serving),...g.swings];
     for(const c of g.contact)v.push(c?.x||0,c?.y||0,c?.spin||0,c?.yaw||0,Number(!!c?.smash));
     m.broadcast({t:'act',v:v.map(limit).concat(events.splice(0))});
     if(g.phase==='done'){
       m.players.forEach((p,i)=>{p.tries=1;p.score=g.score[i]});
       m.state();m.advance();return;
     }
   }
   setTimeout(frame,34)
 }
 setTimeout(frame,10);
 return s
}
// Inputs use the player's own camera. Only the server can declare points.
export function duel(m,p,v){
 if(!v||v.length!==4)return;
 const [x,fresh,smash,serve]=v;
 if(Math.abs(x)>.91||![fresh,smash,serve].every(b=>b===0||b===1))return;
 const s=m.shared??=arena(m),g=s.game,side=p===m.players[0]?1:-1;
 const player=side===1?g:g.rival;
 player.move(side*x,!!fresh);
 if(smash)player.smash();
 if(serve&&g.server===side&&m.players.every(q=>q.ws))g.serve()
}
