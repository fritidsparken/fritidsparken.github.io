const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const vm = require('node:vm');

const gamePath = path.join(__dirname, '../games/bingo');
const markup = readFileSync(path.join(gamePath, 'index.html'), 'utf8');
const gameScript = readFileSync(path.join(gamePath, 'game.js'), 'utf8')
  .replace(/^import [^\n]+\n/gm, '');
let settingsModule;
before(async () => {
  settingsModule = await import(pathToFileURL(path.join(gamePath, 'settings.js')));
});

class Element extends EventTarget {
  constructor() {
    super();
    this.children = [];
    this.dataset = {};
    this.style = {
      setProperty(name, value) { this[name] = value; },
      removeProperty(name) { delete this[name]; }
    };
    const classes = new Set();
    this.classList = {
      add: (...names) => names.forEach(name => classes.add(name)),
      remove: (...names) => names.forEach(name => classes.delete(name)),
      contains: name => classes.has(name),
      toggle: (name, on) => on ? classes.add(name) : classes.delete(name)
    };
  }
  get lastElementChild() { return this.children.at(-1); }
  set textContent(value) { this.text = String(value); this.children = []; }
  get textContent() {
    if (this.children.length) return this.children.map(child => child.textContent).join('');
    return this.text ?? '';
  }
  set className(names) { this.classList.add(...names.split(' ')); }
  setAttribute(key, value) { this[key] = String(value); }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  click() { this.dispatchEvent(new Event('click')); }
  showModal() { this.open = true; }
  close() { this.open = false; }
  focus() {}
}

function mount({ reduce = false, calls = [], settings = settingsModule.DEFAULT_SETTINGS } = {}) {
  const elements = Object.fromEntries([...markup.matchAll(/\bid="([^"]+)"/g)].map(match => [match[1], new Element()]));
  const get = id => elements[id];
  const doc = new EventTarget();
  doc.hidden = false;
  doc.body = new Element();
  doc.documentElement = new Element();
  doc.getElementById = get;
  doc.createElement = () => new Element();
  doc.querySelector = selector => selector === 'dialog[open]' && Object.values(elements).find(el => el.open);
  const storage = new Map();
  storage.set('fritidsparken.tivolibingo.v1', JSON.stringify({
    settings, sound: false, boards: [], marks: [], calls
  }));
  const sessionStorage = { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) };
  let now = 0;
  let nextId = 0;
  const scheduled = new Map();
  function schedule(fn, delay) {
    const id = ++nextId;
    scheduled.set(id, { at: now + delay, fn });
    return id;
  }
  function setHidden(hidden, timeWithoutFrames = 0) {
    now += timeWithoutFrames;
    doc.hidden = hidden;
    doc.dispatchEvent(new Event('visibilitychange'));
  }
  // A backgrounded or stalled tab may deliver just one frame after a long gap.
  function delayedFrame(milliseconds) {
    now += milliseconds;
    const due = [...scheduled.entries()].filter(([, task]) => task.at <= now);
    for (const [id, task] of due) {
      scheduled.delete(id);
      task.fn(now);
    }
  }
  function advance(milliseconds) {
    const deadline = now + milliseconds;
    for (;;) {
      const first = [...scheduled.entries()].sort((a, b) => a[1].at - b[1].at)[0];
      if (!first || first[1].at > deadline) break;
      scheduled.delete(first[0]);
      now = first[1].at;
      first[1].fn(now);
    }
    now = deadline;
  }
  const platform = {
    performance: { now: () => now },
    requestAnimationFrame: callback => schedule(callback, 16),
    cancelAnimationFrame: id => scheduled.delete(id),
    setTimeout: schedule,
    clearTimeout: id => scheduled.delete(id),
    matchMedia: () => ({ matches: reduce })
  };
  vm.runInNewContext(gameScript, { ...settingsModule, ...platform, document: doc, sessionStorage, window: platform });
  return { get, advance, delayedFrame, setHidden };
}

