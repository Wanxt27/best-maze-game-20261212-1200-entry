// LABIRIN SENJA — The Lantern Maze.
// Guide the lantern bearer through three dusk gardens: take the golden
// key, gather fireflies for stars, dodge the violet guardian, and slip
// out of the glowing EXIT gate against the clock and the step counter.
import { DIRS, canWalk, cellIndex, findPath } from './maze.js';
import { LEVELS, buildLevel, starsFor } from './levels.js';
import { drawMinimap, drawStage } from './render.js';
import { bindInput } from './input.js';
import {
  isMuted, soundBump, soundClick, soundFirefly, soundGuardian,
  soundKey, soundLocked, soundStep, soundWin, toggleMute,
} from './audio.js';
import { applyShot } from './shots.js';

const stage = document.getElementById('stage');
const minimap = document.getElementById('minimap');
const stageCtx = stage.getContext('2d');
const mapCtx = minimap.getContext('2d');
const el = (id) => document.getElementById(id);
const hud = {
  level: el('hudLevel'), time: el('hudTime'), steps: el('hudSteps'),
  flies: el('hudFlies'), key: el('hudKey'), best: el('hudBest'),
  banner: el('banner'), mapNote: el('mapNote'), foot: el('footRight'),
  overlay: el('overlay'), cardTitle: el('cardTitle'), cardStars: el('cardStars'),
  cardText: el('cardText'), cardTime: el('cardTime'), cardSteps: el('cardSteps'),
  cardFlies: el('cardFlies'), cardButton: el('cardButton'),
};

const PLAYER_SPEED = 6.4; // cells per second: brisk, but every step counts
const state = {
  levelIndex: 0, spec: null, maze: null, start: null, exit: null,
  keyCell: null, fireflies: [], explored: null, visited: null,
  player: { x: 0, y: 0, px: 0, py: 0, face: 1, moving: false, stepPhase: 0 },
  guardian: { x: 0, y: 0, px: 0, py: 0, active: false, path: [], leg: 0 },
  hasKey: false, steps: 0, elapsedMs: 0, started: false, finished: false,
  paused: false, frozen: false, desiredDir: null, walkPath: [],
  pathPreview: [], particles: [], geo: null, invulnUntil: 0, altStep: false,
};
let bannerTimer = 0;
let overlayMode = null;

export function formatTime(ms) {
  const total = Math.max(0, ms) / 1000;
  const minutes = Math.floor(total / 60);
  const seconds = total - minutes * 60;
  return `${minutes}:${seconds.toFixed(1).padStart(4, '0')}`;
}

function bestKey(levelIndex) {
  return `labirin-senja-best-${levelIndex}`;
}

function readBest(levelIndex) {
  try {
    const raw = window.localStorage.getItem(bestKey(levelIndex));
    return raw === null ? null : Number(raw);
  } catch {
    return null;
  }
}

function saveBest(levelIndex, ms) {
  try {
    const old = readBest(levelIndex);
    if (old === null || ms < old) window.localStorage.setItem(bestKey(levelIndex), String(Math.round(ms)));
  } catch {
    // A garden without storage still plays; the best time just is not kept.
  }
}

function showBanner(text, holdMs = 2600) {
  hud.banner.textContent = text;
  hud.banner.hidden = false;
  window.clearTimeout(bannerTimer);
  if (!state.frozen) {
    bannerTimer = window.setTimeout(() => { hud.banner.hidden = true; }, holdMs);
  }
}

function revealAround(x, y) {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > 3) continue;
      const cx = x + dx;
      const cy = y + dy;
      if (cx < 0 || cy < 0 || cx >= state.maze.cols || cy >= state.maze.rows) continue;
      state.explored[cellIndex(state.maze, cx, cy)] = 1;
    }
  }
}

function exploredPercent() {
  let seen = 0;
  for (const v of state.explored) seen += v;
  return Math.round((seen / state.explored.length) * 100);
}

