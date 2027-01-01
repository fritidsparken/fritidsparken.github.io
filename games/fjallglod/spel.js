"use strict";
const $ = (q) => document.querySelector(q),
  ui = $("#ui"),
  icons = {
    play: "M6 4l13 8L6 20Z",
    trail: "M2 19L10 4l5 8 2-4 5 11H2ZM7 10l3 2 3-2",
    build: "M2 20h20M4 20V9l8-6 8 6v11M9 20v-6h6v6M2 10l10-8 10 8",
    trophy: "M6 3h12v6a6 6 0 1 1-12 0V3ZM6 5H2v2q0 5 5 5M18 5h4v2q0 5-5 5M12 15v5M7 21h10",
    friends: "M4 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0M1 20a6 6 0 0 1 12 0M14 4q6 0 5 4t-5 2M16 14q6 0 6 6",
    gear: "M3 6h9m4 0h5M3 18h3m4 0h11M3 12h4m4 0h10M12 6a2 2 0 1 1 4 0 2 2 0 1 1-4 0M6 18a2 2 0 1 1 4 0 2 2 0 1 1-4 0M7 12a2 2 0 1 1 4 0 2 2 0 1 1-4 0",
    close: "M5 5l14 14M19 5L5 19",
    pause: "M8 5v14M16 5v14",
    full: "M8 3H3v5M16 3h5v5M3 16v5h5M16 21h5v-5",
    flag: "M5 22V3h14l-3 5 3 5H5",
    jump: "M12 20V4m-7 7 7-7 7 7",
    stop: "M4 6v12m5-12v12m5-12v12m5-12v12",
    again: "M3 11a9 9 0 1 1 2 7M3 4v7h7",
    back: "M19 12H5m7-7-7 7 7 7",
  };
const icon = (k) => (k ? '<svg class="ic" viewBox="0 0 24 24"><path d="' + icons[k] + '"/></svg>' : ""),
  btn = (l, fn, cls = "", ic = "") =>
    '<button class="' + cls + '" onclick="' + fn + '">' + icon(ic) + l + "</button>",
  ib = (l, k, f) =>
    '<button class="icon" aria-label="' +
    l +
    '" title="' +
    l +
    '" onclick="' +
    f +
    '">' +
    icon(k) +
    "</button>",
  stat = (a, b) => "<div><b>" + a + "</b><small>" + b + "</small></div>",
  options = (list, id) =>
    list
      .map((x, i) => '<option value="' + i + '" ' + (i === id ? "selected" : "") + ">" + x + "</option>")
      .join(""),
  sec = (t) => Math.floor(t / 60) + ":" + (t % 60).toFixed(2).padStart(5, "0"),
  pad = (i) => String(i).padStart(2, "0");
let storageOK = true;
const defaults = {
  v: 3,
  zoomCam: 0,
  lefty: false,
  last: 2,
  aid: 0,
  sound: 0.65,
  music: 0.22,
  quality: 0,
  ghost: true,
  kit: 0,
  less: false,
  contrast: false,
  records: {},
  cup: {},
  plans: [],
  cash: 60000,
  day: 1,
  fest: false,
  gates: 0,
};
let db;
try {
  db = JSON.parse(localStorage.getItem("fjallglod-parken-3"));
  if (db?.v !== 3) db = null;
} catch {
  storageOK = false;
}
db = db || defaults;
function save() {
  try {
    localStorage.setItem("fjallglod-parken-3", JSON.stringify(db));
  } catch {
    storageOK = false;
  }
}
let replayDB = null;
try {
  let q = indexedDB.open("fjallglod-klipp-3", 1);
  q.onupgradeneeded = () => q.result.createObjectStore("spår");
  q.onsuccess = () => (replayDB = q.result);
} catch {}
const memoryClips = {};
function clip(key, data) {
  if (data) memoryClips[key] = data;
  if (!replayDB) return Promise.resolve(memoryClips[key]);
  return new Promise((resolve) => {
    try {
      let s = replayDB.transaction("spår", data ? "readwrite" : "readonly").objectStore("spår"),
        q = data ? s.put(data, key) : s.get(key);
      q.onsuccess = () => resolve(q.result);
      q.onerror = () => resolve(memoryClips[key]);
    } catch {
      resolve(memoryClips[key]);
    }
  });
}
const recordKey = (id, aid = db.aid) => "g31-" + id + "-" + aid;
const skiBoard = (id) => "p" + (id + 1) + "-a" + db.aid;
const logo =
  '<div class="brand"><svg viewBox="0 0 84 44"><circle cx="53" cy="17" r="15" fill="#ffb434"/><path d="M1 42 32 5l17 20 9-9 25 26H1" fill="#fffdf3"/><path d="M14 42 32 15 26 32l10-5 14 15M47 31l11-8 14 19-16-10 4 10" fill="#123d43"/></svg>GLIMMERDAL</div>';
const awards = ["Solgul", "Glaciär", "Rönnbär", "Himmel", "Ljung"],
  animals = ["🦊 Räven", "🐻 Björnen", "🐰 Haren", "🐺 Vargen"];
let player = skier(db.kit),
  ghost = skier(0, true),
  input = {},
  race,
  mode = "race",
  page = "load",
  selected = db.last,
  freeW = 0,
  section = 0,
  readyTime = 0,
  toast = 0,
  ghostData,
  ghostIndex = 0,
  mp = [],
  people = 2,
  finish,
  finishAt = 0,
  look = 0,
  pitch = 0,
  fade = 0,
  camX = 0,
  camY = 0,
  camZ = 0,
  camYaw = 0,
  camGrade = 0,
  backPage,
  trailLive = false;
