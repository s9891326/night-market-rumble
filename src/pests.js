// Computer-only opponents. Feet at (0, 0), facing right, y up is negative.
// Same cel-shaded style as the players: dark plum outline, light from the upper front.
import { INK } from './draw.js';

// Fixed outlines are built once; anything that moves uses new Path2D directly.
const cache = new Map();
const P = d => cache.get(d) || cache.set(d, new Path2D(d)).get(d);
const ell = (x, y, a, b = a, r = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, r, 0, 7); return p; };
const box = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
const fill = (c, path, color) => { c.fillStyle = color; c.fill(path); };
const line = (c, path, color, w) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(path); };

// Fill with the shade colour, then lay the main colour over it shifted toward the light.
function cel(c, path, [main, dark], dx = 3, dy = -3, lw = 2.3) {
  c.save();
  fill(c, path, dark);
  c.clip(path); c.translate(dx, dy); fill(c, path, main);
  c.restore();
  if (lw) line(c, path, INK, lw);
}

// ---------------------------------------------------------------- limbs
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

// A round fist or an open hand, pointing along +x.
function hand(c, col, x, y, angle, r, open, claw) {
  c.save(); c.translate(x, y); c.rotate(angle);
  if (open) {
    for (const a of [-0.7, 0, 0.7]) segment(c, 1, a * 3, 2.6, 1 + Math.cos(a) * r * 1.4, Math.sin(a) * r * 1.5, claw ? 1 : 2.1, col);
    fill(c, ell(1.5, 0, r * 0.75), col[0]);
  } else {
    cel(c, box(-r * 0.6, -r * 0.85, r * 1.8, r * 1.7, r * 0.7), col, 1, -2);
    line(c, new Path2D(`M${r * 0.55},${-r * 0.3} h${r * 0.55} M${r * 0.55},${r * 0.24} h${r * 0.55}`), INK, 1.3);
    cel(c, bone(-r * 0.15, -r * 0.62, r * 0.36, r * 0.5, -r * 0.1, r * 0.3), col, 0.5, -1, 1.5);
  }
  c.restore();
}

const shade = p => [p[1], p[1]];

// ---------------------------------------------------------------- shared faces
function mouthOpen(c, path) { fill(c, path, '#8f2438'); line(c, path, INK, 2); }

const HURT = {
  out: [P('M-7,-4 L1,4 M1,-4 L-7,4'), P('M10,-4 L18,4 M18,-4 L10,4')],
  ouch: [P('M-7,-4 L0,0 L-7,4'), P('M18,-4 L11,0 L18,4')],
};
function hurtEyes(c, mood) { for (const p of HURT[mood]) line(c, p, INK, 2.8); }

// ---------------------------------------------------------------- roach
const SHELL = ['#9a5130', '#632d22'], CHITIN = ['#7a4436', '#4d2429'], TANF = ['#e9b56f', '#bd7c45'];
const LEATHER = ['#4d3a4c', '#2f2234'], RED = ['#e8503a', '#a52d2b'], KICKS = ['#ffd34d', '#cf932a'];

const R = {
  tail: P('M-8,-58 C-28,-52 -34,-30 -35,-8 L-24,-17 L-19,-7 C-10,-20 -4,-36 -2,-50Z'),
  tailSeam: P('M-12,-50 C-22,-42 -26,-28 -28,-16'),
  belly: P('M-11,-56 C-3,-60 9,-59 14,-54 C19,-42 17,-28 8,-21 C1,-17 -9,-19 -13,-26 C-17,-36 -16,-48 -11,-56Z'),
  ribs: P('M-7,-41 Q4,-37 15,-41 M-9,-33 Q3,-29 15,-33 M-8,-26 Q2,-23 11,-26'),
  left: P('M-14,-57 L-3,-58 L0,-44 L-5,-41 C-6,-34 -5,-28 -3,-22 L-17,-22 C-19,-34 -20,-47 -14,-57Z'),
  right: P('M16,-57 L10,-58 L9,-45 L13,-42 C12,-36 12,-29 10,-23 L18,-26 C20,-36 22,-48 16,-57Z'),
  collarL: P('M-15,-58 L-2,-60 L1,-46 L-7,-50Z'),
  collarR: P('M17,-58 L10,-60 L8,-47 L15,-51Z'),
  head: P('M-23,-2 C-26,-22 -10,-29 4,-28 C20,-27 29,-14 28,0 C27,15 17,23 3,23 C-11,23 -21,14 -23,-2Z'),
  face: P('M-13,-2 C-13,-13 -1,-12 5,-7 C11,-13 26,-13 26,1 C26,15 17,22 5,22 C-6,22 -13,11 -13,-2Z'),
  seam: P('M-19,-13 C-10,-24 8,-27 19,-21'),
  band: P('M-23,-10 C-8,-19 13,-20 27,-10 L27,-5 C13,-14 -9,-13 -23,-3Z'),
  knot: P('M-22,-9 L-37,-12 L-31,-6 L-36,1 L-22,-4Z'),
};

