// Draws the world. Everything here is original vector art; PNGs listed in
// assets/manifest.json replace the matching fighter or stage when present.
import { W, DEPTH } from './sim.js';
import { KINDS, STAGES, moveOf } from './fighters.js';

export const VW = 960, VH = 540;
const FLOOR = 318;            // screen y of the back edge of the walkable area
const INK = '#1b2238';
export const TEAM = { 1: '#e4553d', 2: '#3f8fe0' };
const SLOT_COLORS = ['#ffd34d', '#5fd3c6', '#ff8a65', '#b79cff', '#8fd36b', '#ff9ec4'];
export const slotColor = s => SLOT_COLORS[s % SLOT_COLORS.length];

const art = { fighters: {}, stages: {} };
export async function loadArt() {
  try {
    const list = await (await fetch('assets/manifest.json')).json();
    const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    const jobs = [];
    for (const group of ['fighters', 'stages']) for (const id of list[group] || []) {
      jobs.push(load(`assets/${group}/${id}.png`).then(i => { art[group][id] = i; }));
    }
    await Promise.allSettled(jobs);
  } catch { /* no art pack: vector art is used */ }
}

// ---------- fighters ----------
// Pose: lean, squash, limb targets relative to the body, face, and sheet cell.
function poseOf(f) {
  const t = f.t, s = Math.sin;
  const P = { lean: 0, bob: s(t * 0.12) * 1.5, spin: 0, af: [24, -44], ab: [10, -40], lf: [9, 0], lb: [-10, 0], mood: 'calm', cell: 0 };
  const stride = (rate, len) => {
    P.lf = [s(t * rate) * len, -Math.max(0, Math.cos(t * rate)) * 7];
    P.lb = [-s(t * rate) * len, -Math.max(0, -Math.cos(t * rate)) * 7];
    P.cell = s(t * rate) > 0 ? 1 : 2;
  };
  switch (f.st) {
    case 'walk': stride(0.26, 15); break;
    case 'run': stride(0.42, 22); P.lean = 0.24; P.af = [28 - s(t * 0.42) * 14, -40]; P.mood = 'fierce'; break;
    case 'air': P.lf = [12, -14]; P.lb = [-10, -9]; P.af = [24, -60]; P.ab = [-22, -56]; P.cell = 6; break;
    case 'guard': P.af = [22, -58]; P.ab = [20, -44]; P.lean = -0.1; P.mood = 'fierce'; break;
    case 'hurt': P.lean = -0.32; P.af = [-14, -58]; P.ab = [-24, -46]; P.mood = 'ouch'; P.cell = 7; break;
    case 'fly': P.spin = -Math.min(1.5, t * 0.09); P.mood = 'ouch'; P.af = [10, -76]; P.cell = 7; break;
    case 'down': case 'ko': P.spin = -1.5; P.mood = 'out'; P.bob = 0; P.cell = 8; break;
    case 'atk': {
      const m = moveOf(f.kind, f.mv), on = m.on ?? m.shots?.[0] ?? 6, off = m.off ?? on + 8;
      const k = t < on ? -t / on * 0.6 : t <= off ? 1 : Math.max(0, 1 - (t - off) / 10);
      P.mood = 'fierce'; P.bob = 0; P.lean = 0.2 * k; P.cell = 3;
      if (f.mv === 'a3' || f.mv === 'air' || f.mv === 'run') { P.lf = [14 + 34 * k, -26 * Math.max(0, k)]; P.lean = -0.18 * k; P.cell = 4; }
      else if (m.radius && !m.multi) { P.af = [30, -44 - 34 * (k < 0 ? -k * 1.6 : 0)]; P.ab = [-28, -44 - 34 * (k < 0 ? -k * 1.6 : 0)]; P.cell = 5; }
      else if (m.multi) { P.spin = t * 0.5; P.cell = 5; }
      else if (m.rise) { P.af = [16, -88]; P.lean = 0; P.cell = 5; }
      else if (f.mv === 'a2') { P.ab = [18 + 38 * k, -46]; P.af = [14, -40]; }
      else { P.af = [22 + 38 * k, -48]; if (m.cost) P.cell = 5; }
    }
  }
  if (f.poison && P.mood === 'calm') P.mood = 'ouch';
  return P;
}

