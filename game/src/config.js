// Nova Harvest — tuning constants. One place for every number the game plays by,
// so balance changes never touch the logic in game.js or entities.js.
export const VIEW = { width: 1280, height: 720 };

export const SKIFF = {
  y: 628,            // rail the skiff flies on
  halfWidth: 62,     // catch half-width
  accel: 3400,       // px/s^2 under keys
  maxSpeed: 720,     // px/s
  friction: 6.5,     // velocity damping per second
  mouseLerp: 14,     // how fast the skiff chases the pointer
};

export const RULES = {
  lives: 3,
  comboSteps: [1, 2, 3, 4, 5, 6, 7, 8], // multiplier grows with the catch streak
  comboForStep: 3,                        // catches per multiplier step
  waveCatches: (wave) => 14 + wave * 2,   // catches to clear a wave
  baseFall: 185,                          // px/s at wave 1
  fallPerWave: 26,                        // extra px/s per wave
  spawnInterval: (wave) => Math.max(0.26, 0.62 - wave * 0.045),
  shardShare: (wave) => Math.min(0.34, 0.15 + wave * 0.02),
  cyanShare: 0.16,
  novaShare: 0.02,
  powerShare: 0.03,
  nearMissRadius: 34,   // px beside the skiff that still pays a CLOSE bonus
  nearMissScore: 5,
  magnetRadius: 280,
  magnetSeconds: 6,
  slowmoSeconds: 5,
  slowmoScale: 0.45,
  invulnSeconds: 1.6,
  hitStopMs: 90,        // freeze on a nova catch
};

export const SCORE = {
  seed: 10,
  cyan: 25,
  nova: 100,
};

export const PALETTE = {
  bgTop: '#12082e',
  bgBottom: '#05030f',
  nebulaA: '#ff5da2',
  nebulaB: '#4d2bff',
  nebulaC: '#00c2ff',
  gold: '#ffd166',
  cyan: '#4de3ff',
  magenta: '#ff5da2',
  lime: '#9dff57',
  shard: '#ff3b30',
  shardCore: '#1a0202',
  skiff: '#eafcff',
  skiffTrim: '#ffd166',
  hudPanel: 'rgba(8, 4, 24, 0.62)',
  text: '#f4f1ff',
  dim: '#a89fd0',
};
