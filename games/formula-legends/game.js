import {
  T,
  V,
  clamp,
  sin,
  cos,
  abs,
  min,
  max,
  mix,
  group,
  plane,
  box,
  mat,
  lit,
  tex,
  radial,
  dispose,
  environment,
  random,
  bake,
} from './art.js'
import { car, distant, teams, driver, team, number, shared } from './car.js'
import { layout, tracks } from './tracks.js'
import { world } from './world.js'
import { race, dt, snap, interpolate, times, points, compounds } from './race.js'
import { audio } from './audio.js?v=ljud-20270101-1'
import { actions, controls, bindings } from './controls.js'
import { angles, rig, photoEffect } from './camera.js'
const $ = (s) => document.getElementById(s),
  ui = $('ui'),
  canvas = $('game'),
  touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
const store = 'formula-legends-1'
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}
const opt = {
  track: 6,
  id: 0,
  volume: 0.68,
  music: true,
  radio: true,
  quality: touch ? 1 : 2,
  manual: false,
  auto: false,
  tilt: false,
  sensitivity: 1,
  keys: { ...bindings },
  level: 0,
  laps: 2,
  count: 8,
  weather: 0,
  tyre: 1,
  camera: 2,
  races: 0,
  wins: 0,
  seconds: 0,
  records: {},
  ...read(store),
}
const weather = [
  'Banans väder',
  'Klarblå himmel',
  'Sol',
  'Molnigt',
  'Lätt regn',
  'Kraftigt regn',
  'Dimma',
  'Soluppgång',
  'Solnedgång',
  'Natt',
  'Växlande',
]
const modes = {
  quick: 'Snabbt lopp',
  time: 'Time Trial',
  gp: 'Grand Prix',
  season: 'Mästerskap',
  free: 'Fri körning',
  ghost: 'Ghost Racing',
}
const phases = ['Träning', 'Kval', 'Huvudlopp'],
  levels = ['Lätt', 'Medel', 'Simulator'],
  graphics = ['Låg', 'Medel', 'Hög', 'Ultra', 'Cinematic']
const boardTracks = [
  'monaco', 'silverstone', 'spa', 'monza', 'suzuka', 'singapore', 'vegas', 'abudhabi', 'interlagos', 'berg',
]
const boardLevels = ['easy', 'medium', 'sim']
const boardId = () => boardTracks[opt.track] + '-' + boardLevels[opt.level]
function nextTrial(id) {
  const [track, level] = id.split('-')
  if (!boardTracks.includes(track) || !boardLevels.includes(level)) return
  opt.track = boardTracks.indexOf(track)
  opt.level = boardLevels.indexOf(level)
  mode = 'time'
  act('start')
}
const icons = {
  back: 'M19 12H5m7-7-7 7 7 7',
  play: 'M6 4v16l13-8Z',
  pause: 'M8 5v14m8-14v14',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  full: 'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
  sound: 'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q7 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3Zm13 0 6 6m0-6-6 6',
  reset: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  gp: 'M5 21V4q4-3 8 0t8 0v10q-4 3-8 0t-8 0',
  time: 'M10 2h4M12 6a8 8 0 1 0 .1 0M12 9v5l3 2M18 7l2-2',
  season: 'M7 3h10v6q0 6-5 6T7 9ZM7 5H3q0 7 5 7m9-7h4q0 7-5 7m-4 3v5m-4 1h8',
  garage: 'M3 20V8l9-5 9 5v12M7 20v-9h10v9M7 15h10m-10 4h10',
  tracks: 'M3 16l2-8q1-4 5-4h9q4 0 1 4l-3 4q-1 1-4 0t-4 3l-1 4q-1 3-4 1Z',
  records: 'M4 20v-9h5v9M9 20V4h6v16m0 0v-6h5v6M2 20h20',
  options: 'M3 7h6m4 0h8M3 17h10m4 0h4M9 4v6h4V4Zm4 10v6h4v-6Z',
  pit: 'M3 21V3h11v18M1 21h15M6 6h5v5H6Zm8 6q3 0 3 3v2q3 3 4-1V8l-3-3',
}
const icon = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[k] + '"/></svg>'
const btn = (a, t, c = '') => '<button class="' + c + '" data-act="' + a + '">' + t + '</button>'
const boardButton = () => window.FPRecords ? btn('board', icon('records') + 'Topplista') : ''
const tool = (a, k, title) =>
  '<button data-act="' + a + '" title="' + title + '" aria-label="' + title + '">' + icon(k) + '</button>'
const tools = () =>
  '<div class="tools">' +
  tool('sound', opt.volume ? 'sound' : 'mute', 'Ljud') +
  tool('full', 'full', 'Helskärm') +
  '</div>'
const select = (key, title, values, val = opt[key]) =>
  '<label>' +
  title +
  '<select data-key="' +
  key +
  '">' +
  values
    .map((v, i) => {
      let [x, y] = Array.isArray(v) ? v : [i, v]
      return '<option value="' + x + '" ' + (x === val ? 'selected' : '') + '>' + y + '</option>'
    })
    .join('') +
  '</select></label>'
const check = (k, t) =>
  '<label>' + t + '<input type="checkbox" data-key="' + k + '" ' + (opt[k] ? 'checked' : '') + '></label>'
const range = (k, t, v, lo, hi, step = 0.01) =>
  '<label>' +
  t +
  '<input type="range" min="' +
  lo +
  '" max="' +
  hi +
  '" step="' +
  step +
  '" value="' +
  v +
  '" data-range="' +
  k +
  '"></label>'
const center = (title, body) =>
  '<div class="center"><div class="card"><h2>' + title + '</h2>' + body + '</div></div>'
const sheet = (title, body, back = 'home', full = false) =>
  '<div class="veil"></div>' +
  btn(back, icon('back') + ' Tillbaka', 'back') +
  tools() +
  '<section class="sheet ' +
  (full ? 'full' : '') +
  '"><h2>' +
  title +
  '</h2>' +
  body +
  '</section>'
let toastTimer
function toast(s) {
  $('toast').textContent = s
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('toast').textContent = ''), 2400)
}
function save() {
  try {
    localStorage.setItem(store, JSON.stringify(opt))
  } catch {
    toast('Det finns inte plats att spara lokalt.')
  }
}
let state = '',
  mode = 'quick',
  phase = 2,
  grid,
  garageFrom = 'home',
  backTo = 'home',
  stage,
  playerModel,
  modelId,
  course,
  sim,
  views = [],
  ghost,
  ghostData,
  cam = opt.camera,
  clock = 0,
  elapsed = 0,
  acc = 0,
  lights = 0,
  drs = false,
  quality = opt.quality,
  scale = 1,
  angle = 0.91,
  elevation = 0.205,
  zoom = 8.85,
  drag = null,
  screenMode = false,
  camTrack = 0,
  lastFrame = 0,
  photo,
  rep,
  returnTo,
  statTime = 0
let renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.shadowMap.type = T.PCFSoftShadowMap
let rearTarget = null,
  rearEye = new T.PerspectiveCamera(42, 3, 0.34, 330),
  mirrorTime = -1
const eye = new T.PerspectiveCamera(51, 1, 0.047, 2600),
  camera = rig(eye),
  dof = photoEffect(renderer, eye),
  sound = audio(opt),
  input = controls(opt, command)
function resize() {
  let ratio = min(devicePixelRatio, [0.86, 1.12, 1.44, 1.76, 2.4][quality]) * scale
  renderer.setPixelRatio(ratio)
  renderer.setSize(innerWidth, innerHeight, false)
  eye.aspect = innerWidth / innerHeight
  eye.updateProjectionMatrix()
}
addEventListener('resize', resize)
resize()
function go(s, body) {
  state = s
  elapsed = 0
  drag = null
  document.body.className = (s === 'drive' || s === 'start' ? 'race ' : '') + (touch ? 'touch' : '')
  ui.innerHTML = body
  input.clear()
}
function showroom() {
  let scene = new T.Scene(),
    pieces = group(scene),
    rand = random(27)
  scene.environment = environment(true)
  scene.environmentIntensity = 2.27
  scene.background = new T.Color(0x0c101c)
  scene.fog = new T.FogExp2(0x101524, 0.044)
  let floor = mat(0x171820, 0.55, 0.42, {
    roughnessMap: tex(
      512,
      512,
      (c) => {
        for (let i = 0; i < 512; i++) {
          c.fillStyle = 'hsl(0 0% ' + (46 + rand() * 48) + '%)'
          c.fillRect(0, i, 512, 1)
        }
      },
      false,
    ),
  })
  floor.roughnessMap.repeat.set(16, 6)
  plane(pieces, floor, 0, 0, 0, 90, 90, -Math.PI / 2)
  let wall = mat(0x171b26, 0.41, 0.62),
    strip = lit(0xf5f8ff),
    red = lit(0xff132c),
    steel = mat(0x373d50, 0.23, 0.78)
  for (let i = 0; i < 36; i++) {
    let g = group(pieces)
    g.scale.set(1.92, 1, 1.92)
    g.rotation.y = (i * Math.PI) / 18
    box(g, wall, 0, 3, -10, 1.73, 7, 0.22)
    box(g, steel, -0.85, 3, -9.821, 0.03, 7, 0.05)
    box(g, i % 9 === 0 ? strip : red, 0, 0.26, -9.824, 1.736, 0.052, 0.04)
    if (i % 6 < 3) box(g, strip, 0, 4.52, -9.823, 1.73, 0.109, 0.04)
    if (i % 9 === 0)
      for (let k = 0; k < 3; k++) box(g, red, k * 0.21 - 0.5, 1.9, -9.65, 0.085, 2.2, 0.06).rotation.z = -0.42
  }
  for (let r of [3.38, 3.407, 4.21]) meshRing(r, r === 4.21 ? red : steel)
  function meshRing(r, m) {
    let o = new T.Mesh(new T.RingGeometry(r, r + 0.019, 180), m)
    o.rotation.x = -Math.PI / 2
    o.position.y = 0.006
    pieces.add(o)
  }
  bake(pieces)
  let hemi = new T.HemisphereLight(0xfffaff, 0x6a6774, 1.19)
  scene.add(hemi)
  for (let [x, y, z, col, a] of [
    [4, 7, -4, 0xffece0, 2.19],
    [-5, 4, 4, 0x9dbfff, 2.68],
  ]) {
    let l = new T.DirectionalLight(col, a)
    l.position.set(x, y, z)
    l.castShadow = x > 0
    l.shadow.mapSize.setScalar(1024)
    l.shadow.normalBias = 0.009
    scene.add(l)
  }
  for (let i of [-1, 1]) {
    let l = new T.PointLight(0xff1235, 46, 12)
    l.position.set(-5, 0.82, i * 5)
    scene.add(l)
  }
  let dust = new T.BufferGeometry().setFromPoints(
    Array.from({ length: 220 }, () => V(rand() * 16 - 8, rand() * 6, rand() * 16 - 8)),
  )
  scene.add(
    new T.Points(
      dust,
      new T.PointsMaterial({ color: 0xb3c3cf, size: 0.014, transparent: true, opacity: 0.46 }),
    ),
  )
  return {
    scene,
    key: 'studio',
    update: () => {
      scene.children.at(-1).rotation.y = clock * 0.024
    },
  }
}
function changeStage(key, make) {
  if (stage?.key === key) return
  if (stage) {
    playerModel?.root.removeFromParent()
    stage.scene.environment?.dispose()
    stage.scene.traverse((o) => {
      if (o.isLight) o.dispose?.()
    })
    dispose(stage.scene, shared)
  }
  stage = make()
  stage.key = key
  stage.scene.add(playerModel.root)
  camera.reset()
}
function detachMirror() {
  for (let m of playerModel?.mirrors || []) {
    m.visible = false
    m.material.map = null
  }
}
function model() {
  if (modelId === opt.id) return
  if (playerModel) {
    detachMirror()
    dispose(playerModel.root, shared)
  }
  playerModel = car(opt.id)
  modelId = opt.id
  stage?.scene.add(playerModel.root)
}
function studio() {
  model()
  detachMirror()
  changeStage('studio', showroom)
  playerModel.root.position.set(0, 0, 0)
  playerModel.root.rotation.set(0, 0, 0)
  playerModel.root.visible = true
  playerModel.animate({}, 7)
}
function circuit(preview = false) {
  model()
  let key = [opt.track, opt.weather, quality].join('-')
  changeStage(key, () => {
    course = layout(tracks[opt.track])
    return world(course, quality, opt.weather)
  })
  stage.guide.visible = !preview && opt.level === 0
  playerModel.root.visible = !preview
}
function releaseRace() {
  if (ghost) dispose(ghost.root, shared)
  ghost = ghostData = null
  for (let a of views)
    if (a) {
      dispose(a.near.root, shared)
      dispose(a.far, shared)
    }
  views = []
  sim = null
}
function home() {
  releaseRace()
  studio()
  angle = 0.94
  zoom = 10.05
  elevation = 0.176
  let id = opt.id,
    t = team(id)
  go(
    'home',
    '<div class="veil"></div><a class="btn back" href="/?view=games">' +
      icon('back') +
      ' Fritidsparken</a>' +
      tools() +
      '<main class="home"><div class="eyebrow">Fritidsparken &nbsp; / &nbsp; Racing</div><h1 class="logo">FORMULA<br><em>LEGENDS</em></h1><div class="grid">' +
      btn('quick', 'Spela <span>››</span>', 'primary') +
      boardButton() +
      ['gp', 'time', 'season', 'garage', 'tracks', 'records', 'options']
        .slice(0, 6)
        .map((k, i) =>
          btn(k, icon(k) + ['Grand Prix', 'Time Trial', 'Mästerskap', 'Garage', 'Banor', 'Rekord'][i]),
        )
        .join('') +
      '</div></main>' +
      '<div class="footer">' +
      btn('options', icon('options') + ' Inställningar', 'mini') +
      (touch ? '' : ' &nbsp; <kbd>↑</kbd> Gas &nbsp; <kbd>↓</kbd> Broms &nbsp; <kbd>C</kbd> Kamera') +
      '</div>' +
      '<button class="driver" style="--team:' +
      t[1] +
      '" data-act="garage"><b>' +
      number(id) +
      '</b><span><small>' +
      t[0] +
      '</small>' +
      driver(id) +
      '</span> ›</button>',
  )
  ui.querySelector('.tools').insertAdjacentHTML('afterbegin', tool('options', 'options', 'Inställningar'))
}
function garage(scroll = 0) {
  studio()
  go(
    'garage',
    sheet(
      'Garage',
      '<p>Dra för att rotera. Zooma med mushjulet eller + och −.</p><div class="tablist">' +
        teams
          .map(([name, color, accent, logo], i) =>
            btn(
              'pick-' + i,
              '<b style="color:' +
                accent +
                ';background:' +
                color +
                ';padding:6px;min-width:42px;text-align:center">' +
                logo +
                '</b><strong>' +
                name +
                '</strong>' +
                (opt.id >> 1 === i ? '✓' : ''),
              opt.id >> 1 === i ? 'active' : '',
            ),
          )
          .join('') +
        '</div><div class="bottom">' +
        select(
          'id',
          'Förare',
          [0, 1].map((i) => {
            let id = (opt.id & ~1) + i
            return [id, number(id) + ' · ' + driver(id)]
          }),
        ) +
        btn(garageFrom, 'Välj ' + team(opt.id)[0], 'primary wide') +
        '</div>',
      garageFrom,
    ) +
      '<div class="preview row">' +
      btn('out', '−', 'square') +
      btn('rotate', 'Rotera') +
      btn('in', '+', 'square') +
      '</div>',
  )
  ui.querySelector('.sheet').scrollTop = scroll
}
function drawMap(c, actors = []) {
  let ctx = c.getContext('2d'),
    pts = course.pts
  if (!course.bounds) {
    let b = new T.Box3().setFromPoints(pts)
    course.bounds = [b.getCenter(V()), 208 / max(b.max.x - b.min.x, b.max.z - b.min.z)]
  }
  let [o, s] = course.bounds,
    xy = (p) => [120 + (p.x - o.x) * s, 120 + (p.z - o.z) * s]
  ctx.clearRect(0, 0, 240, 240)
  ctx.lineJoin = 'round'
  ctx.beginPath()
  pts.forEach((v, i) => {
    if (i % 3 === 0) ctx.lineTo(...xy(v))
  })
  ctx.closePath()
  for (let [w, color] of [
    [13, '#080d18'],
    [6, '#f3f5ff'],
  ]) {
    ctx.lineWidth = w
    ctx.strokeStyle = color
    ctx.stroke()
  }
  function dot(p, r, color) {
    ctx.beginPath()
    ctx.arc(...xy(p), r, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
    ctx.strokeStyle = '#151520'
    ctx.lineWidth = 2
    ctx.stroke()
  }
  dot(pts[0], 6, '#fc3751')
  for (let a of actors) if (a !== sim.player) dot(course.sample(a.d), 6, team(a.id)[1])
  if (actors.length) dot(course.sample(sim.player.d), 10, '#4dffcf')
}
function tracksMenu(scroll = 0) {
  circuit(true)
  camTrack = course.L * [0.397, 0.151, 0.21, 0.33, 0.222, 0.41, 0.054, 0.4, 0.66, 0.354][opt.track]
  go(
    'tracks',
    sheet(
      'Banor',
      '<div class="tablist">' +
        tracks
          .map((t, i) =>
            btn(
              'track-' + i,
              '<small>' +
                String(i + 1).padStart(2, '0') +
                '</small><strong>' +
                t.name +
                '</strong>' +
                (i === opt.track ? '✓' : '›'),
              i === opt.track ? 'active' : '',
            ),
          )
          .join('') +
        '</div>' +
        btn('quick', 'Kör här', 'primary'),
    ) +
      '<div class="preview"><small>' +
      tracks[opt.track].region +
      ' · ' +
      (course.L / 1000).toFixed(2) +
      ' km</small><canvas id="outline" width="240" height="240"></canvas><h3>' +
      tracks[opt.track].theme +
      '</h3></div>',
  )
  drawMap($('outline'))
  ui.querySelector('.sheet').scrollTop = scroll
}
function setup() {
  studio()
  let season = mode === 'season',
    solo = ['time', 'free', 'ghost'].includes(mode),
    free = mode === 'free'
  let id = opt.id,
    desc = {
      quick: 'Välj bana och kör direkt.',
      time: 'Ditt snabbaste giltiga varv räknas när du kört klart.',
      free: 'Kör så länge du vill utan tidtagning.',
      gp: 'Ett träningsvarv, ett kvalvarv och sedan huvudlopp.',
      ghost: 'Kör mot ditt snabbaste sparade varv.',
      season: 'Tio deltävlingar. De tio främsta får poäng.',
    }
  let trackOptions = tracks.map((t, i) => [i, t.name])
  let available = trackOptions.filter(([i]) => read(store + 'ghost' + i)?.length)
  if (mode === 'ghost' && available.length && !available.some(([i]) => i === opt.track))
    opt.track = available[0][0]
  go(
    'setup',
    sheet(
      modes[mode],
      '<p>' +
        desc[mode] +
        '</p>' +
        (['quick', 'free', 'ghost', 'time'].includes(mode)
          ? select(
              'mode',
              'Spelläge',
              ['quick', 'time', 'free', 'ghost'].map((k) => [k, modes[k]]),
              mode,
            )
          : '') +
        (season
          ? '<h3>1 / 10 · Monaco</h3>'
          : select('track', 'Bana', mode === 'ghost' && available.length ? available : trackOptions)) +
        (mode === 'time' ? boardButton() : '') +
        btn('garage', number(id) + ' · ' + driver(id) + ' &nbsp; / &nbsp; ' + team(id)[0] + ' ›') +
        select('level', 'Svårighet', levels) +
        select('weather', 'Väder', weather) +
        select('tyre', 'Däck', compounds) +
        (free
          ? ''
          : select(
              'laps',
              'Varv',
              [1, 2, 3, 5, 10, 20].map((v) => [v, v]),
            )) +
        (solo || season
          ? ''
          : select(
              'count',
              'Bilar',
              [2, 4, 8, 12, 16, 20].map((v) => [v, v]),
            )) +
        (opt.level === 0
          ? '<p>Du styr bilen. Bromshjälpen hjälper dig inför kurvor.</p>'
          : check('manual', 'Manuell växling')) +
        (mode === 'ghost' && !available.length
          ? '<p>Kör först ett giltigt varv för att spara din spökbil.</p>' +
            btn('time', 'Kör Time Trial', 'primary')
          : btn('start', mode === 'gp' ? 'Starta träning' : 'Till start', 'primary')),
      season ? 'season' : 'home',
    ),
  )
}
function options(controlsOnly = false) {
  let body = controlsOnly
    ? '<p>Tryck på en knapp och sedan på önskad tangent. Piltangenterna fungerar alltid.</p>' +
      Object.keys(bindings)
        .filter((k) => k !== 'pause')
        .map(
          (k) =>
            '<div class="entry">' +
            actions[k] +
            btn('bind-' + k, opt.keys[k].replace('Key', ''), 'mini') +
            '</div>',
        )
        .join('') +
      '<p>Handkontroll · RT gas, LT broms, vänster spak styr. A DRS, B ERS, Y kamera, X återställ, LB/RB växlar, Start paus, styrkors upp depå.</p>' +
      btn('defaults', 'Återställ tangenter')
    : select('quality', 'Grafik', graphics) +
      select('camera', 'Kamera', angles) +
      range('volume', 'Ljudstyrka', opt.volume, 0, 1) +
      check('music', 'Menymusik') +
      check('radio', 'Teamradio') +
      check('auto', 'Automatisk gas') +
      check('tilt', 'Styr med lutning') +
      range('sensitivity', 'Styrkänslighet', opt.sensitivity, 0.45, 1.65) +
      btn('bindings', 'Tangenter & handkontroll ›')
  go(
    'options',
    sheet(controlsOnly ? 'Styrning' : 'Inställningar', body, controlsOnly ? 'options' : backTo, true),
  )
}
function records() {
  go(
    'records',
    sheet(
      'Rekord',
      boardButton() +
        '<p>' +
        opt.races +
        ' lopp  ·  ' +
        opt.wins +
        ' segrar  ·  ' +
        Math.floor(opt.seconds / 60) +
        ' min</p>' +
        tracks
          .map((t, i) => '<div class="entry">' + t.name + '<i>' + times(opt.records[i]) + '</i></div>')
          .join('') +
        btn('ghost', 'Ghost Racing', 'primary'),
      'home',
      true,
    ),
  )
}
function standings(teamsOnly = false) {
  let season = opt.season,
    finished = season?.round === 10,
    rows = []
  if (season) {
    rows = season.scores.map((v, i) => [i, v])
    if (teamsOnly) rows = teams.map((_, i) => [i * 2, rows[2 * i][1] + rows[2 * i + 1][1]])
    rows.sort((a, b) => b[1] - a[1])
  }
  go(
    'season',
    sheet(
      'Mästerskap',
      !season
        ? '<p>20 förare, 10 team och 10 lopp. Dina poäng sparas mellan tävlingarna.</p>' +
            btn('new', 'Ny säsong', 'primary')
        : '<h3>' +
            (finished ? 'Slutställning' : season.round + 1 + ' / 10 · ' + tracks[season.round].name) +
            '</h3>' +
            (!finished ? btn('continue', 'Nästa lopp', 'primary') : '') +
            btn(teamsOnly ? 'season' : 'teamtable', teamsOnly ? 'Visa förare' : 'Visa team') +
            '<div>' +
            rows
              .map(
                ([i, v], j) =>
                  '<div class="entry ' +
                  ((teamsOnly ? team(i) === team(season.id) : i === season.id) ? 'me' : '') +
                  '">' +
                  (j + 1) +
                  ' &nbsp; ' +
                  (teamsOnly ? team(i)[0] : driver(i)) +
                  '<i>' +
                  v +
                  ' p</i></div>',
              )
              .join('') +
            '</div>' +
            btn('new', 'Ny säsong'),
      'home',
      true,
    ),
  )
}
function event(e, a) {
  if (e === 'shift') sound.beep(131, 0.078, 0.34, 39)
  if (e === 'hit') sound.beep(222, 0.31, 0.76, 31)
  if (e === 'cut') {
    toast('Genväg · +3 s · Ogiltigt varv')
    sound.radio('Tre sekunders tidstillägg.')
  }
  if (e === 'sector') toast('S' + a.sectors.length + '  ·  ' + a.sectors.at(-1).toFixed(3) + ' s')
  if (e === 'stop') sound.radio('Box, box.')
  if (e === 'pit') toast('Nya däck · ' + compounds[a.tyre])
  if (e === 'lap') {
    if (!(opt.records[opt.track] <= a.time)) {
      opt.records[opt.track] = a.time
      try {
        localStorage.setItem(
          store + 'ghost' + opt.track,
          JSON.stringify(a.ghost.map((row) => row.map((v, i) => +v.toFixed(i === 0 ? 4 : 3)))),
        )
      } catch {
        toast('Spökbilen fick inte plats i minnet.')
      }
      save()
      toast('Personligt rekord · ' + times(a.time))
      sound.radio('Nytt personbästa!')
    } else toast('Varv · ' + times(a.time))
  }
}
function begin() {
  releaseRace()
  circuit()
  opt.camera = cam
  save()
  let cfg = { ...opt, mode, phase, grid: grid?.slice(), count: mode === 'season' ? 20 : opt.count }
  sim = race(course, cfg, event)
  drs = false
  acc = 0
  camera.reset()
  views = sim.cars.map((a) => {
    if (a === sim.player) return null
    let near = car(a.id, false),
      far = distant(a.id)
    stage.scene.add(near.root, far)
    return { near, far }
  })
  if (mode === 'ghost' && (ghostData = read(store + 'ghost' + opt.track))?.length) {
    ghost = car(opt.id, false, true)
    stage.scene.add(ghost.root)
  }
  go(
    'intro',
    '<div id="intro"><div><div class="eyebrow">' +
      (mode === 'gp' ? phases[phase] : modes[mode]) +
      ' · ' +
      (course.L / 1000).toFixed(2) +
      ' km</div><h2>' +
      tracks[opt.track].name +
      '</h2></div>' +
      btn('skip', 'Hoppa över ››') +
      '</div>',
  )
}
function hud(start = false) {
  let free = mode === 'free',
    manual = opt.manual && opt.level > 0
  go(
    start ? 'start' : 'drive',
    '<div id="hud">' +
      (free
        ? ''
        : '<div id="timing" class="panel"><div class="row">' +
          (sim.solo ? '' : '<div><small>Plats</small><b id="rank"></b></div>') +
          '<div><small>Varv</small><b id="lap"></b></div><div><small>Varvtid</small><b id="time"></b></div></div><div id="splits"></div></div>') +
      '<div class="tools">' +
      tool('pit', 'pit', 'Depå') +
      tool('reset', 'reset', 'Återställ') +
      tool('cam', 'camera', 'Kamera') +
      tool('full', 'full', 'Helskärm') +
      tool('pause', 'pause', 'Pausa') +
      '</div>' +
      '<div id="flag"></div><canvas id="map" width="240" height="240"></canvas><div id="dash" class="panel"><div id="rpm"><i></i></div><div class="row"><b class="gear"></b><span class="speed"></span><span><small>km/h</small><span id="rev"></span></span><span><small>DRS</small><span id="drs"></span></span></div><div id="energy"><i></i></div><div id="tyres"></div></div>' +
      (touch
        ? '<div id="stick" data-hold="stick"><i></i></div><div id="power">' +
          (manual ? btn('down', '−') + btn('up', '+') : '') +
          btn('drs', 'DRS') +
          '<button data-hold="boost">ERS</button></div><div id="pedals"><button data-hold="brake">Broms</button><button data-hold="gas">Gas</button></div><div id="rotate">Vänd mobilen till liggande läge</div>'
        : '') +
      '<div id="lights" hidden>' +
      '<i></i>'.repeat(5) +
      '</div></div>',
  )
  lights = start ? 0 : 6
  drawHud()
}
function drawHud() {
  let a = sim.player,
    index = sim.rank.indexOf(a),
    ahead = sim.rank[index - 1],
    s = ui.querySelector.bind(ui)
  if ($('rank')) $('rank').textContent = index + 1 + '/' + sim.count
  if ($('lap')) {
    $('lap').textContent = min(sim.laps, a.lap + 1) + '/' + sim.laps
    $('time').textContent = times(sim.clock - a.start)
    let spans = (a.sectors.length ? a.sectors : a.lastSectors || [])
      .map((v, i) => 'S' + (i + 1) + ' ' + v.toFixed(2))
      .join('  ')
    $('splits').innerHTML =
      'Bäst ' +
      times(min(opt.records[opt.track] || Infinity, a.best)) +
      (ahead ? ' &nbsp; +' + ((ahead.d - a.d) / max(10, a.v)).toFixed(2) + ' s' : '') +
      (spans ? '<br><em>' + spans + '</em>' : '')
  }
  s('.speed').textContent = Math.round(a.v * 3.6)
  s('.gear').textContent = a.gear
  $('rev').textContent = Math.round(a.rpm)
  s('#rpm i').style.width = a.rpm / 150 + '%'
  s('#energy i').style.width = a.ers + '%'
  $('drs').textContent = a.drs ? 'På' : a.zone ? 'Klar' : drs ? 'Auto' : 'Av'
  $('tyres').textContent =
    'ERS ' +
    Math.round(a.ers) +
    '% · ' +
    compounds[a.tyre] +
    ' ' +
    Math.round(a.temp) +
    '° · ' +
    Math.round(a.wear * 100) +
    '% slitage' +
    (opt.level === 2 ? ' · ' + Math.round(a.fuel) + '% bränsle' : '')
  $('flag').textContent =
    a.pit > 0
      ? 'Depå · ' + a.pit.toFixed(1) + ' s'
      : sim.yellow
        ? 'Gul flagg · Sakta ner'
        : sim.blue
          ? 'Blå flagg · Släpp förbi'
          : a.next != null
            ? 'Depå bokad · ' + compounds[a.next]
            : ''
  drawMap($('map'), sim.cars)
  if (!sim.clock || sim.clock < 0.7) {
    $('lights').hidden = false
    ui.querySelectorAll('#lights i').forEach(
      (el, i) => (el.className = lights === 6 ? 'green' : i < lights ? 'red' : ''),
    )
  } else $('lights').hidden = true
}
function pause() {
  go(
    'pause',
    center(
      'Paus',
      btn('resume', 'Fortsätt', 'primary') +
        '<div class="grid">' +
        btn('photo', 'Fotoläge') +
        btn('pit', 'Depåstopp') +
        btn('options', 'Inställningar') +
        btn('restart', 'Börja om') +
        '</div>' +
        btn('home', 'Huvudmeny'),
    ),
  )
}
function pit() {
  go(
    'pit',
    center(
      'Depåstopp',
      '<p>Välj nya däck. Bilen stannar automatiskt i 3,1 sekunder strax före nästa mållinje. Du får också fullt bränsle.</p>' +
        compounds
          .map((t, i) => btn('tyre-' + i, t + (sim.player.tyre === i ? ' · nuvarande' : '')))
          .join('') +
        btn('cancelpit', 'Avboka stopp') +
        btn('resume', 'Tillbaka'),
    ),
  )
}
function finish() {
  let a = sim.player,
    pos = sim.rank.indexOf(a),
    qual = mode === 'gp' && phase === 1
  if (qual) {
    let rivals = Array.from({ length: opt.count - 1 }, (_, i) => (opt.id + i + 1) % 20)
    let results = rivals.map((id) => {
      const trial = race(course, { ...opt, mode: 'time', phase: 1, id, computer: true }, () => {})
      while (!trial.finished && trial.clock < 200) trial.step({})
      return { id, time: trial.player.finish ?? Infinity }
    })
    results.push({ id: a.id, time: a.finish })
    results.sort((a, b) => a.time - b.time)
    grid = results.map((x) => x.id)
  }
  if (!sim.solo) {
    opt.races++
    if (pos === 0) opt.wins++
  }
  if (mode === 'season') {
    let season = opt.season
    sim.rank.forEach((v, i) => (season.scores[v.id] += points[i] || 0))
    season.round++
  }
  save()
  sound.radio(pos === 0 && !sim.solo ? 'Vi vann loppet!' : 'Bra jobbat. Du är i mål.')
  results()
  // Only the final classification counts. Replaying a race also opens results().
  if (mode === 'time' && sim.solo && Number.isFinite(a.best) && a.best > 0) {
    window.FPRecords?.finish({ course: boardId(), value: Math.round(a.best * 1000), next: nextTrial })
  }
}
function results() {
  let pos = sim.rank.indexOf(sim.player),
    gp = mode === 'gp' && phase < 2
  let winners =
    '<div class="podium">' +
    [1, 0, 2]
      .filter((i) => sim.rank[i])
      .map((i) => {
        let a = sim.rank[i]
        return (
          '<div style="height:' +
          (105 - i * 17) +
          'px;--team:' +
          team(a.id)[1] +
          '"><strong>' +
          (i + 1) +
          '</strong>' +
          driver(a.id) +
          '</div>'
        )
      })
      .join('') +
    '</div>'
  go(
    'results',
    center(
      gp ? phases[phase] : sim.solo ? 'I mål' : !pos ? 'Seger!' : 'Plats ' + (pos + 1),
      '<p>' +
        course.track.name +
        '  ·  ' +
        times(sim.player.finish) +
        '  ·  Bäst ' +
        times(sim.fastest) +
        (sim.player.penalty ? ' · +' + sim.player.penalty + ' s' : '') +
        '</p>' +
        (gp && phase === 1
          ? '<h3>Startplats ' + (grid.indexOf(opt.id) + 1) + ' av ' + grid.length + '</h3>'
          : '') +
        (sim.solo ? '' : winners) +
        (gp
          ? btn('next', phases[phase + 1], 'primary')
          : mode === 'season'
            ? btn('season', 'Poängställning', 'primary')
            : btn('restart', 'Kör igen', 'primary')) +
        '<div class="grid">' +
        btn('replay', 'Se repris') +
        btn('home', 'Huvudmeny') +
        '</div>' +
        (sim.solo
          ? ''
          : '<p>Slutställning</p><div>' +
            sim.rank
              .map(
                (a, i) =>
                  '<div class="entry ' +
                  (a === sim.player ? 'me' : '') +
                  '">' +
                  (i + 1) +
                  '. ' +
                  driver(a.id) +
                  '<i>' +
                  (a.finish ? times(a.finish) : '−' + Math.round(sim.player.d - a.d) + ' m') +
                  ' · ' +
                  (points[i] || 0) +
                  ' p</i></div>',
              )
              .join('') +
            '</div>'),
    ),
  )
}
function photoPanel() {
  let v = photo
  go(
    'photo',
    '<div class="photo"><h3>Fotoläge</h3><p>Dra för att rotera</p>' +
      range('dist', 'Avstånd', v.dist, 1, 25) +
      range('fov', 'Synfält', v.fov, 15, 99) +
      range('height', 'Höjd', v.height, 0.03, 1.35) +
      range('offset', 'Sidled', v.offset, -6, 6) +
      range('forward', 'Längsled', v.forward, -8, 8) +
      range('focus', 'Fokus', v.focus, 0.3, 25) +
      range('blur', 'Skärpedjup', v.blur, 0, 14) +
      range('ev', 'Exponering', v.ev, 0.3, 2.4) +
      '<div class="row">' +
      btn('capture', 'Spara bild', 'primary') +
      btn('hide', 'Dölj') +
      '</div>' +
      btn(returnTo, 'Tillbaka', 'wide') +
      '</div>',
  )
}
function replay() {
  go(
    'replay',
    '<div class="replay">' +
      btn('toggle', rep.paused ? 'Spela' : 'Paus') +
      btn('cam', angles[cam]) +
      '<input aria-label="Spola" data-range="replay" type="range" min="0" max="' +
      sim.clock +
      '" step=".01" value="' +
      rep.time +
      '">' +
      select(
        'rate',
        '',
        [
          [0.25, '¼×'],
          [0.5, '½×'],
          [1, '1×'],
          [2, '2×'],
        ],
        rep.rate,
      ) +
      btn('photo', icon('camera')) +
      btn('endReplay', 'Stäng') +
      '</div>',
  )
}
async function full() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen()
    else if (document.documentElement.webkitRequestFullscreen)
      document.documentElement.webkitRequestFullscreen()
    else toast('Öppna från hemskärmen för helskärm på den här enheten.')
  } catch {
    toast('Helskärm är inte tillgänglig i den här webbläsaren.')
  }
}
function command(key) {
  if (document.querySelector('dialog[open]')) return
  if (key === 'bound') {
    save()
    options(true)
    return
  }
  if (key === 'pause') {
    if (state === 'wait') {
      hud(true)
      return
    }
    if (state === 'pause' || state === 'pit') hud()
    else if (state === 'drive') pause()
    else if (state === 'intro') hud(true)
    else if (state === 'photo') act(returnTo)
    else if (state === 'replay') act('endReplay')
    else if (state === 'options') act(backTo)
    else if (!['home', 'start'].includes(state)) home()
  }
  if (key === 'cam' && ['drive', 'start', 'replay'].includes(state)) {
    cam = (cam + 1) % angles.length
    toast(angles[cam])
    if (state === 'replay') replay()
    else {
      opt.camera = cam
      save()
    }
  }
  if (state !== 'drive') return
  if (key === 'pit' && !(sim.player.pit > 0)) pit()
  if (key === 'drs') {
    drs = !drs
    toast(drs ? 'DRS automatiskt i zonen' : 'DRS av')
  }
  if (key === 'reset') {
    sim.reset()
    camera.reset()
  }
}
function act(key) {
  let [k, v] = key.split('-')
  if (k === 'home') home()
  else if (k === 'board') window.FPRecords?.open(boardId())
  else if (k === 'sound') {
    opt.volume = opt.volume ? 0 : 0.68
    save()
    ui.querySelector('[data-act=sound]').innerHTML = icon(opt.volume ? 'sound' : 'mute')
  } else if (k === 'full') full()
  else if (k === 'season') {
    releaseRace()
    studio()
    standings()
  } else if (k === 'teamtable') standings(true)
  else if (k === 'new') {
    if (opt.season && opt.season.round < 10) {
      go(
        'new',
        center(
          'Ny säsong',
          '<p>Om du startar en ny säsong försvinner den nuvarande poängställningen.</p>' +
            btn('confirm', 'Ny säsong', 'primary') +
            btn('season', 'Tillbaka'),
        ),
      )
    } else act('confirm')
  } else if (k === 'confirm') {
    mode = 'season'
    setup()
  } else if (k === 'continue') {
    mode = 'season'
    Object.assign(opt, opt.season.rules, { id: opt.season.id, track: opt.season.round })
    grid = null
    phase = 2
    begin()
  } else if (k in modes) {
    mode = k
    setup()
  } else if (k === 'setup') setup()
  else if (k === 'garage') {
    garageFrom = state === 'setup' ? 'setup' : 'home'
    angle = 0.93
    elevation = 0.22
    zoom = 9.8
    garage()
  } else if (k === 'pick') {
    opt.id = +v * 2
    save()
    garage(ui.querySelector('.sheet').scrollTop)
  } else if (k === 'rotate') angle += Math.PI / 2
  else if (k === 'in' || k === 'out') zoom = clamp(zoom + (k === 'in' ? -1.35 : 1.35), 2.6, 13)
  else if (k === 'tracks') tracksMenu()
  else if (k === 'track') {
    opt.track = +v
    save()
    tracksMenu(ui.querySelector('.sheet').scrollTop)
  } else if (k === 'records') records()
  else if (k === 'options') {
    if (state !== 'options') backTo = state === 'pause' ? 'pause' : 'home'
    options()
  } else if (k === 'bindings') options(true)
  else if (k === 'bind') {
    input.bind(v)
    ui.querySelector('[data-act="' + key + '"]').textContent = 'Tryck …'
  } else if (k === 'defaults') {
    opt.keys = { ...bindings }
    save()
    options(true)
  } else if (k === 'start') {
    if (mode === 'season') {
      let { level, laps, weather, tyre, manual } = opt
      opt.season = {
        id: opt.id,
        round: 0,
        scores: Array(20).fill(0),
        rules: { level, laps, weather, tyre, manual },
      }
      opt.track = 0
    }
    phase = mode === 'gp' ? 0 : 2
    grid = null
    begin()
  } else if (k === 'next') {
    phase++
    begin()
  } else if (k === 'restart') begin()
  else if (k === 'skip') hud(true)
  else if (k === 'resume') hud()
  else if (k === 'pause' && state !== 'drive') state === 'start' ? goStartPause() : pause()
  else if (k === 'tyre' || k === 'cancelpit') {
    sim.player.next = k === 'tyre' ? +v : null
    hud()
  } else if ((k === 'pit' && state === 'drive' && sim.player.pit <= 0) || (k === 'pit' && state === 'pause'))
    pit()
  else if (k === 'replay') {
    if (state === 'results') {
      rep = { time: 0, rate: 1, paused: false }
      cam = 6
    }
    camera.reset()
    replay()
  } else if (k === 'toggle') {
    if (rep.time >= sim.clock) rep.time = 0
    rep.paused = !rep.paused
    replay()
  } else if (k === 'endReplay') {
    cam = opt.camera
    results()
  } else if (k === 'photo') {
    returnTo = state
    photo = {
      angle: 0.84,
      height: 0.19,
      fov: 36,
      dist: 6.8,
      offset: 0,
      forward: 0,
      ev: 1,
      focus: 6.8,
      blur: 2.1,
    }
    photoPanel()
  } else if (k === 'hide') {
    ui.innerHTML = btn('show', 'Visa reglage', 'back mini')
  } else if (k === 'show') photoPanel()
  else if (k === 'capture') {
    render(0)
    canvas.toBlob((blob) => {
      if (!blob) {
        toast('Bilden kunde inte sparas')
        return
      }
      let a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = 'Formula-Legends-' + course.track.name + '.png'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 6000)
    })
  } else if (k === 'up' || k === 'down') {
    if (state === 'drive' && sim.player.shift <= 0)
      sim.player.gear = clamp(sim.player.gear + (k === 'up' ? 1 : -1), 1, 8)
  } else command(k)
}
function goStartPause() {
  go('wait', center('Paus', btn('skip', 'Starta nedräkning', 'primary') + btn('home', 'Huvudmeny')))
}
ui.addEventListener('click', (e) => {
  let b = e.target.closest('[data-act]')
  if (!b) return
  sound.init()
  act(b.dataset.act)
})
ui.addEventListener('change', async (e) => {
  let el = e.target,
    k = el.dataset.key
  if (!k) return
  if (k === 'mode') {
    mode = el.value
    setup()
    return
  }
  if (k === 'rate') {
    rep.rate = +el.value
    return
  }
  let val = el.type === 'checkbox' ? el.checked : +el.value
  if (k === 'tilt' && val && window.DeviceOrientationEvent?.requestPermission) {
    try {
      val = (await DeviceOrientationEvent.requestPermission()) === 'granted'
    } catch {
      val = false
    }
    el.checked = val
  }
  opt[k] = val
  if (k === 'camera') cam = val
  if (k === 'quality') {
    quality = val
    scale = 1
    resize()
    if (sim) toast('Full grafikändring vid nästa start')
  }
  if (k === 'weather') {
    opt.tyre = [4, 5].includes(val) ? 3 : 1
  }
  if (k === 'id') garage(ui.querySelector('.sheet').scrollTop)
  if (state === 'setup' && ['weather', 'level'].includes(k)) setup()
  save()
})
ui.addEventListener('input', (e) => {
  let el = e.target,
    k = el.dataset.range
  if (!k) return
  if (k === 'replay') {
    rep.time = +el.value
    camera.reset()
  } else if (state === 'photo') photo[k] = +el.value
  else {
    opt[k] = +el.value
    save()
  }
})
canvas.onpointerdown = (e) => {
  drag = [e.clientX, e.clientY]
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove = (e) => {
  if (!drag) return
  let dx = (e.clientX - drag[0]) * 0.009,
    dy = (e.clientY - drag[1]) * 0.007
  if (state === 'garage') {
    angle -= dx
    elevation = clamp(elevation + dy, -0.036, 1.28)
  }
  if (state === 'photo') {
    photo.angle -= dx
    photo.height = clamp(photo.height + dy, 0.03, 1.35)
  }
  drag = [e.clientX, e.clientY]
}
canvas.onlostpointercapture = canvas.onpointerup = () => (drag = null)
canvas.onwheel = (e) => {
  if (state === 'garage') zoom = clamp(zoom + e.deltaY * 0.006, 2.6, 13)
  if (state === 'photo') photo.dist = clamp(photo.dist + e.deltaY * 0.008, 1, 25)
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    save()
    if (state === 'drive') pause()
    sound.update(false, null, [], 0, false)
  }
  lastFrame = 0
})
addEventListener('pagehide', save)
function samples(data, t, ghost = false) {
  let lo = 0,
    hi = data.length - 1
  while (hi - lo > 1) {
    let i = (lo + hi) >> 1
    if (data[i][0] > t) hi = i
    else lo = i
  }
  let a = data[lo],
    b = data[hi],
    f = clamp((t - a[0]) / max(0.001, b[0] - a[0]))
  return ghost
    ? interpolate(a.slice(1), b.slice(1), f)
    : a.slice(1).map((v, i) => interpolate(v, b[i + 1], f))
}
function offset(x, y) {
  eye.setViewOffset(innerWidth, innerHeight, -x * innerWidth, -y * innerHeight, innerWidth, innerHeight)
}
let lastHud = 0
function render(delta) {
  eye.clearViewOffset()
  renderer.toneMappingExposure = state === 'photo' ? photo.ev : 1
  let studioMode = stage.key === 'studio',
    menu = !sim,
    portrait = eye.aspect < 1
  renderer.shadowMap.enabled = quality >= 2
  if (studioMode) {
    let garage = state === 'garage',
      a = angle + (garage ? 0 : 0.289 * sin(clock * 0.223)),
      h = garage ? elevation : elevation + 0.04 * sin(clock * 0.35)
    camera.orbit(
      V(0, 0.39, -0.37),
      a,
      h,
      zoom * (portrait ? 1.14 : 1),
      portrait ? 75 : max(20, (30 * 1.72) / eye.aspect),
    )
    offset(portrait ? 0 : 0.163, portrait ? -0.102 : 0.034)
    stage.update()
  } else if (!sim) {
    camTrack += delta * 30
    let d = camTrack % course.L
    eye.position.copy(course.pos(d, 8, 19))
    eye.lookAt(course.pos(d + 53, 0, 1))
    eye.fov = 55
    offset(portrait ? 0 : 0.17, portrait ? -0.15 : 0)
    stage.update(eye, d, clock)
  } else {
    let replaying = state === 'replay' || (state === 'photo' && returnTo === 'replay')
    let data = replaying
      ? samples(sim.replay, rep.time)
      : sim.cars.map((a) =>
          state === 'drive' && a.previous ? { ...a, ...interpolate(a.previous, snap(a), acc / dt) } : a,
        )
    let a = data[sim.cars.indexOf(sim.player)],
      d = a.d
    if (state === 'photo') {
      let mid = course.pos(d + photo.forward, a.x + photo.offset, 0.43)
      camera.orbit(mid, photo.angle, photo.height, photo.dist, photo.fov)
    } else if (state === 'intro') camera.intro(course, a, elapsed / 4.5)
    else camera.drive(course, a, cam, delta, replaying ? rep.time : sim.clock, state === 'start')
    data.forEach((v, i) => {
      let o = views[i],
        distance = abs(course.wrap(v.d - d + course.L / 2) - course.L / 2)
      if (o) {
        if (!replaying && v.finish && sim.clock - v.finish > 0.12) {
          o.far.visible = false
          o.near.root.visible = false
          return
        }
        let near = distance < 21 + quality * 10 || (state === 'intro' && distance < 65)
        o.far.visible = !near && distance < 210 + quality * 68
        o.near.root.visible = near
        if (o.far.visible) course.place(o.far, v.d, v.x, 0, v.angle)
        if (!near) return
      }
      let model = o?.near || playerModel
      course.place(model.root, v.d, v.x, 0.009, v.angle)
      model.animate(v, o || state === 'photo' || state === 'intro' ? 7 : cam)
    })
    if (ghost) {
      let t = sim.clock - sim.player.start
      ghost.root.visible = !replaying && t < ghostData.at(-1)[0] && state !== 'intro'
      if (ghost.root.visible) {
        let b = samples(ghostData, t, true)
        course.place(ghost.root, b.d, b.x, 0.01, b.angle)
        ghost.animate(b, 7)
      }
    }
    stage.guide.visible = opt.level === 0 && ['drive', 'start'].includes(state)
    stage.update(eye, d, replaying ? rep.time : sim.clock, sim.wet, sim.rain, lights === 6 ? 0 : lights, data)
    if (touch && cam < 2 && ['drive', 'start'].includes(state))
      ui.querySelector('#hud')?.classList.add('onboard')
    else ui.querySelector('#hud')?.classList.remove('onboard')
    if (state === 'drive' && clock - lastHud > 0.047) {
      lastHud = clock
      drawHud()
    }
  }
  if (sim) {
    let reflect = quality >= 2 && cam < 2 && state !== 'intro' && state !== 'photo'
    for (let m of playerModel.mirrors) m.visible = reflect
    if (reflect && abs(clock - mirrorTime) > 0.084) {
      if (!rearTarget) {
        rearTarget = new T.WebGLRenderTarget(384, 128)
        rearTarget.texture.repeat.x = -1
        rearTarget.texture.offset.x = 1
      }
      mirrorTime = clock
      rearEye.position.copy(playerModel.root.localToWorld(V(0, 1.083, 1.6)))
      rearEye.lookAt(playerModel.root.localToWorld(V(0, 0.74, 12)))
      playerModel.root.visible = false
      renderer.setRenderTarget(rearTarget)
      renderer.render(stage.scene, rearEye)
      renderer.setRenderTarget(null)
      playerModel.root.visible = true
      for (let m of playerModel.mirrors)
        if (!m.material.map) {
          m.material.map = rearTarget.texture
          m.material.needsUpdate = true
        }
    }
  }
  if (state === 'photo' && photo.blur > 0) dof(stage.scene, photo.focus, photo.blur)
  else renderer.render(stage.scene, eye)
}
let frames = 0,
  total = 0
