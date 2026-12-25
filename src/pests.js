// Computer-only opponents, drawn with the same kit as the fighters: round,
// mischievous little nuisances and four big bosses.
import { P, ell, box, fill, line, at, INK, pal, far, cel, ball, shine, bumpy, fluffy, hose, eyes, brows, blush, maw, hurtMouth, rig } from './toon.js';

const hurting = m => m === 'ouch' || m === 'out';
const RED = pal('#f0503f', '#a92444'), GOLD = pal('#ffcf45', '#dd8527', '#fff3b0'), CREAM = pal('#fff0d2', '#d9b59c'), PINK = pal('#ffa9b4', '#d9647f'), STEEL = pal('#b9c9d6', '#6d7da3', '#f4fbff');
const mouthFor = (c, m, x, y, w = 7) => {
  if (hurting(m)) hurtMouth(c, x, y + 2, w * 0.8);
  else if (m === 'fierce') maw(c, new Path2D(`M${x - w},${y - 2} L${x + w},${y - 2.6} C${x + w},${y + 8} ${x - w},${y + 8.6} ${x - w},${y - 2}Z`), y, x, new Path2D(`M${x - w + 1.4},${y - 3} l2.4,5 l2.6,-5Z M${x + w - 6.4},${y - 3} l2.4,5 l2.6,-5Z`));
  else { line(c, new Path2D(`M${x - w},${y} Q${x + 1},${y + 6} ${x + w},${y - 1}`), INK, 2.3); fill(c, new Path2D(`M${x + 1},${y + 2.8} l4.4,-1 l-1.4,4.4Z`), '#fff'); line(c, new Path2D(`M${x + 1},${y + 2.8} l3,3.4 l1.4,-4.4`), INK, 1.2); }
};
const flame = (c, x, y, w, h, s, color, edge) => {
  const p = new Path2D(`M${x - w},${y} C${x - w * 1.4},${y - h * 0.45} ${x - w * 0.1 + s * 0.3},${y - h * 0.55} ${x + s},${y - h} C${x + s * 0.3 + w * 0.2},${y - h * 0.6} ${x + w * 1.5},${y - h * 0.4} ${x + w},${y}Z`);
  if (edge) line(c, p, edge, 5); fill(c, p, color);
};

// ---------------------------------------------------------------- the small fry
const SHELL = pal('#b5603a', '#65283c', '#f0a566'), TANF = pal('#ffd08a', '#dc8f56', '#fff0c0');
const roach = {
  hip: -16, legX: 6, legW: 6, armW: 7, fist: 6.4, sh: [14, -41], headAt: [2, -66], sleeve: SHELL, cuff: RED, hand: TANF, legs: SHELL, shoe: GOLD, sole: '#fff6e0',
  eye: { x: [-6, 15], y: 4, rx: 7, ry: 8, iris: ['#5b2338', '#d9743c'], style: 'sleepy', ring: 1.8, brow: '#5a2233', browW: 3.4 },
  back(c) {
    cel(c, 'M-4,-54 C-30,-54 -39,-28 -33,-7 C-24,-6 -14,-14 -8,-24Z', SHELL, -54, -6); line(c, 'M-9,-46 C-22,-40 -28,-26 -28,-14', '#ffc58a', 2.4);
  },
  body(c) {
    cel(c, 'M-14,-50 C-4,-54 8,-54 15,-50 C20,-38 19,-24 13,-15 C5,-11 -6,-11 -13,-15 C-19,-26 -19,-38 -14,-50Z', TANF, -52, -11);
    line(c, 'M-15,-36 Q2,-31 17,-36 M-15,-26 Q2,-21 16,-26', '#c97a48', 2);
    for (const d of ['M-14,-51 L-4,-52 C-7,-40 -8,-28 -7,-17 L-15,-17 C-20,-28 -19,-40 -14,-51Z', 'M15,-51 L9,-52 C12,-40 13,-28 11,-17 L15,-18 C21,-28 20,-40 15,-51Z']) cel(c, d, pal('#6a4b86', '#3b2558'), -52, -16, 2);
    for (const y of [-40, -30]) fill(c, ell(-12, y, 1.8), '#ffe08a');
  },
  head(c, m, t) {
    const w = Math.sin(t * 0.13) * 3, up = m === 'fierce' ? 14 : m === 'out' ? -10 : 0;
    for (const [x, s] of [[-7, -1], [12, 1]]) {
      const ex = x + s * 21 + up + w, ey = m === 'out' ? -26 : -46, p = new Path2D(`M${x},-22 C${x},-42 ${ex - s * 8},${ey - 8} ${ex},${ey}`);
      line(c, p, SHELL[3], 5); line(c, p, '#d98a52', 2); ball(c, ex, ey, 4.4, GOLD, 1.8);
    }
    ball(c, 2, -1, 29, SHELL, 2.3, 26);
    cel(c, 'M-20,2 C-22,-15 -2,-17 5,-8 C12,-17 31,-14 29,3 C27,18 17,23 4,23 C-9,23 -19,16 -20,2Z', TANF, -14, 24, 1.8);
    cel(c, 'M-26,-10 L-41,-15 L-34,-7 L-41,1 L-25,-3Z', RED, -14, 2, 1.8);
    cel(c, 'M-26,-12 C-8,-23 14,-24 30,-12 L30.6,-5 C14,-16 -8,-15 -27,-4Z', RED, -22, -3, 2); shine(c, 14, -16, 5, 1.6, 0.3, 0.6);
    blush(c, roach.eye); eyes(c, roach.eye, m); brows(c, { ...roach.eye, y: 6 }, m === 'fierce' ? m : 'none'); mouthFor(c, m, 5, 14.6);
  },
};

