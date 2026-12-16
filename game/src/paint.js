// paint.js — all canvas drawing for TWIN TIDES.
// Bright, bold harbour scenes: sky, hills, sea, dock, then big motifs.
// Background detail is seeded from scene.index so both panels (and every
// screenshot) show identical scenery — only the diffs ever change.
import { PALETTE } from './config.js';
const INK = '#14313f'; const GOLD = '#ffc93c';
const MAGENTA = '#ff2fb3'; const CYAN = '#19e3ff'; const CREAM = '#fff6e5';
// ---------------------------------------------------------------- helpers
// Tiny deterministic RNG (mulberry32) — stable scenery, no Math.random.
function rng(seed) { let a = (seed >>> 0) || 1; return function next() { a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// A motif/diff colour may be a PALETTE index or a raw CSS colour string.
function colourOf(c, fallback) { if (typeof c === 'string' && c) return c;
  if (Number.isInteger(c) && PALETTE[c]) return PALETTE[c]; return fallback || '#ff6b6b'; }
// Lighten (amt > 0) or darken (amt < 0) a #rgb / #rrggbb colour.
function shade(hex, amt) { if (typeof hex !== 'string' || hex[0] !== '#') return hex; let h = hex.slice(1);
  if (h.length === 3) h = h.split('').map((ch) => ch + ch).join(''); if (h.length !== 6) return hex;
  const n = parseInt(h, 16); const mix = (v) => Math.round(amt > 0 ? v + (255 - v) * amt : v * (1 + amt));
  const r = mix((n >> 16) & 255), g = mix((n >> 8) & 255), b = mix(n & 255); return `rgb(${r},${g},${b})`; }
// scene.world.sky / .sea may be a colour or a [top, bottom] pair.
function gradientPair(value, top, bottom) { if (Array.isArray(value) && value.length) {
    return [value[0] || top, value[1] || value[0] || bottom]; }
  if (typeof value === 'string' && value) return [shade(value, 0.38), shade(value, -0.12)];
  return [top, bottom]; }
export function roundRectPath(ctx, x, y, w, h, r) { const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath(); ctx.moveTo(x + rad, y); ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad); ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad); ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad); ctx.lineTo(x, y + rad); ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath(); }
// Fill current path (if fill given) and stroke it with the ink outline.
function fs(ctx, fill, lw) { ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.strokeStyle = INK; ctx.lineWidth = lw || 3;
  ctx.stroke(); }
function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2); }
function ellipse(ctx, x, y, rx, ry, rot) { ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2); }
function poly(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); }
function line(ctx, x1, y1, x2, y2, colour, lw) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = colour; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke(); }
// Stroke a path twice: fat ink underneath, colour on top — outlined ropes,
// masts, trunks and anchor shafts that stay readable at thumbnail size.
function doubleStroke(ctx, pathFn, colour, lw) { ctx.lineCap = 'round'; ctx.lineJoin = 'round'; pathFn();
  ctx.strokeStyle = INK; ctx.lineWidth = lw + Math.max(2.5, lw * 0.55); ctx.stroke(); pathFn();
  ctx.strokeStyle = colour; ctx.lineWidth = lw; ctx.stroke(); }
function starPath(ctx, cx, cy, rOut, rIn, points, rot) { ctx.beginPath();
  for (let i = 0; i < points * 2; i++) { const r = i % 2 === 0 ? rOut : rIn;
    const a = (rot || -Math.PI / 2) + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.closePath(); }
function sparkle(ctx, x, y, r, colour, alpha) { ctx.save(); ctx.globalAlpha = alpha;
  line(ctx, x - r, y, x + r, y, colour, Math.max(1.6, r * 0.32));
  line(ctx, x, y - r, x, y + r, colour, Math.max(1.6, r * 0.32)); ctx.restore(); }
// ------------------------------------------------------------- backdrop
export function drawBackdrop(ctx, W, H, world) {
  const sea = gradientPair(world && world.sea, '#0e6e8c', '#083b57');
  const grad = ctx.createLinearGradient(0, 0, W * 0.35, H); grad.addColorStop(0, '#06283d');
  grad.addColorStop(0.55, shade(sea[1], -0.35)); grad.addColorStop(1, '#07304a'); ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Subtle stars up top, wave arcs along the bottom — fixed seed.
  const rand = rng(987654321); for (let i = 0; i < 110; i++) {
    const x = rand() * W, y = rand() * H * 0.72, r = 0.8 + rand() * 1.7;
    ctx.globalAlpha = 0.18 + rand() * 0.5; ctx.fillStyle = '#dff6ff'; ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); } ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(140,225,255,0.16)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let row = 0; row < 4; row++) { const y = H * (0.84 + row * 0.045); const off = (row % 2) * 26;
    for (let x = -30 + off; x < W + 30; x += 52) { ctx.beginPath();
      ctx.arc(x, y, 17, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); } }
  // Vignette so the panels pop off the background.
  const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34, W / 2, H / 2, Math.max(W, H) * 0.78);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(2,12,22,0.5)'); ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H); }
// ------------------------------------------------------- panel scenery
function drawCloudShape(ctx, x, y, w, fill, alpha) { const u = w / 2; ctx.save(); ctx.globalAlpha = alpha;
  ctx.beginPath(); ctx.moveTo(x - u, y + u * 0.42);
  ctx.quadraticCurveTo(x - u * 1.05, y - u * 0.3, x - u * 0.42, y - u * 0.34);
  ctx.quadraticCurveTo(x - u * 0.22, y - u * 0.92, x + u * 0.28, y - u * 0.72);
  ctx.quadraticCurveTo(x + u * 0.92, y - u * 0.8, x + u, y + u * 0.42); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.restore(); }
