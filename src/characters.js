// Original chibi fighters drawn as vector art. Units: feet at (0, 0), y up is
// negative, about 115 tall, facing right. Light comes from the upper front.
const INK = '#2b1b33';
const P = d => new Path2D(d);
const ell = (x, y, a, b = a, r = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, r, 0, 7); return p; };
const box = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
const fill = (c, path, color) => { c.fillStyle = color; c.fill(typeof path === 'string' ? P(path) : path); };
const line = (c, d, color, w) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(typeof d === 'string' ? P(d) : d); };

// Fill with the shade colour, then lay the main colour over it shifted toward the light.
function cel(c, path, main, dark, dx = 3, dy = -3, lw = 2.3) {
  if (typeof path === 'string') path = P(path);
  c.save();
  fill(c, path, dark);
  c.clip(path); c.translate(dx, dy); fill(c, path, main);
  c.restore();
  if (lw) line(c, path, INK, lw);
}

// A lumpy closed outline: round bumps bulging outward between clockwise points.
function bumpy(pts, puff = 0.34) {
  const p = new Path2D(); p.moveTo(...pts[0]);
  pts.forEach(([x, y], i) => {
    const [u, v] = pts[(i + 1) % pts.length];
    p.quadraticCurveTo((x + u) / 2 + (v - y) * puff * 1.6, (y + v) / 2 - (u - x) * puff * 1.6, u, v);
  });
  p.closePath(); return p;
}

// ---------------------------------------------------------------- faces
const ROUND = P('M-21,-4 C-22,13 -9,22 4,22 C17,22 25,12 23,-4 C22,-27 -20,-27 -21,-4Z');
const SOFT = P('M-20,-5 C-21,10 -8,19 5,23 C16,21 24,11 22,-5 C21,-26 -19,-26 -20,-5Z');
const CHUBBY = P('M-21,-5 C-25,8 -18,22 2,22 C20,23 28,13 23,0 C23,-27 -19,-28 -21,-5Z');
const LONG = P('M-18,-8 C-19,8 -12,18 2,23 L12,24 C17,21 21,13 21,4 C24,-28 -17,-29 -18,-8Z');
const WIDE = P('M-23,-4 C-25,14 -14,23 3,23 C20,23 30,14 27,-4 C26,-27 -22,-27 -23,-4Z');

const EYE_X = [-3, 14];

// One open eye. `o` sets its size.
function eye(c, x, y, k, col, o) {
  const rx = o.rx * k, ry = o.ry;
  const white = ell(x, y, rx, ry);
  fill(c, white, '#fff');
  c.save(); c.clip(white);
  fill(c, ell(x + 1, y + 0.6, rx * 0.82, ry * 0.9), col[0]);
  fill(c, ell(x + 1, y + ry * 0.45, rx * 0.66, ry * 0.45), col[1]);
  fill(c, ell(x + 1.2, y + 0.4, rx * 0.4, ry * 0.46), INK);
  fill(c, ell(x + 2.6, y - ry * 0.38, rx * 0.36), '#fff');
  fill(c, ell(x - 1.4, y + ry * 0.45, rx * 0.17), '#fff');
  c.restore();
}

function lid(c, x, y, rx, ry, slant, w = 2.6) {
  line(c, `M${x - rx - 0.8},${y - ry * 0.3 - slant} Q${x},${y - ry * 1.35} ${x + rx + 0.8},${y - ry * 0.3 + slant}`, INK, w);
}

// X eyes and > < eyes are shared by everybody.
function hurtEyes(c, mood) {
  EYE_X.forEach((x, i) => {
    if (mood === 'out') line(c, `M${x - 4},0 L${x + 4},8 M${x + 4},0 L${x - 4},8`, INK, 2.6);
    else line(c, i ? `M${x + 4},0 L${x - 3},4 L${x + 4},8` : `M${x - 4},0 L${x + 3},4 L${x - 4},8`, INK, 2.6);
  });
}

function openMouth(c, d) {
  const m = P(d);
  fill(c, m, '#8f2438');
  line(c, m, INK, 2);
}

// ---------------------------------------------------------------- limbs
// Two-bone solver. `bend` picks the side the joint folds to; far targets stretch a little.
function joint(x1, y1, x2, y2, seg, bend) {
  let dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
  const max = seg * 2.7;
  if (d > max) { x2 = x1 + dx / d * max; y2 = y1 + dy / d * max; dx = x2 - x1; dy = y2 - y1; d = max; }
  const s = Math.max(seg, d / 2 + 0.01), h = Math.sqrt(s * s - d * d / 4) * bend;
  return [(x1 + x2) / 2 - dy / d * h, (y1 + y2) / 2 + dx / d * h, x2, y2];
}
// Tapered capsule from a circle of radius r1 to one of radius r2.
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
  cel(c, p, col[0], col[1], 1, -2.2, 0);
}
// Both halves of a limb share one outline, so the elbow and knee stay smooth.
function twoBones(c, x1, y1, r1, jx, jy, r2, x3, y3, r3, upper, lower) {
  const a = bone(x1, y1, r1, jx, jy, r2), b = bone(jx, jy, r2, x3, y3, r3);
  line(c, a, INK, 4.4); line(c, b, INK, 4.4);
  cel(c, a, upper[0], upper[1], 1, -2.2, 0); cel(c, b, lower[0], lower[1], 1, -2.2, 0);
}

