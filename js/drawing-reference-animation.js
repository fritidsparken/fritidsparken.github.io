// The examples and animation share one drawing in the finished picture's
// coordinate space. Each line is laid down once and kept for later stages.
(() => {
 const width = 372, height = 498, stride = 388;
 const phases = ['Stora former','Mindre former','Detaljer','Sista detaljerna','Färgläggning'];
 const lineWidths = [3.4,2.7,2.35,1.95];
 const lessons = new WeakMap();

 function createBoard() {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
 }

 // The first point is absolute. Later bytes contain signed x/y increments,
 // with an absolute point after a zero byte for larger distances.
 function decodePath(encoded) {
  const bytes = atob(encoded);
  const points = [], distance = [];
  let x = 0, y = 0, length = 0;
  for (let i = 0; i < bytes.length;) {
   if (i === 0 || bytes.charCodeAt(i) === 0) {
    if (i) i++;
    const high = bytes.charCodeAt(i++);
    x = bytes.charCodeAt(i++)+((high&1)<<8);
    y = bytes.charCodeAt(i++)+((high&2)<<7);
   } else {
    const delta = bytes.charCodeAt(i++);
    x += (delta>>4)-8;
    y += (delta&15)-8;
   }
   const previous = points.at(-1);
   if (previous && previous.x === x && previous.y === y) continue;
   if (previous) length += Math.hypot(x-previous.x,y-previous.y);
   distance.push(length);
   points.push({x,y});
  }
  return {points,distance,length};
 }

 function tracePath(ctx,{points,distance,length},traveled = length) {
  ctx.moveTo(points[0].x,points[0].y);
  let p = points[0];
  for (let i = 1; i < points.length; i++) {
   const next = points[i];
   if (distance[i] > traveled) {
    const part = (traveled-distance[i-1])/(distance[i]-distance[i-1]);
    p = {x:p.x+(next.x-p.x)*part,y:p.y+(next.y-p.y)*part};
    ctx.lineTo(p.x,p.y);
    return p;
   }
   ctx.lineTo(next.x,next.y);
   p = next;
  }
  return p;
 }

 function stroke(ctx,path,band,traveled) {
  ctx.beginPath();
  const tip = tracePath(ctx,path,traveled);
  ctx.strokeStyle = '#f8e3b9';
  ctx.lineWidth = lineWidths[band];
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
  return tip;
 }

 function paintBoard(ctx,index) {
  ctx.clearRect(0,0,width,height);
  const paper = ctx.createRadialGradient(width*.42,height*.29,4,width*.46,height*.53,height*.68);
  paper.addColorStop(0,'#1c4230');
  paper.addColorStop(1,'#0d251b');
  ctx.beginPath();
  ctx.roundRect(1,1,width-2,height-2,17);
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#43654f';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(35,36,26,0,Math.PI*2);
  ctx.fillStyle = '#d95f25';
  ctx.fill();
  ctx.font = 'bold 33px sans-serif';
  ctx.fillStyle = '#fff6db';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(index+1),35,38);
 }

 function buildIllustration(source,outline,stages) {
  const matte = createBoard();
  const mask = matte.getContext('2d');
  mask.beginPath();
  for (const path of outline) {
   tracePath(mask,path);
   mask.closePath();
  }
  mask.fill('evenodd');
  // Preserve the antialiased edge of the original illustration.
  mask.lineWidth = 3;
  mask.lineJoin = 'round';
  mask.stroke();
  mask.beginPath();
  for (const band of stages.slice(2)) for (const path of band) tracePath(mask,path);
  mask.lineWidth = 4;
  mask.lineCap = 'round';
  mask.stroke();

  const finished = createBoard();
  const color = finished.getContext('2d');
  color.drawImage(source,0,0);
  color.globalCompositeOperation = 'destination-in';
  color.drawImage(matte,0,0);

  return finished;
 }

 function inkThrough(ctx,stages,index) {
  for (let band = 0; band <= index; band++) {
   for (const path of stages[band]) stroke(ctx,path,band);
  }
 }

 function paintExample(ctx,lesson,index) {
  paintBoard(ctx,index);
  if (index < 4) inkThrough(ctx,lesson.stages,index);
  else ctx.drawImage(lesson.finished,0,0);
 }

 function colorLabels(data,size) {
  const samples = [];
  for (let p = 0; p < size; p++) {
   const i = p*4;
   if (data[i+3] >= 100) samples.push({p,r:data[i],g:data[i+1],b:data[i+2]});
  }
  const labels = new Int8Array(size).fill(-1);
  if (!samples.length) return labels;
  const palette = [samples[Math.floor(samples.length/2)]];
  function distance(a,b) { return 2*(a.r-b.r)**2+3*(a.g-b.g)**2+2*(a.b-b.b)**2; }
  while (palette.length < 8) {
   let farthest, separation = 240;
   for (const sample of samples) {
    let nearest = Infinity;
    for (const center of palette) nearest = Math.min(nearest,distance(sample,center));
    if (nearest > separation) { farthest = sample; separation = nearest; }
   }
   if (!farthest) break;
   palette.push(farthest);
  }
  for (let pass = 0; pass < 6; pass++) {
   const totals = palette.map(() => ({r:0,g:0,b:0,count:0}));
   for (const sample of samples) {
    let label = 0, nearest = Infinity;
    for (let i = 0; i < palette.length; i++) {
     const gap = distance(sample,palette[i]);
     if (gap < nearest) { label = i; nearest = gap; }
    }
    labels[sample.p] = label;
    const sum = totals[label];
    sum.r += sample.r; sum.g += sample.g; sum.b += sample.b; sum.count++;
   }
   totals.forEach(({r,g,b,count},i) => {
    if (count) palette[i] = {r:r/count,g:g/count,b:b/count};
   });
  }
  return labels;
 }

 function visitNeighbors(p,columns,size,visit) {
  if (p%columns) visit(p-1);
  if (p%columns < columns-1) visit(p+1);
  if (p >= columns) visit(p-columns);
  if (p+columns < size) visit(p+columns);
 }

 function colorAreas(illustration) {
  const grid = document.createElement('canvas');
  const columns = grid.width = Math.ceil(width/4);
  const rows = grid.height = Math.ceil(height/4);
  const size = columns*rows;
  const ctx = grid.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(illustration,0,0,columns,rows);
  const swatches = ctx.getImageData(0,0,columns,rows).data;
  const labels = colorLabels(swatches,size);
  const seen = new Uint8Array(size);
  const regions = [];
  for (let p = 0; p < size; p++) {
   if (labels[p] < 0 || seen[p]) continue;
   seen[p] = 1;
   const region = [p];
   for (const cell of region) visitNeighbors(cell,columns,size,next => {
    if (!seen[next] && labels[next] === labels[p]) {
     seen[next] = 1;
     region.push(next);
    }
   });
   regions.push(region);
  }
  regions.sort((a,b) => b.length-a.length);
  const major = regions.filter(region => region.length >= 16).slice(0,11);
  if (!major.length) major.push(regions[0] ?? [0]);
  if (major.length === 1 && major[0].length > 100) {
   // A nearly uniform surface is still colored in several adjacent passes.
   const ordered = [...major[0]].sort((a,b) => a-b);
   const section = Math.ceil(ordered.length/3);
   major.splice(0,1,ordered.slice(0,section),ordered.slice(section,section*2),ordered.slice(section*2));
  }
  const owners = new Int8Array(size).fill(-1);
  const queue = [];
  major.forEach((region,i) => {
   for (const p of region) { owners[p] = i; queue.push(p); }
  });
  // Give highlights, antialiased edges and tiny marks to the nearest field.
  for (const p of queue) visitNeighbors(p,columns,size,next => {
   if (owners[next] < 0) { owners[next] = owners[p]; queue.push(next); }
  });
  const tones = major.map(region => {
   let red = 0, green = 0, blue = 0;
   for (const p of region) {
    red += swatches[p*4]; green += swatches[p*4+1]; blue += swatches[p*4+2];
   }
   return [red/region.length,green/region.length,blue/region.length];
  });
  return {owners,columns,rows,tones};
 }

 // At a field boundary, choose between the neighboring regions using the
 // original color at full resolution so curved edges do not follow the grid.
 function colorOwner(areas,final,p,x,y) {
  const {owners,columns,rows,tones} = areas;
  const gx = Math.max(0,Math.min(columns-1,(x+.5)*columns/width-.5));
  const gy = Math.max(0,Math.min(rows-1,(y+.5)*rows/height-.5));
  const left = Math.floor(gx), top = Math.floor(gy);
  const right = Math.min(columns-1,left+1), bottom = Math.min(rows-1,top+1);
  let best = owners[top*columns+left];
  if (best === owners[top*columns+right] && best === owners[bottom*columns+left] && best === owners[bottom*columns+right]) return best;
  let score = Infinity;
  for (let row = top; row <= bottom; row++)for (let col = left; col <= right; col++) {
   const label = owners[row*columns+col];
   const [r,g,b] = tones[label];
   const colorGap = (final[p*4]-r)**2+(final[p*4+1]-g)**2+(final[p*4+2]-b)**2;
   const cost = ((row-gy)**2+(col-gx)**2)*1250+colorGap;
   if (cost < score) { score = cost; best = label; }
  }
  return best;
 }

 function prepareColoring(reference,lesson,base) {
  paintBoard(base,4);
  inkThrough(base,lesson.stages,3);
  const frame = base.getImageData(0,0,width,height);
  const original = frame.data.slice();
  const tile = createBoard();
  const target = tile.getContext('2d',{willReadFrequently:true});
  target.drawImage(reference,4*stride,0,width,height,0,0,width,height);
  const final = target.getImageData(0,0,width,height).data;
  const output = new Uint32Array(frame.data.buffer);
  const finished = new Uint32Array(final.buffer);
  const areas = colorAreas(lesson.finished);
  const pixels = areas.tones.map(() => []);
  for (let y = 0; y < height; y++) {
   for (let x = 0; x < width; x++) {
    const p = y*width+x;
    if (output[p] !== finished[p]) pixels[colorOwner(areas,final,p,x,y)].push(p);
   }
  }
  let time = 0;
  const passes = pixels.filter(group => group.length).map(group => {
   let left = width, top = height, right = 0, bottom = 0;
   for (const p of group) {
    const x = p%width, y = Math.floor(p/width);
    left = Math.min(left,x); right = Math.max(right,x);
    top = Math.min(top,y); bottom = Math.max(bottom,y);
   }
   const wide = right-left > (bottom-top)*1.12;
   const strips = [];
   for (const p of group) {
    const x = p%width-left, y = Math.floor(p/width)-top;
    const strip = Math.floor(wide ? x+y*.18 : y+x*.18);
    (strips[strip] ??= []).push(p);
   }
   const start = time;
   const end = start+Math.min(1150,400+Math.sqrt(group.length)*5);
   time = end+115;
   return {strips:strips.filter(Boolean),start,end};
  });
  const duration = Math.max(450,time);
  let pass = 0, strip = 0;
  function copy(pixels) { for (const p of pixels) output[p] = finished[p]; }
  return {
   duration,
   paint(ctx,progress) {
    const elapsed = progress*duration;
    while (pass < passes.length && elapsed >= passes[pass].end) {
     const {strips} = passes[pass++];
     for (; strip < strips.length; strip++) copy(strips[strip]);
     strip = 0;
    }
    const active = passes[pass];
    if (active && elapsed >= active.start) {
     const {strips,start,end} = active;
     const edgeWidth = Math.min(7,strips.length);
     const edge = (strips.length-1+edgeWidth)*(elapsed-start)/(end-start);
     for (; strip < strips.length && strip <= edge-edgeWidth; strip++) copy(strips[strip]);
     for (let i = strip; i < strips.length && i <= edge; i++) {
      const mix = (edge-i)/edgeWidth;
      for (const p of strips[i]) {
       for (let channel = 0; channel < 4; channel++) {
        const at = p*4+channel;
        frame.data[at] = original[at]+(final[at]-original[at])*mix;
       }
      }
     }
    }
    ctx.putImageData(frame,0,0);
   }
  };
 }

 // The drawing school uses the same geometry on a larger, white sketchpad.
 window.readDrawingPlan = id => {
  const data = window.drawingLinePlans?.[id];
  if (!data) return null;
  const [shapes,groups] = data;
  const outline = shapes.map(decodePath);
  const stages = groups.map(group => group.map(path => typeof path === 'number' ? outline[path] : decodePath(path)));
  return {outline,stages,tracePath,illustrate:picture=>buildIllustration(picture,outline,stages)};
 };

 window.renderCleanDrawingGuide = (canvas,finishedPicture) => {
  const plan=window.readDrawingPlan(canvas.dataset.drawingGuide);
  if (!plan) return false;
  const lesson = {stages:plan.stages,finished:plan.illustrate(finishedPicture)};
  const examples = canvas.dataset.drawingView === 'finished' ? [4] : [0,1,2,3,4];
  const tile = createBoard();
  const ctx = tile.getContext('2d');
  canvas.width = stride*(examples.length-1)+width;
  canvas.height = height;
  const sprite = canvas.getContext('2d');
  examples.forEach((index,position) => {
   paintExample(ctx,lesson,index);
   sprite.drawImage(tile,position*stride,0);
  });
  if (canvas.closest('.draw-modal-guides')) lessons.set(canvas,lesson);
  return true;
 };

 window.prepareDrawingReference = (reference,index) => {
  const lesson = lessons.get(reference);
  const canvas = createBoard();
  const ctx = canvas.getContext('2d');
  const fixed = createBoard();
  const committed = fixed.getContext('2d');
  const strokePlan = [];
  let duration = 0;
  if (index < 4) {
   paintBoard(committed,index);
   inkThrough(committed,lesson.stages,index-1);
   for (const path of lesson.stages[index]) {
    const end = duration+Math.max(145,path.length*5.25);
    strokePlan.push({start:duration,end,path});
    duration = end+135;
   }
  }
  const coloring = index === 4 ? prepareColoring(reference,lesson,committed) : null;
  if (coloring) duration = coloring.duration;
  if (index === 0) ctx.drawImage(fixed,0,0);
  else ctx.drawImage(reference,(index-1)*stride,0,width,height,0,0,width,height);
  let current = 0;
  return {
   canvas,
   duration,
   phase:phases[index],
   paint(progress) {
    if (progress <= 0) return null;
    if (progress >= 1) {
     ctx.clearRect(0,0,width,height);
     ctx.drawImage(reference,index*stride,0,width,height,0,0,width,height);
     return null;
    }
    if (coloring) {
     coloring.paint(ctx,progress);
     return null;
    }
    const elapsed = progress*duration;
    let lastTip = null;
    while (current < strokePlan.length && elapsed >= strokePlan[current].end) {
     lastTip = stroke(committed,strokePlan[current++].path,index);
    }
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(fixed,0,0);
    const segment = strokePlan[current];
    if (!segment || elapsed < segment.start) return lastTip;
    const distance = segment.path.length*(elapsed-segment.start)/(segment.end-segment.start);
    return stroke(ctx,segment.path,index,distance);
   }
  };
 };
})();
