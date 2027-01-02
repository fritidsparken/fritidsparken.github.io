import { tracks, karts, drivers, paints, arsenal } from "./circuits.js?v=komet1";
import { makePath } from "./path.js";
import { Display } from "./display.js?v=komet1";
import { Race, clamp } from "./race.js?v=komet1";
import { Sound } from "./sound.js?v=komet1";
const $ = (id) => document.getElementById(id),
  keys = new Set(),
  touch = new Set(),
  modes = {
    quick: "Snabbt lopp",
    gp: "Grand Prix",
    time: "Time Trial",
    free: "Free Ride",
  },
  points = [15, 12, 10, 8, 6, 4, 2, 1];
const fmt = (s) =>
  Math.floor(s / 60) +
  ":" +
  String(Math.floor(s % 60)).padStart(2, "0") +
  "." +
  String(Math.floor(s * 100) % 100).padStart(2, "0");
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem("fp-kart-v1")) || {};
} catch {}
const defaults = {
  track: 0,
  kart: 0,
  driver: 0,
  paint: 0,
  level: 0,
  laps: 3,
  mode: "quick",
  cup: 0,
  quality: (navigator.deviceMemory || 4) <= 4 ? 1 : 2,
};
const cfg = { ...defaults };
for (const k of Object.keys(defaults)) {
  let value = saved.options?.[k];
  if (k === "mode") {
    if (value in modes) cfg[k] = value;
  } else if (
    Number.isInteger(value) &&
    value >= 0 &&
    value <=
      {
        track: 11,
        kart: 7,
        driver: 7,
        paint: 7,
        level: 2,
        laps: 5,
        cup: 2,
        quality: 3,
      }[k]
  )
    cfg[k] = value;
}
let ghosts = saved.ghosts || {},
  recording = [];
let records = saved.records || {},
  medals = saved.medals || {},
  levels = [70, 35, 40, 25].map((v, i) =>
    Number.isFinite(saved.levels?.[i]) ? clamp(saved.levels[i], 0, 100) : v,
  );
const save = () => {
  try {
    localStorage.setItem(
      "fp-kart-v1",
      JSON.stringify({ options: cfg, records, levels, medals, ghosts }),
    );
  } catch {}
};
const sound = new Sound(levels);
let online;
let display,
  path,
  race,
  phase = "menu",
  gp = null,
  last = 0,
  acc = 0,
  pendingFire = false,
  prevPad = {},
  mapBase,
  projectMap,
  uiClock = 0;
