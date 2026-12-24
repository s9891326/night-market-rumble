// Stage scenery. paintStage runs once per stage (cached); drawStageLive runs every frame.
import { W } from './sim.js';
import { INK } from './draw.js';

export const VW = 960, VH = 540, FLOOR = 318; // FLOOR: screen y of the back edge of the walkable area

// ---------------------------------------------------------------- helpers
const TAU = Math.PI * 2;
const FONT = '"Noto Sans TC","Microsoft JhengHei",sans-serif';
function seeded(seed) { // mulberry32: the same scene every time
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.in = (lo, hi) => lo + r() * (hi - lo);
  r.of = list => list[(r() * list.length) | 0];
  return r;
}
function vgrad(c, y0, y1, ...cols) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col));
  return g;
}
const rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
function ink(c, lw) { if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); } }
function box(c, x, y, w, h, r, col, lw = 2) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = col; c.fill(); ink(c, lw); }
function disc(c, x, y, a, b, col, lw = 0) { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fillStyle = col; c.fill(); ink(c, lw); }
function shape(c, pts, col, lw = 2) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = col; c.fill(); ink(c, lw); }
function path(c, d, col, lw = 2) { const p = new Path2D(d); c.fillStyle = col; c.fill(p); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(p); } }
function line(c, x1, y1, x2, y2, col, w = 2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); }
function sag(c, x1, y1, x2, y2, drop, col, w = 1.5) { c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + drop * 2, x2, y2); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
const sagAt = (x1, y1, x2, y2, drop, u) => [x1 + (x2 - x1) * u, y1 + (y2 - y1) * u + drop * 4 * u * (1 - u)];
// Soft light: rgb is "r,g,b".
function glow(c, x, y, r, rgb, a = 0.5, sy = 1) {
  c.save(); c.translate(x, y); c.scale(1, sy);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.45, `rgba(${rgb},${a * 0.36})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
}
function stars(c, r, n, maxY) {
  for (let i = 0; i < n; i++) { const s = r() < 0.08 ? 2.4 : r.in(0.7, 1.5); c.globalAlpha = r.in(0.25, 0.9); rect(c, r() * W, r() * maxY, s, s, '#fff4d6'); }
  c.globalAlpha = 1;
}
function cloud(c, x, y, w, col) {
  c.fillStyle = col;
  for (const [dx, dy, a, b] of [[0, 0, 0.5, 9], [-0.22, -6, 0.22, 11], [0.14, -8, 0.26, 13], [0.3, 3, 0.3, 7], [-0.34, 4, 0.24, 6]]) { c.beginPath(); c.ellipse(x + dx * w, y + dy, a * w, b, 0, 0, TAU); c.fill(); }
}
// A row of generic city blocks with lit windows, their feet at `base`.
function skyline(c, r, base, hMin, hMax, body, edge, lit, density, step = 1) {
  for (let x = -30; x < W + 30;) {
    const w = r.in(52, 130) * step, h = r.in(hMin, hMax), top = base - h;
    rect(c, x, top, w, h, body);
    rect(c, x, top, w, 3, edge); rect(c, x, top, 3, h, edge);
    const k = r();
    if (k < 0.25) { rect(c, x + w * 0.2, top - 12, w * 0.35, 12, body); rect(c, x + w * 0.2, top - 12, w * 0.35, 2, edge); }
    else if (k < 0.45) { line(c, x + w * 0.6, top, x + w * 0.6, top - r.in(14, 34), body, 2); line(c, x + w * 0.6 - 7, top - 12, x + w * 0.6 + 7, top - 12, body, 1.5); }
    else if (k < 0.58) { box(c, x + w * 0.3, top - 17, 22, 13, 5, body, 0); rect(c, x + w * 0.3 + 3, top - 4, 2, 4, body); rect(c, x + w * 0.3 + 17, top - 4, 2, 4, body); }
    for (let wy = top + 9; wy < base - 10; wy += 15) for (let wx = x + 8; wx < x + w - 10; wx += 13) {
      if (r() < density) { c.fillStyle = r.of(lit); c.fillRect(wx, wy, 6, 7); }
      else if (r() < 0.5) { c.fillStyle = '#ffffff0a'; c.fillRect(wx, wy, 6, 7); }
    }
    x += w + r.in(-6, 14);
  }
}
// Floor seams running away from the viewer, and rows that widen toward the front.
const PERSP = 1.34;
const atDepth = (x, y) => W / 2 + (x - W / 2) * (1 + (PERSP - 1) * (y - FLOOR) / (VH - FLOOR));
function rows(first, grow) { const out = [FLOOR]; for (let y = FLOOR, d = first; y < VH; d *= grow) out.push((y += d)); return out; }
function slabs(c, r, ys, width, tones, seam, stagger = true) {
  for (let j = 0; j + 1 < ys.length; j++) {
    const a = ys[j], b = ys[j + 1], off = stagger && j % 2 ? width / 2 : 0;
    for (let x = -width * 4 + off; x < W + width * 4; x += width) {
      shape(c, [[atDepth(x, a), a], [atDepth(x + width, a), a], [atDepth(x + width, b), b], [atDepth(x, b), b]], r.of(tones), 0);
      line(c, atDepth(x, a), a + 1, atDepth(x, b), b, seam, 1.6);
      line(c, atDepth(x, a) + 3, a + 2.5, atDepth(x + width, a) - 3, a + 2.5, '#ffffff0d', 1.2);
    }
    line(c, 0, a, W, a, seam, 1.8);
  }
}
function grit(c, r, n, light, dark) {
  for (let i = 0; i < n; i++) {
    const y = r.in(FLOOR + 4, VH), k = (y - FLOOR) / (VH - FLOOR);
    c.fillStyle = r() < 0.5 ? light : dark; c.fillRect(r() * W, y, 1 + k * 2.4, 0.8 + k);
  }
}
function crack(c, r, x, y, col) {
  c.beginPath(); c.moveTo(x, y);
  for (let i = 0; i < 5; i++) { x += r.in(6, 16); y += r.in(-4, 5); c.lineTo(x, y); }
  c.strokeStyle = col; c.lineWidth = 1.3; c.stroke();
}
function plant(c, r, x, y, s, pot = '#9a5a45') {
  const kind = (r() * 3) | 0, greens = ['#2f6b52', '#3f8260', '#5a9a63'];
  if (kind === 0) for (let i = 0; i < 9; i++) disc(c, x + r.in(-11, 11) * s, y - 20 * s + r.in(-10, 6) * s, r.in(5, 9) * s, r.in(5, 8) * s, r.of(greens), 1.2);
  else if (kind === 1) for (let i = -3; i <= 3; i++) shape(c, [[x - 3 * s, y - 14 * s], [x + i * 6 * s, y - (38 - Math.abs(i) * 5 + r.in(-4, 6)) * s], [x + 3 * s, y - 14 * s]], greens[(i + 3) % 3], 1.2);
  else { for (let i = 0; i < 7; i++) disc(c, x + r.in(-10, 10) * s, y - 19 * s + r.in(-9, 4) * s, 6 * s, 5 * s, r.of(greens), 1.2); for (let i = 0; i < 5; i++) disc(c, x + r.in(-11, 11) * s, y - 23 * s + r.in(-7, 5) * s, 2.6 * s, 2.6 * s, r.of(['#e8718a', '#f4c257', '#f2e3d0'])); }
  shape(c, [[x - 11 * s, y - 15 * s], [x + 11 * s, y - 15 * s], [x + 8 * s, y], [x - 8 * s, y]], pot, 1.8);
  rect(c, x - 12 * s, y - 16 * s, 24 * s, 4 * s, '#ffffff22');
}

// ---------------------------------------------------------------- night market
function scooter(c, x, y, body, flip) {
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1);
  disc(c, 0, 0, 40, 6, '#0007');
  for (const wx of [-25, 27]) { disc(c, wx, -12, 12, 12, '#191626', 2); disc(c, wx, -12, 5, 5, '#8a8ca6'); }
  path(c, 'M-40,-26 C-38,-44 -20,-46 -4,-42 L4,-24 L18,-24 L26,-52 L34,-52 L40,-24 C30,-30 22,-26 18,-14 L-10,-14 C-14,-30 -30,-32 -40,-22Z', body);
  box(c, -32, -50, 32, 8, 4, '#2a2238');
  line(c, 29, -52, 24, -64, INK, 4); line(c, 18, -63, 30, -65, INK, 4);
  disc(c, 33, -48, 4.5, 6, '#ffe9a8', 1.5);
  line(c, -30, -36, -12, -38, '#ffffff55', 3);
  c.restore();
}
function crate(c, x, y, col) {
  box(c, x, y - 22, 36, 22, 2, col, 2);
  for (let i = 0; i < 4; i++) box(c, x + 4 + i * 8, y - 17, 5, 12, 1.5, '#00000055', 0);
  rect(c, x + 1, y - 21, 34, 3, '#ffffff2a');
}
function bulb(c, x, y, warm = '255,196,110') { glow(c, x, y, 24, warm, 0.45); disc(c, x, y, 3.6, 4.4, '#fff1c4'); rect(c, x - 2, y - 7, 4, 3, INK); }
function menuBoard(c, r, x, y, w, h) {
  box(c, x, y, w, h, 3, '#2d3a40', 1.8);
  for (let j = y + 8; j < y + h - 5; j += 9) {
    rect(c, x + 5, j, r.in(w * 0.3, w * 0.55), 2.5, '#e8e2d0aa');
    disc(c, x + w - 9, j + 1, 2.4, 2.4, r.of(['#ffd36b', '#ff8d70']));
  }
}
function vendor(c, r, x, y) {
  const shirt = r.of(['#7a5a8a', '#4f7486', '#8a6250', '#5d7a5a']);
  path(c, `M${x - 24},${y} C${x - 24},${y - 34} ${x - 14},${y - 40} ${x},${y - 40} C${x + 14},${y - 40} ${x + 24},${y - 34} ${x + 24},${y}Z`, shirt);
  disc(c, x, y - 52, 14, 14, '#b98470', 2);
  path(c, `M${x - 15},${y - 54} C${x - 16},${y - 74} ${x + 16},${y - 74} ${x + 15},${y - 54} C${x + 6},${y - 60} ${x - 6},${y - 60} ${x - 15},${y - 54}Z`, r.of(['#c8574a', '#e6e0d2', '#3d3150']), 1.8);
  for (const d of [-5, 5]) disc(c, x + d, y - 50, 1.6, 1.8, INK);
  line(c, x - 3, y - 44, x + 3, y - 44, INK, 1.4);
  box(c, x - 11, y - 30, 22, 30, 3, '#d8cdbb', 1.5);
}
const WARES = {
  '珍奶'(c, r, x, y) {
    for (const [dx, col] of [[18, '#b9815a'], [46, '#e9c07a']]) { box(c, x + dx, y - 40, 24, 40, 6, '#cfe3e855'); box(c, x + dx + 2, y - 30, 20, 28, 4, col, 0); box(c, x + dx + 3, y - 45, 18, 6, 2, '#6c4a3a'); line(c, x + dx + 6, y - 34, x + dx + 6, y - 8, '#ffffff77', 2.5); }
    for (let i = 0; i < 6; i++) {
      const cx = x + 92 + i * 17, col = r.of(['#d9a57a', '#f0c48c', '#a9d38a', '#f29aa8']);
      shape(c, [[cx, y - 21], [cx + 13, y - 21], [cx + 11, y], [cx + 2, y]], col, 1.5);
      line(c, cx + 8, y - 21, cx + 11, y - 30, '#e8607a', 2);
      for (let p = 0; p < 4; p++) disc(c, cx + 3 + p * 2.5, y - 3 - (p % 2) * 3, 1.5, 1.5, '#3a2230');
    }
  },
  '雞排'(c, r, x, y) {
    box(c, x + 16, y - 20, 72, 20, 3, '#8b93a6'); rect(c, x + 21, y - 17, 62, 5, '#d89a3a');
    for (let i = 0; i < 4; i++) { const cx = x + 112 + i * 24; path(c, `M${cx - 14},${y - 5} C${cx - 16},${y - 22} ${cx + 8},${y - 28} ${cx + 13},${y - 16} C${cx + 18},${y - 4} ${cx},${y} ${cx - 14},${y - 5}Z`, '#d98a32', 1.8); for (let p = 0; p < 6; p++) disc(c, cx + r.in(-9, 8), y - r.in(7, 19), 1.4, 1.4, '#ffd27a'); }
    box(c, x + 104, y - 5, 102, 6, 2, '#aeb4c4', 1.5);
  },
  '豆腐'(c, r, x, y) {
    box(c, x + 24, y - 30, 70, 30, 9, '#6d6a80'); disc(c, x + 59, y - 30, 38, 7, '#4a3a2a', 2);
    for (let i = 0; i < 5; i++) box(c, x + 32 + i * 11, y - 36 + (i % 2) * 3, 11, 9, 2, '#d9a23c', 1.3);
    for (let i = 0; i < 3; i++) { const cx = x + 124 + i * 30; disc(c, cx, y - 5, 13, 6, '#eee6d4', 1.5); box(c, cx - 8, y - 14, 9, 9, 2, '#dfa540', 1.3); box(c, cx + 1, y - 12, 8, 8, 2, '#dfa540', 1.3); disc(c, cx + 1, y - 14, 3.5, 2, '#d84a36'); }
  },
  '烤腸'(c, r, x, y) {
    glow(c, x + 96, y - 10, 90, '255,110,50', 0.35, 0.5);
    box(c, x + 18, y - 12, 154, 12, 2, '#3b3444'); rect(c, x + 22, y - 10, 146, 3, '#ff7a3a');
    for (let i = 0; i < 9; i++) { const cx = x + 24 + i * 16; box(c, cx, y - 20, 11, 9, 4.5, r.of(['#b4452f', '#c4573a', '#9e3a2c']), 1.6); line(c, cx + 2, y - 18, cx + 7, y - 18, '#ffb08a', 1.5); }
    for (let i = 0; i < 3; i++) box(c, x + 176 + i * 6, y - 30 - i * 2, 4, 30, 2, '#d8b98a', 1);
  },
  '冰品'(c, r, x, y) {
    box(c, x + 18, y - 40, 34, 40, 4, '#4f9fb0'); box(c, x + 24, y - 54, 22, 14, 7, '#dff3f8'); disc(c, x + 55, y - 34, 8, 8, '#d8dce8', 2);
    for (let i = 0; i < 3; i++) { const cx = x + 82 + i * 30; path(c, `M${cx - 12},${y - 10} C${cx - 12},${y - 34} ${cx + 12},${y - 34} ${cx + 12},${y - 10}Z`, r.of(['#f4f8ff', '#ffd9e2', '#fff0b8']), 1.6); disc(c, cx - 3, y - 24, 4, 3, r.of(['#e8607a', '#f2a22c', '#7ab85a'])); shape(c, [[cx - 14, y - 10], [cx + 14, y - 10], [cx + 8, y], [cx - 8, y]], '#5a86b8', 1.6); }
    for (let i = 0; i < 4; i++) { const cx = x + 172 + i * 9; box(c, cx, y - 22, 7, 22, 2, ['#e8607a', '#f2a22c', '#7ab85a', '#8a6ac0'][i], 1.2); rect(c, cx + 2, y - 27, 3, 5, INK); }
  },
  '蔥餅'(c, r, x, y) {
    box(c, x + 16, y - 13, 112, 13, 4, '#3b3444'); rect(c, x + 20, y - 13, 104, 3, '#8a8496');
    for (let i = 0; i < 3; i++) { const cx = x + 36 + i * 35; disc(c, cx, y - 14, 16, 5.5, '#e2b465', 1.6); for (let p = 0; p < 6; p++) rect(c, cx + r.in(-11, 9), y - 16 + r.in(-1, 3), 3, 2, '#5f8f3c'); }
    for (let i = 0; i < 4; i++) disc(c, x + 156, y - 4 - i * 5, 19, 4.5, '#efd9a4', 1.3);
    box(c, x + 182, y - 24, 14, 24, 3, '#7a4a32', 1.5);
  },
};
function stall(c, r, x, word, theme, style) {
  const w = 214, top = 170, counter = 270, [a, b] = theme, mid = x + w / 2;
  // lit interior
  rect(c, x + 8, top, w - 16, FLOOR - top, vgrad(c, top, counter, '#4a2b40', '#a2623f'));
  glow(c, mid, top + 26, 120, '255,190,100', 0.34);
  for (const sy of [top + 30, top + 56]) {
    rect(c, x + 8, sy + 15, w - 16, 3, '#3a2232');
    for (let jx = x + 14; jx < x + w - 24; jx += r.in(13, 22)) { const jh = r.in(7, 15); box(c, jx, sy + 15 - jh, r.in(8, 13), jh, 2.5, r.of(['#7d4a4a', '#8a6a44', '#5a6070', '#6f7a52', '#a58a5a']), 1); }
  }
  menuBoard(c, r, style % 2 ? x + 14 : x + w - 68, top + 20, 56, 54);
  vendor(c, r, style % 2 ? x + w - 62 : x + 68, counter);
  for (const px of [x + 4, x + w - 10]) box(c, px, top - 16, 6, FLOOR - top + 16, 2, '#6d6880', 1.8);
  // counter
  box(c, x, counter, w, FLOOR - counter, 3, '#6a4538', 2.2);
  if (style === 1) for (let i = 1; i < 8; i++) line(c, x + i * w / 8, counter + 9, x + i * w / 8, FLOOR - 3, '#3f2726', 2);
  else {
    box(c, x + 6, counter + 8, w - 12, FLOOR - counter - 8, 2, a, 1.6);
    if (style === 0) for (let i = 0; i < 9; i++) disc(c, x + 22 + i * 23.5, counter + 27, 4, 4, '#ffffff33');
    else for (let i = 0; i < 5; i++) rect(c, x + 16 + i * 45, counter + 8, 17, FLOOR - counter - 8, '#ffffff26');
  }
  box(c, x - 5, counter - 2, w + 10, 9, 3, '#c9a27a', 2);
  c.save(); c.translate(x, 0); c.scale(w / 214 * 0.99, 1); WARES[word](c, r, 0, counter - 2); c.restore();
  // awning
  const n = 8, sw = (w + 28) / n;
  if (style === 2) { // peaked tarp tent
    shape(c, [[x - 14, top + 8], [mid, top - 52], [x + w + 14, top + 8]], a, 2.4);
    shape(c, [[x + w * 0.2, top + 8], [mid, top - 52], [x + w * 0.4, top + 8]], b, 0);
    shape(c, [[x + w * 0.6, top + 8], [mid, top - 52], [x + w * 0.8, top + 8]], b, 0);
    for (let i = 0; i < n; i++) path(c, `M${x - 14 + i * sw},${top + 6} h${sw} v8 q${-sw / 2},13 ${-sw},0Z`, i % 2 ? b : a, 1.8);
    disc(c, mid, top - 55, 4, 4, '#ffd36b', 1.5);
  } else {
    const lift = style === 1 ? 26 : 34;
    for (let i = 0; i < n; i++) {
      const x0 = x - 14 + i * sw, t0 = x + 6 + i * (w - 12) / n, t1 = t0 + (w - 12) / n;
      path(c, `M${t0},${top - lift} L${t1},${top - lift} L${x0 + sw},${top} q${-sw / 2},${style === 0 ? 24 : 4} ${-sw},0Z`, i % 2 ? b : a, 1.8);
    }
    rect(c, x + 6, top - lift, w - 12, 4, '#ffffff44');
  }
  rect(c, x + 8, top + 12, w - 16, 12, '#1c0f2a44');
  // sign light box
  const sy = style === 2 ? top - 40 : top - 70;
  glow(c, mid, sy + 22, 100, style === 1 ? '255,120,90' : '255,205,120', 0.3, 0.6);
  box(c, mid - 49, sy, 98, 42, 9, ['#c8432f', '#21897f', '#c77a1f', '#35609f', '#a63a68', '#4f7d38'][(x / 304) | 0], 2.6);
  box(c, mid - 43, sy + 5, 86, 32, 5, '#fff2d2', 0);
  c.fillStyle = '#5a2233'; c.font = `900 27px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(word, mid, sy + 22); c.textBaseline = 'alphabetic';
  for (const dx of [-44, -22, 0, 22, 44]) disc(c, mid + dx, sy + 1, 2.2, 2.2, '#fff1b8');
  for (let i = 0; i < 4; i++) { const bx = x + 32 + i * 50; line(c, bx, top + 8, bx, top + 17, INK, 1.2); bulb(c, bx, top + 22); }
}

