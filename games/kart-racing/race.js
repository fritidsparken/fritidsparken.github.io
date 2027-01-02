import { karts, drivers, powers, arsenal } from "./circuits.js?v=komet1";
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
  mod = (x, n) => ((x % n) + n) % n;
export class Race {
  constructor(path, track, settings, event = () => {}) {
    this.path = path;
    this.track = track;
    this.settings = settings;
    this.emit = event;
    this.t = -3;
    this.finished = false;
    this.drops = [];
    this.racers = Array.from(
      { length: ["time", "free"].includes(settings.mode) ? 1 : 8 },
      (_, i) => ({
        id: i,
        kart: i ? (settings.kart + i) % 8 : settings.kart,
        d: i ? -3.8 * Math.ceil(i / 2) : 0,
        l: i ? (i % 2 ? 2 : -2) : 0,
        v: 0,
        steer: 0,
        slide: 0,
        boost: 0,
        shield: 0,
        ice: 0,
        magnet: 0,
        hop: 0,
        vy: 0,
        air: 0,
        item: null,
        roll: null,
        comet: 0,
        cometReady: 0,
        deck: [],
        awards: 0,
        spin: 0,
        slime: 0,
        grace: 0,
        attackAt: 0,
        coins: 0,
        alt: false,
        box: -1,
        coin: -1,
        hit: 0,
        lap: 0,
        lapStart: 0,
        laps: [],
        done: 0,
        action: 0,
        drift: false,
      }),
    );
    this.items = Array.from({ length: 6 }, (_, i) => ({
      u: (i + 0.52) / 6,
      l: i % 2 ? 2.3 : -2.3,
      lanes: [-4.6, 0, 4.6],
    }));
    this.hazards = [
      { u: 0.35, l: -2.6, base: -2.6 },
      { u: 0.84, l: 2.8, base: 2.8 },
    ];
    this.shots = [];
    this.results = [];
    this.impacts = [];
    this.notice = null;
  }
  order() {
    return [...this.racers].sort((a, b) =>
      a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : b.d - a.d,
    );
  }
  tell(text, item, duration = 1.6) {
    this.notice = { text, item, until: this.t + duration };
  }
  target(r) {
    // Prefer a kart up the road. When leading, aim back at the closest pursuer.
    const n = this.path.length;
    const active = this.racers.filter((o) => o !== r && !o.done && !o.left);
    const same = active.filter((o) => o.alt === r.alt);
    const pool = same.length ? same : active;
    const gap = (o) => mod(o.d - r.d + n / 2, n) - n / 2;
    const ahead = pool.filter((o) => gap(o) > 0 && o.d > r.d);
    const options = ahead.length ? ahead : pool;
    return options.sort((a, b) => Math.abs(gap(a)) - Math.abs(gap(b)))[0];
  }
  fire(r, target) {
    if (!r.item || r.done || r.roll) return false;
    const item = r.item,
      foe = arsenal[item].throw ? (target ?? this.target(r)) : null;
    r.item = null;
    if (foe) {
      const n = this.path.length,
        gap = mod(foe.d - r.d + n / 2, n) - n / 2;
      const duration = clamp(
        0.32 + Math.abs(gap) / arsenal[item].speed,
        0.39,
        3.8,
      );
      this.shots.push({
        item,
        from: r.id,
        target: foe.id,
        behind: gap < 0,
        d: r.d,
        start: r.d,
        targetOffset: r.d + gap - foe.d,
        l: r.l,
        startL: r.l,
        alt: r.alt,
        height: r.hop + 1.6,
        startHop: r.hop,
        speed: r.v,
        elapsed: 0,
        duration,
      });
      if (!r.id) this.throwItem?.(item, foe);
      if (!r.id) this.tell(item + (gap < 0 ? " bakåt!" : " iväg!"), item, 0.94);
    } else {
      switch (item) {
        case "Kometen":
          r.comet = 5;
          r.cometReady = this.t + 15;
          r.spin = r.slime = r.ice = r.hit = r.slide = 0;
          r.drift = false;
          r.shield = Math.max(r.shield, 5);
          r.boost = Math.max(r.boost, 2.4);
          r.magnet = Math.max(r.magnet, 5);
          break;
        case "Sköld":
          r.shield = 7;
          break;
        case "Superhopp":
          r.vy = 12;
          r.boost = 1.1;
          break;
        case "Magnet":
          r.magnet = 8;
          break;
        case "Olja":
          this.drops.push({
            d: r.d - 3,
            l: r.l,
            alt: r.alt,
            life: 12,
            from: r.id,
          });
          break;
        default:
          r.boost = 2.4;
          break;
      }
      if (!r.id)
        this.tell(
          item === "Kometen" ? "Kometen styr åt dig i 5 sekunder!" :
          arsenal[item].throw ? "Ingen motståndare kvar · Turbo!" : item + "!",
          item,
        );
    }
    this.emit("boost", r);
    return true;
  }
  strike(r, ice = false) {
    if (r.comet > 0) return false;
    if (r.shield > 0) {
      r.shield = 0;
      return false;
    }
    if (r.hit > 0) return false;
    r.v *= ice ? 0.82 : 0.58;
    r.hit = 0.9;
    r.ice = ice ? 2.3 : 0.6;
    this.emit("hit", r);
    return true;
  }
  impact(shot, r) {
    const item = shot.item;
    const guarded = r.comet > 0 || r.shield > 0,
      blocked = guarded || (!r.id && r.grace > 0);
    if (guarded && !r.comet) r.shield = 0;
    this.impacts.push({
      item,
      blocked,
      d: r.d,
      l: r.l,
      alt: r.alt,
      h: r.hop,
      at: this.t,
    });
    if (!blocked) {
      const effect = r.id ? 1 : [0.46, 0.68, 0.85][this.settings.level];
      r.hit = 0.63;
      r.boost = 0;
      r.slide = 0;
      if (!r.id) r.grace = [4, 3, 2.1][this.settings.level];
      switch (item) {
        case "Snöboll":
          r.ice = 2.55 * effect;
          r.v *= 1 - 0.37 * effect;
          break;
        case "Vattenballong":
          r.vy = Math.max(r.vy, 7.8 * effect);
          r.v *= 1 - 0.51 * effect;
          break;
        case "Slemklot":
          r.slime = 2.35 * effect;
          r.v *= 1 - 0.46 * effect;
          break;
        case "Konfettiraket":
          r.spin = 0.79;
          r.v *= 1 - 0.62 * effect;
          break;
      }
      this.emit("hit", r);
    }
    if (!shot.from)
      this.tell(
        blocked
          ? "Skölden stoppade kastet!"
          : "Träff!  " +
              (r.name ?? drivers[(this.settings.driver + r.id) % 8]) +
              " " +
              arsenal[item].action +
              "!",
        item,
      );
    else if (!r.id)
      this.tell(blocked ? "Skyddad!" : item + " träffade dig!", item, 1.15);
  }
  // Evaluate the full race distance, not just the current lap. A tie,
  // a solo run or a lobby with no remaining opponent cannot win Kometen.
  trailing(r) {
    if (r.done || r.left || r.remote || r.comet || this.t < r.cometReady ||
        ["time", "free"].includes(this.settings.mode)) return false;
    let opponent = false;
    for (const other of this.racers) {
      if (other === r || other.left) continue;
      if (!other.done && other.d <= r.d + 0.001) return false;
      opponent = true;
    }
    return opponent;
  }
  collect(r, d) {
    if (r.roll || r.remote || r.done || r.left) return;
    if (r.item) this.fire(r);
    if (r.id) { this.award(r); return; }
    const last = this.trailing(r);
    const finalStretch = this.settings.mode !== "free" &&
      r.lap + 1 === this.settings.laps && this.path.length - mod(r.d, this.path.length) < 100;
    r.roll = { start: this.t, duration: finalStretch ? 0.61 : 1.24, last };
    this.impacts.push({ pickup:true, item:"Turbo", d, l:r.l, h:r.hop, alt:false, at:this.t });
    this.notice = null;
    this.emit("box", r);
  }
  reveal(r) {
    const last = r.roll.last && this.trailing(r);
    r.roll = null;
    if (last) {
      r.item = "Kometen";
      r.awards++;
    } else this.award(r);
    const prize = arsenal[r.item];
    this.tell(r.item === "Kometen" ? "Kometen! Tryck för att köra ikapp" :
      r.item + " · " + (prize.throw ? "Tryck på Kasta!" : prize.action), r.item, 1.85);
    this.emit("reward", r);
  }
  award(r) {
    const solo = this.racers.length === 1;
    if (!r.deck.length) {
      if (solo) r.deck = ["Turbo", "Superhopp", "Magnet"];
      else if (!r.id) {
        // A shuffled set guarantees all four throws before a repeat.
        r.deck = powers.filter((p) => arsenal[p].throw);
        for (let i = r.deck.length - 1; i > 0; i--) {
          let j = Math.floor(Math.random() * (i + 1));
          [r.deck[i], r.deck[j]] = [r.deck[j], r.deck[i]];
        }
        if (r.deck[0] === r.lastThrow) r.deck.push(r.deck.shift());
        const extras = ["Turbo", "Sköld", "Superhopp", "Magnet"];
        // Oil drops are simulated locally. Do not offer them in a network race.
        if (!this.racers.some(o => o.remote)) extras.push("Olja");
        const pick = () => extras.splice(Math.floor(Math.random() * extras.length), 1)[0];
        r.deck.splice(1 + Math.floor(Math.random() * 2), 0, pick());
        r.deck.splice(4 + Math.floor(Math.random() * 2), 0, pick());
      } else {
        const canAttack =
          this.t >= r.attackAt &&
          Math.random() < [0.14, 0.24, 0.34][this.settings.level];
        if (canAttack) {
          const throws = powers.filter((p) => arsenal[p].throw);
          r.deck = [throws[Math.floor(Math.random() * throws.length)]];
          r.attackAt = this.t + 6;
        } else
          r.deck = [
            ["Turbo", "Sköld", "Superhopp", "Olja", "Magnet"][
              Math.floor(Math.random() * 5)
            ],
          ];
      }
    }
    r.item = r.deck.shift();
    r.awards++;
    if (arsenal[r.item].throw) r.lastThrow = r.item;
    r.action = this.t + 1.2 + Math.random() * 1.7;
  }
  updateShots(dt) {
    this.impacts = this.impacts.filter((ex) => this.t - ex.at < 0.76);
    this.shots = this.shots.filter((s) => {
      const target = this.racers[s.target];
      if (target.done || target.left) {
        if (!s.from) {
          this.racers[0].boost = 1.6;
          this.tell("Motståndaren gick i mål · Du får turbo!", "Turbo");
        }
        return false;
      }
      s.elapsed += dt;
      const t = clamp(s.elapsed / s.duration, 0, 1),
        k = t * t * (3 - 2 * t);
      const origin = s.start + s.speed * s.elapsed;
      s.d = origin + (target.d + s.targetOffset - origin) * t;
      s.l = s.startL + (target.l - s.startL) * k;
      if (t > 0.5) s.alt = target.alt;
      s.height =
        (1 - t) * (1.65 + s.startHop) +
        t * (0.94 + target.hop) +
        Math.sin(Math.PI * t) * (s.item === "Konfettiraket" ? 1.1 : 2.08);
      if (t < 1) return true;
      this.impact(s, target);
      return false;
    });
  }
  step(dt, input) {
    if (this.finished) return;
    let last = this.t;
    this.t += dt;
    if (this.t < 0) {
      if (Math.ceil(-last) !== Math.ceil(-this.t))
        this.emit("start", this.racers[0]);
      return;
    }
    const { length, start, end } = this.path;
    for (let h of this.hazards)
      h.l =
        h.base +
        ([2, 6, 9, 10].includes(this.track.id)
          ? Math.sin(this.t * 1.3 + h.u * 8) * 2.2
          : 0);
    for (const r of this.racers) {
      if (r.done || r.remote || r.left) continue;
      let prev = r.d,
        u = mod(r.d, length) / length,
        f = this.path.at(r.d),
        ahead = this.path.at(r.d + 9),
        bend = clamp(f.right.dot(ahead.f) * 4, -1, 1),
        stat = karts[r.kart],
        before = r.drift;
      let gas = input.gas,
        brake = input.brake,
        turn = input.turn,
        drift = input.drift;
      if (r.id) {
        const target = Math.sin(this.t * 0.58 + r.id * 2.5) * 2.6 - bend * 1.7;
        let lane = target;
        for (let o of this.racers)
          if (
            o !== r &&
            o.d > r.d &&
            o.d - r.d < 10 &&
            Math.abs(o.l - r.l) < 1.9
          )
            lane += r.l > o.l ? 2.8 : -2.8;
        for (let h of this.hazards) {
          let gap = mod(h.u * length - r.d, length);
          if (gap < 16 && Math.abs(h.l - lane) < 3) lane = h.l > 0 ? -2 : 2;
        }
        if (u > start / length - 0.035 && u < start / length && r.id % 3 === 1)
          lane = 4.7;
        turn = clamp((lane - r.l) * 0.43 + bend * 0.7, -1, 1);
        gas = true;
        brake = false;
        drift = Math.abs(bend) > 0.28 && r.v > 19;
        if (r.item && this.t > r.action) this.fire(r);
      } else if (input.fire) {
        this.fire(r);
        input.fire = false;
      }
      // Resolve after input, so a press made during the spin cannot fire the prize.
      if (r.roll && this.t - r.roll.start >= r.roll.duration) this.reveal(r);
      const auto = r.comet > 0;
      if (auto) {
        turn = clamp(bend * 0.66 - r.l * 0.29, -1, 1);
        drift = brake = false;
        gas = true;
      }
      r.steer += (turn - r.steer) * Math.min(1, dt * (r.ice > 0 ? 2.1 : 7));
      r.drift = !!(
        drift &&
        r.v > 10 &&
        (Math.abs(r.steer) > 0.14 || Math.abs(bend) > 0.22) &&
        r.hop < 0.2
      );
      if (r.drift) r.slide = Math.min(3, r.slide + dt * stat[4]);
      else if (before) {
        if (r.slide > 0.52) {
          r.boost = Math.max(r.boost, 0.3 + r.slide * 0.58);
          this.emit("boost", r);
        }
        r.slide = 0;
      }
      let max =
        stat[1] *
        (r.id
          ? [0.74, 0.89, 0.99][this.settings.level] +
            0.014 * Math.sin(r.id * 1.8)
          : 1) *
        (r.boost > 0 ? 1.35 : 1);
      if (r.slime > 0) max *= r.id ? 0.56 : 0.78;
      if (r.spin > 0) max *= r.id ? 0.45 : 0.76;
      max *= 1 - Math.abs(bend) * (r.drift ? 0.045 : 0.12);
      r.v = clamp(
        r.v +
          dt * (brake ? -27 : gas ? stat[2] * (r.boost > 0 ? 1.65 : 1) : -5),
        0,
        Math.max(max, r.v - 14 * dt),
      );
      let sideways =
        (r.steer * stat[3] * (r.drift ? 1.38 : 1) * (r.ice > 0 ? 0.58 : 1) -
          bend * (r.drift ? 0.36 : 0.64)) *
        r.v *
        0.24;
      if (auto) {
        // Follow the current road (including shortcuts and loops). Ease
        // down to normal speed before handing control back to the driver.
        const fade = clamp(r.comet / 1.1, 0, 1);
        const cruise = 72 - Math.abs(bend) * 5;
        const goal = max + (cruise - max) * fade * fade * (3 - 2 * fade);
        r.v = Math.min(74, r.v + clamp(goal - r.v, -dt * 62, dt * 68));
        r.l += (clamp(-bend * 1.1, -1, 1) - r.l) * Math.min(1, dt * 4.7);
      } else r.l += sideways * dt;
      if (r.ice > 0) r.l += Math.sin(this.t * 7) * dt * 1.8;
      const limit = r.alt ? 2.8 : 7.15;
      if (Math.abs(r.l) > limit) {
        if (Math.abs(r.l) > limit + 0.1 && r.hit <= 0) this.strike(r);
        r.l = clamp(r.l, -limit, limit);
        r.v = Math.max(0, r.v - 3 * dt);
      }
      let distance = r.v * dt;
      if (r.alt) distance *= (end - start) / this.path.branchLength;
      r.d += distance;
      if (
        Math.floor((prev - start) / length) !==
          Math.floor((r.d - start) / length) &&
        !auto && r.l > 2.7
      ) {
        r.alt = true;
        r.l = 0;
      }
      if (
        r.alt &&
        Math.floor((prev - end) / length) !== Math.floor((r.d - end) / length)
      ) {
        r.alt = false;
        r.l = 4;
      }
      if (this.track.id === 7 && u > 0.44 && u < 0.55)
        r.l += Math.sin(this.t * 0.8 + r.id) * dt * 0.53;
      if (
        Math.floor((prev - this.track.jump * length) / length) !==
        Math.floor((r.d - this.track.jump * length) / length)
      ) {
        r.v = Math.max(r.v, 12);
        r.vy = 6 + Math.min(56, r.v) * 0.085;
        this.emit("jump", r);
      }
      let oldHop = r.hop;
      r.vy -= dt * (this.track.id === 10 ? 10 : 22);
      r.hop = Math.max(0, r.hop + r.vy * dt);
      if (!r.hop) {
        r.vy = 0;
        if (oldHop > 0) this.emit("land", r);
      }
      for (let key of [
        "boost",
        "comet",
        "shield",
        "ice",
        "magnet",
        "hit",
        "spin",
        "slime",
        "grace",
      ])
        r[key] = Math.max(0, r[key] - dt);
      const lap = Math.floor(r.d / length);
      if (lap > r.lap) {
        r.laps.push(this.t - r.lapStart);
        r.lapStart = this.t;
        r.lap = lap;
        if (lap >= this.settings.laps && this.settings.mode !== "free") {
          r.done = this.t;
          r.roll = r.item = null;
          r.comet = 0;
          this.results.push(r.id);
          if (!r.id) {
            this.finished = true;
            this.emit("finish", r);
          }
        }
      }
      for (let i = 0; i < 6; i++) {
        let it = this.items[i],
          d = it.u * length,
          token = Math.floor(r.d / length) * 6 + i;
        if (
          !r.alt &&
          !r.done &&
          r.box !== token &&
          Math.abs(mod(r.d, length) - d) < 2.45 &&
          it.lanes.some((l) => Math.abs(r.l - l) < 2.57)
        ) {
          r.box = token;
          this.collect(r, d);
        }
        if (
          r.coin !== token &&
          Math.abs(mod(r.d, length) - d - 9) < (r.magnet ? 9 : 2) &&
          Math.abs(r.l - (r.magnet ? r.l : it.l)) < (r.magnet ? 12 : 2)
        ) {
          r.coins++;
          r.coin = token;
          this.emit("coin", r);
        }
      }
      for (let h of this.hazards)
        if (
          !r.alt &&
          Math.abs(mod(r.d, length) - h.u * length) < 1.3 &&
          Math.abs(r.l - h.l) < 1.6 &&
          r.hop < 1
        )
          this.strike(r);
    }
    for (let i = 0; i < this.racers.length; i++)
      for (let j = 0; j < i; j++) {
        let a = this.racers[i],
          b = this.racers[j];
        if (
          a.left || b.left || a.comet > 0 || b.comet > 0 || a.alt !== b.alt ||
          Math.abs(a.d - b.d) > 2.25 ||
          Math.abs(a.l - b.l) > 1.65 ||
          Math.abs(a.hop - b.hop) > 1.1 ||
          a.done ||
          b.done
        )
          continue;
        let s = a.l >= b.l ? 1 : -1;
        a.l += s * dt * 3;
        b.l -= s * dt * 3;
        let trailing = a.d < b.d ? a : b;
        trailing.v = Math.min(trailing.v, (a === trailing ? b : a).v + 1);
      }
    this.drops = this.drops.filter((o) => {
      o.life -= dt;
      for (let r of this.racers)
        if (
          !r.done &&
          r.alt === o.alt &&
          r.id !== o.from &&
          Math.abs(mod(r.d - o.d + length / 2, length) - length / 2) < 2 &&
          Math.abs(r.l - o.l) < 2 &&
          r.hop < 1
        ) {
          this.strike(r);
          return false;
        }
      return o.life > 0;
    });
    this.updateShots(dt);
  }
}
