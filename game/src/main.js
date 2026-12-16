// TWIN TIDES — 240 Harbours, 16 Lies Each
// Main loop and game state. Two harbour panels look alike; sixteen
// planted lies separate them. Find every lie before the clock and the
// rival harbourmaster beat you to it.

import { TITLE, TOTAL_SCENES, DIFFS_PER_SCENE, LAYOUT } from './config.js';
import { makeScene, sceneTitle } from './scenes.js';
import { drawPanel, drawBackdrop, roundRectPath } from './paint.js';
import {
  drawTopBar,
  drawBottomBar,
  drawPanelLabels,
  drawMap,
  drawFinal,
  BUTTONS,
  mapCellAt,
  fmtTime,
} from './hud.js';
import { createAudio } from './audio.js';

const W = LAYOUT.W || 1280;
const H = LAYOUT.H || 720;
const LEFT = LAYOUT.left;
const RIGHT = LAYOUT.right;

const START_TIME = 240;
const START_COINS = 220;
const HINT_COST = 40;
const FREEZE_COST = 60;
const TIME_COST = 50;
const FIND_REWARD = 15;
const WRONG_PENALTY = 5;
const RIVAL_STEP_SECONDS = 14;

const params = new URLSearchParams(window.location.search);
const seed = params.get('seed') || 'twin-tides';
const shot = params.get('shot') || '';
const shotMode = shot === 'cover' || shot === 'map' || shot === 'hint' || shot === 'final';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Fixed logical size: one canvas pixel per game pixel keeps screenshots
// crisp and identical on every display. CSS scales the canvas to fit.
canvas.width = W;
canvas.height = H;
document.title = TITLE || 'TWIN TIDES — 240 Harbours, 16 Lies Each';

let audio = null;
function ensureAudio() {
  if (!audio) {
    try {
      audio = createAudio();
    } catch {
      audio = null;
    }
  }
  return audio;
}
function play(name) {
  const a = ensureAudio();
  if (a && typeof a[name] === 'function') {
    try {
      a[name]();
    } catch {
      // Sound is decoration; never let it break a click.
    }
  }
}

function loadCleared() {
  try {
    const raw = window.localStorage.getItem('twin-tides-cleared');
    if (!raw) return new Set();
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return new Set();
    return new Set(list.filter((n) => Number.isInteger(n) && n >= 0 && n < TOTAL_SCENES));
  } catch {
    return new Set();
  }
}
function saveCleared() {
  if (shotMode) return;
  try {
    window.localStorage.setItem('twin-tides-cleared', JSON.stringify([...state.cleared]));
  } catch {
    // Private mode and friends: progress simply stays in memory.
  }
}

const state = {
  title: TITLE,
  seed,
  shot,
  screen: 'play',
  sceneIndex: 0,
  index: 0,
  scene: null,
  world: null,
  worldIndex: 0,
  sceneTitle: '',
  found: new Set(),
  foundCount: 0,
  total: DIFFS_PER_SCENE,
  diffsPerScene: DIFFS_PER_SCENE,
  totalScenes: TOTAL_SCENES,
  timeLeft: START_TIME,
  timeUsed: 0,
  elapsed: 0,
  rival: 0,
  rivalProgress: 0,
  rivalTimer: 0,
  freezeTimer: 0,
  frozen: false,
  coins: START_COINS,
  combo: 0,
  bestCombo: 0,
  stars: 0,
  totalStars: 0,
  starsEarned: 0,
  cleared: loadCleared(),
  clearedCount: 0,
  message: 'Two harbours, sixteen lies. Tap a difference!',
  hintId: null,
  hintTimer: 0,
  focusId: null,
  pulse: 0,
  cursor: { x: 0.5, y: 0.5 },
  muted: false,
  wrongFlash: 0,
  lastWrong: null,
};

function syncAliases() {
  state.index = state.sceneIndex;
  state.current = state.sceneIndex;
  state.foundCount = state.found.size;
  state.rivalProgress = state.rival;
  state.frozen = state.freezeTimer > 0;
  state.clearedCount = state.cleared.size;
  state.clearedSet = state.cleared;
  state.totalStars = state.stars;
  if (state.scene) {
    state.world = state.scene.world;
    state.worldIndex = state.scene.worldIndex;
    state.worldName = state.scene.world?.name || '';
    state.sceneTitle = sceneTitle(state.scene);
  }
}