// Each antenna is a path plus the spot for its bead.
function antennae(c, mood, t) {
  const w = Math.sin(t * 0.13) * 3;
  const d = mood === 'fierce' ? [[`M-4,-24 C0,-46 ${18 + w},-48`, 36 + w, -35], [`M9,-24 C18,-40 ${32 + w},-37`, 42 + w, -21]]
    : mood === 'ouch' ? [['M-4,-24 L-15,-32 L-12,-40 L', -29 + w, -43], ['M9,-24 L20,-33 L15,-40 L', 31 + w, -45]]
    : mood === 'out' ? [['M-4,-24 C-10,-40 -30,-32', -34, -10], ['M9,-24 C22,-38 40,-24', 40, -4]]
    : [[`M-4,-24 C-10,-48 ${-26 + w},-48`, -35 + w, -37], [`M9,-24 C12,-48 ${28 + w},-50`, 36 + w, -38]];
  for (const [start, x, y] of d) {
    const p = new Path2D(`${start} ${x},${y}`);
    line(c, p, INK, 5.2); line(c, p, '#c07a48', 1.8);
    cel(c, ell(x, y, 3.6), TANF, 1, -1, 1.8);
  }
}

function roachHead(c, mood, t) {
  antennae(c, mood, t);
  fill(c, R.knot, RED[0]); line(c, R.knot, INK, 2);
  cel(c, R.head, SHELL, 3, -3);
  cel(c, R.face, TANF, 2, -2, 2);
  line(c, R.seam, '#d9905a', 2.6);
  cel(c, R.band, RED, 1, -1.5, 2);
  if (mood === 'ouch' || mood === 'out') hurtEyes(c, mood);
  else {
    for (const [x, k] of [[-3, 1], [15, 0.88]]) {
      const white = ell(x, 1, 6.2 * k, 7);
      fill(c, white, '#fff');
      c.save(); c.clip(white);
      fill(c, ell(x + 1.6, 2.4, 3.6 * k, 4.4), '#3d1c22');
      fill(c, ell(x + 2.8, 0.6, 1.5), '#fff');
      c.restore(); line(c, white, INK, 2);
    }
    // heavy lids: lazy and cheeky when calm, slanted when picking a fight
    const calm = mood === 'calm';
    fill(c, P(calm ? 'M-10,-6 H4 V-1.4 H-10Z M8,-7 H22 V-3 H8Z' : 'M-10,-7 L4,-7 L4,0.5 L-10,-4Z M8,-7 L22,-7 L22,-4 L8,0.5Z'), TANF[1]);
    line(c, P(calm ? 'M-10,-1.4 H3.6 M8.6,-3 H21' : 'M-10,-4.4 L4,0.6 M8,0.6 L21,-4.4'), INK, 3);
  }
  if (mood === 'calm') {
    line(c, P('M0,13 Q7,18 17,10'), INK, 2.2);
    fill(c, P('M6,15.4 l4.6,-1.2 l-.6,4.4Z'), '#fff'); line(c, P('M6,15.4 l4,3.4 l.6,-4.6'), INK, 1.2);
    line(c, P('M15,12 L30,16'), INK, 4); line(c, P('M15,12 L30,16'), '#f3d79a', 1.6);
  } else if (mood === 'fierce') {
    mouthOpen(c, P('M0,11 L18,9 C17,21 3,22 0,11Z'));
    fill(c, P('M2,11.4 L16,10 L15,13 L12,12 L9.6,15 L7.6,12.6 L3.4,13.4Z'), '#fff');
  } else mouthOpen(c, P('M2,16 C3,9 14,9 15,16 Q8,12.5 2,16Z'));
}