const FUR = pal('#b3a8c6', '#6f5f94', '#ece6fa'), SNOUT = pal('#f3eaf4', '#c4aac6');
const mouse = (c, fur, inner, y = 0) => { for (const [x, r] of [[23, 13], [-21, 17]]) { ball(c, x, -24 + y, r, fur, 2.3); ball(c, x + 1.5, -22 + y, r * 0.62, inner, 0); } };
const tail = (c, t, p, k = 1) => {
  const w = Math.sin(t * 0.11) * 5, q = new Path2D(`M-10,-20 C-24,-4 ${-50 * k},-2 ${-52 * k},-22 C${-54 * k},-38 ${-42 * k + w},-42 ${-38 * k + w},-34`);
  line(c, q, p[3], 9.5 * k); line(c, q, p[2], 5.6 * k); c.save(); c.translate(0.6, -0.8); line(c, q, p[0], 2.4 * k); c.restore();
};
const rat = {
  hip: -17, legX: 7, legW: 9, armW: 9, fist: 7.2, sh: [15, -42], headAt: [2, -67], sleeve: FUR, cuff: CREAM, hand: PINK, legs: pal('#4f86b8', '#2c4a86'), shoe: PINK, sole: '#c4607a',
  eye: { x: [-5, 15], y: 0, rx: 6.4, ry: 7.4, iris: ['#7a2f5a', '#ff9f6b'], style: 'sleepy', ring: 1.6, brow: '#54407a', browW: 3.4 },
  back(c, m, t) { tail(c, t, PINK); },
  body(c) {
    cel(c, 'M-15,-51 C-5,-55 8,-55 16,-51 C22,-38 21,-24 16,-15 C6,-11 -7,-11 -15,-15 C-20,-26 -20,-38 -15,-51Z', FUR, -54, -11);
    fill(c, ell(4, -34, 10, 14), '#f7eef8');
    cel(c, 'M-18,-25 L19,-25 L18,-14 C8,-9 -8,-9 -17,-14Z', pal('#4f86b8', '#2c4a86'), -25, -10, 2); cel(c, box(-13, -22, 8, 7, 2), GOLD, -22, -15, 1.4);
    line(c, 'M-10,-25 L-11,-50 M14,-25 L14,-50', '#2c4a86', 5.4); line(c, 'M-10,-25 L-11,-50 M14,-25 L14,-50', '#5f9ad0', 2.8);
  },
  head(c, m) {
    mouse(c, FUR, PINK);
    cel(c, 'M-26,0 C-27,-28 27,-28 29,-1 C34,2 41,4 41,9 C41,15 33,17 28,17 C21,25 6,26 -4,24 C-18,22 -26,13 -26,0Z', FUR, -24, 26);
    cel(c, 'M6,11 C12,2 34,1 41,8 C41,15 34,17 28,17 C22,23 12,24 6,21 C3,18 4,14 6,11Z', SNOUT, 2, 24, 0);
    ball(c, 40, 7, 5, PINK, 1.9); shine(c, 41.4, 5, 1.6, 1.1);
    cel(c, 'M-10,-24 L-6,-34 L0,-27 L5,-36 L8,-26 L15,-31 L13,-21Z', FUR, -35, -20, 1.8, 0);
    line(c, 'M-10,12 l-12,-2 M-10,15 l-11,3', '#6f5f94', 1.4);
    blush(c, { ...rat.eye, x: [-5, 12] }, 9); eyes(c, rat.eye, m); brows(c, rat.eye, m);
    if (hurting(m)) hurtMouth(c, 20, 19, 5);
    else { if (m === 'fierce') maw(c, 'M9,16 L31,14.6 C30,27 12,28 9,16Z', 18, 20); else line(c, 'M11,17 Q21,21 31,15', INK, 2.1); const p = P('M18,16.6 L28,15.8 L27.4,23.6 L19,24Z'); fill(c, p, '#fffbe6'); line(c, p, INK, 1.5); line(c, 'M23,16.4 v7', INK, 1.2); }
  },
};