function loadScene(index, keepMessage) {
  const wrapped = ((index % TOTAL_SCENES) + TOTAL_SCENES) % TOTAL_SCENES;
  state.sceneIndex = wrapped;
  state.scene = makeScene(seed, wrapped);
  state.found = new Set();
  state.timeLeft = START_TIME;
  state.timeUsed = 0;
  state.rival = 0;
  state.rivalTimer = 0;
  state.freezeTimer = 0;
  state.combo = 0;
  state.starsEarned = 0;
  state.hintId = null;
  state.hintTimer = 0;
  state.focusId = null;
  state.wrongFlash = 0;
  state.lastWrong = null;
  state.cursor = { x: 0.5, y: 0.5 };
  state.screen = 'play';
  if (!keepMessage) {
    state.message = `${sceneTitle(state.scene)} — find all ${DIFFS_PER_SCENE} lies!`;
  }
  syncAliases();
}

function rangeSet(endExclusive) {
  const set = new Set();
  for (let i = 0; i < endExclusive; i += 1) set.add(i);
  return set;
}

function stageShot() {
  if (!shotMode) return;

  if (shot === 'cover') {
    // Mid-crisis cover v3: Coral Market, only 4 found so the panels
    // stay clean and one lie is the hero — rival on 15/16, clock at
    // 0:09, cursor mid-click on the vanished yellow sail (diff 14)
    // with the gold focus rings linking both panels. v2 staged 11
    // found and the eleven gold rings buried the focal pair.
    loadScene(36, true);
    state.found = new Set(state.scene.diffs.slice(0, 4).map((d) => d.id));
    state.timeLeft = 9;
    state.timeUsed = START_TIME - 9;
    state.rival = 15;
    state.coins = 220;
    state.combo = 4;
    state.bestCombo = 4;
    state.stars = 84;
    state.cleared = rangeSet(58);
    const focus = state.scene.diffs[14];
    state.focusId = focus ? focus.id : null;
    if (focus) state.cursor = { x: focus.x, y: focus.y };
    state.message = 'RIVAL NEEDS 1 — HURRY!';
    state.screen = 'play';
  } else if (shot === 'map') {
    loadScene(36, true);
    state.cleared = rangeSet(58);
    state.stars = 84;
    state.coins = 185;
    state.message = '58 of 240 harbours cleared — pick your next tide.';
    state.screen = 'map';
  } else if (shot === 'hint') {
    loadScene(96, true);
    state.found = new Set(state.scene.diffs.slice(0, 6).map((d) => d.id));
    const seventh = state.scene.diffs[6];
    state.hintId = seventh ? seventh.id : null;
    state.hintTimer = 4;
    state.timeLeft = 132;
    state.timeUsed = START_TIME - 132;
    state.rival = 5;
    state.coins = 145;
    state.combo = 3;
    state.bestCombo = 3;
    state.message = 'HINT −40¢: ring shows one lie';
    state.screen = 'play';
  } else if (shot === 'final') {
    loadScene(36, true);
    state.found = new Set(state.scene.diffs.map((d) => d.id));
    state.starsEarned = 3;
    state.stars = 87;
    state.cleared = rangeSet(59);
    state.coins = 260;
    state.combo = 9;
    state.bestCombo = 9;
    state.timeUsed = 96;
    state.timeLeft = START_TIME - 96;
    state.rival = 7;
    state.message = 'Harbour cleared — every lie exposed!';
    state.screen = 'final';
  }
  syncAliases();
}

function starsForTimeLeft(timeLeft) {
  if (timeLeft >= 120) return 3;
  if (timeLeft >= 60) return 2;
  return 1;
}

function winScene() {
  state.starsEarned = starsForTimeLeft(state.timeLeft);
  state.stars += state.starsEarned;
  state.cleared.add(state.sceneIndex);
  saveCleared();
  state.hintId = null;
  state.hintTimer = 0;
  state.screen = 'final';
  state.message = `Harbour cleared in ${fmtTime(state.timeUsed)} — ${state.starsEarned} star${state.starsEarned === 1 ? '' : 's'} earned!`;
  play('win');
  syncAliases();
}

