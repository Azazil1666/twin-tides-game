// TWIN TIDES — HUD, map and victory screens.
// Bright navy / teal / gold, chunky bold type, built to stay readable
// when the whole frame is shrunk to a ~200px-wide thumbnail: the found /
// remain count and the timer are deliberately oversized.

import { TITLE, TOTAL_SCENES, DIFFS_PER_SCENE, WORLDS, LAYOUT } from './config.js';
import { roundRectPath } from './paint.js';

// ---------------------------------------------------------------- palette
const NAVY = '#062a4a';
const NAVY_DEEP = '#041c33';
const TEAL = '#0e7c86';
const TEAL_BRIGHT = '#19c2c2';
const GOLD = '#ffc93c';
const AMBER = '#ff9f1c';
const RED = '#ff4d4d';
const CREAM = '#fff6e0';
const DIM = '#9fd8dc';

const FONT = '"Arial Black", Arial, Helvetica, sans-serif';

function font(weight, size) {
  return `${weight} ${size}px ${FONT}`;
}

function canvasW(ctx) {
  return (ctx.canvas && ctx.canvas.width) || (LAYOUT && LAYOUT.W) || 1280;
}
function canvasH(ctx) {
  return (ctx.canvas && ctx.canvas.height) || (LAYOUT && LAYOUT.H) || 720;
}

// Panel geometry: trust LAYOUT when it carries panel rects (several shapes
// tolerated), otherwise fall back to the standard twin-panel arrangement.
function panels(ctx) {
  const L = LAYOUT || {};
  const pick = (r) =>
    r && typeof r.x === 'number' && typeof r.w === 'number'
      ? { x: r.x, y: r.y ?? 124, w: r.w, h: r.h ?? 486 }
      : null;
  let left = pick(L.left) || pick(L.panelLeft) || pick(L.leftPanel);
  let right = pick(L.right) || pick(L.panelRight) || pick(L.rightPanel);
  if ((!left || !right) && Array.isArray(L.panels) && L.panels.length >= 2) {
    left = left || pick(L.panels[0]);
    right = right || pick(L.panels[1]);
  }
  if (left && right) return { left, right };
  const W = canvasW(ctx);
  const margin = 24;
  const gap = 24;
  const w = Math.floor((W - margin * 2 - gap) / 2);
  return {
    left: { x: margin, y: 124, w, h: 486 },
    right: { x: margin + w + gap, y: 124, w, h: 486 },
  };
}

function worldName(w, i) {
  if (typeof w === 'string') return w;
  if (w && typeof w.name === 'string') return w.name;
  if (w && typeof w.title === 'string') return w.title;
  return `WORLD ${i + 1}`;
}

// State-shape tolerance: main.js keeps found/cleared as Sets (plus numeric
// aliases); older callers may pass plain numbers or arrays. Never render a
// Set directly — that produced "FOUND [object Set]/16 · NaN REMAIN".
function countOf(value, alias) {
  if (typeof alias === 'number' && Number.isFinite(alias)) return alias;
  if (value instanceof Set) return value.size;
  if (Array.isArray(value)) return value.length;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}
function foundCountOf(state) {
  return countOf(state.found, state.foundCount);
}
function clearedCountOf(state) {
  return countOf(state.cleared, state.clearedCount);
}
function clearedSetOf(state) {
  if (state.clearedSet instanceof Set) return state.clearedSet;
  if (Array.isArray(state.clearedSet)) return new Set(state.clearedSet);
  if (state.cleared instanceof Set) return state.cleared;
  if (Array.isArray(state.cleared)) return new Set(state.cleared);
  return new Set();
}
function stateWorldName(state) {
  return state.worldName || state.world?.name || state.scene?.world?.name || '';
}
// Shrink font size until text fits maxW; returns the size used.
function fitFont(ctx, weight, size, text, maxW, minSize = 12) {
  let s = size;
  ctx.font = font(weight, s);
  while (s > minSize && ctx.measureText(text).width > maxW) {
    s -= 1;
    ctx.font = font(weight, s);
  }
  return s;
}

export function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function bar(ctx, x, y, w, h, frac, fill) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(255,246,224,0.18)';
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 2) {
    roundRectPath(ctx, x, y, Math.max(fw, h), h, h / 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.restore();
}

function chip(ctx, x, y, text, fill, ink) {
  ctx.save();
  ctx.font = font(900, 19);
  const w = ctx.measureText(text).width + 26;
  roundRectPath(ctx, x, y, w, 34, 17);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 18);
  ctx.restore();
  return w;
}