function options(id, arr, sel) {
  $(id).replaceChildren(
    ...arr.map((s, i) => new Option(s, i, false, i === sel)),
  );
}
options(
  "track",
  tracks.map((t) => t.name),
  cfg.track,
);
options(
  "kart",
  karts.map((k) => k[0]),
  cfg.kart,
);
options("driver", drivers, cfg.driver);
for (let id of ["cup", "level", "quality"]) $(id).selectedIndex = cfg[id];
$("laps").value = cfg.laps;
for (let [mode, title] of Object.entries(modes)) {
  let b = document.createElement("button");
  b.textContent = title;
  b.dataset.mode = mode;
  $("modes").append(b);
  b.onclick = () => {
    cfg.mode = mode;
    refresh();
    showroom();
    save();
  };
}
for (let [i, c] of paints.entries()) {
  let b = document.createElement("button");
  b.style.background = c;
  b.setAttribute(
    "aria-label",
    ["Korall", "Turkos", "Solgul", "Lila", "Grön", "Rosa", "Blå", "Guld"][i],
  );
  $("paints").append(b);
  b.onclick = () => {
    cfg.paint = i;
    refresh();
    showroom();
    save();
  };
}
["Musik", "Motorljud", "Ljudeffekter", "Miljöljud"].forEach((s, i) => {
  let l = document.createElement("label"),
    range = document.createElement("input");
  range.type = "range";
  range.min = 0;
  range.max = 100;
  range.value = levels[i];
  l.append(s, range);
  $("volumes").append(l);
  range.oninput = () => {
    sound.volume(i, +range.value);
    save();
  };
});
function selected() {
  return cfg.mode === "gp" ? cfg.cup * 4 + (gp?.round || 0) : cfg.track;
}
const boardTracks = [
  "tropical", "alpine", "neon", "jungle", "desert", "candy",
  "volcano", "winter", "sky", "pirate", "moon", "rainbow",
];
$("kartBoard").hidden = !window.FPRecords;
$("kartBoard").onclick = () => window.FPRecords?.open(boardTracks[selected()]);
function nextTrial(id) {
  const track = boardTracks.indexOf(id);
  if (track < 0) return;
  cfg.track = track;
  $("track").value = track;
  refresh();
  save();
  start();
}
function lapTime(seconds) {
  const ms = Math.round(seconds * 1000);
  return Math.floor(ms / 60000) + ":" +
    String(Math.floor(ms / 1000) % 60).padStart(2, "0") + "." +
    String(ms % 1000).padStart(3, "0");
}
function refresh() {
  let t = tracks[selected()];
  $("preview").src = "refs/" + String(t.id + 1).padStart(2, "0") + ".webp";
  $("landmark").textContent = t.landmark;
  $("trackNo").textContent =
    "BANA " + String(t.id + 1).padStart(2, "0") + " / 12";
  $("trackField").hidden = cfg.mode === "gp";
  $("cupField").hidden = cfg.mode !== "gp";
  $("laps").disabled = cfg.mode !== "quick";
  $("laps").value = cfg.mode === "quick" ? cfg.laps : 3;
  $("level").disabled = ["time", "free"].includes(cfg.mode);
  for (let b of $("modes").children)
    b.classList.toggle("active", cfg.mode === b.dataset.mode);
  [...$("paints").children].forEach((b, i) =>
    b.classList.toggle("active", i === cfg.paint),
  );
  let stat = karts[cfg.kart];
  $("stats").innerHTML = ["Toppfart", "Acceleration", "Styrning", "Drift"]
    .map(
      (s, i) =>
        "<p>" +
        s +
        ' <progress max="100" value="' +
        [stat[1] * 2, stat[2] * 4.5, stat[3] * 82, stat[4] * 75][i] +
        '"></progress></p>',
    )
    .join("");
}
for (let id of ["track", "cup", "level", "laps", "kart", "driver", "quality"])
  $(id).onchange = () => {
    cfg[id] = ["level", "quality", "cup"].includes(id)
      ? $(id).selectedIndex
      : +$(id).value;
    refresh();
    if (!["level", "laps"].includes(id)) showroom();
    save();
  };
