Build an ORIGINAL space exploration game in this repository, replacing the starter "Block Dodger" placeholder entirely.

Requirements (from make.fun bounty "Make the best space exploration game"):
- Static files under game/ only, no build step. game/index.html opens in desktop Chrome, plays offline, keyboard+mouse controls. Every script/asset under game/ or a data: URI. No network requests.
- May vendor a library as *.min.js under game/vendor/, or use none. Prefer NO library: write clean ES modules by hand.
- Must show: a ship or rover on a map of space or surface, planets or sites worth reaching, a resource figure, and a log of what was found.
- Original art (canvas-drawn), original names, no copied commercial game.
- Split source into files with one clear job each, named for what they do (e.g. game/src/ship.js, game/src/planets.js, game/src/minimap.js, game/src/hud.js, game/src/journal.js).
- Keep index.html small; keep total game/ under ~1 MiB.
- Do NOT run python. Do NOT read /output. Do not start servers. Just write files.
- Do not modify vendor/makefun-game.ts or main.ts or screenshots/ — I handle those.

Game concept guidance: make it look GOOD at a glance (judge sees screenshots): nebula/starfield background, glowing planets with distinct palettes, a visible HUD with fuel/minerals/resources figure, an on-screen expedition log, a minimap, docking/scanning interactions, mouse+keyboard movement.
