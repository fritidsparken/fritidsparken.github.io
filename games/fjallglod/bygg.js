"use strict";
let jumpSize = 1;
let userCourse,
  plansLayer,
  overview,
  customs = [],
  panX = 135,
  panZ = 315,
  az = 0,
  zoom = 650,
  tool = "pan",
  draft = [],
  freeBuild = false,
  rate = 1,
  dayTimer = 0,
  hoverInfo = "",
  follow = false,
  cost = 0,
  valid = false,
  previewLine,
  seenPaths = [],
  storyTime = 0;
const prices = { Lift: 6500, Stuga: 1800, Kafé: 2850, Värmestuga: 2150, Hopp: 680, Box: 490, Fest: 2000 };
function customPath(p, i) {
  let c = course(12 + i, ["Egen backe " + (i + 1), 0, 0, 0, p.nodes[0][0], 0, 0, 0, 12, 0, 0], p.nodes);
  return c;
}
function countOf(t) {
  return db.plans.filter((p) => p.k === t).length;
}
function economy() {
  let lifts = countOf("Lift"),
    caf = countOf("Kafé"),
    cab = countOf("Stuga"),
    warm = countOf("Värmestuga"),
    guests = min(800, 252 + db.day * 6 + customs.length * 38 + cab * 42 + (db.fest ? 110 : 0)),
    cap = 260 + 100 * lifts,
    queue = max(0, round((guests - cap) * 0.12)),
    mood = round(clamp(83 - queue * 2 + caf * 5 + warm * 7 + cab * 2, 22, 100)),
    income = round((guests * (4 + caf * 0.59 + warm * 0.39) * mood) / 100),
    expenses = round(424 + 92 * lifts + 43 * caf + 42 * cab + 28 * warm);
  return { guests, cap, queue, mood, income, expenses };
}
function restore() {
  clear(overview);
  clear(plansLayer);
  clear(previewLine);
  overview = plansLayer = previewLine = null;
  initForest();
  for (let x of forest.children) x.visible = true;
  for (let x of world.children) x.visible = true;
  current = null;
}
function applyPlans() {
  clear(plansLayer);
  plansLayer = group(scene);
  if (mode === "custom" && userCourse)
    userCourse.props = userCourse.nodes ? [] : runs[userCourse.id].props.slice();
  for (let c of runs) delete c.newLift;
  customs = db.plans.filter((p) => p.k === "Pist").map(customPath);
  let props = group(plansLayer),
    lines = [];
  for (let p of db.plans) {
    let [x, z] = p.nodes[0],
      y = ground(x, z);
    if (p.k === "Lift") {
      let [a, b] = p.nodes[1];
      let line = liftLine(props, null, x, z, a, b);
      cables.push(line);
      let nearest = [...customs, ...runs].sort(
        (l, r) => hypot(a - l.mid(l.start), b - l.start) - hypot(a - r.mid(r.start), b - r.start),
      )[0];
      if (nearest) nearest.newLift = line;
      lines.push({ start: b, end: z, mid: (u) => mix(x, a, clamp((u - z) / (b - z))), width: 5 });
    }
    if (["Stuga", "Kafé", "Värmestuga"].includes(p.k)) {
      lines.push({ start: z + 9, end: z - 9, mid: () => x, width: 8 });
      house(props, x, z, 1, p.k === "Kafé" ? 0xc12d27 : p.k === "Stuga" ? 0x874624 : 0xca7729);
      sign(props, p.k, x, y + 5.9, z + 3.9, 6, 1.34);
    }
    if (["Hopp", "Box"].includes(p.k)) {
      let e = { x, z, kind: p.k === "Box" ? "box" : "hopp", r: 3.35, h: p.h };
      if (page === "build") {
        let c = [...runs, ...customs].find((c) => z < c.start && z > c.end && abs(x - c.mid(z)) < c.width);
        if (c) ramp(props, e, c);
      }
      for (let c of customs) if (z < c.start && z > c.end && abs(c.mid(z) - x) < c.width) c.props.push(e);
      if (
        mode === "custom" &&
        userCourse &&
        z < userCourse.start &&
        z > userCourse.end &&
        abs(userCourse.mid(z) - x) < userCourse.width
      )
        userCourse.props.push(e);
    }
    if (p.k === "Fest")
      for (let j = 0; j < 90; j++)
        oval(props, j * 1.6 - 72, 6 + 0.6 * cos(j * 0.4), -12, 0.68, 0.68, 0.68, glow);
  }
  for (let c of customs) if (page === "build" || c.id !== userCourse?.id) ribbon(c);
  pack(props);
  if (page === "build") {
    for (let c of runs) {
      let variant = { ...c };
      attachEdits(variant);
      ribbon(variant);
      for (let a of variant.features) if (!a.custom) ramp(props, a, variant);
      let original = liftLine(props, c, c.x + 64, 0, c.x + 64, c.start + 6);
      cables.push(original);
      c.originalLift = original;
    }
    pack(props);
  }
  initForest(customs.concat(lines));
  seenPaths = runs.concat(customs);
  clear(chair);
  clear(skiers);
  spawnTraffic(current);
}
function buildView() {
  page = "build";
  mode = "build";
  input = {};
  camera.clearViewOffset();
  daylight(db.fest ? 5 : 1);
  clear(detail);
  clear(overview);
  detail = group(scene);
  overview = group(scene);
  cables = [];
  flags = [];
  current = runs[0];
  player.root.visible = ghost.root.visible = false;
  trails.count = flakes.count = 0;
  for (let o of world.children) o.visible = true;
  userCourse = null;
  applyPlans();
  refreshPaths();
  tool = "pan";
  draft = [];
  valid = false;
  hoverInfo = "Välj ett verktyg eller dra för att flyga över dalen.";
  follow = false;
  ui.innerHTML =
    '<div id="site"></div><div class="builder" id="builder"></div><div class="corner">' +
    ib("Till menyn", "close", "menu()") +
    '</div><div id="compass">' +
    btn("＋", "zoomBy(.7)") +
    btn("−", "zoomBy(1.38)") +
    btn("↶", "az-=.35") +
    btn("↷", "az+=.35") +
    btn("⌂", "resetCam()") +
    "</div>";
  builderUI();
  attachMap();
}
function routeMesh(c, clr, thick = 2.2) {
  let g = grid(1, 100, (u, v) => {
    let z = mix(c.end, c.start, v),
      x = c.mid(z) + (u - 0.5) * thick;
    return [x, ground(x, z) + 0.6, z];
  });
  let m = mesh(
    own(g),
    own(new T.MeshBasicMaterial({ color: clr, side: T.DoubleSide, transparent: true, opacity: 0.83 })),
    overview,
  );
  return m;
}
function refreshPaths() {
  clear(overview);
  overview = group(scene);
  for (let r of seenPaths) routeMesh(r, r.nodes ? 0xffa727 : colors[r.level], r.nodes ? 5 : 3.6);
}
function zoomBy(f) {
  zoom = clamp(zoom * f, 29, 1740);
  follow = false;
}
function resetCam() {
  panX = 135;
  panZ = 315;
  az = 0;
  zoom = 650;
  follow = false;
}
function fly() {
  let d = zoom;
  if (follow) {
    let c = seenPaths.at(-1),
      v = guestAt(c, 0, storyTime);
    panX = v.x;
    panZ = v.z;
    d = 49;
  }
  let y = ground(panX, panZ);
  camera.fov = 52;
  camera.position.set(panX + d * sin(az) * 0.7, y + d * 0.96, panZ + d * cos(az) * 0.7);
  camera.lookAt(panX, y, panZ);
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    innerWidth > innerHeight ? -min(175, innerWidth * 0.165) : 0,
    innerWidth <= innerHeight ? innerHeight * 0.165 : 0,
    innerWidth,
    innerHeight,
  );
}
function pick(x, y) {
  let r = new T.Raycaster();
  r.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera);
  let hit = r.intersectObjects(terrain.children, false)[0];
  if (!hit) return null;
  return [round(hit.point.x), round(hit.point.z)];
}
function attachMap() {
  let a = $("#site"),
    pointer;
  a.onpointerdown = (e) => {
    pointer = { x: e.clientX, y: e.clientY, a: panX, b: panZ };
    a.setPointerCapture(e.pointerId);
  };
  a.onpointermove = (e) => {
    if (!pointer) return;
    let dx = (((e.clientX - pointer.x) * zoom) / innerHeight) * 1.18,
      dz = (((e.clientY - pointer.y) * zoom) / innerHeight) * 1.46;
    if (hypot(dx, dz) > 2) follow = false;
    panX = clamp(pointer.a - dx * cos(az) - dz * sin(az), -1040, 1040);
    panZ = clamp(pointer.b - dz * cos(az) + dx * sin(az), -65, 2170);
  };
  a.onpointerup = (e) => {
    if (!pointer) return;
    let pt = pick(e.clientX, e.clientY),
      tap = hypot(pointer.x - e.clientX, pointer.y - e.clientY) < 8;
    pointer = null;
    if (!tap || !pt) return;
    if (tool === "pan") {
      let r = seenPaths.find(
        (c) => pt[1] > c.end && pt[1] < c.start && abs(pt[0] - c.mid(pt[1])) < c.width + 4,
      );
      if (r) {
        viewCourse = r.id;
        hoverInfo = r.name + " • " + r.len + " m";
        builderUI();
      }
      return;
    }
    if ((tool === "Lift" && draft.length >= 2) || !["Lift", "Pist"].includes(tool)) draft = [];
    if (tool === "Pist" && draft.length > 1 && draft.at(-1)[1] <= 48) draft = [];
    draft.push(pt);
    checkPlan();
  };
  a.onpointercancel = () => (pointer = null);
  a.onwheel = (e) => {
    e.preventDefault();
    zoomBy(e.deltaY > 0 ? 1.12 : 0.9);
  };
}
function guestAt(c, j, t) {
  let cable = c.newLift || c.originalLift;
  let base = cable?.path(0, 1) || V(c.x + 64, 0, 0),
    exit = cable?.path(1, 1) || V(c.x + 64, 0, c.start);
  let top = c.start,
    bottom = c.end,
    span = c.size / 10,
    q = (t + j * 9.61) % (span * 2 + 21),
    z,
    x,
    y;
  if (q < span) {
    z = top - q * 10;
    x = c.mid(z) + sin(t + j) * c.width * 0.46;
    y = surface(c, x, z);
  } else if (q < span + 8) {
    let f = (q - span) / 8;
    z = mix(bottom, base.z, f);
    x = mix(c.mid(bottom), base.x, f);
    y = ground(x, z);
  } else if (q < span + 13) {
    x = base.x;
    z = base.z;
    y = ground(x, z);
  } else if (q < span * 2 + 13) {
    let f = (q - span - 13) / span;
    z = f * top;
    x = c.x + 64;
    y = ground(x, z) + 6;
    if (cable) {
      let seat = cable.path(f, 1);
      x = seat.x;
      z = seat.z;
      y = seat.y - 4;
    }
  } else {
    let f = (q - span * 2 - 13) / 8;
    z = mix(exit.z, top, f);
    x = mix(exit.x, c.mid(top), f);
    y = ground(x, z);
  }
  return { x, z, y };
}
let viewCourse = 0;
function chooseTool(k) {
  tool = k;
  draft = [];
  clear(previewLine);
  previewLine = null;
  follow = false;
  valid = false;
  hoverInfo =
    {
      pan: "Dra på kartan. Tryck på ett spår för att provåka.",
      Pist: "Tryck högre upp, sedan längre ner mot byn. Avsluta på flacken vid vägen.",
      Lift: "Välj dalstation vid byn och sedan en topp nära en pist.",
      Hopp: "Placera hoppet på en pist.",
      Box: "Placera boxen på en pist.",
    }[k] || "Tryck på en ledig plats bredvid en backe.";
  builderUI();
}
function checkPlan() {
  clear(previewLine);
  previewLine = group(scene);
  valid = false;
  let problem = "",
    d = draft,
    first = d[0],
    last = d.at(-1),
    k = tool,
    pr = prices[k],
    length = 0;
  if (!first) {
    chooseTool(k);
    return;
  }
  let on = ([x, z]) =>
    seenPaths.find((c) => z > c.end + 14 && z < c.start - 18 && abs(c.mid(z) - x) < c.width - 3);
  if (d.some(([x, z]) => abs(x) > 1140 || z < 0 || z > 2250)) problem = "Välj en punkt på fjället.";
  else if (k === "Pist") {
    let grade = 0;
    for (let i = 1; i < d.length; i++) {
      let [x, z] = d[i - 1],
        [a, b] = d[i],
        span = z - b;
      if (span < 25 || abs(x - a) > span * 0.68) {
        problem = "Sätt nästa punkt längre ned i backen.";
        break;
      }
      length += hypot(span, x - a);
      grade = max(grade, (ground(x, z) - ground(a, b)) / span);
    }
    if (!problem && d.length >= 2) {
      let c = customPath({ nodes: d }, 0);
      length = c.len;
      for (let z = c.end; z <= c.start; z += 3) {
        let x = c.mid(z);
        if (seenPaths.some((r) => z > r.end + 48 && z < r.start && abs(x - r.mid(z)) < r.width + 14)) {
          problem = "För nära en annan pist. Prova mellan två spår.";
          break;
        }
        if (slope(x, z) > 0.49 || slope(x, z) < 0.026) {
          problem = "Välj en jämnare sluttning.";
          break;
        }
      }
      if (!problem && last[1] > 48) problem = "Fortsätt ner till byn, nära vägen.";
      if (!problem && length < 85) problem = "Börja högre upp, minst 85 m.";
    } else if (!problem) problem = "Välj en punkt längre ned mot byn.";
    pr = round(700 + length * 4);
    hoverInfo =
      round(length) +
      " m · 24 m bred · " +
      round(grade * 100) +
      " % · " +
      (grade < 0.2 ? "Grön" : grade < 0.32 ? "Blå" : "Röd");
  } else if (k === "Lift") {
    if (first[1] > 65) problem = "Börja vid byn nere vid vägen.";
    else if (d.length < 2) problem = "Välj en plats bredvid toppen av en pist.";
    else if (
      last[1] - first[1] < 75 ||
      !seenPaths.some((c) => abs(c.start - last[1]) < 95 && abs(c.mid(c.start) - last[0]) < 85)
    )
      problem = "Placera toppen närmare en piststart.";
    else if (abs(first[0] - last[0]) > (last[1] - first[1]) * 0.35)
      problem = "Dra liften rakare uppför backen.";
    else hoverInfo = "100 fler gäster per dag";
  } else if (k === "Hopp" || k === "Box") {
    if (!on(first)) problem = "Tryck mitt på en pist en bit från start och mål.";
    else {
      let [x, z] = first,
        c = on(first);
      hoverInfo = c.name;
      if (k === "Hopp") {
        let h = [1.6, 2.9, 4.2][jumpSize],
          pitch = Math.atan((2.1 * h) / 10 - slope(x, z)),
          land = [];
        for (let speed of [12, 17, 22]) {
          let vz = speed * cos(pitch),
            vy = speed * sin(pitch),
            d = 0;
          for (let t = 0.05; t < 6; t += 0.05) {
            d = t * vz;
            if (
              ground(x, z) + h + vy * t - 4.905 * t * t <
              ground(x, z - d) + snowSection({ kind: "hopp", L: 10, h }, d)
            )
              break;
          }
          land.push(round(d));
          let xx = c.mid(z - d) + x - c.mid(z);
          oval(previewLine, xx, ground(xx, z - d) + 1.4, z - d, 8, 2, 4, 0x24cff5);
        }
        if (z - c.end < max(...land) + 18) problem = "Flytta hoppet längre från mål.";
        hoverInfo += " · Landning vid cirka " + land.join(" / ") + " m";
      }
    }
  } else if (
    seenPaths.some(
      (c) => first[1] >= c.end - 8 && first[1] < c.start + 10 && abs(first[0] - c.mid(first[1])) < c.width + 7,
    ) ||
    db.plans.some((p) => hypot(first[0] - p.nodes[0][0], first[1] - p.nodes[0][1]) < 12)
  )
    problem = "Lämna plats runt hus och backar.";
  else hoverInfo = "Ledig plats";
  if (problem) hoverInfo = problem;
  cost = freeBuild ? 0 : pr;
  valid = !problem && db.cash >= cost;
  if (!problem && db.cash < cost) hoverInfo = "Kassan räcker inte. Prova fritt bygge.";
  let lastPt;
  for (let [x, z] of d) {
    let pt = V(x, ground(x, z) + 6, z);
    oval(previewLine, x, pt.y, z, 10, 10, 10, valid ? 0xffa120 : 0xdd473c);
    if (lastPt) beam(previewLine, lastPt, pt, 4, 0xff9621);
    lastPt = pt;
  }
  builderUI();
}
function confirmBuild() {
  if (!valid) return;
  db.plans.push({ k: tool, nodes: draft, h: tool === "Hopp" ? [1.6, 2.9, 4.2][jumpSize] : undefined, cost });
  db.cash -= cost;
  save();
  let k = tool;
  viewCourse = k === "Pist" ? 11 + countOf("Pist") : viewCourse;
  if (k === "Hopp" || k === "Box") {
    let [x, z] = draft[0];
    viewCourse = seenPaths.find((c) => abs(c.mid(z) - x) < c.width && c.start > z && c.end < z)?.id || 0;
  }
  buildView();
  hoverInfo = "Klart! " + (k === "Pist" ? "Provåk din nya backe." : "Skidorten har uppdaterats.");
  builderUI();
}
function undoBuild() {
  let a = db.plans.pop();
  if (!a) return;
  db.cash += a.cost;
  if (a.k === "Fest") db.fest = false;
  viewCourse = 0;
  save();
  buildView();
}
function tryRide() {
  let c = seenPaths.find((c) => c.id === viewCourse) || runs[0];
  userCourse = c.nodes
    ? customPath({ nodes: c.nodes }, c.id - 12)
    : { ...c, props: c.props.slice(), events: [] };
  clear(overview);
  clear(previewLine);
  clear(plansLayer);
  overview = previewLine = plansLayer = null;
  start(c.id, "custom");
}
function fest() {
  if (db.fest || !customs.length || db.gates < 10 || (db.cash < 2000 && !freeBuild)) return;
  db.fest = true;
  db.plans.push({ k: "Fest", nodes: [[0, 0]], cost: freeBuild ? 0 : 2000 });
  db.cash -= freeBuild ? 0 : 2000;
  save();
  buildView();
}
function updateMoney() {
  let m = economy(),
    el = $("#money");
  if (!el) return;
  el.innerHTML =
    '<div class="stats">' +
    stat(freeBuild ? "∞" : db.cash.toLocaleString("sv-SE"), "Kassa") +
    stat(m.guests, "Gäster") +
    stat(m.mood + " %", "Trivsel") +
    '</div><div class="legend">Dag ' +
    db.day +
    "　 +" +
    m.income +
    " / −" +
    m.expenses +
    " kr<br>Liftkapacitet " +
    m.cap +
    "　 Kö " +
    m.queue +
    " min</div>";
}
function builderUI() {
  let el = $("#builder"),
    sy = el.scrollTop,
    m = economy();
  el.innerHTML =
    '<div class="eyebrow">Glimmerdal　/　Byggläge</div><div id="money"></div><div class="row">' +
    btn(rate ? "Pausa" : "Starta", "rate=rate?0:1;builderUI()") +
    btn("×3", "rate=3;builderUI()", rate === 3 ? "sel" : "") +
    btn("Fritt bygge", "freeBuild=!freeBuild;checkPlan()", freeBuild ? "sel" : "") +
    '</div><div class="row">' +
    ["Pist", "Lift", "Stuga", "Kafé", "Värmestuga", "Hopp", "Box"]
      .map((k) =>
        btn(
          k === "Pist" ? "Dra en backe" : k === "Lift" ? "Bygg lift" : k,
          "chooseTool('" + k + "')",
          tool === k ? "sel" : "",
        ),
      )
      .join("") +
    "</div><p>" +
    (tool === "Hopp"
      ? '<select onchange="jumpSize=+this.value;checkPlan()">' +
        options(["Litet · 1,6 m", "Mellan · 2,9 m", "Stort · 4,2 m"], jumpSize) +
        "</select> "
      : "") +
    hoverInfo +
    "</p>" +
    (tool !== "pan"
      ? '<div class="row">' +
        (valid ? btn("Bygg · " + cost + " kr", "confirmBuild()", "primary") : "") +
        btn("Avbryt", "chooseTool('pan')") +
        (draft.length ? btn("Backa", "draft.pop();checkPlan()") : "") +
        "</div>"
      : "") +
    '<div class="row"><select onchange="viewCourse=+this.value">' +
    options(
      seenPaths.map((r) => r.name),
      viewCourse,
    ) +
    "</select>" +
    btn("Provåk", "tryRide()", "primary") +
    '</div><div class="row">' +
    btn(follow ? "Sluta följa" : "Följ gäst", "follow=!follow;builderUI()") +
    (db.plans.length ? btn("Ångra bygge", "undoBuild()") : "") +
    "</div><details><summary>Uppdrag · " +
    ((db.gates >= 10 ? 1 : 0) + (customs.length ? 1 : 0) + (db.fest ? 1 : 0)) +
    "/3</summary><p>Portar " +
    min(10, db.gates) +
    "/10 · Egen pist " +
    min(1, customs.length) +
    "/1<br>Vinterfest · 2 000 kr</p>" +
    (db.fest
      ? "Festen är igång!"
      : db.gates >= 10 && customs.length
        ? btn("Ordna vinterfest", "fest()")
        : "Klara båda målen först.") +
    '</details><p class="legend">' +
    (m.queue > 4 ? "Lång kö! En lift till hjälper." : "Dra för att flytta. + och − zoomar.") +
    "</p>";
  updateMoney();
  el.scrollTop = sy;
}
function buildTick(dt) {
  storyTime += dt * rate;
  dayTimer += dt * rate;
  if (dayTimer > 35) {
    dayTimer = 0;
    let m = economy();
    db.day++;
    db.cash += m.income - m.expenses;
    save();
    updateMoney();
  }
  fly();
}