const blob = (c, fill, path, lw = 3.5) => {
  c.beginPath(); path(c); c.fillStyle = fill; c.fill();
  if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); }
};
const rr = (x, y, w, h, r) => c => c.roundRect(x, y, w, h, r);
const oval = (x, y, a, b, r = 0) => c => c.ellipse(x, y, a, b, r, 0, 7);
const poly = pts => c => { pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };

function limb(c, x1, y1, x2, y2, color, tip, r) {
  c.lineCap = 'round';
  for (const [w, col] of [[12, INK], [6, color]]) {
    c.lineWidth = w; c.strokeStyle = col;
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  blob(c, tip, oval(x2, y2, r, r * 0.9), 3);
}

function face(c, x, y, mood) {
  c.fillStyle = c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = 'round';
  const line = (...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  for (const ex of [x - 1, x + 14]) {
    if (mood === 'out') { line(ex - 3, y - 3, ex + 3, y + 3); line(ex + 3, y - 3, ex - 3, y + 3); }
    else if (mood === 'ouch') line(ex - 3, y - 3, ex + 3, y, ex - 3, y + 3);
    else { c.beginPath(); c.ellipse(ex, y, 2.8, 4, 0, 0, 7); c.fill(); }
  }
  if (mood === 'fierce') { line(x - 6, y - 9, x + 3, y - 6); line(x + 19, y - 9, x + 11, y - 6); }
  c.beginPath();
  if (mood === 'calm') c.arc(x + 6.5, y + 6, 4, 0.2, 2.9); else c.ellipse(x + 6.5, y + 10, 4, mood === 'fierce' ? 2.5 : 4, 0, 0, 7);
  c.stroke();
}

const BODIES = {
  boba(c, m) {
    blob(c, '#1f8f8a', c2 => { c2.moveTo(4, -82); c2.lineTo(12, -108); c2.lineTo(19, -106); c2.lineTo(12, -80); c2.closePath(); });
    blob(c, '#d9a878', poly([[-23, -76], [25, -76], [19, -16], [-17, -16]]));
    c.fillStyle = '#4a2a22';
    for (const [x, y] of [[-11, -22], [0, -21], [11, -22], [-6, -30], [6, -30], [15, -31], [-14, -32]]) { c.beginPath(); c.arc(x, y, 4.6, 0, 7); c.fill(); }
    c.fillStyle = '#ffffff66'; c.fillRect(-18, -70, 5, 32);
    blob(c, '#e9f6f3', c2 => c2.arc(1, -76, 25, Math.PI, 0));
    face(c, 3, -55, m);
  },
  tofu(c, m) {
    blob(c, '#c98a2b', rr(-25, -72, 50, 56, 7));
    c.fillStyle = '#a86a1b'; for (const [x, y] of [[-17, -28], [15, -24], [-14, -62], [18, -40]]) c.fillRect(x, y, 5, 4);
    blob(c, '#f3f0c8', c2 => { c2.moveTo(-27, -70); c2.quadraticCurveTo(-14, -96, 0, -82); c2.quadraticCurveTo(16, -98, 27, -70); c2.quadraticCurveTo(0, -62, -27, -70); });
    c.strokeStyle = '#e2703a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-12, -78); c.lineTo(-2, -74); c.moveTo(6, -80); c.lineTo(14, -74); c.stroke();
    face(c, 3, -48, m);
  },
  sausage(c, m) {
    blob(c, '#f4ead2', rr(-22, -62, 44, 48, 20));
    blob(c, '#d2452f', rr(-14, -98, 31, 78, 15));
    c.strokeStyle = '#8e2618'; c.lineWidth = 3; for (const y of [-88, -36, -27]) { c.beginPath(); c.moveTo(-9, y); c.lineTo(3, y - 4); c.stroke(); }
    blob(c, '#57a04a', c2 => { c2.moveTo(-22, -42); c2.quadraticCurveTo(-26, -20, 0, -16); c2.quadraticCurveTo(26, -20, 22, -42); c2.quadraticCurveTo(0, -24, -22, -42); });
    face(c, 0, -68, m);
  },
  cutlet(c, m) {
    const pts = []; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, r = i % 2 ? 1 : 0.92; pts.push([Math.cos(a) * 35 * r, -54 + Math.sin(a) * 41 * r]); }
    blob(c, '#e0982f', poly(pts));
    c.fillStyle = '#b86f18'; for (const [x, y] of [[-20, -66], [-15, -36], [22, -36], [-3, -84], [23, -70], [2, -24]]) { c.beginPath(); c.arc(x, y, 2.8, 0, 7); c.fill(); }
    blob(c, '#fbf6e9', poly([[-32, -36], [31, -36], [23, -14], [-23, -14]]));
    c.fillStyle = '#d2452f'; c.fillRect(-26, -29, 52, 5);
    face(c, 4, -62, m);
  },
  mango(c, m) {
    blob(c, '#f7fbff', c2 => { c2.moveTo(-28, -44); c2.quadraticCurveTo(-24, -92, 0, -96); c2.quadraticCurveTo(26, -92, 28, -44); c2.closePath(); });
    for (const [x, y] of [[-16, -72], [0, -88], [14, -76]]) blob(c, '#ffb81c', rr(x - 7, y - 6, 14, 13, 3), 2.5);
    blob(c, '#4a90c8', c2 => { c2.moveTo(-31, -46); c2.lineTo(31, -46); c2.quadraticCurveTo(26, -14, 0, -14); c2.quadraticCurveTo(-26, -14, -31, -46); });
    c.fillStyle = '#bfe3f5'; c.fillRect(-26, -40, 52, 4);
    face(c, 3, -56, m);
  },
  scallion(c, m) {
    for (const [a, b] of [[-14, -104], [0, -112], [13, -102]]) blob(c, '#5c9e3a', c2 => { c2.moveTo(-6, -80); c2.quadraticCurveTo(a - 6, -96, a, b); c2.quadraticCurveTo(a + 4, -92, 7, -80); }, 3);
    blob(c, '#ecc777', oval(0, -50, 32, 35));
    c.strokeStyle = '#c99335'; c.lineWidth = 3; c.beginPath(); c.arc(0, -50, 25, 0.6, 5); c.stroke();
    c.fillStyle = '#5c9e3a'; for (const [x, y] of [[-20, -56], [-14, -34], [18, -30], [20, -62], [-8, -74]]) c.fillRect(x, y, 6, 4);
    face(c, 3, -52, m);
  },
  roach(c, m) {
    c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(8, -76); c.quadraticCurveTo(20, -104, 38, -98); c.moveTo(2, -76); c.quadraticCurveTo(4, -106, 20, -112); c.stroke();
    blob(c, '#7a4a2c', oval(-2, -44, 23, 34));
    blob(c, '#a4683d', oval(-10, -42, 14, 29, 0.12), 2.5);
    blob(c, '#c08a55', oval(7, -68, 17, 14));
    face(c, 4, -69, m);
  },
  rat(c, m) {
    c.strokeStyle = '#d99a9a'; c.lineWidth = 5; c.beginPath(); c.moveTo(-20, -24); c.quadraticCurveTo(-52, -18, -48, -50); c.stroke();
    blob(c, '#737a86', oval(-2, -42, 26, 30));
    blob(c, '#d99a9a', oval(-9, -82, 10, 11));
    blob(c, '#8b93a0', c2 => { c2.moveTo(-18, -62); c2.quadraticCurveTo(-6, -92, 14, -80); c2.lineTo(36, -62); c2.quadraticCurveTo(12, -46, -18, -62); });
    blob(c, '#2b2f3a', oval(35, -63, 4, 4), 0);
    face(c, 6, -71, m === 'calm' ? 'fierce' : m);
  },
  drum(c, m) {
    blob(c, '#4d5a3a', rr(-30, -86, 60, 72, 8));
    c.fillStyle = '#39442b'; c.fillRect(-29, -66, 58, 5); c.fillRect(-29, -34, 58, 5);
    blob(c, '#8a7a22', c2 => { c2.ellipse(0, -87, 30, 9, 0, 0, 7); });
    blob(c, '#8a7a22', c2 => { c2.moveTo(-24, -84); c2.lineTo(-24, -58); c2.quadraticCurveTo(-18, -50, -14, -60); c2.lineTo(-13, -84); }, 3);
    face(c, 4, -50, m === 'calm' ? 'fierce' : m);
  },
};
const LIMBS = { boba: ['#d9a878', '#2aa7a0'], tofu: ['#c98a2b', '#e2703a'], sausage: ['#d2452f', '#f4ead2'], cutlet: ['#e0982f', '#d2452f'],
  mango: ['#ffb81c', '#4a90c8'], scallion: ['#ecc777', '#5c9e3a'], roach: ['#7a4a2c', '#52301b'], rat: ['#737a86', '#d99a9a'], drum: ['#39442b', '#8a7a22'] };

export function drawFighter(c, f) {
  const p = poseOf(f), k = KINDS[f.kind], size = k.size || 1, img = art.fighters[f.kind];
  c.save();
  c.scale(size * f.face, size);
  if (f.st === 'ko' || f.st === 'down') c.translate(20, -16);
  if (img) {
    // 3x3 sheet: feet sit near the bottom of each cell.
    const cw = img.width / 3, ch = img.height / 3, h = 132, w = h * cw / ch;
    if (p.cell === 5 && p.spin) { c.translate(0, -50); c.rotate(p.spin); c.translate(0, 50); }
    c.drawImage(img, (p.cell % 3) * cw, Math.floor(p.cell / 3) * ch, cw, ch, -w / 2, -h + 8 + p.bob, w, h);
  } else {
    if (p.spin) { const cy = f.st === 'ko' || f.st === 'down' ? 0 : -48; c.translate(0, cy); c.rotate(p.spin); c.translate(0, cy === 0 ? 0 : 48); }
    const [skin, glove] = LIMBS[f.kind];
    limb(c, -4, -44, p.ab[0], p.ab[1], skin, glove, 8);
    limb(c, -9, -18, p.lb[0], p.lb[1] - 5, skin, glove, 8);
    limb(c, 9, -18, p.lf[0], p.lf[1] - 5, skin, glove, 8);
    c.save();
    c.translate(0, p.bob - 18); c.rotate(p.lean); c.translate(0, 18);
    BODIES[f.kind](c, p.mood);
    c.restore();
    limb(c, 8, -42, p.af[0], p.af[1] + p.bob, skin, glove, 9.5);
  }
  c.restore();
}

// ---------- stages ----------
const cache = {};
function backdrop(i) {
  const id = STAGES[i].id;
  if (cache[id]) return cache[id];
  const cv = document.createElement('canvas'); cv.width = W; cv.height = VH;
  const c = cv.getContext('2d');
  const img = art.stages[id];
  if (img) { c.drawImage(img, 0, 0, W, VH); return (cache[id] = cv); }
  const [top, low, floor, seam] = { street: ['#12203f', '#7a3f5c', '#4b4a5e', '#3b3a4d'], rooftop: ['#0d2b45', '#2f7f86', '#6d7f78', '#5a6b66'], temple: ['#2a1738', '#b8533f', '#a5745a', '#8d5f49'] }[id];
  const g = c.createLinearGradient(0, 0, 0, FLOOR); g.addColorStop(0, top); g.addColorStop(1, low);
  c.fillStyle = g; c.fillRect(0, 0, W, FLOOR);
  c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(1360, 70, 34, 0, 7); c.fill();
  // distant buildings
  for (let x = -20, n = 0; x < W; n++) {
    const w = 80 + (n * 53) % 70, h = 90 + (n * 87) % 130;
    c.fillStyle = '#17213c'; c.fillRect(x, FLOOR - h, w, h);
    c.fillStyle = '#f7c95c88';
    for (let wy = FLOOR - h + 14; wy < FLOOR - 20; wy += 22) for (let wx = x + 12; wx < x + w - 14; wx += 20) if ((wx * 7 + wy * 3 + n) % 5 < 2) c.fillRect(wx, wy, 9, 11);
    x += w + 6;
  }
  if (id === 'street') {
    const signs = ['珍奶', '雞排', '豆腐', '烤腸', '冰品', '蔥餅', '滷味', '果汁'];
    signs.forEach((s, n) => {
      const x = 20 + n * 225, col = ['#d2452f', '#2aa7a0', '#e0982f', '#3f6fb5'][n % 4];
      blob(c, '#5b3b33', rr(x, 210, 180, 112, 4)); blob(c, '#f6dfae', rr(x + 12, 222, 156, 52, 3), 2.5);
      blob(c, '#8a5a40', rr(x - 6, 274, 192, 48, 4));
      for (let j = 0; j < 6; j++) blob(c, j % 2 ? '#fbf6e9' : col, c2 => { c2.moveTo(x - 10 + j * 33.3, 172); c2.lineTo(x + 23.3 + j * 33.3, 172); c2.lineTo(x + 23.3 + j * 33.3, 204); c2.arc(x + 6.6 + j * 33.3, 204, 16.6, 0, Math.PI); c2.closePath(); }, 2.5);
      blob(c, col, rr(x + 42, 122, 96, 44, 8)); c.fillStyle = '#fff6dc'; c.font = '800 28px "Noto Sans TC","Microsoft JhengHei",sans-serif'; c.textAlign = 'center'; c.fillText(s, x + 90, 154);
    });
  } else if (id === 'rooftop') {
    for (const x of [180, 760, 1420]) {
      for (const dx of [12, 88]) blob(c, '#6b7480', rr(x + dx, 250, 10, 70, 2), 2.5);
      blob(c, '#b9c4cc', rr(x, 150, 110, 104, 16)); blob(c, '#dfe7ea', oval(x + 55, 152, 55, 14));
      c.fillStyle = '#8f9ca6'; c.fillRect(x + 4, 200, 102, 4);
    }
    c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(330, 190); c.lineTo(720, 190); c.stroke();
    ['#e4553d', '#ffd34d', '#5fd3c6', '#f4ead2', '#b79cff'].forEach((col, n) => blob(c, col, poly([[350 + n * 74, 190], [402 + n * 74, 190], [408 + n * 74, 246], [344 + n * 74, 246]]), 3));
    blob(c, '#7d8f88', rr(-10, 292, W + 20, 30, 0));
  } else {
    blob(c, '#8e2f2a', rr(560, 190, 680, 132, 0));
    for (let n = 0; n < 6; n++) blob(c, '#c8443a', rr(590 + n * 118, 190, 28, 132, 3));
    blob(c, '#e0982f', c2 => { c2.moveTo(500, 130); c2.quadraticCurveTo(560, 178, 640, 150); c2.lineTo(1160, 150); c2.quadraticCurveTo(1240, 178, 1300, 130); c2.lineTo(1270, 200); c2.lineTo(530, 200); c2.closePath(); });
    blob(c, '#3e8a62', c2 => { c2.moveTo(640, 92); c2.quadraticCurveTo(700, 130, 760, 108); c2.lineTo(1040, 108); c2.quadraticCurveTo(1100, 130, 1160, 92); c2.lineTo(1130, 152); c2.lineTo(670, 152); c2.closePath(); });
    for (const x of [120, 340, 1400, 1620]) { blob(c, '#8c7a70', rr(x, 230, 60, 92, 6)); blob(c, '#ffd98a', rr(x + 14, 246, 32, 34, 4)); blob(c, '#6e5f57', poly([[x - 14, 232], [x + 74, 232], [x + 30, 196]])); }
  }
  c.fillStyle = floor; c.fillRect(0, FLOOR, W, VH - FLOOR);
  c.strokeStyle = seam; c.lineWidth = 3;
  for (let y = FLOOR + 14, d = 26; y < VH; y += d, d *= 1.25) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  for (let x = -900; x < W + 900; x += 120) { c.beginPath(); c.moveTo(W / 2 + (x - W / 2) * 0.86, FLOOR); c.lineTo(x, VH); c.stroke(); }
  c.fillStyle = INK; c.fillRect(0, FLOOR - 3, W, 5);
  return (cache[id] = cv);
}

function lanterns(c, cam, t) {
  const px = cam * 1.15;
  c.strokeStyle = INK; c.lineWidth = 2.5;
  for (let x = -((px) % 150) - 150, n = Math.floor(px / 150); x < VW + 150; x += 150, n++) {
    c.beginPath(); c.moveTo(x, 6); c.quadraticCurveTo(x + 75, 40, x + 150, 6); c.stroke();
    const sway = Math.sin(t * 0.03 + n) * 3;
    blob(c, n % 2 ? '#e4553d' : '#ffb53d', oval(x + 75 + sway, 42, 17, 20), 3);
    c.fillStyle = '#fff2c0aa'; c.beginPath(); c.ellipse(x + 70 + sway, 38, 5, 10, 0, 0, 7); c.fill();
  }
}

// ---------- props and effects ----------
function drawShot(c, s) {
  const r = s.life * 0.3;
  if (s.look === 'pearl') { blob(c, '#4a2a22', oval(0, 0, 11, 11)); blob(c, '#ffffff88', oval(-3, -4, 3, 2), 0); }
  else if (s.look === 'pickle') { c.rotate(r); blob(c, '#f3f0c8', rr(-14, -12, 28, 24, 8)); c.fillStyle = '#e2703a'; c.fillRect(-9, -3, 18, 5); }
  else if (s.look === 'ice') { c.rotate(r * 0.5); blob(c, '#d6f1ff', poly([[-16, 0], [-7, -14], [9, -13], [17, 2], [6, 15], [-10, 12]])); blob(c, '#ffb81c', rr(-5, -5, 10, 10, 2), 2); }
  else if (s.look === 'pancake') { c.rotate(r); blob(c, '#ecc777', oval(0, 0, 21, 17)); c.fillStyle = '#5c9e3a'; for (const [x, y] of [[-10, -4], [4, 6], [7, -8]]) c.fillRect(x, y, 6, 4); }
  else if (s.look === 'oil') blob(c, '#6b5f1a', oval(0, 0, 19, 14));
  else if (s.look === 'stink') {
    c.globalAlpha = Math.min(0.62, s.life / 60);
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + s.life * 0.012; blob(c, i % 2 ? '#9bbf4a' : '#bcd66a', oval(Math.cos(a) * (28 + i * 6), -26 + Math.sin(a * 1.7) * 22, 25, 19), 0); }
    c.globalAlpha = 1;
  }
}
function drawItem(c, i) {
  if (i.look === 'stool') {
    for (const x of [-13, 8]) blob(c, '#c23a32', rr(x, -24, 7, 24, 2), 3);
    blob(c, '#e4553d', rr(-18, -32, 36, 11, 4));
  } else { blob(c, '#7fd0e8', c2 => { c2.moveTo(-9, 0); c2.lineTo(-9, -22); c2.quadraticCurveTo(-3, -26, -5, -36); c2.lineTo(6, -36); c2.quadraticCurveTo(4, -26, 10, -22); c2.lineTo(10, 0); c2.closePath(); }); blob(c, '#fff', oval(0, -20, 4, 4), 2); }
}