const SK = pal('#6fc0c9', '#33688f', '#c9fbf1'), WING = ['#f4feff', '#cfeeff', '#a9c9ff', '#5a7fc0'];
const wings = (c, t, near) => { for (const [a, s] of near ? [[0.5, 1]] : [[1.05, 1.1], [0.15, 0.8]]) at(c, -8, -50, a + Math.sin(t * 1.9) * 0.28, () => { c.scale(s, s); c.globalAlpha *= 0.75; cel(c, 'M0,0 C-12,-18 -40,-20 -44,-6 C-46,8 -18,12 0,0Z', WING, -18, 10, 1.7); line(c, 'M-4,-1 Q-22,-8 -36,-7 M-10,2 Q-22,3 -30,1', '#7fa6dc', 1.2); }); };
const skeeter = {
  hip: -24, legX: 5, legW: 4, armW: 5.4, fist: 6, floats: -10, sh: [12, -44], headAt: [3, -69], sleeve: SK, hand: pal('#ffffff', '#bccbe8'), legs: SK, shoe: RED,
  eye: { x: [-7, 14], y: 0, rx: 8.4, ry: 9.4, iris: ['#b3271f', '#ffb545'], ring: 2, style: 'sharp' },
  back(c, m, t) {
    wings(c, t, false);
    for (const [x, o] of [[-4, 0], [5, 1.3]]) { const s = Math.sin(t * 0.12 + o) * 3; hose(c, x, -25, x + 3 + s, -7, 5, 3.6, far(SK)); ball(c, x + 5 + s, -6, 4.4, far(RED), 1.7, 3.4); }
    const sac = P('M0,-44 C-16,-52 -40,-42 -42,-26 C-43,-14 -34,-7 -23,-9 C-8,-11 6,-20 8,-32Z'); // full of someone's dinner
    cel(c, sac, pal('#ff6d76', '#ad2350', '#ffc0b8'), -48, -8);
    c.save(); c.clip(sac); line(c, 'M-15,-52 Q-9,-32 -17,-6 M-29,-50 Q-23,-30 -32,-4', '#7a1b46', 5); c.restore(); line(c, sac, '#5a1238', 2.2); shine(c, -20, -38, 5, 2.6, -0.3, 0.7);
  },
  body(c) { ball(c, 2, -38, 14, SK, 2.1, 16); cel(c, 'M-13,-48 C-4,-42 10,-42 18,-49 L16,-41 C9,-36 -4,-36 -12,-41Z', RED, -49, -37, 1.8); cel(c, 'M-9,-42 L-20,-33 L-11,-34 L-7,-29Z', RED, -42, -29, 1.7); },
  over(c, m, t) { wings(c, t, true); },
  head(c, m, t) {
    for (const [x, u] of [[-6, -20], [9, 24]]) { const p = new Path2D(`M${x},-19 Q${x},-36 ${u},-37`); line(c, p, SK[3], 3.4); ball(c, u, -37, 3, GOLD, 1.5); }
    const b = m === 'out' ? 16 : m === 'ouch' ? -8 : Math.sin(t * 0.09) * 1.5;
    cel(c, new Path2D(`M18,3 Q36,4 58,${13 + b} Q36,15 17,13Z`), pal('#ffffff', '#a9b8d8'), 3, 15, 2);
    ball(c, 2, 0, 25, SK, 2.3, 22);
    eyes(c, skeeter.eye, m); blush(c, skeeter.eye, 13);
    if (hurting(m)) hurtMouth(c, 3, 15, 4); else maw(c, 'M-4,13.6 Q3,16.6 11,13.6 C10,20 -2,20 -4,13.6Z', 14, 3, 'M-1,13 h4 l-2,3.8Z M5,13 h4 l-2,3.8Z');
    cel(c, 'M-22,-10 C-22,-29 24,-31 26,-12 C12,-19 -8,-18 -22,-10Z', RED, -26, -9, 2.1); cel(c, 'M15,-16 C28,-19 36,-13 38,-8 C30,-10 22,-10 16,-11Z', far(RED), -18, -8, 2);
  },
};

