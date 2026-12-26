const T = THREE,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const themes = {
  meadow: [0x64d1ff, 0x6acb24, 0xe9a44d, 0x40b51b],
  pine: [0x62bfe9, 0x49a83b, 0xbd8247, 0x197f49],
  rock: [0x74c9fc, 0x8297ae, 0xc7a581, 0x449660],
  jungle: [0x75dbdb, 0x38b345, 0xbe8044, 0x149450],
  desert: [0x81c9ff, 0xd9783e, 0xf1b15b, 0x9d4d3b],
  snow: [0x70caff, 0xeaf5ff, 0xbedff7, 0x438aa2],
  coast: [0x9bd6e3, 0x7a8966, 0xae9773, 0x4b6556],
  park: [0x64caff, 0x7acb30, 0xe9a354, 0x46a439],
  falls: [0x66d1f1, 0x52bd3d, 0xd79848, 0x2d9c49],
  grand: [0xedb17a, 0xad6b4d, 0xc18e67, 0x7c4838],
  neon: [0x39297b, 0x35577c, 0x9674ad, 0x226d74],
  sunset: [0xf4ab77, 0x7a7463, 0xac866b, 0x4d4c4a],
  fog: [0x899b9e, 0x526854, 0x6f6556, 0x394c46],
  aurora: [0x163d74, 0xb9e4ef, 0xa9d9ec, 0x28657e],
  lava: [0x513841, 0x524c50, 0x71605d, 0x312c33],
  city: [0x343c60, 0x536071, 0x8a7b6c, 0x47536a],
  haunted: [0x454568, 0x525b50, 0x796954, 0x39483e],
  extreme: [0x29334f, 0x555f67, 0x8c7e70, 0x364458],
};
function rng(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const standard = (color, opts = {}) =>
  new T.MeshStandardMaterial({ color, roughness: 0.85, ...opts });
function mesh(g, m, parent) {
  const o = new T.Mesh(g, m);
  o.castShadow = true;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
function texture(kind, seed) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d"),
    r = rng(seed),
    img = ctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      let n =
        188 +
        26 * r() +
        10 * Math.sin(x * 0.049 + 2 * Math.sin(y * 0.049)) +
        10 * Math.cos(y * 0.074 + x * 0.049);
      if (kind === "trail")
        n -= 17 * Math.pow(Math.cos((x * Math.PI) / 32), 12);
      let k = 4 * (x + y * 256);
      img.data.set([n, n, n, 255], k);
    }
  ctx.putImageData(img, 0, 0);
  for (let i = 0; i < 2700; i++) {
    let x = r() * 256,
      y = r() * 256;
    ctx.fillStyle = i % 2 ? "#53584b66" : "#ffffff77";
    ctx.beginPath();
    ctx.ellipse(x, y, 0.3 + r() * 2, 0.3 + r() * 1.6, r() * 3, 0, 7);
    ctx.fill();
  }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
function surface(parent, verts, idx, uv, colors, mat) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = mesh(g, mat, parent);
  m.castShadow = false;
  return m;
}
function artMap(name, normal = false) {
  const t = new T.TextureLoader().load("art/" + name + ".webp");
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  if (!normal) t.colorSpace = T.SRGBColorSpace;
  return t;
}
// Each crown is a volume of curved, individually oriented textured boughs.
function crown(kind, seed) {
  const r = rng(seed),
    vs = [],
    uv = [],
    ix = [],
    layers = kind === "palm" ? 2 : kind === "oak" ? 5 : 12;
  for (let layer = 0; layer < layers; layer++) {
    let f = layer / layers,
      count = kind === "palm" ? 11 : 8,
      offset = r() * 6;
    for (let j = 0; j < count; j++) {
      let a = offset + (j / count) * Math.PI * 2 + r() * 0.4,
        len =
          (kind === "palm" ? 0.48 : kind === "oak" ? 0.32 : 0.245) *
          (1 - f * 0.85) *
          (0.8 + r() * 0.36),
        y =
          kind === "palm" ? 0.82 + layer * 0.05 : 0.16 + f * 0.86 + r() * 0.045,
        w = len * (kind === "palm" ? 0.29 : 0.58),
        start = vs.length / 3;
      for (let k = 0; k <= 3; k++) {
        let u = k / 3,
          h =
            y +
            Math.sin(u * Math.PI) * (kind === "oak" ? 0.065 : 0.038) -
            u *
              u *
              (kind === "palm" ? 0.15 : kind === "oak" ? -0.04 : 0.11) *
              (1 - f);
        for (let side of [-1, 1]) {
          let d = u * len,
            spread = side * w;
          vs.push(
            Math.cos(a) * d - Math.sin(a) * spread,
            h + side * 0.052 * Math.sin(a + u),
            Math.sin(a) * d + Math.cos(a) * spread,
          );
          uv.push(u, side * 0.5 + 0.5);
        }
        if (k) {
          let b = start + k * 2;
          ix.push(b - 2, b, b - 1, b - 1, b, b + 1);
        }
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vs, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
function reflectionMap(horizon, night) {
  const faces = [];
  for (let side = 0; side < 6; side++) {
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    let g = c.getContext("2d"),
      grad = g.createLinearGradient(0, 0, 0, 96);
    grad.addColorStop(0, night ? "#18263d" : "#83b2d4");
    grad.addColorStop(0.5, "#" + horizon.getHexString());
    grad.addColorStop(1, night ? "#20242c" : "#576652");
    g.fillStyle = grad;
    g.fillRect(0, 0, 96, 96);
    if (side === 1 || side === 2) {
      g.fillStyle = night ? "#bdcce4" : "#fff1ca";
      g.fillRect(26, 14, 7, 7);
    }
    faces.push(c);
  }
  const t = new T.CubeTexture(faces);
  t.colorSpace = T.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
function world(scene, c) {
  const quality = document.getElementById("quality")?.value || "medium";
  const r = rng(842 + c.id),
    [sky, land, dirt, tree] = themes[c.theme],
    night = c.night && !["sunset", "fog"].includes(c.theme),
    snow = ["snow", "aurora"].includes(c.theme),
    stone = ["rock", "desert", "grand", "lava", "extreme"].includes(c.theme),
    city = c.theme === "city",
    wet = [
      "coast",
      "jungle",
      "falls",
      "fog",
      "aurora",
      "lava",
      "meadow",
    ].includes(c.theme),
    forest = !stone && !city;
  const horizon = new T.Color(night ? 0x4c6886 : c.theme==="desert"?0xffd5aa:0xc2d6e1);
  scene.environment = reflectionMap(horizon, night);
  scene.background = horizon;
  scene.fog = new T.FogExp2(
    horizon,
    c.theme === "fog" ? 0.019 : night ? 0.009 : 0.006,
  );
  const root = new T.Group();
  scene.add(root);
  const hemi = new T.HemisphereLight(
    night ? 0xbddeff : 0xcadaff,
    night ? 0x62677e : 0xffd5b9,
    night ? 1.4 : 1.48,
  );
  root.add(hemi);
  const sun = new T.DirectionalLight(
    night ? 0x93bdff : 0xffddb1,
    night ? 1.24 : 3.2,
  );
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(quality === "high" ? 2048 : 1024);
  Object.assign(sun.shadow.camera, {
    left: -23,
    right: 23,
    top: 23,
    bottom: -23,
    far: 105,
  });
  sun.shadow.normalBias = .018; sun.shadow.bias = -.00023;
  root.add(sun, sun.target);
  const vista = artMap(night ? 'night' : c.theme==='desert' ? 'canyon' :
    ['jungle','falls'].includes(c.theme) ? 'green' : 'alps');
  vista.wrapS = T.MirroredRepeatWrapping;
  vista.wrapT = T.ClampToEdgeWrapping;
  // Cylindrical panorama. Camera translation produces parallax in the 3D foreground only.
  const sphere = new T.SphereGeometry(480, 80, 48);
  const coords=sphere.attributes.uv;
  for(let i=0;i<coords.count;i++){
    coords.setXY(i, (coords.getX(i)-.25)*2+.63, (coords.getY(i)-.5)*1.96+.49);
  }
  const dome = new T.Mesh(sphere, new T.MeshBasicMaterial({
    side:T.BackSide, depthWrite:false, map:vista, fog:false, toneMapped:false,
    color: c.theme==='neon'?0xc5a7ff : snow && !night ? 0xcbe4ff : 0xffffff
  }));
  dome.renderOrder=-1000;
  root.add(dome);
  const groundName = stone || city ? "cliff" : "grass",
    groundTex = snow ? texture("land", 729) : artMap(groundName),
    pathTex = snow ? texture("trail", 222) : artMap("dirt"),
    landN = artMap(groundName + "-n", true),
    pathN = artMap("dirt-n", true);
  const cliffTex = artMap("cliff"),
    cliffN = artMap("cliff-n", true);
  function ridge(s, l) {
    let edge = Math.max(0, Math.abs(l) - c.half(s));
    const sign = l < 0 ? -1 : 1;
    let hills =
      (7 +
        7 * Math.sin(s * 0.028 + sign) +
        4 * Math.sin(s * 0.087 + l * 0.07)) *
        Math.sin(edge * 0.058) +
      edge * 0.18 * Math.sin(s * 0.018 + sign * 1.5);
    if (stone)
      hills += 4 * Math.sin(edge * 0.32 + s * 0.03) * Math.sin(edge * 0.05);
    if (l>0 && wet) {
      // Carve both banks into the same heightfield. Hide the water mesh edges underground.
      const channel = ease(clamp((edge-2)/11,0,1))*ease(clamp((29-edge)/10,0,1));
      hills=mix(hills*.55, -10.8+Math.sin(s*.13), channel);
    }
    return (
      c.height(s, clamp(l, -c.half(s), c.half(s))) +
      hills * ease(clamp(edge / 3, 0, 1))
    );
  }
  const offsets = [
    -160, -110, -75, -52, -36, -25, -17, -11, -7, -4, -2, 0, 2, 4, 7, 11, 17,
    25, 36, 52, 75, 110, 160,
  ];
  function deform(vs) {
    if (!c.bend) return;
    for (let i = 0; i < vs.length; i += 3) {
      const [x, z] = c.place(vs[i], -vs[i + 2]);
      vs[i] = x;
      vs[i + 2] = z;
    }
  }
  function ribbon(path) {
    let vs = [],
      ix = [],
      uv = [],
      cs = [],
      rows = 0;
    let cols = path ? 15 : offsets.length;
    for (let s = -16; s <= c.len + 26; s += 1) {
      for (let j = 0; j < cols; j++) {
        let l = path ? ((j / 14) * 2 - 1) * c.half(s) : offsets[j];
        if (!path && c.bend)
          l = Math.sign(l) * 32 * Math.tanh(Math.abs(l) / 32);
        let h = path ? c.height(s, l) + 0.055 : ridge(s, l);
        if (!path && Math.abs(l) < c.half(s) + 1) h -= .08;
        if (!path) {
          let bridge = c.events.find(
            (e) => e.type === "b" && Math.abs(s - e.s) < 8,
          );
          if (bridge)
            h -=
              4.2 *
              Math.cos(((s - bridge.s) * Math.PI) / 16) ** 2 *
              Math.exp(-Math.abs(l) * 0.037);
          if (city && Math.abs(l) > c.half(s) + 2)
            h -= Math.min(12, Math.abs(l) - c.half(s) - 2);
        }
        if (!path && c.gap(s)) h -= 7 * Math.exp(-Math.abs(l) * 0.045);
        vs.push(c.center(s) + l, h, -s);
        uv.push(l / (path ? 2.5 : 3.5), s / (path ? 3.5 : 4.5));
        let shade = 0.86 + 0.1 * Math.sin(l * 0.18 + s * 0.054) + 0.045 * r();
        if (path) {
          const line = Math.abs(l-.33*Math.sin(s*.43)-.14*Math.sin(s*1.35));
          shade *= (.55+.63*Math.exp(-line*line*.32)+.12*Math.sin(l*8+s*.18));
          if (j===0 || j===14) shade *= .6;
        }
        cs.push(shade, shade, shade);
        if (rows && j && !(path && c.gap(s - 0.5))) {
          let a = rows * cols + j;
          ix.push(a - cols - 1, a - cols, a, a - cols - 1, a, a - 1);
        }
      }
      rows++;
    }
    deform(vs);
    const tx = path ? pathTex : groundTex;
    return surface(
      root,
      vs,
      ix,
      uv,
      cs,
      standard(
        snow
          ? path
            ? dirt
            : land
          : path
            ? c.theme === "desert" || c.theme === "grand"
              ? 0xffc391
              : 0xffe5bf
            : stone
              ? 0xbb9783
              : 0xd5e1b0,
        {
          map: tx,
          normalMap: path ? pathN : landN,
          normalScale: new T.Vector2(0.65, 0.65),
          vertexColors: true,
          roughness: c.surface === "lera" && path ? 0.48 : 0.84,
        },
      ),
    );
  }
  if (c.bend) {
    let basin = mesh(
      new T.PlaneGeometry(1200, 1200),
      standard(land, { map: groundTex }),
      root,
    );
    basin.rotation.x = -Math.PI / 2;
    basin.position.y = c.base(c.len) - 22;
    basin.castShadow = false;
  }
  const landscape = ribbon(false), trail = ribbon(true);
  if (!stone && !snow) {
    landscape.material.color.set(c.theme==="pine"?0xb2b998:0xf6e4ae);
    trail.material.color.set(c.surface==="lera"?0xa27d61:0xffdcad);
    trail.material.normalScale.set(.44,.44);
  }
  // Batch scenery by material and geometry, including wheelside details, to bound draw calls.
  const batches = new Map(),
    dummy = new T.Object3D();
  const spine = Array.from({ length: Math.ceil(c.len / 4) + 1 }, (_, i) => {
    const s = Math.min(i * 4, c.len);
    return c.place(c.center(s), s);
  });
  // Wood grain is continuous across the width of each sawn plank.
  const boards=document.createElement("canvas");
  boards.width=512;boards.height=128;
  const ink=boards.getContext("2d"),grain=rng(141);
  ink.fillStyle="#cb9766"; ink.fillRect(0,0,512,128);
  for(let j=0;j<620;j++){
    const y=grain()*128;
    ink.strokeStyle=grain()<.66?"#46290e33":"#ffedcb42";
    ink.beginPath();ink.moveTo(0,y);
    ink.bezierCurveTo(120,y+grain()*8,250,y-grain()*8,512,y);
    ink.stroke();
  }
  for(const x of [30,482]) for(const y of [26,102]){
    ink.fillStyle="#553d2b"; ink.beginPath();ink.arc(x,y,3,0,Math.PI*2);ink.fill();
  }
  const boardMap=new T.CanvasTexture(boards);
  boardMap.colorSpace=T.SRGBColorSpace;
  boardMap.anisotropy=4;
  function item(key, g, m, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, color) {

    if (key === 'rock' || key === 'verge' || key === 'arch' || key === 'obstacle') {
      g=crags; m=rockMat;
      color=stone ? new T.Color(c.theme==="desert"?0xd99361:0x9ca5ac) : new T.Color(snow?0xbbccdf:0x938775);
    }

    if (key==="bark") {
      sx*=.62;sz*=.62; y-=.12; sy+=.24;
    }
    if (key==="plank") {
      const along=clamp((c.height(-z+.12)-c.height(-z-.12))/.24,-.8,.8);
      rx=Math.atan(clamp(along,-.8,.8));
      rz=Math.atan((c.height(-z,1)-c.height(-z,-1))*.5);
      sz*=Math.sqrt(1+along**2);
      color=new T.Color().setScalar(.77+.21*Math.sin(z*12));
    }
    const routeS = -z;

    const batchKey = key + ":chunk:" + Math.floor(routeS/32);
    if (c.bend) {
        const side = x - c.center(-z);
        if (Math.abs(side) > 30) return;
        let pos = c.place(x, -z);
        ry -= c.turn(-z);
        x = pos[0];
        z = pos[1];
        if (
          Math.abs(side) > 5 &&
          spine.some(([px, pz]) => Math.hypot(px - x, pz - z) < 5)
        )
          return;
    }
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    if (!batches.has(batchKey)) batches.set(batchKey, { g, m, items: [], s:Math.floor(routeS/32)*32+16 });
    batches.get(batchKey).items.push([dummy.matrix.clone(), color]);
  }
  const box = new T.BoxGeometry(1, 1, 1),
    ell = new T.IcosahedronGeometry(1, 1),
    pole = new T.CylinderGeometry(0.8, 1, 1, 9),
    trunk = standard(0xb9a58c, {
      map: artMap("bark"),
      normalMap: artMap("bark-n", true),
    }),
    leaf = standard(0xffffff),
    rockMat = standard(0xffffff, { map: cliffTex, normalMap: cliffN }),
    wood = standard(0xffefd7, {
      map: boardMap,
      bumpMap: boardMap,
      bumpScale: 0.09,
    }),
    iron = standard(0x344247, { metalness: 0.58 }),
    paint = standard(0xff611b),
    glow = standard(0xffffff, {
      emissive: c.theme === "neon" ? 0xb41fff : 0xffbd56,
      emissiveIntensity: 1.3,
    });
  const tone = (col, v) => new T.Color(col).multiplyScalar(v);
  const kind = snow
    ? "frost"
    : c.theme === "jungle"
      ? "palm"
      : ["haunted", "coast"].includes(c.theme)
        ? "oak"
        : "spruce";
  const branches = standard(0xffffff, {
    map: artMap(kind),
    side: T.DoubleSide,
    alphaTest: 0.32,
    roughness: 0.82,
  });
  const crowns = [0, 1, 2].map((i) => crown(kind, i * 34 + 11));
  const crags=new T.IcosahedronGeometry(1,1);
  const points=crags.attributes.position;
  for(let i=0;i<points.count;i++){
    const p=V().fromBufferAttribute(points,i);
    p.multiplyScalar(.94+.16*Math.sin(p.x*7+p.y*8+p.z*2));
    points.setXYZ(i,p.x,p.y,p.z);
  }
  crags.computeVertexNormals();
  // Irregular clusters of tapering blades, with dark roots and warm sunlit tips.
  const tuft=new T.BufferGeometry(), blades=[], shades=[];
  for(let i=0;i<52;i++){
    const a=r()*6.28, x=(r()-.5)*.8,z=(r()-.5)*.73,
      h=.07+r()*.33,w=.01+r()*.012,d=Math.sin(a)*w,b=Math.cos(a)*w;
    blades.push(x-d,-.08,z+b,x+d,-.08,z-b,x+h*.55*Math.cos(a),h,z+h*.55*Math.sin(a));
    shades.push(.025,.038,.009,.05,.058,.013,.26+r()*.24,.34+r()*.25,.052);
  }
  tuft.setAttribute("position",new T.Float32BufferAttribute(blades,3));
  tuft.setAttribute("color",new T.Float32BufferAttribute(shades,3));
  tuft.computeVertexNormals();
  const grass=standard(0xffffff,{vertexColors:true,side:T.DoubleSide});
  for (let k = 0; k < c.len * (c.theme==="jungle"?3.8:1.5); k++) {
    let s = r() * (c.len + 52) - 20,
      side = r() < 0.5 ? -1 : 1,
      l = side * (c.half(s) + 3 + r() ** 1.65 * 65);
    if (l > 0 && wet && l > 10 && l < 28) continue;
    const x = c.center(s) + l,
      y = ridge(s, l),
      z = -s,
      sz = 0.7 + r() * 1.55;

    if (city) {
      if (k % 4) continue;
      let height = 5 + r() * 22;
      item(
        "tower",
        box,
        rockMat,
        x,
        y + height * 0.5,
        z,
        3 + sz,
        height,
        3 + sz,
        0,
        0,
        0,
        tone(0x53647e, 0.65 + r() * 0.65),
      );
      for (let w = 1; w < height; w += 2)
        item("windows", box, glow, x, y + w, z + 2.6, 2, 0.19, 0.06);
      continue;
    }
    if (!forest || r() < 0.24) {
      let radius = stone ? 0.9 + r() * 3 : 0.35 + r();
      item(
        "rock",
        ell,
        rockMat,
        x,
        y + 0.18 * radius,
        z,
        radius,
        sz * (stone ? 1.6 : 0.6),
        radius * 0.8,
        0.2,
        r() * 6,
        0.14,
        tone(
          stone ? (c.theme === "lava" ? 0x584f52 : land) : 0x8a8a7c,
          0.74 + r() * 0.48,
        ),
      );
      continue;
    }
    let h = (4 + r() * 6) * sz;
    item(
      "bark",
      pole,
      trunk,
      x,
      y + h * 0.43,
      z,
      h * 0.027,
      h * 0.86,
      h * 0.031,
      0,
      r(),
      0.025,
    );
    let v = k % 3;
    item(
      "crown" + v,
      crowns[v],
      branches,
      x,
      y,
      z,
      h,
      h,
      h,
      0,
      r() * 6,
      0.017,
      tone(snow ? 0xeeffff : 0xa2b4a1, .77+r()*.55),
    );
  }
  for (let k = 0; k < c.len * 2; k++) {
    let s = r() * c.len,
      l = (c.half(s) + 0.2 + r() * 3) * (r() < 0.5 ? -1 : 1),
      x = c.center(s) + l,
      y = ridge(s, l);
    if (forest && !snow) {
      for(let j=0;j<4;j++){
        const d=s+j*.29, off=Math.sign(l)*(c.half(d)+r()**2*2.7-.12);
        if(!c.gap(d) && c.feature(d)?.type!=="b" && Math.abs(off-c.fork(d))>1.55)
          item("grass",tuft,grass,c.center(d)+off,ridge(d,off)-.04,-d,1,.6+r(),1,0,r()*6,0);
      }
    }
    item(
      "verge",
      ell,
      rockMat,
      x,
      y + 0.03,
      -s,
      0.08 + r() * 0.2,
      0.05 + r() * 0.12,
      0.15 + r() * 0.18,
      0.1,
      r() * 6,
      0.1,
      tone(snow ? 0xd5e4e9 : land, 0.75 + r() * 0.55),
    );
  }
  const water = standard(
    c.theme === "lava" ? 0xff5422 : snow ? 0x8acbdf : 0x32797c,
    {
      roughness: 0.22,
      metalness: 0.32,
      emissive: c.theme === "lava" ? 0xca3010 : 0x00131b,
    },
  );
  const waterTime = {value: 0};
  water.onBeforeCompile = shader => {
    shader.uniforms.flowTime = waterTime;
    shader.vertexShader = 'uniform float flowTime; varying vec3 waterPosition;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwaterPosition = position; transformed.y += .045*sin(position.x*2.1+flowTime*1.2)*cos(position.z*.7+flowTime);');
    shader.fragmentShader = 'uniform float flowTime; varying vec3 waterPosition;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nvec2 w=waterPosition.xz; float ripple=sin(w.y*7.+sin(w.x*2.7+w.y+flowTime)+flowTime*4.)*.5+.5; float chop=sin(w.x*3.1+w.y*5.7-flowTime*1.3)*.5+.5; diffuseColor.rgb+=vec3(.12,.22,.21)*(ripple*chop+pow(ripple*chop,7.)*1.8);');
  };
  if (wet) {
    let vs = [],
      ix = [],
      uv = [],
      cs = [];
    for (let s = -12; s < c.len + 20; s += 2) {
      let n = vs.length / 3;
      for (let l of [
        7, 37,
      ]) {
        vs.push(c.center(s) + l, c.base(s) - 7, -s);
        uv.push(l / 10, s / 10);
        cs.push(0.9, 0.97, 1);
      }
      if (n) ix.push(n - 2, n - 1, n + 1, n - 2, n + 1, n);
    }
    deform(vs);
    surface(root, vs, ix, uv, cs, water);
  }
  for (let e of c.events) {
    if ("brw".includes(e.type)) {
      for (let j = -7; j < (e.type === "b" ? 9 : 0); j += 0.58) {
        let s = e.s + j,
          h = c.height(s),
          x = c.center(s),
          a = -Math.atan((c.center(s + 0.2) - c.center(s - 0.2)) / 0.4);
        item(
          "plank",
          box,
          wood,
          x,
          h + 0.02,
          -s,
          c.half(s) * 2,
          0.14,
          0.56,
          0,
          0,
          0,
        );
        if (e.type === "b" && Math.floor((j + 7) / 0.58) % 4 === 0)
          for (let side of [-1, 1])
            item(
              "post",
              pole,
              wood,
              x + side * c.half(s),
              h + 0.28,
              -s,
              0.1,
              1.15,
              0.1,
            );
      }
    }
    if (e.type === "b") {
      for (let side of [-1, 1]) {
        for (let j = -7; j <= 7; j++) {
          let u = e.s + j,
            x = c.center(u) + side * c.half(u);
          item(
            "handrail",
            box,
            wood,
            x,
            c.height(u) + 0.84,
            -u,
            0.085,
            0.09,
            1.2,
            0,
            -Math.atan(c.center(u + 0.5) - c.center(u - 0.5)),
            0,
          );
        }
        for (let j of [-5, 5]) {
          let u = e.s + j;
          item(
            "trestle",
            pole,
            wood,
            c.center(u) + side * (c.half(u) - 0.32),
            c.height(u) - 1.5,
            -u,
            0.15,
            3.3,
            0.15,
          );
        }
      }
      if (!city) {
        item(
          "brook",
          box,
          water,
          c.center(e.s),
          c.base(e.s) - 2.9,
          -e.s,
          22,
          0.06,
          3.4,
          0,
          0.08,
          0,
        );
      }
    }
    if (e.type === "o") {
      for (let j = 0; j < 3; j++) {
        let u = e.s - j * 1.5;
        item(
          "root",
          pole,
          trunk,
          c.center(u) - c.half(u) * 0.62,
          c.height(u) + 0.09,
          -u,
          0.1,
          c.half(u) * 0.9,
          0.11,
          0,
          0.3,
          1.45,
        );
      }
    }
    if (e.type === "w") {
      for (let j = -8; j < 10; j += 0.55) {
        let u = e.s + j,
          l = c.half(u) * 0.87;
        item(
          "bank",
          box,
          wood,
          c.center(u) + l,
          c.height(u, l) + 0.1,
          -u,
          l * 0.65,
          0.11,
          0.53,
          0,
          0,
          0.46,
        );
        if (night)
          item(
            "bankneon",
            box,
            glow,
            c.center(u) + c.half(u),
            c.height(u, c.half(u)) + 0.16,
            -u,
            0.08,
            0.11,
            0.56,
          );
      }
    }
    if (e.type === "i") {
      for (let j = -7; j < 9; j += 1) {
        let u = e.s + j;
        item(
          "ice",
          box,
          water,
          c.center(u),
          c.height(u) + 0.08,
          -u,
          c.half(u) * 1.74,
          0.055,
          1.1,
        );
      }
    }
    if (e.type === "f") {
      let vs = [],
        ix = [],
        uv = [],
        cs = [];
      for (let j = -17; j <= 17; j++) {
        let s = e.s + j;
        for (let off of [-1.55, 1.55]) {
          let l = c.fork(s) + off;
          vs.push(
            c.center(s) + l,
            Math.max(c.height(s, l) + 0.12, ridge(s, l) + 0.12),
            -s,
          );
          uv.push(off, s * 0.2);
          cs.push(1, 1, 1);
        }
        let n = vs.length / 3 - 2;
        if (n) ix.push(n - 2, n - 1, n + 1, n - 2, n + 1, n);
      }
      deform(vs);
      surface(root, vs, ix, uv, cs, standard(dirt, { map: pathTex }));
    }
    if (e.type === "o") {
      let h = c.height(e.s, -0.8);
      item(
        "obstacle",
        ell,
        rockMat,
        c.center(e.s) - 0.8,
        h + 0.24,
        -e.s,
        0.65,
        0.48,
        0.53,
        0.1,
        0.4,
        0.2,
        tone(0x827a6d, 1),
      );
    }
    if (e.type === "a") {
      for (let k = 0; k < 17; k++) {
        let a = (k * Math.PI) / 16,
          l = Math.cos(a) * (c.half(e.s) + 1);
        item(
          "arch",
          ell,
          rockMat,
          c.center(e.s) + l,
          c.base(e.s) + Math.sin(a) * 5,
          -e.s,
          1.3,
          1.4,
          1.9,
          0.1,
          a,
          0.1,
          tone(snow ? 0xaad7e7 : land, 0.91),
        );
      }
    }
    if (e.type === "g") {
      for (let j = 0; j < 4; j++) {
        let s = e.s + 5.6 + j * 0.8;
        item(
          "landing",
          box,
          paint,
          c.center(s),
          c.height(s) + 0.1,
          -s,
          c.half(s) * 1.5,
          0.05,
          0.16,
        );
      }
    }
  }
  for (let s = 6; s < c.len; s += night ? 6 : 16) {
    let side = Math.floor(s / (night ? 6 : 16)) % 2 ? 1 : -1,
      l = side * (c.half(s) + 0.4),
      h = ridge(s, l),
      x = c.center(s) + l;
    item("marker", pole, wood, x, h + 0.48, -s, 0.065, 1, 0.065);
    item(
      "reflect",
      box,
      night ? glow : paint,
      x,
      h + 0.91,
      -s,
      0.17,
      0.25,
      0.12,
    );
  }
  if (c.theme==="falls")
    for (let s = 40; s < c.len; s += 68) {
      let x = c.center(s) + 24;
      for (let k = 0; k < 14; k++)
        item(
          "falls",
          pole,
          leaf,
          x + k * 0.22,
          c.base(s) - 1,
          -s + r() * 0.5,
          0.18,
          13 + r() * 2,
          0.15,
          0,
          0,
          0.05,
          tone(0xa9eced, 0.8 + r() * 0.35),
        );
    }
  if (city)
    for (let s = 1; s < c.len; s += 8) {
      let x = c.center(s),
        h = c.base(s);
      item(
        "roofblock",
        box,
        rockMat,
        x,
        h - 5.17,
        -s,
        c.half(s) * 2.8,
        9.8,
        8,
        0,
        0,
        0,
        tone(0x797e86, 0.92),
      );
      for (let side of [-1, 1])
        for (let j = 0; j < 3; j++)
          item(
            "rooflight",
            box,
            glow,
            x + side * (c.half(s) * 1.42),
            h - 2 - j * 1.8,
            -s,
            0.05,
            0.25,
            4.4,
          );
    }
  if (["neon", "extreme", "city"].includes(c.theme))
    for (let s = 3; s < c.len; s += 2) {
      for (let side of [-1, 1]) {
        let l = c.half(s) * side;
        item(
          "led",
          box,
          glow,
          c.center(s) + l,
          c.height(s, l) + 0.15,
          -s,
          0.12,
          0.1,
          1.45,
          0,
          -Math.atan(c.center(s + 0.5) - c.center(s - 0.5)),
          0,
        );
      }
    }
  // Printed gate cloth, chequered edges and twin course pennants.
  function banner(text){
    const sheet=document.createElement('canvas');
    sheet.width=1024;sheet.height=128;
    const g=sheet.getContext("2d");
    g.fillStyle="#121a20";g.fillRect(0,0,1024,128);
    g.fillStyle="#ff621e";g.fillRect(0,116,1024,12);
    g.fillStyle="#fff6e8";g.textAlign="center";g.font="italic 900 88px Arial";
    g.fillText(text,512,91);
    for(let i=0;i<6;i++) for(let j=0;j<4;j++) if((i+j)%2===0){
      g.fillRect(i*29,j*29,29,29);g.fillRect(995-i*29,j*29,29,29);
    }
    const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
    return new T.MeshBasicMaterial({map,side:T.DoubleSide});
  }
  for(const s of [0,c.len]){
    const x=c.center(s), h=c.base(s);
    for(const k of [-1,1]){
      item("gate",pole,iron,x+k*4,h+2.2,-s,.12,4.8,.12);
      item("padding",pole,paint,x+k*4,h+.7,-s,.21,1.8,.21);
      for(let j=1;j<=6;j++){
        const d=s+(s? -1:1)*j*3.1, l=k*(c.half(d)+.28);
        item("flagpole",pole,iron,c.center(d)+l,c.height(d,l)+1,-d,.035,2.4,.035);
        item("flag",box,j%2?paint:iron,c.center(d)+l+k*.22,c.height(d,l)+1.55,-d,.43,1.3,.04,0,k*.3,0);
      }
    }
    const [wx,wz]=c.place(x,s);
    const sign=mesh(new T.PlaneGeometry(8.35,1.04),banner(s?"MÅL":"START"),root);
    sign.position.set(wx,h+4.08,wz);sign.rotation.y=-c.turn(s);
    // Only the front face carries print.
    sign.material.side=T.FrontSide;
  }
  // Two soft contact patches remain visible even with expensive shadows disabled.
  const shade=document.createElement('canvas');shade.width=shade.height=64;
  const g=shade.getContext('2d'),fade=g.createRadialGradient(32,32,1,32,32,32);
  fade.addColorStop(0,'#000d');fade.addColorStop(.43,'#0005');fade.addColorStop(1,'#0000');
  g.fillStyle=fade;g.fillRect(0,0,64,64);
  const contactMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const patches=[-.65,.72].map(()=>{ const o=mesh(new T.PlaneGeometry(.55,1.25).rotateX(-Math.PI/2),contactMat,root);o.castShadow=false;return o; });
  const sceneryChunks = [];
  for (let { g, m, items, s } of batches.values()) {
    let o = new T.InstancedMesh(g, m, items.length);
    items.forEach(([matrix, color], i) => {
      o.setMatrixAt(i, matrix);
      if (color) o.setColorAt(i, color);
    });
    o.castShadow = true;
    o.receiveShadow = true;
    o.computeBoundingSphere();
    root.add(o);
    sceneryChunks.push({mesh:o, s});
  }
  // Moving dust, powder or embers stay local to the active rider.
  const dots = 64,
    xyz = new Float32Array(dots * 3),
    vel = new Float32Array(dots * 3),
    life = new Float32Array(dots),
    dustGeom = new T.BufferGeometry();
  dustGeom.setAttribute("position", new T.BufferAttribute(xyz, 3));
  const motes = new T.Points(
    dustGeom,
    new T.PointsMaterial({
      color: snow ? 0xffffff : c.theme === "lava" ? 0xff9c40 : 0xbe9e79,
      size: snow ? 0.085 : 0.06,
      transparent: true,
      opacity: 0.63,
      depthWrite: false,
    }),
  );
  motes.frustumCulled = false;
  root.add(motes);
  let cursor = 0,
    lastS = -10;
  if (night) {
    const hv = [];
    for (let s = 6; s < c.len; s += 6) {
      const side = Math.floor(s / (night ? 6 : 16)) % 2 ? 1 : -1,
        l = side * (c.half(s) + 0.4),
        [x, z] = c.place(c.center(s) + l, s);
      hv.push(x, c.height(s, l) + 0.93, z);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(hv, 3));
    const gl = new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        color: { value: new T.Color(c.theme === "neon" ? 0xc45aff : 0xffd88f) },
      },
      vertexShader:
        "void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(550./max(1.,-p.z),2.,48.);}",
      fragmentShader:
        "uniform vec3 color;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(color,pow(max(0.,1.-d),3.)*.56);}",
    });
    root.add(new T.Points(g, gl));
  }
  const head = new T.SpotLight(0xffedc9, night ? 4.3 : 0, 44, 0.52, 0.5, 0.65);
  root.add(head, head.target);
  const wildlife = storyWildlife(root, c, ridge, wet, forest);
  return {
    night,
    ridge,
    update(x, y, s, cam, elapsed = 1/60, q) {
      const off=x-c.center(s), dy=c.height(s,off);
      const yaw=q.groundYaw;
      const [cx,cz]=c.place(x,s);
      for(let i=0;i<2;i++){
        const d=(i ? .72:-.65)*Math.cos(q.pitch);
        const patch=patches[i];
        patch.visible=!q.air && !c.gap(s);
        patch.position.set(cx-d*Math.sin(yaw),dy+(.07+Math.tan(q.pitch)*d),cz-d*Math.cos(yaw));
        patch.rotation.set(q.pitch,yaw,Math.atan(.1*Math.sin(s*.053+c.id)),"YXZ");
      }
      waterTime.value += Math.min(elapsed, .1);
      wildlife.update(s, waterTime.value);
      for (const chunk of sceneryChunks) {
        const distance=Math.abs(s-chunk.s), range=quality==='low'?55:quality==='high'?150:105;
        chunk.mesh.visible=distance<range;

        chunk.mesh.castShadow=quality!=='low' && distance<40 && chunk.mesh.material!==grass;

        if(chunk.mesh.material===grass && distance>(quality==='low'?28:56)) chunk.mesh.visible=false;
      }
      let [wx, wz] = c.place(x, s),
        [tx, tz] = c.place(c.center(s + 12), s + 12);
      let travel = Math.abs(s - lastS);
      lastS = s;
      let dt = Math.min(.09,elapsed);
      for (let i = 0; i < dots; i++) {
        life[i] -= dt;
        if (life[i] > 0) {
          for (let j = 0; j < 3; j++) xyz[i * 3 + j] += vel[i * 3 + j] * dt;
          vel[i * 3 + 1] -= dt * 0.8;
        } else xyz[i * 3 + 1] = -1000;
      }
      if (travel > 0.015 && travel<4 && !q.air && !["r","b"].includes(c.feature(s)?.type)) {
        for (let k = 0; k < 2; k++) {
          let i = cursor++ % dots;
          life[i] = 0.55 + r() * 0.45;
          xyz.set([wx + Math.sin(yaw)*.68 + (r() - 0.5) * 0.18, y + 0.15, wz + Math.cos(yaw)*.68], i * 3);
          vel.set([(r() - 0.5) * 1.7, 1 + r(), 1 + r() * 1.4], i * 3);
        }
      }
      dustGeom.attributes.position.needsUpdate = true;
      dome.position.copy(cam.position);
      sun.position.set(wx - 31, y + 33, wz - 34);
      sun.target.position.set(wx, y, wz - 9);
      head.position.set(wx, y + 1.65, wz - 0.7);
      head.target.position.set(tx, c.base(s + 12), tz);
    },
  };
}

