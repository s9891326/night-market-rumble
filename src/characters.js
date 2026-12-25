// The six fighters: two-heads-tall mascots, each wearing the dish they sell.
import { P, ell, box, fill, line, at, INK, pal, cel, ball, shine, bumpy, fluffy, eyes, brows, blush, maw, hurtMouth, rig } from './toon.js';

const SKIN = pal('#ffd9bd', '#f3a88e', '#fff0de'), ROSY = pal('#ffe4d6', '#f5b3ab', '#fff7ef'), TAN = pal('#f2b684', '#cf7f58', '#ffd9ae'), BRONZE = pal('#e0a06c', '#b26a48', '#f8c894');
const CREAM = pal('#fff3dc', '#e5c3a3'), WHITE = pal('#ffffff', '#bcd3f2', '#ffffff'), RED = pal('#ea4a3c', '#ad2440'), GOLD = pal('#ffc23a', '#e07f1f'), LEAF = pal('#7ccb4e', '#3f8f48'), TEAL = pal('#35c2b4', '#1a8391'), RICE = pal('#fffaf0', '#d2bfd0', '#ffffff');

const HEAD = 'M-27,-2 C-28,-31 31,-31 30,-1 C31,14 20,24 5,24 C-12,24 -26,14 -27,-2Z';
const hurting = m => m === 'ouch' || m === 'out';
// Drawn last: brows sit on top of the fringe so expressions always read.
const finish = (c, L, m) => { brows(c, L.eye, m); if (m === 'ouch') cel(c, 'M34,-20 C40,-12 40,-6 34,-6 C28,-6 29,-12 34,-20Z', pal('#a9e2ff', '#5fb1ee'), -20, -6, 1.6); };

function face(c, L, mood) {
  if (!L.hooded) { ball(c, -25, 5, 5.4, L.skin); }
  cel(c, HEAD, L.skin, -28, 30);
  blush(c, L.eye);
  eyes(c, L.eye, mood);
}