function roachBody(c) {
  cel(c, R.belly, TANF, 3, -2);
  line(c, R.ribs, '#b06d3c', 1.8);
  cel(c, R.left, LEATHER, 2.5, -2.5);
  cel(c, R.right, LEATHER, 2, -2.5);
  cel(c, R.collarL, LEATHER, 1.5, -2, 2);
  cel(c, R.collarR, LEATHER, 1.5, -2, 2);
  line(c, P('M-15,-51 C-17,-43 -17,-36 -16,-30'), '#8d718c', 2);
  for (const [x, y] of [[-11, -36], [-11, -30], [15, -37]]) fill(c, ell(x, y, 1.7), '#ffe9a8');
}

// ---------------------------------------------------------------- rat
const FUR = ['#9d8f9a', '#6c5d6f'], MUZZLE = ['#d8c8c4', '#ab959b'], PINK = ['#f2a3a3', '#c66f7d'];
const DENIM = ['#4f7590', '#33506b'], SHORTS = ['#8a6a42', '#5f452d'], WRAP = ['#e9ddc4', '#bda98a'];

const T = {
  torso: P('M-13,-56 C-4,-60 9,-59 15,-55 C19,-44 18,-31 13,-23 L-13,-23 C-18,-34 -18,-47 -13,-56Z'),
  chest: P('M-2,-56 C9,-54 13,-42 9,-30 C3,-26 -3,-30 -5,-40 C-6,-48 -5,-53 -2,-56Z'),
  left: P('M-14,-58 L-2,-58 L-4,-44 L-1,-36 L-5,-28 L-2,-24 L-9,-27 L-12,-21 L-15,-26 L-18,-23 C-19,-34 -20,-49 -14,-58Z'),
  right: P('M16,-57 L9,-58 L11,-46 L8,-39 L12,-34 L9,-26 L13,-28 L17,-23 C20,-34 22,-48 16,-57Z'),
  belt: P('M-15,-28 Q1,-23 16,-28'),
  shorts: P('M-14,-30 L15,-30 L17,-19 L12,-21 L9,-17 L4,-21 L-1,-20 L-6,-17 L-9,-21 L-16,-19Z'),
  patch: box(-14, -47, 8, 8, 1.5),
  earBack: P('M10,-18 C8,-34 20,-42 28,-35 C34,-28 28,-18 19,-13Z'),
  earIn: P('M14,-20 C13,-30 21,-35 25,-31 C28,-26 24,-21 19,-18Z'),
  // the near ear, with a bite taken out of it
  ear: P('M-8,-13 C-28,-12 -37,-26 -31,-37 L-22,-32 L-23,-43 C-12,-47 1,-37 1,-22Z'),
  earPink: P('M-9,-18 C-20,-17 -28,-24 -27,-32 L-18,-27 L-17,-37 C-9,-37 -3,-30 -3,-22Z'),
  head: P('M-21,-2 C-22,-20 -8,-27 4,-25 C17,-23 24,-13 29,-7 C35,-2 41,1 42,5 C42,9 37,11 31,13 C24,20 14,23 3,22 L-6,26 L-7,20 L-16,21 L-14,15 C-20,12 -21,6 -21,-2Z'),
  muzzle: P('M9,6 C15,-1 29,-1 42,5 C42,9 37,11 31,13 C24,20 14,23 6,22 C3,17 5,10 9,6Z'),
  tuft: P('M-10,-21 L-9,-33 L-3,-26 L2,-35 L5,-25 L13,-30 L10,-19Z'),
  whiskers: P('M28,9 L42,15 M26,12 L36,21 M31,7 L46,9'),
};