function drawSky(ctx, panel, horizon, world, rand, skyPair) {
  const grad = ctx.createLinearGradient(0, panel.y, 0, horizon); grad.addColorStop(0, skyPair[0]);
  grad.addColorStop(1, skyPair[1]); ctx.fillStyle = grad;
  ctx.fillRect(panel.x, panel.y, panel.w, horizon - panel.y + 2);
  const night = !!(world.night || world.moon || world.time === 'night');
  const sx = panel.x + panel.w * (0.16 + rand() * 0.68);
  const sy = panel.y + panel.h * (0.1 + rand() * 0.16); const sr = panel.w * 0.075;
  const glow = ctx.createRadialGradient(sx, sy, sr * 0.4, sx, sy, sr * 3.1);
  glow.addColorStop(0, night ? 'rgba(220,235,255,0.5)' : 'rgba(255,224,120,0.65)');
  glow.addColorStop(1, 'rgba(255,224,120,0)'); ctx.fillStyle = glow;
  ctx.fillRect(sx - sr * 3.1, sy - sr * 3.1, sr * 6.2, sr * 6.2); if (night) { ctx.save();
    ctx.translate(sx, sy); ctx.beginPath(); ctx.arc(0, 0, sr, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(sr * 0.42, 0, sr * 0.84, Math.PI * 1.5, Math.PI * 0.5, true); ctx.closePath();
    ctx.fillStyle = '#fdf3c9'; ctx.fill(); ctx.restore(); for (let i = 0; i < 26; i++) {
      sparkle(ctx, panel.x + rand() * panel.w, panel.y + rand() * panel.h * 0.42,
        2.4 + rand() * 2.6, '#ffffff', 0.35 + rand() * 0.45); } } else { circle(ctx, sx, sy, sr);
    fs(ctx, '#ffd93c', 3); circle(ctx, sx - sr * 0.3, sy - sr * 0.32, sr * 0.34);
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill(); }
  // Clouds and distant gulls — identical on both panels.
  for (let i = 0; i < 4; i++) { const cx = panel.x + panel.w * (0.1 + rand() * 0.82);
    const cy = panel.y + panel.h * (0.07 + rand() * 0.3);
    drawCloudShape(ctx, cx, cy, panel.w * (0.16 + rand() * 0.15), '#ffffff', night ? 0.5 : 0.92); }
  ctx.strokeStyle = 'rgba(20,49,63,0.55)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const bx = panel.x + panel.w * (0.08 + rand() * 0.84);
    const by = panel.y + panel.h * (0.08 + rand() * 0.26); const bw = 7 + rand() * 7; ctx.beginPath();
    ctx.arc(bx - bw * 0.55, by, bw * 0.55, Math.PI * 1.15, Math.PI * 1.95);
    ctx.arc(bx + bw * 0.55, by, bw * 0.55, Math.PI * 1.05, Math.PI * 1.85); ctx.stroke(); } }
function drawHills(ctx, panel, horizon, rand, seaPair) { const layers = [
    { lift: 0.16, colour: shade(seaPair[0], -0.05), alpha: 0.5 },
    { lift: 0.1, colour: shade(seaPair[1], 0.08), alpha: 0.72 }, ]; for (const layer of layers) {
    ctx.save(); ctx.globalAlpha = layer.alpha; ctx.beginPath(); ctx.moveTo(panel.x - 4, horizon + 3);
    const peaks = 5; for (let i = 0; i <= peaks; i++) { const x = panel.x + (panel.w * i) / peaks;
      const y = horizon - panel.h * layer.lift * (0.35 + rand() * 0.85);
      const midX = panel.x + (panel.w * (i - 0.5)) / peaks; if (i === 0) ctx.lineTo(x, y);
      else ctx.quadraticCurveTo(midX, horizon + 2, x, y); } ctx.lineTo(panel.x + panel.w + 4, horizon + 3);
    ctx.closePath(); ctx.fillStyle = layer.colour; ctx.fill(); ctx.restore(); } }
