// scenes.js — deterministic harbour generation for TWIN TIDES.
//
// A scene is pure data: a list of motifs (what both panels draw) and
// a list of 16 differences (how the right panel lies about them).
// Rendering, hit-testing and scoring all consume this shape, so this
// module owns the fairness rules of the game:
//
// - Deterministic: the same seed string + index always builds the
//   identical harbour, on any machine, forever. Replays, hints and
//   shared challenges all rely on that.
// - Large motifs: sizes run 0.055–0.095 of panel width. The game is
//   about noticing, not pixel-hunting, so nothing is tiny.
// - Spread out: motifs sit on a jittered grid and the 16 lies are
//   chosen one per panel sector where possible, so differences
//   never clump in one corner while another corner is clean.
// - Zoned: sky things live high, sea things float mid-panel, dock
//   clutter sits low. A scene should read as a harbour at a glance,
//   even before the player starts comparing panels.
//
// Coordinates are normalised panel space: x and y in 0..1 across one
// panel, s as a fraction of panel width, rot in radians.

import {
  hashSeed,
  mulberry32,
  pick,
  range,
  intRange,
  shuffle,
} from "./random.js";
import {
  WORLDS,
  TRICKS,
  MOTIF_KINDS,
  PALETTE,
  DIFFS_PER_SCENE,
} from "./config.js";

// ------------------------------------------------------------------
// Zones
// ------------------------------------------------------------------

// Kinds grouped by where they belong in a harbour picture. The three
// pools together cover every entry in MOTIF_KINDS exactly once.
const SKY_KINDS = ["sun", "moon", "cloud", "gull", "star", "flag"];
const SEA_KINDS = ["boat", "sail", "buoy", "wave", "turtle"];
const DOCK_KINDS = [
  "lighthouse",
  "crate",
  "barrel",
  "anchor",
  "lantern",
  "shell",
  "crab",
  "palm",
  "house",
  "rope",
  "bridge",
  "gem",
  "bell",
];

// The six ways the right panel can lie about a motif. "vanish"
// removes it, "colour" repaints it, "grow"/"shrink" rescale it,
// "flip" mirrors it and "swap" replaces it with another kind.
const DIFF_TYPES = ["vanish", "colour", "grow", "flip", "shrink", "swap"];

// Hit radius for a difference, as a fraction of panel width. Generous
// on purpose: motifs are large, so taps near one should count.
const HIT_RADIUS = 0.075;

// Motif size band, as a fraction of panel width. The floor is the
// readability promise — nothing renders smaller than this.
const SIZE_MIN = 0.055;
const SIZE_MAX = 0.095;

// Panel-space margins motifs must stay inside, so large motifs near
// an edge are never clipped by the panel frame.
const X_MIN = 0.06;
const X_MAX = 0.94;
const Y_MIN = 0.08;
const Y_MAX = 0.92;

// Grid shape for motif placement. Six columns across 28–36 motifs
// gives five or six rows of breathing room per harbour.
const GRID_COLS = 6;

// No kind may appear more than this many times in one scene; a
// harbour of nine identical gulls stops looking like a harbour.
const MAX_PER_KIND = 3;

// ------------------------------------------------------------------
// Small helpers
// ------------------------------------------------------------------

/** Clamp a number into [lo, hi]. */
function clamp(value, lo, hi) {
  return Math.min(hi, Math.max(lo, value));
}

/**
 * Which zone pool suits a given panel height. Boundaries are soft:
 * the middle band mixes sea and dock kinds the way a real shoreline
 * mixes boats with crates.
 */
function poolForY(rng, y) {
  if (y < 0.42) return SKY_KINDS;
  if (y < 0.6) return SEA_KINDS;
  if (y < 0.8) return rng() < 0.45 ? SEA_KINDS : DOCK_KINDS;
  return DOCK_KINDS;
}

/** The pool a kind belongs to (used to pick plausible swaps). */
function poolOfKind(kind) {
  if (SKY_KINDS.includes(kind)) return SKY_KINDS;
  if (SEA_KINDS.includes(kind)) return SEA_KINDS;
  return DOCK_KINDS;
}