// The red, white and blue market bag, back from the dead.
const FILM = ['#ffffff', '#eef6ff', '#a9bfe8', '#54619c'];
const BAG = P('M-27,-79 C-14,-73 16,-73 29,-79 C33,-60 35,-42 32,-24 L24,-17 L17,-25 L9,-15 L1,-24 L-7,-15 L-15,-25 L-22,-17 L-30,-24 C-33,-42 -32,-60 -27,-79Z');
const bag = {
  hip: -30, legX: 0, legW: 0, armW: 7.5, fist: 6.6, floats: -8, sh: [24, -47], push: 10, sway: 1.1, sleeve: FILM, hand: FILM, legs: FILM, shoe: FILM,
  eye: { x: [-8, 15], y: -53, rx: 7, ry: 9, iris: ['#3d2f8f', '#8fe9ff'], brow: null },
  back(c, m, t) {
    const w = Math.sin(t * 0.14) * 3, d = m === 'out' ? 18 : m === 'ouch' ? 10 : 0;
    for (const x of [-14, 16]) { const q = new Path2D(`M${x - 7},-74 C${x - 11 + w},${-108 + d} ${x + 11 + w},${-108 + d} ${x + 7},-74`); line(c, q, FILM[3], 9.6); line(c, q, FILM[2], 6); c.save(); c.translate(0.8, -0.8); line(c, q, '#ffffff', 3.4); c.restore(); }
  },
  body(c, m, t) {
    cel(c, BAG, FILM, -80, -14, 0);
    c.save(); c.clip(BAG); c.globalAlpha = 0.85;
    for (const [x, col] of [[-27, '#ff6a72'], [-20, '#5c8cf0'], [24, '#5c8cf0'], [31, '#ff6a72']]) line(c, new Path2D(`M${x},-82 Q${x * 1.12},-46 ${x * 1.06},-10`), col, 4);
    c.globalAlpha = 0.5; line(c, 'M-12,-72 q4,8 1,15 M19,-72 q-5,6 -2,13 M-4,-20 q3,-8 0,-13 M12,-22 q-2,-8 2,-12', '#8fa4dc', 2);
    c.restore(); line(c, BAG, FILM[3], 2.4); line(c, 'M-26,-78 C-14,-72 16,-72 28,-78', FILM[3], 2);
    eyes(c, bag.eye, m); blush(c, bag.eye, -42, '#ff7fa8');
    if (hurting(m)) hurtMouth(c, 4, -37, 6);
    else if (m === 'fierce') maw(c, 'M-10,-42 Q4,-38 18,-43 C18,-25 -8,-24 -10,-42Z', -36, 4, 'M-8,-43 l4,7 l4,-6Z M6,-42 l4,6.4 l5,-8Z');
    else maw(c, 'M-2,-40 Q4,-38 10,-40 C11,-29 -3,-29 -2,-40Z', -37, 4);
  },
};

const MOULD = pal('#a6d95a', '#55944a', '#ecffb0');
const TIN = P('M-25,-71 C-12,-64 14,-64 27,-71 L27,-24 C14,-14 -12,-14 -25,-24Z');
const can = {
  hip: -19, legX: 9, legW: 9, armW: 9, fist: 8, sh: [23, -42], push: 9, sleeve: MOULD, cuff: STEEL, hand: MOULD, legs: MOULD, shoe: pal('#8a5fa8', '#4b2f72'),
  eye: { x: [-8, 15], y: -53, rx: 7, ry: 7.8, iris: ['#7a4a12', '#ffd24a'], style: 'sleepy', ring: 1.6, brow: '#4b567f', browW: 4 },
  back(c) {
    at(c, -16, -76, -0.35, () => { const p = new Path2D(); for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.283, r = i % 2 ? 19 : 22; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, -16 + Math.sin(a) * r * 0.92); } cel(c, p, STEEL, -38, 6); line(c, ell(0, -16, 13, 12), '#8a9abf', 1.8); line(c, ell(0, -14, 4, 5), '#5f6d96', 2); });
  },
  body(c, m, t) {
    ball(c, 1, -71, 26, far(STEEL), 2.2, 8);
    cel(c, bumpy([[-20, -70], [-16, -80], [-5, -84], [7, -83], [17, -80], [22, -71], [1, -66]], 0.3), MOULD, -88, -66, 2);
    for (const [x, y, r] of [[-9, -79, 2.4], [5, -83, 3], [14, -76, 2]]) fill(c, ell(x, y, r), '#f0ffc0');
    cel(c, TIN, STEEL, -72, -14, 0);
    c.save(); c.clip(TIN);
    cel(c, 'M-28,-38 C-12,-30 14,-30 30,-38 L30,-20 C14,-10 -12,-10 -28,-20Z', pal('#ff9a45', '#c94a45', '#ffd88a'), -38, -12, 2);
    line(c, 'M-7,-25 H12 M-3,-29 v8 M2,-30 v10 M7,-29 v8 M12,-25 l5,-4 v8Z', '#fff4dc', 2); ball(c, -9, -25, 3.6, CREAM, 0); // yesterday's fish
    c.restore(); line(c, TIN, STEEL[3], 2.4); line(c, 'M-24,-66 C-12,-59 14,-59 26,-66', '#7f8fb8', 1.8); line(c, 'M20,-60 V-42', '#ffffff', 3.4);
    cel(c, 'M-22,-70 C-16,-66 -10,-66 -8,-66 C-8,-58 -14,-58 -14,-62 C-14,-54 -21,-54 -21,-62Z', MOULD, -70, -54, 1.7);
    blush(c, can.eye, -44); eyes(c, can.eye, m); brows(c, can.eye, m);
    if (hurting(m)) hurtMouth(c, 4, -42, 5); else if (m === 'fierce') maw(c, 'M-5,-44 L14,-45 C13,-35 -4,-34 -5,-44Z', -42, 5, 'M-3,-45 h5 l-2.4,4.6Z M7,-46 h5 l-2.4,4.6Z'); else line(c, 'M-1,-41 q5,-3.4 11,0', INK, 2.3);
  },
};