function drawSea(ctx, panel, seaTop, dockTop, rand, seaPair) {
  const grad = ctx.createLinearGradient(0, seaTop, 0, panel.y + panel.h); grad.addColorStop(0, seaPair[0]);
  grad.addColorStop(1, seaPair[1]); ctx.fillStyle = grad;
  ctx.fillRect(panel.x, seaTop, panel.w, panel.y + panel.h - seaTop);
  // Bright horizon line where sea meets sky.
  line(ctx, panel.x, seaTop + 1, panel.x + panel.w, seaTop + 1, 'rgba(255,255,255,0.65)', 2.4);
  // Two tiny distant sailboats on the horizon.
  for (let i = 0; i < 2; i++) { const bx = panel.x + panel.w * (0.12 + rand() * 0.76);
    const by = seaTop + panel.h * (0.015 + rand() * 0.035); const bs = panel.w * (0.045 + rand() * 0.03);
    poly(ctx, [[bx, by - bs * 1.5], [bx, by - bs * 0.15], [bx + bs * 0.95, by - bs * 0.15]]);
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
    poly(ctx, [[bx - bs, by], [bx + bs, by], [bx + bs * 0.62, by + bs * 0.42], [bx - bs * 0.62, by + bs * 0.42]]);
    ctx.fillStyle = 'rgba(20,49,63,0.8)'; ctx.fill(); }
  // Rows of cheerful wave strokes.
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  const rowGap = Math.max(15, panel.h * 0.052);
  for (let y = seaTop + rowGap; y < dockTop - 4; y += rowGap) { const off = rand() * 34;
    for (let x = panel.x - 20 + off; x < panel.x + panel.w + 20; x += 42) { ctx.beginPath();
      ctx.arc(x, y + (rand() - 0.5) * 4, 12 + rand() * 5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } }
  // Sun-sparkles dancing on the water.
  for (let i = 0; i < 24; i++) { const x = panel.x + rand() * panel.w;
    const y = seaTop + rand() * Math.max(10, dockTop - seaTop);
    sparkle(ctx, x, y, 2.6 + rand() * 3.4, '#ffffff', 0.3 + rand() * 0.45); } }
function drawDock(ctx, panel, dockTop, rand) { const bottom = panel.y + panel.h;
  const grad = ctx.createLinearGradient(0, dockTop, 0, bottom); grad.addColorStop(0, '#b07a45');
  grad.addColorStop(1, '#7c4f28'); ctx.fillStyle = grad;
  ctx.fillRect(panel.x, dockTop, panel.w, bottom - dockTop);
  line(ctx, panel.x, dockTop + 1.5, panel.x + panel.w, dockTop + 1.5, '#e8b878', 3);
  // Plank seams and nail heads.
  const plankW = panel.w / 9; ctx.strokeStyle = 'rgba(60,35,16,0.55)'; ctx.lineWidth = 2;
  for (let i = 1; i < 9; i++) { const x = panel.x + plankW * i; ctx.beginPath(); ctx.moveTo(x, dockTop + 3);
    ctx.lineTo(x, bottom); ctx.stroke(); } ctx.fillStyle = 'rgba(50,30,14,0.7)';
  for (let i = 0; i < 9; i++) { const x = panel.x + plankW * (i + 0.5); for (const fy of [0.3, 0.72]) {
      ctx.beginPath();
      ctx.arc(x + (rand() - 0.5) * 4, dockTop + (bottom - dockTop) * fy, 1.8, 0, Math.PI * 2); ctx.fill(); }
  }
  // Posts with a sagging rope between them.
  const postXs = [0.06, 0.36, 0.64, 0.94].map((f) => panel.x + panel.w * f); for (const px of postXs) {
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(px - 5, dockTop - panel.h * 0.045, 10, bottom - dockTop + panel.h * 0.045);
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.strokeRect(px - 5, dockTop - panel.h * 0.045, 10, bottom - dockTop + panel.h * 0.045);
    circle(ctx, px, dockTop - panel.h * 0.045, 6); fs(ctx, '#8a5a30', 2); } ctx.strokeStyle = '#e8d9b0';
  ctx.lineWidth = 3; ctx.lineCap = 'round'; for (let i = 0; i < postXs.length - 1; i++) { ctx.beginPath();
    ctx.moveTo(postXs[i], dockTop - panel.h * 0.032); ctx.quadraticCurveTo(
      (postXs[i] + postXs[i + 1]) / 2, dockTop + panel.h * 0.012, postXs[i + 1], dockTop - panel.h * 0.032);
    ctx.stroke(); } }
// ------------------------------------------------------------ motifs
// Every kind is a bold flat icon drawn in a box of half-extent u = size/2,
// main colour + white/dark accents + ink outline. Readable at 200px wide.
function drawVessel(ctx, kind, u, colour, lw) { if (kind === 'boat') {
    poly(ctx, [[0, -u * 0.92], [0, u * 0.02], [u * 0.62, u * 0.02]]); fs(ctx, '#ffffff', lw);
    doubleStroke(ctx, () => { ctx.beginPath(); ctx.moveTo(0, -u); ctx.lineTo(0, u * 0.25); }, '#8a5a30', lw * 1.1);
    poly(ctx, [[-u, u * 0.08], [u, u * 0.08], [u * 0.66, u * 0.78], [-u * 0.66, u * 0.78]]);
    fs(ctx, colour, lw); line(ctx, -u, u * 0.08, u, u * 0.08, '#ffffff', lw * 1.5);
    for (const fx of [-0.45, 0, 0.45]) { circle(ctx, u * fx, u * 0.45, u * 0.13);
      fs(ctx, '#ffffff', lw * 0.8); } } else if (kind === 'sail') {
    poly(ctx, [[u * 0.08, -u], [u * 0.08, u * 0.32], [u * 0.88, u * 0.32]]); fs(ctx, colour, lw);
    poly(ctx, [[-u * 0.1, -u * 0.72], [-u * 0.1, u * 0.32], [-u * 0.78, u * 0.32]]); fs(ctx, '#ffffff', lw);
    starPath(ctx, u * 0.34, -u * 0.28, u * 0.2, u * 0.09, 5); ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill();
    doubleStroke(ctx, () => { ctx.beginPath(); ctx.moveTo(0, -u); ctx.lineTo(0, u * 0.45); }, '#8a5a30', lw);
    poly(ctx, [[-u * 0.92, u * 0.42], [u * 0.92, u * 0.42], [u * 0.6, u * 0.85], [-u * 0.6, u * 0.85]]);
    fs(ctx, shade(colour, -0.28), lw); } else if (kind === 'lighthouse') {
    // Light beams first, behind the tower.
    ctx.save(); ctx.globalAlpha = 0.32;
    poly(ctx, [[0, -u * 0.62], [-u * 1.25, -u * 0.95], [-u * 1.25, -u * 0.3]]);
    ctx.fillStyle = '#ffe98a'; ctx.fill();
    poly(ctx, [[0, -u * 0.62], [u * 1.25, -u * 0.95], [u * 1.25, -u * 0.3]]); ctx.fill(); ctx.restore();
    poly(ctx, [[-u * 0.44, u], [u * 0.44, u], [u * 0.29, -u * 0.42], [-u * 0.29, -u * 0.42]]);
    fs(ctx, '#ffffff', lw);
    poly(ctx, [[-u * 0.375, u * 0.18], [u * 0.375, u * 0.18], [u * 0.345, u * 0.52], [-u * 0.345, u * 0.52]]);
    ctx.fillStyle = colour; ctx.fill();
    poly(ctx, [[-u * 0.425, u * 0.72], [u * 0.425, u * 0.72], [u * 0.44, u], [-u * 0.44, u]]); ctx.fill();
    ctx.beginPath(); ctx.arc(0, u * 0.98, u * 0.17, Math.PI, 0); ctx.lineTo(u * 0.17, u);
    ctx.lineTo(-u * 0.17, u); ctx.closePath(); fs(ctx, INK, lw * 0.7); ctx.fillStyle = INK;
    ctx.fillRect(-u * 0.42, -u * 0.5, u * 0.84, u * 0.1);
    ctx.fillRect(-u * 0.32, -u * 0.84, u * 0.64, u * 0.36); circle(ctx, 0, -u * 0.66, u * 0.17);
    fs(ctx, '#ffe14d', lw * 0.7);
    poly(ctx, [[-u * 0.44, -u * 0.84], [u * 0.44, -u * 0.84], [0, -u * 1.18]]); fs(ctx, colour, lw);
  } else if (kind === 'buoy') {
    doubleStroke(ctx, () => { ctx.beginPath(); ctx.moveTo(0, -u * 0.42); ctx.lineTo(0, -u * 0.78); }, INK, lw);
    circle(ctx, 0, -u * 0.88, u * 0.17); fs(ctx, '#ffe14d', lw * 0.8);
    poly(ctx, [[-u * 0.46, -u * 0.42], [u * 0.46, -u * 0.42], [u * 0.72, u * 0.62], [-u * 0.72, u * 0.62]]);
    fs(ctx, colour, lw);
    poly(ctx, [[-u * 0.585, u * 0.05], [u * 0.585, u * 0.05], [u * 0.65, u * 0.34], [-u * 0.65, u * 0.34]]);
    ctx.fillStyle = '#ffffff'; ctx.fill(); ellipse(ctx, 0, u * 0.68, u * 0.78, u * 0.16);
    fs(ctx, shade(colour, -0.3), lw * 0.8); ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = lw * 0.9; ctx.lineCap = 'round'; ctx.beginPath();
    ctx.arc(-u * 0.55, u * 0.95, u * 0.34, Math.PI * 1.1, Math.PI * 1.9);
    ctx.arc(u * 0.55, u * 0.95, u * 0.34, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  } else if (kind === 'bridge') { ctx.beginPath(); ctx.moveTo(-u, u * 0.28);
    ctx.quadraticCurveTo(0, -u * 0.52, u, u * 0.28); ctx.lineTo(u, u * 0.58);
    ctx.quadraticCurveTo(0, -u * 0.2, -u, u * 0.58); ctx.closePath(); fs(ctx, colour, lw);
    for (const fx of [-0.62, 0, 0.62]) { const topY = u * (0.28 - 0.62 * (1 - fx * fx)) + u * 0.3;
      doubleStroke(ctx, () => { ctx.beginPath(); ctx.moveTo(u * fx, topY); ctx.lineTo(u * fx, u * 0.92);
      }, shade(colour, -0.3), lw * 1.15); } ctx.beginPath(); ctx.moveTo(-u, -u * 0.02);
    ctx.quadraticCurveTo(0, -u * 0.86, u, -u * 0.02); ctx.strokeStyle = INK; ctx.lineWidth = lw * 1.7;
    ctx.lineCap = 'round'; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-u, -u * 0.02);
    ctx.quadraticCurveTo(0, -u * 0.86, u, -u * 0.02); ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = lw * 0.95; ctx.stroke(); for (const fx of [-0.66, -0.33, 0, 0.33, 0.66]) {
      const railY = -u * 0.02 - u * 0.42 * (1 - fx * fx); const deckY = u * 0.28 - u * 0.4 * (1 - fx * fx);
      line(ctx, u * fx, railY, u * fx, deckY, INK, lw * 0.8); } } }
function drawCargo(ctx, kind, u, colour, lw) { if (kind === 'crate') { ctx.beginPath();
    ctx.rect(-u * 0.82, -u * 0.82, u * 1.64, u * 1.64); fs(ctx, colour, lw); ctx.beginPath();
    ctx.rect(-u * 0.58, -u * 0.58, u * 1.16, u * 1.16); ctx.strokeStyle = 'rgba(20,49,63,0.65)';
    ctx.lineWidth = lw * 0.85; ctx.stroke();
    line(ctx, -u * 0.82, -u * 0.82, u * 0.82, u * 0.82, 'rgba(20,49,63,0.65)', lw * 0.85);
    line(ctx, u * 0.82, -u * 0.82, -u * 0.82, u * 0.82, 'rgba(20,49,63,0.65)', lw * 0.85);
    for (const [fx, fy] of [[-0.68, -0.68], [0.68, -0.68], [-0.68, 0.68], [0.68, 0.68]]) {
      circle(ctx, u * fx, u * fy, u * 0.07); ctx.fillStyle = INK; ctx.fill(); }
  } else if (kind === 'barrel') { ctx.beginPath(); ctx.moveTo(-u * 0.54, -u * 0.86);
    ctx.quadraticCurveTo(-u * 0.88, 0, -u * 0.54, u * 0.86); ctx.lineTo(u * 0.54, u * 0.86);
    ctx.quadraticCurveTo(u * 0.88, 0, u * 0.54, -u * 0.86); ctx.closePath(); fs(ctx, colour, lw);
    ellipse(ctx, 0, -u * 0.86, u * 0.54, u * 0.16); fs(ctx, shade(colour, 0.35), lw * 0.8);
    for (const fy of [-0.42, 0.42]) { ctx.beginPath(); ctx.moveTo(-u * 0.78, u * fy);
      ctx.quadraticCurveTo(0, u * (fy + 0.14), u * 0.78, u * fy); ctx.strokeStyle = INK;
      ctx.lineWidth = lw * 1.25; ctx.stroke(); } for (const fx of [-0.34, 0, 0.34]) { ctx.beginPath();
      ctx.moveTo(u * fx, -u * 0.8); ctx.quadraticCurveTo(u * fx * 1.45, 0, u * fx, u * 0.8);
      ctx.strokeStyle = 'rgba(20,49,63,0.4)'; ctx.lineWidth = lw * 0.7; ctx.stroke(); }
  } else if (kind === 'anchor') { circle(ctx, 0, -u * 0.78, u * 0.2); ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 1.5; ctx.stroke(); circle(ctx, 0, -u * 0.78, u * 0.2); ctx.strokeStyle = colour;
    ctx.lineWidth = lw * 0.85; ctx.stroke();
    doubleStroke(ctx, () => { ctx.beginPath(); ctx.moveTo(0, -u * 0.6); ctx.lineTo(0, u * 0.72); }, colour, lw * 1.35);
    doubleStroke(ctx, () => { ctx.beginPath(); ctx.moveTo(-u * 0.52, -u * 0.3); ctx.lineTo(u * 0.52, -u * 0.3); }, colour, lw * 1.2);
    doubleStroke(ctx, () => { ctx.beginPath();
      ctx.arc(0, u * 0.08, u * 0.78, Math.PI * 0.18, Math.PI * 0.82); }, colour, lw * 1.35);
    for (const s of [-1, 1]) {
      poly(ctx, [[s * u * 0.78, u * 0.34], [s * u * 0.42, u * 0.3], [s * u * 0.72, -u * 0.08]]);
      fs(ctx, colour, lw * 0.8); } } else if (kind === 'flag') {
    doubleStroke(ctx, () => { ctx.beginPath(); ctx.moveTo(-u * 0.58, -u); ctx.lineTo(-u * 0.58, u); }, '#8a5a30', lw * 1.15);
    circle(ctx, -u * 0.58, -u * 1.04, u * 0.11); fs(ctx, GOLD, lw * 0.7); ctx.beginPath();
    ctx.moveTo(-u * 0.58, -u * 0.94); ctx.quadraticCurveTo(u * 0.12, -u * 1.12, u * 0.92, -u * 0.78);
    ctx.quadraticCurveTo(u * 0.2, -u * 0.52, -u * 0.58, -u * 0.32); ctx.closePath(); fs(ctx, colour, lw);
    starPath(ctx, u * 0.08, -u * 0.68, u * 0.21, u * 0.095, 5); ctx.fillStyle = '#ffffff'; ctx.fill();
  } else if (kind === 'lantern') { circle(ctx, 0, u * 0.08, u * 0.98);
    ctx.fillStyle = 'rgba(255,214,90,0.32)'; ctx.fill(); ctx.beginPath();
    ctx.arc(0, -u * 0.62, u * 0.3, Math.PI, 0); ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
    poly(ctx, [[-u * 0.52, -u * 0.42], [u * 0.52, -u * 0.42], [u * 0.34, -u * 0.68], [-u * 0.34, -u * 0.68]]);
    fs(ctx, colour, lw); roundRectPath(ctx, -u * 0.46, -u * 0.42, u * 0.92, u * 1.06, u * 0.18);
    fs(ctx, '#ffe9a3', lw); ellipse(ctx, 0, u * 0.14, u * 0.17, u * 0.32); fs(ctx, '#ff9f2e', lw * 0.6);
    line(ctx, -u * 0.46, -u * 0.05, u * 0.46, -u * 0.05, colour, lw * 0.9);
    line(ctx, -u * 0.46, u * 0.32, u * 0.46, u * 0.32, colour, lw * 0.9); ctx.fillStyle = colour;
    ctx.fillRect(-u * 0.52, u * 0.64, u * 1.04, u * 0.18); ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.8;
    ctx.strokeRect(-u * 0.52, u * 0.64, u * 1.04, u * 0.18); } else if (kind === 'rope') {
    for (const fr of [0.78, 0.54, 0.31]) { circle(ctx, -u * 0.12, -u * 0.08, u * fr); ctx.strokeStyle = INK;
      ctx.lineWidth = lw * 1.9; ctx.stroke(); circle(ctx, -u * 0.12, -u * 0.08, u * fr);
      ctx.strokeStyle = colour; ctx.lineWidth = lw * 1.25; ctx.stroke(); } doubleStroke(ctx, () => {
      ctx.beginPath(); ctx.moveTo(u * 0.42, u * 0.42);
      ctx.quadraticCurveTo(u * 1.05, u * 0.55, u * 0.92, u * 0.98); }, colour, lw * 1.25);
    circle(ctx, -u * 0.12, -u * 0.08, u * 0.1); ctx.fillStyle = INK; ctx.fill();
  } else if (kind === 'bell') { circle(ctx, 0, -u * 0.86, u * 0.16); ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 1.1; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-u * 0.56, u * 0.5);
    ctx.quadraticCurveTo(-u * 0.62, -u * 0.52, 0, -u * 0.68);
    ctx.quadraticCurveTo(u * 0.62, -u * 0.52, u * 0.56, u * 0.5); ctx.lineTo(u * 0.78, u * 0.74);
    ctx.lineTo(-u * 0.78, u * 0.74); ctx.closePath(); fs(ctx, colour, lw); ctx.beginPath();
    ctx.moveTo(-u * 0.6, u * 0.34); ctx.quadraticCurveTo(0, u * 0.5, u * 0.6, u * 0.34);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = lw; ctx.stroke(); ctx.beginPath();
    ctx.arc(-u * 0.3, -u * 0.28, u * 0.3, Math.PI * 0.9, Math.PI * 1.55);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.stroke(); circle(ctx, 0, u * 0.9, u * 0.17);
    fs(ctx, shade(colour, -0.3), lw * 0.8); } }