function tail(c, t) {
  const w = Math.sin(t * 0.11) * 4;
  const p = new Path2D(`M-9,-25 C-22,-4 -50,-2 -53,-22 C-56,-36 ${-49 + w},-46 ${-40 + w},-43`);
  line(c, p, INK, 10); line(c, p, PINK[1], 5.6);
  c.save(); c.translate(0.6, -1); line(c, p, PINK[0], 3.2); c.restore();
  c.setLineDash([1.2, 5]); c.lineCap = 'butt'; c.strokeStyle = '#8d4655'; c.lineWidth = 5; c.stroke(p); c.setLineDash([]);
}

function ratHead(c, mood) {
  cel(c, T.earBack, FUR, 2, -2); fill(c, T.earIn, PINK[1]);
  cel(c, T.ear, FUR, 2.5, -2.5); fill(c, T.earPink, PINK[0]);
  line(c, P('M-22,-31 l5,4'), INK, 1.6);
  cel(c, T.tuft, FUR, 1.5, -1.5, 2);
  cel(c, T.head, FUR, 3, -3);
  cel(c, T.muzzle, MUZZLE, 2, -2, 1.8);
  cel(c, ell(41, 4.5, 4.6, 4), PINK, 1.5, -1.5, 2);
  line(c, T.whiskers, INK, 1.2);
  line(c, P('M-15,3 l8,5 M-12,7 l3,-4 M-9,9 l3,-4'), '#53425a', 1.3); // old scar
  if (mood === 'ouch' || mood === 'out') {
    c.save(); c.translate(2, -3); hurtEyes(c, mood); c.restore();
    mouthOpen(c, P('M13,19 C14,12 26,11 27,15 Q20,15 13,19Z'));
    return;
  }
  for (const [x, k] of [[-1, 1], [16, 0.8]]) {
    const white = ell(x, -3, 6 * k, 6.4);
    fill(c, white, '#ffe27a');
    c.save(); c.clip(white);
    fill(c, ell(x + 2, -2, 2.6 * k, 3.6), INK);
    fill(c, ell(x + 3, -4, 1.2), '#fff');
    c.restore(); line(c, white, INK, 2);
  }
  const calm = mood === 'calm';
  fill(c, P(calm ? 'M-9,-12 L7,-12 L7,-5 L-9,-7Z M10,-12 L23,-12 L23,-7 L10,-5Z' : 'M-9,-12 L7,-12 L7,-2 L-9,-8Z M10,-12 L23,-12 L23,-8 L10,-2Z'), FUR[1]);
  line(c, P(calm ? 'M-9,-7 L6,-5 M11,-5 L22,-7' : 'M-9,-8.5 L7,-2 M10,-2 L22,-8.5'), INK, 3.2);
  if (calm) {
    line(c, P('M14,15 Q22,18 30,12'), INK, 2);
    const tooth = P('M21,16.4 L27.4,14.6 L27,21.5 L22.4,22Z'); fill(c, tooth, '#fff6d8'); line(c, tooth, INK, 1.4);
  } else {
    mouthOpen(c, P('M11,14 L32,12 C29,25 14,27 11,14Z'));
    const teeth = P('M20,13.4 L28,12.6 L27.6,19 L21,19.6Z'); fill(c, teeth, '#fff6d8'); line(c, teeth, INK, 1.4);
    line(c, P('M24,13 v6'), INK, 1);
  }
}

function ratBody(c) {
  cel(c, T.torso, FUR, 3, -2);
  fill(c, T.chest, MUZZLE[0]);
  cel(c, T.shorts, SHORTS, 2, -2, 2);
  cel(c, T.left, DENIM, 2.5, -2.5, 2);
  cel(c, T.right, DENIM, 2, -2.5, 2);
  cel(c, T.patch, RED, 1.5, -1.5, 1.4);
  line(c, P('M-12.5,-45 h5 M-12.5,-41.5 h5'), '#ffd9a0', 1);
  line(c, T.belt, INK, 6); line(c, T.belt, '#d9b56a', 2.8);
  const ends = P('M7,-26 l-2,9 M8,-26 l5,7');
  line(c, ends, INK, 3.6); line(c, ends, '#d9b56a', 1.5);
}

