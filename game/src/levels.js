// The three gardens of one evening: each bigger, loopier and darker,
// and from the second garden on, a violet guardian walks its patrol.
import { distanceField, farthestCell, growMaze, scatterCells, cellIndex } from './maze.js';
import { makeRng } from './rng.js';

export const LEVELS = [
  {
    name: 'Taman Kecil', subtitle: 'the little garden', cols: 15, rows: 11,
    seed: 20261212, braid: 0.06, fireflies: 5, guardianSpeed: 0,
    parSeconds: 75, parSteps: 95,
  },
  {
    name: 'Kebun Batu', subtitle: 'the stone garden', cols: 19, rows: 13,
    seed: 771203, braid: 0.1, fireflies: 7, guardianSpeed: 1.55,
    parSeconds: 120, parSteps: 150,
  },
  {
    name: 'Labirin Agung', subtitle: 'the great labyrinth', cols: 23, rows: 15,
    seed: 445501, braid: 0.13, fireflies: 9, guardianSpeed: 1.95,
    parSeconds: 170, parSteps: 215,
  },
];

// Lay out one level: start at the south-west gate, exit at the farthest
// cell from it, the key far from both, fireflies scattered on real walks,
// and the guardian patrolling between two distant corners.
export function buildLevel(index) {
  const spec = LEVELS[index];
  const maze = growMaze(spec.cols, spec.rows, spec.seed, spec.braid);
  const start = { x: 0, y: spec.rows - 1 };
  const distFromStart = distanceField(maze, start);
  const exit = farthestCell(maze, start, distFromStart).cell;
  const distFromExit = distanceField(maze, exit);
  let keyCell = start;
  let keyScore = -1;
  for (let y = 0; y < spec.rows; y++) {
    for (let x = 0; x < spec.cols; x++) {
      const i = cellIndex(maze, x, y);
      const score = Math.min(distFromStart[i], distFromExit[i]) + distFromStart[i] * 0.35;
      if (score > keyScore && !(x === exit.x && y === exit.y)) {
        keyScore = score;
        keyCell = { x, y };
      }
    }
  }
  const rng = makeRng(spec.seed * 31 + 7);
  const reserved = new Set([
    cellIndex(maze, start.x, start.y),
    cellIndex(maze, exit.x, exit.y),
    cellIndex(maze, keyCell.x, keyCell.y),
  ]);
  const fireflies = scatterCells(maze, rng, spec.fireflies, reserved, 5, distFromStart)
    .map((cell, i) => ({ x: cell.x, y: cell.y, taken: false, phase: i * 1.37 }));
  const patrolA = farthestCell(maze, exit, distFromExit).cell;
  const distFromA = distanceField(maze, patrolA);
  const patrolB = farthestCell(maze, patrolA, distFromA).cell;
  return { spec, maze, start, exit, keyCell, fireflies, patrolA, patrolB };
}

export function starsFor(spec, seconds, steps, fliesCaught, fliesTotal) {
  let stars = 1;
  if (seconds <= spec.parSeconds && steps <= spec.parSteps) stars = 2;
  if (stars === 2 && fliesCaught >= Math.ceil(fliesTotal * 0.7)) stars = 3;
  return stars;
}