function street(c, r) {
  rect(c, 0, 0, W, FLOOR, vgrad(c, 0, 260, '#0b1230', '#251d4d', '#6a3762', '#b05a62'));
  stars(c, r, 160, 110);
  glow(c, 1330, 52, 90, '255,230,180', 0.35); disc(c, 1330, 52, 22, 22, '#fff0c8'); disc(c, 1341, 46, 20, 20, '#2a2252');
  for (let i = 0; i < 7; i++) cloud(c, r.in(0, W), r.in(30, 110), r.in(120, 260), '#6a4a8022');
  skyline(c, r, FLOOR, 130, 232, '#3a2b58', '#57406e', ['#f6c27099', '#ff9aa877', '#9fd4ff66'], 0.16, 0.9);
  rect(c, 0, 80, W, 240, vgrad(c, 90, 318, '#b05a6200', '#c4686055'));
  skyline(c, r, FLOOR, 92, 180, '#1d1a3c', '#3a2f5c', ['#ffd27acc', '#ffb070aa', '#bfe4ffaa'], 0.24, 1.2);
  // blank neon boards up the walls
  for (let x = 130; x < W; x += r.in(230, 330)) {
    const col = r.of([['255,90,130', '#c8486e'], ['70,220,210', '#2f9c9a'], ['255,180,70', '#c98a34']]), y = r.in(88, 112);
    glow(c, x + 9, y + 26, 40, col[0], 0.3);
    box(c, x, y, 18, 54, 4, col[1], 1.5);
    for (let j = 0; j < 4; j++) box(c, x + 4, y + 5 + j * 12, 10, 8, 2, '#fff0d0bb', 0);
  }
  for (const [y, d] of [[66, 16], [84, 22], [58, 9]]) for (let x = -80; x < W; x += 430) sag(c, x, y + (x % 3) * 6, x + 430, y, d, '#130f28', 1.6);
  // back of the market: tarps, shutters and lamps between the stalls
  rect(c, 0, 214, W, 104, '#231c3a');
  for (let x = 0; x < W; x += 13) rect(c, x, 214, 5, 104, '#2d2446');
  rect(c, 0, 214, W, 4, '#4a3a66');
  const themes = [['#c8473a', '#f2e2c4'], ['#1f8a86', '#e8efe0'], ['#d98a2b', '#8c3b3a'], ['#3b64a8', '#e9e4d6'], ['#b0456e', '#f4d9b0'], ['#4f8a46', '#eee3bd']];
  const words = ['珍奶', '雞排', '豆腐', '烤腸', '冰品', '蔥餅'];
  for (let i = 0; i < 6; i++) stall(c, r, 33 + i * 304, words[i], themes[i], i % 3);
  // clutter in the gaps
  const paint = ['#c7503f', '#3f8f9a', '#d9a13a', '#7a5ea8', '#5e8f5a'];
  for (let i = -1; i < 6; i++) {
    const g = 292 + i * 304;
    if (i % 2 === 0) { c.save(); c.translate(g - 2, FLOOR - 1); c.scale(1.12, 1.12); scooter(c, 0, 0, paint[(i + 2) % 5], i % 4 === 0); c.restore(); }
    else { crate(c, g - 30, FLOOR, '#b0563c'); crate(c, g - 24, FLOOR - 22, '#3f7f8a'); crate(c, g + 10, FLOOR, '#8a7a3a'); box(c, g - 12, FLOOR - 62, 16, 20, 5, '#c9d2dc', 1.6); }
    // round paper lantern on a post
    line(c, g + 4, 150, g + 4, 232, '#171229', 3);
    glow(c, g + 4, 176, 46, '255,110,80', 0.4);
    for (const ly of [164, 190]) { disc(c, g + 4, ly, 12, 11, '#cf4a3c', 1.8); rect(c, g - 2, ly - 13, 12, 4, '#e0a94a'); rect(c, g - 2, ly + 9, 12, 4, '#e0a94a'); line(c, g + 4, ly - 8, g + 4, ly + 8, '#ffb46a88', 4); }
  }
  // dusk veil behind the fighters' heads
  rect(c, 0, 196, W, FLOOR - 196, vgrad(c, 196, FLOOR, '#1a123800', '#1a12384d', '#1a123866'));
  // floor
  rect(c, 0, FLOOR, W, VH - FLOOR, '#423c58');
  slabs(c, r, rows(17, 1.22), 108, ['#433d59', '#46405c', '#403a55', '#494260'], '#302b45');
  grit(c, r, 2600, '#6a628455', '#2a253c77');
  for (let i = 0; i < 6; i++) { // stall light pooling and reflecting on the ground
    const x = 140 + i * 304, rgb = i % 2 ? '255,150,90' : '255,196,110';
    glow(c, atDepth(x, 336), 336, 170, rgb, 0.24, 0.3);
    for (let j = 0; j < 3; j++) glow(c, x + r.in(-60, 60), r.in(352, 372), r.in(22, 34), rgb, 0.075, r.in(1.2, 1.7));
  }
  for (const [x, y] of [[250, 452], [980, 388], [1540, 470]]) { disc(c, x, y, 46, 11, '#232a4a99'); line(c, x - 30, y - 2, x + 6, y - 4, '#e58ca655', 2.5); line(c, x - 4, y + 4, x + 24, y + 3, '#ffd28a44', 2); }
  disc(c, 640, 430, 31, 9.5, '#353048', 0); c.beginPath(); c.ellipse(640, 430, 31, 9.5, 0, 0, TAU); c.strokeStyle = '#2a263d'; c.lineWidth = 3; c.stroke();
  for (let i = -3; i <= 3; i++) line(c, 640 + i * 7, 425, 640 + i * 7, 435, '#292539', 2);
  for (let i = 0; i < 90; i++) { const x = r() * W, y = FLOOR + r.in(5, 16); shape(c, [[x, y], [x + r.in(3, 9), y - 2], [x + r.in(2, 7), y + 3]], r.of(['#8d7f92', '#8a5a58', '#6f8288']), 0); }
}