function markAt(nx, ny, panel) {
  if (state.screen !== 'play' || !state.scene) return;

  // Distance in x-normalised units, with y squashed by the panel aspect
  // so a diff's radius describes a circle on screen, not an ellipse.
  const aspect = panel.h / panel.w;
  let best = null;
  let bestDist = Infinity;
  for (const diff of state.scene.diffs) {
    if (state.found.has(diff.id)) continue;
    const dx = nx - diff.x;
    const dy = (ny - diff.y) * aspect;
    const dist = Math.hypot(dx, dy);
    const radius = diff.r > 1 ? diff.r / panel.w : diff.r;
    if (dist <= radius * 1.15 && dist < bestDist) {
      best = diff;
      bestDist = dist;
    }
  }

  if (best) {
    state.found.add(best.id);
    state.coins += FIND_REWARD;
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    if (state.hintId === best.id) {
      state.hintId = null;
      state.hintTimer = 0;
    }
    const left = DIFFS_PER_SCENE - state.found.size;
    state.message = left > 0
      ? `Found: ${best.label}  (+${FIND_REWARD}¢, combo x${state.combo}) — ${left} to go`
      : `Found: ${best.label} — that was the last lie!`;
    play('find');
    syncAliases();
    if (state.found.size >= DIFFS_PER_SCENE) winScene();
    return;
  }

  state.timeLeft = Math.max(0, state.timeLeft - WRONG_PENALTY);
  state.combo = 0;
  state.wrongFlash = 0.45;
  state.lastWrong = { x: nx, y: ny, panel: panel === LEFT ? 'left' : 'right' };
  state.message = `No lie there — the tide takes ${WRONG_PENALTY} seconds.`;
  play('wrong');
  syncAliases();
  if (state.timeLeft <= 0) restartAfterTimeout();
}

function restartAfterTimeout() {
  const index = state.sceneIndex;
  loadScene(index, true);
  state.message = 'Out of time! The tide resets this harbour — try again.';
  syncAliases();
}

function spend(cost, label) {
  if (state.coins < cost) {
    state.message = `Not enough coins for ${label} — it costs ${cost}¢, you have ${state.coins}¢.`;
    play('wrong');
    syncAliases();
    return false;
  }
  state.coins -= cost;
  return true;
}

function useHint() {
  if (state.screen !== 'play') return;
  const unfound = state.scene.diffs.filter((d) => !state.found.has(d.id));
  if (unfound.length === 0) return;
  if (!spend(HINT_COST, 'a hint')) return;
  const pick = unfound[Math.floor(Math.random() * unfound.length)];
  state.hintId = pick.id;
  state.hintTimer = 4;
  state.cursor = { x: pick.x, y: pick.y };
  state.message = `HINT −${HINT_COST}¢: ring shows one lie`;
  play('hint');
  syncAliases();
}

function useFreeze() {
  if (state.screen !== 'play') return;
  if (!spend(FREEZE_COST, 'a freeze')) return;
  state.freezeTimer = Math.max(state.freezeTimer, 20);
  state.message = `FREEZE −${FREEZE_COST}¢: rival harbourmaster frozen for 20s`;
  play('hint');
  syncAliases();
}

function useTime() {
  if (state.screen !== 'play') return;
  if (!spend(TIME_COST, 'more time')) return;
  state.timeLeft += 30;
  state.message = `TIME −${TIME_COST}¢: +30 seconds on the clock (${fmtTime(state.timeLeft)} left)`;
  play('hint');
  syncAliases();
}

function nextHarbour() {
  play('click');
  loadScene(state.sceneIndex + 1);
}

function toggleMap() {
  play('click');
  state.screen = state.screen === 'map' ? 'play' : 'map';
  if (state.screen === 'map') {
    state.message = `${state.cleared.size} of ${TOTAL_SCENES} harbours cleared — pick your next tide.`;
  }
  syncAliases();
}

function toggleMute() {
  state.muted = !state.muted;
  const a = ensureAudio();
  if (a && typeof a.setMuted === 'function') a.setMuted(state.muted);
  state.message = state.muted ? 'Sound off.' : 'Sound on.';
  syncAliases();
}

function pressButton(id) {
  switch (id) {
    case 'hint':
      useHint();
      return true;
    case 'freeze':
      useFreeze();
      return true;
    case 'time':
    case 'clock':
      useTime();
      return true;
    case 'map':
      toggleMap();
      return true;
    case 'next':
    case 'continue':
      nextHarbour();
      return true;
    case 'mute':
    case 'sound':
      toggleMute();
      return true;
    case 'play':
    case 'back':
      play('click');
      state.screen = 'play';
      syncAliases();
      return true;
    default:
      return false;
  }
}

function buttonAt(mx, my) {
  if (!Array.isArray(BUTTONS)) return null;
  for (const button of BUTTONS) {
    if (mx >= button.x && mx <= button.x + button.w && my >= button.y && my <= button.y + button.h) {
      return button;
    }
  }
  return null;
}

function panelAt(mx, my) {
  if (mx >= LEFT.x && mx <= LEFT.x + LEFT.w && my >= LEFT.y && my <= LEFT.y + LEFT.h) return LEFT;
  if (mx >= RIGHT.x && mx <= RIGHT.x + RIGHT.w && my >= RIGHT.y && my <= RIGHT.y + RIGHT.h) return RIGHT;
  return null;
}

