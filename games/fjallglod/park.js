"use strict";
function fir(lod) {
  let rand = rng(115 + lod),
    p = [],
    colors = [];
  function face(a, b, c, shade, m = 1) {
    let colr = col(shade).multiplyScalar(m);
    for (let q of [a, b, c]) {
      p.push(...q);
      colors.push(...colr);
    }
  }
  let layers = [17, 11, 5][lod],
    arms = [10, 9, 5][lod];
  for (let j = 0; j < layers; j++) {
    let t = j / layers,
      y = 0.14 + 0.85 * t,
      R = 0.19 * (1 - t) ** 0.74;
    for (let i = 0; i < arms; i++) {
      let ang = (i * TAU) / arms + j * 2.39,
        r = R * (0.75 + 0.39 * rand()),
        w = (r * 2.85) / arms;
      let point = (d, v, h) => [d * cos(ang) - v * sin(ang), h, d * sin(ang) + v * cos(ang)];
      let a = point(0, 0, min(1, y + (lod === 2 ? 0.22 : 0.114))),
        b = point(r, -w, y - 0.06 * rand()),
        c = point(r, w, y - 0.042 * rand()),
        d = point(0, 0, y - 0.07);
      let light = 0.59 + 0.39 * rand();
      if (lod === 2) face(a, c, b, 0xb6cfdd, light);
      else face(a, c, b, 0x44615d, light);
      if (lod === 2) continue;
      face(d, b, c, 0x173b38);
      for (let k = lod ? -1 : -3; k <= (lod ? 1 : 3); k++) {
        let u = k * w * (lod ? 0.85 : 0.41),
          v = rand() * 0.53 + 0.68,
          Y = y - 0.066 * rand(),
          base = point(r * 0.19, u * 0.27, y + 0.095);
        let tip = point(r * v, u, Y - 0.03),
          l = point(r * v * 0.86, u - w * (lod ? 0.7 : 0.37), Y),
          h = point(r * v * 0.88, u + w * (lod ? 0.7 : 0.37), Y),
          cap = point(r * v * 0.78, u, Y + 0.022);
        if (lod) {
          face(base, h, l, 0xe6f4ff, light);
          face(l, h, tip, 0x254338);
          continue;
        }
        face(base, h, cap, 0xf5fbff, light);
        face(base, cap, l, 0xe8f2fe, light);
        face(l, cap, h, 0xc0d7e9, light);
        face(l, h, tip, 0x24493e);
        face(base, l, tip, 0x132f33);
        face(base, tip, h, 0x254437);
      }
    }
  }
  for (let i = 0; i < 6; i++)
    face(
      [0, 0.93, 0],
      [0.017 * cos((i * PI) / 3), -0.05, 0.017 * sin((i * PI) / 3)],
      [0.017 * cos(((i + 1) * PI) / 3), -0.05, 0.017 * sin(((i + 1) * PI) / 3)],
      0x493b32,
    );
  let g = own(new T.BufferGeometry());
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
function initForest(custom = []) {
  clear(forest);
  forest = group(scene);
  let trees = [],
    rand = rng(519),
    obj = new T.Object3D(),
    list = runs.concat(custom);
  for (let i = 0; i < 66000; i++) {
    let x = 2200 * (rand() - 0.5),
      z = rand() * 2170,
      h = ground(x, z);
    if (list.some((c) => abs(z - c.size * 0.42 - c.end) < 9 && abs(x - c.mid(z) + c.width + 6) < 9)) continue;
    if (
      rand() >
        (0.69 + 0.24 * cos(x * 0.053 + z * 0.048) + 0.18 * sin(z * 0.089)) * clamp(2 - h / 255, 0.07, 1) ||
      list.some(
        (c) =>
          z > c.end - 8 &&
          z < c.start + 28 &&
          (abs(x - c.mid(z)) < c.width + 2.9 || abs(x - c.x - 64) < 5 || (c.lift && abs(x - c.lift(z)) < 6)),
      )
    )
      continue;
    let a = (4 + rand() * 12) * (h > 370 ? 0.62 : 1);
    obj.position.set(x, h - 0.41, z);
    obj.rotation.set(0.055 * rand(), rand() * TAU, 0.04 * rand());
    obj.scale.set(a, a * (0.79 + rand() * 0.45), a);
    obj.updateMatrix();
    trees.push([x, z, obj.matrix.clone()]);
  }
  let batches = [90, 420, 7500].map((n, i) => {
    let o = new T.InstancedMesh(
      fir(i),
      own(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })),
      n,
    );
    o.castShadow = i === 0;
    o.receiveShadow = i < 2;
    o.frustumCulled = false;
    forest.add(o);
    return o;
  });
  let last = V(0, -900, 0),
    lookDir = V();
  forest.userData.refresh = () => {
    let pos = camera.position,
      dir = camera.getWorldDirection(V());
    if (last.distanceToSquared(pos) < 36 && dir.dot(lookDir) > 0.99) return;
    lookDir.copy(dir);
    last.copy(pos);
    let b = page === "build";
    for (let o of batches) o.count = 0;
    for (let [x, z, m] of trees) {
      let d = (x - pos.x) ** 2 + (z - pos.z) ** 2;
      if (
        (b && d > (zoom * 1.35 + 200) ** 2) ||
        (!b &&
          (d > (levelQ === 1 ? 410 : 610) ** 2 ||
            (d > 44 ** 2 && dir.x * (x - pos.x) + dir.z * (z - pos.z) < 0.13 * sqrt(d))))
      )
        continue;
      let o =
        batches[b ? 2 : d < (levelQ === 1 ? 24 : 39) ** 2 ? 0 : d < (levelQ === 1 ? 68 : 108) ** 2 ? 1 : 2];
      if (o.count < o.instanceMatrix.count) o.setMatrixAt(o.count++, m);
    }
    for (let o of batches) o.instanceMatrix.needsUpdate = true;
  };
}
function ribbon(c) {
  extras(c);
  for (let low = c.end - 10; low < c.start + 12; low += 45) {
    let fine = c.pipe || c.features.some((f) => f.z >= low - 18 && f.z < low + 80);
    let point = (u, v) => {
      let z = low + 45 * v,
        x = c.mid(z) + (u - 0.5) * c.width * 2;
      return [x, surface(c, x, z), z];
    };
    let g = grid(page === "build" ? 14 : fine ? 72 : 24, page === "build" ? 16 : fine ? 94 : 33, point);
    let m = mesh(own(g), c.powder ? bankMaterial : pisteMat, detail);
    m.receiveShadow = true;
    m.castShadow = fine;
    if (fine && page !== "build")
      Object.assign(m.userData, { z: low + 22, high: g, low: grid(16, 18, point) });
  }
}
function ramp(p, e, c = current) {
  if (!e.L) e = { ...e, L: 8, h: e.h || 0.61, len: 10, bow: 0, offset: e.x - c.mid(e.z) };
  let { x, z, r, h } = e;
  if (["box", "rail"].includes(e.kind)) {
    let rail = e.kind === "rail",
      w = rail ? 1.02 : r * 2;
    const at = (d, k = 0, v = 0) => V(railX(c, e, z - d) + k, railHeight(c, e, z - d) + v, z - d);
    for (let j = 0; j < e.len; j++) {
      let tint = c.id === 8 ? 0xf12980 : 0xff5816;

      // Horizontal sweep along the track, including its lateral bend.
      let A = at(j),
        B = at(j + 1),
        mid = A.clone().lerp(B, 0.5),
        o = group(p, ...mid);
      o.rotation.order = "YXZ";
      o.rotation.set(Math.asin((B.y - A.y) / A.distanceTo(B)), -Math.atan(B.x - A.x), 0);
      box(o, 0, -0.17, 0, w, 0.32, A.distanceTo(B) + 0.05, 0x103246);
      box(o, 0, -0.029, 0, w, 0.058, A.distanceTo(B) + 0.02, 0x65768a);
      for (let k of [-1, 1]) {
        beam(p, at(j, k * w * 0.49, -0.07), at(j + 1, k * w * 0.49, -0.07), 0.16, 0xddebff);
        box(o, k * w * 0.498, -0.24, 0, 0.065, 0.16, A.distanceTo(B) + 0.04, tint);
      }
      if (j % 3 === 0) {
        let t = at(j),
          h = t.y - ground(t.x, t.z);
        box(p, t.x, t.y - h * 0.5 - 0.19, t.z, w * 0.57, h, 0.19, ink);
        box(p, t.x, t.y - h + 0.12, t.z, w * 0.88, 0.24, 0.68, tint);
      }
    }
    sign(
      p,
      rail ? "RAIL  /  " + e.len + " M" : "BOX",
      x,
      railHeight(c, e, z) - 0.23,
      z + 0.13,
      min(w, 1.8),
      0.32,
      "#08233c",
      "#61ffff",
    );
  } else {
    if (e.kind === "hopp") {
      let tint = c.id === 8 ? 0xff2976 : 0x007eae;
      for (let k of [-1, 1]) {
        const edge = (u, off = 0) => {
          let Z = z + u,
            X = c.mid(Z) + e.offset + k * (r - 0.59 + off);
          return V(X, surface(c, X, Z) + 0.052, Z);
        };
        for (let j = 0; j < e.L; j++) beam(p, edge(j), edge(j + 1), 0.115, tint);
        for (let j = 0; j < 3; j++) {
          let u = e.L * 0.47 + j * 1.35;
          beam(p, edge(u, -0.19), edge(u + 0.85, -min(1.6, r * 0.4)), 0.19, 0x149dc9);
        }
        let v = edge(0, 0.01);
        let height = e.h > 4 ? 3.8 : 2.4;
        box(p, v.x, v.y + height * 0.43, z, 0.083, height * 1.21, 0.083, ink);
        let cloth = group(p, v.x, v.y + height * 0.68, z);
        cloth.rotation.z = -k * 0.11;
        box(cloth, k * 0.42, 0, 0, 0.84, height * 0.69, 0.046, tint);
        box(cloth, k * 0.42, height * 0.28, 0, 0.85, 0.13, 0.06, 0xffcf33);
        sign(
          cloth,
          e.h > 6 ? "BIG AIR" : "FJÄLLGLÖD",
          k * 0.42,
          0,
          0.034,
          height * 0.5,
          0.53,
          "#0b2b49",
        ).rotation.z = PI * 0.5;
        for (let j = 0; j < 12; j++) beam(p, edge(-e.h * 3 - j), edge(-e.h * 3 - j - 1), 0.15, tint);
      }
    }
    for (let k of [-1, 1]) {
      let X = x + k * (r - 0.48),
        Y = surface(c, X, z);
      if (e.kind === "hopp") {
        box(p, X, Y + 0.59, z, 0.055, 1.2, 0.055, ink);
        box(p, X, Y + 1, z, 0.23, 0.36, 0.065, 0xfc5725);
      }
    }
    for (let j = 0; j < 18; j++) {
      let X = x + ((j - 8.5) * (r - 0.48)) / 9;
      box(p, X, surface(c, X, z) + 0.023, z, (r - 0.48) / 8.8, 0.026, 0.13, 0x25a3c8);
    }
  }
}
let contact = Array.from({ length: 2 }, () => {
  let m = mesh(
    new T.PlaneGeometry(0.29, 1.81),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { amount: { value: 1 } },
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 v;uniform float amount;void main(){vec2 w=abs(v-.5)*2.;gl_FragColor=vec4(.04,.12,.25,amount*exp(-5.*w.x*w.x)*(1.-smoothstep(.59,1.,w.y)));}",
    }),
    scene,
  );
  m.visible = false;
  return m;
});
let trailIndex = 0,
  lastTrail = null;
