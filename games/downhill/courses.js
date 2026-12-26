const bikes = [
  ["Trail Rider", 1, 1, 1, 1, 1],
  ["Downhill Pro", 1.04, 1.12, 1.2, 1.12, 0.96],
  ["Carbon Racer", 1.15, 0.94, 0.94, 0.97, 1.03],
  ["Freeride X", 1.02, 1.02, 1.08, 0.96, 1.18],
  ["Enduro Beast", 0.97, 1.22, 1.18, 1.13, 0.95],
  ["Dirt Jumper", 0.96, 1.05, 0.98, 1.04, 1.25],
  ["Night Rider", 1.06, 1.1, 1.1, 1.08, 1.04],
  ["Elite Champion", 1.13, 1.15, 1.12, 1.07, 1.12],
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (t) => t * t * (3 - 2 * t);
// Coordinates in metres. Only the undersurface beyond the line is extended for the finish camera.
function woodland(){
  const len=1440;
  const center=s=>7*Math.sin(s*.042)+3.6*Math.sin(s*.075-.65)+13.8*Math.sin(.018*s-.19)+.68*Math.cos(.115*s);
  const base=s=>-s*.146+1.31*Math.sin(s*.047)+.52*Math.sin(s*.102+.24)+.15*Math.sin(.19*s);
  const half=s=>2.02+.18*Math.cos(s*.053)+.15*Math.sin(.101*s);
  const events=[58,124,201,282,360,411,487,550,630,686,752,829,915,974,1068,1128,1205,1273,1355,1400]
    .map((s,i)=>({s,type:[1,6,9,13,16].includes(i)?"o":"j",rise:.67+.12*(i%4)}));
  const feature=s=>events.find(e=>s>=e.s-7 && s<e.s+6);
  function height(s,l=0){
    const e=feature(s), d=e ? s-e.s : 0;
    const lip=e?.type==="j"? e.rise*ease(clamp(d<=0?1+d/7:1-d/4,0,1)):0;
    const curvature=(center(s-2)+center(s+2)-2*center(s))*.25;
    return base(s)+lip -l*clamp(curvature*3.4,-.17,.17)+l*l*.024
      + .021*Math.sin(s*1.14+.6*l)+.012*Math.cos(2.42*s-l*1.36);
  }
  return {id:"tallpasset-1",name:"Tallpasset",surface:"jord",len,target:90,
    half,center,height,base,events,feature,turn:()=>0,fork:()=>0,gap:()=>false,
    place:(x,s)=>[x,-s],project:(x,z)=>({s:-z,l:x-center(-z)})};
}

const destinations=[
  {id:"london",name:"London",label:"Westminster • Themsen • Tower Bridge",photo:"london",len:1344,target:82,surface:"asfalt"},
  {id:"glacier",name:"Alptoppen",label:"Glaciärpasset • Fjäderbron • Alpbyn",photo:"alpin",len:1632,target:102,surface:"grus"},
  {id:"forest",name:"Tallpasset",label:"Skogsleden",photo:"skog"}
];
function course(id="forest"){
  if(id==="forest")return {...woodland(),theme:id};
  const town=id==="london",meta=destinations.find(d=>d.id===id);
  // A compressed race itinerary, not a reconstruction of actual street elevations.
  const center=town?s=>6.3*Math.sin(.024*s)+2.4*Math.cos(.049*s)+8*Math.sin(.012*s)
    :s=>12*Math.sin(.033*s+.5)+3.6*Math.sin(.071*s-1.42)+16*Math.cos(.014*s)+.85*Math.cos(.097*s);
  const base=town?s=>-.073*s+1.15*Math.sin(.033*s)+.29*Math.sin(.092*s)
    :s=>-.188*s+2.42*Math.sin(.037*s)+.62*Math.sin(.087*s)+.12*Math.cos(.157*s);
  const half=town?s=>2.9:s=>2.13+.2*Math.cos(.06*s)+.11*Math.sin(.084*s);
  const deck=s=>!town && ((s>=384&&s<480)||(s>=1152&&s<1248));
  const jumps=town?[53,142,221,296,380,475,554,639,721,810,909,988,1080,1166,1240,1302]:
    [51,136,208,302,372,448,530,612,697,778,849,918,1002,1072,1145,1219,1290,1369,1462,1549];
  const obstacles=town?[101,262,432,599,755,956,1118,1203]:[96,250,493,660,817,958,1107,1332,1512];
  const events=jumps.map((s,i)=>({s,type:"j",rise:town?.68+.08*(i%4):.8+.126*(i%4)}))
    .concat(obstacles.map(s=>({s,type:"o"}))).sort((a,b)=>a.s-b.s);
  const feature=s=>events.find(e=>s>=e.s-7 && s<e.s+6);
  function height(s,l=0){
    const e=feature(s),d=e?s-e.s:0;
    const lip=e?.type==="j"?e.rise*ease(clamp(d<=0?1+d/7:1-d/4,0,1)):0;
    const curve=(center(s-2)+center(s+2)-2*center(s))*.25;
    const rough=town||deck(s)?0:.021*Math.sin(s*1.14+l)+.012*Math.cos(2.42*s-l*1.36);
    return base(s)+lip-l*clamp(curve*(town?1.35:3.6),-.16,.16)+l*l*(town?-.005:.018)+rough;
  }
  return {...meta,theme:id,half,center,base,deck,events,feature,height,turn:()=>0,fork:()=>0,gap:()=>false,
    place:(x,s)=>[x,-s],project:(x,z)=>({s:-z,l:x-center(-z)})};
}
