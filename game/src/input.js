// Keyboard and mouse: arrows/WASD walk, a click pathfinds to that corridor,
// and the single-letter keys restart, pause, help and mute.

const KEY_DIRS = {
  ArrowUp: { dx: 0, dy: -1 },
  ArrowDown: { dx: 0, dy: 1 },
  ArrowLeft: { dx: -1, dy: 0 },
  ArrowRight: { dx: 1, dy: 0 },
  w: { dx: 0, dy: -1 },
  s: { dx: 0, dy: 1 },
  a: { dx: -1, dy: 0 },
  d: { dx: 1, dy: 0 },
  W: { dx: 0, dy: -1 },
  S: { dx: 0, dy: 1 },
  A: { dx: -1, dy: 0 },
  D: { dx: 1, dy: 0 },
};

export function bindInput(handlers) {
  const held = new Set();
  window.addEventListener('keydown', (event) => {
    const dir = KEY_DIRS[event.key];
    if (dir) {
      event.preventDefault();
      if (!event.repeat) {
        held.add(event.key);
        handlers.onDirection(dir);
      }
      return;
    }
    const key = event.key.toLowerCase();
    if (key === 'r') handlers.onRestart();
    else if (key === 'p' || key === ' ') { event.preventDefault(); handlers.onPause(); }
    else if (key === 'h') handlers.onHelp();
    else if (key === 'm') handlers.onMute();
    else if (key === 'enter') handlers.onConfirm();
    else if (key === '1' || key === '2' || key === '3') handlers.onPickLevel(Number(key));
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.key);
    if (KEY_DIRS[event.key]) handlers.onRelease(heldDirection(held));
  });
  const canvas = handlers.canvas;
  canvas.addEventListener('click', (event) => {
    const cell = eventCell(canvas, event, handlers.geometry());
    if (cell) handlers.onClickCell(cell);
  });
  canvas.addEventListener('mousemove', (event) => {
    const cell = eventCell(canvas, event, handlers.geometry());
    handlers.onHoverCell(cell);
  });
  canvas.addEventListener('mouseleave', () => handlers.onHoverCell(null));
}

function heldDirection(held) {
  let last = null;
  for (const key of held) last = KEY_DIRS[key];
  return last;
}

function eventCell(canvas, event, geo) {
  if (!geo) return null;
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  const cx = Math.floor((x - geo.ox) / geo.cell);
  const cy = Math.floor((y - geo.oy) / geo.cell);
  if (cx < 0 || cy < 0) return null;
  return { x: cx, y: cy };
}
