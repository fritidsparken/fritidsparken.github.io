import { world, shapes, surface, label } from "./world.js?v=apex1";
import { model } from "./kart.js?v=apex1";
import { paints, arsenal } from "./circuits.js?v=komet1";
const T = THREE,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  up = V(0, 1, 0);
// Keep the same lap distances, physics, shortcuts and recorded split times.
// Separate the entry and exit of the loop laterally in the rendered track.
function loopView(path) {
  const shift = (d) => {
    const s = ((d % path.length) + path.length) % path.length;
    const t = Math.max(0, Math.min(1, (s - 15) / 120));
    const u = Math.max(0, Math.min(1, (s - 138) / 113));
    return 22 * (t * t * (3 - 2 * t) - u * u * (3 - 2 * u));
  };
  const at = (d) => {
    const f = path.at(d),
      s = shift(d);
    if (s > 0) {
      f.pos.x += s;
      f.f.x += (shift(d + 0.05) - shift(d - 0.05)) / 0.1;
      f.f.normalize();
      f.right.addScaledVector(f.f, -f.f.dot(f.right)).normalize();
      f.up.crossVectors(f.f, f.right).normalize();
    }
    return f;
  };
  return {
    ...path,
    at,
    route: (d, alt) => (alt ? path.route(d, true) : at(d)),
  };
}
// Allocate meshes lazily and reuse them between throws. Geometry follows the
// track's local up vector, including the inverted section of Rainbow Speedway.
function throwable(type) {
  const root = new T.Group();
  const part = (geo, color, x, y, z, w, h, d, shine = 0) => {
    const m = new T.Mesh(geo, surface(color, 0.28, 0.14, shine));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    root.add(m);
    return m;
  };
  if (type === "Olja") {
    part(shapes.ball, "#151029", 0, 0, 0, 1.9, 0.055, 1.78);
    const rim = part(
      shapes.ring,
      "#714491",
      0,
      0.04,
      0,
      1.48,
      1.34,
      0.066,
      0.12,
    );
    rim.rotation.x = Math.PI / 2;
    return root;
  }
  const tint = arsenal[type].color;
  if (type === "Konfettiraket") {
    const barrel = part(
      shapes.pole,
      "#fff9e6",
      0,
      0,
      0,
      0.33,
      1.23,
      0.33,
      0.31,
    );
    barrel.rotation.x = Math.PI / 2;
    part(
      shapes.cone,
      "#f62953",
      0,
      0,
      0.78,
      0.456,
      0.7,
      0.456,
      0.29,
    ).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++)
      part(
        shapes.ring,
        tint,
        0,
        0,
        -0.4 + i * 0.34,
        0.34 - i * 0.019,
        0.34 - i * 0.019,
        0.71,
        0.52,
      );
    for (let s of [-1, 1])
      part(
        shapes.box,
        tint,
        s * 0.354,
        0,
        -0.4,
        0.33,
        0.118,
        0.41,
        0.42,
      ).rotation.y = -s * 0.47;
    part(
      shapes.cone,
      "#ffab19",
      0,
      0,
      -0.95,
      0.26,
      0.88,
      0.26,
      2.4,
    ).rotation.x = -Math.PI / 2;
  } else if (type === "Vattenballong") {
    part(shapes.ball, "#009cfa", 0, 0, 0, 0.59, 0.65, 0.59, 0.35);
    part(shapes.cone, tint, 0, -0.675, 0, 0.156, 0.24, 0.156, 0.46);
    part(
      shapes.ball,
      "#ddffff",
      0.235,
      0.274,
      -0.434,
      0.11,
      0.18,
      0.057,
      0.74,
    ).rotation.x = -0.45;
  } else if (type === "Slemklot") {
    part(shapes.ball, "#82e617", 0, 0, 0, 0.65, 0.56, 0.64, 0.48);
    for (let i = 0; i < 7; i++)
      part(
        shapes.ball,
        i % 2 ? tint : "#48ac17",
        Math.sin(i * 2.4) * 0.48,
        0.21 * Math.cos(i * 4),
        Math.cos(i * 2.4) * 0.48,
        0.23,
        0.275,
        0.23,
        0.33,
      );
  } else {
    part(shapes.rock, "#e8fbff", 0, 0, 0, 0.6, 0.614, 0.6, 0.54);
    for (let i = 0; i < 6; i++)
      part(
        shapes.ball,
        "#95deff",
        Math.sin(i * 2.4) * 0.466,
        0.28 * Math.cos(i * 4),
        Math.cos(i * 2.4) * 0.466,
        0.156,
        0.17,
        0.126,
        0.42,
      );
  }
  return root;
}
function drawItems(display) {
  const { race, path, w, projectiles } = display;
  const counts = {};
  function projectile(o, kind) {
    const pool = (projectiles[kind] ??= []);
    const i = counts[kind] || 0;
    counts[kind] = i + 1;
    if (!pool[i]) {
      pool[i] = throwable(kind);
      w.scene.add(pool[i]);
    }
    const m = pool[i],
      f = path.route(o.d, o.alt);
    m.visible = true;
    m.position
      .copy(f.pos)
      .addScaledVector(f.right, o.l)
      .addScaledVector(f.up, o.height ?? 0.115);
    m.quaternion.setFromRotationMatrix(
      new T.Matrix4().makeBasis(f.right, f.up, f.f),
    );
    if (kind === "Olja") return;
    if (o.behind) m.rotateY(Math.PI);
    if (kind === "Konfettiraket") m.rotateZ(o.elapsed * 8);
    else m.rotateZ(Math.sin(o.elapsed * 10) * 0.46);
  }
  for (const s of race.shots) projectile(s, s.item);
  for (const oil of race.drops) projectile(oil, "Olja");
  for (const [kind, pool] of Object.entries(projectiles))
    for (let j = counts[kind] || 0; j < pool.length; j++)
      pool[j].visible = false;

  const burst = display.burst,
    stamp = display.stamp;
  const colors = ["#ff3655", "#22daff", "#ffcb19", "#99ff29", "#e657ff"];
  let n = 0;
  function particle(p, size, tint, angle, flat) {
    if (n >= burst.instanceMatrix.count) return;
    stamp.position.copy(p);
    stamp.scale.set(
      size,
      size * (flat ? 2.36 : 1.16),
      size * (flat ? 0.24 : 1),
    );
    stamp.rotation.set(angle * 0.65, angle, angle * 1.76);
    stamp.updateMatrix();
    burst.setMatrixAt(n, stamp.matrix);
    burst.setColorAt(n++, new T.Color(tint).multiplyScalar(1.48));
  }
  // Pickup and impact bursts take priority over trails.
  for (const hit of race.impacts) {
    const f = path.route(hit.d, hit.alt),
      t = (race.t - hit.at) / 0.76;
    const center = f.pos
      .clone()
      .addScaledVector(f.right, hit.l)
      .addScaledVector(f.up, hit.h + 0.97);
    const confetti = hit.item === "Konfettiraket" || hit.pickup;
    const tint = hit.blocked ? "#8bdfff" : arsenal[hit.item].color;
    for (let j = 0; j < (confetti ? 42 : 27); j++) {
      const a = j * 2.39996,
        r = 0.39 + (0.56 + (j % 8) * 0.087) * t * 4;
      const p = center
        .clone()
        .addScaledVector(f.right, Math.cos(a) * r)
        .addScaledVector(f.f, Math.sin(a) * r)
        .addScaledVector(f.up, t * (5 + (j % 7) * 0.69) - 6.5 * t * t);
      particle(
        p,
        (1 - 0.85 * t) * (confetti ? 0.144 : 0.218),
        confetti ? colors[j % 5] : j % 5 ? tint : "#fff",
        a + t * 10,
        confetti,
      );
    }
  }
  for (const s of race.shots) {
    const f = path.route(s.d, s.alt);
    for (let j = 0; j < 7; j++) {
      const p = f.pos
        .clone()
        .addScaledVector(f.right, s.l + 0.108 * Math.sin(j + race.t * 25))
        .addScaledVector(f.f, (s.behind ? 1 : -1) * (0.51 + j * 0.31))
        .addScaledVector(f.up, s.height - 0.06 * j);
      particle(
        p,
        0.19 - 0.022 * j,
        arsenal[s.item].color,
        j + s.elapsed * 13,
        false,
      );
    }
  }
  for (const r of race.racers)
    if (r.slime > 0 && !r.done) {
      const car = display.models[r.id].root;
      if (!car.visible) continue;
      for (let j = 0; j < 14; j++) {
        const p = V(
          Math.cos(j * 2.4) * 1.12,
          0.46 + r.hop + 0.28 * Math.sin(j * 1.4 + race.t * 3),
          -1.42 + 0.4 * Math.sin(j * 2.4),
        );
        p.applyQuaternion(car.quaternion).add(car.position);
        particle(p, 0.247 * Math.min(1, r.slime * 2), "#8cea15", j, false);
      }
    }
  burst.count = n;
  burst.visible = n > 0;
  if (n) {
    burst.instanceMatrix.needsUpdate = true;
    burst.instanceColor.needsUpdate = true;
  }
}

