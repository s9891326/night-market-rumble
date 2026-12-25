// The drawing kit behind every fighter and enemy: soft gradients, outlines tinted
// to match each part, rubber-hose limbs, round mitts and big glossy eyes.
// Units: feet at (0, 0), y up is negative, facing right, light from the upper right.
const cache = new Map();
export const P = d => { if (typeof d !== 'string') return d; let p = cache.get(d); if (!p) cache.set(d, p = new Path2D(d)); return p; };
export const ell = (x, y, a, b = a, r = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, r, 0, 7); return p; };
export const box = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
export const fill = (c, d, color) => { c.fillStyle = color; c.fill(P(d)); };
export const line = (c, d, color, w) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(P(d)); };
export const at = (c, x, y, a, draw) => { c.save(); c.translate(x, y); if (a) c.rotate(a); draw(); c.restore(); };
export const INK = '#3a1f3d';

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
// One colour becomes [light, main, shade, outline].
export const pal = (main, shade = mix(main, '#5b2a78', 0.34), light = mix(main, '#fff4d6', 0.42)) => [light, main, shade, mix(shade, '#2a1034', 0.68)];
const dimmed = new Map();
export const far = p => { let q = dimmed.get(p); if (!q) dimmed.set(p, q = p.map((v, i) => (i === 3 ? v : mix(v, '#3d2566', 0.3)))); return q; };

// Gradient fill from y0 (light) to y1 (shade), a lit rim inside the edge, then the outline.
export function cel(c, d, p, y0, y1, lw = 2.2, rim = 0.55, cx = 0) {
  const path = P(d), g = c.createLinearGradient(cx + (y1 - y0) * 0.22, y0, cx - (y1 - y0) * 0.22, y1);
  g.addColorStop(0, p[0]); g.addColorStop(0.38, p[1]); g.addColorStop(1, p[2]);
  fill(c, path, g);
  if (rim && y1 - y0 > 17) { // too small to see on little parts, and clipping is slow
    c.save(); c.clip(path); c.globalAlpha *= rim; c.translate(-1.7, 2.3);
    line(c, path, p[0], 2.4); c.restore();
  }
  if (lw) line(c, path, p[3], lw);
}
export const ball = (c, x, y, r, p, lw = 2, r2 = r) => cel(c, ell(x, y, r, r2), p, y - r2, y + r2, lw, 0.55, x);
export const shine = (c, x, y, a, b, r = -0.5, alpha = 0.85) => { c.save(); c.globalAlpha *= alpha; fill(c, ell(x, y, a, b, r), '#fff'); c.restore(); };

// A closed lumpy outline that bulges outward between clockwise points.
export function bumpy(pts, puff = 0.3) {
  const p = new Path2D(); p.moveTo(...pts[0]);
  pts.forEach(([x, y], i) => {
    const [u, v] = pts[(i + 1) % pts.length];
    p.quadraticCurveTo((x + u) / 2 + (v - y) * puff * 1.6, (y + v) / 2 - (u - x) * puff * 1.6, u, v);
  });
  p.closePath(); return p;
}
// The same thing around an ellipse, with n bumps.
export const fluffy = (x, y, a, b, n, puff = 0.32, turn = 0) =>
  bumpy(Array.from({ length: n }, (_, i) => { const q = turn + i / n * Math.PI * 2; return [x + Math.cos(q) * a, y + Math.sin(q) * b]; }), puff);

// ---------------------------------------------------------------- limbs
// A bendy limb. Returns the angle it ends at.
export function hose(c, x1, y1, x2, y2, bend, w, p) {
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
  const mx = (x1 + x2) / 2 - dy / d * bend, my = (y1 + y2) / 2 + dx / d * bend;
  const q = new Path2D(); q.moveTo(x1, y1); q.quadraticCurveTo(mx, my, x2, y2);
  line(c, q, p[3], w + 4); line(c, q, p[2], w);
  c.save(); c.translate(0.5, -w * 0.12); line(c, q, p[1], w * 0.74);
  c.translate(0.4, -w * 0.13); c.globalAlpha *= 0.7; line(c, q, p[0], w * 0.24); c.restore();
  return Math.atan2(y2 - my, x2 - mx);
}