function instances(g, m, n) {
  let o = new T.InstancedMesh(g, m, n);
  o.count = 0;
  o.frustumCulled = false;
  scene.add(o);
  return o;
}
let trails = instances(
    cube,
    new T.MeshLambertMaterial({ color: 0x54779a, transparent: true, opacity: 0.37, depthWrite: false }),
    900,
  ),
  flakes = instances(
    new T.IcosahedronGeometry(0.64),
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 }),
    280,
  );
const flakeObj = new T.Object3D(),
  dust = rng(77),
  seeds = Array.from({ length: 280 }, () => [dust(), dust(), dust(), dust()]);
function spray(r, t) {
  let on = r.air <= 0 && !r.rail,
    amt = clamp(0.38 + abs(r.lean) * 1.15 + (r.impact || 0) + (input.brake ? 0.8 : 0)),
    o = flakeObj;
  flakes.count = on ? floor(amt * 280 * clamp(r.speed / 9)) : 0;
  for (let m of contact) m.visible = on;
  if (!on) {
    powderCloud(r, t, 0, null);
    lastTrail = null;
    return;
  }
  let now = [-1, 1].map((k) => {
    let x = r.x + k * (0.157 + 0.077 * abs(r.lean)) * cos(r.turn),
      z = r.z + k * 0.19 * sin(r.turn);
    return V(x, surface(current, x, z) + 0.014, z);
  });
  powderCloud(r, t, amt, now);
  now.forEach((v, i) => {
    let o = contact[i];
    o.position.copy(v);
    o.rotation.order = "YXZ";
    let t = r.turn,
      x = v.x,
      z = v.z;
    let pitch = Math.atan(
      surface(current, x + sin(t) * 0.5, z - cos(t) * 0.5) -
        surface(current, x - sin(t) * 0.5, z + cos(t) * 0.5),
    );
    o.rotation.set(-PI / 2 + pitch, -t, 0);
    o.material.uniforms.amount.value = 0.55;
  });
  for (let i = 0; i < flakes.count; i++) {
    let [u, v, w, q] = seeds[i],
      d = (t * 2.9 + u) % 1,
      k = i % 2 ? 1 : -1,
      s = 0.009 + v * 0.039;
    o.position.copy(now[i % 2]);
    o.position.x += d * (k * (v + 0.34) - 2.4 * r.lean) - sin(r.turn) * d * 2;
    o.position.y += d * (1 - d) * w * amt * 6.5;
    o.position.z += 0.34 + d * (0.65 + q * 2);
    o.rotation.set(u, w, t);
    o.scale.set(s * 0.48, s * 0.36, s);
    o.updateMatrix();
    flakes.setMatrixAt(i, o.matrix);
  }
  flakes.instanceMatrix.needsUpdate = true;
  if (lastTrail && now[0].distanceTo(lastTrail[0]) < 0.09) return;
  if (lastTrail)
    now.forEach((v, i) => {
      let delta = v.clone().sub(lastTrail[i]),
        len = delta.length();
      if (len > 5) return;
      o.position.copy(v).lerp(lastTrail[i], 0.5);
      o.scale.set(0.039 + 0.086 * amt, 0.009, len + 0.025);
      o.quaternion.setFromUnitVectors(V(0, 0, 1), delta.normalize());
      o.updateMatrix();
      trails.setMatrixAt(trailIndex++ % 900, o.matrix);
      trails.count = min(900, trailIndex);
      trails.instanceMatrix.needsUpdate = true;
    });
  lastTrail = now;
}

