"use strict";
const clamp = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a)),
  mix = (a, b, t) => a + (b - a) * t,
  { sin, cos, PI, abs, sqrt, hypot, floor, round, min, max } = Math,
  TAU = 2 * PI;
function rng(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const levels = ["● Mycket lätt", "■ Lätt", "▲ Medel", "◆ Expert"],
  colors = ["#12986b", "#2172c8", "#d24039", "#222d39"],
  aids = ["Lär mig", "Vanlig", "Expert"],
  weathers = ["Klar dag", "Morgonsol", "Eftermiddag", "Solnedgång", "Snöfall", "Kväll", "Norrsken"],
  modes = ["Portåkning", "Spårjakt", "Park", "Storslalom", "Störtlopp", "Slalom"],
  explain = [
    "Sväng mellan flaggorna. Två sekunder extra per miss.",
    "Följ spåren i ordning. Långa sviter ger extra poäng.",
    "Sikta på hoppen. Håll en riktning i luften och landa rakt.",
    "Planera nästa sväng. Två sekunder extra per miss.",
    "Sök den snabbaste linjen genom alla blå bågar.",
    "Växla kant tidigt. Två sekunder extra per miss.",
  ];
const bases = [
  ["Mjukstarten", 360, 0, 8, 0, 0, 2, 6, 16, 23, 48],
  ["Björkstigen", 520, 1, 12, -260, 1, 2.4, 16, 15, 0, 0],
  ["Vågängen", 460, 2, 5, 260, 0, 1.7, 11, 15, 0, 0],
  ["Solryggen", 1200, 3, 22, 130, 2, 3.8, 24, 17, 62, 121],
  ["Kvarnfallet", 840, 1, 16, -390, 4, 3.3, 25, 17, 0, 0],
  ["Liftparken", 720, 2, 5, 390, 1, 2.6, 18, 16, 0, 0],
  ["Ravinsvängen", 1050, 3, 26, -520, 2, 5.1, 21, 15, 55, 104],
  ["Kopparbranten", 1480, 4, 6, 520, 3, 4.2, 31, 18, 69, 117],
  ["Norrskensparken", 950, 2, 6, 650, 6, 3.1, 17, 17, 0, 0],
  ["Korpnålen", 980, 5, 34, -650, 0, 5.4, 20, 13, 51, 101],
  ["Iskatedralen", 1350, 1, 24, -130, 1, 4.1, 28, 16, 0, 0],
  ["Kungslinjen", 2150, 4, 10, 780, 3, 6.4, 29, 19, 89, 143],
];
function ground(x, z) {
  let p = max(0, z),
    g = 0.128 * p + 0.000084 * p * p;
  return (
    g +
    clamp(p / 110) *
      (sin(x * 0.012 + p * 0.008) * 3.2 +
        sin(x * 0.026 - p * 0.012) * 1.3 +
        sin(p * 0.033 + x * 0.002) * 1.28 +
        sin(p * 0.057 + x * 0.01) * 0.36) +
    clamp(p / 500) * sin(x * 0.018) * 5.1 -
    clamp(-z / 180) * 3
  );
}
function slope(x, z) {
  return (ground(x, z + 1) - ground(x, z - 1)) * 0.5;
}
function pointLine(nodes, z) {
  let i = 1;
  while (i < nodes.length - 1 && nodes[i][1] > z) i++;
  let [x1, z1] = nodes[i - 1],
    [x2, z2] = nodes[i],
    u = clamp((z1 - z) / (z1 - z2)),
    a = nodes[max(0, i - 2)],
    b = nodes[min(nodes.length - 1, i + 1)];
  return (
    mix(x1, x2, u * u * (3 - 2 * u)) +
    u * (1 - u) * (z1 - z2) * (((1 - u) * (x2 - a[0])) / (a[1] - z2) - (u * (b[0] - x1)) / (z1 - b[1]))
  );
}
function course(id, data, nodes = null) {
  let [name, goal, type, n, x, w, f, amp, width, fast, slow] = data,
    level = nodes ? 0 : floor(id / 3);
  let c = {
    id,
    name,
    type,
    n,
    x,
    w,
    width,
    level,
    fast,
    slow,
    nodes,
    events: [],
    props: [],
    end: nodes ? nodes.at(-1)[1] : 10,
  };
  c.mid = (z) => {
    if (nodes) return pointLine(nodes, z);
    let u = clamp((z - c.end) / c.size);
    return (
      x +
      amp *
        (sin(PI * f * u + id) * 0.74 + 0.26 * sin(PI * (f * 1.83) * u + id * 0.43)) *
        clamp(7 * u) *
        clamp((1 - u) * 7)
    );
  };
  c.size = nodes ? nodes[0][1] - c.end : goal;
  for (let l = 0; l < 4; l++) {
    let h = c.end,
      old = c.mid(h),
      len = 0,
      steps = Math.ceil(c.size / 2);
    for (let i = 1; i <= steps; i++) {
      let z = c.end + (c.size * i) / steps,
        b = c.mid(z);
      len += hypot(b - old, z - h, ground(b, z) - ground(old, h));
      old = b;
      h = z;
    }
    c.len = round(len);
    if (!nodes && l < 3) c.size *= goal / len;
  }
  c.start = c.size + c.end;
  c.drop = round(ground(c.mid(c.start), c.start) - ground(c.mid(c.end), c.end));
  c.tangent = (z) => (c.mid(z - 1) - c.mid(z + 1)) / 2;
  c.fork = (z) =>
    [3, 4, 5, 10, 11].includes(id)
      ? sin(PI * clamp(((c.start - z) / c.size - 0.49) / 0.29)) ** 2 * min(c.width * 0.76, 12)
      : 0;
  for (let j = 0; j < n; j++) {
    const t = (j + 1) / (n + 1),
      z = c.start - c.size * t,
      split = type === 1 || id === 5 ? c.fork(z) : 0,
      side = j % 2 ? 1 : -1;
    let off = type === 4 ? 0 : type === 2 ? 0 : side * (id == 0 ? 3.9 : id == 9 ? 4.6 : level == 3 ? 5.4 : 5);
    let e = {
      z,
      x: c.mid(z) + (split > 1 ? -split : off),
      i: j,
      r: type == 4 ? 8 : type == 2 ? 4.65 : type == 1 ? 3.8 : [4.8, 4, 3.75, 3.55][level],
      alt: split > 1 ? c.mid(z) + split : null,
    };
    if (type == 2) {
      e.kind = j == 1 || (id == 8 && j == 3) ? "box" : "hopp";
      if (id === 5 && e.alt) e.kind = "box";
    }
    c.events.push(e);
  }
  if (id == 3 || id == 11)
    for (let t of [0.598, 0.675]) {
      let z = c.start - c.size * t;
      c.props.push({ z, x: c.mid(z) + c.fork(z), kind: t < 0.6 && id == 3 ? "box" : "hopp", r: 3.3 });
    }
  return c;
}
const runs = bases.map((d, i) => course(i, d));
const medal = (p) =>
  p >= 1000 ? "Perfekt" : p >= 850 ? "Guld" : p >= 650 ? "Silver" : p >= 400 ? "Brons" : "I mål";
function penalty(c, r) {
  return c.type === 0 || c.type === 3 || c.type === 5 ? 2 * r.miss : 0;
}
function points(c, r) {
  const n = c.n;
  if (c.type === 1) return round(800 * clamp(r.hit / n) + 200 * clamp(r.best / n));
  if (c.type === 2)
    return round(600 * clamp(r.style / n) + 250 * clamp(r.landing / n) + 150 * clamp(r.tricks.length / 3));
  if (!n) return 0;
  let t = clamp((c.slow - r.time - penalty(c, r)) / (c.slow - c.fast));
  return round(c.type === 4 ? 1000 * t : 600 * clamp(r.hit / n) + 400 * t);
}
const cupValue = (c, p) => round(p * (1 + c.level * 0.5));
function newRace(c, section = 0) {
  let z = c.start - section * c.size;
  return {
    z,
    x: c.mid(z),
    speed: 3,
    vx: 0,
    time: 0,
    turn: 0,
    lean: 0,
    air: 0,
    vy: 0,
    jump: 0,
    spin: 0,
    impact: 0,
    fall: 0,
    rail: 0,
    peak: 0,
    next: c.events.filter((e) => e.z > z).length,
    section,
    hit: 0,
    miss: 0,
    combo: 0,
    best: 0,
    style: 0,
    landing: 0,
    tricks: [],
    splits: [],
    samples: [],
    last: -1,
    done: false,
    used: [],
    rot: 0,
  };
}
function advance(r, c, dt, key, help, mode, emit) {
  if (r.done) return;
  let active = mode !== "free" && mode !== "custom",
    steer = key.steer || 0;
  let prevZ = r.z,
    prevX = r.x,
    sp = r.speed,
    s = c.mid(r.z),
    u = c.tangent(r.z),
    pos = r.x - s,
    grade = slope(r.x, r.z);
  let ev = c.events[r.next],
    assist = help == 0 ? 0.82 : help == 1 ? 0.57 : 0;
  if (r.fall > 0) {
    r.fall = max(0, r.fall - dt);
    steer = 0;
    sp = 2;
  }
  let automatic = u * sp;
  if (ev && active && help === 0 && abs(steer) < 0.06) {
    let d = r.z - ev.z;
    if (d < 45)
      automatic += clamp((ev.x - c.mid(ev.z)) * (c.type === 2 ? 0.94 : 0.5), -9, 9) * clamp((45 - d) / 23);
  }
  let wish = steer * (6.6 + sp * 0.41);
  if (!steer) wish += assist * (automatic - pos * (help === 0 ? 0.89 : 0.35));
  let onSnow = r.air <= 0;
  if (r.rail > 0) {
    r.rail -= dt;
    wish *= 0.19;
    r.balance += dt * (steer * 0.9 + sin(r.time * 4) * 0.35) * (help / 2);
  }
  r.vx = mix(r.vx, clamp(wish, -sp * 0.83, sp * 0.83), clamp(dt * (onSnow ? 5.8 : 1.55)));
  if (onSnow) {
    let target = [13.65 + c.level * 2.25, 24 + c.level * 2, 32][help];
    sp +=
      dt *
      ((9.81 * grade) / sqrt(1 + grade * grade) +
        0.75 -
        0.006 * sp * sp -
        0.6 * abs(steer) ** 2 -
        (key.brake ? 13 : 0) -
        max(0, sp - target) * 3);
  }
  sp = clamp(sp, key.brake ? 0 : 2, 37);
  r.speed = sp;
  r.peak = max(r.peak, sp);
  r.time += dt;
  r.z -= dt * sp;
  r.x += r.vx * dt;
  let diff = r.x - c.mid(r.z),
    limit = c.width - 1.6;
  if (abs(diff) > limit) {
    r.x = c.mid(r.z) + Math.sign(diff) * limit;
    r.speed *= Math.pow(0.38, dt);
    r.vx = u * sp - Math.sign(diff) * 2;
    if (help == 2 && sp > 17 && !r.fall) {
      r.fall = 0.6;
      emit("fall", "Hitta balansen!");
    }
  }
  r.lean = mix(r.lean, clamp(steer * 0.8 + r.vx * 0.052, -1, 1), dt * 6);
  r.turn = mix(r.turn, Math.atan2(r.vx, max(3, sp)), dt * 6);
  r.impact = max(0, r.impact - 3.7 * dt);
  if (key.jump && onSnow && !r.fall) {
    r.vy = 4.2;
    r.air = 0.01;
    r.rot = 0;
    emit("jump", "");
  }
  key.jump = false;
  if (r.air > 0) {
    r.vy -= 9.81 * dt;
    r.air += r.vy * dt;
    r.rot += steer * dt * 5.5;
    r.spin = r.rot * clamp((r.vy + 4) / 4) + TAU * round(r.rot / TAU) * (1 - clamp((r.vy + 4) / 4));
    if (r.air <= 0) {
      r.air = 0;
      r.vy = 0;
      r.impact = 0.85;
      r.spin = 0;
      emit("land", "");
    }
  }
  if (ev && prevZ >= ev.z && r.z < ev.z) {
    let x = mix(prevX, r.x, (prevZ - ev.z) / (prevZ - r.z)),
      dx = abs(x - ev.x),
      alt = ev.alt != null && abs(x - ev.alt) < dx;
    if (alt) dx = abs(x - ev.alt);
    const ok = dx <= ev.r;
    if (c.type === 4 && !ok && active) {
      r.z = ev.z + 11;
      r.x = c.mid(r.z);
      r.vx = 0;
      r.speed = 5;
      emit("miss", "Genom den blå bågen!");
      return;
    }
    r.next++;
    if (ok) {
      r.hit++;
      r.combo++;
      r.best = max(r.best, r.combo);
      if (c.type === 2) {
        let box = ev.kind === "box" && !alt;
        r.balance = 0;
        r.test = { box, z: r.z, steer: abs(steer), angle: 0, side: steer };
        if (box) {
          r.rail = 0.62;
          r.vy = 0;
          r.air = 0;
        } else {
          r.vy = 5 + c.level * 0.6;
          r.air = 0.08;
          r.rot = 0;
        }
        emit("jump", box ? "Balansera!" : "Sväng i luften!");
      } else if (active) emit("hit", c.type == 1 ? r.combo + " i rad!" : "");
    } else if (active) {
      r.miss++;
      r.combo = 0;
      emit("miss", c.type === 1 ? "Ny svit!" : c.type === 2 ? "Förbi" : "+2 sek");
    }
  }
  if (r.test) {
    let v = r.test;
    v.angle += dt * abs(steer);
    v.steer = max(abs(steer), v.steer);
    if (v.box ? r.rail <= 0 : r.air <= 0) {
      let a = v.box ? abs(r.balance) * 4.7 : abs(r.rot - TAU * round(r.rot / TAU)) * (help * 0.46);
      let level = v.angle > 0.34 ? 2 : v.steer > 0.23 ? 1 : 0;
      let name = v.box
        ? "Box"
        : level == 2
          ? r.rot < 0
            ? "Vänstersnurr"
            : "Högersnurr"
          : level == 1
            ? "Stilgrepp"
            : "Rakt hopp";
      if (a > 2.3 || r.fall) {
        r.fall = 0.6;
        emit("fall", "Försök igen!");
      } else {
        r.style += [0.6, 0.8, 1][level];
        r.landing += a < 1.15 ? 1 : 0.5;
        if (!r.tricks.includes(name)) r.tricks.push(name);
        emit("hit", name + (a < 1.15 ? " • Snyggt!" : " • Nära!"));
      }
      r.test = null;
    }
  }
  for (let e of c.props)
    if (prevZ >= e.z && r.z < e.z && abs(r.x - e.x) < e.r) {
      if (e.kind === "box") {
        r.balance = 0;
        r.rail = 0.5;
      } else {
        r.air = 0.04;
        r.vy = 5.6;
        r.rot = 0;
      }
    }
  if (r.z < c.start - (c.size * (r.splits.length + 1)) / 4 && r.splits.length < 3)
    r.splits.push(r.time + penalty(c, r));
  if (r.time - r.last > 0.079) {
    r.samples.push(
      [r.time, r.x, r.z, r.air, r.lean, r.turn, r.spin, r.rail].map((v) => round(v * 100) / 100),
    );
    r.last = r.time;
  }
  if (r.z <= c.end) {
    r.done = true;
    r.z = c.end;
  }
}
