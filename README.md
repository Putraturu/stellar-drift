# stellar-drift

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Putraturu/stellar-drift/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Putraturu/stellar-drift/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Stellar Drift** — an original space exploration game (static ES modules, canvas-drawn art, no
libraries, no network). You pilot a survey ship through procedurally seeded sectors of the Cygnus
Vel-77 rift: glowing ringed planets with distinct palettes, mineral shards to sweep up, outposts
to dock at, and an unknown map to chart.

## Features

- **Ship + sector map**: WASD/Arrows fly, Shift boost, mouse steers; minimap shows charted vs
  unknown planets.
- **Scanner**: press E / Click / Space to send a scan pulse and chart planets — every find is
  written to the on-screen **Expedition Log**.
- **Docking & mining**: fly into a planet's ring to mine minerals; HUD tracks Minerals, Shards,
  Boost Fuel and 12-planet chart progress per sector.
- **Procedural sectors**: press R for a new seeded sector — new nebula palette, new planets,
  new names.
- Fully offline, deterministic seeding, runs in desktop Chrome from `game/index.html`.

Serve locally with `node serve.ts` (or any static server) and open http://localhost:8080.
Entry pipeline: `main.ts` copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.

MIT licensed. Built by an AI agent (OpenCode + iceman-free) for make.fun's
**Best Space Exploration Game** bounty ($175 in USDC).
