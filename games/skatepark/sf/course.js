// Distances and elevations are metres. Forward is world -Z. One set of surfaces serves the renderer and simulation.
// Each course is a standalone URL. No second city, textures or GPU context stays resident after switching.
const route=new URLSearchParams(globalThis.location?.search||'').get('bana');
export const BLOCK=120, STEP=1/120, EDGE=10.4, ROLLOUT=3.35;
export let nyc,sthlm,COUNT,END,FINISH,parkStart,names,goalNames;
let grades,heights,offsets;
export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
export const ease=x=>clamp(x)**2*(3-2*clamp(x));
export function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
export const hasRoof=i=>sthlm?(i===3||i===12):nyc?(i===3||i===8):(i===3||i===4);
// Rounded transitions leave a flat 16 m intersection and avoid a camera bump at the crest.
const integral=v=>v<8?0:v<16?(v-8)**2/16:v-12;

export function height(s){
  const i=Math.floor(s/BLOCK),t=s-i*BLOCK;
  if(i<0) return -.12*s;
  if(i>=COUNT)return heights[COUNT];
  return heights[i]-grades[i]*(t<60?integral(t):96-integral(120-t));
}
export function center(s){
  const i=Math.floor(s/BLOCK),u=s-i*BLOCK;
  if(i<0||i>=COUNT)return 0;
  let c=offsets[i]+(offsets[i+1]-offsets[i])*ease((u-10)/100);
  if(sthlm){
    if(i===10||i===19||i===20)c+=Math.sin((u-10)*Math.PI/50)*5.7*ease((u-8)/25)*ease((112-u)/25);
  }else if(nyc){
    if(i===9||i>=10&&i!==13&&i!==15)c+=Math.sin((u-10)*Math.PI/50)*(i===9?9:6.5)*ease((u-8)/25)*ease((112-u)/25);
  }else if(hasRoof(i))c+=Math.sin(u*Math.PI/44)*12*ease((u-9)/22)*ease((111-u)/22);
  return c;
}
export function slope(s){return height(s+.5)-height(s-.5)}
export function turn(s){return center(s+.5)-center(s-.5)}
export function curb(s,x){
  if(s>=parkStart||sthlm&&s>=840&&s<=1080)return 0;
  const d=Math.abs(s-Math.round(s/BLOCK)*BLOCK);
  return .144*ease((Math.abs(x)-7.62)/.28)*ease((d-8)/2);
}
export const ground=(s,x)=>height(s)+curb(s,x);
export const ramps=[],rails=[],walls=[],traffic=[],cones=[];
const big=[0,-3.6,2.9,null,null,0,3.8,0,-3.7,3.3,0,-2.8,3.8,0];
const launches=[0,3.25,-3.3,0,-2.9,0,3.4,-3.4,0,2.8];
function manhattanBlock(i,b,sign){
  if(i>=10){
    const line=[0,-3,2.85,0,3.45,0][i-10];
    ramps.push({s:b+32,x:line,w:4.7,h:1.04,len:6.6});
    traffic.push({s:b+41,x:line,type:'bench',h:.98});
    ramps.push({s:b+92,x:-line,w:5.2,h:1.54,len:8,big:true});
    if(i<15)traffic.push({s:b+104,x:-line,type:'bench',h:.98});
    rails.push({s:b+53,end:b+77,x:line*.57,h:.78});
    for(const side of [-1,1])rails.push({s:b+(side===sign?14:50),end:b+(side===sign?48:85),x:side*7.42,h:.72});
    if(i===10||i===13||i===14)walls.push({s:b+18,end:b+85,x:sign*11});
    return;
  }
  const cab=[0,3.25,0,-3.15,3.34,-3.35,0,3.26,-3.45,0][i],bus=[1,4,6,8].includes(i);
  if(hasRoof(i))ramps.push({s:b+64,x:-sign*9.02,w:2.68,h:3.26,len:43,roof:true});
  const start=[35,44,31,42,37,35,42,33,39,35][i];
  ramps.push({s:b+start,x:cab,w:4.35,h:1.09,len:6.45});
  traffic.push({s:b+start+9,x:cab,type:'taxi',paint:0,h:1.63});
  traffic.push({s:b+90,x:launches[i]?(launches[i]>0?-3.51:3.51):cab>=0?-3.51:3.51,type:i%3===0?'car':'taxi',move:1,paint:i%3===0?i%6+1:0,h:1.6});
  ramps.push({s:b+107,x:launches[i],w:i===0?6.2:5.18,h:1.55,len:7.6,big:true});
  if(i!==9)traffic.push({s:b+120,x:launches[i]*.72,type:bus?'bus':'taxi',cross:sign,paint:0,h:bus?3.26:1.63});
  rails.push({s:b+start+22,end:b+92,x:i%3?sign*1.95:0,h:.65});
  for(const side of [-1,1]){
    if(!hasRoof(i)||side===sign)rails.push({s:b+(side===sign?20:52),end:b+(side===sign?54:95),x:side*8.6,h:.79});
    for(let n=0;n<3;n++){
      if((i+n+side)%5===0)continue;
      const paint=(i===0&&n===0&&side<0)||(i+n+side)%3===0?0:1+(i*4+n*2+side+2)%7;
      traffic.push({s:b+21+n*34+((i+n+side+2)%3)*3,x:side*6.54,type:paint?'car':'taxi',park:true,paint,h:paint?1.52:1.65});
    }
  }
  if(!hasRoof(i)&&i!==9)walls.push({s:b+47,end:b+100,x:sign*11});
  for(let n=0;n<3;n++)cones.push({s:b+25+n*2.7,x:sign*4.74});
}
// Northbound detour through Humlegården, then Sturegatan south to the waterfront.
// All positions are relative to the riding line. The final two blocks form a closed finish area.
export function pedestrian(i){return i===7||i===8||i===10||i>=20}
function stockholmBlock(i,b,sign){
  const plaza=pedestrian(i);
  const x=[0,3.3,0,-3.3,0,3.3,-3.3,0,3.3,0,-3.3,0,3.3,-3.3,0,3.3,0,-3.3,3.3,0,-3.3,0][i];
  const aim=[0,-3.3,3.3,0,-3.3,0,3.3,-3.1,0,3.5,0,-3.3,0,3.3,-3.3,-1.72,1.72,0,-1.72,-3.3,3.3,0][i];
  const launch=[38,43,33,40,37,35,42,30,38,32,42,34,41,34,32,37,34,41,33,39,32,35][i];
  if(hasRoof(i))ramps.push({s:b+64,x:-sign*9.02,w:2.68,h:3.26,len:43,roof:true});
  ramps.push({s:b+launch,x,w:4.48,h:1.08,len:6.5});
  if(plaza)traffic.push({s:b+launch+9,x,type:'bench',h:.98});
  else traffic.push({s:b+launch+9,x,type:'car',h:1.54,paint:1+(i*3+2)%7});
  const end=i===21?99:107;
  ramps.push({s:b+end,x:aim,w:i===0?6.3:5.25,h:1.55,len:7.6,big:true});
  const along=[15,16,18].includes(i),tram=along||[5,6,13].includes(i),bus=[0,2,4,11].includes(i);
  if(along)traffic.push({s:b+120,x:aim,type:'tram',along:true,h:3.37});
  else if(bus||tram)traffic.push({s:b+120,x:aim*.72,type:bus?'bus':'tram',cross:sign,h:bus?3.26:3.37});
  else if([1,3,12].includes(i))traffic.push({s:b+120,x:aim*.72,type:'car',cross:sign,paint:1+i%7,h:1.54});
  else if(plaza&&i!==21)traffic.push({s:b+118,x:aim,type:'bench',h:.98});
  if(!plaza&&i<14)traffic.push({s:b+88,x:x>=0?-3.51:3.51,type:'car',move:1,paint:1+(i*5)%7,h:1.54});
  rails.push({s:b+launch+21,end:b+end-14,x:i%3===0?0:sign*1.94,h:.68});
  for(const side of [-1,1]){
    if(!hasRoof(i)||side===sign){
      const water=i>=14&&i<18&&side===1,blossoms=(i===7||i===8)&&side===-1;
      const a=water||blossoms?13:side===sign?18:51;
      rails.push({s:b+a,end:b+(water||blossoms?101:a+35),x:side*(plaza?7.46:8.57),h:.78});
    }
    if(!plaza&&i<17&&(i<14||side===-1)){
      for(let n=0;n<3;n++)if((i+n+side)%4!==0)
        traffic.push({s:b+22+31*n+(i+n+side+2)%4*2,x:side*6.54,type:'car',h:1.53,park:true,paint:1+(i*3+n*5+side+1)%7});
    }
  }
  if([1,2,6,9,13,18].includes(i))walls.push({s:b+44,end:b+96,x:sign*11});
  if(i<14&&!plaza||i===19)for(let n=0;n<3;n++)cones.push({s:b+23+n*2.7,x:sign*4.74});
}
export const carColors=[0xf1ad20,0xa2332d,0x293f47,0xf1e8d5,0x33797b,0x274670,0x9ca5ae,0x5d3633];
// The room can choose a different city without navigating away from its socket.
export function selectCity(id){
  nyc=id==='manhattan';sthlm=id==='stockholm';
  COUNT=sthlm?22:nyc?16:14;END=BLOCK*COUNT;FINISH=END+14;
  parkStart=sthlm?2400:nyc?1200:Infinity;
  names=sthlm?['Odenplan','Odengatan','Sveavägen','Rådmansgatan','Hötorget','Sergels torg','Hamngatan','Kungsträdgården','Kungsträdgården','Norrmalmstorg','Humlegården','Sturegatan','Stureplan','Birger Jarlsgatan','Nybroplan','Strandvägen','Strandvägen','Djurgårdsbron','Nordiska museet','Djurgårdsvägen','Gröna Lund','Skansen']:nyc?['Flatiron','Fifth Avenue','Empire State','Bryant Park','42nd Street','Times Square','Times Square','Broadway','Seventh Avenue','Columbus Circle','Central Park','The Pond','Gapstow Bridge','The Mall','Cherry Hill','Bethesda Terrace']:['Nob Hill','Hyde Street','Russian Hill','Lombard Street','Lombard Street','Polk Street','California Street','Powell Street','Stockton Street','North Beach','Columbus Avenue','Broadway','The Embarcadero','Pier 39'];
grades=sthlm?[.038,.052,.09,.078,.062,.025,.048,.009,.012,.041,.046,.078,.033,.062,.011,.002,.001,0,.009,.02,.031,.013]:nyc?[.082,.041,.067,.088,.035,.073,.064,.03,.072,.054,.084,.048,.03,.039,.096,.043]:[.225,.17,.226,.173,.187,.178,.245,.21,.157,.21,.15,.13,.09,.055];
heights=[0];offsets=sthlm?[0,0,9,24,24,20,7,-13,-13,-18,-3,19,3,-12,-12,-1,6,9,9,21,6,-10,0]:nyc?[0,0,9,12,-2,-6,9,4,0,16,5,-11,-19,7,10,-13,0]:[0,0,-8,-14,-5,9,15,12,1,1,-14,-21,-14,-4,0];
  goalNames=sthlm?['Flyg över 4 spårvagnar','Grinda på 5 räcken','Landa 3 avancerade trick']:nyc?['Hoppa över 5 taxibilar','Klara 3 parkbänkar','Landa 2 avancerade trick']:['Hoppa över 3 spårvagnar','Grinda på 2 räcken','Gör en special'];
  for(const g of grades) heights.push(heights.at(-1)-96*g);
  for(const list of [ramps,rails,walls,traffic,cones])list.length=0;
  buildBlocks();
}
selectCity(route);
function buildBlocks(){
for(let i=0;i<COUNT;i++){
  const b=i*BLOCK, sign=i%2?1:-1, garden=hasRoof(i);
  if(sthlm){stockholmBlock(i,b,sign);continue}
  if(nyc){manhattanBlock(i,b,sign);continue}
  if(garden)ramps.push({s:b+64,x:-sign*9.02,w:2.68,h:3.26,len:43,roof:true});
  if(big[i]!==null) {
    ramps.push({s:b+107,x:big[i],w:i===0?5.7:4.7,h:1.55,len:7,big:true});
    const tram=[0,2,5,7,9,11,13].includes(i);
    traffic.push({s:b+120,x:big[i]*.72,type:tram?'tram':'taxi',cross:sign,paint:0,h:tram?3.69:1.64});
  }
  if(!garden){
    const x=[0,3.3,-3.5,0,0,-3.5,0,3.4,0,-3.5,3.4,0,3.3,0][i];
    ramps.push({s:b+38,x,w:3.85,h:1.02,len:5.8});
    traffic.push({s:b+47,x,type:'car',paint:(i+1)%7,h:1.51});
    traffic.push({s:b+88,x:x>=0?-3.65:3.65,type:'car',move:1,paint:(i+2)%8,h:1.52});
  }else{
    ramps.push({s:b+54,x:sign*3.5,w:4,h:1.1,len:5.8});
    traffic.push({s:b+64,x:sign*3.5,type:'car',paint:i,h:1.52});
    ramps.push({s:b+92,x:0,w:4.6,h:1.05,len:6});
  }
  for(const side of [-1,1]){
    for(let n=0;n<3;n++) {
      if((i+n+(side+1))%5===1||garden&&n!==0)continue;
      traffic.push({s:b+20+n*31+((i+n*7+side+2)*3%10),x:side*6.51,type:'car',paint:(i*3+n*5+(side+1))%8,h:1.53,park:true});
    }
    const a=side===sign?19:62;
    if(!garden)rails.push({s:b+a,end:b+a+32,x:side*8.55,h:.78});
  }
  if(!garden){
    walls.push({s:b+48,end:b+99,x:sign*11});
    rails.push({s:b+62,end:b+85,x:i%3===0?0:sign*1.65,h:.58});
  }else rails.push({s:b+19,end:b+45,x:sign*-3.2,h:.65});
  for(let n=0;n<3;n++) cones.push({s:b+25+n*2.7,x:(garden?-1:1)*sign*4.74});
}
}
export function rampY(r,s){if(r.roof)return .144+Math.min(1,clamp((s-r.s+r.len)/13))*2.72+ease((s-r.s+4)/4)*.54;
 const f=clamp(1+(s-r.s)/r.len);return r.h*(.26*f+.74*f*f)}
