// Nova Harvest — every pixel the player sees. Canvas 2D with glow, bold shapes
// and a HUD that reads at a glance: score on top, hearts in a corner, wave
// beside them, and a game-over screen that shows the final score big.
import { PALETTE, SKIFF, VIEW } from './config.js';
import { KIND } from './entities.js';
import { STATE } from './game.js';

const FONT = '"Trebuchet MS", Verdana, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.nebula = this.makeNebula();
  }

  // Three soft nebula blobs, pre-rendered once so the frame stays cheap.
  makeNebula() {
    const c = document.createElement('canvas');
    c.width = VIEW.width;
    c.height = VIEW.height;
    const g = c.getContext('2d');
    const blob = (x, y, r, color, alpha) => {
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = alpha;
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    };
    blob(200, 150, 420, PALETTE.nebulaB, 0.5);
    blob(1080, 120, 380, PALETTE.nebulaA, 0.32);
    blob(700, 620, 520, PALETTE.nebulaC, 0.22);
    g.globalAlpha = 1;
    return c;
  }

  draw(game) {
    const ctx = this.ctx;
    ctx.save();
    const s = game.shake.offset();
    ctx.translate(s.x, s.y);

    // Sky: vertical gradient, nebula, parallax starfield.
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, PALETTE.bgTop);
    sky.addColorStop(1, PALETTE.bgBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.height + 40);
    ctx.drawImage(this.nebula, -20, -20);
    for (const st of game.stars) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(game.time * 1.4 + st.tw));
      ctx.globalAlpha = tw * st.z;
      ctx.fillStyle = '#ffffff';
      const r = st.z * 1.8;
      ctx.fillRect(st.x - r / 2, (st.y + game.time * 6 * st.z) % VIEW.height, r, r);
    }
    ctx.globalAlpha = 1;

    this.drawFallers(game);
    this.drawSkiff(game);
    game.particles.draw(ctx);
    this.drawHud(game);
    if (game.state === STATE.TITLE) this.drawTitle(game);
    if (game.state === STATE.PAUSED) this.drawPaused();
    if (game.state === STATE.OVER) this.drawGameOver(game);
    if (game.banner && game.state !== STATE.OVER) this.drawBanner(game.banner);
    if (game.flash > 0) {
      ctx.fillStyle = `rgba(255, 30, 20, ${game.flash * 0.28})`;
      ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.height + 40);
    }
    // One-life warning: the edges of the screen pulse red.
    if (game.state === STATE.PLAYING && game.lives === 1) {
      const pulse = 0.1 + 0.08 * Math.sin(game.time * 5);
      const edge = ctx.createRadialGradient(
        VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42,
        VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.75,
      );
      edge.addColorStop(0, 'rgba(255,0,0,0)');
      edge.addColorStop(1, `rgba(255,0,0,${pulse})`);
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    ctx.restore();
  }

  drawFallers(game) {
    const ctx = this.ctx;
    for (const f of game.fallers) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.shadowBlur = 18;
      ctx.shadowColor = f.color;
      if (f.kind === KIND.SEED) this.starShape(ctx, f.r, f.color, PALETTE.gold);
      else if (f.kind === KIND.CYAN) this.diamondShape(ctx, f.r, f.color);
      else if (f.kind === KIND.NOVA) this.novaShape(ctx, f.r, game.time, f.seed);
      else if (f.kind === KIND.SHARD) this.shardShape(ctx, f.r);
      else this.powerShape(ctx, f);
      ctx.restore();
    }
  }

  starShape(ctx, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.45;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff8e0';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  diamondShape(ctx, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.25);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r * 1.25);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#eafcff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  novaShape(ctx, r, time, seed) {
    const pulse = 1 + 0.18 * Math.sin(time * 6 + seed * 9);
    ctx.fillStyle = PALETTE.magenta;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const rr = (i % 2 === 0 ? r : r * 0.5) * pulse;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3 * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  shardShape(ctx, r) {
    ctx.fillStyle = PALETTE.shard;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.3);
    ctx.lineTo(r * 0.85, -r * 0.2);
    ctx.lineTo(r * 0.5, r);
    ctx.lineTo(-r * 0.6, r * 0.8);
    ctx.lineTo(-r * 0.9, -r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.shardCore;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.6);
    ctx.lineTo(r * 0.4, 0);
    ctx.lineTo(0, r * 0.55);
    ctx.lineTo(-r * 0.4, 0);
    ctx.closePath();
    ctx.fill();
  }

  powerShape(ctx, f) {
    const colors = { magnet: PALETTE.lime, shield: PALETTE.cyan, slow: PALETTE.magenta };
    const color = colors[f.kind] || PALETTE.lime;
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, f.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = `800 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = f.kind === 'magnet' ? 'M' : f.kind === 'shield' ? 'S' : 'T';
    ctx.fillText(label, 0, 1);
  }

  drawSkiff(game) {
    const ctx = this.ctx;
    const skiff = game.skiff;
    if (game.state === STATE.OVER) return;
    // Engine trail: fading dots behind the skiff.
    for (const t of skiff.trail) {
      const a = Math.max(0, 0.5 - t.age * 1.6);
      if (a <= 0) continue;
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.cyan;
      ctx.beginPath();
      ctx.arc(t.x, SKIFF.y + 26, 5 * a + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(skiff.x, SKIFF.y);
    ctx.rotate(skiff.tilt);
    if (skiff.invuln > 0 && Math.floor(game.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
    ctx.shadowBlur = 22;
    ctx.shadowColor = PALETTE.cyan;
    // Tail fins, so the hull reads as a ship, not an eye.
    ctx.fillStyle = '#7dd7ff';
    ctx.beginPath();
    ctx.moveTo(-52, 2);
    ctx.lineTo(-72, -14);
    ctx.lineTo(-58, 10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(52, 2);
    ctx.lineTo(72, -14);
    ctx.lineTo(58, 10);
    ctx.closePath();
    ctx.fill();
    // Hull: a swept little harvest skiff with a gold catch-deck.
    ctx.fillStyle = PALETTE.skiff;
    ctx.beginPath();
    ctx.moveTo(-58, 6);
    ctx.quadraticCurveTo(-40, -16, 0, -18);
    ctx.quadraticCurveTo(40, -16, 58, 6);
    ctx.quadraticCurveTo(30, 16, 0, 16);
    ctx.quadraticCurveTo(-30, 16, -58, 6);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    // Gold rim along the catch deck.
    ctx.strokeStyle = PALETTE.skiffTrim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-46, -4);
    ctx.quadraticCurveTo(0, -14, 46, -4);
    ctx.stroke();
    // Cockpit dome: bright glass, not a dark pupil.
    ctx.fillStyle = '#8fdcff';
    ctx.beginPath();
    ctx.arc(0, -6, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-3, -9, 4, 0, Math.PI * 2);
    ctx.fill();
    // Engine glow at the stern.
    ctx.fillStyle = 'rgba(77, 227, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(0, 15, 10 + 3 * Math.sin(game.time * 20), 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Shield bubble.
    if (skiff.shield) {
      ctx.globalAlpha = 0.5 + 0.2 * Math.sin(game.time * 5);
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -2, 72, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawHud(game) {
    const ctx = this.ctx;
    ctx.save();
    // Top bar: translucent so the sky shows through.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, 0, 0, VIEW.width, 74, 0);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, 74, VIEW.width, 2);

    // Lives, top-left: hearts.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) {
      const x = 44 + i * 44;
      this.heart(ctx, x, 38, 15, i < game.lives ? '#ff5d7a' : 'rgba(255,255,255,0.18)');
    }
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('LIVES', 30, 62);

    // Score, top-centre, big and gold.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('S C O R E', VIEW.width / 2, 18);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 40px ${FONT}`;
    ctx.shadowBlur = 14;
    ctx.shadowColor = 'rgba(255, 209, 102, 0.7)';
    ctx.fillText(String(game.score).padStart(6, '0'), VIEW.width / 2, 48);
    ctx.shadowBlur = 0;

    // Combo meter under the score.
    if (game.multiplier() > 1) {
      const mult = game.multiplier();
      ctx.fillStyle = mult >= 4 ? PALETTE.magenta : PALETTE.cyan;
      ctx.font = `800 16px ${FONT}`;
      ctx.fillText(`COMBO x${mult}`, VIEW.width / 2, 68);
    }

    // Wave, top-right, with the catches left to clear it.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText(`WAVE ${game.wave}`, VIEW.width - 30, 34);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText(`BEST ${game.best}`, VIEW.width - 30, 58);

    // Active power-up timers, bottom-left.
    let py = VIEW.height - 26;
    ctx.textAlign = 'left';
    ctx.font = `800 15px ${FONT}`;
    if (game.magnet > 0) {
      ctx.fillStyle = PALETTE.lime;
      ctx.fillText(`MAGNET ${Math.ceil(game.magnet)}s`, 24, py);
      py -= 22;
    }
    if (game.slowmo > 0) {
      ctx.fillStyle = PALETTE.magenta;
      ctx.fillText(`SLOW-MO ${Math.ceil(game.slowmo)}s`, 24, py);
      py -= 22;
    }
    if (game.skiff.shield) {
      ctx.fillStyle = PALETTE.cyan;
      ctx.fillText('SHIELD READY', 24, py);
    }
    ctx.restore();
  }

  heart(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s / 10, s / 10);
    ctx.fillStyle = color;
    ctx.shadowBlur = 10;
    ctx.shadowColor = color;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-11, -2, -6, -10, 0, -4);
    ctx.bezierCurveTo(6, -10, 11, -2, 0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawBanner(banner) {
    const ctx = this.ctx;
    const t = banner.age;
    const scale = t < 0.18 ? 0.6 + (t / 0.18) * 0.4 : 1;
    const alpha = t > 1.1 ? Math.max(0, 1 - (t - 1.1) / 0.5) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(VIEW.width / 2, 250);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 64px ${FONT}`;
    ctx.shadowBlur = 26;
    ctx.shadowColor = 'rgba(255, 209, 102, 0.8)';
    ctx.fillText(banner.text, 0, 0);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(banner.sub, 0, 40);
    ctx.restore();
  }

  drawTitle(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5, 3, 15, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 92px ${FONT}`;
    ctx.shadowBlur = 34;
    ctx.shadowColor = 'rgba(255, 209, 102, 0.75)';
    ctx.fillText('NOVA HARVEST', VIEW.width / 2, 218);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText('Catch the star-seeds. Dodge the void.', VIEW.width / 2, 268);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `400 19px ${FONT}`;
    ctx.fillText('Move with mouse or arrow keys  •  Catch gold and cyan seeds', VIEW.width / 2, 330);
    ctx.fillText('Golden novas are worth 100  •  Near-miss a shard for +5  •  3 lives', VIEW.width / 2, 360);
    const pulse = 0.65 + 0.35 * Math.sin(game.time * 3.2);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText('CLICK OR PRESS ENTER TO PLAY', VIEW.width / 2, 440);
    ctx.globalAlpha = 1;
    if (game.best > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `700 20px ${FONT}`;
      ctx.fillText(`BEST SCORE  ${game.best}`, VIEW.width / 2, 500);
    }
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `400 15px ${FONT}`;
    ctx.fillText('P pause  •  M mute  •  R restart', VIEW.width / 2, VIEW.height - 30);
  }

  drawPaused() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5, 3, 15, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 54px ${FONT}`;
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `400 20px ${FONT}`;
    ctx.fillText('Press P to keep harvesting', VIEW.width / 2, VIEW.height / 2 + 34);
  }

  drawGameOver(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5, 3, 15, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.shard;
    ctx.font = `800 76px ${FONT}`;
    ctx.shadowBlur = 28;
    ctx.shadowColor = 'rgba(255, 59, 48, 0.7)';
    ctx.fillText('GAME OVER', VIEW.width / 2, 190);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText('F I N A L   S C O R E', VIEW.width / 2, 250);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 84px ${FONT}`;
    ctx.shadowBlur = 24;
    ctx.shadowColor = 'rgba(255, 209, 102, 0.8)';
    ctx.fillText(String(game.score), VIEW.width / 2, 340);
    ctx.shadowBlur = 0;
    // Stats grid: the run, summed up.
    const stats = [
      [`WAVE ${game.wave}`, 'reached'],
      [`${game.catches}`, 'seeds caught'],
      [`x${Math.max(1, game.bestCombo > 0 ? Math.min(8, 1 + Math.floor(game.bestCombo / 3)) : 1)}`, `best combo · ${game.bestCombo} streak`],
      [`${game.accuracy()}%`, 'catch accuracy'],
    ];
    ctx.font = `800 26px ${FONT}`;
    const gap = 250;
    const x0 = VIEW.width / 2 - ((stats.length - 1) * gap) / 2;
    stats.forEach(([value, label], i) => {
      const x = x0 + i * gap;
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(value, x, 430);
      ctx.fillStyle = PALETTE.dim;
      ctx.font = `400 16px ${FONT}`;
      ctx.fillText(label, x, 460);
      ctx.font = `800 26px ${FONT}`;
    });
    if (game.score >= game.best && game.score > 0) {
      ctx.fillStyle = PALETTE.magenta;
      ctx.font = `800 24px ${FONT}`;
      ctx.fillText('★ NEW BEST SCORE ★', VIEW.width / 2, 520);
    } else {
      ctx.fillStyle = PALETTE.dim;
      ctx.font = `700 20px ${FONT}`;
      ctx.fillText(`BEST  ${game.best}`, VIEW.width / 2, 520);
    }
    const pulse = 0.65 + 0.35 * Math.sin(game.time * 3.2);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', VIEW.width / 2, 590);
    ctx.globalAlpha = 1;
  }
}