let phone = matchMedia("(pointer:coarse)").matches || innerWidth < 760;
const audioGame = (() => {
  let ac,
    wind,
    edge,
    soundGain,
    musicGain,
    pan,
    next = 0,
    idx = 0,
    lift,
    crowd;
  function noise(lo, hi) {
    let b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
      a = b.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    let s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = b;
    s.loop = true;
    f.type = "bandpass";
    f.frequency.value = lo;
    f.Q.value = hi;
    g.gain.value = 0;
    s.connect(f).connect(g).connect(pan);
    s.start();
    return g.gain;
  }
  function startAudio() {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        soundGain = ac.createGain();
        musicGain = ac.createGain();
        soundGain.connect(globalThis.FPGameAudio?.output(ac) || ac.destination);
        musicGain.connect(globalThis.FPGameAudio?.output(ac) || ac.destination);
        pan = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
        pan.connect(soundGain);
        wind = noise(335, 0.68);
        edge = noise(3400, 1.3);
        lift = noise(136, 6);
        crowd = noise(955, 1.75);
        gain();
      }
      ac.resume().catch(() => {});
    } catch {}
  }
  function gain() {
    if (ac) {
      soundGain.gain.value = db.sound;
      musicGain.gain.value = db.music;
    }
  }
  function note(f, d = 0.17, vol = 0.16, later = 0, music = false) {
    if (!ac) return;
    let st = ac.currentTime + later,
      o = ac.createOscillator(),
      g = ac.createGain();
    o.type = "sine";
    o.frequency.value = f;
    g.gain.setValueAtTime(0, st);
    g.gain.linearRampToValueAtTime(vol, st + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, st + d);
    o.connect(g).connect(music ? musicGain : soundGain);
    o.start(st);
    o.stop(st + d + 0.1);
  }
  function update() {
    if (!ac || !edge) return;
    let t = ac.currentTime,
      on = page === "race",
      sp = on ? race.speed / 24 : 0;
    wind.setTargetAtTime(on ? 0.36 * sp : 0.016, t, 0.12);
    edge.setTargetAtTime(
      on && !race.air
        ? (race.rail ? 0.28 : current.powder ? 0.095 : 0.16) *
            sp *
            (0.28 + abs(race.lean) + (input.brake ? 0.8 : 0))
        : 0,
      t,
      0.08,
    );
    if (pan.pan) pan.pan.setTargetAtTime(on ? race.lean * .52 : 0,t,.045);
    if (lift && crowd) {
      let approach = on ? clamp(1 - (race.z - current.end) / 100) : 0;
      let station = on ? clamp(1 - abs(race.x - current.x - 64) / 65) : 0;
      lift.setTargetAtTime(station * (0.105 + 0.065 * sin(t * 16)), t, 0.048);
      crowd.setTargetAtTime(approach * (0.32 + 0.054 * sin(t * 7.9)), t, 0.06);
    }
    if (t > next) {
      next = t + 0.43;
      let n = [62, 69, 74, 78, 76, 69, 66, 69, 59, 66, 71, 74, 76, 73, 69, 66][idx++ % 16];
      note(440 * 2 ** ((n - 69) / 12), 1.45, on ? 0.044 : 0.12, 0, true);
      if (idx % 4 === 1) note(440 * 2 ** ((n - 93) / 12), 2.6, 0.128, 0, true);
    }
  }
  return { startAudio, note, gain, update, quiet: () => ac?.suspend() };
})();
addEventListener("pointerdown", audioGame.startAudio, { once: true });
addEventListener("keydown", audioGame.startAudio, { once: true });
function overlay(head, title, body, close = "menu()", cls = "") {
  ui.innerHTML =
    '<div class="overlay"><div class="panel ' +
    cls +
    '"><header><div><div class="eyebrow">' +
    head +
    "</div><h2>" +
    title +
    "</h2></div>" +
    ib("Stäng", "close", close) +
    "</header>" +
    body +
    (!storageOK ? "<p>Enheten kan inte spara. Du kan fortsätta spela i den här fliken.</p>" : "") +
    "</div></div>";
}
function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
function menu() {
  if (page === "build" || mode === "custom") restore();
  else if (current?.pipe) initForest();
  page = "menu";
  mode = "race";
  input = {};
  daylight(2);
  if (current !== runs[5] || trailLive) prepare(runs[5], "race");
  trailLive = false;
  race = attract = newRace(current, 373 / current.size);
  race.lean = -0.51;
  race.speed = 18;
  race.x -= 5;
  race.turn = Math.atan(current.tangent(race.z));
  trails.count = flakes.count = 0;
  ghost.root.visible = false;
  player.root.visible = true;
  camera.clearViewOffset();
  ui.innerHTML =
    '<main class="start"><div class="menu">' +
    logo +
    "<h1>Fjäll<span>glöd</span></h1>" +
    '<div class="ski-actions">' + btn(
      'Åk direkt <span class="go">' + runs[db.last].name + "　›</span>",
      "start(" + db.last + ")",
      "primary",
      "play",
    ) +
    '</div><div class="menurow">' +
    btn("Slopestyle", "parks()", "", "jump") +
    btn("Fler åk", "sports()", "", "play") +
    btn("Välj bana", "choose()", "", "trail") +
    btn("Bygg skidorten", "buildView()", "", "build") +
    btn("Fjällcupen", "choose(1)", "", "trophy") +
    btn("Turas om", "choose(2)", "", "friends") +
    "</div></div>" +
    btn("Topplista", "window.FPRecords?.open(skiBoard(db.last))", "ski-hall", "trophy") +
    '<div class="corner"><a class="fp-exit" href="/?view=games" aria-label="Tillbaka till spelmenyn på Fritidsparken"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 3l9 8v10h-6v-7H9v7H3z"/></svg></a>' +
    (document.fullscreenEnabled ? ib("Helskärm", "full", "fullscreen()") : "") +
    ib("Inställningar", "gear", "settings()") +
    '</div><div class="place">' +
    icon("flag") +
    "Liftparken　 /　 720 m</div></main>";
  if(window.FPTogether) mountSkiRoom();
}
function settings(returnTo = "menu") {
  page = "settings";
  let medals = Object.values(db.records).filter((r) => r.score >= 400).length;
  function field(a, k, v) {
    return (
      '<label class="field">' +
      a +
      '<select onchange="db.' +
      k +
      '=+this.value;applySettings()">' +
      options(v, db[k]) +
      "</select></label>"
    );
  }
  function check(a, k) {
    return (
      '<label class="field">' +
      a +
      '<input type="checkbox" ' +
      (db[k] ? "checked" : "") +
      ' onchange="db.' +
      k +
      '=this.checked;applySettings()"></label>'
    );
  }
  function volume(a, k) {
    return (
      '<label class="field">' +
      a +
      '<input type="range" min="0" max="1" step=".05" value="' +
      db[k] +
      '" oninput="db.' +
      k +
      '=+this.value;audioGame.gain();save()"></label>'
    );
  }
  overlay(
    "Glimmerdal",
    "Inställningar",
    (returnTo === "menu" ? field("Styrhjälp", "aid", aids) : "") +
      field("Kamera", "zoomCam", ["Normal", "Nära", "Överblick"]) +
      check("Vänsterhänt", "lefty") +
      field("Grafik", "quality", ["Automatisk", "Låg", "Medel", "Hög", "Ultra"]) +
      field("Jacka", "kit", awards.slice(0, 1 + floor(medals / 2))) +
      volume("Ljudeffekter", "sound") +
      volume("Musik", "music") +
      check("Mitt bästa åk", "ghost") +
      check("Lugn kamera", "less") +
      check("Hög kontrast", "contrast") +
      '<p class="legend">En ny jacka för varannan medalj. Rekord och cuper sparas per hjälpnivå på den här enheten.</p><details><summary>Kontroller och medverkande</summary><p>Dra åt sidan eller använd ← →. Bromsa med ↓ eller S, hoppa med mellanslag. R sätter dig på banan. Escape pausar. Håll mot balansen på boxen. Släpp när du är rak.</p><p class="legend">Three.js r160 • Poly Haven • Barlow Condensed • DM Sans. Terräng bearbetad från Mapzen Terrain Tiles. Europe terrain data produced using Copernicus data and information funded by the European Union – EU-DEM layers. Global data courtesy of USGS. Se projektets licenslista.</p></details><div class="stack">' +
      btn("Klar", returnTo + "()", "primary") +
      "</div>",
    returnTo + "()",
  );
}
function applySettings() {
  save();
  audioGame.gain();
  resize();
  let mats = new Set();
  player.root.traverse((o) => {
    if (o.isMesh) for (let m of [].concat(o.material)) mats.add(m);
  });
  for (let m of mats) if (m.isMaterial) m.dispose();
  clear(player.root);
  player = skier(db.kit);
  document.body.classList.toggle("hc", db.contrast);
}
const coursePicture = (i) => "bilder/" + pad(i + 1) + ".jpg";
let choice = 0;
const cupKey = (id) => "g31-" + db.aid + "-" + id,
  locked = (id) => runs.slice(0, floor(id / 3) * 3).some((c) => db.cup[cupKey(c.id)] === undefined);
