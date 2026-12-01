// STAR HARVEST world: all state and simulation. The renderer only reads
// this; nothing here touches the DOM or the canvas.

import { COLORS, FALL, PLAY, SHIP, SPAWN, VIEW } from './config.js';
import { chance, mulberry32, pick, range } from './random.js';

const SHARD_COLORS = [COLORS.gold, COLORS.cyan, COLORS.magenta];
const POWER_KINDS = ['shield', 'magnet', 'slow'];

export function makeWorld(seed) {
  const rng = mulberry32(seed);
  const state = {
    phase: 'title', // title | playing | paused | over
    score: 0,
    best: 0,
    lives: PLAY.startLives,
    wave: 1,
    waveTime: 0,
    waveBreak: 0,
    combo: 0,
    comboTimer: 0,
    comboBest: 0,
    caught: 0,
    missed: 0,
    time: 0,
    shake: 0,
    flash: 0,
    slowTimer: 0,
    shield: false,
    magnetTimer: 0,
    invuln: 0,
    banner: '',
    bannerTimer: 0,
    ship: { x: VIEW.w / 2, vx: 0, tilt: 0, flame: 0 },
    shards: [],
    meteors: [],
    comets: [],
    powers: [],
    parts: [],
    stars: [],
    spawnShard: 0,
    spawnMeteor: 0,
    shardQuota: 0,
    cometTimer: SPAWN.cometEvery,
    powerTimer: SPAWN.powerupEvery,
    overReason: '',
  };

  // Parallax starfield, fixed at world creation so the backdrop is stable.
  for (let layer = 0; layer < 3; layer++) {
    const n = 34 - layer * 9;
    for (let i = 0; i < n; i++) {
      state.stars.push({
        x: rng() * VIEW.w,
        y: rng() * VIEW.h,
        r: 0.6 + layer * 0.55 + rng() * 0.7,
        layer,
        tw: rng() * Math.PI * 2,
        speed: 6 + layer * 14,
      });
    }
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const v = range(rng, speed * 0.3, speed);
      state.parts.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 40,
        life: range(rng, 0.35, 0.8),
        max: 0.8,
        r: range(rng, 1.5, 4),
        color,
      });
    }
  }

  function spawnShard() {
    const kind = pick(rng, SHARD_COLORS);
    state.shards.push({
      x: range(rng, 30, VIEW.w - 30),
      y: -18,
      vy: range(rng, FALL.shardMin, FALL.shardMax) + state.wave * FALL.perWave,
      vx: range(rng, -24, 24),
      r: 11,
      spin: rng() * Math.PI * 2,
      spinV: range(rng, 1.5, 3.5),
      color: kind,
      drift: rng() * Math.PI * 2,
    });
  }

  function spawnMeteor() {
    const r = range(rng, 15, 30);
    const verts = [];
    const n = 8;
    for (let i = 0; i < n; i++) {
      verts.push(range(rng, 0.72, 1.15));
    }
    state.meteors.push({
      x: range(rng, 40, VIEW.w - 40),
      y: -40,
      vy: range(rng, FALL.meteorMin, FALL.meteorMax) + state.wave * FALL.perWave,
      vx: range(rng, -40, 40),
      r,
      rot: rng() * Math.PI * 2,
      rotV: range(rng, -1.6, 1.6),
      verts,
    });
  }

  function spawnComet() {
    state.comets.push({
      x: range(rng, 60, VIEW.w - 60),
      y: -24,
      vy: range(rng, 320, 420),
      vx: range(rng, -60, 60),
      r: 13,
      spin: 0,
    });
  }

  function spawnPower() {
    state.powers.push({
      x: range(rng, 40, VIEW.w - 40),
      y: -20,
      vy: 150,
      r: 13,
      kind: pick(rng, POWER_KINDS),
      bob: rng() * Math.PI * 2,
    });
  }

  function startRun() {
    state.phase = 'playing';
    state.score = 0;
    state.lives = PLAY.startLives;
    state.wave = 1;
    state.waveTime = 0;
    state.waveBreak = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.comboBest = 0;
    state.caught = 0;
    state.missed = 0;
    state.time = 0;
    state.slowTimer = 0;
    state.shield = false;
    state.magnetTimer = 0;
    state.invuln = 0;
    state.shards = [];
    state.meteors = [];
    state.comets = [];
    state.powers = [];
    state.parts = [];
    state.ship.x = VIEW.w / 2;
    state.ship.vx = 0;
    state.shardQuota = 0;
    state.cometTimer = SPAWN.cometEvery;
    state.powerTimer = SPAWN.powerupEvery;
    state.banner = 'WAVE 1';
    state.bannerTimer = 2.2;
  }

  function addScore(base, x, y) {
    const mult = 1 + Math.floor(state.combo / PLAY.comboStep);
    const pts = base * Math.min(mult, PLAY.maxCombo);
    state.score += pts;
    state.combo += 1;
    state.comboTimer = PLAY.comboWindow;
    if (state.combo > state.comboBest) state.comboBest = state.combo;
    return pts;
  }

  function loseLife(x, y, events) {
    if (state.invuln > 0) return;
    if (state.shield) {
      state.shield = false;
      state.invuln = 1.2;
      state.flash = 0.25;
      burst(x, y, COLORS.cyan, 22, 260);
      events.push('shield');
      return;
    }
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.invuln = PLAY.invulnTime;
    state.shake = 14;
    state.flash = 0.4;
    burst(x, y, COLORS.red, 30, 320);
    events.push('hit');
    if (state.lives <= 0) {
      state.phase = 'over';
      state.overReason = 'The harvester broke apart.';
      if (state.score > state.best) state.best = state.score;
      events.push('over');
    }
  }

  function update(dt, input, audio) {
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    if (state.bannerTimer > 0) state.bannerTimer -= dt;

    // Starfield drift, always alive so the title screen feels in motion.
    for (const s of state.stars) {
      s.y += s.speed * dt;
      s.tw += dt * 2;
      if (s.y > VIEW.h + 4) {
        s.y = -4;
        s.x = rng() * VIEW.w;
      }
    }
    for (const p of state.parts) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
    }
    state.parts = state.parts.filter((p) => p.life > 0);

    if (state.phase === 'title') {
      // A few decorative shards drift down behind the title.
      if (chance(rng, dt * 1.4) && state.shards.length < 9) spawnShard();
      for (const s of state.shards) {
        s.y += s.vy * dt * 0.6;
        s.spin += s.spinV * dt;
        if (s.y > VIEW.h + 20) { s.y = -20; s.x = range(rng, 30, VIEW.w - 30); }
      }
      return [];
    }
    if (state.phase !== 'playing') return [];

    const events = [];
    const slow = state.slowTimer > 0 ? 0.55 : 1;
    if (state.slowTimer > 0) state.slowTimer -= dt;
    if (state.magnetTimer > 0) state.magnetTimer -= dt;
    if (state.invuln > 0) state.invuln -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // --- ship steering ---
    const ship = state.ship;
    const target = input.pointerTarget();
    let ax = 0;
    if (target !== null) {
      const dx = target - ship.x;
      ship.vx += Math.max(-SHIP.accel * dt, Math.min(SHIP.accel * dt, dx * 10 * dt));
      if (Math.abs(dx) < 4) ship.vx *= 0.8;
    } else {
      if (input.left()) ax -= 1;
      if (input.right()) ax += 1;
      ship.vx += ax * SHIP.accel * dt;
    }
    ship.vx -= ship.vx * SHIP.friction * dt;
    ship.vx = Math.max(-SHIP.speed, Math.min(SHIP.speed, ship.vx));
    ship.x += ship.vx * dt;
    ship.x = Math.max(34, Math.min(VIEW.w - 34, ship.x));
    ship.tilt += ((ship.vx / SHIP.speed) * 0.35 - ship.tilt) * Math.min(1, dt * 10);
    ship.flame = 0.6 + Math.abs(ship.vx) / SHIP.speed + Math.sin(state.time * 31) * 0.15;

    // --- waves ---
    state.waveTime += dt;
    if (state.waveBreak > 0) {
      state.waveBreak -= dt;
      if (state.waveBreak <= 0) {
        state.wave += 1;
        state.waveTime = 0;
        state.banner = `WAVE ${state.wave}`;
        state.bannerTimer = 2.2;
        events.push('wave');
      }
    } else if (state.waveTime >= PLAY.waveLength) {
      state.waveBreak = PLAY.waveBreak;
      state.banner = state.wave >= 3 ? 'WAVE CLEAR — BONUS +150' : 'WAVE CLEAR';
      if (state.wave >= 3) state.score += 150;
      state.bannerTimer = 2.2;
    }

    // --- spawning ---
    const shardRate = SPAWN.shardBase + state.wave * SPAWN.shardPerWave;
    const meteorRate = SPAWN.meteorBase + state.wave * SPAWN.meteorPerWave;
    state.spawnShard += shardRate * dt;
    state.spawnMeteor += meteorRate * dt;
    while (state.spawnShard >= 1) { state.spawnShard -= 1; spawnShard(); }
    while (state.spawnMeteor >= 1) { state.spawnMeteor -= 1; spawnMeteor(); }
    state.cometTimer -= dt;
    if (state.cometTimer <= 0) {
      state.cometTimer = SPAWN.cometEvery + range(rng, -3, 4);
      spawnComet();
    }
    state.powerTimer -= dt;
    if (state.powerTimer <= 0) {
      state.powerTimer = SPAWN.powerupEvery + range(rng, -2, 3);
      spawnPower();
    }

    const catchY = SHIP.y - 6;
    const catchR = 44;

    // --- shards ---
    for (const s of state.shards) {
      s.y += s.vy * dt * slow;
      s.x += Math.sin(state.time * 2 + s.drift) * 14 * dt;
      s.spin += s.spinV * dt;
      if (state.magnetTimer > 0) {
        const dx = ship.x - s.x;
        if (Math.abs(dx) < 170 && s.y < catchY && s.y > catchY - 260) {
          s.x += dx * 4 * dt;
        }
      }
      const dx = s.x - ship.x;
      const dy = s.y - catchY;
      if (dx * dx + dy * dy < catchR * catchR) {
        s.dead = true;
        state.caught += 1;
        const pts = addScore(PLAY.shardScore, s.x, s.y);
        burst(s.x, s.y, s.color, 10, 170);
        events.push(`collect:${pts}`);
      } else if (s.y > VIEW.h + 20) {
        s.dead = true;
        state.missed += 1;
        state.combo = 0;
        state.comboTimer = 0;
      }
    }
    state.shards = state.shards.filter((s) => !s.dead);

    // --- meteors ---
    for (const m of state.meteors) {
      m.y += m.vy * dt * slow;
      m.x += m.vx * dt;
      m.rot += m.rotV * dt;
      if (m.x < 20 || m.x > VIEW.w - 20) m.vx *= -1;
      const dx = m.x - ship.x;
      const dy = m.y - catchY;
      const rr = m.r + 22;
      if (dx * dx + dy * dy < rr * rr) {
        m.dead = true;
        loseLife(m.x, m.y, events);
      } else if (m.y > VIEW.h + 50) {
        m.dead = true;
      }
    }
    state.meteors = state.meteors.filter((m) => !m.dead);

    // --- comets ---
    for (const c of state.comets) {
      c.y += c.vy * dt * slow;
      c.x += c.vx * dt;
      c.spin += dt * 6;
      const dx = c.x - ship.x;
      const dy = c.y - catchY;
      if (dx * dx + dy * dy < 52 * 52) {
        c.dead = true;
        const pts = addScore(PLAY.cometScore, c.x, c.y);
        burst(c.x, c.y, COLORS.magenta, 18, 260);
        events.push(`comet:${pts}`);
      } else if (c.y > VIEW.h + 30) {
        c.dead = true;
      }
    }
    state.comets = state.comets.filter((c) => !c.dead);

    // --- power-ups ---
    for (const p of state.powers) {
      p.y += p.vy * dt * slow;
      p.bob += dt * 4;
      const dx = p.x - ship.x;
      const dy = p.y - catchY;
      if (dx * dx + dy * dy < 50 * 50) {
        p.dead = true;
        if (p.kind === 'shield') state.shield = true;
        if (p.kind === 'magnet') state.magnetTimer = 8;
        if (p.kind === 'slow') state.slowTimer = 7;
        burst(p.x, p.y, COLORS.green, 14, 200);
        events.push(`power:${p.kind}`);
      } else if (p.y > VIEW.h + 30) {
        p.dead = true;
      }
    }
    state.powers = state.powers.filter((p) => !p.dead);

    return events;
  }

  // Deterministic autopilot used only by screenshot mode: steer toward the
  // nearest falling shard so a mid-game frame looks alive and busy.
  function autopilot(dt, steps) {
    const fake = {
      left: () => false,
      right: () => false,
      pointerTarget: () => {
        let best = null;
        let bestY = -Infinity;
        for (const s of state.shards) {
          if (s.y > bestY && s.y < SHIP.y) { bestY = s.y; best = s; }
        }
        return best ? best.x : null;
      },
    };
    for (let i = 0; i < steps; i++) update(dt, fake, null);
  }

  return {
    state,
    startRun,
    update,
    autopilot,
    setBest(v) { state.best = v; },
  };
}
