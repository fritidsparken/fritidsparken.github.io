// The examples and animation share one drawing in the finished picture's
// coordinate space. Each line is laid down once and kept for later stages.
(() => {
 const width = 372, height = 498, stride = 388;
 const phases = ['Stora former','Mindre former','Detaljer','Skuggning','Färgläggning'];
 const lineWidths = [3.4,2.7,2.2];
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
  for (const path of stages[2]) tracePath(mask,path);
  mask.lineWidth = 4;
  mask.lineCap = 'round';
  mask.stroke();

  const finished = createBoard();
  const color = finished.getContext('2d',{willReadFrequently:true});
  color.drawImage(source,0,0);
  color.globalCompositeOperation = 'destination-in';
  color.drawImage(matte,0,0);

  const shaded = createBoard();
  const shade = shaded.getContext('2d');
  const tone = color.getImageData(0,0,width,height);
  for (let i = 0; i < tone.data.length; i += 4) {
   const light = (tone.data[i]*.24+tone.data[i+1]*.67+tone.data[i+2]*.09)/255;
   tone.data[i] = 28+light*210;
   tone.data[i+1] = 48+light*174;
   tone.data[i+2] = 38+light*148;
  }
  shade.putImageData(tone,0,0);
  return {finished,shaded};
 }

 function inkThrough(ctx,stages,index) {
  for (let band = 0; band <= Math.min(index,2); band++) {
   for (const path of stages[band]) stroke(ctx,path,band);
  }
 }

 function paintShading(ctx,lesson,amount) {
  ctx.save();
  ctx.globalAlpha = amount;
  ctx.drawImage(lesson.shaded,0,0);
  if (amount < 1) {
   ctx.globalAlpha = 1-amount;
   inkThrough(ctx,lesson.stages,2);
  }
  ctx.restore();
 }

 function paintExample(ctx,lesson,index) {
  paintBoard(ctx,index);
  if (index < 3) inkThrough(ctx,lesson.stages,index);
  else if (index === 3) paintShading(ctx,lesson,1);
  else ctx.drawImage(lesson.finished,0,0);
 }

 window.renderCleanDrawingGuide = (canvas,finishedPicture) => {
  const data = window.drawingLinePlans?.[canvas.dataset.drawingGuide];
  if (!data) return false;
  const [shapes,groups] = data;
  const outline = shapes.map(decodePath);
  const stages = groups.map(group => group.map(path => typeof path === 'number' ? outline[path] : decodePath(path)));
  const lesson = {stages,...buildIllustration(finishedPicture,outline,stages)};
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
  if (index < 3) {
   paintBoard(committed,index);
   inkThrough(committed,lesson.stages,index-1);
   for (const path of lesson.stages[index]) {
    const end = duration+Math.max(145,path.length*5.25);
    strokePlan.push({start:duration,end,path});
    duration = end+135;
   }
  } else {
   duration = index === 3 ? 1500 : 1400;
   if (index === 4) {
    paintBoard(committed,index);
    paintShading(committed,lesson,1);
   }
  }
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
    if (index === 3) {
     paintBoard(ctx,index);
     paintShading(ctx,lesson,progress);
     return null;
    }
    if (index === 4) {
     ctx.clearRect(0,0,width,height);
     ctx.drawImage(fixed,0,0);
     ctx.save();
     ctx.globalAlpha = progress;
     ctx.drawImage(reference,index*stride,0,width,height,0,0,width,height);
     ctx.restore();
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