// ---------------------------------------------------------------- roach and rat rig
const SMALL = {
  roach: {
    upper: LEATHER, fore: CHITIN, hand: CHITIN, cuff: RED, arm: [5.4, 4.4], fist: 5.8, sh: 13,
    pants: CHITIN, leg: [5, 4], shoe: KICKS,
    head: roachHead, body: roachBody, headAt: [3, -78],
    back(c) { cel(c, R.tail, SHELL, 3, -2.5); line(c, R.tailSeam, '#d9905a', 2); },
  },
  rat: {
    upper: FUR, fore: FUR, hand: PINK, cuff: WRAP, arm: [6.4, 5.4], fist: 6.6, sh: 13, claw: true,
    pants: SHORTS, shin: FUR, leg: [6.6, 4.6], shoe: PINK,
    head: ratHead, body: ratBody, headAt: [3, -76],
    back: tail,
  },
};
for (const L of Object.values(SMALL)) {
  L.far = { ...L, upper: shade(L.upper), fore: shade(L.fore), hand: shade(L.hand), cuff: shade(L.cuff) };
}

const SNEAKER = P('M-7,-7 C-9,0 -8,5 -5,5 L11,5 C16,4 15,-2 8,-3 C5,-4 4,-6 4,-9 L-6,-9Z');
const PAW = P('M-6,-5 C-9,1 -7,5 -2,5 L13,5 Q17,4 14,1 Q16,-2 11,-2 C7,-3 4,-5 3,-8 L-5,-8Z');

function smallLeg(c, kind, L, x, target) {
  const [a, b] = L.leg;
  const [jx, jy, fx, fy] = joint(x, -28, target[0], target[1] - 5, target[1] < -18 ? 15 : 12.5, -1);
  twoBones(c, x, -28, a, jx, jy, b, fx, fy, b * 0.82, L.pants, L.shin || L.pants);
  // bristles on the roach's shins
  if (kind === 'roach') line(c, new Path2D(`M${(jx + fx) / 2 - 3},${(jy + fy) / 2 - 2} l-5,-2 M${(jx + fx * 2) / 3 - 3},${(jy + fy * 2) / 3} l-5,-1`), INK, 1.8);
  c.save(); c.translate(fx, fy);
  if (target[1] < -18) c.rotate(-1.05);
  if (kind === 'roach') {
    cel(c, SNEAKER, L.shoe, 1.5, -2);
    line(c, P('M-6,2 L12,2'), '#fff3df', 2.4);
  } else {
    cel(c, PAW, L.shoe, 1.5, -2);
    line(c, P('M8,5 l1,-4 M3,5 l1,-3'), INK, 1.3);
    segment(c, -2, -7, 4.4, 1, -6, 4.4, WRAP);
  }
  c.restore();
}

function smallArm(c, L, x, y, target, open, bend = 1) {
  const [a, b] = L.arm;
  const [jx, jy, hx, hy] = joint(x, y, target[0], target[1], 14.5, bend);
  const reach = Math.max(0, Math.min(1, (Math.hypot(hx - x, hy - y) - 27) / 12));
  const ang = Math.atan2(hy - jy, hx - jx);
  twoBones(c, x, y, a, jx, jy, b * 0.86, hx, hy, b * 0.76, L.upper, L.fore);
  const u = Math.cos(ang), v = Math.sin(ang);
  segment(c, hx - u * 6.5, hy - v * 6.5, b * 0.9, hx - u * 3, hy - v * 3, b * 0.9, L.cuff);
  if (reach > 0.8) line(c, new Path2D(`M${hx - 8},${hy - L.fist - 5} h-13 M${hx - 12},${hy + L.fist + 5} h-13`), '#ffffffaa', 2.2);
  hand(c, L.hand, hx, hy, ang, L.fist * (1 + reach * 0.25), open, L.claw);
}

