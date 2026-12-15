"use strict";
const kits = [0xff9700, 0x15c7b1, 0xe54c30, 0x4ab4ff, 0xd975d4];
function jacket(p, rows, colors) {
  let g = new T.BufferGeometry(),
    pts = [],
    idx = [],
    cols = [],
    n = 32;
  for (let j = 0; j < rows.length; j++) {
    let [y, w, d, z] = rows[j];
    for (let k = 0; k < n; k++) {
      let a = (k * TAU) / n,
        f = 1 + 0.016 * sin(k * 7 + j * 0.83) + 0.013 * sin(k * 4);
      pts.push(w * cos(a) * f, y + 0.005 * sin(4 * a + j), z + d * sin(a) * f);
      cols.push(...col(colors[j]));
      let i = j * n + k,
        b = j * n + ((k + 1) % n);
      if (j) idx.push(i - n, i, b, b, b - n, i - n);
    }
  }
  g.setIndex(idx);
  g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  let o = mesh(own(g), own(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })), p);
  o.castShadow = o.receiveShadow = true;
}
function skier(kit = 0, ghost = false) {
  const dark = 0x172b33,
    pants = 0x16423e,
    red = 0x922334,
    orange = kits[kit],
    gold = 0xffb726;
  const root = group(scene),
    body = group(root),
    head = group(body, 0, 0.622, -0.038),
    legs = [];
  jacket(
    body,
    [
      [0, 0.2, 0.145, 0.02],
      [0.036, 0.218, 0.15, 0.02],
      [0.079, 0.226, 0.161, 0.014],
      [0.12, 0.207, 0.158, 0.014],
      [0.15, 0.22, 0.155, 0.01],
      [0.28, 0.208, 0.15, 0],
      [0.4, 0.24, 0.16, -0.01],
      [0.42, 0.253, 0.168, -0.01],
      [0.53, 0.252, 0.15, -0.016],
      [0.595, 0.167, 0.119, -0.02],
      [0.599, 0.1, 0.08, 0],
    ],
    [dark, dark, orange, orange, orange, orange, orange, red, red, red, red],
  );
  oval(body, 0, 0.561, 0.087, 0.43, 0.207, 0.285, red);
  oval(body, 0, 0.608, 0.116, 0.34, 0.12, 0.224, dark);
  oval(head, 0, 0.068, 0, 0.216, 0.253, 0.223, 0x2d2524);
  oval(head, 0, 0.178, -0.02, 0.303, 0.31, 0.327, 0xf9f6e8);
  oval(head, 0, 0.128, -0.018, 0.315, 0.108, 0.334, ink);
  oval(head, 0, 0.113, -0.115, 0.302, 0.126, 0.184, 0x158093);
  for (let k of [-1, 1]) {
    oval(head, 0.13 * k, 0.078, 0, 0.054, 0.143, 0.126, dark);
    box(head, k * 0.06, 0.277, 0.075, 0.016, 0.028, 0.097, ink).rotation.x = 0.74;
    box(body, k * 0.066, 0.315, 0.162, 0.047, 0.184, 0.016, chalk).rotation.z = k * 0.61;
    box(body, k * 0.039, 0.291, 0.172, 0.02, 0.088, 0.012, red).rotation.z = k * 0.6;
  }
  let hip = oval(root, 0, 0.9, 0, 0.413, 0.264, 0.337, pants);
  for (let k of [-1, 1]) {
    let foot = group(root),
      ski = group(foot);
    box(ski, 0, 0.017, 0, 0.114, 0.033, 1.58, dark);
    box(ski, 0, 0.039, 0, 0.112, 0.014, 1.585, red);
    for (let i = 0; i < 5; i++)
      box(
        ski,
        0,
        0.052 + i * i * 0.005,
        -0.79 - i * 0.038,
        0.117 - i * i * 0.002,
        0.03,
        0.044,
        orange,
      ).rotation.x = 0.22 * i;
    box(ski, 0, 0.048, 0.719, 0.115, 0.011, 0.1, orange);
    box(ski, 0, 0.057, 0, 0.118, 0.074, 0.47, 0x10141b);
    box(ski, 0, 0.121, -0.044, 0.144, 0.146, 0.337, 0xe07910);
    box(ski, 0, 0.219, 0.015, 0.151, 0.22, 0.192, orange);
    for (let h of [0.164, 0.22, 0.264]) box(ski, 0, h, 0.01, 0.16, 0.021, 0.206, dark);
    box(ski, 0, 0.128, 0.16, 0.119, 0.13, 0.076, ink);
    box(ski, 0, 0.174, 0.17, 0.1, 0.036, 0.091, chalk);
    let parts = [];
    for (let [w, d, color] of [
      [0.213, 0.236, pants],
      [0.174, 0.208, pants],
      [0.167, 0.17, red],
      [0.148, 0.163, orange],
      [0.018, 0.018, 0x222f3b],
    ]) {
      let m = item(root, rod, 0, 0, 0, w, 0.4, d, color);
      parts.push(m);
    }
    legs.push({
      foot,
      k,
      parts,
      knee: oval(root, 0, 0, 0, 0.199, 0.214, 0.219, pants),
      elbow: oval(root, 0, 0, 0, 0.184, 0.182, 0.194, red),
      hand: oval(root, 0, 0, 0, 0.134, 0.166, 0.146, dark),
      basket: oval(root, 0, 0, 0, 0.095, 0.044, 0.095, dark),
      shoulder: oval(root, 0, 0, 0, 0.19, 0.19, 0.19, red),
    });
  }
  if (ghost) {
    let m = own(
      new T.MeshBasicMaterial({ transparent: true, opacity: 0.19, color: 0x47d7ff, depthWrite: false }),
    );
    root.traverse((o) => {
      if (o.isMesh) {
        o.material = m;
        o.castShadow = false;
      }
    });
  }
  function pose(r, t, cheer = 0) {
    let { x, z, lean: l, turn, air } = r,
      y = ground(x, z),
      g = Math.atan(slope(x, z)),
      f = clamp(r.speed / 23),
      impact = r.impact || 0,
      tilt = r.rail > 0 ? 0.68 : 0;
    let buck = 0.016 * sin(t * 8) * f,
      high = 0.96 - abs(l) * 0.149 - f * 0.113 - clamp(air) * 0.14 - impact * 0.18 + buck;
    root.position.set(x, y + 0.068 + air + (r.rail > 0 ? 0.27 : 0), z);
    root.rotation.order = "YXZ";
    root.rotation.set(-g + clamp(air) * 0.1, -turn + (r.spin || 0) + tilt, r.fall ? 1.13 : 0);
    let hx = l * 0.3,
      hz = 0.093 + f * 0.08;
    hip.position.set(hx, high, hz);
    body.position.copy(hip.position);
    body.rotation.order = "ZXY";
    body.rotation.set(
      -0.19 - 0.53 * f - 0.16 * abs(l) - impact * 0.27,
      -tilt * 0.57 + turn * 0.35,
      -l * 0.28,
    );
    head.rotation.x = 0.14 + f * 0.35;
    head.rotation.y = turn * 0.44;
    body.updateMatrix();
    for (let leg of legs) {
      let { k, foot, parts } = leg;
      let stance = 0.166 + 0.064 * abs(l),
        ankle = V(k * stance, 0.25, k * l * 0.132);
      foot.position.set(ankle.x, 0, ankle.z);
      foot.rotation.z = -l * 0.32;
      let knee = leg.knee.position.set(
        ankle.x + 0.18 * l,
        0.54 + impact * 0.009 - 0.064 * k * l,
        -0.157 - 0.135 * f - 0.13 * impact + ankle.z * 0.64,
      );
      let joint = V(hx + 0.104 * k, high, hz);
      let sh = leg.shoulder.position.copy(V(k * 0.232, 0.497, 0).applyMatrix4(body.matrix));
      let elbow = leg.elbow.position
        .copy(sh)
        .add(V(k * (0.16 + 0.18 * clamp(air)), cheer ? 0.24 : -0.231, 0.117 - 0.17 * clamp(air)));
      let hand = leg.hand.position
        .copy(elbow)
        .add(
          V(
            k * (0.068 + 0.11 * clamp(air)),
            cheer ? 0.25 : -0.111 + l * k * 0.164,
            -0.272 + clamp(air) * 0.28,
          ),
        );
      let tip = leg.basket.position
        .copy(hand)
        .add(V(k * 0.33, cheer ? -0.2 : -min(hand.y - 0.062, 0.73), 0.941));
      for (let [i, a, b] of [
        [0, joint, knee],
        [1, knee, ankle],
        [2, sh, elbow],
        [3, elbow, hand],
        [4, hand, tip],
      ]) {
        let m = parts[i],
          v = b.clone().sub(a);
        m.position.copy(a).lerp(b, 0.5);
        m.scale.y = v.length() + (i === 4 ? 0.135 : 0.068);
        m.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
      }
    }
  }
  return { root, pose };
}
const trails = new T.InstancedMesh(
  cube,
  new T.MeshBasicMaterial({ color: 0x6386a1, opacity: 0.29, transparent: true, depthWrite: false }),
  440,
);
const flakes = new T.InstancedMesh(
  stone,
  new T.MeshBasicMaterial({ color: 0xf9fdff, transparent: true, opacity: 0.52, depthWrite: false }),
  144,
);
scene.add(trails, flakes);
trails.count = flakes.count = 0;
trails.frustumCulled = flakes.frustumCulled = false;
let lastTrail = null,
  trailIndex = 0;
