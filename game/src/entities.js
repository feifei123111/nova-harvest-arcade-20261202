// Nova Harvest — everything that falls or flies: the skiff, the star-seeds,
// the void shards and the power-up orbs, plus the wave-scaled spawner.
import { PALETTE, RULES, SCORE, SKIFF, VIEW } from './config.js';

export const KIND = {
  SEED: 'seed',     // gold star-seed, the bread and butter
  CYAN: 'cyan',     // fast cyan seed, worth more
  NOVA: 'nova',     // rare pulsing seed, worth 100 and freezes time a beat
  SHARD: 'shard',   // void shard, costs a life
  MAGNET: 'magnet', // power-up: seeds fly to you
  SHIELD: 'shield', // power-up: one free hit
  SLOW: 'slow',     // power-up: the fall slows down
};

export class Skiff {
  constructor() {
    this.x = VIEW.width / 2;
    this.vx = 0;
    this.tilt = 0;
    this.invuln = 0;
    this.shield = false;
    this.trail = [];
  }

  reset() {
    this.x = VIEW.width / 2;
    this.vx = 0;
    this.tilt = 0;
    this.invuln = 0;
    this.shield = false;
    this.trail = [];
  }

  // Keys accelerate; the pointer pulls the skiff toward it. Both feed the
  // same velocity so the feel stays identical across controls.
  update(dt, input) {
    if (input.left) this.vx -= SKIFF.accel * dt;
    if (input.right) this.vx += SKIFF.accel * dt;
    if (input.mouseActive && input.mouseX !== null) {
      const dx = input.mouseX - this.x;
      this.vx += dx * SKIFF.mouseLerp * dt;
    }
    this.vx -= this.vx * Math.min(1, SKIFF.friction * dt);
    this.vx = Math.max(-SKIFF.maxSpeed, Math.min(SKIFF.maxSpeed, this.vx));
    this.x += this.vx * dt;
    if (this.x < 40) { this.x = 40; this.vx = Math.max(0, this.vx); }
    if (this.x > VIEW.width - 40) { this.x = VIEW.width - 40; this.vx = Math.min(0, this.vx); }
    this.tilt = Math.max(-0.28, Math.min(0.28, this.vx / 2400));
    if (this.invuln > 0) this.invuln -= dt;
    this.trail.unshift({ x: this.x, age: 0 });
    if (this.trail.length > 14) this.trail.pop();
    for (const t of this.trail) t.age += dt;
  }
}

function fallSpeed(kind, wave) {
  const base = RULES.baseFall + (wave - 1) * RULES.fallPerWave;
  if (kind === KIND.CYAN) return base * 1.55;
  if (kind === KIND.NOVA) return base * 0.55;
  if (kind === KIND.SHARD) return base * 1.08;
  return base;
}

export function makeFaller(kind, wave, rng) {
  const margin = 30;
  const x = rng.range(margin, VIEW.width - margin);
  const vy = fallSpeed(kind, wave) * rng.range(0.9, 1.15);
  const base = {
    kind,
    x,
    y: -30,
    vy,
    vx: rng.range(-14, 14),
    rot: rng.range(0, Math.PI * 2),
    spin: rng.range(-1.6, 1.6),
    caught: false,
    dead: false,
    seed: rng.next(),
  };
  if (kind === KIND.SEED) return { ...base, r: 15, score: SCORE.seed, color: PALETTE.gold };
  if (kind === KIND.CYAN) return { ...base, r: 11, score: SCORE.cyan, color: PALETTE.cyan };
  if (kind === KIND.NOVA) return { ...base, r: 21, score: SCORE.nova, color: PALETTE.magenta };
  if (kind === KIND.SHARD) return { ...base, r: 17, score: 0, color: PALETTE.shard };
  return { ...base, r: 16, score: 0, color: PALETTE.lime }; // power-ups
}

export class Spawner {
  constructor(rng) {
    this.rng = rng;
    this.timer = 0.6;
  }

  reset() {
    this.timer = 0.6;
  }

  // One roll per spawn: the mix tilts toward shards as waves climb, so the
  // sky itself is the difficulty curve.
  rollKind(wave) {
    const r = this.rng.next();
    const shard = RULES.shardShare(wave);
    if (r < RULES.novaShare) return KIND.NOVA;
    if (r < RULES.novaShare + RULES.powerShare) {
      return this.rng.pick([KIND.MAGNET, KIND.SHIELD, KIND.SLOW]);
    }
    if (r < RULES.novaShare + RULES.powerShare + RULES.cyanShare) return KIND.CYAN;
    if (r < RULES.novaShare + RULES.powerShare + RULES.cyanShare + shard) return KIND.SHARD;
    return KIND.SEED;
  }

  update(dt, wave, fallers) {
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = RULES.spawnInterval(wave) * this.rng.range(0.75, 1.25);
    const kind = this.rollKind(wave);
    fallers.push(makeFaller(kind, wave, this.rng));
    // From wave 3 the sky sometimes drops a pair, so the player must choose.
    if (wave >= 3 && this.rng.chance(0.22)) {
      fallers.push(makeFaller(this.rng.chance(0.7) ? KIND.SEED : KIND.SHARD, wave, this.rng));
    }
  }
}