function loadLevel(index, announce = true) {
  const built = buildLevel(index);
  state.levelIndex = index;
  state.spec = built.spec;
  state.maze = built.maze;
  state.start = built.start;
  state.exit = built.exit;
  state.keyCell = built.keyCell;
  state.fireflies = built.fireflies;
  state.explored = new Uint8Array(state.maze.cols * state.maze.rows);
  state.visited = new Uint8Array(state.maze.cols * state.maze.rows);
  state.player = {
    x: built.start.x, y: built.start.y, px: built.start.x, py: built.start.y,
    face: 1, moving: false, stepPhase: 0,
  };
  state.hasKey = false;
  state.steps = 0;
  state.elapsedMs = 0;
  state.started = false;
  state.finished = false;
  state.paused = false;
  state.desiredDir = null;
  state.walkPath = [];
  state.pathPreview = [];
  state.particles = [];
  const speed = built.spec.guardianSpeed;
  state.guardian = {
    x: built.patrolA.x, y: built.patrolA.y, px: built.patrolA.x, py: built.patrolA.y,
    active: speed > 0, path: [], leg: 0, from: built.patrolA, to: built.patrolB, speed,
  };
  if (state.guardian.active) {
    state.guardian.path = findPath(state.maze, built.patrolA, built.patrolB) ?? [];
  }
  state.visited[cellIndex(state.maze, built.start.x, built.start.y)] = 1;
  revealAround(built.start.x, built.start.y);
  hud.overlay.hidden = true;
  overlayMode = null;
  if (announce) {
    showBanner(`Level ${index + 1} · ${built.spec.name} — find the golden KEY, then the EXIT gate`);
  }
  refreshHud(true);
}

function burst(cellX, cellY, color, count = 16) {
  if (!state.geo) return;
  const { cell, ox, oy } = state.geo;
  const cx = ox + (cellX + 0.5) * cell;
  const cy = oy + (cellY + 0.5) * cell;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    state.particles.push({
      x: cx, y: cy, vx: Math.cos(angle) * (30 + (i % 5) * 14),
      vy: Math.sin(angle) * (30 + (i % 5) * 14) - 22,
      size: 2 + (i % 3), life: 1, color,
    });
  }
}

function onEnterCell(x, y) {
  state.visited[cellIndex(state.maze, x, y)] = 1;
  revealAround(x, y);
  for (const fly of state.fireflies) {
    if (!fly.taken && fly.x === x && fly.y === y) {
      fly.taken = true;
      const caught = state.fireflies.filter((f) => f.taken).length;
      soundFirefly(caught);
      burst(x, y, '#c6ff8a', 14);
      showBanner(`✦ Firefly ${caught} of ${state.fireflies.length} — stars grow brighter`, 1600);
    }
  }
  if (!state.hasKey && state.keyCell.x === x && state.keyCell.y === y) {
    state.hasKey = true;
    soundKey();
    burst(x, y, '#ffcf4d', 24);
    showBanner('🗝 Golden key taken — the EXIT gate stands open!', 3000);
  }
  if (state.exit.x === x && state.exit.y === y) {
    if (state.hasKey) finishLevel();
    else {
      soundLocked();
      showBanner('🔒 The gate is locked — fetch the golden KEY first', 2600);
    }
  }
}

function finishLevel() {
  state.finished = true;
  state.walkPath = [];
  state.desiredDir = null;
  soundWin();
  burst(state.exit.x, state.exit.y, '#ffd98a', 36);
  saveBest(state.levelIndex, state.elapsedMs);
  const caught = state.fireflies.filter((f) => f.taken).length;
  const stars = starsFor(
    state.spec, state.elapsedMs / 1000, state.steps, caught, state.fireflies.length,
  );
  const last = state.levelIndex >= LEVELS.length - 1;
  hud.cardTitle.textContent = last ? '🏮 The whole garden, escaped!' : 'You found the way out!';
  hud.cardStars.textContent = '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars);
  hud.cardText.textContent = last
    ? 'Three gardens, one lantern, and the evening street beyond the gate. Play again for a faster, brighter run.'
    : `${state.spec.name} behind you — ${LEVELS[state.levelIndex + 1].name} waits, bigger and darker.`;
  hud.cardTime.textContent = formatTime(state.elapsedMs);
  hud.cardSteps.textContent = String(state.steps);
  hud.cardFlies.textContent = `${caught} / ${state.fireflies.length}`;
  hud.cardButton.textContent = last ? '↺ Play again from Level 1' : `Next level: ${LEVELS[state.levelIndex + 1].name} →`;
  overlayMode = 'win';
  window.setTimeout(() => { hud.overlay.hidden = false; }, state.frozen ? 0 : 650);
  refreshHud(true);
}

function guardianTouch(now) {
  if (now < state.invulnUntil || state.finished) return;
  state.invulnUntil = now + 2200;
  state.elapsedMs += 5000;
  state.player.x = state.start.x;
  state.player.y = state.start.y;
  state.player.px = state.start.x;
  state.player.py = state.start.y;
  state.player.moving = false;
  state.walkPath = [];
  state.desiredDir = null;
  soundGuardian();
  burst(state.start.x, state.start.y, '#b18cff', 20);
  showBanner('👁 The guardian caught you — back to START, +5s', 3000);
}

