// A player's turn lasts one rack, with a second roll unless all pins fell.
// Pins are identified by their starting position, so a standing pin cannot
// count twice. The server owns the rack, rotation and three-frame totals.
const all=1023;
const count=mask=>mask.toString(2).replaceAll('0','').length;
function begin(match){
 return {ids:match.players.map(p=>p.id),totals:match.players.map(()=>0),
         turns:match.players.map(()=>0),slot:0,seq:0,pins:all,second:0,shot:null};
}
function snapshot(s){
 return [0,s.seq,s.slot,s.turns[s.slot],s.second,s.pins,...s.totals,...(s.shot||[])];
}
function next(match,s){
 s.shot=null;s.seq++;
 if(!s.second){
   s.pins=all;
   const active=new Set(match.players.map(p=>s.ids.indexOf(p.id)));
   const frame=Math.min(...Array.from(active,i=>s.turns[i]));
   if(frame===3){
     for(const p of match.players){p.score=s.totals[s.ids.indexOf(p.id)];p.tries=1}
     match.state();match.advance();return;
   }
   s.slot=s.turns.findIndex((n,i)=>n===frame&&active.has(i));
 }
 match.broadcast({t:'act',v:snapshot(s)});
}
export function left(match,p){
 const s=match.shared;
 if(s&&s.ids[s.slot]===p.id){s.second=0;next(match,s)}
}
export function turns(match,p,v){
 const s=match.shared??=begin(match);
 if(v===null){p.ws?.send(JSON.stringify({t:'act',v:snapshot(s)}));return}
 if(s.ids[s.slot]!==p.id||s.seq!==v[1])return;
 if(v[0]===0&&!s.shot){
   const [,,x,aim,power,spin,time]=v;
   if(v.length!==7||Math.abs(x)>2.8||Math.abs(aim)>.23||power<0||power>1||!Number.isInteger(spin)||Math.abs(spin)>1||time<0||time>100000)return;
   s.shot=v.slice(2);s.start=Date.now();
   match.broadcast({t:'act',v:snapshot(s)});return;
 }
 if(v[0]===1&&s.shot&&Date.now()-s.start>=2450){
   const fallen=v[2];
   if(v.length!==3||!Number.isInteger(fallen)||fallen<0||fallen>all||(fallen&s.pins)!==fallen)return;
   s.pins^=fallen;s.totals[s.slot]+=count(fallen);
   s.second=s.second||!s.pins?0:1;
   if(!s.second)s.turns[s.slot]++;
   next(match,s);
 }
}
