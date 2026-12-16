"use strict";
const glow = new T.MeshBasicMaterial({ color: 0xffdc92 }),
  chalk = 0xf5f8fe,
  ink = 0x203345,
  wood = 0x773927,
  scarlet = 0xd43922;
function house(p, x, z, size = 1, facade = wood, clock = false) {
  let a = group(p, x, ground(x, z) - 0.48, z);
  a.scale.setScalar(size);
  box(a, 0, 2.7, 0, 8, 5.6, 6, facade);
  box(a, 0, 0.51, 0, 8.2, 1.08, 6.1, 0x59616a);
  for (let i = 0; i < 6; i++) box(a, 0, 5.6 + i * 0.39, 0, 8 - i * 1.29, 0.43, 6, facade);
  for (let k of [-1, 1]) {
    let b = group(a, k * 2.35, 6.53, 0);
    b.rotation.z = -k * 0.535;
    box(b, 0, 0, 0, 5.62, 0.35, 7.65, 0x382a2a);
    box(b, 0, 0.34, 0, 5.7, 0.45, 7.73, chalk);
    for (let f of [1, -1]) {
      box(a, k * 3.93, 2.94, f * 3, 0.24, 5.4, 0.24, 0xf2dab1);
      for (let y of [2.05, 4.35]) {
        box(a, k * 4.02, y, f * 1.5, 0.1, 1.38, 1.34, ink);
        box(a, k * 4.09, y, f * 1.5, 0.11, 1.06, 1.04, glow);
        for (let l of [1, 2.7]) {
          box(a, k * l, y, f * 3.04, 1.36, 1.48, 0.13, 0xead6af);
          box(a, k * l, y, f * 3.13, 1.15, 1.23, 0.1, ink);
          box(a, k * l, y, f * 3.2, 0.95, 1.06, 0.08, glow);
          box(a, k * l, y, f * 3.26, 0.08, 1.1, 0.07, wood);
          box(a, k * l, y, f * 3.26, 1, 0.08, 0.07, wood);
        }
      }
    }
    box(a, 0, 3.38, k * 3.58, 8, 0.27, 1.45, 0x543228);
    box(a, 0, 4.15, k * 4.2, 8, 0.12, 0.13, 0xdabfa0);
    for (let i = -5; i <= 5; i++) box(a, i * 0.73, 3.78, k * 4.18, 0.16, 0.78, 0.13, wood);
  }
  box(a, 2.66, 6.94, -1.7, 0.82, 2.86, 0.8, 0x594342);
  box(a, 2.66, 8.34, -1.7, 1, 0.24, 1, 0xc0c7ca);
  if (clock) {
    box(a, 0, 8, 0, 3, 7, 3, 0xa12e20);
    box(a, 0, 11.38, 0, 3.5, 0.3, 3.5, ink);
    for (let k of [-1, 1]) {
      oval(a, 0, 9.78, k * 1.55, 2.26, 2.26, 0.22, chalk);
      box(a, 0, 10.15, k * 1.69, 0.13, 0.86, 0.1, ink);
      box(a, 0.34, 9.78, k * 1.69, 0.71, 0.12, 0.1, ink);
    }
    item(a, new T.ConeGeometry(1, 1, 4), 0, 13.2, 0, 2.7, 3.65, 2.7, ink).rotation.y = PI / 4;
    box(a, 0, 15, 0, 0.12, 2, 0.12, wood);
    box(a, 0.7, 15.8, 0, 1.4, 0.65, 0.1, scarlet);
  }
  return a;
}
function initVillage() {
  world = group(scene);
  let vapor = new T.InstancedMesh(
    stone,
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.048, depthWrite: false }),
    24,
  );
  vapor.frustumCulled = false;
  scene.add(vapor);
  scene.userData.smoke = vapor;
  const rand = rng(621);
  for (let i = -5; i <= 5; i++) {
    let a = group(world);
    a.userData.cx = i * 192 + 90;
    for (let j = 0; j < 12; j++) {
      let x = i * 192 + (j % 5) * 36 + rand() * 13,
        z = -17 - 32 * floor(j / 5) - rand() * 11;
      if (abs(x - 10) < 22) continue;
      house(
        a,
        x,
        z,
        0.76 + rand() * 0.83,
        [wood, 0xb33e2c, 0x473634, 0xbd7536, 0x404552][j % 5],
        j == 1 && i % 2 == 0,
      ).rotation.y = rand() - 0.5;
    }
    pack(a);
  }
  let p = group(world);
  house(p, 12, -26, 1.69, scarlet, true);
  box(p, 0, -1.76, -111, 2440, 0.3, 12, 0x586371);
  for (let x = -1100; x < 1100; x += 16) {
    box(p, x, -1.54, -111, 7, 0.05, 0.22, chalk);
  }
  pack(p);
  scene.userData.bus = group(world);
  box(scene.userData.bus, 0, 1.7, 0, 11, 2.7, 2.7, 0xcf4836);
  box(scene.userData.bus, 0, 2.18, 0, 10.7, 1.08, 2.8, ink);
  box(scene.userData.bus, 0, 3.1, 0, 11, 0.19, 2.8, chalk);
  for (let x of [-3.6, 3.6]) oval(scene.userData.bus, x, 0.53, 0, 1.2, 1.2, 3, 0x192331);
}
function sign(p, str, x, y, z, w, h, bg = "#103d40", fg = "#ffffff") {
  let a = document.createElement("canvas");
  a.width = 512;
  a.height = 144;
  let ctx = a.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 144);
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 92px sans-serif";
  ctx.fillText(str, 256, 77, 466);
  let tex = new T.CanvasTexture(a);
  tex.colorSpace = T.SRGBColorSpace;
  let m = mesh(
    own(new T.PlaneGeometry(w, h)),
    own(new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide })),
    p,
    x,
    y,
    z,
  );
  return m;
}
function liftLine(p, c, x1, z1, x2, z2) {
  let n = Math.ceil((z2 - z1) / 74),
    points = [];
  for (let i = 0; i <= n; i++) {
    let x = mix(x1, x2, i / n),
      z = mix(z1, z2, i / n),
      y = ground(x, z),
      h = i === 0 || i === n ? 5.3 : c?.type === 2 && x1 !== x2 ? 29 : 11.4;
    points.push(V(x, y + h, z));
    if (runs.some((r) => z > r.end - 5 && z < r.start + 12 && abs(r.mid(z) - x) < r.width + 1.4)) continue;
    if (i == 0 || i == n) {
      box(p, x, y + 4.4, z, 9, 2.7, 10, ink);
      box(p, x, y + 5.9, z, 9.4, 0.48, 10.5, chalk);
      box(p, x, y + 4.2, z, 9.11, 1, 10.15, 0x488ba6);
    }
    item(p, rod, x, y + h * 0.5, z, 0.6, h, 0.6, ink);
    box(p, x, y + 1, z, 1.12, 2.14, 1.1, 0xfc8223);
    box(p, x, y + h, z, 6.8, 0.4, 0.52, ink);
    for (let k of [-1, 1]) {
      beam(p, V(x, y + h - 2, z), V(x + k * 2.5, y + h, z), 0.17, ink);
      box(p, x + 2.7 * k, y + h, z, 0.33, 0.28, 2.74, ink);
    }
  }
  let path = (u, k) => {
    let b = clamp(u, 0, 0.999999) * n,
      i = floor(b),
      f = b - i;
    return points[i]
      .clone()
      .lerp(points[i + 1], f)
      .add(V(k * 2.7, -sin(PI * f) * 1.06, 0));
  };
  for (let k of [-1, 1])
    for (let i = 0; i < n * 6; i++)
      beam(p, path(i / (n * 6), k), path((i + 1) / (n * 6), k), 0.066, ink, cube);
  return { path, len: z2 - z1 };
}
let cables = [],
  guests = [],
  skiers,
  flags = [],
  fox;