function fist(c, L, x, y, angle, r, open) {
  c.save(); c.translate(x, y); c.rotate(angle);
  if (L.mitt) {
    cel(c, ell(1, -r * 0.8, r * 0.55, r * 0.42, -0.5), ...L.hand, 1, -1);
    cel(c, box(-r * 0.6, -r * 0.95, r * 2.05, r * 1.9, r * 0.85), ...L.hand, 1.5, -2.5);
    cel(c, box(-r * 0.95, -r * 0.85, r * 0.65, r * 1.7, 2), '#fff3df', '#dcc3a6', 1, -1);
    line(c, `M${r * 0.1},${-r * 0.5} Q${r * 0.7},${-r * 0.3} ${r * 0.7},${r * 0.2}`, L.hand[1], 1.6);
  } else if (open) {
    for (const a of [-0.75, -0.25, 0.25, 0.75]) segment(c, 1, a * 3, 2.6, 1 + Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.45, 2.1, L.hand);
    fill(c, ell(1.5, 0, r * 0.72), L.hand[0]);
  } else {
    cel(c, box(-r * 0.55, -r * 0.85, r * 1.75, r * 1.7, r * 0.7), ...L.hand, 1, -2);
    line(c, `M${r * 0.6},${-r * 0.32} h${r * 0.5} M${r * 0.6},${r * 0.2} h${r * 0.5}`, INK, 1.3);
    cel(c, bone(-r * 0.15, -r * 0.62, r * 0.36, r * 0.5, -r * 0.1, r * 0.3), ...L.hand, 0.5, -1, 1.5);
  }
  c.restore();
}

function arm(c, L, x, y, target, open, bend = 1) {
  const [a, b] = L.arm;
  const [jx, jy, hx, hy] = joint(x, y, target[0], target[1], 14.5, bend);
  const reach = Math.max(0, Math.min(1, (Math.hypot(hx - x, hy - y) - 27) / 12));
  const ang = Math.atan2(hy - jy, hx - jx);
  twoBones(c, x, y, a, jx, jy, b * 0.82, hx, hy, b * 0.72, L.sleeve, L.fore || L.sleeve);
  if (L.cuff) {
    const u = Math.cos(ang), v = Math.sin(ang);
    segment(c, hx - u * 6.5, hy - v * 6.5, b * 0.9, hx - u * 3, hy - v * 3, b * 0.9, L.cuff);
  }
  if (reach > 0.8) line(c, `M${hx - 8},${hy - L.fist - 5} h-13 M${hx - 12},${hy + L.fist + 5} h-13`, '#ffffffaa', 2.2);
  // fists grow as a punch extends
  fist(c, L, hx, hy, ang, L.fist * (1 + reach * 0.25), open);
}

const SHOES = {
  sneaker(c, L) {
    cel(c, 'M-7,-7 C-9,0 -8,5 -5,5 L11,5 C15,4 14,-2 8,-3 C5,-4 4,-6 4,-9 L-6,-9Z', ...L.shoe, 1.5, -2);
    line(c, 'M-6,2 L12,2', L.trim, 2.4);
    line(c, 'M1,-4 l5,1', INK, 1.4);
  },
  clog(c, L) {
    cel(c, box(-8, 1, 21, 5, 2), '#a86b3c', '#74431f', 1, -1.5);
    cel(c, 'M-7,-6 C-8,-2 -8,1 -6,2 L12,2 C13,-3 8,-6 2,-6Z', ...L.shoe, 1.5, -2);
    line(c, 'M1,-6 Q5,-2 4,2', L.trim, 2.6);
  },
  pointed(c, L) {
    cel(c, 'M-7,-8 C-9,0 -8,5 -5,5 L9,5 C13,5 17,2 19,-3 C13,-1 8,-4 4,-6 L3,-9Z', ...L.shoe, 1.5, -2);
    line(c, 'M-6,2 L11,2', L.trim, 1.8);
  },
  boot(c, L) {
    cel(c, 'M-7,-12 L5,-12 L5,-5 C13,-4 15,1 13,5 L-7,5 C-9,0 -8,-6 -7,-12Z', ...L.shoe, 2, -2);
    line(c, 'M-6,2 L13,2', INK, 1.8);
    cel(c, bumpy([[-9, -13], [-3, -15], [3, -15], [7, -12], [1, -9], [-6, -9]], 0.25), L.trim, '#c9d6e8', 1, -1, 1.8);
  },
};

function leg(c, L, x, y, target) {
  const [a, b] = L.leg;
  const [jx, jy, fx, fy] = joint(x, y, target[0], target[1] - 5, 12.5, -1);
  twoBones(c, x, y, a, jx, jy, b, fx, fy, b * 0.82, L.pants, L.shin || L.pants);
  L.legDeco?.(c, jx, jy, fx, fy);
  c.save(); c.translate(fx, fy);
  if (target[1] < -18) c.rotate(-1.05); // kicking: show the sole
  if (L.foot) c.scale(L.foot, L.foot);
  SHOES[L.shoeKind](c, L);
  c.restore();
}

// ---------------------------------------------------------------- fighters
const SKIN = ['#ffdcc0', '#eeb294'], PALE = ['#ffe6d8', '#efbcae'], WARM = ['#ffd2a6', '#e5a577'], TAN = ['#e9ac78', '#c07f55'], BRONZE = ['#d99363', '#ad6943'];