// ---------------------------------------------------------------- bosses
const OIL = pal('#e2c93a', '#8a7a1c', '#fff79a'), TEALB = pal('#4fa39a', '#234e6b', '#a5e6cf'), IRON = pal('#75689a', '#3a2c5e', '#b9aee0');
const BARREL = P('M-34,-92 C-14,-99 18,-99 38,-92 C46,-68 46,-42 38,-18 C18,-9 -14,-9 -34,-18 C-43,-42 -43,-68 -34,-92Z');
const drum = {
  hip: -20, legX: 16, legW: 15, armW: 15, fist: 13, foot: 1.35, sh: [38, -52], push: 22, sway: 0.6, sleeve: OIL, cuff: IRON, hand: IRON, legs: OIL, shoe: IRON, sole: '#2c1f49',
  eye: { x: [-10, 20], y: -59, rx: 8.6, ry: 9.4, iris: ['#b32a1a', '#ffc23a'], style: 'sharp', ring: 2.2, brow: '#2b1d47', browW: 6 },
  body(c, m, t) {
    ball(c, 2, -93, 36, far(IRON), 2.6, 9);
    const k = Math.sin(t * 0.08) * 1.5;
    cel(c, bumpy([[-28, -92], [-22, -103 + k], [-8, -108 - k], [9, -109 + k], [23, -104], [32, -93], [2, -88]], 0.28), OIL, -114, -88, 2.4);
    cel(c, BARREL, TEALB, -96, -10, 0);
    c.save(); c.clip(BARREL);
    for (const [x, y, r] of [[-38, -30, 11], [40, -76, 9], [34, -16, 9]]) fill(c, fluffy(x, y, r, r, 7), '#c9683f');
    line(c, 'M34,-86 C39,-66 39,-44 35,-26', '#d5fff0', 5);
    c.restore();
    for (const y of [-80, -28]) { const h = new Path2D(`M-42,${y} Q2,${y + 14} 45,${y}`); line(c, h, TEALB[3], 10); line(c, h, '#7fc7b8', 5.6); }
    line(c, BARREL, TEALB[3], 2.8);
    cel(c, 'M-33,-93 C-14,-85 18,-85 36,-93 L36,-76 C36,-68 27,-68 27,-76 C27,-83 20,-83 20,-77 C20,-72 12,-72 12,-78 C10,-83 -2,-83 -4,-77 L-5,-72 C-6,-66 -14,-67 -14,-74 C-15,-82 -22,-82 -22,-74 L-23,-58 C-24,-51 -32,-52 -32,-59Z', OIL, -92, -54, 2.3);
    shine(c, -27, -72, 1.8, 6, 0, 0.7); const d = (t % 60) / 60; ball(c, -28, -50 + d * d * 34, 3.4, OIL, 1.6, 4.6);
    blush(c, drum.eye, -47); eyes(c, drum.eye, m); brows(c, { ...drum.eye, y: -58 }, hurting(m) ? m : 'fierce');
    if (hurting(m)) hurtMouth(c, 5, -39, 9);
    else { maw(c, m === 'fierce' ? 'M-16,-45 Q6,-38 27,-46 C28,-20 -14,-19 -16,-45Z' : 'M-14,-43 Q6,-36 25,-44 C25,-29 -12,-28 -14,-43Z', -36, 6, 'M-12,-46 l5,10 l5,-8Z M12,-44 l5,9 l6,-11Z'); }
  },
};