function drawSmall(c, kind, pose, t) {
  const L = SMALL[kind], sh = L.sh, m = pose.mood;
  let { af, ab } = pose, open = false;
  if (m === 'ouch' && (af[0] < 0 || af[1] < -55)) { af = [sh + 24, -36]; ab = [-sh - 20, -54]; open = true; }
  else if (m === 'out') { af = [sh + 22, -52]; ab = [-sh - 22, -46]; open = true; }
  if (!open && af[1] < -75) af = [sh + 32, af[1] + 6];
  else if (!open && af[0] < sh + 14) af = [sh + 14, af[1] + 2];
  if (ab[0] === 10 && ab[1] === -40) ab = [-sh - 11, -34];

  let lf = pose.lf;
  if (lf[1] < -18) { lf = [lf[0] * 1.15, lf[1] - 4]; af = [sh + 14, -46]; ab = [-sh - 18, -50]; }
  smallLeg(c, kind, L.far, -6, pose.lb);
  smallLeg(c, kind, L, 6, lf);
  c.save();
  c.translate(0, -28 + pose.bob); c.rotate(pose.lean); c.translate(0, 28);
  L.back(c, t);
  smallArm(c, L.far, -sh * 0.8, -49, ab, open, ab[1] > -45 && ab[0] < -sh ? -1 : 1);
  L.body(c);
  c.save(); c.translate(L.headAt[0], L.headAt[1]); L.head(c, m, t); c.restore();
  smallArm(c, L, sh * 0.85, -46, af, open);
  c.restore();
}

// ---------------------------------------------------------------- oil drum boss
const STEEL = ['#56706a', '#344449'], HOOP = ['#8b9a93', '#55646a'], IRON = ['#5d5366', '#362d44'];
const SLUDGE = ['#a39a1f', '#665a18'], GOO = ['#7d7322', '#4c4218'];

const D = {
  body: P('M-37,-95 C-14,-102 16,-102 38,-95 C43,-78 45,-70 44,-62 L36,-55 L45,-47 C44,-36 41,-24 37,-19 C16,-8 -16,-8 -38,-18 C-43,-30 -46,-44 -45,-56 L-39,-64 L-45,-74 C-43,-82 -41,-89 -37,-95Z'),
  glint: P('M27,-100 L35,-100 L38,-10 L32,-10Z'),
  hoopTop: P('M-46,-83 Q0,-70 46,-83 L47,-74 Q0,-61 -47,-74Z'),
  hoopLow: P('M-47,-30 Q0,-13 47,-30 L45,-23 Q0,-6 -45,-23Z'),
  rust: [P('M-46,-44 L-38,-42 L-35,-36 L-39,-33 L-34,-27 L-38,-20 L-47,-24Z'), P('M45,-72 L36,-70 L33,-65 L38,-63 L36,-57 L46,-55Z'), P('M26,-12 L30,-20 L35,-18 L38,-25 L45,-22 L40,-8Z')],
  dents: P('M-39,-64 L-28,-59 L-36,-52 M36,-55 L27,-59 M36,-55 L31,-46 M-22,-30 l7,6 l-3,5'),
  rim: ell(0, -95, 40, 11),
  pool: ell(0, -95, 34, 7.5),
  mound: P('M-30,-95 C-29,-104 -18,-103 -13,-102 C-10,-113 8,-115 12,-104 C20,-108 30,-103 31,-94 C16,-87 -16,-87 -30,-95Z'),
  drips: P('M-36,-93 C-22,-85 -8,-85 4,-86 L2,-70 C2,-63 -7,-63 -7,-70 L-8,-79 C-10,-83 -15,-82 -16,-77 L-17,-55 C-17,-46 -28,-46 -28,-55 L-28,-76 C-29,-81 -34,-80 -36,-77Z M22,-87 C27,-87 33,-89 37,-93 L40,-72 C41,-64 32,-63 31,-70 L30,-79 C28,-83 24,-80 22,-87Z'),
  // eye sockets cut into the steel under a heavy V-shaped brow
  sockets: P('M-14,-67 L10,-57 L7,-45 C-3,-41 -14,-47 -14,-67Z M42,-67 L18,-57 L21,-45 C31,-41 42,-49 42,-67Z'),
  eyes: P('M-10,-60 L7,-53 C7,-45 -8,-45 -10,-60Z M38,-60 L21,-53 C21,-45 36,-45 38,-60Z'),
  brow: P('M-19,-70 L-13,-75 L14,-63 L40,-75 L45,-69 L17,-53 L11,-53Z'),
  mouth: P('M-9,-35 L0,-32 L9,-39 L17,-33 L26,-39 L33,-33 L39,-37 C34,-18 -1,-16 -9,-35Z'),
  teeth: P('M-9,-35 L0,-32 L-2,-25Z M9,-39 L17,-33 L10,-29Z M26,-39 L33,-33 L24,-30Z M2,-22 L8,-28 L12,-20Z M23,-20 L27,-27 L31,-23Z'),
  grimace: P('M-5,-25 L3,-31 L10,-24 L17,-31 L24,-24 L31,-30 L36,-25'),
  boot: P('M-13,-12 L9,-12 C10,-7 22,-7 21,6 L-15,6 C-17,-2 -16,-8 -13,-12Z'),
};

