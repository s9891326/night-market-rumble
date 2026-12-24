// Adventure-mode enemies. Feet at (0, 0), facing right, y up is negative.
// Same cel-shaded style as pests.js: dark plum outline, light from the upper front.
import { INK } from './draw.js';

export const NEW_PESTS = new Set(['skeeter', 'bag', 'can', 'ratboss', 'wok', 'trash']);

// ---------------------------------------------------------------- helpers
const cache = new Map();
const P = d => cache.get(d) || cache.set(d, new Path2D(d)).get(d);
const ell = (x, y, a, b = a, r = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, r, 0, 7); return p; };
const box = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
const fill = (c, path, color) => { c.fillStyle = color; c.fill(path); };
const line = (c, path, color, w) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(path); };
const stroke = (c, d, color, w) => line(c, P(d), color, w);
const shade = p => [p[1], p[1]];

// Fill with the shade colour, then lay the main colour over it shifted toward the light.
function cel(c, path, [main, dark], dx = 3, dy = -3, lw = 2.3) {
  c.save();
  fill(c, path, dark);
  c.clip(path); c.translate(dx, dy); fill(c, path, main);
  c.restore();
  if (lw) line(c, path, INK, lw);
}

// Two-bone solver; far targets stretch a little.
function joint(x1, y1, x2, y2, seg, bend) {
  let dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
  const max = seg * 2.7;
  if (d > max) { x2 = x1 + dx / d * max; y2 = y1 + dy / d * max; dx = x2 - x1; dy = y2 - y1; d = max; }
  const s = Math.max(seg, d / 2 + 0.01), h = Math.sqrt(s * s - d * d / 4) * bend;
  return [(x1 + x2) / 2 - dy / d * h, (y1 + y2) / 2 + dx / d * h, x2, y2];
}
function bone(x1, y1, r1, x2, y2, r2) {
  const d = Math.max(Math.hypot(x2 - x1, y2 - y1), Math.abs(r1 - r2) + 0.1);
  const a = Math.atan2(y2 - y1, x2 - x1), th = Math.acos((r1 - r2) / d), p = new Path2D();
  p.arc(x1, y1, r1, a + th, a - th + Math.PI * 2);
  p.arc(x2, y2, r2, a - th, a + th);
  p.closePath(); return p;
}
function segment(c, x1, y1, r1, x2, y2, r2, col) {
  const p = bone(x1, y1, r1, x2, y2, r2);
  line(c, p, INK, 4.4);
  cel(c, p, col, 1, -2.2, 0);
}
function twoBones(c, x1, y1, r1, jx, jy, r2, x3, y3, r3, upper, lower) {
  const a = bone(x1, y1, r1, jx, jy, r2), b = bone(jx, jy, r2, x3, y3, r3);
  line(c, a, INK, 4.4); line(c, b, INK, 4.4);
  cel(c, a, upper, 1, -2.2, 0); cel(c, b, lower, 1, -2.2, 0);
}

// Solve a limb, draw it, and return the end point, forearm angle and elbow.
function limb(c, x, y, target, seg, [r1, r2, r3], upper, lower, bend) {
  const [jx, jy, hx, hy] = joint(x, y, target[0], target[1], seg, bend);
  twoBones(c, x, y, r1, jx, jy, r2, hx, hy, r3, upper, lower);
  return { x: hx, y: hy, a: Math.atan2(hy - jy, hx - jx), jx, jy };
}
const at = (c, x, y, angle, draw) => { c.save(); c.translate(x, y); c.rotate(angle); draw(); c.restore(); };

// A round fist or an open hand, pointing along +x.
function hand(c, col, r, open) {
  if (open) {
    for (const a of [-0.7, 0, 0.7]) segment(c, 1, a * 3, r * 0.45, 1 + Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.6, r * 0.34, col);
    fill(c, ell(1.5, 0, r * 0.75), col[0]);
  } else {
    cel(c, box(-r * 0.6, -r * 0.85, r * 1.8, r * 1.7, r * 0.7), col, 1, -2);
    line(c, new Path2D(`M${r * 0.55},${-r * 0.3} h${r * 0.55} M${r * 0.55},${r * 0.24} h${r * 0.55}`), INK, 1.3);
    cel(c, bone(-r * 0.15, -r * 0.62, r * 0.36, r * 0.5, -r * 0.1, r * 0.3), col, 0.5, -1, 1.5);
  }
}

// X eyes when out, squeezed > < when hurt. Centres are (x1, y) and (x2, y).
function hurtEyes(c, mood, x1, x2, y, r, color = INK, w = 2.8) {
  const p = new Path2D();
  [x1, x2].forEach((x, i) => {
    if (mood === 'out') { p.moveTo(x - r, y - r); p.lineTo(x + r, y + r); p.moveTo(x + r, y - r); p.lineTo(x - r, y + r); }
    else { const s = i ? -1 : 1; p.moveTo(x - r * s, y - r); p.lineTo(x + r * s, y); p.lineTo(x - r * s, y + r); }
  });
  line(c, p, color, w);
}
const isHurt = m => m === 'ouch' || m === 'out';
function shape(c, d, color, lw = 2) { const p = P(d); fill(c, p, color); if (lw) line(c, p, INK, lw); }

// ---------------------------------------------------------------- skeeter: mosquito pickpocket
const SK = ['#5f8f9a', '#3b5d74'], SKLEG = ['#44607a', '#2c3f58'], CAP = ['#c9473f', '#8c2b3c'];
const BLOOD = ['#e8606a', '#ad3552'], EYE = ['#ffcf4a', '#e0862c'], SACK = ['#d9b36a', '#a57c40'];

function wing(c, angle, len, t) {
  for (const [d, al] of [[-0.3, 0.2], [0.3, 0.2], [Math.sin(t * 1.9) * 0.16, 0.62]]) {
    c.save(); c.translate(-6, -55); c.rotate(angle + d); c.globalAlpha = al;
    const p = P(`M0,0 C${-len * 0.3},-14 ${-len * 0.9},-18 ${-len},-6 C${-len * 1.02},6 ${-len * 0.45},9 0,0Z`);
    fill(c, p, '#dff6ff'); line(c, p, INK, 1.6);
    stroke(c, `M-4,-1 Q${-len * 0.5},-7 ${-len * 0.86},-7 M${-len * 0.3},-3 Q${-len * 0.55},1 ${-len * 0.7},3`, '#6f93b5', 1.2);
    c.restore();
  }
}