export function mitt(c, x, y, a, r, p, open, clenched) {
  at(c, x, y, a, () => {
    if (open) {
      for (const q of [-0.85, 0, 0.85]) ball(c, Math.cos(q) * r * 0.95, Math.sin(q) * r * 1.1, r * 0.46, p, 1.9);
      ball(c, 0, 0, r, p, 2.1, r * 0.94); return;
    }
    if (!clenched) { ball(c, r * 0.25, -r * 0.72, r * 0.44, p, 1.9); ball(c, 0, 0, r, p, 2.1, r * 0.94); return; }
    // a cartoon fist: three curled fingers in front, the thumb folded over them
    cel(c, box(-r * 0.95, -r * 0.95, r * 1.5, r * 1.9, r * 0.6), p, -r, r, 2);
    for (const q of [0.62, 0, -0.62]) cel(c, box(r * 0.02, r * (q - 0.36), r * 1.05, r * 0.7, r * 0.34), p, r * (q - 0.5), r * (q + 0.5), 1.6, 0.4);
    cel(c, box(-r * 0.55, -r * 0.2, r * 1.15, r * 0.62, r * 0.3), p, -r * 0.3, r * 0.5, 1.6, 0.4);
  });
}

const SHOE = 'M-8,-8 C-10,0 -10,6 -6,6 L10,6 C16,6 16,-2 9,-4 C5,-5 4,-7 4,-9Z';
export function shoe(c, L) {
  cel(c, SHOE, L.shoe, -9, 6);
  line(c, 'M-6.6,4 H11.4', L.sole || '#fff6e8', 2.6);
  if (L.lace) line(c, 'M2,-5.4 l3.6,2', L.lace, 1.8);
}

// ---------------------------------------------------------------- faces
function eye(c, x, y, k, F, squint) {
  const rx = F.rx * k, ry = F.ry, ink = F.ink || INK, e = ell(x, y, rx, ry);
  c.save();
  if (squint) { const q = new Path2D(squint(x, y, rx, ry)); c.clip(q); }
  fill(c, e, '#fff');
  c.save(); c.clip(e);
  const g = c.createLinearGradient(0, y - ry, 0, y + ry);
  g.addColorStop(0, mix(F.iris[0], '#1c0d2b', 0.45)); g.addColorStop(0.45, F.iris[0]); g.addColorStop(1, F.iris[1]);
  fill(c, ell(x + 0.9, y + 0.5, rx * 0.86, ry * 0.94), g);
  fill(c, ell(x + 1.1, y - ry * 0.02, rx * 0.42, ry * 0.46), '#1c0d2b');
  c.globalAlpha = 0.75; fill(c, ell(x + 1, y + ry * 0.62, rx * 0.5, ry * 0.2), '#ffffff'); c.globalAlpha = 1;
  fill(c, ell(x + rx * 0.4, y - ry * 0.42, rx * 0.36, ry * 0.3), '#fff');
  fill(c, ell(x - rx * 0.36, y + ry * 0.3, rx * 0.16), '#fff');
  c.restore();
  if (F.ring) line(c, e, ink, F.ring);
  c.restore();
}

// F: x [near, far], y, rx, ry, iris [top, bottom], ink, style, brow, lash.
export function eyes(c, F, mood) {
  const ink = F.ink || INK;
  if (mood === 'ouch' || mood === 'out') {
    F.x.forEach((x, i) => {
      const s = F.ry * 0.62, y = F.y + 1;
      if (mood === 'out') line(c, `M${x - s},${y - s} L${x + s},${y + s} M${x + s},${y - s} L${x - s},${y + s}`, F.hurt || ink, 2.9);
      else line(c, i ? `M${x + s},${y - s} L${x - s},${y} L${x + s},${y + s}` : `M${x - s},${y - s} L${x + s},${y} L${x - s},${y + s}`, F.hurt || ink, 2.9);
    });
  } else F.x.forEach((x, i) => {
    const k = i ? 0.88 : 1, { rx, ry, y } = F, w = rx * k, m = i ? -1 : 1, style = mood === 'fierce' ? 'sharp' : F.style;
    if (style === 'happy') { line(c, `M${x - w},${y + 2} Q${x},${y - ry * 1.15} ${x + w},${y + 2}`, ink, 3.2); return; }
    if (style === 'sleepy') {
      eye(c, x, y, k, F, (q, r, s, u) => `M${q - s - 3},${r - u * 0.22} H${q + s + 3} V${r + u + 3} H${q - s - 3}Z`);
      line(c, `M${x - w - 1},${y - ry * 0.22} Q${x},${y - ry * 0.36} ${x + w + 1},${y - ry * 0.22}`, ink, 3.2); return;
    }
    if (style === 'sharp') {
      const hi = y - ry * 0.86, lo = y - ry * 0.34, l = m > 0 ? hi : lo, r = m > 0 ? lo : hi;
      eye(c, x, y, k, F, (q, _, s, u) => `M${q - s - 3},${l} L${q + s + 3},${r} V${y + u + 3} H${q - s - 3}Z`);
      line(c, `M${x - w - 1},${l + 0.6} L${x + w + 1},${r + 0.6}`, ink, 3.3); return;
    }
    eye(c, x, y, k, F);
    line(c, `M${x - w - 0.6},${y - ry * 0.25} C${x - w * 0.8},${y - ry * 1.28} ${x + w * 0.8},${y - ry * 1.28} ${x + w + 0.6},${y - ry * 0.25}`, ink, 2.9);
    if (F.lash) line(c, i ? `M${x + w},${y - ry * 0.5} l3.4,-2.6` : `M${x - w},${y - ry * 0.5} l-3.4,-2.6 M${x - w - 0.6},${y - ry * 0.1} l-3.2,-0.4`, ink, 2);
  });
}