// Only changes affecting this ski line invalidate its record and ghost.
function activeRecordKey(c) {
  if (mode !== "custom") return recordKey(c.id);
  return (
    "egen-" +
    recordKey(c.id) +
    "-" +
    JSON.stringify([c.nodes, c.props.map(({ x, z, kind, r, h }) => [x, z, kind, r, h])])
  );
}
const menuAnimals = animals.slice();
function changeAnimal(i, name) {
  let other = animals.indexOf(name);
  if (other < 0) return;
  [animals[i], animals[other]] = [animals[other], animals[i]];
  choose(2);
}
function choose(which = 0, id = selected) {
  choice = which;
  page = "choose";
  if (which == 1 && locked(id)) id = runs.find((c) => db.cup[cupKey(c.id)] === undefined)?.id || 0;
  selected = id;
  let c = runs[id],
    rec = db.records[recordKey(id)],
    total = runs.reduce((a, x) => a + (db.cup[cupKey(x.id)] || 0), 0);
  let list = runs
    .map(
      (r, i) =>
        "<button " +
        (which == 1 && locked(i) ? "disabled" : "") +
        ' onclick="choose(' +
        which +
        "," +
        i +
        ')" class="' +
        (id === i ? "sel" : "") +
        '"><span class="num" style="--c:' +
        colors[r.level] +
        '">' +
        pad(i + 1) +
        "</span>" +
        r.name +
        (which === 1 && db.cup[cupKey(i)] !== undefined ? " ✓" : "") +
        "</button>",
    )
    .join("");
  let more =
    which === 2
      ? '<label class="field">Antal åkare<select onchange="people=+this.value;choose(2)">' +
        [2, 3, 4].map((n) => "<option " + (people === n ? "selected" : "") + ">" + n + "</option>").join("") +
        "</select></label>" +
        animals
          .slice(0, people)
          .map(
            (name, i) =>
              '<label class="field">Åkare ' +
              (i + 1) +
              '<select onchange="changeAnimal(' +
              i +
              ',this.value)">' +
              menuAnimals
                .map((a) => "<option" + (a === name ? " selected" : "") + ">" + a + "</option>")
                .join("") +
              "</select></label>",
          )
          .join("")
      : which === 1
        ? "<p>Etapp " +
          (c.level + 1) +
          " av 4 · " +
          total.toLocaleString("sv-SE") +
          " / 21 000 p<br>Åk alla tre för att öppna nästa etapp.</p>"
        : "";
  let controls =
    which === 0
      ? '<details><summary>Friåkning och träning</summary><label class="field">Väder<select onchange="freeW=+this.value">' +
        options(weathers, freeW) +
        '</select></label><div class="row">' +
        btn("Friåkning", "start(selected,'free',+$('#freePos').value)") +
        '<select id="freePos" aria-label="Startplats"><option value="0">Toppen</option><option value=".25">25 %</option><option value=".5">Mitten</option><option value=".75">Sista delen</option></select>' +
        btn("Öva trick", "demo()") +
        '</div><small>Öva från mellantid</small><div class="row">' +
        [1, 2, 3].map((i) => btn(i * 25 + " %", "start(selected,'train'," + i / 4 + ")")).join("") +
        "</div></details>"
      : "";
  let title = ["Välj bana", "Fjällcupen", "Turas om"][which];
  overlay(
    "Glimmerdal　/　12 nedfarter",
    title,
    '<div class="cols"><div><div class="list">' +
      list +
      "</div>" +
      more +
      '<label class="field">Styrhjälp<select onchange="db.aid=+this.value;save();choose(choice)">' +
      options(aids, db.aid) +
      '</select></label><div class="preview"><img alt="Utsikt från ' +
      c.name +
      '" src="' +
      coursePicture(c.id) +
      '"></div></div><div><canvas class="map" width="660" height="270" id="map"></canvas><div class="row"><h3>' +
      c.name +
      '</h3><span style="text-align:right">' +
      levels[c.level] +
      '</span></div><div class="stats">' +
      stat(c.len + " m", "Längd") +
      stat(c.drop + " m", "Fallhöjd") +
      stat("×" + String(1 + c.level * 0.5).replace(".", ","), "Cupfaktor") +
      "</div><small>" +
      modes[c.type] +
      " • " +
      weathers[c.w] +
      "</small><p>" +
      explain[c.type] +
      '</p><div class="legend">Brons 400　 Silver 650　 Guld 850　 Perfekt 1 000<br>' +
      (rec
        ? medal(rec.score) + " · " + rec.score + " p · Bästa tid " + sec(rec.bestTime)
        : "Inget rekord ännu") +
      '</div><div class="row">' +
      btn(
        which == 2 ? "Starta med " + animals[0].split(" ")[1] : "Starta",
        "fromChoice()",
        "primary",
        "play",
      ) +
      (which === 0 ? btn("Topplista", "window.FPRecords?.open(skiBoard(selected))", "", "trophy") : "") +
      "</div>" +
      controls +
      "</div></div>",
    "menu()",
    "wide",
  );
  let m = $("#map"),
    p = m.getContext("2d");
  p.fillStyle = "#d9e8eb";
  p.fillRect(0, 0, 660, 270);
  let paths = [];
  for (let h = 12; h < 650; h += 25) {
    p.beginPath();
    for (let x = -800; x < 900; x += 20) {
      let z = (sqrt(0.128 ** 2 + 4 * 0.000084 * h) - 0.128) / 0.000168;
      p.lineTo(327 + x * 0.367, 258 - (z + (h - ground(x, z)) / 0.25) * 0.112);
    }
    p.strokeStyle = "#acc5cb";
    p.lineWidth = 1.5;
    p.stroke();
  }
  for (let r of runs) {
    let line = new Path2D();
    for (let z = r.start; z > r.end; z -= 4) line.lineTo(327 + r.mid(z) * 0.367, 258 - z * 0.112);
    p.lineCap = "round";
    if (r === c) {
      p.strokeStyle = "#ffae13";
      p.lineWidth = 20;
      p.stroke(line);
    }
    p.strokeStyle = colors[r.level];
    p.lineWidth = r === c ? 10 : 6;
    p.stroke(line);
    paths.push(line);
    p.fillStyle = "#163a42";
    p.font = "bold 17px sans-serif";
    p.fillText(pad(r.id + 1), 317 + r.x * 0.367, 245 - r.start * 0.112);
  }
  m.onclick = (e) => {
    let b = m.getBoundingClientRect();
    p.lineWidth = 32;
    let i = paths.findIndex((l) =>
      p.isPointInStroke(l, ((e.clientX - b.left) * 660) / b.width, ((e.clientY - b.top) * 270) / b.height),
    );
    if (i >= 0 && !(which == 1 && locked(i))) choose(which, i);
  };
}
function demo() {
  parks();
}
function fromChoice() {
  mp = [];
  start(selected, ["race", "cup", "multi"][choice]);
}
function start(id, kind = "race", part = 0) {
  if (kind !== "custom" && mode === "custom") restore();
  mode = kind;
  section = part;
  let c = mode === "custom" ? userCourse : activityCourse(runs[id], mode);
  if (mode !== "custom" && !skiRoom) {
    db.last = selected = id;
    save();
  }
  if (!c) return menu();
  input = {};
  readyTime = mode === "multi" ? 2.3 : 0;
  toast = 0;
  carry = 0;
  race = newRace(c, part);
  setupExtra(c);
  page = "race";
  camera.clearViewOffset();
  let nextWeather = mode === "free" ? freeW : c.w,
    casual = mode === "free" || mode === "custom";
  let rebuild = current !== c || trailLive !== casual || weather !== nextWeather || mode === "custom";
  daylight(nextWeather);
  if (mode === "custom") attachEdits(c);
  if (mode === "pipe") initForest([c]);
  else if (current?.pipe) initForest();
  if (rebuild) prepare(c, mode);
  trailLive = casual;
  if (mode === "custom") applyPlans();
  camX = race.x;
  camY = ground(race.x, race.z);
  camZ = race.z;
  camYaw = 0;
  camGrade = slope(race.x, race.z);
  trails.count = flakes.count = trailIndex = 0;
  lastTrail = null;
  player.root.visible = true;
  ghost.root.visible = false;
  ghostIndex = 0;
  ghostData = null;
  let token = race;
  if (mode === "race" || mode === "cup" || mode === "custom")
    clip(activeRecordKey(c)).then((d) => {
      if (token === race) ghostData = d;
    });
  hud();
  if (mode === "show" && !$("#teach"))
    ui.insertAdjacentHTML("beforeend", '<div class="teaching" id="teach"></div>');
}
function hud() {
  document.body.classList.toggle("lefty", !!db.lefty);
  ui.innerHTML =
    '<div class="hud"><div class="trackbar"><div id="progress"></div></div><div class="meter"><div><small>' +
    current.name +
    '</small><b id="timer">0:00.00</b></div><div><small>km/h</small><b id="speed">0</b></div></div><div class="label target" id="target"></div><div class="corner">' +
    ib("Pausa", "pause", "pause()") +
    '</div><div id="feedback"></div><div id="guide" class="hint ' +
    (phone ? "phone" : "") +
    '">' +
    (phone
      ? "Dra för att styra • Tryck för att hoppa"
      : "<span>← →</span>　Sväng　　 <span>↓</span>　Bromsa　　 <span>Mellanslag</span>　Hoppa") +
    '</div><div class="count" id="count"></div>' +
    '<div id="drive"><div id="steer" class="' +
    (phone ? "" : "hide") +
    '">‹<div id="nub"></div>›</div></div><div class="touchBtns ' +
    (phone ? "" : "hide") +
    '"><button id="brake">' +
    icon("stop") +
    '<span id="actionName">Bromsa</span></button><button id="jump" class="jump">' +
    icon("jump") +
    "Hoppa</button></div></div>";
  let pointer = null,
    x = 0;
  $("#drive").onpointerdown = (e) => {
    if (pointer != null) return;
    pointer = e.pointerId;
    x = e.clientX;
    e.currentTarget.setPointerCapture(pointer);
    if (!phone) {
      phone = true;
      $("#steer").classList.remove("hide");
      $(".touchBtns").classList.remove("hide");
    }
  };
  $("#drive").onpointermove = (e) => {
    if (e.pointerId === pointer) {
      input.steer = clamp((e.clientX - x) / 46, -1, 1);
      $("#nub").style.transform = "translateX(" + input.steer * 26 + "px)";
    }
  };
  $("#drive").onlostpointercapture = () => {
    pointer = null;
    input.steer = 0;
    if ($("#nub")) $("#nub").style.transform = "";
  };
  for (let k of ["brake", "jump"]) {
    let b = $("#" + k);
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      if (k === "jump") pressJump();
      else input.brake = true;
      b.classList.add("down");
    };
    b.onpointercancel = () => {
      input.held = input.charging = input.brake = false;
    };
    b.onlostpointercapture = () => {
      if (k === "jump") releaseJump();
      else input.brake = false;
      b.classList.remove("down");
    };
  }
  updateHud();
}
function updateHud() {
  let c = current,
    r = race,
    e = c.events[r.next],
    d = e ? e.z : c.end,
    dist = round(r.z - d),
    arrow = e && abs(e.x - r.x) > e.r ? (e.x > r.x ? "↗︎ " : "↖︎ ") : "↑ ";
  $("#timer").textContent =
    mode === "free" || mode === "custom" ? round(max(r.z - c.end, 0)) + " m" : sec(r.time);
  if (mode === "cross") $("#timer").textContent = place() + " / 4";
  $("#speed").style.color = r.turbo ? "#ffcd42" : "";
  $("#speed").textContent = round(r.speed * 3.6);
  $("#progress").style.width = (1 - (r.z - c.end) / c.size) * 100 + "%";
  let free = mode === "free" || mode === "custom";
  $("#target").innerHTML =
    "<small>" +
    (free
      ? "Friåkning"
      : e
        ? ["Port", "Fynd", "Park", "Port", "Båge", "Port"][c.type] + " " + (r.next + 1) + " / " + c.n
        : "Målgång") +
    "</small><b>" +
    (free ? aids[db.aid] : arrow + dist + " m") +
    "</b>";
  $("#count").innerHTML =
    readyTime > 0
      ? Math.ceil(readyTime) +
        "<b>" +
        (mode === "multi" ? animals[mp.length] + " · " : "") +
        (free ? "Friåkning" : modes[c.type]) +
        " · " +
        current.name +
        "</b>"
      : "";
  let parkAir = c.type === 2 && r.air > 0;
  $("#actionName").textContent = parkAir ? "Volt" : "Bromsa";
  if (parkAir && r.airT > 0.1) {
    const trick =
      r.flipAngle || r.flips
        ? (r.flips > 1 || (r.flips && r.flipAngle) ? "Dubbel " : "") +
          (r.cork ? "Cork" : (r.flip || r.flipDone) < 0 ? "Frontflip" : "Backflip")
        : abs(r.rot) > 1.57
          ? round(abs(r.rot) / PI) * 180 + "°"
          : "Lufttid";
    $("#target").innerHTML =
      "<small>" +
      trick +
      (r.grip ? " + grepp" : "") +
      "</small><b>" +
      r.airT.toFixed(1) +
      " s · " +
      r.air.toFixed(1) +
      " m</b>";
  }
  if (c.type === 2)
    $("#guide").textContent = r.air
      ? phone
        ? "Volt + styr för Cork"
        : "↓ Volt  ·  ↓ + styr för Cork  ·  G Grepp"
      : input.held
        ? "Släpp för att hoppa"
        : phone
          ? "Dra för att svänga"
          : "← →  Sväng    •    Håll mellanslag och släpp vid kanten";
  $("#guide").classList.toggle(
    "hide",
    (r.time > 3.4 &&
      !(c.type === 2 && ((r.time < 12 && input.held) || (r.air && !r.flip && !r.flips && !r.grip)))) ||
      (readyTime > 0 && innerHeight < 480),
  );
  if (c.type === 4 && r.time < 4) $("#guide").textContent = "Blå pilar ger extra fart!";
  if (mode === "pipe") {
    $("#timer").textContent =
      round(r.style * 100 + r.landing * 50 + r.tricks.length * 25 + (r.maxHeight || 0) * 10) + " p";
    $("#target").innerHTML = "<small>Halfpipe</small><b>Växla sida</b>";
  } else if (mode === "powder")
    $("#target").innerHTML = "<small>Lössnö</small><b>" + round(r.z - c.end) + " m</b>";
  if (r.rail > 0 && db.aid > 0)
    $("#feedback").textContent =
      abs(r.balance) > 0.08 ? (r.balance > 0 ? "← Balansera" : "Balansera →") : "Balans ✓";
  else if (toast < r.time) $("#feedback").textContent = "";
  if (c.type === 2 && !r.air && r.sessionScore && !c.pipe && !free && mode !== "big" && mode !== "duel") {
    $("#timer").textContent = r.sessionScore + " p";
    $("#timer").previousElementSibling.textContent =
      "Stil ×" + (1 + 0.25 * clamp(r.chain - 1, 0, 4)).toLocaleString("sv-SE");
  }
}
function emit(type, msg) {
  if (msg && $("#feedback")) {
    $("#feedback").textContent = msg;
    toast = race.time + 0.88;
  }
  if (type === "hit" && race?.turbo > 2.2) {
    audioGame.note(440, 0.15, 0.095);
    audioGame.note(660, 0.18, 0.09, 0.07);
    audioGame.note(880, 0.22, 0.07, 0.14);
  }
  if (type === "land" && race?.airT > 0.4) audioGame.note(69, 0.29, 0.2);
  audioGame.note(
    { hit: 680 + (race.combo % 5) * 70, miss: 195, fall: 104, land: 116, jump: 420 }[type],
    0.16,
    0.11,
  );
}
function backToTrack() {
  if (!race || page !== "race") return;
  race.resets = (race.resets || 0) + 1;
  race.x = current.mid(race.z);
  race.heading = Math.atan(current.tangent(race.z));
  race.test = null;
  race.switch = false;
  race.vx = 0;
  race.flipAngle = race.flip = race.flips = 0;
  race.air = race.rail = race.spin = race.vy = race.fall = 0;
  race.speed = 4;
  lastTrail = null;
  input = {};
}
function pause() {
  if(skiRoom){
    input={};
    if(!document.hidden && skiRoom.session.started())skiRoom.session.board();
    return;
  }
  if (page !== "race" && page !== "look" && page !== "settings" && page !== "pause") return;
  page = "pause";
  input = {};
  let change =
    '<details><summary>Byt styrhjälp</summary><p>Ett byte gör åket till träning. Det sparas inte som tävlingsresultat.</p><div class="row">' +
    aids.map((n, i) => btn(n, "changeAid(" + i + ")", db.aid === i ? "sel" : "")).join("") +
    "</div></details>";
  overlay(
    "Paus　/　" + aids[db.aid],
    current.name,
    '<div class="stack">' +
      btn("Fortsätt", "resume()", "primary", "play") +
      (mode === "free" ? btn("Ta liften upp", "rideUp()") : "") +
      btn("Tillbaka till backen", "resume();backToTrack()") +
      (mode === "multi" ? "" : btn("Börja om", "restart()", "", "again")) +
      btn("Se dig omkring", "explore()") +
      btn("Inställningar", "settings('pause')", "", "gear") +
      (mode === "custom" ? btn("Till byggläget", "buildView()") : btn("Till startmenyn", "menu()")) +
      "</div>" +
      (mode === "multi" || mode === "custom" ? "" : "<p></p>" + change),
    "resume()",
  );
}
function changeAid(i) {
  if (db.aid !== i) {
    if (
      ["cup", "race"].includes(mode) &&
      !confirm("Byta styrhjälp och fortsätta som träning? Det här resultatet sparas inte.")
    )
      return;
    db.aid = i;
    save();
    if (mode === "free") return resume();
    if (mode === "race" || mode === "cup") mode = "train";
  }
  resume();
}
function resume() {
  page = "race";
  readyTime = 1.5;
  input = {};
  hud();
  if (mode === "show" && !$("#teach"))
    ui.insertAdjacentHTML("beforeend", '<div class="teaching" id="teach"></div>');
}
function restart() {
  start(current.id, mode, section);
}
function explore() {
  page = "look";
  look = 0;
  pitch = 0.21;
  ui.innerHTML = '<div id="site"></div><div class="corner">' + ib("Tillbaka", "close", "pause()") + "</div>";
  let el = $("#site");
  el.onpointerdown = (e) => el.setPointerCapture(e.pointerId);
  el.onpointermove = (e) => {
    if (el.hasPointerCapture(e.pointerId)) {
      look += e.movementX * 0.01;
      pitch = clamp(pitch + e.movementY * 0.006, -0.03, 1.3);
    }
  };
}
addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (page === "race" || page === "look") pause();
    else if (page === "pause") resume();
    else if (page === "replay") result();
    return;
  }
  if (page !== "race") return;
  if (["Space", "ArrowLeft", "ArrowRight", "ArrowDown"].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (["KeyA", "ArrowLeft"].includes(e.code)) input.left = 1;
  if (["KeyD", "ArrowRight"].includes(e.code)) input.right = 1;
  if (["KeyS", "ArrowDown"].includes(e.code)) input.brake = true;
  if (e.code === "Space") pressJump();
  if (e.code === "KeyG") input.grab = true;
  if (e.code === "KeyR") backToTrack();
});
addEventListener("keyup", (e) => {
  if (e.code === "Space") releaseJump();
  if (e.code === "KeyG") input.grab = false;
  if (["KeyA", "ArrowLeft"].includes(e.code)) input.left = 0;
  if (["KeyD", "ArrowRight"].includes(e.code)) input.right = 0;
  if (["KeyS", "ArrowDown"].includes(e.code)) input.brake = false;
});
addEventListener("blur", () => {
  input = {};
  if (page === "race") pause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    input = {};
    audioGame.quiet();
    if (page === "race") pause();
  }
});
document.addEventListener("click", () => audioGame.startAudio());
function endRun() {
  if(skiRoom){
    page="roomFinish";
    input={};
    skiRoom.session.send([1,race.x,race.z,race.turn||0,0,0,0,0,0,0]);
    skiRoom.session.finish(round(race.time*1000));
    return;
  }
  let c = current,
    r = race,
    p = points(c, r),
    v = cupValue(c, p),
    key = activeRecordKey(c),
    rec = db.records[key],
    time = r.time + penalty(c, r);
  finish = { p, v, time, pb: !rec || rec.score < p || (rec.score === p && time < rec.time) };
  if (["race", "cup"].includes(mode)) {
    db.gates += [0, 3, 5].includes(c.type) ? r.hit : 0;
    let bestTime = min(rec?.bestTime ?? Infinity, time);
    if (finish.pb) {
      db.records[key] = { time, score: p, bestTime };
      clip(key, r.samples);
    } else rec.bestTime = bestTime;
    if (mode === "cup") db.cup[cupKey(c.id)] = max(v, db.cup[cupKey(c.id)] || 0);
    save();
  }
  if (mode === "custom") {
    finish.pb = !rec || time < rec.bestTime;
    if (finish.pb) {
      db.records[key] = { score: 0, bestTime: time, time };
      clip(key, r.samples);
      save();
    }
  }
  if (mode === "multi") mp.push({ name: animals[mp.length], p, time });
  page = "end";
  finishAt = 0;
  input = {};
  ui.innerHTML = '<div class="hud"><div class="count">Mål!</div></div>';
  [392, 494, 587, 784].forEach((f, i) => audioGame.note(f, 0.62, 0.18, i * 0.135));
}
function result() {
  // A replay also returns to this screen. Only a full solo run may rank.
  const rankRun = page === "end" && mode === "race" && race.done && race.section === 0;
  page = "result";
  if (extraResult()) return;
  let { p, v, time, pb } = finish,
    c = current,
    r = race,
    free = mode === "free" || mode === "custom",
    next = [400, 650, 850, 1000].find((x) => p < x);
  let text =
    '<div class="stats">' +
    stat(sec(time), "Sluttid") +
    stat(round(r.peak * 3.6), "km/h max") +
    stat(free ? c.len + " m" : p + " p", free ? "Längd" : "Poäng") +
    "</div>";
  if (!free)
    text +=
      (c.type === 2
        ? "<p><b>" +
          (r.sessionScore || 0) +
          " stilpoäng</b>　·　" +
          (r.topName || "Försök landa ett trick") +
          "</p>"
        : "") +
      "<p class=legend>" +
      tasks(c, r) +
      "</p><p>" +
      (next ? next - p + " p till " + medal(next).toLowerCase() + ". " : "") +
      ([1, 2].includes(c.type)
        ? c.type === 1
          ? "Längsta svit " + r.best + " av " + c.n + ". Följ spåren i ordning."
          : r.tricks.length + " tricktyper. Prova att variera hoppen."
        : r.miss
          ? "Sikta tidigare mot nästa port."
          : "Håll ett rent skär genom kurvan.") +
      "</p>";
  text +=
    "<details><summary>Alla tider och detaljer</summary><p>Åktid " +
    sec(r.time) +
    " · Tillägg " +
    penalty(c, r) +
    " s<br>" +
    (!free ? r.hit + " träffar · " + r.miss + " missar<br>" : "") +
    "Mellantider　" +
    (r.splits.map(sec).join(" / ") || "–") +
    "<br>Personbästa　" +
    (db.records[activeRecordKey(c)] ? sec(db.records[activeRecordKey(c)].bestTime) : "–") +
    "</p></details>";
  if (mode === "multi") {
    let rank = [...mp].sort((a, b) => b.p - a.p);
    text +=
      "<p>" +
      rank
        .map((x, i) => 1 + rank.findIndex((y) => y.p === x.p) + ". " + x.name + "　" + x.p + " p")
        .join("<br>") +
      "</p>";
    text +=
      mp.length < people
        ? btn("Nästa • " + animals[mp.length], "restart()", "primary")
        : btn("Ny omgång", "mp=[]; restart()", "primary");
  } else {
    if (mode === "cup" && runs.every((c) => db.cup[cupKey(c.id)] !== undefined))
      text += "<h3>Fjällcupen avklarad!</h3>";
    if (mode === "cup")
      text +=
        "<p>" +
        v +
        " cuppoäng i åket　·　Totalt " +
        runs.reduce((a, x) => a + (db.cup[cupKey(x.id)] || 0), 0) +
        " / 21 000</p>";
    text +=
      '<div class="row">' +
      btn("Åk igen", "restart()", "primary", "again") +
      (mode === "custom"
        ? btn("Bygg vidare", "buildView()")
        : btn("Välj bana", mode === "cup" ? "choose(1)" : "choose()")) +
      "</div>";
    if (mode === "cup" && c.id < 11 && !locked(c.id + 1))
      text += btn("Nästa • " + runs[c.id + 1].name, "start(" + (c.id + 1) + ",'cup')");
  }
  if (mode === "free") text += btn("Ta liften upp", "rideUp()");
  if (mode === "race" && r.miss && r.firstMiss != null)
    text += btn("Öva vid missen", "start(current.id,'train'," + max(0, r.firstMiss - 0.055) + ")");
  text +=
    '<div class="row">' +
    btn(race.highlight ? "Bästa trick" : "Målrepris", "replay()", "", "play") +
    btn("Meny", "menu()") +
    "</div>";
  overlay(
    c.name +
      " · " +
      (mode === "multi"
        ? animals[mp.length - 1]
        : mode === "train"
          ? "Träning"
          : mode === "custom"
            ? pb
              ? "Nytt banrekord!"
              : "Banrekord " + sec(db.records[activeRecordKey(c)].bestTime)
            : pb && !free
              ? "Nytt rekord!"
              : aids[db.aid]),
    free ? "I mål!" : mode === "multi" && mp.length === people ? "Prispallen" : medal(p) + "!",
    text,
  );
  if (rankRun && runs[c.id] === c) {
    const available = runs.map((run) => skiBoard(run.id));
    window.FPRecords?.finish({
      course: available[c.id],
      value: round(time * 100) * 10, // Same hundredths and gate penalties as Sluttid.
      available,
      next(id) {
        const index = available.indexOf(id);
        if (index >= 0 && page === "result") start(index);
      },
    });
  }
}
let replayT = 0;
function replay() {
  page = "replay";
  replayT = max(0, (race.highlight || race.time) - 4);
  ui.innerHTML = '<div class="corner">' + btn("Stäng repris", "result()", "primary") + "</div>";
}
function sample(arr, t) {
  if (!arr?.length) return null;
  let i = floor(clamp(t / arr.at(-1)[0]) * (arr.length - 1)) || 0;
  while (i > 0 && arr[i][0] > t) i--;
  while (i + 1 < arr.length && arr[i + 1][0] < t) i++;
  let a = arr[i],
    b = arr[i + 1] || a,
    k = clamp((t - a[0]) / (b[0] - a[0] || 1));
  let [, x, z, air, lean, turn, spin, rail, grip, boxY, speed, grabSide, vy, flipAngle, cork, impact, slide] =
    a.map((v, j) => {
      let delta = b[j] - v;
      if (j === 6 || j === 13) delta = Math.atan2(sin(delta), cos(delta));
      return v + delta * k;
    });
  return {
    x,
    z,
    air,
    lean,
    turn,
    spin,
    rail,
    grip,
    boxY,
    speed,
    grabSide,
    vy,
    flipAngle,
    cork,
    impact,
    test: { side: slide > 0.5 },
  };
}