function skeeter(c, p, t) {
  const m = p.mood, hover = m === 'out' ? 0 : -9 + Math.sin(t * 0.16) * 2.5;
  let { af, ab, lf, lb } = p, open = isHurt(m);
  if (ab[0] === 10 && ab[1] === -40) ab = [-31, -55]; else if (ab[0] > 30) ab = [ab[0] + 4, ab[1] - 2];
  if (af[0] < 30 && af[1] > -60) af = [af[0] + 2, af[1] + 6];
  if (open) { af = [31, m === 'out' ? -58 : -40]; ab = [-30, -55]; }
  if (af[1] < -74) af = [38, af[1] + 10];
  if (ab[1] < -70) ab = [-34, ab[1] + 10];
  const kick = lf[1] < -18;
  if (kick) { af = [24, -40]; ab = [-28, -54]; }

  const leg = (x, tg, col, front) => {
    const tx = x + tg[0] * (kick && front ? 1 : 0.75), ty = tg[1] - 3 + (kick && front ? -4 : hover * 0.55);
    const e = limb(c, x, -33 + hover, [tx, ty], 17, [3.8, 3, 2.4], col, col, -1);
    at(c, e.x, e.y, kick && front ? -0.9 : 0.25, () => cel(c, P('M-4,-3 C-5,3 -2,4 3,4 L12,3 C13,-1 7,-3 2,-4Z'), front ? CAP : shade(CAP), 1, -1.5, 2));
  };
  wing(c, 0.95 + Math.sin(t * 1.9) * 0.3, 40, t + 3);
  leg(-4, lb, shade(SKLEG), false);
  c.save(); c.translate(0, hover); c.translate(0, -34); c.rotate(p.lean); c.translate(0, 34);
  const arm = (x, y, tg, col, front) => {
    const e = limb(c, x, y, [tg[0], tg[1]], 15, [3.6, 2.9, 2.6], col, col, tg[0] < x - 8 ? -1 : 1);
    if (!front && !open && e.x < 0) { // the night's takings
      cel(c, P(`M${e.x - 2},${e.y} C${e.x - 14},${e.y + 6} ${e.x - 13},${e.y + 20} ${e.x - 2},${e.y + 19} C${e.x + 9},${e.y + 19} ${e.x + 8},${e.y + 6} ${e.x + 2},${e.y}Z`), SACK, 2, -2, 2);
      fill(c, ell(e.x - 2, e.y + 11, 4), '#ffe58a'); line(c, ell(e.x - 2, e.y + 11, 4), INK, 1.3);
    }
    at(c, e.x, e.y, e.a, () => hand(c, col, 4.6, open || (front && p.cell !== 3 && p.cell !== 4)));
  };
  // striped, over-full abdomen
  const tail = P('M-2,-42 C-16,-50 -38,-40 -40,-24 C-41,-16 -44,-13 -47,-10 C-30,-9 -9,-18 1,-32Z');
  cel(c, tail, BLOOD, 3, -3);
  c.save(); c.clip(tail);
  stroke(c, 'M-13,-50 Q-8,-34 -14,-18 M-24,-48 Q-20,-30 -27,-10 M-35,-42 Q-32,-26 -40,-6', SKLEG[1], 5);
  c.restore(); line(c, tail, INK, 2.3);
  fill(c, ell(-19, -37, 4, 2.2, -0.5), '#ffffff88');
  arm(-7, -52, ab, shade(SKLEG), false);
  cel(c, ell(0, -46, 11.5, 15, 0.25), SK, 3, -2.5);
  stroke(c, 'M-10,-39 Q1,-33 11,-42', INK, 5); stroke(c, 'M-10,-39 Q1,-33 11,-42', SACK[0], 2.4);
  // head
  c.save(); c.translate(6, -71);
  stroke(c, 'M-6,-14 C-9,-27 -18,-31 -25,-28', INK, 3); stroke(c, 'M4,-16 C4,-28 12,-35 21,-32', INK, 3);
  stroke(c, 'M-18,-30 l-2,-5 M-12,-27 l-1,-5 M9,-29 l-1,-6 M15,-33 l1,-5', INK, 1.4);
  // needle nose
  const bend = m === 'out' ? 16 : m === 'ouch' ? -9 : Math.sin(t * 0.09) * 1.5;
  const nose = new Path2D(`M13,2 Q27,3 ${45},${14 + bend} Q25,13 12,11Z`);
  line(c, nose, INK, 4); fill(c, nose, '#d8e2ea');
  stroke(c, 'M16,9 l3,-5 M23,10 l2,-5', SKLEG[0], 2);
  cel(c, ell(0, 0, 18, 17), SK, 3.5, -3.5);
  // thief's mask
  shape(c, 'M-18,-6 C-8,-12 12,-12 20,-6 L19,3 C13,8 8,5 5,2 C1,8 -12,9 -17,3Z', '#332842', 1.6);
  stroke(c, 'M-18,-3 l-9,-4 M-18,-1 l-8,4', '#332842', 3.4);
  if (isHurt(m)) hurtEyes(c, m, -6, 11, -1, 4, '#ffe9a8', 2.6);
  else {
    for (const [x, r] of [[-6, 7], [11, 6.2]]) {
      const e = ell(x, -2, r, r * 1.08);
      cel(c, e, EYE, 1.5, -2, 2);
      fill(c, ell(x + 2.2, -0.8, r * 0.42, r * 0.55), INK);
      fill(c, ell(x + 3, -3, 1.4), '#fff'); fill(c, ell(x - 3, 1, 0.9), '#fff6'); fill(c, ell(x - 2, -4, 0.9), '#fff8');
    }
    if (m === 'fierce') { shape(c, 'M-14,-11 L1,-10 L1,-3Z', '#332842', 0); shape(c, 'M19,-11 L5,-10 L5,-3Z', '#332842', 0); stroke(c, 'M-12,-10 L1,-4 M5,-4 L18,-10', INK, 3); }
    else stroke(c, 'M-13,-7 Q-6,-10 1,-7 M5,-7 Q11,-10 17,-7', INK, 2.6);
  }
  // grin under the nose, drooling when hungry
  if (m === 'ouch') shape(c, 'M-1,13 C2,8 11,9 11,13 Q5,11 -1,13Z', '#8f2438', 1.8);
  else {
    shape(c, m === 'out' ? 'M-2,12 Q5,9 11,13 Q5,15 -2,12Z' : 'M-3,9 Q5,12 13,11 C11,19 0,19 -3,9Z', '#8f2438', 1.8);
    if (m !== 'out') { shape(c, 'M0,10.5 l3,.8 l-1.8,3.4Z M8,11.5 l3,0 l-2,3.4Z', '#fff', 0); fill(c, ell(11, 17 + (t % 40) / 16, 1.7, 2.6), '#a8e4ff'); }
  }
  // cap pulled low
  shape(c, 'M-17,-9 C-18,-22 -5,-26 5,-22 C13,-20 17,-15 18,-10 C6,-14 -7,-14 -17,-9Z', CAP[0], 2.2);
  shape(c, 'M11,-15 C20,-17 26,-14 28,-9 C22,-9 17,-10 14,-11Z', CAP[1], 2);
  fill(c, ell(-4, -23, 3), CAP[1]); line(c, ell(-4, -23, 3), INK, 1.6);
  c.restore();
  arm(9, -50, af, SKLEG, true);
  c.restore();
  leg(6, lf, SKLEG, true);
  wing(c, 0.25 - Math.sin(t * 1.9) * 0.35, 36, t);
}

// ---------------------------------------------------------------- bag: haunted carrier bag
const FILM = ['#e4f4f2', '#a9bfda'], FILMD = ['#c3d8e6', '#8fa3c6'];

const BG = {
  body: P('M-24,-80 L-15,-75 L-7,-81 L3,-74 L13,-81 L21,-76 L28,-79 C27,-68 34,-60 31,-50 C29,-42 36,-34 29,-24 L20,-27 L16,-17 L6,-23 L-2,-14 L-10,-24 L-20,-18 L-22,-28 L-32,-27 C-27,-36 -35,-46 -29,-55 C-25,-64 -30,-71 -24,-80Z'),
  inner: P('M-22,-79 L-15,-75 L-7,-81 L3,-74 L13,-81 L21,-76 L27,-78 C12,-86 -10,-86 -22,-79Z'),
  bones: P('M-20,-33 L4,-28 M-15,-37 l-2,9 M-9,-36 l-2,10 M-3,-35 l-2,9 M4,-28 l7,-4 l-1,9Z'),
  folds: P('M-24,-72 L-17,-60 L-23,-50 M26,-72 L20,-62 M-29,-40 L-18,-38 L-12,-26 M30,-38 L20,-36 L15,-24 M-2,-73 L1,-68 M6,-22 L9,-31'),
  glint: P('M16,-70 C24,-62 22,-52 26,-44 M22,-34 l-3,5 M-19,-68 l5,6'),
};

function handle(c, x, sway, droop, col) {
  const tipx = x + sway, top = -112 + droop;
  const loop = new Path2D(`M${x - 10},-77 C${x - 12},${-96 + droop * 0.4} ${tipx - 9},${top} ${tipx + 1},${top} C${tipx + 12},${top + 1} ${x + 11},${-95 + droop * 0.4} ${x + 9},-77 L${x + 3},-77 C${x + 4},${-94 + droop * 0.4} ${tipx + 5},${top + 10} ${tipx},${top + 10} C${tipx - 4},${top + 10} ${x - 4},${-93 + droop * 0.4} ${x - 3},-77Z`);
  cel(c, loop, col, 2, -2.5);
}

