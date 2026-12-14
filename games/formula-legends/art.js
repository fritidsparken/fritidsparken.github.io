import * as T from '../prince-of-persia/vendor/three.module.js'
export { T }
export const PI = Math.PI,
  tau = 2 * PI,
  { sin, cos, abs, min, max, sqrt } = Math,
  clamp = (a, b = 0, c = 1) => max(b, min(c, a)),
  mix = (a, b, u) => a + (b - a) * u,
  V = (...a) => new T.Vector3(...a)
export const random = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
export const mat = (color, roughness = 0.55, metalness = 0, props = {}) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, ...props }),
  lit = (color, props = {}) => new T.MeshBasicMaterial({ color, ...props })
export function put(p, o, x = 0, y = 0, z = 0) {
  p.add(o)
  o.position.set(x, y, z)
  return o
}
export const group = (p, ...v) => put(p, new T.Group(), ...v)
export function mesh(p, g, m, ...v) {
  let o = put(p, new T.Mesh(g, m), ...v)
  o.receiveShadow = true
  return o
}
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 32, 20),
  rod = new T.CylinderGeometry(1, 1, 1, 10)
export function size(o, ...a) {
  o.scale.set(...a)
  return o
}
export const box = (p, m, x, y, z, w, h, d) => size(mesh(p, cube, m, x, y, z), w, h, d),
  oval = (p, m, x, y, z, w, h, d) => size(mesh(p, ball, m, x, y, z), w, h, d)
export function bar(p, m, a, b, r) {
  let d = V(...b).sub(V(...a)),
    o = size(
      mesh(
        p,
        rod,
        m,
        ...V(...a)
          .addScaledVector(d, 0.5)
          .toArray(),
      ),
      r,
      d.length(),
      r,
    )
  o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize())
  return o
}
export function pipe(p, m, a, r) {
  return mesh(p, new T.TubeGeometry(new T.CatmullRomCurve3(a.map((e) => V(...e))), 32, r, 10), m)
}
export function plane(p, m, x, y, z, w, h, rx = 0, ry = 0) {
  let a = mesh(p, new T.PlaneGeometry(w, h), m, x, y, z)
  a.rotation.set(rx, ry, 0, 'YXZ')
  return a
}
export function tex(w, h, draw, srgb = true) {
  let a = document.createElement('canvas')
  a.width = w
  a.height = h
  draw(a.getContext('2d'), w, h)
  let t = new T.CanvasTexture(a)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}
export function radial(col) {
  return tex(128, 128, (c) => {
    let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (let [x, v] of col) g.addColorStop(x, v)
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}
export function label(str, fg = '#fff', bg = '', ratio = 4) {
  let t = tex(512, Math.round(512 / ratio), (c, w, h) => {
    if (bg) {
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
    }
    c.fillStyle = fg
    c.font = 'italic 1000 ' + h * 0.83 + 'px Arial,sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(str, w * 0.48, h * 0.54, w * 0.91)
  })
  return lit(0xffffff, { map: t, alphaTest: 0.4, side: T.DoubleSide })
}
export function geo(pos, idx, uv) {
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
export function surface(n, k, fn, flip = false) {
  let pos = [],
    uv = [],
    idx = []
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= k; j++) {
      let a = i * (k + 1) + j,
        b = a + k + 1,
        u = i / n,
        v = j / k
      pos.push(...fn(u, v))
      uv.push(u, v)
      if (i < n && j < k)
        idx.push(...(flip ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1]))
    }
  return geo(pos, idx, uv)
}
// Bake fixed subassemblies into one indexed buffer per finish.
export function bake(root, shadow = false) {
  root.updateWorldMatrix(true, true)
  let inv = root.matrixWorld.clone().invert(),
    bins = new Map()
  root.traverse((o) => {
    if (!o.isMesh) return
    let g = o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)),
      m = o.material
    if (!bins.has(m)) bins.set(m, { p: [], n: [], u: [], i: [] })
    let { p, n, u, i } = bins.get(m),
      s = p.length / 3
    for (let [dest, src] of [
      [p, g.attributes.position],
      [n, g.attributes.normal],
      [u, g.attributes.uv],
    ])
      for (let x of src.array) dest.push(x)
    if (g.index) for (let x of g.index.array) i.push(x + s)
    else for (let j = s; j < p.length / 3; j++) i.push(j)
  })
  root.clear()
  for (let [m, { p, n, u, i }] of bins) {
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(u, 2))
    g.setIndex(i)
    mesh(root, g, m).castShadow = shadow
  }
}
export function dispose(root, keep = new Set()) {
  root.traverse((o) => {
    if (o.isInstancedMesh) o.dispose()
    if (!o.isMesh && !o.isPoints && !o.isSprite) return
    if (![cube, ball, rod].includes(o.geometry) && !keep.has(o.geometry)) o.geometry.dispose()
    let m = o.material
    if (!m || keep.has(m)) return
    for (let t of Object.values(m)) if (t?.isTexture && !keep.has(t)) t.dispose()
    m.dispose()
  })
  root.removeFromParent()
}
export function environment(night) {
  let t = tex(1024, 512, (c, w, h) => {
    let g = c.createLinearGradient(0, 0, 0, h)
    for (let [p, v] of [
      [0, night ? '#273358' : '#69a0dc'],
      [0.47, night ? '#536582' : '#e4f6ff'],
      [0.5, '#27242c'],
      [1, '#595762'],
    ])
      g.addColorStop(p, v)
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 3 ? '#fff' : '#ffe6ca'
      c.fillRect(64 * i, 185 + (i % 3) * 16, 51, 13)
      c.fillRect(64 * i, 235, 5, 20)
    }
    c.fillStyle = 'white'
    c.fillRect(0, 100, w, 26)
    c.fillRect(0, 162, w, 4)
  })
  t.mapping = T.EquirectangularReflectionMapping
  return t
}
