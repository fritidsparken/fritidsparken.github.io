import { clamp, sin, abs, min, max } from './art.js'
export function audio(opt) {
  let ctx,
    out,
    filter,
    delay,
    send,
    music,
    beat = 0,
    next = 0,
    motors = [],
    wind,
    tyres,
    curb,
    rain,
    gravel,
    brake,
    crowd,
    turbo,
    other
  function node(src, vol = 0, pan = false) {
    let g = ctx.createGain()
    g.gain.value = vol
    src.connect(g)
    let p = pan ? ctx.createStereoPanner() : null
    if (p) g.connect(p).connect(filter)
    else g.connect(filter)
    return {
      src,
      p,
      volume: (v) => g.gain.setTargetAtTime(v, ctx.currentTime, 0.048),
      freq: (f) => src.frequency?.setTargetAtTime(f, ctx.currentTime, 0.029),
    }
  }
  function osc(type, pan = false) {
    let s = ctx.createOscillator()
    if (typeof type === 'string') s.type = type
    else s.setPeriodicWave(type)
    s.start()
    return node(s, 0, pan)
  }
  function noise(freq, q) {
    let b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
      a = b.getChannelData(0)
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
    let s = ctx.createBufferSource(),
      bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = freq
    bp.Q.value = q
    s.buffer = b
    s.loop = true
    s.connect(bp)
    s.start()
    return node(bp)
  }
  function init() {
    if (ctx) {
      ctx.resume().catch(() => {})
      return
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    try { ctx = new AC() } catch { return }
    ctx.resume().catch(() => {})
    out = ctx.createGain()
    out.gain.value = opt.volume * 0.3
    out.connect(globalThis.FPGameAudio?.output(ctx) || ctx.destination)
    filter = ctx.createBiquadFilter()
    filter.frequency.value = 3100
    filter.connect(out)
    delay = ctx.createDelay()
    delay.delayTime.value = 0.143
    send = ctx.createGain()
    send.gain.value = 0
    filter.connect(delay).connect(send).connect(out)
    send.connect(delay)
    let wave = ctx.createPeriodicWave(
      new Float32Array(14),
      new Float32Array([0, 0.66, 0.28, 1, 0.21, 0.128, 0.52, 0.11, 0.08, 0.23, 0.036, 0.03, 0.13, 0.05]),
    )
    motors = [osc(wave), osc(wave), osc('triangle')]
    other = osc(wave, true)
    turbo = osc('sine')
    wind = noise(541, 0.6)
    tyres = noise(1800, 6)
    curb = noise(129, 2)
    rain = noise(3400, 0.58)
    gravel = noise(750, 0.5)
    brake = noise(3400, 17)
    crowd = noise(860, 2)
    music = osc('triangle')
  }
  function beep(f, len = 0.15, vol = 0.16, end = f) {
    if (!ctx) return
    let s = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime
    s.type = 'triangle'
    s.frequency.setValueAtTime(f, t)
    s.frequency.exponentialRampToValueAtTime(end, t + len)
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    s.connect(g).connect(out)
    s.start()
    s.stop(t + len)
  }
  function update(running, car, cars, cam, menu, tunnel, storm, near) {
    if (!ctx) return
    out.gain.setTargetAtTime(opt.volume * 0.35, ctx.currentTime, 0.064)
    if (menu && opt.music && ctx.currentTime >= next) {
      next = ctx.currentTime + 0.145
      let bass = [55, 55, 49, 65.41][(beat >> 4) % 4]
      music.freq(bass)
      beep(bass * [4, 6, 8, 6, 9, 8, 6, 12][beat % 8], 0.242, 0.119)
      if (beat % 4 === 0) beep(142, 0.23, 0.64, 34)
      if (beat % 8 === 4) beep(280, 0.063, 0.17, 69)
      beat++
    }
    music.volume(menu && opt.music ? 0.24 : 0)
    if (!running) {
      for (let channel of [...motors, wind, tyres, curb, rain, gravel, brake, crowd, turbo, other])
        channel.volume(0)
      return
    }
    let { rpm, v, acc, shift, slip = 0 } = car,
      hz = rpm / 60,
      load = clamp(0.24 + acc * 0.085),
      inside = cam < 2
    send.gain.setTargetAtTime(tunnel ? 0.36 : 0, ctx.currentTime, 0.09)
    filter.frequency.setTargetAtTime(inside ? 1560 : cam === 6 ? 2450 : 4070, ctx.currentTime, 0.04)
    motors.forEach((m, i) => {
      m.freq(hz * [1, 1.008, 0.502][i] + sin(ctx.currentTime * 13) * 2)
      m.volume([0.52, 0.213, 0.27][i] * (0.46 + load * 0.53) * (shift ? 0.45 : 1))
    })
    turbo.freq(hz * 9.54)
    turbo.volume(load * 0.041)
    wind.volume(v * 0.006)
    tyres.volume(clamp(slip - 0.45) * 0.7)
    tyres.freq(1300 + v * 11)
    curb.freq(76 + v * 2)
    curb.volume(car.curb ? 0.96 : 0)
    gravel.volume(car.off ? 0.59 : 0)
    brake.volume(acc < -8 ? 0.24 : 0)
    rain.volume(storm * 0.53)
    crowd.volume(near ? 0.18 : 0.027)
    let closest = 46,
      who
    for (let a of cars) {
      let range = abs(a.d - car.d)
      if (a !== car && range < closest) {
        closest = range
        who = a
      }
    }
    if (who) {
      other.p.pan.value = clamp((who.x - car.x) / 4, -1, 1)
      other.freq((who.rpm / 60) * clamp(1 + (Math.sign(car.d - who.d) * (who.v - v)) / 338, 0.77, 1.28))
    }
    other.volume((1 - closest / 46) * 0.26)
  }
  function radio(str) {
    if (!opt.radio || !opt.volume || !window.speechSynthesis) return
    let u = new SpeechSynthesisUtterance(str)
    u.lang = 'sv-SE'
    u.rate = 1.09
    u.volume = opt.volume
    speechSynthesis.cancel()
    speechSynthesis.speak(u)
  }
  return { init, update, beep, radio }
}