export function brows(c, F, mood) {
  if (!F.brow) return;
  const [a, b] = F.x;
  const y = F.y - F.ry - 4.5, w = F.rx * 0.85;
  const d = mood === 'fierce' ? `M${a - w},${y - 1.5} L${a + w},${y + 3.4} M${b - w},${y + 3.4} L${b + w},${y - 1.5}`
    : mood === 'calm' ? `M${a - w},${y + 0.6} Q${a},${y - 2.6} ${a + w},${y} M${b - w},${y} Q${b},${y - 2.6} ${b + w},${y + 0.6}`
    : `M${a - w},${y + 2.4} L${a + w},${y - 1.6} M${b - w},${y - 1.6} L${b + w},${y + 2.4}`;
  line(c, d, F.brow, F.browW || 2.8);
}

export function blush(c, F, y = F.y + F.ry + 1, color = '#ff5f74') {
  for (const [x, w] of [[F.x[0] - F.rx - 1.5, 6], [F.x[1] + F.rx - 0.5, 4.6]]) {
    const g = c.createRadialGradient(x, y, 0, x, y, w); g.addColorStop(0, color + '9c'); g.addColorStop(1, color + '00');
    fill(c, ell(x, y, w, w * 0.72), g);
  }
}

// An open mouth with a tongue. `teeth` is an extra path drawn in white.
export function maw(c, d, y, tongue = true, teeth) {
  const p = P(d), g = c.createLinearGradient(0, y - 5, 0, y + 6); g.addColorStop(0, '#6d1738'); g.addColorStop(1, '#a92b4b');
  fill(c, p, g); c.save(); c.clip(p);
  if (tongue) fill(c, ell(tongue === true ? 6 : tongue, y + 6.5, 6.5, 4.6), '#ff8c98');
  if (teeth) fill(c, teeth, '#fffdf4');
  c.restore(); line(c, p, INK, 2);
}
export const hurtMouth = (c, x, y, w = 5) => maw(c, new Path2D(`M${x - w},${y + 4} C${x - w},${y - 5} ${x + w},${y - 5} ${x + w},${y + 4} Q${x},${y + 0.5} ${x - w},${y + 4}Z`), y, false);