// ---------------------------------------------------------------- top bar
export function drawTopBar(ctx, state) {
  const W = canvasW(ctx);
  const found = foundCountOf(state);
  const remain = Math.max(0, DIFFS_PER_SCENE - found);
  const rival = countOf(state.rival, state.rivalProgress);
  const cleared = clearedCountOf(state);

  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, 104);
  grad.addColorStop(0, NAVY);
  grad.addColorStop(1, NAVY_DEEP);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 104);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 102, W, 3);
  ctx.textBaseline = 'alphabetic';

  // Left block: x24..~354 — title, scale line, harbour/world, cleared.
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = font(900, 34);
  ctx.fillText((TITLE || 'TWIN TIDES').toUpperCase(), 24, 38);
  ctx.fillStyle = DIM;
  const scaleLine = `${TOTAL_SCENES} HARBOURS · ${DIFFS_PER_SCENE} LIES EACH · 8 WORLDS · 48 TRICKS`;
  fitFont(ctx, 800, 14, scaleLine, 330, 11);
  ctx.fillText(scaleLine, 24, 58);
  const harbourNo = String((state.sceneIndex ?? state.index ?? 0) + 1).padStart(3, '0');
  const harbourLine = `HARBOUR ${harbourNo}/${TOTAL_SCENES} · ${stateWorldName(state).toUpperCase()}`;
  ctx.fillStyle = CREAM;
  fitFont(ctx, 800, 16, harbourLine, 330, 12);
  ctx.fillText(harbourLine, 24, 79);
  ctx.fillStyle = DIM;
  ctx.font = font(800, 14);
  ctx.fillText(`CLEARED ${cleared}/${TOTAL_SCENES} · ★${state.stars ?? state.totalStars ?? 0}`, 24, 97);

  // Centre block: x380..900 — huge found/remain, then slim race bars.
  const foundText = `FOUND ${found}/${DIFFS_PER_SCENE} · `;
  const remainText = `${remain} REMAIN`;
  fitFont(ctx, 900, 46, foundText + remainText, 510, 30);
  const fw = ctx.measureText(foundText).width;
  const rw = ctx.measureText(remainText).width;
  const startX = 640 - (fw + rw) / 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = CREAM;
  ctx.fillText(foundText, startX, 50);
  ctx.fillStyle = remain <= 3 ? RED : AMBER;
  ctx.fillText(remainText, startX + fw, 50);

  const labelX = 392;
  const barX = 512;
  const barW = 378; // ends at 890, clear of the right block
  ctx.font = font(900, 15);
  ctx.fillStyle = TEAL_BRIGHT;
  ctx.fillText(`YOU ${found}/${DIFFS_PER_SCENE}`, labelX, 74);
  bar(ctx, barX, 63, barW, 13, found / DIFFS_PER_SCENE, TEAL_BRIGHT);
  ctx.fillStyle = RED;
  ctx.fillText(`RIVAL ${rival}/${DIFFS_PER_SCENE}`, labelX, 95);
  bar(ctx, barX, 84, barW, 13, rival / DIFFS_PER_SCENE, RED);

  // Right block: x930..1256 — timer, coins + combo below.
  ctx.textAlign = 'right';
  const urgent = (state.timeLeft ?? 0) < 60;
  ctx.fillStyle = urgent ? RED : CREAM;
  ctx.font = font(900, 48);
  ctx.fillText(fmtTime(state.timeLeft ?? 0), W - 24, 50);
  ctx.font = font(900, 20);
  ctx.fillStyle = GOLD;
  const combo = state.combo ?? 0;
  const rightLine = combo > 1
    ? `● ${state.coins ?? 0}   COMBO x${combo}`
    : `● ${state.coins ?? 0}`;
  ctx.fillText(rightLine, W - 24, 82);

  ctx.restore();
}

// ------------------------------------------------------------- bottom bar
// Button geometry is defined once; drawBottomBar paints exactly these
// rects and the game hit-tests clicks against the same array.
export const BUTTONS = [
  { id: 'hint', x: 24, y: 632, w: 232, h: 56 },
  { id: 'freeze', x: 272, y: 632, w: 292, h: 56 },
  { id: 'time', x: 580, y: 632, w: 212, h: 56 },
];

const BUTTON_LABELS = {
  hint: 'HINT −40¢ [H]',
  freeze: 'FREEZE RIVAL −60¢ [F]',
  time: '+30s −50¢ [T]',
};
const BUTTON_COSTS = { hint: 40, freeze: 60, time: 50 };