function drawCreature(ctx, kind, u, colour, lw) { if (kind === 'gull') {
    poly(ctx, [[-u * 0.62, u * 0.18], [-u * 1.05, u * 0.52], [-u * 0.42, u * 0.55]]);
    fs(ctx, shade(colour, -0.15), lw * 0.8); ctx.beginPath(); ctx.moveTo(-u * 0.25, -u * 0.05);
    ctx.quadraticCurveTo(-u * 0.95, -u * 0.95, u * 0.32, -u * 0.42);
    ctx.quadraticCurveTo(-u * 0.15, -u * 0.5, -u * 0.25, -u * 0.05); ctx.closePath(); fs(ctx, colour, lw);
    ellipse(ctx, 0, u * 0.22, u * 0.72, u * 0.42, -0.18); fs(ctx, '#ffffff', lw);
    circle(ctx, u * 0.58, -u * 0.18, u * 0.34); fs(ctx, '#ffffff', lw);
    poly(ctx, [[u * 0.86, -u * 0.24], [u * 1.22, -u * 0.08], [u * 0.84, u * 0.04]]);
    fs(ctx, '#ff9f2e', lw * 0.7); circle(ctx, u * 0.66, -u * 0.26, u * 0.07); ctx.fillStyle = INK;
    ctx.fill(); ctx.beginPath(); ctx.arc(-u * 0.05, u * 0.18, u * 0.4, Math.PI * 0.15, Math.PI * 0.75);
    ctx.strokeStyle = colour; ctx.lineWidth = lw * 1.1; ctx.stroke(); } else if (kind === 'crab') {
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { doubleStroke(ctx, () => { ctx.beginPath();
          ctx.moveTo(s * u * 0.5, u * (0.18 + i * 0.2)); ctx.lineTo(s * u * 0.98, u * (0.34 + i * 0.24));
        }, shade(colour, -0.2), lw * 0.95); } doubleStroke(ctx, () => { ctx.beginPath();
        ctx.moveTo(s * u * 0.42, -u * 0.22);
        ctx.quadraticCurveTo(s * u * 0.78, -u * 0.4, s * u * 0.82, -u * 0.62); }, colour, lw * 1.2);
      circle(ctx, s * u * 0.82, -u * 0.66, u * 0.34); fs(ctx, colour, lw);
      poly(ctx, [[s * u * 0.82, -u * 0.66], [s * u * 1.18, -u * 0.92], [s * u * 1.12, -u * 0.44]]);
      ctx.fillStyle = '#ffffff'; ctx.fill(); } ellipse(ctx, 0, u * 0.14, u * 0.66, u * 0.5);
    fs(ctx, colour, lw); ellipse(ctx, 0, u * 0.3, u * 0.44, u * 0.28);
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fill(); for (const s of [-1, 1]) {
      line(ctx, s * u * 0.2, -u * 0.3, s * u * 0.26, -u * 0.62, INK, lw * 0.9);
      circle(ctx, s * u * 0.27, -u * 0.7, u * 0.15); fs(ctx, '#ffffff', lw * 0.7);
      circle(ctx, s * u * 0.27, -u * 0.7, u * 0.065); ctx.fillStyle = INK; ctx.fill(); } ctx.beginPath();
    ctx.arc(0, u * 0.08, u * 0.24, Math.PI * 0.15, Math.PI * 0.85); ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.85; ctx.stroke(); } else if (kind === 'turtle') {
    for (const [fx, fy, rot] of [[-0.62, 0.52, 0.6], [0.42, 0.58, -0.5], [-0.7, -0.18, -0.7]]) {
      ellipse(ctx, u * fx, u * fy, u * 0.34, u * 0.17, rot); fs(ctx, shade(colour, -0.25), lw * 0.8); }
    circle(ctx, u * 0.84, -u * 0.12, u * 0.3); fs(ctx, shade(colour, 0.22), lw);
    circle(ctx, u * 0.93, -u * 0.2, u * 0.06); ctx.fillStyle = INK; ctx.fill(); ctx.beginPath();
    ctx.arc(-u * 0.08, u * 0.42, u * 0.78, Math.PI, 0); ctx.closePath(); fs(ctx, colour, lw);
    ellipse(ctx, -u * 0.08, u * 0.42, u * 0.8, u * 0.17); fs(ctx, '#ffe9a3', lw * 0.8);
    ellipse(ctx, -u * 0.08, -u * 0.02, u * 0.42, u * 0.3); ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = lw * 0.9; ctx.stroke();
    for (const [fx, fy] of [[-0.52, 0.08], [0.36, 0.08], [-0.08, -0.3]]) {
      circle(ctx, u * fx, u * fy, u * 0.13); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill(); }
  } else if (kind === 'shell') { ctx.beginPath(); ctx.arc(0, u * 0.55, u * 0.92, Math.PI, 0);
    ctx.closePath(); fs(ctx, colour, lw); for (const fr of [0.66, 0.42]) { ctx.beginPath();
      ctx.arc(0, u * 0.55, u * fr, Math.PI, 0); ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = lw * 0.9; ctx.stroke(); } for (let i = 0; i <= 6; i++) {
      const a = Math.PI + (i * Math.PI) / 6;
      line(ctx, 0, u * 0.55, Math.cos(a) * u * 0.92, u * 0.55 + Math.sin(a) * u * 0.92,
        'rgba(20,49,63,0.5)', lw * 0.75); } ellipse(ctx, 0, u * 0.62, u * 0.34, u * 0.18);
    fs(ctx, shade(colour, -0.28), lw * 0.8); circle(ctx, 0, u * 0.55, u * 0.11); ctx.fillStyle = '#ffffff';
    ctx.fill(); } }
