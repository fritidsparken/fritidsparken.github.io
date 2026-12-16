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
    if (m.userData.high) {
      m.userData.high.dispose();
      m.userData.low.dispose();
    } else if (m.geometry?.userData.own) m.geometry.dispose();
    if (m.material?.userData?.own && !m.userData.borrow) {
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
    alt: "snow-alt.jpg",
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
    s = [0.04, 0.71, 0.55, 1, 0.1, 0, 0][w];
  night.value = n;
  sunset.value = s;
  mist.value = w == 4 ? 1 : 0;
  sun.color.set(0xfff1de).lerp(col(0xffaa73), s * 0.83);
  sun.intensity = n ? 0.98 : w == 4 ? 0.7 : 2.46;
  ambient.intensity = n ? 0.89 : 1.86;
  ambient.color.set(n ? 0x7898dc : 0xbad7ff);
  scene.fog.color.set(n ? 0x233d61 : w === 4 ? 0xd4e3ef : 0xafceec).lerp(col(0xf4c6b7), s * 0.36);
  scene.fog.density = w === 4 ? 0.00178 : 0.00057;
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
      alt: { value: atlas.alt },
      snow: { value: atlas.snow },
      grit: { value: atlas.grit },
      clock: timeU,
      nite: night,
    });
    sh.vertexShader =
      "varying vec3 wp;varying vec2 st;\n" +
      sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nwp=position;st=uv;");
    sh.fragmentShader =
      "varying vec3 wp;varying vec2 st;uniform sampler2D snow,grit,alt;uniform float clock,nite;\n" +
      sh.fragmentShader.replace(
        "#include <color_fragment>",
        `
 float d=distance(wp,cameraPosition);vec2 uvv=wp.xz;
 vec3 b=mix(texture2D(snow,uvv*.21).rgb,texture2D(alt,uvv*.67).rgb,.42)-.5;
 float m=texture2D(grit,uvv*.072).r-.8;
 float r=texture2D(grit,uvv*.018).r-.8;
 float stripe=0.;
 ${
   track
     ? `float lat=(st.x-.5)*34.; float u=lat*12.+.13*sin(wp.z*.3); float noiseX=texture2D(alt,wp.xz*.049).r;u+=.05*noiseX;
 stripe=(.5+.5*cos(u*6.283))*.081*(1.-smoothstep(.08,.94,fwidth(u)))*(1.-smoothstep(8.,30.,d));
 float groove=1.-smoothstep(.0,.13,abs(fract(lat*.24+.5)-.5));
 stripe+=.024*groove*(1.-smoothstep(8.,51.,d));
 stripe+=.06*smoothstep(.43,.5,abs(st.x-.5));
 float boundary=abs(abs(st.x-.5)-.395);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.32,.68,.81),.57*(1.-smoothstep(.002,.006+fwidth(st.x),boundary)));`
     : ""
 }
 float crystal=smoothstep(.24,.38,b.g)*.36*(1.-smoothstep(0.,12.,d));
 diffuseColor.rgb*=vec3(.94,.97,1.)*clamp(.89+dot(b.xy,vec2(.87,-.84))+m*.32+r*.32-stripe+crystal,.39,1.45);
 diffuseColor.rgb*=1.-.11*texture2D(snow,wp.xz*.001+clock*.00017).r;
 ${track ? `diffuseColor.rgb+=nite*(.5+.45*cos(wp.z*.157))*vec3(.79,.84,.97);` : ""}`,
      );
  };
  return m;
}
const pisteMat = snowMat(true);
function initSnow() {
  terrain = group(scene);
  for (let i = -9; i < 9; i++)
    for (let j = -1; j < 10; j++) {
      let g = grid(14, 14, (u, v) => {
        let x = (i + u) * 240,
          z = (j + v) * 240,
          y = ground(x, z) - 0.135;
        return [x, y, z];
      });
      let o = mesh(g, bankMaterial, terrain);
      o.receiveShadow = true;
    }

  // The shoreline dips below a continuous ice plane. The wooded headlands
  // are lit and veiled separately so that the lake stays visible from the summit.
  let valley = grid(263, 81, (u, v) => {
    let x = (u - 0.5) * 9600,
      z = -2400 + v * 2250,
      shore =
        abs(z + 635 + 128 * sin(0.005 * x) + 39 * cos(0.026 * x) + 14 * sin(0.073 * x)) -
        (302 + 80 * cos(0.003 * x)) +
        max(0, abs(x) - 1300) * 0.62;
    let amp = smooth((-z - 160) / 490) * smooth((shore + 15) / 620);
    let h =
      -3 +
      min(0, shore * 0.135) +
      amp *
        (157 +
          sin(x * 0.004 + z * 0.003) * 102 +
          sin(z * 0.012 + x * 0.013) * 32 +
          7 * sin(x * 0.047 + z * 0.032) +
          4 * cos(x * 0.106 - z * 0.068));
    return [x, h, z];
  });
  let frag = `varying vec3 wp;uniform sampler2D t;uniform float night,dusk;void main(){
    vec2 p=wp.xz;
    float n=texture2D(t,p*.0016).r;
    float trees=texture2D(t,p*vec2(.016,.004)).r;
    float shade=clamp(dot(normalize(cross(dFdx(wp),dFdy(wp))),normalize(vec3(-.72,.6,-.39))),-.6,.95);
    vec3 surfaceColor=mix(vec3(.15,.295,.33),vec3(.69,.792,.9),smoothstep(.72,.99,n*.43+.57*trees+shade*.14+.055*sin(wp.x*.031+wp.z*.043)));
    if(wp.y< -4.0)surfaceColor=mix(vec3(.37,.58,.71),vec3(.72,.82,.89),smoothstep(.65,.94,texture2D(t,p*vec2(.00089,.003)).r));
    float haze=1.-exp(-distance(cameraPosition,wp)*.00036);
    vec3 c=mix(surfaceColor,mix(vec3(.61,.77,.94),vec3(.92,.76,.76),dusk),haze);
    gl_FragColor=vec4(c*mix(vec3(1.),vec3(.21,.32,.49),night),1.);
  }`;
  let mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { t: { value: atlas.grit }, night, dusk: sunset },
    vertexShader:
      "varying vec3 wp;void main(){wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: frag,
  });
  mesh(valley, mat, scene);
  mesh(
    grid(2, 2, (u, v) => [(u - 0.5) * 9550, -4.5, -2399 + v * 2210]),
    mat,
    scene,
  );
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
  forest?.userData.refresh();
  if (forest) {
    let building = page === "build";
    scene.fog.density = building ? 0.00038 : weather === 4 ? 0.00178 : 0.00057;
    for (let o of terrain.children) {
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      let d = o.geometry.boundingSphere.center.distanceTo(camera.position);
      o.visible = building || d < 3450;
    }
    for (let o of detail.children) {
      if (!o.userData.high) continue;
      let far = abs(o.userData.z - camera.position.z) > (levelQ === 1 ? 68 : 149);
      o.geometry = far ? o.userData.low : o.userData.high;
      o.castShadow = !far;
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
