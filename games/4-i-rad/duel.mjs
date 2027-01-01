// The server owns the complete sequence. Reconnects require at most 42 columns.
export function duel(match,p,v){
 const s=match.shared??={moves:[],columns:Array.from({length:7},()=>[])};
 const packet=()=>({t:'act',v:s.moves});
 if(v===null){p.ws.send(JSON.stringify(packet()));return}
 const [n,c]=v,seat=match.players.indexOf(p);
 if(s.over||n!==s.moves.length||seat!==n%2||!Number.isInteger(c)||c<0||c>6||s.columns[c].length>=6)return;
 const r=s.columns[c].push(seat)-1;
 s.moves.push(c);
 match.broadcast(packet());
 const line=(x,y)=>{
   let length=0;
   for(let i=1;s.columns[c+x*i]?.[r+y*i]===seat;i++)length++;
   return length;
 };
 const won=[[1,0],[0,1],[1,1],[1,-1]].some(([x,y])=>line(x,y)+line(-x,-y)>=3);
 if(won||s.moves.length===42){
   s.over=true;
   // Let both clients show the final drop and the winning four.
   setTimeout(()=>{
     if(match.shared!==s||match.phase!=='play'||match.closed)return;
     match.players.forEach((q,i)=>{q.tries=1;q.score=won?Number(i===seat):0});
     match.state();match.advance();
   },2100)
 }
}
