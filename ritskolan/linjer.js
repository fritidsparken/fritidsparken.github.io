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
      for(const src of shapes){
        // A shared edge (e.g. the bands of a rainbow) only needs one stroke.
        // The optional fifth field closes its paint area without retracing it.
        const [d,fill,w=3.1,z=0,region=d]=typeof src==='string'?[src]:src;
        const parts=d.trim().split(/(?=M)/).map(segment=>{
          const curve=document.createElementNS('http://www.w3.org/2000/svg','path');
          curve.setAttribute('d',segment);
          const length=curve.getTotalLength();
          if(!Number.isFinite(length)||length<=0)throw Error('Tom linje i '+id+' steg '+(i+1));
          return {curve,path:new Path2D(segment),length};
        });
        items.push({shape:new Path2D(region),shared:region!==d,stroke:new Path2D(d),parts,fill,w,z,i,order:items.length});
      }
    });
    items.sort((a,b)=>a.z-b.z || a.order-b.order);
    // Future opaque regions mask hidden geometry from the very beginning.
    // Time only the visible portions of each path, so the pen never jumps
    // around inside a solid object when a tail or ear is drawn behind it.
    items.forEach((a,i)=>a.layer=i);
    for(let i=0;i<list.length;i++){
      let total=0;
      for(const a of items.filter(x=>x.i===i).sort((a,b)=>a.order-b.order)){
        // White glints are unpainted paper. Never trace them in dark ink.
        const glint=!a.w && (a.fill==='#fff'||a.fill==='#ffffff');
        const masks=items.slice(a.layer+1).filter(b=>b.fill && !b.shared && b.w && b.fill!=='#ink');
        for(const p of a.parts){
          const n=masks.length?Math.max(1,Math.ceil(p.length/1.2)):1,ranges=[];
          let cumulative=0,open=null;
          for(let j=0;j<n&&!glint;j++){
            const l=p.length*j/n,r=p.length*(j+1)/n;
            const pt=p.curve.getPointAtLength((l+r)*.5);
            if(!masks.some(b=>mask.isPointInPath(b.shape,pt.x,pt.y))){
              if(open)open.end=r;
              else {open={start:l,end:r,before:cumulative};ranges.push(open)}
              cumulative+=r-l;
            }else open=null;
          }
          p.ranges=ranges;p.visible=cumulative;p.start=total;
          // A genuine lift between separated runs. Cross hidden geometry
          // while the pencil is up, and never draw a bridge across a gap.
          for(const [j,run] of ranges.entries()){
            if(j)total+=140;
            run.on=total;
            total+=Math.max(180,(run.end-run.start)*12);
            run.off=total;
          }
          p.time=total-p.start;
          if(p.time)total+=160;
        }
      }
      if(!total)throw Error('Ritsteg utan synliga linjer: '+id+' '+(i+1));
      times[i]=total-60;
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
  // The same light falls across all the fields, even on a single-colour
  // drawing. Step 3 has three flat tones. Step 4 blends their boundaries.
  function paletteGradient(ctx,palette,stage,f){
    const [dark,mid,light]=paintSets[palette];
    if(!stage)return white;
    if(stage===1)return mix(white,light,f);
    const gradient=ctx.createLinearGradient(64,64,256,256);
    const width=stage===3?.16*f:0;
    const tones=[light,mid,dark].map(c=>stage===2?mix(light,c,f):c);
    const edges=[0,.40-width,.40+width,.60-width,.60+width,1];
    edges.forEach((v,i)=>gradient.addColorStop(v,tones[Math.floor(i/2)]));
    return gradient;
  }
  function color(ctx,item,model,track,index,f,picks,paletteFill){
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
    if(track==='farg')return paletteFill;
    if(!index)return white;
    const gradient=ctx.createLinearGradient(choice?300:20,40,choice?20:300,280);
    const tones=[[white,white,white],['#fffefa','#f1f1ec','#b2bed1'],['#fffef7','#bdc6ce','#7387a2'],
      picks[3]?['#fffce9','#bfc4d0','#324065']:['#fffef1','#d9dce1','#7d90a6']];
    [0,.5,1].forEach((stop,j)=>gradient.addColorStop(stop,mix(tones[index-1][j],tones[index][j],f)));
    return gradient;
  }
  function pencil(ctx,x,y){
    ctx.save();ctx.translate(x,y);
    // Keep the entire pencil visible, even when the tip reaches an edge.
    // Smoothly turn near the paper edges instead of flipping the pencil
    // through 90 degrees halfway through a stroke.
    const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
    const nearRight=smooth((x-213)/78),nearTop=smooth((95-y)/71);
    const angle=(.58-1.16*nearRight)*(1-nearTop)+(1.72-3.44*nearRight)*nearTop;
    ctx.rotate(angle);
    // Keep the tip exact even if the handle crosses the top-right corner.
    const dx=Math.sin(angle),dy=-Math.cos(angle);
    const space=Math.min(dx>0?(320-x)/dx:dx<0?-x/dx:320,dy<0?-y/dy:320);
    ctx.scale(1,Math.min(1,Math.max(.5,(space-3)/58)));
    ctx.lineJoin='round';ctx.lineCap='round';
    function part(d,fill,stroke='#5c432b',w=.9){
      const shape=new Path2D(d);ctx.fillStyle=fill;ctx.fill(shape);
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke(shape)}
    }
    // A real pencil: graphite, sharpened wood, lacquer, ferrule and eraser.
    part('M0 0L-4.8 -13L-4.8 -50Q-4.8 -53 -2 -53H2Q4.8 -53 4.8 -50V-13Z','#ffc443');
    part('M-3.1 -13V-44H-.6V-13Z','#ffe799',null);
    part('M2 -13V-44H4.4V-13Z','#d58d21',null);
    part('M-4.8 -13L-2.6 -15L0 -13L2.6 -15L4.8 -13L0 0Z','#f4cca0');
    part('M-1.6 -4.4L0 0L1.6 -4.4Z','#263747',null);
    part('M-4.8 -43H4.8V-49H-4.8Z','#bfccd1','#526570');
    part('M-4.8 -49V-54Q-4.8 -57 -2 -57H2Q4.8 -57 4.8 -54V-49Z','#f294a2');
    ctx.restore();
  }
  function draw(canvas,model,index,f=1,picks=[],track='rita'){
    const ctx=canvas.getContext('2d'),size=canvas.width/320;
    ctx.save();ctx.setTransform(size,0,0,size,0,0);
    ctx.fillStyle=white;ctx.fillRect(0,0,320,320);
    ctx.lineJoin=ctx.lineCap='round';
    const stage=track==='rita'?index:model.count;
    const paletteFill=track==='farg'?paletteGradient(ctx,picks[1]||0,index,f):null;
    const elapsed=f*model.times[stage],lastLine=stage===model.count-1;
    let tip;
    for(const a of model.items)if(a.shared && a.fill && stage>=model.count){
      ctx.fillStyle=color(ctx,a,model,track,index,f,picks,paletteFill);ctx.fill(a.shape);
    }
    for(const a of model.items){
      const active=a.i===stage, done=a.i<stage || (active && (f>=1 || elapsed>=a.parts.at(-1).start+a.parts.at(-1).time));
      const tone=active?lastLine?mix(blue,ink,clamp((f-.91)/.09)):blue:ink;
      // The uncoloured masks are identical to the final paint regions, even
      // when a part is drawn behind an earlier one, e.g. a tail behind a body.
      if(!a.shared && a.fill && (done || (a.w && a.fill!=='#ink'))){
        ctx.fillStyle=a.fill==='#ink'?tone:color(ctx,a,model,track,index,f,picks,paletteFill);
        ctx.fill(a.shape);
      }
      if(a.i>stage)continue;
      ctx.strokeStyle=tone;ctx.lineWidth=a.w||1.7;
      if(done){
        if(a.w)ctx.stroke(a.stroke);
      }else{
        for(const p of a.parts){
          if(!p.time||elapsed<=p.start)continue;
          if(elapsed>=p.start+p.time){if(a.w)ctx.stroke(p.path);continue;}
          let distance=0;
          for(const run of p.ranges){
            if(elapsed<=run.on)break;
            if(elapsed>=run.off){distance=run.end;continue;}
            distance=run.start+(run.end-run.start)*(elapsed-run.on)/(run.off-run.on);
            tip=p.curve.getPointAtLength(distance);
            break;
          }
          if(distance>0){
            ctx.setLineDash([distance,p.length+3]);ctx.stroke(p.path);ctx.setLineDash([]);
          }
        }
      }
    }
    if(tip && f<1 && track==='rita')pencil(ctx,tip.x,tip.y);
    ctx.restore();
  }
  function prepare(id,track){
    const m=compile(id);
    return (canvas,i,f,picks)=>draw(canvas,m,i,f,picks,track);
  }
  window.RitLinjer={s,o,eye,add,plans,compile,prepare,pencil};
})();
