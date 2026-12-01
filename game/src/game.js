// Nova Harvest — the game itself: state machine, scoring, waves, collisions
// and every juice trigger. render.js only draws what this decides.
import { PALETTE, RULES, SKIFF, VIEW } from './config.js';
import { KIND, Skiff, Spawner, makeFaller } from './entities.js';
import { Particles, Shake } from './particles.js';
import { SoundBank } from './audio.js';
import { makeRng } from './random.js';

export const STATE = { TITLE: 'title', PLAYING: 'playing', PAUSED: 'paused', OVER: 'over' };

export class Game {
  constructor(input, seed = 20261202) {
    this.input = input;
    this.rng = makeRng(seed);
    this.skiff = new Skiff();
    this.spawner = new Spawner(this.rng);
    this.particles = new Particles();
    this.shake = new Shake();
    this.sound = new SoundBank();
    this.state = STATE.TITLE;
    this.fallers = [];
    this.time = 0;
    this.wave = 1;
    this.waveCatches = 0;
    this.score = 0;
    this.combo = 0;        // current catch streak
    this.bestCombo = 0;
    this.lives = RULES.lives;
    this.catches = 0;
    this.misses = 0;
    this.nearMisses = 0;
    this.magnet = 0;
    this.slowmo = 0;
    this.hitStop = 0;
    this.flash = 0;        // red damage flash, 0..1
    this.banner = null;    // { text, sub, age }
    this.best = this.loadBest();
    this.stars = this.makeStars();
  }

  loadBest() {
    try {
      return Number(window.localStorage.getItem('nova-harvest-best') || 0) || 0;
    } catch {
      return 0;
    }
  }

  saveBest() {
    try {
      window.localStorage.setItem('nova-harvest-best', String(this.best));
    } catch {
      // Private mode / hosted page: the score still shows, it just is not kept.
    }
  }

  makeStars() {
    const stars = [];
    for (let i = 0; i < 130; i++) {
      stars.push({
        x: this.rng.range(0, VIEW.width),
        y: this.rng.range(0, VIEW.height),
        z: this.rng.range(0.2, 1), // depth: far stars drift slower
        tw: this.rng.range(0, Math.PI * 2),
      });
    }
    return stars;
  }

  comboStep() {
    return Math.min(
      RULES.comboSteps.length - 1,
      Math.floor(this.combo / RULES.comboForStep),
    );
  }

  multiplier() {
    return RULES.comboSteps[this.comboStep()];
  }

  startGame() {
    this.fallers = [];
    this.skiff.reset();
    this.spawner.reset();
    this.particles = new Particles();
    this.wave = 1;
    this.waveCatches = 0;
    this.score = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.lives = RULES.lives;
    this.catches = 0;
    this.misses = 0;
    this.nearMisses = 0;
    this.magnet = 0;
    this.slowmo = 0;
    this.hitStop = 0;
    this.flash = 0;
    this.state = STATE.PLAYING;
    this.showBanner('WAVE 1', 'Catch the star-seeds');
    this.sound.start();
  }

  showBanner(text, sub) {
    this.banner = { text, sub, age: 0 };
  }

  togglePause() {
    if (this.state === STATE.PLAYING) this.state = STATE.PAUSED;
    else if (this.state === STATE.PAUSED) this.state = STATE.PLAYING;
  }

  endGame() {
    this.state = STATE.OVER;
    this.lives = 0; // the game-over screen must show an empty heart row
    this.banner = null; // a wave banner must never cover the final score
    this.particles.floaters.length = 0; // no stray score text on the death screen
    if (this.score > this.best) {
      this.best = this.score;
      this.saveBest();
    }
    this.sound.gameOver();
    this.shake.add(0.7);
  }

  // The one rule the player learns in ten seconds: catch the light, dodge
  // the dark. Everything else — combos, near misses, power-ups — pays for
  // taking risks inside that rule.
  catchFaller(f) {
    f.caught = true;
    f.dead = true;
    const mult = this.multiplier();
    if (f.kind === KIND.SEED || f.kind === KIND.CYAN) {
      this.combo += 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.catches += 1;
      this.waveCatches += 1;
      const gained = f.score * mult;
      this.score += gained;
      this.particles.burst(f.x, f.y, f.color, f.kind === KIND.CYAN ? 16 : 12, 240);
      this.particles.ring(f.x, f.y, f.color, 46);
      this.particles.floater(f.x, f.y - 14, `+${gained}`, f.color, mult >= 4);
      if (f.kind === KIND.CYAN) this.sound.cyanCatch(this.comboStep());
      else this.sound.catch(this.comboStep());
      if (this.waveCatches >= RULES.waveCatches(this.wave)) this.nextWave();
    } else if (f.kind === KIND.NOVA) {
      this.combo += 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.catches += 1;
      this.score += f.score * mult;
      this.particles.burst(f.x, f.y, f.color, 42, 420, 6);
      this.particles.ring(f.x, f.y, f.color, 150);
      this.particles.floater(f.x, f.y - 20, `NOVA +${f.score * mult}`, PALETTE.magenta, true);
      this.hitStop = RULES.hitStopMs / 1000;
      this.shake.add(0.25);
      this.sound.novaCatch();
    } else {
      // Power-up orbs: magnet, shield, slow-mo.
      this.applyPowerup(f.kind, f.x, f.y);
    }
  }