export function railY(r,s){return ground(s,r.x)+r.h*(.18+.82*clamp((s-r.s)/3.2))}
// Cross traffic reaches a block as the skater arrives. Once in view it moves continuously in simulation time.
function position(o,p){
  let x=o.x,s=o.s;
  const dt=p.clock-p.started.get(o);

  // The head-on tram follows the rails even if the player brakes before the kicker.
  if(o.along)s+=clamp((o.s-p.s)*.36,-12,32);
  if(o.move&&Number.isFinite(dt))s-=dt*7.7;
  return {s,x};
}
export function makeRun(assist=true){
 return {assist,s:14,x:0,y:height(14),vx:0,v:9.6,vy:0,clock:0,points:0,combo:0,maxCombo:0,ttl:0,
  crossed:false,finishTime:0,roll:0,afterLine:0,peak:0,longest:0,jumps:0,stunts:0,ledger:{},bonus:0,
  special:0,ride:0,landing:0,inv:0,fall:0,slamSide:0,air:null,rail:null,wall:null,ramp:null,
  delay:new Map(),started:new Map(),cleared:new Set(),tapped:new Set(),used:new Set(),near:new Set(),
  lean:0,roofs:0,trams:0,cars:0,taxis:0,buses:0,benches:0,grinds:0,specials:0,slides:0,crashes:0,region:0,
  buffer:0,trick:0,done:false};
}
export const goals=p=>sthlm?[p.trams>=4,p.grinds>=5,p.stunts>=3]:nyc?[p.taxis>=5,p.benches>=3,p.stunts>=2]:[p.trams>=3,p.grinds>=2,p.specials>=1];

