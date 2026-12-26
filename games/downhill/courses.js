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
function course(){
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
