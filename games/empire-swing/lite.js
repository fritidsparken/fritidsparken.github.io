// WebGL-free renderer. The camera, two lighting passes, rider poses and jump
// orbit are baked from the same 3D assets used by the real-time renderer.
window.makeLite=async function(canvas,state,map,person){
  'use strict';
  map=map==='stockholm'?'stockholm':map==='paris'?'paris':'ny';person=person==='mila'?'mila':'leo';
  const ctx=canvas.getContext('2d',{alpha:false});
  const N=224,AIR=N*2,DRONE=AIR+68,POSE=DRONE+68;
  const prefix=map==='stockholm'?'s':map==='paris'?'p':'';
  const mod=(k,n=N)=>((k%n)+n)%n;
  const compact=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4;
  const groups=new Map(),owner=[],encoded=[],loads=new Map(),retry=new Map();
  const ready=new Map(),decoding=new Set(),wanted=new Set();
  const abort=new AbortController();
  let dead=false,shape,ratio,w,h,cw,ch,pixelRatio;
  let previousN=-1,previousPose=-1,previousDir=0,previousShape=-1;
  let evening=false,oldJumpFrame=-1;
  function resize(){
    cw=Math.max(1,innerWidth);ch=Math.max(1,innerHeight);
    pixelRatio=devicePixelRatio||1;ratio=cw/ch;
    const density=Math.min(2,pixelRatio,Math.sqrt((compact?1170000:1760000)/(cw*ch)));
    w=canvas.width=Math.max(1,Math.round(cw*density));
    h=canvas.height=Math.max(1,Math.round(ch*density));
    ctx.imageSmoothingQuality='medium';
    shape=ratio<.695?0:ratio<1.225?1:2;
  }
  resize();
  function group(name,count,at){
    const ids=Array.from({length:count},(_,i)=>at(i));
    for(const id of ids)owner[id]=name;
    groups.set(name,ids);
  }
  for(let n=0;n<14;n++){
    group(prefix+'scene'+n,16,i=>mod(n*16-8+i));
    group(prefix+'dusk'+n,16,i=>N+mod(n*16-8+i));
  }
  for(let k=0;k<3;k++)group(person+k,11,i=>POSE+k*11+i);
  group(person+'-air',68,i=>AIR+i);
  for(let k=0;k<4;k++)group(map+'-drone'+k,k?16:20,i=>DRONE+(k?4+k*16:0)+i);
  function load(name){
    if(loads.has(name))return loads.get(name);
    if(dead||performance.now()<(retry.get(name)||0))return Promise.resolve(false);
    const get=async()=>{
      const revised=map==='stockholm'||!/(?:scene|dusk)(?:[2-9]|1[0-2])$/.test(name);
      const res=await fetch('lite/'+name+'.bin'+(revised?'?v=saltsjon5':''),{signal:abort.signal});
      if(!res.ok)throw Error(name+' '+res.status);
      const data=await res.arrayBuffer(),bytes=new DataView(data);
      // One compressed backing Blob per pack. Validate the entire table
      // before exposing a frame, so a failed download can safely be retried.
      const pack=new Blob([data]),parts=[],ids=groups.get(name);
      let offset=0;
      for(const id of ids){
        if(offset+4>bytes.byteLength)throw Error('Missing frame '+id);
        const len=bytes.getUint32(offset,true);offset+=4;
        if(!len||offset+len>bytes.byteLength)throw Error('Invalid frame '+id);
        parts.push(pack.slice(offset,offset+len,'image/webp'));offset+=len;
      }
      if(dead)return false;
      ids.forEach((id,i)=>encoded[id]=parts[i]);
      retry.delete(name);
      return true;
    };
    const job=get().catch(e=>{
      loads.delete(name);
      if(!dead){
        retry.set(name,performance.now()+3600);
        console.warn('Bildpaket',name,e);
      }
      return false;
    });
    loads.set(name,job);
    job.then(ok=>{if(ok)pump()});
    return job;
  }
  async function decode(data){
    if(typeof createImageBitmap==='function'){
      try{return await createImageBitmap(data)}catch{}
    }
    const img=new Image(),url=URL.createObjectURL(data);
    img.src=url;
    try{await img.decode()}finally{URL.revokeObjectURL(url)}
    return img;
  }
  const slots=compact?3:5;
  function pump(){
    if(dead)return;
    for(const id of wanted){
      if(decoding.size>=slots)break;
      if(ready.has(id)||decoding.has(id)||!encoded[id]||performance.now()<(retry.get(id)||0))continue;
      decoding.add(id);
      decode(encoded[id]).then(img=>{
        if(dead||!wanted.has(id))img.close?.();
        else {ready.set(id,img);retry.delete(id)}
      }).catch(()=>{
        retry.set(id,performance.now()+5000);
      }).finally(()=>{
        decoding.delete(id);
        pump();
      });
    }
  }
  // At most a few decodes can run beyond the active window. Reversing the
  // swing or restarting a jump replaces the queue, not the compressed data.
  function schedule(){
    for(const [id,img] of ready){
      if(!wanted.has(id)){ready.delete(id);img.close?.()}
    }
    for(const id of wanted)if(!encoded[id])load(owner[id]);
    pump();
  }
  const neutral=()=>POSE+shape*11+5;
  let lastBody=neutral(),prev=0,lastTime=-1,lastAngle=0,lastPair=-1,lastJump=null;
  function wantPair(j){wanted.add(DRONE+j);wanted.add(AIR+j)}
  const hasPair=j=>ready.has(DRONE+j)&&ready.has(AIR+j);
  const orbitNext=(i,n)=>i>=20?20+mod(i-20+n,48):Math.max(0,i+n);
  function jumpIndex(jump){
    if(jump.landTime<0)return jump.progress*16;
    if(jump.landTime<.8)return 16+5*jump.landTime;
    return 20+mod((jump.landTime-.8)*5,48);
  }
  function prepare(angle,dusk,jump){
    const pos=neutral(),target=Math.max(-5,Math.min(5,Math.round(state.pose*5)));
    const n=Math.floor(angle),dir=state.direction<0?-1:1;
    const step=jump?Math.floor(jumpIndex(jump)):-1;
    // Keep the compressed and decoded windows stable until the
    // requested camera frame, lighting pass or body pose changes.
    if(n===previousN&&target===previousPose&&dir===previousDir&&shape===previousShape&&
        evening===(dusk>.006)&&oldJumpFrame===step&&!retry.size)return;
    previousN=n;previousPose=target;previousDir=dir;previousShape=shape;
    evening=dusk>.006;oldJumpFrame=step;
    wanted.clear();
    wanted.add(0);wanted.add(prev);wanted.add(lastBody);wanted.add(pos);
    if(jump){
      const k=Math.floor(jumpIndex(jump));
      wantPair(k);wantPair(orbitNext(k,1));
      if(lastPair>=0)wantPair(lastPair);
      wantPair(0);wantPair(16);wantPair(20);
      for(let j=2;j<=(compact?4:6);j++)wantPair(orbitNext(k,j));
      if(k>0)wantPair(orbitNext(k,-1));
    }else{
      wanted.add(pos+target);
      wanted.add(n);wanted.add(mod(n+1));
      if(dusk>.006){wanted.add(N+n);wanted.add(N+mod(n+1))}
      wantPair(0);wantPair(16);wantPair(20);
      for(let i=1;i<=(compact?2:3);i++){
        if(target-i>=-5)wanted.add(pos+target-i);
        if(target+i<=5)wanted.add(pos+target+i);
      }
      for(let i=-2;i<=(compact?5:7);i++){
        const key=mod(n+i*dir);
        wanted.add(key);
        if(dusk>.006&&i>=-1&&i<=(compact?3:5))wanted.add(N+key);
      }
    }
    schedule();
  }
  const first=[0,lastBody];
  await Promise.all(first.map(async id=>{
    if(!await load(owner[id]))throw Error('Missing frames: '+owner[id]);
    ready.set(id,await decode(encoded[id]));
  }));
  prepare(0,0,null);
  async function warm(){
    // Prioritise a complete take-off, landing and orbit before loading the
    // rest of the panorama. Direct input requests never wait for this loop.
    await Promise.all([load(prefix+'scene1'),load(prefix+'scene13')]);
    for(const k of [0,20,36,52]){
      if(dead)return;
      await load(owner[DRONE+k]);
    }
    for(const n of [2,12,3,11,4,10,5,9,6,8,7]){
      // Only prefetch the long orbit as the player builds momentum.
      if(dead||navigator.connection?.saveData)return;
      if(n===3&&state.top<18)return;
      await load(prefix+'scene'+n);
    }
  }
  warm();
  // Blend complete frames, rather than separately blending two transparent
  // figures over a background. This keeps both bodies and shadows in sync.
  const composites=[];
  function composite(j,keep){
    let frame=composites.find(f=>f.id===j);
    if(frame)return frame.image;
    if(composites.length<2){
      const image=document.createElement('canvas');
      image.width=1060;image.height=620;
      frame={image,id:-1,context:image.getContext('2d',{alpha:false})};
      composites.push(frame);
    }else frame=composites.find(f=>f.id!==keep);
    frame.context.drawImage(ready.get(DRONE+j),0,0,1060,620);
    frame.context.drawImage(ready.get(AIR+j),220,0,620,620);
    frame.id=j;return frame.image;
  }
  function flight(jump){
    const at=jumpIndex(jump),k=Math.floor(at),q=at-k,next=orbitNext(k,1);
    let id=hasPair(k)?k:hasPair(next)?next:lastPair;
    if(id<0||!hasPair(id)||k>=20&&id<20||k>=16&&id<16){
      id=[k>=20?20:k>=16?16:0,16,20,0].find(hasPair);
      if(id===undefined)return false;
    }
    const scale=Math.max(w/1060,h/620),dw=1060*scale,dh=620*scale;
    const x=(w-dw)*.5,y=(h-dh)*.5;
    ctx.globalAlpha=1;
    ctx.drawImage(composite(id,next),x,y,dw,dh);
    if(id===k&&q>.001&&hasPair(next)){
      ctx.globalAlpha=q;
      ctx.drawImage(composite(next,id),x,y,dw,dh);
      ctx.globalAlpha=1;
    }
    lastPair=id;
    return true;
  }
  function draw(time,jump=null){
    if(dead)return;
    if(cw!==innerWidth||ch!==innerHeight||pixelRatio!==(devicePixelRatio||1))resize();
    if(jump!==lastJump){lastPair=-1;lastJump=jump;lastTime=-1}
    const angle=mod(state.a*N/(2*Math.PI)),dusk=.5-.5*Math.cos(time*.033);
    prepare(angle,dusk,jump);
    if(jump&&flight(jump))return;
    // Keep showing the last complete first-person frame if the jump starts
    // before the first matching pair of drone and actor frames has arrived.
    const n=Math.round(angle),target=neutral()+Math.round(state.pose*5);
    let nearest=Infinity;
    for(let i=neutral()-5;i<=neutral()+5;i++){
      if(ready.has(i)&&Math.abs(i-target)<nearest){nearest=Math.abs(i-target);lastBody=i}
    }
    const f=Math.min(1,state.speed/140),scale=Math.max(w*.5,h*(ratio<.8?1.09:1.19)-h*f*f*.089);
    const x=(w-scale*2)/2,y=(h-scale)/2;
    const offset=state.pose*.013*h+Math.sin(1.7*time)*.0019*h;
    // Approximate a short shutter with two time samples on the same orbit.
    const dt=time-lastTime,travel=mod(angle-lastAngle+N/2)-N/2;
    const shutter=dt>0&&dt<.15&&state.speed>18?Math.max(-.84,Math.min(.84,travel*.006/dt)):0;
    lastTime=time;lastAngle=angle;
    let total=0;
    function layer(frame,gain,shift){
      if(!frame||gain<.004)return;
      total+=gain;
      ctx.globalAlpha=gain/total;
      ctx.drawImage(frame,x,Math.min(0,Math.max(h-scale,y+offset+shift*.016*scale)),scale*2,scale);
    }
    function pair(id,weight,shift){
      if(weight<.003)return;
      const a=ready.get(id),b=ready.get(id+N);
      const blend=b?(a?(dusk<.045?0:dusk>.955?1:dusk):1):0;
      layer(a,weight*(1-blend),shift);
      layer(b,weight*blend,shift);
    }
    function sample(at,weight){
      const k=Math.floor(at),q=at-k,t=q*q*(3-2*q);
      pair(mod(k),weight*(1-t),q);
      pair(mod(k+1),weight*t,q-1);
    }
    const moving=!compact&&Math.abs(shutter)>.19;
    sample(angle,moving?.79:1);
    if(moving)sample(angle-shutter,.21);
    if(ready.has(mod(n)))prev=mod(n);
    if(total===0)pair(prev,1,0);
    ctx.globalAlpha=1;
    const body=ready.get(lastBody);
    if(body){
      const size=h*(1.09+.02*Math.sin(state.a));
      const pos=h-size+.022*h-.018*h*Math.sin(state.a)+Math.sin(time*2.35)*h*.002;
      ctx.drawImage(body,0,pos,w,size);
    }
  }
  draw.dispose=()=>{
    dead=true;abort.abort();
    for(const img of ready.values())img.close?.();
    ready.clear();encoded.length=0;wanted.clear();
    for(const f of composites)f.image.width=f.image.height=1;
    composites.length=0;
  };
  return draw;
};