function drawNature(ctx, kind, u, colour, lw) { if (kind === 'palm') {
    ellipse(ctx, 0, u * 0.92, u * 0.72, u * 0.2); fs(ctx, '#f2d492', lw * 0.8); doubleStroke(ctx, () => {
      ctx.beginPath(); ctx.moveTo(-u * 0.18, u * 0.92);
      ctx.quadraticCurveTo(u * 0.02, u * 0.1, u * 0.3, -u * 0.42); }, '#9a6a38', lw * 1.7);
    const topX = u * 0.3, topY = -u * 0.42; for (const [dx, dy, cx, cy] of [
      [-1.15, -0.25, -0.55, -0.85], [-0.8, -0.72, -0.35, -1.05],
      [0.15, -0.85, 0.05, -1.1], [0.95, -0.6, 0.6, -1.0], [1.2, 0.02, 0.75, -0.7], ]) {
      doubleStroke(ctx, () => { ctx.beginPath(); ctx.moveTo(topX, topY);
        ctx.quadraticCurveTo(topX + u * cx, topY + u * cy, topX + u * dx, topY + u * dy);
      }, colour, lw * 1.25); } for (const [fx, fy] of [[0.14, -0.3], [0.46, -0.28]]) {
      circle(ctx, u * fx, u * fy, u * 0.14); fs(ctx, '#7c4f28', lw * 0.7); } } else if (kind === 'house') {
    ctx.fillStyle = shade(colour, -0.2); ctx.fillRect(u * 0.42, -u * 0.92, u * 0.26, u * 0.5);
    ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.8; ctx.strokeRect(u * 0.42, -u * 0.92, u * 0.26, u * 0.5);
    ctx.beginPath(); ctx.rect(-u * 0.68, -u * 0.08, u * 1.36, u * 1.02); fs(ctx, CREAM, lw);
    poly(ctx, [[-u * 0.92, -u * 0.06], [0, -u * 0.88], [u * 0.92, -u * 0.06]]); fs(ctx, colour, lw);
    roundRectPath(ctx, -u * 0.2, u * 0.28, u * 0.42, u * 0.66, u * 0.18);
    fs(ctx, shade(colour, -0.25), lw * 0.85); circle(ctx, u * 0.1, u * 0.62, u * 0.055);
    ctx.fillStyle = GOLD; ctx.fill(); for (const fx of [-0.46, 0.46]) { ctx.beginPath();
      ctx.rect(u * fx - u * 0.16, u * 0.14, u * 0.32, u * 0.32); fs(ctx, '#ffe14d', lw * 0.75);
      line(ctx, u * fx, u * 0.14, u * fx, u * 0.46, INK, lw * 0.6);
      line(ctx, u * fx - u * 0.16, u * 0.3, u * fx + u * 0.16, u * 0.3, INK, lw * 0.6); }
  } else if (kind === 'star') { starPath(ctx, 0, 0, u * 0.98, u * 0.46, 5); fs(ctx, colour, lw);
    starPath(ctx, 0, -u * 0.05, u * 0.58, u * 0.27, 5); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
    circle(ctx, 0, 0, u * 0.12); ctx.fillStyle = '#ffffff'; ctx.fill(); } else if (kind === 'sun') {
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; doubleStroke(ctx, () => { ctx.beginPath();
        ctx.moveTo(Math.cos(a) * u * 0.66, Math.sin(a) * u * 0.66);
        ctx.lineTo(Math.cos(a) * u * 1.02, Math.sin(a) * u * 1.02); }, '#ff9f2e', lw * 1.5); }
    circle(ctx, 0, 0, u * 0.64); fs(ctx, colour, lw); circle(ctx, -u * 0.2, -u * 0.08, u * 0.07);
    ctx.fillStyle = INK; ctx.fill(); circle(ctx, u * 0.2, -u * 0.08, u * 0.07); ctx.fill(); ctx.beginPath();
    ctx.arc(0, u * 0.08, u * 0.3, Math.PI * 0.15, Math.PI * 0.85); ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.9; ctx.lineCap = 'round'; ctx.stroke(); for (const s of [-1, 1]) {
      circle(ctx, s * u * 0.38, u * 0.16, u * 0.11); ctx.fillStyle = 'rgba(255,120,120,0.65)'; ctx.fill(); }
  } else if (kind === 'cloud') { ctx.beginPath(); ctx.moveTo(-u * 0.88, u * 0.46);
    ctx.quadraticCurveTo(-u * 1.02, -u * 0.28, -u * 0.44, -u * 0.34);
    ctx.quadraticCurveTo(-u * 0.26, -u * 0.95, u * 0.3, -u * 0.74);
    ctx.quadraticCurveTo(u * 0.95, -u * 0.8, u * 0.88, u * 0.46); ctx.closePath(); fs(ctx, '#ffffff', lw);
    ellipse(ctx, 0, u * 0.34, u * 0.72, u * 0.17); ctx.fillStyle = shade(colour, 0.45);
    ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1; circle(ctx, -u * 0.24, -u * 0.02, u * 0.06);
    ctx.fillStyle = INK; ctx.fill(); circle(ctx, u * 0.24, -u * 0.02, u * 0.06); ctx.fill();
    ctx.beginPath(); ctx.arc(0, u * 0.06, u * 0.22, Math.PI * 0.15, Math.PI * 0.85); ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.8; ctx.stroke(); } else if (kind === 'wave') { ctx.beginPath();
    ctx.moveTo(-u, u * 0.72); ctx.quadraticCurveTo(-u * 0.9, -u * 0.45, u * 0.05, -u * 0.78);
    ctx.quadraticCurveTo(u * 0.95, -u * 0.95, u * 0.92, -u * 0.05);
    ctx.quadraticCurveTo(u * 0.9, u * 0.42, u * 0.3, u * 0.34);
    ctx.quadraticCurveTo(u * 0.72, u * 0.05, u * 0.45, -u * 0.32);
    ctx.quadraticCurveTo(u * 0.05, u * 0.28, u * 0.55, u * 0.72); ctx.closePath(); fs(ctx, colour, lw);
    for (const [fx, fy, fr] of [[-0.55, -0.42, 0.2], [-0.05, -0.72, 0.24], [0.5, -0.68, 0.2], [0.85, -0.3, 0.16]]) {
      circle(ctx, u * fx, u * fy, u * fr); fs(ctx, '#ffffff', lw * 0.65); } ctx.beginPath();
    ctx.arc(-u * 0.35, u * 0.62, u * 0.42, Math.PI * 1.08, Math.PI * 1.92);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
  } else if (kind === 'moon') { ctx.beginPath(); ctx.arc(0, 0, u * 0.88, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(u * 0.38, 0, u * 0.74, Math.PI * 1.5, Math.PI * 0.5, true); ctx.closePath();
    fs(ctx, colour, lw); circle(ctx, -u * 0.42, -u * 0.3, u * 0.13); ctx.fillStyle = 'rgba(20,49,63,0.16)';
    ctx.fill(); circle(ctx, -u * 0.55, u * 0.32, u * 0.1); ctx.fill();
    starPath(ctx, u * 0.62, -u * 0.55, u * 0.26, u * 0.12, 5); fs(ctx, GOLD, lw * 0.65);
  } else if (kind === 'gem') {
    poly(ctx, [[-u * 0.72, -u * 0.52], [u * 0.72, -u * 0.52], [u * 0.46, -u * 0.12], [-u * 0.46, -u * 0.12]]);
    fs(ctx, shade(colour, 0.38), lw);
    poly(ctx, [[-u * 0.46, -u * 0.12], [u * 0.46, -u * 0.12], [0, u * 0.94]]); fs(ctx, colour, lw);
    line(ctx, -u * 0.72, -u * 0.52, -u * 0.46, -u * 0.12, 'rgba(255,255,255,0.85)', lw * 0.75);
    line(ctx, u * 0.72, -u * 0.52, u * 0.46, -u * 0.12, 'rgba(255,255,255,0.85)', lw * 0.75);
    line(ctx, -u * 0.46, -u * 0.12, 0, u * 0.94, 'rgba(255,255,255,0.6)', lw * 0.7);
    line(ctx, u * 0.46, -u * 0.12, 0, u * 0.94, 'rgba(255,255,255,0.6)', lw * 0.7);
    line(ctx, 0, -u * 0.52, 0, -u * 0.12, 'rgba(255,255,255,0.85)', lw * 0.75);
    sparkle(ctx, u * 0.78, -u * 0.78, u * 0.22, '#ffffff', 0.95); } }
