// One indexed mesh per moving assembly. All bodywork, tyre sidewalls and
// helmet graphics for one driver share a single livery atlas.
const T = THREE,
  V = (...a) => new T.Vector3(...a),
  PI = Math.PI,
  TAU = 2 * PI;
const carbon = ["#171a21", 0.38, 0.29],
  steel = ["#b5bbc1", 0.24, 0.84],
  black = ["#090b10", 0.6, 0.04],
  alloy = ["#514d4d", 0.29, 0.82],
  ivory = ["#f5f4ed", 0.29, 0.22],
  tyre = ["#24252a", 0.74, 0.01],
  bronze = ["#c0975a", 0.28, 0.72],
  red = ["#c1150b", 0.26, 0.26],
  white = ["#ffffff", 0.32, 0.16];
function atlas(color, number, small) {
  const c = document.createElement("canvas"),
    s = small ? 256 : 1024;
  c.width = c.height = s;
  let g = c.getContext("2d");
  g.scale(s / 1024, s / 1024);
  g.fillStyle = "white";
  g.fillRect(0, 0, 1024, 1024);
  function stripe(x, y, w, h, tint, slope = 0.6) {
    g.fillStyle = tint;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w, y);
    g.lineTo(x + w - h * slope, y + h);
    g.lineTo(x - h * slope, y + h);
    g.fill();
  }
  function text(str, x, y, size, ink, max) {
    g.save();
    g.fillStyle = ink;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.translate(x, y);
    g.transform(1, 0, -0.17, 1, 0, 0);
    g.font = "italic 1000 " + size + "px Arial, sans-serif";
    g.fillText(str, 0, 0, max);
    g.restore();
  }
  const navy = "#0a111e",
    gold = "#ffd334";
  g.fillStyle = color;
  g.fillRect(0, 0, 1024, 256);
  stripe(94, 0, 840, 256, navy);
  stripe(203, 0, 674, 256, "white");
  for (let j = 0; j < 3; j++) stripe(155 + j * 43, 0, 23, 256, color);
  text("APEX", 508, 120, 188, navy, 518);
  text("M O T O R S P O R T", 492, 216, 34, navy, 490);
  stripe(881, 0, 112, 256, gold);
  text(number, 875, 135, 107, navy, 114);
  g.fillStyle = gold;
  g.fillRect(0, 264, 394, 306);
  text(number, 195, 426, 275, "#101316", 345);
  g.fillStyle = navy;
  g.fillRect(400, 265, 622, 115);
  text("VELOCITÀ", 712, 330, 92, "white", 566);
  g.fillStyle = "#212226";
  g.fillRect(0, 584, 1024, 144);
  for (let x of [256, 768]) {
    text("VELOCITÀ", x, 630, 56, "#ecdb99", 286);
    text("RACING   •   SLICK", x, 685, 29, "#c7c4b8", 215);
  }
  for (let x of [0, 512, 1024]) {
    g.fillStyle = "#d5bc71";
    g.fillRect(x - 79, 644, 158, 5);
  }
  g.fillStyle = navy;
  g.fillRect(0, 744, 1024, 191);
  stripe(120, 744, 376, 191, color);
  stripe(523, 744, 390, 191, color);
  text("FP", 500, 830, 168, "white", 284);
  for (let j = 0; j < 3; j++) stripe(225 + 41 * j, 744, 22, 191, "white");
  g.fillStyle = "#080b10";
  g.fillRect(417, 403, 599, 144);
  text("12  640", 726, 493, 97, "#deffea", 330);
  for (let j = 0; j < 15; j++) {
    g.fillStyle = j < 7 ? "#55ffa0" : j < 11 ? gold : "#f63219";
    g.fillRect(442 + 37 * j, 412, 30, 15);
  }
  const m = new T.CanvasTexture(c);
  m.colorSpace = T.SRGBColorSpace;
  m.anisotropy = 4;
  return m;
}
function batch(mat, low) {
  const positions = [],
    indices = [],
    normals = [],
    colors = [],
    params = [],
    uv = [];
  const vec = V(),
    normal = V(),
    matrix = new T.Matrix4(),
    nm = new T.Matrix3(),
    tints = new Map();
  function add(
    geo,
    finish,
    p = [0, 0, 0],
    rot = [0, 0, 0],
    tile = null,
    scale = [1, 1, 1],
  ) {
    let base = positions.length / 3,
      att = geo.attributes;
    matrix.compose(
      V(...p),
      new T.Quaternion().setFromEuler(new T.Euler(...rot)),
      V(...scale),
    );
    nm.getNormalMatrix(matrix);
    if (!tints.has(finish)) tints.set(finish, new T.Color(finish[0]));
    let rgb = tints.get(finish);
    for (let i = 0; i < att.position.count; i++) {
      vec.fromBufferAttribute(att.position, i).applyMatrix4(matrix);
      normal.fromBufferAttribute(att.normal, i).applyMatrix3(nm).normalize();
      positions.push(vec.x, vec.y, vec.z);
      normals.push(normal.x, normal.y, normal.z);
      let ao = 0.66 + 0.34 * Math.min(1, Math.max(0, normal.y + 0.72));
      colors.push(rgb.r * ao, rgb.g * ao, rgb.b * ao);
      params.push(finish[1], finish[2]);
      if (tile)
        uv.push(
          (tile[0] + att.uv.getX(i) * tile[2]) / 1024,
          1 - (tile[1] + (1 - att.uv.getY(i)) * tile[3]) / 1024,
        );
      else uv.push(0.5, 0.032);
    }
    for (let j = 0; j < geo.index.count; j++)
      indices.push(base + geo.index.array[j]);
  }
  function finish(parent) {
    let g = new T.BufferGeometry();
    for (let [key, arr, n] of [
      ["position", positions, 3],
      ["normal", normals, 3],
      ["color", colors, 3],
      ["finish", params, 2],
      ["uv", uv, 2],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(arr, n));
    g.setIndex(indices);
    let m = new T.Mesh(g, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  // Round the edges while retaining the broad flat panels of a moulded bumper.
  function box(f, p, w, h, d, r = 0, rot) {
    let n = r && (!low || w > 1 || h > 0.28) ? 3 : 1,
      g = new T.BoxGeometry(w, h, d, n, n, n);
    if (n === 3) {
      let a = g.attributes.position,
        b = g.attributes.normal,
        half = V(w, h, d).multiplyScalar(0.5);
      r = Math.min(r, half.x, half.y, half.z);
      half.addScalar(-r);
      for (let j = 0; j < a.count; j++) {
        vec.fromBufferAttribute(a, j);
        normal.fromBufferAttribute(b, j);
        const dir = vec.clone().normalize();
        for (let k of ["x", "y", "z"])
          if (!normal[k])
            normal[k] =
              Math.abs(vec[k]) > half[k] + r * 0.98 ? Math.sign(dir[k]) : 0;
        normal.normalize();
        for (let k of ["x", "y", "z"])
          vec[k] = Math.sign(vec[k]) * half[k] + normal[k] * r;
        a.setXYZ(j, vec.x, vec.y, vec.z);
        b.setXYZ(j, normal.x, normal.y, normal.z);
      }
    }
    add(g, f, p, rot);
  }
  function ball(f, p, w, h, d, rot) {
    add(new T.SphereGeometry(1, low ? 8 : 16, low ? 6 : 10), f, p, rot, null, [
      w,
      h,
      d,
    ]);
  }
  function tube(f, r, pts, segments = 8) {
    let curve = new T.CatmullRomCurve3(pts.map((p) => V(...p)));
    add(
      new T.TubeGeometry(
        curve,
        Math.max(1, pts.length === 2 ? 1 : (pts.length - 1) * (low ? 1 : 3)),
        r,
        low ? 5 : segments,
      ),
      f,
    );
  }
  function drum(f, p, r, h, rot = [0, 0, PI / 2], n = 24) {
    add(new T.CylinderGeometry(r, r, h, low ? 10 : n), f, p, rot);
  }
  function decal(p, w, h, tile, rot = [0, 0, 0]) {
    add(new T.PlaneGeometry(w, h), white, p, rot, tile);
  }
  // Parametric patch with u running rightwards, v upwards.
  function patch(f, n, m, point, tile) {
    const p = [],
      t = [],
      idx = [];
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        p.push(...point(i / n, j / m, j, i));
        t.push(i / n, j / m);
        const k = j * (n + 1) + i;
        if (j && i) idx.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(t, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    add(g, f, undefined, undefined, tile);
  }
  return { add, finish, box, ball, tube, drum, decal, patch };
}
function livery(c, num, low) {
  let mat = new T.MeshStandardMaterial({
    map: atlas(c, num, low),
    vertexColors: true,
    envMapIntensity: 1.15,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      "attribute vec2 finish; varying vec2 coat;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ncoat=finish;",
      );
    s.fragmentShader =
      "varying vec2 coat;\n" +
      s.fragmentShader
        .replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor=coat.x;",
        )
        .replace(
          "#include <metalnessmap_fragment>",
          "float metalnessFactor=coat.y;",
        );
  };
  return mat;
}
const tag = [4, 268, 385, 296],
  logo = [4, 4, 1016, 248],
  brand = [404, 269, 614, 108],
  team = [4, 748, 1016, 183];
function contact() {
  let c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  function spot(x, y, w, h, a) {
    g.save();
    g.translate(x, y);
    g.scale(w, h);
    let s = g.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    s.addColorStop(0, "rgba(0,0,0," + a + ")");
    s.addColorStop(1, "transparent");
    g.fillStyle = s;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  spot(64, 65, 56, 63, 0.93);
  spot(64, 60, 45, 57, 0.8);
  for (let x of [34, 94]) for (let y of [37, 91]) spot(x, y, 16, 11, 1);
  let map = new T.CanvasTexture(c);
  map.userData.shared = true;
  return map;
}
const contactMap = contact();
export function model(id, driver, color, low = false) {
  const root = new T.Group(),
    body = new T.Group(),
    head = new T.Group(),
    wheel = [],
    knuckles = [],
    steering = new T.Group();
  root.add(body);
  body.add(head, steering);
  const c = color === "#ff5347" ? "#eb2313" : color,
    paint = [c, 0.205, 0.28],
    tint = [c, 0.53, 0.04],
    suit = [
      [
        "#151f32",
        "#69263b",
        "#362962",
        "#0e4b46",
        "#ab3013",
        "#263e39",
        "#193670",
        "#55314b",
      ][driver],
      0.76,
      0.02,
    ],
    mat = livery(c, driver + 1, low),
    rim = id === 7 || id === 0 ? bronze : steel;
  let { box, ball, tube, drum, decal, patch, finish } = batch(mat, low);
  const L = [1, 1.08, 1.03, 1.01, 1.055, 0.91, 1.04, 1.07][id],
    W = id === 3 ? 1.09 : 1;
  box(black, [0, 0.236, 0], 1.53, 0.125, 2.38, 0.052);
  drum(steel, [0, 0.42, -L], 0.062, 2.1);
  for (let side of [-1, 1]) {
    const x = side * W;
    tube(paint, 0.047, [
      [x * 0.6, 0.37, -1.33],
      [x * 0.65, 0.31, -0.82],
      [x * 0.51, 0.32, 0.52],
      [x * 0.66, 0.32, 1.25],
      [x * 0.78, 0.33, 1.46],
    ]);
    tube(steel, 0.034, [
      [x * 0.33, 0.38, 0.54],
      [x * 1.03, 0.44, L],
    ]);
    tube(steel, 0.028, [
      [x * 0.23, 0.47, 0.69],
      [x * 0.91, 0.38, L - 0.14],
    ]);
    box(carbon, [x, 0.294, 0], 0.57, 0.14, 1.2, 0.06);
    box(paint, [x, 0.495, 0], 0.56, 0.36, 1.14, 0.11);
    decal([x + side * 0.282, 0.497, 0], 0.94, 0.235, logo, [
      0,
      (side * PI) / 2,
      0,
    ]);
    box(ivory, [x, 0.68, 0], 0.15, 0.016, 1.02);
    box(carbon, [x, 0.682, 0], 0.088, 0.02, 1.024);
    // Moulded front and rear bumpers, metal frame and tow points.
    tube(carbon, 0.055, [
      [x * 0.48, 0.35, -1.06],
      [x * 0.65, 0.39, -1.53],
      [x * 0.98, 0.39, -1.55],
    ]);
    box(carbon, [x * 0.88, 0.395, -1.54], 0.98, 0.24, 0.15, 0.07);
    box(paint, [x * 0.91, 0.46, -1.618], 0.77, 0.08, 0.026, 0.012);
    for (let z of [-L, L]) {
      const pivot = new T.Group(),
        spin = new T.Group();
      pivot.position.set(x * 1.025, 0, z);
      body.add(pivot);
      pivot.add(spin);
      wheel.push(spin);
      if (z > 0) knuckles.push(pivot);
      const r = (z > 0 ? 0.37 : 0.407) + (id === 3 ? 0.055 : 0),
        w = z > 0 ? 0.35 : 0.5;
      pivot.position.y = r;
      spin.userData.radius = r;
      const b = batch(mat, low),
        n = low ? 16 : 36;
      // Rounded slick, including shoulder transition and printed sidewall.
      const contour = [
        [-0.5, 0.57],
        [-0.508, 0.8],
        [-0.475, 0.93],
        [-0.39, 0.988],
        [0, 1],
        [0.39, 0.988],
        [0.475, 0.93],
        [0.508, 0.8],
        [0.5, 0.57],
      ];
      b.patch(tyre, n, 8, (u, v, j) => [
        contour[j][0] * w,
        r * contour[j][1] * Math.cos(u * TAU),
        r * contour[j][1] * Math.sin(u * TAU),
      ]);
      b.patch(
        white,
        n,
        2,
        (u, v) => [
          side * w * 0.514,
          r * (0.66 + 0.21 * v) * Math.cos(side * u * TAU),
          -r * (0.66 + 0.21 * v) * Math.sin(side * u * TAU),
        ],
        [1, 589, 1022, 133],
      );
      b.drum(alloy, [0, 0, 0], r * 0.605, w * 0.96);
      b.drum(black, [side * w * 0.487, 0, 0], r * 0.533, w * 0.05);
      b.add(
        new T.TorusGeometry(r * 0.56, 0.019, low ? 4 : 8, n),
        rim,
        [side * w * 0.512, 0, 0],
        [0, PI / 2, 0],
      );
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6,
          Y = Math.cos(a),
          Z = Math.sin(a);
        b.box(
          rim,
          [side * w * 0.518, r * 0.302 * Y, r * 0.302 * Z],
          0.044,
          r * 0.52,
          0.042,
          0,
          [a, 0, 0],
        );
        if (!low)
          b.drum(
            steel,
            [side * (w * 0.52 + 0.035), r * 0.195 * Y, r * 0.195 * Z],
            0.013,
            0.018,
            undefined,
            6,
          );
      }
      b.drum(rim, [side * w * 0.53, 0, 0], r * 0.248, 0.06);
      b.drum(
        steel,
        [side * (w * 0.53 + 0.036), 0, 0],
        0.045,
        0.04,
        undefined,
        6,
      );
      if (id === 3)
        for (let k = 0; k < 18; k++)
          b.box(
            tyre,
            [0, r * Math.cos((k * TAU) / 18), r * Math.sin((k * TAU) / 18)],
            w * 0.88,
            0.034,
            0.064,
            0,
            [(k * TAU) / 18, 0.21, 0],
          );
      b.finish(spin);
    }
  }
  box(carbon, [0, 0.285, 1.53 * L], 2.65 * W, 0.13, 0.51, 0.06);
  box(paint, [0, 0.51, 1.54 * L], 2.61 * W, 0.4, 0.49, 0.15);
  box(ivory, [0, 0.405, 1.54 * L + 0.246], 2.28, 0.054, 0.009);
  for (let s of [-1, 1]) {
    box(carbon, [s * 1.17 * W, 0.44, 1.37 * L], 0.29, 0.34, 0.57, 0.09, [
      0,
      s * 0.26,
      0,
    ]);
    decal([s * 0.79, 0.553, 1.54 * L + 0.247], 0.55, 0.125, brand);
    for (let i = 0; i < 2; i++)
      box(
        i ? carbon : ivory,
        [s * (0.68 + 0.12 * i), 0.714, 1.54 * L],
        0.098,
        0.009,
        0.29,
        0,
        [0, s * 0.53, 0],
      );
  }
  decal([0, 0.567, 1.54 * L + 0.249], 0.83, 0.21, logo);
  box(paint, [0, 0.897, 1.121], 0.64, 0.225, 1.021, 0.095, [0.55, 0, 0]);
  box(carbon, [0, 0.99, 1.19], 0.376, 0.019, 0.95, 0.008, [0.55, 0, 0]);
  decal([0, 1.055, 1.14], 0.45, 0.42, tag, [-1.02, 0, 0]);
  decal([0, 0.896, 1.4], 0.343, 0.078, brand, [-1.02, 0, 0]);
  // Rear frame, number board, brake disc, radiator and two-stroke engine.
  box(carbon, [0, 0.454, -1.535], 1.23, 0.29, 0.164, 0.066);
  box(paint, [0, 0.56, -1.592], 0.685, 0.484, 0.11, 0.055);
  decal([0, 0.571, -1.65], 0.495, 0.354, tag, [0, PI, 0]);
  drum(steel, [-0.5, 0.425, -L], 0.217, 0.035);
  box(red, [-0.51, 0.552, -L], 0.115, 0.17, 0.19, 0.025);
  box(
    alloy,
    [-0.693, 0.883, -0.567],
    0.394,
    0.737,
    0.15,
    0.041,
    [-0.19, 0, -0.111],
  );
  for (let j = 0; j < (low ? 7 : 18); j++)
    box(
      j % 5 ? carbon : steel,
      [
        -0.695,
        0.574 + (j * 0.624) / (low ? 6 : 17),
        -0.59 - (j * 0.112) / (low ? 6 : 17),
      ],
      0.345,
      0.019,
      0.073,
    );
  tube(black, 0.035, [
    [-0.66, 1.22, -0.57],
    [-0.59, 1.29, -0.71],
    [-0.38, 0.873, -0.947],
    [0.431, 0.757, -0.937],
  ]);
  box(alloy, [0.602, 0.75, -0.716], 0.38, 0.433, 0.43, 0.052);
  for (let i = 0; i < 7; i++)
    box(steel, [0.599, 0.701 + i * 0.044, -0.738], 0.426, 0.019, 0.44);
  box(paint, [0.591, 1.016, -0.728], 0.357, 0.067, 0.41, 0.031);
  drum(steel, [0.567, 1.099, -0.74], 0.037, 0.122, [0, 0, 0]);
  tube(black, 0.028, [
    [0.567, 1.116, -0.74],
    [0.612, 1.198, -0.74],
    [0.823, 1.03, -0.52],
    [0.802, 0.79, -0.415],
  ]);
  tube(bronze, 0.065, [
    [0.61, 0.704, -0.774],
    [0.59, 0.713, -1.077],
    [0.223, 0.906, -1.257],
    [-0.14, 0.913, -1.268],
  ]);
  drum(alloy, [-0.32, 0.854, -1.24], 0.147, 0.99);
  for (let x of [-0.795, -0.679, 0.041, 0.151])
    drum(steel, [x, 0.854, -1.24], 0.151, 0.035);
  drum(steel, [-0.638, 0.89, -1.461], 0.089, 0.332, [PI / 2, 0, 0]);
  drum(black, [-0.638, 0.89, -1.632], 0.064, 0.02, [PI / 2, 0, 0]);
  if ([1, 2, 4, 6, 7].includes(id)) {
    for (let s of [-1, 1]) {
      tube(carbon, 0.035, [
        [s * 0.5, 0.485, -1.286],
        [s * 0.57, 1.14, -1.389],
      ]);
      box(paint, [s * 1.005, 1.16, -1.36], 0.048, 0.245, 0.47, 0.023);
    }
    box(
      id === 7 ? bronze : carbon,
      [0, 1.135, -1.36],
      2.05,
      0.112,
      0.399,
      0.046,
      [-0.14, 0, 0],
    );
    decal([0, 1.16, -1.567], 0.555, 0.088, brand, [0, PI, 0]);
  }
  // Bucket seat, rib protector, sleeves and gloves.
  ball(carbon, [0, 0.762, -0.505], 0.494, 0.53, 0.285, [-0.34, 0, 0]);
  const torso = batch(mat, low);
  torso.ball(suit, [0, 1.081, -0.271], 0.411, 0.49, 0.305, [-0.19, 0, 0]);
  torso.drum(black, [0, 1.481, -0.315], 0.221, 0.275, [0, 0, 0]);
  for (let s of [-1, 1]) {
    tube(
      suit,
      0.142,
      [
        [s * 0.17, 0.65, -0.255],
        [s * 0.29, 0.83, 0.369],
        [s * 0.31, 0.555, 1.115],
      ],
      12,
    );
    ball(black, [s * 0.307, 0.586, 1.125], 0.13, 0.14, 0.245, [-0.57, 0, 0]);
    ball(tint, [s * 0.322, 1.325, -0.232], 0.166, 0.164, 0.17);
    tube(
      suit,
      0.115,
      [
        [s * 0.44, 1.081, 0.146],
        [s * 0.315, 1.188, 0.427],
      ],
      12,
    );
    tube(
      tint,
      0.137,
      [
        [s * 0.344, 1.31, -0.224],
        [s * 0.469, 1.085, 0.024],
        [s * 0.416, 1.096, 0.222],
      ],
      12,
    );
    tube(ivory, 0.116, [
      [s * 0.394, 1.113, 0.264],
      [s * 0.374, 1.136, 0.308],
    ]);
    tube(tint, 0.043, [
      [s * 0.165, 1.41, -0.49],
      [s * 0.29, 1.37, -0.435],
      [s * 0.319, 1.199, -0.471],
    ]);
  }
  decal([0, 1.333, -0.568], 0.366, 0.102, brand, [0, PI, 0]);
  tube(steel, 0.047, [
    [0, 0.337, 0.819],
    [0, 1.18, 0.428],
  ]);
  finish(body);
  const chest = torso.finish(body);
  const st = batch(mat, low);
  steering.position.set(0, 1.184, 0.421);
  steering.rotation.order = "XYZ";
  steering.rotation.x = 0.59;
  st.add(new T.TorusGeometry(0.327, 0.041, 9, 36), black);
  st.box(carbon, [0, 0, 0], 0.624, 0.078, 0.047, 0.021);
  st.box(carbon, [0, -0.162, 0], 0.087, 0.317, 0.045, 0.02);
  st.box(black, [0, 0.1, 0], 0.304, 0.177, 0.081, 0.034);
  let readout = null;
  if (!low) {
    let c = document.createElement("canvas");
    c.width = 256;
    c.height = 100;
    let g = c.getContext("2d"),
      texture = new T.CanvasTexture(c),
      previous = -1;
    texture.colorSpace = T.SRGBColorSpace;
    const screen = new T.Mesh(
      new T.PlaneGeometry(0.276, 0.133),
      new T.MeshBasicMaterial({ map: texture, toneMapped: false }),
    );
    screen.position.set(0, 0.1, -0.043);
    screen.rotation.y = Math.PI;
    steering.add(screen);
    readout = (v) => {
      let speed = Math.round(v * 3.6);
      if (speed === previous) return;
      previous = speed;
      g.fillStyle = "#061116";
      g.fillRect(0, 0, 256, 100);
      for (let i = 0; i < 16; i++) {
        g.fillStyle =
          speed < 9 * i
            ? "#173038"
            : i < 9
              ? "#19ff95"
              : i < 13
                ? "#ffdc19"
                : "#f83519";
        g.fillRect(9 + 15 * i, 4, 11, 13);
      }
      g.fillStyle = "white";
      g.font = "bold 77px monospace";
      g.textAlign = "right";
      g.fillText(speed, 162, 85);
      g.fillStyle = "#a5d7ee";
      g.font = "bold 24px Arial";
      g.fillText("km/h", 237, 79);
      texture.needsUpdate = true;
    };
    readout(0);
  }
  st.box(paint, [0, 0.326, 0], 0.049, 0.09, 0.09, 0.012);
  for (let s of [-1, 1]) {
    st.ball(black, [s * 0.319, 0, 0], 0.095, 0.133, 0.095);
    st.ball(ivory, [s * 0.319, 0.015, -0.029], 0.085, 0.099, 0.085);
    st.ball(tint, [s * 0.311, 0.025, -0.054], 0.075, 0.073, 0.073);
    st.drum(s > 0 ? red : bronze, [s * 0.195, 0, 0], 0.026, 0.061, [
      PI / 2,
      0,
      0,
    ]);
  }
  st.finish(steering);
  // A full-face shell with a wraparound mirror visor, chin bar and air vents.
  const h = batch(mat, low),
    n = low ? 18 : 40;
  head.position.set(0, 1.735, -0.282);
  h.ball(black, [0, -0.229, 0], 0.337, 0.121, 0.381);
  h.ball(paint, [0, 0.02, 0], 0.373, 0.408, 0.411);
  h.ball(paint, [0, -0.18, 0.115], 0.364, 0.16, 0.369);
  const visor = (a, v, dr) => [
    Math.sin(a) * (0.379 + dr) * (0.996 - 0.069 * v * v),
    0.03 + 0.132 * v + 0.037 * (1 - Math.cos(a)),
    Math.cos(a) * (0.439 + dr) * (0.993 - 0.032 * v * v) + 0.031,
  ];
  h.patch(carbon, n, 6, (u, v) => visor((u - 0.5) * 3.25, v * 2.15 - 1.11, 0));
  h.patch([driver % 2 ? "#b36d2e" : "#254468", 0.082, 0.83], n, 6, (u, v) =>
    visor((u - 0.5) * 3.14, v * 1.84 - 0.953, 0.009),
  );
  h.patch(
    white,
    n,
    2,
    (u, v) => visor((u - 0.5) * 1.5, 0.77 + v * 0.42, 0.015),
    brand,
  );
  for (let s of [-1, 1]) {
    h.drum(carbon, [s * 0.37, 0.058, 0.022], 0.074, 0.042);
    h.drum(steel, [s * 0.397, 0.058, 0.022], 0.046, 0.012);
    h.drum(black, [s * 0.405, 0.058, 0.022], 0.021, 0.013, undefined, 6);
    h.ball(carbon, [s * 0.136, 0.391, 0.072], 0.045, 0.026, 0.082);
    for (let i = 0; i < 3; i++)
      h.ball(
        black,
        [s * (0.043 + i * 0.044), -0.187, 0.481 - i * 0.011],
        0.011,
        0.038,
        0.009,
        [0, 0, -s * 0.36],
      );
  }
  for (let [lo, hi, f] of [
    [-0.67, -0.51, carbon],
    [-0.51, -0.445, ivory],
    [-0.32, -0.17, ivory],
    [0.16, 0.33, carbon],
    [0.33, 0.41, ivory],
  ])
    h.patch(f, n, 2, (u, v) => {
      let a = 1.38 + u * (TAU - 2.76),
        z = Math.cos(a),
        y = lo + (hi - lo) * v + 0.12 * Math.sin(a * 4 + driver) - 0.16 * z,
        t = Math.sqrt(1 - y * y);
      return [0.382 * Math.sin(a) * t, 0.02 + 0.41 * y, 0.423 * z * t];
    });
  h.patch(
    white,
    12,
    2,
    (u, v) => {
      let a = PI + (u - 0.5) * 1.11,
        y = -0.1 + 0.235 * v,
        t = Math.sqrt(1 - y * y);
      return [0.39 * Math.sin(a) * t, 0.02 + 0.41 * y, 0.434 * Math.cos(a) * t];
    },
    team,
  );
  h.finish(head);
  const lamp = new T.MeshStandardMaterial({
    color: "#850e08",
    emissive: "#ff1e04",
    emissiveIntensity: 1.2,
  });
  const light = new T.Mesh(new T.BoxGeometry(0.31, 0.04, 0.031), lamp);
  light.position.set(0, 0.762, -1.65);
  body.add(light);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(4.4 * W, 4.92 * L),
    new T.MeshBasicMaterial({
      map: contactMap,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  shadow.rotation.x = -PI / 2;
  shadow.position.y = 0.044;
  root.add(shadow);
  return {
    root,
    body,
    head,
    chest,
    readout,
    wheel,
    knuckles,
    steering,
    lamp,
    shadow,
  };
}