export class Display {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.camera = new T.PerspectiveCamera(52, 1, 0.09, 1100);
    this.fx = [];
    this.cache = new Set(Object.values(shapes));
    this.clock = 0;
    this.cameraMode = 0;
  }
  clean() {
    if (!this.w) return;
    let textures = new Set(),
      materials = new Set(),
      geos = new Set();
    this.w.scene.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry && !o.isSprite && !this.cache.has(o.geometry))
        geos.add(o.geometry);
      if (o.material)
        for (let m of [].concat(o.material)) {
          materials.add(m);
          for (let v of [m.map, m.bumpMap, m.normalMap])
            if (v && !v.userData.shared) textures.add(v);
        }
    });
    for (let set of [textures, materials, geos]) for (let v of set) v.dispose();
    Object.values(this.w.detail).forEach((tex) => tex.dispose());
    this.w.sun.shadow.dispose();

    this.fx = [];
  }
  load(track, path, settings, race) {
    this.clean();
    this.ghostCar = null;
    this.podiumCars = null;
    this.track = track;
    if (track.id === 11) path = loopView(path);
    this.path = path;
    this.race = race;
    this.q = settings.quality;
    this.renderer.shadowMap.enabled = this.q > 0;
    this.w = world(track, path, this.q);
    this.w.sun.position.copy(path.at(0).pos).add(V(-46, 34, 29));
    let scene = this.w.scene;
    // The light probe is fixed at the grid. Garage choices and race restarts
    // reuse the same filtered environment until the venue or quality changes.
    const environmentKey = track.id + "-" + this.q;
    if (this.environmentKey === environmentKey && this.env)
      scene.environment = this.env.texture;
    else {
      this.env?.dispose();
      this.environmentKey = environmentKey;
      let c = document.createElement("canvas");
      c.width = 256;
      c.height = 128;
      let g = c.getContext("2d"),
        gr = g.createLinearGradient(0, 0, 0, 128);
      gr.addColorStop(0, track.sky);
      gr.addColorStop(0.46, "#fff2da");
      gr.addColorStop(0.54, track.ground);
      gr.addColorStop(1, track.stone);
      g.fillStyle = gr;
      g.fillRect(0, 0, 256, 128);
      g.fillStyle = "#fff";
      g.fillRect(62, 32, 24, 13);
      let tex = new T.CanvasTexture(c);
      tex.mapping = T.EquirectangularReflectionMapping;
      tex.colorSpace = T.SRGBColorSpace;
      let pm = new T.PMREMGenerator(this.renderer);
      this.env = pm.fromEquirectangular(tex);
      tex.dispose();
      pm.dispose();
      scene.environment = this.env.texture;
      if (
        this.q >= 1 &&
        this.renderer.extensions.has("EXT_color_buffer_float")
      ) {
        const target = new T.WebGLCubeRenderTarget(this.q >= 2 ? 128 : 64, {
          type: T.HalfFloatType,
        });
        const probe = new T.CubeCamera(0.5, 780, target);
        probe.position.copy(path.at(0).pos).y += 2.5;
        probe.update(this.renderer, scene);
        const filter = new T.PMREMGenerator(this.renderer),
          reflected = filter.fromCubemap(target.texture);
        this.env.dispose();
        this.env = reflected;
        scene.environment = reflected.texture;
        target.dispose();
        filter.dispose();
      }
    }
    this.models = race.racers.map((r) => {
      let m = model(
        r.kart,
        r.slot ?? (r.id ? (settings.driver + r.id) % 8 : settings.driver),
        r.color ?? (r.id ? paints[(settings.paint + r.id) % 8] : paints[settings.paint]),
        !!r.id,
      );
      scene.add(m.root);
      m.shadow.material.map.userData.shared = true;
      return m;
    });
    this.halos = this.models.map((m) => {
      let shell = new T.Mesh(
        shapes.ball,
        new T.MeshBasicMaterial({
          color: "#5edaff",
          transparent: true,
          opacity: 0.17,
          depthWrite: false,
          wireframe: true,
        }),
      );
      shell.scale.set(1.65, 1.43, 2.05);
      shell.position.y = 1.04;
      shell.visible = false;
      m.root.add(shell);
      return shell;
    });
    this.skids = [];
    this.skidIndex = 0;
    this.objects = [];
    const gold = surface("#ffd54c", 0.25, 0.64, 0.12),
      symbol = label("?", "#12658a", "#fff4ad");
    const add = (mesh, d, l, y) => {
      let f = path.at(d);
      mesh.position
        .copy(f.pos)
        .addScaledVector(f.right, l)
        .addScaledVector(f.up, y);
      scene.add(mesh);
      return mesh;
    };
    for (let it of race.items) {
      let d = it.u * path.length;
      const geometry = new T.BoxGeometry(1.55, 1.55, 1.55);
      const box = new T.Group();
      for (let lane of it.lanes) {
        const gift = new T.Mesh(geometry, symbol);
        gift.castShadow = true;
        gift.position.x = lane;
        box.add(gift);
      }
      add(box, d, 0, 1.32);
      let coin = new T.Mesh(shapes.ring, gold);
      coin.scale.set(0.58, 0.58, 1.4);
      add(coin, d + 9, it.l, 1.1);
      const section = path.at(d);
      const base = new T.Quaternion().setFromRotationMatrix(
        new T.Matrix4().makeBasis(section.right, section.up, section.f),
      );
      this.objects.push({
        box,
        coin,
        origin: box.position.clone(),
        base,
        up: section.up,
        it,
      });
    }
    let obstacleMat = surface(
      track.id === 7 ? "#8ac9db" : track.id === 2 ? "#ff6191" : track.stone,
    );
    this.hazards = [];
    for (let h of race.hazards) {
      let o = new T.Mesh(shapes.rock, obstacleMat);
      o.scale.set(1.4, 1.15, 1.2);
      add(o, h.u * path.length, h.l, 0.5);
      this.hazards.push(o);
    }
    for (let [d, text, color] of [
      [path.start - 8, "↗", "#358e76"],
      [track.jump * path.length - 4, "↑", "#e09940"],
    ]) {
      let f = path.at(d);
      let sign = new T.Mesh(
        new T.BoxGeometry(2.8, 2.2, 0.22),
        label(text, color),
      );
      add(sign, d, 8.7, 2.2);
      sign.rotation.y = Math.atan2(f.f.x, f.f.z);
      for (let i = 0; i < 3; i++) {
        let mark = new T.Mesh(new T.BoxGeometry(6, 0.04, 0.45), surface(color));
        add(mark, d + i * 1.3, text === "↗" ? 3.6 : 0, 0.05);
        mark.rotation.y = sign.rotation.y;
      }
    }
    const smoke = document.createElement("canvas");
    smoke.width = smoke.height = 96;
    const ctx = smoke.getContext("2d"),
      gradient = ctx.createRadialGradient(48, 48, 1, 48, 48, 47);
    gradient.addColorStop(0, "#fff");
    gradient.addColorStop(0.36, "#ffffff99");
    gradient.addColorStop(1, "#ffffff00");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 96, 96);
    const vapour = new T.CanvasTexture(smoke);
    this.particles = Array.from({ length: [20, 36, 65, 90][this.q] }, () => {
      let m = new T.Sprite(
        new T.SpriteMaterial({
          map: vapour,
          transparent: true,
          opacity: 0.57,
          depthWrite: false,
        }),
      );
      m.visible = false;
      scene.add(m);
      return { m, life: 0, vel: V(), ttl: 1 };
    });
    this.particleIndex = 0;
    this.projectiles = {};
    this.burst = new T.InstancedMesh(
      shapes.box,
      new T.MeshBasicMaterial({ toneMapped: false }),
      [140, 208, 296, 380][this.q],
    );
    this.burst.frustumCulled = false;
    this.burst.count = 0;
    this.burst.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(this.burst);
    this.stamp = new T.Object3D();
    this.first = true;
    this.resize();
  }
  resize() {
    const w = innerWidth,
      h = innerHeight;
    this.renderer.setPixelRatio(
      Math.min(devicePixelRatio, [0.93, 1.25, 1.58, 2][this.q ?? 1]),
    );
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  spawn(pos, color, vel, size, time) {
    let p = this.particles[this.particleIndex++ % this.particles.length];
    p.m.visible = true;
    p.life = p.ttl = time;
    p.m.position.copy(pos);
    p.vel.copy(vel);
    p.m.material.color.set(color);
    p.m.scale.setScalar(size);
    p.size = size;
  }
  ghost(record) {
    if (!record?.length) return;
    let m = model(
      this.race.settings.kart,
      this.race.settings.driver,
      "#82d9f1",
    );
    m.root.traverse((o) => {
      if (o.material) {
        o.material.transparent = true;
        o.material.opacity = 0.28;
        o.material.depthWrite = false;
      }
    });
    m.shadow.visible = false;
    this.w.scene.add(m.root);
    this.ghostCar = { m, record };
  }
  podium(order) {
    const f = this.path.at(0);
    this.podiumCars = order.slice(0, 3).map((id, i) => {
      let pos = f.pos
        .clone()
        .addScaledVector(f.right, [0, -3.5, 3.5][i])
        .addScaledVector(f.f, 8);
      let h = [2, 1.35, 0.9][i],
        m = new T.Mesh(
          new T.BoxGeometry(3.25, h, 4.3),
          surface(["#e2b95b", "#9daebd", "#ab7864"][i], 0.27, 0.41),
        );
      m.position.copy(pos).y += h / 2;
      m.rotation.y = Math.atan2(f.f.x, f.f.z);
      this.w.scene.add(m);
      let n = new T.Mesh(new T.PlaneGeometry(1.1, 0.8), label(String(i + 1)));
      n.position
        .copy(pos)
        .addScaledVector(f.f, 2.17)
        .addScaledVector(f.up, h * 0.55);
      n.quaternion.copy(m.quaternion);
      this.w.scene.add(n);
      pos.y += h;
      return { id, pos };
    });
  }
  draw(dt, menu = false, finish = false) {
    const time = (this.clock += dt),
      scene = this.w.scene,
      cam = this.camera,
      path = this.path,
      race = this.race;
    const state = race.racers[0],
      frame = path.route(state.d, state.alt);
    race.racers.forEach((r, i) => {
      let f = i ? path.route(r.d, r.alt) : frame,
        m = this.models[i],
        pos = f.pos.clone().addScaledVector(f.right, r.l);
      m.root.position.copy(pos);
      const comet = r.comet > 0 && !finish;
      this.halos[i].visible = comet || r.shield > 0 || r.magnet > 0 || r.ice > 0;
      this.halos[i].position.y = r.hop + 1.04;
      this.halos[i].material.opacity = comet ? 0.25 : 0.17;
      this.halos[i].material.color.set(
        comet ? "#50ffdb" : r.magnet ? "#f8c74f" : r.ice ? "#f4fcff" : "#6cdbff",
      );
      if (this.podiumCars) {
        let podium = this.podiumCars.find((o) => o.id === i);
        m.root.visible = !!podium;
        if (podium) {
          m.root.position.copy(podium.pos);
          f = path.at(0);
        }
      }
      m.root.quaternion.setFromRotationMatrix(
        new T.Matrix4().makeBasis(f.right, f.up, f.f),
      );
      m.body.position.y =
        r.hop + 0.018 + (Math.sin(time * 21 + i) * 0.009 * r.v) / 40;
      m.body.rotation.z = -r.steer * (r.drift ? 0.026 : 0.012);
      m.body.rotation.y = r.steer * (r.drift ? 0.31 : 0.07);
      if (r.spin > 0 && !finish) {
        const t = 1 - r.spin / 0.79;
        // Keep the first-person camera steady when the player is hit.
        if (i !== 0 || this.cameraMode !== 2)
          m.body.rotation.y += Math.PI * 2 * t * t * (3 - 2 * t);
      }
      m.head.rotation.z =
        -r.steer * 0.12 + (finish ? 0.13 * Math.sin(time * 6) : 0);
      m.head.rotation.y = r.steer * 0.23;
      m.head.position.y =
        1.735 +
        (r.hit > 0 ? 0.04 * Math.sin(time * 24) : 0) +
        (finish ? 0.09 * Math.sin(time * 7) : 0);
      for (let w of m.wheel) w.rotation.x += (r.v * dt) / w.userData.radius;
      for (let hub of m.knuckles)
        hub.rotation.y = r.steer * (r.drift ? -0.27 : 0.31);
      m.steering.rotation.z = -r.steer * 0.31;
      m.shadow.material.opacity = Math.max(0.18, 1 - r.hop * 0.43);
      m.shadow.rotation.z = m.body.rotation.y;
      m.lamp.emissiveIntensity = r.hit > 0 ? 2 : 0.62;
      if (r.drift && r.hop < 0.05 && Math.random() < Math.min(1, dt * 16)) {
        for (let sign of [-1, 1]) {
          let index = this.skidIndex++ % 128,
            mark = this.skids[index];
          if (!mark) {
            mark = new T.Mesh(
              new T.PlaneGeometry(0.21, 0.91),
              new T.MeshBasicMaterial({
                color: "#28272b",
                transparent: true,
                opacity: 0.4,
                depthWrite: false,
              }),
            );
            this.skids[index] = mark;
            scene.add(mark);
          }
          mark.position
            .copy(pos)
            .addScaledVector(f.up, 0.045)
            .addScaledVector(f.right, sign * 1.02)
            .addScaledVector(f.f, -1);
          mark.quaternion.copy(m.root.quaternion);
          mark.rotateX(-Math.PI / 2);
        }
      }
      m.body.visible = true;
      m.head.visible = menu || finish || i !== 0 || this.cameraMode !== 2;
      m.chest.visible = m.head.visible;
      if (!m.head.visible) m.readout?.(r.v);
      m.shadow.visible = m.body.visible;
      if (
        !menu &&
        (comet || r.boost > 0 || r.drift || r.hit > 0.65) &&
        Math.random() < Math.min(1, dt * 32)
      ) {
        let p = pos
          .clone()
          .addScaledVector(f.up, r.hop + (comet ? 0.48 : 0))
          .addScaledVector(f.f, -1.3)
          .addScaledVector(f.right, (Math.random() > 0.5 ? 1 : -1) * 0.93);
        this.spawn(
          p,
          comet ? (Math.random() < 0.5 ? "#44ffcd" : "#efffff") : r.boost ? "#5defff" : r.slide > 1 ? "#ffba43" : "#cbd2d3",
          f.f.clone().multiplyScalar(-3).addScaledVector(f.up, 1.5),
          0.12 + Math.random() * 0.15,
          0.45,
        );
      }
    });
    if (this.ghostCar) {
      let { m, record } = this.ghostCar,
        n = Math.max(0, Math.floor(race.t * 8)),
        a = record[n],
        b = record[n + 1] || a;
      m.root.visible = !!a && race.t > 0 && !finish;
      if (m.root.visible) {
        let k = race.t * 8 - n,
          d = a[0] + (b[0] - a[0]) * k,
          f = path.route(d, !!a[3]);
        m.root.position
          .copy(f.pos)
          .addScaledVector(f.right, a[1] + (b[1] - a[1]) * k)
          .addScaledVector(f.up, a[2]);
        m.root.quaternion.setFromRotationMatrix(
          new T.Matrix4().makeBasis(f.right, f.up, f.f),
        );
      }
    }
    let pos = this.podiumCars
        ? this.podiumCars[0].pos
        : this.models[0].root.position,
      desired,
      look,
      axis = frame.up.clone(),
      fwd = frame.f,
      right = frame.right;
    let showroom = menu || finish;
    if (showroom) {
      const angle = this.podiumCars
        ? 1.42
        : menu
          ? 0.8 + Math.sin(time * 0.22) * 0.25
          : time * 0.35;
      let narrow = innerWidth <= 560;
      const distance = this.podiumCars
        ? 12
        : narrow
          ? Math.max(14.2, 6.58 / cam.aspect)
          : Math.max(6.68, 11.55 / cam.aspect);
      desired = pos
        .clone()
        .addScaledVector(right, Math.cos(angle) * distance)
        .addScaledVector(fwd, Math.sin(angle) * distance)
        .addScaledVector(axis, this.podiumCars ? 3.8 : 2.37);
      look = pos.clone().addScaledVector(axis, 1.02);
      if (menu) {
        const dir = look.clone().sub(desired).normalize(),
          cr = dir.clone().cross(axis).normalize();
        if (narrow) look.addScaledVector(axis, -distance * 0.269);
        else look.addScaledVector(cr, -distance * 0.175 * cam.aspect);
      }
    } else {
      let mode = this.cameraMode,
        back =
          mode === 0
            ? 7.1 + state.v * 0.021 + Math.max(0, 1 - cam.aspect) * 4.5
            : mode === 1
              ? 5.85 + Math.max(0, 1 - cam.aspect) * 4
              : 0;
      let height = mode === 0 ? 3.48 : mode === 1 ? 2.03 : 1.74;
      desired = pos
        .clone()
        .addScaledVector(fwd, mode === 2 ? -0.245 : -back)
        .addScaledVector(axis, height + state.hop * (mode === 2 ? 1 : 0.68));
      look = pos
        .clone()
        .addScaledVector(fwd, mode === 2 ? 11 : 9)
        .addScaledVector(axis, (mode === 2 ? 0.31 : 0.73) + state.hop * 0.6);
      axis.addScaledVector(right, state.steer * 0.04).normalize();
    }
    let smoothing =
      this.first || menu || this.track.id === 11 || this.cameraMode === 2
        ? 1
        : 1 - Math.exp(-dt * 12);
    cam.position.lerp(desired, smoothing);
    cam.up.lerp(axis, smoothing).normalize();
    cam.lookAt(look);
    cam.fov +=
      ((showroom
        ? 43
        : this.cameraMode === 2
          ? 79
          : state.comet > 0 ? 71 : state.boost > 0
            ? 66
            : 54) -
        cam.fov) *
      (this.first ? 1 : 1 - Math.exp(-dt * 8));
    cam.updateProjectionMatrix();
    this.first = false;
    if (!showroom) {
      for (let i = 1; i < this.models.length; i++) {
        const car = this.models[i].root;
        const behind = car.position.clone().sub(pos);
        car.visible = !(
          this.cameraMode !== 2 &&
          behind.dot(fwd) < -1.6 &&
          Math.abs(behind.dot(right)) < 1.46 &&
          behind.length() < desired.distanceTo(pos) + 2
        );
      }
    } else if (!this.podiumCars)
      for (let m of this.models) m.root.visible = true;
    this.w.sky.position.copy(cam.position);
    this.w.sun.position.copy(pos).add(V(-46, 34, 29));
    this.w.sun.target.position.copy(pos);
    this.w.sea.material.uniforms.time.value = time;
    for (let [i, l] of this.w.bulbs.entries())
      l.material.color.set(
        menu || race.t >= 0
          ? "#3bff74"
          : i < (3 + race.t) * 2 + 1
            ? "#ff2810"
            : "#401213",
      );
    for (let o of this.w.animated) o.material.uniforms.time.value = time;
    if (this.w.flakes.visible) {
      this.w.flakes.position.copy(pos).y -= 7;
      const a = this.w.flakes.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) {
        let y = a.getY(i) + dt * (this.track.id === 6 ? 1.5 : -2.3);
        a.setY(i, (y + 32) % 32);
      }
      a.needsUpdate = true;
    }
    for (let [i, o] of this.objects.entries()) {
      o.box.quaternion.copy(o.base);
      for (const gift of o.box.children)
        gift.rotation.set(
          0.16,
          time * 1.48 + i + 0.074 * gift.position.x,
          0.16,
        );
      o.box.position
        .copy(o.origin)
        .addScaledVector(o.up, 0.18 * Math.sin(time * 2 + i));
      o.coin.quaternion.copy(o.base);
      o.coin.rotateY(time * 2.8);
      o.box.visible =
        menu ||
        !(
          state.box === Math.floor(state.d / path.length) * 6 + i &&
          Math.abs((state.d % path.length) - o.it.u * path.length) < 12
        );
      o.coin.visible = state.coin !== Math.floor(state.d / path.length) * 6 + i;
    }
    for (let [i, h] of race.hazards.entries()) {
      let f = path.at(h.u * path.length);
      this.hazards[i].position
        .copy(f.pos)
        .addScaledVector(f.right, h.l)
        .addScaledVector(f.up, 0.6);
    }
    drawItems(this);
    if (finish && Math.random() < dt * 20)
      this.spawn(
        pos.clone().add(V(Math.random() * 4 - 2, 3, Math.random() * 4 - 2)),
        paints[Math.floor(Math.random() * 8)],
        V(Math.random() - 0.5, 3, Math.random() - 0.5),
        0.13,
        1.4,
      );
    for (let p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.m.visible = p.life > 0;
      p.m.position.addScaledVector(p.vel, dt);
      p.vel.y -= dt * 3;
      const progress = Math.max(0, p.life / p.ttl);
      p.m.material.opacity = 0.72 * progress;
      p.m.scale.setScalar(p.size * (6.4 - progress * 4.1));
    }
    this.renderer.render(scene, cam);
  }
}
