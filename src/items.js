// Pick-ups lying in the arena or held overhead. (0, 0) is the point touching the ground.
import { INK, blob, rr, oval, poly } from './draw.js';

const TAU = Math.PI * 2;
const svg = d => { const p = new Path2D(d); return p; };
function flat(c, col, p) { c.fillStyle = col; if (typeof p === 'function') { c.beginPath(); p(c); c.fill(); } else c.fill(p); }
function stroke(c, d, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(typeof d === 'string' ? svg(d) : d); }
// Cel shading: the shade colour first, then the main colour laid over it toward the light.
function cel(c, d, main, dark, dx = -3, dy = -2, lw = 2.2) {
  const p = typeof d === 'string' ? svg(d) : d;
  c.save(); c.fillStyle = dark; c.fill(p); c.clip(p); c.translate(dx, dy); c.fillStyle = main; c.fill(p); c.restore();
  if (lw) stroke(c, p, INK, lw);
}
const box = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
const ell = (x, y, a, b = a, r = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, r, 0, TAU); return p; };

const ART = {
  soda(c) { // marble soda: a pinched glass bottle with the marble caught in the neck
    cel(c, 'M-9,-1 C-12,-4 -11,-17 -8,-20 C-4,-23 -4,-24 -5,-27 C-7,-29 -6,-31 -4,-33 L-4,-36 L4,-36 L4,-33 C6,-31 7,-29 5,-27 C4,-24 4,-23 8,-20 C11,-17 12,-4 9,-1 C5,1 -5,1 -9,-1Z', '#9fe6ee', '#4fa9c4');
    flat(c, '#e8fbff', rr(-9, -15, 18, 8, 1.5)); stroke(c, 'M-9,-15 H9 M-9,-7 H9', '#3f8fc4', 1.4);
    flat(c, '#3f8fc4', oval(0, -11, 3, 2.6));
    blob(c, '#35c9b4', oval(0, -28.5, 3, 3), 1.2); flat(c, '#fff', oval(-1, -29.6, 1.1, 1.1));
    cel(c, box(-5.5, -39, 11, 5, 2), '#4d8fe0', '#2f5d9e', -2, -1, 1.8);
    stroke(c, 'M-7,-17 Q-8,-10 -7,-5', '#ffffffcc', 2.2);
  },
  bun(c) { // gua bao: a folded steamed bun with braised filling and greens
    cel(c, 'M-18,-7 C-19,-1 -10,1 0,1 C10,1 19,-1 18,-7 C17,-12 -17,-12 -18,-7Z', '#fff2d6', '#d9b98c');
    cel(c, 'M-20,-10 q1,-7 8,-5 q4,-8 11,-4 q7,-7 12,0 q8,-3 9,6 q-3,5 -8,2 q-6,6 -12,1 q-7,5 -11,0 q-7,4 -9,0Z', '#86c25a', '#4f8a3a', -2, -2, 1.8);
    cel(c, box(-13, -19, 26, 9, 4), '#b5603a', '#733327', -2, -2, 1.8);
    stroke(c, 'M-10,-13 H10', '#f0c9a0', 2.2);
    for (const [x, y] of [[-8, -16], [3, -17], [9, -11]]) flat(c, '#f4c95a', oval(x, y, 1.6, 1.2));
    cel(c, 'M-18,-13 C-21,-28 -10,-34 0,-34 C11,-34 21,-27 18,-13 C12,-20 6,-18 0,-18 C-6,-18 -12,-20 -18,-13Z', '#fff7e4', '#e3c496');
    stroke(c, 'M-12,-26 Q-7,-31 0,-31', '#fff', 2.4);
  },
  tea(c) { // herb tea in a square-shouldered bottle with a big leaf label
    cel(c, 'M-10,-1 Q-11,-2 -11,-5 L-11,-24 Q-11,-29 -5,-31 L-5,-34 L5,-34 L5,-31 Q11,-29 11,-24 L11,-5 Q11,-2 10,-1 Q0,2 -10,-1Z', '#b5cf45', '#6f8f2a');
    cel(c, box(-11, -22, 22, 16, 1.5), '#f4efd8', '#cdc49f', -3, 0, 1.6);
    cel(c, 'M-7,-9 C-9,-18 0,-22 8,-20 C8,-12 1,-7 -7,-9Z', '#3f9a5a', '#236b42', -2, -1, 1.4);
    stroke(c, 'M-6,-10 L5,-18', '#c9ecb0', 1.3);
    cel(c, box(-6, -39, 12, 6, 2), '#f6f3ea', '#b9b4c4', -2, -1, 1.8);
    stroke(c, 'M-8,-27 V-25', '#ffffffdd', 2.4);
  },
  chili(c) { // a squat jar of chilli sauce with a gold screw lid
    cel(c, box(-14, -26, 28, 26, 7), '#e0402c', '#8f1f27', -4, -2);
    for (const [x, y] of [[-8, -21], [-3, -6], [7, -20], [9, -7], [-10, -9], [2, -22]]) flat(c, '#ffd27a', oval(x, y, 1.3, 1));
    flat(c, '#fff0cf', oval(0, -13, 9, 8)); stroke(c, ell(0, -13, 9, 8), INK, 1.4);
    cel(c, 'M-5,-16 C-1,-19 6,-14 6,-7 C1,-8 -6,-10 -5,-16Z', '#e8392b', '#a51f22', -1, -1, 1.2);
    stroke(c, 'M-4,-16 q-2,-3 1,-4', '#3f8a3c', 2);
    cel(c, box(-13, -34, 26, 9, 3), '#f7c64a', '#b77d2a', -3, -2);
    stroke(c, 'M-7,-32 V-28 M-1,-32 V-28 M5,-32 V-28', '#9a6824', 1.4);
    stroke(c, 'M-10,-21 Q-11,-14 -10,-7', '#ffb0a0', 2.4);
  },
  coffee(c) { // iced coffee: clear cup, milk swirl, ice, domed lid and a striped straw
    stroke(c, 'M3,-28 L11,-44', INK, 6); stroke(c, 'M3,-28 L11,-44', '#ff6f8e', 3); stroke(c, 'M6,-34 L7,-36 M9,-40 L10,-42', '#fff', 3);
    cel(c, 'M-12,-28 L12,-28 L8,-1 Q0,2 -8,-1Z', '#b07a50', '#6f4430', -3, 0);
    flat(c, '#f1dcc0', svg('M-11,-27 H11 L10,-21 Q5,-17 1,-21 Q-4,-24 -11,-19Z'));
    for (const [x, y, a] of [[-5, -15, -0.3], [3, -10, 0.4], [-2, -6, 0.1]]) { c.save(); c.translate(x, y); c.rotate(a); flat(c, '#ffffff66', rr(-3.5, -3.5, 7, 7, 2)); stroke(c, box(-3.5, -3.5, 7, 7, 2), '#ffffffcc', 1); c.restore(); }
    stroke(c, 'M-12,-28 L12,-28 L8,-1 Q0,2 -8,-1Z', INK, 2.2);
    cel(c, 'M-12,-29 C-10,-38 10,-38 12,-29Z', '#dff3f8', '#9cc4d4', -2, -1, 1.8);
    cel(c, box(-14, -30, 28, 4, 2), '#f4fbff', '#a9c2d0', -2, 0, 1.8);
    stroke(c, 'M-8,-22 L-5.5,-6', '#ffffffaa', 2.2);
  },
  umbrella(c) { // a small oil-paper umbrella, open and resting on its rim
    stroke(c, 'M1,-24 L-9,-2', INK, 5.5); stroke(c, 'M1,-24 L-9,-2', '#d9a85a', 2.6);
    c.save(); c.translate(1, -24); c.rotate(0.22);
    const top = 'M-22,2 C-20,-11 -9,-16 0,-16 C9,-16 20,-11 22,2 q-5.5,-5 -11,0 q-5.5,-5 -11,0 q-5.5,-5 -11,0 q-5.5,-5 -11,0Z';
    cel(c, top, '#f27aa6', '#b23f7a', -3, -2);
    stroke(c, 'M0,-15 L-11,1 M0,-15 L0,0 M0,-15 L11,1', '#ffd9e4', 1.2);
    for (const [x, y] of [[-11, -6], [6, -8], [14, -2]]) { for (let i = 0; i < 5; i++) flat(c, '#fff6e8', oval(x + Math.cos(i * TAU / 5) * 2.6, y + Math.sin(i * TAU / 5) * 2.6, 1.9, 1.9)); flat(c, '#ffc93c', oval(x, y, 1.6, 1.6)); }
    stroke(c, svg(top), INK, 2.2);
    blob(c, '#ffc93c', oval(0, -17.5, 2.4, 3), 1.5);
    c.restore();
    blob(c, '#a5683a', oval(-9.5, -2, 2.8, 2.8), 1.5);
  },
  stool(c) { // the red plastic stool every stall owns
    for (const d of ['M-9,-22 L-10,-6 L-6,-6 L-4,-22Z', 'M9,-22 L10,-6 L6,-6 L4,-22Z']) cel(c, d, '#b22f30', '#7d1d2a', -1, 0, 1.6);
    cel(c, 'M-13,-25 L-17,0 L-10,0 L-6,-18 Q0,-22 6,-18 L10,0 L17,0 L13,-25Z', '#ee4b39', '#a92a30', -3, 0);
    cel(c, ell(0, -26, 15, 6.5), '#ff6e52', '#cc3a34', -2, -2);
    flat(c, '#7d1d2a', oval(0, -26, 4.5, 2)); stroke(c, ell(0, -26, 4.5, 2), INK, 1.2);
    stroke(c, 'M-10,-28 Q-6,-31 0,-31', '#ffc2ae', 1.8); stroke(c, 'M-11,-19 L-14,-4', '#ff9c86', 1.8);
  },
  pan(c) { // cast iron, tipped toward the viewer, handle up and to the right
    stroke(c, 'M5,-18 L19,-33', INK, 9.5); stroke(c, 'M5,-18 L19,-33', '#6d6f85', 5);
    stroke(c, 'M12,-25.5 L18,-32', '#a5643f', 5.5); flat(c, INK, oval(19, -33, 1.5, 1.5));
    cel(c, ell(-4, -12, 16, 12.5, -0.3), '#777a92', '#3d3b52', -2, -2, 2.4);
    cel(c, ell(-4, -13.5, 12.5, 9, -0.3), '#35324a', '#585a72', -2, -2, 1.6);
    stroke(c, 'M-18,-11 C-19,-20 -9,-26 1,-24', '#e4e8fa', 2);
    stroke(c, 'M-10,-14 Q-8,-19 -2,-19', '#ffffff66', 2.2);
  },
  lamp(c, t) { // a red lantern packed with something it should not be: the fuse is lit
    cel(c, ell(0, -16, 15, 13.5), '#ee4330', '#9c1f2c', -4, -3, 2.3);
    stroke(c, ell(0, -16, 8, 13), '#ffb25a99', 1.3); stroke(c, 'M0,-29 V-3', '#ffb25a99', 1.3);
    flat(c, '#ffd98a55', oval(-5, -20, 4, 5));
    for (const y of [-5, -31]) cel(c, box(-8, y, 16, 5, 1.8), '#f7c64a', '#b0762a', -2, -1, 1.7);
    stroke(c, 'M0,-31 C0,-38 7,-34 9,-39', INK, 3.6); stroke(c, 'M0,-31 C0,-38 7,-34 9,-39', '#e8d9b0', 1.6);
    const k = 1 + 0.25 * Math.sin(t * 0.9), a = t * 0.3;
    c.save(); c.translate(9.5, -40); c.rotate(a); c.scale(k, k);
    const star = [];
    for (let i = 0; i < 12; i++) { const d = i % 2 ? 2.6 : 7; star.push([Math.cos(i * TAU / 12) * d, Math.sin(i * TAU / 12) * d]); }
    blob(c, '#ffb02e', poly(star), 1.3); flat(c, '#fff7cf', oval(0, 0, 2.6, 2.6));
    c.restore();
  },
};

export function drawItem(c, look, t, resting = true) {
  const art = ART[look];
  if (!art) return;
  const bob = 1.5 + Math.sin(t * 0.09) * 1.5;
  c.save();
  if (!resting) { art(c, t); c.restore(); return; } // held or in the air: no floor light
  // a pool of light on the floor and a soft halo, so it reads on dark ground
  flat(c, 'rgba(255,232,170,0.22)', oval(0, -1, 23, 7.5));
  c.strokeStyle = 'rgba(255,240,195,0.6)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, -1, 21, 6.5, 0, 0, TAU); c.stroke();
  flat(c, 'rgba(255,238,200,0.10)', oval(0, -19 - bob, 26, 26));
  flat(c, 'rgba(255,238,200,0.13)', oval(0, -19 - bob, 20, 21));
  c.translate(0, -bob);
  art(c, t);
  c.restore();
}
