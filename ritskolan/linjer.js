// A lesson contains ordered instructions, each with a small set of SVG pen strokes.
// Geometry is shared by the animation, outline, colouring and shading exercises.
(()=>{
  'use strict';
  const plans=new Map(), cache=new Map();
  const mask=document.createElement("canvas").getContext("2d");
  const ink='#1c3446', blue='#0068c1', white='#fff';
  const clamp=x=>Math.min(1,Math.max(0,x));
  const s=(title,text,...shapes)=>({title,text,shapes});
  const o=(x,y,r,h=r,fill=null,w=3.1,z=0)=>[
    'M'+(x-r)+' '+y+'a'+r+' '+h+' 0 1 1 '+(r*2)+' 0a'+r+' '+h+' 0 1 1 '+(-2*r)+' 0Z',fill,w,z
  ];
  const eye=(x,y,r)=>[o(x,y,r,r*1.12,'#ink',1.8),o(x-r*.28,y-r*.36,r*.32,r*.32,white,0),
    o(x+r*.36,y+r*.35,r*.14,r*.14,white,0)];
  function add(id,steps) {
    if(plans.has(id))throw Error('Dubbelt motiv '+id);
    plans.set(id,steps);
  }
  function compile(id){
    if(cache.has(id))return cache.get(id);
    const list=plans.get(id),items=[],times=[];
    list.forEach(({shapes},i)=>{
      let elapsed=0;
      for(const src of shapes){
        const [d,fill,w=3.1,z=0]=typeof src==='string'?[src]:src;
        // A new subpath means lifting the pen. Give it its own clock to avoid
        // starting every dash at once. Fills keep their compound path.
        const parts=d.trim().split(/(?=M)/).map(segment=>{
          const curve=document.createElementNS('http://www.w3.org/2000/svg','path');
          curve.setAttribute('d',segment);
          const length=curve.getTotalLength(),start=elapsed;
          const time=Math.max(w===0?90:245,length*9.5);
          elapsed+=time+(w===0?60:175);
          return {curve,path:new Path2D(segment),length,start,time};
        });
        items.push({shape:new Path2D(d),parts,fill,w,z,i,order:items.length});
      }
      times.push(Math.max(1,elapsed-60));
    });
    items.sort((a,b)=>a.z-b.z || a.order-b.order);
    // Future opaque regions mask hidden geometry from the very beginning.
    // Time only the visible portions of each path, so the pen never jumps
    // around inside a solid object when a tail or ear is drawn behind it.
    function covered(a,x,y){
      return items.slice(a.layer+1).some(b=>b.fill && (!fixed(b.fill)||b.i<=a.i) && mask.isPointInPath(b.shape,x,y));
    }
    items.forEach((a,i)=>a.layer=i);
    for(let i=0;i<list.length;i++){
      let total=0;
      for(const a of items.filter(x=>x.i===i).sort((a,b)=>a.order-b.order)){
        for(const p of a.parts){
          const n=Math.max(1,Math.ceil(p.length/2.5)),ranges=[];
          let cumulative=0,open=null;
          for(let j=0;j<n;j++){
            const l=p.length*j/n,r=p.length*(j+1)/n;
            const pt=p.curve.getPointAtLength((l+r)*.5);
            if(!covered(a,pt.x,pt.y)){
              if(open)open.end=r;
              else {open={start:l,end:r,before:cumulative};ranges.push(open)}
              cumulative+=r-l;
            }else open=null;
          }
          p.ranges=ranges;p.visible=cumulative;p.start=total;
          p.time=cumulative?Math.max(a.w===0?90:200,cumulative*12):0;
          total+=p.time+(p.time?160:0);
        }
      }
      times[i]=Math.max(1,total-60);
    }
    const colors=[...new Set(items.filter(a=>a.fill && !fixed(a.fill)).map(a=>a.fill))];
    for(const item of items)item.rank=colors.indexOf(item.fill);
    const model={items,times,count:list.length,colors:colors.length};
    cache.set(id,model);
    return model;
  }
  function fixed(c){return c==='#ink'||c==='#fff'||c==='#ffffff'}
  function mix(a,b,f){
    if(f<=0)return a;if(f>=1)return b;
    function channel(c,j){return parseInt(c.length===4?c[j+1].repeat(2):c.slice(1+j*2,3+j*2),16)}
    return '#'+[0,1,2].map(j=>Math.round(channel(a,j)*(1-f)+channel(b,j)*f).toString(16).padStart(2,'0')).join('');
  }
  const paintSets=[['#6d3029','#e77828','#ffea9b'],['#193b73','#37a0bb','#c6f7ed'],['#652855','#d25b96','#ffe0d2']];
  function swatch(hex,palette,stage){
    if(stage<=0)return white;
    const c=hex.length===4?hex.slice(1).split('').map(v=>v+v).join(''):hex.slice(1);
    let lum=0;
    for(let i=0;i<3;i++)lum+=parseInt(c.slice(i*2,2+i*2),16)*[.26,.62,.12][i]/255;
    const [dark,mid,light]=paintSets[palette];
    if(stage===1)return light;
    if(stage===2)return lum<.38?dark:lum<.7?mid:light;
    return lum<.5?mix(dark,mid,lum*2):mix(mid,light,lum*2-1);
  }
  function color(ctx,item,model,track,index,f,picks){
    const c=item.fill;
    if(c==='#ink')return ink;
    if(fixed(c))return white;
    if(track==='rita'){
      if(index<model.count)return white;
      // Colour in groups without touching the ink or introducing new geometry.
      const t=clamp(f*(model.colors*.62+1)-item.rank*.62);
      return mix(white,c,t*t*(3-2*t));
    }
    const choice=picks[1]||0;
    if(track==='farg')return mix(swatch(c,choice,index-1),swatch(c,choice,index),f);
    if(!index)return white;
    const gradient=ctx.createLinearGradient(choice?300:20,40,choice?20:300,280);
    const tones=[[white,white,white],['#fffefa','#f1f1ec','#b2bed1'],['#fffef7','#bdc6ce','#7387a2'],
      picks[3]?['#fffce9','#bfc4d0','#324065']:['#fffef1','#d9dce1','#7d90a6']];
    [0,.5,1].forEach((stop,j)=>gradient.addColorStop(stop,mix(tones[index-1][j],tones[index][j],f)));
    return gradient;
  }
  function draw(canvas,model,index,f=1,picks=[],track='rita'){
    const ctx=canvas.getContext('2d'),size=canvas.width/320;
    ctx.save();ctx.setTransform(size,0,0,size,0,0);
    ctx.fillStyle=white;ctx.fillRect(0,0,320,320);
    ctx.lineJoin=ctx.lineCap='round';
    const stage=track==='rita'?index:model.count;
    const elapsed=f*model.times[stage],lastLine=stage===model.count-1;
    let tip;
    for(const a of model.items){
      const active=a.i===stage, done=a.i<stage || (active && (f>=1 || elapsed>=a.parts.at(-1).start+a.parts.at(-1).time));
      const tone=active?lastLine?mix(blue,ink,clamp((f-.91)/.09)):blue:ink;
      // The uncoloured masks are identical to the final paint regions, even
      // when a part is drawn behind an earlier one, e.g. a tail behind a body.
      if(a.fill && (done || (a.w && !fixed(a.fill)))){
        ctx.fillStyle=a.fill==='#ink'?tone:color(ctx,a,model,track,index,f,picks);
        ctx.fill(a.shape);
      }
      if(a.i>stage)continue;
      ctx.strokeStyle=tone;ctx.lineWidth=a.w||1.7;
      if(done){
        if(a.w)ctx.stroke(a.shape);
      }else{
        for(const p of a.parts){
          const t=p.time?clamp((elapsed-p.start)/p.time):(elapsed>=p.start?1:0);
          if(!t)continue;
          if(t<1){
            const travel=t*p.visible;
            const part=p.ranges.find(x=>travel<=x.before+x.end-x.start)||p.ranges.at(-1);
            const distance=part?Math.min(part.end,part.start+travel-part.before):t*p.length;
            tip=p.curve.getPointAtLength(distance);
            ctx.setLineDash([distance,p.length+3]);ctx.stroke(p.path);ctx.setLineDash([]);
          }else if(a.w)ctx.stroke(p.path);
        }
      }
    }
    if(tip && f<1){
      ctx.beginPath();ctx.arc(tip.x,tip.y,4.2,0,2*Math.PI);
      ctx.fillStyle='#ffbc42';ctx.fill();ctx.strokeStyle='#58371b';ctx.lineWidth=1.35;ctx.stroke();
    }
    ctx.restore();
  }
  function prepare(id,track){
    const m=compile(id);
    return (canvas,i,f,picks)=>draw(canvas,m,i,f,picks,track);
  }
  window.RitLinjer={s,o,eye,add,plans,compile,prepare};
})();
