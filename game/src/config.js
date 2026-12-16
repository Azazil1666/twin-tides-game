// config.js — shared constants for TWIN TIDES.
//
// This module is the single source of truth for the game's shape:
// how many harbours exist, how many lies hide in each one, what the
// eight worlds look like, which motifs can appear, and where the two
// panels sit on the 1280x720 stage. Scene generation, rendering and
// input all read from here so the numbers can never drift apart.
//
// Design notes:
// - 240 scenes = 8 worlds x 30 harbours each, so a player feels a
//   real change of scenery every thirty boards.
// - 16 differences per scene is the headline promise ("16 Lies
//   Each"); motifs are kept LARGE (see scenes.js) so the challenge
//   is spotting, not squinting.
// - Palettes are bright and high-contrast on purpose. Even the one
//   dark world (Lantern Night) keeps its accents luminous so motifs
//   stay readable against the sky and sea.

/** Game title shown on the menu and in headers. */
export const TITLE = "TWIN TIDES";

/** Total harbours across all worlds. */
export const TOTAL_SCENES = 240;

/** Hidden differences ("lies") in every single harbour. */
export const DIFFS_PER_SCENE = 16;

/**
 * Stage geometry. The canvas is 1280x720; two equal panels sit side
 * by side with a centre gutter, leaving a header band on top for the
 * title, timer and progress. Panel coordinates in scene data are
 * normalised (0..1) and scaled into these rectangles at draw time.
 */
export const LAYOUT = {
  W: 1280,
  H: 720,
  left: { x: 32, y: 118, w: 580, h: 492 },
  right: { x: 668, y: 118, w: 580, h: 492 },
};

/**
 * The eight worlds. Each carries a two-stop sky gradient, sea and
 * sand colours, an accent used for UI trim, a dark flag (so text and
 * outlines can flip), and a one-line blurb for the world intro card.
 */
export const WORLDS = [
  {
    name: "Dawn Harbour",
    sky: ["#ffd9a0", "#fff3d6"],
    sea: "#2ec4b6",
    sand: "#f6e3b4",
    accent: "#ff7f51",
    dark: false,
    blurb: "First light, calm water, and sixteen small lies.",
  },
  {
    name: "Coral Market",
    sky: ["#8be9fd", "#e0fbff"],
    sea: "#00b4d8",
    sand: "#ffe5d9",
    accent: "#ff4d8d",
    dark: false,
    blurb: "Stalls, sails and coral-bright clutter everywhere.",
  },
  {
    name: "Storm Pier",
    sky: ["#5a6b8c", "#a8bdd8"],
    sea: "#2f5d8a",
    sand: "#c9b896",
    accent: "#ffd166",
    dark: false,
    blurb: "Grey skies, choppy waves, tricks in the spray.",
  },
  {
    name: "Lantern Night",
    sky: ["#1b2350", "#3d348b"],
    sea: "#14506e",
    sand: "#6b5b95",
    accent: "#ffb703",
    dark: true,
    blurb: "A thousand lanterns, and some of them are lying.",
  },
  {
    name: "Ice Dock",
    sky: ["#caf0f8", "#ffffff"],
    sea: "#48cae4",
    sand: "#edf6f9",
    accent: "#4361ee",
    dark: false,
    blurb: "Frozen ropes, bright ice, colder deceptions.",
  },
  {
    name: "Jungle River",
    sky: ["#b7e4c7", "#fefae0"],
    sea: "#2a9d8f",
    sand: "#e9c46a",
    accent: "#e76f51",
    dark: false,
    blurb: "Palms lean over the water; so do the lies.",
  },
  {
    name: "Oasis Port",
    sky: ["#ffe8b6", "#fff8e7"],
    sea: "#06d6a0",
    sand: "#f4d58d",
    accent: "#ef476f",
    dark: false,
    blurb: "Desert gold meets harbour blue at the oasis.",
  },
  {
    name: "Volcano Bay",
    sky: ["#ffb4a2", "#ffe5d9"],
    sea: "#118ab2",
    sand: "#b08968",
    accent: "#d90429",
    dark: false,
    blurb: "Warm ash, bright sails, and a mountain watching.",
  },
];

/**
 * Motif kinds the renderer knows how to draw. Scenes mix these by
 * zone (sky / sea / dock) — see scenes.js for the zoning rules.
 */
export const MOTIF_KINDS = [
  "boat",
  "sail",
  "lighthouse",
  "buoy",
  "crate",
  "barrel",
  "gull",
  "anchor",
  "flag",
  "lantern",
  "shell",
  "crab",
  "turtle",
  "palm",
  "house",
  "star",
  "sun",
  "cloud",
  "wave",
  "rope",
  "bridge",
  "moon",
  "gem",
  "bell",
];

/**
 * Bright motif colours. Index-based (motif.c / diff.altC) so a
 * "colour" lie can jump to a far-away entry and stay obvious once
 * spotted. Sixteen entries, all saturated, none near-white.
 */
export const PALETTE = [
  "#ff595e", // coral red
  "#ff924c", // tangerine
  "#ffca3a", // harbour gold
  "#8ac926", // kelp green
  "#2ec4b6", // lagoon teal
  "#1982c4", // deep sea blue
  "#6a4c93", // dusk purple
  "#ff4d8d", // market pink
  "#f15bb5", // orchid
  "#00bbf9", // sky cyan
  "#00f5d4", // mint flash
  "#fee440", // signal yellow
  "#e76f51", // terracotta
  "#4361ee", // royal blue
  "#9b5de5", // violet
  "#06d6a0", // emerald
];

/**
 * The 48 named tricks. Every difference in a scene is labelled with
 * one of these (16 distinct per scene), so the found-lie toast can
 * name the deception — "The Vanishing Buoy!" — instead of just
 * counting it. Harbour-themed throughout.
 */
export const TRICKS = [
  "The Vanishing Buoy",
  "The Painted Sail",
  "The Shrinking Lighthouse",
  "The Backwards Gull",
  "The Swapped Anchor",
  "The Growing Crate",
  "The Recoloured Lantern",
  "The Missing Barrel",
  "The Flipped Flag",
  "The Giant Shell",
  "The Crab Disguise",
  "The Turtle Switch",
  "The Leaning Palm",
  "The Doubled Wave",
  "The Silent Bell",
  "The Stolen Star",
  "The Second Moon",
  "The Painted Sun",
  "The Drifting Cloud",
  "The Knotted Rope",
  "The Broken Bridge",
  "The Hidden Gem",
  "The Painted House",
  "The Upside-Down Boat",
  "The Invisible Mast",
  "The Golden Buoy",
  "The Shrinking Sail",
  "The Turned Lighthouse",
  "The Vanishing Gull",
  "The Painted Anchor",
  "The Swapped Crate",
  "The Growing Barrel",
  "The Flipped Lantern",
  "The Recoloured Flag",
  "The Missing Shell",
  "The Giant Crab",
  "The Painted Turtle",
  "The Vanishing Palm",
  "The Flipped Wave",
  "The Growing Bell",
  "The Swapped Star",
  "The Painted Moon",
  "The Shrinking Sun",
  "The Recoloured Cloud",
  "The Vanishing Rope",
  "The Painted Bridge",
  "The Growing Gem",
  "The Swapped House",
];