function center(get) {
  const selected = get('number-drum').children.filter(ball => ball.classList.contains('at-center'));
  assert.equal(selected.length, 1, 'the aperture has exactly one center ball');
  return selected[0];
}

function landed(get, expectedCount) {
  const ball = center(get);
  const number = Number(ball.dataset.number);
  const label = ball.children[0].children.find(node => node.classList.contains('carousel-value'));
  assert.equal(Number(label.textContent), number);
  assert.equal(Number(get('ball-rack').children[4].textContent), number);
  assert.equal(Number(get('recent').children[0].textContent), number);
  const board = get('calls-grid').children;
  assert.equal(Number(board.find(cell => cell.classList.contains('latest')).textContent), number);
  assert.equal(board.filter(cell => cell.classList.contains('called')).length, expectedCount);
  assert.equal(Number(get('count-drawn').textContent), expectedCount);
  assert.ok(board.every(cell => !cell.classList.contains('passing')));
  return number;
}

test('numbered balls travel through the aperture, brake, and keep the winning ball on screen', () => {
  const { get, advance } = mount();
  const drum = get('number-drum');
  get('draw').click();
  get('draw').click();
  advance(1024);

  const pool = [...drum.children];
  assert.equal(pool.length, 7);
  const initial = pool.map(ball => ({
    value: ball.dataset.number, pose: ball.style.transform, opacity: Number(ball.style.opacity)
  }));
  const rackPose = get('ball-rack').style.transform;
  advance(16);
  const moving = pool.filter((ball, i) => Number(ball.style.opacity) > 0.1 && initial[i].opacity > 0.1
    && ball.dataset.number === initial[i].value && ball.style.transform !== initial[i].pose);
  assert.ok(moving.length >= 2, 'multiple visible numbered balls move across successive frames');
  assert.notEqual(get('ball-rack').style.transform, rackPose);

  function passedIn(milliseconds) {
    let previous = center(get).dataset.number;
    let changes = 0;
    for (let elapsed = 0; elapsed < milliseconds; elapsed += 16) {
      advance(16);
      const number = center(get).dataset.number;
      if (number !== previous) changes++;
      previous = number;
    }
    return changes;
  }
  const cruising = passedIn(640);
  advance(2400);
  const braking = passedIn(640);
  assert.ok(cruising > braking, 'fewer balls pass the center late in the draw');
  assert.equal(get('draw').disabled, true);
  assert.equal(Number(get('count-drawn').textContent), 0);
  assert.ok(get('recent').children.every(ball => ball.classList.contains('empty')));

  advance(256);
  assert.equal(Number(get('count-drawn').textContent), 0, 'the draw is still running just before five seconds');
  let lastBall, lastNumber;
  for (let frame = 0; get('draw').disabled && frame < 7; frame++) {
    lastBall = center(get);
    lastNumber = lastBall.dataset.number;
    advance(16);
  }
  const winner = landed(get, 1);
  assert.equal(center(get), lastBall, 'the same visible ball stays in place on landing');
  assert.equal(winner, Number(lastNumber));
  assert.ok(pool.every(node => drum.children.includes(node)), 'the same seven nodes are reused');
  get('draw').click();
  assert.equal(Number(center(get).dataset.number), winner);
  advance(16000);
  assert.notEqual(landed(get, 2), winner);
});

