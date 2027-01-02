'use strict';
// Run with node --test tests/kart-roulette.test.cjs (Node 22.7+).
// The same simulation, kart definitions and track splines as the browser.
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
globalThis.THREE = require('../js/vendor/three.min.js');

let Race, tracks, paths, arsenal;
const dt = 1 / 60;
const special = 'Kometen';
before(async () => {
  ({ Race } = await import('../games/kart-racing/race.js'));
  ({ tracks, arsenal } = await import('../games/kart-racing/circuits.js'));
  const { makePath } = await import('../games/kart-racing/path.js');
  paths = tracks.map(makePath);
  assert.equal(paths.length, 12);
});

function frame(race, controls = {}) {
  race.step(dt, { turn: 0, gas: false, brake: false, drift: false, fire: false, ...controls });
}

// Use stationary peer samples so the human can cross a precise position
// boundary during a roll without depending on the AI's random decisions.
function setup(i, mode = 'quick') {
  const race = new Race(paths[i], tracks[i], {
    kart: i % 8, driver: 0, mode, laps: 2, level: 1
  });
  race.t = 9;
  const [me, ...peers] = race.racers;
  me.d = race.items[0].u * race.path.length;
  for (const [j, peer] of peers.entries()) {
    peer.remote = true;
    peer.d = me.d + 40 + j * 25;
    peer.sample = { d: peer.d, l: 0, hop: 0, at: 0 };
  }
  return { race, me, peers };
}

function collect(race) {
  const me = race.racers[0];
  frame(race);
  assert.ok(me.roll, 'A question mark starts a roll');
  assert.equal(me.item, null, 'No usable or revealed item at pickup');
  assert.equal(race.fire(me), false, 'Inputs cannot consume a rolling item');
  for (let i = 0; i < 30; i++) frame(race, { fire: true });
  assert.ok(me.roll, 'A held key does not skip the spin');
  assert.equal(me.item, null);
  assert.ok(!me.comet && !me.boost && !race.shots.length);
}

function reveal(race) {
  const me = race.racers[0];
  const started = me.roll.start;
  for (let i = 0; i < 96 && me.roll && race.t - started < 1.6; i++) frame(race);
  assert.ok(!me.roll, 'Roll settles within 1.6 seconds');
  assert.ok(arsenal[me.item], 'Resolved item exists in the arsenal');
  return me.item;
}

test('All circuits allow a last-place roll, activation and protected catch-up', () => {
  assert.ok(!arsenal[special].throw, 'Online projectile indices must stay stable');
  for (const [i, track] of tracks.entries()) {
    const { race, me, peers } = setup(i);
    collect(race);
    assert.equal(reveal(race), special, track.name);
    assert.ok(!me.comet, 'The power waits for input');
    me.l = i % 2 ? -4 : 4;
    frame(race, { fire: true });
    assert.ok(me.comet > 0 && me.comet <= 5.2, track.name);
    assert.notEqual(me.item, special);
    const start = me.d;
    let peak = 0, steps = 0;
    while (me.comet > 0 && steps++ < 330) {
      // A regular shield absorbs one hit. The special must survive both.
      if (steps === 28) {
        race.strike(me, true);
        race.impact({ item: 'Konfettiraket', from: 1 }, me);
        assert.equal(me.spin, 0);
        assert.equal(me.ice, 0);
        assert.equal(me.hit, 0);
      }
      frame(race);
      assert.ok(Number.isFinite(me.d + me.v + me.l + me.hop), track.name);
      assert.ok(me.v >= 0 && me.v <= 74, 'Within the multiplayer speed limit');
      assert.ok(Math.abs(me.l) <= (me.alt ? 2.81 : 7.16), track.name);
      peak = Math.max(peak, me.v);
    }
    assert.ok(!me.comet, 'Auto-drive ends');
    assert.ok(peak > 50 && me.d > start + 75, 'Catch-up works without throttle');
    assert.ok(peers.every(p => !p.roll && !p.comet), 'Peers are never simulated locally');
    const endSpeed = me.v;
    for (let j = 0; j < 42; j++) frame(race, { brake: true });
    assert.ok(me.v < endSpeed, 'Driver regains braking control');
  }
});

