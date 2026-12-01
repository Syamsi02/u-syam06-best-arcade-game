// STAR HARVEST renderer: every pixel the game draws, in one place. The
// HUD is drawn on the same canvas: score across the top, lives as hearts
// in the top-left corner, the wave number top-right, and a game-over panel
// that shows the final score.

import { COLORS, HUD, SHIP, VIEW } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glow(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function heart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-5, -2, -3, -6, 0, -3);
  ctx.bezierCurveTo(3, -6, 5, -2, 0, 3);
  ctx.closePath();
  ctx.fillStyle = filled ? COLORS.red : 'rgba(255,255,255,0.14)';
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx, st, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, COLORS.bg1);
  g.addColorStop(0.55, COLORS.bg0);
  g.addColorStop(1, '#0a0618');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Two soft nebulae, fixed in place.
  const neb = (x, y, r, color) => {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  neb(180, 150, 260, 'rgba(64, 40, 160, 0.20)');
  neb(820, 420, 300, 'rgba(16, 90, 110, 0.18)');
  neb(700, 90, 180, 'rgba(160, 40, 90, 0.12)');

  for (const s of st.stars) {
    const a = 0.35 + 0.45 * Math.abs(Math.sin(s.tw)) + s.layer * 0.12;
    ctx.globalAlpha = Math.min(1, a);
    ctx.fillStyle = s.layer === 2 ? '#cfe8ff' : '#9fb4e8';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShard(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.spin);
  glow(ctx, s.color, 14);
  ctx.fillStyle = s.color;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(8, 0);
  ctx.lineTo(0, 11);
  ctx.lineTo(-8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(3.5, 0);
  ctx.lineTo(0, 5);
  ctx.lineTo(-3.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMeteor(ctx, m) {
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.rot);
  glow(ctx, 'rgba(255,120,60,0.55)', 10);
  ctx.fillStyle = COLORS.rock;
  ctx.beginPath();
  for (let i = 0; i < m.verts.length; i++) {
    const a = (i / m.verts.length) * Math.PI * 2;
    const r = m.r * m.verts[i];
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.rockDark;
  ctx.beginPath();
  ctx.arc(-m.r * 0.25, -m.r * 0.15, m.r * 0.28, 0, Math.PI * 2);
  ctx.arc(m.r * 0.3, m.r * 0.3, m.r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,150,80,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, m.r * 0.92, -0.6, 1.1);
  ctx.stroke();
  ctx.restore();
}

function drawComet(ctx, c, t) {
  ctx.save();
  ctx.translate(c.x, c.y);
  const tail = ctx.createLinearGradient(0, 30, 0, -30);
  tail.addColorStop(0, 'rgba(255,93,162,0)');
  tail.addColorStop(1, 'rgba(255,93,162,0.8)');
  ctx.strokeStyle = tail;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-c.vx * 0.12, -34);
  ctx.stroke();
  glow(ctx, COLORS.magenta, 18);
  ctx.fillStyle = '#ffd7ea';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.magenta;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPower(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y + Math.sin(p.bob) * 3);
  glow(ctx, COLORS.green, 14);
  ctx.fillStyle = '#0d2b16';
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = COLORS.green;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.green;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = p.kind === 'shield' ? 'S' : p.kind === 'magnet' ? 'M' : 'T';
  ctx.fillText(label, 0, 1);
  ctx.restore();
}

function drawShip(ctx, st) {
  const ship = st.ship;
  const blink = st.invuln > 0 && Math.floor(st.time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(ship.x, SHIP.y);
  if (st.shake > 0) ctx.translate((Math.random() - 0.5) * st.shake, (Math.random() - 0.5) * st.shake);
  ctx.rotate(ship.tilt);
  if (blink) ctx.globalAlpha = 0.35;

  // Engine flame.
  const flameLen = 16 + ship.flame * 14;
  const fg = ctx.createLinearGradient(0, SHIP.h / 2, 0, SHIP.h / 2 + flameLen);
  fg.addColorStop(0, 'rgba(255,209,102,0.95)');
  fg.addColorStop(0.5, 'rgba(255,93,93,0.7)');
  fg.addColorStop(1, 'rgba(255,93,93,0)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-7, SHIP.h / 2 - 2);
  ctx.lineTo(0, SHIP.h / 2 + flameLen);
  ctx.lineTo(7, SHIP.h / 2 - 2);
  ctx.closePath();
  ctx.fill();

  // Hull.
  glow(ctx, COLORS.cyan, 16);
  const hg = ctx.createLinearGradient(0, -SHIP.h / 2, 0, SHIP.h / 2);
  hg.addColorStop(0, '#bdf6ff');
  hg.addColorStop(0.45, COLORS.cyan);
  hg.addColorStop(1, '#0e7fa8');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.moveTo(0, -SHIP.h / 2 - 8);
  ctx.lineTo(26, SHIP.h / 2);
  ctx.lineTo(12, SHIP.h / 2 - 6);
  ctx.lineTo(0, SHIP.h / 2 + 2);
  ctx.lineTo(-12, SHIP.h / 2 - 6);
  ctx.lineTo(-26, SHIP.h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Cockpit.
  ctx.fillStyle = '#062a3d';
  ctx.beginPath();
  ctx.ellipse(0, -6, 6, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-1.5, -9, 2, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Shield ring.
  if (st.shield) {
    ctx.save();
    ctx.translate(ship.x, SHIP.y);
    ctx.strokeStyle = 'rgba(55,230,255,0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 44 + Math.sin(st.time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawHud(ctx, st) {
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(4, 6, 18, 0.72)';
  ctx.fillRect(0, 0, VIEW.w, HUD.h);
  ctx.fillStyle = 'rgba(55,230,255,0.25)';
  ctx.fillRect(0, HUD.h - 1, VIEW.w, 1);

  // Lives, top-left corner.
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(244,247,255,0.65)';
  ctx.fillText('LIVES', 18, 20);
  for (let i = 0; i < 5; i++) {
    heart(ctx, 76 + i * 26, 20, 2.1, i < st.lives);
  }
  if (st.shield) {
    ctx.fillStyle = COLORS.cyan;
    ctx.fillText('SHIELD', 18, 42);
  }
  if (st.magnetTimer > 0) {
    ctx.fillStyle = COLORS.magenta;
    ctx.fillText(`MAGNET ${Math.ceil(st.magnetTimer)}s`, 92, 42);
  }
  if (st.slowTimer > 0) {
    ctx.fillStyle = COLORS.green;
    ctx.fillText(`SLOW ${Math.ceil(st.slowTimer)}s`, 196, 42);
  }

  // Score, top center.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.white;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(String(st.score).padStart(6, '0'), VIEW.w / 2, 24);
  ctx.font = 'bold 11px sans-serif';
  ctx.fillStyle = 'rgba(244,247,255,0.6)';
  ctx.fillText('SCORE', VIEW.w / 2, 46);
  if (st.combo >= PLAY_COMBO_SHOW) {
    const mult = 1 + Math.floor(st.combo / 5);
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`COMBO x${mult}  (${st.combo})`, VIEW.w / 2, 68);
  }

  // Wave, top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.white;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`WAVE ${st.wave}`, VIEW.w - 18, 22);
  ctx.font = 'bold 11px sans-serif';
  ctx.fillStyle = 'rgba(244,247,255,0.6)';
  ctx.fillText(`BEST ${Math.max(st.best, st.score)}`, VIEW.w - 18, 44);
  ctx.restore();
}

const PLAY_COMBO_SHOW = 3;

function drawBanner(ctx, st) {
  if (st.bannerTimer <= 0 || !st.banner) return;
  const a = Math.min(1, st.bannerTimer);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 44px sans-serif';
  glow(ctx, COLORS.cyan, 22);
  ctx.fillStyle = COLORS.white;
  ctx.fillText(st.banner, VIEW.w / 2, 190);
  ctx.shadowBlur = 0;
  ctx.restore();
}

function drawTitle(ctx, st) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 18, 0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  glow(ctx, COLORS.cyan, 30);
  ctx.fillStyle = COLORS.white;
  ctx.font = 'bold 74px sans-serif';
  ctx.fillText('STAR', VIEW.w / 2, 168);
  ctx.fillStyle = COLORS.gold;
  ctx.fillText('HARVEST', VIEW.w / 2, 240);
  ctx.shadowBlur = 0;
  ctx.font = '20px sans-serif';
  ctx.fillStyle = 'rgba(244,247,255,0.9)';
  ctx.fillText('Catch the falling star shards. Dodge the meteors.', VIEW.w / 2, 316);
  ctx.fillText('Chain catches to raise your combo multiplier.', VIEW.w / 2, 346);

  ctx.font = 'bold 17px sans-serif';
  ctx.fillStyle = COLORS.cyan;
  const pulse = 0.65 + 0.35 * Math.sin(st.time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS ENTER OR CLICK TO PLAY', VIEW.w / 2, 420);
  ctx.globalAlpha = 1;

  ctx.font = '15px sans-serif';
  ctx.fillStyle = 'rgba(244,247,255,0.75)';
  ctx.fillText('← → or A / D to steer  •  mouse works too  •  P pause  •  M mute', VIEW.w / 2, 470);
  ctx.fillText('Shards +10  •  Comets +50  •  S shield  •  M magnet  •  T slow time', VIEW.w / 2, 498);
  ctx.restore();
}

function drawOver(ctx, st) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 18, 0.66)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  glow(ctx, COLORS.red, 24);
  ctx.fillStyle = COLORS.white;
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText('GAME OVER', VIEW.w / 2, 168);
  ctx.shadowBlur = 0;
  ctx.font = '20px sans-serif';
  ctx.fillStyle = 'rgba(244,247,255,0.9)';
  ctx.fillText(st.overReason, VIEW.w / 2, 222);

  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = 'rgba(244,247,255,0.65)';
  ctx.fillText('FINAL SCORE', VIEW.w / 2, 282);
  ctx.font = 'bold 56px sans-serif';
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(String(st.score), VIEW.w / 2, 330);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = COLORS.white;
  ctx.fillText(`Best ${Math.max(st.best, st.score)}   •   Caught ${st.caught} shards   •   Best combo ${st.comboBest}   •   Reached wave ${st.wave}`, VIEW.w / 2, 392);

  const pulse = 0.65 + 0.35 * Math.sin(st.time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = COLORS.cyan;
  ctx.fillText('PRESS ENTER TO PLAY AGAIN', VIEW.w / 2, 462);
  ctx.restore();
}

function drawPaused(ctx, st) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 18, 0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.white;
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText('PAUSED', VIEW.w / 2, VIEW.h / 2 - 10);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = 'rgba(244,247,255,0.85)';
  ctx.fillText('Press P to resume', VIEW.w / 2, VIEW.h / 2 + 34);
  ctx.restore();
}

export function draw(ctx, st, t) {
  ctx.save();
  if (st.shake > 0) {
    ctx.translate((Math.random() - 0.5) * st.shake, (Math.random() - 0.5) * st.shake);
  }
  drawBackground(ctx, st, t);
  for (const p of st.parts) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const s of st.shards) drawShard(ctx, s);
  for (const c of st.comets) drawComet(ctx, c, t);
  for (const p of st.powers) drawPower(ctx, p);
  for (const m of st.meteors) drawMeteor(ctx, m);
  if (st.phase !== 'title') drawShip(ctx, st);
  drawHud(ctx, st);
  drawBanner(ctx, st);
  if (st.phase === 'title') drawTitle(ctx, st);
  if (st.phase === 'over') drawOver(ctx, st);
  if (st.phase === 'paused') drawPaused(ctx, st);
  if (st.flash > 0) {
    ctx.fillStyle = `rgba(255, 80, 80, ${st.flash * 0.45})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  ctx.restore();
}
