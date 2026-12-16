// random.js — deterministic seeded randomness for TWIN TIDES.
//
// Every harbour in the game must be identical for every player who
// opens the same scene, and identical again on a replay. That rules
// out Math.random() for scene generation: instead we hash a seed
// string to a 32-bit integer and drive a small, fast PRNG from it.
// The whole scene (motifs, differences, trick names) then falls out
// of one reproducible stream of numbers.
//
// The helpers here are deliberately tiny and dependency-free. Other
// modules should always pass an rng function around explicitly rather
// than reaching for a global, so generation order stays obvious.

/**
 * Hash a string to an unsigned 32-bit integer.
 *
 * FNV-1a style mixing with a final avalanche step: cheap, stable
 * across runs and platforms, and good enough that neighbouring seed
 * strings ("twin-tides:41" vs "twin-tides:42") land far apart.
 *
 * @param {string} str seed text
 * @returns {number} uint32
 */
export function hashSeed(str) {
  const text = String(str);
  let h = 0x811c9dc5; // FNV offset basis
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    // FNV prime multiply, kept in 32-bit land via Math.imul.
    h = Math.imul(h, 0x01000193);
  }
  // Avalanche: spread low-bit entropy across the whole word so the
  // PRNG below does not inherit any pattern from the string shape.
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * mulberry32 — a compact 32-bit PRNG with a 2^32 period.
 *
 * Chosen because it is three lines of integer arithmetic, has no
 * state beyond one word, and passes the eyeball tests that matter
 * for game content (no visible banding when placing motifs).
 *
 * @param {number} seed uint32 (see hashSeed)
 * @returns {function(): number} rng returning floats in [0, 1)
 */
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function rng() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Pick one element of an array uniformly at random.
 * @param {function(): number} rng
 * @param {Array} arr non-empty array
 * @returns {*} the chosen element
 */
export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

/**
 * Random float in [a, b).
 * @param {function(): number} rng
 * @param {number} a lower bound (inclusive)
 * @param {number} b upper bound (exclusive)
 * @returns {number}
 */
export function range(rng, a, b) {
  return a + rng() * (b - a);
}

/**
 * Random integer in [a, b], both ends inclusive.
 * @param {function(): number} rng
 * @param {number} a lower bound (inclusive)
 * @param {number} b upper bound (inclusive)
 * @returns {number} integer
 */
export function intRange(rng, a, b) {
  return a + Math.floor(rng() * (b - a + 1));
}

/**
 * Fisher–Yates shuffle. Returns a NEW array; the input is untouched,
 * which matters when shuffling shared constant tables (trick names,
 * motif kinds) that other scenes still need in original order.
 *
 * @param {function(): number} rng
 * @param {Array} arr
 * @returns {Array} shuffled copy
 */
export function shuffle(rng, arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
