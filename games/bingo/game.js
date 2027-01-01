import { DEFAULT_SETTINGS, generateCards, isValidSettings, openSettings } from './settings.js';

const $ = id => document.getElementById(id);
const letters = 'BINGO';
const storageKey = 'fritidsparken.tivolibingo.v1';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const getRange = ({ min, max }) => Array.from({ length: max - min + 1 }, (_, i) => min + i);

function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeRound(settings, existingBoards) {
  const boards = existingBoards ?? (settings.mode === 'teams' ? generateCards({ ...settings, count: 2 }) : []);
  return { settings: { ...settings }, calls: [], boards, marks: boards.map(() => []), sound: true };
}

function validBoard(board, { size, min, max }) {
  if (!Array.isArray(board) || board.length !== size * size) return false;
  const numbers = board.filter(n => n !== null);
  return numbers.length === size * size - (size === 5 ? 1 : 0)
    && (size !== 5 || board[12] === null)
    && new Set(numbers).size === numbers.length
    && numbers.every(n => Number.isInteger(n) && n >= min && n <= max);
}

function loadRound() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (saved && isValidSettings(saved.settings)) {
      const { min, max, mode } = saved.settings;
      const callsValid = Array.isArray(saved.calls)
        && saved.calls.every(n => Number.isInteger(n) && n >= min && n <= max)
        && new Set(saved.calls).size === saved.calls.length;
      const teamCount = mode === 'teams' ? 2 : 0;
      const boardsValid = Array.isArray(saved.boards) && saved.boards.length === teamCount
        && saved.boards.every(board => validBoard(board, saved.settings));
      const marksValid = boardsValid && Array.isArray(saved.marks) && saved.marks.length === teamCount
        && callsValid && saved.marks.every((marks, team) => Array.isArray(marks)
          && new Set(marks).size === marks.length
          && marks.every(n => saved.calls.includes(n) && saved.boards[team].includes(n)));
      if (callsValid && boardsValid && marksValid && typeof saved.sound === 'boolean') return saved;
    }
  } catch { /* A private window can disable session storage. */ }
  return makeRound(DEFAULT_SETTINGS);
}

let round = loadRound();
let remaining = [];
let drawing = false;
let drawFrame;
let confettiTimer;
let audio;
let expanded = false;

// Keep the draw on a real-time clock even when a device paints infrequently.
// Time spent in a background tab is excluded from the five-second roll.
let hiddenAt = document.hidden ? performance.now() : null;
let hiddenTime = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hiddenAt ??= performance.now();
  } else if (hiddenAt !== null) {
    hiddenTime += performance.now() - hiddenAt;
    hiddenAt = null;
  }
});

function visibleTime() {
  return (hiddenAt ?? performance.now()) - hiddenTime;
}

function saveRound() {
  try { sessionStorage.setItem(storageKey, JSON.stringify(round)); } catch { /* Play without storage. */ }
}

function columnFor(number) {
  const { min, max } = round.settings;
  return letters[Math.floor((number - min) * letters.length / (max - min + 1))];
}

function announce(message) {
  $('status').textContent = message;
}

function drawLabel(text) {
  const label = $('draw-label');
  if (label) label.textContent = text;
  else $('draw').textContent = text;
}

function refreshDrawButton() {
  $('draw').disabled = drawing || !remaining.length;
  for (const id of ['settings', 'print', 'bingo']) $(id).disabled = drawing;
  drawLabel(drawing ? 'Blandar kulorna…' : remaining.length ? 'Dra ett nummer' : 'Alla nummer dragna');
}

function setToggle(button, active, label) {
  button.setAttribute('aria-pressed', String(active));
  button.setAttribute('aria-label', label);
  button.title = label;
}