test('Time trial, free drive, first place, ties and a departed sole rival cannot win Kometen', () => {
  for (const mode of ['time', 'free']) {
    const { race } = setup(0, mode);
    collect(race);
    const result = reveal(race);
    assert.ok(!arsenal[result].throw && result !== special);
  }
  for (const state of ['leader', 'tied', 'alone', 'overtakes', 'fallsBack']) {
    const { race, me, peers } = setup(1);
    race.racers.length = 2;
    const peer = peers[0];
    if (state === 'leader' || state === 'fallsBack') peer.d = me.d - 15;
    if (state === 'tied') Object.assign(peer, { d: me.d, l: 4 });
    if (state === 'alone') peer.left = true;
    collect(race);
    if (state === 'overtakes') peer.d = me.d - 10;
    if (state === 'fallsBack') peer.d = me.d + 10;
    assert.notEqual(reveal(race), special, state);
  }
});

test('A remote throw during a roll does not use or cancel the local item', () => {
  const { race, me, peers } = setup(2);
  race.racers.length = 2;
  peers[0].d = me.d + 8;
  collect(race);
  peers[0].item = 'Snöboll';
  assert.ok(race.fire(peers[0], me));
  assert.equal(race.shots.length, 1);
  assert.equal(reveal(race), special);
  assert.ok(!peers[0].roll);
});

test('Normal racing remains completable on every track with repeated item inputs', () => {
  for (const [i, track] of tracks.entries()) {
    const path = paths[i];
    const race = new Race(path, track, { kart: i % 8, driver: 0, mode: 'gp', laps: 3, level: i % 3 });
    const me = race.racers[0];
    let spun = false;
    for (let j = 0; j < 30000 && !race.finished; j++) {
      const bend = path.at(me.d).right.dot(path.at(me.d + 9).f) * 4;
      const turn = Math.max(-1, Math.min(1, bend * 0.65 - me.l * 0.35));
      frame(race, { gas: true, turn, drift: true, fire: true });
      spun ||= !!me.roll;
    }
    assert.ok(spun && race.finished, track.name);
    assert.equal(me.laps.length, 3);
    assert.ok(race.racers.every(p => Number.isFinite(p.d + p.v + p.hop)));
    assert.equal(race.fire(me), false);
  }
});

test('A driver still behind cannot chain the special until 15 seconds after activation', () => {
  const { race, me, peers } = setup(11);
  for (const peer of peers) peer.d += race.path.length;
  collect(race);
  assert.equal(reveal(race), special);
  frame(race, { fire: true });
  const activated = race.t;
  for (let j = 0; j < 480; j++) frame(race, { brake: true });
  assert.equal(me.comet, 0);
  assert.ok(!me.roll);
  me.d = race.items[4].u * race.path.length;
  me.v = me.l = 0;
  frame(race);
  assert.ok(me.roll);
  assert.notEqual(reveal(race), special);
  for (let j = 0; j < 430 && race.t < activated + 15.1; j++) frame(race);
  me.d = race.items[5].u * race.path.length;
  frame(race);
  assert.ok(me.roll);
  assert.equal(reveal(race), special);
});

test('The final question mark settles before the finish even at catch-up speed', () => {
  for (const [i, track] of tracks.entries()) {
    const { race, me, peers } = setup(i);
    const length = race.path.length;
    me.d = length * (1 + race.items.at(-1).u);
    me.lap = 1;
    me.v = 74;
    for (const peer of peers) {
      peer.d = length * 2;
      peer.done = 8;
    }
    frame(race, { gas: true });
    assert.ok(me.roll, track.name);
    for (let j = 0; j < 42 && me.roll; j++) frame(race, { gas: true });
    assert.ok(!me.roll && !me.done && arsenal[me.item], track.name);
    for (let j = 0; j < 120 && !me.done; j++) frame(race, { gas: true });
    assert.ok(race.finished, track.name);
    assert.ok(!me.roll && !me.item && !me.comet);
  }
});
