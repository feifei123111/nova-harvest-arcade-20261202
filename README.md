# Nova Harvest

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/feifei123111/nova-harvest-arcade-20261202/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/feifei123111/nova-harvest-arcade-20261202/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

An original arcade game for the [make.fun best arcade game bounty](https://make.fun/c/best-arcade-game-20261201-2000).
Pilot a little harvest skiff under a neon nebula: catch the falling star-seeds,
dodge the void shards, and chase the combo multiplier.

## How to play

- **Move** with the mouse or arrow keys / A-D.
- **Catch** gold seeds (+10) and fast cyan seeds (+25). Golden novas are worth
  +100 and freeze time for a beat.
- **Dodge** the red void shards: each hit costs a life. You have 3.
- **Risk pays**: consecutive catches raise the combo multiplier up to x8, and a
  shard that whistles past the skiff pays a +5 CLOSE bonus.
- **Power-ups** fall too: Magnet pulls seeds to you, Shield absorbs one hit,
  Slow-Mo halves the fall.
- Every wave the sky falls faster. Game over shows your final score and run stats.
- **P** pause, **M** mute, **R** instant restart.

## Run it

Open `game/index.html` in a desktop browser, or serve `game/` with any static
server. No build step, no network requests, no assets to download — all art is
drawn on canvas and all sound is synthesized with WebAudio.

## Layout

- `game/src/config.js` — tuning constants
- `game/src/random.js` — seeded RNG for deterministic staging
- `game/src/audio.js` — synthesized sound effects
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/particles.js` — particles, rings, floating text, screen shake
- `game/src/entities.js` — skiff, seeds, shards, power-ups, spawner
- `game/src/game.js` — state machine, scoring, waves, collisions
- `game/src/render.js` — all drawing: sky, HUD, title and game-over screens
- `game/src/main.js` — boot, fixed-step loop, screenshot staging
- `main.ts` — the entry program that builds the dossier
