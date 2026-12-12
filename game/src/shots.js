// Frozen screenshot presets (?shot=1..4): real game states reached by
// walking real routes through the real mazes, then holding the clock —
// opening, mid-explore with a filled map, the open gate, and the win card.
import { cellIndex, findPath } from './maze.js';

function walkRoute(game, cells) {
  const { state } = game;
  for (const cell of cells) {
    state.visited[cellIndex(state.maze, cell.x, cell.y)] = 1;
    game.revealAround(cell.x, cell.y);
  }
  const last = cells[cells.length - 1];
  if (last) {
    state.player.x = last.x;
    state.player.y = last.y;
    state.player.px = last.x;
    state.player.py = last.y;
    state.player.face = 1;
  }
}

function routeThrough(game, stops) {
  const { state } = game;
  let at = { x: state.start.x, y: state.start.y };
  const cells = [at];
  for (const stop of stops) {
    const leg = findPath(state.maze, at, stop) ?? [];
    cells.push(...leg);
    at = stop;
  }
  return cells;
}

function setRun(game, steps, seconds, fliesTaken) {
  const { state } = game;
  state.steps = steps;
  state.elapsedMs = seconds * 1000;
  state.started = true;
  state.fireflies.forEach((fly, i) => { fly.taken = i < fliesTaken; });
}

export function applyShot(n, game) {
  const { state } = game;
  if (n === 1) {
    game.loadLevel(0, false);
    const route = routeThrough(game, [state.keyCell]);
    walkRoute(game, route.slice(0, 14));
    setRun(game, 13, 4.2, 1);
    game.showBanner('Find the golden KEY 🗝, gather fireflies ✦, escape through the EXIT gate');
  } else if (n === 2) {
    game.loadLevel(1, false);
    const route = routeThrough(game, [state.keyCell, state.exit]);
    let cut = Math.floor(route.length * 0.52);
    while (cut < route.length - 1 && route[cut - 1].x < 2) cut += 1;
    walkRoute(game, route.slice(0, cut));
    setRun(game, 86, 47.3, 4);
    state.pathPreview = findPath(
      state.maze, { x: state.player.x, y: state.player.y }, state.keyCell,
    ) ?? [];
    const patrol = findPath(state.maze, state.guardian.from, state.guardian.to) ?? [];
    const mid = patrol[Math.floor(patrol.length * 0.62)];
    if (mid) {
      state.guardian.x = mid.x;
      state.guardian.y = mid.y;
      state.guardian.px = mid.x;
      state.guardian.py = mid.y;
    }
    game.showBanner('Kebun Batu — the violet guardian patrols; its touch costs +5s');
  } else if (n === 3) {
    game.loadLevel(2, false);
    const route = routeThrough(game, [state.keyCell, state.exit]);
    walkRoute(game, route.slice(0, route.length - 3));
    setRun(game, 164, 83.4, 7);
    state.hasKey = true;
    state.pathPreview = findPath(
      state.maze, { x: state.player.x, y: state.player.y }, state.exit,
    ) ?? [];
    game.showBanner('🗝 Key held — the EXIT gate stands open, three steps away!');
  } else if (n === 4) {
    game.loadLevel(2, false);
    const route = routeThrough(game, [state.keyCell, state.exit]);
    walkRoute(game, route);
    setRun(game, 178, 96.8, 8);
    state.hasKey = true;
    game.finishLevel();
  }
}