const BFUR = pal('#b07a66', '#5f3355', '#eec0a0'), COAT = pal('#c43d9a', '#662070', '#ff94c8');
const ratboss = {
  hip: -18, legX: 11, legW: 12, armW: 14, fist: 10, foot: 1.15, sh: [25, -48], push: 12, sway: 0.75, headAt: [4, -78], sleeve: COAT, cuff: GOLD, hand: PINK, legs: pal('#5a4c8c', '#2f2358'), shoe: pal('#4a3a6a', '#231640'), sole: '#ffcf45',
  eye: { x: [-6, 16], y: 0, rx: 6.8, ry: 7.4, iris: ['#7a1f2e', '#ffb03a'], style: 'sleepy', ring: 1.7, brow: '#4a2240', browW: 4 },
  back(c, m, t) { tail(c, t, PINK, 1.15); cel(c, 'M-20,-60 C-42,-46 -46,-24 -42,-9 L-10,-12Z', far(COAT), -60, -8, 2.2); },
  body(c) {
    cel(c, 'M-22,-60 C-37,-46 -37,-24 -27,-14 C-12,-7 18,-7 31,-14 C41,-26 39,-47 25,-60 C12,-64 -10,-64 -22,-60Z', pal('#ffe6c2', '#d49a8a', '#fffaf0'), -62, -8, 2.4);
    cel(c, 'M-22,-61 L-5,-62 C-15,-46 -17,-28 -13,-11 L-30,-11 C-40,-26 -37,-48 -22,-61Z', COAT, -62, -10, 2.2);
    cel(c, 'M25,-61 L13,-62 C24,-46 27,-28 23,-11 L33,-13 C43,-26 40,-48 25,-61Z', COAT, -62, -10, 2.2);
    line(c, 'M-6,-60 C-16,-44 -17,-28 -14,-13 M14,-60 C24,-44 27,-28 24,-13', '#ffe07a', 3.4);
    line(c, 'M-6,-56 Q-2,-34 5,-33 Q14,-34 17,-56', GOLD[3], 6); line(c, 'M-6,-56 Q-2,-34 5,-33 Q14,-34 17,-56', '#ffe07a', 3);
    ball(c, 5, -30, 9, GOLD, 2); const s = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.4 : 5.6; s[i ? 'lineTo' : 'moveTo'](5 + Math.cos(a) * r, -30 + Math.sin(a) * r); } s.closePath(); fill(c, s, '#e0453f');
    cel(c, fluffy(3, -58, 26, 8, 10, 0.3), pal('#fff6e6', '#d8b4c0'), -68, -50, 2);
  },
  head(c, m) {
    mouse(c, BFUR, PINK, 2); line(c, ell(-35, -12, 4.6), GOLD[3], 4.4); line(c, ell(-35, -12, 4.6), '#ffe07a', 2.2);
    cel(c, 'M-27,1 C-28,-28 28,-28 30,-1 C36,2 44,4 44,10 C44,16 35,18 30,18 C23,27 6,28 -5,26 C-19,24 -27,14 -27,1Z', BFUR, -24, 28);
    cel(c, 'M6,12 C12,3 36,2 44,9 C44,16 35,18 30,18 C24,25 12,26 5,23 C2,19 3,15 6,12Z', pal('#ffe6d2', '#d8a49a'), 2, 26, 0);
    ball(c, 43, 8, 5.4, PINK, 1.9); shine(c, 44.6, 6, 1.8, 1.2); line(c, 'M-19,8 l9,4 M-16,14 l4,-7', '#5f3355', 1.8);
    eyes(c, ratboss.eye, m); brows(c, ratboss.eye, m);
    if (hurting(m)) hurtMouth(c, 20, 21, 6);
    else { if (m === 'fierce') maw(c, 'M7,17 L34,15 C32,31 11,32 7,17Z', 20, 21); else line(c, 'M9,18 Q21,24 34,15', INK, 2.3); for (const [x, col] of [[17, '#fffbe6'], [23, '#ffd23f']]) { const p = new Path2D(`M${x},17.6 h5.6 v7.4 h-5Z`); fill(c, p, col); line(c, p, INK, 1.5); } }
    // a paper crown, worn at an angle
    at(c, 0, -23, -0.12, () => { cel(c, 'M-18,3 L-22,-20 L-10,-10 L1,-25 L12,-10 L24,-19 L19,3 C8,-2 -8,-2 -18,3Z', GOLD, -24, 4, 2.3); for (const [x, y, p] of [[-22, -20, RED], [1, -25, TEALB], [24, -19, RED]]) ball(c, x, y, 3.6, p, 1.7); ball(c, 1, -7, 3.6, RED, 1.6); });
  },
};