function spray(r, t) {
  let o = new T.Object3D();
  if (!lastTrail || hypot(lastTrail.x - r.x, lastTrail.z - r.z) > 0.52) {
    if (lastTrail && lastTrail.z > r.z && lastTrail.z - r.z < 4 && !r.air && !lastTrail.air) {
      for (let k of [-1, 1]) {
        let a = V(lastTrail.x + 0.19 * k, ground(lastTrail.x, lastTrail.z) + 0.079, lastTrail.z),
          b = V(r.x + 0.19 * k, ground(r.x, r.z) + 0.079, r.z),
          d = b.clone().sub(a);
        o.position.copy(a).lerp(b, 0.5);
        o.scale.set(0.049 + 0.03 * abs(r.lean), 0.009, d.length() + 0.07);
        o.quaternion.setFromUnitVectors(V(0, 0, -1), d.normalize());
        o.updateMatrix();
        trails.setMatrixAt(trailIndex++ % 440, o.matrix);
      }
      trails.count = min(trailIndex, 440);
      trails.instanceMatrix.needsUpdate = true;
    }
    lastTrail = { x: r.x, z: r.z, air: r.air };
  }
  let a = clamp(abs(r.lean) + r.impact + (input.brake ? 0.58 : 0) + 0.07) * clamp(r.speed / 8);
  flakes.count = r.air ? 0 : floor(a * 140);
  for (let j = 0; j < flakes.count; j++) {
    let f = (j * 0.618 + t * 2.15) % 1,
      z = r.z + f * 2.42,
      x = r.x + (j % 3 === 0 ? 0.21 : -0.21) - r.lean * f * (0.65 + sin(43 * j) * 0.6);
    o.position.set(x, ground(x, z) + 0.13 + sin(PI * f) * a * (0.36 + 0.32 * cos(j * 71)), z);
    o.scale.setScalar((0.051 + 0.095 * a) * (1 - f));
    o.updateMatrix();
    flakes.setMatrixAt(j, o.matrix);
  }
  flakes.instanceMatrix.needsUpdate = true;
}