function prepare(c, mode, build = []) {
  clear(detail);
  detail = group(scene);
  current = c;
  let p = group(detail);
  cables = [];
  guests = [];
  flags = [];
  fox = null;
  ribbon(c);
  let random = rng(c.id + 138);
  landmarks(c, p);
  banks(c, p, rng(c.id + 349));
  let basic = mode === "free" || mode === "custom",
    last = [null, null];
  for (let i = 0; i <= c.size + 4; i += 8) {
    let z = c.end + i;
    for (let k of [-1, 1]) {
      let x = c.mid(z) + k * (c.width - 0.7),
        y = ground(x, z),
        pt = V(x, y, z),
        prev = last[k + 1];
      let fence = i < 80 || c.id === 0 || c.id === 8 || i % 210 < 90;
      box(p, x, y + 0.83, z, 0.095, 1.74, 0.095, scarlet);
      box(p, x, y + 1.57, z, 0.135, 0.29, 0.135, chalk);
      if (fence && prev)
        for (let l of [0.33, 0.59, 0.86, 1.12])
          beam(
            p,
            prev.clone().add(V(0, l, 0)),
            pt.clone().add(V(0, l, 0)),
            l > 1 ? 0.097 : 0.052,
            0xf45625,
            cube,
          );
      last[k + 1] = pt;
      if (i % 80 === 0 && (c.id == 8 || c.id == 11 || weather >= 5)) {
        box(p, x, y + 4.3, z, 0.18, 8.6, 0.18, ink);
        box(p, x, y + 8.45, z, 1.63, 0.66, 0.54, glow);
      }
      if (
        ((c.id === 6 && k < 0) || c.id === 10 || (c.id === 9 && k > 0) || (c.id === 4 && k > 0)) &&
        i > 45
      ) {
        let h = random() * 18 + 6;
        let m = item(
          p,
          stone,
          x + k * 9,
          y + 0.3,
          z,
          14,
          h,
          16,
          (atlas.rockMat ??= new T.MeshStandardMaterial({
            map: atlas.rock,
            color: 0x9ca5c3,
            flatShading: true,
          })),
        );
        m.rotation.y = random() * 3;
        m.rotation.z = random() * 0.48 - 0.24;
        item(
          p,
          stone,
          x + k * 9,
          y + h * 0.39,
          z,
          11.8,
          h * 0.29,
          13,
          c.id == 10 ? 0x9ddfff : chalk,
        ).rotation.y = random() * 3;
      }
    }
  }
  const gates = group(detail),
    gateRanges = [];
  if (!basic || c.type === 2)
    for (let e of c.type === 1 || c.type === 2 ? c.events : [...c.events].reverse()) {
      let z = e.z;
      for (let x of e.alt == null ? [e.x] : [e.x, e.alt]) {
        let y = ground(x, z);
        if (c.type === 2) {
          continue;
        }
        if (c.type === 1) {
          let b = group(detail, x, y + 1.24, z);
          flags.push([b, z, y]);
          const g = own(
            new T.MeshStandardMaterial({
              color: c.id === 10 ? 0x64fcff : 0xffaf19,
              emissive: c.id === 10 ? 0x148dce : 0xbc5700,
              metalness: 0.27,
              roughness: 0.27,
            }),
          );
          if (c.id == 10) item(b, own(new T.OctahedronGeometry(1)), 0, 0, 0, 0.64, 1.1, 0.64, g);
          else {
            oval(b, 0, -0.17, 0, 0.92, 0.79, 0.43, g);
            for (let l = -1; l < 2; l++) oval(b, l * 0.42, 0.47 - abs(l) * 0.13, 0, 0.32, 0.44, 0.28, g);
          }
          continue;
        }
        const before = gates.children.length;
        let color = e.i % 2 || c.type === 4 ? 0x096adc : 0xf32f32;
        for (let k of [-1, 1]) {
          let a = x + k * e.r,
            yy = ground(a, z);
          box(gates, a, yy + 1.34, z, 0.105, 2.72, 0.105, color);
          box(gates, a, yy + 0.56, z, 0.14, 0.23, 0.14, chalk);
          box(gates, a + k * 1.44, yy + 1.34, z, 0.085, 2.73, 0.085, color);
          box(gates, a + k * 0.72, yy + 1.84, z, 1.48, 1.04, 0.05, color);
          box(gates, a + k * 0.72, yy + 1.38, z + 0.035, 1.4, 0.07, 0.02, chalk);
          for (let b of [-1, 1])
            box(gates, a + k * 0.72 + b * 0.14, yy + 1.92, z + 0.036, 0.132, 0.52, 0.025, chalk).rotation.z =
              b * 0.59;
        }
        if (c.type === 4) box(gates, x, y + 2.75, z, e.r * 2 + 0.2, 0.42, 0.3, color);
        gateRanges.push({ z, size: gates.children.length - before });
      }
    }
  // The gates are packed from the finish uphill. Keep the unpassed prefix in
  // a single draw call, also when a replay or reset moves the skier uphill.
  pack(gates);
  const batch = gates.children[0];
  if (batch?.isInstancedMesh) {
    batch.computeBoundingSphere();
    const ends = gateRanges;
    let count = 0;
    for (const range of ends) range.end = count += range.size;
    detail.userData.trimGates = (z) => {
      let i = ends.length;
      while (i && ends[i - 1].z > z + 0.38) i--;
      batch.count = i ? ends[i - 1].end : 0;
    };
  }
  for (let e of c.features) ramp(p, e, c);
  for (let b of c.boosts || []) {
    function at(u, x, h = 0.075) {
      const z = b.z + u,
        X = c.mid(z) + b.x - c.mid(b.z) + x;
      return V(X, surface(c, X, z) + h, z);
    }
    for (let k of [-1, 1]) {
      for (let j = 0; j < 4; j++)
        beam(p, at(j * 2.7, 0), at(j * 2.7 + 1.6, k * 2.55), 0.42, j === 0 ? 0xff7311 : 0x039bcb, cube, 0.07);
      for (let j = 0; j < 11; j++) beam(p, at(j, k * 2.7), at(j + 1, k * 2.7), 0.12, 0x087ca5);
    }
  }
  let x = c.mid(c.end),
    z = c.end,
    y = ground(x, z);
  for (let k of [-1, 1]) {
    box(p, x + k * 9, y + 3, z, 0.58, 6.5, 0.59, wood);
    box(p, x + k * 9, y + 1, z, 1, 2.42, 1, scarlet);
  }
  box(p, x, y + 5.5, z, 20, 1.9, 0.75, ink);
  box(p, x, y + 6.6, z, 20.2, 0.36, 0.95, chalk);
  sign(p, "M Å L", x, y + 5.51, z + 0.4, 6.1, 1.72);
  for (let k = -8; k < 9; k += 0.5)
    box(p, x + k, ground(x + k, z) + 0.127, z, 0.51, 0.04, 0.47, (k * 2) % 2 ? ink : chalk);
  for (let j = 0; j < 48; j++) {
    let sz = c.end + random() * 34,
      sx = c.mid(sz) + (j % 2 ? 1 : -1) * (c.width + random() * 3),
      h = ground(sx, sz);
    let clr = [ink, scarlet, 0xe29d27, 0x165866][j % 4];
    item(p, stone, sx, h + 1.14, sz, 0.59, 0.91, 0.44, clr);
    for (let d of [-1, 1]) {
      item(p, stone, sx + d * 0.136, h + 0.47, sz, 0.235, 1.04, 0.28, ink);
      item(p, stone, sx + d * 0.13, h + 0.098, sz + 0.06, 0.22, 0.21, 0.38, ink);
    }
    item(p, stone, sx, h + 1.62, sz, 0.37, 0.38, 0.38, 0xc28361);
    item(p, stone, sx, h + 1.65, sz + 0.13, 0.34, 0.15, 0.19, ink);
    item(p, stone, sx, h + 1.79, sz, 0.42, 0.31, 0.42, chalk);
    beam(p, V(sx, h + 1.35, sz), V(sx + 0.54 * sin(j), h + 1.97, sz + 0.24), 0.146, clr);
  }
  let lz = c.size * 0.42 + c.end,
    lx = c.mid(lz) - c.width - 6;
  let lodge = house(p, lx, lz, 1.22, scarlet);
  for (let k of [-1, 1]) {
    for (let i = -19; i <= 19; i++) box(lodge, i * 0.2, 3.24, k * 3.012, 0.037, 4.35, 0.032, 0x952919);
    for (let i = -14; i <= 14; i++) box(lodge, k * 4.014, 3.24, i * 0.2, 0.04, 4.35, 0.041, 0x8c251a);
    for (let i = -1; i <= 1; i += 2)
      for (let y of [2.05, 4.35]) {
        box(lodge, k * 4.19, y, 1.5 * i, 0.1, 0.078, 1.3, wood);
        box(lodge, k * 4.18, y, 1.5 * i, 0.1, 1.29, 0.073, wood);
        box(lodge, k * 4.15, y - 0.65, i * 1.5, 0.38, 0.12, 1.65, chalk);
      }
    for (let j = 0; j < 42; j++)
      item(lodge, stone, k * 4.79, 5.51, j * 0.18 - 3.66, 0.35, 0.29 + 0.15 * sin(j), 0.46, chalk);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 6 - i; j++)
        item(
          lodge,
          rod,
          k * 4.32,
          0.37 + i * 0.205,
          -2.16 + j * 0.209 + 0.105 * i,
          0.21,
          0.53,
          0.21,
          0xad6e3f,
        ).rotation.z = PI / 2;
  }
  if (c.id === 4) {
    let w = group(p, lx + 5, lz === 0 ? 0 : ground(lx, lz) + 3, lz + 2);
    for (let j = 0; j < 12; j++) box(w, 0, 0, 0, 6, 0.22, 0.35, wood).rotation.z = (j * PI) / 12;
    for (let j = 0; j < 59; j++) {
      let z = lz + random() * 36,
        x = c.mid(z) + c.width + 2,
        y = ground(x, z);
      item(p, rod, x, y + 5, z, 1.6, 10 + random() * 8, 1.2, 0x88cbea);
    }
  }
  if (c.id === 1) {
    fox = group(detail, c.mid(lz) - c.width + 1, ground(c.mid(lz), lz) + 0.45, lz);
    oval(fox, 0, 0, 0, 1, 0.47, 0.44, 0xd1591b);
    oval(fox, 0.44, 0.32, 0, 0.48, 0.42, 0.45, 0xe36e22);
    for (let k of [-1, 1]) item(fox, new T.ConeGeometry(0.11, 0.29, 5), 0.44, 0.58, 0.14 * k, 1, 1, 1, wood);
    oval(fox, -0.64, -0.1, 0, 0.67, 0.29, 0.35, 0xd8903b);
  }
  if ([7].includes(c.id)) {
    let z = c.end + c.size * 0.51,
      x = c.mid(z),
      y = ground(x, z),
      ice = c.id === 10;
    for (let k of [-1, 1]) box(p, x + k * 16, y + 5, z, 3, 13, 6, ice ? 0x8bc4e7 : wood);
    box(p, x, y + 10, z, 37, 2, 6, ice ? 0xa9d9f9 : wood);
    box(p, x, y + 11.3, z, 38, 0.68, 6.5, chalk);
    for (let j = 0; j < 27; j++)
      box(
        p,
        x + j * 1.28 - 16,
        y + (ice ? 9 : 12.3),
        z + 2.82,
        0.26,
        ice ? random() * 5 : 2,
        0.27,
        ice ? 0xc0eaff : wood,
      );
  }
  let a = c.x + 64;
  cables.push(liftLine(p, c, a, 0, a, c.start + 6));
  if ([3, 5, 0, 8, 11].includes(c.id)) {
    let z = c.id === 5 ? runs[5].start - 449 : c.end + c.size * 0.63;
    cables.push(liftLine(p, c, c.mid(z) + 77, z - 69, c.mid(z) - 74, z + 69));
  }
  pack(p);
  spawnTraffic(c);
}
function spawnTraffic(c) {
  let n = 0;
  for (let l of cables) {
    l.seats = Math.ceil(l.len / 16);
    n += l.seats;
  }
  let colors = [scarlet, 0xffae19, ink, 0x319998, 0xd78ab4];
  let cc = 0,
    gg = 0;
  chair = new T.InstancedMesh(cube, material(0xffffff), n * 16);
  chair.castShadow = true;
  chair.frustumCulled = false;
  detail.add(chair);
  skiers = new T.InstancedMesh(stone, material(0xffffff), 3500);
  skiers.frustumCulled = false;
  detail.add(skiers);
  const o = new T.Object3D();
  scene.userData.mov = (t, paths, load) => {
    cc = 0;
    gg = 0;
    function add(m, x, y, z, w, h, d, c, rot = 0) {
      let i = m === chair ? cc++ : gg++;
      if (i >= m.instanceMatrix.count) return;
      o.position.set(x, y, z);
      o.rotation.set(0, 0, rot);
      o.scale.set(w, h, d);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, col(c));
    }
    for (let line of cables)
      for (let j = 0; j < line.seats; j++) {
        let f = (j / line.seats + (t * 2.86) / (line.len * 2)) % 1,
          k = f < 0.5 ? 1 : -1;
        let { x, y, z } = line.path(1 - abs(f * 2 - 1), k);
        if (page !== "build" && abs(z - camera.position.z) > 550) continue;
        add(chair, x, y - 0.98, z, 0.09, 2, 0.09, ink);
        add(chair, x, y - 1.98, z, 3.42, 0.12, 0.12, ink);
        for (let d of [-1, 1]) add(chair, x + d * 1.6, y - 2.67, z, 0.09, 1.48, 0.12, ink);
        add(chair, x, y - 3.34, z, 3.34, 0.21, 1, ink);
        add(skiers, x, y - 2.95, z - 0.39 * k, 3.31, 0.75, 0.19, j % 2 ? scarlet : 0x0d7880);
        if (j % 4 && k == 1 && abs(z - camera.position.z) < 350) {
          add(skiers, x, y - 2.84, z, 0.57, 0.79, 0.41, colors[j % 5]);
          add(skiers, x, y - 2.29, z, 0.37, 0.35, 0.37, chalk);
          add(skiers, x, y - 2.33, z + 0.2, 0.35, 0.115, 0.1, ink);
          for (let d of [-1, 1]) {
            add(skiers, x + 0.17 * d, y - 3.56, z + 0.46, 0.17, 0.72, 0.24, ink);
            add(chair, x + 0.17 * d, y - 3.92, z + 0.46, 0.13, 0.06, 1.72, scarlet);
          }
          add(skiers, x, y - 2.99, z + 0.51, 3.37, 0.085, 0.12, ink);
        }
      }
    for (let j = 0; j < min(95, page === "build" || mode === "free" ? load : 0); j++) {
      let c = paths[paths.length - 1 - (j % paths.length)],
        z = c.end + c.size * (1 - (((t * (6 + (j % 6))) / c.size + j * 0.618) % 1)),
        x = c.mid(z) + sin(t + j) * c.width * 0.46,
        h = surface(c, x, z);
      if (page === "build") {
        let guest = guestAt(c, j, t);
        x = guest.x;
        z = guest.z;
        h = guest.y;
      } else if (paths.length === 1) {
        x = c.mid(z) + (j % 2 ? 1 : -1) * (c.width - 1.4 + sin(t + j) * 0.5);
        h = surface(c, x, z);
      }
      for (let k of [-1, 1]) {
        add(skiers, x + k * 0.14, h + 0.49, z, 0.22, 0.93, 0.27, ink);
        add(skiers, x + k * 0.34, h + 1.04, z, 0.176, 0.68, 0.22, colors[j % 5], 0.29 * k);
      }
      add(skiers, x, h + 1.16, z, 0.59, 0.73, 0.45, colors[j % 5], sin(t + j) * 0.22);
      add(skiers, x, h + 1.68, z, 0.36, 0.39, 0.39, chalk);
      for (let k of [-1, 1]) add(skiers, x + k * 0.2, h + 0.12, z, 0.13, 0.07, 1.83, ink);
    }
    for (let [m, n] of [
      [chair, cc],
      [skiers, gg],
    ]) {
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
      if (n) m.instanceColor.needsUpdate = true;
    }
    if (scene.userData.smoke) {
      let smoke = scene.userData.smoke;
      for (let j = 0; j < 24; j++) {
        let v = (t * 0.137 + j / 24) % 1;
        o.position.set(16.52 + v * v * 8, 13.8 + v * 12, -28.87 + v);
        o.rotation.set(0, j, v);
        o.scale.setScalar(0.68 + v * 4);
        o.updateMatrix();
        smoke.setMatrixAt(j, o.matrix);
      }
      smoke.instanceMatrix.needsUpdate = true;
    }
    scene.userData.bus.position.set(((t * 8 + 1060) % 2200) - 1100, -1.66, -111);
    for (let [b, z, y] of flags) {
      b.visible = page === "build" || page === "look" || z <= player.root.position.z + 0.15;
      b.rotation.y = t * 1.7;
      b.position.y = y + 1.36 + 0.14 * sin(t * 3 + z);
    }
  };
}

