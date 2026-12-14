// Run with Node 22+ from the repository root.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tracks, layout } from '../games/formula-legends/tracks.js'
import { race, interpolate } from '../games/formula-legends/race.js'
const keys = { gas: 1, brake: 0, steer: 0, drs: true, boost: true }
function setup(track, extra = {}, record = () => {}) {
  let path = layout(track)
  path.limit = path.w + (track.city || track.alpine ? 1.9 : 8)
  let cfg = { id: 0, mode: 'quick', level: 0, count: 1, steeringAssist: true, phase: 2, tyre: 1, laps: 1, ...extra }
  return [path, race(path, cfg, record)]
}
function run(r, frames = 20000) {
  let top = 0
  for (let i = 0; i < frames && !r.finished; i++) {
    r.step(keys)
    top = Math.max(top, r.player.v)
  }
  return top * 3.6
}
for (let t of tracks)
  test(t.name + ' · one full lap, solo and with 19 opponents', () => {
    for (let count of [1, 20]) {
      let sectors = 0
      let [p, r] = setup(t, { count }, (e) => {
        if (e === 'sector') sectors++
      })
      assert.ok(p.pos(0).distanceTo(p.pos(p.L)) < 1e-5)
      assert.equal(new Set(r.cars.map((a) => a.id)).size, count)
      let top = run(r)
      assert.ok(r.finished)
      assert.equal(sectors, 3)
      assert.equal(r.player.lap, 1)
      assert.equal(r.rank.length, count)
      assert.ok(r.player.d >= p.L)
      assert.ok(r.cars.every((a) => Number.isFinite(a.d) && Math.abs(a.x) <= p.limit && a.v >= 0))
      if (t.name === 'Monza' && count === 1) assert.ok(top > 330)
    }
  })
test('Ghost wraps in local lap distance, including the last frame', () => {
  let records = []
  let [path, r] = setup(tracks[6], { mode: 'time', laps: 2 }, (e, v) => {
    if (e === 'lap') records.push(v)
  })
  run(r, 30000)
  assert.equal(records.length, 2)
  for (let { ghost } of records) {
    assert.ok(ghost[0][1] < 2)
    assert.equal(ghost.at(-1)[1], path.L)
    assert.ok(ghost.every((v, i) => !i || ghost[i - 1][0] <= v[0]))
  }
  let [, start] = r.replay[0],
    [, end] = r.replay.at(-1)
  assert.ok(interpolate(start, end, 0.5).d > path.L * 0.99)
})
test('A missed sector cannot yield a lap. Reset preserves distance.', () => {
  let [p, r] = setup(tracks[0])
  r.player.d = p.L - 2
  r.player.v = 20
  run(r, 50)
  assert.ok(r.player.d > p.L)
  assert.equal(r.player.lap, 0)
  let prev = r.player.d
  r.reset()
  assert.equal(r.player.d, prev)
  assert.equal(r.player.v, 0)
})
test('Rain disables DRS. A pit changes tyres. Free drive never ends or records a replay.', () => {
  let [p, r] = setup(tracks[6], { mode: 'free', tyre: 1, weather: 5 })
  r.player.next = 3
  run(r, 12000)
  assert.equal(r.player.tyre, 3)
  assert.equal(r.finished, false)
  assert.ok(r.player.d > p.L)
  assert.equal(r.replay.length, 0)
  assert.equal(r.player.zone, false)
})
test('Manual shifting, braking and steering change the car', () => {
  let [, r] = setup(tracks[6], { manual: true, level: 2, computer: false })
  run(r, 190)
  r.step({ ...keys, shift: 1, steer: 0.82 })
  assert.equal(r.player.gear, 2)
  assert.ok(r.player.steer > 0)
  let speed = r.player.v
  for (let i = 0; i < 60; i++) r.step({ ...keys, gas: 0, brake: 1 })
  assert.ok(r.player.v < speed)
})
test('A car can restart in a wet runoff without a reset', () => {
  const [path, r] = setup(tracks[8], { weather: 5 })
  r.player.x = -path.w - 3
  run(r, 900)
  assert.ok(r.player.d > 15)
  assert.ok(Math.abs(r.player.x) < path.w)
})
test('All twenty finish Interlagos in changing weather', () => {
  const [, r] = setup(tracks[8], { weather: 10, count: 20, mode: 'season' })
  for (let i = 0; i < 25000 && !r.finished; i++) r.step({ gas: 1, brake: 0, steer: 0 })
  assert.ok(r.cars.every((a) => a.finish > 0))
})

test('Player steering remains neutral without input at every difficulty', () => {
  for (const level of [0, 1, 2]) {
    const [, r] = setup(tracks[6], { computer: false, steeringAssist: false, count: 8, level })
    r.player.v = 35
    for (let i = 0; i < 50; i++) r.step({ gas: 0, brake: 0, steer: 0 })
    assert.equal(r.player.steer, 0)
    for (let i = 0; i < 15; i++) r.step({ gas: 0, brake: 0, steer: .5 })
    assert.ok(r.player.steer > .2)
    for (let i = 0; i < 120; i++) r.step({ gas: 0, brake: 0, steer: 0 })
    assert.ok(Math.abs(r.player.steer) < .0001)
  }
})