function tryStep(dir) {
  const p = state.player;
  const match = DIRS.find((d) => d.dx === dir.dx && d.dy === dir.dy);
  if (!match) return false;
  if (dir.dx !== 0) p.face = dir.dx;
  if (!canWalk(state.maze, p.x, p.y, match)) {
    soundBump();
    return false;
  }
  p.x += dir.dx;
  p.y += dir.dy;
  p.moving = true;
  state.steps += 1;
  state.started = true;
  state.altStep = !state.altStep;
  soundStep(state.altStep);
  onEnterCell(p.x, p.y);
  return true;
}

function updatePlayer(dt) {
  const p = state.player;
  if (state.finished || state.paused) return;
  if (!p.moving) {
    if (state.walkPath.length > 0) {
      const next = state.walkPath[0];
      const dir = { dx: Math.sign(next.x - p.x), dy: Math.sign(next.y - p.y) };
      if (tryStep(dir)) state.walkPath.shift();
      else state.walkPath = [];
    } else if (state.desiredDir) {
      tryStep(state.desiredDir);
    }
  }
  if (p.moving) {
    const move = PLAYER_SPEED * dt;
    const dx = p.x - p.px;
    const dy = p.y - p.py;
    const dist = Math.hypot(dx, dy);
    p.stepPhase += dt * 16;
    if (dist <= move) {
      p.px = p.x;
      p.py = p.y;
      p.moving = false;
    } else {
      p.px += (dx / dist) * move;
      p.py += (dy / dist) * move;
    }
  }
}

function updateGuardian(dt, now) {
  const g = state.guardian;
  if (!g.active || state.paused || state.finished || !state.started) return;
  if (g.path.length === 0) {
    const swap = g.from;
    g.from = g.to;
    g.to = swap;
    g.path = findPath(state.maze, { x: g.x, y: g.y }, g.to) ?? [];
    if (g.path.length === 0) return;
  }
  const target = g.path[0];
  const dx = target.x - g.px;
  const dy = target.y - g.py;
  const dist = Math.hypot(dx, dy);
  const move = g.speed * dt;
  if (dist <= move) {
    g.px = target.x;
    g.py = target.y;
    g.x = target.x;
    g.y = target.y;
    g.path.shift();
  } else {
    g.px += (dx / dist) * move;
    g.py += (dy / dist) * move;
  }
  const p = state.player;
  if (Math.hypot(p.px - g.px, p.py - g.py) < 0.42) guardianTouch(now);
}

function updateParticles(dt) {
  for (const dot of state.particles) {
    dot.x += dot.vx * dt;
    dot.y += dot.vy * dt;
    dot.vy += 130 * dt;
    dot.life -= dt * 1.5;
  }
  state.particles = state.particles.filter((dot) => dot.life > 0);
}

const hudCache = {};
function setText(node, key, value) {
  if (hudCache[key] !== value) {
    hudCache[key] = value;
    node.innerHTML = value;
  }
}

function refreshHud(force = false) {
  if (force) for (const key of Object.keys(hudCache)) delete hudCache[key];
  const caught = state.fireflies.filter((f) => f.taken).length;
  setText(hud.level, 'level', `${state.levelIndex + 1} / ${LEVELS.length}`);
  setText(hud.time, 'time', formatTime(state.elapsedMs));
  setText(hud.steps, 'steps', String(state.steps));
  setText(hud.flies, 'flies', `${caught}<small> / ${state.fireflies.length}</small>`);
  setText(hud.key, 'key', state.hasKey ? '🗝 held' : '🗝 —');
  const best = readBest(state.levelIndex);
  setText(hud.best, 'best', best === null ? '—' : formatTime(best));
  setText(hud.mapNote, 'map', `Explored ${exploredPercent()}% · ★ is the exit gate · amber dot is you`);
  setText(hud.foot, 'foot', `Level ${state.levelIndex + 1} · ${state.spec.name} (${state.spec.subtitle}) · par ${formatTime(state.spec.parSeconds * 1000)} / ${state.spec.parSteps} steps`);
}

function togglePause() {
  if (state.finished) return;
  state.paused = !state.paused;
  el('btnPause').textContent = state.paused ? '▶ Resume' : '❚❚ Pause';
}