// ---------------------------------------------------------------- the rig
// L: hip y, legX, stance, legW, armW, fist, sh [x, y], push (extra reach for wide
// bodies), reachY, headAt, plus the parts: back, hairBack, body, head, tool.
export function rig(c, L, pose, t) {
  const { mood } = pose, [sx, sy] = L.sh, push = L.push || 0;
  let { af, ab, lf, lb } = pose, open = false;
  const resting = ab[0] === 10 && ab[1] === -40, guard = ab[0] === 20 && ab[1] === -44, slam = ab[0] === -28 && pose.cell === 5;
  const lower = ([x, y]) => [x, sy + 7 + (y + 44) * 0.85];
  af = lower(af); ab = lower(ab);
  if (mood === 'out') { af = [sx + 20 + push, sy - 10]; ab = [-sx - 18 - push, sy - 6]; open = true; }
  else if (mood === 'ouch') { af = [sx + 22 + push, sy - 4]; ab = [-sx - 18 - push, sy - 12]; open = true; }
  else {
    if (slam) { // both fists up, then down
      const y = pose.lean > 0.04 ? -12 : pose.lean < -0.02 ? sy - 44 : sy - 4;
      af = [sx + 24 + push, y]; ab = [-sx - 20 - push, y];
    } else {
      af = [Math.max(af[0] + push, sx + 12 + push * 0.5), af[1]];
      if (af[1] < sy - 12) af[0] = Math.max(af[0], sx + 26 + push);
      if (resting) ab = [-sx - 9 - push * 0.6, sy + 15];
      else if (guard) { af = [sx + 19 + push, sy - 6]; ab = [sx + 12 + push, sy + 8]; }
      else if (ab[0] > 0) ab = [ab[0] + push, ab[1]];
      else ab = [Math.min(ab[0] - push, -sx - 10 - push), ab[1]];
    }
  }
  const S = L.stance || 1, kick = lf[1] < -18;
  const leg = (x, [tx, ty], p, front) => {
    const up = kick && front, fx = tx * S * (up ? 1.05 : 0.88), fy = ty * (up ? 0.92 : 1) - 6;
    hose(c, x, L.hip, fx, fy - 3, up ? -2 : -3, L.legW, front ? L.legs : far(L.legs));
    at(c, fx, fy, up ? -0.95 : ty < -2 ? 0.18 : 0, () => {
      c.scale(L.foot || 1, L.foot || 1); c.translate(0, L.foot ? 6 / L.foot - 6 : 0);
      (L.drawShoe || shoe)(c, front ? L : L.dark);
    });
  };
  L.dark ??= { ...L, shoe: far(L.shoe), sole: '#b8a6c4' };
  const lx = L.legX * S;
  if (!L.floats) { leg(-lx, lb, L.legs, false); if (!L.kickOver || !kick) leg(lx, lf, L.legs, true); }
  c.save();
  c.translate(0, L.hip + pose.bob); c.rotate(pose.lean * (L.sway ?? 0.9)); c.translate(0, -L.hip);
  if (L.floats) c.translate(0, mood === 'out' ? 6 : L.floats + Math.sin(t * 0.1) * 3);
  const breathe = mood === 'calm' ? Math.sin(t * 0.12) * 0.012 : 0;
  const head = fn => { if (!L.headAt || !fn) return; at(c, L.headAt[0], L.headAt[1], breathe * 2, () => fn(c, mood, t)); };
  const arm = (x, y, tg, front) => {
    const q = front ? x => x : far, reach = Math.max(0, Math.min(1, (Math.hypot(tg[0] - x, tg[1] - y) - 30 - push * 0.4) / 14));
    const bend = tg[1] < y - 20 ? (front ? 5 : -5) : front ? (tg[0] - x > 34 ? -1 : -7) : tg[0] < x ? 6 : -4;
    const a = hose(c, x, y, tg[0], tg[1], bend * (L.bend || 1), L.armW, q(L.sleeve));
    if (L.cuff) { const u = Math.cos(a), v = Math.sin(a), r = L.fist * 0.8; hose(c, tg[0] - u * r * 1.05, tg[1] - v * r * 1.05, tg[0] - u * r * 0.6, tg[1] - v * r * 0.6, 0, L.armW * 1.18, q(L.cuff)); }
    if (reach > 0.7 && front) line(c, `M${tg[0] - 10},${tg[1] - L.fist - 5} h-14 M${tg[0] - 14},${tg[1] + L.fist + 5} h-12`, '#ffffffb0', 2.4);
    if (L.tool && !open) at(c, tg[0], tg[1], front ? a - 0.5 : Math.PI - 0.6, () => L.tool(c, front));
    mitt(c, tg[0], tg[1], a, L.fist * (1 + (front ? reach * 0.28 : 0)), q(L.hand), open, L.fist >= 10 || (mood === 'fierce' && (guard || reach > 0.4)));
  };
  L.back?.(c, mood, t);
  head(L.hairBack);
  arm(-sx * 0.85, sy, ab, false);
  c.save(); c.translate(0, L.hip); c.scale(1 - breathe, 1 + breathe); c.translate(0, -L.hip); L.body(c, mood, t); c.restore();
  head(L.head);
  arm(sx * 0.9, sy + 2, af, true);
  L.over?.(c, mood, t);
  c.restore();
  if (!L.floats && L.kickOver && kick) leg(lx, lf, L.legs, true);
}