const VESSELS = new Set(['boat', 'sail', 'lighthouse', 'buoy', 'bridge']);
const CARGO = new Set(['crate', 'barrel', 'anchor', 'flag', 'lantern', 'rope', 'bell']);
const CREATURES = new Set(['gull', 'crab', 'turtle', 'shell']);
function drawMotif(ctx, kind, px, py, size, colour, flip, rot) { ctx.save(); ctx.translate(px, py);
  if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1); const u = size / 2;
  const lw = Math.max(2.4, size * 0.075);
  // Soft contact shadow so motifs sit in the scene instead of floating.
  ellipse(ctx, 0, u * 0.94, u * 0.72, u * 0.16); ctx.fillStyle = 'rgba(8,40,58,0.2)'; ctx.fill();
  if (VESSELS.has(kind)) drawVessel(ctx, kind, u, colour, lw);
  else if (CARGO.has(kind)) drawCargo(ctx, kind, u, colour, lw);
  else if (CREATURES.has(kind)) drawCreature(ctx, kind, u, colour, lw);
  else drawNature(ctx, kind, u, colour, lw); // palm house star sun cloud wave moon gem
  ctx.restore(); }
// ---------------------------------------------------------- diff logic
function diffType(diff) { const raw = String(diff.type || diff.kind || diff.mode || '').toLowerCase();
  if (raw === 'color') return 'colour';
  if (raw === 'remove' || raw === 'hidden' || raw === 'gone') return 'vanish';
  if (raw === 'bigger' || raw === 'scale-up') return 'grow';
  if (raw === 'smaller' || raw === 'scale-down') return 'shrink'; if (raw === 'mirrored') return 'flip';
  if (raw === 'replace') return 'swap'; return raw; }
