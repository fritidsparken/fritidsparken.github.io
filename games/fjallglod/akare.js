"use strict";
// Geometry in metres. A pair of independently sprung skis and a continuous
// deforming shell for every garment. The local fall line points towards -Z.
const kits = [0xffaa12, 0x04c4af, 0xe74126, 0x3580c7, 0xb683ea, 0x98cc33, 0xff7846];
function textile() {
  let a = document.createElement("canvas");
  a.width = a.height = 128;
  let g = a.getContext("2d"),
    rand = rng(8433);
  for (let x = 0; x < 128; x++)
    for (let y = 0; y < 128; y++) {
      let q = floor(140 + rand() * 65 + (x % 16 === 0 || y % 16 === 0 ? 39 : 0) + ((x + y) % 2) * 10);
      g.fillStyle = "rgb(" + q + "," + q + "," + q + ")";
      g.fillRect(x, y, 1, 1);
    }
  let t = new T.CanvasTexture(a);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(5, 5);
  t.anisotropy = 4;
  return t;
}
const weave = textile();
function topsheet() {
  let a = document.createElement("canvas");
  a.width = 128;
  a.height = 1536;
  let ctx = a.getContext("2d");
  ctx.fillStyle = "#061d2a";
  ctx.fillRect(0, 0, 128, 1536);
  for (let i = 0; i < 140; i++) {
    ctx.beginPath();
    for (let x = 0; x <= 128; x++)
      ctx.lineTo(x, i * 12 + sin(i * 0.18 + x * 0.046) * 17 + cos(x * 0.08 - i * 0.07) * 7);
    ctx.strokeStyle = "#4b909a";
    ctx.lineWidth = 1.35;
    ctx.stroke();
  }
  for (let y of [114, 1330]) {
    ctx.fillStyle = "#ff5529";
    ctx.fillRect(0, y, 128, 34);
    ctx.fillStyle = "#ffbb2a";
    ctx.fillRect(0, y + 44, 128, 12);
  }
  ctx.font = "bold 54px sans-serif";
  ctx.fillStyle = "#f9fbef";
  ctx.translate(84, 1272);
  ctx.rotate(-PI / 2);
  ctx.fillText("FJÄLLGLÖD", 0, 0);
  let t = new T.CanvasTexture(a);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const sheet = topsheet();
function skier(kit = 0, ghost = false) {
  const root = group(scene),
    legs = [],
    soles = [];
  const surf = (color, roughness = 0.65, metalness = 0, opts = {}) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide, ...opts });
  const dark = surf(0x101822, 0.52),
    shell = surf(0x14283a, 0.29, 0.12),
    snowy = surf(0xf6f5ea, 0.31),
    metal = surf(0xc3d7e8, 0.23, 0.72),
    rubber = surf(0x101118, 0.88),
    orange = surf(0xff5115, 0.33),
    gold = surf(kits[kit] || kits[0], 0.46),
    red = surf(0x891633),
    fabric = surf(0xffffff, 0.82, 0, { vertexColors: true, bumpMap: weave, bumpScale: 0.00125 }),
    glass = surf(0xefa151, 0.11, 0.63);
  const skin = col(kits[kit] || kits[0]),
    burg = col(0x79172d),
    pants = col(0x103538),
    coal = col(0x12202b);
  function tube(parent, pts, r, m) {
    let a = mesh(
      own(new T.TubeGeometry(new T.CatmullRomCurve3(pts), max(6, pts.length * 2), r, 6, false)),
      m,
      parent,
    );
    a.castShadow = true;
    return a;
  }
  function loft(parent, rows, m, wr = 0, n = 28) {
    let g = new T.BufferGeometry(),
      pts = [],
      idx = [],
      uv = [],
      co = [];
    for (let [i, [y, w, d, z = 0, c = skin]] of rows.entries()) {
      for (let j = 0; j <= n; j++) {
        let a = (j * TAU) / n,
          k = i * (n + 1) + j,
          fold =
            sin(63 * y + 1.6 * sin(a * 3 + 12 * y) + 0.38 * sin(a * 7)) * wr +
            0.28 * wr * sin(124 * y + a * 4),
          f = 1 + fold;
        pts.push(w * cos(a) * f, y, d * sin(a) * f + z);
        uv.push(j / n, i / (rows.length - 1));
        co.push(c.r * f, c.g * f, c.b * f);
        if (i && j) idx.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1);
      }
    }
    for (let j = 1; j < n - 1; j++) {
      let i = (rows.length - 1) * (n + 1);
      idx.push(0, j, j + 1, i, i + j + 1, i + j);
    }
    g.setIndex(idx);
    for (let [name, l, v] of [
      ["position", pts, 3],
      ["uv", uv, 2],
      ["color", co, 3],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(l, v));
    g.computeVertexNormals();
    let a = mesh(own(g), m, parent);
    a.castShadow = a.receiveShadow = true;
    return a;
  }
  // A skin of elliptical rings transported along the joint chain, with folds near the joint.
  function sleeve(leg) {
    let n = 18,
      L = 29,
      rows = [];
    for (let i = 0; i < L; i++) {
      let t = i / (L - 1),
        c = leg
          ? t < 0.12 || abs(t - 0.49) < 0.07
            ? coal
            : pants
          : t > 0.67
            ? burg
            : t < 0.08
              ? coal
              : skin;
      rows.push([t, 0.1, 0.1, 0, c]);
    }
    let a = loft(root, rows, fabric, 0, n),
      g = a.geometry;
    a.frustumCulled = false;
    let radial = V(),
      B = V(),
      C = V(),
      axis = V(),
      side = V(),
      front = V(),
      p0 = V(),
      p1 = V();
    return (A, M, E, pressure) => {
      let pos = g.attributes.position;
      for (let i = 0; i < L; i++) {
        let t = i / (L - 1),
          l = clamp(2 * t),
          h = clamp(2 * t - 1);
        B.copy(A).lerp(M, l);
        C.copy(M).lerp(E, h);
        let w = clamp((t - 0.39) / 0.22);
        p0.copy(B).lerp(C, w);
        if (w > 0 && w < 1) {
          let u = w;
          p0.copy(A)
            .lerp(M, 0.78)
            .multiplyScalar((1 - u) ** 2)
            .addScaledVector(M, 2 * (1 - u) * u)
            .addScaledVector(p1.copy(M).lerp(E, 0.22), u * u);
        }
        axis.subVectors(M, A).normalize().lerp(p1.subVectors(E, M).normalize(), w).normalize();
        side.set(1, 0, 0).addScaledVector(axis, -axis.x).normalize();
        front.crossVectors(side, axis).normalize();
        let width = leg
          ? 0.088 + 0.021 * t + 0.012 * cos(t * TAU) + 0.005 * sin(4 * PI * t)
          : 0.048 + 0.036 * t + 0.011 * sin(PI * t);
        if (!leg && t > 0.9) width *= 1 - 0.4 * (t - 0.9) * 10;
        for (let j = 0; j <= n; j++) {
          let u = (TAU * j) / n,
            wr =
              (0.038 + 0.034 * cos(4 * PI * t) + pressure * 0.022) * sin(t * 57 + sin(2 * u + t * 15) * 1.6) +
              0.025 * sin(111 * t + u * 5) +
              0.024 * cos(u * 6 + t * 20);
          let rr = width * (1 + wr);
          radial
            .copy(p0)
            .addScaledVector(side, rr * cos(u))
            .addScaledVector(front, rr * (leg ? 1.12 : 1.04) * sin(u));
          pos.setXYZ(i * (n + 1) + j, radial.x, radial.y, radial.z);
        }
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
    };
  }
  function plank(p, k) {
    let n = 68,
      geo = new T.BufferGeometry(),
      pos = [],
      uv = [],
      indices = [[], [], [], []];
    for (let j = 0; j <= n; j++) {
      let v = j / n,
        z = (v - 0.52) * 1.78,
        w = (0.049 + 0.017 * (2 * v - 1) ** 2) * sqrt(1 - clamp((abs(v - 0.5) - 0.466) / 0.034) ** 2 * 0.996),
        h = 0.017 - 0.008 * abs(v * 2 - 1) ** 3;
      let y =
        0.006 +
        0.125 * clamp((0.127 - v) / 0.127) ** 2 +
        0.08 * clamp((v - 0.896) / 0.104) ** 2 +
        0.009 * sin(PI * v);
      let row = [
        [-w, 0],
        [w, 0],
        [w, 0.003],
        [w - 0.001, h - 0.002],
        [w - 0.004, h],
        [-w + 0.004, h],
        [-w + 0.001, h - 0.002],
        [-w, 0.003],
      ];
      for (let [i, [x, b]] of row.entries()) {
        pos.push(x, y + b, z);
        uv.push(0.5 + x / (2 * w), 1 - v);
        let l = j * 8 + i,
          b2 = j * 8 + ((i + 1) % 8);
        if (j) indices[[0, 1, 2, 1, 3, 1, 2, 1][i]].push(l - 8, l, b2, b2, b2 - 8, l - 8);
      }
    }
    let arr = [];
    indices.forEach((v, i) => {
      geo.addGroup(arr.length, v.length, i);
      arr.push(...v);
    });
    geo.setIndex(arr);
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    let a = mesh(own(geo), [dark, metal, orange, surf(0xffffff, 0.28, 0.13, { map: sheet })], p);
    a.castShadow = a.receiveShadow = true;
    let bend = geo.attributes.position;
    return (pressure, slopeChange) => {
      for (let j = 0; j < pos.length; j += 3) {
        let z = pos[j + 2];
        bend.array[j + 1] =
          pos[j + 1] -
          0.009 * pressure * sin(PI * (z / 1.78 + 0.52)) +
          0.87 * max(0, abs(z) - 0.19) ** 2 * slopeChange;
      }
      bend.needsUpdate = true;
      geo.computeVertexNormals();
    };
  }
  const torso = group(root);
  let rows = [];
  for (let i = 0; i <= 42; i++) {
    let t = i / 42,
      y = t * 0.637 - 0.12,
      w = 0.215 - 0.039 * sin(t * PI) + 0.028 * t ** 4,
      d = 0.155 - 0.024 * sin(t * PI) + 0.004 * sin(18 * t);
    if (i > 36) {
      w -= 0.016 * (i - 36);
      d -= 0.006 * (i - 36);
    }
    rows.push([y, w, d, -0.03 * t, i <= 1 ? coal : i < 30 ? skin : burg]);
  }
  let coat = loft(torso, rows, fabric, 0.039, 42);
  for (let k of [-1, 1]) {
    tube(
      torso,
      [V(k * 0.206, 0.42, 0.04), V(k * 0.166, 0.34, 0.102), V(k * 0.132, 0.33, 0.109), V(0, 0.29, 0.135)],
      0.003,
      snowy,
    );
    tube(
      torso,
      [V(k * 0.17, 0.08, -0.06), V(k * 0.145, 0.01, -0.104), V(k * 0.125, -0.067, -0.109)],
      0.005,
      dark,
    );
  }
  tube(torso, [V(0, -0.11, -0.16), V(0, 0.22, -0.157), V(0, 0.43, -0.195)], 0.007, dark);
  let hood = group(torso, 0, 0.446, 0.113);
  hood.rotation.x = -0.58;
  loft(
    hood,
    [
      [-0.128, 0.07, 0.037],
      [-0.1, 0.131, 0.066],
      [-0.05, 0.157, 0.082],
      [0.02, 0.16, 0.091],
      [0.09, 0.139, 0.068],
      [0.106, 0.108, 0.061],
    ],
    red,
    0.05,
  );
  oval(hood, 0, 0.098, 0, 0.215, 0.062, 0.131, rubber);
  loft(
    torso,
    [
      [0.438, 0.137, 0.126, -0.035],
      [0.525, 0.134, 0.138, -0.028],
      [0.563, 0.112, 0.129, -0.03],
    ],
    dark,
    0.037,
  );
  // woven chevron on the back
  for (let k of [-1, 1]) tube(torso, [V(k * 0.061, 0.16, 0.135), V(0, 0.225, 0.132)], 0.009, shell);
  const head = group(torso, 0, 0.586, -0.049);
  oval(head, 0, -0.004, 0.003, 0.232, 0.283, 0.247, dark);
  loft(
    head,
    [
      [-0.014, 0.119, 0.133, -0.006],
      [0.047, 0.138, 0.152, -0.013],
      [0.111, 0.128, 0.145, -0.005],
      [0.159, 0.105, 0.112],
      [0.185, 0.063, 0.071],
      [0.194, 0.01, 0.012],
    ],
    snowy,
    0,
    36,
  );
  for (let k of [-1, 1]) {
    oval(head, k * 0.117, -0.038, 0.017, 0.041, 0.117, 0.094, rubber);
    for (let b = 0; b < 3; b++)
      oval(head, k * (0.045 + 0.023 * b), 0.182 - b * 0.011, 0.016, 0.013, 0.012, 0.066, dark);
    tube(
      head,
      [V(k * 0.107, 0.005, 0.076), V(k * 0.093, -0.126, -0.012), V(k * 0.063, -0.112, -0.084)],
      0.009,
      shell,
    );
  }
  loft(
    head,
    [
      [0.005, 0.139, 0.154],
      [0.044, 0.141, 0.156],
    ],
    shell,
  );
  oval(head, 0, -0.012, -0.115, 0.273, 0.133, 0.122, rubber);
  oval(head, 0, -0.012, -0.128, 0.266, 0.115, 0.118, glass);
  box(head, 0, 0.02, 0.157, 0.073, 0.021, 0.005, orange);
  for (let k of [-1, 1]) {
    let foot = group(root),
      flex = plank(foot, k);
    box(foot, 0, 0.034, 0, 0.074, 0.022, 0.37, dark);
    for (let d of [-1, 1]) {
      let z = d * 0.172;
      box(foot, 0, 0.056, z, 0.079, 0.034, 0.093, metal);
      box(foot, 0, 0.08, z, 0.09, 0.037, 0.06, shell);
      box(foot, 0, 0.105, z, 0.08, 0.019, 0.035, orange);
      for (let side of [-1, 1]) {
        item(foot, rod, side * 0.025, 0.077, z + d * 0.036, 0.013, 0.006, 0.013, dark);
        tube(
          foot,
          [
            V(side * 0.034, 0.085, z),
            V(side * 0.041, 0.076, z - d * 0.052),
            V(side * 0.039, 0.059, z - d * 0.079),
          ],
          0.005,
          metal,
        );
      }
    }
    box(foot, 0, 0.118, 0.185, 0.069, 0.055, 0.05, dark).rotation.x = 0.34;
    box(foot, 0, 0.123, 0.209, 0.061, 0.018, 0.041, orange);
    box(foot, 0, 0.061, -0.018, 0.105, 0.029, 0.306, rubber);
    loft(
      foot,
      [
        [0.068, 0.053, 0.147, -0.023],
        [0.082, 0.064, 0.151, -0.023],
        [0.127, 0.061, 0.137, -0.017],
        [0.166, 0.06, 0.105, 0.004],
        [0.192, 0.065, 0.085, 0.014],
        [0.26, 0.072, 0.077, 0.006],
      ],
      snowy,
    );
    loft(
      foot,
      [
        [0.153, 0.063, 0.084, 0.013],
        [0.18, 0.073, 0.084, 0.01],
        [0.248, 0.079, 0.084, -0.009],
        [0.318, 0.086, 0.091, -0.019],
        [0.332, 0.079, 0.087, -0.024],
      ],
      shell,
    );
    loft(
      foot,
      [
        [0.278, 0.086, 0.096, -0.019],
        [0.307, 0.087, 0.096, -0.023],
      ],
      orange,
    );
    for (let i = 0; i < 4; i++) {
      let h = 0.132 + i * 0.046,
        z = -0.087 + i * 0.017;
      box(foot, k * 0.063, h, z + 0.023, 0.021, 0.018, 0.077, metal).rotation.x = -0.22;
      box(foot, k * 0.075, h + 0.005, z + 0.037, 0.013, 0.017, 0.041, orange);
      tube(foot, [V(k * 0.055, h, z), V(0, h + 0.012, z - 0.039), V(-k * 0.05, h, z)], 0.005, metal);
    }
    for (let side of [-1, 1]) {
      item(foot, rod, side * 0.073, 0.189, 0.024, 0.034, 0.007, 0.034, metal).rotation.z = PI / 2;
      item(foot, rod, side * 0.079, 0.189, 0.024, 0.021, 0.008, 0.021, dark).rotation.z = PI / 2;
      tube(
        foot,
        [V(side * 0.029, 0.078, 0.099), V(side * 0.054, 0.063, 0.124), V(side * 0.06, 0.047, 0.186)],
        0.004,
        metal,
      );
    }
    let glove = group(root);
    oval(glove, 0, 0, 0, 0.109, 0.158, 0.126, dark);
    oval(glove, -k * 0.046, -0.016, -0.023, 0.046, 0.078, 0.064, shell);
    for (let j = 0; j < 4; j++) oval(glove, 0, -0.055 + j * 0.024, -0.047, 0.093, 0.027, 0.063, rubber);
    let shaft = group(glove, 0, 0, -0.026);
    item(shaft, rod, 0, -0.51, 0, 0.015, 1.15, 0.015, shell);
    item(shaft, rod, 0, -0.12, 0, 0.043, 0.19, 0.043, rubber);
    item(shaft, rod, 0, -0.32, 0, 0.016, 0.228, 0.016, orange);
    item(shaft, rod, 0, -1.03, 0, 0.092, 0.008, 0.092, dark);
    item(shaft, rod, 0, -1.09, 0, 0.009, 0.088, 0.009, metal);
    legs.push({ foot, k, glove, shaft, flex, trousers: sleeve(true), arm: sleeve(false) });
  }
  if (ghost) {
    let mat = new T.MeshBasicMaterial({
      color: 0x9cebff,
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
      side: T.DoubleSide,
    });
    root.traverse((o) => {
      if (o.isMesh) {
        o.material = mat;
        o.castShadow = false;
      }
    });
  }
  function pose(r, t, cheer = 0) {
    let { x, z, turn = 0, air = 0 } = r,
      l = r.lean || 0,
      press = r.impact || 0,
      grab = clamp(r.grip || 0),
      v = clamp(r.speed / 26),
      fly = clamp(air * 1.6),
      c = current;
    let sample = (a, b) => surface(c, a, b),
      a = turn + (r.spin || 0),
      s = sin(a),
      co = cos(a),
      y = sample(x, z),
      g = Math.atan((sample(x + s * 0.36, z - co * 0.36) - sample(x - s * 0.36, z + co * 0.36)) / 0.72);
    let onRail = r.rail > 0 ? 1 : 0;
    root.position.set(x, y + 0.005 + air + (onRail ? r.boxY || 0.46 : 0), z);
    root.rotation.order = "YXZ";
    root.rotation.set(
      mix(g, clamp((r.vy || 0) * 0.023, -0.28, 0.25), fly) - grab * 0.13,
      -a + onRail * (r.test?.side ? 1.52 : 0.14),
      r.fall ? 1.2 : 0,
    );
    if (air > 0 && abs(r.flipAngle || 0) > 0.001) {
      let f = r.flipAngle,
        pivot = V(0, 0.71, 0);
      // Off-axis spin or full somersault centred on the skier's mass.
      if (r.cork) {
        root.rotateZ(r.cork * 1.35 * sin(f / 2));
        root.rotateX(-0.74 * sin(f / 2));
      } else root.rotateX(f);
      root.position.add(V(0, 0.71, 0).sub(pivot.applyQuaternion(root.quaternion)));
    }
    let hip = V(
      l * 0.32,
      0.94 -
        0.119 * v -
        0.122 * abs(l) -
        0.16 * press -
        0.15 * fly -
        (r.flipAngle ? 0.095 : 0) -
        0.11 * (r.crouch || 0) +
        0.009 * sin(t * 7),
      0.064 + 0.106 * v,
    );
    torso.position.copy(hip);
    torso.rotation.order = "ZXY";
    torso.rotation.set(-0.21 - v * 0.45 - 0.15 * press - 0.11 * grab, 0.36 * turn + 0.24 * grab, -l * 0.265);
    head.rotation.x = 0.25 + 0.31 * v;
    head.rotation.y = turn * 0.5;
    torso.updateMatrix();
    for (let { foot, k, glove, shaft, flex, trousers, arm } of legs) {
      let sx = k * (0.157 + 0.077 * abs(l)),
        sz = k * l * 0.16,
        wx = x + sx * co - sz * s,
        wz = z + sz * co + sx * s;
      let groundY = sample(wx, wz) - y - sin(-g) * sz,
        edge = -l * 0.6,
        fy = mix(
          clamp(groundY, -0.115, 0.115) + abs(edge) * 0.051,
          grab * (k > 0 ? 0.25 : 0.14),
          max(fly, onRail),
        );
      foot.position.set(sx, fy, sz);
      foot.rotation.set(grab * (k > 0 ? -0.32 : 0.18), k * grab * -0.37, edge);
      let curve =
        (sample(wx + s * 0.75, wz - co * 0.75) + sample(wx - s * 0.75, wz + co * 0.75) - 2 * sample(wx, wz)) /
        0.99;
      flex((1 - fly) * clamp(0.65 - k * l), clamp(curve, -0.03, 0.22) * (1 - fly));
      let low = foot.localToWorld
        ? V(0, 0.234, -0.007).applyQuaternion(foot.quaternion).add(foot.position)
        : null;
      let knee = V(
        sx + 0.215 * l,
        fy + 0.509 - 0.065 * k * l - 0.047 * press,
        -0.139 - 0.129 * v - press * 0.082 - fly * 0.107 + sz * 0.6,
      );
      trousers(low, knee, hip.clone().add(V(k * 0.101, -0.008, 0)), press);
      let shoulder = V(k * 0.179, 0.414, -0.024).applyMatrix4(torso.matrix);
      let elbow = shoulder
        .clone()
        .add(
          V(
            k * (0.137 + 0.186 * fly + 0.166 * onRail),
            cheer ? 0.24 : -0.244 + 0.139 * fly + 0.16 * onRail,
            0.111 - 0.122 * fly,
          ),
        );
      let hand = elbow
        .clone()
        .add(V(k * (0.034 + 0.149 * onRail), cheer ? 0.23 : -0.128 + l * k * 0.148, -0.288 + fly * 0.22));
      if (k === (r.grabSide || 1) && grab) {
        let reach = V(k * 0.06, 0.045, 0.244)
          .applyQuaternion(foot.quaternion)
          .add(foot.position);
        hand.lerp(reach, grab);
        elbow.lerp(
          shoulder
            .clone()
            .lerp(reach, 0.5)
            .add(V(k * 0.17, 0, 0.085)),
          grab,
        );
      }
      arm(hand, elbow, shoulder, press);
      glove.position.copy(hand);
      shaft.rotation.set(-0.98 - 0.56 * fly - 0.41 * onRail, 0, k * 0.176 + sin(t * 4) * 0.03);
    }
  }
  return { root, pose };
}
