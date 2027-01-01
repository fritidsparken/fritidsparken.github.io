'use strict';
// Each puzzle stores cue and target positions, par, and optional shot constraints.
const puzzles=[
 ['Rakt i mitten',[0,.36,0,-.26],1],
 ['Långa diagonalen',[-.7,.35,.64,-.32],1],
 ['Nära hörnet',[.12,.05,-1.05,-.49],1],
 ['Längs kortsidan',[1.14,.42,1.20,-.23],1],
 ['Långstöt',[1.07,-.45,-.69,.303],1],
 ['Tunn träff',[-.58,.22,-.12,-.28],1],
 ['Två hörn',[0,-.1,-.86,.36,.78,.39],2],
 ['Sida vid sida',[-.73,.27,.12,-.31,-.7,-.39],2],
 ['Nära vallen',[.72,-.16,-.86,.55,.88,-.41],2],
 ['Korseld',[.15,.28,-.38,-.3,.57,-.44],2],
 ['Kombination',[0,.38,0,-.02,0,-.37],1,'combo'],
 ['Kedjan',[-.88,.444,.12,-.06,.78,-.392],1,'combo'],
 ['Dubbelträff',[.48,-.38,-.22,.025,-.843,.390],1,'combo'],
 ['Längs linjen',[-.83,-.44,-.16,-.503,.66,-.584],1,'combo'],
 ['Tre i rad',[0,.52,0,.14,0,-.14,0,-.4],1,'combo'],
 ['Vall till mitten',[-.7,-.41,-.49,.02],1,'bank'],
 ['Vinkeln',[.75,.41,.42,-.07],1,'bank'],
 ['Över bordet',[-.93,-.33,-.28,.16],1,'bank'],
 ['Sicksack',[.89,-.42,.51,.1],1,'bank'],
 ['På tvären',[.1,.05,.64,-.20],1,'bank'],
 ['Stoppboll',[0,.27,0,-.15],1,'zone',[0,-.09,.115]],
 ['Tillbaka',[0,.23,0,-.17],1,'zone',[0,.183,.16]],
 ['Följ med',[0,.24,0,-.085],1,'zone',[0,-.36,.15]],
 ['Diagonal kontroll',[.62,.31,-.35,-.177],1,'zone',[-.32,-.154,.12]],
 ['Finlir',[-.22,.11,.44,-.223],1,'zone',[.59,-.3,.13]],
 ['Trekanten',[.25,.04,-.83,-.32,.68,.39,.01,-.42],3],
 ['Längs kanterna',[-.75,-.12,-.96,.52,.76,-.55,.18,.46],3],
 ['Fyra fickor',[0,0,-.93,-.42,.93,-.42,-.93,.42,.93,.42],4],
 ['Fem chanser',[.13,.14,-.94,.39,.96,.46,.88,-.38,.05,-.48,-.78,-.45],5],
 ['Rensa bordet',[-.42,.33,-.86,.14,.72,.44,.49,-.41,-.09,-.36,.96,.16,-.98,-.38],6]
];
function puzzleBalls(k){
 let v=puzzles[k][1],bs=[];for(let i=0;i<v.length;i+=2)bs.push(make(i/2,v[i],v[i+1]));return bs
}
const groupOf=n=>n===8?0:n<8?1:2;
function goals(bs,nine,team){
 let left=bs.filter(b=>b.n&&b.p<0);
 if(nine)return left.sort((a,b)=>a.n-b.n).slice(0,1);
 let targets=left.filter(b=>b.n!==8&&(!team||groupOf(b.n)===team));
 return targets.length?targets:left.filter(b=>b.n===8)
}
function ruling(g,before,nine,team,opening,call){
 const pots=g.pots.filter(Boolean),scratch=g.pots.includes(0),targets=goals(before,nine,team);
 let foul=scratch?'Vita klotet gick i':g.first<0?'Ingen träff':!targets.some(b=>b.n===g.first)?'Fel klot först':opening&&!pots.length&&g.rails.size<4?'För få klot i vall':!g.after&&!pots.length?'Ingen vallträff':'';
 if(nine&&pots.includes(9)&&!foul)return {win:1};
 if(!nine&&!opening&&pots.includes(8)){
  let ok=!foul&&targets[0]?.n===8&&g.bs.find(b=>b.n===8).p===call;
  return {win:ok?1:-1,foul:ok?'':foul||'Åttan gick i för tidigt eller i fel ficka'}
 }
 let spot=nine&&pots.includes(9)?9:!nine&&pots.includes(8)?8:0;
 if(!opening&&!nine&&!team&&!foul&&pots.length)team=groupOf(pots[0]);
 return {team,spot,foul,keep:!foul&&pots.some(n=>nine||opening||groupOf(n)===team)}
}
// AI builds ghost-ball, bank and safety candidates then simulates the most promising.
function plan(bs,nine,team,opening,level){
 let c=bs[0],targets=goals(bs,nine,team),candidates=[];
 if(opening)return {a:atan2(-c.y,X/2-c.x)+(Math.random()-.5)*.009,p:.93,sx:0,sy:.03,call:0};
 for(let b of targets){
  for(let k=0;k<6;k++){
   let [px,py]=holes[k];
   let dest=[[px,py]];
   if(level>0)dest.push([px,-2*(Y-R)-py],[px,2*(Y-R)-py],[2*(X-R)-px,py],[-2*(X-R)-px,py]);
   for(let [x,y] of dest){
    let u=x-b.x,v=y-b.y,d=hypot(u,v),dx=b.x-D*u/d-c.x,dy=b.y-D*v/d-c.y;
    let dist=hypot(dx,dy),dot=(dx*u+dy*v)/(dist*d);if(dot<.17)continue;
    let a=atan2(dy,dx);
    if(trace(bs,c,a).obj!==b)continue;
    let block=trace(bs,b,atan2(v,u),c).obj;
    let rank=dot*2-dist*.6-.6*d-(block?2:0)-(x===px&&y===py?0:1.55);
    candidates.push({a,p:clamp(.19+.067*dist+.090*d+.23*(1-dot),.21,.69),sx:0,sy:-.12,call:k,rank})
   }
  }
  candidates.push({a:atan2(b.y-c.y,b.x-c.x),p:.36,sx:0,sy:0,call:0,rank:-4})
 }
 candidates.sort((a,b)=>b.rank-a.rank);
 let best=-Infinity,choice=candidates[0];
 function check(s){
  let g=simulate(strike(copy(bs),s.a,s.p,s.sx,s.sy)),r=ruling(g,bs,nine,team,false,s.call);
  let score=r.win?100*r.win:r.foul?-30:r.keep?10+g.pots.length:0;
  let cue=g.bs[0],next=goals(g.bs,nine,r.keep?r.team:team?3-team:0);
  let visibility=next.filter(b=>trace(g.bs,cue,atan2(b.y-cue.y,b.x-cue.x)).obj===b);
  score+=(r.keep?1:-1)*(visibility.length?.9-min(...visibility.map(b=>hypot(b.x-cue.x,b.y-cue.y)))*.32:-.9)+s.rank*.13;
  if(score>best){best=score;choice=s}
 }
 let count=[2,5,11,18][level];
 for(let s of candidates.slice(0,count)){
  check(s);if(level>=2)check({...s,p:s.p*.84,sy:.31});
 }
 if(best<0&&level>0)for(let i=0;i<level*12;i++)check({a:i*pi/(6*level),p:.49,sx:0,sy:0,rank:-3,call:0});
 return {...choice,a:choice.a+(Math.random()-.5)*[.105,.043,.018,.004][level],p:choice.p*(1+(Math.random()-.5)*[.27,.14,.06,.02][level])}
}

if(typeof window==='undefined')globalThis.billiardsSim.ruling=ruling;
