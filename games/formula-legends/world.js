import {
  T,
  V,
  PI,
  tau,
  sin,
  cos,
  abs,
  min,
  max,
  clamp,
  mix,
  random,
  mat,
  lit,
  group,
  mesh,
  size,
  box,
  oval,
  bar,
  pipe,
  plane,
  tex,
  radial,
  label,
  surface,
  bake,
  environment,
  geo,
} from './art.js'
import { teams } from './car.js'
function noiseMap(r, N, normal = false) {
  return tex(
    N,
    N,
    (c) => {
      let im = c.createImageData(N, N)
      for (let i = 0; i < im.data.length; i += 4) {
        let a = r() * 90 + 116
        im.data.set(normal ? [87 + r() * 82, 87 + r() * 82, 248, 255] : [a, a, a, 255], i)
      }
      c.putImageData(im, 0, 0)
    },
    false,
  )
}
function asphalt(r, N) {
  return tex(N, N, (c) => {
    let im = c.createImageData(N, N)
    for (let i = 0; i < N * N; i++) {
      let x = (i % N) / N,
        y = ((i / N) | 0) / N,
        v = 91 + (r() - 0.5) * 55 + sin(93 * x + sin(26 * y)) * 2 + sin(44 * y) * 2 + sin(133 * x) * 2
      if (abs(x - 0.5) > 0.476) v -= 19
      im.data.set([v, v + 1, v + 4, 255], i * 4)
    }
    c.putImageData(im, 0, 0)
    c.scale(N, N)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < 0.5 ? '#1514190d' : '#ffffff05'
      c.fillRect(r(), r(), r() * 0.02, r() * 0.065)
    }
    for (let i = 0; i < 60; i++) {
      let x = r(),
        y = r()
      c.fillStyle = '#100f1710'
      c.fillRect(x, y, 0.002, 0.001)
    }
    for (let i = 0; i < 4; i++) {
      let x = r(),
        y = r()
      c.lineWidth = 0.001
      c.strokeStyle = '#11111c59'
      c.beginPath()
      c.moveTo(x, y)
      for (let j = 0; j < 20; j++) c.lineTo((x += r() * 0.018 - 0.004), (y += r() * 0.013 - 0.008))
      c.stroke()
    }
  })
}
function skydome() {
  return new T.Mesh(
    new T.SphereGeometry(1950, 48, 28),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { night: { value: 0 }, cloud: { value: 0 }, sunset: { value: 0 }, clock: { value: 0 } },
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform float night,cloud,sunset,clock;
 float h(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(127.1,311.7)))*43758.54);}
 float ns(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 void main(){vec3 d=normalize(v);float a=max(.0,d.y);
 vec3 horizon=mix(vec3(.82,.9,1.),vec3(1.,.37,.114),sunset);
 vec3 col=mix(horizon,vec3(.054,.254,.59),pow(a,.45));
 col=mix(col,vec3(.004,.008,.024)+vec3(.052,.037,.084)*exp(-a*7.),night);
 vec2 p=d.xz/(a+.068)*1.6+clock*.003;
 float n=.5*ns(p)+.25*ns(p*2.15)+.15*ns(p*5.)+.1*ns(p*12.);
 float stars=step(.9982,h(floor(p*153.)))*night;
 col+=stars*.64;col=mix(col,mix(vec3(1.11,1.04,1.)-.42*cloud,vec3(.044,.045,.093),night),smoothstep(.51-cloud*.37,.74-cloud*.24,n)*smoothstep(.0,.13,a));
 float s=max(0.,dot(d,normalize(vec3(.36,.5-.42*sunset,-1.))));
 col+=vec3(1.,.75,.41)*(15.*pow(s,3300.)+.46*pow(s,29.))*(1.-night)*(1.-cloud);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  )
}
export function world(path, Q, weather) {
  const { track, w, n, L, step, sample, pos, place, line, wrap } = path,
    r = random(1837 + Math.round(L))
  const scene = new T.Scene(),
    sky = skydome(),
    night = weather === 9 || (!weather && track.night) ? 1 : 0,
    city = track.city
  const N = Q >= 3 ? 1024 : 512,
    grit = noiseMap(r, N),
    sun = new T.DirectionalLight(0xffeed9, 2),
    hemi = new T.HemisphereLight(0xcfdfff, 0x806969, 1.3)
  scene.add(sky, hemi, sun, sun.target)
  scene.fog = new T.FogExp2(0xb7d4ee, 0.002)
  scene.environment = environment(night)
  sun.castShadow = Q >= 2
  sun.shadow.mapSize.setScalar(Q >= 4 ? 2048 : 1024)
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 95 })
  sun.shadow.normalBias = 0.016
  sun.shadow.bias = -0.00015
  const normal = noiseMap(r, N, true)
  const road = mat(0xababab, 1, 0.027, {
    map: asphalt(r, N),
    normalMap: normal,
    normalScale: new T.Vector2(0.116, 0.116),
    roughnessMap: grit,
    side: T.DoubleSide,
  })
  const wet = { value: 0 },
    darkness = { value: night },
    clock = { value: 0 }
  road.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { wet, darkness, clock })
    shader.fragmentShader =
      'uniform float wet,darkness,clock;\n' +
      shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
 vec2 t=vMapUv;
 float lane=abs(t.x-.5),puddle=smoothstep(.15,.83,wet+sin(t.x*35.+t.y*4.)*.14+sin(t.y*21.)*.074-.19*(1.-smoothstep(.08,.27,lane)));
 roughnessFactor=mix(max(.67,roughnessFactor),.115,puddle);
 diffuseColor.rgb*=1.-.47*puddle;
 float d=cos(t.y*6.28318);
 float pool=smoothstep(-1.,1.,d);
 diffuseColor.rgb*=mix(1.,.47+pool*.79,darkness);
 float shine=pow(max(0.,1.-abs(lane-.34)*6.),3.);
 totalEmissiveRadiance+=(vec3(.85,.89,1.)*shine*pool*.17*darkness+vec3(.06,.099,.13))*puddle;
 `,
      )
  }
  function ribbon(m, a, b, h = 0, h2 = h, repeat = 1, start = 0, end = n, shift = null) {
    let p = [],
      u = [],
      idx = []
    for (let i = start; i <= end; i++) {
      let d = i * step,
        left = shift ? shift(d) : 0
      p.push(...pos(d, a + left, h).toArray(), ...pos(d, b + left, h2).toArray())
      u.push(0, d / repeat, 1, d / repeat)
      let j = (i - start) * 2
      if (i < end) idx.push(j, j + 1, j + 2, j + 2, j + 1, j + 3)
    }
    let o = mesh(scene, geo(p, idx, u), m)
    o.material.side = T.DoubleSide
    return o
  }
  ribbon(road, -w, w, 0, 0, 26)
  const rubber = tex(256, 512, (c) => {
    for (let i = 0; i < 2900; i++) {
      let x = r() * 255
      c.fillStyle = 'rgba(12,10,16,' + 0.033 * (1 - abs(x - 128) / 128) + ')'
      c.fillRect(x, r() * 512, 3, 155)
    }
  })
  const tyreMarks = lit(0xffffff, { map: rubber, transparent: true, opacity: 0.67, depthWrite: false })
  let curb = mat(0xffffff, 0.63, 0, {
    map: tex(64, 256, (c) => {
      c.fillStyle = '#e33039'
      c.fillRect(0, 0, 64, 256)
      c.fillStyle = '#eee'
      c.fillRect(0, 0, 64, 128)
      for (let i = 0; i < 256; i += 8) {
        c.fillStyle = '#0002'
        c.fillRect(0, i, 64, 2)
      }
    }),
  })
  const terrain = mat(track.desert ? 0xddb078 : city ? 0x706f74 : 0x719745, 0.94, 0, {
    map: grit,
    normalMap: normal,
  })
  grit.repeat.set(3, 3)
  let wall = mat(0xacafb1),
    wire = lit(0x9ca5b1, {
      alphaTest: 0.39,
      map: tex(128, 128, (c) => {
        c.strokeStyle = '#c1c5cf'
        c.lineWidth = 1.6
        for (let i = -128; i <= 256; i += 16) {
          c.moveTo(i, 0)
          c.lineTo(i + 128, 128)
          c.moveTo(i, 0)
          c.lineTo(i - 128, 128)
        }
        c.stroke()
      }),
    })
  const sponsor = lit(0xffffff, {
    map: tex(1024, 64, (c) => {
      for (let i = 0; i < 4; i++) {
        c.fillStyle = ['#121728', '#e42238', '#e4e6ed', '#191a23'][i]
        c.fillRect(i * 256, 0, 256, 64)
        c.fillStyle = i === 2 ? '#151c38' : '#fff'
        c.font = 'italic 1000 32px Arial'
        c.fillText(['V E L O C E', 'STRADA  //', 'NYSTRÖM', 'FORMULA  L'][i], i * 256 + 26, 44, 200)
      }
    }),
  })
  let horizon = mat(0x434752, 0.79),
    white = mat(0xefefed),
    stripe = lit(0xffedcd),
    water = mat(0x177891, 0.14, 0.56, { normalMap: normal })
  water.normalMap = normal.clone()
  water.normalMap.repeat.set(28, 16)
  water.normalScale.set(0.14, 0.14)
  let limit = (path.limit = city || track.alpine ? w + 1.9 : w + 8)
  for (let s of [-1, 1]) {
    ribbon(tyreMarks, -0.62, 0.62, 0.009, 0.009, 36, 0, n, (d) => line(d) + s * 0.8)
    ribbon(white, s * (w - 0.161), s * w, 0.014)
    ribbon(curb, w * s, (w + 0.81) * s, 0.018, 0.069, 4)
    ribbon(terrain, w * s, (limit + 0.22) * s, -0.014, -0.014, 15)
    ribbon(wall, limit * s, limit * s, 0, 1.13)
    const board = ribbon(sponsor, s * (limit - 0.02), s * (limit - 0.02), 0.154, 1.035, 32)
    const fence = ribbon(wire, s * limit, s * (limit + 0.22), 1.13, 3.8, 3.6)
    for (let o of [board, fence]) {
      let u = o.geometry.attributes.uv
      for (let j = 0; j < u.count; j++) u.setXY(j, -s * u.getY(j), u.getX(j))
    }
    if (!track.alpine && !track.marina) {
      const ground = ribbon(terrain, s * limit, s * (track.cross ? 26 : 52), -0.07, -1.1, 48)
      if (track.cross) {
        const arr = ground.geometry.attributes.position
        for (let j = 1; j < arr.count; j += 2) {
          let d = (j >> 1) * step
          if (sample(d).y > 2.5) arr.setXYZ(j, ...pos(d, s * (limit + 0.22), -0.5).toArray())
        }
        ground.geometry.computeVertexNormals()
      }
    }
  }
  const guide = group(scene),
    guideColor = [0x37edab, 0xffcb35, 0xfe384c].map((c) =>
      lit(c, { transparent: true, opacity: 0.69, depthWrite: false }),
    )
  let geometry = new T.BoxGeometry(),
    cylinder = new T.CylinderGeometry(0.75, 1, 1, 8),
    leaf = new T.IcosahedronGeometry(1, Q > 1 ? 1 : 0)
  let batches = new Map(),
    tmp = new T.Object3D(),
    mtrx = new T.Matrix4(),
    plain = mat(0xffffff, 0.59, 0.19),
    bright = lit(0xffffff),
    people = mat(0xffffff),
    windows = []
  // One indexed figure per seat. UV channels identify fabric, skin, hair and moving arms.
  function spectator(distant = false) {
    const points = [],
      indices = [],
      masks = [],
      sides = distant ? 4 : Q > 1 ? 6 : 4
    function rings(rows) {
      let start = points.length / 3
      for (let [x, y, z, depth, width, material, wave = 0] of rows) {
        for (let k = 0; k < sides; k++) {
          const u = (k * tau) / sides
          points.push(x + depth * cos(u), y, z + width * sin(u))
          masks.push(material, wave)
          if (y !== rows[0][1]) {
            const a = start + k,
              b = start + ((k + 1) % sides)
            indices.push(a - sides, a, b, a - sides, b, b - sides)
          }
        }
        start += sides
      }
    }
    if (distant) {
      rings([
        [0, 0.12, 0, 0.13, 0.16, 3],
        [0, 0.62, 0, 0.16, 0.27, 0],
        [-0.04, 0.93, 0, 0.17, 0.28, 0],
        [-0.06, 1, 0, 0.089, 0.092, 1],
        [-0.07, 1.14, 0, 0.12, 0.116, 1],
        [-0.055, 1.26, 0, 0.01, 0.01, 2],
      ])
      return geo(points, indices, masks)
    }
    rings([
      [0, 0.34, 0, 0.13, 0.16, 3],
      [0, 0.56, 0, 0.14, 0.18, 0],
      [-0.04, 0.91, 0, 0.14, 0.24, 0],
      [-0.055, 0.99, 0, 0.08, 0.11, 0],
      [-0.063, 1, 0, 0.07, 0.073, 1],
      [-0.086, 1.13, 0, 0.116, 0.106, 1],
      [-0.065, 1.21, 0, 0.11, 0.103, 2],
      [-0.055, 1.27, 0, 0.001, 0.001, 2],
    ])
    for (let side of [-1, 1]) {
      const z = side * 0.215,
        leg = side * 0.1
      rings([
        [-0.34, 0.0, leg, 0.09, 0.075, 3],
        [-0.32, 0.44, leg, 0.09, 0.09, 3],
        [-0.16, 0.51, leg, 0.24, 0.099, 3],
        [-0.14, 0.535, leg, 0.001, 0.001, 3],
      ])
      rings([
        [-0.32, 0.55, z, 0.044, 0.044, 1, 1],
        [-0.1, 0.61, z, 0.06, 0.062, 1, 0.55],
        [-0.067, 0.77, z, 0.08, 0.082, 0, 0.25],
        [-0.04, 0.92, z, 0.06, 0.068, 0],
        [-0.04, 0.956, z, 0.001, 0.001, 0],
      ])
    }
    return geo(points, indices, masks)
  }
  const fan = spectator(),
    distantFan = spectator(true)
  people.onBeforeCompile = (s) => {
    s.uniforms.clock = clock
    s.vertexShader =
      'uniform float clock;\n' +
      s.vertexShader
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        float seed = dot(instanceMatrix[3].xz, vec2(3.21,7.77));
        float rnd = fract(sin(seed)*4275.);
        float sway = sin(clock*(2.+rnd)+seed);
        transformed.y += .035*sway*position.y;
        transformed.z += .024*cos(clock*2.+seed)*position.y;
        if(rnd>.78){
          transformed.y += uv.y*(.82+.14*sway);
          transformed.z += uv.y*(.14*sway + .08*sign(position.z));
        }`,
        )
        .replace(
          '#include <color_vertex>',
          `#include <color_vertex>
        float tone = fract(sin(dot(instanceMatrix[3].xz,vec2(3.21,7.77)))*622.);
        if(uv.x>2.5) vColor.rgb = vec3(.014,.021,.042);
        else if(uv.x>1.5) vColor.rgb = vec3(.051,.028,.012)*(.2+6.*pow(tone,6.));
        else if(uv.x>.5) vColor.rgb = mix(vec3(.18,.062,.032),vec3(.91,.57,.37),tone);
        vColor.rgb *= smoothstep(-.4,.95,position.y);
      `,
        )
  }
  function stamp(m, col, x, y, z, b, h, l, rx = 0, ry = 0, rz = 0, g = geometry) {
    tmp.position.set(x, y, z)
    tmp.rotation.set(rx, ry, rz)
    tmp.scale.set(b, h, l)
    tmp.updateMatrix()
    let key = m.id + ':' + g.id
    if (!batches.has(key)) batches.set(key, { m, g, items: [] })
    batches.get(key).items.push([new T.Matrix4().multiplyMatrices(mtrx, tmp.matrix), new T.Color(col)])
  }
  function origin(d, x = 0) {
    place(tmp, d, x)
    tmp.scale.setScalar(1)
    tmp.updateMatrix()
    mtrx.copy(tmp.matrix)
  }
  const part = (...a) => stamp(plain, ...a),
    light = (...a) => stamp(bright, ...a)
  for (let d = 0; d < L; d += 7) {
    origin(d, line(d))
    let k = abs(sample(d + 60).k)
    let a = guideColor[k > 0.009 ? 2 : k > 0.003 ? 1 : 0]
    for (let s of [-1, 1]) stamp(a, 0xffffff, 0.134 * s, 0.028, 0, 0.1, 0.012, 0.81, 0, 0.36 * s)
  }
  let pits = group(scene),
    sign = label(track.name.toUpperCase(), '#fff', '#171925', 6),
    clockBoard = label('FORMULA   /   LEGENDS', '#fff', '#ba1429', 9)
  for (let d = 0; d < L; d += 6) {
    origin(d)
    for (let s of [-1, 1]) {
      let e = limit * s
      part(0x92969a, e + s * 0.11, 2.1, 0, 0.069, 3.81, 0.069, 0, 0, -s * 0.079)
      if (
        d % 24 === 0 &&
        (night || city || d < 200 || d > L - 222 || track.desert) &&
        !(track.tunnels || []).some(([a, b]) => d / L > a && d / L < b)
      ) {
        part(0x737781, e + s * 0.48, 4.1, 0, 0.127, 8.2, 0.144)
        part(0x8c909b, e - 1.76 * s, 8.12, 0, 4.68, 0.098, 0.101)
        light(0xfffdf9, e - 3.72 * s, 8, 0, 1.23, 0.22, 1.68, 0.33, 0, -0.26 * s)
        light(0xb8dcff, e - 3.72 * s, 7.99, 0, 1.03, 0.047, 1.56)
      }
    }
  }
  for (let i = 0; i < 20; i++) {
    origin(-i * 7.5 - 5, i % 2 ? 2.54 : -2.54)
    for (let s of [-1, 1]) part(0xffffff, s * 1.25, 0.019, -1.79, 0.084, 0.013, 1.92)
    part(0xffffff, 0, 0.019, -2.74, 2.58, 0.013, 0.096)
  }
  origin(0)
  for (let j = 0; j < 48; j++)
    part(
      0xffffff,
      (((j % 24) - 11.75 + (j >= 24 ? 0.5 : 0)) * w) / 12,
      0.014,
      j >= 24 ? -0.32 : 0,
      w / 24,
      0.018,
      0.318,
    )
  for (let i = 0; i < 9; i++) {
    let d = i ? (L * i) / 9 : 6
    if ((track.tunnels || []).some(([a, b]) => d / L > a && d / L < b)) continue
    origin(d)
    for (let s of [-1, 1]) part(0x414353, s * (limit + 0.17), 3.22, 0, 0.46, 6.52, 0.451)
    part(0x282e40, 0, 5.97, 0, limit * 2 + 0.81, 1.82, 0.81)
    light(i % 2 ? 0x70e2ff : 0xff2642, 0, 5.07, 0.41, limit * 2, 0.055, 0.05)
    place(plane(pits, i % 2 ? sign : clockBoard, 0, 0, 0, min(17, limit * 2), 1.68), d - 0.44, 0, 5.989)
  }
  const bulbs = []
  for (let i = -2; i <= 2; i++) {
    let lamp = lit(0x34111a)
    bulbs.push(lamp)
    place(oval(scene, lamp, 0, 0, 0, 0.231, 0.231, 0.131), 5.87, i * 0.59, 4.58)
  }
  origin(6)
  part(0x151620, 0, 4.578, 0, 3.49, 0.72, 0.188)
  // Pit complex, individual garage doors and illuminated hospitality decks
  for (let j = 0; j < 10; j++) {
    let d = 88 - 22 * j,
      x = -(limit + 8.9),
      col = teams[j][1]
    origin(d, x)
    part(0x434654, 0, 4.2, 0, 13, 9.3, 22.07)
    for (let k = 0; k < 3; k++) {
      part(0x1f2c3b, 6.64, 1.74, (k - 1) * 7, 1, 3.4, 6.48)
      part(col, 7.17, 3.32, (k - 1) * 7, 0.17, 0.56, 6.48)
      for (let a = 0; a < 9; a++) part(0x566270, 7.17, 0.29 + a * 0.32, (k - 1) * 7, 0.045, 0.025, 6.41)
    }
    for (let l of [4, 7, 10]) {
      part(0xd6d2c8, 4, l, 0, 7.92, 0.261, 22)
      light(0xffe6c1, 7.96, l - 0.159, 0, 0.07, 0.092, 21.98)
      if (l === 10) continue
      for (let k = 0; k < 11; k++)
        part(k % 3 ? 0x30435a : 0x6e757f, 6.93, l + 1.51, (k - 5) * 2, 0.171, 2.61, 1.896)
    }
    light(col, 7.92, 10.26, 0, 0.168, 0.34, 22)
    place(
      plane(pits, label(teams[j][0].toUpperCase(), '#fff', col, 6), 0, 0, 0, 9, 1.42),
      d,
      x + 8,
      5.42,
    ).rotateY(PI / 2)
  }
  function stand(d, s) {
    origin(d, s * (limit + 4))
    part(0x343646, s * 6.7, 3.38, 0, 1.9, 6.8, 41)
    for (let i = 0; i < 11; i++) {
      let a = i * 0.83,
        b = 1.86 + i * 0.597
      part(0x868a94, s * (a - 1.1), b * 0.5, 0, 1, b, 40.86)
      for (let section = -1; section <= 1; section++) {
        const z = section * 13.45
        part(0x192132, s * (a - 1.04), b + 0.17, z, 0.18, 0.34, 12.06)
        part(0x334964, s * (a - 1.08), b + 0.36, z, 0.42, 0.084, 12.22)
        part(0x2a3950, s * (a - 0.878), b + 0.55, z, 0.068, 0.43, 12.22, 0, 0, -s * 0.12)
      }
      for (let gap of [-6.725, 6.725]) {
        part(0xc3b8a2, (a - 1.28) * s, b + 0.148, gap, 0.33, 0.298, 1.12)
        part(0xe4c56a, (a - 1.42) * s, b + 0.301, gap, 0.056, 0.021, 1.12)
      }
      for (let j = 0; j < (Q + 1) * 9; j++) {
        const count = (Q + 1) * 9,
          jitter = r(),
          hue = r()
        const sectionSize = count / 3
        const z =
          (Math.floor(j / sectionSize) - 1) * 13.45 +
          (((j % sectionSize) + 0.5 + (jitter - 0.5) * 0.32) / sectionSize - 0.5) * 12.06
        const height = 0.88 + 0.18 * jitter
        const shirt = [
          0x9c202a, 0x18447e, 0xdfdad8, 0x232531, 0xd69537, 0x141727, 0x34716f, 0x732143, 0x818690, 0xe6e1d6,
        ][(hue * 10) | 0]
        stamp(
          people,
          shirt,
          (a - 1.04) * s,
          b,
          z,
          1,
          height,
          0.96,
          0,
          (s < 0 ? PI : 0) + (hue - 0.5) * 0.63,
          0,
          fan,
        )
      }
    }
    part(0x778390, 3.37 * s, 11.44, 0, 16, 0.22, 42, 0, 0, -s * 0.079)
    for (let k = -20; k <= 20; k += 5) {
      part(0x3e5164, 3.37 * s, 11.632, k, 16, 0.22, 0.141, 0, 0, -s * 0.079)
      part(0x78838a, 8.64 * s, 6, k, 0.234, 11, 0.233)
      part(0x697783, 2 * s, 11, k, 11, 0.19, 0.162, 0, 0, -s * 0.082)
      light(0xe4f6ff, 2 * s, 10.8, k, 10, 0.08, 0.134, 0, 0, -s * 0.082)
    }
    light(0xff2435, -4.58 * s, 12.08, 0, 0.18, 0.13, 41.96)
  }
  for (let i = -3; i < 3; i++) stand(i * 42, 1)
  for (let i = 1; i < 5; i++) stand((L * i) / 5, i % 2 ? 1 : -1)
  function cityscape() {
    for (let j = 0; j < 3; j++) {
      let t = tex(256, 512, (c) => {
        let palette = ['#ffe9b5', '#b4d7ff', '#fcbba3']
        c.fillStyle = night ? '#191c2e' : ['#ccbaa3', '#697a92', '#b2b6bf'][j]
        c.fillRect(0, 0, 256, 512)
        for (let y = 0; y < 512; y += 16) {
          c.fillStyle = night ? '#646174' : '#eee'
          c.fillRect(0, y, 256, 1)
          for (let x = 0; x < 256; x += 16) {
            c.fillStyle = night ? (r() < 0.36 ? palette[(r() * 3) | 0] : '#2c3349') : '#394357'
            c.globalAlpha = 0.38 + r() * 0.62
            c.fillRect(x + 2, y + 2, 12, 10)
            c.fillStyle = '#131b2f'
            c.fillRect(x + 2, y + 2, 2, 10)
          }
          c.globalAlpha = 1
        }
      })
      windows.push(night ? lit(0xffffff, { map: t }) : mat(0xffffff, 0.33, 0.32, { map: t }))
    }
    const neon = [0xffbf55, 0xfc2952, 0x53cafa, 0xad6dff, 0xfff1de]
    for (let i = 0; i < L - 50; i += 48) {
      for (let s of [-1, 1]) {
        let d = i + 15,
          x = s * (52 + r() * 53),
          h = 19 + r() * (night ? 132 : 51),
          c = neon[(r() * 5) | 0]
        if (track.marina && s === -1 && d > L * 0.25 && d < L * 0.68) continue
        if (!clear(d, x, 34)) continue
        origin(d, x)
        part(0x48515d, 0, -18, 0, 37, 36, 41)
        stamp(windows[(r() * 3) | 0], 0xffffff, 0, h * 0.5 - 3, 0, 32, h + 7, 36)
        part(0x48424d, 0, h + 1.41, 0, 23, 3.5, 26)
        if (night) {
          for (let j of [-1, 1]) light(c, -s * 16.1, h * 0.5, j * 17.82, 0.77, h, 0.53)
          for (let j = 0; j < 3; j++) light(c, 0, h - j * 0.88, 0, 32.4, 0.29, 36.4)
        }
        if (track.marina)
          for (let y = 3; y < h; y += 3.8) {
            part(0xf6e3db, -s * 16.42, y, 0, 2, 0.28, 36)
            part(0x707384, -s * 17.32, y + 0.89, 0, 0.088, 0.088, 36)
          }
      }
    }
  }
  function clear(d, x, dist) {
    let p = pos(d, x)
    for (let i = 0; i < n; i += 5) {
      let v = path.pts[i]
      if ((p.x - v.x) ** 2 + (p.z - v.z) ** 2 < dist * dist) return false
    }
    return true
  }
  if (city || track.desert || track.urban) cityscape()
  let rockShape = new T.IcosahedronGeometry(1, 2)
  let rp = rockShape.attributes.position
  for (let i = 0; i < rp.count; i++) {
    let x = rp.getX(i),
      y = rp.getY(i),
      z = rp.getZ(i),
      k = 1 + 0.088 * sin(12 * x + 21 * z) + 0.045 * sin(y * 13 + x * 6)
    rp.setXYZ(i, x * k * (1 - y * 0.42), y * k, z * k * (1 - y * 0.43))
  }
  rockShape.computeVertexNormals()
  // Elevated viaducts, tunnels and local landmarks
  const tunnels = track.tunnels || []
  path.tunnel = (d) => tunnels.some(([a, b]) => wrap(d) / L > a && wrap(d) / L < b)
  const baseY = min(...path.pts.map((p) => p.y)) - (track.alpine ? 85 : track.marina ? 3 : 2)
  plane(scene, track.alpine ? water : terrain, 410, baseY, 0, 4100, 4100, -PI / 2)
  if (track.alpine || track.cross || track.marina || track.hills) {
    ribbon(horizon, -limit, limit, -0.53, -0.53)
    for (let s of [-1, 1]) ribbon(horizon, s * limit, s * limit, 0, -0.55)
    for (let d = 0; d < L; d += 32) {
      origin(d)
      let h = sample(d).y - baseY
      if (track.cross && !clearUnder(d)) continue
      part(0x696b6c, 0, -h / 2, 0, 4, h, 4)
      part(0x646777, 0, -1.47, 0, limit * 1.6, 2, 4.16)
    }
  }
  function clearUnder(d) {
    let a = sample(d)
    return !path.pts.some((v, i) => i % 4 === 0 && v.y < a.y - 5 && (a.x - v.x) ** 2 + (a.z - v.z) ** 2 < 625)
  }
  for (let [a, b] of tunnels) {
    let from = Math.floor(n * a),
      to = Math.floor(n * b)
    ribbon(horizon, -limit - 0.5, limit + 0.5, 6.96, 6.96, 1, from, to)
    for (let s of [-1, 1]) ribbon(horizon, s * (limit + 0.22), s * (limit + 0.28), 0, 7, 1, from, to)
    for (let d = a * L; d < b * L; d += 7) {
      origin(d)
      for (let s of [-1, 1]) {
        light(0xffdf9a, s * 5, 6.82, 0, 0.26, 0.1, 5.86)
        part(0x343038, s * (limit - 0.11), 4, 0, 0.35, 6.2, 0.26)
      }
    }
  }
  if (track.hills || track.marina || track.forest) {
    for (let i = 0; i < 76; i++) {
      let a = (i * tau) / 76,
        h = (track.alpine ? 426 : track.hills ? 211 : track.marina ? 156 : 65) * (0.51 + r())
      mtrx.makeTranslation(500 + 1380 * cos(a), baseY, 1380 * sin(a))
      stamp(
        plain,
        track.alpine ? 0x637487 : 0x445b4d,
        0,
        h * 0.88 - 38,
        0,
        254,
        h,
        239,
        0,
        a,
        0.13,
        rockShape,
      )
      if (track.alpine)
        stamp(plain, 0xe6e5ec, 0, h * 1.57 - 32, 0, 143, h * 0.32, 143, 0.05, a, 0.18, rockShape)
    }
  }
  if (track.marina) {
    // Restrict the sea to the waterfront. Place the city on the opposite bank.
    let first = Math.floor(0.29 * n),
      last = Math.floor(0.68 * n)
    let shore = ribbon(water, -limit, -108, 0, 0, 49, first, last),
      arr = shore.geometry.attributes.position
    for (let i = 0; i < arr.count; i++) arr.setY(i, baseY + 0.81)
    arr.needsUpdate = true
    shore.geometry.computeVertexNormals()
    for (let s of [-1, 1]) {
      let a =
        s === 1
          ? [[0, n]]
          : [
              [0, first],
              [last, n],
            ]
      for (let [i, j] of a) ribbon(terrain, s * limit, s * 38, -0.13, -2.36, 26, i, j)
    }
    for (let d = L * 0.29; d < L * 0.68; d += 48) {
      if (!clear(d, -33, 23)) continue
      origin(d, -33)
      let h = baseY - sample(d).y + 0.81
      stamp(plain, 0xdce9ec, 0, h + 0.5, 0, 6.4, 2.1, 17, 0, 0, 0, leaf)
      part(0x293d54, 0, h + 2.24, 2, 9, 2.63, 19)
      for (let j = 0; j < 3; j++) {
        part(0xeeeeeb, 0, h + 2.91 + j * 1.6, 2, 10 - j * 2, 0.68, 22 - j * 4)
        part(0x586579, 0, h + 3.46 + j * 1.6, 2, 8 - j * 2, 0.71, 17 - j * 4)
      }
      part(0xf8fafb, 0, h + 10, 1, 0.173, 14, 0.18)
      light(0xff4333, 0, h + 17, 1, 0.32, 0.4, 0.32)
    }
  }
  if (track.alpine) {
    // Continuous rock shelf supports the climbing section.
    let rock = mat(0x958877, 0.9, 0, { map: grit, normalMap: normal })
    ribbon(terrain, limit, 106, -0.05, -1.7, 30)
    ribbon(rock, limit, limit, -0.25, -225, 42)
    for (let d = 0; d < L; d += 20) {
      if (!clear(d, 62, 47)) continue
      origin(d, 62)
      stamp(plain, 0x69716c, 0, -12, 0, 38, 28 + r() * 43, 36, 0, r() * 0.3, 0.1, rockShape)
    }
    for (let d = L * 0.36; d < L * 0.42; d += 4) {
      origin(d, -39)
      let h = sample(d).y - baseY + 42
      stamp(plain, 0x535f65, -16, -h * 0.29, 0, 19, h * 0.734, 11, 0, 0, 0, rockShape)
      for (let j = 0; j < 4; j++)
        light(j % 2 ? 0xa9dcea : 0xe6f7ff, 5 + r() * 1.7, -h * 0.5 + 43, j, 0.83, h + 4, 0.91, 0, 0, 0.045)
    }
  }
  // Irregular, layered branch skirts interrupt the outline against the sky.
  const pine = surface(10, 12, (u, v) => {
    const a = tau * v,
      j = Math.round(v * 12) % 12,
      k = Math.round(u * 10)
    let radius = (1 - u * 0.91) * (k % 2 ? 0.54 : 1) * (0.78 + 0.18 * sin(137 * j + 51 * k))
    return [radius * cos(a), u - 0.5 + 0.036 * sin(31 * j + k), radius * sin(a)]
  })
  let foliage = new T.IcosahedronGeometry(1, 1)
  let fp = foliage.attributes.position
  for (let i = 0; i < fp.count; i++) {
    let x = fp.getX(i),
      y = fp.getY(i),
      z = fp.getZ(i),
      k = 1 + 0.151 * cos(17 * x + 12 * y + 3 * z)
    fp.setXYZ(i, x * k, y * k, z * k)
  }
  foliage.computeVertexNormals()
  const bark = mat(0xffffff, 0.935, 0, { map: grit, side: T.DoubleSide })
  bark.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 branch;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nbranch=position;')
    shader.fragmentShader =
      'varying vec3 branch;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb*=clamp(.97+branch.y*.81,.38,1.63);',
      )
  }

  for (let d = 165; d < L - 178; d += track.forest ? 3.9 : track.field ? 11 : 21) {
    for (let s of [-1, 1]) {
      if (track.cross && sample(d).y > 2.5) continue
      if ((track.alpine && s < 0) || (track.marina && s < 0 && d > L * 0.25 && d < L * 0.71)) continue
      let x = s * (limit + 4 + r() * (track.cross ? 5 : track.forest ? 32 : 16))
      if (!clear(d, x, limit + 4)) continue
      origin(d, x)
      let h = 4 + r() * 8
      if (city || track.desert) {
        part(0x735640, 0, h / 2 - 2, 0, 0.38, h + 4, 0.393)
        part(0x666569, 0, -3.1, 0, 2.8, 6.62, 2.8)
        for (let k = 0; k < 11; k++) {
          let a = k * 0.571
          stamp(
            plain,
            k % 2 ? 0x31582f : 0x52773c,
            1.07 * cos(a),
            h + 0.21,
            1.07 * sin(a),
            1.55,
            0.14,
            0.53,
            0,
            -a,
            0.27 + 0.13 * sin(k),
            leaf,
          )
          stamp(
            plain,
            0x356433,
            2.77 * cos(a),
            h + 0.12,
            2.77 * sin(a),
            1.15,
            0.12,
            0.43,
            0,
            -a,
            -0.54 + 0.12 * sin(k),
            leaf,
          )
        }
      } else {
        part(0x594532, 0, h * 0.31 - 3, 0, 0.421, h * 0.82 + 6, 0.398)
        for (let k = 0; k < (Q > 1 ? 3 : 2); k++) {
          let conifer = track.hills || track.cross
          stamp(
            bark,
            [0x3e673c, 0x647d36, 0x819145, 0x385d35][(r() * 4) | 0],
            r() * 1.52,
            h * (0.58 + k * 0.16),
            r() * 1.69,
            h * (conifer ? 0.35 - k * 0.059 : 0.39 - k * 0.059),
            h * (conifer ? 0.87 : 0.33),
            h * (0.36 - k * 0.053),
            0,
            r() * 4,
            0.09,
            conifer ? pine : foliage,
          )
        }
        stamp(bark, 0x425931, 0, -1.34, 0, 3.15, 2.25, 3, 0, 0, 0, leaf)
      }
    }
  }
  // Marshals, braking boards, safety tyres, track cameras and service vans
  let marker = [150, 100, 50].map((x) => label(String(x), '#181826', '#ffffff', 2)),
    lastTurn = -400
  const flag = mat(0xffffff, 0.66, 0, { side: T.DoubleSide })
  flag.onBeforeCompile = (s) => {
    s.uniforms.clock = clock
    s.vertexShader =
      'uniform float clock;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.z+=.105*sin(clock*4.+position.x*5.)*(position.x+.5);',
      )
  }
  let cloth = new T.PlaneGeometry(1, 1, 12, 2)
  for (let d = 6; d < L; d += 15) {
    let k = sample(d).k
    if (abs(k) > 0.009 && d > lastTurn + 200) {
      lastTurn = d
      for (let i = 0; i < 3; i++) {
        let b = d - 150 + 50 * i
        place(plane(pits, marker[i], 0, 0, 0, 1.67, 0.88), b, -Math.sign(k) * (limit - 0.19), 2.7)
      }
    }
    if (abs(k) > 0.008) {
      origin(d)
      for (let i = 0; i < 6; i++)
        stamp(
          plain,
          i % 2 ? 0xc52c35 : 0xeee9e7,
          -Math.sign(k) * (limit + 0.67),
          0.665,
          i * 1.15,
          0.62,
          1.37,
          0.62,
          0,
          0,
          0,
          cylinder,
        )
    }
    if ((d - 6) % 120 === 0) {
      let x = limit + 1.41
      origin(d, x)
      part(0x6d727a, 0, 3.4, 0, 0.094, 6.8, 0.093)
      stamp(flag, teams[Math.floor(d / 120) % 10][1], 1.22, 5.94, 0, 2.44, 1.25, 2, 0, 0, 0, cloth)
      part(0xff642b, 0.64, 1.2, 0, 0.48, 1.21, 0.47)
      part(0xf1dfd7, 0.64, 1.995, 0, 0.31, 0.32, 0.3)
      part(0x262733, -0.18, 3.88, 0, 0.54, 0.51, 0.979, 0.27, -0.28)
    }
    if ((d - 6) % 600 === 0 && d > 200 && d < L - 180) {
      origin(d, -limit - 4.9)
      part(0xf8f8f6, 0, 1.15, 0, 2.4, 1.88, 5.5)
      part(0x334054, 0, 1.61, -1.81, 2.49, 0.62, 1.54)
      light(0xff8e15, 0, 2.2, 0, 1.29, 0.21, 0.56)
      for (let x of [-1.12, 1.12])
        for (let z of [-1.63, 1.63])
          stamp(plain, 0x222228, x, 0.465, z, 0.521, 0.31, 0.521, 0, 0, 1.57, cylinder)
    }
  }

  if (track.name === 'Las Vegas') {
    origin(240, -75)
    for (let j = 0; j < 32; j++) {
      let y = j * 4,
        k = 3 + 30 * (1 - j / 32) ** 3
      for (let s of [-1, 1])
        for (let f of [-1, 1]) {
          light(0xffb451, s * k, y, f * k, 2.4, 6, 2.4, 0, 0, s * 0.14)
          light(0xf67b36, s * k, y, 0, 1, 0.41, 2 * k)
        }
    }
    light(0xffe7a5, 0, 135, 0, 0.6, 28, 0.6)
  }
  function wheel(d, x) {
    origin(d, x)
    for (let i = 0; i < 120; i++) {
      let a = (tau * i) / 120
      light(i % 6 ? 0x92beff : 0xff5fc6, 0, 46 + 39 * cos(a), 39 * sin(a), 0.733, 0.563, 2.21, a)
      if (i % 5 === 0) {
        light(0x8255df, 0, 46 + 19 * cos(a), 19 * sin(a), 0.118, 39, 0.117, a)
        part(0xc74366, 0, 46 + 39 * cos(a), 39 * sin(a), 3, 2, 3)
      }
    }
    for (let s of [-1, 1]) part(0xd8d6e5, 0, 22, 10 * s, 2, 53, 2, -s * 0.413)
  }
  if (track.name === 'Las Vegas' || track.name === 'Suzuka') wheel(191, 61)
  const chunks = []
  for (let { m, g, items } of batches.values()) {
    let cells = new Map()
    for (let item of items) {
      let e = item[0].elements,
        extent = m === people ? 42 : 174,
        key = items.length < 400 ? 'global' : Math.floor(e[12] / extent) + ',' + Math.floor(e[14] / extent)
      if (!cells.has(key)) cells.set(key, [])
      cells.get(key).push(item)
    }
    for (let [cell, list] of cells) {
      let items = list
      let obj = new T.InstancedMesh(g, m, items.length)
      items.forEach(([a, c], i) => {
        obj.setMatrixAt(i, a)
        obj.setColorAt(i, c)
      })
      if (cell !== 'global') {
        obj.computeBoundingSphere()
        let distant = null
        if (m === people) {
          distant = new T.InstancedMesh(distantFan, m, items.length)
          distant.instanceMatrix = obj.instanceMatrix
          distant.instanceColor = obj.instanceColor
          distant.boundingSphere = obj.boundingSphere.clone()
          scene.add(distant)
        }
        chunks.push([
          obj,
          m === people ? 142 + Q * 42 : m === bark ? 180 + Q * 41 : m === plain ? 256 + Q * 64 : 405 + Q * 77,
          distant,
        ])
      }
      obj.receiveShadow = m === plain
      if (guideColor.includes(m)) guide.add(obj)
      else scene.add(obj)
    }
  }
  const glare = radial([
    [0, '#fff'],
    [0.12, '#e4f2ff85'],
    [0.39, '#bacfff26'],
    [1, '#e0eaff00'],
  ])
  let glowPos = []
  for (let d = 0; d < L; d += 24)
    if (night || city || d < 200 || d > L - 222 || track.desert)
      for (let s of [-1, 1]) glowPos.push(pos(d, (limit - 3.72) * s, 7.88))
  let glow = new T.Points(
    new T.BufferGeometry().setFromPoints(glowPos),
    new T.PointsMaterial({
      map: glare,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      size: 9,
      opacity: night ? 0.9 : 0.32,
    }),
  )
  scene.add(glow)
  let rainG = new T.BufferGeometry(),
    rainArray = new Float32Array(3 * (450 + Q * 380))
  for (let i = 0; i < rainArray.length; i += 3) {
    rainArray[i] = r() * 30 - 15
    rainArray[i + 1] = r() * 16
    rainArray[i + 2] = r() * 30 - 15
  }
  rainG.setAttribute('position', new T.BufferAttribute(rainArray, 3))
  const rainTex = tex(32, 64, (c) => {
    let g = c.createLinearGradient(0, 0, 0, 64)
    g.addColorStop(0, '#ffffff00')
    g.addColorStop(1, '#ffffffff')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(20, 0)
    c.lineTo(15, 64)
    c.lineTo(11, 64)
    c.closePath()
    c.fill()
  })
  let rain = new T.Points(
    rainG,
    new T.PointsMaterial({
      map: rainTex,
      color: 0xdbecff,
      size: 0.276,
      opacity: 0.72,
      transparent: true,
      depthWrite: false,
    }),
  )
  scene.add(rain)
  rain.material.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock
    shader.vertexShader =
      'uniform float clock;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.y=mod(position.y-clock*18.,16.); transformed.x+=.12*transformed.y;',
      )
  }
  const sprayTex = radial([
    [0, '#ffffffaa'],
    [1, '#ffffff00'],
  ])
  let spray = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({ map: sprayTex, transparent: true, opacity: 0.22, size: 0.82, depthWrite: false }),
  )
  let plume = new T.BufferAttribute(new Float32Array(20 * (12 + Q * 7) * 3), 3)
  spray.geometry.setAttribute('position', plume)
  spray.frustumCulled = false
  scene.add(spray)
  function update(cam, d, time, wetness = 0, amount = 0, start = 0, cars = []) {
    spray.visible = wetness > 0.09
    if (spray.visible) {
      let i = 0
      for (let a of cars) {
        if (a.v < 9 || abs(wrap(a.d - d + L / 2) - L / 2) > 90) continue
        for (let j = 0; j < 12 + Q * 7; j++) {
          let t = (time * 2 + j * 0.197) % 1
          let p = pos(
            a.d - 2 - t * min(11, a.v * 0.17),
            a.x + (j % 2 ? 1 : -1) * (0.73 + t * sin(j * 91)),
            0.15 + t * (1 + sin(j * 3.13)),
          )
          plume.setXYZ(i++, ...p.toArray())
        }
      }
      plume.needsUpdate = true
      spray.geometry.setDrawRange(0, i)
      spray.material.opacity = wetness * 0.31
    }
    for (let [obj, range, distant] of chunks) {
      let b = obj.boundingSphere
      const dist2 = b.center.distanceToSquared(cam.position)
      obj.visible = dist2 < (range + b.radius) ** 2
      if (distant) {
        distant.visible = obj.visible && dist2 > (40 + Q * 11 + b.radius) ** 2
        if (distant.visible) obj.visible = false
      }
    }
    water.normalMap.offset.set(time * 0.073, time * 0.04)
    let target = pos(d),
      evening = weather === 7 || weather === 8 || (!weather && track.desert),
      nightNow = !weather && track.desert ? clamp(time / 110) : night
    let cloud = weather === 1 ? -0.22 : weather === 3 || weather === 6 ? 0.87 : amount,
      fog = weather === 6
    if (amount > 0.02) hemi.color.setHex(0xb9c4dc)
    clock.value = time
    darkness.value = nightNow
    wet.value = wetness
    let un = sky.material.uniforms
    un.night.value = nightNow
    un.cloud.value = cloud
    un.sunset.value = evening ? 1 : 0
    un.clock.value = time
    sky.position.copy(cam.position)
    scene.fog.color
      .setHex(evening ? 0xffad81 : cloud > 0.45 ? 0xa4adbd : 0xc3deef)
      .lerp(new T.Color(0x191934), nightNow)
    scene.fog.density = fog ? 0.012 : track.alpine ? 0.00061 : 0.00157 + amount * 0.003 + 0.00038 * (4 - Q)
    hemi.intensity = 1.7 - 0.41 * nightNow
    sun.intensity = mix(3.13 - cloud * 1.93, 2.27, nightNow)
    sun.position.copy(target).add(V(weather === 7 ? -19 : 14, evening ? 9 : 31, -18))
    sun.target.position.copy(target)
    sun.color.setHex(evening ? 0xffb788 : nightNow > 0.7 ? 0xf1edff : 0xfff5e1)
    scene.environmentIntensity = nightNow ? 1.54 : 1.04
    if (path.tunnel(d)) {
      sun.intensity = 0.32
      hemi.intensity = 0.71
      scene.environmentIntensity = 0.58
    }
    bulbs.forEach((b, i) => b.color.setHex(start > i ? 0xff1525 : 0x340b0b))
    rain.visible = amount > 0.03 && !path.tunnel(d)
    if (rain.visible) {
      rain.position.copy(cam.position)
      rain.position.y -= 8
      rainG.setDrawRange(0, Math.floor((amount * rainArray.length) / 3))
    }
  }
  return { scene, update, guide }
}
