"use strict";
let prev = 0,
  carry = 0,
  deltaAvg = 0.016,
  qualityScale = 1,
  frames = 0;
function resize() {
  phone = matchMedia("(pointer:coarse)").matches || innerWidth < 760;
  let w = innerWidth,
    h = innerHeight;
  levelQ = db.quality || 2;
  gl.setPixelRatio(
    min(devicePixelRatio, [1.45, 0.82, 1, 1.35, 2][db.quality] * qualityScale, Math.sqrt(2950000 / (w * h))),
  );
  gl.setSize(w, h, false);
  camera.aspect = w / h;
  if (page !== "build") camera.clearViewOffset();
  camera.updateProjectionMatrix();
  gl.shadowMap.enabled = db.quality !== 1;
}
function cameraFor(r, dt, init = false) {
  if (abs(camZ - r.z) > 14) init = true;
  let portrait = innerWidth / innerHeight < 0.96,
    sp = r.speed,
    c = current,
    dist = portrait ? 4.65 : 5.24;
  const follow = (a, b, f) => (init ? b : mix(a, b, 1 - Math.exp(-dt * f)));
  let z = r.z,
    angle = Math.atan(c.tangent(z - 4));
  camYaw = follow(camYaw, 0.41 * r.turn + 0.59 * angle, 3.8);
  camGrade = follow(camGrade, (ground(r.x, z + 3) - ground(c.mid(z - 13), z - 13)) / 16, 6.5);
  let behindX = r.x - sin(camYaw) * dist,
    behindZ = r.z + cos(camYaw) * dist;
  if (abs(behindX - c.mid(behindZ)) > c.width - 2)
    behindX = c.mid(behindZ) + clamp(behindX - c.mid(behindZ), 2 - c.width, c.width - 2);
  camX = follow(camX, behindX, 23);
  camZ = behindZ;
  let eye = ground(camX, camZ) + 1.92 + r.air * 0.59;
  if (r.rail > 0) eye += 0.24;
  camY = follow(camY, eye, 42);
  camY = max(ground(camX, camZ) + 1.52, camY);
  camera.position.set(camX, camY, camZ);
  let theta = camYaw * 0.66 + angle * 0.34,
    dy = camGrade * 13.85 + (portrait ? -0.78 : -0.68) + max(0, r.air) * 0.43;
  camera.lookAt(camX + sin(theta) * 14, camY - dy, camZ - cos(theta) * 14);
  camera.fov = portrait ? 68 : 52 + (db.less ? 2 : clamp(sp / 31) * 7);
  camera.updateProjectionMatrix();
}
function render(dt) {
  let t = timeU.value,
    build = page === "build",
    preview = page === "menu" || page === "choose" || (page === "settings" && race === attract);
  if (build) buildTick(dt);
  else if (preview) {
    let portrait = innerHeight > innerWidth;
    let r = attract;
    camera.fov = portrait ? 68 : 53;
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      portrait ? -innerWidth * 0.14 : -innerWidth * 0.235,
      portrait ? innerHeight * 0.156 : 0,
      innerWidth,
      innerHeight,
    );
    r.lean = -0.53 + 0.085 * sin(t * 1.35);
    player.pose(r, t);
    spray(r, t);
    let x = r.x,
      z = r.z;
    camera.position.set(
      x + 1.86 + sin(t * 0.19) * 0.36,
      ground(x, z) + (portrait ? 3.05 : 3.26),
      z + (portrait ? 4.31 : 4.65),
    );
    camera.lookAt(x - 3.1, ground(x, z) - 1.21, z - 13);
  } else if (page === "look") {
    camera.position.set(
      race.x + sin(look) * 5,
      ground(race.x, race.z) + 2.17 + pitch * 4,
      race.z + cos(look) * 5,
    );
    camera.lookAt(race.x, ground(race.x, race.z) + 1, race.z);
  } else if (race) {
    let r = race;
    if (page === "race") {
      if (readyTime > 0) {
        readyTime -= dt;
        input.jump = false;
        carry = 0;
      } else {
        if (input.left || input.right) {
          input.steer = (input.right || 0) - (input.left || 0);
          input.keyboard = true;
        } else if (input.keyboard) {
          input.steer = 0;
          input.keyboard = false;
        }
        carry += dt;
        while (carry >= 0.01 && !r.done) {
          advance(r, current, 0.01, input, db.aid, mode, emit);
          carry -= 0.01;
        }
        if (r.done) endRun();
      }
      if (page === "race") updateHud();
      spray(r, t);
    }
    if (page === "end") {
      finishAt += dt;
      if (finishAt > 1) result();
    }
    if (page === "replay") {
      replayT += dt * 0.78;
      r = sample(race.samples, replayT) || race;
      if (replayT >= race.time) result();
    }
    player.pose(r, t, r.done ? 1 : 0);
    cameraFor(r, dt, r.time === 0 || page === "replay");
    ghost.root.visible = false;
    if (ghostData && db.ghost && page === "race" && r.time > 0 && r.time < ghostData.at(-1)[0]) {
      let s = sample(ghostData, r.time);
      if (hypot(s.x - r.x, s.z - r.z) > 1.3) {
        ghost.root.visible = true;
        ghost.pose(s, t);
      }
    }
  }
  if (!build && page !== "pause") storyTime += dt;
  scene.userData.mov(
    storyTime,
    build ? seenPaths : [current],
    build ? min(90, round(economy().guests / 4)) : 18,
  );
  if (!build) detail.userData.trimGates?.(page === "look" ? Infinity : player.root.position.z);
  environment(dt);
  audioGame.update();
  gl.render(scene, camera);
}
let attract;
function frame(now) {
  let elapsed = prev ? (now - prev) / 1000 : 0;
  prev = now;
  if (!document.hidden) {
    let dt = min(0.115, elapsed);
    deltaAvg = deltaAvg * 0.94 + min(elapsed, 0.19) * 0.06;
    if (++frames % (deltaAvg > 0.087 ? 12 : 70) === 0 && !db.quality) {
      let old = qualityScale;
      qualityScale = clamp(
        qualityScale + (deltaAvg > 0.087 ? -0.36 : deltaAvg > 0.033 ? -0.12 : deltaAvg < 0.018 ? 0.06 : 0),
        0.64,
        1,
      );
      if (old !== qualityScale) {
        resize();
        if (qualityScale < 0.73) {
          gl.shadowMap.enabled = false;
          levelQ = 1;
        }
      }
    }
    render(dt);
  }
  requestAnimationFrame(frame);
}
addEventListener("resize", resize);
async function boot() {
  try {
    ui.innerHTML =
      '<div class="overlay"><div>' +
      logo +
      '<h1>Fjäll<span>glöd</span></h1><p id="load">Bygger fjället …</p><progress id="loadbar" value="0" max="6"></progress></div></div>';
    T.DefaultLoadingManager.onProgress = (_, n) => {
      if ($("#loadbar")) {
        $("#loadbar").value = n;
        $("#load").textContent = "Laddar Glimmerdal　" + round((n * 100) / 6) + " %";
      }
    };
    await Promise.all([load3D(), document.fonts.ready]);
    resize();
    document.body.classList.toggle("hc", db.contrast);
    menu();
    render(0.016);
    window.ready = true;
    requestAnimationFrame(frame);
  } catch (e) {
    console.error(e);
    ui.innerHTML =
      '<div class="overlay"><div><h2>Fjället kunde inte laddas</h2><p>Öppna hela webbmappen via en lokal webbserver eller använd den fristående HTML-filen.</p>' +
      btn("Försök igen", "location.reload()", "primary") +
      "</div></div>";
  }
}
boot();