export class Renderer {
  constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d'); this.fx = []; this.cam = null; this.shake = 0; }

  reset() { this.fx = []; this.cam = null; this.shake = 0; }

  event([type, x, y, z, v]) {
    const add = (o) => this.fx.push({ x, y, z, age: 0, life: 24, type, v, ...o });
    if (type === 'smash' || type === 'burst' || type === 'ko') this.shake = Math.max(this.shake, type === 'smash' ? 5 : 9);
    if (['hit', 'smash', 'block', 'burst', 'ko'].includes(type)) add({});
    if (v && (type === 'hit' || type === 'smash')) add({ type: 'num', text: String(v), color: '#fff6dc', life: 40 });
    if (type === 'heal') add({ type: 'num', text: '+' + v, color: '#8fe07a', life: 50 });
    if (type === 'break') add({ type: 'num', text: '破防！', color: '#ff9a6b', life: 50 });
    if (type === 'empty') add({ type: 'num', text: '香氣不足', color: '#c8d3ea', life: 40 });
  }

  draw(view, me, names) {
    const { cv, c } = this;
    // Effects and camera advance by elapsed time, so they match on any display.
    const now = performance.now(), dt = Math.min(6, (now - (this.at ?? now)) * 0.06);
    this.at = now;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const bw = Math.round(cv.clientWidth * dpr), bh = Math.round(cv.clientHeight * dpr);
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    c.setTransform(bw / VW, 0, 0, bh / VH, 0, 0);
    const living = view.fighters.filter(f => f.st !== 'ko');
    const mine = living.find(f => f.slot === me);
    const focus = mine ? mine.x + mine.face * 60 : living.length ? living.reduce((s, f) => s + f.x, 0) / living.length : W / 2;
    const goal = Math.max(0, Math.min(W - VW, focus - VW / 2));
    this.cam = this.cam === null ? goal : this.cam + (goal - this.cam) * (1 - 0.91 ** dt);
    this.shake *= 0.85 ** dt;
    const cam = this.cam, sx = Math.sin(view.t * 2.1) * this.shake, sy = Math.cos(view.t * 2.7) * this.shake * 0.6;
    c.save();
    c.translate(sx, sy);
    c.drawImage(backdrop(view.stage), -cam, 0);
    const ground = z => FLOOR + 14 + z * (VH - FLOOR - 34) / DEPTH;
    const at = (e, fn) => { c.save(); c.translate(e.x - cam, ground(e.z) - e.y); fn(); c.restore(); };
    const shadow = (e, w) => { c.fillStyle = '#0d132455'; c.beginPath(); c.ellipse(e.x - cam, ground(e.z) + 2, w, w * 0.3, 0, 0, 7); c.fill(); };

    for (const f of view.fighters) {
      shadow(f, 27 * (KINDS[f.kind].size || 1));
      if (f.slot >= 0 && f.st !== 'ko') {
        c.strokeStyle = view.mode === 'team' ? TEAM[f.team] : slotColor(f.slot); c.lineWidth = f.slot === me ? 4 : 2;
        c.beginPath(); c.ellipse(f.x - cam, ground(f.z) + 2, 31, 10, 0, 0, 7); c.stroke();
      }
    }
    for (const s of view.shots) if (s.look !== 'stink') shadow(s, 12);
    for (const i of view.items) shadow(i, 14);
    const all = [...view.fighters.map(e => ({ e, k: 0 })), ...view.items.map(e => ({ e, k: 1 })), ...view.shots.map(e => ({ e, k: 2 }))].sort((a, b) => a.e.z - b.e.z);
    for (const { e, k } of all) at(e, () => {
      if (k === 1) return drawItem(c, e);
      if (k === 2) return drawShot(c, e);
      if (e.inv && e.st !== 'ko' && view.t % 8 < 3) c.globalAlpha = 0.45;
      if (e.st === 'ko' && e.slot < 0) c.globalAlpha = Math.max(0, 1 - e.t / 90);
      drawFighter(c, e);
      c.globalAlpha = 1;
      const h = 108 * (KINDS[e.kind].size || 1);
      if (e.armor) { c.strokeStyle = '#ffd34d'; c.lineWidth = 4; c.setLineDash([10, 7]); c.lineDashOffset = view.t; c.beginPath(); c.ellipse(0, -50, 46, 58, 0, 0, 7); c.stroke(); c.setLineDash([]); }
      if (e.frozen) { c.globalAlpha = 0.6; blob(c, '#c9ecff', poly([[-34, 2], [-38, -60], [-18, -102], [20, -106], [38, -64], [34, 2]])); c.globalAlpha = 1; }
      if (e.st === 'guard') { c.strokeStyle = '#e9f6f3'; c.lineWidth = 5; c.beginPath(); c.arc(0, -48, 44, e.face > 0 ? -0.9 : Math.PI - 0.9, e.face > 0 ? 0.9 : Math.PI + 0.9); c.stroke(); }
      if (e.st === 'ko') return;
      if (e.slot < 0) {
        const w = 44 * (KINDS[e.kind].size || 1);
        c.fillStyle = INK; c.fillRect(-w / 2 - 2, -h - 12, w + 4, 8); c.fillStyle = '#e4553d'; c.fillRect(-w / 2, -h - 10, w * e.hp / e.maxHp, 4);
      } else {
        c.font = '700 14px "Noto Sans TC","Microsoft JhengHei",sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = INK; c.lineJoin = 'round';
        c.strokeText(names[e.slot] || '', 0, -h - 6); c.fillStyle = view.mode === 'team' ? '#fff' : slotColor(e.slot); c.fillText(names[e.slot] || '', 0, -h - 6);
      }
    });
    for (const p of this.fx) at(p, () => this.effect(p));
    this.fx = this.fx.filter(p => (p.age += dt) < p.life);
    lanterns(c, cam, view.t);
    c.restore();
    this.hud(view, names, me);
  }