$("tabs").onclick = (e) => {
  let key = e.target.dataset.tab;
  if (!key) return;
  for (let b of $("tabs").children) {
    b.classList.toggle("active", b.dataset.tab === key);
    $(b.dataset.tab + "Tab").hidden = b.dataset.tab !== key;
  }
};
function resetRace(menu) {
  let t = tracks[selected()];
  path = makePath(t);
  let settings = {
    ...cfg,
    mode: menu ? "free" : cfg.mode,
    laps: cfg.mode === "quick" ? cfg.laps : 3,
  };
  pendingFire = false;
  slot = null;
  reel = null;
  $("power").classList.remove("spinning","reward","legend");
  $("power").disabled = false;
  $("throwKey").setAttribute("aria-label","Hämta ett frågetecken");
  $("throwKey").classList.remove("rolling");
  $("cometTime").hidden = true;
  lastMessage = null;
  $("power").hidden = $("prize").hidden = true;
  $("throwKey").textContent = "?";
  $("throwKey").classList.remove("ready");
  race = new Race(path, t, settings, onEvent);
  if (online && !menu) grid();
  display.load(t, path, settings, race);
  recording = [];
  if (!menu && cfg.mode === "time") display.ghost(ghosts[t.id]);
  acc = 0;
  makeMap();
  $("trackTitle").textContent = t.name;
}
function showroom() {
  if (display) resetRace(true);
}
function makeMap() {
  let pts = Array.from(
      { length: 160 },
      (_, i) => path.at((path.length * i) / 160).pos,
    ),
    xs = pts.map((p) => p.x),
    zs = pts.map((p) => p.z),
    x = Math.min(...xs),
    z = Math.min(...zs),
    w = Math.max(...xs) - x,
    h = Math.max(...zs) - z,
    scale = Math.min(139 / w, 111 / h);
  projectMap = (p) => [
    (p.x - x) * scale + (160 - w * scale) / 2,
    (p.z - z) * scale + (130 - h * scale) / 2,
  ];
  mapBase = document.createElement("canvas");
  mapBase.width = 160;
  mapBase.height = 130;
  let g = mapBase.getContext("2d");
  g.strokeStyle = "#c9d1db";
  g.lineWidth = 3;
  g.beginPath();
  pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...projectMap(p)));
  g.closePath();
  g.stroke();
}
// Original pictograms keep the collected item recognisable even on small displays.
const art = {
  Vattenballong:
    '<path d="M22 37l-4 8h12l-4-8" fill="#42caff"/><path d="M41 20c0 11-11 20-17 20S7 31 7 20a17 17 0 0 1 34 0Z" fill="#139ce8"/><path d="M13 21c0-6 4-11 10-12" stroke="white" stroke-width="4" fill="none"/>',
  Snöboll:
    '<circle cx="24" cy="24" r="20" fill="#eefaff"/><path d="M24 10v28M12 17l24 14M12 31l24-14M19 13l5 5 5-5M19 35l5-5 5 5" fill="none" stroke="#279ad6" stroke-width="3"/>',
  Slemklot:
    '<path d="M7 25C3 8 21 3 26 5c20 2 20 27 13 30s-5-7-10-4 2 12-6 13-5-11-9-11-9 5-7-8Z" fill="#99e937"/><path d="M13 20q1-7 9-9" stroke="#fff" stroke-width="4" fill="none"/><circle cx="29" cy="21" r="3" fill="#407411"/><circle cx="22" cy="27" r="2" fill="#407411"/>',
  Konfettiraket:
    '<g transform="rotate(39 24 24)"><path d="M19 33l5 14 5-14" fill="#ffb511"/><path d="M15 27l-5 11 14-6 14 6-5-11" fill="#ff3559"/><rect x="16" y="12" width="16" height="21" rx="3" fill="#fff"/><path d="M16 19l16-6v6l-16 6v-6Zm0 10 16-6v5l-16 5Z" fill="#ff3559"/><path d="M24 1 12 15h24Z" fill="#ff3559"/></g><path d="M6 8h7v7H6zm29 25h6v6h-6Z" fill="#ffcf39"/>',
  Turbo: '<path d="M24 3h16L27 20h11L13 46l6-18H8Z" fill="#ffca23"/>',
  Superhopp:
    '<path d="M5 24 24 5l19 19H31v15H17V24Z" fill="#d0a6ff"/><path d="M9 44h30" stroke="white" stroke-width="3"/>',
  Sköld:
    '<path d="M24 3 6 10v12q1 14 18 23 17-9 18-23V10Z" fill="#22a9e3" stroke="#e0feff" stroke-width="3"/><path d="M24 9v29q12-8 12-18v-6Z" fill="#b9f4ff"/>',
  Olja:
    '<path d="M24 3C21 12 8 21 8 31a16 15 0 0 0 32 0C40 21 27 12 24 3Z" fill="#352580" stroke="#cbb4ff" stroke-width="2.6"/><path d="M15 31q0-5 5-10" fill="none" stroke="#fff" stroke-width="4"/><path d="M25 40q8-1 9-9" stroke="#aa8cff" stroke-width="3" fill="none"/>',
  Kometen:
    '<path d="M4 23 25 6l-4 9L46 2 34 31 16 44Z" fill="#09bfaa"/><path d="M7 32 37 10 24 36Z" fill="#a5ffce"/><circle cx="18" cy="30" r="15" fill="#55ffe1" stroke="#efffff" stroke-width="2"/><path d="m18 17 3 8 9 2-7 5 2 9-7-5-8 5 3-9-7-5 9-2Z" fill="#073944"/><path d="m38 24 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#fff"/>' ,
  Magnet:
    '<path d="M10 8v17a14 14 0 0 0 28 0V8" fill="none" stroke="#ff583d" stroke-width="11"/><path d="M10 6v8M38 6v8" stroke="white" stroke-width="11"/>',
};
const pictogram = id => '<svg viewBox="0 0 48 48" stroke-linecap="round" stroke-linejoin="round">' + art[id] + "</svg>";
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let slot = null, reel = null, lastMessage = null;

