// Route the chalk lines in the exact reference panel. The paths only control
// when each pixel is displayed; the art itself always comes from that panel.
(() => {
 const scale = 2;
 const columns = 186, rows = 249, size = columns * rows;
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
  const brightness = (r+g+b)/3;
  return brightness < 97 ? 5 : brightness < 170 ? 6 : 7;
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
  return {ink, family};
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
    if (a.i === b.i || distance > 5 || dot(a.direction,b.direction) > -.35) continue;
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
  const combined = [];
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

 function denseChalk(ink) {
  const sample = new Uint8Array(size);
  for (let y = 8; y < rows-8; y++) {
   for (let x = 8; x < columns-8; x++) {
    let count = 0;
    for (let dy = -3; dy <= 3; dy++) {
     for (let dx = -3; dx <= 3; dx++) count += ink[(y+dy)*columns+x+dx];
    }
    if (count >= 34) sample[y*columns+x] = 1;
   }
  }
  return regions(expand(sample,2)).filter(region => region.length >= 70);
 }

 function carriedOver(route, previous) {
  if (!previous) return false;
  let overlap = 0, gap = 0;
  for (const p of route.points) {
   if (previous[p]) { overlap++; gap = 0; }
   else if (++gap >= 13) return false;
  }
  return overlap >= route.points.length*.86;
 }

 function makePlan(ink, previous, family, index) {
  const colored = index === 4;
  const broad = colored ? regions(ink,family).filter(region => region.length >= 42) :
   index === 3 ? denseChalk(ink) : [];
  const withinFill = new Uint8Array(size);
  for (const region of broad) for (const p of region) withinFill[p] = 1;

  const thinInk = closeChalkGaps(ink);
  if (!colored) for (const p of thinInk.keys()) if (withinFill[p]) thinInk[p] = 0;
  const routes = colored ? [] : joinPaths(penRoutes(centerlines(thinInk)));
  let main = routes.filter(route => route.length >= 7);
  if (!main.length && routes.length) main = [routes[0]];
  const prior = previous && !colored ? expand(previous,3) : null;
  const retained = main.map(route => carriedOver(route,prior));

  const timing = new Float64Array(size).fill(-1);
  const segments = [];
  let time = 0;
  function show(p, delay) {
   if (timing[p] < 0 || delay < timing[p]) timing[p] = delay;
  }
  function stroke(route, keep) {
   const duration = Math.max(220, route.length*9);
   if (!keep) segments.push({start:time,end:time+duration,route});
   for (let i = 0; i < route.points.length; i++) {
    show(route.points[i], keep ? 0 : Math.max(1,time+duration*route.distance[i]/route.length));
   }
   if (!keep) time += duration+115;
  }
  // Existing construction lines are in place, and the large new contours go first.
  main.forEach((route,i) => { if (retained[i]) stroke(route,true); });
  main.forEach((route,i) => { if (!retained[i]) stroke(route,false); });

  const coverage = previous ? ink.map((value,p) => value || previous[p]) : ink;
  const mask = expand(coverage,2);
  const connected = regions(mask);
  const intentionalDetails = connected.filter(region => {
   let inkCount = 0;
   for (const p of region) {
    if (timing[p] >= 0 || withinFill[p]) return false;
    if (!prior?.[p]) inkCount += ink[p];
   }
   return inkCount >= 4;
  });

  // Dense hatching and the final color coat advance as a single area at a time.
  // Never start a separate animation for the flecks of chalk around a stroke.
  for (const region of [...broad, ...intentionalDetails]) {
   const duration = Math.max(180, Math.min(1150, Math.sqrt(region.length)*16));
   for (let i = 0; i < region.length; i++) show(region[i], time+duration*(i+1)/region.length);
   time += duration+85;
  }
  return {timing,segments,time,mask};
 }

 function penPoint(segment, elapsed) {
  const {points,distance,length} = segment.route;
  const traveled = length*(elapsed-segment.start)/(segment.end-segment.start);
  let lo = 0, hi = distance.length-1;
  while (hi-lo > 1) {
   const mid = Math.floor((lo+hi)/2);
   if (distance[mid] > traveled) hi = mid;
   else lo = mid;
  }
  const part = (traveled-distance[lo])/(distance[hi]-distance[lo]);
  const a = points[lo], b = points[hi];
  const x = a%columns+(b%columns-a%columns)*part;
  const y = Math.floor(a/columns)+(Math.floor(b/columns)-Math.floor(a/columns))*part;
  return {x:(x+.5)*scale,y:(y+.5)*scale};
 }

 window.prepareDrawingReference = (reference,index) => {
  const source = readPanel(reference,index);
  const previous = index ? readPanel(reference,index-1) : null;
  const colored = index === 4;
  const {ink,family} = analyzePanel(source,colored);
  const previousInk = previous && analyzePanel(previous).ink;
  const {timing,segments,time,mask} = makePlan(ink,previousInk,family,index);
  const seeds = [], paper = [];
  for (let p = 0; p < size; p++) {
   if (timing[p] >= 0) seeds.push(p);
   if (!previous && !mask[p]) paper.push(p);
  }
  const owner = nearestPixels(mask,seeds);
  const background = previous ? null : nearestPixels(mask,paper,cardinal);
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext('2d');
  const frame = ctx.createImageData(source.width,source.height);
  const original = new Uint32Array(source.data.buffer);
  const output = new Uint32Array(frame.data.buffer);
  output.set(previous ? new Uint32Array(previous.data.buffer) : original);

  function copyBlock(p, from, image) {
   const to = (Math.floor(p/columns)*source.width+p%columns)*scale;
   const start = (Math.floor(from/columns)*source.width+from%columns)*scale;
   for (let y = 0; y < scale; y++) {
    for (let x = 0; x < scale; x++) output[to+y*source.width+x] = image[start+y*source.width+x];
   }
  }

  const updates = [];
  for (let p = 0; p < size; p++) {
   if (!mask[p] || owner[p] < 0) continue;
   const delay = timing[owner[p]];
   if (!delay) continue;
   if (background) copyBlock(p,background[p],original);
   updates.push({p,delay});
  }
  updates.sort((a,b) => a.delay-b.delay);
  const drawingDuration = Math.max(900,time);
  // Successive reference panels sometimes refine their original construction
  // lines. Blend those remaining differences after the new marks are in place.
  const transitionDuration = previous ? 320 : 0;
  const transition = previous ? ctx.createImageData(source.width,source.height) : null;
  const duration = drawingDuration+transitionDuration;
  let next = 0, active = 0;
  ctx.putImageData(frame,0,0);
  return {
   canvas,
   duration,
   paint(progress) {
    if (progress >= 1) {
     ctx.putImageData(source,0,0);
     return null;
    }
    const elapsed = progress*duration;
    const displayed = next;
    while (next < updates.length && updates[next].delay <= elapsed) {
     const {p} = updates[next++];
     copyBlock(p,p,original);
    }
    if (transition && elapsed > drawingDuration) {
     const mix = (elapsed-drawingDuration)/transitionDuration;
     for (let i = 0; i < frame.data.length; i++) {
      transition.data[i] = frame.data[i]+(source.data[i]-frame.data[i])*mix;
     }
     ctx.putImageData(transition,0,0);
     return null;
    }
    if (next !== displayed) ctx.putImageData(frame,0,0);
    while (active < segments.length && elapsed > segments[active].end) active++;
    const segment = segments[active];
    return segment && elapsed >= segment.start ? penPoint(segment,elapsed) : null;
   }
  };
 };
})();