export const LOOKS = {
  // Bubble tea girl: pearl buns, teal bomber, a giant straw strapped to her back.
  boba: {
    skin: SKIN, face: ROUND, sleeve: ['#2fb5ad', '#1d8287'], cuff: ['#fff3df', '#dcc3a6'], hand: SKIN, arm: [6, 5.6], fist: 6,
    pants: SKIN, leg: [5.6, 4.6], shoe: ['#fff8ee', '#d9c0ae'], trim: '#2fb5ad', shoeKind: 'sneaker', shoulder: 11,
    legDeco(c, jx, jy, fx, fy) {
      const mx = (jx + fx) / 2, my = (jy + fy) / 2;
      segment(c, mx, my, 4.9, fx, fy, 4.4, ['#e8c39a', '#c2956c']);
      line(c, `M${mx - 4},${my} h8`, '#7a4a3c', 2.4);
    },
    back(c) {
      c.save(); c.translate(-13, -38); c.rotate(-0.52);
      const straw = P('M-6,-78 L6,-85 L6,20 Q0,25 -6,20Z');
      cel(c, straw, '#ff8fb0', '#d45a82', 3, 0, 0);
      c.save(); c.clip(straw);
      for (let y = -76; y < 24; y += 16) line(c, `M-9,${y} L9,${y - 8}`, '#fff2f6', 5);
      c.restore(); line(c, straw, INK, 2.3);
      fill(c, ell(0, -81.5, 5, 2.6, -0.52), '#8d3556');
      c.restore();
    },
    hairBack(c) {
      cel(c, 'M-23,-12 C-30,6 -28,20 -34,24 C-26,28 -18,24 -16,18 L14,18 C18,24 26,24 30,20 C24,16 27,4 25,-10 C20,-32 -18,-32 -23,-12Z', '#8a4f3c', '#60332c');
    },
    torso(c) {
      cel(c, 'M-12,-55 C-4,-58 7,-58 13,-55 C17,-48 16,-36 14,-28 L-13,-28 C-15,-37 -17,-48 -12,-55Z', '#fff3df', '#e6c5a8');
      // cup print on the shirt
      cel(c, 'M-2,-46 L9,-46 L7,-34 L0,-34Z', '#e9b98c', '#c4905f', 2, -1, 1.6);
      for (const x of [1.5, 5.5]) fill(c, ell(x, -36.5, 1.5), '#4a2a2a');
      line(c, 'M5,-46 L7,-52', '#ff6f98', 2);
      cel(c, 'M-12,-55 L-4,-57 C-6,-48 -5,-38 -3,-29 L-15,-29 C-16,-38 -18,-48 -12,-55Z', '#2fb5ad', '#1d8287');
      cel(c, 'M13,-55 L10,-56 C12,-48 12,-38 9,-29 L16,-29 C17,-38 18,-48 13,-55Z', '#2fb5ad', '#1d8287');
      cel(c, box(-16, -31, 33, 5, 2.5), '#fff3df', '#dcc3a6', 2, -1, 1.8);
      cel(c, 'M-14,-27 L15,-27 L20,-15 Q14,-19 10,-14 Q5,-19 0,-14 Q-5,-19 -10,-14 Q-14,-19 -19,-15Z', '#8b5646', '#62382f');
      for (const x of [-11, -3, 5, 13]) fill(c, ell(x, -21.5, 1.9), '#2f1a22');
    },
    hair(c) {
      cel(c, 'M-24,6 C-33,-32 28,-39 27,0 C24,-2 22,-5 20,-9 C13,-10 7,-13 4,-18 C0,-11 -9,-9 -15,-10 C-14,-3 -15,8 -19,16 C-22,14 -24,11 -24,6Z', '#a8654a', '#77402f');
      line(c, 'M-15,-17 C-9,-25 3,-28 12,-24', '#e2a27a', 3);
      for (const [x, y, r] of [[-20, -23, 11], [17, -27, 10]]) {
        cel(c, ell(x, y, r), '#5d3350', '#331a2e');
        fill(c, ell(x + 3, y - 4, 3.4, 2.2, 0.5), '#fff');
        fill(c, ell(x - 4, y + 4, 1.4), '#b98aa8');
      }
      for (const [x, y, a] of [[-14, -15, -0.7], [12, -20, 0.6]]) {
        c.save(); c.translate(x, y); c.rotate(a);
        cel(c, 'M0,0 L-7,-4 L-7,4Z M0,0 L7,-4 L7,4Z', '#ff8fb0', '#d45a82', 1, -1, 1.6);
        fill(c, ell(0, 0, 2.2), '#ffd0de');
        c.restore();
      }
    },
    eyes(c) {
      EYE_X.forEach((x, i) => {
        const k = i ? 0.86 : 1;
        eye(c, x, 3.5, k, ['#1b6f7d', '#62dccf'], { rx: 5.6, ry: 7 });
        lid(c, x, 3.5, 5.6 * k, 7, 0, 3);
        line(c, i ? `M${x + 4.6},0 l3,-2.4` : `M${x - 5.4},0 l-3,-2.4`, INK, 2);
      });
    },
    brows: { color: '#5a2c25', w: 2.2, calm: 'M-8,-7 Q-4,-10 1,-8 M11,-8 Q15,-10 18,-7', fierce: 'M-9,-10 L1,-6 M19,-10 L11,-6' },
    mouth(c, mood) {
      if (mood === 'calm') line(c, 'M2,13 q2.5,3.5 5,0 q2.5,3.5 5,0', INK, 1.8);
      else { openMouth(c, 'M2,12.5 L13,12 C13,20 3,20 2,12.5Z'); fill(c, 'M9,13 l2.6,0 l-1.3,3Z', '#fff'); }
    },
  },

  // Stinky tofu cook: sleepy, cabbage-leaf hood, square fried-tofu vest, chilli charm.
  tofu: {
    skin: WARM, face: CHUBBY, sleeve: ['#8d7cb0', '#635587'], cuff: ['#e9e2f4', '#bcb0d4'], hand: WARM, arm: [6.6, 6.2], fist: 6, hooded: true,
    pants: ['#4b5378', '#333a5c'], leg: [7.6, 6.8], shoe: ['#6b8f6a', '#48694b'], trim: '#e8503a', shoeKind: 'clog', shoulder: 13,
    legDeco(c, jx, jy, fx, fy) { segment(c, fx - (fx - jx) * 0.14, fy - (fy - jy) * 0.14, 6.6, fx, fy, 6.6, ['#cdd2e8', '#9da4c4']); },
    hairBack(c) {
      cel(c, 'M-25,14 C-40,4 -38,-22 -24,-30 C-20,-42 -2,-44 6,-38 C20,-44 34,-28 30,-14 C36,-4 32,12 24,18 C8,28 -12,27 -25,14Z', '#a9d273', '#6fa04c');
      line(c, 'M-27,8 C-33,-4 -31,-18 -23,-25 M-31,-6 l-4,-4 M-30,-16 l-2,-6', '#e8f5c4', 2);
    },
    torso(c) {
      cel(c, 'M-13,-55 C-4,-58 8,-58 15,-55 C19,-46 17,-32 16,-24 L-15,-24 C-16,-33 -18,-46 -13,-55Z', '#8d7cb0', '#635587');
      const vest = box(-15, -53, 32, 28, 5);
      cel(c, vest, '#f4bd55', '#c9832f', 3.5, -3.5);
      line(c, 'M-4,-52 V-26 M7,-52 V-26 M-14,-44 H16 M-14,-35 H16', '#b9752a', 1.4);
      for (const [x, y] of [[-10, -48], [1, -39], [12, -30], [-9, -30], [12, -48]]) fill(c, ell(x, y, 1.3), '#fde3a0');
      cel(c, box(-15, -26, 32, 5, 2), '#5b4a7e', '#3d315c', 2, -1, 1.8);
      // chilli charm on a cord
      line(c, 'M-4,-55 Q3,-41 10,-55', '#fff3df', 1.6);
      cel(c, 'M2,-47 C9,-46 11,-38 6,-32 C5,-30 3,-31 4,-33 C5,-38 1,-40 0,-44Z', '#f0533a', '#b22d22', 2, -1, 1.8);
      line(c, 'M2,-47 q-1,-3 2,-4', '#4f8a3c', 2.6);
    },
    hair(c) {
      cel(c, 'M-18,-4 C-18,-22 18,-26 22,-6 L17,-10 L14,-6 L10,-13 L5,-9 L2,-14 L-5,-9 L-6,-13 L-13,-6 L-13,-10Z', '#5a3b36', '#3b2327');
      // leaf hood rim with a scalloped edge
      cel(c, 'M-22,16 C-31,0 -30,-20 -17,-27 C-4,-37 18,-35 26,-18 C29,-11 28,-2 25,4 C22,-2 21,-6 21,-11 Q14,-9 11,-16 Q4,-12 0,-19 Q-6,-13 -12,-16 Q-13,-10 -18,-9 C-20,0 -18,10 -13,18 C-17,20 -20,19 -22,16Z', '#c3e58a', '#85b358');
      line(c, 'M4,-33 C1,-28 2,-22 0,-19 M2,-27 l-10,-5 M2,-25 l11,-6 M-23,-13 C-25,-3 -24,6 -19,14', '#f1fad2', 2);
      // curly sprout
      line(c, 'M2,-34 C0,-44 8,-47 11,-42 C12,-39 8,-38 7,-41', INK, 5);
      line(c, 'M2,-34 C0,-44 8,-47 11,-42 C12,-39 8,-38 7,-41', '#a9d273', 2.4);
    },
    eyes(c) {
      EYE_X.forEach((x, i) => {
        const k = i ? 0.9 : 1, y = 4;
        c.save(); const clip = new Path2D(); clip.rect(x - 8, y - 1.2, 16, 12); c.clip(clip);
        eye(c, x, y, k, ['#6b4314', '#e2a13a'], { rx: 5.4, ry: 6 });
        c.restore();
        line(c, `M${x - 6 * k},${y - 1} Q${x},${y - 2.6} ${x + 6 * k},${y - 0.6}`, INK, 3);
        line(c, `M${x - 3},${y + 8.2} q3,1.6 6,0`, '#c97f66', 1.3);
      });
    },
    brows: { color: '#4a2d2a', w: 2.5, calm: 'M-9,-5 L0,-7 M11,-7 L19,-5', fierce: 'M-9,-8 L1,-4.5 M20,-8 L10,-4.5' },
    mouth(c, mood) {
      if (mood === 'calm') line(c, 'M4,15 q3,-1.4 6,0', INK, 2);
      else openMouth(c, 'M3,13 C7,11 11,12 12,14 C11,19 4,19 3,13Z');
    },
  },

  // Sausage in sticky rice: cocky and tall, sausage-shaped pompadour, rice jacket, garlic-leaf belt.
  sausage: {
    skin: TAN, face: LONG, sleeve: ['#fffaf0', '#d9cbbd'], cuff: ['#d63b32', '#931f2c'], hand: TAN, arm: [6.4, 6], fist: 6.4, tall: 8,
    pants: ['#46405f', '#2b2742'], leg: [6, 4.8], shoe: ['#d63b32', '#8d1d2b'], trim: '#ffd27a', shoeKind: 'pointed', shoulder: 14,
    back(c, t) {
      const w = Math.sin(t * 0.14) * 3;
      cel(c, `M-10,-31 C-22,-34 -30,${-26 + w} -38,${-30 + w} C-33,${-21 + w} -24,-20 -10,-26Z`, '#7cc257', '#468540');
      cel(c, `M-10,-28 C-20,-26 -24,${-17 - w} -32,${-14 - w} C-23,${-11 - w} -15,-17 -8,-23Z`, '#66ad4e', '#3f7a39');
    },
    torso(c) {
      cel(c, 'M-13,-56 C-4,-59 8,-59 15,-56 C17,-46 13,-34 12,-26 L-11,-26 C-12,-35 -17,-46 -13,-56Z', '#d63b32', '#931f2c');
      line(c, 'M-1,-48 L8,-49 M-1,-42 L8,-43 M-1,-36 L8,-37', '#ff9178', 2);
      cel(c, 'M-15,-57 L-3,-58 L1,-45 L-4,-42 C-5,-36 -4,-30 -3,-25 L-15,-23 C-14,-34 -20,-47 -15,-57Z', '#fffaf0', '#d9cbbd');
      cel(c, 'M17,-57 L9,-58 L8,-45 L12,-42 C10,-36 10,-30 10,-25 L16,-24 C15,-34 21,-47 17,-57Z', '#fffaf0', '#d9cbbd');
      for (const [x, y] of [[-12, -48], [-9, -38], [-12, -30], [14, -46], [13, -33], [-8, -52]]) fill(c, ell(x, y, 2, 1.2, 0.8), '#e5d6c4');
      cel(c, box(-14, -29, 29, 6, 2.5), '#66ad4e', '#3f7a39', 2, -1.5, 1.9);
      cel(c, 'M2,-30 C8,-33 12,-29 9,-23 L5,-22 C1,-25 0,-28 2,-30Z', '#fff3df', '#d8c3b4', 1.5, -1, 1.7);
      line(c, 'M5.5,-31 v8', '#cdb49c', 1.2);
    },
    hair(c) {
      cel(c, 'M-20,9 C-28,-4 -27,-22 -10,-26 C-2,-24 12,-22 17,-14 C10,-17 2,-16 -5,-13 C-9,-10 -12,-6 -12,4 L-15,2 L-15,9Z', '#8f2430', '#621624');
      // the sausage itself, with a twisted casing knot at the tip
      cel(c, 'M-23,-12 C-32,-28 -12,-37 4,-34 C14,-40 32,-40 35,-27 C37,-16 27,-10 19,-15 C8,-21 -6,-20 -13,-13 C-17,-8 -21,-8 -23,-12Z', '#dc463a', '#99232c', 2, -4);
      cel(c, 'M34,-28 L43,-34 L41,-27 L45,-22 L34,-22Z', '#e9785f', '#b03d34', 1, -1.5, 1.9);
      line(c, 'M34,-31 q3,5 0,10', '#fff0cf', 2.4);
      line(c, 'M7,-34 C15,-38 26,-36 29,-29 M-17,-23 C-12,-29 -6,-31 0,-30', '#ffa48e', 3.4);
      for (const [x, y] of [[13, -26], [-4, -26], [26, -20]]) fill(c, ell(x, y, 2.4, 1.6, 0.5), '#f4a08c');
    },
    eyes(c) {
      EYE_X.forEach((x, i) => {
        const k = i ? 0.9 : 1, y = 2;
        c.save(); const clip = new Path2D(); clip.moveTo(x - 8, y - 3.6); clip.lineTo(x + 8, y - 1.4); clip.lineTo(x + 8, y + 9); clip.lineTo(x - 8, y + 9); c.clip(clip);
        eye(c, x, y, k, ['#7d1f1f', '#f07a4a'], { rx: 5.8, ry: 5 });
        c.restore();
        line(c, `M${x - 7 * k},${y - 3.8} L${x + 6.6 * k},${y - 1.6}`, INK, 3);
      });
    },
    brows: { color: '#621624', w: 2.7, calm: 'M-9,-6 L1,-7 M11,-9 Q15,-13 20,-10', fierce: 'M-10,-10 L2,-4 M21,-10 L10,-4' },
    mouth(c, mood) {
      line(c, 'M20.5,6.5 l2.6,3.4 l-3.4,1.2', '#a9623e', 1.8);
      if (mood === 'calm') { line(c, 'M2,14 Q9,16 14,10', INK, 2.2); line(c, 'M14,8 q2,1 1.5,3.4', INK, 1.4); }
      else { openMouth(c, 'M0,12 L15,10 C14,19 4,20 0,12Z'); fill(c, 'M2,12.6 L13.6,11 L13,13 L3,14.4Z', '#fff'); }
    },
  },

  // Fried cutlet: a huge friendly bruiser with a crunchy crumb mane and a paper-bag apron.
  cutlet: {
    skin: BRONZE, face: WIDE, sleeve: BRONZE, hand: ['#d8432f', '#982a24'], mitt: true, ownMouth: true, arm: [12, 10.5], fist: 10,
    pants: ['#66443a', '#442b25'], leg: [10, 9], shoe: ['#8a5a36', '#5e3820'], trim: '#e9c27a', shoeKind: 'sneaker', foot: 1.35, stance: 1.75, shoulder: 25, headY: -7,
    torso(c) {
      // red-brown tank top over a barrel chest
      cel(c, 'M-22,-65 C-36,-60 -38,-36 -30,-23 C-18,-15 20,-15 31,-23 C40,-37 35,-61 23,-65 C10,-70 -9,-70 -22,-65Z', '#b4563a', '#863723', 5, -4, 2.6);
      // paper-bag apron with a torn zigzag top and fold creases
      cel(c, 'M-19,-49 L-13,-53 L-7,-49 L-1,-53 L5,-49 L11,-53 L17,-49 L23,-52 L28,-19 C14,-13 -12,-13 -24,-19Z', '#e2b77a', '#b98a50', 4, -3, 2.4);
      line(c, 'M-12,-46 L-15,-20 M19,-46 L22,-20', '#b98a50', 1.6);
      line(c, 'M-17,-49 L-19,-64 M20,-49 L22,-64', '#8a5a36', 4);
      // drumstick stamp
      cel(c, ell(3, -33, 11, 9), '#d8432f', '#a52d23', 1.5, -1.5, 1.8);
      fill(c, 'M-2,-35 C-1,-41 8,-39 7,-33 L10,-29 C12,-29 12,-26 9,-27 C9,-24 6,-26 7,-28 L4,-31 C0,-29 -3,-31 -2,-35Z', '#fff3df');
    },
    hairBack(c) {
      cel(c, bumpy([[-24, 20], [-32, 8], [-34, -6], [-30, -19], [-19, -28], [-6, -32], [8, -33], [21, -28], [31, -18], [34, -4], [31, 10], [22, 19], [0, 22]], 0.3), '#dc8a2c', '#a85a1c', 3, -3, 2.6);
      for (const [x, y] of [[-29, -5], [-25, -18], [-14, -27], [-28, 9], [4, -30], [27, -15]]) fill(c, ell(x, y, 2.2, 1.6, x), '#f7bd55');
    },
    hair(c) {
      // short crunchy crop, then the beard
      cel(c, bumpy([[-23, -6], [-19, -18], [-9, -25], [3, -27], [15, -24], [24, -15], [27, -5], [19, -13], [8, -14], [-2, -15], [-12, -12], [-17, -5]], 0.26), '#f0a838', '#c0731f');
      cel(c, bumpy([[-24, 0], [-17, 7], [-7, 12], [4, 8], [15, 11], [23, 6], [28, -1], [29, 14], [21, 25], [9, 31], [-4, 30], [-16, 24], [-24, 13]], 0.24), '#f0a838', '#c0731f');
      for (const [x, y, r] of [[-13, -18, 0.4], [-2, -21, -0.5], [10, -20, 0.8], [18, -14, -0.2], [-18, 13, 0.6], [-8, 23, -0.4], [6, 26, 0.3], [18, 19, -0.8], [23, 10, 0.2]]) {
        fill(c, ell(x, y, 2.3, 1.6, r), '#ffd77e');
        fill(c, ell(x + 3.4, y + 3, 1.3, 1, r), '#a85a1c');
      }
    },
    eyes(c, mood) {
      EYE_X.forEach((x, i) => {
        if (mood === 'calm') line(c, `M${x - 4.6},3 Q${x},-3 ${x + 4.6},3`, INK, 3);
        else { fill(c, ell(x, 1.5, 4.2, 3.8), '#fff'); fill(c, ell(x + 1, 1.8, 2.5, 3), INK); fill(c, ell(x + 1.9, 0.6, 1), '#fff'); }
      });
    },
    brows: { color: '#8a4614', w: 4, calm: 'M-10,-7 Q-4,-11 2,-8 M10,-8 Q16,-11 21,-7', fierce: 'M-11,-9 L2,-3.5 M22,-9 L10,-3.5' },
    mouth(c, mood) {
      // mouth opens inside the beard
      if (mood === 'calm') { openMouth(c, 'M-2,13 Q8,15 18,13 C16,24 1,24 -2,13Z'); fill(c, 'M0,14 Q8,16 16,14 L14.6,17 Q8,18 1.4,17Z', '#fff'); }
      else if (mood === 'fierce') { openMouth(c, 'M-2,13 L18,12 C18,25 0,26 -2,13Z'); fill(c, 'M0,13.8 L16.4,13 L15.6,16 L1,17Z', '#fff'); }
      else openMouth(c, 'M2,16 C5,11 13,11 15,16 C12,22 5,22 2,16Z');
      cel(c, ell(9, 8.5, 5.4, 4.2), ...BRONZE, 1, -1.5, 2);
    },
  },

  // Mango shaved ice: long frosty hair, mango-cube clips, a snowy capelet.
  mango: {
    skin: PALE, face: SOFT, sleeve: PALE, fore: ['#7cc4ef', '#4a8cc8'], cuff: ['#ffffff', '#c4d9f0'], hand: PALE, arm: [4.8, 6.4], fist: 5.6,
    pants: PALE, leg: [5.4, 4.4], shoe: ['#5fa8e8', '#3b74bd'], trim: '#ffffff', shoeKind: 'boot', shoulder: 12,
    hairBack(c, t) {
      const w = Math.sin(t * 0.1) * 3;
      cel(c, `M-22,-14 C-34,4 -28,24 ${-36 + w},38 C${-38 + w},46 ${-46 + w},48 ${-50 + w},46 C${-44 + w},60 ${-28 + w},58 ${-24 + w},50 C-18,58 -8,54 -8,46 C-2,44 4,34 6,24 L22,20 C28,8 27,-6 24,-14 C16,-32 -14,-32 -22,-14Z`, '#dcf0ff', '#93bce8', 4, -3);
      line(c, `M-20,8 C-20,24 -24,36 ${-34 + w},46 M-10,22 C-10,32 -13,40 -18,47`, '#ffffff', 2.4);
    },
    torso(c) {
      cel(c, 'M-11,-55 C-4,-58 7,-58 12,-55 C14,-46 12,-38 11,-33 L-10,-33 C-11,-39 -13,-47 -11,-55Z', '#5fa8e8', '#3b74bd');
      // three tiers: ice, mango syrup, ice
      const frill = (y, a, b, col, dark) => {
        const step = (a + b) / 4;
        let d = `M${-a + 4},${y - 9} L${b - 4},${y - 9} L${b},${y}`;
        for (let i = 1; i <= 4; i++) d += ` Q${b - step * (i - 0.5)},${y + 6} ${b - step * i},${y}`;
        cel(c, d + 'Z', col, dark, 2.5, -2.5, 2);
      };
      frill(-16, 20, 21, '#ffffff', '#c4d9f0');
      frill(-22, 18, 19, '#ffc531', '#e08a1c');
      frill(-28, 15, 16, '#ffffff', '#c4d9f0');
      cel(c, box(-12, -38, 25, 6, 3), '#ffc531', '#e08a1c', 2, -1, 1.8);
      // snow capelet with pom-pom ties
      cel(c, bumpy([[-10, -59], [2, -61], [14, -59], [20, -52], [21, -43], [12, -45], [5, -42], [-3, -45], [-11, -42], [-19, -44], [-17, -52]], 0.24), '#ffffff', '#bdd6f2');
      line(c, 'M3,-47 l-3,8 M3,-47 l6,7', '#3b74bd', 1.6);
      for (const [x, y] of [[0, -38], [9, -39]]) cel(c, ell(x, y, 3), '#ffc531', '#e08a1c', 1, -1, 1.6);
    },
    hair(c) {
      cel(c, 'M-23,4 C-32,-32 28,-38 26,2 C22,-2 21,-7 19,-11 C13,-9 6,-12 3,-19 C1,-12 -6,-9 -12,-10 C-12,-4 -13,2 -15,8Z', '#e8f6ff', '#9cc4ea');
      cel(c, 'M-22,-8 C-27,8 -20,14 -25,28 C-17,27 -12,18 -15,8 C-17,2 -15,-4 -13,-9Z', '#e8f6ff', '#9cc4ea');
      cel(c, 'M22,-8 C27,0 24,10 27,16 C21,15 19,8 20,0Z', '#e8f6ff', '#9cc4ea', 1.5, -2, 2);
      line(c, 'M-16,-18 C-9,-27 3,-29 13,-24', '#ffffff', 3.4);
      for (const [x, y, r, s] of [[-18, -22, -0.55, 12], [-7, -30, -0.1, 10], [-21, -10, -0.9, 8]]) {
        c.save(); c.translate(x, y); c.rotate(r);
        cel(c, box(-s / 2, -s / 2, s, s, 2.5), '#ffc531', '#e08a1c', 2.5, -2.5, 2);
        line(c, `M${-s / 2 + 2.5},${-s / 2 + 2.5} h3`, '#fff4bd', 2);
        c.restore();
      }
    },
    eyes(c) {
      EYE_X.forEach((x, i) => {
        const k = i ? 0.86 : 1;
        eye(c, x, 3.5, k, ['#c96a0c', '#ffd452'], { rx: 5.2, ry: 7.2 });
        lid(c, x, 3.5, 5.2 * k, 7.2, i ? 1.2 : -1.2, 2.6);
        line(c, i ? `M${x + 5},1.5 l3,0` : `M${x - 5.6},0 l-3,-1 M${x - 5},3.6 l-2.6,.6`, INK, 1.6);
        fill(c, ell(x - 1, 1, 1), '#fff');
      });
    },
    brows: { color: '#5d86b8', w: 1.9, calm: 'M-8,-8.5 Q-4,-11 0,-10 M11,-10 Q15,-11 19,-8.5', fierce: 'M-9,-11 L1,-7 M20,-11 L10,-7' },
    mouth(c, mood) {
      if (mood === 'calm') { openMouth(c, 'M3,12.5 Q7,13.5 11,12.5 C10,18 4,18 3,12.5Z'); fill(c, ell(7, 15.6, 2.4, 1.2), '#ff8290'); }
      else openMouth(c, 'M3,13 C6,11.5 10,11.5 12,13 C11,19 4,19 3,13Z');
    },
  },

  // Scallion pancake kid: scallion-leaf ponytail, pancake beret, golden top, always scrappy.
  scallion: {
    skin: SKIN, face: ROUND, sleeve: ['#f7cd66', '#cf9233'], fore: SKIN, cuff: ['#3f8440', '#2a5e34'], hand: SKIN, arm: [6, 4.8], fist: 5.8,
    pants: ['#4c8a5e', '#2f6143'], shin: SKIN, leg: [6.6, 4.6], shoe: ['#f0633a', '#b83c26'], trim: '#fff3df', shoeKind: 'sneaker', shoulder: 11, ownMouth: true,
    legDeco(c, jx, jy, fx, fy) {
      segment(c, fx - (fx - jx) * 0.3, fy - (fy - jy) * 0.3, 4.6, fx, fy, 4.4, ['#fff8ee', '#cfc0b2']);
      segment(c, jx - 1, jy - 1, 5.4, jx + 1, jy + 1, 5.4, ['#4c8a5e', '#2f6143']);
    },
    hairBack(c, t) {
      const w = Math.sin(t * 0.12) * 3;
      for (const [d, col] of [
        [`M-14,-20 C-22,-40 ${-30 + w},-45 ${-48 + w},-40 C${-36 + w},-36 -30,-28 -20,-12Z`, ['#5da845', '#3a7a36']],
        [`M-16,-16 C-32,-32 ${-44 + w},-28 ${-54 + w},-12 C${-40 + w},-18 -30,-12 -18,-6Z`, ['#7cc552', '#478b3d']],
        [`M-17,-12 C-34,-14 ${-40 + w},0 ${-44 + w},18 C${-34 + w},4 -27,2 -17,0Z`, ['#5da845', '#3a7a36']],
      ]) cel(c, d, ...col);
      cel(c, box(-28, -20, 12, 14, 5), '#f4fbe2', '#c6dca4');
      line(c, 'M-24,-19 v12', '#f0633a', 3.4);
      cel(c, 'M-23,-8 C-28,-32 27,-34 26,-4 C25,6 24,12 20,17 L14,12 L-12,16 L-18,20 C-22,12 -23,2 -23,-8Z', '#74bd4c', '#3f8440');
    },
    torso(c) {
      cel(c, 'M-12,-55 C-4,-58 7,-58 13,-55 C16,-46 15,-34 16,-23 C6,-19 -6,-19 -15,-23 C-14,-35 -16,-46 -12,-55Z', '#f7cd66', '#cf9233');
      line(c, 'M-5,-56 L4,-48 L12,-56 M4,-48 C6,-40 5,-30 5,-22', '#3f8440', 2.8);
      for (const y of [-43, -35]) { line(c, `M1,${y} h9`, '#3f8440', 2.4); fill(c, ell(5.5, y, 2), '#fff3df'); }
      cel(c, box(-15, -30, 32, 6, 2.5), '#3f8440', '#2a5e34', 2, -1.5, 1.9);
      cel(c, 'M-9,-28 L-16,-16 L-10,-18 L-7,-15 L-5,-27Z', '#3f8440', '#2a5e34', 1.5, -1, 1.8);
    },
    hair(c) {
      cel(c, 'M-22,2 C-30,-30 28,-36 26,0 L20,-10 L17,-3 L11,-13 L5,-9 L3,-15 L-7,-9 L-7,-14 L-14,-7 C-15,-2 -15,4 -18,10Z', '#80c855', '#478b3d');
      // pancake beret: flaky disc with scallion rings
      c.save(); c.translate(0, -25); c.rotate(-0.14);
      cel(c, bumpy([[-27, 1], [-21, -7], [-8, -12], [8, -12], [21, -8], [28, 0], [20, 6], [0, 8], [-19, 6]], 0.14), '#f3c870', '#bd7f2e', 2, -3);
      line(c, 'M-18,1 C-14,-8 8,-10 15,-3 C19,3 2,5 -4,2 C-9,-1 -1,-5 5,-2', '#c48934', 2);
      for (const [x, y] of [[-17, -3], [-4, -8], [13, -6], [19, 1], [-9, 4]]) line(c, ell(x, y, 2.4, 1.7), '#3f8440', 1.8);
      cel(c, 'M-2,-12 C-3,-18 4,-20 5,-12Z', '#7cc552', '#478b3d', 1, -1, 1.7);
      c.restore();
    },
    eyes(c) {
      EYE_X.forEach((x, i) => {
        const k = i ? 0.9 : 1;
        eye(c, x, 3, k, ['#2c6b34', '#9be05c'], { rx: 5.8, ry: 6.4 });
        lid(c, x, 3, 5.8 * k, 6.4, 0, 2.4);
      });
    },
    brows: { color: '#2a5e34', w: 2.5, calm: 'M-8,-7 L0,-9 M11,-9 L19,-7', fierce: 'M-9,-9 L1,-4.5 M20,-9 L10,-4.5' },
    mouth(c, mood) {
      if (mood === 'ouch' || mood === 'out') openMouth(c, 'M2,16 C3,10 11,10 12,16 Q7,14 2,16Z');
      else {
        openMouth(c, 'M0,12 L14,11.5 C13,21 2,21 0,12Z');
        fill(c, 'M2,12.6 L12.4,12.2 L12,15 L3,15.4Z', '#fff');
        line(c, 'M7.4,12.6 v2.8', '#8f2438', 2);
      }
      // sticking plaster and freckles
      c.save(); c.translate(20.5, 10); c.rotate(-0.45);
      cel(c, box(-5, -2.6, 10, 5.2, 2.4), '#f6d7a8', '#d9b07c', 1, -1, 1.3);
      c.restore();
      for (const [x, y] of [[-10, 10], [-7, 12.5], [-12, 13]]) fill(c, ell(x, y, 0.9), '#c9805c');
    },
  },
};

