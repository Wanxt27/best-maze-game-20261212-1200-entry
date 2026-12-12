// Maze growing and route-finding.
// Cells carry a wall bitmask; the garden is carved by a depth-first walk,
// then a few extra walls are opened so wrong turns can loop back instead
// of always dead-ending — the route you choose starts to matter.
import { makeRng, rngInt, shuffled } from './rng.js';

export const NORTH = 1;
export const EAST = 2;
export const SOUTH = 4;
export const WEST = 8;

export const DIRS = [
  { dx: 0, dy: -1, wall: NORTH, opposite: SOUTH, name: 'north' },
  { dx: 1, dy: 0, wall: EAST, opposite: WEST, name: 'east' },
  { dx: 0, dy: 1, wall: SOUTH, opposite: NORTH, name: 'south' },
  { dx: -1, dy: 0, wall: WEST, opposite: EAST, name: 'west' },
];

export function cellIndex(maze, x, y) {
  return y * maze.cols + x;
}

export function inside(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows;
}

export function canWalk(maze, x, y, dir) {
  const nx = x + dir.dx;
  const ny = y + dir.dy;
  if (!inside(maze, nx, ny)) return false;
  return (maze.walls[cellIndex(maze, x, y)] & dir.wall) === 0;
}

export function neighbours(maze, x, y) {
  const out = [];
  for (const dir of DIRS) {
    if (canWalk(maze, x, y, dir)) out.push({ x: x + dir.dx, y: y + dir.dy, dir });
  }
  return out;
}

export function growMaze(cols, rows, seed, braidChance) {
  const rng = makeRng(seed);
  const walls = new Uint8Array(cols * rows).fill(NORTH | EAST | SOUTH | WEST);
  const maze = { cols, rows, walls, seed };
  const visited = new Uint8Array(cols * rows);
  const stack = [{ x: 0, y: rows - 1 }];
  visited[cellIndex(maze, 0, rows - 1)] = 1;
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = DIRS.filter((dir) => {
      const nx = cur.x + dir.dx;
      const ny = cur.y + dir.dy;
      return inside(maze, nx, ny) && visited[cellIndex(maze, nx, ny)] === 0;
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = options[rngInt(rng, options.length)];
    const nx = cur.x + dir.dx;
    const ny = cur.y + dir.dy;
    walls[cellIndex(maze, cur.x, cur.y)] &= ~dir.wall;
    walls[cellIndex(maze, nx, ny)] &= ~dir.opposite;
    visited[cellIndex(maze, nx, ny)] = 1;
    stack.push({ x: nx, y: ny });
  }
  // Braiding: knock through a few interior walls to make loops and shortcuts.
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      for (const dir of [DIRS[1], DIRS[2]]) {
        const nx = x + dir.dx;
        const ny = y + dir.dy;
        if (!inside(maze, nx, ny)) continue;
        if ((walls[cellIndex(maze, x, y)] & dir.wall) !== 0 && rng() < braidChance) {
          walls[cellIndex(maze, x, y)] &= ~dir.wall;
          walls[cellIndex(maze, nx, ny)] &= ~dir.opposite;
        }
      }
    }
  }
  return maze;
}

// Breadth-first distances from one cell; -1 where the hedge never opens.
export function distanceField(maze, from) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [from];
  dist[cellIndex(maze, from.x, from.y)] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const d = dist[cellIndex(maze, cur.x, cur.y)];
    for (const next of neighbours(maze, cur.x, cur.y)) {
      const i = cellIndex(maze, next.x, next.y);
      if (dist[i] === -1) {
        dist[i] = d + 1;
        queue.push({ x: next.x, y: next.y });
      }
    }
  }
  return dist;
}

// The shortest walking route between two cells, start excluded, goal included.
export function findPath(maze, from, to) {
  if (from.x === to.x && from.y === to.y) return [];
  const prev = new Int32Array(maze.cols * maze.rows).fill(-2);
  const queue = [from];
  prev[cellIndex(maze, from.x, from.y)] = -1;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur.x === to.x && cur.y === to.y) break;
    for (const next of neighbours(maze, cur.x, cur.y)) {
      const i = cellIndex(maze, next.x, next.y);
      if (prev[i] === -2) {
        prev[i] = cellIndex(maze, cur.x, cur.y);
        queue.push({ x: next.x, y: next.y });
      }
    }
  }
  const goal = cellIndex(maze, to.x, to.y);
  if (prev[goal] === -2) return null;
  const path = [];
  let at = goal;
  while (at !== -1) {
    path.push({ x: at % maze.cols, y: Math.floor(at / maze.cols) });
    at = prev[at];
  }
  path.reverse();
  path.shift();
  return path;
}

export function farthestCell(maze, from, dist) {
  let best = from;
  let bestDist = -1;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const d = dist[cellIndex(maze, x, y)];
      if (d > bestDist) {
        bestDist = d;
        best = { x, y };
      }
    }
  }
  return { cell: best, distance: bestDist };
}

// Scatter collectibles on cells that are a real walk from the start,
// never on top of each other, the key, or the gate.
export function scatterCells(maze, rng, count, reserved, minDist, distFromStart) {
  const candidates = [];
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const i = cellIndex(maze, x, y);
      if (reserved.has(i)) continue;
      if (distFromStart[i] < minDist) continue;
      candidates.push({ x, y });
    }
  }
  const picked = [];
  for (const cell of shuffled(rng, candidates)) {
    if (picked.length >= count) break;
    const tooClose = picked.some((p) => Math.abs(p.x - cell.x) + Math.abs(p.y - cell.y) < 3);
    if (!tooClose) picked.push(cell);
  }
  return picked;
}