// Small, deterministic idle/hop/fly states. Animals stay outside the playable ribbon.
function storyWildlife(root, c, ridge, wet, forest) {
  const actors = [], lib = DownhillAssets.get('wildlife'), random = rng(1700+c.id);
  const quality = document.getElementById('quality')?.value || 'medium';
  const spacing = quality === 'low' ? 65 : quality === 'high' ? 24 : 38;
  function add(name, s, side, scale) {
    const prototype = lib.getObjectByName(name);
    if (!prototype) throw new Error('Missing wildlife: '+name);
    const object = prototype.clone(true), l = side * (c.half(s)+2.1+random()*1.2);
    const [x,z] = c.place(c.center(s)+l,s);
    object.position.set(x,ridge(s,l),z); object.scale.setScalar(scale);
    object.rotation.y = -c.turn(s) + (side<0 ? -1.1 : 1.1);
    if (name === 'bird' || name === 'butterfly') object.position.y += name === 'bird' ? 3.6 : .7;
    root.add(object);
    const wings = [];
    object.traverse(n => { if (/wing_[LR]$/.test(n.name)) wings.push(n); });
    actors.push({object,name,s,origin:object.position.clone(),phase:random()*6.28,wings});
  }
  if (forest && !['snow','aurora','haunted'].includes(c.theme)) {
    for(let s=9;s<c.len;s+=spacing) {
      add(Math.floor(s/spacing)%2 ? 'squirrel':'rabbit',s,-1,.8+random()*.3);
      add(Math.floor(s/spacing)%2 ? 'bird':'butterfly',s+5,-1,1);
      if(wet && Math.floor(s/spacing)%3===0) {
        const proto=lib.getObjectByName('otter').clone(true);
        const [x,z]=c.place(c.center(s)+17,s);
        proto.position.set(x,c.base(s)-7.2,z); proto.scale.setScalar(1.3);root.add(proto);
        actors.push({object:proto,name:'otter',s,origin:proto.position.clone(),phase:random()*6,wings:[]});
      }
    }
  }
  return { update(s,time) {
    for(const a of actors) {
      const near=Math.abs(a.s-s)<(quality==='low'?38:75);a.object.visible=near;if(!near)continue;
      const t=time+a.phase;
      a.object.position.copy(a.origin);
      if(a.name==='rabbit') {
        // Rest four seconds, then one small in-place hop. Ground anchor never drifts.
        const phase=t%5;a.object.position.y+=phase>4?Math.sin((phase-4)*Math.PI)*.26:0;
      } else if(a.name==='bird'||a.name==='butterfly') {
        a.object.position.y+=Math.sin(t*2)*.18;
        a.object.position.x+=Math.sin(t*.7)*.35;
        a.wings.forEach((w,i)=>w.rotation.z=Math.sin(t*(a.name==='bird'?7:12))*.65*(i?-1:1));
      } else if(a.name==='otter') a.object.position.y+=Math.sin(t*2)*.07;
      else a.object.rotation.z=Math.sin(t*1.5)*.025;
    }
  }};
}