export function drawBottomBar(ctx, state) {
  const W = canvasW(ctx);
  const H = canvasH(ctx);
  const top = 622;

  ctx.save();
  const grad = ctx.createLinearGradient(0, top, 0, H);
  grad.addColorStop(0, NAVY);
  grad.addColorStop(1, NAVY_DEEP);
  ctx.fillStyle = grad;
  ctx.fillRect(0, top, W, H - top);
  ctx.fillStyle = TEAL;
  ctx.fillRect(0, top, W, 3);

  // Priced action cards
  for (const b of BUTTONS) {
    const affordable = (state.coins ?? 0) >= BUTTON_COSTS[b.id];
    roundRectPath(ctx, b.x, b.y, b.w, b.h, 14);
    ctx.fillStyle = affordable ? TEAL : 'rgba(14,124,134,0.35)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = affordable ? GOLD : 'rgba(255,201,60,0.35)';
    ctx.stroke();
    ctx.fillStyle = affordable ? CREAM : 'rgba(255,246,224,0.45)';
    ctx.font = font(900, 24);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(BUTTON_LABELS[b.id], b.x + b.w / 2, b.y + b.h / 2 + 1);
  }

  // Wrong-click penalty note, top-right of the bar
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = RED;
  ctx.font = font(900, 22);
  ctx.fillText('WRONG −5s', W - 24, 652);

  // Message line: right-aligned inside x820..1256 (buttons end at 792),
  // shrunk until it fits so it can never overflow or hit the buttons.
  if (state.message) {
    ctx.textAlign = 'right';
    ctx.fillStyle = GOLD;
    fitFont(ctx, 900, 22, state.message, W - 24 - 820, 12);
    ctx.fillText(state.message, W - 24, 686);
  }

  // Controls hint along the bottom edge
  ctx.textAlign = 'left';
  ctx.fillStyle = DIM;
  ctx.font = font(800, 17);
  ctx.fillText('Click either picture · M map · N next harbour', 24, 712);

  ctx.restore();
}

// ------------------------------------------------------------ panel tags
export function drawPanelLabels(ctx) {
  const { left, right } = panels(ctx);
  ctx.save();
  chip(ctx, left.x + 12, left.y + 12, 'ORIGINAL', NAVY, CREAM);
  chip(ctx, right.x + 12, right.y + 12, `TWIN (${DIFFS_PER_SCENE} LIES)`, GOLD, NAVY_DEEP);
  ctx.restore();
}

// ------------------------------------------------------------------- map
// One geometry definition shared by drawMap and mapCellAt.
// 8 world rows, 30 harbours per row = 240 cells.
const MAP = {
  labelX: 36,
  gridX: 300,
  gridY: 178,
  cols: 30,
  cellW: 29,
  cellH: 38,
  gapX: 3,
  rowH: 52,
};
const PER_WORLD = Math.floor(TOTAL_SCENES / 8); // 30

function mapCellRect(index) {
  const row = Math.floor(index / PER_WORLD);
  const col = index % PER_WORLD;
  return {
    x: MAP.gridX + col * (MAP.cellW + MAP.gapX),
    y: MAP.gridY + row * MAP.rowH,
    w: MAP.cellW,
    h: MAP.cellH,
  };
}

export function mapCellAt(mx, my) {
  for (let i = 0; i < TOTAL_SCENES; i++) {
    const r = mapCellRect(i);
    if (mx >= r.x && mx < r.x + r.w && my >= r.y && my < r.y + r.h) return i;
  }
  return null;
}