test('a draw counts slow visible frames, pauses in a hidden tab, and can be cancelled', () => {
  const { get, advance, delayedFrame, setHidden } = mount();
  get('draw').click();
  delayedFrame(10000);
  assert.equal(center(get).dataset.number, '?', 'a delayed first paint shows the starting ball');
  assert.equal(Number(get('count-drawn').textContent), 0);
  let elapsed = 0;
  for (const frameMs of [400, 600, 480, 410, 570, 550, 490, 450, 560, 600]) {
    delayedFrame(frameMs);
    elapsed += frameMs;
    assert.equal(get('draw').disabled, elapsed < 5000, `after ${elapsed}ms of visible time`);
  }
  landed(get, 1);

  get('draw').click();
  advance(1024);
  const position = get('ball-rack').style.transform;
  setHidden(true);
  delayedFrame(2000);
  assert.equal(get('ball-rack').style.transform, position);
  setHidden(false, 10000);
  delayedFrame(16);
  advance(3900);
  assert.equal(get('draw').disabled, true);
  assert.equal(Number(get('count-drawn').textContent), 1, 'no hidden time contributes to the draw');
  advance(256);
  landed(get, 2);

  get('draw').click();
  advance(500);
  get('restart').click();
  get('restart-confirm').click();
  advance(16000);
  assert.equal(Number(get('count-drawn').textContent), 0);
  assert.equal(center(get).dataset.number, '?');
  assert.equal(get('draw').disabled, false);
});

test('all numbers pass through the carousel and it lands after five seconds at different frame rates', () => {
  for (const [min, max, frameMs] of [[27, 35, 16], [1, 75, 16], [1, 90, 1000 / 30], [1, 90, 80]]) {
    const settings = { ...settingsModule.DEFAULT_SETTINGS, min, max, size: 3 };
    const range = Array.from({ length: max - min + 1 }, (_, i) => min + i);
    const { get, delayedFrame } = mount({ settings, calls: [min] });
    get('draw').click();
    const plan = get('ball-rack').children.slice(4, -4).map(b => Number(b.textContent));
    assert.deepEqual(plan.slice(5, 5 + range.length).sort((a, b) => a - b), range);
    const centers = [];
    const visible = new Set();
    delayedFrame(frameMs);
    let framesSinceFirstPaint = 0;
    while (true) {
      const number = Number(center(get).dataset.number);
      for (const ball of get('number-drum').children) {
        if (Number(ball.style.opacity) >= 0.75) visible.add(Number(ball.dataset.number));
      }
      if (get('draw').disabled && (centers.length > 1 || number !== min)) {
        const passing = get('calls-grid').children.filter(cell => cell.classList.contains('passing'));
        assert.deepEqual(passing.map(cell => Number(cell.textContent)), [number]);
      }
      if (centers.at(-1) !== number) centers.push(number);
      if (!get('draw').disabled) break;
      framesSinceFirstPaint++;
      assert.ok(framesSinceFirstPaint <= Math.ceil(5000 / frameMs) + 1, 'the draw must finish within one frame of five seconds');
      delayedFrame(frameMs);
    }
    const elapsed = framesSinceFirstPaint * frameMs;
    assert.ok(elapsed >= 5000 && elapsed <= 5000 + frameMs + 0.001, `landed after ${elapsed}ms at ${frameMs}ms per frame`);
    assert.deepEqual([...visible].sort((a, b) => a - b), range, 'every number is visible in the lane');
    if (frameMs <= 1000 / 30) assert.deepEqual(centers, plan, 'every number crosses the pointer in order');
    assert.notEqual(landed(get, 2), min);
  }
});

test('reduced motion holds the center still and can finish the last number', () => {
  const calls = Array.from({ length: 74 }, (_, i) => i + 1);
  const { get, advance } = mount({ reduce: true, calls });
  get('draw').click();
  advance(1200);
  const pose = center(get).style.transform;
  const candidates = new Set(), opacities = new Set();
  for (let i = 0; i < 10; i++) {
    advance(16);
    const ball = center(get);
    assert.equal(ball.style.transform, pose);
    candidates.add(ball.dataset.number);
    opacities.add(ball.style.opacity);
  }
  assert.ok(candidates.size > 1 && opacities.size > 1, 'numbers change and fade without sliding');
  advance(3424);
  assert.equal(Number(get('count-drawn').textContent), 74);
  advance(320);
  assert.equal(landed(get, 75), 75);
  assert.equal(get('draw').disabled, true);
  get('draw').click();
  advance(16000);
  assert.equal(landed(get, 75), 75);
});
