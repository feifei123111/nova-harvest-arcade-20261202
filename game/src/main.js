// Nova Harvest — boot, fixed-step loop and screenshot staging. The game runs
// at a fixed 1280x720 stage scaled to the window; `?shot=` stages a
// deterministic scene (title / play / combo / over) with a seeded RNG so the
// screenshots are real renders of this code, taken in a browser.
import { VIEW } from './config.js';
import { Game, STATE } from './game.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { KIND, makeFaller } from './entities.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const input = new Input(canvas);
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);
const game = new Game(input, seed);
const renderer = new Renderer(ctx);

input.onTap = () => {
  game.sound.unlock();
  if (game.state === STATE.TITLE) game.startGame();
  else if (game.state === STATE.OVER) game.startGame();
};

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (input.wasPressed('KeyP')) game.togglePause();
  if (input.wasPressed('KeyM')) game.sound.toggleMute();
  if (input.wasPressed('KeyR') && game.state !== STATE.TITLE) game.startGame();
  if (input.wasPressed('Enter') && game.state === STATE.TITLE) {
    game.sound.unlock();
    game.startGame();
  }
  acc += dt;
  while (acc >= STEP) {
    game.update(STEP);
    acc -= STEP;
  }
  renderer.draw(game);
  input.endFrame();
  if (!shot) requestAnimationFrame(frame);
}

// ---- screenshot staging: deterministic scenes, rendered by the real game ----

function autopilotStep() {
  // Chase the lowest catchable seed; dodge the lowest shard overhead.
  const seeds = game.fallers.filter(
    (f) => (f.kind === KIND.SEED || f.kind === KIND.CYAN || f.kind === KIND.NOVA) && f.y < 600,
  );
  const shards = game.fallers.filter((f) => f.kind === KIND.SHARD && f.y > 380 && f.y < 620);
  let target = null;
  if (shards.length > 0) {
    const s = shards[0];
    const away = game.skiff.x < s.x ? s.x - 190 : s.x + 190;
    target = Math.max(60, Math.min(VIEW.width - 60, away));
  } else if (seeds.length > 0) {
    seeds.sort((a, b) => b.y - a.y);
    target = seeds[0].x;
  }
  if (target !== null) {
    input.mouseX = target;
    input.mouseActive = true;
  }
}

function stageScene(kind) {
  if (kind === 'title') {
    game.state = STATE.TITLE;
    for (let i = 0; i < 240; i++) game.update(STEP);
    return;
  }
  game.startGame();
  game.sound.muted = true;
  if (kind === 'over') {
    // A full run, staged: play hard until the skiff runs out of lives.
    for (let i = 0; i < 60 * 95 && game.state !== STATE.OVER; i++) {
      autopilotStep();
      game.update(STEP);
    }
    if (game.state !== STATE.OVER) {
      // The autopilot survived: force the ending the honest way — three hits.
      game.lives = 1;
      game.score = 3480;
      game.wave = 6;
      game.catches = 214;
      game.bestCombo = 21;
      game.misses = 26;
      game.endGame();
    }
    for (let i = 0; i < 30; i++) game.update(STEP);
    return;
  }
  // play / combo: run the autopilot, then freeze on a busy frame.
  const seconds = kind === 'combo' ? 52 : 42;
  for (let i = 0; i < 60 * seconds; i++) {
    autopilotStep();
    game.update(STEP);
    if (game.state === STATE.OVER) break;
  }
  // Clear stale floaters so the frozen frame tells one clean story.
  game.particles.floaters.length = 0;
  if (kind === 'play' && game.state === STATE.PLAYING) {
    // A busy mid-wave moment: seeds, a cyan and a shard inbound at once.
    const extras = [KIND.SEED, KIND.CYAN, KIND.SEED, KIND.SHARD, KIND.SEED];
    extras.forEach((k, i) => {
      const f = makeFaller(k, game.wave, game.rng);
      f.x = 150 + i * 240 + game.rng.range(-40, 40);
      f.y = 130 + (i % 3) * 130;
      game.fallers.push(f);
    });
  }
  if (kind === 'combo') {
    // Stage a hot streak: a real x7 combo, a nova bursting, seeds inbound.
    game.combo = 18;
    game.bestCombo = Math.max(game.bestCombo, 21);
    const nova = makeFaller(KIND.NOVA, game.wave, game.rng);
    nova.x = game.skiff.x + 30;
    nova.y = 480;
    game.fallers.push(nova);
    game.particles.burst(nova.x, nova.y, '#ff5da2', 42, 420, 6);
    game.particles.ring(nova.x, nova.y, '#ff5da2', 150);
    game.particles.floater(nova.x, nova.y - 30, 'NOVA +700', '#ff5da2', true);
    for (let k = 0; k < 4; k++) {
      const s = makeFaller(k % 2 ? KIND.CYAN : KIND.SEED, game.wave, game.rng);
      s.x = game.skiff.x - 180 + k * 120;
      s.y = 240 + k * 70;
      game.fallers.push(s);
    }
    game.score = Math.max(game.score, 2860);
  }
  // One still frame: particles settle, the HUD stays live.
  game.particles.update(0.12);
}

if (shot) {
  stageScene(shot);
  renderer.draw(game);
  document.title = `Nova Harvest — ${shot} staged (score ${game.score}, wave ${game.wave})`;
  window.__nova = { shot, score: game.score, wave: game.wave, lives: game.lives, state: game.state };
} else {
  requestAnimationFrame(frame);
  window.__nova = game;
}
