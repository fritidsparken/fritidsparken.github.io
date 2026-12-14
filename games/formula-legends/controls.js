import { clamp } from './art.js'
export const bindings = {
  gas: 'KeyW',
  brake: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  cam: 'KeyC',
  reset: 'KeyR',
  boost: 'KeyE',
  drs: 'KeyQ',
  up: 'ShiftLeft',
  down: 'ControlLeft',
  pause: 'Escape',
  pit: 'KeyP',
}
export const actions = {
  gas: 'Gas',
  brake: 'Broms',
  left: 'Vänster',
  right: 'Höger',
  cam: 'Kamera',
  reset: 'Återställ',
  boost: 'ERS',
  drs: 'DRS',
  up: 'Växla upp',
  down: 'Växla ned',
  pause: 'Paus',
  pit: 'Depå',
}
export function controls(opt, send) {
  let down = new Set(),
    pointers = new Map(),
    axis = 0,
    tilt = 0,
    shift = 0,
    last = [],
    rebind
  function press(k) {
    if (k === 'up' || k === 'down') shift = k === 'up' ? 1 : -1
    else if (!['gas', 'brake', 'boost', 'left', 'right'].includes(k)) send(k)
  }
  const action = (e) =>
    ({ ArrowUp: 'gas', ArrowDown: 'brake', ArrowLeft: 'left', ArrowRight: 'right', Space: 'brake' })[
      e.code
    ] || Object.keys(opt.keys).find((k) => opt.keys[k] === e.code)
  addEventListener('keydown', (e) => {
    if (rebind) {
      e.preventDefault()
      if (e.code !== 'Escape' && !e.code.startsWith('Arrow') && e.code !== 'Space') {
        let taken = action(e)
        if (taken) opt.keys[taken] = opt.keys[rebind]
        opt.keys[rebind] = e.code
      }
      rebind = null
      send('bound')
      return
    }
    if (e.target.matches('select,input') && e.code !== 'Escape') return
    let k = action(e)
    if (!k || e.metaKey || (e.ctrlKey && k !== 'down')) return
    if (document.body.classList.contains('race')) e.preventDefault()
    down.add(e.code)
    if (!e.repeat) press(k)
  })
  addEventListener('keyup', (e) => down.delete(e.code))
  addEventListener('deviceorientation', (e) => {
    tilt = clamp(
      (innerWidth > innerHeight
        ? e.beta * Math.sign(screen.orientation?.angle === 270 ? -1 : window.orientation || 1)
        : e.gamma) / 28,
      -1,
      1,
    )
  })
  function stick(e, o) {
    let b = o.getBoundingClientRect()
    axis = clamp((e.clientX - b.left - b.width * 0.5) / (b.width * 0.414), -1, 1)
    o.firstChild.style.transform = 'translateX(' + axis * b.width * 0.32 + 'px)'
  }
  addEventListener('pointerdown', (e) => {
    let o = e.target.closest('[data-hold]')
    if (!o) return
    let k = o.dataset.hold
    o.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, k)
    o.classList.add('on')
    if (k === 'stick') stick(e, o)
    else press(k)
  })
  addEventListener('pointermove', (e) => {
    if (pointers.get(e.pointerId) === 'stick') stick(e, e.target.closest('[data-hold]'))
  })
  function release(e) {
    let k = pointers.get(e.pointerId)
    pointers.delete(e.pointerId)
    if (!k) return
    let o = document.querySelector('[data-hold="' + k + '"]')
    o?.classList.remove('on')
    if (k === 'stick') {
      axis = 0
      if (o) o.firstChild.style.transform = ''
    }
  }
  for (let t of ['pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(t, release)
  function clear() {
    down.clear()
    pointers.clear()
    axis = 0
    shift = 0
    rebind = null
  }
  addEventListener('blur', clear)
  function read() {
    let gp = navigator.getGamepads?.()[0],
      btn = (i) => gp?.buttons[i]?.value || 0
    for (let [i, k] of [
      [0, 'drs'],
      [3, 'cam'],
      [9, 'pause'],
      [2, 'reset'],
      [4, 'down'],
      [5, 'up'],
      [12, 'pit'],
    ]) {
      if (btn(i) && !last[i]) press(k)
      last[i] = btn(i)
    }
    let held = (k) => [...down].some((code) => action({ code }) === k) || [...pointers.values()].includes(k)
    let stick = gp?.axes[0] || 0
    let gas = Math.max(+(held('gas') || !!opt.auto), btn(7)),
      brake = Math.max(+held('brake'), btn(6))
    return {
      gas: gas * (1 - brake),
      brake,
      boost: held('boost') || btn(1),
      steer: clamp(
        (axis + (opt.tilt ? tilt : 0) + (Math.abs(stick) > 0.09 ? stick : 0) + held('right') - held('left')) *
          opt.sensitivity,
        -1,
        1,
      ),
      shift,
    }
  }
  return {
    read,
    clear,
    consume() {
      shift = 0
    },
    bind(k) {
      rebind = k
    },
  }
}