function pressJump() {
  input.held = true;
  input.charging = !race.air;
}
function releaseJump() {
  if (input.charging) input.jump = true;
  input.charging = input.held = false;
}
function autoLine(c, r, offset = 0) {
  let q = r.z - max(3, r.speed * 0.29);
  return {
    steer: r.air ? 0 : clamp(Math.atan(c.tangent(q) + (c.mid(q) + offset - r.x) * 0.18), -1, 1),
    grab: r.air > 0.85,
    brake: r.air > 1.3 && r.airT < 0.56,
  };
}
let opponents = [],
  bots = [],
  attempts = [],
  take = 1;
function parks() {
  overlay(
    "Glimmerdal · Freestyle",
    "Slopestyle",
    '<p>Släpp Hoppa vid kanten. I luften blir Bromsa (↓) en volt. Styr samtidigt för en Cork 720°. Håll kvar för en dubbel på stora hopp. För en frontflip, håll grepp (Hoppa eller G) innan du trycker på volt.</p><div class="stack">' +
      [2, 5, 8]
        .map((i) =>
          btn(
            runs[i].name + "　·　" + levels[runs[i].level],
            "start(" + i + ")",
            i === 5 ? "primary" : "",
            "jump",
          ),
        )
        .join("") +
      btn("Se ett helt åk", "showRun()") +
      btn("Fler åk", "sports()") +
      "</div>",
  );
}
function sports() {
  overlay(
    "Utanför cupen",
    "Välj äventyr",
    '<div class="stack">' +
      btn("Big Air　·　Tre försök", "attempts=[];chooseAir()", "primary", "jump") +
      btn("Halfpipe　·　Blå timmen", "start(8,'pipe')") +
      btn("Skicross　·　Först i mål", "start(7,'cross')") +
      btn("Lössnö　·　Skogsleden", "start(1,'powder')") +
      btn("Härma tricket　·　Två spelare", "attempts=[];take=1;start(5,'duel')") +
      btn("Friåkning　·　Välj bana", "choose()") +
      "</div>",
  );
}
function chooseAir() {
  overlay(
    "Big Air　·　Försök " + (attempts.length + 1) + " av 3",
    "Välj ansats",
    '<p>Följ det vänstra spåret till det stora hoppet. Tryck Volt eller ↓ i luften. Styr samtidigt för en Cork. Håll in för en dubbelvolt.</p><div class="stack">' +
      ["Kort", "Mellan", "Lång"]
        .map((s, i) => btn(s, "take=" + i + ";start(5,'big')", i === 1 ? "primary" : ""))
        .join("") +
      "</div>",
    "sports()",
  );
}
function activityCourse(c, m) {
  if (m === "big" || m === "duel") {
    let a = c.events[4],
      start = a.z + [26, 52, 80][take],
      end = a.z - 77;
    return {
      ...c,
      name: m === "big" ? "Big Air" : animals[attempts.length] + " · Härma tricket",
      events: [a],
      n: 1,
      start,
      end,
      size: start - end,
      features: [a, a.other],
    };
  }
  if (m === "pipe") {
    let start = c.start - 200,
      end = start - 355,
      mid = (z) => c.x + 4 + 0.05 * (z - end);
    return {
      ...c,
      name: "Halfpipe",
      pipe: true,
      start,
      end,
      size: start - end,
      mid,
      tangent: () => -0.05,
      features: [],
      n: 0,
      events: [],
      width: 13,
    };
  }
  if (m === "powder")
    return {
      ...c,
      name: "Lössnö",
      powder: true,
      events: [],
      n: 0,
      features: [0.17, 0.32, 0.49, 0.79].map((t, i) => {
        let z = c.start - t * c.size,
          offset = i % 2 ? 5 : -5;
        return { z, x: c.mid(z) + offset, offset, kind: "hopp", L: 9, h: 1.75, r: 4 };
      }),
    };
  return c;
}
function setupExtra(c) {
  if (mode === "big" || mode === "duel") {
    race.x -= 5;
    race.speed = 7 + take * 3;
  }
  if (mode === "cross") {
    if (!opponents.length) opponents = [1, 2, 3].map((i) => skier(i));
    bots = opponents.map((o, i) => {
      let r = newRace(c);
      r.x += [-6, -3, 4][i];
      return r;
    });
  }
  for (let o of opponents) o.root.visible = mode === "cross";
}
function raceBots() {
  if (mode !== "cross") return;
  bots.forEach((r, i) => {
    let e = current.events[r.next],
      key = autoLine(
        current,
        r,
        2.4 * sin(r.time * 0.55 + i * 2) + (e ? clamp((50 - r.z + e.z) / 26) * (e.x - current.mid(e.z)) : 0),
      );
    key.brake = sin(r.time * 0.76 + i * 2) > 0.98;
    advance(r, current, 0.01, key, db.aid, "cross", () => {});
  });
}
function place() {
  return 1 + bots.filter((r) => r.done || r.z < race.z).length;
}
function extraResult() {
  if (mode === "show") {
    overlay(
      "Visningsåk",
      "Nu är det din tur!",
      btn("Åk Liftparken", "start(5)", "primary") + btn("Visa igen", "showRun()"),
    );
    return true;
  }
  if (!["pipe", "big", "duel", "cross", "powder"].includes(mode)) return false;
  let r = race,
    score = r.bigScore || 0,
    n = r.topName || "Inget landat trick";
  if (["duel", "big"].includes(mode) && !r.finalized) {
    attempts.push({ score, n });
    r.finalized = true;
  }
  let title = n,
    msg =
      (r.maxHeight || 0).toFixed(1) +
      " m över snön　·　" +
      (r.flight || 0).toFixed(2) +
      " s i luften　·　" +
      round(r.distance || 0) +
      " m",
    action = "restart()",
    label = "Åk igen";
  if (mode === "cross") {
    title = "Plats " + place() + " av 4";
    msg = sec(r.time) + "　·　" + round(r.peak * 3.6) + " km/h";
  }
  if (mode === "powder") title = "Skogsleden";
  if (mode === "pipe")
    title =
      round(r.style * 100 + r.landing * 50 + r.tricks.length * 25 + (r.maxHeight || 0) * 10) + " stilpoäng";
  if (mode === "big") {
    msg += "<br>" + score + " p　·　Bäst " + max(...attempts.map((v) => v.score)) + " p";
    action = attempts.length < 3 ? "chooseAir()" : "attempts=[];chooseAir()";
    label = attempts.length < 3 ? "Nästa försök" : "Ny omgång";
  }
  if (mode === "duel") {
    if (attempts.length === 1) {
      msg += " <br>Björnens tur! Härma rävens trick.";
      label = "Nästa spelare";
    } else {
      title = n === attempts[0].n && score ? "Ni klarade det!" : "Nytt försök?";
      msg = attempts.map((v, i) => animals[i] + " · " + v.n).join("<br>");
      action = "attempts=[];restart()";
    }
  }
  overlay(
    current.name,
    title,
    "<p>" +
      msg +
      '</p><div class="stack">' +
      btn(label, action, "primary") +
      btn("Repris", "replay()") +
      btn("Fler åk", "sports()") +
      "</div>",
  );
  return true;
}
function attachEdits(c) {
  c.props = [];
  for (let p of db.plans) {
    let [x, z] = p.nodes[0];
    if (["Hopp", "Box"].includes(p.k) && z < c.start && z > c.end && abs(x - c.mid(z)) < c.width)
      c.props.push({ x, z, r: 3.35, h: p.h, kind: p.k === "Hopp" ? "hopp" : "box" });
  }
  extras(c);
}

