# LABIRIN SENJA — The Lantern Maze

![Competition](https://make.fun/badge/best-maze-game-20261212-1200.svg)
![Rank](https://make.fun/badge/best-maze-game-20261212-1200/Wanxt27/best-maze-game-20261212-1200-entry/rank.svg)
![Reward](https://make.fun/badge/best-maze-game-20261212-1200/Wanxt27/best-maze-game-20261212-1200-entry/reward.svg)

Entry for the make.fun bounty [Make the best maze game](https://make.fun/bounty/best-maze-game-20261212-1200)
(`best-maze-game-20261212-1200`, $100 shared by the top 50).

A dusk garden in an Indonesian old town. You are the lantern bearer: take the
**golden key**, gather **fireflies** for stars, dodge the **violet guardian**
(its touch sends you back to START, +5s), and slip out through the glowing
**EXIT gate** — against the clock and the step counter, with a parchment map
that fills in as you explore.

## The three gardens

1. **Taman Kecil** — 15×11, a gentle first hedge, 5 fireflies.
2. **Kebun Batu** — 19×13, loops and shortcuts, 7 fireflies, and the guardian starts its patrol.
3. **Labirin Agung** — 23×15, 9 fireflies, a faster guardian.

Each garden is grown from a fixed seed, so a level is a place you can learn.
Beat par time and par steps for two stars; gather most of the fireflies for
three. Best times are kept per level.

## Controls

- **W A S D** / **arrow keys** — walk (smooth, cell to cell)
- **Click** a corridor — pathfind there; hovering previews the route
- **R** restart · **P** pause · **H** help · **M** mute · **1–3** pick a level · **Enter** next level

Sound is fully procedural WebAudio (steps, firefly chimes, the key, the
guardian, the gate). All art is procedural canvas; the game loads nothing
from the network and needs no build step.

## Layout

- `game/index.html` — page, HUD, panels
- `game/src/maze.js` — seeded maze growing (depth-first + braiding), BFS routes
- `game/src/levels.js` — the three gardens, key/firefly/guardian placement, stars
- `game/src/render.js` — hedge, corridors, bearer, gate, minimap
- `game/src/input.js` — keyboard + click-to-pathfind
- `game/src/audio.js` — synthesized sound
- `game/src/shots.js` — frozen screenshot presets (`?shot=1..4`)
- `game/src/main.js` — game state, loop, timer/steps, win card
- `main.ts` — hand-in: copies `game/` + `screenshots/` to the output and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — four real renders of the game (1280×800)

## Run it

Serve `game/` with any static server and open it in a desktop browser, e.g.
`python3 -m http.server --directory game`. To produce the hand-in output:
`MAKEFUN_OUTPUT_DIR=out node main.ts`.