function handlePoint(mx, my) {
  ensureAudio();

  if (state.screen === 'map') {
    const cell = mapCellAt(mx, my);
    const index = typeof cell === 'number'
      ? cell
      : cell && Number.isInteger(cell.index)
        ? cell.index
        : null;
    if (index !== null && index >= 0 && index < TOTAL_SCENES) {
      play('click');
      loadScene(index);
      return;
    }
    const button = buttonAt(mx, my);
    if (button) pressButton(button.id);
    return;
  }

  const button = buttonAt(mx, my);
  if (button && pressButton(button.id)) return;

  if (state.screen === 'final') {
    nextHarbour();
    return;
  }

  if (state.screen !== 'play') return;
  const panel = panelAt(mx, my);
  if (!panel) return;
  const nx = (mx - panel.x) / panel.w;
  const ny = (my - panel.y) / panel.h;
  if (panel === RIGHT) state.cursor = { x: nx, y: ny };
  markAt(nx, ny, panel);
}

function eventPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  const point = eventPoint(event);
  handlePoint(point.x, point.y);
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  const step = event.shiftKey ? 0.02 : 0.045;

  if (key === 'arrowleft' || key === 'arrowright' || key === 'arrowup' || key === 'arrowdown') {
    event.preventDefault();
    if (state.screen !== 'play') return;
    if (key === 'arrowleft') state.cursor.x = Math.max(0, state.cursor.x - step);
    if (key === 'arrowright') state.cursor.x = Math.min(1, state.cursor.x + step);
    if (key === 'arrowup') state.cursor.y = Math.max(0, state.cursor.y - step);
    if (key === 'arrowdown') state.cursor.y = Math.min(1, state.cursor.y + step);
    return;
  }

  if (key === 'enter' || key === ' ') {
    event.preventDefault();
    ensureAudio();
    if (state.screen === 'play') {
      markAt(state.cursor.x, state.cursor.y, RIGHT);
    } else if (state.screen === 'final') {
      nextHarbour();
    }
    return;
  }

  if (key === 'h') useHint();
  else if (key === 'f') useFreeze();
  else if (key === 't') useTime();
  else if (key === 'm') toggleMap();
  else if (key === 'n') nextHarbour();
});

function update(dt) {
  state.pulse += dt * 3.2;
  if (state.wrongFlash > 0) state.wrongFlash = Math.max(0, state.wrongFlash - dt);

  // Screenshot staging is a frozen frame: draw, never tick.
  if (shotMode) return;
  if (state.screen !== 'play') return;

  state.elapsed += dt;
  state.timeUsed += dt;
  state.timeLeft -= dt;

  if (state.hintTimer > 0) {
    state.hintTimer -= dt;
    if (state.hintTimer <= 0) {
      state.hintTimer = 0;
      state.hintId = null;
    }
  }

  if (state.freezeTimer > 0) {
    state.freezeTimer = Math.max(0, state.freezeTimer - dt);
  } else if (state.rival < DIFFS_PER_SCENE) {
    state.rivalTimer += dt;
    while (state.rivalTimer >= RIVAL_STEP_SECONDS && state.rival < DIFFS_PER_SCENE) {
      state.rivalTimer -= RIVAL_STEP_SECONDS;
      state.rival += 1;
    }
    if (state.rival >= DIFFS_PER_SCENE && state.found.size < DIFFS_PER_SCENE) {
      // The rival wins the race, not the harbour: no hard fail, they
      // celebrate, lose their place, and the hunt carries on.
      state.rival = 8;
      state.rivalTimer = 0;
      state.message = 'The rival found all 16 first! They reset to 8 — keep hunting.';
      play('wrong');
    }
  }

  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    restartAfterTimeout();
    return;
  }
  syncAliases();
}

function drawMagnifier() {
  if (state.hintId === null || !state.scene) return;
  const diff = state.scene.diffs.find((d) => d.id === state.hintId);
  if (!diff) return;

  const radius = 86;
  const cx = RIGHT.x + RIGHT.w - radius - 14;
  const cy = RIGHT.y + RIGHT.h - radius - 14;
  const focusX = RIGHT.x + diff.x * RIGHT.w;
  const focusY = RIGHT.y + diff.y * RIGHT.h;
  const zoom = 2;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#0b2236';
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  // Redraw the whole right panel at 2x, translated so the hinted lie
  // sits in the middle of the lens.
  ctx.translate(cx - focusX * zoom, cy - focusY * zoom);
  ctx.scale(zoom, zoom);
  drawPanel(ctx, state.scene, RIGHT, 'right', state.found, {
    hintId: state.hintId,
    pulse: state.pulse,
    cursor: null,
    magnify: true,
  });
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#ffd166';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(7, 19, 31, 0.75)';
  ctx.stroke();
  ctx.restore();
}