// The far arm uses only the shade colours, so it reads as being behind the body.
const flat = p => p && [p[1], p[1]];
for (const L of Object.values(LOOKS)) L.far = { ...L, sleeve: flat(L.sleeve), fore: flat(L.fore), cuff: flat(L.cuff), hand: flat(L.hand) };

function head(c, L, mood) {
  if (!L.hooded) cel(c, ell(-19, 5, 4.6, 6), ...L.skin);
  cel(c, L.face, ...L.skin, 3, -2);
  fill(c, ell(-10, 11, 4.4, 2.5), '#ff6f6148'); fill(c, ell(19, 11, 3, 2.5), '#ff6f6148');
  if (mood === 'out' || mood === 'ouch') hurtEyes(c, mood);
  else L.eyes(c, mood);
  L.hair(c);
  // brows and mouth go on top of hair and beard so expressions always read
  const B = L.brows, d = mood === 'fierce' ? B.fierce : mood === 'calm' ? B.calm : 'M-9,-6 L1,-9 M10,-9 L20,-6';
  line(c, d, B.color, B.w);
  // cutlet's mouth sits in a beard and scallion keeps freckles, so they draw their own
  if ((mood === 'ouch' || mood === 'out') && !L.ownMouth) openMouth(c, 'M2,17 C3,10.5 11,10.5 12,17 Q7,14 2,17Z');
  else L.mouth(c, mood);
  if (mood === 'ouch') cel(c, 'M29,-14 C34,-7 34,-2 29,-2 C24,-2 25,-7 29,-14Z', '#bfe8ff', '#7cc0ee', 1, -1, 1.6);
}