function showHelp() {
  hud.cardTitle.textContent = 'How to walk the garden';
  hud.cardStars.textContent = '🏮';
  hud.cardText.innerHTML =
    'Walk with <b>W A S D</b> or the <b>arrow keys</b>, or <b>click</b> any corridor and the bearer ' +
    'pathfinds there (hover previews the route). Take the <b>golden key</b> to open the glowing ' +
    '<b>EXIT</b> gate. Fireflies earn stars; the violet guardian sends you back to START with +5s. ' +
    'The map fills in as you explore. Beat par time and par steps for two stars, and gather most ' +
    'fireflies for three. <b>R</b> restarts, <b>P</b> pauses, <b>M</b> mutes, <b>1–3</b> pick a level.';
  hud.cardTime.textContent = formatTime(state.elapsedMs);
  hud.cardSteps.textContent = String(state.steps);
  hud.cardFlies.textContent = `${state.fireflies.filter((f) => f.taken).length} / ${state.fireflies.length}`;
  hud.cardButton.textContent = 'Back to the garden';
  overlayMode = 'help';
  hud.overlay.hidden = false;
}

function confirmCard() {
  if (overlayMode === 'help') {
    hud.overlay.hidden = true;
    overlayMode = null;
  } else if (overlayMode === 'win') {
    const next = state.levelIndex >= LEVELS.length - 1 ? 0 : state.levelIndex + 1;
    loadLevel(next);
  }
}

bindInput({
  canvas: stage,
  geometry: () => state.geo,
  onDirection(dir) {
    if (state.paused || state.finished) return;
    state.walkPath = [];
    state.desiredDir = dir;
  },
  onRelease(dir) {
    state.desiredDir = dir;
  },
  onRestart() { soundClick(); loadLevel(state.levelIndex); },
  onPause() { togglePause(); },
  onHelp() { showHelp(); },
  onMute() {
    const muted = toggleMute();
    el('btnSound').textContent = muted ? '♪ Sound off' : '♪ Sound on';
  },
  onConfirm() { confirmCard(); },
  onPickLevel(n) { loadLevel(n - 1); },
  onClickCell(cell) {
    if (state.paused || state.finished) return;
    if (cell.x >= state.maze.cols || cell.y >= state.maze.rows) return;
    const from = { x: state.player.x, y: state.player.y };
    const path = findPath(state.maze, from, cell);
    if (path && path.length > 0) {
      state.desiredDir = null;
      state.walkPath = path;
      soundClick();
    }
  },
  onHoverCell(cell) {
    if (!cell || state.finished || cell.x >= state.maze.cols || cell.y >= state.maze.rows) {
      state.pathPreview = [];
      return;
    }
    const from = { x: state.player.x, y: state.player.y };
    state.pathPreview = findPath(state.maze, from, cell) ?? [];
  },
});
el('btnRestart').addEventListener('click', () => loadLevel(state.levelIndex));
el('btnPause').addEventListener('click', togglePause);
el('btnSound').addEventListener('click', () => {
  const muted = toggleMute();
  el('btnSound').textContent = muted ? '♪ Sound off' : '♪ Sound on';
});
hud.cardButton.addEventListener('click', confirmCard);

const shotParam = new URLSearchParams(window.location.search).get('shot');
loadLevel(0, false);
if (shotParam) {
  state.frozen = true;
  applyShot(Number(shotParam), {
    state, loadLevel, revealAround, showBanner, finishLevel, refreshHud,
  });
  refreshHud(true);
} else {
  showBanner('Level 1 · Taman Kecil — find the golden KEY, then the EXIT gate');
}

let lastNow = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  const renderNow = state.frozen ? 123456 : now;
  if (!state.frozen) {
    if (state.started && !state.finished && !state.paused) state.elapsedMs += dt * 1000;
    updatePlayer(dt);
    updateGuardian(dt, now);
    updateParticles(dt);
    refreshHud();
  }
  drawStage(stageCtx, state, renderNow);
  drawMinimap(mapCtx, state, renderNow);
  window.requestAnimationFrame(frame);
}
window.requestAnimationFrame(frame);

// A small handle for play-testing the garden from the console.
window.__labirin = {
  state,
  loadLevel,
  step(dx, dy) { state.desiredDir = { dx, dy }; },
  walkTo(x, y) {
    state.walkPath = findPath(state.maze, { x: state.player.x, y: state.player.y }, { x, y }) ?? [];
  },
  isMuted,
};