function renderLatest() {
  const calls = round.calls;
  const latest = calls.at(-1);
  const machine = $('machine');
  if (latest === undefined) delete machine.dataset.column;
  else machine.dataset.column = columnFor(latest);
  machine.classList.toggle('revealed', latest !== undefined);
  $('count-drawn').textContent = calls.length;
  $('count-total').textContent = round.settings.max - round.settings.min + 1;
  $('count-left').textContent = remaining.length;

  const recent = [];
  for (let i = 0; i < 5; i++) {
    const n = calls[calls.length - i - 1];
    const ball = document.createElement('span');
    ball.className = 'recent-ball';
    if (n === undefined) {
      ball.classList.add('empty');
      ball.setAttribute('aria-hidden', 'true');
      ball.textContent = '–';
    } else {
      ball.dataset.column = columnFor(n);
      ball.classList.toggle('is-latest', i === 0);
      ball.textContent = n;
    }
    recent.push(ball);
  }
  $('recent').replaceChildren(...recent);
  for (const cell of $('calls-grid').children) {
    const n = Number(cell.dataset.number);
    const called = calls.includes(n);
    cell.classList.toggle('called', called);
    cell.classList.toggle('latest', n === latest);
    cell.setAttribute('aria-label', n === latest ? n + ', senast dragen' : called ? n + ', dragen' : String(n));
  }
  refreshDrawButton();
}

function prepareSound() {
  if (!round.sound) return;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (Audio && !audio) audio = new Audio();
    if (audio?.state === 'suspended') audio.resume().catch(() => {});
  } catch { /* Visual feedback is always available. */ }
}