const PAN = pal('#5f5688', '#241a42', '#a79fd6'), HOT = pal('#ff8a3a', '#c42a45', '#ffe27a');
const wok = {
  hip: -20, legX: 15, legW: 12, armW: 12, fist: 11, foot: 1.2, sh: [36, -48], push: 18, sway: 0.65, sleeve: PAN, cuff: HOT, hand: PAN, legs: PAN, shoe: pal('#8a4a50', '#46203e'), sole: '#ff9a3a',
  eye: { x: [-11, 18], y: -58, rx: 8.4, ry: 9.4, iris: ['#d43a14', '#ffe45c'], style: 'sharp', ring: 2, ink: '#1d1035', hurt: '#ffcf45', brow: '#a79fd6', browW: 5.6 },
  tool(c, front) {
    line(c, 'M-4,0 H20', PAN[3], 8.4); line(c, 'M-4,0 H20', '#d99a62', 4.6);
    if (front) { cel(c, 'M18,-7 L28,-14 L45,-14 Q48,0 45,14 L28,14 L18,7Z', STEEL, -14, 14, 2.4); line(c, 'M29,-6 h10 M29,0 h10 M29,6 h10', '#4d5a86', 2.8); }
    else { ball(c, 31, 0, 14, STEEL, 2.4); ball(c, 31, 0, 9.4, HOT, 1.8); shine(c, 34, -3, 3, 1.8); }
  },
  back(c, m, t) {
    const big = m === 'fierce' ? 1.2 : m === 'out' ? 0.3 : m === 'ouch' ? 0.7 : 1;
    for (const [k, col, e] of [[1, '#f0433a', '#6a1236'], [0.72, '#ff9a2e'], [0.42, '#fff08a']]) [[-22, 11, 24, -13], [-7, 13, 36, -7], [10, 13, 39, 3], [25, 11, 25, 11]].forEach(([x, w, h, s], i) =>
      flame(c, x, -82, w * k, h * k * big * (1 + Math.sin(t * 0.3 + i * 2.1) * 0.13), (s + Math.sin(t * 0.21 + i) * 4) * k, col, e));
    line(c, 'M-34,-66 L-58,-78', PAN[3], 13); line(c, 'M-34,-66 L-58,-78', '#c9784c', 8.6); line(c, 'M-37,-69 L-56,-79', '#ffc890', 2.4);
    line(c, ell(42, -64, 7, 10, 0.3), PAN[3], 9); line(c, ell(42, -64, 7, 10, 0.3), '#8f86bd', 4.6);
  },
  body(c, m, t) {
    ball(c, 2, -52, 42, PAN, 2.8, 39);
    cel(c, ell(3, -51, 35, 32), ['#7a3a52', '#46233f', '#221035', '#1d1035'], -83, -19, 1.8, 0.3);
    const glow = 0.6 + Math.sin(t * 0.15) * 0.25; c.save(); c.globalAlpha = glow;
    line(c, 'M-38,-56 l9,3 l3,8 l7,2 M26,-80 l-4,8 l6,5 M38,-38 l-8,1 l-3,8', '#ff8a3a', 3.4); line(c, 'M-38,-56 l9,3 l3,8 l7,2 M26,-80 l-4,8 l6,5 M38,-38 l-8,1 l-3,8', '#ffe98a', 1.3); c.restore();
    line(c, 'M14,-87 C28,-83 37,-74 40,-62', '#e6e0ff', 3.4);
    const E = wok.eye; if (!hurting(m)) E.x.forEach(x => { const g = c.createRadialGradient(x, E.y, 2, x, E.y, 17); g.addColorStop(0, '#ff9a3a99'); g.addColorStop(1, '#ff9a3a00'); fill(c, ell(x, E.y, 17), g); });
    eyes(c, E, m); brows(c, { ...E, y: -57 }, hurting(m) ? m : 'fierce');
    const mouth = P(hurting(m) ? 'M-8,-32 C-8,-46 16,-46 16,-32 Q4,-37 -8,-32Z' : m === 'fierce' ? 'M-20,-44 Q4,-36 27,-45 C28,-18 -18,-17 -20,-44Z' : 'M-17,-42 Q4,-34 24,-43 C24,-26 -15,-25 -17,-42Z');
    const g = c.createLinearGradient(0, -44, 0, -24); g.addColorStop(0, '#e8432c'); g.addColorStop(1, '#ffef8a'); fill(c, mouth, g);
    if (!hurting(m)) { c.save(); c.clip(mouth); fill(c, 'M-17,-46 l6,12 l6,-9Z M-1,-42 l5,9 l5,-9Z M12,-42 l5,9 l7,-13Z', '#fff6e0'); c.restore(); }
    line(c, mouth, '#1d1035', 2.6);
  },
  over(c, m, t) { for (let i = 0; i < 4; i++) { const k = ((t + i * 19) % 76) / 76; fill(c, ell(-32 + i * 21 + Math.sin(k * 7 + i) * 4, -84 - k * 34, 2.6 * (1 - k)), '#ffe27a'); } },
};

