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
} from './art.js'
export const teams = [
  ['Veloce', '#d30d20', '#ffecc7', 'V /', 'Luca Costa', 'Alva Berg', 27, 12, 'STRADA'],
  ['Nyström', '#003d81', '#00f0ea', 'N∕', 'Max Dahl', 'Mira Ås', 7, 18, 'ISVIND'],
  ['Solaire', '#ff7905', '#251842', 'S°', 'Zoé Vidal', 'Jules Roy', 88, 29, 'LUMI'],
  ['Kumo', '#f4f5fa', '#e82344', '◎', 'Ren Sato', 'Yui Ito', 3, 61, 'KAZE'],
  ['Iris', '#702de5', '#f7aaff', 'I⋮', 'Liv West', 'Leo Klein', 43, 56, 'AURORA'],
  ['Arden', '#006252', '#d4fe47', 'Λ', 'Ada Knox', 'Sam Reed', 8, 20, 'BRIAR'],
  ['Volt', '#f4ce14', '#1e2133', 'ϟ', 'Noah Park', 'Elin Ek', 14, 5, 'KINETIK'],
  ['Maré', '#04bee6', '#f5fbff', 'M≋', 'Bia Lima', 'Nico Sol', 34, 95, 'OCEAN'],
  ['Onyx', '#222733', '#efaf59', '◆', 'Zara Ali', 'Jim Frost', 16, 9, 'EMBER'],
  ['Lyra', '#e61975', '#b6ecff', 'L+', 'Ana Vega', 'Eli King', 22, 77, 'PRISM'],
]
export const team = (id) => teams[id >> 1],
  driver = (id) => team(id)[4 + (id % 2)],
  number = (id) => team(id)[6 + (id % 2)]
const cf = tex(128, 128, (c) => {
  for (let i = 0; i < 32; i++)
    for (let j = 0; j < 32; j++) {
      c.fillStyle = ['#181b21', '#30343a', '#353940', '#191d22'][(i + j) % 4]
      c.fillRect(4 * i, 4 * j, 4, 4)
    }
})
cf.repeat.set(7, 4)
const grain = tex(
  256,
  256,
  (c) => {
    let r = random(124)
    for (let i = 0; i < 65536; i++) {
      let a = 105 + r() * 95 + sin((i % 256) * 1.6) * 12
      c.fillStyle = 'rgb(' + [a, a, a] + ')'
      c.fillRect(i % 256, i >> 8, 1, 1)
    }
  },
  false,
)
const carbon = mat(0xffffff, 0.48, 0.25, { map: cf, side: T.DoubleSide }),
  dark = mat(0x10121a, 0.43, 0.3, { side: T.DoubleSide }),
  black = mat(0x050608, 0.88),
  alloy = mat(0xb5b5b7, 0.25, 0.94),
  gold = mat(0xf4a52e, 0.16, 0.8),
  red = lit(0xff1624),
  white = lit(0xffffef)