function melody(notes, wave = 'sine') {
  if (!round.sound || !audio || audio.state !== 'running') return;
  for (const [frequency, at, duration, volume] of notes) {
    const start = audio.currentTime + at;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(gain).connect(globalThis.FPGameAudio?.output(audio) || audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + .025);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
}

function rackBalls(numbers) {
  return numbers.map((n, i) => {
    const ball = document.createElement('span');
    ball.className = 'rack-ball';
    ball.dataset.column = columnFor(n);
    ball.style.setProperty('--i', i % 9);
    ball.textContent = n;
    return ball;
  });
}

function rackWindow(numbers, selected) {
  const choices = shuffled(numbers.filter(n => n !== selected));
  const visible = choices.slice(0, selected === undefined ? 9 : 8);
  if (selected !== undefined) visible.splice(4, 0, selected);
  return rackBalls(visible);
}

// Reuse seven whole balls. Each number stays on the same sphere until it
// leaves the scene, including the winning ball as it rolls into the pointer.
const carousel = Array.from({ length: 7 }, () => {
  const ball = document.createElement('span');
  ball.className = 'carousel-ball';
  const face = document.createElement('span');
  face.className = 'carousel-face';
  const brand = document.createElement('small');
  brand.textContent = 'BINGO';
  const label = document.createElement('b');
  label.className = 'carousel-value';
  const stars = document.createElement('i');
  stars.textContent = '★ ★ ★';
  face.append(brand, label, stars);
  ball.append(face);
  $('number-drum').append(ball);
  return { ball, label };
});

// Orthographic projection matches the drum's CSS tracks exactly. Keep the
// readable numeral in HTML, including in browsers without a WebGL context.
function lacquerDrum(T) {
  if (!T || matchMedia('(forced-colors: active)').matches) return;
  const drum = $('number-drum');
  const gl = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl.capabilities.isWebGL2) {gl.dispose(); gl.forceContextLoss(); return;}
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 40);
  camera.position.z = 10;
  const scene = new T.Scene();
  const geometry = new T.SphereGeometry(.5, 48, 32);
  const colors = {B:0xd53925, I:0xe69725, N:0x148668, G:0x1673a8, O:0x954f95};
  const paint = Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, new T.Color(v)]));
  const models = carousel.map(() => {
    const m = new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { pigment: {value: paint.B}, fade: {value: 1} },
      vertexShader: `
        varying vec3 normalView;
        varying vec3 localPos;
        varying vec3 stagePos;
        void main(){
          localPos = position * 2.;
          normalView = normalMatrix * normal;
          stagePos = (modelMatrix * vec4(position,1.)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(stagePos,1.);
        }`,
      fragmentShader: `
        varying vec3 normalView;
        varying vec3 localPos;
        varying vec3 stagePos;
        uniform vec3 pigment;
        uniform float fade;
        float lamp(vec2 point, vec2 size){
          vec2 light = 1.-smoothstep(size-.024,size+.024,abs(point));
          return light.x*light.y;
        }
        void main(){
          vec3 n=normalize(normalView), r=reflect(vec3(0.,0.,-1.),n);
          float fresnel=pow(1.-clamp(n.z,0.,1.),3.);
          float radius=length(localPos.xy);
          float aa=max(.003,fwidth(radius));
          float face=1.-smoothstep(.722-aa,.722+aa,radius);
          float band=1.-smoothstep(.017-aa,.017+aa,abs(radius-.755));
          vec3 lacquer=mix(pigment,vec3(1.,.945,.755),face);
          float key=clamp(dot(n,normalize(vec3(-.57,.82,1.))),0.,1.);
          vec3 col=lacquer*(.28+.87*key+.36*face);
          col=mix(col,vec3(1.,.65,.21)*(.51+.4*sin(11.*r.x+3.*r.y)+key),band);
          vec2 ray=r.xy+stagePos.xy*.079;
          float panels=lamp(ray-vec2(-.49,.63),vec2(.21,.068))+
                       lamp(ray-vec2(-.23,.69),vec2(.025,.069))+
                       .66*lamp(ray-vec2(.78,.32),vec2(.04,.18));
          float bulbs=pow(abs(cos(atan(r.y,r.x)*13.)),16.)*exp(-abs(r.z+.54)*53.);
          col+=vec3(1.,.8,.51)*(bulbs*1.6+panels*.96);
          col+=vec3(.11,.29,.36)*exp(-abs(r.y+.65)*12.)*(1.-face);
          col+=vec3(.52,.38,.28)*fresnel;
          col*=.84+.16*smoothstep(-1.,-.66,n.y);
          gl_FragColor=vec4(col,fade);
          #include <colorspace_fragment>
        }`
    });
    const orb=new T.Mesh(geometry,m);
    scene.add(orb);
    return orb;
  });
  const canvas=gl.domElement;
  canvas.className='glass-reel';
  canvas.setAttribute('aria-hidden','true');
  drum.prepend(canvas);
  let live=true;
  const resize=()=>{
    if(!live) return;
    const w=drum.clientWidth,h=drum.clientHeight,d=carousel[0].ball.offsetWidth;
    if(!w||!h||!d) return;
    camera.top=h/(2*d);camera.bottom=-camera.top;
    camera.right=w/(2*d);camera.left=-camera.right;
    camera.updateProjectionMatrix();
    gl.setPixelRatio(Math.min(2,devicePixelRatio));
    gl.setSize(w,h,false);
    draw();
  };
  function draw(){
    if(!live)return;
    gl.render(scene,camera);
    drum.classList.add('drum-3d');
  }
  const observer=new ResizeObserver(resize);
  observer.observe(drum);
  observer.observe(carousel[0].ball);
  canvas.addEventListener('webglcontextlost',()=>{
    live=false;
    observer.disconnect();
    drum.classList.remove('drum-3d');
    canvas.remove();
    geometry.dispose(); models.forEach(o=>o.material.dispose()); gl.dispose();
  },{once:true});
  resize();
  return {
    move(index,relative,depth,scale,rotation,opacity,column){
      const o=models[index];
      o.position.set(relative*.98,-depth*depth*.026,-depth);
      o.scale.setScalar(scale);
      o.rotation.z=-rotation*Math.PI/180;
      o.material.uniforms.pigment.value=paint[column]||paint.B;
      o.material.uniforms.fade.value=opacity;
      o.visible=opacity>.01&&Math.abs(relative)*.98<camera.right+.51;
    },
    draw
  };
}
let reel;
try { if(window.ResizeObserver) reel=lacquerDrum(window.THREE); } catch { /* CSS carousel */ }