function bagArm(c, x, y, tg, col, open) {
  const e = limb(c, x, y, tg, 13, [7.5, 3.6, 4.6], col, col, tg[0] < x ? -1 : 1);
  at(c, e.x, e.y, e.a, () => {
    // a knot with ragged plastic fingers
    const tips = open ? [[14, -13], [18, 0], [13, 13]] : [[14, -7], [17, 2], [9, 10]];
    for (const [u, v] of tips) cel(c, new Path2D(`M0,${v * 0.15 - 4} Q${u * 0.6},${v * 0.4 - 4} ${u},${v} Q${u * 0.4},${v * 0.6 + 4} 0,4Z`), col, 1, -1.5, 2);
    cel(c, ell(1, 0, 6), col, 1.5, -2, 2);
  });
  stroke(c, `M${x + 2},${y + 1} L${(x + e.jx) / 2},${(y + e.jy) / 2 - 1}`, '#ffffffaa', 1.6);
}

function bag(c, p, t) {
  const m = p.mood, float = m === 'out' ? 8 : Math.sin(t * 0.1) * 3.5 - 3;
  let { af, ab, lf, lb } = p, open = isHurt(m);
  const resting = ab[0] === 10 && ab[1] === -40;
  af = [Math.max(50, af[0] + 16), af[1] + 14];
  ab = resting ? [-45, -42] : ab[0] > 30 ? [ab[0] + 6, ab[1]] : [ab[0] - 24, ab[1]];
  if (open) { af = [45, m === 'out' ? -66 : -76]; ab = [-48, -72]; }
  const kick = lf[1] < -18;
  if (kick) { af = [40, -66]; ab = [-48, -60]; }
  const w = Math.sin(t * 0.14) * 4;

  c.save(); c.translate(0, float);
  c.translate(0, -48); c.rotate(p.lean * 1.1); c.translate(0, 48);
  // trailing twist; it whips forward to kick
  const sw = (lf[0] - lb[0] - 19) * 0.3;
  const twist = kick
    ? new Path2D(`M-16,-28 C-8,-2 16,-4 ${lf[0] + 8},${lf[1] - 10 - float} C28,-20 18,-18 14,-26Z`)
    : new Path2D(`M-17,-28 C-17,-12 ${-14 + w},-4 ${-28 - sw + w},${m === 'out' ? -10 : 2} C${-6 + w},0 6,-10 15,-27Z`);
  cel(c, twist, FILMD, 3, -2);
  if (kick) cel(c, ell(lf[0] + 8, lf[1] - 10 - float, 7), FILM, 2, -2, 2);
  bagArm(c, -23, -56, ab, shade(FILMD), open);
  const droop = m === 'out' ? 20 : m === 'ouch' ? 14 : m === 'fierce' ? 4 : 0;
  handle(c, -15, -8 + w - p.lean * 20, droop + (m === 'calm' ? 0 : 0), FILMD);
  // translucent body with junk showing through
  c.save(); c.globalAlpha = 0.8; cel(c, BG.body, FILM, 7, -4, 0); c.restore();
  fill(c, BG.inner, '#5d6391');
  c.save(); c.globalAlpha = 0.42; line(c, BG.bones, INK, 2.6); c.restore();
  line(c, BG.folds, '#7d8fb8', 1.8);
  line(c, BG.glint, '#ffffff', 3);
  line(c, BG.inner, INK, 2); line(c, BG.body, INK, 2.6);
  handle(c, 16, -4 + w - p.lean * 16, droop * 1.3, FILM);
  // face
  if (isHurt(m)) hurtEyes(c, m, -5, 17, -59, 5, '#3a2450', 3.2);
  else {
    const big = m === 'fierce';
    const sockets = big
      ? P('M-14,-68 L5,-59 C3,-49 -13,-49 -14,-68Z M29,-68 L11,-59 C13,-49 27,-50 29,-68Z')
      : P('M-12,-59 C-12,-70 2,-70 2,-59 C2,-50 -12,-50 -12,-59Z M11,-60 C11,-70 25,-69 24,-59 C23,-51 11,-51 11,-60Z');
    fill(c, sockets, '#3a2450'); line(c, sockets, INK, 2);
    const look = Math.sin(t * 0.05) * 1.2;
    for (const [x, r] of [[-4 + look, 3.4], [18 + look, 2.8]]) { fill(c, ell(x, -56, r + 2), '#7ff5e055'); fill(c, ell(x, -56, r), '#aefce9'); fill(c, ell(x + 1, -57, 1.2), '#fff'); }
  }
  if (m === 'fierce') {
    shape(c, 'M-12,-45 Q6,-40 26,-47 C24,-24 -6,-23 -12,-45Z', '#3a2450', 2.2);
    shape(c, 'M-9,-43.6 l4,8 l4,-6.6 l5,7 l5,-6.6 l5,6 l4,-7.4 l4,4 l1.6,-6.6 Q6,-40 -9,-43.6Z', '#f4fbff', 1.4);
  } else if (m === 'calm') shape(c, 'M-9,-44 L-3,-40 L2,-44 L7,-39 L13,-44 L18,-40 L23,-46 C22,-28 -4,-28 -9,-44Z', '#3a2450', 2.2);
  else shape(c, 'M-4,-35 C-4,-48 17,-48 17,-37 C13,-41 9,-33 5,-38 C2,-33 -1,-36 -4,-35Z', '#3a2450', 2.2);
  bagArm(c, 25, open ? -54 : -32, af, FILMD, open);
  c.restore();
}

// ---------------------------------------------------------------- can: expired tin
const TIN = ['#bcc9c6', '#788a93'], LABEL = ['#d8a23f', '#a86b30'], MOULD = ['#8fae4a', '#5c7536'];
const GLOVE = ['#8d6a55', '#5e4340'], BOOT = ['#6b4f6e', '#44324c'];

const CN = {
  body: P('M-27,-76 C-12,-68 12,-68 27,-76 L27,-58 L22,-52 L27,-46 L27,-24 C14,-15 -14,-15 -27,-24 L-27,-37 L-22,-42 L-27,-48Z'),
  label: P('M-28,-44 C-12,-37 12,-37 28,-44 L28,-27 C12,-19 -12,-19 -28,-27Z'),
  lid: P('M-27,-79 L-32,-86 L-27,-88 L-32,-96 L-23,-96 L-24,-105 L-16,-101 L-12,-109 L-7,-102 L1,-108 L1,-100 L10,-101 L6,-93 L12,-89 L3,-85 L4,-79 C-6,-78 -18,-77 -27,-79Z'),
};

