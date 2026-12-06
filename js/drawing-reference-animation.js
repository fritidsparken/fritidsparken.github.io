// Trace the chalk in the reference panel. A mark can only be revealed by
// the same stroke that moves the tip across it.
(() => {
 const scale = 2;
 const columns = 186, rows = 249, size = columns * rows;
 const visibleChange = 34;
 const offsets = [-columns, 1-columns, 1, 1+columns, columns, columns-1, -1, -1-columns];
 const cardinal = [-columns, 1, columns, -1];

 function readPanel(reference, index) {
  const panel = document.createElement('canvas');
  panel.width = columns * scale;
  panel.height = rows * scale;
  const ctx = panel.getContext('2d', {willReadFrequently: true});
  ctx.drawImage(reference, index * 388, 0, panel.width, panel.height, 0, 0, panel.width, panel.height);
  return ctx.getImageData(0, 0, panel.width, panel.height);
 }

 function colorFamily(r, g, b) {
  if (r > g*1.18 && r > b*1.17) return g > b*1.35 ? 1 : 2;
  if (b > r*1.12 && b > g*1.07) return 3;
  if (g > r*1.12 && g > b*1.12) return 4;
  return r+g+b > 500 ? 6 : 5;
 }

 function analyzePanel(image, colored = false) {
  const {data, width} = image;
  const ink = new Uint8Array(size);
  const family = new Uint8Array(size);
  let badgeRight = 0, badgeBottom = 0;
  for (let y = 4; y < rows-4; y++) {
   for (let x = 4; x < columns-4; x++) {
    let r = 0, g = 0, b = 0, strength = 0;
    for (let dy = 0; dy < scale; dy++) {
     for (let dx = 0; dx < scale; dx++) {
      const at = ((y*scale+dy)*width+x*scale+dx)*4;
      const red = data[at], green = data[at+1], blue = data[at+2];
      r += red; g += green; b += blue;
      strength = Math.max(strength, red >= green*.85 ? red : 0, blue >= green*.92 ? blue : 0, green*.67);
     }
    }
    const p = y*columns+x;
    r /= 4; g /= 4; b /= 4;
    if (x < 43 && y < 44 && r > 150 && r-g > 45 && g-b > 15) {
     badgeRight = Math.max(badgeRight, x);
     badgeBottom = Math.max(badgeBottom, y);
    }
    ink[p] = colored ? (strength >= 61 || r > g*.9 || b > g*.94) : strength >= 60;
    if (colored) family[p] = colorFamily(r,g,b);
   }
  }
  if (badgeRight && badgeBottom) {
   for (let y = 0; y <= badgeBottom+2; y++) {
    ink.fill(0, y*columns, y*columns+badgeRight+3);
   }
  }
  return {ink,family,badgeRight,badgeBottom};
 }

 function expand(mask, distance = 1) {
  let expanded = mask;
  for (let step = 0; step < distance; step++) {
   const next = expanded.slice();
   for (let p = columns+1; p < size-columns-1; p++) {
    if (!expanded[p] || p % columns <= 1 || p % columns >= columns-2) continue;
    for (const delta of offsets) next[p+delta] = 1;
   }
   expanded = next;
  }
  return expanded;
 }

 function closeChalkGaps(ink) {
  const expanded = expand(ink);
  const closed = ink.slice();
  for (let p = columns+1; p < size-columns-1; p++) {
   if (!closed[p] && expanded[p] && offsets.every(delta => expanded[p+delta])) closed[p] = 1;
  }
  return closed;
 }

 // Thin the joined marks to a single centerline without changing their topology.
 function centerlines(ink) {
  const lines = ink.slice();
  let changed;
  do {
   changed = false;
   for (let pass = 0; pass < 2; pass++) {
    const remove = [];
    for (let p = columns; p < size-columns; p++) {
     if (!lines[p]) continue;
     const n = offsets.map(offset => lines[p+offset]);
     const neighbors = n.reduce((sum, value) => sum+value, 0);
     if (neighbors < 2 || neighbors > 6) continue;
     const turns = n.reduce((sum, value, i) => sum+(!value && n[(i+1)%8]), 0);
     if (turns !== 1) continue;
     const joins = pass ? n[0]*n[2]*n[6] || n[0]*n[4]*n[6] : n[0]*n[2]*n[4] || n[2]*n[4]*n[6];
     if (!joins) remove.push(p);
    }
    for (const p of remove) lines[p] = 0;
    changed ||= remove.length > 0;
   }
  } while (changed);
  return lines;
 }

 function penRoutes(lines) {
  const graph = [];
  for (let p = 0; p < size; p++) {
   if (!lines[p]) continue;
   graph[p] = offsets.flatMap((offset, i) => {
    // Suppress diagonal shortcuts across orthogonal corners.
    const shortcut = i%2 && (lines[p+offsets[i-1]] || lines[p+offsets[(i+1)%8]]);
    return lines[p+offset] && !shortcut ? [{to:p+offset, paired:null, used:false}] : [];
   });
  }
  function direction(from, edge) {
   let prev = from, tip = edge.to;
   for (let step = 0; step < 5; step++) {
    const straight = vector(prev,tip);
    const neighbors = graph[tip].filter(link => link.to !== prev && link.to !== from);
    const next = neighbors.reduce((best, link) => {
     const score = dot(straight,vector(tip,link.to));
     return score > best.score ? {score,to:link.to} : best;
    }, {score:.15});
    if (next.to === undefined) break;
    prev = tip;
    tip = next.to;
   }
   return vector(from,tip);
  }
  function pair(a,b) { a.paired = b; b.paired = a; }
  graph.forEach((edges,p) => {
   if (edges.length === 2) {
    pair(...edges);
   } else if (edges.length > 2) {
    const axes = edges.map(edge => direction(p,edge));
    const pairs = [];
    for (let a = 0; a < edges.length; a++) {
     for (let b = a+1; b < edges.length; b++) {
      const bend = dot(axes[a],axes[b]);
      if (bend <= -.18) pairs.push({bend,a:edges[a],b:edges[b]});
     }
    }
    pairs.sort((a,b) => a.bend-b.bend);
    for (const {a,b} of pairs) if (!a.paired && !b.paired) pair(a,b);
   }
  });

  const paths = [];
  graph.forEach((edges,p) => { if (!edges.length) paths.push([p]); });
  function trace(start, edge) {
   let p = start;
   const points = [p];
   while (edge && !edge.used) {
    edge.used = true;
    const q = edge.to;
    const reverse = graph[q].find(link => link.to === p);
    reverse.used = true;
    points.push(q);
    p = q;
    edge = reverse.paired;
   }
   paths.push(points);
  }

  graph.forEach((edges,p) => edges.forEach(edge => {
   if (!edge.paired && !edge.used) trace(p,edge);
  }));
  graph.forEach((edges,p) => edges.forEach(edge => {
   if (!edge.used) trace(p,edge);
  }));
  return paths;
 }

 function vector(a,b) {
  const dx = b%columns-a%columns, dy = Math.floor(b/columns)-Math.floor(a/columns);
  const length = Math.hypot(dx,dy) || 1;
  return [dx/length,dy/length];
 }

 function dot(a,b) { return a[0]*b[0]+a[1]*b[1]; }

 function stepDistance(a,b) {
  return Math.hypot(a%columns-b%columns,Math.floor(a/columns)-Math.floor(b/columns));
 }

 function bridge(a,b) {
  const points = [];
  const x = a%columns, y = Math.floor(a/columns);
  const dx = b%columns-x, dy = Math.floor(b/columns)-y;
  const steps = Math.max(Math.abs(dx),Math.abs(dy));
  for (let i = 1; i < steps; i++) {
   points.push((y+Math.round(dy*i/steps))*columns+x+Math.round(dx*i/steps));
  }
  return points;
 }

 // Chalk can break at a crossing or leave a small gap. Join only nearby ends
 // that point into the same mark, then draw that repaired line in one pass.
 function joinPaths(paths) {
  const candidates = paths.filter(points => points.length >= 4);
  const ends = candidates.flatMap((points,i) => {
   if (points[0] === points.at(-1)) return [];
   const depth = Math.min(points.length-1,6);
   return [
    {i,side:0,p:points[0],direction:vector(points[depth],points[0])},
    {i,side:1,p:points.at(-1),direction:vector(points.at(-1-depth),points.at(-1))}
   ];
  });
  const joins = [];
  for (let i = 0; i < ends.length; i++) {
   for (let j = i+1; j < ends.length; j++) {
    const a=ends[i], b=ends[j], distance=stepDistance(a.p,b.p);
    if (a.i === b.i || distance > 3 || dot(a.direction,b.direction) > -.35) continue;
    const forward = vector(a.p,b.p);
    const aligned = distance ? Math.min(dot(a.direction,forward),-dot(b.direction,forward)) : 1;
    if (aligned >= .48) joins.push({a,b,score:aligned-distance*.09});
   }
  }
  joins.sort((a,b) => b.score-a.score);
  const linked = new Map();
  for (const {a,b} of joins) {
   if (linked.has(a) || linked.has(b)) continue;
   linked.set(a,b); linked.set(b,a);
  }
  const visited = new Uint8Array(candidates.length);
  const endpoint = new Map(ends.map(end => [end.i*2+end.side,end]));
  const combined = paths.filter(points => points.length < 4);
  function collect(start) {
   let end = start;
   const points = [];
   while (end && !visited[end.i]) {
    visited[end.i] = 1;
    const path = candidates[end.i];
    const segment = end.side ? path.slice().reverse() : path;
    const last = points.at(-1), first = segment[0];
    if (last !== undefined) points.push(...bridge(last,first));
    points.push(...(last === first ? segment.slice(1) : segment));
    end = linked.get(endpoint.get(end.i*2+1-end.side));
   }
   if (end === start && points.at(-1) !== points[0]) {
    points.push(...bridge(points.at(-1),points[0]),points[0]);
   }
   combined.push(points);
  }
  for (const end of ends) if (!linked.has(end) && !visited[end.i]) collect(end);
  for (const end of ends) if (!visited[end.i]) collect(end);
  candidates.forEach((points,i) => { if (!visited[i]) combined.push(points); });
  return combined.map(points => {
   const distance = [0];
   for (let i = 1; i < points.length; i++) distance.push(distance.at(-1)+stepDistance(points[i-1],points[i]));
   return {points,distance,length:distance.at(-1)};
  }).sort((a,b) => b.length-a.length);
 }

 function regions(mask, family) {
  const groups = [], seen = new Uint8Array(size);
  for (let p = 0; p < size; p++) {
   if (!mask[p] || seen[p]) continue;
   const region = [p];
   seen[p] = 1;
   for (const point of region) {
    for (const delta of offsets) {
     const q = point+delta;
     if (!mask[q] || seen[q] || (family && family[q] !== family[p])) continue;
     seen[q] = 1;
     region.push(q);
    }
   }
   groups.push(region);
  }
  return groups.sort((a,b) => b.length-a.length);
 }

 function nearestPixels(mask, seeds, deltas = offsets) {
  const owner = new Int32Array(size).fill(-1);
  const queue = new Int32Array(size);
  let end = 0;
  for (const p of seeds) {
   if (owner[p] !== -1) continue;
   owner[p] = p;
   queue[end++] = p;
  }
  for (let i = 0; i < end; i++) {
   const p = queue[i], x = p%columns;
   for (const delta of deltas) {
    const q = p+delta, qx = q%columns;
    if (q < 0 || q >= size || Math.abs(qx-x) > 1 || owner[q] !== -1 || !mask[q]) continue;
    owner[q] = owner[p];
    queue[end++] = q;
   }
  }
  return owner;
 }

 // Assign each pixel to the nearest point within a chalk tip's reach. Distance
 // is measured across the board rather than through touching marks.
 function strokePixels(routes,mask,change,assigned,oldOnly) {
  const radius = 4;
  const cleanupRadius = oldOnly ? 8 : radius;
  const ownership = new Int32Array(size).fill(-1);
  const closest = new Uint8Array(size).fill(255);
  const samples = [];
  routes.forEach((route,r) => route.points.forEach((p,i) => {
   const sample = samples.push({r,i})-1;
   const x = p%columns, y = Math.floor(p/columns);
   for (let dy = -cleanupRadius; dy <= cleanupRadius; dy++) {
    for (let dx = -cleanupRadius; dx <= cleanupRadius; dx++) {
     const distance = dx*dx+dy*dy;
     if (distance > cleanupRadius*cleanupRadius || x+dx < 0 || x+dx >= columns) continue;
     const q = (y+dy)*columns+x+dx;
     if (!mask[q] || assigned[q] || !change[q] || distance >= closest[q]) continue;
     if (distance > radius*radius && !oldOnly?.[q]) continue;
     closest[q] = distance;
     ownership[q] = sample;
    }
   }
  }));
  const pixels = routes.map(route => Array.from({length:route.points.length}, () => []));
  for (let p = 0; p < size; p++) {
   if (ownership[p] === -1) continue;
   const {r,i} = samples[ownership[p]];
   pixels[r][i].push(p);
  }
  return pixels;
 }

 function traceChanges(routes,mask,change,anchors,assigned,{erase = false, oldOnly, additions} = {}) {
  const pixels = strokePixels(routes,mask,change,assigned,oldOnly);
  const strokes = [];
  routes.forEach((route,r) => {
   const {points,distance} = route;
   let first = -1, last = -1;
   function addStroke() {
    if (first < 0) return;
    const blocks = pixels[r].slice(first,last+1);
    const length = distance[last]-distance[first];
    if (length < 3 && blocks.flat().filter(p => anchors[p]).length < 3) return;
    for (const sample of blocks) for (const p of sample) assigned[p] = 1;
    const isAddition = !!additions && blocks.some(sample => sample.some(p => additions[p]));
    strokes.push({
     points:points.slice(first,last+1),
     distance:distance.slice(first,last+1).map(d => d-distance[first]),
     blocks,
     erase,
     length,
     isAddition,
     duration:Math.max(125,length*8.5)
    });
   }
   for (let i = 0; i < points.length; i++) {
    if (!pixels[r][i].some(p => anchors[p])) continue;
    if (first < 0 || distance[i]-distance[last] > 32) {
     addStroke();
     first = i;
    }
    last = i;
   }
   addStroke();
  });
  return strokes.sort((a,b) => Number(b.isAddition)-Number(a.isAddition) || b.length-a.length);
 }

 function panelOffset(previous,target) {
  const points = [];
  for (let p = 0; p < size; p++) if (previous[p]) points.push(p);
  const near = expand(target);
  function score(dx,dy) {
   let hits = 0;
   for (let i = 0; i < points.length; i += 3) {
    const p = points[i];
    const x = p%columns+dx, y = Math.floor(p/columns)+dy;
    if (x < 0 || x >= columns || y < 0 || y >= rows) continue;
    const q = y*columns+x;
    hits += target[q] ? 2 : near[q];
   }
   return hits;
  }
  let dx = 0, dy = 0;
  let best = score(0,0)+points.length*.035;
  for (let y = -10; y <= 10; y++) {
   for (let x = -12; x <= 12; x++) {
    const match = score(x,y);
    if (match <= best) continue;
    best = match;
    dx = x;
    dy = y;
   }
  }
  return {dx,dy};
 }

 function reusedLinePixels(oldLines,targetLines,routes,outlineMask,change,assigned) {
  const {dx,dy} = panelOffset(oldLines,targetLines);
  const nearbyOld = expand(oldLines,2);
  const shared = new Uint8Array(size);
  for (const {points,length} of routes) {
   if (length < 16) continue;
   const present = points.map(p => {
    const x = p%columns-dx, y = Math.floor(p/columns)-dy;
    return x >= 0 && x < columns && y >= 0 && y < rows && nearbyOld[y*columns+x];
   });
   // Only carry over a run that follows an actual earlier line. A new line
   // touching or crossing the old drawing must still be traced on its own.
   // Short gaps in the earlier chalk grain still belong to the same line.
   for (let i = 1; i < present.length-1; i++) {
    if (!present[i] && present[i-1] && present[i+1]) present[i] = true;
   }
   let first = 0;
   while (first < points.length) {
    if (!present[first]) { first++; continue; }
    let end = first+1;
    while (end < points.length && present[end]) end++;
    if (end-first >= 13) for (let i = first; i < end; i++) shared[points[i]] = 1;
    first = end;
   }
  }
  const newShared = expand(shared,2);
  const oldShared = expand(shared,4);
  const pixels = [];
  for (let p = 0; p < size; p++) {
   if (!outlineMask[p] || !change[p]) continue;
   const x = p%columns+dx, y = Math.floor(p/columns)+dy;
   const replacesOld = x >= 0 && x < columns && y >= 0 && y < rows && oldShared[y*columns+x];
   if (!newShared[p] && !replacesOld) continue;
   assigned[p] = 1;
   pixels.push(p);
  }
  return pixels;
 }

 function shadingCores(ink) {
  const dense = new Uint8Array(size);
  for (let y = 5; y < rows-5; y++) {
   for (let x = 5; x < columns-5; x++) {
    let nearby = 0;
    for (let dy = -3; dy <= 3; dy++) {
     for (let dx = -3; dx <= 3; dx++) nearby += ink[(y+dy)*columns+x+dx];
    }
    if (nearby >= 36) dense[y*columns+x] = 1;
   }
  }
  return regions(dense).filter(region => region.length >= 24);
 }

 function fillChanges(mask,groups,change,assigned) {
  if (!groups.length) return [];
  const labels = new Int16Array(size).fill(-1);
  const seeds = [];
  groups.forEach((region,i) => {
   for (const p of region) {
    labels[p] = i;
    seeds.push(p);
   }
  });
  const owner = nearestPixels(mask,seeds);
  const fills = groups.map(() => []);
  for (let p = 0; p < size; p++) {
   if (!mask[p] || assigned[p] || !change[p] || owner[p] < 0) continue;
   const label = labels[owner[p]];
   fills[label].push(p);
   assigned[p] = 1;
  }
  return fills.filter(pixels => pixels.length).map(pixels => ({
   pixels,duration:Math.min(480,165+Math.sqrt(pixels.length)*9)
  }));
 }

 function markChanges(before,after,width,mask) {
  const change = new Uint8Array(size);
  const stride = width*4;
  for (let p = 0; p < size; p++) {
   if (!mask[p]) continue;
   const start = (Math.floor(p/columns)*width+p%columns)*scale*4;
   let peak = 0;
   for (let y = 0; y < scale; y++) {
    const row = start+y*stride;
    for (let channel = 0; channel < scale*4; channel++) {
     const at = row+channel;
     peak = Math.max(peak,Math.abs(before[at]-after[at]));
    }
   }
   change[p] = peak;
  }
  return change;
 }

 function positionAt(stroke,traveled,sample) {
  const points = stroke.points;
  const a = points[sample], b = points[Math.min(sample+1,points.length-1)];
  const part = a === b ? 0 : (traveled-stroke.distance[sample])/(stroke.distance[sample+1]-stroke.distance[sample]);
  const x = a%columns+(b%columns-a%columns)*part;
  const y = Math.floor(a/columns)+(Math.floor(b/columns)-Math.floor(a/columns))*part;
  return {x:(x+.5)*scale,y:(y+.5)*scale,erase:stroke.erase};
 }

 window.prepareDrawingReference = (reference,index) => {
  const source = readPanel(reference,index);
  const previous = index ? readPanel(reference,index-1) : null;
  const colored = index === 4;
  const {ink,family,badgeRight,badgeBottom} = analyzePanel(source,colored);
  const previousPanel = previous && analyzePanel(previous);
  const previousInk = previousPanel?.ink;
  const drawMask = expand(ink,2);
  const oldMask = previousInk && expand(previousInk,2);
  const mask = oldMask ? drawMask.map((value,p) => value || oldMask[p]) : drawMask;

  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext('2d');
  const frame = ctx.createImageData(source.width,source.height);
  const original = new Uint32Array(source.data.buffer);
  const output = new Uint32Array(frame.data.buffer);
  output.set(previous ? new Uint32Array(previous.data.buffer) : original);

  function blockStart(p) {
   return (Math.floor(p/columns)*source.width+p%columns)*scale;
  }
  function copyBlock(p, from) {
   const to = blockStart(p);
   const start = blockStart(from);
   for (let y = 0; y < scale; y++) {
    for (let x = 0; x < scale; x++) output[to+y*source.width+x] = original[start+y*source.width+x];
   }
  }
  if (!previous) {
   const paper = [];
   for (let p = 0; p < size; p++) if (!mask[p]) paper.push(p);
   const background = nearestPixels(mask,paper,cardinal);
   for (let p = 0; p < size; p++) if (mask[p]) copyBlock(p,background[p]);
  }
  const base = frame.data.slice();
  const change = markChanges(base,source.data,source.width,mask);
  const assigned = new Uint8Array(size);
  const cores = index === 3 ? shadingCores(ink).slice(0,20) : null;
  const dense = cores ? new Uint8Array(size) : null;
  if (cores) for (const core of cores) for (const p of core) dense[p] = 1;
  const shading = dense && expand(dense,3);
  const fillMask = colored ? mask : shading && mask.map((value,p) => value && shading[p]);
  const lineMask = fillMask ? mask.map((value,p) => value && !fillMask[p]) : mask;
  const outlines = fillMask ? ink.map((value,p) => value && !fillMask[p]) : ink;
  const targetLines = colored ? null : centerlines(closeChalkGaps(outlines));
  const routes = targetLines ? joinPaths(penRoutes(targetLines)) : [];
  const oldLines = previousInk && !colored ? centerlines(closeChalkGaps(previousInk)) : null;
  const shared = oldLines ? reusedLinePixels(oldLines,targetLines,routes,lineMask,change,assigned) : [];
  const nearOld = previousInk && expand(previousInk,5);
  const oldOnly = oldMask && oldMask.map((value,p) => value && !drawMask[p]);
  const lineEdits = outlines.map((value,p) => value && change[p] >= visibleChange);
  const additions = nearOld && lineEdits.map((value,p) => value && !nearOld[p]);
  const strokes = traceChanges(routes,lineMask,change,lineEdits,assigned,{oldOnly,additions});
  // Lift old guides that have no replacement under the pencil strokes.
  const gone = oldOnly && previousInk.map((value,p) => value && oldOnly[p] && change[p] >= visibleChange);
  const erasures = gone && oldLines ? traceChanges(joinPaths(penRoutes(oldLines)),oldOnly,change,gone,assigned,{erase:true}) : [];
  // Each dense chalk core or contiguous color area fills as a distinct shape.
  const colorRegions = colored ? regions(mask,family).filter(region => region.length >= 14 &&
   region.some(p => change[p] >= visibleChange)).slice(0,20) : null;
  const fills = fillMask ? fillChanges(fillMask,colorRegions ?? cores,change,assigned) : [];
  const segments = [...strokes,...erasures,...fills];
  if (shared.length) segments.unshift({pixels:shared,duration:260});
  const refinements = [];
  for (let p = 0; p < size; p++) if (change[p] && !assigned[p]) refinements.push(p);

  function blend(p,mix) {
   const start = blockStart(p)*4;
   for (let y = 0; y < scale; y++) {
    const row = start+y*source.width*4;
    for (let channel = 0; channel < scale*4; channel++) {
     const at = row+channel;
     frame.data[at] = base[at]+(source.data[at]-base[at])*mix;
    }
   }
  }

  let time = 0;
  // A stroke finishes and the tip lifts before any work on the next mark.
  for (const segment of segments) {
   segment.start = time;
   segment.end = time+segment.duration;
   time = segment.end+(segment.points ? 85 : 35);
  }
  const finishAt = time;
  const finishDuration = refinements.length ? 280 : 0;
  const duration = Math.max(450,finishAt+finishDuration);
  let current = 0, sample = 0;
  let showBadge = !!previous && badgeRight > 0 && badgeBottom > 0;
  ctx.putImageData(frame,0,0);
  return {
   canvas,
   duration,
   paint(progress) {
    if (progress >= 1) {
     ctx.putImageData(source,0,0);
     return null;
    }
    if (progress <= 0) return null;
    const elapsed = progress*duration;
    let dirty = false;
    let tip = null;
    if (showBadge) {
     const right = Math.max(badgeRight,previousPanel.badgeRight)+2;
     const bottom = Math.max(badgeBottom,previousPanel.badgeBottom)+2;
     for (let y = 0; y <= bottom; y++) {
      for (let x = 0; x <= right; x++) copyBlock(y*columns+x,y*columns+x);
     }
     showBadge = false;
     dirty = true;
    }
    while (current < segments.length && elapsed >= segments[current].end) {
     const complete = segments[current++];
     if (complete.blocks) {
      if (sample < complete.blocks.length) tip = positionAt(complete,complete.length,complete.points.length-1);
      for (; sample < complete.blocks.length; sample++) {
       for (const p of complete.blocks[sample]) copyBlock(p,p);
      }
     } else {
      for (const p of complete.pixels) copyBlock(p,p);
     }
     sample = 0;
     dirty = true;
    }
    const segment = segments[current];
    if (segment && elapsed >= segment.start) {
     const progress = (elapsed-segment.start)/segment.duration;
     if (segment.points) {
      const traveled = segment.length*progress;
      while (sample < segment.points.length && segment.distance[sample] <= traveled) {
       for (const p of segment.blocks[sample++]) copyBlock(p,p);
       dirty = true;
      }
      tip = positionAt(segment,traveled,Math.max(0,sample-1));
     } else {
      // A real fill changes a single connected area in place.
      for (const p of segment.pixels) blend(p,progress);
      dirty = true;
     }
    } else if (refinements.length && elapsed > finishAt) {
     const mix = Math.min(1,(elapsed-finishAt)/finishDuration);
     for (const p of refinements) blend(p,mix);
     dirty = true;
    }
    if (dirty) ctx.putImageData(frame,0,0);
    return tip;
   }
  };
 };
})();
