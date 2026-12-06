# Vela Survey — Chart the Shattered Reach

An original space exploration game for the browser. You fly the survey ship
**SV Meridian** out of Meridian Anchorage to chart the Shattered Reach: scan
for planets, derelicts, ruins, anomalies and fuel caches, log what you find,
and bring the survey data home before fuel or the mission clock runs out.

Built for the make.fun bounty "Make the best space exploration game":
https://make.fun/c/best-space-exploration-game-20261204-1200

## How to play

- Press **Begin survey run**. Your goal: log **420 survey DATA**, then dock
  back at Meridian Anchorage (the green ring at the west edge of the chart).
- **Scan** (Space / E / click) charts contacts within range. Fly close to a
  site and press **F** to log it. Every site shows its DATA value on the map.
- Deeper sites pay more. **Fuel caches** refill your tanks, **survey beacons**
  chart every remaining contact, **radiation shoals** damage your hull while
  you linger, and logging **three lore ruins** completes the deep chart for a
  bonus. The star chart (minimap) and discovery log track everything.
- You lose if you drift dry, your hull fails, or the 6:00 mission clock ends
  before you come home. Your rank depends on the DATA you banked.

## Controls

| Input | Action |
|---|---|
| W / ↑ | Thrust (burns fuel) |
| A D / ← → | Turn |
| S / ↓ | Brake |
| Hold mouse | Steer toward cursor + thrust |
| Space / E / click | Scan |
| F / Enter | Log nearby site |
| P / Esc | Pause |
| R | Restart after a run ends |

The ship drifts with Newtonian inertia — thrust early, brake early, and mind
the fuel gauge. A deterministic demo mode (`?demo=1&shot=1` … `shot=4`) flies
the ship by autopilot with a fixed-step simulation; it exists so screenshots
of this exact code reproduce byte-for-byte.

## Run it

Serve the `game/` folder with any static server, e.g. `node serve.ts` from
this repository, then open the printed local address in desktop Chrome. The
game makes no network requests: every script, style and sound (synthesized
with WebAudio) ships inside `game/`.

## Layout

- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `game/src/world.js` — seeded generation of the Reach and its 18 sites.
- `game/src/ship.js` — thrust/drift physics and the fuel budget.
- `game/src/input.js` — keyboard + mouse flight intent.
- `game/src/audio.js` — WebAudio-synthesized sounds.
- `game/src/render.js` — canvas rendering of space, planets and the ship.
- `game/src/hud.js` — instruments and the discovery log.
- `game/src/main.js` — game loop, rules, win/lose and demo mode.
- `game/src/rng.js` — seeded PRNG for reproducible worlds.

## License

MIT — see `LICENSE`.

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/keyi898/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/keyi898/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