let skiRoom, skiButton;
const skiModels=[];
function mountSkiRoom(){
  if(!skiButton){
    skiButton=document.createElement("button");
    skiButton.id="skiTogether";
    skiButton.type="button";
    skiButton.setAttribute("aria-haspopup","dialog");
    skiButton.innerHTML=icon("friends")+"Spela tillsammans";
    window.FPTogether.register({
      game:"fjallglod",button:skiButton,
      tracks:runs.map((r,i)=>({id:String(i),label:r.name})),selected:()=>String(db.last),
      start(session){
        skiRoom={session,peers:new Map(),next:0};
        start(Number(session.track),"online");
        session.players.filter(p=>p.id!==session.id).forEach((p,i)=>{
          const model=skiModels[i]??=skier(i+1,true);
          model.root.traverse(o=>{
            if(o.isMesh){o.material.color.set(p.color);o.material.opacity=.58}
          });
          model.root.visible=false;
          skiRoom.peers.set(p.id,{model});
        });
      },
      peer(id,v){
        const peer=skiRoom?.peers.get(id);
        if(!peer || v.length!==10 || abs(v[1])>1200 || v[2]<current.end-10 || v[2]>current.start+10)return;
        const [,x,z,turn,air,lean,speed,spin,flipAngle,rail]=v;
        peer.to={x,z,turn,air,lean,speed,spin,flipAngle,rail};
        peer.now??={...peer.to};
      },
      left(id){
        const p=skiRoom?.peers.get(id);
        if(p){p.model.root.visible=false;skiRoom.peers.delete(id)}
      },
      stop(){
        skiRoom=null;
        for(const m of skiModels)m.root.visible=false;
        menu();
      }
    });
  }
  $(".ski-actions").append(skiButton);
}
function syncSkiers(r,t,dt){
  if(page==="race" && skiRoom.session.started() && performance.now()>=skiRoom.next){
    skiRoom.next=performance.now()+67;
    skiRoom.session.send([clamp((current.start-r.z)/current.size),r.x,r.z,r.turn||0,r.air||0,
      r.lean||0,r.speed,r.spin||0,r.flipAngle||0,r.rail||0]);
  }
  const alpha=1-Math.exp(-dt*21);
  for(const p of skiRoom.peers.values()){
    if(!p.to)continue;
    for(const k in p.to)p.now[k]+=(p.to[k]-p.now[k])*alpha;
    p.model.root.visible=p.now.z<r.z+2 && r.z-p.now.z<140 && hypot(r.x-p.now.x,r.z-p.now.z)>1.35;
    if(p.model.root.visible)p.model.pose(p.now,t);
  }
}