/**
 * Pick a kind from a pool, respecting the per-kind cap. If every
 * kind in the pool is capped out (rare, in the small sky pool), fall
 * back to the full kind list rather than breaking the cap silently
 * in a lopsided way.
 */
function pickKind(rng, pool, counts) {
  const available = pool.filter((kind) => (counts[kind] || 0) < MAX_PER_KIND);
  const source = available.length > 0 ? available : MOTIF_KINDS;
  const kind = pick(rng, source);
  counts[kind] = (counts[kind] || 0) + 1;
  return kind;
}

/**
 * A palette index far from the given one. Jumping 6–10 steps around
 * the 16-colour wheel guarantees a hue change nobody can argue with,
 * which is what a "colour" lie needs to feel fair once found.
 */
function farColour(rng, c) {
  return (c + intRange(rng, 6, 10)) % PALETTE.length;
}

/**
 * A replacement kind for a "swap" lie: different from the original,
 * but from the same zone, so a boat becomes a sail rather than a
 * palm tree floating on the water.
 */
function altKindFor(rng, kind) {
  const pool = poolOfKind(kind).filter((k) => k !== kind);
  return pick(rng, pool.length > 0 ? pool : MOTIF_KINDS);
}

// ------------------------------------------------------------------
// Motif placement
// ------------------------------------------------------------------

/**
 * Build the motif list for one scene.
 *
 * Placement uses a jittered grid: shuffle the grid cells, take as
 * many as the scene needs, then nudge each motif inside its cell.
 * The grid guarantees even coverage and minimal overlap; the jitter
 * stops the harbour looking like a spreadsheet.
 */
function buildMotifs(rng) {
  const count = intRange(rng, 28, 36);
  const rows = Math.ceil(count / GRID_COLS);

  // Every cell in the grid, shuffled so empty cells (when count is
  // not a multiple of the column count) land anywhere, not always
  // in the bottom-right corner.
  const cells = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      cells.push({ col, row });
    }
  }
  const chosen = shuffle(rng, cells).slice(0, count);

  const cellW = (X_MAX - X_MIN) / GRID_COLS;
  const cellH = (Y_MAX - Y_MIN) / rows;
  const counts = {};

  const motifs = chosen.map((cell) => {
    // Centre of the cell, jittered by up to a quarter cell each way.
    // A quarter (not a half) keeps neighbours from colliding while
    // still breaking the grid's regularity.
    const cx = X_MIN + (cell.col + 0.5) * cellW;
    const cy = Y_MIN + (cell.row + 0.5) * cellH;
    const x = clamp(cx + range(rng, -0.25, 0.25) * cellW, X_MIN, X_MAX);
    const y = clamp(cy + range(rng, -0.25, 0.25) * cellH, Y_MIN, Y_MAX);

    return {
      kind: pickKind(rng, poolForY(rng, y), counts),
      x,
      y,
      s: range(rng, SIZE_MIN, SIZE_MAX),
      c: intRange(rng, 0, PALETTE.length - 1),
      flip: rng() < 0.5,
      // Small tilts only — enough for hand-placed charm, never so
      // much that a lighthouse looks drunk. (About ±7 degrees.)
      rot: range(rng, -0.12, 0.12),
    };
  });

  // Sort top-to-bottom so painters draw sky first and dock clutter
  // last, and so motif indices read in a stable, sensible order.
  motifs.sort((a, b) => a.y - b.y || a.x - b.x);
  return motifs;
}

// ------------------------------------------------------------------
// Difference selection
// ------------------------------------------------------------------

/**
 * Choose which motifs carry the 16 lies.
 *
 * The panel is divided into a 4x4 sector grid — exactly 16 sectors
 * for 16 lies — and one motif is taken from each sector when the
 * sector has any. That spreads the hunt across the whole harbour.
 * Sectors left empty by the motif grid are backfilled from the
 * remaining motifs, still shuffled, so the count is always exact.
 */
