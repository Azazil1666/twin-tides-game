// TWIN TIDES — 240 Harbours, 16 Lies Each: hand-in entry point.
//
// Copies the finished game and its screenshots into the output
// directory, then writes the dossier that describes them. The game
// itself is plain static files under game/; nothing is built here.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

const gameSource = join(here, 'game');
const shotsSource = join(here, 'screenshots');
const gameTarget = join(outputDir, 'game');
const shotsTarget = join(outputDir, 'screenshots');

if (!existsSync(join(gameSource, 'index.html'))) {
  throw new Error('TWIN TIDES hand-in: game/index.html is missing, nothing to hand in');
}

mkdirSync(outputDir, { recursive: true });

// Fresh copies every run, so the dossier always describes exactly the
// files sitting beside it in the output directory.
cpSync(gameSource, gameTarget, { recursive: true, force: true });
if (existsSync(shotsSource)) {
  cpSync(shotsSource, shotsTarget, { recursive: true, force: true });
} else {
  mkdirSync(shotsTarget, { recursive: true });
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`TWIN TIDES hand-in complete: game, screenshots and dossier.json written to ${outputDir}`);