const HEAP = pal('#5c8f86', '#2a3f66', '#a9dcc0'), CARD = pal('#e0a868', '#98604a', '#ffdca0');
const trash = {
  hip: -20, legX: 18, legW: 16, armW: 17, fist: 14, foot: 1.4, sh: [42, -50], push: 22, sway: 0.6, sleeve: HEAP, cuff: CARD, hand: HEAP, legs: far(HEAP), shoe: CARD, sole: '#7a4540',
  eye: { x: [-10, 21], y: -60, rx: 9, ry: 9.6, iris: ['#4f8f1a', '#f0ff6a'], style: 'sharp', ring: 2.2, ink: '#1f1236', hurt: '#e8ff7a' },
  back(c, m, t) {
    const stick = (x, y, u, v, p) => { line(c, new Path2D(`M${x},${y} L${u},${v}`), '#5a3350', 5.6); line(c, new Path2D(`M${x},${y} L${u},${v}`), '#ffd590', 2.8); if (p) for (const k of [0.6, 0.88]) ball(c, x + (u - x) * k, y + (v - y) * k, 5.4, p, 1.8); };
    stick(-30, -76, -52, -101, RED); stick(38, -78, 56, -98); stick(-40, -60, -62, -72);
  },
  body(c, m, t) {
    const HB = P('M-42,-16 C-58,-28 -56,-50 -46,-56 C-53,-73 -40,-87 -27,-86 C-22,-101 -2,-103 7,-94 C18,-103 36,-97 37,-84 C50,-81 56,-66 49,-56 C59,-46 56,-26 45,-17 C28,-8 -24,-8 -42,-16Z');
    cel(c, HB, HEAP, -100, -10, 2.8);
    line(c, 'M-45,-56 C-37,-53 -33,-47 -32,-40 M-26,-85 C-22,-80 -20,-76 -20,-72 M37,-83 C33,-79 31,-75 31,-71 M48,-56 C43,-53 41,-47 42,-41', '#23365a', 2.4);
    line(c, 'M12,-93 C22,-97 31,-93 32,-86 M44,-74 C49,-70 49,-65 46,-61', '#e2ffe0', 3);
    // things people threw away
    at(c, -40, -70, -0.5, () => { cel(c, box(-11, -9, 22, 18, 2.5), CARD, -9, 9, 2); line(c, 'M0,-9 v18', '#fff0c0', 4); });
    at(c, 46, -32, 0.9, () => { cel(c, 'M-8,-10 L8,-10 L6,11 L-6,11Z', CREAM, -10, 11, 2); fill(c, 'M-7,-3 h14 l-1,7 h-12Z', '#f0503f'); cel(c, box(-10, -14, 20, 5.6, 2.6), CREAM, -14, -8, 1.8); });
    cel(c, 'M-52,-34 C-48,-44 -34,-42 -34,-32 C-30,-24 -40,-17 -46,-21 C-53,-20 -57,-28 -52,-34Z', FILM, -42, -18, 2);
    // eyes glowing in a dark hollow, over a cardboard jaw
    cel(c, 'M-26,-66 C-22,-79 34,-80 38,-66 C42,-50 36,-40 30,-38 L-18,-38 C-26,-44 -28,-56 -26,-66Z', ['#4a2a5c', '#331a48', '#1f1236', '#1f1236'], -78, -38, 2.4, 0.2);
    const E = trash.eye; if (!hurting(m)) E.x.forEach(x => { const g = c.createRadialGradient(x, E.y, 2, x, E.y, 18); g.addColorStop(0, '#d8ff5a88'); g.addColorStop(1, '#d8ff5a00'); fill(c, ell(x, E.y, 18), g); });
    eyes(c, E, m);
    const f = m === 'fierce' ? 5 : hurting(m) ? 3 : Math.sin(t * 0.1);
    cel(c, 'M-29,-73 L4,-67 L38,-74 L42,-81 L40,-88 L4,-79 L-30,-86 L-33,-80Z', CARD, -88, -66, 2.4);
    c.save(); c.translate(0, f);
    for (const [x, h] of [[-16, 9], [-4, 12], [9, 8], [21, 12], [32, 8]]) cel(c, new Path2D(`M${x - 5},-37 L${x},${-39 - h} L${x + 5},-37Z`), CREAM, -48, -36, 1.8, 0);
    cel(c, 'M-28,-39 C-16,-34 28,-34 40,-41 C42,-18 26,-11 6,-11 C-14,-11 -28,-20 -28,-39Z', CARD, -40, -10, 2.6); line(c, 'M-14,-25 h15 M18,-20 h11', '#a96a4c', 2.2);
    at(c, 7, -23, 0.2, () => { line(c, 'M-5,-5 L5,5 M5,-5 L-5,5', '#e0453f', 3.6); });
    c.restore();
    at(c, 4, -96 + Math.sin(t * 0.1) * 0.8, 0.06, () => { cel(c, 'M-22,6 L-27,-16 L-14,-6 L0,-22 L14,-6 L27,-15 L22,6 C8,1 -8,1 -22,6Z', GOLD, -22, 7, 2.4); for (const [x, y, p] of [[-27, -16, RED], [0, -22, TEALB], [27, -15, RED]]) ball(c, x, y, 4, p, 1.7); });
  },
  over(c, m, t) {
    if (m !== 'out') for (const k of [0, 3.1]) { const x = Math.cos(t * 0.07 + k) * 56, y = -98 + Math.sin(t * 0.13 + k) * 14; for (const s of [-1, 1]) fill(c, ell(x + s * 2.4, y - 3, 3.4, 2.2, s * 0.6), '#ffffffc0'); ball(c, x, y, 2.6, IRON, 1.2); }
  },
};

const PEST = { roach, rat, skeeter, bag, can, drum, ratboss, wok, trash };
// The biggest bosses are drawn a little smaller so their crowns fit the frame.
const FIT = { drum: 0.94, wok: 0.9, trash: 0.88, ratboss: 0.94 };
export function drawPest(c, kind, pose, t) { const k = FIT[kind]; if (k) c.scale(k, k); rig(c, PEST[kind], pose, t); }