// Trackside snowbanks, birch groves and the central ribbon at a junction.
function banks(c, p, rand) {
  const extent = [1.6, 2.4, 1.3, 3.8, 2, 2, 4.6, 2.8, 1.6, 3, 2, 5][c.id] || 1.7;
  for (let k of [-1, 1]) {
    let g = grid(9, Math.ceil(c.size / 2.5), (u, v) => {
      let z = c.end + v * c.size,
        x = c.mid(z) + k * (c.width - 0.8 + u * 13.8),
        lift = clamp(v * 16) * clamp((1 - v) * 25);
      let a = sin(z * 0.033 + c.id + 2 * k) + 0.33 * cos(z * 0.11 + x * 0.15);
      let y = (extent * (0.7 + 0.45 * a) + 0.24 * sin(z * 0.53)) * sin(u * PI) ** 1.25 * lift;
      if (k < 0 && abs(v - 0.42) < 0.042) y *= clamp((abs(v - 0.42) - 0.016) * 40);
      return [x, ground(x, z) + y - 0.092, z];
    });
    let m = mesh(own(g), bankMaterial, detail);
    m.receiveShadow = true;
  }
  if ([3, 4, 5, 10, 11].includes(c.id)) {
    let z1 = c.start - 0.49 * c.size,
      mid = c.mid(z1),
      y = ground(mid, z1);
    sign(p, c.id == 3 ? "PARK  ›" : "‹   Y   ›", mid + c.width - 1, y + 2.6, z1, 4.7, 1.32, "#09655d");
    box(p, mid + c.width - 1, y + 1.18, z1 - 0.07, 0.18, 2.51, 0.18, wood);
    for (let i = 0; i < 54; i++) {
      let z = c.start - (0.514 + (0.236 * i) / 54) * c.size,
        x = c.mid(z),
        f = c.fork(z),
        y = ground(x, z);
      if (f < 6.2) continue;
      if ([3, 11].includes(c.id)) {
        if (i % 4 == 0) box(p, x + 5, y + 0.51, z, 0.13, 1.23, 0.13, 0x039393);
      } else if (c.id !== 5) {
        let d = (f - 6) * 0.91;
        item(p, stone, x, y - 0.41, z, d, d * 0.7, 6, 0xc3dce9);
        if (i % 6 === 1)
          item(p, stone, x, y + 0.31, z, d * 0.67, d * 0.5, 4, c.id === 10 ? 0x83d2f3 : 0x71828c);
      }
    }
  }
  if (c.id === 1) {
    for (let i = 0; i < 98; i++) {
      let z = 44 + rand() * (c.size - 50),
        x = c.mid(z) + (i % 2 ? 1 : -1) * (c.width + 1.4 + rand() * 5.4),
        h = 5 + rand() * 8,
        y = ground(x, z);
      let top = V(x + rand() * 2 - 1, y + h, z + 0.19);
      beam(p, V(x, y, z), top, 0.22, chalk);
      for (let b = 0; b < 14; b++) {
        let t = rand() * 0.65 + 0.26,
          a = top.clone().lerp(V(x, y, z), 1 - t),
          end = a.clone().add(V((rand() - 0.5) * 5, 1.2 + rand(), rand() * 4 - 2));
        beam(p, a, end, 0.076, 0xa49981);
        beam(p, end, end.clone().add(V(rand() - 0.5, rand() * 1.7, rand() - 0.5)), 0.044, chalk);
        box(p, a.x, a.y, a.z, 0.23, 0.087, 0.19, ink);
      }
    }
  }
  if (c.id === 11 || c.id === 0 || c.id === 3) {
    for (let k of [-1, 1])
      for (let i = 0; i < 3; i++) {
        let x = c.mid(c.end + 27) + k * (c.width + 2 + 2 * i),
          z = c.end + 27;
        box(p, x, ground(x, z) + 0.64 * i, z, 2.1, 1.2 + 0.67 * i, 16, wood);
        for (let j = 0; j < 13; j++) {
          let a = z + (j - 6) * 1.13,
            y = ground(x, a) + 1 + i * 0.84;
          oval(p, x, y + 0.67, a, 0.52, 1.15, 0.51, [scarlet, 0xe29d27, ink, 0x287067][(j + i) % 4]);
          item(p, stone, x, y + 1.42, a, 0.46, 0.49, 0.5, chalk);
          beam(p, V(x, y + 1, a), V(x - k * 0.48, y + 1.68, a + 0.16), 0.14, ink, cube);
        }
      }
  }
}
const bankMaterial = snowMat(false);