export const LOOKS = {
  // Bubble tea: glossy pearl buns, a milk-tea dress with pearls sinking to the hem.
  boba: {
    skin: SKIN, sleeve: TEAL, cuff: CREAM, hand: SKIN, legs: SKIN, shoe: pal('#fff6ec', '#d9b9b4'), sole: '#35c2b4',
    hip: -17, legX: 6, legW: 7, armW: 9, fist: 7, sh: [14, -43], headAt: [2, -70],
    eye: { x: [-7, 16], y: 5, rx: 6.6, ry: 8.6, iris: ['#157f8c', '#7ff0dc'], lash: true, brow: '#6f3a30' },
    back(c) {
      at(c, -13, -40, -0.5, () => {
        const straw = P('M-5,-66 L5,-72 L5,22 L-5,22Z');
        cel(c, straw, pal('#ff8fb3', '#d94f86'), -70, 22, 0, 0);
        c.save(); c.clip(straw); for (let y = -74; y < 24; y += 15) line(c, `M-8,${y} L8,${y - 8}`, '#fff4f8', 5); c.restore();
        line(c, straw, '#8a2c5b', 2.2); fill(c, ell(0, -69, 4.4, 2.6, -0.54), '#8a2c5b');
      });
    },
    hairBack(c) { cel(c, 'M-30,-8 C-37,6 -33,14 -42,22 C-36,31 -20,31 -12,22 L18,22 C24,31 40,31 45,21 C36,14 39,4 33,-8 C26,-36 -22,-36 -30,-8Z', pal('#8d5340', '#5c2d3a'), -30, 30); },
    body(c) {
      const cup = P('M-14,-51 C-5,-54 8,-54 16,-51 C18,-40 20,-28 23,-17 C12,-10 -10,-10 -21,-17 C-18,-28 -16,-40 -14,-51Z');
      cel(c, cup, pal('#e9b98a', '#b5714f', '#fff0d6'), -54, -10);
      c.save(); c.clip(cup);
      for (const [x, y] of [[-15, -18], [-7, -15], [2, -14], [11, -15], [18, -19], [-10, -23], [6, -22], [14, -25]]) { ball(c, x, y, 3.6, pal('#5b2f45', '#2c1428', '#9a6a80'), 0); shine(c, x + 1.2, y - 1.4, 1.1, 0.8); }
      c.restore(); line(c, cup, '#4d2238', 2.2);
      // jacket fronts and a bow
      cel(c, 'M-14,-52 L-5,-53 C-7,-44 -7,-36 -10,-30 L-18,-32 C-17,-40 -16,-46 -14,-52Z', TEAL, -52, -30, 2);
      cel(c, 'M16,-52 L11,-53 C14,-44 14,-36 16,-30 L21,-32 C20,-40 18,-46 16,-52Z', TEAL, -52, -30, 2);
      cel(c, 'M4,-47 L-4,-51 L-4,-42Z M4,-47 L12,-51 L12,-42Z', pal('#ff8fb3', '#d94f86'), -51, -42, 1.7); ball(c, 4, -46.6, 2.5, pal('#ffb9d0', '#e0608f'), 1.5);
    },
    head(c, mood) {
      face(c, LOOKS.boba, mood);
      if (mood === 'calm') maw(c, 'M1,14.5 Q6,16.5 11,14.5 C11,21 1,21 1,14.5Z', 15);
      else if (mood === 'fierce') maw(c, 'M0,14 L13,13.4 C13,22 1,22.5 0,14Z', 15, true, 'M8,13 h4 l-2,3.6Z');
      else hurtMouth(c, 6, 16);
      cel(c, 'M-30,9 C-38,-42 38,-44 34,7 C33,14 30,15 29,8 C29,1 27,-6 23,-11 C16,-9 9,-13 5,-20 C1,-11 -8,-8 -18,-9 C-21,-3 -20,8 -24,17 C-28,18 -30,14 -30,9Z', pal('#a96a4c', '#73383a', '#e6ad7c'), -34, 16);
      line(c, 'M-20,-17 C-12,-27 0,-30 14,-26', '#ffdcae', 3.4); line(c, 'M20,-23 l3,2', '#ffdcae', 3.2);
      for (const [x, y, r] of [[-23, -29, 12], [24, -31, 11]]) {
        ball(c, x, y, r, pal('#6b3650', '#2c1229', '#b27a94')); shine(c, x + 4, y - 5, 4, 2.6, 0.5); shine(c, x - 5, y + 5, 1.8, 1.4, 0, 0.5);
      }
      for (const [x, y, a] of [[-15, -20, -0.7], [17, -23, 0.6]]) at(c, x, y, a, () => { cel(c, 'M0,0 L-7,-5 L-7,5Z M0,0 L7,-5 L7,5Z', pal('#ff8fb3', '#d94f86'), -5, 5, 1.6); ball(c, 0, 0, 2.4, pal('#ffc9da', '#e0608f'), 1.3); });
      finish(c, LOOKS.boba, mood);
    },
  },

  // Stinky tofu: a sleepy boy in a cabbage hood with a crisp golden tofu body.
  tofu: {
    skin: SKIN, hooded: true, sleeve: pal('#9a86d6', '#5e4aa0'), cuff: pal('#eee7ff', '#b3a2dc'), hand: SKIN, legs: pal('#5a5f94', '#373569'), shoe: pal('#ef5a48', '#a92a45'), sole: '#ffe6bd',
    hip: -17, legX: 7, legW: 9, armW: 10, fist: 7, sh: [16, -42], headAt: [2, -69],
    eye: { x: [-6, 16], y: 6, rx: 6.4, ry: 7.6, iris: ['#8a4a1c', '#ffc45c'], style: 'sleepy', brow: '#5a3440' },
    back(c, mood, t) { // a wisp of the famous smell
      if (hurting(mood)) return;
      for (const [x, o] of [[-42, 0], [-36, 35]]) { const k = ((t + o) % 70) / 70; c.save(); c.globalAlpha *= 0.75 * Math.sin(k * Math.PI); line(c, new Path2D(`M${x},${-62 - k * 26} q-6,-5 0,-10 t0,-10`), '#c8ec6e', 3.4); c.restore(); }
    },
    hairBack(c) { cel(c, fluffy(1, -5, 34, 31, 9, 0.24, 0.2), pal('#a5dc6a', '#4f9c4f', '#e6f9b4'), -40, 28); },
    body(c) {
      const cube = box(-18, -51, 38, 37, 9);
      cel(c, cube, pal('#ffcd62', '#d9822c', '#fff0b8'), -52, -14);
      c.save(); c.clip(cube);
      line(c, 'M-6,-52 V-14 M8,-52 V-14 M-20,-39 H22 M-20,-26 H22', '#d58a30', 2.2);
      c.save(); c.translate(1, 1.4); line(c, 'M-6,-52 V-14 M8,-52 V-14 M-20,-39 H22 M-20,-26 H22', '#fff1bd99', 1.2); c.restore();
      cel(c, 'M-20,-20 C-12,-24 -8,-17 0,-20 C8,-24 12,-17 22,-21 V-12 H-20Z', pal('#c24a34', '#8c2438', '#f08a5a'), -24, -12, 1.8); // sauce at the bottom
      c.restore(); line(c, cube, '#6d3322', 2.3);
      // a chilli for a tie
      cel(c, 'M2,-49 C11,-48 12,-38 6,-30 C4,-28 3,-30 4,-32 C5,-38 0,-41 -1,-46Z', RED, -49, -29, 1.8); line(c, 'M2,-49 q-1,-3 2,-4', '#3f8f48', 3); shine(c, 6.6, -43, 1.2, 2.6, 0.2);
    },
    head(c, mood) {
      face(c, LOOKS.tofu, mood);
      if (mood === 'calm') line(c, 'M2,17.5 q4,-2.4 8,0', INK, 2.3); else if (mood === 'fierce') maw(c, 'M1,16 C5,13 10,13.4 13,16.4 C12,22 3,22 1,16Z', 16.5); else hurtMouth(c, 6, 17);
      cel(c, 'M-25,-3 C-24,-24 27,-26 29,-4 L23,-10 L18,-4 L13,-13 L6,-7 L1,-14 L-6,-6 L-10,-12 L-17,-3 L-19,-8Z', pal('#63405a', '#3a2142'), -22, -2, 1.9);
      // leaf rim around the face, with white ribs
      cel(c, 'M-25,20 C-36,4 -36,-22 -19,-29 C-4,-41 22,-39 32,-20 C37,-9 35,2 31,10 C28,2 28,-5 26,-11 Q17,-8 14,-17 Q5,-12 0,-20 Q-7,-13 -14,-17 Q-15,-9 -21,-8 C-23,2 -21,12 -15,21 C-19,24 -23,24 -25,20Z', pal('#c4ee84', '#76bd58', '#f6ffd2'), -40, 22);
      line(c, 'M4,-35 C1,-30 1,-25 0,-22 M2,-29 l-10,-4 M2,-28 l12,-5 M-27,-14 C-29,-4 -28,6 -22,16 M32,-10 l-3,7', '#fbffe4', 2.3);
      line(c, 'M2,-36 C-2,-47 8,-51 12,-45 C13,-41 8,-40 7,-43', '#2f6a42', 5.4); line(c, 'M2,-36 C-2,-47 8,-51 12,-45 C13,-41 8,-40 7,-43', '#a5dc6a', 2.6);
      finish(c, LOOKS.tofu, mood);
    },
  },

  // Sausage in sticky rice: a sausage pompadour, a rice-white jacket and a lot of confidence.
  sausage: {
    skin: TAN, sleeve: pal('#fffaf0', '#d2bfd0', '#ffffff'), cuff: RED, hand: TAN, legs: pal('#544a86', '#2d2658'), shoe: RED, sole: '#ffd27a',
    hip: -20, legX: 6, legW: 8, armW: 9.5, fist: 7.2, sh: [15, -45], headAt: [2, -72],
    eye: { x: [-6, 16], y: 5, rx: 6.4, ry: 7.2, iris: ['#a02c2c', '#ffa04c'], style: 'sharp', brow: '#7a1f36' },
    back(c, mood, t) {
      const w = Math.sin(t * 0.14) * 3;
      cel(c, new Path2D(`M-10,-28 C-22,-32 -31,${-24 + w} -40,${-29 + w} C-35,${-18 + w} -24,-16 -10,-22Z`), LEAF, -32, -16);
      cel(c, new Path2D(`M-10,-26 C-20,-23 -25,${-13 - w} -34,${-10 - w} C-24,${-6 - w} -14,-12 -8,-20Z`), LEAF, -26, -6);
    },
    body(c) {
      cel(c, 'M-15,-53 C-5,-56 9,-56 17,-53 C19,-42 17,-30 15,-19 C6,-15 -6,-15 -13,-19 C-15,-30 -17,-42 -15,-53Z', RED, -55, -16);
      line(c, 'M0,-44 h8 M0,-38 h8 M0,-32 h8', '#ffb08f', 2.2);
      cel(c, 'M-15,-54 L-3,-55 L1,-42 L-5,-39 C-5,-32 -5,-27 -6,-22 L-17,-22 C-18,-32 -19,-44 -15,-54Z', RICE, -55, -20);
      cel(c, 'M17,-54 L9,-55 L8,-42 L13,-39 C12,-32 12,-27 12,-22 L18,-22 C20,-32 21,-44 17,-54Z', RICE, -55, -20);
      for (const [x, y, a] of [[-12, -46, 0.6], [-9, -34, 1], [-14, -29, 0.2], [16, -44, 0.9], [15, -31, 0.3]]) fill(c, ell(x, y, 2.3, 1.3, a), '#e3cdd6');
      cel(c, box(-16, -25, 33, 7, 3.5), LEAF, -25, -18, 2);
      cel(c, 'M2,-27 C9,-31 14,-25 10,-18 C7,-15 2,-15 0,-19 C-2,-23 -1,-26 2,-27Z', CREAM, -30, -15, 1.8); line(c, 'M5,-26 v8 M8.6,-25 l-1,6', '#d9b4a4', 1.3);
    },
    head(c, mood) {
      face(c, LOOKS.sausage, mood);
      if (mood === 'calm') { line(c, 'M1,16 Q9,20 16,13', INK, 2.4); line(c, 'M15,11 q3,1 2,4', INK, 1.7); }
      else if (mood === 'fierce') maw(c, 'M-1,14 L16,12.6 C16,23 2,24 -1,14Z', 15, true, 'M0,12 H17 V16 L1,17Z');
      else hurtMouth(c, 7, 16);
      cel(c, 'M-27,13 C-36,-6 -33,-24 -14,-29 C0,-28 18,-26 27,-14 C18,-18 6,-17 -4,-14 C-12,-11 -16,-6 -17,5 L-20,3 L-21,14Z', pal('#a32a40', '#651a39', '#e0605a'), -30, 14);
      const dog = P('M-28,-13 C-39,-33 -16,-45 5,-41 C16,-49 40,-48 43,-33 C45,-19 32,-13 22,-19 C9,-26 -8,-24 -16,-16 C-21,-10 -26,-9 -28,-13Z');
      cel(c, 'M41,-34 L52,-42 L50,-33 L55,-27 L42,-27Z', pal('#f0705a', '#b23048'), -42, -27, 2);
      cel(c, dog, pal('#ee5340', '#a81f3e', '#ff9c7c'), -47, -12);
      c.save(); c.clip(dog); line(c, 'M-22,-30 l7,8 M-8,-37 l6,9 M8,-40 l5,10 M24,-42 l3,12', '#8f1b3399', 3.2); c.restore();
      line(c, 'M9,-41.5 C18,-46 30,-45 35,-38 M-23,-29 C-18,-35 -12,-38 -4,-38', '#ffd9c4', 3.6);
      line(c, 'M41,-38 q3,6 0,11', '#ffe9b0', 2.8);
      finish(c, LOOKS.sausage, mood);
    },
  },

  // Fried cutlet: a gentle giant inside a crunchy golden mane.
  cutlet: {
    skin: BRONZE, hooded: true, sleeve: pal('#e0643f', '#9a2f3c', '#ffa070'), cuff: CREAM, hand: GOLD, legs: pal('#8a5a48', '#5a3140'), shoe: pal('#a86b3e', '#6e3b34'), sole: '#ffdf9c',
    hip: -18, legX: 10, stance: 1.25, legW: 14, armW: 15, fist: 10.5, foot: 1.2, sh: [25, -46], push: 6, headAt: [3, -74],
    eye: { x: [-6, 16], y: 2, rx: 5.8, ry: 6.8, iris: ['#5a2f22', '#c98242'], style: 'happy', brow: '#a35a1a', browW: 4.6 },
    hairBack(c) { cel(c, fluffy(2, 0, 36, 33, 13, 0.3), pal('#ee9a30', '#b0541c', '#ffd878'), -38, 38, 2.4); },
    body(c) {
      cel(c, 'M-23,-58 C-38,-50 -40,-28 -31,-17 C-18,-9 21,-9 33,-17 C42,-29 39,-51 25,-58 C12,-62 -10,-62 -23,-58Z', pal('#e0643f', '#9a2f3c', '#ffa070'), -60, -10, 2.4);
      cel(c, 'M-20,-41 L-13,-46 L-7,-41 L-1,-46 L5,-41 L11,-46 L17,-41 L24,-45 L29,-15 C14,-9 -12,-9 -25,-15Z', pal('#f7d196', '#c98a4e', '#fff0cc'), -46, -10, 2.2);
      line(c, 'M-18,-41 L-21,-55 M22,-43 L25,-55', '#8a4a30', 4);
      ball(c, 3, -26, 10.5, RED, 1.9);
      fill(c, 'M-2,-29 C-1,-35 9,-33 7,-27 L10,-23 C12,-23 12,-20 9,-21 C9,-18 6,-20 7,-22 L4,-25 C0,-23 -3,-25 -2,-29Z', '#fff6e4');
    },
    head(c, mood) {
      cel(c, HEAD, BRONZE, -28, 30, 0);
      cel(c, 'M-28,-2 C-26,-34 32,-34 32,-2 L27,-9 L20,-7 L14,-14 L6,-10 L-2,-15 L-9,-9 L-17,-11 L-22,-2Z', pal('#ffb53e', '#d8772a', '#ffe9a0'), -30, 0, 0, 0);
      const crust = bumpy([[-31, -10], [-25, -24], [-12, -32], [4, -34], [20, -30], [31, -19], [34, -5], [26, -11], [15, -14], [5, -12], [-6, -14], [-16, -10], [-22, -1]], 0.24);
      cel(c, crust, pal('#ffb53e', '#d8772a', '#ffe9a0'), -36, 0);
      const L = LOOKS.cutlet; blush(c, L.eye); eyes(c, L.eye, mood);
      const beard = bumpy([[-31, -1], [-22, 9], [-12, 13], [-2, 10], [5, 8], [12, 10], [21, 12], [29, 7], [35, -2], [36, 13], [28, 26], [14, 33], [-4, 33], [-20, 27], [-30, 14]], 0.22);
      cel(c, beard, pal('#ffb53e', '#d8772a', '#ffe9a0'), 0, 38);
      for (const [x, y, r] of [[-20, -19, 0.4], [-5, -25, -0.5], [12, -25, 0.8], [25, -15, -0.2], [-23, 13, 0.6], [-13, 25, -0.4], [6, 30, 0.3], [21, 25, -0.8], [30, 11, 0.2]]) { fill(c, ell(x, y, 3, 2, r), '#fff0b0'); fill(c, ell(x + 4.4, y + 3.6, 1.6, 1.2, r), '#b9601f'); }
      if (mood === 'calm') maw(c, 'M-4,15 Q6,18 17,15 C16,27 -2,27 -4,15Z', 19, 6, 'M-5,14 H18 V18 H-5Z');
      else if (mood === 'fierce') maw(c, 'M-4,15 L18,14 C18,28 -2,29 -4,15Z', 19, 6, 'M-5,13 H19 V17.4 H-5Z');
      else hurtMouth(c, 6, 20, 6);
      ball(c, 7, 9.6, 6, pal('#e99a6a', '#b8604a', '#ffd0a0'), 2, 4.8);
      finish(c, LOOKS.cutlet, mood);
    },
  },

  // Mango shaved ice: snow-white hair, mango cubes and a dress like a heaped bowl.
  mango: {
    skin: ROSY, sleeve: pal('#8fd0ff', '#4a86dc', '#dff3ff'), cuff: WHITE, hand: ROSY, legs: ROSY, shoe: pal('#5fb0f5', '#3a68c8'), sole: '#ffffff',
    hip: -17, legX: 6, legW: 7, armW: 8.5, fist: 6.6, sh: [13, -43], headAt: [2, -70],
    eye: { x: [-7, 16], y: 5, rx: 6.4, ry: 8.8, iris: ['#c4560c', '#ffe066'], lash: true, brow: '#6f97d8', browW: 2.4 },
    hairBack(c, mood, t) {
      const w = Math.sin(t * 0.1) * 3;
      cel(c, new Path2D(`M-29,-12 C-42,8 -36,28 ${-45 + w},44 C${-47 + w},54 ${-57 + w},55 ${-61 + w},52 C${-54 + w},68 ${-34 + w},65 ${-29 + w},56 C-22,64 -9,60 -8,50 C0,46 5,36 7,26 L27,24 C35,10 35,-6 32,-14 C22,-37 -20,-37 -29,-12Z`), pal('#d6ecff', '#83a9ea', '#ffffff'), -32, 64);
      line(c, new Path2D(`M-27,8 C-27,26 -31,40 ${-43 + w},51 M-14,24 C-14,36 -17,46 -23,54`), '#ffffff', 2.8);
    },
    body(c) {
      const tier = (y, a, h, p) => {
        const n = 5, s = a * 2 / n; let d = `M${-a + 5},${y - h} L${a - 3},${y - h} L${a + 1},${y}`;
        for (let i = 0; i < n; i++) d += ` q${-s / 2},6 ${-s},0`;
        cel(c, d + 'Z', p, y - h, y + 4, 2);
      };
      tier(-15, 24, 11, WHITE); tier(-22, 21, 11, GOLD); tier(-30, 17, 12, WHITE);
      cel(c, 'M-13,-52 C-5,-55 8,-55 15,-52 C16,-46 15,-40 14,-34 L-11,-34 C-13,-40 -14,-46 -13,-52Z', pal('#6db7f7', '#3a68c8'), -54, -34, 2);
      cel(c, bumpy([[-13, -54], [2, -56], [17, -54], [23, -47], [20, -39], [10, -41], [2, -38], [-7, -41], [-17, -38], [-20, -46]], 0.2), WHITE, -57, -37);
      for (const x of [-1, 7]) ball(c, x, -39, 3.4, GOLD, 1.6);
    },
    head(c, mood) {
      face(c, LOOKS.mango, mood);
      if (mood === 'calm') maw(c, 'M2,15 Q6.5,16.6 11,15 C10,20.5 3,20.5 2,15Z', 15); else if (mood === 'fierce') maw(c, 'M1,15 C5,13 9,13 13,14.6 C12,22 2,22 1,15Z', 15.5); else hurtMouth(c, 6, 16);
      const ice = pal('#e4f4ff', '#94b9f2', '#ffffff');
      cel(c, 'M-28,-8 C-34,10 -25,18 -32,34 C-22,33 -16,20 -20,9 C-22,2 -19,-5 -16,-11Z', ice, -10, 34, 2);
      cel(c, 'M28,-10 C35,0 31,14 35,22 C27,20 24,10 26,0Z', ice, -10, 22, 2);
      cel(c, 'M-30,5 C-38,-40 38,-44 33,4 C27,-2 26,-8 24,-13 C16,-10 7,-13 3,-21 C1,-13 -7,-9 -15,-10 C-16,-3 -17,3 -20,10Z', ice, -36, 10);
      line(c, 'M-21,-17 C-13,-29 3,-32 17,-26', '#ffffff', 4);
      for (const [x, y, r, s] of [[-24, -25, -0.5, 14], [-10, -34, -0.1, 12], [-29, -11, -0.9, 10]]) at(c, x, y, r, () => { cel(c, box(-s / 2, -s / 2, s, s, 3.4), pal('#ffc22e', '#ee7f1c', '#ffee9a'), -s / 2, s / 2, 2); shine(c, s * 0.15, -s * 0.24, s * 0.2, s * 0.11, 0); });
      finish(c, LOOKS.mango, mood);
    },
  },

  // Scallion pancake: a scrappy kid with a leafy ponytail and a flaky pancake beret.
  scallion: {
    skin: SKIN, sleeve: pal('#ffd460', '#dc8c34'), cuff: LEAF, hand: SKIN, legs: pal('#4fa06a', '#28644f'), shoe: pal('#ff7440', '#c23048'), sole: '#fff6e0', lace: '#fff6e0',
    hip: -17, legX: 7, legW: 9, armW: 9.5, fist: 7, sh: [15, -43], headAt: [2, -70],
    eye: { x: [-7, 16], y: 5, rx: 6.7, ry: 8, iris: ['#2b8a45', '#c8f56c'], brow: '#2f7a45', browW: 3.2 },
    hairBack(c, mood, t) {
      const w = Math.sin(t * 0.12) * 3;
      for (const [d, p] of [
        [`M-18,-22 C-26,-44 ${-36 + w},-52 ${-55 + w},-46 C${-42 + w},-40 -36,-30 -25,-12Z`, LEAF],
        [`M-20,-18 C-38,-36 ${-52 + w},-32 ${-63 + w},-13 C${-48 + w},-20 -36,-12 -22,-5Z`, pal('#a3e35e', '#55a84c', '#eaffb0')],
        [`M-21,-13 C-40,-15 ${-47 + w},2 ${-51 + w},22 C${-40 + w},6 -31,4 -21,2Z`, LEAF],
      ]) cel(c, new Path2D(d), p, -48, 20);
      cel(c, box(-33, -21, 13, 15, 6), pal('#ffffff', '#c9e2a0', '#ffffff'), -21, -6); line(c, 'M-28,-19 v11', '#ff7440', 3.6);
      cel(c, 'M-28,-8 C-33,-36 34,-38 32,-6 C32,8 30,16 25,20 L-20,22 C-27,14 -28,2 -28,-8Z', pal('#5cb04c', '#2f7a48'), -30, 22);
    },
    body(c) {
      cel(c, 'M-15,-52 C-5,-55 8,-55 16,-52 C18,-42 19,-30 20,-18 C9,-12 -8,-12 -18,-18 C-17,-30 -17,-42 -15,-52Z', pal('#ffd460', '#dc8c34', '#fff3b4'), -54, -12);
      line(c, 'M-7,-53 L4,-44 L14,-53 M4,-44 C6,-36 6,-28 6,-24', '#3f8f48', 3.2);
      for (const [x, y] of [[-12, -38], [14, -36], [-9, -31]]) line(c, ell(x, y, 2.4, 1.9), '#5cb04c', 2);
      cel(c, box(-18, -27, 38, 7, 3.5), LEAF, -27, -20, 2);
      cel(c, 'M-10,-24 C-18,-20 -19,-12 -21,-7 L-13,-9 L-8,-5 L-5,-21Z', LEAF, -24, -5, 1.9); ball(c, -7, -23.4, 3.6, LEAF, 1.8);
    },
    head(c, mood) {
      face(c, LOOKS.scallion, mood);
      for (const [x, y] of [[-16, 14], [-12, 17], [-18, 18]]) fill(c, ell(x, y, 1.1), '#e08a68');
      if (hurting(mood)) hurtMouth(c, 6, 17);
      else { maw(c, 'M-1,14 L14,13.4 C14,24 0,24 -1,14Z', 16, true, 'M1,13 h5 v4.6 h-5Z M7.6,13 h5 v4.4 h-5Z'); }
      at(c, 24, 14, -0.5, () => { cel(c, box(-5.4, -2.8, 10.8, 5.6, 2.6), pal('#ffe0b0', '#e0a878'), -3, 3, 1.4); fill(c, ell(0, 0, 0.8), '#c98a5c'); });
      cel(c, 'M-28,5 C-36,-34 36,-38 33,2 L26,-9 L21,-1 L14,-13 L7,-7 L3,-16 L-7,-7 L-9,-14 L-17,-5 C-19,0 -19,7 -22,14Z', pal('#8bd554', '#43994e', '#dcf79a'), -30, 14);
      at(c, 1, -28, -0.13, () => {
        cel(c, 'M-2,-13 C-4,-22 5,-24 6,-13Z', LEAF, -22, -13, 1.9);
        cel(c, bumpy([[-33, 2], [-26, -8], [-10, -14], [10, -14], [26, -9], [35, 1], [25, 8], [0, 11], [-24, 8]], 0.13), pal('#f9cf74', '#cf7f34', '#fff3bc'), -16, 12);
        line(c, 'M-23,2 C-18,-9 10,-12 19,-4 C24,4 3,7 -5,3 C-11,-1 -2,-6 6,-3', '#d48a38', 2.4);
        for (const [x, y] of [[-21, -3], [-5, -10], [16, -8], [24, 1], [-11, 5], [9, 6]]) { line(c, ell(x, y, 2.8, 2), '#3f8f48', 2.1); }
      });
      finish(c, LOOKS.scallion, mood);
    },
  },
};

export function drawCharacter(c, kind, pose, t) { rig(c, LOOKS[kind], pose, t); }