function showCarousel(sequence, position, reduced = false) {
  const center = Math.round(position);
  for (let offset = -3; offset <= 3; offset++) {
    const index = center + offset;
    const { ball, label } = carousel[index % carousel.length];
    const value = sequence[index];
    if (ball.dataset.number !== String(value)) {
      label.textContent = String(value);
      ball.dataset.number = String(value);
      ball.dataset.column = value === '?' ? 'B' : columnFor(value);
    }
    // Reduce Motion keeps the slots still and softens the change of number.
    const relative = reduced ? offset : index - position;
    const depth = Math.min(Math.abs(relative), 3);
    const scale = 1 - depth * .105;
    const rotation = relative * 19;
    const fade = reduced ? 1 - .2 * Math.abs(position - center) : 1;
    ball.style.transform = 'translate(-50%, -50%) translate3d('
      + (relative * 98).toFixed(2) + '%, ' + (depth * depth * 2.6).toFixed(2)
      + '%, 0) rotate(' + rotation.toFixed(2) + 'deg) scale(' + scale.toFixed(4) + ')';
    ball.style.opacity = String(fade * Math.max(0, 1 - depth * .18 - Math.max(0, depth - 2) * .46));
    ball.style.zIndex = String(10 - Math.abs(offset));
    ball.classList.toggle('at-center', offset === 0);
    reel?.move(index % carousel.length,relative,depth,scale,rotation,Number(ball.style.opacity),ball.dataset.column);
  }
  reel?.draw();
}

function rebuild() {
  cancelAnimationFrame(drawFrame);
  $('ball-rack').style.transform = '';
  drawing = false;
  $('machine').classList.remove('drawing');
  const numbers = getRange(round.settings);
  remaining = shuffled(numbers.filter(n => !round.calls.includes(n)));
  document.body.dataset.theme = round.settings.theme;
  $('range-label').textContent = round.settings.min + '–' + round.settings.max;
  $('mode-label').textContent = round.settings.mode === 'teams' ? 'Två lag' : 'Enskilda spelare';
  setToggle($('sound'), round.sound, round.sound ? 'Stäng av ljudet' : 'Slå på ljudet');
  const cells = numbers.map(n => {
    const cell = document.createElement('span');
    cell.className = 'number-cell';
    cell.dataset.number = n;
    cell.dataset.column = columnFor(n);
    cell.textContent = n;
    return cell;
  });
  $('calls-grid').replaceChildren(...cells);
  const latest = round.calls.at(-1);
  const resting = rackWindow(numbers, latest);
  if (latest === undefined) resting[4].textContent = '?';
  $('ball-rack').replaceChildren(...resting);
  showCarousel(resting.map(ball => ball.textContent), 4);
  renderTeams();
  renderLatest();
}

// Integrate a short acceleration, a steady roll and a longer braking phase.
// Both reels use this same distance in whole and fractional ball positions.
function rollingDistance(time, cruiseSteps, brakeSteps) {
  const runUp = 0.09;
  // Linear acceleration, steady speed through the whole range, then ease to rest.
  // Choose the speed so the final braking curve meets the cruise without a jolt.
  const speed = (cruiseSteps + 2.5 * brakeSteps) / (1 - runUp / 2);
  const brakeDuration = 2.5 * brakeSteps / speed;
  if (time < runUp) return speed * time * time / (2 * runUp);
  if (time < 1 - brakeDuration) return speed * (time - runUp / 2);
  return cruiseSteps + brakeSteps * (1 - ((1 - time) / brakeDuration) ** 2.5);
}