function landmarks(c, p) {
  let rand = rng(731 + c.id);
  const pennants = [0xfb6831, 0x039899, 0xffbd25, 0xf7fbf5, 0xbf3545];
  function festoon(z, h = 7) {
    let x = c.mid(z),
      y = surface(c, x, z),
      d = c.width;
    for (let k of [-1, 1]) box(p, x + k * d, y + h * 0.46, z, 0.19, h * 1.14, 0.19, wood);
    let pos = (t) => V(x + t * d, y + h - 1.6 * (1 - t * t), z);
    for (let j = 0; j < 32; j++) {
      let t = j / 16 - 1,
        P = pos(t);
      beam(p, P, pos(t + 0.0625), 0.05, ink);
      if (c.w >= 5) item(p, stone, P.x, P.y - 0.19, z, 0.26, 0.45, 0.26, glow);
      else item(p, flagCone, P.x, P.y - 0.44, z, 0.97, 0.95, 0.18, pennants[j % 5]).rotation.z = PI;
    }
  }
  if (c.id === 0 || c.id === 2 || c.id === 8 || c.id === 11) {
    let rows =
      c.id === 11
        ? [0.91, 0.934, 0.957, 0.98]
        : c.id === 8
          ? [0.11, 0.45, 0.94]
          : c.id === 0
            ? [0.14, 0.53, 0.83]
            : [0.06, 0.425, 0.935];
    for (let f of rows) festoon(c.start - c.size * f, c.type === 2 ? 10 : 7);
  }
  if (c.id === 0)
    for (let f of [0.09, 0.48, 0.86]) {
      let z = c.start - c.size * f,
        x = c.mid(z) + (f === 0.48 ? -1 : 1) * (c.width - 2.2),
        y = surface(c, x, z);
      for (let j = 0; j < 3; j++)
        item(p, stone, x, y + 1.05 + j * 1.39, z, 2.4 - j * 0.57, 2.36 - j * 0.54, 2.4 - j * 0.57, chalk);
      item(p, rod, x, y + 4.63, z, 1.05, 0.67, 1.05, ink);
      item(p, rod, x, y + 4.32, z, 1.61, 0.12, 1.61, ink);
      item(p, rod, x, y + 3.26, z, 1.29, 0.34, 1.29, scarlet);
      for (let k of [-1, 1]) {
        oval(p, x + k * 0.24, y + 3.94, z + 0.56, 0.12, 0.12, 0.12, ink);
        beam(p, V(x + k * 0.66, y + 2.42, z), V(x + k * 1.85, y + 3.21, z), 0.088, wood);
      }
      item(p, flagCone, x, y + 3.78, z + 0.87, 0.28, 0.84, 0.28, 0xff6724).rotation.x = PI / 2;
    }
  if (c.id === 10) {
    for (let f of [0.16, 0.57, 0.79]) {
      let a = c.start - c.size * f;
      for (let j = 0; j < 20; j++) {
        let z = a - j * 1.74,
          x = c.mid(z),
          y = ground(x, z);
        for (let k of [-1, 1]) {
          let h = 16 + rand() * 5,
            w = 12 + rand() * 5;
          item(p, iceRock, x + k * 23, y + 4, z, w + 2, h, 7, iceSurface());
          item(p, iceRock, x + k * 16, y + 11, z, w, 9, 7, iceSurface());
          item(p, iceRock, x + k * 6, y + 14 + rand(), z, 19, 7, 7, iceSurface());
          for (let i = 0; i < 3; i++) {
            let t = rand(),
              q = item(
                p,
                flagCone,
                x + k * t * 12,
                y + 10.98,
                z + rand(),
                0.27 + rand(),
                1 + rand() * 3,
                0.63,
                0xc0eaff,
              );
            q.rotation.z = PI;
          }
        }
      }
    }
  }
  if (c.id === 7) {
    let z = c.end + c.size * 0.51,
      x = c.mid(z),
      y = ground(x, z);
    for (let l of [-1, 1]) {
      box(p, x, y + 13.18, z + l * 2.88, 36, 0.26, 0.24, wood);
      for (let j = -16; j < 16; j += 4) {
        for (let k of [-1, 1])
          beam(
            p,
            V(x + j + 2 - k * 2, y + 11.46, z + l * 2.9),
            V(x + j + 2 + k * 2, y + 13.13, z + l * 2.9),
            0.18,
            wood,
            cube,
          );
      }
    }
  }
  if (c.id === 8 && !c.pipe) {
    for (let s of [0.14, 0.39, 0.69, 0.86])
      for (let k of [-1, 1]) {
        let z = c.start - c.size * s,
          x = c.mid(z) + k * (c.width - 1),
          y = ground(x, z);
        for (let j = 0; j < 3; j++) {
          let v = V(x + k * 2, y + 8, z + j * 0.89);
          beam(p, V(x, y, z), v, 0.18, ink);
          item(p, stone, v.x, v.y, v.z, 1.7, 0.67, 0.91, glow);
        }
      }
  }
  if (c.id === 11 || c.id === 6 || c.id === 9) {
    for (let j = 0; j < 98; j++) {
      let z = c.start - c.size * (0.12 + rand() * 0.63),
        k = c.id === 9 ? -1 : c.id === 6 ? 1 : j % 2 ? 1 : -1,
        x = c.mid(z) + k * (c.width + 11 + rand() * 14);
      let y = ground(x, z),
        h = (15 + rand() * 32) * (0.64 + 0.36 * sin(z * 0.024));
      item(p, stone, x, y, z, 18, h, 24, 0x716969);
      item(p, stone, x, y + h * 0.4, z, 16, h * 0.27, 20, chalk);
    }
  }
}
const flagCone = new T.ConeGeometry(0.5, 1, 6);

// Local UVs follow the compacted, striated walls of Iskatedralen.
const iceRock = new T.IcosahedronGeometry(0.5, 2);
let blueIce;
function iceSurface() {
  if (blueIce) return blueIce;
  let pos = iceRock.attributes.position;
  let color = [];
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    let grain = sin(23 * x + z * 9) * sin(y * 35 - 7 * x);
    let d = 1 + 0.088 * grain + 0.047 * sin(x * 11 + y * 15);
    pos.setXYZ(i, x * d, y * d, z * d);
    let tint = col(0x3492ac).lerp(col(0xe6fcff), clamp(y + 0.5 + grain * 0.25));
    color.push(...tint);
  }
  iceRock.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  iceRock.computeVertexNormals();
  let map = atlas.grit.clone();
  map.repeat.set(4, 2);
  map.needsUpdate = true;
  blueIce = new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    normalMap: atlas.alt,
    normalScale: new T.Vector2(0.47, 0.67),
    roughness: 0.34,
    emissive: 0x0b2433,
  });
  return blueIce;
}
