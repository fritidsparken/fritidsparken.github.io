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
  modes = ["Portåkning", "Spårjakt", "Slopestyle", "Storslalom", "Störtlopp", "Slalom"],
  explain = [
    "Sväng mellan flaggorna. Två sekunder extra per miss.",
    "Följ spåren i ordning. Långa sviter ger extra poäng.",
    "Sikta på hoppen. Håll en riktning i luften och landa rakt.",
    "Planera nästa sväng. Två sekunder extra per miss.",
    "Sök den snabbaste linjen genom alla blå bågar.",
    "Växla kant tidigt. Två sekunder extra per miss.",
  ];
const bases = [
  ["Mjukstarten", 360, 0, 8, 0, 0, 2, 6, 16, 26, 48],
  ["Björkstigen", 520, 1, 12, -260, 1, 2.4, 16, 15, 0, 0],
  ["Vågängen", 460, 2, 7, 260, 0, 1.7, 11, 15, 0, 0],
  ["Solryggen", 1200, 3, 22, 130, 2, 3.8, 24, 17, 69, 121],
  ["Kvarnfallet", 840, 1, 16, -390, 4, 3.3, 25, 17, 0, 0],
  ["Liftparken", 720, 2, 5, 390, 1, 2.6, 18, 16, 0, 0],
  ["Ravinsvängen", 1050, 3, 26, -520, 2, 5.1, 21, 15, 55, 104],
  ["Kopparbranten", 1480, 4, 6, 520, 3, 4.2, 31, 18, 42, 84],
  ["Norrskensparken", 950, 2, 6, 650, 6, 3.1, 17, 17, 0, 0],
  ["Korpnålen", 980, 5, 34, -650, 0, 5.4, 20, 13, 51, 101],
  ["Iskatedralen", 1350, 1, 24, -130, 1, 4.1, 28, 16, 0, 0],
  ["Kungslinjen", 2150, 4, 10, 780, 3, 6.4, 29, 19, 63, 117],
];
function ground(x, z) {
  let p = max(0, z),
    g = 0.146 * p + 0.000084 * p * p;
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
    return x + spline(paths[id], 1 - (z - c.end) / c.size);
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
      r: type == 4 ? 6.1 : type == 2 ? 4.65 : type == 1 ? 3.8 : [4.8, 4, 3.75, 3.55][level],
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
("use strict");
// Coordinates for each run, measured from the top. Horizontal spans, berms,
// transitions and landing hills are sampled by the ski contacts and mesh builder.
const paths = [
  [0, 2, 9, 10, 3, -4, -1, 0],
  [32, 18, 8, 16, 24, 17, -4, -24, -27, -12, 0],
  [-23, -18, -6, 5, 8, 6, -6, -12, -6, 1, 0],
  [-28, -11, 11, 26, 34, 32, 1, -29, -34, -18, 0, 9, 13, 9, 2, 0],
  [-37, -23, 10, 30, 18, -8, -14, -8, 0, 9, 24, 16, -3, -14, 0],
  [30, 25, 11, 6, 12, 29, 25, 4, -21, -32, -29, -19, -12, 0, 8, 4, 0],
  [-35, -26, -35, -16, 9, 35, 41, 20, -7, -13, 4, 21, 14, -17, -32, -22, 0],
  [-38, -15, 8, 32, 46, 24, -14, -37, -41, -30, -16, 11, 38, 19, -9, -18, 0],
  [34, 8, -20, -34, -27, -13, 3, 21, 24, 4, -8, -4, 1, -7, -17, -15, -7, 0],
  [8, 1, 13, 22, 10, -16, -25, -7, 9, 0, -13, -5, 14, 20, 7, 0],
  [-36, -19, 10, 34, 28, 8, -13, -32, -16, 9, 26, 15, -18, -21, -13, -7, 0],
  [38, 4, -37, -52, -18, 45, 75, 46, 0, -44, -47, 0, 32, 16, -21, -28, 3, 19, 3, 0],
];
function spline(arr, u) {
  let d = clamp(u) * (arr.length - 1),
    i = min(arr.length - 2, floor(d)),
    t = d - i,
    b = arr[i],
    c = arr[i + 1],
    a = arr[max(i - 1, 0)],
    e = arr[min(arr.length - 1, i + 2)];
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - e + t * (3 * (b - c) + e - a)));
}
function smooth(q) {
  q = clamp(q);
  return q * q * (3 - 2 * q);
}
function design(c) {
  c.features = [];
  c.sideways = [];
  let id = c.id;
  const put = (d, offset, r, h, L, kind = "hopp", len = 10, bow = 0) => {
    let z = c.start - d;
    let a = { z, x: c.mid(z) + offset, offset, r, h, L, kind, len, bow };
    c.features.push(a);
    return a;
  };
  const park = (d, o, w, h, L, kind = "hopp", alt = null, len = 10, bow = 0) => {
    let a = put(d, o, w, h, L, kind, len, bow);
    a.i = c.events.length;
    if (alt) {
      a.other = put(d, ...alt);
      a.alt = a.other.x;
    }
    c.events.push(a);
  };
  if ([2, 5, 8].includes(id)) {
    c.events = [];
    if (id === 5) {
      park(57, 0, 11, 0.82, 8, "våg");
      park(88, 0, 11, 1.05, 9, "våg");
      park(153, -5, 3.25, 1.15, 7, "box", [5, 5, 4.1, 13], 22);
      park(279, -5, 1.35, 1.52, 8, "rail", [4, 2.35, 1.25, 7, "box", 28, 4], 31, -2.6);
      park(409, -5, 5.65, 7.8, 19, "hopp", [6, 4.4, 3.8, 14]);
      park(550, -5, 1.45, 1.74, 8, "rail", [5, 4.6, 3.0, 12], 36, 2);
      put(612, 5, 4.6, 3.3, 11);
    } else if (id === 2) {
      for (let d of [52, 81, 110, 139]) park(d, 0, 9, 0.72 + (d - 50) * 0.005, 7, "våg");
      park(187, -4, 4, 0.78, 6, "box", [4.6, 4, 2.25, 10], 16);
      park(255, 0, 5, 2.55, 10, "hopp", [-8, 1.35, 1, 7, "rail", 18]);
      park(355, 0, 7, 4.35, 14);
    } else {
      park(89, 0, 8, 4.7, 14);
      park(178, -4, 1.4, 1.75, 8, "rail", [4.2, 2, 1.28, 7, "box", 32, 5], 34, -3);
      park(282, 2, 6, 5.85, 16);
      park(405, -4, 4.4, 4.5, 15, "hopp", [6, 5.3, 8.6, 20]);
      park(586, 0, 1.38, 1.8, 9, "rail", [-7, 3.8, 4.2, 13], 41, 5);
      park(696, 0, 7, 6.4, 17);
      park(812, 0, 7, 7.3, 19);
    }
    c.n = c.events.length;
  } else {
    let gaps = c.events.map((e, i) => 1 + 0.25 * sin(i * 1.73 + id) + 0.16 * cos(i * 0.8)),
      total = gaps.reduce((a, b) => a + b, 1),
      p = 0;
    for (let e of c.events) {
      p += gaps[e.i];
      let z = (e.z = c.start - (c.size * p) / total);
      let d = c.type === 1 ? c.fork(z) : 0,
        side = e.i % 2 ? 1 : -1;
      e.x =
        c.mid(z) +
        (d > 2
          ? -d
          : c.type === 4
            ? side * (e.i % 3 === 1 ? 7.4 : 3.4)
            : side * (id == 0 ? 3.4 : 4.7) + sin(e.i * 0.78) * 1.5);
      e.alt = d > 2 ? c.mid(z) + d : null;
    }
    c.props = [];
    if (id === 3) {
      put(c.size * 0.581, 10, 2, 0.6, 6, "box", 9);
      put(c.size * 0.683, 10, 4, 3.3, 11);
    }
    if (id === 11 || id === 4) put(c.size * 0.655, 9, 4.35, id === 11 ? 4.7 : 2.26, 12);
    if (id === 7) for (let f of [0.227, 0.255, 0.615, 0.79]) put(c.size * f, 0, 12, 1.65, 13, "våg");
  }
  if (c.type === 4)
    c.boosts = c.events
      .map((e, i) => {
        const z = e.z + 57;
        return { z, x: c.mid(z) + (i % 2 ? 4 : -4) };
      })
      .filter((b) => b.z < c.start - 18);
  return c;
}
function railX(c, a, z) {
  return c.mid(z) + a.offset + a.bow * sin(clamp((a.z - z) / a.len) * PI);
}
function railHeight(c, a, z) {
  return (
    ground(railX(c, a, z), z) +
    a.h +
    (a.kind === "rail" ? 1.8 : 0.65) * sin(PI * clamp((a.z - z) / a.len)) ** 2
  );
}
function snowSection(a, s) {
  if (a.kind === "våg") return abs(s) > a.L ? 0 : a.h * (1 + cos((PI * s) / a.L)) * 0.5;
  if (s < 0) return a.h * clamp(1 + s / a.L) ** 2.1;
  if (a.kind !== "hopp") return a.h * (1 - smooth(s / 2.5));
  let table = a.h * 1.62;
  return a.h * (1 - 0.18 * smooth(s / table) - 0.82 * smooth((s - table) / (4.5 * a.h + 5)));
}
function surface(c, x, z) {
  let y = ground(x, z);
  if (!c) return y;
  if (c.powder) y += 0.16 * sin(x * 0.59 + z * 0.31) + 0.17 * cos(z * 0.45);
  let dx = x - c.mid(z),
    q = (c.start - z) / c.size,
    edge = abs(dx) / c.width;
  if (c.pipe) {
    let k = max(0, abs(dx) - 3.6) / 7;
    return y + min(5.5, 4.95 * k ** 2.48) * smooth(q * 16) * smooth((1 - q) * 12);
  }
  let curve = c.tangent(z - 5) - c.tangent(z + 5);
  let bank =
    (clamp(-curve * dx * 0.12, -0.14, 0.2) * dx) / 2 + max(0, edge - 0.5) ** 2 * (c.id === 5 ? 9 : 4);
  y += max(-0.03, bank) * smooth(q * 21) * smooth((1 - q) * 14);
  if (c.id === 5 && q > 0.22 && q < 0.36)
    y += smooth((q - 0.22) * 20) * smooth((0.36 - q) * 20) * 3.1 * smooth((-dx - 3) / 10);
  if (c.id === 3) y += 4.2 * Math.exp(-((q - 0.432) ** 2) / 0.0019);
  let m = 0;
  for (let a of c.features || []) {
    let s = a.z - z;
    if (s < -a.L || s > max(a.L, 6.2 * a.h + 5)) continue;
    let lateral = abs(dx - a.offset),
      mask = 1 - smooth((lateral - a.r + 0.42) / min(2.7, a.r * 0.75 + 1));
    m = max(m, mask * snowSection(a, s));
  }
  return y + m;
}
function extras(c) {
  if (!c.features) c.features = [];
  c.features = c.features.filter((a) => !a.custom);
  for (let a of c.props || [])
    c.features.push({
      ...a,
      offset: a.x - c.mid(a.z),
      h: a.h || (a.kind === "box" ? 0.61 : 2.9),
      L: a.kind === "box" ? 5 : 10,
      len: a.len || 10,
      bow: 0,
      custom: true,
    });
}