function coach(c, r) {
  let e = c.events[r.next],
    d = e ? r.z - e.z : 999,
    o = e ? (e.i === 3 ? e.alt : e.x) - c.mid(e.z) : 0;
  let q = r.z - max(3, r.speed * 0.24),
    a = Math.atan(c.tangent(q) + (c.mid(q) + o * clamp((35 - d) / 18) - r.x) * 0.18);
  let k = { steer: r.air ? 0 : clamp(a, -1, 1) };
  if (e?.kind === "våg" && d < 0.68 && !r.air) k.jump = true;
  if (r.air) {
    k.grab = true;
    if (!r.grip && r.next % 2) k.steer = -0.15;
  }
  if (r.rail) k.steer = 0.32;
  return k;
}
function showRun() {
  start(5, "show");
  document.querySelector("#guide").style.display = "none";
}
function teach() {
  let k = coach(current, race);
  if (race.air > 1.5 && race.next === 5) {
    k.brake = true;
    k.steer = 0.55;
  }
  let label = k.brake
    ? "Volt + styr → Cork"
    : race.rail
      ? "Glid på tvären"
      : k.grab
        ? "Håll för grepp"
        : k.jump
          ? "Hoppa"
          : k.steer < -0.12
            ? "← Vänster"
            : k.steer > 0.12
              ? "Höger →"
              : "Rakt fram";
  if ($("#teach")) $("#teach").textContent = "Visningsåk　·　" + label;
  return k;
}
function tasks(c, r) {
  let a =
    c.type === 2
      ? [
          ["Tre tricktyper", r.tricks.length >= 3],
          ["En sekund i luften", r.flight >= 1],
          ["Landa i varje zon", r.landing === c.n],
        ]
      : c.type === 1
        ? [
            ["Fem i följd", r.best >= 5],
            ["Samla alla fynd", r.hit === c.n],
            ["Håll hela sviten", r.best === c.n],
          ]
        : [
            ["Alla " + (c.type === 4 ? "bågar" : "portar"), r.hit === c.n && !r.resets],
            ["Slå guldtiden", r.time + penalty(c, r) <= c.fast],
            ["Nå " + (c.level * 6 + 43) + " km/h", r.peak * 3.6 >= 43 + c.level * 6],
          ];
  return a.map(([label, won]) => (won ? "✓ " : "○ ") + label).join("　");
}

