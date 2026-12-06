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

 function shapeBounds(points) {
  let left = columns, top = rows, right = 0, bottom = 0;
  for (const p of points) {
   const x = p%columns, y = Math.floor(p/columns);
   left = Math.min(left,x); right = Math.max(right,x);
   top = Math.min(top,y); bottom = Math.max(bottom,y);
  }
  const width = right-left, height = bottom-top;
  return {left,top,right,bottom,x:(left+right)/2,y:(top+bottom)/2,span:Math.hypot(width,height)};
 }

 // A closed form is one stroke even when a construction line crosses it.
 // Walk the faces of the chalk graph to find these loops before pairing the
 // remaining edges into open strokes.
 function closedContours(graph,paths,construction) {
  const guideEdges = new Set();
  const guidePoints = new Uint8Array(size);
  function edgeBetween(p,q) { return graph[p].find(edge => edge.to === q); }
  function crossesContour(path,i) {
   const p = path[i];
   const axis = vector(path[0],path.at(-1));
   const sides = graph[p].filter(edge => edge.to !== path[i-1] && edge.to !== path[i+1])
    .map(edge => vector(p,edge.to)).filter(side => Math.abs(dot(axis,side)) < .8);
   return sides.some((side,a) => sides.slice(a+1).some(other => dot(side,other) < -.5));
  }
  for (const path of paths) {
   if (path.length < 24 || stepDistance(path[0],path.at(-1)) < (path.length-1)*.94) continue;
   let first = -1, last = -1;
   path.forEach((p,i) => {
    if (graph[p].length < 3) return;
    if (first < 0) first = i;
    last = i;
   });
   if (last-first < 9) continue;
   if (first < 3 && last > path.length-4 && !(crossesContour(path,first) && crossesContour(path,last))) continue;
   for (let i = 1; i < path.length; i++) {
    const p = path[i-1], q = path[i];
    guideEdges.add(edgeBetween(p,q));
    guideEdges.add(edgeBetween(q,p));
    guidePoints[p] = guidePoints[q] = 1;
   }
  }
  if (construction) {
   // A hand-drawn guide can be split into several graph paths by a rough
   // crossing. Check horizontal chords directly on the first construction card.
   for (let y = 8; y < rows-8; y++) {
    let start = -1, last = -1;
    function crossesAt(x,dy) {
     for (let offset = -5; offset <= 5; offset++) {
      if (graph[(y+dy)*columns+x+offset]) return true;
     }
     return false;
    }
    function finishChord() {
     if (last-start < 36 || ![-4,4].every(dy => crossesAt(start,dy) && crossesAt(last,dy))) return;
     for (let by = y-1; by <= y+1; by++) {
      for (let x = start; x <= last; x++) {
       const p = by*columns+x;
       for (const edge of graph[p] ?? []) {
        const q = edge.to, qx = q%columns;
        if (qx === x || qx < start || qx > last || Math.abs(Math.floor(q/columns)-y) > 1) continue;
        guideEdges.add(edge);
        guideEdges.add(edgeBetween(q,p));
        guidePoints[p] = guidePoints[q] = 1;
       }
      }
     }
    }
    for (let x = 5; x < columns-5; x++) {
     const p = y*columns+x;
     if (!graph[p-columns] && !graph[p] && !graph[p+columns]) continue;
     if (last < 0 || x-last > 3) { finishChord(); start = x; }
     last = x;
    }
    finishChord();
   }
  }
  const visited = new Set();
  const candidates = [];
  function addLoop(points,divider = []) {
   if (points.length < 22) return;
   let area = 0, length = 0;
   for (let i = 1; i < points.length; i++) {
    const a = points[i-1], b = points[i];
    area += a%columns*Math.floor(b/columns)-b%columns*Math.floor(a/columns);
    length += stepDistance(a,b);
   }
   area = Math.abs(area)/2;
   const compactness = area*4*Math.PI/(length*length);
   if (area >= 26 && compactness >= .17) candidates.push({points,divider,score:area*compactness**2.5});
  }
  graph.forEach((edges,start) => edges.forEach(first => {
   if (guideEdges.has(first) || visited.has(first)) return;
   const boundary = [start];
   const at = new Map([[start,0]]);
   let p = start, edge = first;
   while (!visited.has(edge)) {
    visited.add(edge);
    const q = edge.to;
    const next = graph[q].filter(link => !guideEdges.has(link));
    edge = next[(next.findIndex(link => link.to === p)+1)%next.length];
    p = q;
    if (at.has(p)) {
     const i = at.get(p);
     addLoop([...boundary.slice(i),p]);
     for (const removed of boundary.splice(i+1)) at.delete(removed);
    } else {
     at.set(p,boundary.length);
     boundary.push(p);
    }
   }
  }));

  // When a guide ends right on an outline and was not recognized at the
  // junction, two faces can share the same straight divider. Recover the
  // uninterrupted outer contour from their two complementary sides.
  function edgeId(a,b) { return Math.min(a,b)*size+Math.max(a,b); }
  function outsideArc(points,shared) {
   const n = points.length-1;
   const common = points.slice(0,n).map((p,i) => shared.has(edgeId(p,points[i+1])));
   const starts = common.flatMap((on,i) => !on && common[(i+n-1)%n] ? [i] : []);
   if (starts.length !== 1) return null;
   const arc = [points[starts[0]]];
   for (let i = starts[0]; !common[i]; i = (i+1)%n) arc.push(points[i+1]);
   return arc;
  }
  const faces = candidates.map(({points}) => ({points,edges:new Set(points.slice(1).map((p,i) => edgeId(points[i],p)))}));
  for (let i = 0; i < faces.length; i++) {
   for (let j = i+1; j < faces.length; j++) {
    const a = faces[i], b = faces[j];
    const shared = new Set([...a.edges].filter(edge => b.edges.has(edge)));
    if (shared.size < 18 || shared.size > Math.min(a.edges.size,b.edges.size)*.56) continue;
    const left = outsideArc(a.points,shared), right = outsideArc(b.points,shared);
    if (!left || !right || stepDistance(left[0],left.at(-1)) < shared.size*.88) continue;
    if (left.at(-1) !== right[0]) right.reverse();
    if (left.at(-1) !== right[0] || left[0] !== right.at(-1)) continue;
    const divider = a.points.slice(0,-1).filter((p,i) => shared.has(edgeId(p,a.points[i+1])));
    addLoop([...left,...right.slice(1)],divider);
   }
  }
  const contours = [];
  candidates.sort((a,b) => b.score-a.score);
  for (const {points,divider} of candidates) {
   const edges = points.slice(1).map((q,i) => edgeBetween(points[i],q));
   if (edges.some(edge => edge.used)) continue;
   edges.forEach((edge,i) => {
    edge.used = true;
    edgeBetween(edge.to,points[i]).used = true;
   });
   for (const p of divider) guidePoints[p] = 1;
   contours.push(points);
  }
  return {contours,guidePoints};
 }

 function penRoutes(lines,preferContours = false,construction = false) {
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

  let paths = [];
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

  function traceUnfinished() {
   graph.forEach((edges,p) => {
    if (!edges.length) paths.push([p]);
    for (const edge of edges) {
     if ((!edge.paired || edge.paired.used) && !edge.used) trace(p,edge);
    }
   });
   graph.forEach((edges,p) => edges.forEach(edge => { if (!edge.used) trace(p,edge); }));
  }
  traceUnfinished();
  if (!preferContours) return {paths,guidePoints:null};
  graph.forEach(edges => edges.forEach(edge => { edge.used = false; }));
  const {contours,guidePoints} = closedContours(graph,paths,construction);
  paths = contours;
  traceUnfinished();
  return {paths,guidePoints};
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
 function joinPaths({paths,guidePoints}) {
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
   const closed = points.length > 10 && points[0] === points.at(-1);
   const guide = !closed && !!guidePoints && points.filter(p => guidePoints[p]).length >= points.length*.85;
   return {points,distance,length:distance.at(-1),closed,guide,bounds:shapeBounds(points)};
  }).sort((a,b) => b.length-a.length);
 }

 // Rough chalk can produce two centerlines for the same contour. Give the
 // grit around the main line to that line's brush instead of tracing it again.
 function distinctContours(routes) {
  const directions = new Map();
  const result = [];
  const ordered = [...routes].sort((a,b) => Number(b.closed)-Number(a.closed) || b.length-a.length);
  for (const route of ordered) {
   const {points} = route;
   const tangents = points.map((p,i) => vector(points[Math.max(0,i-2)],points[Math.min(points.length-1,i+2)]));
   let overlap = 0, gap = 0, longestGap = 0;
   for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const x = p%columns;
    let alongside = false;
    for (let dy = -2; dy <= 2 && !alongside; dy++) {
     for (let dx = -2; dx <= 2 && !alongside; dx++) {
      if (x+dx < 0 || x+dx >= columns) continue;
      const direction = directions.get(p+dy*columns+dx);
      alongside = !!direction && Math.abs(dot(direction,tangents[i])) > .8;
     }
    }
    if (alongside) overlap++;
    gap = alongside ? 0 : gap+1;
    longestGap = Math.max(longestGap,gap);
   }
   if (overlap >= points.length*.88 && longestGap <= 4 && !route.guide) continue;
   points.forEach((p,i) => directions.set(p,tangents[i]));
   result.push(route);
  }
  return result;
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

 function traceChanges(routes,mask,change,anchors,assigned,{erase = false, oldOnly} = {}) {
  const pixels = strokePixels(routes,mask,change,assigned,oldOnly);
  const strokes = [];
  routes.forEach((route,r) => {
   const {points,distance,closed,guide,bounds} = route;
   const activeSamples = pixels[r].map(sample => sample.filter(p => anchors[p]).length);
   if (activeSamples.reduce((sum,n) => sum+n,0) < 3) return;
   // Keep the entire loop or open contour together. Trim only the unchanged
   // ends of a line from an earlier card, never interrupt it in the middle.
   const first = closed ? 0 : activeSamples.findIndex(n => n > 0);
   const last = closed ? points.length-1 : activeSamples.findLastIndex(n => n > 0);
   const length = distance[last]-distance[first];
   if (erase && length < 7) return;
   const blocks = pixels[r].slice(first,last+1);
   for (const sample of blocks) for (const p of sample) assigned[p] = 1;
   strokes.push({
    points:points.slice(first,last+1),
    distance:distance.slice(first,last+1).map(d => d-distance[first]),
    blocks,erase,length,closed,guide,bounds,
    duration:Math.max(length < 7 ? 100 : 145,length*7.6)
   });
  });
  return strokes;
 }

 function orderStrokes(strokes,span) {
  const stages = [[],[],[]];
  for (const stroke of strokes) {
   const size = stroke.bounds.span;
   const band = stroke.guide ? 1 : size >= span*.30 ? 0 : size >= span*.13 ? 1 : 2;
   stroke.stage = band;
   stages[band].push(stroke);
  }
  stages[0].sort((a,b) => (b.bounds.span*(b.closed ? 1.28 : 1))-(a.bounds.span*(a.closed ? 1.28 : 1)));
  stages[1].sort((a,b) => Number(a.guide)-Number(b.guide) || Number(b.closed)-Number(a.closed) || b.bounds.span-a.bounds.span);
  // Finish all the details in one spot before moving to a different area.
  stages[2].sort((a,b) => Math.floor(a.bounds.y/18)-Math.floor(b.bounds.y/18) || a.bounds.x-b.bounds.x);
  const ordered = [];
  function finishesForm(form,stroke) {
   if (form.closed || stroke.closed || stroke.guide) return false;
   const {left,top,right,bottom,span} = form.bounds;
   const margin = Math.max(12,span*.16);
   const inForm = stroke.points.filter(p => {
    const x = p%columns, y = Math.floor(p/columns);
    return x >= left-margin && x <= right+margin && y >= top-margin && y <= bottom+margin;
   });
   if (inForm.length < stroke.points.length*.85) return false;
   return [stroke.points[0],stroke.points.at(-1)].some(end => form.points.some(p => stepDistance(end,p) <= 7));
  }
  // Some forms really have several strokes or a break in their raster lines.
  // Finish their neighboring arcs while still on that part of the drawing.
  while (stages[0].length) {
   const form = stages[0].shift();
   ordered.push(form);
   for (const pool of [stages[0],stages[1]]) {
    for (let i = 0; i < pool.length;) {
     if (!finishesForm(form,pool[i])) { i++; continue; }
     const [rest] = pool.splice(i,1);
     rest.stage = 0;
     ordered.push(rest);
    }
   }
  }
  for (const stage of stages.slice(1)) {
   let previous;
   while (stage.length) {
    let index = 0;
    if (previous?.stage === 2) {
     let closest = 15;
     for (let i = 0; i < stage.length; i++) {
      const {x,y} = stage[i].bounds;
      const gap = Math.hypot(x-previous.bounds.x,y-previous.bounds.y);
      if (gap >= closest) continue;
      closest = gap;
      index = i;
     }
    }
    [previous] = stage.splice(index,1);
    ordered.push(previous);
   }
  }
  return ordered;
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
   // Carry forward whole shapes. Matching short stretches creates a broken
   // outline before the pen has even started to draw the new part.
   if (present.filter(Boolean).length < points.length*.84) continue;
   let gap = 0, longestGap = 0;
   for (const match of present) {
    gap = match ? 0 : gap+1;
    longestGap = Math.max(longestGap,gap);
   }
   if (longestGap > 12) continue;
   for (const p of points) shared[p] = 1;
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
  function smooth(i) {
   const before = points[Math.max(0,i-1)], at = points[i], after = points[Math.min(i+1,points.length-1)];
   return {
    x:(before%columns+at%columns*4+after%columns)/6,
    y:(Math.floor(before/columns)+Math.floor(at/columns)*4+Math.floor(after/columns))/6
   };
  }
  const next = Math.min(sample+1,points.length-1);
  const a = smooth(sample), b = smooth(next);
  const part = next === sample ? 0 : (traveled-stroke.distance[sample])/(stroke.distance[next]-stroke.distance[sample]);
  const x = a.x+(b.x-a.x)*part;
  const y = a.y+(b.y-a.y)*part;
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
  const routes = targetLines ? distinctContours(joinPaths(penRoutes(targetLines,true,index === 0))) : [];
  const oldLines = previousInk && !colored ? centerlines(closeChalkGaps(previousInk)) : null;
  const shared = oldLines ? reusedLinePixels(oldLines,targetLines,routes,lineMask,change,assigned) : [];
  const oldOnly = oldMask && oldMask.map((value,p) => value && !drawMask[p]);
  const lineEdits = outlines.map((value,p) => value && change[p] >= visibleChange);
  const mainBounds = routes.length ? shapeBounds(routes.flatMap(route => route.points)) : {span:0};
  const strokes = orderStrokes(traceChanges(routes,lineMask,change,lineEdits,assigned,{oldOnly}),mainBounds.span);
  // Lift old guides that have no replacement under the pencil strokes.
  const gone = oldOnly && previousInk.map((value,p) => value && oldOnly[p] && change[p] >= visibleChange);
  const erasures = gone && oldLines ? traceChanges(joinPaths(penRoutes(oldLines)),oldOnly,change,gone,assigned,{erase:true}) : [];
  // Each dense chalk core or contiguous color area fills as a distinct shape.
  const colorRegions = colored ? regions(mask,family).filter(region => region.length >= 14 &&
   region.some(p => change[p] >= visibleChange)).slice(0,20) : null;
  const fills = fillMask ? fillChanges(fillMask,colorRegions ?? cores,change,assigned) : [];
  for (const erase of erasures) erase.stage = 3;
  for (const fill of fills) fill.stage = colored ? 5 : 4;
  const segments = [...strokes,...erasures,...fills];
  if (shared.length) segments.unshift({pixels:shared,duration:260,stage:-1});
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
  for (let i = 0; i < segments.length; i++) {
   const segment = segments[i];
   segment.start = time;
   segment.end = time+segment.duration;
   const next = segments[i+1];
   const phaseBreak = next && next.stage !== segment.stage;
   time = segment.end+(phaseBreak ? 330 : segment.points && segment.stage < 2 ? 110 : 75);
  }
  const finishAt = time;
  const finishDuration = refinements.length ? 280 : 0;
  const duration = Math.max(450,finishAt+finishDuration);
  let current = 0, sample = 0;
  let showBadge = !!previous && badgeRight > 0 && badgeBottom > 0;
  ctx.putImageData(frame,0,0);
  const phaseNames = ['Stora former','Mindre former','Detaljer','Sudda hjälplinjer','Skuggning','Färgläggning'];
  return {
   canvas,
   duration,
   get phase() {
    return phaseNames[segments[current]?.stage] ?? '';
   },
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