function startReel(roll, power, fire) {
  const available = race.racers.length === 1
    ? ["Turbo", "Superhopp", "Magnet"]
    : Object.keys(arsenal).filter(key => (!arsenal[key].lastOnly || roll.last) && !(online && key === "Olja"));
  const count = roll.duration < 1 ? 7 : 12;
  const offset = (race.racers[0].awards * 3 + race.track.id) % available.length;
  const icons = Array.from({length:count+1}, (_,i) =>
    pictogram(available[(offset+i)%available.length]));
  $("powerArt").innerHTML = '<span class="reel">' + icons.join("") + "</span>";
  reel = {strip:$("powerArt").firstElementChild, count, last:0};
  power.classList.remove("reward", "legend");
  power.classList.add("spinning");
  power.hidden = false;
  power.disabled = true;
  power.style.setProperty("--tint", roll.last ? "#66ffdb" : "#ffd553");
  power.setAttribute("aria-label", "Föremålen snurrar");
  $("powerName").textContent = roll.last ? "Sista plats" : "Föremål";
  $("powerVerb").textContent = "Snurrar";
  fire.classList.remove("ready");
  fire.classList.add("rolling");
  fire.textContent = "•••";
  fire.setAttribute("aria-label", "Föremålen snurrar");
}

function itemHud() {
  const r = race.racers[0], item = r.item, roll = r.roll,
    power = $("power"), fire = $("throwKey");
  if (race.finished || r.done) {
    power.hidden = $("prize").hidden = $("cometTime").hidden = true;
    return;
  }
  if (roll) {
    if (slot !== roll) {
      slot = roll;
      startReel(roll, power, fire);
    }
    // One transform per frame, driven by race time. Pausing freezes the reel.
    const t = clamp((race.t - roll.start) / roll.duration, 0, 1);
    const step = reel.count * (1 - (1 - t) ** 1.65);
    const tick = Math.floor(step);
    if (tick !== reel.last) {
      reel.last = tick;
      sound.fx("reel");
    }
    const position = reduceMotion.matches ? Math.floor(t * 3) : step;
    reel.strip.style.transform = "translate3d(0," + (-100 * position) + "%,0)";
    power.style.setProperty("--progress", (100 * t).toFixed(1) + "%");
  } else if (slot !== item) {
    slot = item;
    reel = null;
    power.disabled = false;
    power.hidden = !item;
    power.classList.remove("spinning");
    power.classList.toggle("reward", !!item);
    power.classList.toggle("legend", item === "Kometen");
    fire.classList.remove("rolling");
    fire.classList.toggle("ready", !!item);
    const verb = item ? (arsenal[item].throw ? "Kasta" : "Använd") : "?";
    fire.textContent = verb;
    fire.setAttribute("aria-label", item ? verb + " " + item : "Hämta ett frågetecken");
    if (item) {
      $("powerName").textContent = item;
      $("powerVerb").textContent = verb;
      power.setAttribute("aria-label", verb + " " + item);
      power.style.setProperty("--tint", arsenal[item].color);
      $("powerArt").innerHTML = pictogram(item);
    }
  }
  const msg = race.notice;
  if (msg !== lastMessage) {
    lastMessage = msg;
    if (msg) {
      $("prize").textContent = msg.text;
      $("prize").style.setProperty(
        "--tint",
        arsenal[msg.item]?.color || "#ffcf39",
      );
    }
  }
  $("prize").hidden = !msg || race.t > msg.until || race.finished;
}
function useItem() {
  if (phase !== "race" || race.finished || race.t < 0) return;
  if (race.racers[0].roll) return;
  if (race.racers[0].item) pendingFire = true;
  else race.tell("Kör genom ett frågetecken!", null, 1.3);
}
$("power").onclick = useItem;
function hud() {
  const r = race.racers[0],
    ord = race.order().filter(k => !k.left),
    time = Math.max(0, race.t - r.lapStart);
  $("place").textContent =
    cfg.mode === "free"
      ? "Fri körning"
      : cfg.mode === "time"
        ? "Mot klockan"
        : ord.indexOf(r) + 1 + " / " + ord.length;
  $("lap").textContent =
    cfg.mode === "free"
      ? "∞"
      : Math.min(r.lap + 1, race.settings.laps) + " / " + race.settings.laps;
  $("clock").textContent = fmt(time);
  $("speed").textContent = Math.round(r.v * 3.6);
  $("item").textContent = "◈ " + r.coins;
  itemHud();
  const powered = r.comet > 0 && !r.done;
  $("turbo").value = powered ? r.comet * 0.6 : r.boost ? 3 : r.slide;
  $("cometTime").hidden = !powered;
  if (powered) $("cometTime").textContent = "Autopilot · " + r.comet.toFixed(1).replace(".", ",") + " s";
  let g = $("map").getContext("2d");
  g.clearRect(0, 0, 160, 130);
  g.drawImage(mapBase, 0, 0);
  for (let o of [...race.racers].reverse()) {
    let p = path.route(o.d, o.alt).pos;
    if (o.left) continue;
    g.fillStyle = o.color ?? (o.id ? "#91c4d2" : "#ffbd4d");
    g.beginPath();
    g.arc(...projectMap(p), o.id ? 2.6 : 4, 0, 7);
    g.fill();
  }
  $("count").textContent =
    race.t < 0 ? Math.ceil(-race.t) : race.t < 0.65 ? "KÖR!" : "";
}
function start(next = false) {
  if (!display) return;
  if (cfg.mode === "gp" && !next) gp = { round: 0, scores: Array(8).fill(0) };
  sound.init();
  $("dialog").close();
  $("menu").hidden = true;
  $("hud").hidden = false;
  phase = "race";
  keys.clear();
  touch.clear();
  resetRace(false);
  last = performance.now();
  hud();
}
function menu() {
  sound.pause();
  $("dialog").close();
  keys.clear();
  touch.clear();
  gp = null;
  phase = "menu";
  $("hud").hidden = true;
  $("count").textContent = "";
  $("menu").hidden = false;
  refresh();
  showroom();
}
function dialog(html, buttons) {
  $("message").innerHTML = html;
  $("actions").replaceChildren();
  for (let [title, fn] of buttons) {
    let b = document.createElement("button");
    b.textContent = title;
    if (!$("actions").children.length) b.className = "primary";
    b.onclick = fn;
    $("actions").append(b);
  }
  if (!$("dialog").open) $("dialog").showModal();
}
function resume() {
  if (phase !== "paused") return;
  phase = "race";
  $("dialog").close();
  sound.init();
  last = performance.now();
  acc = 0;
}
function pause() {
  if (phase !== "race") return;
  if (online) {
    keys.clear(); touch.clear(); pendingFire=false;
    if (!document.hidden && online.session.started()) online.session.board();
    return;
  }
  phase = "paused";
  keys.clear();
  touch.clear();
  pendingFire = false;
  sound.pause();
  dialog(
    "<small>DEPÅSTOPP</small><h2>Paus</h2><p>Pilar eller WASD kör. Håll mellanslag i en kurva och släpp för driftboost. Kör genom ett frågetecken och vänta tills snurran stannar. Tryck på föremålet, Shift eller F. Ligger du sist kan du få Kometen som styr, skyddar och ger superfart i fem sekunder. Du kan också dra upp från Gas utan att släppa. Du siktar automatiskt, även bakåt när du leder. Vid nästa låda används ett sparat föremål automatiskt. Den gröna pilen visar vägen till genvägen.</p>",
    [
      ["Fortsätt köra", resume],
      ["Starta om loppet", () => start(true)],
      ["Till menyn", menu],
    ],
  );
}
function onEvent(name, r) {
  if (name === "finish") {
    phase = "finish";
    $("count").textContent = "MÅL!";
    $("power").hidden = $("prize").hidden = true;
    if (online) {
      broadcastKart();
      online.session.finish(Math.round(r.done * 1000));
      sound.pause();
    } else setTimeout(results, 850);
  } else if (!r.id) sound.fx(name);
}
function results() {
  if (phase !== "finish") return;
  if (gp) {
    race.finished = false;
    for (let i = 0; i < 18000 && race.racers.some((o) => !o.done); i++)
      race.step(1 / 60, { turn: 0 });
    race.finished = true;
  }
  const r = race.racers[0],
    order = race.order(),
    pos = order.indexOf(r) + 1,
    lap = Math.min(...r.laps),
    key = selected() + "-" + race.settings.laps,
    prev = records[key] || {};
  if (
    cfg.mode === "time" &&
    recording.length &&
    r.done < (prev.ghostTime || Infinity)
  ) {
    ghosts[selected()] = recording;
    prev.ghostTime = r.done;
  }
  records[key] = {
    ...prev,
    lap: Math.min(prev.lap ?? Infinity, lap),
    time: Math.min(prev.time ?? Infinity, r.done),
  };
  let html =
      "<small>" +
      tracks[selected()].name +
      "</small><h2>" +
      (cfg.mode === "time"
        ? "Tidtagning klar"
        : pos === 1
          ? "Du vann!"
          : "Mål · plats " + pos) +
      "</h2><p>Total tid " +
      fmt(r.done) +
      " · Bästa varv " +
      lapTime(lap) +
      "<br>Banrekord " +
      fmt(records[key].time) +
      " · Varvrekord " +
      lapTime(records[key].lap) +
      "</p>",
    buttons = [];
  if (gp) {
    order.forEach((a, i) => (gp.scores[a.id] += points[i]));
    const table = order
      .slice()
      .sort((a, b) => gp.scores[b.id] - gp.scores[a.id]);
    if (gp.round === 3) display.podium(table.map((o) => o.id));
    html +=
      "<h3>" +
      (gp.round === 3
        ? "Prispallen"
        : "Cupställning efter lopp " + (gp.round + 1)) +
      "</h3><table>" +
      table
        .map(
          (o, i) =>
            "<tr><td>" +
            (gp.round === 3 && i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1) +
            "</td><td>" +
            (o.id ? drivers[(cfg.driver + o.id) % 8] : "Du") +
            "</td><td>" +
            gp.scores[o.id] +
            " p</td></tr>",
        )
        .join("") +
      "</table>";
    if (gp.round < 3)
      buttons.push([
        "Nästa lopp →",
        () => {
          gp.round++;
          start(true);
        },
      ]);
    else {
      medals[cfg.cup] = Math.min(
        medals[cfg.cup] || 8,
        table.findIndex((o) => !o.id) + 1,
      );
    }
  } else buttons.push(["Kör igen", () => start()]);
  buttons.push(["Till menyn", menu]);
  save();
  sound.pause();
  $("count").textContent = "";
  dialog(html, buttons);
  if (!gp && race.settings.mode === "time" && r.laps.length === race.settings.laps &&
      Number.isFinite(lap) && lap > 0) {
    window.FPRecords?.finish({
      course: boardTracks[race.track.id],
      value: Math.round(lap * 1000),
      next: nextTrial,
    });
  }
}
$("go").onclick = () => start();
$("pause").onclick = pause;
function camera() {
  if (display) {
    display.cameraMode = (display.cameraMode + 1) % 3;
    display.first = true;
  }
}
$("cam").onclick = camera;
$("dialog").addEventListener("cancel", (e) => {
  e.preventDefault();
  if (phase === "paused") resume();
});
window.addEventListener("keydown", (e) => {
  if (phase !== "race" && phase !== "paused") return;
  if (
    [
      "Space",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "ShiftLeft",
      "ShiftRight",
      "Escape",
    ].includes(e.code)
  )
    e.preventDefault();
  if (!e.repeat) {
    if (e.code === "Escape") phase === "paused" ? resume() : pause();
    if (e.code === "KeyC") camera();
    if (e.code.startsWith("Shift") || e.code === "KeyF") useItem();
  }
  keys.add(e.code);
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", pause);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
for (let b of document.querySelectorAll("[data-key]")) {
  let startY = 0,
    swiped = false,
    gasPointer = null;
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    touch.add(b.dataset.key);
    if (b.dataset.key === "fire") useItem();
    if (b.dataset.key === "gas") {
      startY = e.clientY;
      swiped = false;
      gasPointer = e.pointerId;
    }
  };
  // Keep the accelerator held as a thumb slides up to the action above it.
  b.onpointermove = (e) => {
    if (
      b.dataset.key !== "gas" ||
      gasPointer !== e.pointerId ||
      !b.hasPointerCapture(e.pointerId)
    )
      return;
    if (e.clientY > startY - 12) swiped = false;
    if (!swiped && startY - e.clientY >= 38 && race.racers[0].item) {
      swiped = true;
      useItem();
    }
  };
  b.onlostpointercapture = () => touch.delete(b.dataset.key);
  b.onpointerup = b.onpointercancel = () => touch.delete(b.dataset.key);
}
function readInput() {
  let pad = navigator.getGamepads?.()?.[0],
    p = (i) => pad?.buttons[i]?.pressed,
    axis = pad?.axes[0] || 0;
  if (p(1) && !prevPad.fire) useItem();
  if (p(9) && !prevPad.pause) pause();
  if (p(3) && !prevPad.cam) camera();
  prevPad = { fire: p(1), pause: p(9), cam: p(3) };
  const is = (a, b, c) => keys.has(a) || keys.has(b) || touch.has(c);
  let input = {
    turn: clamp(
      +!!is("ArrowLeft", "KeyA", "left") -
        !!is("ArrowRight", "KeyD", "right") -
        (Math.abs(axis) > 0.13 ? axis : 0),
      -1,
      1,
    ),
    gas: is("ArrowUp", "KeyW", "gas") || p(7),
    brake: is("ArrowDown", "KeyS", "brake") || p(6),
    drift: keys.has("Space") || touch.has("drift") || p(0),
    fire: pendingFire,
  };
  return input;
}
function loop(now) {
  requestAnimationFrame(loop);
  let dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  if (phase === "paused" || document.hidden || !display) return;
  if (phase === "race") {
    if (online && !online.session.started()) return;
    if (online) interpolate(dt);
    let input = readInput();
    if (phase !== "race") return;
    acc += dt;
    while (acc >= 1 / 60) {
      race.step(1 / 60, input);
      if (
        cfg.mode === "time" &&
        race.t >= 0 &&
        recording.length <= Math.floor(race.t * 8) &&
        recording.length < 8000
      ) {
        let r = race.racers[0];
        recording.push([
          Math.round(r.d * 20) / 20,
          Math.round(r.l * 30) / 30,
          Math.round(r.hop * 20) / 20,
          +r.alt,
        ]);
      }
      if (!input.fire) pendingFire = false;
      acc -= 1 / 60;
    }
    if (phase === "race") itemHud();
    if (online && phase === "race" && now >= online.next) broadcastKart();
    let p = race.racers[0];
    sound.tick(p.v, p.drift, input.brake, selected());
    uiClock += dt;
    if (uiClock > 0.08) {
      hud();
      uiClock = 0;
    }
  }
  display.draw(dt, phase === "menu", phase === "finish");
}
refresh();
try {
  display = new Display($("view"));
  if (saved.options?.quality == null) {
    const gl = display.renderer.getContext(),
      ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (
      ext &&
      /swiftshader|llvmpipe|software/i.test(
        gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      )
    ) {
      cfg.quality = 0;
      $("quality").selectedIndex = 0;
    }
  }
  showroom();
  window.addEventListener("resize", () => display.resize());
  requestAnimationFrame(loop);
} catch (error) {
  console.error(error);
  $("go").disabled = true;
  $("tagline").textContent =
    "3D-grafiken kunde inte starta. Aktivera grafikacceleration i webbläsaren och ladda om sidan.";
}

// Every client simulates its own kart. Use stable lobby slots on the wire,
// even though racer zero is always the local driver in the physics engine.
const throws = Object.keys(arsenal).filter(item => arsenal[item].throw);
function grid() {
  const {players,id} = online.session;
  const order = [players.find(p=>p.id === id), ...players.filter(p=>p.id !== id)];
  race.racers.length = players.length;
  race.t = 0;
  race.racers.forEach((car,i) => {
    const p = order[i], slot = players.indexOf(p);
    Object.assign(car,{remote:i!==0,slot,color:p.color,name:p.name,peer:p.id,
      kart:0,d:0,l:(slot-(players.length-1)/2)*1.84});
  });
  race.throwItem = (item,foe) => {
    online.shot = [online.shot[0]+1,throws.indexOf(item),foe.slot];
    broadcastKart();
  };
}
function broadcastKart() {
  const r=race.racers[0];
  online.next=performance.now()+66;
  online.session.send([clamp(r.d/(2*path.length),0,1),r.l,r.v,r.hop,+r.alt,r.steer,
    // 3 is above the longest ordinary boost (2.4) but within the original
    // packet range, so older receivers keep seeing a valid boost and shield.
    +r.drift,r.spin,r.shield,r.comet > 0 ? 3 : r.boost,r.slime,...online.shot]);
}
function receiveKart(id,v) {
  if (!online || v.length!==14) return;
  const car=race.racers.find(r=>r.remote && r.peer===id && !r.left);
  if (!car) return;
  const [progress,l,speed,hop,alt,steer,drift,spin,shield,boost,slime,n,item,target]=v;
  if(progress<0 || progress>1 || Math.abs(l)>9 || speed<0 || speed>75 || hop<0 || hop>20)return;
  car.sample={d:progress*2*path.length,l,hop,at:performance.now()};
  Object.assign(car,{alt:!!alt,v:speed,steer:clamp(steer,-1,1),drift:!!drift,
    comet:boost===3 && shield>0 ? Math.min(5,shield) : 0,
    spin:clamp(spin,0,.79),shield:clamp(shield,0,7),boost:clamp(boost,0,3),slime:clamp(slime,0,3)});
  if(progress===1)car.done=race.t||.01;
  // Repeat the last throw in snapshots, but play each projectile only once.
  if(Number.isInteger(n) && n>(car.lastShot||0) && n<=12 &&
      Number.isInteger(item) && throws[item]) {
    car.lastShot=n;
    const foe=race.racers.find(r=>r.slot===target && !r.done && !r.left && r!==car);
    if(foe && race.t>=(car.throwAfter||0)){
      car.throwAfter=race.t+.65;
      car.item=throws[item];
      race.fire(car,foe);
    }
  }
}
function interpolate(dt) {
  const a=1-Math.exp(-dt*20);
  for (const r of race.racers) {
    if(!r.sample || r.left) continue;
    const {d,l,hop,at}=r.sample;
    const lead=r.done?0:Math.min(.15,(performance.now()-at)/1000+.04);
    r.d+=(d+lead*r.v-r.d)*a;
    r.l+=(l-r.l)*a;
    r.hop+=(hop-r.hop)*a;
  }
}
if(display)window.FPTogether?.register({
  game:"kart-racing",button:$("kartTogether"),
  tracks:tracks.map(t=>({id:String(t.id),label:t.name})),selected:()=>String(selected()),
  start(session){
    online={session,options:{...cfg},next:0,shot:[0,-1,-1]};
    Object.assign(cfg,{mode:"quick",track:Number(session.track),level:1,laps:2});
    start();
    display.draw(0,false,false);
  },
  peer:receiveKart,
  left(id){
    if(!online)return;
    const r=race.racers.find(o=>o.peer===id);
    if(r){r.left=true;display.models[r.id].root.visible=false}
  },
  stop(){
    if(!online)return;
    Object.assign(cfg,online.options);
    online=null;
    menu();
  }
});
