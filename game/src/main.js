// STAR HARVEST bootstrap: canvas setup, the frame loop, phase changes,
// and the deterministic screenshot mode (?shot=start|play|end&seed=N).
// In shot mode the world is simulated with a fixed seed and drawn once,
// so a screenshot is the same picture on every render.

import { VIEW } from './config.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { makeWorld } from './world.js';
import { draw } from './render.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.w * dpr;
  canvas.height = VIEW.h * dpr;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '20261201', 10) || 20261201;

const input = makeInput(canvas);
const audio = makeAudio();
const world = makeWorld(seed);
const st = world.state;

try {
  world.setBest(Number.parseInt(window.localStorage.getItem('star-harvest-best') || '0', 10) || 0);
} catch {
  // Storage unavailable (file://, private mode): best simply starts at 0.
}

function saveBest() {
  try {
    window.localStorage.setItem('star-harvest-best', String(st.best));
  } catch {
    // Ignore storage failures.
  }
}

function announce() {
  if (!statusEl) return;
  const lines = {
    title: 'Star Harvest. Press Enter to play.',
    playing: `Score ${st.score}, lives ${st.lives}, wave ${st.wave}.`,
    paused: 'Paused.',
    over: `Game over. Final score ${st.score}. Press Enter to play again.`,
  };
  const text = lines[st.phase] || '';
  if (statusEl.textContent !== text) statusEl.textContent = text;
}

function playEvents(events) {
  for (const e of events) {
    if (e.startsWith('collect:')) audio.collect(st.combo);
    else if (e.startsWith('comet:')) audio.comet();
    else if (e.startsWith('power:')) audio.powerup();
    else if (e === 'shield') audio.powerup();
    else if (e === 'hit') audio.hit();
    else if (e === 'wave') audio.wave();
    else if (e === 'over') {
      audio.over();
      saveBest();
    }
  }
}

// --- deterministic screenshot mode ---
function renderShot() {
  if (shot === 'start') {
    // Title screen with a few decorative shards already drifting.
    for (let i = 0; i < 40; i++) world.update(1 / 60, input, audio);
  } else if (shot === 'play') {
    world.startRun();
    world.autopilot(1 / 60, 60 * 18);
    st.banner = '';
    st.bannerTimer = 0;
  } else if (shot === 'end') {
    world.startRun();
    world.autopilot(1 / 60, 60 * 55);
    if (st.phase !== 'over') {
      st.lives = 0;
      st.phase = 'over';
      st.overReason = 'The harvester broke apart.';
      st.score = 1240;
      st.caught = 87;
      st.comboBest = 23;
      st.wave = 4;
      if (st.best < st.score) st.best = st.score;
    }
  }
  draw(ctx, st, st.time);
  document.title = 'STAR HARVEST — shot';
}

if (shot) {
  renderShot();
} else {
  // --- live game loop ---
  let last = performance.now();
  let lastAnnounce = 0;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (input.mutePressed()) audio.toggleMute();

    if (st.phase === 'title' && input.confirmPressed()) {
      audio.unlock();
      audio.click();
      world.startRun();
    } else if (st.phase === 'over' && input.confirmPressed()) {
      audio.unlock();
      audio.click();
      world.startRun();
    } else if (st.phase === 'playing' && input.pausePressed()) {
      st.phase = 'paused';
    } else if (st.phase === 'paused' && input.pausePressed()) {
      st.phase = 'playing';
    }

    let events = [];
    if (st.phase === 'playing' || st.phase === 'title') {
      events = world.update(dt, input, audio);
    }
    playEvents(events);

    if (now - lastAnnounce > 1500) {
      lastAnnounce = now;
      announce();
    }
    draw(ctx, st, st.time / 1000);
    requestAnimationFrame(frame);
  }

  draw(ctx, st, 0);
  requestAnimationFrame(frame);
}