// ---------------------------------------------------------------- rooftop
function waterTank(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  for (const dx of [8, 44, 80]) box(c, dx, -44, 7, 44, 1, '#4b4f66', 1.8);
  line(c, 12, -40, 83, -6, '#3b3f55', 3); line(c, 83, -40, 12, -6, '#3b3f55', 3);
  box(c, 0, -52, 96, 10, 2, '#5d627a');
  const g = c.createLinearGradient(2, 0, 94, 0);
  ['#465069', '#c9d6de', '#8796a8', '#5a6680', '#39415c'].forEach((col, i) => g.addColorStop([0, 0.22, 0.45, 0.75, 1][i], col));
  box(c, 3, -146, 90, 96, 8, g, 2.2);
  disc(c, 48, -146, 45, 12, '#93a2b4', 2.2); disc(c, 48, -151, 15, 5, '#76849a', 2);
  for (const yy of [-122, -98, -74]) { line(c, 4, yy, 92, yy, '#2f364f88', 2); line(c, 4, yy + 2.5, 92, yy + 2.5, '#ffffff33', 1); }
  line(c, 93, -130, 108, -130, '#525a74', 5); line(c, 108, -130, 108, 0, '#525a74', 5);
  c.restore();
}
function shed(c, r, x, w, wall, roof) {
  box(c, x, 204, w, FLOOR - 204, 2, wall, 2.2);
  for (let i = x + 10; i < x + w - 4; i += 12) { line(c, i, 208, i, FLOOR - 2, '#00000038', 3); line(c, i + 3, 208, i + 3, FLOOR - 2, '#ffffff14', 1.5); }
  shape(c, [[x - 16, 210], [x - 2, 176], [x + w + 2, 188], [x + w + 16, 214]], roof, 2.4);
  for (let i = 1; i < 12; i++) line(c, x - 2 + i * (w + 4) / 12, 176 + i, x - 16 + i * (w + 32) / 12, 210 + i * 0.3, '#00000044', 3);
  for (let i = 0; i < 14; i++) disc(c, x + r() * w, r.in(184, 312), r.in(2, 7), r.in(1.5, 3), '#8a4a3855');
}
function door(c, x) {
  box(c, x, 236, 46, FLOOR - 236, 2, '#3c5a66', 2);
  box(c, x + 7, 244, 32, 22, 2, '#f2c36a', 1.8); line(c, x + 23, 244, x + 23, 266, INK, 1.5);
  disc(c, x + 37, 282, 2.6, 2.6, '#e8d9a8', 1);
  glow(c, x + 23, 225, 120, '255,190,105', 0.5); glow(c, x + 23, 222, 36, '255,225,160', 0.6);
  shape(c, [[x + 11, 226], [x + 35, 226], [x + 29, 214], [x + 17, 214]], '#44495e', 1.8); disc(c, x + 23, 227, 8, 4, '#fff0bc');
}
function garment(c, r, x, y) {
  const col = r.of(['#c9665a', '#d8b45a', '#5fa9a2', '#d9cdb8', '#8f7ab8', '#5d7fa8']), k = (r() * 4) | 0;
  if (k === 0) path(c, `M${x - 14},${y} L${x - 4},${y - 1} Q${x},${y + 5} ${x + 4},${y - 1} L${x + 14},${y} L${x + 24},${y + 13} L${x + 16},${y + 19} L${x + 12},${y + 14} L${x + 13},${y + 40} L${x - 13},${y + 40} L${x - 12},${y + 14} L${x - 16},${y + 19} L${x - 24},${y + 13}Z`, col, 1.8);
  else if (k === 1) path(c, `M${x - 13},${y} h26 l3,44 h-12 l-4,-28 l-4,28 h-12Z`, col, 1.8);
  else if (k === 2) { box(c, x - 17, y - 2, 34, 36, 2, col, 1.8); rect(c, x - 16, y + 22, 32, 4, '#ffffff66'); rect(c, x - 16, y + 29, 32, 2, '#ffffff44'); }
  else { for (const d of [-9, 7]) path(c, `M${x + d},${y} h8 v18 q8,2 8,8 q-4,6 -16,2Z`, col, 1.6); }
  rect(c, x - 9, y - 3, 3, 7, '#e8d9b0'); rect(c, x + 7, y - 3, 3, 7, '#e8d9b0');
  rect(c, x - 12, y + 4, 4, 22, '#ffffff1e');
}
function laundry(c, r, x1, x2, y) {
  for (const x of [x1, x2]) { line(c, x, y - 16, x, FLOOR, '#555b74', 5); line(c, x - 10, y - 8, x + 10, y - 8, '#555b74', 4); }
  sag(c, x1, y - 8, x2, y - 8, 10, '#d9d3c2', 1.6);
  const n = Math.floor((x2 - x1) / 46);
  for (let i = 0; i < n; i++) { const [gx, gy] = sagAt(x1, y - 8, x2, y - 8, 10, (i + 0.5) / n); garment(c, r, gx, gy); }
}
function antenna(c, x, y, h) {
  line(c, x, y, x, y - h, '#232842', 3);
  for (let i = 0; i < 4; i++) line(c, x - 18 + i * 3, y - h + i * 9, x + 18 - i * 3, y - h + i * 9, '#232842', 2);
  line(c, x, y - h * 0.5, x - 30, y, '#23284288', 1); line(c, x, y - h * 0.5, x + 30, y, '#23284288', 1);
}
function rooftop(c, r) {
  rect(c, 0, 0, W, FLOOR, vgrad(c, 0, 270, '#061126', '#0e2a4c', '#215a70', '#5a9a8e'));
  stars(c, r, 320, 150);
  glow(c, 520, 84, 220, '180,225,235', 0.28); glow(c, 520, 84, 70, '255,245,210', 0.5);
  disc(c, 520, 84, 31, 31, '#fff3cf'); for (const [x, y, a] of [[508, 74, 7], [530, 92, 9], [515, 100, 4], [534, 70, 4]]) disc(c, x, y, a, a, '#e9d9ab77');
  for (let i = 0; i < 9; i++) cloud(c, r.in(0, W), r.in(60, 150), r.in(140, 300), r.of(['#7fb0bc1c', '#0a1c3a44']));
  skyline(c, r, 292, 90, 150, '#285069', '#3d6f84', ['#ffe0a077', '#bfeaff66'], 0.12, 0.7);
  rect(c, 0, 130, W, 170, vgrad(c, 140, 292, '#5a9a8e00', '#6fb0a455'));
  skyline(c, r, 302, 58, 124, '#18324e', '#2b4d69', ['#ffcf74bb', '#9fdcf088', '#ff9f7a88'], 0.2, 1);
  for (let x = 90; x < W; x += r.in(260, 420)) { line(c, x, 196, x, 168, '#10243c', 2); glow(c, x, 167, 12, '255,80,70', 0.8); disc(c, x, 167, 2, 2, '#ff8a70'); }
  skyline(c, r, FLOOR, 30, 86, '#0f1f38', '#20395a', ['#ffc25ecc', '#ffd99aaa'], 0.2, 1.3);
  // parapet wall
  rect(c, 0, 262, W, 56, vgrad(c, 262, 318, '#56687a', '#313c54'));
  for (let x = 0; x < W; x += 92) { line(c, x, 272, x, 316, '#28324888', 2); for (let i = 0; i < 3; i++) disc(c, x + r.in(8, 80), r.in(280, 310), r.in(5, 16), r.in(3, 8), r.of(['#ffffff0c', '#1a223a33'])); }
  box(c, -6, 256, W + 12, 13, 2, '#7d93a2', 2.2); rect(c, 0, 258, W, 3, '#bfe0e066');
  for (const x of [46, 84, 560, 601, 648, 1096, 1140, 1738, 1772]) plant(c, r, x, 257, r.in(0.75, 1.1), r.of(['#9a5a45', '#5a6a8a', '#8a7a52']));
  // left: tank and tin shed
  antenna(c, 390, 176, 78);
  waterTank(c, 110, FLOOR, 0.98);
  shed(c, r, 262, 176, '#56707a', '#8a5c58');
  door(c, 300);
  box(c, 372, 238, 44, 30, 2, '#26344c', 2); line(c, 394, 238, 394, 268, INK, 2); box(c, 376, 242, 36, 22, 1, '#e8b86a55', 0);
  // washing
  laundry(c, r, 486, 764, 214);
  // middle: twin tanks on a plinth
  box(c, 792, 280, 250, 38, 3, '#46536a', 2.2); rect(c, 795, 283, 244, 4, '#ffffff22');
  waterTank(c, 806, 281, 0.8); waterTank(c, 930, 281, 0.66);
  // air conditioners
  for (const x of [1148, 1214]) { box(c, x, 272, 58, 40, 4, '#9aabb4', 2); disc(c, x + 22, 292, 15, 15, '#3b465e', 2); for (let i = -10; i <= 10; i += 5) line(c, x + 10, 292 + i, x + 34, 292 + i, '#8798a8', 1.2); for (let i = 0; i < 4; i++) rect(c, x + 42, 281 + i * 6, 10, 2.5, '#4a566c'); line(c, x + 8, 312, x + 8, 318, INK, 4); line(c, x + 50, 312, x + 50, 318, INK, 4); }
  // right: second shed, dish, washing and tank
  antenna(c, 1452, 180, 92);
  shed(c, r, 1296, 190, '#6a607a', '#4f7a70');
  door(c, 1404);
  box(c, 1320, 236, 58, 40, 2, '#26344c', 2); for (let i = 1; i < 4; i++) line(c, 1320 + i * 14.5, 236, 1320 + i * 14.5, 276, INK, 2);
  line(c, 1352, 184, 1352, 160, '#3b4560', 4); c.save(); c.translate(1346, 154); c.rotate(-0.5); disc(c, 0, 0, 24, 17, '#aab8c2', 2); disc(c, 2, 1, 18, 12, '#8a9aac'); line(c, 0, 0, 16, -14, INK, 2); disc(c, 16, -14, 3, 3, '#ffb060', 1); c.restore();
  laundry(c, r, 1508, 1664, 216);
  waterTank(c, 1672, FLOOR, 0.86);
  // pipes, cables and more pots at the foot of the wall
  for (const [a, b, y] of [[470, 788, 302], [1050, 1140, 306], [1500, 1668, 300]]) { line(c, a, y, b, y, INK, 9); line(c, a, y, b, y, '#6d8290', 6); for (let x = a + 20; x < b; x += 56) box(c, x, y - 6, 7, 12, 1, '#4a5a70', 1.4); }
  for (const x of [30, 242, 458, 478, 776, 1060, 1082, 1274, 1500, 1784]) plant(c, r, x, FLOOR - 1, r.in(0.85, 1.25));
  for (const [x, y] of [[62, 210], [746, 188], [1120, 204]]) { line(c, x, y, x, 260, '#2c3650', 3); }
  sag(c, 62, 210, 746, 188, 16, '#10182c', 1.4); sag(c, 746, 188, 1120, 204, 18, '#10182c', 1.4); sag(c, 1120, 204, 1800, 170, 20, '#10182c', 1.4);
  rect(c, 0, 196, W, FLOOR - 196, vgrad(c, 196, FLOOR, '#0a183000', '#0a183038', '#0a183058'));
  // floor
  rect(c, 0, FLOOR, W, VH - FLOOR, '#475a60');
  slabs(c, r, rows(19, 1.25), 132, ['#485b60', '#4d6064', '#44565d', '#506163'], '#354750');
  grit(c, r, 3000, '#7a8e8c55', '#29374077');
  for (let i = 0; i < 26; i++) disc(c, r() * W, r.in(FLOOR + 16, VH), r.in(20, 70), r.in(5, 15), r.of(['#2b3a4626', '#7f938a18', '#5a4a4022']));
  for (let i = 0; i < 16; i++) crack(c, r, r() * W, r.in(FLOOR + 20, VH - 30), '#2c3b4499');
  for (const x of [323, 1427]) glow(c, atDepth(x, 345), 345, 240, '255,180,100', 0.24, 0.34);
  glow(c, 900, 400, 520, '110,190,220', 0.1, 0.25);
  disc(c, 1130, 352, 17, 6, '#27343e'); for (let i = -2; i <= 2; i++) line(c, 1130 + i * 6, 348, 1130 + i * 6, 356, '#8a9c9a88', 1.5);
  rect(c, 0, FLOOR, W, 8, '#1c2a3a88');
}