let liftProgress = 0;
function rideUp() {
  page = "lift";
  liftProgress = 0;
  input = {};
  player.root.visible = ghost.root.visible = false;
  trails.count = flakes.count = 0;
  ui.innerHTML =
    '<div class="corner">' +
    btn("Till toppen", "start(current.id,'free')", "primary") +
    btn("Meny", "menu()") +
    "</div>";
}
function chairCam(dt) {
  let line = cables[0];
  liftProgress += dt * max(6 / current.size, 0.026);
  if (liftProgress >= 1) {
    start(current.id, "free");
    return;
  }
  let p = line.path(liftProgress, 1);
  camera.position.copy(p).add(V(0, -2.31, 0));
  camera.lookAt(p.x - 8, p.y - 6, p.z - 22);
}
function snowMist() {
  let a = document.createElement("canvas");
  a.width = a.height = 128;
  let ctx = a.getContext("2d"),
    rand = rng(307);
  for (let i = 0; i < 2300; i++) {
    let x = rand() * 2 - 1,
      y = rand() * 2 - 1;
    let alpha = clamp(1 - x * x - y * y);
    ctx.fillStyle = "rgba(255,255,255," + 0.13 * alpha * alpha + ")";
    ctx.beginPath();
    ctx.arc(64 + x * 55, 64 + y * 53, 1 + rand() * 6, 0, TAU);
    ctx.fill();
  }
  let t = new T.CanvasTexture(a);
  return instances(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: t,
      color: 0xe6f4ff,
      transparent: true,
      opacity: 0.81,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    192,
  );
}
const plume = snowMist();
// Two continuous wakes. Birth positions stay in world space after takeoff.
const wake = Array.from({ length: 192 }, () => ({ age: 10 }));
let cursor = 0,
  lastSkis = null,
  wakeRace,
  prevClock = 0;