// Which motif does this diff belong to? Tolerates the usual schema shapes.
function diffTargetIndex(diff, motifs) { for (const key of ['motifIndex', 'motifIdx', 'targetIndex']) {
    if (Number.isInteger(diff[key]) && motifs[diff[key]]) return diff[key]; } if (diff.motifId != null) {
    const i = motifs.findIndex((m) => m.id === diff.motifId); if (i >= 0) return i; }
  if (diff.motif && typeof diff.motif === 'object') {
    const i = motifs.findIndex((m) => m === diff.motif || (m.id != null && m.id === diff.motif.id));
    if (i >= 0) return i; } if (Number.isInteger(diff.motif) && motifs[diff.motif]) return diff.motif;
  const byId = motifs.findIndex((m) => m.id != null && m.id === diff.id); if (byId >= 0) return byId;
  if (Number.isInteger(diff.id) && motifs[diff.id]) return diff.id; return -1; }
// Where/how big a motif appears on a given side, after diff transforms.
function placement(panel, motif, diff, side) { const px = panel.x + motif.x * panel.w;
  let py = panel.y + motif.y * panel.h; let size = motif.s * panel.w; let kind = motif.kind;
  let colour = colourOf(motif.c); let flip = !!motif.flip; let vanished = false;
  if (side === 'right' && diff) { const type = diffType(diff); if (type === 'vanish') vanished = true;
    else if (type === 'colour') colour = colourOf(diff.altC, colour);
    else if (type === 'grow') size *= 1.65; else if (type === 'shrink') size *= 0.45;
    else if (type === 'flip') { flip = !flip; py += size * 0.14; }
    else if (type === 'swap') kind = diff.altKind || kind; }
  return { px, py, size, kind, colour, flip, rot: motif.rot || 0, vanished }; }