function can(c, p, t) {
  const m = p.mood;
  let { af, ab, lf, lb } = p, open = isHurt(m);
  const resting = ab[0] === 10 && ab[1] === -40;
  af = [Math.max(42, af[0] + 16), af[1] + 12];
  ab = resting ? [-40, -28] : ab[0] > 30 ? [ab[0] + 8, ab[1]] : [ab[0] - 18, ab[1] + 4];
  if (open) { af = [44, -56]; ab = [-44, -52]; }
  if (af[1] < -70) af = [45, af[1] + 8];
  if (ab[1] < -70) ab = [-46, ab[1] + 8];
  const kick = lf[1] < -18;

  const leg = (x, tg, col, boot, front) => {
    const k = kick && front;
    const e = limb(c, x, -23, [x + tg[0] * (k ? 1.05 : 0.8), tg[1] - 7], k ? 17 : 9, [7, 6, 5.6], col, col, -1);
    at(c, e.x, e.y, k ? -1.05 : 0, () => {
      cel(c, P('M-8,-5 C-10,3 -9,7 -5,7 L12,7 C18,6 16,-1 9,-2 C6,-3 5,-5 5,-7 L-6,-7Z'), boot, 2, -2);
      stroke(c, 'M-7,4 L13,4', '#e8dcc0', 1.8);
    });
  };
  leg(-11, lb, shade(MOULD), shade(BOOT), false);
  leg(11, lf, MOULD, BOOT, true);
  c.save(); c.translate(0, -22 + p.bob); c.rotate(p.lean); c.translate(0, 22);
  const arm = (x, y, tg, col, glove, front) => {
    const e = limb(c, x, y, tg, 14.5, [6.2, 5, 4.8], col, col, tg[0] < x ? -1 : 1);
    at(c, e.x, e.y, e.a, () => { segment(c, -6, 0, 6, -3, 0, 6, shade(TIN)); hand(c, glove, open ? 6.5 : 8.5, open); });
  };
  arm(-24, -46, ab, shade(MOULD), shade(GLOVE), false);
  // jagged lid, bent back
  cel(c, CN.lid, TIN, 3, -2);
  line(c, P('M-21,-85 C-24,-97 -9,-103 -1,-96 M-15,-86 C-17,-93 -10,-96 -6,-92'), '#788a93', 1.8);
  // open mouth of the tin and what grew in it
  cel(c, ell(0, -76, 27, 8), shade(TIN), 0, 0, 2.3);
  fill(c, ell(1, -75.5, 22, 5.5), '#2e2338');
  cel(c, P('M-17,-75 C-18,-83 -9,-85 -5,-81 C-3,-90 10,-90 11,-82 C17,-85 22,-79 19,-74 C8,-71 -8,-71 -17,-75Z'), MOULD, 2, -2, 2);
  for (const [x, y, r] of [[-8, -79, 2], [6, -83, 2.4], [13, -77, 1.6]]) fill(c, ell(x, y, r), '#d5e47c');
  cel(c, CN.body, TIN, 8, -4, 2.6);
  c.save(); c.clip(CN.body);
  cel(c, CN.label, LABEL, 7, -2, 2);
  stroke(c, 'M-28,-39 C-12,-32 12,-32 28,-39 M-28,-31 C-12,-23 12,-23 28,-31', '#fbe6b0', 2.4);
  // blank price tag stamped out
  c.restore();
  shape(c, 'M-4,-33 L18,-34 L19,-24 L-3,-23Z', '#f2ead2', 1.8);
  stroke(c, 'M0,-32 L15,-25 M0,-25 L15,-32', '#c4453f', 2.6);
  line(c, CN.body, INK, 2.6);
  stroke(c, 'M-26,-70 C-12,-62 12,-62 26,-70', '#788a93', 1.8);
  stroke(c, 'M20,-66 L20,-50', '#eef6f3', 3);
  stroke(c, 'M-22,-42 l6,3 l-4,5 M27,-58 l-8,3', INK, 1.8);
  shape(c, 'M-27,-31 l7,-2 l2,5 l5,3 l-2,5 l-12,-3Z', '#9a5a38', 0);
  drip(c, -15, -71, t);
  // face
  if (isHurt(m)) hurtEyes(c, m, -4, 16, -57, 4.5);
  else {
    for (const [x, r] of [[-4, 6.6], [16, 5.6]]) {
      const w = ell(x, -56, r, r); fill(c, w, '#fff7c9');
      fill(c, ell(x + 1.8, -54.5, 2.4, 2.8), INK); fill(c, ell(x + 2.6, -56, 0.9), '#fff'); line(c, w, INK, 2);
    }
    const f = m === 'fierce';
    shape(c, f ? 'M-13,-65 L5,-58 L5,-54 L-13,-58Z M25,-65 L8,-58 L8,-54 L25,-58Z' : 'M-13,-64 L5,-61 L5,-55.5 L-13,-55.5Z M8,-61 L24,-63 L24,-56 L8,-55.5Z', TIN[1], 0);
    stroke(c, f ? 'M-13,-62 L5,-54 M8,-54 L25,-62' : 'M-13,-57 L5,-55.5 M8,-55.5 L24,-57', INK, 3.6);
  }
  if (m === 'fierce') {
    shape(c, 'M-6,-43 C-2,-54 16,-54 22,-44 C12,-40 2,-40 -6,-43Z', '#4a2338', 2.2);
    shape(c, 'M-2,-47.5 l4,4 l3,-5.4Z M11,-49.6 l3,5.6 l4,-4Z', '#f2ead2', 1.2);
  } else if (m === 'calm') stroke(c, 'M-4,-45 Q7,-53 20,-45 M-4,-45 l-2,2 M20,-45 l2,2', INK, 2.6);
  else shape(c, 'M-1,-43 C0,-52 14,-52 15,-44 C11,-47 8,-42 5,-45 C3,-42 1,-45 -1,-43Z', '#4a2338', 2);
  arm(24, open ? -46 : -35, af, MOULD, GLOVE, true);
  c.restore();
}
function drip(c, x, y, t) {
  const p = P(`M${x - 6},${y} q6,3 11,1 l-1,8 q0,4 -3,4 q-3,0 -3,-4 l0,-4 q-1,-2 -4,-5Z`);
  cel(c, p, MOULD, 1.5, -1.5, 1.6);
  const k = (t % 60) / 60;
  fill(c, ell(x + 1, y + 14 + k * k * 8, 2 * (1 - k * 0.5), 2.8 * (1 - k * 0.5)), MOULD[0]);
}

// ---------------------------------------------------------------- ratboss: gang leader
const BFUR = ['#8a6250', '#5a3b3f'], SNOUT = ['#e3c3a8', '#b99283'], PINK = ['#f2a3a3', '#c66f7d'];
const COAT = ['#b23a86', '#732763'], TRIM = ['#ffd45c', '#d0922f'], VEST = ['#3f8f7e', '#295e62'], PANTS = ['#4c4668', '#302b48'];
const GOLD = ['#ffd45c', '#c98a28'], HAT = ['#4a3a5e', '#2e2340'];

const RB = {
  belly: P('M-20,-72 C-8,-80 14,-79 24,-70 C40,-54 42,-30 26,-21 C10,-12 -14,-14 -24,-24 C-34,-40 -32,-62 -20,-72Z'),
  coatL: P('M-22,-77 L-4,-75 C-12,-60 -14,-40 -8,-19 L-14,-14 L-42,-12 C-36,-34 -38,-62 -22,-77Z'),
  coatR: P('M22,-76 L10,-75 C26,-60 32,-40 24,-18 L30,-14 L43,-18 C42,-40 38,-64 22,-76Z'),
  lapelL: P('M-18,-80 C-26,-70 -20,-60 -14,-59 L-12,-50 L-9,-60 C-9,-68 -6,-74 -2,-77Z'),
  lapelR: P('M22,-80 C32,-72 30,-62 23,-58 L27,-48 L18,-57 C17,-66 14,-72 9,-76Z'),
  head: P('M-20,-4 C-22,-22 -6,-27 5,-25 C17,-23 23,-14 27,-8 C36,-4 41,0 41,4 C40,9 34,11 29,13 C24,24 10,27 -2,24 L-10,27 L-10,21 L-19,21 L-15,15 C-21,10 -21,4 -20,-4Z'),
  muzzle: P('M6,4 C13,-4 30,-4 41,4 C40,9 34,11 29,13 C24,23 12,25 4,21 C0,15 1,9 6,4Z'),
  ear: P('M-9,-13 C-24,-7 -36,-19 -32,-29 C-28,-39 -12,-35 -6,-22Z'),
  earIn: P('M-12,-16 C-20,-13 -29,-20 -27,-27 C-24,-32 -15,-29 -11,-21Z'),
  hat: P('M-13,-19 C-16,-32 -6,-38 4,-36 C13,-35 16,-28 15,-21Z'),
  brim: P('M-20,-17 C-6,-25 12,-26 24,-19 C24,-15 20,-15 16,-17 C5,-21 -7,-20 -18,-13 C-22,-13 -23,-15 -20,-17Z'),
};

