// Drawing the dusk garden: hedge walls, sandstone corridors, the lantern
// bearer's glow, fireflies, the golden key, the violet guardian and the
// exit gate — plus the parchment minimap that fills in as you explore.
import { DIRS, canWalk, cellIndex } from './maze.js';
import { cellHash } from './rng.js';

export function boardGeometry(maze, width, height) {
  const pad = 16;
  const cell = Math.min((width - pad * 2) / maze.cols, (height - pad * 2) / maze.rows);
  const w = cell * maze.cols;
  const h = cell * maze.rows;
  return { cell, ox: (width - w) / 2, oy: (height - h) / 2, w, h };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, width, height) {
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#5b2d57');
  grad.addColorStop(0.45, '#35224e');
  grad.addColorStop(1, '#1d1533');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  // Early stars over the garden wall.
  for (let i = 0; i < 90; i++) {
    const x = cellHash(i, 7, 31) * width;
    const y = cellHash(i, 13, 47) * height * 0.5;
    ctx.fillStyle = `rgba(255,240,200,${0.25 + cellHash(i, 3, 9) * 0.55})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // A low dusk moon, top right.
  const mx = width - 52;
  const my = 44;
  const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 64);
  glow.addColorStop(0, 'rgba(255,224,160,0.55)');
  glow.addColorStop(1, 'rgba(255,224,160,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx - 64, my - 64, 128, 128);
  ctx.fillStyle = '#ffe9b8';
  ctx.beginPath();
  ctx.arc(mx, my, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(230,190,130,0.5)';
  ctx.beginPath();
  ctx.arc(mx - 6, my - 4, 3.4, 0, Math.PI * 2);
  ctx.arc(mx + 5, my + 7, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawHedgeAndFloor(ctx, state, geo) {
  const { maze } = state;
  const { cell, ox, oy } = geo;
  // Hedge bed the whole maze is planted in.
  const bed = ctx.createLinearGradient(ox, oy, ox, oy + geo.h);
  bed.addColorStop(0, '#1e4d3a');
  bed.addColorStop(1, '#123527');
  ctx.fillStyle = bed;
  roundRect(ctx, ox - 7, oy - 7, geo.w + 14, geo.h + 14, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,120,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Leaf speckle over the hedge; the corridors painted next cover their share.
  for (let i = 0; i < maze.cols * maze.rows * 7; i++) {
    const x = ox + cellHash(i, 21, 5) * geo.w;
    const y = oy + cellHash(i, 33, 11) * geo.h;
    const tone = cellHash(i, 5, 77);
    ctx.fillStyle = tone > 0.72 ? 'rgba(126,204,140,0.5)' : 'rgba(46,120,84,0.55)';
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + tone * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sandstone corridors: each cell plus a bridge through every open wall.
  const inset = Math.max(3.5, cell * 0.17);
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const px = ox + x * cell;
      const py = oy + y * cell;
      const warm = (x + y) % 2 === 0;
      ctx.fillStyle = warm ? '#eac794' : '#e0b67f';
      roundRect(ctx, px + inset, py + inset, cell - inset * 2, cell - inset * 2, cell * 0.18);
      ctx.fill();
      for (const dir of DIRS) {
        if (!canWalk(maze, x, y, dir)) continue;
        ctx.fillStyle = warm ? '#eac794' : '#e0b67f';
        if (dir.dx === 1) ctx.fillRect(px + cell - inset, py + inset, inset * 2, cell - inset * 2);
        if (dir.dy === 1) ctx.fillRect(px + inset, py + cell - inset, cell - inset * 2, inset * 2);
      }
      // A pebble or grass tuft here and there, fixed by the cell hash.
      const h = cellHash(x, y, 101);
      if (h > 0.82) {
        ctx.fillStyle = 'rgba(120,90,55,0.5)';
        ctx.beginPath();
        ctx.arc(px + cell * (0.25 + h * 0.4), py + cell * 0.72, cell * 0.06, 0, Math.PI * 2);
        ctx.fill();
      } else if (h < 0.1) {
        ctx.strokeStyle = 'rgba(70,140,90,0.8)';
        ctx.lineWidth = 1.6;
        const gx = px + cell * 0.3;
        const gy = py + cell * 0.78;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx - 3, gy - cell * 0.22);
        ctx.moveTo(gx + 3, gy);
        ctx.lineTo(gx + 5, gy - cell * 0.26);
        ctx.stroke();
      }
    }
  }
  // Explored trail: a soft amber wash where the bearer has already walked.
  ctx.fillStyle = 'rgba(255,170,70,0.16)';
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (!state.visited[cellIndex(maze, x, y)]) continue;
      ctx.beginPath();
      ctx.arc(ox + (x + 0.5) * cell, oy + (y + 0.5) * cell, cell * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPathPreview(ctx, state, geo) {
  const path = state.pathPreview;
  if (!path || path.length === 0) return;
  const { cell, ox, oy } = geo;
  ctx.fillStyle = 'rgba(255,140,40,0.85)';
  for (const step of path) {
    ctx.beginPath();
    ctx.arc(ox + (step.x + 0.5) * cell, oy + (step.y + 0.5) * cell, Math.max(2.4, cell * 0.09), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFireflies(ctx, state, geo, now) {
  const { cell, ox, oy } = geo;
  for (const fly of state.fireflies) {
    if (fly.taken) continue;
    const bob = Math.sin(now / 380 + fly.phase) * cell * 0.09;
    const x = ox + (fly.x + 0.5) * cell;
    const y = oy + (fly.y + 0.5) * cell + bob;
    const pulse = 0.75 + 0.25 * Math.sin(now / 260 + fly.phase * 2);
    const glow = ctx.createRadialGradient(x, y, 1, x, y, cell * 0.62 * pulse);
    glow.addColorStop(0, 'rgba(190,255,140,0.85)');
    glow.addColorStop(1, 'rgba(190,255,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - cell, y - cell, cell * 2, cell * 2);
    ctx.fillStyle = '#eaffb0';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(2.6, cell * 0.11), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(x - cell * 0.11, y - cell * 0.09, cell * 0.09, cell * 0.035, -0.6, 0, Math.PI * 2);
    ctx.ellipse(x + cell * 0.11, y - cell * 0.09, cell * 0.09, cell * 0.035, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a7a1e';
    ctx.beginPath();
    ctx.arc(x, y - cell * 0.1, Math.max(1.8, cell * 0.055), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKey(ctx, state, geo, now) {
  if (state.hasKey) return;
  const { cell, ox, oy } = geo;
  const x = ox + (state.keyCell.x + 0.5) * cell;
  const y = oy + (state.keyCell.y + 0.5) * cell + Math.sin(now / 420) * cell * 0.06;
  const glow = ctx.createRadialGradient(x, y, 1, x, y, cell * 0.85);
  glow.addColorStop(0, 'rgba(255,205,70,0.8)');
  glow.addColorStop(1, 'rgba(255,205,70,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - cell, y - cell, cell * 2, cell * 2);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.strokeStyle = '#c07f00';
  ctx.lineWidth = Math.max(3.4, cell * 0.13);
  ctx.beginPath();
  ctx.arc(-cell * 0.16, 0, cell * 0.17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(cell * 0.42, 0);
  ctx.moveTo(cell * 0.3, 0);
  ctx.lineTo(cell * 0.3, cell * 0.18);
  ctx.moveTo(cell * 0.42, 0);
  ctx.lineTo(cell * 0.42, cell * 0.24);
  ctx.stroke();
  ctx.restore();
  ctx.font = `bold ${Math.max(10, cell * 0.3)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = 'rgba(255,240,200,0.9)';
  ctx.strokeText('KEY', x, y + cell * 0.52);
  ctx.fillStyle = '#7a4d00';
  ctx.fillText('KEY', x, y + cell * 0.52);
}

function drawExitGate(ctx, state, geo, now) {
  const { cell, ox, oy } = geo;
  const x = ox + state.exit.x * cell;
  const y = oy + state.exit.y * cell;
  const cx = x + cell / 2;
  const pulse = 0.8 + 0.2 * Math.sin(now / 340);
  const glow = ctx.createRadialGradient(cx, y + cell / 2, 2, cx, y + cell / 2, cell * 1.5 * pulse);
  glow.addColorStop(0, state.hasKey ? 'rgba(255,220,110,0.95)' : 'rgba(255,190,80,0.6)');
  glow.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - cell, y - cell, cell * 3, cell * 3);
  // Stone arch with two lantern posts.
  ctx.fillStyle = '#8d7bb8';
  roundRect(ctx, x + cell * 0.08, y + cell * 0.16, cell * 0.16, cell * 0.8, 3);
  ctx.fill();
  roundRect(ctx, x + cell * 0.76, y + cell * 0.16, cell * 0.16, cell * 0.8, 3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, y + cell * 0.3, cell * 0.42, Math.PI, 0);
  ctx.lineWidth = cell * 0.17;
  ctx.strokeStyle = '#a48fd0';
  ctx.stroke();
  // Doors: shut and barred without the key, swung wide with it.
  if (state.hasKey) {
    ctx.fillStyle = '#fff0bc';
    roundRect(ctx, x + cell * 0.26, y + cell * 0.3, cell * 0.48, cell * 0.66, cell * 0.2);
    ctx.fill();
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(x + cell * 0.2, y + cell * 0.34, cell * 0.09, cell * 0.62);
    ctx.fillRect(x + cell * 0.71, y + cell * 0.34, cell * 0.09, cell * 0.62);
  } else {
    ctx.fillStyle = '#6b4423';
    roundRect(ctx, x + cell * 0.26, y + cell * 0.3, cell * 0.48, cell * 0.66, cell * 0.16);
    ctx.fill();
    ctx.strokeStyle = '#3f2812';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, y + cell * 0.32);
    ctx.lineTo(cx, y + cell * 0.94);
    ctx.stroke();
    ctx.fillStyle = '#ffbe2e';
    ctx.beginPath();
    ctx.arc(cx, y + cell * 0.62, cell * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a4d00';
    ctx.fillRect(cx - 1.6, y + cell * 0.6, 3.2, cell * 0.12);
  }
  // The word every lost walker is looking for, on a dark pill under the arch.
  const label = state.hasKey ? '★ EXIT OPEN ★' : '★ EXIT ★';
  const fontPx = Math.max(13, cell * 0.4);
  ctx.font = `bold ${fontPx}px Georgia, serif`;
  ctx.textAlign = 'center';
  const labelW = ctx.measureText(label).width + 18;
  const labelY = y + cell * 1.02;
  ctx.fillStyle = 'rgba(32,18,54,0.92)';
  roundRect(ctx, cx - labelW / 2, labelY - fontPx * 0.95, labelW, fontPx * 1.35, fontPx * 0.6);
  ctx.fill();
  ctx.strokeStyle = '#ffcf87';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(label, cx, labelY + fontPx * 0.12);
}

function drawStartMark(ctx, state, geo) {
  const { cell, ox, oy } = geo;
  const x = ox + (state.start.x + 0.5) * cell;
  const y = oy + (state.start.y + 0.5) * cell;
  ctx.strokeStyle = 'rgba(122,77,0,0.65)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(x, y, cell * 0.34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#7a4d00';
  ctx.font = `bold ${Math.max(9, cell * 0.26)}px Georgia, serif`;
  ctx.textAlign = 'center';
  const labelY = state.start.y >= state.maze.rows - 1 ? y - cell * 0.44 : y + cell * 0.62;
  ctx.fillText('START', Math.max(x, ox + cell * 0.72), labelY);
}

function drawGuardian(ctx, state, geo, now) {
  const g = state.guardian;
  if (!g.active) return;
  const { cell, ox, oy } = geo;
  const x = ox + (g.px + 0.5) * cell;
  const y = oy + (g.py + 0.5) * cell + Math.sin(now / 300) * cell * 0.05;
  const glow = ctx.createRadialGradient(x, y, 1, x, y, cell * 0.95);
  glow.addColorStop(0, 'rgba(150,90,255,0.55)');
  glow.addColorStop(1, 'rgba(150,90,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - cell, y - cell, cell * 2, cell * 2);
  ctx.fillStyle = '#4b2a7a';
  ctx.beginPath();
  ctx.arc(x, y - cell * 0.08, cell * 0.3, Math.PI, 0);
  ctx.lineTo(x + cell * 0.3, y + cell * 0.3);
  for (let i = 0; i < 4; i++) {
    const wx = x + cell * 0.3 - (i + 0.5) * cell * 0.15;
    ctx.lineTo(wx, y + cell * (i % 2 === 0 ? 0.16 : 0.34));
  }
  ctx.lineTo(x - cell * 0.3, y + cell * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e9d5ff';
  ctx.beginPath();
  ctx.arc(x - cell * 0.11, y - cell * 0.1, cell * 0.055, 0, Math.PI * 2);
  ctx.arc(x + cell * 0.11, y - cell * 0.1, cell * 0.055, 0, Math.PI * 2);
  ctx.fill();
}

function drawBearer(ctx, state, geo, now) {
  const p = state.player;
  const { cell, ox, oy } = geo;
  const x = ox + (p.px + 0.5) * cell;
  const bob = p.moving ? Math.abs(Math.sin(p.stepPhase)) * cell * 0.07 : Math.sin(now / 520) * cell * 0.02;
  const y = oy + (p.py + 0.5) * cell - bob;
  // Lantern light spilling over the nearby hedge.
  const flicker = 0.92 + 0.08 * Math.sin(now / 90) * Math.sin(now / 57);
  const glow = ctx.createRadialGradient(x, y, 2, x, y, cell * 2.5 * flicker);
  glow.addColorStop(0, 'rgba(255,196,86,0.5)');
  glow.addColorStop(0.55, 'rgba(255,170,70,0.18)');
  glow.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - cell * 3, y - cell * 3, cell * 6, cell * 6);
  // Shadow, cloak, head, and the lantern held out toward the facing side.
  ctx.fillStyle = 'rgba(30,18,40,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + cell * 0.36, cell * 0.26, cell * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c7512f';
  ctx.beginPath();
  ctx.moveTo(x, y - cell * 0.34);
  ctx.quadraticCurveTo(x + cell * 0.34, y + cell * 0.05, x + cell * 0.27, y + cell * 0.38);
  ctx.lineTo(x - cell * 0.27, y + cell * 0.38);
  ctx.quadraticCurveTo(x - cell * 0.34, y + cell * 0.05, x, y - cell * 0.34);
  ctx.fill();
  ctx.fillStyle = '#a03d21';
  ctx.beginPath();
  ctx.moveTo(x, y - cell * 0.34);
  ctx.quadraticCurveTo(x + cell * 0.2, y, x + cell * 0.14, y + cell * 0.38);
  ctx.lineTo(x - cell * 0.05, y + cell * 0.38);
  ctx.quadraticCurveTo(x - cell * 0.12, y, x, y - cell * 0.34);
  ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(x, y - cell * 0.3, cell * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5b3a1e';
  ctx.beginPath();
  ctx.arc(x, y - cell * 0.38, cell * 0.18, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - cell * 0.24, y - cell * 0.4, cell * 0.48, cell * 0.07);
  const lx = x + p.face * cell * 0.34;
  const ly = y + cell * 0.08;
  ctx.strokeStyle = '#5b3a1e';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + p.face * cell * 0.14, y + cell * 0.02);
  ctx.lineTo(lx, ly - cell * 0.1);
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  roundRect(ctx, lx - cell * 0.1, ly - cell * 0.1, cell * 0.2, cell * 0.26, 3);
  ctx.fill();
  ctx.strokeStyle = '#7a4d00';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(lx, ly + cell * 0.03, cell * 0.055, 0, Math.PI * 2);
  ctx.fill();
  // A clear ring so the eye finds the bearer at a glance.
  ctx.strokeStyle = 'rgba(255,220,140,0.9)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(x, y + cell * 0.02, cell * 0.46, 0, Math.PI * 2);
  ctx.stroke();
}

function drawParticles(ctx, state) {
  for (const dot of state.particles) {
    ctx.fillStyle = dot.color;
    ctx.globalAlpha = Math.max(0, dot.life);
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, dot.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawStage(ctx, state, now) {
  const { width, height } = ctx.canvas;
  const geo = boardGeometry(state.maze, width, height);
  state.geo = geo;
  drawSky(ctx, width, height);
  drawHedgeAndFloor(ctx, state, geo);
  drawStartMark(ctx, state, geo);
  drawPathPreview(ctx, state, geo);
  drawExitGate(ctx, state, geo, now);
  drawKey(ctx, state, geo, now);
  drawFireflies(ctx, state, geo, now);
  drawGuardian(ctx, state, geo, now);
  drawBearer(ctx, state, geo, now);
  drawParticles(ctx, state);
  if (state.paused && !state.finished) {
    ctx.fillStyle = 'rgba(16,10,34,0.55)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('❚❚ PAUSED', width / 2, height / 2 - 8);
    ctx.font = 'italic 20px Georgia, serif';
    ctx.fillStyle = '#f6e7c8';
    ctx.fillText('Press P to keep walking the garden', width / 2, height / 2 + 30);
  }
}

// The parchment map: dark where you have never been, sand and hedge where
// you have, with the bearer, the key and the exit star marked.
export function drawMinimap(ctx, state, now) {
  const { width, height } = ctx.canvas;
  const { maze } = state;
  ctx.fillStyle = '#191233';
  ctx.fillRect(0, 0, width, height);
  const pad = 8;
  const cell = Math.min((width - pad * 2) / maze.cols, (height - pad * 2) / maze.rows);
  const ox = (width - cell * maze.cols) / 2;
  const oy = (height - cell * maze.rows) / 2;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const seen = state.explored[cellIndex(maze, x, y)] === 1;
      const px = ox + x * cell;
      const py = oy + y * cell;
      ctx.fillStyle = seen ? '#e3bd85' : '#241a45';
      ctx.fillRect(px, py, cell, cell);
      if (!seen) {
        ctx.fillStyle = 'rgba(120,95,190,0.25)';
        ctx.fillRect(px + cell * 0.4, py + cell * 0.4, 2, 2);
        continue;
      }
      ctx.strokeStyle = '#1e4d3a';
      ctx.lineWidth = Math.max(2, cell * 0.24);
      ctx.beginPath();
      for (const dir of DIRS) {
        if (canWalk(maze, x, y, dir)) continue;
        if (dir.name === 'north') { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
        if (dir.name === 'south') { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
        if (dir.name === 'west') { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
        if (dir.name === 'east') { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
      }
      ctx.stroke();
    }
  }
  const dot = (cellPos, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (cellPos.x + 0.5) * cell, oy + (cellPos.y + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const fly of state.fireflies) {
    if (!fly.taken && state.explored[cellIndex(maze, fly.x, fly.y)]) dot(fly, '#9fe870', Math.max(1.8, cell * 0.14));
  }
  if (!state.hasKey && state.explored[cellIndex(maze, state.keyCell.x, state.keyCell.y)]) {
    dot(state.keyCell, '#ffbe2e', Math.max(3, cell * 0.26));
  }
  if (state.guardian.active && state.explored[cellIndex(maze, state.guardian.x, state.guardian.y)]) {
    dot(state.guardian, '#a678ff', Math.max(3, cell * 0.26));
  }
  // Exit star, always marked: the way out is worth finding.
  const ex = ox + (state.exit.x + 0.5) * cell;
  const ey = oy + (state.exit.y + 0.5) * cell;
  const R = Math.max(6, cell * 0.52) * (0.9 + 0.1 * Math.sin(now / 300));
  ctx.fillStyle = '#ffd23e';
  ctx.strokeStyle = '#7a4d00';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? R : R * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = ex + Math.cos(a) * r;
    const py = ey + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Bearer: amber dot with a white ring.
  const bx = ox + (state.player.px + 0.5) * cell;
  const by = oy + (state.player.py + 0.5) * cell;
  ctx.fillStyle = '#ff8c28';
  ctx.beginPath();
  ctx.arc(bx, by, Math.max(3.6, cell * 0.3), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
}