const runs = bases.map((d, i) => design(course(i, d)));
const medal = (p) =>
  p >= 1000 ? "Perfekt" : p >= 850 ? "Guld" : p >= 650 ? "Silver" : p >= 400 ? "Brons" : "I mål";
function penalty(c, r) {
  return c.type === 0 || c.type === 3 || c.type === 5 ? 2 * r.miss : 0;
}
function points(c, r) {
  const n = c.n;
  if (!n) return 0;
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
  let steer = key.steer || 0,
    prevX = r.x,
    prevZ = r.z,
    y = surface(c, r.x, r.z),
    sp = r.speed,
    u = c.tangent(r.z),
    lat = r.x - c.mid(r.z),
    on = !r.air,
    ev = c.events[r.next],
    active = !["free", "custom", "powder"].includes(mode);
  r.turbo = max(0, (r.turbo || 0) - dt);
  r.impact = max(0, r.impact - 3.6 * dt);
  if (r.fall) {
    r.fall = max(0, r.fall - dt);
    sp = 3;
    steer = 0;
  }
  r.crouch = clamp((r.crouch || 0) + dt * (key.held && on ? 2.45 : -5));
  let angle = r.heading ?? Math.atan(u),
    aim = steer * 1.03,
    edge = Math.sign(lat) * max(0, abs(lat) - c.width + 4);
  if (!r.flip && !steer && help < 2) aim = Math.atan(c.tangent(r.z - 4) - lat * (help ? 0.019 : 0.063));
  if (c.pipe) aim = steer * 1.18;
  let ride = r.rail > 0;
  if (on && !ride) {
    let a = clamp((aim - angle) * 4, -1.82, 1.82) - 0.74 * edge;
    if (c.pipe) a -= Math.sign(lat) * max(0, abs(lat) - 4) * 0.39;
    angle = clamp(angle + a * dt, -1.27, 1.27);
  }
  let vx = sin(angle),
    vz = cos(angle);
  let gradient = (surface(c, r.x + vx * 0.16, r.z - vz * 0.16) - y) / 0.16;
  if (on) {
    let drive = ride ? slope(r.x, r.z) : -gradient;
    let downhill = c.type === 4;
    let cap = downhill
      ? [38, 42, 46][help] + (r.turbo ? 6 : 0)
      : [15 + c.level * 2.7, 23 + c.level * 2, 36][help];
    sp +=
      dt *
      ((9.81 * drive) / sqrt(1 + drive * drive) +
        (sp < 7 ? 3.7 : 0.34) -
        (downhill ? 0.00165 : 0.0039) * sp * sp +
        (downhill ? 1.16 : 0) -
        0.34 * abs(steer) -
        (key.brake ? 13 : 0) -
        max(0, sp - cap) * 3 -
        abs(edge) * 1.25 -
        (c.powder ? 0.54 : 0));
  }
  sp = r.speed = clamp(sp, key.brake ? 0 : 3, c.type === 4 ? 47 : 37);
  r.peak = max(r.peak, sp);
  r.vx = vx * sp;
  r.z -= vz * sp * dt;
  r.x += r.vx * dt;
  r.time += dt;
  r.heading = angle;
  r.turn = mix(r.turn, angle, dt * 11);
  r.lean = mix(r.lean, clamp(steer * 0.74 + angle * 0.65, -1, 1), dt * 6);
  let diff = r.x - c.mid(r.z);
  if (abs(diff) > c.width - 1 && on) {
    r.heading = Math.atan(u) - Math.sign(diff) * 0.45;
    r.speed *= 0.96;
    r.x = mix(r.x, c.mid(r.z) + Math.sign(diff) * (c.width - 1), 0.2);
  }
  let ny = surface(c, r.x, r.z);
  function takeoff(v) {
    r.air = 0.002;
    r.rot = 0;
    r.vy = v;
    r.grabTime = 0;
    r.flip = 0;
    r.flipAngle = 0;
    r.cork = 0;
    r.flips = 0;
    r.wasBrake = !!key.brake;
    r.entrySwitch = r.switch;
    r.originZ = r.z;
    r.airT = 0;
    r.high = 0;
    r.rail = 0;
    emit("jump", "");
  }
  function judge(bad, shaky) {
    if (c.pipe && r.airT > 0.22) r.test = { box: false };
    if (!r.test) return;
    let b = r.test.box,
      deg = abs(round(r.rot / PI)) * 180,
      held = r.grabTime > 0.14;
    let name = b
      ? r.test.side
        ? "Tvärglid"
        : "Boxglid"
      : deg
        ? deg + "°" + (held ? " med grepp" : "")
        : held
          ? r.grabSide < 0
            ? "Vänstergrepp"
            : "Högergrepp"
          : "Rakt hopp";
    if (!b && r.flips)
      name =
        (r.flips > 1 ? "Dubbel " : "") +
        (r.cork ? "Cork " + 720 * r.flips + "°" : r.flipDone < 0 ? "Frontflip" : "Backflip") +
        (held ? " + grepp" : "");
    if (!b && r.entrySwitch) name = "Switch " + name;
    if (b && r.feature?.kind === "rail") name = r.test.side ? "Railslide" : "Rakt railglid";
    if (b && r.test.exit && deg) name += " + " + deg + "° ut";
    let level = b
      ? r.test.side && abs(r.balance) < 0.45
        ? 1
        : r.test.side
          ? 0.8
          : 0.6
      : r.flips || deg >= 360 || (deg && held) || r.grabTime > 0.4
        ? 1
        : held || deg
          ? 0.8
          : 0.6;
    if (!bad) {
      r.chain = shaky ? 0 : (r.chain || 0) + 1;
      r.bigScore = round(
        250 * level +
          (shaky ? 60 : 180) +
          min(1440, deg) * 0.21 +
          (r.flips || 0) * 115 +
          (r.cork ? 60 : 0) +
          (held ? 80 : 0) +
          min(15, r.high || 0) * 7,
      );
      r.sessionScore = (r.sessionScore || 0) + round(r.bigScore * (1 + 0.25 * clamp(r.chain - 1, 0, 4)));
      r.style += level;
      r.landing += shaky ? 0.5 : 1;
      if (!r.tricks.includes(name)) r.tricks.push(name);
      if (level >= (r.topStyle || 0)) {
        r.topStyle = level;
        r.highlight = r.time;
        r.topName = name;
      }
      emit(
        "hit",
        name + (shaky ? " · Nära!" : r.chain > 1 ? " · " + r.chain + " i rad!" : " · Rent landat!"),
      );
    } else {
      r.chain = 0;
      r.fall = 0.61;
      emit("fall", "Försök igen!");
    }
    r.test = null;
  }
  if (ride) {
    let a = r.feature;
    r.balance += (steer * 0.95 + sin(r.time * 5) * 0.49) * dt * (help + 0.26);
    r.x = railX(c, a, r.z) + r.railOffset;
    r.heading = Math.atan(railX(c, a, r.z - 0.5) - railX(c, a, r.z + 0.5));
    r.turn = r.heading;
    r.boxY = railHeight(c, a, r.z) - surface(c, r.x, r.z);
    r.rail += dt;
    if (abs(steer) > 0.27 && r.test) r.test.side = true;
    if (a.z - r.z >= a.len || key.jump || abs(r.balance) > 1) {
      const popOff = key.jump && abs(r.balance) <= 1 && r.test;
      if (popOff) r.test.exit = true;
      else judge(abs(r.balance) > 1, abs(r.balance) > 0.54);
      takeoff(key.jump ? 3.8 : 0);
      r.air += max(0, r.boxY);
      r.boxY = 0;
    }
  } else if (on) {
    let lip = (c.features || []).find((a) => a.z <= prevZ && a.z > r.z && abs(r.x - a.x) <= a.r);
    if (lip && ["rail", "box"].includes(lip.kind)) {
      r.grabTime = r.high = r.cork = r.flips = 0;
      r.rail = 0.01;
      r.railOffset = lip.kind === "rail" ? clamp(r.x - lip.x, -0.31, 0.31) : r.x - lip.x;
      r.feature = lip;
      r.balance = 0;
      r.rot = 0;
      r.boxY = 0.001;
    } else {
      let slopeOut = (y - surface(c, prevX - vx * 0.41, prevZ + vz * 0.41)) / 0.41;
      let pop = key.jump ? 3.1 + 2.6 * r.crouch : 0;
      if (c.pipe && abs(diff) > 8.35 && Math.sign(angle) === Math.sign(diff)) {
        r.heading = -angle * 0.76;
        takeoff(4.8 + 1.6 * r.crouch);
      } else if (key.jump || (lip && lip.kind === "hopp") || ((slopeOut - gradient) * sp > 1.08 && sp > 7)) {
        let launch = (slopeOut * sp) / sqrt(1 + slopeOut * slopeOut) + pop;
        if (lip?.kind === "hopp") {
          let major = lip.h >= 4;
          r.speed = min(r.speed, major ? 21 : 18);
          launch = min(major ? 9.5 : 6.7, launch - pop + min(2.4, lip.h * 0.41)) + pop * 0.49;
        }
        takeoff(launch);
      }
    }
  } else {
    r.vy -= 9.81 * dt;
    r.air += y - ny + dt * r.vy;
    r.airT += dt;
    r.high = max(r.high, r.air);
    r.maxHeight = max(r.maxHeight || 0, r.high);
    let holding = key.grab || (key.held && !key.charging);
    if (holding) {
      if (!r.grip) r.grabSide = steer < 0 ? -1 : 1;
      r.grabTime += dt;
    }
    r.grip = clamp((r.grip || 0) + (holding ? 6 : -9) * dt);
    // Predict contact on the actual landing slope before committing a full inversion.
    if (key.brake && !r.wasBrake && !r.flip && !r.flips && (c.type === 2 || c.pipe)) {
      let t = 0.04;
      for (; t < 5; t += 0.04)
        if (ny + r.air + r.vy * t - 4.905 * t * t <= surface(c, r.x + r.vx * t, r.z - vz * sp * t)) break;
      if (t > 0.64) {
        r.flip = key.held || key.grab ? -1 : 1;
        r.cork = abs(steer) > 0.27 ? Math.sign(steer) : 0;
        r.flipStart = r.airT;
        r.flipDuration = min(1.05, t - 0.09);
        r.baseRot = r.rot;
        r.remaining = t;
      }
    }
    r.wasBrake = !!key.brake;
    if (r.flip) {
      let t = r.airT - r.flipStart;
      if (t >= r.flipDuration && r.flips === 0 && key.brake && r.remaining - t > 0.78) {
        r.flips = 1;
        r.flipStart = r.airT;
        r.flipDuration = min(1, r.remaining - t - 0.1);
        t = 0;
      }
      let f = clamp(t / r.flipDuration),
        u = mix(f, smooth(f), 0.56);
      if (f >= 1) {
        r.flips++;
        r.flipAngle = 0;
        r.flipDone = r.flip;
        r.flip = 0;
      } else r.flipAngle = TAU * u * r.flip;
      if (r.cork) r.rot = r.baseRot + 2 * TAU * (f >= 1 ? r.flips : r.flips + u) * r.cork;
    } else r.rot += steer * dt * (r.grip ? 7.4 : 5.88);
    let target = round(r.rot / PI) * PI;
    if (!r.flip && !steer && help < 2) r.rot = mix(r.rot, target, dt * 5);
    r.spin = (r.switch ? PI : 0) + r.rot;
    if (r.air <= 0) {
      r.air = 0;
      r.impact = clamp(0.24 + abs(r.vy - gradient * sp) * 0.056);
      r.vy = 0;
      let error = max(abs(target - r.rot), abs(r.flipAngle || 0) > 0.4 ? 2 : 0);
      r.flipAngle = 0;
      r.flip = 0;
      if (abs(round(r.rot / PI)) % 2) r.switch = !r.switch;
      r.spin = r.switch ? PI : 0;
      r.grip = 0;
      if (r.airT > (r.flight || 0)) {
        r.flight = r.airT;
        r.distance = r.originZ - r.z;
      }
      emit("land", "");
      judge(error > 1.65 - help * 0.31, error > 0.91 - help * 0.18);
    }
  }
  key.jump = false;
  if (c.boosts && !r.air)
    for (let [i, b] of c.boosts.entries()) {
      if (prevZ >= b.z && r.z < b.z && abs(r.x - b.x) < 2.65 && !key.brake && !(r.boostMask & (1 << i))) {
        r.boostMask = (r.boostMask || 0) | (1 << i);
        r.turbo = 2.3;
        r.speed = min(47, r.speed + 6);
        emit("hit", "Fartlinje! +" + round((r.speed - sp) * 3.6) + " km/h");
      }
    }
  if (ev && prevZ >= ev.z && r.z < ev.z) {
    let X = mix(prevX, r.x, (prevZ - ev.z) / (prevZ - r.z)),
      dx = abs(X - ev.x),
      alt = ev.alt != null && abs(X - ev.alt) < dx;
    let hit = (alt ? abs(X - ev.alt) : dx) <= (alt ? (ev.other?.r ?? ev.r) : ev.r);
    if (c.type === 4 && !hit && active) {
      r.resets = (r.resets || 0) + 1;
      r.z = ev.z + 11;
      r.x = c.mid(r.z);
      r.heading = Math.atan(c.tangent(r.z));
      r.vx = r.air = r.vy = 0;
      r.speed = 5;
      emit("miss", "Genom den blå bågen!");
      return;
    }
    r.next++;
    if (hit) {
      r.hit++;
      r.combo++;
      r.best = max(r.combo, r.best);
      if (c.type === 2) {
        let f = alt ? ev.other : ev,
          b = ["box", "rail"].includes(f.kind);
        if (!b || r.rail) {
          r.test = { box: b, side: false };
          if (b) emit("jump", "Balansera med pilarna");
          else if (!r.air) judge(false, false);
        }
      } else if (active) emit("hit", c.type === 1 ? r.combo + " i rad!" : "");
    } else if (active) {
      r.firstMiss ??= (c.start - r.z) / c.size;
      r.chain = 0;
      r.miss++;
      r.combo = 0;
      emit("miss", c.type === 1 ? "Ny svit!" : c.type === 2 ? "Förbi" : "+2 sek");
    }
  }
  if (r.z < c.start - (c.size * (r.splits.length + 1)) / 4 && r.splits.length < 3)
    r.splits.push(r.time + penalty(c, r));
  if (r.time - r.last > 0.079) {
    r.samples.push(
      [
        r.time,
        r.x,
        r.z,
        r.air,
        r.lean,
        r.turn,
        r.spin,
        r.rail,
        r.grip || 0,
        r.boxY || 0,
        r.speed,
        r.grabSide || 1,
        r.vy,
        r.flipAngle || 0,
        r.cork || 0,
        r.impact || 0,
        r.test?.side ? 1 : 0,
      ].map((v) => round(v * 100) / 100),
    );
    r.last = r.time;
  }
  if (r.z <= c.end) {
    r.done = true;
    r.z = c.end;
  }
}