function cap(c, x, y, r) {
  const p = new Path2D();
  for (let i = 0; i <= 24; i++) { const a = i * Math.PI / 12, q = i % 2 ? r * 0.82 : r; p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
  cel(c, p, GOLD, 1.5, -1.5, 1.8);
  fill(c, ell(x, y, r * 0.55), '#d8483f'); line(c, ell(x, y, r * 0.55), INK, 1.2);
  fill(c, ell(x + r * 0.18, y - r * 0.2, r * 0.14), '#fff');
}

function ratboss(c, p, t) {
  c.scale(0.92, 0.92);
  const m = p.mood;
  let { af, ab, lf, lb } = p, open = isHurt(m);
  const resting = ab[0] === 10 && ab[1] === -40;
  af = [Math.max(53, af[0] + 20), af[1] + 12];
  ab = resting ? [-50, -30] : ab[0] > 30 ? [ab[0] + 16, ab[1] - 6] : [ab[0] - 28, ab[1]];
  if (open) { af = [53, -66]; ab = [-54, -62]; }
  const kick = lf[1] < -18;
  if (kick) af = [50, -72];
  if (af[1] < -76) af = [50, af[1]];
  if (ab[1] < -76) ab = [-54, ab[1]];

  const w = Math.sin(t * 0.09) * 5;
  const tl = new Path2D(`M-24,-22 C-36,-4 -56,-4 -56,-24 C-56,-38 ${-46 + w},-42 ${-43 + w},-52`);
  line(c, tl, INK, 11); line(c, tl, PINK[1], 6.6); c.save(); c.translate(0.6, -1); line(c, tl, PINK[0], 3.4); c.restore();
  const leg = (x, tg, col, foot, front) => {
    const k = kick && front;
    const e = limb(c, x, -26, [x + tg[0] * (k ? 1.05 : 0.9), tg[1] - 6], k ? 18 : 11, [10, 8, 6.5], col, col, -1);
    at(c, e.x, e.y, k ? -1.05 : 0, () => {
      cel(c, P('M-8,-6 C-11,2 -10,6 -4,6 L15,6 Q21,4 16,1 Q19,-3 12,-3 C8,-4 5,-6 4,-9 L-6,-9Z'), foot, 2, -2);
      stroke(c, 'M10,6 l1,-4 M4,6 l1,-3', INK, 1.3);
    });
  };
  leg(-13, lb, shade(PANTS), shade(PINK), false);
  if (!kick) leg(13, lf, PANTS, PINK, true);
  c.save(); c.translate(0, -26 + p.bob); c.rotate(p.lean * 0.8); c.translate(0, 26);
  const arm = (x, y, tg, col, fur, front) => {
    const e = limb(c, x, y, tg, 18, [11, 9, 7.5], col, col, tg[0] < x ? -1 : 1);
    at(c, e.x, e.y, e.a, () => {
      segment(c, -7, 0, 8.6, -3, 0, 8.6, front ? TRIM : shade(TRIM));
      at(c, 2, 0, 0, () => hand(c, fur, open ? 7.5 : 9.5, open));
      if (!open) for (const y2 of [-5, 1.5]) { cel(c, box(7, y2 - 1, 5, 5, 1.5), GOLD, 1, -1, 1.3); }
    });
  };
  arm(-26, -64, ab, shade(COAT), shade(PINK), false);
  // vest stretched over the belly
  cel(c, RB.belly, VEST, 5, -4, 2.4);
  c.save(); c.clip(RB.belly);
  shape(c, 'M-34,-33 C-10,-22 20,-22 44,-36 L44,0 L-34,0Z', PANTS[0], 2);
  shape(c, 'M-6,-30 C6,-26 18,-27 28,-32 L22,-22 C10,-18 2,-20 -6,-30Z', SNOUT[0], 1.8);
  stroke(c, 'M-34,-35 C-10,-24 20,-24 44,-38', INK, 8); stroke(c, 'M-34,-35 C-10,-24 20,-24 44,-38', '#8a5a34', 4.4);
  c.restore(); line(c, RB.belly, INK, 2.4);
  for (const [x, y] of [[15, -46], [16, -37]]) fill(c, ell(x, y, 2.4), GOLD[0]), line(c, ell(x, y, 2.4), INK, 1.2);
  cel(c, box(9, -31, 13, 10, 2), GOLD, 1.5, -1.5, 1.8);
  // open coat with loud spots and gold piping
  for (const [path, dx] of [[RB.coatL, 4], [RB.coatR, 3]]) {
    cel(c, path, COAT, dx, -3, 0);
    c.save(); c.clip(path);
    for (const [x, y] of [[-30, -62], [-19, -48], [-32, -38], [-23, -26], [-16, -68], [33, -54], [36, -32], [30, -68]]) { fill(c, ell(x, y, 3.4, 2.8), TRIM[0]); fill(c, ell(x + 0.6, y, 1.4), INK); }
    c.restore(); line(c, path, INK, 2.5);
  }
  stroke(c, 'M-4,-73 C-11,-60 -13,-40 -8,-21 M11,-73 C26,-60 30,-40 24,-20', TRIM[0], 2.4);
  // chain and bottle-cap medallion
  stroke(c, 'M-6,-70 Q-2,-52 6,-50 Q16,-52 20,-68', INK, 5); c.setLineDash([3, 2.5]); stroke(c, 'M-6,-70 Q-2,-52 6,-50 Q16,-52 20,-68', GOLD[0], 2.8); c.setLineDash([]);
  cap(c, 6, -48, 10);
  for (const path of [RB.lapelL, RB.lapelR]) cel(c, path, TRIM, 2, -2, 2.2);
  // head
  c.save(); c.translate(5, -82 + (m === 'ouch' ? -2 : 0));
  cel(c, RB.ear, BFUR, 2.5, -2.5); fill(c, RB.earIn, PINK[0]);
  line(c, ell(-28, -14, 4), INK, 4); line(c, ell(-28, -14, 4), GOLD[0], 2);
  cel(c, RB.head, BFUR, 3.5, -3.5, 2.4);
  cel(c, RB.muzzle, SNOUT, 2, -2.5, 1.8);
  cel(c, ell(40, 3, 5, 4.4), PINK, 1.5, -1.5, 2);
  stroke(c, 'M24,8 L43,13 M23,11 L36,21 M26,6 L45,6', INK, 1.2);
  stroke(c, 'M-15,6 l7,3 M-13,11 l6,0', '#3d2630', 1.3);
  if (isHurt(m)) hurtEyes(c, m, 0, 17, -7, 4.2);
  else {
    for (const [x, k] of [[0, 1], [17, 0.82]]) {
      const e = ell(x, -6, 6 * k, 5.6); fill(c, e, '#ffe27a');
      fill(c, ell(x + 2, -5, 2.2 * k, 3), INK); fill(c, ell(x + 3, -6.5, 1), '#fff'); line(c, e, INK, 2);
    }
    const f = m === 'fierce';
    shape(c, f ? 'M-8,-13 L8,-13 L8,-4 L-8,-10Z M11,-13 L24,-13 L24,-10 L11,-4Z' : 'M-8,-13 L8,-13 L8,-6 L-8,-6Z M11,-13 L24,-13 L24,-7 L11,-6Z', BFUR[0], 0);
    stroke(c, f ? 'M-9,-11 L8,-3 M11,-3 L24,-11' : 'M-8,-6 L8,-6 M11,-6 L23,-8', INK, 3.4);
  }
  if (m === 'calm') {
    stroke(c, 'M10,15 Q21,21 30,11', INK, 2.2);
    shape(c, 'M16,17.6 L22,17 L21,23 L17,23Z', GOLD[0], 1.4);
    stroke(c, 'M23,16 L40,21', INK, 3.6); stroke(c, 'M23,16 L40,21', '#e8c48a', 1.4);
  } else if (m === 'fierce') {
    shape(c, 'M8,12 Q20,15 32,11 C30,27 11,29 8,12Z', '#8f2438', 2.2);
    shape(c, 'M13,13.4 L19,14 L18,20 L14,19.6Z', '#fff6d8', 1.4);
    shape(c, 'M20,14 L27,13 L26,19 L21,19.6Z', GOLD[0], 1.4);
  } else shape(c, 'M11,20 C13,13 27,12 27,17 Q19,15 11,20Z', '#8f2438', 2);
  cel(c, RB.hat, HAT, 3, -3);
  shape(c, 'M-13,-23 C-4,-28 6,-28 15,-25 L15,-21 C5,-24 -4,-23 -13,-19Z', '#d8483f', 1.6);
  cel(c, RB.brim, HAT, 2, -2);
  shape(c, 'M-10,-25 C-20,-30 -26,-38 -24,-44 C-15,-40 -9,-34 -6,-27Z', '#5fd0b0', 1.8);
  stroke(c, 'M-22,-40 Q-15,-33 -9,-27', INK, 1.2);
  c.restore();
  arm(29, open || kick ? -62 : -53, af, COAT, PINK, true);
  c.restore();
  if (kick) leg(13, lf, PANTS, PINK, true);
}

// ---------------------------------------------------------------- wok: burnt-iron boss
const IRON = ['#4b4356', '#2a2336'], IRONL = ['#6e6579', '#453d54'], BRASS = ['#d69a4a', '#94602f'], WOOD = ['#a8673e', '#6f4030'];
const CRACKS = P('M-38,-62 L-29,-59 L-27,-51 L-19,-49 M-29,-59 L-26,-68 M24,-87 L20,-79 L27,-74 L24,-67 M36,-44 L28,-42 L26,-34 L18,-31 M28,-42 L33,-36 M-24,-27 L-17,-33 L-19,-39 M-3,-20 L0,-27 L-4,-31');

// A tongue of flame from a base point to a swaying tip.
function flame(c, x, y, w, h, sway, color, lw) {
  const p = new Path2D(`M${x - w},${y} C${x - w * 1.3},${y - h * 0.45} ${x - w * 0.1 + sway * 0.3},${y - h * 0.55} ${x + sway},${y - h} C${x + sway * 0.3 + w * 0.2},${y - h * 0.6} ${x + w * 1.4},${y - h * 0.4} ${x + w},${y}Z`);
  if (lw) line(c, p, INK, lw);
  fill(c, p, color);
}

function hair(c, m, t) {
  const big = m === 'fierce' ? 1.2 : m === 'out' ? 0.4 : m === 'ouch' ? 0.75 : 1;
  const tongues = [[-26, -82, 9, 24, -18], [-12, -89, 11, 34, -14], [4, -91, 12, 39, -9], [20, -87, 10, 28, -4]];
  if (m === 'out') { // only smoke is left
    for (let i = 0; i < 4; i++) { const k = ((t + i * 17) % 66) / 66; c.save(); c.globalAlpha = 0.6 * (1 - k); fill(c, ell(-8 + i * 8, -96 - k * 20, 6 + k * 6), '#d8d0e0'); c.restore(); }
  }
  for (const [lw, k, color] of [[5, 1, '#e8432c'], [0, 0.72, '#ff9a22'], [0, 0.42, '#ffe45c']]) {
    tongues.forEach(([x, y, w, h, s], i) => flame(c, x, y + 4, w * k, h * k * big * (1 + Math.sin(t * 0.3 + i * 2.1) * 0.13), (s + Math.sin(t * 0.21 + i) * 4) * k, color, lw));
  }
}

function utensil(c, kind, col) {
  segment(c, -4, 0, 3.6, 16, 0, 3.6, col);
  if (kind === 'ladle') {
    cel(c, ell(28, 0, 15, 15), col, 3, -3, 2.6);
    cel(c, ell(29, 0, 10, 10), shade(IRON), 0, 0, 2);
    fill(c, ell(30, 2, 6.5, 6), '#ff8a1f'); fill(c, ell(31, 1, 3, 2.6), '#ffe45c'); // hot oil
    stroke(c, 'M22,-10 Q28,-14 35,-11', '#ffffff77', 2.2);
  } else {
    cel(c, P('M13,-6 L22,-15 L42,-17 Q46,0 42,17 L22,15 L13,6Z'), col, 3, -3, 2.6);
    for (const y of [-7, 0, 7]) { const s = P(`M25,${y} L37,${y}`); line(c, s, INK, 3.6); }
    stroke(c, 'M41,-13 Q43,0 41,13', '#ffffff66', 2);
  }
}

function wok(c, p, t) {
  c.scale(0.87, 0.87); // flames reach about 115 units
  const m = p.mood;
  let { af, ab, lf, lb } = p, open = isHurt(m);
  const resting = ab[0] === 10 && ab[1] === -40;
  af = [resting ? Math.max(af[0] + 27, 52) : af[0] + 22, af[1] + (resting ? 12 : 2)];
  ab = resting ? [-50, -30] : ab[0] > 30 ? [ab[0] + 14, ab[1] - 4] : [ab[0] - 32, ab[1]];
  if (open) { af = [56, -70]; ab = [-58, -68]; }
  if (p.lf[1] < -18) af = [52, -76];
  if (af[1] < -70) af = [52, af[1] + 2];
  if (ab[1] < -70) ab = [-60, ab[1] + 4];
  const kick = lf[1] < -18, glow = 0.75 + Math.sin(t * 0.15) * 0.25;

  const leg = (x, tg, col, front) => {
    const k = kick && front;
    const e = limb(c, x, -24, [x + tg[0] * (k ? 1.1 : 0.9), tg[1] - 7], k ? 18 : 11, [8.5, 7, 6.5], col, col, -1);
    fill(c, ell(e.jx, e.jy, 3), '#ff8a1f');
    at(c, e.x, e.y, k ? -1.1 : 0, () => { // trivet feet
      cel(c, P('M-10,-7 L10,-7 C14,-5 20,-1 21,7 L11,7 L8,2 L-4,2 L-7,7 L-15,7 C-15,0 -13,-5 -10,-7Z'), col, 2, -2.5, 2.4);
    });
  };
  leg(-17, lb, shade(IRON), false);
  if (!kick) leg(17, lf, IRON, true);
  c.save(); c.translate(0, -24 + p.bob); c.rotate(p.lean * 0.7); c.translate(0, 24);
  const arm = (x, y, tg, col, tool, front) => {
    const bend = tg[0] < x ? -1 : 1;
    const e = limb(c, x, y, tg, 18, [7.5, 6, 6.5], col, col, bend);
    cel(c, ell(e.jx, e.jy, 6), front ? BRASS : shade(BRASS), 1.5, -1.5, 2);
    const idle = !open && (p.cell < 3 || (!front && resting));
    at(c, e.x, e.y, idle ? (front ? -1.15 : -1.95) : e.a, () => {
      utensil(c, tool, front ? IRONL : shade(IRONL));
      cel(c, box(-8, -8.5, 15, 17, 6), col, 1.5, -2, 2.4);
      stroke(c, 'M-2,-8 L-2,8', BRASS[front ? 0 : 1], 3);
    });
  };
  arm(-34, -55, ab, shade(IRON), 'ladle', false);
  hair(c, m, t);
  // handle and loop ear
  at(c, -36, -70, 0.45, () => { segment(c, 0, 0, 5, -10, 0, 5, IRONL); segment(c, -12, 0, 5.5, -28, 0, 6.8, WOOD); });
  line(c, ell(40, -68, 6, 10, 0.35), INK, 9); line(c, ell(40, -68, 6, 10, 0.35), IRONL[0], 4.4);
  // the pan
  cel(c, ell(0, -56, 43, 41), IRONL, 4, -4, 3);
  const inner = ell(1, -55, 36.5, 34.5);
  cel(c, inner, IRON, -5, 6, 2);
  c.save(); c.clip(ell(0, -56, 43, 41));
  for (const [color, w] of [[`rgba(255,110,30,${0.35 * glow})`, 7], ['#ff7a1c', 3], ['#ffe27a', 1.1]]) line(c, CRACKS, color, w);
  c.restore();
  stroke(c, 'M10,-91 C24,-88 33,-80 37,-69', '#ffffff55', 2.6);
  for (const [x, y] of [[-35, -77], [37, -36], [-36, -36]]) cel(c, ell(x, y, 3.2), BRASS, 1, -1, 1.6);
  // face
  c.save(); c.translate(5, 0);
  if (isHurt(m)) hurtEyes(c, m, -13, 13, -62, 6, '#ffd34d', 4);
  else {
    for (const x of [-12, 13]) fill(c, ell(x, -61, 12 * glow + 2, 9), '#ff7a1f40');
    const eyes = m === 'fierce' ? P('M-24,-72 L-3,-60 C-5,-50 -22,-52 -24,-72Z M25,-72 L5,-60 C7,-50 23,-52 25,-72Z') : P('M-22,-66 L-3,-61 C-4,-52 -20,-52 -22,-66Z M23,-66 L5,-61 C6,-52 21,-52 23,-66Z');
    fill(c, eyes, '#ffb822'); line(c, eyes, INK, 2.4);
    for (const x of [-10, 13]) { fill(c, ell(x, -58.5, 3.8), '#fff3a0'); fill(c, ell(x + 1, -58.5, 1.4, 3), '#7c1b1c'); }
  }
  cel(c, P(m === 'fierce' ? 'M-28,-76 L-23,-80 L1,-66 L25,-80 L30,-76 L5,-58 L-2,-58Z' : 'M-27,-69 L-24,-75 L1,-65 L25,-75 L29,-70 L4,-60 L-2,-60Z'), IRONL, 1, -2, 2.2);
  if (m === 'calm') {
    const grin = P('M-20,-46 L-12,-40 L-4,-45 L4,-39 L12,-45 L19,-40 L24,-47 C22,-28 -15,-27 -20,-46Z');
    fill(c, grin, '#ff8a1f'); c.save(); c.clip(grin); fill(c, ell(2, -30, 18, 8), '#ffe45c'); c.restore(); line(c, grin, INK, 2.8);
  } else {
    const jaw = m === 'fierce' ? P('M-22,-48 Q2,-40 26,-49 C28,-18 -22,-16 -22,-48Z') : P('M-12,-33 C-12,-52 17,-52 17,-35 C12,-40 8,-31 3,-37 C-1,-30 -6,-37 -12,-33Z');
    fill(c, jaw, '#ff7a1c'); c.save(); c.clip(jaw); fill(c, ell(2, -26, 17, 9), '#ffe45c'); c.restore();
    if (m === 'fierce') shape(c, 'M-19,-46.6 l5,10 l5,-7.6 Z M-1,-43.8 l4,8 l5,-8Z M15,-45.4 l4,8 l5,-11Z M-15,-28 l5,-8 l4,11Z M15,-25.5 l1,-11 l6,6Z', IRONL[0], 1.6);
    line(c, jaw, INK, 2.8);
  }
  c.restore();
  arm(36, open || kick ? -55 : -40, af, IRON, 'turner', true);
  c.restore();
  if (kick) leg(17, lf, IRONL, true);
  // drifting sparks
  for (let i = 0; i < 4; i++) { const k = ((t + i * 19) % 76) / 76; fill(c, ell(-34 + i * 21 + Math.sin(k * 7 + i) * 4, -86 - k * 30, 2.2 * (1 - k)), '#ffd34d'); }
}

// ---------------------------------------------------------------- trash: the heap king
const SACKB = ['#4f6a63', '#30424b'], SACKD = ['#5b4a6e', '#392d4c'], CARD = ['#c69258', '#8f613c'], PAPER = ['#f1ead8', '#bcb0ba'];
const PLAST = ['#cfe7ea', '#8fa9c2'], STICK = ['#e2bd7c', '#a87f4c'];

const TR = {
  body: P('M-44,-22 C-58,-34 -56,-52 -46,-58 C-54,-74 -42,-88 -28,-88 C-24,-102 -4,-104 6,-96 C18,-104 36,-98 36,-86 C50,-84 56,-68 48,-58 C58,-48 54,-30 42,-24 C36,-12 18,-14 8,-18 C-6,-10 -22,-12 -28,-18 C-34,-14 -44,-16 -44,-22Z'),
  folds: P('M-46,-58 C-36,-54 -30,-46 -30,-36 M-28,-88 C-22,-80 -20,-74 -21,-68 M36,-86 C32,-80 30,-76 30,-70 M48,-58 C42,-54 40,-46 41,-40 M-28,-18 C-26,-26 -20,-30 -12,-30 M42,-24 C36,-28 30,-28 26,-24'),
  cave: P('M-17,-72 C-4,-83 26,-83 38,-71 C45,-58 40,-48 36,-46 L-14,-46 C-21,-54 -22,-64 -17,-72Z'),
  brow: P('M-24,-76 L8,-73 L12,-69 L16,-73 L44,-78 L43,-66 L15,-59 L9,-59 L-22,-64Z'),
  jaw: P('M-22,-46 L-12,-40 L40,-40 L48,-48 C50,-26 36,-16 14,-16 C-8,-16 -22,-28 -22,-46Z'),
  maw: P('M-19,-48 L44,-50 L42,-36 C34,-28 -6,-28 -17,-36Z'),
};

function cup(c, x, y, a, k = 1) {
  at(c, x, y, a, () => {
    c.scale(k, k);
    cel(c, P('M-7,-9 L7,-9 L5,10 L-5,10Z'), PAPER, 2, -1, 2);
    shape(c, 'M-6.4,-2 L6.4,-2 L5.8,4 L-5.8,4Z', '#d8483f', 0);
    cel(c, box(-9, -12, 18, 5, 2), PAPER, 1, -1, 1.8);
  });
}
function skewer(c, x1, y1, x2, y2, food) {
  const p = new Path2D(`M${x1},${y1} L${x2},${y2}`);
  line(c, p, INK, 5.4); line(c, p, STICK[0], 2.4);
  if (food) for (const k of [0.62, 0.82]) cel(c, ell(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, 4.8, 4.8), k > 0.7 ? ['#e0743c', '#a2462c'] : ['#a9bf52', '#6d8538'], 1.5, -1.5, 1.8);
}
function card(c, x, y, a, w, h) {
  at(c, x, y, a, () => {
    cel(c, P(`M${-w},${-h} L${w},${-h * 1.1} L${w * 0.9},${h} L${w * 0.3},${h * 0.75} L${-w * 0.2},${h * 1.1} L${-w * 1.05},${h * 0.85}Z`), CARD, 2, -2, 2);
    shape(c, `M${-w * 0.25},${-h} L${w * 0.2},${-h * 1.04} L${w * 0.2},${h * 0.8} L${-w * 0.25},${h * 0.95}Z`, '#e8d9a8aa', 0);
    stroke(c, `M${-w * 0.8},${h * 0.35} h${w * 0.4} M${-w * 0.8},${h * 0.6} h${w * 0.25}`, CARD[1], 1.4);
  });
}

function trashFist(c, col, open, front) {
  const paper = front ? PAPER : shade(PAPER), brd = front ? CARD : shade(CARD);
  if (open) {
    for (const a of [-0.85, 0, 0.85]) segment(c, 4, a * 8, 7, 7 + Math.cos(a) * 19, Math.sin(a) * 22, 2.5, col);
    cel(c, ell(3, 0, 13), col, 2, -3);
    card(c, 2, 0, 0.3, 6, 5);
    return;
  }
  cel(c, P('M-12,-14 L-2,-21 L13,-20 L18,-15 L26,-13 L24,-5 L29,0 L25,6 L27,13 L17,15 L12,21 L-3,19 L-13,11Z'), col, 4, -4, 3);
  stroke(c, 'M17,-14 L12,-8 M24,-5 L14,-1 M25,7 L15,8', INK, 2.2);
  card(c, -1, -10, -0.5, 8, 6);
  cel(c, ell(3, 9, 7, 6), paper, 2, -2, 1.8);
  stroke(c, 'M0,7 l5,5', '#7894b4', 1.4);
  cel(c, box(9, -4, 8, 9, 2), brd, 1, -1, 1.6);
}
function trash(c, p, t) {
  c.scale(0.86, 0.86); // the crown brings it to about 115 units
  const m = p.mood;
  let { af, ab, lf, lb } = p, open = isHurt(m);
  const resting = ab[0] === 10 && ab[1] === -40;
  af = [resting ? Math.max(af[0] + 34, 61) : af[0] + 28, resting && af[1] > -50 ? af[1] + 28 : af[1]];
  ab = resting ? [-54, -18] : ab[0] > 30 ? [ab[0] + 24, ab[1] - 8] : [ab[0] - 40, ab[1]];
  if (p.cell === 5 && p.ab[0] === -28) { // slam: both fists up, then down
    if (p.lean > 0.04) { af = [70, -14]; ab = [-70, -14]; }
    else if (p.lean < -0.02) { af = [64, -102]; ab = [-66, -104]; }
  }
  if (open) { af = [66, -74]; ab = [-68, -70]; }
  if (p.lf[1] < -18) af = [70, -86];
  const kick = lf[1] < -18, breathe = Math.sin(t * 0.1);

  const leg = (x, tg, col, front) => {
    const k = kick && front;
    const e = limb(c, x, -24, [x + tg[0] * (k ? 1.1 : 0.9), tg[1] - 8], k ? 20 : 11, [14, 11, 11], col, col, -1);
    at(c, e.x, e.y, k ? -1.1 : 0, () => {
      cel(c, P('M-13,-8 L9,-10 C13,-3 22,-3 22,8 L-15,8 C-18,1 -17,-5 -13,-8Z'), front ? CARD : shade(CARD), 2.5, -2.5, 2.4);
      stroke(c, 'M-12,2 L18,2', INK, 1.6);
    });
  };
  leg(-21, lb, shade(SACKD), false);
  if (!kick) leg(20, lf, SACKD, true);
  c.save(); c.translate(0, -24 + p.bob); c.rotate(p.lean * 0.65); c.translate(0, 24);
  const arm = (x, y, tg, col, front) => {
    const bend = tg[1] < -90 ? (front ? -1 : 1) : tg[0] < x ? -1 : 1;
    const e = limb(c, x, y, tg, 22, [14, 11, 13], col, col, bend);
    at(c, (x + e.jx) / 2, (y + e.jy) / 2, 0, () => cel(c, ell(0, 0, 6, 9, 0.6), front ? PLAST : shade(PLAST), 2, -2, 1.8));
    if (front) stroke(c, `M${e.jx - 7},${e.jy - 7} L${e.jx + 7},${e.jy + 7}`, '#e8d9a8', 6);
    at(c, e.x, e.y, e.a, () => trashFist(c, col, open, front));
  };
  arm(-42, -66, ab, shade(SACKB), false);
  // spikes on the back
  skewer(c, -34, -80, -60, -101, true); skewer(c, -42, -66, -66, -72); skewer(c, 36, -82, 55, -103);
  // heap
  cel(c, TR.body, SACKB, 8, -6, 3);
  c.save(); c.clip(TR.body);
  fill(c, P('M-60,-50 C-36,-58 -20,-34 -24,-8 L-60,-8Z'), SACKD[1]);
  line(c, TR.folds, '#1f2c36', 2.6);
  stroke(c, 'M10,-95 C24,-97 33,-92 34,-85 M45,-76 C50,-71 50,-66 47,-62', '#9fc4b4', 2.6);
  c.restore(); line(c, TR.body, INK, 3);
  // junk fused into the hide
  card(c, -37, -73, -0.5, 13, 11);
  cel(c, P('M-46,-46 C-40,-54 -27,-52 -27,-43 C-22,-36 -30,-27 -37,-31 C-46,-28 -53,-39 -46,-46Z'), PLAST, 3, -3, 2);
  stroke(c, 'M-42,-47 q4,6 1,13 M-34,-45 l4,6', '#7894b4', 1.6);
  cup(c, -30, -22, -1.0, 1.05);
  card(c, 46, -47, 1.2, 9, 8);
  cup(c, -20, -86, -0.7, 0.9);
  cel(c, P('M24,-94 C32,-103 44,-95 41,-87 C49,-80 40,-72 33,-78 C26,-74 18,-86 24,-94Z'), PLAST, 3, -3, 2);
  stroke(c, 'M28,-92 q5,5 2,12 M36,-90 l2,7', '#7894b4', 1.6);
  cup(c, 50, -69, 0.9, 0.95);
  // crown of junk
  const bob = breathe * 0.8;
  c.save(); c.translate(7, -97 + bob);
  skewer(c, -14, 0, -23, -23, true); skewer(c, 15, 0, 25, -20); skewer(c, 8, -2, 12, -26, true); skewer(c, -5, -2, -8, -24);
  cup(c, 1, -13, m === 'out' ? 0.9 : 0.1, 1.05);
  shape(c, 'M-22,4 L-24,-12 L-13,-4 L-7,-13 L1,-4 L10,-13 L15,-4 L25,-11 L22,4 C8,-1 -8,-1 -22,4Z', '#ffd45c', 2.4);
  for (const [x, col] of [[-12, '#d8483f'], [1, '#5fd0b0'], [13, '#d8483f']]) { fill(c, ell(x, -0.5, 2.8), col); line(c, ell(x, -0.5, 2.8), INK, 1.4); }
  c.restore();
  // face hollow
  fill(c, TR.cave, '#1c1328'); line(c, TR.cave, INK, 2.4);
  if (isHurt(m)) hurtEyes(c, m, -1, 26, -57, 6, '#d8ff5a', 4);
  else {
    const f = m === 'fierce', col = f ? '#ff5a3a' : '#c8ff4a';
    for (const [x, r] of [[0, 8], [26, 7]]) {
      fill(c, ell(x, -57, r + 4 + breathe, r + 1), f ? '#ff5a3a40' : '#c8ff4a35');
      fill(c, ell(x, -57, r, r * 0.8), col);
      fill(c, ell(x + 2, -56.5, r * 0.45, r * 0.5), '#fffbd0'); fill(c, ell(x + 3, -56.5, 1.4, 3), INK);
    }
  }
  // cardboard brow
  c.save(); c.translate(0, -5);
  cel(c, TR.brow, CARD, 2, -4, 2.6);
  stroke(c, 'M-16,-70 l12,1 M22,-69 l14,-3', CARD[1], 1.6);
  shape(c, 'M2,-73 L10,-75 L15,-60 L8,-59Z', '#e8d9a8', 1.6);
  c.restore();
  // maw and lower jaw of packing board
  const drop = m === 'fierce' ? 5 : m === 'calm' ? breathe : 2;
  if (m !== 'calm') { fill(c, TR.maw, '#57203a'); line(c, TR.maw, INK, 2.4); }
  c.save(); c.translate(0, drop);
  cel(c, TR.jaw, CARD, 4, -4, 2.8);
  for (const [x, h, a] of [[-13, 11, -2], [-2, 8, 1], [13, 12, -1], [27, 8, 2], [39, 13, 1]]) shape(c, `M${x - 4},-39 L${x + a},${-40 - h} L${x + 4.5},-39Z`, PAPER[0], 1.8);
  stroke(c, 'M-10,-29 h14 M24,-24 h12 M4,-22 l6,0', CARD[1], 1.8);
  c.restore();
  if (m !== 'calm') for (const x of [-7, 8, 22, 34]) shape(c, `M${x - 4},-49 L${x},-39 L${x + 4},-49Z`, STICK[0], 1.6);
  else { // skewer clamped in the grin
    skewer(c, 30, -40, 58, -30, true);
  }
  arm(48, open || kick ? -62 : -54, af, SACKB, true);
  c.restore();
  if (kick) leg(20, lf, SACKD, true);
  // flies circling the heap
  if (m !== 'out') for (const k of [0, 3.1]) {
    const x = Math.cos(t * 0.07 + k) * 54, y = -96 + Math.sin(t * 0.13 + k) * 14;
    fill(c, ell(x - 2, y - 2.5, 3, 2, -0.6), '#ffffffaa'); fill(c, ell(x + 2, y - 2.5, 3, 2, 0.6), '#ffffffaa'); fill(c, ell(x, y, 2.4), INK);
  }
}

const DRAW = { skeeter, bag, can, ratboss, wok, trash };
export function drawNewPest(c, kind, pose, t) { DRAW[kind](c, pose, t); }