export function drawCharacter(c, kind, pose, t) {
  const L = LOOKS[kind], stance = L.stance || 1, sh = L.shoulder, up = L.tall || 0;
  let { af, ab } = pose, open = false;
  // Keep hands clear of the face, and let the resting back fist show behind the body.
  if (pose.mood === 'ouch' && (af[0] < 0 || af[1] < -55)) { af = [sh + 24, -38]; ab = [-sh - 20, -52]; open = true; }
  if (pose.mood !== 'ouch' && af[1] < -55 && af[0] < sh + 22) af = [sh + 22, af[1]];
  if (!open && af[1] < -75) af = [sh + 34, af[1] + 6]; // uppercuts pass in front of the face
  else if (!open && af[0] < sh + 14) af = [sh + 14, af[1]]; // wind-ups stop short of the mouth
  if (ab[0] === 10 && ab[1] === -40) ab = [-sh - 10, -35];
  else if (ab[0] === 20 && ab[1] === -44) { ab = [sh + 10, -42]; af = [sh + 17, -59]; } // guard
  if (L.mitt && af[1] > -55 && af[0] < 36) af = [36, af[1] + 4];

  const hip = -28 - up;
  leg(c, L, -6 * stance, hip, [pose.lb[0] * stance * 0.92, pose.lb[1]]);
  leg(c, L, 6 * stance, hip, [pose.lf[0] * stance * 0.92, pose.lf[1]]);
  c.save();
  c.translate(0, -28 - up + pose.bob); c.rotate(pose.lean); c.translate(0, 28);
  const hx = 3, hy = -78 + (L.headY || 0);
  L.back?.(c, t);
  c.save(); c.translate(hx, hy); L.hairBack?.(c, t); c.restore();
  // a hanging back arm folds its elbow inward, behind the body
  arm(c, L.far, -sh * 0.85, -49, ab, open, ab[1] > -45 && ab[0] < -sh ? -1 : 1);
  L.torso(c);
  c.save(); c.translate(hx, hy); head(c, L, pose.mood); c.restore();
  arm(c, L, sh * 0.85, -47, af, open);
  c.restore();
}