  effect(p) {
    const c = this.c, k = p.age / p.life;
    if (p.type === 'num') {
      c.globalAlpha = 1 - k * k; c.font = '900 20px "Noto Sans TC","Microsoft JhengHei",sans-serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = INK; c.lineJoin = 'round';
      c.strokeText(p.text, 0, -34 * k - 18); c.fillStyle = p.color; c.fillText(p.text, 0, -34 * k - 18);
    } else {
      const big = { hit: 24, block: 20, smash: 42, burst: 80, ko: 64 }[p.type], r = big * (0.4 + 0.6 * Math.sqrt(k));
      c.globalAlpha = 1 - k; c.fillStyle = p.type === 'block' ? '#d6f1ff' : '#ffe08a'; c.strokeStyle = p.type === 'block' ? '#4a90c8' : '#e4553d'; c.lineWidth = 3;
      c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + p.x, q = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.stroke();
    }
    c.globalAlpha = 1;
  }

  hud(view, names, me) {
    const c = this.c, list = view.fighters.filter(f => f.slot >= 0).sort((a, b) => a.slot - b.slot), w = Math.min(230, (VW - 20) / list.length);
    list.forEach((f, i) => {
      const x = 10 + i * w, y = VH - 50, bar = w - 54;
      c.globalAlpha = f.st === 'ko' ? 0.45 : 0.92;
      blob(c, f.slot === me ? '#33406b' : INK, rr(x, y, w - 6, 44, 8), 0);
      c.fillStyle = view.mode === 'team' ? TEAM[f.team] : slotColor(f.slot); c.fillRect(x, y + 6, 4, 32);
      c.save(); c.translate(x + 24, y + 39); c.scale(0.36, 0.36); drawFighter(c, { kind: f.kind, st: 'idle', mv: '', t: 0, face: 1 }); c.restore();
      c.font = '700 13px "Noto Sans TC","Microsoft JhengHei",sans-serif'; c.textAlign = 'left'; c.fillStyle = '#fff6dc';
      c.save(); c.beginPath(); c.rect(x + 42, y, bar - 26, 20); c.clip(); c.fillText(names[f.slot] || '', x + 42, y + 15); c.restore();
      c.textAlign = 'right'; c.fillText(f.st === 'ko' ? 'KO' : String(f.hp), x + 42 + bar, y + 15);
      c.fillStyle = '#0d1324'; c.fillRect(x + 42, y + 20, bar, 9); c.fillRect(x + 42, y + 32, bar, 6);
      c.fillStyle = f.hp / f.maxHp < 0.3 ? '#ff6b4d' : '#8fd36b'; c.fillRect(x + 42, y + 20, bar * f.hp / f.maxHp, 9);
      c.fillStyle = '#ffd34d'; c.fillRect(x + 42, y + 32, bar * f.mp / 100, 6);
      c.globalAlpha = 1;
    });
    if (view.mode === 'coop') {
      c.font = '900 20px "Noto Sans TC","Microsoft JhengHei",sans-serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = INK;
      const s = `第 ${view.wave} / 5 波`; c.strokeText(s, VW / 2, 92); c.fillStyle = '#ffd34d'; c.fillText(s, VW / 2, 92);
    }
  }
}