function drumLeg(c, col, x, target) {
  const tx = x + target[0] * 1.2 - Math.sign(x) * 10, ty = target[1] - 6;
  const [jx, jy, fx, fy] = joint(x, -24, tx, ty, 14, -1);
  twoBones(c, x, -24, 11, jx, jy, 10, fx, fy, 9, col.goo, col.goo);
  c.save(); c.translate(fx, fy);
  if (target[1] < -18) c.rotate(-1.05);
  cel(c, D.boot, col.iron, 2.5, -2.5, 2.4);
  line(c, P('M-14,1 L20,1'), INK, 2);
  fill(c, ell(-6, -5, 2), '#c9bfd0'); fill(c, ell(4, -5, 2), '#c9bfd0');
  c.restore();
}

function drumArm(c, col, x, y, target, open, bend) {
  const [jx, jy, hx, hy] = joint(x, y, target[0], target[1], 20, bend);
  const ang = Math.atan2(hy - jy, hx - jx), u = Math.cos(ang), v = Math.sin(ang);
  // thick sludge arm, swelling into the forearm
  twoBones(c, x, y, 11, jx, jy, 10, hx, hy, 13, col.goo, col.goo);
  segment(c, hx - u * 17, hy - v * 17, 14, hx - u * 8, hy - v * 8, 15, col.hoop);
  cel(c, ell(x, y, 11.5), col.hoop, 2, -2.5);
  fill(c, ell(x + 2, y - 2, 4), col.iron[1]);
  c.save(); c.translate(hx, hy); c.rotate(ang);
  if (open) {
    for (const a of [-0.8, 0, 0.8]) segment(c, 2, a * 8, 7, 2 + Math.cos(a) * 20, Math.sin(a) * 22, 4.5, col.iron);
    cel(c, ell(2, 0, 13), col.iron, 2, -3);
  } else {
    cel(c, box(-10, -16, 31, 32, 12), col.iron, 2, -4, 2.6);
    line(c, P('M9,-6 h11 M9,4 h11'), INK, 2.2);
    cel(c, bone(-2, -12, 6.5, 11, -3, 5.5), col.iron, 1, -2, 2);
    for (const y2 of [-11, -1, 9]) cel(c, ell(17, y2, 3.4), col.hoop, 1, -1, 1.6);
  }
  c.restore();
}

const NEAR = { goo: GOO, iron: IRON, hoop: HOOP };
const BACK = { goo: shade(GOO), iron: shade(IRON), hoop: shade(HOOP) };

function drumFace(c, mood, t) {
  c.save(); c.translate(-9, -1);
  if (mood === 'out') {
    fill(c, D.sockets, '#1d1426');
    line(c, P('M-7,-61 L4,-48 M4,-61 L-7,-48 M24,-61 L35,-48 M35,-61 L24,-48'), '#e8e2c8', 3.4);
  } else if (mood === 'ouch') {
    fill(c, D.sockets, '#1d1426');
    line(c, P('M-8,-61 L5,-54 L-8,-48 M36,-61 L23,-54 L36,-48'), '#ffd34d', 4);
  } else {
    const hot = mood === 'fierce', pulse = 1 + Math.sin(t * 0.17) * 0.08;
    fill(c, D.sockets, '#1d1426');
    for (const x of [-1, 29]) fill(c, ell(x, -52, (hot ? 13 : 11) * pulse, (hot ? 9 : 8) * pulse), hot ? '#ff5a1f45' : '#ffb31f30');
    fill(c, D.eyes, hot ? '#ff7a1f' : '#ffc21f');
    for (const x of [1, 27]) { fill(c, ell(x, -51, 4, 3.6), '#fff3a0'); fill(c, ell(x + 1, -51, 1.3, 3), '#a5201c'); }
    line(c, D.eyes, INK, 2);
  }
  cel(c, D.brow, IRON, 1.5, -3, 2.4);
  if (mood === 'calm') {
    line(c, D.grimace, INK, 8); line(c, D.grimace, '#c4bd35', 2.6);
  } else {
    fill(c, D.mouth, '#2a1626');
    c.save(); c.clip(D.mouth);
    fill(c, ell(16, -17, 22, 10), SLUDGE[0]); fill(c, ell(20, -15, 14, 6), '#d8cf48');
    c.restore();
    fill(c, D.teeth, '#d9d3bd'); line(c, D.teeth, INK, 1.5);
    line(c, D.mouth, INK, 2.6);
  }
  c.restore();
}

