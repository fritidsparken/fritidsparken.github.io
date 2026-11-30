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
  return { get, advance };
}

function landed(get, expectedCount) {
  const drum = get('number-drum');
  assert.equal(drum.children.length, 1);
  const number = Number(drum.children[0].textContent);
  assert.equal(Number(get('ball-rack').children[4].textContent), number);
  assert.equal(Number(get('recent').children[0].textContent), number);
  const board = get('calls-grid').children;
  assert.equal(Number(board.find(cell => cell.classList.contains('latest')).textContent), number);
  assert.equal(board.filter(cell => cell.classList.contains('called')).length, expectedCount);
  assert.equal(Number(get('count-drawn').textContent), expectedCount);
  return number;
}

test('both reels move through numbers before recording one shared result', () => {
  const { get, advance } = mount();
  const drum = get('number-drum');
  const rack = get('ball-rack');
  get('draw').click();
  get('draw').click();
  const values = drum.children.map(child => child.textContent);
  assert.ok(new Set(values).size > 3, 'several different numbers pass the main window');
  const passingBalls = rack.children.slice(5, -4).map(ball => ball.textContent);
  const allNumbers = Array.from({ length: 75 }, (_, i) => i + 1);
  assert.deepEqual(passingBalls.slice(4, 79).map(Number).sort((a, b) => a - b), allNumbers);
  assert.deepEqual(values.slice(1), passingBalls, 'both reels show the same sequence through the pointer');
  const finalGlyph = drum.lastElementChild;
  const winner = Number(finalGlyph.textContent);
  advance(350);
  const earlyFrame = [drum.style.transform, rack.style.transform];
  advance(700);
  const laterFrame = [drum.style.transform, rack.style.transform];
  for (let i = 0; i < earlyFrame.length; i++) {
    assert.match(earlyFrame[i], /translate3d/);
    assert.notEqual(earlyFrame[i], laterFrame[i]);
  }
  const drumPosition = () => -Number(drum.style.transform.match(/([-\d.]+)%/)[1]) / 100;
  const atCruise = drumPosition();
  advance(350);
  const cruiseTravel = drumPosition() - atCruise;
  advance(5700);
  const nearStop = drumPosition();
  advance(350);
  const brakingTravel = drumPosition() - nearStop;
  assert.ok(brakingTravel > 0 && brakingTravel < cruiseTravel, 'the drum slows while approaching the winner');
  assert.equal(Number(get('count-drawn').textContent), 0);
  assert.ok(get('recent').children.every(ball => ball.classList.contains('empty')));
  assert.equal(get('draw').disabled, true, 'still spinning after seven seconds');
  advance(600);
  assert.equal(landed(get, 1), winner);
  assert.equal(drum.children[0], finalGlyph, 'the rolling winner stays in view at rest');
  get('draw').click();
  assert.equal(Number(drum.children[0].textContent), winner, 'new draw starts at the number already on screen');
  advance(8200);
  assert.notEqual(landed(get, 2), winner);
});

test('starting a new round while the drum is spinning cancels the old result', () => {
  const { get, advance } = mount();
  get('draw').click();
  advance(500);
  get('restart').click();
  get('restart-confirm').click();
  advance(8200);
  assert.equal(Number(get('count-drawn').textContent), 0);
  assert.equal(get('number-drum').children[0].textContent, '?');
  assert.equal(get('draw').disabled, false);
});

test('reduced motion and the last number leave the round in a consistent state', () => {
  const calls = Array.from({ length: 74 }, (_, i) => i + 1);
  const { get, advance } = mount({ reduce: true, calls });
  get('draw').click();
  const initialFrame = get('number-drum').style.transform;
  advance(32);
  assert.equal(get('number-drum').style.transform, initialFrame, 'reduced motion holds stationary readings');
  advance(7100);
  assert.equal(Number(get('count-drawn').textContent), 74);
  advance(1000);
  assert.equal(landed(get, 75), 75);
  assert.equal(get('draw').disabled, true);
  get('draw').click();
  advance(8200);
  assert.equal(landed(get, 75), 75);
});

test('the full configured interval passes before braking, including previously called numbers', () => {
  for (const [min, max] of [[27, 35], [1, 90]]) {
    const settings = { ...settingsModule.DEFAULT_SETTINGS, min, max, size: 3 };
    const range = Array.from({ length: max - min + 1 }, (_, i) => min + i);
    const { get, advance } = mount({ settings, calls: [min] });
    get('draw').click();
    const rows = get('number-drum').children;
    assert.deepEqual(rows.slice(5, 5 + range.length).map(row => Number(row.textContent)).sort((a, b) => a - b), range);
    advance(4200);
    const slot = Math.round(-Number(get('number-drum').style.transform.match(/([-\d.]+)%/)[1]) / 100);
    const preview = get('calls-grid').children.filter(cell => cell.classList.contains('passing'));
    assert.deepEqual(preview.map(cell => Number(cell.textContent)), [Number(rows[slot].textContent)]);
    advance(4000);
    assert.notEqual(landed(get, 2), min);
    assert.ok(get('calls-grid').children.every(cell => !cell.classList.contains('passing')));
  }
});