const ao = radial([
  [0, '#000'],
  [0.56, '#000b'],
  [1, '#0000'],
])
export const shared = new Set([carbon, dark, black, alloy, gold, red, white, cf, grain, ao])
const pow = (v, e) => Math.sign(v) * abs(v) ** e
export function car(id, detail = true, ghost = false) {
  let root = new T.Group(),
    body = group(root),
    fixed = group(body),
    [name, base, accent, logo, , , , , sponsor] = team(id)
  let paint = new T.MeshPhysicalMaterial({
      color: base,
      metalness: 0.46,
      roughness: 0.245,
      clearcoat: 1,
      clearcoatRoughness: 0.14,
      side: T.DoubleSide,
    }),
    trim = mat(accent, 0.24, 0.35, { side: T.DoubleSide })
  let tyre = mat(0x27272c, 0.92, 0.035, { roughnessMap: grain, bumpMap: grain, bumpScale: 0.0018 }),
    wheels = []
  const n = detail ? 40 : 12
  // Sections are z, height, half-width, half-height, lateral centre.
  function loft(p, m, rows, exp = 0.72) {
    let a = new T.CatmullRomCurve3(
        rows.map(([z, y, w]) => V(z, y, w)),
        false,
        'catmullrom',
        0.38,
      ),
      b = new T.CatmullRomCurve3(
        rows.map((r) => V(r[3], r[4] || 0, 0)),
        false,
        'catmullrom',
        0.38,
      )
    let point = (u, v) => {
      let { x: z, y, z: w } = a.getPoint(u),
        { x: h, y: dx } = b.getPoint(u)
      return [dx + w * pow(cos(v * tau), exp), y + h * pow(sin(v * tau), exp), z]
    }
    let g = surface(detail ? rows.length * 6 : rows.length * 2, n, point, true)
    mesh(p, g, m)
    return point
  }
  const stripe = (f, start, width, m = trim) =>
    mesh(
      fixed,
      surface(
        64,
        3,
        (u, v) => {
          let [x, y, z] = f(u, start + width * v)
          return [x, y + 0.002, z]
        },
        true,
      ),
      m,
    )
  let nose = loft(
    fixed,
    paint,
    [
      [-2.97, 0.145, 0.004, 0.004],
      [-2.932, 0.156, 0.105, 0.05],
      [-2.63, 0.196, 0.122, 0.075],
      [-2.11, 0.29, 0.135, 0.101],
      [-1.53, 0.39, 0.166, 0.122],
      [-1.1, 0.42, 0.225, 0.147],
      [-0.69, 0.418, 0.308, 0.187],
      [-0.5, 0.36, 0.33, 0.173],
      [-0.36, 0.27, 0.325, 0.15],
    ],
    0.57,
  )
  stripe(nose, 0.245, 0.01)
  if (id % 4 > 1) stripe(nose, 0.29, 0.024)
  loft(fixed, carbon, [
    [-1.55, 0.29, 0.128, 0.09],
    [-0.76, 0.257, 0.29, 0.196],
    [0.49, 0.28, 0.37, 0.231],
    [1.35, 0.24, 0.2, 0.16],
    [2.12, 0.21, 0.115, 0.116],
  ])
  loft(fixed, paint, [
    [0.108, 0.58, 0.21, 0.14],
    [0.24, 0.634, 0.299, 0.228],
    [0.414, 0.675, 0.283, 0.279],
    [0.63, 0.619, 0.271, 0.266],
    [1.12, 0.489, 0.216, 0.224],
    [1.7, 0.392, 0.133, 0.122],
    [2.03, 0.37, 0.093, 0.083],
  ])
  let air = loft(fixed, paint, [
    [0.154, 0.898, 0.104, 0.09],
    [0.233, 0.88, 0.132, 0.137],
    [0.55, 0.832, 0.117, 0.141],
    [1.2, 0.683, 0.064, 0.148],
    [1.62, 0.592, 0.023, 0.131],
    [1.83, 0.531, 0.007, 0.08],
  ])
  stripe(air, 0.21, 0.08)
  oval(fixed, black, 0, 0.892, 0.15, 0.089, 0.079, 0.014)
  bar(fixed, carbon, [0, 0.991, 0.31], [0, 1.076, 0.31], 0.021)
  oval(fixed, id % 2 ? trim : dark, 0, 1.07, 0.31, 0.141, 0.02, 0.031)
  oval(fixed, carbon, 0, 0.498, -0.057, 0.278, 0.131, 0.263)
  oval(fixed, black, 0, 0.465, -0.145, 0.306, 0.102, 0.434)
  let badge = label(String(number(id)), id >> 1 === 3 ? '#111' : '#fff', '', 1.45),
    brand = label(sponsor),
    word = label(name.toUpperCase()),
    emblem = label(logo, '#fff', '', 1.4)
  for (let s of [-1, 1]) {
    bar(fixed, carbon, [s * 0.487, 0.424, -0.49], [s * 0.487, 0.094, -0.458], 0.046)
    for (let x of [0.32, 0.71]) box(fixed, dark, s * x, 0.143, -2.719, 0.009, 0.122, 0.09).rotation.x = 0.64
  }
  plane(fixed, badge, 0, 0.431, -2.14, 0.249, 0.228, -PI / 2 - 0.238).rotateZ(PI)
  plane(fixed, emblem, 0, 0.581, -1.43, 0.155, 0.112, -PI / 2 - 0.17).rotateZ(PI)
  let sideMat = lit(0xffffff, {
    map: tex(512, 512, (c) => {
      c.fillStyle = '#191920'
      c.fillRect(0, 0, 512, 512)
      c.translate(256, 256)
      for (let [r, col, w] of [
        [246, '#313138', 3],
        [229, '#eb333b', 8],
        [177, '#535358', 2],
        [168, '#111116', 8],
      ]) {
        c.beginPath()
        c.arc(0, 0, r, 0, tau)
        c.strokeStyle = col
        c.lineWidth = w
        c.stroke()
      }
      for (let str of ['V E C T O R', 'R A C I N G']) {
        c.save()
        c.rotate(-0.63)
        for (let l of str) {
          c.fillStyle = '#f8edd9'
          c.font = '900 34px Arial'
          c.fillText(l, -12, -190)
          c.rotate(0.124)
        }
        c.restore()
        c.rotate(PI)
      }
    }),
  })
  let mirrors = []
  let glass = mat('#becddf', 0.075, 0.95)
  for (let s of [-1, 1]) {
    loft(
      fixed,
      carbon,
      [
        [-0.59, 0.205, 0.165, 0.095, 0.493 * s],
        [-0.32, 0.205, 0.207, 0.142, 0.514 * s],
        [0.44, 0.165, 0.222, 0.103, 0.515 * s],
        [0.954, 0.144, 0.123, 0.064, 0.466 * s],
      ],
      0.59,
    )
    let pod = loft(
      fixed,
      paint,
      [
        [-0.697, 0.433, 0.15, 0.06, s * 0.499],
        [-0.62, 0.409, 0.248, 0.111, s * 0.528],
        [-0.455, 0.384, 0.268, 0.147, s * 0.548],
        [-0.11, 0.363, 0.275, 0.173, s * 0.553],
        [0.38, 0.314, 0.273, 0.167, s * 0.544],
        [0.71, 0.26, 0.23, 0.124, s * 0.496],
        [1.124, 0.198, 0.155, 0.083, s * 0.369],
        [1.527, 0.164, 0.1, 0.047, s * 0.251],
        [1.71, 0.15, 0.031, 0.011, s * 0.212],
      ],
      0.57,
    )
    stripe(pod, s > 0 ? 0.098 : 0.385, 0.014)
    if ((id >> 1) % 3) stripe(pod, 0.15, 0.037)
    oval(fixed, black, 0.528 * s, 0.395, -0.687, 0.21, 0.086, 0.036)
    pipe(
      fixed,
      carbon,
      [
        [0.299 * s, 0.426, -0.722],
        [0.526 * s, 0.49, -0.734],
        [0.734 * s, 0.45, -0.66],
        [0.78 * s, 0.331, -0.523],
      ],
      0.014,
    )
    plane(fixed, brand, s * 0.831, 0.344, -0.048, 0.62, 0.129, 0, (s * PI) / 2)
    plane(fixed, badge, s * 0.274, 0.679, 0.63, 0.176, 0.136, 0, (s * PI) / 2 + 0.137)
    plane(fixed, badge, s * 0.08, 0.28, -2.445, 0.132, 0.079, 0, (s * PI) / 2)
    loft(fixed, paint, [
      [-0.635, 0.432, 0.062, 0.1, 0.267 * s],
      [-0.446, 0.45, 0.066, 0.132, 0.286 * s],
      [-0.1, 0.463, 0.046, 0.109, 0.307 * s],
      [0.25, 0.515, 0.067, 0.202, 0.269 * s],
      [0.68, 0.487, 0.057, 0.161, 0.185 * s],
    ])
    pipe(
      fixed,
      carbon,
      [
        [0.225 * s, 0.647, 0.218],
        [0.32 * s, 0.755, 0.073],
        [0.349 * s, 0.786, -0.22],
        [0.262 * s, 0.794, -0.458],
        [0, 0.8, -0.539],
      ],
      0.032,
    )
    pipe(
      fixed,
      paint,
      [
        [0.225 * s, 0.665, 0.218],
        [0.32 * s, 0.778, 0.073],
        [0.349 * s, 0.81, -0.22],
        [0.262 * s, 0.818, -0.458],
        [0, 0.824, -0.539],
      ],
      0.015,
    )
    bar(fixed, carbon, [0.29 * s, 0.527, -0.547], [0.548 * s, 0.65, -0.575], 0.012)
    oval(fixed, paint, 0.544 * s, 0.651, -0.579, 0.102, 0.044, 0.055)
    oval(fixed, glass, 0.544 * s, 0.651, -0.541, 0.089, 0.033, 0.014)
    if (detail) {
      let mirror = plane(body, lit(0xffffff), s * 0.544, 0.651, -0.524, 0.164, 0.056, 0, -0.17 * s)
      mirror.visible = false
      mirrors.push(mirror)
    }
    // Ground effect floor and diffuser
    loft(
      fixed,
      carbon,
      [
        [-0.874, 0.08, 0.159, 0.024, s * 0.472],
        [-0.72, 0.079, 0.357, 0.028, s * 0.456],
        [0.25, 0.072, 0.426, 0.032, s * 0.439],
        [1.09, 0.07, 0.421, 0.03, s * 0.45],
        [1.41, 0.084, 0.257, 0.022, s * 0.32],
        [2.11, 0.214, 0.227, 0.026, s * 0.277],
      ],
      0.28,
    )
    pipe(
      fixed,
      trim,
      [
        [0.83 * s, 0.098, -0.481],
        [0.876 * s, 0.082, 0.228],
        [0.876 * s, 0.084, 1.06],
        [0.852 * s, 0.122, 1.204],
      ],
      0.009,
    )
    for (let j = 0; j < 4; j++)
      box(fixed, carbon, s * (0.113 + j * 0.123), 0.145, 1.91, 0.013, 0.162, 0.52).rotation.x = -0.19
    for (let j = 0; j < (detail ? 9 : 2); j++)
      box(
        fixed,
        dark,
        s * (0.39 - 0.012 * j),
        0.51 - 0.009 * j,
        0.19 + 0.057 * j,
        0.169,
        0.012,
        0.026,
      ).rotation.z = -0.143 * s
    // Front wing end fences and rear wing pylons
    loft(
      fixed,
      carbon,
      [
        [-3.013, 0.09, 0.013, 0.024, s * 0.971],
        [-2.863, 0.142, 0.017, 0.089, s * 0.974],
        [-2.534, 0.18, 0.017, 0.123, s * 0.975],
        [-2.398, 0.192, 0.013, 0.123, s * 0.97],
      ],
      0.46,
    )
    plane(fixed, emblem, 0.994 * s, 0.174, -2.687, 0.21, 0.146, 0, (s * PI) / 2)
    bar(fixed, carbon, [s * 0.105, 0.273, 1.9], [s * 0.105, 0.743, 1.97], 0.022)
    loft(
      fixed,
      paint,
      [
        [1.754, 0.768, 0.012, 0.045, s * 0.48],
        [1.873, 0.746, 0.018, 0.153, s * 0.496],
        [2.12, 0.719, 0.018, 0.211, s * 0.495],
        [2.25, 0.795, 0.017, 0.134, s * 0.495],
      ],
      0.5,
    )
    plane(fixed, emblem, 0.515 * s, 0.771, 2.025, 0.213, 0.15, 0, (s * PI) / 2)
    for (let z of [-1.794, 1.787]) {
      let back = z > 0,
        x = s * (back ? 0.79 : 0.822),
        w = back ? 0.399 : 0.329
      for (let h of [0.223, 0.427])
        for (let i of [-1, 1]) bar(fixed, carbon, [s * 0.094, h + 0.04, z + i * 0.367], [x, h, z], 0.017)
      bar(fixed, carbon, [s * 0.091, 0.445, z - 0.083], [x, 0.199, z], 0.022)
      bar(fixed, dark, [s * 0.07, 0.304, z + 0.216], [x, 0.338, z + 0.057], 0.014)
      let pivot = group(root, x, 0.361, z),
        wheel = group(pivot)
      wheels.push({ pivot, wheel, back })
      let path = [
        [0.219, -0.49],
        [0.298, -0.501],
        [0.343, -0.48],
        [0.357, -0.424],
        [0.36, -0.31],
        [0.361, 0.02],
        [0.36, 0.32],
        [0.357, 0.435],
        [0.344, 0.48],
        [0.303, 0.501],
        [0.219, 0.49],
      ]
      let g = new T.LatheGeometry(
        path.map(([r, a]) => new T.Vector2(r, a * w)),
        detail ? 72 : 22,
      )
      mesh(wheel, g, tyre).rotation.z = -PI / 2
      let circ = (r, m, dx) => {
        let o = mesh(wheel, new T.CircleGeometry(r, detail ? 64 : 24), m, s * dx, 0, 0)
        o.rotation.y = (s * PI) / 2
      }
      let cap = mesh(wheel, new T.CircleGeometry(0.227, 24), dark, -s * w * 0.49, 0, 0)
      cap.rotation.y = (-s * PI) / 2
      circ(0.343, sideMat, w * 0.5 + 0.002)
      circ(0.234, alloy, w * 0.5 + 0.003)
      circ(0.223, dark, w * 0.5 + 0.004)
      if (detail) {
        for (let j = 0; j < 16; j++) {
          let a = (tau * j) / 16
          bar(
            wheel,
            carbon,
            [s * w * 0.49, 0.057 * sin(a), 0.057 * cos(a)],
            [s * w * 0.525, 0.219 * sin(a + 0.18), 0.219 * cos(a + 0.18)],
            0.012,
          )
        }
        bar(pivot, alloy, [-0.07, 0, 0], [0.07, 0, 0], 0.17)
        box(pivot, trim, -s * 0.081, 0, 0.126, 0.065, 0.187, 0.055)
      }
      bar(wheel, alloy, [0, 0, 0], [s * (w * 0.5 + 0.012), 0, 0], 0.07)
      bar(wheel, gold, [s * w * 0.5, 0, 0], [s * (w * 0.5 + 0.022), 0, 0], 0.045)
      circ(0.026, black, w * 0.5 + 0.023)
      bake(wheel, detail)
    }
    if (detail) {
      bar(fixed, dark, [s * 0.127, 0.576, -0.946], [s * 0.128, 0.767, -0.906], 0.003)
      for (let j = 0; j < 6; j++) oval(fixed, alloy, s * 0.299, 0.575, -0.6 + j * 0.059, 0.006, 0.007, 0.006)
    }
  }
  bar(fixed, carbon, [0, 0.524, -0.61], [0, 0.808, -0.538], 0.022)
  for (let i = 0; i < 4; i++) {
    let g = surface(
      52,
      8,
      (u, v) => {
        let x = 2 * u - 1,
          a = abs(x)
        return [
          0.976 * x,
          0.071 + 0.048 * i + 0.041 * v * v + 0.032 * sin(a * PI * 1.03) ** 2 - 0.032 * i * (1 - a),
          -3.065 + 0.116 * i + v * 0.17 + a * a * 0.104,
        ]
      },
      true,
    )
    mesh(fixed, g, i === 1 || i === 3 ? paint : carbon)
  }
  for (let i = 0; i < 2; i++)
    mesh(
      fixed,
      surface(
        32,
        8,
        (u, v) => [
          u - 0.5,
          0.651 + i * 0.085 + 0.096 * v * v + 0.078 * (2 * u - 1) ** 6,
          1.747 + 0.15 * i + 0.266 * v,
        ],
        true,
      ),
      i ? paint : carbon,
    )
  let flap = group(body, 0, 0.834, 2.172)
  box(flap, dark, 0, 0, 0, 0.965, 0.159, 0.026)
  box(flap, trim, 0, 0.076, 0, 0.965, 0.009, 0.031)
  plane(flap, word, 0, 0, 0.016, 0.837, 0.135)
  bar(fixed, alloy, [0, 0.405, 1.85], [0, 0.405, 2.18], 0.071)
  bar(fixed, black, [0, 0.405, 2.17], [0, 0.405, 2.182], 0.064)
  box(fixed, carbon, 0, 0.187, 2.135, 0.143, 0.221, 0.1)
  bar(fixed, dark, [0, 0.213, 1.694], [0, 0.213, 2.141], 0.143)
  let lamp = box(body, red, 0, 0.218, 2.194, 0.077, 0.105, 0.019)
  if (!detail)
    fixed.traverse((o) => {
      if (o.geometry?.type === 'SphereGeometry') o.geometry = new T.SphereGeometry(1, 10, 7)
    })
  bake(fixed, detail)
  let head = group(body, 0, 0.707, -0.039)
  oval(head, paint, 0, 0, 0, 0.151, 0.169, 0.159)
  oval(head, trim, 0, -0.076, -0.031, 0.151, 0.075, 0.153)
  oval(head, black, 0, 0.005, -0.032, 0.156, 0.084, 0.164)
  oval(head, gold, 0, 0.002, -0.045, 0.154, 0.064, 0.159)
  oval(head, trim, 0, 0.084, 0.008, 0.036, 0.091, 0.143)
  for (let s of [-1, 1]) oval(head, alloy, s * 0.152, -0.007, 0, 0.007, 0.021, 0.021)
  if (!detail)
    head.traverse((o) => {
      if (o.geometry?.type === 'SphereGeometry') o.geometry = new T.SphereGeometry(1, 9, 6)
    })
  bake(head)
  let cloth = mat(base, 0.7, 0.04, { bumpMap: grain, bumpScale: 0.0011 }),
    leather = mat(0x15161e, 0.77, 0.1)
  let rack = group(body, 0, 0.589, -0.459),
    arms = [],
    screen
  if (detail) {
    box(rack, carbon, 0, 0, 0, 0.264, 0.141, 0.044)
    screen = tex(256, 128, () => {})
    plane(rack, lit(0xffffff, { map: screen }), 0, 0.01, 0.024, 0.15, 0.075)
    for (let s of [-1, 1]) {
      bar(rack, leather, [s * 0.138, -0.077, 0], [s * 0.134, 0.077, 0], 0.026)
      oval(rack, cloth, s * 0.145, 0, 0.016, 0.048, 0.067, 0.052)
      oval(rack, leather, s * 0.122, 0.021, 0.032, 0.023, 0.034, 0.023)
      oval(rack, cloth, s * 0.125, 0.023, 0.041, 0.018, 0.027, 0.02)
      oval(rack, trim, s * 0.144, -0.027, 0.058, 0.022, 0.006, 0.008)
      for (let j = 0; j < 3; j++)
        oval(rack, leather, s * (0.151 + j * 0.009), 0.007, 0.065, 0.003, 0.018, 0.004)
      for (let j = 0; j < 6; j++)
        oval(rack, [white, trim, red][j >> 1], s * (0.011 + j * 0.012), 0.062, 0.025, 0.0046, 0.0046, 0.004)
      box(rack, carbon, s * 0.127, -0.043, -0.021, 0.028, 0.097, 0.012)
      for (let j = 0; j < 4; j++) {
        oval(rack, carbon, s * 0.133, 0.037 - j * 0.018, -0.024, 0.033, 0.011, 0.021)
        oval(rack, [red, gold, white, trim][j], s * 0.101, 0.049 - j * 0.029, 0.024, 0.011, 0.011, 0.005)
      }
      let sleeve = oval(body, cloth, 0, 0, 0, 0.049, 0.051, 0.148)
      arms.push([s, sleeve])
      oval(body, paint, 0.191 * s, 0.436, -0.062, 0.083, 0.101, 0.136)
    }
  }
  if (detail)
    for (let { pivot } of wheels)
      plane(
        root,
        lit(0x000000, { map: ao, transparent: true, opacity: 0.93, depthWrite: false }),
        pivot.position.x,
        0.019,
        pivot.position.z,
        0.76,
        1.01,
        -PI / 2,
      )
  let shade = plane(
    root,
    lit(0x000000, { map: ao, transparent: true, opacity: 0.94, depthWrite: false }),
    0,
    0.022,
    -0.2,
    3.48,
    6.83,
    -PI / 2,
  )
  if (ghost) {
    let ghostMat = lit(0x69edff, { transparent: true, opacity: 0.23, depthWrite: false })
    root.traverse((o) => {
      if (o.isMesh) o.material = ghostMat
    })
    shade.visible = false
  }
  let last = '',
    compound = -1
  const stripes = ['#fc2342', '#ffd33f', '#dddfe4', '#4a9cff']
  function animate(a, cam) {
    let { roll = 0, steer = 0, v = 0, acc = 0, gear = 1, rpm = 0 } = a
    for (let { wheel, pivot, back } of wheels) {
      wheel.rotation.x = -roll
      if (!back) pivot.rotation.y = -steer * 0.36
    }
    body.rotation.z = steer * min(0.055, v * 0.001)
    body.rotation.x = -acc * 0.001
    body.position.y = (a.bounce || 0) - 0.000003 * v * v
    flap.rotation.x = a.drs ? -1.27 : 0
    lamp.visible = a.wet || acc < 0 || v < 4
    head.visible = cam !== 0
    head.rotation.set(-acc * 0.003, -steer * 0.37, steer * 0.145)
    rack.rotation.z = -steer * 1.56
    for (let [s, o] of arms) {
      let end = V(s * 0.144, 0, 0.042)
          .applyQuaternion(rack.quaternion)
          .add(rack.position),
        start = V(s * 0.202, 0.399, -0.095)
      o.position.lerpVectors(start, end, 0.5)
      o.scale.z = end.distanceTo(start) * 0.57
      o.lookAt(body.localToWorld(end))
    }
    if (screen && (cam < 2 || cam === 7) && last !== gear + ':' + Math.round(v * 3.6)) {
      last = gear + ':' + Math.round(v * 3.6)
      let c = screen.image.getContext('2d')
      c.fillStyle = '#101922'
      c.fillRect(0, 0, 256, 128)
      c.fillStyle = '#ffdd56'
      c.font = 'bold 92px Arial'
      c.fillText(gear, 8, 105)
      c.fillStyle = '#fff'
      c.font = 'bold 60px Arial'
      c.fillText(Math.round(v * 3.6), 100, 95)
      c.fillStyle = '#3dff93'
      c.fillRect(0, 0, rpm * 0.017, 11)
      screen.needsUpdate = true
    }
    if (detail && a.tyre != null && a.tyre !== compound) {
      compound = a.tyre
      let ctx = sideMat.map.image.getContext('2d')
      ctx.resetTransform()
      ctx.beginPath()
      ctx.arc(256, 256, 229, 0, tau)
      ctx.strokeStyle = stripes[compound]
      ctx.lineWidth = 9
      ctx.stroke()
      sideMat.map.needsUpdate = true
    }
    tyre.color.setScalar(0.018 + 0.021 * (a.wear || 0))
  }
  animate({}, 7)
  return { root, animate, head, mirrors }
}
// Low-detail silhouette for distant competitors.
export function distant(id) {
  let o = new T.Group(),
    m = mat(team(id)[1], 0.32, 0.42)
  let hull = mesh(
    o,
    surface(
      14,
      10,
      (u, v) => {
        let r = 0.14 + 0.61 * Math.sin(u * PI) ** 2
        return [cos(v * tau) * r, 0.295 + sin(v * tau) * (0.116 + 0.156 * sin(u * PI)), -2.92 + u * 4.99]
      },
      true,
    ),
    m,
  )
  m.side = T.DoubleSide
  box(o, carbon, 0, 0.099, 0, 1.51, 0.06, 2.8)
  box(o, carbon, 0, 0.117, -2.71, 1.94, 0.131, 0.48)
  bar(o, m, [0, 0.77, 0.13], [0, 0.27, 1.84], 0.184)
  box(o, m, 0, 0.645, 2, 0.945, 0.35, 0.164)
  for (let s of [-1, 1])
    for (let z of [-1.794, 1.787]) bar(o, dark, [s * 0.62, 0.36, z], [s * 0.994, 0.36, z], 0.361)
  box(o, red, 0, 0.24, 2.181, 0.097, 0.132, 0.029)
  bake(o)
  return o
}
