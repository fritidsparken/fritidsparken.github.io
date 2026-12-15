"use strict";
const T = THREE,
  V = (...a) => new T.Vector3(...a),
  col = (a) => new T.Color(a);
const gl = new T.WebGLRenderer({
  canvas: document.querySelector("#view"),
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: "high-performance",
});
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(54, 1, 0.12, 19500);
const sun = new T.DirectionalLight(0xffefd6, 2.1),
  ambient = new T.HemisphereLight(0xc2dcff, 0xb0ccf2, 1.97);
gl.shadowMap.enabled = true;
gl.shadowMap.type = T.PCFSoftShadowMap;
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 240 });
sun.shadow.normalBias = 0.045;
sun.shadow.bias = -0.0003;
scene.add(ambient, sun, sun.target);
scene.fog = new T.FogExp2(0xc1dcf0, 0.00086);
const atlas = {},
  txload = new T.TextureLoader(),
  timeU = { value: 0 },
  night = { value: 0 },
  sunset = { value: 0 },
  mist = { value: 0 };
let weather = 0,
  terrain,
  sky,
  forest,
  current,
  detail,
  snowfall,
  world,
  crowd,
  chair,
  levelQ = 2;
function group(p, x = 0, y = 0, z = 0) {
  let a = new T.Group();
  a.position.set(x, y, z);
  p.add(a);
  return a;
}
function mesh(g, m, p, x = 0, y = 0, z = 0) {
  let a = new T.Mesh(g, m);
  a.position.set(x, y, z);
  p.add(a);
  return a;
}
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(0.5, 16, 12),
  rod = new T.CylinderGeometry(0.5, 0.5, 1, 9),
  stone = new T.IcosahedronGeometry(0.5, 1);