export function drawMap(ctx, state) {
  const W = canvasW(ctx);
  const H = canvasH(ctx);
  const cleared = clearedSetOf(state);
  const current = state.current ?? state.sceneIndex ?? state.index ?? -1;
  const pulse = state.pulse ?? 0;

  ctx.save();
  ctx.fillStyle = NAVY_DEEP;
  ctx.fillRect(0, 0, W, H);

  // Header lives inside the map area (below the top bar, above the grid).
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = font(900, 34);
  ctx.fillText(`${TOTAL_SCENES} HARBOURS · 8 WORLDS`, W / 2, 142);
  ctx.fillStyle = DIM;
  ctx.font = font(800, 18);
  ctx.fillText(
    `CLEARED ${cleared.size}/${TOTAL_SCENES} · STARS ${state.stars ?? state.totalStars ?? 0}/${TOTAL_SCENES * 3} · COINS ${state.coins ?? 0}`,
    W / 2, 166,
  );

  const worlds = Array.isArray(WORLDS) && WORLDS.length ? WORLDS : [];
  for (let row = 0; row < 8; row++) {
    const y = MAP.gridY + row * MAP.rowH;
    // World label block
    ctx.textAlign = 'left';
    ctx.fillStyle = CREAM;
    ctx.font = font(900, 20);
    ctx.fillText(worldName(worlds[row], row).toUpperCase(), MAP.labelX, y + 19);
    ctx.fillStyle = DIM;
    ctx.font = font(800, 15);
    let doneHere = 0;
    for (let c = 0; c < PER_WORLD; c++) if (cleared.has(row * PER_WORLD + c)) doneHere++;
    ctx.fillText(`${PER_WORLD} harbours · ${doneHere} cleared`, MAP.labelX, y + 40);

    for (let col = 0; col < PER_WORLD; col++) {
      const index = row * PER_WORLD + col;
      const r = mapCellRect(index);
      const isCleared = cleared.has(index);
      const isCurrent = index === current;
      roundRectPath(ctx, r.x, r.y, r.w, r.h, 7);
      ctx.fillStyle = isCleared ? GOLD : 'rgba(14,124,134,0.45)';
      ctx.fill();
      if (isCleared) {
        ctx.fillStyle = NAVY_DEEP;
        ctx.font = font(900, 20);
        ctx.textAlign = 'center';
        ctx.fillText('★', r.x + r.w / 2, r.y + r.h / 2 + 7);
      }
      if (isCurrent) {
        const ring = 3 + Math.sin(pulse * 6) * 1.6;
        roundRectPath(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 9);
        ctx.lineWidth = Math.max(2, ring);
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      }
    }
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = CREAM;
  ctx.font = font(900, 22);
  ctx.fillText('Click a harbour to sail · M back', W / 2, 606);
  ctx.restore();
}

// ----------------------------------------------------------------- final
export function drawFinal(ctx, state) {
  const W = canvasW(ctx);
  const H = canvasH(ctx);
  const earned = Math.max(0, Math.min(3, state.starsEarned ?? 0));

  ctx.save();
  // Dim the harbour behind, then a big navy card.
  ctx.fillStyle = 'rgba(4,28,51,0.82)';
  ctx.fillRect(0, 0, W, H);
  const cardW = 880;
  const cardH = 492;
  const cx = (W - cardW) / 2;
  const cy = 112; // between top bar (104) and bottom bar (622)
  roundRectPath(ctx, cx, cy, cardW, cardH, 28);
  ctx.fillStyle = NAVY;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = GOLD;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = font(900, 52);
  ctx.fillText(`HARBOUR CLEARED ${DIFFS_PER_SCENE}/${DIFFS_PER_SCENE}`, W / 2, cy + 66);
  ctx.fillStyle = DIM;
  ctx.font = font(800, 21);
  const harbourNo = String((state.sceneIndex ?? 0) + 1).padStart(3, '0');
  ctx.fillText(
    `HARBOUR ${harbourNo}/${TOTAL_SCENES} · ${stateWorldName(state).toUpperCase()}`,
    W / 2, cy + 96,
  );

  // Three big stars
  ctx.font = font(900, 84);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < earned ? GOLD : 'rgba(255,246,224,0.22)';
    ctx.fillText('★', W / 2 + (i - 1) * 130, cy + 182);
  }

  // Stats line
  ctx.fillStyle = CREAM;
  ctx.font = font(900, 28);
  ctx.fillText(
    `TIME ${fmtTime(state.timeUsed ?? 0)}   ·   ● ${state.coins ?? 0}   ·   COMBO x${state.combo ?? 0}`,
    W / 2, cy + 228,
  );
  ctx.fillStyle = TEAL_BRIGHT;
  ctx.font = font(900, 26);
  ctx.fillText(
    `CLEARED ${clearedCountOf(state)}/${TOTAL_SCENES} · ★ ${state.totalStars ?? state.stars ?? 0}/${TOTAL_SCENES * 3}`,
    W / 2, cy + 264,
  );

  // Caught wall: 8 mini harbour badges, one per world.
  ctx.fillStyle = DIM;
  ctx.font = font(800, 16);
  ctx.fillText('— CAUGHT WALL —', W / 2, cy + 298);
  const worlds = Array.isArray(WORLDS) && WORLDS.length ? WORLDS : [];
  const badgeW = 96;
  const badgeGap = 8;
  const wallW = badgeW * 8 + badgeGap * 7;
  let bx = W / 2 - wallW / 2;
  const by = cy + 312;
  for (let i = 0; i < 8; i++) {
    roundRectPath(ctx, bx, by, badgeW, 70, 12);
    ctx.fillStyle = TEAL;
    ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.font = font(900, 30);
    ctx.fillText('⚓', bx + badgeW / 2, by + 38);
    ctx.fillStyle = CREAM;
    ctx.font = font(800, 11);
    const name = worldName(worlds[i], i).toUpperCase();
    ctx.fillText(name.length > 14 ? name.slice(0, 13) + '…' : name, bx + badgeW / 2, by + 58);
    bx += badgeW + badgeGap;
  }

  ctx.fillStyle = GOLD;
  ctx.font = font(900, 30);
  ctx.fillText('[N] NEXT HARBOUR · [M] MAP', W / 2, cy + cardH - 28);
  ctx.restore();
}