function drawWrongFlash() {
  if (state.wrongFlash <= 0 || !state.lastWrong) return;
  const panel = state.lastWrong.panel === 'left' ? LEFT : RIGHT;
  const x = panel.x + state.lastWrong.x * panel.w;
  const y = panel.y + state.lastWrong.y * panel.h;
  const alpha = Math.min(1, state.wrongFlash / 0.45);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#ff5d5d';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 14);
  ctx.lineTo(x + 14, y + 14);
  ctx.moveTo(x + 14, y - 14);
  ctx.lineTo(x - 14, y + 14);
  ctx.stroke();
  ctx.restore();
}

// Spotlight one lie mid-click: thick gold rings on BOTH panels at the
// same spot, joined by a dashed gold link across the gutter, with a
// click burst on the twin panel. Staged for the cover shot.
function drawFocusLink() {
  if (state.focusId === null || !state.scene) return;
  const diff = state.scene.diffs.find((d) => d.id === state.focusId);
  if (!diff) return;
  const lx = LEFT.x + diff.x * LEFT.w;
  const rx = RIGHT.x + diff.x * RIGHT.w;
  const y = LEFT.y + diff.y * LEFT.h;
  const r = 50;
  ctx.save();
  ctx.lineCap = 'round';
  // Dashed link between the rings (ink underlay, then gold).
  for (const [style, width] of [['rgba(7,19,31,0.55)', 10], ['#ffc93c', 5.5]]) {
    ctx.beginPath();
    ctx.setLineDash([16, 11]);
    ctx.moveTo(lx + r, y);
    ctx.lineTo(rx - r, y);
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Soft gold glow so the focal spot pops from the scene.
  for (const cx of [lx, rx]) {
    const glow = ctx.createRadialGradient(cx, y, 4, cx, y, r);
    glow.addColorStop(0, 'rgba(255,201,60,0.38)');
    glow.addColorStop(1, 'rgba(255,201,60,0)');
    ctx.beginPath();
    ctx.arc(cx, y, r, 0, Math.PI * 2);
    ctx.fillStyle = glow;
    ctx.fill();
  }
  // Paired gold rings.
  for (const cx of [lx, rx]) {
    ctx.beginPath();
    ctx.arc(cx, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#14313f';
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffc93c';
    ctx.lineWidth = 7.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, y, r - 7, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // Click burst around the twin ring.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(rx + Math.cos(a) * (r + 12), y + Math.sin(a) * (r + 12));
    ctx.lineTo(rx + Math.cos(a) * (r + 30), y + Math.sin(a) * (r + 30));
    ctx.stroke();
  }
  ctx.restore();
}

function draw() {
  syncAliases();
  drawBackdrop(ctx, W, H, state.scene ? state.scene.world : null);

  if (state.screen === 'map') {
    drawMap(ctx, state);
  } else if (state.screen === 'final') {
    drawFinal(ctx, state);
  } else {
    const opts = {
      hintId: state.hintId,
      pulse: state.pulse,
      cursor: state.cursor,
      magnify: state.hintId !== null || state.focusId !== null,
    };
    drawPanel(ctx, state.scene, LEFT, 'left', state.found, { ...opts, cursor: null });
    drawPanel(ctx, state.scene, RIGHT, 'right', state.found, opts);
    drawPanelLabels(ctx);
    drawFocusLink();
    drawWrongFlash();
    drawMagnifier();
  }

  drawTopBar(ctx, state);
  drawBottomBar(ctx, state);
}

// Keep roundRectPath part of this module's surface for the frame edge
// below; panels and bars draw their own rounded shapes.
function drawFrameEdge() {
  ctx.save();
  roundRectPath(ctx, 4, 4, W - 8, H - 8, 18);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.stroke();
  ctx.restore();
}

loadScene(0);
stageShot();

let lastTimestamp = null;
function frame(timestamp) {
  if (lastTimestamp === null) lastTimestamp = timestamp;
  // Cap the step so a backgrounded tab cannot eat the whole clock.
  const dt = Math.min(0.1, Math.max(0, (timestamp - lastTimestamp) / 1000));
  lastTimestamp = timestamp;
  update(dt);
  draw();
  drawFrameEdge();
  window.requestAnimationFrame(frame);
}
window.requestAnimationFrame(frame);