function chooseDiffMotifs(rng, motifs) {
  const sectors = new Map();
  motifs.forEach((motif, index) => {
    const col = Math.min(3, Math.floor(motif.x * 4));
    const row = Math.min(3, Math.floor(motif.y * 4));
    const key = row * 4 + col;
    if (!sectors.has(key)) sectors.set(key, []);
    sectors.get(key).push(index);
  });

  const chosen = [];
  const used = new Set();
  // Visit sectors in shuffled order so backfill pressure (if any)
  // does not always fall on the same corner of the panel.
  for (const key of shuffle(rng, [...sectors.keys()])) {
    if (chosen.length >= DIFFS_PER_SCENE) break;
    const index = pick(rng, sectors.get(key));
    chosen.push(index);
    used.add(index);
  }

  if (chosen.length < DIFFS_PER_SCENE) {
    const rest = shuffle(
      rng,
      motifs.map((_, index) => index).filter((index) => !used.has(index)),
    );
    for (const index of rest) {
      if (chosen.length >= DIFFS_PER_SCENE) break;
      chosen.push(index);
    }
  }

  return chosen;
}

/**
 * A shuffled bag of difference types for one scene: every type
 * appears at least twice, the remaining slots go to random types,
 * and the order is shuffled so type never correlates with position.
 */
function diffTypeBag(rng) {
  const bag = [...DIFF_TYPES, ...DIFF_TYPES];
  while (bag.length < DIFFS_PER_SCENE) bag.push(pick(rng, DIFF_TYPES));
  return shuffle(rng, bag);
}

/**
 * Build the 16 differences for a scene. Each diff points at one
 * motif and describes how the right panel changes it; the renderer
 * applies the change, the input layer hit-tests against x/y/r, and
 * the label names the trick for the found-lie toast.
 */
function buildDiffs(rng, motifs) {
  const motifIndices = chooseDiffMotifs(rng, motifs);
  const types = diffTypeBag(rng);
  // 16 distinct trick names per scene, drawn without replacement.
  const labels = shuffle(rng, TRICKS).slice(0, DIFFS_PER_SCENE);

  return motifIndices.map((motifIndex, id) => {
    const motif = motifs[motifIndex];
    const type = types[id];
    const diff = {
      id,
      motifIndex,
      type,
      x: motif.x,
      y: motif.y,
      r: HIT_RADIUS,
      label: labels[id],
    };
    if (type === "swap") diff.altKind = altKindFor(rng, motif.kind);
    if (type === "colour") diff.altC = farColour(rng, motif.c);
    return diff;
  });
}

// ------------------------------------------------------------------
// Public API
// ------------------------------------------------------------------

/**
 * Build one harbour scene.
 *
 * Worlds run in blocks of thirty: indices 0–29 are Dawn Harbour,
 * 30–59 Coral Market, and so on through all 240. The seed string
 * lets callers run alternate campaigns ("daily", "tournament", …)
 * over the same index space without scenes colliding.
 *
 * @param {string} seedStr campaign seed text
 * @param {number} index scene index, 0..239
 * @returns {{index: number, worldIndex: number, world: object,
 *   motifs: Array, diffs: Array, trickNames: string[]}}
 */
export function makeScene(seedStr, index) {
  const rng = mulberry32(hashSeed(`${seedStr}:${index}`));
  const worldIndex = Math.floor(index / 30) % WORLDS.length;
  const motifs = buildMotifs(rng);
  const diffs = buildDiffs(rng, motifs);
  return {
    index,
    worldIndex,
    world: WORLDS[worldIndex],
    motifs,
    diffs,
    trickNames: diffs.map((diff) => diff.label),
  };
}

/**
 * Human-facing scene name, e.g. "Harbour 037 · Coral Market".
 * Numbers are 1-based and zero-padded so lists sort and scan well.
 */
export function sceneTitle(scene) {
  const number = String(scene.index + 1).padStart(3, "0");
  return `Harbour ${number} · ${scene.world.name}`;
}