function loop(now) {
  let raw = lastFrame ? max(0, (now - lastFrame) / 1000) : 0,
    delta = min(0.12, raw)
  lastFrame = now
  elapsed += delta
  clock += delta
  if (document.hidden) {
    requestAnimationFrame(loop)
    return
  }
  let keys = input.read()
  if (state === 'intro' && elapsed > 4.5) hud(true)
  if (state === 'start') {
    let count = min(5, 1 + Math.floor(elapsed / 0.59))
    if (count > lights) {
      lights = count
      sound.beep(519, 0.157)
      drawHud()
    }
    if (elapsed > 3.74) {
      state = 'drive'
      lights = 6
      elapsed = 0
      sound.beep(1020, 0.39)
    }
  }
  if (state === 'drive') {
    acc += delta
    keys.drs = drs
    while (acc >= dt && !sim.finished) {
      sim.step(keys)
      input.consume()
      keys.shift = 0
      acc -= dt
    }
    opt.seconds += delta
    statTime += delta
    if (statTime > 15) {
      statTime = 0
      save()
    }
    if (sim.finished) finish()
  }
  if (state === 'replay' && !rep.paused) {
    rep.time = min(sim.clock, rep.time + delta * rep.rate)
    if (rep.time >= sim.clock) {
      rep.paused = true
      replay()
    } else ui.querySelector('input').value = rep.time
  }
  let a = sim?.player
  sound.update(
    state === 'drive' || state === 'start',
    a,
    sim?.cars,
    cam,
    !sim,
    sim && course.tunnel(a.d),
    sim?.rain,
    sim && abs(course.wrap(a.d + 114) - 114) < 136,
  )
  if (!['pause', 'wait', 'pit', 'results'].includes(state) || elapsed < 0.16) render(delta)
  if (raw > 0.002 && raw < 0.5 && state !== 'photo') {
    frames++
    total += raw
    if (frames >= 60) {
      let next = clamp(scale + (total > 1.55 ? -0.105 : total < 1.09 ? 0.035 : 0), 0.59, 1)
      if (next !== scale) {
        scale = next
        resize()
      }
      frames = total = 0
    }
  }
  requestAnimationFrame(loop)
}
home()
render(0)
$('load').hidden = true
requestAnimationFrame(loop)
