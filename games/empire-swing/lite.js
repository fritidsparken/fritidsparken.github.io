// The software path samples the same camera orbit and the same character
// meshes as WebGL. Use compressed frame groups and a bounded decoded cache.
window.makeLite=async function(canvas,state){
  const ctx=canvas.getContext('2d',{alpha:false});
  const N=224, frames=new Map(), ready=new Map(), loads=new Map(), loading=new Map();
  const mod=k=>((k%N)+N)%N;
  let shape,ratio,w,h;
  const resize=()=>{
    ratio=innerWidth/innerHeight;
    const density=Math.min(2,devicePixelRatio||1,Math.sqrt(1760000/(innerWidth*innerHeight)));
    w=canvas.width=Math.round(innerWidth*density);h=canvas.height=Math.round(innerHeight*density);
    ctx.imageSmoothingQuality='medium';
    shape=ratio<.695?0:ratio<1.225?1:2;
  };
  resize();
  function load(name){
    if(loads.has(name))return loads.get(name);
    const pack=async()=>{
      const res=await fetch('lite/'+name+'.bin');
      if(!res.ok)throw Error(name);
      const data=await res.arrayBuffer(),bytes=new DataView(data);
      let offset=0,i=0;
      while(offset<data.byteLength){
        const len=bytes.getUint32(offset,true);offset+=4;
        const id=name.startsWith('rider') ? name+'-'+i :
          name.startsWith('dusk') ? N+mod(Number(name.slice(4))*16-8+i) :
          mod(Number(name.slice(5))*16-8+i);
        frames.set(id,new Blob([new Uint8Array(data,offset,len)],{type:'image/webp'}));
        offset+=len;i++;
      }
    };
    const job=pack().catch(e=>{loads.delete(name);throw e});
    loads.set(name,job);return job;
  }
  function ensure(id){
    if(ready.has(id))return ready.get(id);
    if(loading.has(id))return loading.get(id);
    const decode=async()=>{
      if(!frames.has(id))await load(typeof id==='string'?id.split('-')[0]:
        (id>=N?'dusk':'scene')+Math.floor(mod(id+8)/16));
      const data=frames.get(id);
      const img=new Image(),url=URL.createObjectURL(data);
      img.src=url;
      try{await img.decode()}finally{URL.revokeObjectURL(url)}
      ready.set(id,img);loading.delete(id);
      return img;
    };
    const job=decode().catch(err=>{loading.delete(id);console.warn('Asset',err);return null});
    loading.set(id,job);
    return job;
  }
  function loadBody(){
    const n=shape;
    return Promise.all(Array.from({length:11},(_,j)=>ensure('rider'+n+'-'+j)));
  }
  const startup=await Promise.all([ensure(0),loadBody()]);
  if(!startup[0]||!startup[1][5])throw Error('Missing frames');
  addEventListener('resize',()=>{resize();loadBody()});
  // Start close to the park. The remaining perspectives load during play.
  async function warm(){
    for(const n of [1,13,2,12,3,11,4,10,5,9,6,8,7]){
      try{await load('scene'+n)}catch{}
    }
  }
  warm();
  let prev=0,lastKey='rider'+shape+'-5',lastTime=-1,lastAngle=0;
  function draw(time){
    const angle=mod(state.a*N/(2*Math.PI));
    const dusk=.5-.5*Math.cos(time*.033);
    const n=Math.round(angle),dir=state.direction;
    // Load the other lighting pass only as the sun starts to set. Limit its
    // decoded working set separately, especially for large portrait screens.
    for(let i=-3;i<9;i++){
      const id=mod(n+dir*i);
      ensure(id);
      if(dusk>.006&&i>=-2&&i<7)ensure(N+id);
    }
    const key='rider'+shape+'-'+(5+Math.round(state.pose*5));
    if(ready.has(key))lastKey=key;else ensure(key);
    for(const [id] of ready){
      if(typeof id==='number'&&id!==0&&id!==prev&&Math.abs(mod(id-n+N/2)-N/2)>(id>=N?7:10))ready.delete(id);
      if(typeof id==='string'&&!id.startsWith('rider'+shape+'-')&&id!==lastKey)ready.delete(id);
    }
    const f=Math.min(1,state.speed/140),scale=Math.max(w*.5,h*(ratio<.8?1.09:1.19)-h*f*f*.089);
    const x=(w-scale*2)/2,y=(h-scale)/2;
    const offset=state.pose*.013*h+Math.sin(1.7*time)*.0019*h;
    // Approximate a short shutter with two time samples on the same orbit.
    // Each sample uses the correctly registered pair of lighting conditions.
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
      if(!a&&!b)return;
      const blend=b?(a?dusk:1):0;
      layer(a,weight*(1-blend),shift);
      layer(b,weight*blend,shift);
    }
    function sample(at,weight){
      const k=Math.floor(at),q=at-k,t=q*q*(3-2*q);
      pair(mod(k),weight*(1-t),q);
      pair(mod(k+1),weight*t,q-1);
    }
    const moving=Math.abs(shutter)>.19;
    sample(angle,moving?.79:1);
    if(moving)sample(angle-shutter,.21);
    if(ready.has(mod(n)))prev=mod(n);
    if(total===0)pair(prev,1,0);
    ctx.globalAlpha=1;
    const body=ready.get(lastKey);
    if(body){
      const size=h*(1.09+.02*Math.sin(state.a)),ww=w;
      const pos=h-size+.022*h-.018*h*Math.sin(state.a)+Math.sin(time*2.35)*h*.002;
      ctx.drawImage(body,0,pos,ww,size);
    }
  }
  return draw;
};