// ---------------------------------------------------------------- temple
// A curved swallow-tail roof: eaves from x-half to x+half at height y, ridge `rise` above.
function roof(c, x, y, half, rise, tile, trim) {
  const ridge = half * 0.66, ty = y - rise, tip = 34;
  const body = `M${x - half - 30},${y - tip} Q${x - half + 26},${y + 6} ${x - half + 90},${y} L${x + half - 90},${y} Q${x + half - 26},${y + 6} ${x + half + 30},${y - tip} Q${x + ridge + 14},${y - rise * 0.5} ${x + ridge},${ty} Q${x},${ty + 20} ${x - ridge},${ty} Q${x - ridge - 14},${y - rise * 0.5} ${x - half - 30},${y - tip}Z`;
  path(c, body, tile, 2.8);
  c.save(); c.clip(new Path2D(body));
  rect(c, x - half - 40, ty, half * 2 + 80, rise + 8, vgrad(c, ty, y, '#ffd9a033', '#00000000', '#1a0a2a55'));
  for (let i = -half; i <= half; i += 17) {
    c.beginPath(); c.moveTo(x + i * 0.66, ty); c.quadraticCurveTo(x + i * 0.8, y - rise * 0.35, x + i * 1.04, y + 4);
    c.strokeStyle = '#1b123055'; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#ffe6b822'; c.lineWidth = 1.5; c.stroke();
  }
  c.restore();
  for (let i = -half + 90; i <= half - 90; i += 17) disc(c, x + i, y - 2, 6, 6, trim, 1.6);
  // ridge beam with swallow-tail ends
  path(c, `M${x - ridge - 62},${ty - 36} Q${x - ridge - 20},${ty + 2} ${x - ridge + 30},${ty - 6} Q${x},${ty + 12} ${x + ridge - 30},${ty - 6} Q${x + ridge + 20},${ty + 2} ${x + ridge + 62},${ty - 36} Q${x + ridge + 34},${ty + 14} ${x + ridge - 10},${ty + 9} Q${x},${ty + 30} ${x - ridge + 10},${ty + 9} Q${x - ridge - 34},${ty + 14} ${x - ridge - 62},${ty - 36}Z`, trim, 2.4);
  for (let i = -ridge + 40; i <= ridge - 40; i += 34) { const k = i / ridge; disc(c, x + i, ty + 14 - k * k * 14, 5, 5, ['#3f9a86', '#d4574a', '#f2d9a0'][Math.abs(Math.round(i / 34)) % 3], 1.5); }
  for (const s of [-1, 1]) {
    // curling cloud finials and a little bird on each slope
    const fx = x + s * (ridge - 34);
    path(c, `M${fx - s * 22},${ty - 6} C${fx - s * 16},${ty - 36} ${fx + s * 22},${ty - 34} ${fx + s * 16},${ty - 16} C${fx + s * 12},${ty - 6} ${fx - s * 2},${ty - 12} ${fx + s * 4},${ty - 19} C${fx - s * 6},${ty - 24} ${fx - s * 12},${ty - 14} ${fx - s * 8},${ty - 5}Z`, '#3f9a86', 2);
    path(c, `M${x + s * (half - 8)},${y - 30} q${s * 8},-20 ${s * 24},-14 q${-s * 6},3 ${-s * 7},8 q${s * 14},0 ${s * 20},-10 q${-s * 2},22 ${-s * 20},23 q${-s * 10},1 ${-s * 17},-7Z`, '#d4574a', 2);
    line(c, x + s * (half - 90), y, x + s * (half + 28), y - tip + 2, trim, 4);
  }
}
function lantern(c, x, y, rx, ry, col = '#d2493a') {
  glow(c, x, y, rx * 3.4, '255,140,80', 0.4);
  disc(c, x, y, rx, ry, col, 2);
  for (const k of [0.62, 0.22]) { c.beginPath(); c.ellipse(x, y, rx * k, ry * 0.94, 0, 0, TAU); c.strokeStyle = '#ffcf7a55'; c.lineWidth = 1.4; c.stroke(); }
  box(c, x - rx * 0.55, y - ry - 4, rx * 1.1, 6, 1.5, '#e2ac4a', 1.4); box(c, x - rx * 0.55, y + ry - 2, rx * 1.1, 6, 1.5, '#e2ac4a', 1.4);
  for (const d of [-4, 0, 4]) line(c, x + d, y + ry + 4, x + d * 1.3, y + ry + 14, '#f2c25a', 1.4);
}
function stoneLantern(c, x, s) {
  c.save(); c.translate(x, FLOOR); c.scale(s, s);
  const a = '#8d8290', b = '#a89ca4';
  box(c, -24, -12, 48, 12, 2, a); box(c, -17, -20, 34, 9, 2, b);
  shape(c, [[-10, -20], [10, -20], [7, -56], [-7, -56]], a);
  box(c, -20, -64, 40, 9, 2, b); box(c, -16, -92, 32, 29, 2, a);
  glow(c, 0, -77, 48, '255,185,100', 0.6); box(c, -9, -87, 18, 19, 3, '#ffd690', 1.8); line(c, 0, -87, 0, -68, INK, 1.4);
  path(c, 'M-32,-90 Q-18,-94 -10,-110 L10,-110 Q18,-94 32,-90 L24,-88 L-24,-88Z', b, 2.2);
  disc(c, 0, -115, 6, 7, a, 2);
  for (const [x2, y2] of [[-13, -6], [9, -36], [-8, -100]]) disc(c, x2, y2, 4, 2.5, '#5f7a5a99');
  c.restore();
}
function tree(c, r, x, y, s, cols) {
  path(c, `M${x - 9 * s},${FLOOR} Q${x - 2 * s},${y + 40 * s} ${x - 6 * s},${y} L${x + 6 * s},${y} Q${x + 4 * s},${y + 50 * s} ${x + 12 * s},${FLOOR}Z`, '#3a2438', 2);
  for (let i = 0; i < 34; i++) { const a = r() * TAU, d = Math.sqrt(r()); disc(c, x + Math.cos(a) * d * 84 * s, y - 6 * s + Math.sin(a) * d * 48 * s, r.in(16, 28) * s, r.in(13, 20) * s, cols[0], 0); }
  for (let i = 0; i < 40; i++) { const a = r() * TAU, d = Math.sqrt(r()); disc(c, x + Math.cos(a) * d * 76 * s, y - 16 * s + Math.sin(a) * d * 38 * s, r.in(7, 15) * s, r.in(5, 10) * s, r.of(cols.slice(1))); }
}
function lattice(c, x, y, w, h) {
  box(c, x, y, w, h, 2, '#f0b860', 2.2);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  for (let i = -h; i < w + h; i += 13) { line(c, x + i, y, x + i + h, y + h, '#6a2f38', 2.5); line(c, x + i + h, y, x + i, y + h, '#6a2f38', 2.5); }
  c.restore();
  c.strokeStyle = '#2f7a6e'; c.lineWidth = 4; c.strokeRect(x - 2, y - 2, w + 4, h + 4);
}
function column(c, x, y) {
  const g = c.createLinearGradient(x - 10, 0, x + 10, 0); g.addColorStop(0, '#d8594a'); g.addColorStop(0.35, '#bd3f3c'); g.addColorStop(1, '#6e2436');
  box(c, x - 9, y, 18, FLOOR - y - 8, 2, g, 2);
  box(c, x - 14, FLOOR - 14, 28, 14, 4, '#a2949a', 2);
  box(c, x - 13, y - 4, 26, 9, 2, '#e2ac4a', 1.6);
  for (const s of [-1, 1]) path(c, `M${x + s * 9},${y + 5} h${s * 22} q${-s * 4},10 ${-s * 14},8 q${-s * 8},2 ${-s * 8},12Z`, '#2f7a6e', 1.6);
  for (let i = y + 20; i < FLOOR - 22; i += 17) line(c, x - 6, i + 6, x + 6, i, '#f0c05a66', 2.5);
}
function temple(c, r) {
  rect(c, 0, 0, W, FLOOR, vgrad(c, 0, 290, '#1d1440', '#4a2464', '#a43f68', '#ec7a52', '#ffc06a'));
  stars(c, r, 90, 70);
  glow(c, 1470, 232, 300, '255,200,120', 0.5); disc(c, 1470, 232, 34, 34, '#ffe6ac');
  for (let i = 0; i < 16; i++) cloud(c, r.in(0, W), r.in(50, 190), r.in(120, 300), r.of(['#ff9a7a30', '#4a245e40', '#ffc48a2a']));
  for (const [base, amp, col] of [[212, 46, '#8a4a78'], [240, 34, '#643a6a']]) {
    c.beginPath(); c.moveTo(0, FLOOR);
    for (let x = 0; x <= W + 120; x += 120) c.quadraticCurveTo(x - 60, base - r.in(0, amp), x, base + r.in(-12, 14));
    c.lineTo(W, FLOOR); c.fillStyle = col; c.fill();
  }
  for (const x of [50, 262, 1538, 1745]) tree(c, r, x, x % 100 === 50 ? 208 : 190, 1, ['#2c2a4e', '#35405c', '#415066', '#5a4a6c']);
  // courtyard wall
  rect(c, 0, 250, W, 68, '#9a4a48');
  for (let y = 262; y < 316; y += 11) for (let x = (y % 2) * 13; x < W; x += 26) rect(c, x, y, 24, 9, r.of(['#a3514c', '#924445', '#ab5a50']));
  box(c, -6, 242, W + 12, 12, 3, '#3f7a6c', 2);
  for (let x = 0; x < W; x += 15) disc(c, x, 253, 5.5, 4, '#2f5f5a', 1.2);
  for (const x of [190, 1610]) { disc(c, x, 285, 21, 21, '#3a2a48', 3); for (let i = -12; i <= 12; i += 8) line(c, x + i, 268, x + i, 302, '#5fae96', 2.5); line(c, x - 19, 285, x + 19, 285, '#5fae96', 2.5); }
  // side halls
  for (const x of [456, 1344]) {
    box(c, x - 118, 206, 236, 112, 2, '#7c2f3c', 2.4);
    lattice(c, x - 62, 234, 46, 44); lattice(c, x + 16, 234, 46, 44);
    box(c, x - 126, 196, 252, 14, 2, '#2f7a6e', 2);
    for (let i = x - 112; i < x + 112; i += 22) disc(c, i, 203, 4.5, 4.5, '#f0c05a', 1.2);
    roof(c, x, 196, 128, 56, '#2f6f78', '#e2a04a');
    for (const s of [-1, 1]) column(c, x + s * 104, 212);
  }
  // main hall
  glow(c, 900, 270, 340, '255,170,90', 0.3, 0.6);
  box(c, 640, 176, 520, 142, 2, '#8e3240', 2.8);
  box(c, 846, 214, 108, 104, 3, '#4a1c30', 2.4); glow(c, 900, 286, 80, '255,180,80', 0.6);
  for (const s of [-1, 1]) {
    box(c, 900 + s * 29 - 23, 222, 46, 96, 2, '#b23a38', 2.2);
    for (let j = 0; j < 5; j++) for (let i = -1; i <= 1; i++) disc(c, 900 + s * 29 + i * 12, 236 + j * 16, 2.6, 2.6, '#f6c65c', 1);
    c.beginPath(); c.arc(900 + s * 13, 272, 6, 0, TAU); c.strokeStyle = '#f6c65c'; c.lineWidth = 3; c.stroke();
    lattice(c, 900 + s * 116 - 34, 232, 68, 56);
    lattice(c, 900 + s * 202 - 26, 236, 52, 48);
  }
  box(c, 626, 168, 548, 24, 3, '#2f7a6e', 2.4);
  for (let x = 644, i = 0; x < 1160; x += 32, i++) { box(c, x, 170, 25, 19, 5, ['#d4574a', '#e2ac4a', '#3b5f9a'][i % 3], 1.5); disc(c, x + 12.5, 179.5, 5, 5, '#f6e2b0', 1); }
  roof(c, 900, 170, 292, 52, '#c8703a', '#f0b94e');
  box(c, 776, 86, 248, 34, 2, '#8e3240', 2.4);
  for (let x = 788; x < 1010; x += 30) lattice(c, x, 92, 20, 22);
  roof(c, 900, 93, 168, 32, '#d07e3c', '#f0b94e');
  // flaming pearl on the top ridge
  glow(c, 900, 44, 60, '255,190,90', 0.7);
  c.save(); c.translate(0, 12);
  path(c, 'M884,36 C876,18 892,20 890,6 C902,14 896,18 904,16 C904,8 910,6 912,2 C920,16 926,26 916,38Z', '#f0663e', 2);
  disc(c, 900, 34, 11, 11, '#ffe08a', 2.2); disc(c, 896, 30, 3.5, 3.5, '#fff');
  box(c, 886, 44, 28, 8, 2, '#3f9a86', 1.8);
  c.restore();
  // blank plaque with ornament
  box(c, 866, 190, 68, 22, 3, '#2a1d3c', 2); c.strokeStyle = '#f0c05a'; c.lineWidth = 2; c.strokeRect(870, 192, 60, 14);
  for (const x of [884, 900, 916]) disc(c, x, 199, 4, 4, '#f0c05a');
  for (const x of [664, 764, 832, 968, 1036, 1136]) column(c, x, 190);
  for (const x of [714, 800, 1000, 1086]) { line(c, x, 188, x, 200, INK, 1.5); lantern(c, x, 214, 15, 14); }
  // steps
  for (let i = 0; i < 3; i++) { box(c, 786 - i * 24, 298 + i * 7, 228 + i * 48, 8, 1.5, '#b09aa0', 1.6); rect(c, 788 - i * 24, 299 + i * 7, 224 + i * 48, 2, '#ffe0c066'); }
  // paper furnace and a drum on a stand
  box(c, 232, 232, 56, 86, 4, '#a5443e', 2.4);
  path(c, 'M218,236 Q238,230 246,208 L274,208 Q282,230 302,236Z', '#3f7a6c', 2.2); disc(c, 260, 202, 8, 9, '#e2ac4a', 2);
  path(c, 'M246,306 v-26 a14,14 0 0 1 28,0 v26Z', '#2a1426', 2); glow(c, 260, 292, 44, '255,120,40', 0.8); path(c, 'M252,305 q-2,-14 6,-20 q0,8 5,10 q3,-6 3,-9 q7,9 3,19Z', '#ffb048', 0);
  for (const s of [-1, 1]) line(c, 1534 + s * 30, FLOOR, 1534 - s * 18, 272, '#6a3a30', 7);
  disc(c, 1534, 266, 33, 33, '#b23a38', 2.6); disc(c, 1534, 266, 25, 25, '#e8d2a4', 2);
  for (let i = 0; i < 14; i++) disc(c, 1534 + Math.cos(i / 14 * TAU) * 29, 266 + Math.sin(i / 14 * TAU) * 29, 2.2, 2.2, '#f6c65c');
  for (const x of [88, 440, 670, 1130, 1352, 1716]) stoneLantern(c, x, x === 670 || x === 1130 ? 1 : 0.9);
  for (const x of [28, 148, 318, 1478, 1640, 1776]) plant(c, r, x, FLOOR - 1, r.in(1, 1.35), '#4f6a9a');
  rect(c, 0, 194, W, FLOOR - 194, vgrad(c, 194, FLOOR, '#2a123800', '#2a12383a', '#2a123862'));
  // incense burner
  glow(c, 900, 300, 90, '255,150,70', 0.3);
  for (const x of [868, 900, 932]) line(c, x, 300, x + (x - 900) * 0.2, FLOOR + 6, '#5a4a40', 9);
  path(c, 'M846,276 L954,276 Q952,310 900,312 Q848,310 846,276Z', '#80704e', 2.6);
  box(c, 838, 270, 124, 11, 4, '#a08c5c', 2.2);
  for (const s of [-1, 1]) path(c, `M${900 + s * 54},272 q${s * 18},-4 ${s * 14},-24 l${-s * 9},2 q${s * 2},12 ${-s * 9},16Z`, '#a08c5c', 2);
  for (let x = 866; x <= 934; x += 17) disc(c, x, 292, 4.5, 4.5, '#c9ae6a', 1.2);
  line(c, 856, 284, 872, 303, '#ffe4a066', 4);
  for (const x of [880, 892, 900, 910, 921]) { line(c, x, 270, x + (x - 900) * 0.12, 250, '#c8503c', 2); disc(c, x + (x - 900) * 0.12, 249, 2, 2, '#ffd070'); }
  // floor: stone slabs with a central path
  rect(c, 0, FLOOR, W, VH - FLOOR, '#6e4f55');
  const ys = rows(18, 1.24);
  slabs(c, r, ys, 120, ['#705056', '#75545a', '#6a4b53', '#795a5b'], '#523a47');
  for (let j = 0; j + 1 < ys.length; j++) {
    const a = ys[j], b = ys[j + 1];
    shape(c, [[atDepth(800, a), a], [atDepth(1000, a), a], [atDepth(1000, b), b], [atDepth(800, b), b]], j % 2 ? '#7c6268' : '#826870', 0);
    line(c, atDepth(800, a), a, atDepth(1000, a), a, '#543e4c', 1.8);
  }
  for (const x of [786, 800, 1000, 1014]) line(c, atDepth(x, FLOOR), FLOOR, atDepth(x, VH), VH, '#4e3644', 2.5);
  grit(c, r, 2600, '#a5857f55', '#43303e77');
  for (let i = 0; i < 14; i++) crack(c, r, r() * W, r.in(FLOOR + 20, VH - 30), '#4a344299');
  for (let i = 0; i < 130; i++) { const y = r.in(FLOOR + 6, VH - 55), x = r() * W; disc(c, x, y, r.in(2, 4), r.in(1, 1.8), r.of(['#c9604e88', '#d8994a77', '#b8506a66'])); }
  for (const x of [88, 670, 900, 1130, 1716]) glow(c, atDepth(x, 342), 342, 130, '255,170,95', 0.2, 0.34);
  rect(c, 0, FLOOR, W, 7, '#2e183088');
}