  applyPowerup(kind, x, y) {
    if (kind === KIND.MAGNET) {
      this.magnet = RULES.magnetSeconds;
      this.particles.floater(x, y - 16, 'MAGNET!', PALETTE.lime, true);
    } else if (kind === KIND.SHIELD) {
      this.skiff.shield = true;
      this.particles.floater(x, y - 16, 'SHIELD!', PALETTE.cyan, true);
    } else {
      this.slowmo = RULES.slowmoSeconds;
      this.particles.floater(x, y - 16, 'SLOW-MO!', PALETTE.magenta, true);
    }
    this.particles.ring(x, y, PALETTE.lime, 70);
    this.sound.powerup();
  }

  hitShard(f) {
    f.dead = true;
    if (this.skiff.shield) {
      this.skiff.shield = false;
      this.particles.ring(this.skiff.x, SKIFF.y, PALETTE.cyan, 110);
      this.particles.burst(f.x, f.y, PALETTE.cyan, 20, 300);
      this.particles.floater(this.skiff.x, SKIFF.y - 50, 'SHIELD SAVED YOU', PALETTE.cyan, true);
      this.shake.add(0.4);
      this.sound.shieldBreak();
      return;
    }
    this.lives -= 1;
    this.combo = 0; // a hit also breaks the streak: every death has a reason
    this.flash = 1;
    this.shake.add(0.85);
    this.skiff.invuln = RULES.invulnSeconds;
    this.particles.burst(f.x, f.y, PALETTE.shard, 34, 380, 6);
    this.particles.ring(this.skiff.x, SKIFF.y, PALETTE.shard, 120);
    this.particles.floater(this.skiff.x, SKIFF.y - 56, 'HIT!', PALETTE.shard, true);
    this.sound.hit();
    if (this.lives <= 0) this.endGame();
  }

  nextWave() {
    this.wave += 1;
    this.waveCatches = 0;
    this.showBanner(`WAVE ${this.wave}`, this.wave >= 5 ? 'The sky turns hostile' : 'Faster fall');
    this.sound.wave();
  }

  update(dt) {
    this.time += dt;
    this.shake.update(dt);
    this.particles.update(dt);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.2);
    if (this.banner) {
      this.banner.age += dt;
      if (this.banner.age > 1.6) this.banner = null;
    }
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      return; // freeze-frame: the nova catch lands
    }
    if (this.state !== STATE.PLAYING) {
      // The title screen still drifts: seeds fall behind the logo.
      if (this.state === STATE.TITLE) this.updateAmbient(dt);
      return;
    }
    if (this.magnet > 0) this.magnet -= dt;
    if (this.slowmo > 0) this.slowmo -= dt;
    const scale = this.slowmo > 0 ? RULES.slowmoScale : 1;
    const step = dt * scale;

    this.skiff.update(step, this.input);
    this.spawner.update(step, this.wave, this.fallers);

    for (const f of this.fallers) {
      f.rot += f.spin * step;
      f.y += f.vy * step;
      f.x += f.vx * step;
      if (this.magnet > 0 && (f.kind === KIND.SEED || f.kind === KIND.CYAN || f.kind === KIND.NOVA)) {
        const dx = this.skiff.x - f.x;
        const dy = SKIFF.y - f.y;
        const d = Math.hypot(dx, dy);
        if (d < RULES.magnetRadius && d > 1) {
          f.x += (dx / d) * 420 * step;
          f.y += (dy / d) * 260 * step;
        }
      }
      // Caught: inside the skiff's scoop.
      const inScoop = Math.abs(f.x - this.skiff.x) < SKIFF.halfWidth + f.r * 0.4
        && f.y > SKIFF.y - 34 && f.y < SKIFF.y + 30;
      if (inScoop) {
        if (f.kind === KIND.SHARD) {
          if (this.skiff.invuln <= 0) this.hitShard(f);
          else f.dead = true; // invulnerable: shard shatters harmlessly
        } else {
          this.catchFaller(f);
        }
        continue;
      }
      // Fell past the rail.
      if (f.y > VIEW.height + 26) {
        f.dead = true;
        if (f.kind === KIND.SEED || f.kind === KIND.CYAN || f.kind === KIND.NOVA) {
          if (this.combo > 0) {
            this.particles.floater(f.x, VIEW.height - 60, 'COMBO LOST', PALETTE.dim);
          }
          this.combo = 0;
          this.misses += 1;
        } else if (f.kind === KIND.SHARD) {
          // A shard that whistles past the skiff pays for the nerve.
          if (Math.abs(f.x - this.skiff.x) < SKIFF.halfWidth + RULES.nearMissRadius) {
            this.score += RULES.nearMissScore;
            this.nearMisses += 1;
            this.particles.floater(this.skiff.x, SKIFF.y - 44, `CLOSE +${RULES.nearMissScore}`, PALETTE.cyan);
          }
        }
      }
    }
    this.fallers = this.fallers.filter((f) => !f.dead);
  }

  // Title-screen drift: a gentle rain of seeds, nothing to catch.
  updateAmbient(dt) {
    if (this.fallers.length < 9 && this.rng.chance(dt * 1.4)) {
      const kind = this.rng.pick([KIND.SEED, KIND.SEED, KIND.CYAN, KIND.NOVA]);
      this.fallers.push(makeFaller(kind, 1, this.rng));
    }
    for (const f of this.fallers) {
      f.y += f.vy * dt * 0.5;
      f.rot += f.spin * dt;
    }
    this.fallers = this.fallers.filter((f) => f.y < VIEW.height + 30);
  }

  accuracy() {
    const total = this.catches + this.misses;
    return total === 0 ? 100 : Math.round((this.catches / total) * 100);
  }
}