function drawNumber() {
  if (drawing || !remaining.length || document.querySelector('dialog[open]')) return;
  drawing = true;
  refreshDrawButton();
  prepareSound();

  const rack = $('ball-rack');
  const machine = $('machine');
  const numbers = getRange(round.settings);
  const winner = remaining.at(-1);
  const landing = rackWindow(numbers, winner);
  const rackCenter = Math.floor(landing.length / 2);
  const lap = shuffled(numbers);
  if (lap[0] === Number(rack.lastElementChild.textContent)) {
    [lap[0], lap[1]] = [lap[1], lap[0]];
  }
  const landingNumbers = landing.map(ball => Number(ball.textContent));
  const extra = shuffled(numbers.filter(n => n !== lap.at(-1) && !landingNumbers.includes(n)))
    .slice(0, Math.floor(numbers.length / 7));
  if (!extra.length && lap.at(-1) === landingNumbers[0]) {
    const last = lap.length - 1;
    [lap[last], lap[last - 1]] = [lap[last - 1], lap[last]];
  }
  rack.append(...rackBalls([...lap, ...extra]), ...landing);
  const cruiseSteps = rackCenter + lap.length;
  const brakeSteps = extra.length + rackCenter + 1;
  const steps = cruiseSteps + brakeSteps;
  const sequence = Array.from(rack.children, ball => ball.textContent);
  const duration = 5000;
  machine.classList.remove('revealed');
  machine.classList.add('drawing');

  function positionReels(position) {
    showCarousel(sequence, rackCenter + position, reducedMotion.matches);
    const rackPosition = reducedMotion.matches ? Math.round(position) : position;
    rack.style.transform = 'translate3d(calc(var(--step) * ' + (steps / 2 - rackPosition) + '), 0, 0)';
  }

  let previewCell;
  function land() {
    previewCell?.classList.remove('passing');
    remaining.pop();
    round.calls.push(winner);
    rack.replaceChildren(...landing);
    rack.style.transform = '';
    drawing = false;
    machine.classList.remove('drawing');
    renderLatest();
    updateTeamCells();
    saveRound();
    melody([[523.25, 0, .16, .055], [783.99, .09, .29, .05]]);
    announce('Nummer ' + winner + '.' + (remaining.length ? '' : ' Alla nummer är dragna.'));
  }

  let lastSlot = 0;
  let startedAt;
  positionReels(0);
  function roll() {
    const now = visibleTime();
    startedAt ??= now;
    const elapsed = now - startedAt;
    if (elapsed >= duration) {
      positionReels(steps);
      land();
      return;
    }
    const position = rollingDistance(elapsed / duration, cruiseSteps, brakeSteps);
    positionReels(position);
    const slot = Math.round(position);
    if (slot !== lastSlot) {
      lastSlot = slot;
      previewCell?.classList.remove('passing');
      if (!reducedMotion.matches && slot > 0) {
        const number = Number(sequence[rackCenter + slot]);
        previewCell = $('calls-grid').children[number - round.settings.min];
        previewCell.classList.add('passing');
      }
      melody([[640 + (slot % 3) * 45, 0, .055, .023]], 'triangle');
    }
    drawFrame = requestAnimationFrame(roll);
  }
  drawFrame = requestAnimationFrame(roll);
}

function winningLines(board, marks, size) {
  const filled = i => board[i] === null || marks.includes(board[i]);
  const span = Array.from({ length: size }, (_, i) => i);
  const lines = [];
  for (const k of span) {
    lines.push(span.map(i => k * size + i), span.map(i => i * size + k));
  }
  lines.push(span.map(i => i * size + i), span.map(i => i * size + size - 1 - i));
  return lines.filter(line => line.every(filled));
}

function teamWon(board, marks) {
  if (round.settings.goal === 'full') return board.every(n => n === null || marks.includes(n));
  return winningLines(board, marks, round.settings.size).length > 0;
}