function drawFoam(ctx, px, py, size, seed) {
  // What a vanished motif leaves behind: faint foam and a few sparkles.
  const rand = rng(seed); ctx.save(); ellipse(ctx, px, py + size * 0.3, size * 0.42, size * 0.15);
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2.4; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) {
    const fx = px + (rand() - 0.5) * size * 0.7; const fy = py + (rand() - 0.5) * size * 0.45;
    ctx.beginPath(); ctx.arc(fx, fy, size * (0.1 + rand() * 0.09), Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke(); } for (let i = 0; i < 4; i++) {
    sparkle(ctx, px + (rand() - 0.5) * size * 0.85, py + (rand() - 0.5) * size * 0.7,
      3 + rand() * 3.5, '#ffffff', 0.55); } ctx.restore(); }
function drawFoundRing(ctx, px, py, size) { const r = Math.max(24, size * 0.8); circle(ctx, px, py, r);
  ctx.strokeStyle = INK; ctx.lineWidth = 5.5; ctx.stroke(); circle(ctx, px, py, r); ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3.6; ctx.stroke(); circle(ctx, px, py, r - 4); ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.8; ctx.stroke();
  // Check badge on the ring's top-right shoulder.
  const bx = px + r * 0.72, by = py - r * 0.72; circle(ctx, bx, by, 11); fs(ctx, '#22c55e', 3);
  ctx.beginPath(); ctx.moveTo(bx - 6, by + 0.5); ctx.lineTo(bx - 1.5, by + 5); ctx.lineTo(bx + 6.5, by - 5);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.stroke(); }
function drawHintRing(ctx, px, py, size, pulse) { const r = Math.max(46, size * 1.3) * (0.92 + 0.2 * pulse);
  ctx.save(); ctx.setLineDash([13, 9]); ctx.lineDashOffset = -pulse * 44; circle(ctx, px, py, r);
  ctx.strokeStyle = MAGENTA; ctx.lineWidth = 6; ctx.stroke(); ctx.lineDashOffset = -pulse * 44 + 11;
  circle(ctx, px, py, r - 9); ctx.strokeStyle = CYAN; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); }
function drawCursor(ctx, panel, cursor, magnify) { const px = panel.x + cursor.x * panel.w;
  const py = panel.y + cursor.y * panel.h; const r = magnify ? 36 : 21; ctx.save(); if (magnify) {
    line(ctx, px + r * 0.72, py + r * 0.72, px + r * 1.45, py + r * 1.45, INK, 11);
    line(ctx, px + r * 0.72, py + r * 0.72, px + r * 1.45, py + r * 1.45, '#ffffff', 6);
    circle(ctx, px, py, r); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill(); } circle(ctx, px, py, r);
  ctx.strokeStyle = INK; ctx.lineWidth = 5.5; ctx.stroke(); circle(ctx, px, py, r);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.8; ctx.stroke(); const t = r + 9;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    line(ctx, px + dx * (r - 6), py + dy * (r - 6), px + dx * t, py + dy * t, INK, 5);
    line(ctx, px + dx * (r - 6), py + dy * (r - 6), px + dx * t, py + dy * t, '#ffffff', 2.6); }
  circle(ctx, px, py, 3.2); ctx.fillStyle = MAGENTA; ctx.fill(); ctx.restore(); }
// -------------------------------------------------------------- panel
export function drawPanel(ctx, scene, panel, side, foundIds, opts) { const o = opts || {};
  const world = scene.world || {}; const motifs = scene.motifs || scene.items || [];
  const diffs = scene.diffs || [];
  const found = foundIds instanceof Set ? foundIds : new Set(foundIds || []);
  const skyPair = gradientPair(world.sky, '#7fd4ff', '#dff6ff');
  const seaPair = gradientPair(world.sea, '#1b9ec4', '#0b5e84'); const horizon = panel.y + panel.h * 0.55;
  const dockTop = panel.y + panel.h * 0.9;
  // Same seed on both sides: scenery is identical, only diffs change.
  const rand = rng((((scene.index || 0) + 1) * 1013904223) >>> 0);
  const diffByMotif = new Map(); for (const diff of diffs) { const idx = diffTargetIndex(diff, motifs);
    if (idx >= 0 && !diffByMotif.has(idx)) diffByMotif.set(idx, diff); }
  ctx.save(); roundRectPath(ctx, panel.x, panel.y, panel.w, panel.h, 18); ctx.clip();
  drawSky(ctx, panel, horizon, world, rand, skyPair); drawHills(ctx, panel, horizon, rand, seaPair);
  drawSea(ctx, panel, horizon, dockTop, rand, seaPair); drawDock(ctx, panel, dockTop, rand);
  // Motifs back-to-front so lower ones overlap higher ones naturally.
  const order = motifs.map((motif, i) => ({ motif, i })) .sort((a, b) => a.motif.y - b.motif.y);
  for (const { motif, i } of order) { const diff = diffByMotif.get(i) || null;
    const p = placement(panel, motif, diff, side); if (p.vanished) {
      drawFoam(ctx, p.px, p.py, p.size, ((scene.index || 0) + 1) * 7919 + i * 104729); } else {
      drawMotif(ctx, p.kind, p.px, p.py, p.size, p.colour, p.flip, p.rot); } }
  // Found rings on BOTH panels, hint ring wherever the hint points.
  for (const diff of diffs) { const idx = diffTargetIndex(diff, motifs); if (idx < 0) continue;
    const p = placement(panel, motifs[idx], diff, side);
    if (found.has(diff.id) || found.has(String(diff.id))) { drawFoundRing(ctx, p.px, p.py, p.size); }
    if (o.hintId != null && String(o.hintId) === String(diff.id)) {
      drawHintRing(ctx, p.px, p.py, p.size, o.pulse || 0); } }
  if (o.cursor) drawCursor(ctx, panel, o.cursor, !!o.magnify); ctx.restore();
  // Chunky panel frame: ink outside, white inside.
  roundRectPath(ctx, panel.x, panel.y, panel.w, panel.h, 18); ctx.strokeStyle = INK; ctx.lineWidth = 7;
  ctx.stroke(); roundRectPath(ctx, panel.x, panel.y, panel.w, panel.h, 18);
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 2.6; ctx.stroke(); }