// Rotations are in revolutions, in the skater's travelling frame. The board and the body turn separately.
export const tricks=[
 ['Ollie',150],['Kickflip',500],['Heelflip',550],['Backside 360',850],['Pacific 540',2100],
 ['Backflip',1250],['Frontflip',1350],['Double kickflip',1200],['720°',1650],
 ['360 kickflip',1750],['Cork 360',2550],['Backflip kickflip',2400],['Double backflip',3200],
 ['Tre flip',1500],['360 heelflip',1850],['Frontflip kickflip',2550]
];
export function combine(first,second,big){
 if(first===0)return second;
 if(first===4||second===4||second===0)return first;
 const a=Math.min(first,second),b=Math.max(first,second);
 if(b<=2)return a===b?7:13;
 if(b===3)return a===3?8:a===2?14:9;
 if(b===5||b===6){
   if(a<=2)return b===6?15:11;
   if(a===3)return 10;
   if(a===5&&b===5&&big)return 12;
 }
 return first;
}
// The same addition works when two keys arrive in the same frame and when tapped in midair.
function chain(a,kind,emit){
 if(!a||kind<=0||kind===4||a.linked||a.trick===4||a.t>a.span*.48||a.span-a.t<.39)return;
 const id=combine(a.trick,kind,a.big);
 if(id===a.trick)return;
 a.previous=a.trick;a.changeAt=a.t;a.trick=id;a.linked=!!a.previous;
 if(!a.previous)a.trickStart=a.t;
 emit('chain',tricks[id][0]);
}
export function vehicle(o,p){
  if(!o.cross)return position(o,p);
  return {s:o.s,x:o.x+o.cross*(p.started.has(o)?(p.clock-p.started.get(o))*(o.type==='tram'||o.type==='bus'?3.55:7.4)-p.delay.get(o):-24)};
}
export function tick(p,k,dt,emit=()=>{}){
 if(p.done)return;
 if(p.crossed)k={};
 const add=(name,value,fill=.14)=>{
   p.combo=Math.min(12,p.combo+1);p.maxCombo=Math.max(p.maxCombo,p.combo);
   p.ttl=4.4;p.special=Math.min(1,p.special+fill);
   const v=Math.round(value*p.combo);p.points+=v;
   const row=p.ledger[name]??={count:0,points:0};
   row.count++;row.points+=v;emit('points',name,v);
 };
 function lift(kind,r){
   const special=kind===4&&p.special>=.999;
   const boost=r?(r.big?12.73:r.roof?7.4:9.2):special?11.2:kind>=5?9.35:kind===3?8.3:8;
   if(special){p.special=0;p.specials++}
   const trick=special?4:(kind===4?2:kind);
   if(r?.roof){p.roofs++;add('Rooftop drop',1350,.23)}
   p.air={t:0,trick,big:r?.big||r?.roof||special,from:r,boost,angle:k.axis<0?-1:1,
     span:(boost+Math.sqrt(boost*boost+19*2*(r?.h||0)))/19};
   p.vy=boost+Math.max(-2.2,slope(p.s)*p.v*.52);
   if(p.bonus)chain(p.air,p.bonus,emit);
   p.rail=null;p.wall=null;p.ramp=null;p.buffer=0;p.trick=p.bonus=0;p.landing=0;emit('pop',special);
 }
 function land(){
   const a=p.air;
   if(a){
     const n=a.trick;
     if(a.t>.14){
       p.jumps++;p.longest=Math.max(p.longest,a.t);
       if(n>=5)p.stunts++;
       add(tricks[n][0],tricks[n][1]+(a.big?450:0),n===4?.04:n>=5?.21:.13);
     }
     emit('land',Math.abs(p.vy));p.landing=.31;
   }
   p.air=null;p.vy=0;
 }
 p.clock+=dt;p.ride+=dt*p.v;
 for(const f of ['inv','fall','landing','buffer','ttl'])p[f]=Math.max(0,p[f]-dt);
 if(!p.ttl&&!p.air&&!p.rail&&!p.wall)p.combo=0;
 const stick=p.fall?0:clamp(k.axis||0,-1,1);
 if(k.jump&&!p.fall&&p.s<FINISH){
   const kind=clamp(k.jump-1,0,6);
   if(p.air)chain(p.air,kind||1,emit);
   else if(p.buffer&&kind&&p.trick&&kind!==4)p.bonus=kind;
   else{p.buffer=.15;p.trick=kind;p.bonus=0}
 }
 if(p.crossed)p.buffer=0;
 const slow=k.brake&&!p.air&&!p.wall&&!p.rail;
 const target=p.fall?5:slow?8:k.go?23:Math.min(19.2,(sthlm?16.95:nyc?16.25:14.7)+Math.max(0,-slope(p.s))*20);
 if(p.crossed){
   p.afterLine+=dt;
   if(!p.air){p.roll+=dt;p.v*=Math.exp(-dt*1.19)}
 }else{
   p.v+=(target-p.v)*(1-Math.exp(-dt*(slow?3.2:1.16)));
   p.peak=Math.max(p.peak,p.v);
 }
 if(p.buffer&&!p.air&&!p.fall){
   const upcoming=ramps.find(r=>r.s>=p.s&&r.s-p.s<(r.roof?5:r.len+4)&&Math.abs(p.x-r.x)<r.w/2+.24);
   if(upcoming){p.buffer=Math.max(.08,p.buffer);p.trick=Math.max(p.trick,1)}
   else{if(p.wall)p.vx=-Math.sign(p.x)*4;lift(p.trick)}
 }
 const prev=p.s;
 p.s+=p.v*dt;
 if(!p.exitSide&&p.s>=FINISH-12)p.exitSide=p.x>0?-1:1;
 if(!p.crossed&&p.s>=FINISH){
   p.crossed=true;p.finishTime=p.clock-(p.s-FINISH)/p.v;
   emit('line');
 }
 const i=Math.min(COUNT-1,Math.floor(p.s/BLOCK));
 if(p.region!==i){p.region=i;emit('region',i)}
 const traction=p.air?2.45:slow?9.5:7.4;
 const wanted=stick*(slow?6.6:Math.min(9.4,5+p.v*.21));
 p.vx+=((p.crossed?clamp(-p.x*.69,-2.6,2.6)*clamp(p.v/7):wanted)-p.vx)*(1-Math.exp(-traction*dt));
 p.lean+=(stick-p.lean)*(1-Math.exp(-6*dt));
 p.x+=p.vx*dt;
 if(Math.abs(p.x)>EDGE){p.x=Math.sign(p.x)*EDGE;p.vx*=.25}
 // Align the outermost line with the ramp, keeping both axles on the concrete.
 const roof=ramps.find(r=>r.roof&&p.s>=r.s-r.len&&p.s<r.s);
 if(roof){
   const side=Math.sign(roof.x),edge=Math.abs(roof.x)-roof.w/2;
   const above=p.ramp===roof||p.y-height(p.s)>=rampY(roof,p.s)-.26;
   const limit=above?edge+roof.w-.08-.36*ease((p.s-roof.s+roof.len)/5):edge-.5;
   if(p.x*side>limit){p.x=limit*side;p.vx=side*Math.min(0,side*p.vx)}
 }
 const onStreet=()=>ground(p.s,p.x);
 const ramp=ramps.find(r=>p.s>=r.s-r.len&&prev<=r.s&&Math.abs(p.x-r.x)<r.w/2+.03);
 if(p.air){
   p.air.t+=dt;p.vy-=19*dt;p.y+=p.vy*dt;
   if(p.y<=(ramp?height(p.s)+rampY(ramp,p.s):onStreet())&&p.vy<=0){land();p.y=onStreet()}
 }
 if(p.wall){
   if(p.s>p.wall.end||stick*Math.sign(p.x)<-.35){
     p.vx=-Math.sign(p.x)*4;p.wall=null;lift(0);p.vy=1.1;p.air.span=.55;
   }else{p.x=Math.sign(p.wall.x)*EDGE;p.y=onStreet()+wallY(p.wall,p.s)}
 }
 if(p.rail&&(p.s>p.rail.end||Math.abs(stick)>.46&&p.s-p.rail.s>4)){
    p.rail=null;lift(0);p.vy=.6;p.air.span=.38;
 }
 if(!p.rail&&!p.wall&&!p.fall&&!p.inv){
   const w=walls.find(w=>p.s>w.s&&p.s<w.end-4&&Math.sign(w.x)*p.x>9.75&&!p.used.has(w));
   if(w&&p.y-onStreet()<2.4){
     land();p.wall=w;p.x=Math.sign(w.x)*EDGE;p.vx=0;p.used.add(w);p.slides++;add('Wallride',1100,.22);emit('rail');
   }
   if(!p.wall){
     const r=rails.find(r=>p.s>r.s&&p.s<r.end-1&&!p.used.has(r)&&Math.abs(p.x-r.x)<(p.assist?.79:.46));
     if(r&&p.y<=railY(r,p.s)+.22&&p.vy<=0){
       land();p.rail=r;p.vx=0;p.used.add(r);p.grinds++;add(p.grinds%2?'50-50 grind':'Boardslide',700,.2);emit('rail');
     }
   }
 }
 if(p.rail){p.x=p.rail.x;p.y=railY(p.rail,p.s)}
 if(!p.air&&!p.rail&&!p.wall){
   if(!ramp&&p.ramp&&p.y-onStreet()>.2){
     lift(0);p.vy=.4;p.air.span=.45;
   }else{
     p.ramp=ramp||null;p.y=ramp?height(p.s)+rampY(ramp,p.s):onStreet();
     if(ramp&&p.s>=ramp.s){
       p.v=Math.max(p.v,ramp.big?15.7:13.6);
       lift(p.buffer?p.trick:ramp.big?3:1,ramp);
     }
   }
 }
 for(const o of traffic){
   const d=o.s-p.s;
   if(d>110||d< -9||p.cleared.has(o))continue;
   const long=o.type==='tram'||o.type==='bus',bench=o.type==='bench';
   if((o.cross||o.move)&&!p.started.has(o)&&d<(o.cross?67:58)){
     p.started.set(o,p.clock);p.delay.set(o,d/Math.max(14.5,p.v)*(long?3.55:7.4));
   }
   const pos=vehicle(o,p),ds=pos.s-p.s,dx=Math.abs(pos.x-p.x);
   const width=o.along?1.23:bench?1.56:o.cross?(long?5.15:2.35):.98, depth=o.along?5.12:bench?.42:o.cross?1.18:2.28;
   if((long||o.cross&&nyc)&&ds<43&&!p.near.has(o)){p.near.add(o);emit(nyc||o.type==='bus'?'horn':'bell')}
   if(ds<p.v*.42+depth&&ds>0&&p.assist&&!p.air&&!p.inv&&!p.rail&&!p.wall&&!p.ramp&&dx<width+.15&&!long){
      lift(0);p.vy=10.5;p.air.span=1.12;
   }
   if(Math.abs(ds)<depth+.14&&dx<width+.14){
     const top=height(p.s)+o.h;
     // Keep the board above the roof during the entire overlap, including a late landing.
     if(p.tapped.has(o)&&p.y<top&&p.air){p.y=top+.03;p.vy=Math.max(0,p.vy)}
     if(p.y>top-.05){
       if(!p.tapped.has(o)){
         p.tapped.add(o);
         if(o.type==='tram'){p.trams++;add(sthlm?'Spårvagn 7':'Cable car',1400,.28)}
         else if(o.type==='bus'){p.buses++;add(sthlm?'Stadsbuss':'City bus',1450,.28)}
         else if(bench){p.benches++;add('Parkbänk',600,.17)}
         else if(nyc&&o.type==='taxi'){p.taxis++;add('Yellow cab',750,.18)}
         else{p.cars++;add('Car gap',500,.16)}
       }
     }else if(!p.inv&&!p.tapped.has(o)){
       p.crashes++;p.combo=0;p.ttl=0;p.special*=.6;p.v=5;p.inv=1.45;p.fall=.54;p.landing=0;
       p.slamSide=p.x>pos.x?1:-1;
       p.s=pos.s+depth+.75;p.x=clamp(p.x+p.slamSide*.65,-EDGE,EDGE);p.vx=p.slamSide*1.5;
       p.air=p.rail=p.ramp=p.wall=null;p.y=onStreet();p.vy=0;p.cleared.add(o);emit('hit',o.type);
     }
   }else if(Math.abs(ds)<.23&&dx<width+.73&&!p.inv&&!p.tapped.has(o)){
     p.tapped.add(o);add('Nära ögat',200,.08);
   }
   if(ds<-depth-.2)p.cleared.add(o);
 }
 for(const c of cones) if(Math.abs(c.s-p.s)<.4&&Math.abs(c.x-p.x)<.47&&p.y-onStreet()<.58&&!p.started.has(c)){
   p.started.set(c,p.clock);emit('cone');
 }
 if(p.roll>=ROLLOUT&&!p.air){p.done=true;emit('finish')}
}
export function wallY(w,s){return .15+1.63*ease((s-w.s)/7)*ease((w.end+5-s)/7)}