function renderTeams() {
  const teams = $('teams');
  teams.hidden = round.settings.mode !== 'teams';
  const cards = round.boards.map((board, team) => {
    const card = document.createElement('section');
    card.className = 'team-card';
    card.dataset.team = team + 1;
    const heading = document.createElement('h3');
    heading.className = 'team-card-title';
    heading.textContent = 'Lag ' + (team + 1);
    const grid = document.createElement('div');
    grid.className = 'team-grid';
    grid.style.setProperty('--size', round.settings.size);
    grid.setAttribute('aria-label', heading.textContent + 's bingobricka');
    for (const n of board) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'team-cell';
      if (n === null) {
        cell.textContent = '★';
        cell.setAttribute('aria-label', 'Friruta, redan markerad');
        cell.classList.add('free');
      } else {
        cell.textContent = n;
        cell.dataset.number = n;
      }
      grid.append(cell);
    }
    const result = document.createElement('p');
    result.className = 'team-result';
    card.append(heading, grid, result);
    return card;
  });
  teams.replaceChildren(...cards);
  updateTeamCells();
}

function updateTeamCells() {
  const teams = $('teams');
  round.boards.forEach((board, team) => {
    const card = teams.children[team];
    const marks = round.marks[team];
    const won = teamWon(board, marks);
    for (const cell of card.querySelectorAll('.team-cell')) {
      const free = !cell.hasAttribute('data-number');
      const n = Number(cell.dataset.number);
      const marked = free || marks.includes(n);
      const available = !marked && round.calls.includes(n);
      cell.disabled = !available;
      cell.classList.toggle('available', available);
      cell.classList.toggle('marked', marked);
      cell.setAttribute('aria-pressed', String(marked));
      if (!free) cell.setAttribute('aria-label', n + (marked ? ', markerat' : available ? ', markera' : ', väntar på dragning'));
    }
    card.classList.toggle('winner', won);
    const goal = round.settings.goal === 'full' ? 'Full bricka' : 'En rad';
    card.querySelector('.team-result').textContent = won ? 'Bingo! ' + goal : 'Mål: ' + goal;
  });
}

$('teams').addEventListener('click', event => {
  const cell = event.target.closest('.team-cell.available');
  if (!cell || cell.disabled) return;
  const team = Number(cell.closest('.team-card').dataset.team) - 1;
  const n = Number(cell.dataset.number);
  const marks = round.marks[team];
  if (!round.boards[team].includes(n) || !round.calls.includes(n) || marks.includes(n)) return;
  const previouslyWon = teamWon(round.boards[team], marks);
  marks.push(n);
  updateTeamCells();
  saveRound();
  prepareSound();
  if (!previouslyWon && teamWon(round.boards[team], marks)) {
    celebrate('Bingo för lag ' + (team + 1) + '!', round.settings.goal === 'full'
      ? 'Hela brickan är markerad!' : 'Ni fick en hel rad!');
  } else {
    melody([[659.25, 0, .15, .035]]);
    announce('Lag ' + (team + 1) + ' markerade ' + n + '.');
  }
});

function applySettings(next) {
  const changeRound = ['min', 'max', 'size', 'mode'].some(key => next[key] !== round.settings[key])
    || (next.mode === 'teams' && next.goal !== round.settings.goal);
  if (changeRound) {
    const sound = round.sound;
    round = makeRound(next);
    round.sound = sound;
    rebuild();
    announce('En ny omgång är redo.');
  } else {
    round.settings = { ...next };
    document.body.dataset.theme = next.theme;
    updateTeamCells();
  }
  saveRound();
}

function showSettings(section) {
  if (drawing) return;
  openSettings(round.settings, {
    section,
    roundActive: round.calls.length > 0,
    onSave: applySettings,
    getTeamCards: () => round.boards
  });
}

function showDialog(dialog) {
  if (dialog && !dialog.open) dialog.showModal();
}

function closeDialog(dialog) {
  if (dialog?.open) dialog.close();
}

function reset(newBoards = false) {
  const { sound, settings, boards } = round;
  round = makeRound(settings, newBoards ? undefined : boards);
  round.sound = sound;
  rebuild();
  saveRound();
  announce('Ny omgång. Dra det första numret.');
}

