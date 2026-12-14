import { clamp, mix, sin, cos, min, max, abs, sqrt, random } from './art.js'
export const dt = 1 / 100,
  gears = [0, 24, 36, 49, 61, 72, 82, 91, 104],
  points = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]
export const times = (t) =>
  !Number.isFinite(t) || t < 0 ? '–:––.–––' : Math.floor(t / 60) + ':' + (t % 60).toFixed(3).padStart(6, '0')
export const compounds = ['Mjuk', 'Medium', 'Hård', 'Regn']
export const snap = (a) => [
  a.d,
  a.x,
  a.v,
  a.angle,
  a.steer,
  a.roll,
  a.gear,
  a.rpm,
  a.acc,
  a.drs ? 1 : 0,
  a.wear,
  a.wet,
]
export function interpolate(a, b, t) {
  const [d, x, v, angle, steer, roll, gear, rpm, acc, drs, wear, wet] = a.map((v, i) => mix(v, b[i], t))
  return { d, x, v, angle, steer, roll, gear: Math.round(gear), rpm, acc, drs: drs > 0.5, wear, wet }
}
export function race(path, config, event) {
  const { L, w, line, wrap, sample } = path,
    { level, mode, id, weather, manual } = config
  let solo = !['quick', 'gp', 'season'].includes(mode) || config.phase < 2
  let count = solo ? 1 : config.count,
    laps = config.phase < 2 ? 1 : config.laps,
    r = random(185 + id)
  const order =
    config.grid || [...Array(count - 1)].map((_, i) => (id + 3 + i * 7) % 20).filter((v) => v !== id)
  for (let i = 0; order.length < count - 1; i++) if (i !== id && !order.includes(i)) order.push(i)
  if (!order.includes(id)) order.splice(Math.floor(count * 0.56), 0, id)
  const rain = (t) =>
    weather === 10 ? clamp(0.24 + 0.79 * sin(t * 0.048 - 0.51)) : weather === 5 ? 1 : weather === 4 ? 0.44 : 0
  let game = {
    clock: 0,
    wet: rain(0),
    rain: rain(0),
    yellow: 0,
    blue: false,
    finished: false,
    count,
    laps,
    solo,
    replay: [],
    rank: [],
    fastest: Infinity,
  }
  let cars = (game.cars = order.slice(0, count).map((id, i) => ({
    id,
    d: solo ? 0 : -5 - i * 7.5,
    x: solo ? 0 : i % 2 ? 2.54 : -2.54,
    v: 0,
    angle: 0,
    steer: 0,
    slip: 0,
    roll: 0,
    gear: 1,
    rpm: 3900,
    acc: 0,
    drs: false,
    boost: false,
    ers: 100,
    wear: 0,
    tyre: game.wet > 0.28 ? 3 : 1,
    temp: 78,
    fuel: 100,
    shift: 0,
    lap: 0,
    start: 0,
    checkpoint: 1,
    best: Infinity,
    sectors: [],
    splits: [],
    penalty: 0,
    cut: false,
    bump: 0,
    pit: 0,
    skill: 0.925 + 0.12 * r(),
    risk: r(),
    pass: 0,
    swipe: 0,
    mistake: 0,
    wet: game.wet,
  })))
  const player = (game.player = cars.find((a) => a.id === id))
  player.tyre = config.tyre
  let replayTick = 0,
    ghostTick = 0,
    ghost = [],
    frame = 0,
    lastD = 0
  function grip(a) {
    let wet = game.wet,
      tyre = a.tyre
    return (
      (tyre === 3 ? 0.85 + 0.03 * wet : [1.045, 1, 0.965][tyre] * (1 - 0.45 * wet)) *
      (1 - 0.29 * a.wear) *
      clamp(1 - abs(a.temp - 88) * 0.002, 0.82, 1)
    )
  }
  function target(a, mu) {
    let speed = 102
    for (let ahead = 0; ahead < 265; ahead += 9) {
      let k = abs(sample(a.d + ahead).k)
      if (k < 0.002) continue
      let safe = sqrt((18 * mu) / max(0.001, k - 0.0034 * mu))
      speed = min(speed, sqrt(safe * safe + 2 * max(0, ahead - 9) * 22 * mu))
    }
    return speed
  }
  function lapCheck(a, prev) {
    let threshold = (a.lap + a.checkpoint / 24) * L
    if (prev < 0 && a.d >= 0) a.start = game.clock
    if (prev >= threshold || a.d < threshold) return
    let now = game.clock - (dt * (a.d - threshold)) / max(0.00001, a.d - prev)
    if (a.checkpoint % 8 === 0) {
      let elapsed = now - a.start,
        t = elapsed - (a.splits.at(-1) || 0)
      a.splits.push(elapsed)
      a.sectors.push(t)
      if (a === player && mode !== 'free') event('sector', a)
    }
    if (++a.checkpoint <= 24) return
    let time = now - a.start
    a.lap++
    a.last = time
    a.checkpoint = 1
    a.start = now
    a.lastSectors = a.sectors
    a.splits = []
    a.sectors = []
    if (!a.cut) a.best = min(a.best, time)
    if (a === player) {
      if (!a.cut && mode !== 'free') {
        game.fastest = min(game.fastest, time)
        let final = snap(a)
        final[0] = L
        ghost.push([time, ...final])
        event('lap', { time, ghost })
      }
      ghost = []
      ghostTick = 0
      lastD = a.lap * L
    }
    a.cut = false
    if (a.lap >= laps && mode !== 'free') {
      a.finish = now + a.penalty
    }
  }
  function step(keys, classify = false) {
    if (game.finished) return
    game.clock += dt
    game.rain = rain(game.clock)
    game.wet += dt * (game.rain - game.wet) * 0.17
    game.yellow = max(0, game.yellow - dt)
    game.blue = false
    for (let a of cars) {
      a.previous = snap(a)
      if (a.finish) continue
      a.bump = max(0, a.bump - dt)
      a.shift = max(0, a.shift - dt)
      a.mistake = max(0, a.mistake - dt)
      if (a.pit > 0) {
        a.pit -= dt
        if (a.pit <= 0) {
          a.tyre = a.next
          a.next = null
          a.temp = 76
          a.wear = 0
          a.fuel = 100
          event('pit', a)
        }
        continue
      }
      let ai = a !== player || config.computer,
        mu = grip(a),
        k = sample(a.d).k,
        look = sample(a.d + a.v * 0.19).k,
        ideal = line(a.d + 9, game.wet),
        v = a.v
      let safe = target(a, mu),
        gap = 1e5,
        front = null,
        slip = 0,
        side = 0
      for (let b of cars) {
        if (b === a || b.finish || b.pit > 0) continue
        let dd = wrap(b.d - a.d + L / 2) - L / 2,
          dx = b.x - a.x
        if (!ai && dd < 0 && dd > -40 && b.d > a.d + L * 0.65) game.blue = true
        if (dd > 0 && dd < gap && abs(dx) < 2.7) {
          gap = dd
          front = b
        }
        if (dd > 3 && dd < 43) slip = max(slip, clamp(1 - abs(dx) / 2.3) * (1 - dd / 46))
        if (abs(dd) < 7 && abs(dx) < 3.15) side -= Math.sign(dx || 1) * (3.15 - abs(dx))
      }
      a.zone =
        abs(k) < 0.0017 && abs(sample(a.d + 45).k) < 0.0025 && game.wet < 0.33 && v > 30 && !game.yellow
      let gas = keys.gas,
        brake = keys.brake,
        stick = keys.steer,
        assist = level === 0
      if (ai) {
        if (r() < dt * 0.007) a.mistake = 1.35
        if (front && gap < 23 && v > front.v - 5 && !a.pass) a.pass = front.x > 0 ? -1 : 1
        if (gap > 29 && abs(side) < 0.01) a.pass = 0
        if (a.pass && front) ideal = front.x + a.pass * (2.88 + a.risk * 0.49)
        else ideal += sin(game.clock * 0.42 + a.id) * 0.61 + (a.risk - 0.5) * 1.46
        ideal = clamp(ideal + side * 2 + a.mistake * 1.37, -w + 1.3, w - 1.3)
        let aim = min(98, safe * (0.88 + 0.043 * level)) * a.skill * (1 - 0.085 * a.mistake)
        if (front && gap < 19) aim = min(aim, max(0, front.v + (gap - 9) * 1.6))
        gas = clamp((aim - v) * 0.5) * (0.76 + level * 0.093) * a.skill
        brake = clamp((v - aim) * 0.24)
      } else if (assist) {
        if (front && gap < 28 && v > front.v && abs(a.x - front.x) < 2.1)
          brake = max(brake, clamp((v - front.v - (gap - 8) * 0.89) * 0.26))
        brake = max(brake, clamp((v - safe * 0.96) * 0.26))
        gas *= 1 - brake
      }
      let edge = abs(a.x) - w,
        curb = edge > 0 && edge < 0.83,
        off = edge >= 0.83
      mu *= off ? 0.48 : curb ? 0.84 : 1
      a.bounce = curb ? sin(a.d * 4) * 0.021 : off ? sin(a.d * 9) * 0.026 : sin(a.d * 1.6) * 0.0015
      a.drs = a.zone && (ai ? slip > 0.03 || gap < 44 : !!keys.drs) && !brake
      a.boost = (ai ? v > 29 && v < 83 && abs(k) < 0.003 : keys.boost) && a.ers > 0 && gas > 0.1
      a.ers = clamp(a.ers + dt * (brake * 9 + (a.boost ? -11 : 0.71)), 0, 100)
      let prevGear = a.gear
      if (ai || !manual || assist) {
        if (!a.shift && v > gears[a.gear] * 0.972 && a.gear < 8) a.gear++
        if (v < gears[a.gear - 1] * 0.851) a.gear--
      } else if (!a.shift) a.gear = clamp(a.gear + (keys.shift || 0), 1, 8)
      if (prevGear !== a.gear) {
        a.shift = 0.094
        if (!ai) event('shift', a)
      }
      let rev = v / gears[a.gear],
        drag = 0.00088 * v * v * (1 - 0.24 * slip - 0.18 * a.drs),
        force =
          min(13.9, 1080 / max(v, 1)) *
          (0.71 + 0.29 * clamp(rev * 1.7)) *
          (1 - 0.032 * (a.gear - 1)) *
          (rev > 1.015 ? 0 : 1)
      if (level === 2) a.fuel = max(0, a.fuel - dt * gas * 0.089)
      let aero = 0.0039 * v * v,
        traction = mu * (14 + aero * 0.48),
        push = gas * (a.shift ? 3 : force + (a.boost ? 3 : 0)) * (a.fuel ? 1 : 0.13)
      a.spin = max(0, push - traction)
      a.lock = level === 2 && !ai && brake > 0.88 && mu < 0.86
      let stopping = brake * (22 + v * v * 0.002) * mu * (a.lock ? 0.74 : 1)
      a.acc =
        min(push, traction) -
        stopping -
        drag -
        0.42 -
        (1 - gas) * 1.61 -
        (off ? 7 * clamp(v / 21) : 0) -
        sample(a.d).t.y * 9.81
      a.v = clamp(v + a.acc * dt, 0, 105)
      a.roll += ((a.lock ? 0 : v + a.spin) * dt) / 0.361
      a.rpm = clamp(3750 + gas * 1250 + rev * 9950 - a.shift * 6400 + a.spin * 120, 3600, 15000)
      let limit = (19 * mu + aero * mu) / max(6, v),
        wheelRate = min(limit, 1.37) * clamp(v / 6)
      let error = ideal - a.x,
        heading = clamp(error * 0.093, -0.206, 0.206)
      let follow = v * look + (heading - a.angle) * 4.65
      let steer = ai ? follow / max(0.08, wheelRate) : stick
      if (!ai && assist && front && gap < 37 && abs(stick) < 0.1 && !front.pit) {
        let lane = front.x > 0 ? -3.2 : 3.2
        follow += clamp((lane - ideal) * 0.38, -1.2, 1.2) * clamp((37 - gap) / 18)
      }
      if (!ai && assist) steer = clamp(follow / max(0.08, wheelRate), -0.98, 0.98) + stick * 0.91
      else if (!ai && level === 1)
        steer += clamp((v * k - a.angle * 1.56) / max(0.08, wheelRate), -0.41, 0.41)
      a.steer = mix(a.steer, clamp(steer, -1, 1), dt * (ai ? 12 : 8.8))
      let yaw = wheelRate * a.steer * (a.lock ? 0.48 : 1)
      if (level === 2 && !ai) yaw *= 1 + brake * 0.14 + a.spin * 0.034 - gas * 0.043
      a.angle = clamp(
        a.angle +
          dt *
            (yaw - (v * k * cos(a.angle)) / max(0.64, 1 - k * a.x) - a.angle * (ai || assist ? 0.51 : 0.16)),
        -1.19,
        1.19,
      )
      a.x += sin(a.angle) * v * dt
      let prev = a.d
      a.d += max(0, (cos(a.angle) * v * dt) / clamp(1 - k * a.x, 0.66, 1.33))
      if (abs(a.x) > path.limit - 1.06) {
        a.x = Math.sign(a.x) * (path.limit - 1.07)
        a.angle = -Math.sign(a.x) * 0.084
        if (!a.bump && v > 9) {
          a.v *= 0.61
          a.bump = 0.56
          game.yellow = 2.1
          if (!ai) event('hit', a)
        }
      }
      if (mode !== 'free' && !ai && edge > 1.16 && k * a.x > 0.018 && !a.cut) {
        a.penalty += 3
        a.cut = true
        event('cut', a)
      }
      a.wet = game.wet
      a.curb = curb
      a.off = off
      a.slip = abs(a.steer) * v * 0.012 + a.spin * 0.2 + (a.lock ? 1 : 0)
      a.temp += dt * (54 + v * 0.45 + a.slip * 38 + brake * 42 - game.wet * 24 - a.temp) * 0.141
      a.wear = clamp(
        a.wear + (dt * v * (1 + a.slip + [0.48, 0.21, 0.03, 0.22][a.tyre])) / (level === 2 ? 25400 : 82500),
      )
      if (a.next != null && wrap(a.d) > L - 115 && wrap(a.d) < L - 24 && a.lap >= 0 && a.d > 0) {
        a.v = 0
        a.x = -w + 0.72
        a.angle = 0
        a.pit = 3.1
        event('stop', a)
      }
      lapCheck(a, prev)
    }
    for (let i = 0; i < cars.length; i++)
      for (let j = i + 1; j < cars.length; j++) {
        let a = cars[i],
          b = cars[j]
        if (a.finish || b.finish || a.pit > 0 || b.pit > 0) continue
        let dd = wrap(a.d - b.d + L / 2) - L / 2,
          dx = a.x - b.x
        if (abs(dd) > 4.95 || abs(dx) > 1.94) continue
        let lead = dd > 0 ? a : b,
          tail = lead === a ? b : a
        let speed = tail.v - lead.v,
          push = Math.sign(dx || 1) * (1.95 - abs(dx)) * 0.5
        if (abs(dd) > 3.4 && abs(dx) < 1.76) {
          tail.v = min(tail.v, max(0, lead.v - 0.82))
          lead.v += max(0, speed) * 0.08
        } else {
          a.x = clamp(a.x + push, 1.06 - path.limit, path.limit - 1.06)
          b.x = clamp(b.x - push, 1.06 - path.limit, path.limit - 1.06)
        }
        if (speed > 5 && !tail.bump) {
          game.yellow = 1.8
          if (a === player || b === player) event('hit', player)
          tail.bump = 0.58
        }
      }
    if (classify) return
    if (mode !== 'free' && ghostTick <= game.clock && player.d >= lastD) {
      let f = snap(player)
      f[0] -= lastD
      ghost.push([game.clock - player.start, ...f])
      ghostTick = game.clock + 0.065
    }
    if (frame++ % 6 === 0 || player.finish)
      game.rank = [...cars].sort((a, b) =>
        a.finish && b.finish ? a.finish - b.finish : a.finish ? -1 : b.finish ? 1 : b.d - a.d,
      )
    if (mode !== 'free' && (game.clock >= replayTick || player.finish)) {
      game.replay.push([game.clock, ...cars.map(snap)])
      replayTick = game.clock + 0.095
    }
    if (player.finish) {
      // Continue the other drivers with the same physics, outside the player's replay.
      // Bound the work for lapped cars. They remain ordered by progress.
      const saved = { clock: game.clock, wet: game.wet, rain: game.rain }
      for (let ticks = 0; ticks < 12500 && cars.some((a) => !a.finish && a.lap >= laps - 1); ticks++)
        step({}, true)
      Object.assign(game, saved)
      game.rank = [...cars].sort((a, b) =>
        a.finish && b.finish ? a.finish - b.finish : a.finish ? -1 : b.finish ? 1 : b.d - a.d,
      )
      game.finished = true
      event('finish', game)
    }
  }
  game.reset = () => {
    player.angle = 0
    player.x = 0
    player.steer = 0
    player.v = 0
    player.gear = 1
    player.bump = 0.9
  }
  game.step = step
  game.rank = cars.slice()
  return game
}