const paint = new Map();
function material(c) {
  if (c.isMaterial) return c;
  if (!paint.has(c)) paint.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.72 }));
  return paint.get(c);
}
function item(p, g, x, y, z, w, h, d, c) {
  let a = mesh(g, material(c), p, x, y, z);
  a.scale.set(w, h, d);
  a.castShadow = true;
  a.receiveShadow = true;
  return a;
}
function box(p, ...a) {
  return item(p, cube, ...a);
}
function oval(p, ...a) {
  return item(p, ball, ...a);
}
function beam(p, a, b, w, c, geo = rod, d = w) {
  let q = b.clone().sub(a),
    center = a.clone().lerp(b, 0.5),
    m = item(p, geo, ...center, w, q.length(), d, c);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), q.normalize());
  return m;
}
function clear(p) {
  if (!p) return;
  p.removeFromParent();
  p.traverse((m) => {
    if (m.isInstancedMesh) m.dispose();
    if (m.geometry?.userData.own) m.geometry.dispose();
    if (m.material?.userData.own && !m.userData.borrow) {
      m.material.map?.dispose();
      m.material.dispose();
    }
  });
}
function own(o) {
  o.userData.own = true;
  return o;
}
function pack(p) {
  p.updateWorldMatrix(true, true);
  const sets = new Map(),
    inv = p.matrixWorld.clone().invert();
  p.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh && !o.userData.keep) {
      let key = o.geometry.uuid + (o.material.map || o.material.isMeshBasicMaterial ? o.material.uuid : "");
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push(o);
    }
  });
  for (let arr of sets.values()) {
    if (arr.length < 2) continue;
    let m = arr[0],
      color = !m.material.map && !m.material.isMeshBasicMaterial,
      s = new T.InstancedMesh(m.geometry, color ? material(0xffffff) : m.material, arr.length);
    arr.forEach((v, i) => {
      s.setMatrixAt(i, inv.clone().multiply(v.matrixWorld));
      if (color) s.setColorAt(i, v.material.color);
      v.removeFromParent();
    });
    s.castShadow = s.receiveShadow = true;
    p.add(s);
  }
}
function grid(nx, ny, pos) {
  let g = new T.PlaneGeometry(1, 1, nx, ny),
    a = g.attributes.position;
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) a.setXYZ(j * (nx + 1) + i, ...pos(i / nx, j / ny, i, j));
  g.computeVertexNormals();
  return g;
}
async function load3D() {
  const files = {
    tree: "gran.png",
    snow: "snow_02_nor_gl_1k.jpg",
    grit: "snow_01_diff_1k.jpg",
    rock: "rock_face_03_diff_1k.jpg",
    mount: "kam.jpg",
  };
  await Promise.all(
    Object.entries(files).map(async ([k, url]) => {
      let m = await txload.loadAsync(url);
      if (k != "tree" && k != "mount") m.wrapS = m.wrapT = T.RepeatWrapping;
      m.anisotropy = k === "tree" ? 2 : 4;
      atlas[k] = m;
    }),
  );
  atlas.tree.colorSpace = T.SRGBColorSpace;
  atlas.rock.colorSpace = T.SRGBColorSpace;
  let h = new Int16Array(await (await fetch("kam.bin")).arrayBuffer());
  initSky(h);
  initSnow();
  initVillage();
  initForest();
  makeSnowfall();
}
function daylight(w) {
  weather = w;
  let n = w >= 5 ? 1 : 0,
    s = [0.04, 0.42, 0.55, 1, 0.1, 0, 0][w];
  night.value = n;
  sunset.value = s;
  mist.value = w == 4 ? 1 : 0;
  sun.color.set(0xfff1de).lerp(col(0xffaa73), s * 0.77);
  sun.intensity = n ? 0.65 : w == 4 ? 0.7 : 2.08;
  ambient.intensity = n ? 0.75 : 2.08;
  ambient.color.set(n ? 0x7898dc : 0xbad7ff);
  scene.fog.color.set(n ? 0x233d61 : w === 4 ? 0xd4e3ef : 0xafceec).lerp(col(0xf4c6b7), s * 0.65);
  scene.fog.density = w === 4 ? 0.00178 : 0.00086;
  if (snowfall) snowfall.visible = w == 4;
}
function initSky(h) {
  const uniforms = { dusk: sunset, night, mist, clock: timeU, aurora: { value: 0 } };
  sky = mesh(
    new T.SphereGeometry(14800, 48, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;uniform float dusk,night,mist,clock,aurora;
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float grain(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);}
 void main(){vec3 v=normalize(dir);float y=max(.001,v.y);
 vec3 horizon=mix(vec3(.86,.943,.99),vec3(1.,.71,.56),dusk);
 vec3 c=mix(horizon,mix(vec3(.085,.37,.693),vec3(.29,.34,.58),dusk),1.-exp(-y*3.1));
 vec2 p=v.xz/(y+.04)*1.12+clock*.0018;float f=0.,a=.53;
 for(int i=0;i<6;i++){f+=grain(p)*a;p=mat2(1.7,-1.23,1.23,1.7)*p;a*=.53;}
 c=mix(c,mix(vec3(1.,.988,.97),vec3(1.,.805,.73),dusk),smoothstep(.48,.79,f)*.86);
 float sun=length(v-normalize(vec3(-.57,.46-dusk*.3,-.86)));
 c+=vec3(1.,.87,.59)*(.034/(.027+sun*sun*2.)+.54*exp(-sun*sun*240.)+.85*(1.-smoothstep(.017,.019,sun)));
 vec3 nc=mix(vec3(.18,.28,.43),vec3(.008,.025,.11),1.-exp(-y*4.));
 nc+=step(.998,hash(floor(v.xy*540.)))*smoothstep(.08,.38,y)*.72;
 float a1=v.x+sin(v.z*3.+clock*.073)*.32;
 float b=y-.203-.1*sin(a1*5.+clock*.12)-.04*sin(13.*a1);
 nc+=aurora*vec3(.1,.78,.62)*(.53+.45*grain(vec2(a1*67.,clock*.12)))*exp(-abs(b)*mix(48.,6.,step(0.,b)));
 c=mix(c,nc,night);gl_FragColor=vec4(mix(c,vec3(.819,.874,.935),mist*.8),1.);}`,
    }),
    scene,
  );
  sky.renderOrder = 90;
  sky.material.depthTest = true;
  const mt = grid(201, 201, (u, v, i, j) => [
    (u * 1791 - 889) * 11,
    h[round(u * 447) + round(v * 447) * 448] / 8,
    (722 - v * 1791) * 11,
  ]);
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...uniforms, tex: { value: atlas.mount } },
    vertexShader: `varying vec2 t;varying float dist;varying float alt;void main(){dist=length(position-cameraPosition);alt=position.y;t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 t;varying float dist;varying float alt;uniform sampler2D tex;uniform float night,dusk,mist;
 void main(){vec3 q=texture2D(tex,t).rgb;
 vec3 light=mix(vec3(.54,.65,.82),vec3(.43,.48,.68),dusk)*(.75+.25*q.b)+q.g*mix(vec3(.66,.62,.49),vec3(.96,.54,.32),dusk);
 vec3 c=light*(.075+.98*q.r);float fog=clamp(.065+dist*.000031+.29*exp(-max(0.,alt)/380.)+mist*.45,.0,.92);
 c=mix(c,mix(vec3(.62,.785,.945),vec3(.816,.712,.79),dusk),fog);
 gl_FragColor=vec4(mix(c,c*vec3(.22,.32,.49),night),1.);}`,
  });
  const lowMt = grid(100, 100, (u, v) => [
    (u * 1791 - 889) * 11,
    h[round(u * 447) + round(v * 447) * 448] / 8,
    (722 - v * 1791) * 11,
  ]);
  const mountains = mesh(mt, mat, scene);
  scene.userData.lod = () => {
    mountains.geometry = levelQ === 1 ? lowMt : mt;
  };
}
function snowMat(track) {
  let m = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide });
  m.customProgramCacheKey = () => (track ? "pist" : "snö");
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, {
      snow: { value: atlas.snow },
      grit: { value: atlas.grit },
      clock: timeU,
      nite: night,
    });
    sh.vertexShader =
      "varying vec3 wp;varying vec2 st;\n" +
      sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nwp=position;st=uv;");
    sh.fragmentShader =
      "varying vec3 wp;varying vec2 st;uniform sampler2D snow,grit;uniform float clock,nite;\n" +
      sh.fragmentShader.replace(
        "#include <color_fragment>",
        `
 float d=distance(wp,cameraPosition);vec2 uvv=wp.xz;
 vec3 b=texture2D(snow,uvv*.21).rgb-.5;
 float m=texture2D(grit,uvv*.072).r-.8;
 float r=texture2D(grit,uvv*.018).r-.8;
 float stripe=0.;
 ${
   track
     ? `float lat=(st.x-.5)*34.; float u=lat*9.;
 stripe=(.5+.5*cos(u*6.283))*.088*(1.-smoothstep(.08,.94,fwidth(u)))*(1.-smoothstep(8.,30.,d));
 float groove=1.-smoothstep(.0,.13,abs(fract(lat*.24+.5)-.5));
 stripe+=.046*groove*(1.-smoothstep(8.,51.,d));
 stripe+=.06*smoothstep(.43,.5,abs(st.x-.5));
 float boundary=abs(abs(st.x-.5)-.395);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.32,.68,.81),.57*(1.-smoothstep(.002,.006+fwidth(st.x),boundary)));`
     : ""
 }
 float crystal=smoothstep(.24,.38,b.g)*.55*(1.-smoothstep(0.,12.,d));
 diffuseColor.rgb*=vec3(.94,.97,1.)*clamp(.89+dot(b.xy,vec2(.55,-.56))+m*.43+r*.5-stripe+crystal,.39,1.45);
 diffuseColor.rgb*=1.-.11*texture2D(snow,wp.xz*.001+clock*.00017).r;
 ${track ? `diffuseColor.rgb+=nite*(.5+.45*cos(wp.z*.157))*vec3(.79,.84,.97);` : ""}`,
      );
  };
  return m;
}
const pisteMat = snowMat(true);
function initSnow() {
  terrain = group(scene);
  for (let i = -5; i < 5; i++)
    for (let j = -1; j < 10; j++) {
      let g = grid(26, 26, (u, v) => {
        let x = (i + u) * 240,
          z = (j + v) * 240,
          y = ground(x, z) - 0.135;
        return [x, y, z];
      });
      let o = mesh(g, snowMat(false), terrain);
      o.receiveShadow = true;
    }
  let lake = mesh(
    new T.CircleGeometry(1, 80),
    new T.MeshStandardMaterial({ color: 0x9bbcd0, roughness: 0.29 }),
    scene,
    0,
    -3.3,
    -886,
  );
  lake.rotation.x = -PI / 2;
  lake.scale.set(1500, 739, 1);
  const rand = rng(404);
  for (let i = 0; i < 2; i++) {
    let g = grid(340, 16, (u, v) => {
      let x = u * 8950 - 4475,
        z = -1410 + i * 490 + v * 525 - 260;
      let f = sin(PI * v) ** 0.82;
      let ht =
        (189 + sin(x * 0.004 + i * 3) * 68 + sin(x * 0.015) * 15 + sin(x * 0.067 + v * 6) * 4 + rand() * 4) *
        (i ? 0.58 : 1);
      return [x, f * ht - 42 - 190 * clamp((abs(x) - 2100) / 1150), z];
    });
    let m = mesh(
      g,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { t: { value: atlas.grit }, k: { value: i }, night, dusk: sunset },
        vertexShader:
          "varying vec3 wp;void main(){wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec3 wp;uniform sampler2D t;uniform float k,night,dusk;void main(){
 vec2 uv=wp.xz*.002;
 float tree=texture2D(t,uv*2.35).r;
 float a=texture2D(t,uv*vec2(23.,5.)).r;
 float d=texture2D(t,uv*.85).r;
 float f=clamp(2.-(a+tree*.6+d*.75),0.,1.);
 vec3 c=mix(vec3(.58,.69,.8),vec3(.27,.44,.55),.46*k+f);
 c+=vec3(.11,.03,.063)*dusk; c*=1.-night*.68;
 gl_FragColor=vec4(c,1.);}`,
      }),
      scene,
    );
    let co = [];
    for (let j = 0; j < g.attributes.position.count; j++) {
      let v = 0.74 + rand() * 0.23 + g.attributes.normal.getY(j) * 0.17;
      co.push(v, v, v);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(co, 3));
  }
}
function ribbon(c) {
  let g = grid(12, Math.ceil(c.size / 1.65), (u, v) => {
    let z = c.end - 10 + v * (c.size + 22),
      x = c.mid(z) + (u - 0.5) * c.width * 2;
    return [x, ground(x, z) + 0.044 + max(0, abs(u - 0.5) - 0.39) ** 2 * 22, z];
  });
  let m = mesh(own(g), pisteMat, detail);
  m.receiveShadow = true;
}
function initForest(custom = []) {
  clear(forest);
  forest = group(scene);
  const rand = rng(244),
    list = runs.concat(custom);
  const mats = [0, 1].map((k) => {
    let tex = atlas.tree.clone();
    tex.repeat.x = 0.5;
    tex.offset.x = k * 0.5;
    tex.needsUpdate = true;
    return own(new T.MeshBasicMaterial({ map: tex, alphaTest: 0.39, side: T.DoubleSide }));
  });
  let g = own(new T.PlaneGeometry(1, 1));
  let mat = new T.Matrix4(),
    ob = new T.Object3D();
  for (let i = -6; i < 6; i++)
    for (let j = -1; j < 10; j++) {
      let p = [[], []];
      for (let k = 0; k < 680; k++) {
        let x = (i + rand()) * 220,
          z = (j + rand()) * 220;
        if ((z < 0 && z > -120 && abs(x) < 1130) || z < -153) continue;
        let height = ground(x, z),
          density = 0.52 + 0.19 * sin(z * 0.049 + x * 0.014) + 0.22 * cos(x * 0.055 - z * 0.027);
        if (rand() > density * clamp(1.84 - height / 320, 0.12, 1)) continue;
        if (list.some((c) => z > c.end - 8 && z < c.start + 28 && abs(x - c.mid(z)) < c.width + 2.7))
          continue;
        if (runs.some((c) => z <= c.start + 10 && abs(x - c.x - 39) < 6)) continue;
        if (custom.some((c) => c.lift && abs(c.lift(z) - x) < 6)) continue;
        let h = (5 + rand() * 13) * (height > 380 ? 0.64 : 1);
        p[rand() > 0.48 ? 0 : 1].push([x, height - 0.55, z, h]);
      }
      for (let n = 0; n < 2; n++) {
        if (!p[n].length) continue;
        let m = new T.InstancedMesh(g, mats[n], p[n].length * 2);
        m.castShadow = true;
        forest.add(m);
        let idx = 0;
        for (let [x, y, z, h] of p[n]) {
          let a = rand() * 0.9 - 0.45;
          for (let side = 0; side < 2; side++) {
            ob.position.set(x, y + h / 2, z);
            ob.scale.set((0.38 + 0.23 * rand()) * h, h, 1);
            ob.rotation.y = a + side * 1.57;
            ob.updateMatrix();
            m.setMatrixAt(idx, ob.matrix);
            m.setColorAt(idx++, col(0xffffff).multiplyScalar(0.69 + rand() * 0.31));
          }
        }
      }
    }
  forest.userData.mats = mats;
}
function makeSnowfall() {
  const pos = [];
  for (let i = 0; i < 1600; i++)
    pos.push(Math.random() * 60 - 30, Math.random() * 40 - 20, Math.random() * 60 - 30);
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  snowfall = new T.Points(
    g,
    new T.PointsMaterial({ color: 0xffffff, size: 0.066, transparent: true, opacity: 0.83 }),
  );
  scene.add(snowfall);
}
function environment(dt) {
  let t = (timeU.value += dt);
  sky.position.copy(camera.position);
  sky.material.uniforms.aurora.value = weather === 6 ? 1 : 0;
  let at = sun.target.position;
  at.set(round(camera.position.x), round(camera.position.y - 5), round(camera.position.z - 15));
  sun.position.copy(at).add(V(-71, 60 - sunset.value * 24, -42));
  scene.userData.lod();
  if (forest) for (let m of forest.userData.mats) m.color.set(night.value ? 0x697da5 : 0xf9fcff);
  if (forest) {
    let building = page === "build";
    scene.fog.density = building ? 0.00038 : weather === 4 ? 0.00178 : 0.00086;
    for (let o of terrain.children) {
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      let d = o.geometry.boundingSphere.center.distanceTo(camera.position);
      o.visible = building || d < (levelQ === 1 ? 1110 : 1770);
    }
    for (let f of forest.children) {
      if (!f.boundingSphere) f.computeBoundingSphere();
      let d = camera.position.distanceTo(f.boundingSphere.center);
      f.visible = page === "build" || d < (levelQ === 1 ? 750 : 1320);
      f.castShadow = d < 240;
    }
    for (let o of world.children) {
      o.visible =
        page === "build" || Math.abs((o.userData.cx || 0) - camera.position.x) < (levelQ === 1 ? 276 : 645);
    }
  }
  if (snowfall.visible) {
    snowfall.position.copy(camera.position);
    let v = snowfall.geometry.attributes.position;
    for (let i = 0; i < v.count; i++) {
      v.setY(i, ((v.getY(i) + 60 - dt * 3) % 40) - 20);
      v.setX(i, ((v.getX(i) + 90 + dt) % 60) - 30);
    }
    v.needsUpdate = true;
  }
}