function drumBody(c, mood, t) {
  cel(c, D.body, STEEL, 9, -5, 3);
  c.save(); c.clip(D.body);
  for (const r of D.rust) fill(c, r, '#99562f');
  fill(c, D.glint, '#ffffff1c');
  c.restore();
  cel(c, D.hoopTop, HOOP, 2, -3, 2.3);
  cel(c, D.hoopLow, HOOP, 2, -3, 2.3);
  for (const x of [-36, -14, 14, 36]) { fill(c, ell(x, -75 + (36 - Math.abs(x)) * 0.25, 2), INK); fill(c, ell(x, -21 + (36 - Math.abs(x)) * 0.25, 2), INK); }
  line(c, D.dents, INK, 2);
  drumFace(c, mood, t);
  cel(c, D.rim, HOOP, 2, -3, 2.6);
  cel(c, D.pool, SLUDGE, 0, 3, 2);
  cel(c, D.mound, SLUDGE, 3, -3, 2.3);
  c.save(); c.translate(0, -93); c.scale(1, 0.62); c.translate(0, 93);
  cel(c, D.drips, SLUDGE, 2.5, -2, 2.5);
  c.restore();
  line(c, P('M-24,-80 v9 M-5,-106 q5,-4 11,-2 M35,-86 v6'), '#f0ea7c', 2.6);
  // slow bubbles and one falling drop
  for (const [x, y, r, o] of [[-19, -100, 4.5, 0], [21, -100, 3.5, 40], [2, -108, 3, 20]]) {
    const k = ((t + o) % 60) / 60;
    cel(c, ell(x, y - k * 3, r * (0.6 + 0.5 * k)), SLUDGE, 1, -1, 1.6);
  }
  const k = (t % 50) / 50;
  cel(c, ell(-37, -60 + k * k * 42, 3, 4.5), SLUDGE, 1, -1, 1.6);
}

function drawDrum(c, pose, t) {
  const m = pose.mood;
  const [ax, ay] = pose.af, [bx, by] = pose.ab;
  // the player-sized hand targets are pushed out so the fists clear the barrel
  const resting = bx === 10 && by === -40;
  let af = [resting ? Math.max(ax + 46, 68) : ax + 42, ay + 20], ab = resting ? [-64, -30] : [bx - 40, by + 4], open = false;
  if (bx === -28) { // ground slam: both fists up, then down
    if (pose.lean > 0.04) { af = [74, -10]; ab = [-72, -10]; }
    else if (pose.lean < -0.02) { af = [66, -108]; ab = [-64, -112]; }
    else { af = [72, -32]; ab = [-66, -40]; }
  }
  if (m === 'ouch') { af = [72, -62]; ab = [-70, -66]; open = true; }
  if (m === 'out') { af = [64, -74]; ab = [-68, -56]; open = true; }

  c.save(); c.scale(0.92, 0.92);
  drumLeg(c, BACK, -19, pose.lb);
  drumLeg(c, NEAR, 19, pose.lf);
  c.save();
  c.translate(0, -20 + pose.bob); c.rotate(pose.lean * 0.7); c.translate(0, 20);
  drumArm(c, BACK, -39, -62, ab, open, 1);
  drumBody(c, m, t);
  drumArm(c, NEAR, 45, -46, af, open, ab[1] < -100 ? -1 : 1);
  c.restore();
  c.restore();
}

export function drawPest(c, kind, pose, t) {
  if (kind === 'drum') drawDrum(c, pose, t);
  else drawSmall(c, kind, pose, t);
}
