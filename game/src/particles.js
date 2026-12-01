// Nova Harvest — juice: particles, shockwave rings, floating score text and
// the screen-shake trauma that makes hits feel heavy and catches feel crisp.
export class Particles {
  constructor() {
    this.list = [];   // sparks and embers
    this.rings = [];  // expanding shockwave rings
    this.floaters = []; // rising score text
  }

  burst(x, y, color, count, speed = 260, size = 4) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.list.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 60,
        life: 0.5 + Math.random() * 0.45,
        age: 0,
        size: size * (0.6 + Math.random() * 0.8),
        color,
        drag: 2.2,
        grav: 420,
      });
    }
  }

  ring(x, y, color, maxR = 90) {
    this.rings.push({ x, y, age: 0, life: 0.45, maxR, color });
  }

  floater(x, y, text, color, big = false) {
    this.floaters.push({ x, y, text, color, age: 0, life: 0.9, big });
  }

  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      const d = Math.max(0, 1 - p.drag * dt);
      p.vx *= d;
      p.vy = p.vy * d + p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
    for (const r of this.rings) r.age += dt;
    this.rings = this.rings.filter((r) => r.age < r.life);
    for (const f of this.floaters) {
      f.age += dt;
      f.y -= 46 * dt;
    }
    this.floaters = this.floaters.filter((f) => f.age < f.life);
  }

  draw(ctx) {
    for (const p of this.list) {
      const t = 1 - p.age / p.life;
      ctx.globalAlpha = t;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.5, p.size * t), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const r of this.rings) {
      const t = r.age / r.life;
      ctx.globalAlpha = (1 - t) * 0.9;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.maxR * (0.2 + 0.8 * t), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const f of this.floaters) {
      const t = f.age / f.life;
      ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      ctx.font = f.big
        ? '800 30px "Trebuchet MS", Verdana, sans-serif'
        : '800 20px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }
}

// Trauma-based shake: small bumps add a little, hits add a lot, and it decays.
export class Shake {
  constructor() {
    this.trauma = 0;
  }

  add(amount) {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  update(dt) {
    this.trauma = Math.max(0, this.trauma - dt * 1.4);
  }

  offset() {
    const s = this.trauma * this.trauma * 15;
    return {
      x: (Math.random() * 2 - 1) * s,
      y: (Math.random() * 2 - 1) * s,
    };
  }
}