// ---------------------------------------------------------------- back alley
// Where the moving layer hangs things; the painted scene uses the same numbers.
const ALLEY_LAMPS = [[214, 214], [742, 208], [1588, 212]];
const ALLEY_DRIPS = [[452, 200, 356], [1052, 214, 372], [1668, 190, 350]];
function bricks(c, r, x, y, w, h, base, tones) {
  rect(c, x, y, w, h, base);
  for (let j = 0, yy = y + 2; yy < y + h - 4; j++, yy += 10) for (let xx = x - (j % 2) * 12; xx < x + w; xx += 24) {
    const a = Math.max(x, xx), b = Math.min(x + w, xx + 22);
    if (b - a > 3) { rect(c, a, yy, b - a, 8, r.of(tones)); rect(c, a, yy, b - a, 1.2, '#ffffff0e'); }
  }
}
function tiles(c, r, x, y, w, h, base, tones) {
  rect(c, x, y, w, h, base);
  for (let yy = y + 1; yy < y + h - 2; yy += 9) for (let xx = x + 1; xx < x + w - 2; xx += 14) {
    if (r() < 0.035) continue; // fallen tile
    rect(c, xx, yy, Math.min(12, x + w - xx - 1), 7, r.of(tones));
  }
}
function corrugated(c, x, y, w, h, col) {
  box(c, x, y, w, h, 1, col, 2);
  for (let i = x + 7; i < x + w - 3; i += 11) { line(c, i, y + 3, i, y + h - 2, '#00000040', 3.5); line(c, i + 3.5, y + 3, i + 3.5, y + h - 2, '#ffffff12', 1.4); }
}
function grime(c, r, x, y, w, h) {
  for (let i = 0; i < w / 14; i++) { const gx = x + r() * (w - 6); rect(c, gx, y, r.in(2, 7), r.in(14, h * 0.7), r.of(['#04121622', '#0a1a1a2c', '#5f9a7a12'])); }
  for (let i = 0; i < w / 18; i++) disc(c, x + r.in(10, w - 10), r.in(y + 14, y + h - 8), r.in(5, 18), r.in(3, 9), r.of(['#06141a30', '#6fa8920e', '#8a5a3a18']));
}
function wall(c, r, x, w, top, kind) {
  const h = FLOOR - top;
  if (kind === 'brick') bricks(c, r, x, top, w, h, '#1b252c', ['#4a3b41', '#513f43', '#423740', '#574447', '#3b3a44']);
  else if (kind === 'tile') tiles(c, r, x, top, w, h, '#14282f', ['#2f5358', '#33595d', '#2b4c53', '#376063']);
  else if (kind === 'metal') corrugated(c, x, top, w, h, '#2e4a50');
  else { rect(c, x, top, w, h, '#2c3f47'); for (let i = 0; i < 4; i++) crack(c, r, x + r() * w * 0.7, r.in(top + 20, FLOOR - 50), '#16262e'); }
  grime(c, r, x, top, w, h);
  box(c, x - 4, top - 7, w + 8, 9, 2, '#3f5a60', 2);
  rect(c, x - 2, top - 6, w + 4, 2, '#8fd0c444');
  line(c, x, top, x, FLOOR, INK, 3);
}
function barred(c, r, x, y, w, h, lit) {
  box(c, x - 4, y - 4, w + 8, h + 8, 2, '#22353c', 2);
  rect(c, x, y, w, h, lit ? vgrad(c, y, y + h, lit[0], lit[1]) : '#0b1820');
  if (lit) { rect(c, x, y, w * 0.34, h, '#4a203055'); disc(c, x + w * 0.66, y + h * 0.82, 7, 9, '#2a182a66'); }
  else line(c, x + 4, y + h - 6, x + w * 0.5, y + 4, '#7fc8d022', 4);
  line(c, x + w / 2, y, x + w / 2, y + h, '#172329', 3);
  for (let i = x + 5; i < x + w; i += 9) { line(c, i, y - 3, i, y + h + 3, '#101a22', 2.6); line(c, i - 1, y - 2, i - 1, y + h + 2, '#8ab4b833', 1); }
  for (const yy of [y + 4, y + h - 5]) line(c, x - 3, yy, x + w + 3, yy, '#101a22', 2.6);
  box(c, x - 7, y + h + 4, w + 14, 5, 1.5, '#4a6066', 1.6);
  for (let i = 0; i < 3; i++) rect(c, x + r.in(0, w - 4), y + h + 9, r.in(2, 4), r.in(8, 24), '#06141a44'); // streaks under the sill
}
function awningSlab(c, x, y, w, col) {
  shape(c, [[x + 6, y - 14], [x + w - 6, y - 14], [x + w + 8, y], [x - 8, y]], col, 2);
  for (let i = 1; i < 8; i++) line(c, x + 6 + i * (w - 12) / 8, y - 13, x - 8 + i * (w + 16) / 8, y - 1, '#0000004a', 2.5);
  line(c, x + 7, y - 13, x + w - 7, y - 13, '#ffffff22', 1.5);
}
function backDoor(c, r, x, col) {
  box(c, x - 6, 234, 60, FLOOR - 234, 2, '#1a272e', 2);
  box(c, x, 240, 48, FLOOR - 240, 1, col, 2);
  box(c, x + 7, 248, 34, 24, 1.5, '#0c1a20', 1.6);
  for (let i = x + 13; i < x + 40; i += 7) line(c, i, 249, i, 271, '#5a7a7c66', 1.6);
  box(c, x + 7, 280, 34, 28, 1.5, '#00000022', 1.4);
  disc(c, x + 40, 277, 2.6, 2.6, '#b9a870', 1);
  for (let i = 0; i < 9; i++) disc(c, x + r.in(3, 45), r.in(290, 314), r.in(1.5, 5), r.in(1, 3), '#8a4a3866');
  box(c, x - 10, 312, 68, 6, 1.5, '#48585e', 1.6);
}
function wallLamp(c, x, y) {
  glow(c, x, y + 30, 112, '255,190,110', 0.34, 1.1); glow(c, x, y + 8, 30, '255,215,150', 0.55);
  line(c, x, y - 14, x, y - 4, '#101a22', 4);
  shape(c, [[x - 14, y + 2], [x - 6, y - 8], [x + 6, y - 8], [x + 14, y + 2]], '#3c5258', 1.8);
  disc(c, x, y + 4, 6, 5, '#ffe7ae', 1.4);
}
function pipeRun(c, pts, w, col) {
  c.lineJoin = 'round';
  const trace = () => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); };
  trace(); c.strokeStyle = INK; c.lineWidth = w + 3; c.stroke();
  trace(); c.strokeStyle = col; c.lineWidth = w; c.stroke();
  c.save(); c.translate(-w * 0.2, -w * 0.2); trace(); c.strokeStyle = '#bfe8e02e'; c.lineWidth = w * 0.3; c.stroke(); c.restore();
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], len = Math.hypot(bx - ax, by - ay), flat = Math.abs(by - ay) < Math.abs(bx - ax);
    for (let d = 22; d < len - 8; d += 48) {
      const x = ax + (bx - ax) * d / len, y = ay + (by - ay) * d / len;
      box(c, x - (flat ? 3 : w / 2 + 2), y - (flat ? w / 2 + 2 : 3), flat ? 6 : w + 4, flat ? w + 4 : 6, 1.5, '#3a525a', 1.3);
    }
  }
}
function meters(c, x, y, n) {
  for (let i = 0; i < n; i++) {
    const mx = x + i * 24;
    line(c, mx + 10, y - 18, mx + 10, y, '#101a22', 2);
    box(c, mx, y, 20, 26, 2.5, '#60767a', 1.8); disc(c, mx + 10, y + 10, 6.5, 6.5, '#b7c9bc', 1.4); line(c, mx + 10, y + 10, mx + 13, y + 7, INK, 1.2); rect(c, mx + 4, y + 20, 12, 2.5, '#1a2a30');
  }
}
function airCon(c, x, y) {
  box(c, x, y, 52, 32, 3, '#647c80', 2); disc(c, x + 18, y + 16, 12, 12, '#1d2d35', 1.8);
  for (let i = -8; i <= 8; i += 4) line(c, x + 9, y + 16 + i, x + 27, y + 16 + i, '#6a868a', 1);
  for (let i = 0; i < 4; i++) rect(c, x + 36, y + 7 + i * 5, 10, 2, '#2e444c');
  line(c, x + 6, y + 32, x + 12, y + 41, '#101a22', 3); line(c, x + 46, y + 32, x + 40, y + 41, '#101a22', 3);
}
function alleyCrate(c, x, y, col) { // open-sided bottle crate, feet at y
  box(c, x, y - 24, 40, 24, 2.5, col, 2);
  for (let i = 0; i < 4; i++) box(c, x + 4 + i * 9, y - 19, 6, 14, 2, '#0b151acc', 0);
  rect(c, x + 2, y - 23, 36, 3, '#ffffff22'); line(c, x + 2, y - 12, x + 38, y - 12, col, 2.5);
}
function wheelie(c, x, col) {
  for (const wx of [x + 8, x + 38]) disc(c, wx, FLOOR - 4, 5, 5, '#0e171d', 1.6);
  shape(c, [[x, 264], [x + 48, 264], [x + 43, FLOOR - 6], [x + 5, FLOOR - 6]], col, 2.2);
  for (const d of [13, 24, 35]) line(c, x + d, 274, x + d - (d - 24) * 0.08, FLOOR - 12, '#0000004a', 3);
  box(c, x - 4, 255, 56, 11, 4, col, 2.2); rect(c, x - 1, 257, 50, 2.5, '#ffffff30');
  disc(c, x + 24, 290, 8, 8, '#cfe0d022', 0); line(c, x + 2, 268, x + 6, FLOOR - 10, '#ffffff1c', 2);
}
function bag(c, r, x, y, s, col = '#27333f') {
  path(c, `M${x - 17 * s},${y} C${x - 27 * s},${y - 12 * s} ${x - 15 * s},${y - 27 * s} ${x - 4 * s},${y - 27 * s} L${x - 8 * s},${y - 36 * s} L${x},${y - 30 * s} L${x + 9 * s},${y - 35 * s} L${x + 5 * s},${y - 27 * s} C${x + 19 * s},${y - 26 * s} ${x + 26 * s},${y - 10 * s} ${x + 17 * s},${y} Q${x},${y + 3} ${x - 17 * s},${y}Z`, col, 2);
  line(c, x - 14 * s, y - 9 * s, x - 9 * s, y - 20 * s, '#9fd0d844', 2.6);
  line(c, x + r.in(-2, 5) * s, y - 24 * s, x + r.in(4, 12) * s, y - 8 * s, '#00000055', 1.6);
  line(c, x - 5 * s, y - 27 * s, x + 6 * s, y - 27 * s, '#c9566f', 2);
}
function bundle(c, r, x, y, w, n) { // flattened cardboard, tied
  for (let i = 0; i < n; i++) {
    const dx = r.in(-3, 3), yy = y - 7 - i * 7;
    box(c, x + dx, yy, w, 7, 1, r.of(['#8a6e4e', '#7c6248', '#957856', '#6e5844']), 1.4);
    line(c, x + dx + 4, yy + 3.5, x + dx + w - 6, yy + 3.5, '#00000030', 1);
  }
  const top = y - n * 7; // one sheet thrown on crooked
  shape(c, [[x - 4, top - 2], [x + w * 0.72, top - 13], [x + w * 0.76, top - 7], [x, top + 3]], '#9c805c', 1.4);
  for (const k of [0.28, 0.7]) line(c, x + w * k, y - n * 7, x + w * k, y, '#d8c89a99', 1.8);
}
function neon(c, d, rgb, w = 3) {
  const p = new Path2D(d);
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = `rgba(${rgb},0.16)`; c.lineWidth = w * 4.5; c.stroke(p);
  c.strokeStyle = `rgba(${rgb},0.35)`; c.lineWidth = w * 2.2; c.stroke(p);
  c.strokeStyle = `rgb(${rgb})`; c.lineWidth = w; c.stroke(p);
  c.strokeStyle = '#ffffffaa'; c.lineWidth = w * 0.34; c.stroke(p);
}
function catSit(c, x, y, s) { // silhouette sitting on a ledge, tail hanging
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(12, -4); c.quadraticCurveTo(28, -2, 25, 14); c.quadraticCurveTo(24, 24, 31, 27); c.strokeStyle = '#08111a'; c.lineWidth = 5; c.stroke();
  path(c, 'M-12,0 C-17,-14 -10,-24 -5,-27 C-11,-31 -12,-38 -10,-49 L-4,-43 Q1,-45 5,-43 L11,-49 C13,-38 12,-31 6,-27 C13,-22 18,-10 15,0Z', '#08111a', 0);
  for (const d of [-3.5, 4.5]) disc(c, d, -36, 2.2, 1.7, '#c8f27a');
  line(c, -10, -18, -12, -6, '#6fc0c055', 1.6);
  c.restore();
}
function alley(c, r) {
  // a slot of sky, with neon from the market out of view
  rect(c, 0, 0, W, FLOOR, vgrad(c, 0, 220, '#040b14', '#0a202b', '#174048'));
  stars(c, r, 70, 70);
  glow(c, 150, 92, 250, '230,70,170', 0.24, 0.6); glow(c, 1180, 100, 330, '60,220,200', 0.2, 0.6); glow(c, 1760, 90, 220, '255,160,80', 0.2, 0.7);
  skyline(c, r, FLOOR, 190, 272, '#0e232d', '#1b3a44', ['#ffd28a55', '#7fe0d044', '#ff8ac844'], 0.09, 1.1);
  for (const [x, y] of [[96, 70], [878, 64], [1330, 50]]) { for (const d of [0, 34]) line(c, x + d, y, x + d, y + 70, '#091821', 4); line(c, x, y + 8, x + 34, y + 34, '#091821', 2); box(c, x - 9, y - 28, 52, 36, 3, '#12303a', 1.8); disc(c, x + 17, y - 28, 26, 7, '#1d444c', 1.8); disc(c, x + 17, y - 33, 8, 3, '#1d444c', 1.4);
    for (const d of [-16, -5]) line(c, x - 8, y + d, x + 42, y + d, '#06141c', 2); line(c, x - 3, y - 24, x - 3, y + 5, '#6fc0bc44', 3); }
  // the walls, unevenly tall
  const walls = [[-10, 340, 84, 'brick'], [330, 244, 112, 'tile'], [574, 288, 66, 'plaster'], [862, 232, 120, 'brick'], [1470, 236, 76, 'tile'], [1706, 110, 118, 'brick']];
  for (const [x, w, top, kind] of walls) wall(c, r, x, w, top, kind);
  // --- left: brick back of a kitchen
  barred(c, r, 38, 124, 62, 48, null); barred(c, r, 142, 122, 58, 46, ['#c99a58', '#8a5448']); barred(c, r, 250, 126, 46, 44, null);
  awningSlab(c, 138, 116, 66, '#3d6a66');
  backDoor(c, r, 190, '#35565c'); wallLamp(c, 214, 214);
  meters(c, 36, 214, 4);
  pipeRun(c, [[30, 84], [30, 196], [128, 196], [128, FLOOR]], 7, '#54747a');
  pipeRun(c, [[306, 84], [306, FLOOR]], 10, '#46606a');
  // --- tiled block with the noisy vent
  barred(c, r, 356, 134, 50, 44, ['#5aa89c', '#24524f']); barred(c, r, 500, 132, 48, 46, null);
  airCon(c, 494, 212);
  box(c, 352, 222, 64, 44, 4, '#56707a', 2.2); for (let i = 0; i < 5; i++) line(c, 359, 230 + i * 7, 409, 230 + i * 7, '#122028', 3.5);
  pipeRun(c, [[384, 222], [384, 200], [452, 200]], 9, '#607c80');
  pipeRun(c, [[452, 112], [452, 204]], 6, '#4a666e');
  pipeRun(c, [[330, 188], [356, 188]], 5, '#8a5a50');
  // --- plaster wall with a tube sign and a second door
  barred(c, r, 610, 96, 54, 48, null); barred(c, r, 790, 94, 46, 52, ['#b0568a', '#4a2c58']);
  awningSlab(c, 604, 88, 68, '#6a4a52');
  glow(c, 690, 194, 100, '255,70,160', 0.26);
  box(c, 644, 164, 92, 60, 6, '#14222b', 2);
  neon(c, 'M662,194 h56 q-4,19 -28,19 q-24,0 -28,-19Z', '255,86,170', 3.2);
  neon(c, 'M675,185 q-7,-6 0,-12 M690,185 q-7,-6 0,-12 M705,185 q-7,-6 0,-12', '90,235,215', 2.4);
  backDoor(c, r, 718, '#53444e'); wallLamp(c, 742, 208);
  meters(c, 796, 190, 2);
  pipeRun(c, [[588, 66], [588, 246], [640, 246], [640, FLOOR]], 8, '#506c72');
  // --- brick corner with stairs of pipes
  barred(c, r, 892, 142, 52, 46, null); barred(c, r, 994, 146, 52, 44, ['#c9a25a', '#7a5040']);
  airCon(c, 984, 212);
  pipeRun(c, [[862, 172], [874, 172], [874, 236], [962, 236], [962, FLOOR]], 8, '#8a5a50');
  pipeRun(c, [[1052, 120], [1052, 214]], 9, '#46606a');
  // --- recycling yard: behind the fence, bales and a tin shed
  rect(c, 1094, 176, 376, 142, vgrad(c, 176, FLOOR, '#123038', '#0b1c24'));
  glow(c, 1240, 190, 190, '70,210,190', 0.22, 0.6);
  corrugated(c, 1300, 184, 166, 134, '#27464c');
  shape(c, [[1286, 188], [1300, 164], [1466, 172], [1478, 192]], '#5a4248', 2.2);
  for (let i = 1; i < 12; i++) line(c, 1300 + i * 14, 165 + i * 0.6, 1286 + i * 16, 187, '#00000044', 2.5);
  box(c, 1353, 210, 102, 40, 4, '#1b2f36', 2);
  c.fillStyle = '#d8ead0'; c.font = `900 24px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('資源回收', 1404, 231); c.textBaseline = 'alphabetic';
  for (const [x, w, n] of [[1102, 56, 9], [1162, 52, 13], [1420, 46, 6]]) bundle(c, r, x, FLOOR, w, n);
  for (let j = 0; j < 4; j++) alleyCrate(c, 1226 + (j % 2) * 3, FLOOR - j * 24, ['#2f6f78', '#8a4a48', '#5a6a3a', '#2f6f78'][j]);
  for (let j = 0; j < 2; j++) alleyCrate(c, 1272, FLOOR - j * 24, ['#8a6a34', '#4a5a8a'][j]);
  for (let i = 0; i < 14; i++) { const x = 1310 + r() * 100, y = r.in(296, 314); box(c, x, y - 8, 7, 11, 3, r.of(['#4a8a80', '#8aa4b4', '#6a8a4a']), 1); }
  // chain-link fence
  c.save(); c.beginPath(); c.rect(1094, 186, 376, 132); c.clip();
  c.beginPath();
  for (let i = 1094 - 132; i < 1470; i += 14) { c.moveTo(i, 186); c.lineTo(i + 132, 318); c.moveTo(i + 132, 186); c.lineTo(i, 318); }
  c.strokeStyle = '#8fbab84a'; c.lineWidth = 1.3; c.stroke(); c.restore();
  line(c, 1094, 186, 1470, 186, INK, 7); line(c, 1094, 186, 1470, 186, '#6f9496', 4);
  for (const x of [1096, 1220, 1344, 1468]) { line(c, x, 180, x, FLOOR, INK, 7); line(c, x, 180, x, FLOOR, '#5f8288', 4); disc(c, x, 179, 4, 4, '#7fa4a4', 1.4); }
  for (let x = 1102; x < 1466; x += 22) { c.beginPath(); c.ellipse(x, 178, 9, 7, 0, 0, TAU); c.strokeStyle = '#6f9094'; c.lineWidth = 1.2; c.stroke(); }
  // --- right: tiled block, shutter and last door
  barred(c, r, 1496, 106, 56, 50, ['#4f9a90', '#20484a']); barred(c, r, 1628, 108, 52, 48, null);
  awningSlab(c, 1492, 100, 66, '#3d5a7a');
  backDoor(c, r, 1564, '#40505e'); wallLamp(c, 1588, 212);
  airCon(c, 1490, 206);
  pipeRun(c, [[1668, 76], [1668, 190]], 8, '#54747a'); pipeRun(c, [[1482, 180], [1696, 180], [1696, FLOOR]], 7, '#4a666e');
  glow(c, 1757, 214, 80, '255,70,160', 0.24);
  box(c, 1740, 170, 34, 88, 5, '#14222b', 2);
  neon(c, 'M1757,182 l9,12 l-9,12 l-9,-12Z M1757,218 v26 M1750,237 l7,9 l7,-9', '255,86,170', 2.6);
  // torn, blank posters
  for (const [x, y] of [[132, 250], [592, 262], [776, 130], [922, 250], [1518, 262]]) for (let i = 0; i < 2; i++) {
    const px = x + i * r.in(16, 24), py = y + r.in(-6, 6), w = r.in(18, 24), h = r.in(24, 32);
    shape(c, [[px, py], [px + w, py + 1], [px + w - 1, py + h * 0.7], [px + w * 0.6, py + h * 0.62], [px + w * 0.45, py + h], [px + 1, py + h - 2]], r.of(['#8a8674', '#7a5a68', '#5a7a78']), 1.2);
    for (let j = 0; j < 3; j++) rect(c, px + 4, py + 6 + j * 5, r.in(7, w - 7), 2, '#0a161c66');
  }
  sag(c, 1270, 180, 1344, 184, 6, '#050c12', 1.6); glow(c, 1300, 210, 74, '255,190,100', 0.42); box(c, 1296, 190, 8, 8, 2, '#22343a', 1.4); disc(c, 1300, 203, 5, 6, '#ffe4a4', 1.4);
  // cables across the gap
  for (const [a, b, y1, y2, d] of [[0, 344, 96, 108, 14], [200, 592, 70, 92, 24], [574, 900, 112, 128, 18], [860, 1110, 130, 118, 12], [1090, 1480, 122, 90, 30], [1080, 1490, 142, 150, 16], [1470, 1800, 92, 70, 20]]) sag(c, a, y1, b, y2, d, '#050c12', 2);
  for (const x of [262, 700, 1010, 1660]) { line(c, x, 92, x, 112, '#050c12', 1.6); box(c, x - 4, 110, 8, 10, 2, '#0a151c', 0); }
  catSit(c, 1208, 183, 1); catSit(c, 440, 106, 0.82);
  // stacked things at the foot of the walls
  alleyCrate(c, 52, FLOOR, '#2f6f78'); alleyCrate(c, 57, FLOOR - 24, '#8a4a48'); alleyCrate(c, 96, FLOOR, '#8a6a34');
  bag(c, r, 154, FLOOR, 0.9); wheelie(c, 260, '#2f6a58');
  bag(c, r, 340, FLOOR, 1.1); bag(c, r, 376, FLOOR + 1, 0.85, '#34404c');
  wheelie(c, 424, '#355a7c'); bundle(c, r, 500, FLOOR, 58, 5); bag(c, r, 578, FLOOR, 0.8, '#2a4a4a');
  for (let j = 0; j < 3; j++) alleyCrate(c, 660 - j % 2 * 4, FLOOR - j * 24, ['#8a4a48', '#2f6f78', '#8a6a34'][j]);
  bag(c, r, 812, FLOOR, 1); plant(c, r, 850, FLOOR - 1, 1.05, '#5a5a68');
  bundle(c, r, 892, FLOOR, 52, 7); wheelie(c, 1002, '#6a4456'); bag(c, r, 1068, FLOOR + 1, 1.15);
  bag(c, r, 1452, FLOOR, 1, '#2a4a4a'); wheelie(c, 1632, '#2f6a58'); alleyCrate(c, 1500, FLOOR, '#8a6a34'); plant(c, r, 1546, FLOOR - 1, 1, '#5a5a68');
  bag(c, r, 1730, FLOOR, 1.05); bag(c, r, 1768, FLOOR + 1, 0.8, '#34404c');
  // push the scenery back behind the fighters
  rect(c, 0, 150, W, FLOOR - 150, vgrad(c, 150, FLOOR, '#0a283000', '#0a283030', '#0a28304c'));

  // floor: wet old concrete
  rect(c, 0, FLOOR, W, VH - FLOOR, '#2f464c');
  const ys = rows(20, 1.26);
  slabs(c, r, ys, 148, ['#30474d', '#334b50', '#2d434a', '#354e52'], '#1f333b');
  grit(c, r, 3000, '#6f948e4c', '#14262e88');
  for (let i = 0; i < 30; i++) disc(c, r() * W, r.in(FLOOR + 16, VH), r.in(20, 70), r.in(5, 15), r.of(['#12222c2c', '#6f9a8e14', '#2a1a2a24']));
  for (let i = 0; i < 20; i++) crack(c, r, r() * W, r.in(FLOOR + 20, VH - 30), '#182a3299');
  for (const [x] of ALLEY_LAMPS) glow(c, atDepth(x, 346), 346, 180, '255,180,105', 0.22, 0.32);
  glow(c, 690, 350, 150, '255,70,160', 0.17, 0.35); glow(c, 1757, 356, 150, '255,70,160', 0.15, 0.35);
  // puddles carrying neon that is somewhere else
  const puddle = (x, y, a, b, rgb, rgb2) => {
    c.save(); c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, TAU); c.ellipse(x + a * 0.62, y + b * 0.35, a * 0.5, b * 0.7, 0, 0, TAU); c.ellipse(x - a * 0.66, y - b * 0.2, a * 0.42, b * 0.6, 0, 0, TAU);
    c.fillStyle = '#163442e6'; c.fill(); c.clip();
    glow(c, x - a * 0.25, y, a * 0.9, rgb, 0.34, 0.3); glow(c, x + a * 0.5, y + 2, a * 0.6, rgb2, 0.28, 0.3);
    for (let i = 0; i < 11; i++) {
      const px = x + r.in(-a * 0.8, a * 0.8), py = y + r.in(-b * 0.7, b * 0.8), len = r.in(7, a * 0.55);
      line(c, px - len / 2, py, px + len / 2, py, `rgba(${i % 3 ? rgb : rgb2},${r.in(0.35, 0.75).toFixed(2)})`, r.in(1.2, 3));
    }
    c.restore();
    c.beginPath(); c.ellipse(x, y, a, b, 0, Math.PI * 0.1, Math.PI * 0.8); c.strokeStyle = '#b8f4ec77'; c.lineWidth = 1.6; c.stroke();
  };
  puddle(150, 462, 70, 13, '255,86,170', '90,235,215');
  puddle(452, 357, 44, 8, '90,235,215', '255,190,110');
  puddle(712, 418, 62, 11, '255,86,170', '255,190,110');
  puddle(1052, 373, 52, 9, '90,235,215', '255,86,170');
  puddle(1262, 476, 82, 15, '90,235,215', '255,86,170');
  puddle(1668, 351, 40, 8, '255,190,110', '90,235,215');
  // drain channel along the wall
  rect(c, 0, FLOOR + 9, W, 6, '#15272f'); rect(c, 0, FLOOR + 15, W, 1.5, '#7fb0aa2c');
  for (const x of [356, 940, 1520]) { box(c, x, FLOOR + 7, 46, 10, 2, '#243a42', 1.6); for (let i = 1; i < 6; i++) line(c, x + i * 7.6, FLOOR + 9, x + i * 7.6, FLOOR + 15, '#0a161c', 3); }
  // litter
  for (let i = 0; i < 70; i++) { const x = r() * W, y = FLOOR + r.in(18, 30) + (r() < 0.12 ? r.in(20, 150) : 0); shape(c, [[x, y], [x + r.in(3, 9), y - 2], [x + r.in(2, 7), y + 3]], r.of(['#8a9a9288', '#7c6248aa', '#8a5a6a88']), 0); }
  rect(c, 0, FLOOR, W, 7, '#06141c88');
}

export function paintStage(c, id) {
  c.save();
  c.lineCap = 'round';
  if (id === 'street') street(c, seeded(11));
  else if (id === 'rooftop') rooftop(c, seeded(23));
  else if (id === 'alley') alley(c, seeded(53));
  else temple(c, seeded(37));
  line(c, 0, FLOOR - 1, W, FLOOR - 1, INK, 3.5);
  // darken the very front edge and the top corners to frame the fight
  rect(c, 0, 470, W, VH - 470, vgrad(c, 470, VH, '#0b071800', '#0b071866'));
  rect(c, 0, 0, W, 70, vgrad(c, 0, 70, '#0b071855', '#0b071800'));
  c.restore();
}

// ---------------------------------------------------------------- moving layer
// Sprites are drawn once and then only copied, so each frame stays cheap.
const sprites = {};
function sprite(key, w, h, draw) {
  if (sprites[key]) return sprites[key];
  const cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2;
  const c = cv.getContext('2d'); c.scale(2, 2); draw(c);
  return (sprites[key] = cv);
}
const halo = (key, rgb) => sprite('halo' + key, 64, 64, c => glow(c, 32, 32, 32, rgb, 0.8));
const puff = (key, rgb) => sprite('puff' + key, 48, 48, c => {
  const g = c.createRadialGradient(24, 24, 0, 24, 24, 24);
  g.addColorStop(0, `rgba(${rgb},0.9)`); g.addColorStop(0.55, `rgba(${rgb},0.4)`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(0, 0, 48, 48);
});
const paperLantern = (key, col, tall) => sprite('lan' + key, 56, 64, c => {
  glow(c, 28, 26, 28, '255,170,90', 0.55);
  line(c, 28, 0, 28, 10, INK, 1.8);
  lantern(c, 28, 26, 13, tall ? 15 : 12, col);
});
const glassBulb = key => sprite('bulb' + key, 40, 40, c => {
  const col = { a: '255,200,110', b: '255,130,110', c: '130,230,215' }[key];
  glow(c, 20, 22, 20, col, 0.75);
  rect(c, 17.5, 13, 5, 6, INK); disc(c, 20, 23, 4.6, 5.6, `rgb(${col})`); disc(c, 19, 22, 2, 3, '#fff6d8');
});

function steam(c, img, x, y, t, seed, rise, alpha) {
  if (x < -60 || x > VW + 60) return;
  for (let i = 0; i < 3; i++) {
    const u = ((t * 0.006 + i / 3 + seed * 0.37) % 1), s = 14 + u * 30;
    c.globalAlpha = alpha * Math.sin(u * Math.PI);
    c.drawImage(img, x + Math.sin(u * 5 + seed + i) * 9 * u - s / 2, y - u * rise - s / 2, s, s);
  }
  c.globalAlpha = 1;
}
function twinkle(c, cam, t, seed, n, maxY, par) {
  c.fillStyle = '#fff6dc';
  for (let i = 0; i < n; i++) {
    const x = (i * 263 + seed * 97) % W - cam * par, y = 8 + (i * 71 + seed) % maxY;
    if (x < 0 || x > VW) continue;
    c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 0.05 + i * 2.3);
    c.fillRect(x - 3, y, 7, 1); c.fillRect(x, y - 3, 1, 7);
  }
  c.globalAlpha = 1;
}
// Strings of lights hung nearer than the scenery, so they slide a little faster.
function strings(c, cam, t, span, y, drop, hang) {
  const px = cam * 1.15;
  c.strokeStyle = '#140d22'; c.lineWidth = 1.8;
  for (let n = Math.floor(px / span) - 1; n * span - px < VW; n++) {
    const x = n * span - px;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + span / 2, y + drop * 2, x + span, y); c.stroke();
    hang(n, x, u => sagAt(x, y, x + span, y, drop, u));
  }
}

// Moving scenery in front of the backdrop, in screen space (960 x 540). cam is the left edge of the view.
export function drawStageLive(c, id, cam, t) {
  if (id === 'street') {
    const white = puff('w', '235,228,245');
    for (let i = 1; i <= 3; i++) steam(c, white, 33 + i * 304 + 60 - cam, 232, t, i, 62, i === 2 ? 0.6 : 0.46);
    strings(c, cam, t, 250, 10, 15, (n, x, at) => {
      for (let i = 1; i < 5; i++) {
        const [bx, by] = at(i / 5), k = ['a', 'b', 'a', 'c', 'a'][((n * 5 + i) % 5 + 5) % 5];
        if (bx < -20 || bx > VW + 20) continue;
        c.globalAlpha = 0.85 + 0.15 * Math.sin(t * 0.07 + n * 3 + i);
        c.drawImage(glassBulb(k), bx - 20 + Math.sin(t * 0.03 + n + i) * 1.2, by - 15, 40, 40);
      }
      c.globalAlpha = 1;
    });
  } else if (id === 'rooftop') {
    twinkle(c, cam, t, 3, 34, 130, 1);
    const g = halo('d', '255,200,120');
    for (const [x, ph] of [[323, 0], [1427, 2]]) {
      c.globalAlpha = 0.22 + 0.08 * Math.sin(t * 0.09 + ph) * Math.sin(t * 0.023);
      c.drawImage(g, x - cam - 40, 186, 80, 80);
      for (let i = 0; i < 3; i++) { c.globalAlpha = 0.9; c.fillStyle = '#fff1c4'; c.fillRect(x - cam + Math.sin(t * 0.04 + i * 2.1 + ph) * 26, 222 + Math.cos(t * 0.055 + i * 1.7) * 16, 2, 2); }
    }
    c.globalAlpha = 1;
    strings(c, cam, t, 340, 4, 17, (n, x, at) => {
      for (let i = 1; i < 6; i++) { const [bx, by] = at(i / 6); if (bx < -20 || bx > VW + 20) continue; c.globalAlpha = 0.75 + 0.25 * Math.sin(t * 0.05 + n * 2 + i * 1.9); c.drawImage(glassBulb('a'), bx - 15, by - 11, 30, 30); }
      c.globalAlpha = 1;
    });
  } else if (id === 'alley') {
    const vapour = puff('v', '190,226,222');
    steam(c, vapour, 384 - cam, 240, t, 1.3, 90, 0.78);
    steam(c, vapour, 398 - cam, 250, t, 3.7, 62, 0.55);
    steam(c, vapour, 964 - cam, 316, t, 6, 46, 0.4);
    const g = halo('a', '255,195,115');
    for (let i = 0; i < ALLEY_LAMPS.length; i++) {
      const [x, y] = ALLEY_LAMPS[i], sx = x - cam; if (sx < -50 || sx > VW + 50) continue;
      // the middle lamp has a bad contact
      const bad = i === 1 && (t % 190 < 5 || (t % 190 > 11 && t % 190 < 15));
      if (bad) { c.globalAlpha = 0.72; c.fillStyle = '#0a141c'; c.beginPath(); c.ellipse(sx, y + 4, 6.5, 5.5, 0, 0, TAU); c.fill(); }
      else { c.globalAlpha = 0.3 + 0.08 * Math.sin(t * 0.13 + i * 2) * Math.sin(t * 0.041); c.drawImage(g, sx - 36, y - 32, 72, 72); }
      c.globalAlpha = 0.85; c.fillStyle = '#e8f4d8';
      c.fillRect(sx + Math.sin(t * 0.07 + i) * 19, y + 6 + Math.sin(t * 0.11 + i * 3) * 11, 2, 2);
    }
    // water off the pipe ends, then a ring where it lands
    c.strokeStyle = '#b4f0ea';
    for (let i = 0; i < ALLEY_DRIPS.length; i++) {
      const [x, from, to] = ALLEY_DRIPS[i], sx = x - cam; if (sx < -30 || sx > VW + 30) continue;
      const u = (t + i * 37) % 96;
      if (u < 36) { c.globalAlpha = 0.85; c.lineWidth = 2; const k = (u / 36) ** 2, y = from + (to - from) * k; c.beginPath(); c.moveTo(sx, y); c.lineTo(sx, y + 2 + k * 9); c.stroke(); }
      else if (u < 62) { const k = (u - 36) / 26; c.globalAlpha = 0.6 * (1 - k); c.lineWidth = 1.3; c.beginPath(); c.ellipse(sx, to + 2, 3 + k * 18, 1 + k * 4.5, 0, 0, TAU); c.stroke(); }
    }
    c.globalAlpha = 1;
    // neon buzz, and a cat that blinks
    const pink = halo('p', '255,80,165');
    c.globalAlpha = t % 233 < 7 ? 0.04 : 0.2 + 0.06 * Math.sin(t * 0.3) * Math.sin(t * 0.07);
    c.drawImage(pink, 690 - cam - 60, 146, 120, 96);
    c.globalAlpha = 1;
    if (t % 260 < 8) { c.fillStyle = '#08111a'; for (const d of [-3.5, 4.5]) c.fillRect(1208 - cam + d - 3, 144, 6, 6); }
  } else {
    const smoke = puff('s', '228,214,232');
    steam(c, smoke, 900 - cam, 246, t, 1, 92, 0.55);
    steam(c, smoke, 888 - cam, 240, t, 2.4, 110, 0.38);
    steam(c, smoke, 260 - cam, 196, t, 5, 70, 0.4);
    const g = halo('t', '255,185,100');
    for (const x of [88, 440, 670, 1130, 1352, 1716]) {
      const sx = x - cam; if (sx < -40 || sx > VW + 40) continue;
      c.globalAlpha = 0.2 + 0.1 * Math.sin(t * 0.11 + x) * Math.sin(t * 0.037);
      c.drawImage(g, sx - 30, 213, 60, 60);
    }
    c.globalAlpha = 1;
    strings(c, cam, t, 320, 0, 9, (n, x, at) => {
      for (let i = 1; i < 4; i++) {
        const [bx, by] = at(i / 4); if (bx < -22 || bx > VW + 22) continue;
        const a = Math.sin(t * 0.028 + n * 1.7 + i) * 0.09;
        c.save(); c.translate(bx, by); c.rotate(a);
        c.drawImage(i === 2 ? paperLantern('g', '#e2983a', true) : paperLantern('r', '#d2493a', false), -20, -2, 40, 46);
        c.restore();
      }
    });
  }
}
