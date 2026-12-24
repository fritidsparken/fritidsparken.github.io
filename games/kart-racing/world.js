const T = THREE,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  TAU = Math.PI * 2;
export const shapes = {
  ball: new T.SphereGeometry(1, 20, 14),
  box: new T.BoxGeometry(1, 1, 1),
  pole: new T.CylinderGeometry(0.78, 1, 1, 14),
  cone: new T.ConeGeometry(1, 1, 14),
  ring: new T.TorusGeometry(1, 0.13, 9, 32),
  rock: new T.IcosahedronGeometry(1, 1),
};
// A palm frond is one reusable mesh with a curved spine and paired tapered leaflets.
function frondGeometry() {
  let pos = [],
    colors = [];
  function tri(a, b, c, k) {
    pos.push(...a, ...b, ...c);
    for (let j = 0; j < 3; j++)
      colors.push(0.63 + k * 0.3, 0.82 + k * 0.15, 0.6 + k * 0.27);
  }
  function spine(t) {
    return Math.sin(t * Math.PI) * 1.46 - t * t * 2.35;
  }
  for (let i = 0; i < 22; i++) {
    let t = i / 22,
      n = (i + 1) / 22,
      w = 0.046 * (1 - t),
      z = t * 5.2,
      y = spine(t);
    tri([-w, y, z], [w, y, z], [w, spine(n), 5.2 * n], 0.33);
    tri([-w, y, z], [w, spine(n), 5.2 * n], [-w, spine(n), 5.2 * n], 0.34);
    for (let s of [-1, 1]) {
      const l =
        (0.11 + Math.sin(Math.PI * t) ** 0.68) *
        (0.78 + 0.14 * Math.sin(i * 61 + s));
      const tip = [
        s * l,
        y - l * (0.31 + 0.25 * Math.cos(i * 3 + s)) - t * 0.45,
        z + 0.71 - t * 0.43,
      ];
      const m = [s * l * 0.58, y - l * 0.135 - t * 0.22, z + 0.45 - t * 0.18];
      tri([0, y, z], m, [0, spine(n), 5.2 * n], 0.24 + (i % 5) * 0.13);
      tri([0, y, z], tip, m, (i % 3) * 0.19);
      tri(m, tip, [0, spine(n), n * 5.2], 0.54 + (i % 3) * 0.13);
    }
  }
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
shapes.frond = frondGeometry();
shapes.land = new T.SphereGeometry(1, 10, 7);
export function surface(color, rough = 0.6, metal = 0.08, glow = 0) {
  return new T.MeshStandardMaterial({
    color,
    roughness: rough,
    metalness: metal,
    emissive: color,
    emissiveIntensity: glow,
  });
}
function canvasTexture(size, draw) {
  let c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
export function label(text, bg = "#192239", fg = "white") {
  let tex = canvasTexture(512, (g, s) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, s, s);
    if (text === "?") {
      const paint = g.createLinearGradient(0, 0, s * 0.23, s);
      paint.addColorStop(0, "#55f9ff");
      paint.addColorStop(0.28, "#008bc9");
      paint.addColorStop(1, "#0d2e68");
      g.fillStyle = paint;
      g.fillRect(0, 0, s, s);
      g.strokeStyle = "#03213e";
      g.lineWidth = 28;
      g.strokeRect(0, 0, s, s);
      g.strokeStyle = "#9dfbff";
      g.lineWidth = 12;
      g.strokeRect(24, 24, s - 48, s - 48);
      for (let x of [51, s - 51])
        for (let y of [51, s - 51]) {
          g.beginPath();
          g.arc(x, y, 10, 0, TAU);
          g.fillStyle = "#baeaff";
          g.fill();
        }
      g.shadowColor = "#002349";
      g.shadowBlur = 15;
      g.shadowOffsetY = 12;
    }
    g.fillStyle = fg;
    g.font = "italic 1000 378px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, s / 2, s / 2, 480);
  });
  if (text === "?")
    return new T.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: "#ffffff",
      emissiveIntensity: 0.55,
      roughness: 0.2,
      metalness: 0.36,
    });
  return new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide });
}
// Longitudinal track variation is separate from the metre-scale road aggregate.
function asphalt(track, quality) {
  const tex = canvasTexture(quality > 0 ? 1024 : 512, (g, s) => {
    const tone = [
      "#494b50",
      "#565960",
      "#343747",
      "#42433e",
      "#584f4c",
      "#663f44",
      "#433a3a",
      "#90a6bc",
      "#4a5254",
      "#79543d",
      "#474a54",
      "#92919b",
    ][track.id];
    g.fillStyle = tone;
    g.fillRect(0, 0, s, s);
    let seed = 812;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    g.scale(s / 1024, s / 1024);
    for (let i = 0; i < 3400; i++) {
      let x = random() * 1024,
        y = random() * 1024,
        w = random() * 3,
        h = random() * 256;
      g.fillStyle =
        random() > 0.6 ? "rgba(246,236,215,.018)" : "rgba(8,9,13,.057)";
      g.fillRect(x, y, w, h);
      g.fillRect(x, y - 1024, w, h);
    }
    for (let x of [37, 209, 335, 463, 582, 717, 819, 987]) {
      let grad = g.createLinearGradient(x - 73, 0, x + 73, 0);
      grad.addColorStop(0, "transparent");
      grad.addColorStop(0.5, "rgba(9,8,7,.27)");
      grad.addColorStop(1, "transparent");
      g.fillStyle = grad;
      g.fillRect(x - 73, 0, 146, 1024);
    }
    // Weathered rubber deposits, following the racing line.
    for (let i = 0; i < 18; i++) {
      let x = random() * 720 + 60,
        y = random() * 900,
        h = 120 + random() * 700,
        bend = (random() - 0.5) * 245;
      g.strokeStyle = "rgba(12,10,9," + (0.065 + random() * 0.2) + ")";
      for (let offset of [0, 132])
        for (let dy of [-1024, 0]) {
          g.beginPath();
          g.moveTo(x + offset, y + dy);
          g.quadraticCurveTo(
            x + offset + bend * 0.8,
            y + dy + h * 0.4,
            x + offset + bend,
            y + dy + h,
          );
          g.lineWidth = 7 + random() * 8;
          g.stroke();
        }
    }
    if (track.id === 9) {
      g.fillStyle = "#261d16";
      for (let i = 0; i < 72; i++) g.fillRect(0, (i * 1024) / 72, 1024, 1.3);
    }
  });
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.y = 0.192;
  tex.anisotropy = 8;
  return tex;
}
function ribbon(scene, frames, left, right, height, material, colorAt, skip) {
  const positions = [],
    uv = [],
    indices = [],
    colors = [];
  frames.forEach(({ pos, up, right: r }, i) => {
    for (const l of [left, right]) {
      let p = pos.clone().addScaledVector(r, l).addScaledVector(up, height);
      positions.push(...p.toArray());
      uv.push(l === left ? 0 : 1, i / 5);
      if (colorAt) colors.push(...colorAt(i, l).toArray());
    }
    if (i && !(skip && skip(i))) {
      let k = i * 2;
      indices.push(k - 2, k, k - 1, k, k + 1, k - 1);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  if (colorAt) {
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    material.vertexColors = true;
  }
  g.setIndex(indices);
  g.computeVertexNormals();
  let mesh = new T.Mesh(g, material);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}
// World-space projection keeps grain consistent across cliffs, shoulders and steep faces.
function terrainMaterial(color, texture, scale = 0.16) {
  let m = surface(color, 0.83, 0.03);
  m.onBeforeCompile = (shader) => {
    shader.uniforms.detailMap = { value: texture };
    shader.uniforms.detailScale = { value: scale };
    shader.vertexShader =
      "varying vec3 detailPosition;varying vec3 detailNormal;\n" +
      shader.vertexShader.replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
 vec4 detailLocal=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 detailLocal=instanceMatrix*detailLocal;
 detailNormal=normalize(mat3(instanceMatrix)*objectNormal);
 #else
 detailNormal=normalize(objectNormal);
 #endif
 detailPosition=(modelMatrix*detailLocal).xyz;`,
      );
    shader.fragmentShader =
      "uniform sampler2D detailMap;uniform float detailScale;varying vec3 detailPosition;varying vec3 detailNormal;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 vec3 wt=pow(abs(normalize(detailNormal)),vec3(4.));wt/=max(dot(wt,vec3(1.)),.001);vec3 p=detailPosition*detailScale;
 vec3 grain=texture2D(detailMap,p.yz).rgb*wt.x+texture2D(detailMap,p.xz).rgb*wt.y+texture2D(detailMap,p.xy).rgb*wt.z;
 vec3 macro=texture2D(detailMap,(p.xz+p.y*.45)*.209).rgb;
 diffuseColor.rgb*=clamp(grain*1.76-.06,.1,1.22)*clamp(macro*1.7+.05,.36,1.2);`,
      );
  };
  return m;
}
export function world(track, path, quality) {
  const loader = new T.TextureLoader(),
    detail = {};
  for (let key of ["sand", "grass", "stone", "road"]) {
    const t = loader.load("materials/" + key + ".webp");
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    detail[key] = t;
  }
  const scene = new T.Scene(),
    id = track.id,
    night = [2, 6, 10].includes(id),
    snow = [1, 7].includes(id),
    floating = [8, 11].includes(id);
  const zenith = [
    "#115996",
    "#174d85",
    "#101633",
    "#266585",
    "#4579a2",
    "#966897",
    "#290f21",
    "#344b81",
    "#3680b3",
    "#3c88a5",
    "#020311",
    "#53378c",
  ][id];
  const horizon = [
    "#ffe3bd",
    "#e4effa",
    "#b05084",
    "#ffe6ab",
    "#ffcea0",
    "#ffddb5",
    "#ff6432",
    "#f6cfc9",
    "#ffedd3",
    "#ffe3aa",
    "#243152",
    "#ffbc9b",
  ][id];
  const mist = new T.Color(horizon).lerp(
    new T.Color(zenith),
    night ? 0.58 : 0.39,
  );
  scene.background = mist;
  scene.fog = new T.FogExp2(mist, night ? 0.0058 : 0.00465);
  const noise = canvasTexture(256, (g, s) => {
    let a = g.createImageData(s, s),
      seed = 147;
    for (let i = 0; i < a.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      a.data.set(
        [seed >>> 24, (seed >>> 16) & 255, (seed >>> 8) & 255, 255],
        i,
      );
    }
    g.putImageData(a, 0, 0);
  });
  noise.colorSpace = T.NoColorSpace;
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  detail.weather = noise;
  const sky = new T.Mesh(
    new T.SphereGeometry(760, 48, 30),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new T.Color(zenith) },
        horizon: { value: new T.Color(horizon) },
        dark: { value: +night },
        seed: { value: id * 0.17 },
        cloud: { value: noise },
      },
      vertexShader:
        "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 dir;uniform vec3 topColor,horizon;uniform float dark,seed;uniform sampler2D cloud;
    float fbm(vec2 p){
      vec4 f=texture2D(cloud,p*.00390625);
      mat2 m=mat2(1.71,1.17,-1.17,1.71);
      float a=f.r*.451;
      for(int i=0;i<5;i++){p=m*p;a+=texture2D(cloud,p*.00390625).r*.24*exp2(-float(i));}
      return a;
    }
    void main(){
      vec3 d=normalize(dir);vec3 sun=normalize(vec3(-46.,34.,29.));
      float h=max(d.y,0.),s=max(dot(d,sun),0.);
      vec3 c=mix(topColor,horizon,exp(-h*8.15));c+=vec3(.18,.22,.24)*exp(-h*3.1)*(1.-dark);
      vec2 p=d.xz*2.68/(h+.082)+seed*52.;
      float n=fbm(p+texture2D(cloud,p*.004).rg*.38);
      float coverage=smoothstep(.472,.615,n)*smoothstep(.0,.13,h);
      float side=fbm(p-sun.xz*.19);
      vec3 clouds=mix(vec3(.48,.57,.66),vec3(1.,.945,.862),clamp(.65+(n-side)*3.9-(n-.57)*2.8,0.,1.));
      c=mix(c,clouds*mix(vec3(1.),horizon*.33,dark),coverage);
      c+=vec3(1.,.725,.36)*(pow(s,9.)*.33+pow(s,92.)*.67+pow(s,680.)*1.55+smoothstep(.99964,.99994,s)*4.)*(1.-dark);
      c+=vec3(1.,.98,.93)*step(.994,texture2D(cloud,floor(d.xy*900.)/256.+.001953).r)*dark*h;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  sky.renderOrder = 99;
  sky.frustumCulled = false;
  scene.add(
    sky,
    new T.HemisphereLight(
      night ? 0xadbfff : 0xcedfff,
      night ? 0x814579 : 0xad9180,
      night ? 1.49 : 1.05,
    ),
  );
  let sun = new T.DirectionalLight(
    night ? 0x9ccaff : 0xffdfb1,
    night ? 1.63 : 3.2,
  );
  scene.add(sun, sun.target);
  if (night) {
    let fill = new T.DirectionalLight(id === 2 ? "#ff51bb" : "#ff922f", 1.31);
    fill.position.set(44, 11, -24);
    scene.add(fill);
  }
  sun.castShadow = quality > 0;
  sun.shadow.mapSize.setScalar([512, 1024, 1536, 2048][quality]);
  Object.assign(sun.shadow.camera, {
    left: -29,
    right: 29,
    top: 29,
    bottom: -29,
    near: 1,
    far: 160,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00018;
  sun.shadow.normalBias = 0.019;
  const rows = Math.ceil(path.length / 1.35),
    frames = Array.from({ length: rows + 1 }, (_, i) =>
      path.at((i / rows) * path.length),
    );
  const gap = (i) => {
    let d = (i / rows - track.jump) * path.length;
    return d > 1.5 && d < 6.2;
  };
  const tex = asphalt(track, quality),
    road = surface("#ffffff", id === 2 ? 0.24 : 0.79, id === 2 ? 0.36 : 0.05);
  road.map = tex;
  road.onBeforeCompile = (shader) => {
    shader.uniforms.aggregate = { value: detail.road };
    shader.uniforms.wet = {
      value: id === 2 ? 0.86 : id === 7 ? 0.64 : id === 3 ? 0.36 : 0.105,
    };
    shader.fragmentShader =
      "uniform sampler2D aggregate; uniform float wet;\n" +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
      vec2 paving=vMapUv*vec2(4.4,13.8);
      float sand=texture2D(aggregate,paving).g;
      float patches=texture2D(aggregate,vMapUv*vec2(1.26,4.27)).g;
      float damp=smoothstep(.17,.58,patches)*wet;
      diffuseColor.rgb*=clamp(.04+sand*2.76,.17,1.86)*(patches+.7)*(1.-damp*.38);
      if(wet>.8){
        float light=pow(abs(vMapUv.x*2.-1.),3.)*(.25+.75*pow(abs(sin(vMapUv.y*5.1)),8.));
        diffuseColor.rgb+=light*mix(vec3(.016,.35,.63),vec3(.62,.018,.37),smoothstep(.2,.8,sin(vMapUv.y*3.1)))*(.23+.52*patches);
      }`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor=clamp(.586+.37*(sand-.34)-damp*.574,.095,.85);",
        );
  };
  road.normalMap = loader.load("materials/road-normal.webp");
  road.normalMap.wrapS = road.normalMap.wrapT = T.RepeatWrapping;
  road.normalMap.repeat.set(4.4, 2.65);
  road.normalMap.anisotropy = 4;
  road.normalScale = new T.Vector2(0.29, 0.29);
  road.envMapIntensity = id === 2 ? 1.52 : 0.58;
  road.side = T.DoubleSide;
  ribbon(
    scene,
    frames,
    -7.4,
    7.4,
    0,
    road,
    id === 11
      ? (i, l) =>
          new T.Color().setHSL(((i / rows) * 3 + l * 0.012) % 1, 0.62, 0.65)
      : null,
    gap,
  );
  const alt = Array.from({ length: 40 }, (_, i) =>
    path.route(path.start + ((path.end - path.start) * i) / 39, true),
  );
  ribbon(scene, alt, -3.2, 3.2, 0.024, road);
  const curb = surface("white", 0.64);
  curb.side = T.DoubleSide;
  curb.map = canvasTexture(256, (g, s) => {
    g.fillStyle = "#e6e2d7";
    g.fillRect(0, 0, s, s);
    g.fillStyle = id === 0 ? "#d82d1f" : track.accent;
    g.fillRect(0, 0, s, s / 2);
    for (let j = 0; j < 8000; j++) {
      g.fillStyle = j % 3 ? "#1e181437" : "#eee5d720";
      g.fillRect((j * 739) % 256, Math.sin(j) * 127 + 128, 2, 2);
    }
    g.fillStyle = "#161a2159";
    for (let j = 0; j < 8; j++) g.fillRect(0, j * 32, 256, 2);
  });
  curb.map.wrapT = T.RepeatWrapping;
  curb.map.anisotropy = 4;
  for (let side of [-1, 1]) {
    ribbon(scene, frames, side * 7.29, side * 8.19, 0.025, curb, null, gap);
    ribbon(
      scene,
      frames,
      side * 6.88,
      side * 7.04,
      0.032,
      Object.assign(surface("#f6edda"), { side: T.DoubleSide }),
      null,
      gap,
    );
  }
  let seed = id * 917 + 112;
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const batches = new Map(),
    dummy = new T.Object3D();
  function put(
    shape,
    color,
    x,
    y,
    z,
    w,
    h,
    d,
    rx = 0,
    ry = 0,
    rz = 0,
    lit = false,
  ) {
    let key = shape + "|" + lit;
    if (!batches.has(key)) batches.set(key, []);
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(rx, ry, rz);
    dummy.updateMatrix();
    batches.get(key).push([dummy.matrix.clone(), new T.Color(color)]);
  }
  function prop(shape, color, p, w, h, d, rx = 0, ry = 0, rz = 0, lit = false) {
    put(shape, color, p.x, p.y, p.z, w, h, d, rx, ry, rz, lit);
  }
  function palm(p, s) {
    for (let j = 0; j < 7; j++)
      put(
        "trunk",
        j % 2 ? "#715441" : "#7f674f",
        p.x + j * j * 0.028 * s,
        p.y + (j + 0.5) * 1.18 * s,
        p.z,
        (0.48 - j * 0.027) * s,
        1.23 * s,
        (0.48 - j * 0.027) * s,
        0,
        0,
        -j * 0.033,
      );
    for (let k = 0; k < 12; k++)
      put(
        "frond",
        ["#518234", "#2c571e", "#7c972d", "#365c23"][k % 4],
        p.x + 1.13 * s,
        p.y + 8.35 * s,
        p.z,
        s * 1.3,
        s * 1.3,
        s * 1.3,
        -0.8 + k * 0.093,
        k * 2.4,
      );
    for (let j = 0; j < 3; j++)
      put(
        "ball",
        "#936239",
        p.x + (1 + Math.sin(j * 2) * 0.35) * s,
        p.y + 7.95 * s,
        p.z + Math.cos(j * 2) * 0.35 * s,
        0.3 * s,
        0.39 * s,
        0.3 * s,
      );
  }
  if (!shapes.spruce) {
    const pts = [],
      col = [];
    for (let b = 0; b < 68; b++) {
      let a = b * 2.3999,
        t = b / 68,
        reach = (1 - t) * 2.65 + 0.19,
        y = t * 9 + 1.6;
      for (let [dist, offset, drop, k] of [
        [0, 0, 0.54, 0.45],
        [1, -0.28, -0.38, 0.85],
        [0.67, 0, 0.01, 1],
        [0, 0, 0.54, 0.47],
        [0.67, 0, 0.01, 0.77],
        [1, 0.28, -0.42, 1],
      ]) {
        pts.push(
          Math.sin(a + offset) * dist * reach,
          y + drop * reach,
          Math.cos(a + offset) * dist * reach,
        );
        col.push(k, k, k);
      }
    }
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    shapes.spruce = g;
  }
  function pine(p, s) {
    prop(
      "pole",
      "#59402c",
      V(p.x, p.y + 3 * s, p.z),
      0.22 * s,
      6 * s,
      0.22 * s,
    );
    prop("spruce", snow ? "#92acaa" : "#345429", p, s, s, s, 0, rnd() * 6);
    if (snow)
      prop(
        "spruce",
        "#eff8ff",
        V(p.x, p.y + 0.13 * s, p.z),
        0.916 * s,
        s,
        0.916 * s,
        0,
        0.44,
      );
  }
  function house(p, s) {
    const timber = "#573927",
      roof = snow ? "#f8faff" : "#ac4823";
    function beam(c, x, y, z, w, h, d, angle = 0, lit = false) {
      put(
        "box",
        c,
        p.x + x * s,
        p.y + y * s,
        p.z + z * s,
        w * s,
        h * s,
        d * s,
        0,
        0,
        angle,
        lit,
      );
    }
    beam("#744a32", 0, 2.45, 0, 6, 5.1, 5);
    for (let k = 0; k < 8; k++)
      beam(timber, 0, k * 0.46 + 1.56, 0, 6.042, 0.059, 5.04);
    for (let side of [-1, 1]) {
      beam(roof, side * 1.68, 5.96, 0, 4.23, 0.32, 6.28, -side * 0.52);
      beam(timber, side * 1.68, 5.76, 0, 4.3, 0.16, 6.38, -side * 0.52);
      for (let row = 0; row < 8; row++)
        beam(
          "#754c32",
          0,
          5 + row * 0.239,
          side * 2.445,
          6 - row * 0.74,
          0.25,
          0.125,
        );
      for (let j of [-1, 1]) {
        beam(timber, j * 1.63, 3.58, side * 2.56, 1.59, 1.69, 0.13);
        beam("#ffcc78", j * 1.63, 3.59, side * 2.661, 1.3, 1.42, 0.09, 0, true);
        beam(timber, j * 1.63, 3.59, side * 2.73, 0.11, 1.43, 0.07);
        beam(timber, j * 1.63, 3.59, side * 2.73, 1.45, 0.11, 0.07);
        beam("#ffdf9a", side * 3.03, 3.52, j * 1.24, 0.14, 1.47, 1.3, 0, true);
        beam(timber, side * 3.114, 3.52, j * 1.24, 0.04, 1.5, 0.11);
      }
    }
    beam("#3e302c", 1.17, 6.73, -1.23, 0.61, 2.45, 0.61);
  }
  function tower(p, s) {
    let ht = (8 + rnd() * 18) * s;
    put("tower", "#ffffff", p.x, p.y + ht / 2, p.z, 6 * s, ht, 6 * s);
    put("box", "#15192b", p.x, p.y + ht, p.z, 4.7 * s, 1.28 * s, 4.7 * s);
    if (ht > 25)
      put(
        "pole",
        "#275674",
        p.x,
        p.y + ht + 2.63 * s,
        p.z,
        0.103,
        5 * s,
        0.103,
      );
    for (let y = 2; y < ht; y += 8.5)
      put(
        "box",
        rnd() > 0.5 ? "#54dcff" : "#e477dc",
        p.x,
        p.y + y,
        p.z,
        6.08 * s,
        0.32,
        6.08 * s,
        0,
        0,
        0,
        true,
      );
  }
  function decor(p, s, k) {
    switch (id) {
      case 0:
      case 9:
        if (id === 9 && k % 3 === 0) house(p, s);
        else palm(p, s);
        break;
      case 1:
      case 7:
        if (k % 6 === 0) house(p, s);
        else pine(p, s);
        break;
      case 2:
        tower(p, s);
        break;
      case 3:
        if (k % 6 === 0) {
          for (let l = 0; l < 5; l++)
            put(
              "box",
              l % 2 ? "#99a076" : "#808467",
              p.x,
              p.y + l * 1.6 * s,
              p.z,
              (11 - l * 1.8) * s,
              2 * s,
              (11 - l * 1.8) * s,
            );
        } else {
          prop(
            "pole",
            "#725341",
            V(p.x, p.y + 3 * s, p.z),
            0.79 * s,
            10 * s,
            0.77 * s,
          );
          palm(p, s * 1.35);
          for (let l = 0; l < 4; l++)
            put(
              "bush",
              l % 2 ? "#63923e" : "#397240",
              p.x + Math.sin(l * 2) * 3 * s,
              p.y + (6 + l) * s,
              p.z + Math.cos(l * 2) * 3 * s,
              4 * s,
              3 * s,
              4 * s,
            );
        }
        break;
      case 4:
      case 6:
        for (let l = 0; l < 4; l++)
          put(
            "rock",
            id === 4
              ? ["#ae5c42", "#cc7952", "#db8a5d", "#e29b70"][l]
              : ["#533a39", "#4c3436", "#75463b", "#4e3639"][l],
            p.x,
            p.y + l * 2.3 * s,
            p.z,
            (5 - l * 0.65) * s,
            2.6 * s,
            (4 - l * 0.55) * s,
            0,
            k * 0.45,
          );
        break;
      case 5:
        prop(
          "pole",
          "#fff1d5",
          V(p.x, p.y + 2 * s, p.z),
          0.35 * s,
          11 * s,
          0.35 * s,
        );
        put(
          "ball",
          ["#f477a4", "#91dfe2", "#ffba72"][k % 3],
          p.x,
          p.y + 6 * s,
          p.z,
          3 * s,
          3 * s,
          0.8 * s,
          0,
          k,
        );
        for (let j = 0; j < 3; j++)
          put(
            "ring",
            "#fff4da",
            p.x + Math.sin(k) * 0.7 * s,
            p.y + 6 * s,
            p.z + Math.cos(k) * 0.7 * s,
            (j + 1) * 0.8 * s,
            (j + 1) * 0.8 * s,
            0.4 * s,
            0,
            k,
          );
        break;
      case 8:
        prop("rock", "#697085", p, 6 * s, 8 * s, 6 * s);
        put("ball", "#81ae63", p.x, p.y + 5 * s, p.z, 6 * s, 2 * s, 6 * s);
        pine(V(p.x, p.y + 7 * s, p.z), s);
        break;
      case 10:
        if (k % 4 === 0) {
          prop("ball", "#d2d8df", p, 5 * s, 4 * s, 5 * s);
          put(
            "pole",
            "#a2acb7",
            p.x,
            p.y + 6 * s,
            p.z,
            0.2 * s,
            8 * s,
            0.2 * s,
          );
          put(
            "ball",
            "#5deeff",
            p.x,
            p.y + 10 * s,
            p.z,
            0.5,
            0.5,
            0.5,
            0,
            0,
            0,
            true,
          );
        } else prop("rock", "#777a83", p, 3 * s, s, 2 * s, 0, k);
        break;
      case 11:
        put(
          "ring",
          ["#ff8eb2", "#ffda85", "#78e8ff"][k % 3],
          p.x,
          p.y + 3 * s,
          p.z,
          5 * s,
          5 * s,
          2 * s,
          0.2,
          k * 0.3,
          0,
          true,
        );
        break;
    }
  }
  // Terrain is built outwards from the road shoulders, leaving open water beneath bridge spans.
  for (let i = 0; i < rows; i += 3) {
    const u = i / rows,
      a = frames[i],
      s = a.pos;
    let bridge = (u > 0.163 && u < 0.31) || (u > 0.71 && u < 0.798) || floating;
    if (bridge && !floating && i % 9 === 0) {
      for (let side of [-1, 1]) {
        const p = local(a, side * 7.7, 0);
        const h = Math.max(9, p.y + 5);
        prop("pole", "#706b62", V(p.x, p.y - h / 2, p.z), 0.68, h, 0.68);
      }
    }
    if (i % 9 === 0 && !bridge) {
      const sign = i % 18 ? 1 : -1,
        p = s.clone().addScaledVector(a.right, sign * (17 + rnd() * 13));
      p.y -= 2.31;
      decor(p, 0.59 + rnd() * 0.86, i / 9);
      if ([1, 7].includes(id)) {
        for (let k = 0; k < 4; k++) {
          let b = s.clone().addScaledVector(a.right, sign * (10 + rnd() * 6));
          b.y -= 0.65;
          prop(
            "land",
            snow ? "#f5fcff" : k % 2 ? "#617e41" : "#4a783e",
            b,
            1 + rnd(),
            0.7 + rnd(),
            1 + rnd(),
            0,
            k,
          );
        }
      }
    }
  }
  // Profiled embankments meet the asphalt and descend into the sea. Breaks expose the piers.
  for (let side of [-1, 1]) {
    let pos = [],
      col = [],
      idx = [];
    for (let i = 0; i <= rows; i++) {
      let u = i / rows,
        f = frames[i],
        bridge = (u > 0.17 && u < 0.3) || (u > 0.72 && u < 0.79) || floating;
      for (let [j, dist] of [7.32, 10, 16, 25, 34, 44].entries()) {
        let wobble = Math.sin(u * 62 + side) * 0.8 + Math.sin(u * 108) * 0.5;
        let b = f.pos
          .clone()
          .addScaledVector(
            f.right,
            side * (dist + (j > 1 ? wobble * j * 0.5 : 0)),
          );
        b.y +=
          [-0.12, -0.34, -0.72, -1.4, -4.3, -12][j] +
          (j > 1 ? wobble * 0.35 : 0);
        if (bridge && j > 0) {
          b = f.pos.clone().addScaledVector(f.right, side * (7.45 + j * 0.13));
          b.addScaledVector(f.up, -0.26 - j * 0.14);
        }
        pos.push(...b.toArray());
        let color = new T.Color(
          j === 5
            ? track.stone
            : [0, 9].includes(id) && j === 2
              ? "#9ead66"
              : track.ground,
        );
        color.multiplyScalar(
          0.85 +
            0.09 * Math.sin(i * 0.19 + j) +
            0.06 * Math.sin(i * 0.43 + side),
        );
        col.push(...color.toArray());
        if (i && j) {
          let k = i * 6 + j;
          idx.push(k - 7, k - 1, k, k - 7, k, k - 6);
        }
      }
    }
    let geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    let m = terrainMaterial(
      "#ffffff",
      [0, 4, 9].includes(id)
        ? detail.sand
        : [3, 8].includes(id)
          ? detail.grass
          : detail.stone,
      0.23,
    );
    m.vertexColors = true;
    m.side = T.DoubleSide;
    let bank = new T.Mesh(geo, m);
    bank.receiveShadow = true;
    scene.add(bank);
  }
  // A continuous eroded skyline. The coast opens to sea, alpine peaks carry snow
  // above the timberline, and the desert rim breaks into stratified mesas.
  if (id === 2) {
    for (let k = 0; k < 68; k++) {
      let a = (k / 68) * TAU,
        r = 220 + rnd() * 110;
      tower(V(Math.cos(a) * r, -6, Math.sin(a) * r), 2 + rnd() * 2);
    }
  } else if (!floating) {
    let vertices = [],
      colors = [],
      indices = [],
      rings = 30,
      segments = 360;
    for (let row = 0; row <= rings; row++)
      for (let col = 0; col <= segments; col++) {
        const a = (TAU * col) / segments,
          t = row / rings,
          coast = [0, 9].includes(id),
          phase = id * 0.79;
        const ridge = Math.max(
          0,
          Math.sin(a * 3 + phase) * 0.35 +
            Math.sin(a * 7 + 0.8) * 0.22 +
            Math.sin(a * 13 + phase) * 0.09 +
            0.43,
        );
        const relief =
          (0.76 + 0.24 * Math.cos(a * 29 + phase + Math.sin(a * 11))) * ridge;
        const r = 202 + t * 191 + Math.sin(a * 5 + phase) * 14,
          sweep = Math.sin(t * Math.PI);
        const fold =
          Math.sin(a * 24 + t * 6 + Math.sin(a * 9)) * 0.56 +
          Math.sin(a * 57 - t * 11) * 0.22 +
          Math.sin(a * 97 + t * 15) * 0.12;
        let height =
          -9 +
          sweep * (coast ? 85 : snow ? 105 : id === 10 ? 25 : 76) * relief +
          sweep * fold * (snow ? 13 : 7);
        if (coast)
          height +=
            3 * sweep * Math.cos(a * 111 + t * 8) -
            Math.max(0, Math.sin(a * 2 + 1)) * 21;
        if (coast)
          height +=
            1.28 * Math.sin(a * 121 + t * 21) + 1.4 * Math.cos(a * 64 - t * 54);
        if (id === 4) height = Math.round(height / 6) * 6 + sweep * fold * 1.8;
        if (id === 5)
          height += sweep * (6 * Math.sin(a * 16) + 3 * Math.cos(a * 31));
        vertices.push(Math.cos(a) * r, height, Math.sin(a) * r);
        const color = new T.Color(coast ? "#324b3e" : track.stone);
        if (snow)
          color.lerp(
            new T.Color("#eef6ff"),
            Math.max(0, Math.min(1, (height - 23 + fold * 14) / 12)),
          );
        if ([0, 3, 9].includes(id))
          color.lerp(
            new T.Color("#304526"),
            Math.max(0, Math.min(1, (height - 1) * 0.11 + fold * 0.32)),
          );
        if (coast)
          color.lerp(
            new T.Color("#66713e"),
            Math.max(
              0,
              Math.min(
                1,
                0.41 +
                  0.28 * Math.sin(a * 156 + t * 19) +
                  0.22 * Math.cos(a * 87 - t * 52),
              ),
            ),
          );
        if (id === 4)
          color.lerp(
            new T.Color("#dd9970"),
            0.35 + 0.29 * Math.sin(height * 1.15),
          );
        if (id === 5)
          color.lerp(
            new T.Color("#ffcfce"),
            0.4 + 0.38 * Math.sin(height * 0.1),
          );
        color.multiplyScalar(0.92 + 0.11 * fold);
        colors.push(...color.toArray());
        if (row && col) {
          let i = row * (segments + 1) + col;
          indices.push(
            i - segments - 2,
            i - 1,
            i,
            i - segments - 2,
            i,
            i - segments - 1,
          );
        }
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    let material = terrainMaterial("#ffffff", detail.stone, 0.11);
    material.vertexColors = true;
    material.side = T.DoubleSide;
    scene.add(new T.Mesh(geo, material));
  }
  // Signature silhouettes remain recognisable across the circuit.
  if (id === 4) {
    let a = path.at(0.38 * path.length);
    for (let j = 0; j <= 17; j++) {
      let t = (j / 17) * Math.PI,
        b = a.pos.clone().addScaledVector(a.right, Math.cos(t) * 13);
      b.y += Math.sin(t) * 13;
      prop(
        "rock",
        j % 2 ? "#cc7953" : "#ab6046",
        b,
        3.4,
        3.1,
        3.8,
        0,
        j * 0.18,
      );
    }
  }
  if (id === 5) {
    let a = path.at(path.length * 0.26),
      p = a.pos.clone().addScaledVector(a.right, 37);
    for (let j = -1; j <= 1; j++) {
      let x = p.x + j * 8;
      put("pole", "#e89494", x, p.y + 5, p.z, 3.2, 11, 3.2);
      put("cone", "#fbd7a7", x, p.y + 14, p.z, 4.7, 9, 4.7);
      put("ball", "#de4774", x, p.y + 19, p.z, 0.9, 1.0, 0.9);
    }
    put("box", "#efb8a0", p.x, p.y + 4, p.z, 16, 8, 7);
  }
  if (id === 6) {
    let a = path.at(path.length * 0.55),
      p = a.pos.clone().addScaledVector(a.right, 67);
    for (let j = 0; j < 6; j++)
      put(
        "basalt",
        j % 2 ? "#633b39" : "#4d3333",
        p.x,
        p.y + j * 5 - 4,
        p.z,
        29 - j * 3.5,
        6,
        29 - j * 3.5,
      );
    put("ball", "#ff6812", p.x, p.y + 24, p.z, 11, 0.9, 11, 0, 0, 0, true);
    for (let j = 0; j < 14; j++)
      put(
        "ball",
        "#ff6e24",
        p.x + j * 1.25,
        p.y + 23 - j * 1.65,
        p.z + j * 0.65,
        1.5,
        2.5,
        1.1,
        0,
        0,
        0.42,
        true,
      );
  }
  if (id === 11) {
    for (let side of [-1, 1]) {
      const neon = new T.MeshBasicMaterial({
        color: side === 1 ? "#8bfffd" : "#ffa6ec",
        side: T.DoubleSide,
      });
      ribbon(scene, frames, side * 7.12, side * 7.31, 0.051, neon, null, gap);
    }
    for (let j = 0; j < 20; j++) {
      const a = path.at(((j + 0.5) / 20) * path.length);
      const q = local(a, (j % 2 ? 1 : -1) * 36, 1.3);
      prop(
        "ring",
        ["#ffd3b7", "#eaaaef", "#83eeff"][j % 3],
        q,
        6,
        6,
        2,
        0.4,
        j * 0.98,
        0,
        true,
      );
    }
  }
  if (floating) {
    for (let j = 0; j < 8; j++) {
      let a = path.at((j / 8) * path.length);
      if (id === 11 && (j < 2 || j === 6)) continue;
      let p = a.pos.clone();
      prop("rock", track.stone, V(p.x, p.y - 9, p.z), 13, 9, 14, 0, j);
      prop(
        "land",
        id === 8 ? "#789d67" : "#d6aed6",
        V(p.x, p.y - 2.1, p.z),
        13,
        2,
        14,
      );
      for (let k = 0; k < 4; k++)
        put(
          "land",
          "#f4eff9",
          p.x + Math.cos(k * 2) * 18,
          p.y - 24 - k,
          p.z + Math.sin(k * 2) * 18,
          12,
          4,
          11,
        );
    }
  }
  if (id === 2) {
    for (let j = 0; j < 6; j++) {
      let a = path.at(path.length * (0.1 + j * 0.14)),
        p = a.pos.clone().addScaledVector(a.right, j % 2 ? 18 : -18);
      let board = new T.Mesh(
        new T.BoxGeometry(10, 3.3, 0.4),
        label(
          ["NEON GP", "NOVA", "MIDNATT"][j % 3],
          "#22243d",
          j % 2 ? "#fa83cf" : "#63e6f2",
        ),
      );
      board.position.copy(p).y += 7;
      board.rotation.y = Math.atan2(a.f.x, a.f.z);
      scene.add(board);
      for (let h = 0; h < 3; h++)
        put(
          "box",
          j % 2 ? "#f452bf" : "#44dcea",
          p.x,
          p.y + 5.5 + h * 1.65,
          p.z,
          10.35,
          0.13,
          0.55,
          0,
          board.rotation.y,
          0,
          true,
        );
    }
  }
  if (id === 9) {
    let p = path.at(path.length * 0.22).pos;
    // A moored three-masted schooner outside the racing line.
    const a = path.at(path.length * 0.22),
      q = local(a, 53, 0),
      x = q.x,
      z = q.z;
    put("ball", "#593221", x, -0.74, z, 5, 3.8, 16);
    for (let j = -1; j <= 1; j++) {
      const mast = z + j * 8,
        ht = j === 0 ? 21 : 17;
      put("pole", "#462f20", x, ht / 2, mast, 0.19, ht, 0.19);
      for (let y of [5, 11]) {
        const w = y === 5 ? 7.2 : 5.7,
          h = y === 5 ? 6 : 4.7;
        let sail = new T.PlaneGeometry(w, h, 12, 10),
          pos = sail.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let t = pos.getY(i) / h + 0.5;
          pos.setZ(i, Math.sin(t * Math.PI) * 1.13 + 0.25);
          pos.setX(i, pos.getX(i) * (1.12 - 0.29 * t));
        }
        sail.computeVertexNormals();
        const cloth = surface("#fff1cc", 0.87);
        cloth.side = T.DoubleSide;
        const mesh = new T.Mesh(sail, cloth);
        mesh.position.set(x, y + h / 2, mast);
        mesh.rotation.y = 1.46;
        scene.add(mesh);
        put("box", "#593218", x, y + h, mast, 0.16, 0.17, w);
      }
      put("box", "#a42419", x, ht - 0.47, mast + 1, 0.06, 0.91, 2.1);
    }
  }
  if (id === 10) {
    let globe = canvasTexture(512, (g, n) => {
      g.fillStyle = "#477da5";
      g.fillRect(0, 0, n, n);
      for (let i = 0; i < 600; i++) {
        let x = rnd() * n,
          y = rnd() * n,
          land =
            Math.sin(x * 0.023 + Math.sin(y * 0.047) * 1.4) +
            Math.cos(y * 0.032 + x * 0.011);
        if (land > 0.4 || i % 3 === 0) {
          g.fillStyle =
            land > 0.4
              ? i % 3
                ? "#83a581"
                : "#acaf88"
              : "rgba(236,246,250,.65)";
          g.beginPath();
          g.ellipse(x, y, 5 + rnd() * 24, 2 + rnd() * 8, 0.16, 0, TAU);
          g.fill();
        }
      }
    });
    let earth = new T.Mesh(
      shapes.ball,
      new T.MeshBasicMaterial({ map: globe }),
    );
    earth.scale.setScalar(22);
    earth.position.set(-120, 91, -180);
    scene.add(earth);
  }
  for (let i = 0; i < 10; i++) {
    let a = path.at((0.39 + i * 0.007) * path.length),
      p = a.pos,
      yaw = Math.atan2(a.f.x, a.f.z);
    if ([1, 3, 4, 6, 7, 10, 2, 5].includes(id)) {
      for (let side of [-1, 1]) {
        let b = p.clone().addScaledVector(a.right, side * 9.3);
        prop("rock", track.stone, V(b.x, b.y + 2, b.z), 2.3, 5, 3, 0, yaw);
      }
      prop("rock", track.stone, V(p.x, p.y + 8, p.z), 11, 2.4, 3, 0, yaw);
    }
  }
  // Combine roadside wraps into a single draw for each printed design.
  function board(w, h, bg, ink, text, tall = false) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    if (tall) {
      g.translate(0, h);
      g.rotate(-Math.PI / 2);
      [w, h] = [h, w];
    }
    g.fillStyle = ink;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      const x = w * (0.015 + 0.025 * i);
      g.moveTo(x, 0);
      g.lineTo(x + w * 0.017, 0);
      g.lineTo(x - w * 0.025, h);
      g.lineTo(x - w * 0.042, h);
      g.fill();
    }
    for (let x = 0; x < 6; x++)
      for (let y = 0; y < 4; y++)
        if ((x + y) % 2 === 0)
          g.fillRect(
            w - h * 1.5 + (x * h) / 4,
            (y * h) / 4,
            h / 4 + 1,
            h / 4 + 1,
          );
    g.font = "italic 1000 " + h * 0.83 + "px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w * 0.456, h * 0.56, w * 0.546);
    g.fillRect(0, h * 0.957, w, h * 0.043);
    let tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    let mat = new T.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: "white",
      emissiveIntensity: night ? 0.86 : 0.12,
      roughness: 0.5,
      side: T.DoubleSide,
    });
    if (tall) mat.side = T.FrontSide;
    return { mat, parts: [] };
  }
  const ink = "#0b131f",
    snowWhite = "#f7f6ec",
    hot = id === 0 ? "#ec3619" : track.accent;
  let panels = [
    board(1024, 128, ink, snowWhite, "KART  RACING"),
    board(512, 96, hot, ink, "APEX"),
    board(512, 96, ink, snowWhite, "VELOCITÀ"),
    board(128, 512, ink, snowWhite, "RACING", true),
    board(128, 512, hot, ink, "APEX", true),
  ];
  let orient = new T.Matrix4(),
    rig = new T.Object3D();
  function local(f, x, y, z = 0) {
    return f.pos
      .clone()
      .addScaledVector(f.right, x)
      .addScaledVector(f.up, y)
      .addScaledVector(f.f, z);
  }
  function set(f, p, w, h, d, yaw = 0) {
    rig.position.copy(p);
    rig.scale.set(w, h, d);
    rig.quaternion.setFromRotationMatrix(orient.makeBasis(f.right, f.up, f.f));
    rig.rotateY(yaw);
    rig.updateMatrix();
    return rig.matrix.clone();
  }
  function block(f, color, x, y, z, w, h, d, lit = false) {
    const k = "box|" + lit;
    if (!batches.has(k)) batches.set(k, []);
    batches
      .get(k)
      .push([set(f, local(f, x, y, z), w, h, d), new T.Color(color)]);
  }
  function print(f, j, x, y, z, w, h, yaw) {
    panels[j].parts.push(set(f, local(f, x, y, z), w, h, 1, yaw));
  }
  const start = path.at(0),
    gate = path.at(id === 11 ? 8 : 15);
  for (let side of [-1, 1]) {
    for (let x of [8.52, 9.12]) {
      block(gate, ink, x * side, 3.8, 0, 0.24, 7.8, 0.82);
      block(gate, hot, x * side, 3.8, -0.424, 0.1, 7.7, 0.04, night);
    }
    block(gate, ink, 8.82 * side, 0.71, 0, 1.31, 1.84, 1.58);
    for (let j = 0; j < 4; j++)
      block(gate, hot, 8.82 * side, 0.35 * j + 0.24, -0.81, 1.3, 0.19, 0.04);
  }
  block(gate, ink, 0, 7.22, 0, 18.55, 2.1, 1.1);
  block(gate, hot, 0, 6.17, 0, 18.56, 0.089, 1.14, true);
  print(gate, 0, 0, 7.22, -0.56, 18.53, 2.07, Math.PI);
  print(gate, 0, 0, 7.22, 0.56, 18.53, 2.07, 0);
  block(gate, ink, 0, 5.75, -0.1, 4.92, 0.88, 0.55);
  const bulbs = [];
  {
    for (let j = 0; j < 5; j++) {
      const light = new T.Mesh(
        new T.CylinderGeometry(0.293, 0.293, 0.12, 20),
        new T.MeshBasicMaterial({ color: "#ed1c16", toneMapped: false }),
      );
      light.position.copy(local(gate, (j - 2) * 0.94, 5.75, -0.41));
      light.quaternion.setFromUnitVectors(V(0, 1, 0), gate.f);
      scene.add(light);
      bulbs.push(light);
    }
  }
  // Flat painted grid follows the tangent across the full width of the start.
  for (let x = 0; x < 22; x++)
    for (let z = 0; z < 2; z++)
      block(
        start,
        (x + z) % 2 ? "#222125" : "#e0dfd7",
        (x - 10.5) * 0.622,
        0.014,
        z * 0.621 - 0.26,
        0.623,
        0.008,
        0.623,
      );
  for (let j = 0; j < 5; j++)
    for (let side of [-1, 1]) {
      let f = path.at(-3.8 * j - 2.19);
      block(f, snowWhite, side * 2, 0.021, 0, 3.02, 0.009, 0.088);
      for (let k of [-1, 1])
        block(
          f,
          snowWhite,
          side * 2 + 1.49 * k,
          0.02,
          0.46,
          0.075,
          0.009,
          0.93,
        );
    }
  for (let i = 0; i < rows; i += 3) {
    const u = i / rows,
      f = frames[i],
      d = u * path.length;
    if (id === 11 && (d < 165 || (u > 0.62 && u < 0.83))) continue;
    let bridge = floating || (u > 0.17 && u < 0.3) || (u > 0.72 && u < 0.79);
    for (let side of [-1, 1]) {
      const skip =
        side === 1 &&
        ((d > path.start - 16 && d < path.start + 17) ||
          (d > path.end - 18 && d < path.end + 20));
      if (skip) continue;
      let a = local(f, side * 8.75, 0),
        b = local(path.at(((i + 3) / rows) * path.length), side * 8.75, 0);
      let along = b.clone().sub(a),
        len = along.length(),
        right = f.up.clone().cross(along).normalize();
      let mid = {
        pos: a.lerp(b, 0.5),
        right,
        up: along.clone().cross(right).normalize(),
        f: along.normalize(),
      };
      // Double Armco rails, alternating safety panels and clear gaps for shortcuts.
      const fenced =
        bridge || d < 61 || d > path.length - 38 || (i + 12 * side) % 54 < 24;
      if (fenced) {
        block(mid, "#44444a", 0, 0.23, 0, 0.18, 1.15, 0.15);
        for (let y of [0.23, 0.58])
          block(
            mid,
            night ? "#343141" : "#8c9193",
            0,
            y,
            0,
            0.177,
            0.242,
            len + 0.072,
          );
        block(
          mid,
          night ? track.accent : "#c4c6bf",
          0,
          0.735,
          0,
          0.201,
          0.06,
          len + 0.075,
          night,
        );
        if (i % 12 === 0)
          block(
            mid,
            night ? track.accent : "#eb5220",
            -side * 0.12,
            0.634,
            0,
            0.055,
            0.174,
            0.26,
            true,
          );
        if ((d < 42 || d > path.length - 31 || i % 54 < 9) && i % 6 === 0) {
          block(mid, ink, -side * 0.21, 0.48, 0, 0.24, 1.07, len + 0.027);
          print(
            mid,
            1 + (Math.abs(Math.floor(i / 6 + side)) % 2),
            -side * 0.34,
            0.48,
            0,
            len,
            1.05,
            (-side * Math.PI) / 2,
          );
        }
      }
      if ((d < 55 || d > path.length - 28) && i % 6 === 0) {
        block(mid, "#797775", side * 0.87, 2, 0, 0.079, 5.68, 0.079);
        for (let angle of [0, Math.PI])
          print(
            mid,
            3 + (Math.abs(i / 6) % 2),
            side * 1.38,
            3.13,
            -0.17,
            1.08,
            3.55,
            angle - side * 0.47,
          );
      }
      if ((night || d < 56) && i % 24 === 0) {
        block(mid, "#252a30", side * 2.15, 4.28, 0, 0.139, 10.06, 0.139);
        block(mid, ink, side * 2.15, 9.05, 0, 2.72, 0.84, 0.27);
        for (let k = 0; k < 6; k++)
          block(
            mid,
            night ? "#b9edff" : "#fff2c9",
            side * 2.15 + (k - 2.5) * 0.42,
            9.05,
            -0.15,
            0.35,
            0.66,
            0.047,
            true,
          );
      }
      if (
        !bridge &&
        [0, 3, 9].includes(id) &&
        Math.abs(u - 0.17) > 0.008 &&
        Math.abs(u - 0.72) > 0.008
      ) {
        // Tufts with varied ages and heights soften the boundary of the road.
        const s = 0.32 + rnd() * 0.81,
          x = side * (11.2 + rnd() * 5.38),
          p = local(f, x, -0.49 - 0.033 * (Math.abs(x) - 11));
        for (let k = 0; k < 3; k++) {
          let b = p.clone().addScaledVector(f.f, k * 0.71);
          prop(
            "bush",
            ["#263f1b", "#52662a", "#405324"][k],
            b,
            s * (1 + rnd()),
            s * (0.55 + rnd()),
            s * 1.68,
            0,
            rnd() * 6,
          );
        }
        if (i % 12 === 0)
          for (let k = 0; k < 4; k++)
            prop(
              "frond",
              k % 2 ? "#819542" : "#4a7727",
              p,
              0.23 * s,
              0.28 * s,
              0.44 * s,
              -0.6 + 0.1 * k,
              k * 2.4,
            );
      }
    }
  }
  for (let { mat, parts } of panels) {
    if (!parts.length) {
      mat.map.dispose();
      mat.dispose();
      continue;
    }
    const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1), mat, parts.length);
    parts.forEach((v, i) => m.setMatrixAt(i, v));
    m.receiveShadow = true;
    scene.add(m);
  }
  if (id === 2) shapes.tower = shapes.box;
  shapes.bush = shapes.rock;
  shapes.trunk = shapes.pole;
  shapes.basalt = shapes.pole;
  for (let [key, list] of batches) {
    let [shape, lit] = key.split("|");
    let m = ["rock", "land", "basalt"].includes(shape)
      ? terrainMaterial(
          "#ffffff",
          shape === "land" && !snow ? detail.grass : detail.stone,
          0.13,
        )
      : surface("#ffffff", 0.63, 0.09);
    if (lit === "true") {
      m = new T.MeshBasicMaterial({ color: "white" });
    }
    if (shape === "trunk") {
      m = terrainMaterial("#ffffff", detail.stone, 0.82);
    }
    if (shape === "bush") {
      m = terrainMaterial("#ffffff", detail.grass, 0.55);
      m.roughness = 0.93;
    }
    if (shape === "tower") {
      let windows = canvasTexture(512, (g, s) => {
        g.fillStyle = "#111428";
        g.fillRect(0, 0, s, s);
        for (let y = 0; y < 35; y++)
          for (let x = 0; x < 13; x++) {
            const tint = rnd();
            g.fillStyle =
              tint < 0.61
                ? "#1e2544"
                : tint < 0.77
                  ? "#3b4666"
                  : tint < 0.88
                    ? "#b69779"
                    : tint < 0.95
                      ? "#79b3cf"
                      : "#ffe6c0";
            g.fillRect(x * 39 + 5, y * 14.61 + 1, 33, 10);
            g.fillStyle = "rgba(1,8,17,.47)";
            g.fillRect(x * 39 + 5, y * 14.61 + 1, 33, rnd() * 6);
            g.fillRect(x * 39 + 20, y * 14.61 + 1, 3, 10);
          }
      });
      m.map = windows;
      m.emissiveMap = windows;
      m.emissive.set("#c6dfff");
      m.emissiveIntensity = 1.19;
      m.roughness = 0.21;
      m.metalness = 0.42;
    }
    if (shape === "frond" || shape === "spruce") {
      m.vertexColors = true;
      m.side = T.DoubleSide;
    }
    const groups = new Map();
    for (let data of list) {
      let e = data[0].elements;
      const key =
        shape === "frond" || shape === "bush" || shape === "spruce"
          ? Math.floor(e[12] / 85) + "," + Math.floor(e[14] / 85)
          : "all";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(data);
    }
    for (let group of groups.values()) {
      let mesh = new T.InstancedMesh(
        shape === "ball" ? shapes.land : shapes[shape],
        m,
        group.length,
      );
      group.forEach(([mx, c], i) => {
        mesh.setMatrixAt(i, mx);
        mesh.setColorAt(i, c);
      });
      mesh.receiveShadow = true;
      mesh.castShadow = quality > 0 && lit !== "true";
      scene.add(mesh);
    }
  }
  const sea = new T.Mesh(
    new T.PlaneGeometry(1200, 1200, 1, 1),
    new T.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        tint: { value: new T.Color(track.water) },
        mist: { value: mist },
        ripple: { value: noise },
        kind: { value: floating ? 1 : id === 10 ? 2 : 0 },
      },
      vertexShader:
        "varying vec3 wp;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
      fragmentShader: `varying vec3 wp;uniform sampler2D ripple;uniform float time,kind;uniform vec3 tint,mist;void main(){vec2 p=wp.xz;float w=sin(p.x*.71+p.y*.33+time)*.5+sin(p.y*.91-p.x*.15-time*1.3)*.26+sin(p.x*.22+p.y*.65+time)*.24;vec3 eye=normalize(cameraPosition-wp);vec3 normal=normalize(vec3(.13*cos(p.x*.71+p.y*.33+time)+.06*cos(p.x*.22+p.y*.65+time),1.,.12*cos(p.y*.91-p.x*.15-time*1.3)));normal=normalize(normal+vec3(texture2D(ripple,p*.006+time*.003).rg-.5,0.).xzy*.32);float fres=pow(1.-max(dot(eye,normal),0.),4.);float shine=pow(max(dot(reflect(-eye,normal),normalize(vec3(-46.,34.,29.))),0.),76.);vec3 c=mix(tint*(.66+w*.17),mist*.84,fres*.46)+vec3(1.,.88,.67)*shine*1.4;if(kind==1.)c=mix(tint,vec3(1.),.5+.45*sin(p.x*.045+sin(p.y*.05)));if(kind==2.)c=tint*(.75+w*.09);gl_FragColor=vec4(mix(c,mist,clamp(distance(cameraPosition,wp)/500.,0.,.9)),1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = floating ? -27 : -2;
  scene.add(sea);
  const animated = [];
  if ([3, 8].includes(id)) {
    for (let j = 0; j < 3; j++) {
      let f = path.at(path.length * (0.12 + j * 0.24)),
        p = f.pos.clone().addScaledVector(f.right, (j % 2 ? -1 : 1) * 38);
      const h = 19 + j * 3;
      let cliff = new T.Mesh(
        new T.IcosahedronGeometry(1, 2),
        terrainMaterial(track.stone, detail.stone),
      );
      cliff.scale.set(11, h, 9);
      cliff.position.copy(p);
      cliff.position.y -= 2;
      scene.add(cliff);
      let water = new T.Mesh(
        new T.CylinderGeometry(2.8, 3.45, h * 1.9, 16, 1, true),
        new T.ShaderMaterial({
          side: T.DoubleSide,
          uniforms: { time: { value: 0 } },
          vertexShader:
            "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader: `varying vec2 v;uniform float time;void main(){float streak=sin(v.x*145.+sin(v.y*18.+time*3.)*.9)*.5+.5;float foam=smoothstep(.6,1.,sin(v.y*53.+time*9.+v.x*12.));gl_FragColor=vec4(mix(vec3(.28,.69,.70),vec3(.9,1.,1.),streak*.6+foam*.36),1.);}`,
        }),
      );
      water.position.copy(p);
      water.position.x += 8.1;
      scene.add(water);
      animated.push(water);
    }
  }
  const weather = new T.BufferGeometry(),
    coords = [];
  for (let i = 0; i < (quality + 1) * 65; i++)
    coords.push((rnd() - 0.5) * 50, rnd() * 32, (rnd() - 0.5) * 50);
  weather.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  const flakes = new T.Points(
    weather,
    new T.PointsMaterial({
      color: id === 6 ? "#ffb04a" : "#fffafa",
      size: id === 6 ? 0.15 : 0.1,
      transparent: true,
      opacity: 0.82,
    }),
  );
  flakes.visible = snow || id === 6;
  scene.add(flakes);
  return { bulbs, scene, sun, sky, sea, detail, flakes, animated };
}