function powderCloud(r, t, amt, now) {
  const dt = clamp(r.time - prevClock, 0, 0.13);
  if (wakeRace !== r || r.time < prevClock || (now && lastSkis && now[0].distanceTo(lastSkis[0]) > 7)) {
    for (let p of wake) p.age = 10;
    lastSkis = null;
    wakeRace = r;
  }
  prevClock = r.time;
  if (now && dt > 0 && r.speed > 1) {
    const steps = Math.ceil(dt * 72),
      power = amt * clamp(r.speed / 9) * (current.powder ? 1.32 : 1);
    for (let j = 0; j < steps; j++)
      for (let i = 0; i < 2; i++)
        for (let layer = 0; layer < 2; layer++) {
          let p = wake[cursor++ % wake.length],
            k = i * 2 - 1,
            w = (j + dust()) / steps,
            a = now[i],
            b = lastSkis?.[i] || a,
            ang = r.turn,
            side = (k * (0.48 + dust() * 1.7) - r.lean * 3.3) * (0.62 + power),
            back = 0.25 + dust() * 0.45,
            load = clamp(0.88 - k * r.lean * 0.42, 0.4, 1.25);
          p.age = dt * w;
          p.life = 0.29 + dust() * 0.28;
          p.x = mix(a.x, b.x, w) - sin(ang) * back;
          p.y = mix(a.y, b.y, w) + 0.065 + 0.09 * dust();
          p.z = mix(a.z, b.z, w) + cos(ang) * back;
          p.dx = side * cos(ang) - sin(ang) * r.speed * 0.46;
          p.dz = side * sin(ang) + cos(ang) * r.speed * 0.46;
          p.dy = (1.7 + dust() * 4.6) * power * load + (r.impact || 0) * 2.1;
          p.size = (layer ? 1.26 : 0.73) * (0.37 + power) * load * (0.72 + dust() * 0.65);
          p.theta = dust() * TAU;
        }
  }
  lastSkis = now;
  plume.count = 0;
  let o = flakeObj;
  for (let p of wake) {
    if (p.age >= p.life) continue;
    let u = p.age,
      f = u / p.life;
    o.position.set(p.x + p.dx * u, p.y + p.dy * u - 3.1 * u * u, p.z + p.dz * u);
    o.quaternion.copy(camera.quaternion);
    o.rotateZ(p.theta + u);
    let sz = p.size * (0.21 + 2.6 * f) * (1 - f * f);
    o.scale.set(sz, sz * 0.78, 1);
    o.updateMatrix();
    plume.setMatrixAt(plume.count++, o.matrix);
    p.age += dt;
  }
  plume.instanceMatrix.needsUpdate = true;
}