function celebrate(heading = 'Bingo!', message = 'Hurra! Kontrollera brickan mot de dragna numren.') {
  const dialog = $('bingo-dialog');
  if ($('bingo-heading')) $('bingo-heading').textContent = heading;
  if ($('bingo-message')) $('bingo-message').textContent = message;
  showDialog(dialog);
  prepareSound();
  melody([[523.25, 0, .2, .07], [659.25, .1, .2, .07], [783.99, .2, .27, .07], [1046.5, .36, .42, .055]]);
  const host = $('confetti');
  if (!host || reducedMotion.matches) return;
  const colors = ['#ffc959', '#ff8474', '#55c6ba', '#f1e6ca', '#b9a4f5'];
  const pieces = Array.from({ length: 36 }, (_, i) => {
    const piece = document.createElement('i');
    piece.className = 'confetti-piece';
    piece.style.setProperty('--x', Math.random() * 100 + '%');
    piece.style.setProperty('--delay', Math.round(Math.random() * 360) + 'ms');
    piece.style.setProperty('--drift', Math.round(Math.random() * 170 - 85) + 'px');
    piece.style.setProperty('--turn', Math.round(Math.random() * 560 - 280) + 'deg');
    piece.style.setProperty('--color', colors[i % colors.length]);
    return piece;
  });
  host.replaceChildren(...pieces);
  clearTimeout(confettiTimer);
  confettiTimer = setTimeout(() => host.replaceChildren(), 2700);
}

function updateFullscreen() {
  const active = Boolean(document.fullscreenElement) || expanded;
  document.body.classList.toggle('is-expanded', active);
  setToggle($('fullscreen'), active, active ? 'Avsluta helskärm' : 'Visa i helskärm');
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (expanded) expanded = false;
    else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    else expanded = true;
  } catch { expanded = !expanded; }
  updateFullscreen();
}

$('draw').addEventListener('click', drawNumber);
$('settings').addEventListener('click', () => showSettings('settings'));
$('print').addEventListener('click', () => showSettings('print'));
$('sound').addEventListener('click', () => {
  round.sound = !round.sound;
  setToggle($('sound'), round.sound, round.sound ? 'Stäng av ljudet' : 'Slå på ljudet');
  if (round.sound) {
    prepareSound();
    melody([[659.25, .02, .17, .05]]);
  } else if (audio?.state === 'running') {
    audio.suspend().catch(() => {});
  }
  saveRound();
});
$('bingo').addEventListener('click', () => {
  if (!drawing) celebrate();
});
$('restart').addEventListener('click', () => {
  const teamGame = round.settings.mode === 'teams';
  $('team-redeal').hidden = !teamGame;
  $('new-team-boards').checked = false;
  if (drawing || round.calls.length || teamGame) showDialog($('restart-dialog'));
  else reset();
});
$('restart-confirm').addEventListener('click', () => {
  closeDialog($('restart-dialog'));
  reset(round.settings.mode === 'teams' && $('new-team-boards').checked);
  $('draw').focus();
});
$('help').addEventListener('click', () => showDialog($('guide-dialog')));
$('fullscreen').addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange', updateFullscreen);
for (const id of ['guide-dialog', 'bingo-dialog', 'restart-dialog']) {
  const dialog = $(id);
  dialog.addEventListener('click', event => {
    if (event.target.closest('[data-close]')) closeDialog(dialog);
    else if (event.target === dialog) {
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closeDialog(dialog);
    }
  });
}
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
      || document.querySelector('dialog[open]')) return;
  if (event.code === 'Escape' && expanded) {
    expanded = false;
    updateFullscreen();
  }
  if (event.code !== 'Space' || event.target.closest('button, a, input, select, textarea, [contenteditable="true"]')) return;
  event.preventDefault();
  if (!event.repeat) drawNumber();
});

rebuild();
saveRound();
updateFullscreen();
