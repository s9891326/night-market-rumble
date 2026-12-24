// Visual effects: particles, shockwaves, projectile art, attack trails and the
// ultimate-move announcement. Purely cosmetic; nothing here affects the fight.
import { VW, VH } from './stages.js';
import { KINDS, moveOf } from './fighters.js';
import { LEVELS, DIFFS, ITEMS } from './levels.js';
import { INK, blob, rr, oval, poly } from './draw.js';

// Colour sets by fighter or element: light, main, deep.
const HUES = {
  boba: ['#ffe9c9', '#c98a5a', '#5a2f28'], tofu: ['#e8f7a0', '#a4cf4a', '#5f8a2c'], broth: ['#ffe0a0', '#d98a35', '#7a3f1a'],
  sausage: ['#fff0a0', '#ff8a30', '#d8362a'], cutlet: ['#fff2b8', '#ffc23d', '#c9741a'], mango: ['#ffffff', '#9fdcff', '#4a90dc'],
  scallion: ['#f3ffc0', '#8fdc55', '#3f8f3c'], roach: ['#ffe0b8', '#c98a55', '#6b3c22'], rat: ['#ffffff', '#b8c2d6', '#5c6680'],
  drum: ['#f0e58a', '#a89a2c', '#4d5220'], fire: ['#fff3a8', '#ff9a33', '#e0402a'], spark: ['#ffffff', '#ffe08a', '#ff8a3d'],
  skeeter: ['#ffd9e4', '#d86a94', '#7a2f55'], bag: ['#ffffff', '#cfe6f2', '#7fa6bd'], can: ['#ffffff', '#c3ccd6', '#7a5a45'],
  ratboss: ['#ffe9a8', '#e0b040', '#5c6680'], wok: ['#fff3a8', '#ff9a33', '#e0402a'], trash: ['#e6f0a8', '#9aa84a', '#4f5a3c'],
  block: ['#ffffff', '#bfe6ff', '#5aa0dc'], heal: ['#f6ffd8', '#a8ec7c', '#4fae52'],
};
const hue = k => HUES[k] || HUES.spark;
const FONT = '"NMR Round","Noto Sans TC","Microsoft JhengHei",sans-serif';
const rand = (a, b) => a + Math.random() * (b - a);

// Soft dots are painted once per colour and stamped, which is far cheaper than gradients.
const dots = {};
function dot(color, soft) {
  const key = color + soft;
  if (dots[key]) return dots[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, color); g.addColorStop(soft ? 0.35 : 0.6, color + (soft ? '88' : 'dd')); g.addColorStop(1, color + '00');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  return (dots[key] = cv);
}
const stamp = (c, color, x, y, r, a, soft = true) => { c.globalAlpha = a; c.drawImage(dot(color, soft), x - r, y - r, r * 2, r * 2); };

const LIMIT = 420;

export class Effects {
  constructor() { this.reset(); }
  reset() { this.parts = []; this.marks = []; this.shake = 0; this.flash = 0; this.banner = null; this.notice = null; }

  add(o) { if (this.parts.length < LIMIT) this.parts.push({ vx: 0, vy: 0, vz: 0, g: 0, drag: 1, age: 0, life: 24, size: 6, spin: 0, turn: 0, ...o }); }
  spray(n, x, y, z, speed, o) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = speed * rand(0.35, 1);
      this.add({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ...o, life: (o.life || 24) * rand(0.7, 1.2), size: (o.size || 6) * rand(0.7, 1.3), turn: rand(0, 6) });
    }
  }
  ring(x, y, z, r, color, o) { this.add({ kind: 'ring', x, y, z, size: r, color, life: 20, width: 7, ...o }); }
  text(x, y, z, text, color, size = 20) { this.add({ kind: 'text', x: x + rand(-8, 8), y, z, vy: 2.6, g: 0.07, text, color, size, life: 46 }); }

  event([type, x, y, z, v, k]) {
    const [light, main, deep] = hue(k);
    switch (type) {
      case 'hit':
        this.add({ kind: 'star', x, y, z, size: 27, color: light, edge: main, life: 11, turn: rand(0, 6) });
        this.spray(6, x, y, z, 6, { kind: 'spark', color: main, life: 14, size: 3, drag: 0.9 });
        if (v) this.text(x, y + 24, z, String(v), '#fff6dc', 19);
        break;
      case 'smash':
        this.shake = Math.max(this.shake, 6);
        this.add({ kind: 'star', x, y, z, size: 48, color: '#ffffff', edge: main, life: 15, turn: rand(0, 6) });
        this.ring(x, y, z, 70, light, { life: 16, flat: 1 });
        this.spray(13, x, y, z, 10, { kind: 'spark', color: main, life: 20, size: 4, drag: 0.9 });
        this.spray(5, x, y, z, 6, { kind: 'chip', color: deep, life: 30, size: 5, g: 0.35, spin: 0.3 });
        if (v) this.text(x, y + 30, z, String(v), v >= 15 ? '#ffd34d' : '#fff6dc', v >= 15 ? 29 : 23);
        break;
      case 'block': {
        const b = hue('block');
        this.ring(x, y, z, 34, b[1], { life: 13, flat: 1 });
        this.spray(7, x, y, z, 6, { kind: 'spark', color: b[1], life: 13, size: 3, drag: 0.88 });
        break;
      }
      case 'break':
        this.shake = Math.max(this.shake, 6);
        this.spray(14, x, y - 20, z, 8, { kind: 'chip', color: '#bfe6ff', life: 34, size: 7, g: 0.3, spin: 0.25 });
        this.text(x, y + 20, z, '破防！', '#ff9a6b', 24);
        break;
      case 'daze':
        this.shake = Math.max(this.shake, 8);
        this.spray(18, x, y - 20, z, 7, { kind: 'chip', color: '#ffd34d', life: 40, size: 7, g: 0.25, spin: 0.2 });
        this.text(x, y + 30, z, '暈眩！', '#ffd34d', 32);
        break;
      case 'burst':
        this.shake = Math.max(this.shake, 6);
        this.add({ kind: 'glow', x, y: y + 12, z, size: v * 1.2, color: main, life: 14, grow: 0.4 });
        this.ring(x, 0, z, v * 1.15, light, { life: 20 });
        this.spray(9, x, y + 14, z, 6, { kind: 'puff', color: light, life: 26, size: 17, drag: 0.88 });
        this.spray(12, x, y + 14, z, 9, { kind: k === 'mango' ? 'shard' : 'chip', color: main, life: 32, size: 6, g: 0.38, spin: 0.25 });
        break;
      case 'shock': case 'quake': {
        const big = type === 'quake';
        this.shake = Math.max(this.shake, big ? 15 : 7);
        if (big) this.flash = 0.35;
        this.ring(x, 0, z, v * 1.1, light, { life: big ? 32 : 24, width: big ? 14 : 9 });
        this.ring(x, 0, z, v * 0.8, main, { life: big ? 26 : 18, width: 6 });
        this.marks.push({ kind: k === 'mango' ? 'frost' : 'crack', x, z, r: v * 0.75, color: k === 'mango' ? '#dff4ff' : INK, age: 0, life: 100, turn: rand(0, 6) });
        for (let i = 0, n = big ? 26 : 14; i < n; i++) {
          const a = i / n * 6.283, d = v * rand(0.35, 0.8);
          this.add({ kind: 'puff', x: x + Math.cos(a) * d, y: 5, z: z + Math.sin(a) * d * 0.5, vx: Math.cos(a) * 2.4, vy: rand(0.4, 1.6), color: light, size: big ? 24 : 16, life: 30, drag: 0.93 });
          this.add({ kind: k === 'mango' ? 'shard' : 'chip', x: x + Math.cos(a) * d * 0.7, y: 4, z, vx: Math.cos(a) * 4, vy: rand(4, big ? 11 : 7), g: 0.42, color: main, size: 7, life: 40, spin: 0.25 });
        }
        break;
      }
      case 'skill':
        this.ring(x, 6, z, 62, main, { life: 18 });
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; this.add({ kind: 'glow', x: x + Math.cos(a) * 44, y: 24 + Math.sin(a) * 22, z, vx: -Math.cos(a) * 2, vy: 2.4, color: main, size: 10, life: 22 }); }
        break;
      case 'ult':
        this.banner = { kind: k, age: 0, life: 66 };
        this.shake = Math.max(this.shake, 5);
        for (let i = 0; i < 30; i++) this.add({ kind: 'glow', x: x + rand(-46, 46), y: rand(0, 30), z, vy: rand(2, 6), color: i % 3 ? main : light, size: rand(8, 18), life: rand(28, 52) });
        this.ring(x, 0, z, 150, light, { life: 32, width: 11 });
        break;
      case 'pull': this.add({ kind: 'swirl', x, y: 34, z, size: v, color: main, life: 46 }); break;
      case 'heal':
        for (let i = 0; i < 12; i++) this.add({ kind: 'plus', x: x + rand(-30, 30), y: rand(0, 60), z, vy: rand(1, 2.2), color: hue('heal')[i % 2], size: rand(5, 9), life: rand(28, 46) });
        this.ring(x, 0, z, 56, hue('heal')[1], { life: 26 });
        this.text(x, y + 16, z, '+' + v, '#a8ec7c', 23);
        break;
      case 'buff':
        this.ring(x, 0, z, 80, '#ffe08a', { life: 24 });
        this.spray(16, x, y, z, 6, { kind: 'chip', color: '#ffc23d', life: 30, size: 6, g: 0.18, spin: 0.2 });
        break;
      case 'sting': this.spray(3, x, y - 20, z, 3, { kind: k === 'fire' ? 'glow' : 'bubble', color: hue(k === 'fire' ? 'fire' : k === 'oilpool' ? 'drum' : 'tofu')[1], life: 24, size: 7, g: -0.05 }); break;
      case 'thud': for (const d of [-1, 1]) for (let i = 0; i < 4; i++) this.add({ kind: 'puff', x: x + d * 16, y: 4, z, vx: d * rand(1, 3), vy: rand(0.2, 1), color: '#e6dccb', size: 12, life: 22, drag: 0.92 }); break;
      case 'jump': if (y < 5) this.spray(5, x, 4, z, 2, { kind: 'puff', color: '#e6dccb', life: 18, size: 9 }); break;
      case 'item': {
        const [colour, text] = ITEMS[k].pow ? ['#ff8a5a', ITEMS[k].note] : ITEMS[k].haste ? ['#7fe6da', ITEMS[k].note] : ITEMS[k].armor ? ['#ffd34d', ITEMS[k].note] : ['#fff6dc', ITEMS[k].name];
        this.text(x, y + 42, z, text, colour, 19); this.ring(x, 0, z, 60, colour, { life: 22 });
        break;
      }
      case 'wave': this.notice = { wave: v, boss: k, age: 0, life: v === 1 || k ? 130 : 70 }; if (k) this.shake = 10; break;
      case 'empty': this.text(x, y, z, '香氣不足', '#c8d3ea', 18); break;
      case 'ko':
        this.shake = Math.max(this.shake, 11);
        this.add({ kind: 'star', x, y, z, size: 76, color: '#ffffff', edge: '#ff8a3d', life: 20, turn: rand(0, 6) });
        this.ring(x, 0, z, 120, '#ffe08a', { life: 28, width: 10 });
        this.spray(22, x, y, z, 12, { kind: 'spark', color: '#ffd34d', life: 28, size: 5, drag: 0.92 });
        this.text(x, y + 60, z, 'KO！', '#ff6b4d', 36);
        break;
    }
  }

  // Advance everything, and let fighters and projectiles shed particles as they move.
  update(view, dt) {
    const chance = perTick => Math.random() < perTick * dt;
    for (const f of view.fighters) {
      if (f.st === 'ko') continue;
      if (f.st === 'run' && chance(0.3)) this.add({ kind: 'puff', x: f.x - f.face * 12, y: 4, z: f.z, vx: -f.face, vy: 0.5, color: '#e6dccb', size: 10, life: 20 });
      if (f.poison && chance(0.14)) this.add({ kind: 'bubble', x: f.x + rand(-18, 18), y: rand(40, 90), z: f.z + 1, vy: 1, color: '#a4cf4a', size: 5, life: 30 });
      if (f.frozen && chance(0.12)) this.add({ kind: 'shard', x: f.x + rand(-28, 28), y: rand(10, 90), z: f.z + 1, vy: -0.4, color: '#ffffff', size: 4, life: 26, spin: 0.1 });
      if (f.armor && chance(0.2)) this.add({ kind: 'glow', x: f.x + rand(-34, 34), y: rand(0, 40), z: f.z + 1, vy: 1.6, color: '#ffc23d', size: 7, life: 26 });
      if (f.mp >= 100 && f.slot >= 0 && chance(0.16)) this.add({ kind: 'glow', x: f.x + rand(-24, 24), y: rand(0, 14), z: f.z + 1, vy: 2, color: hue(f.kind)[1], size: 7, life: 30 });
      if (f.st === 'atk' && moveOf(f.kind, f.mv)?.cost) {
        const m = moveOf(f.kind, f.mv);
        if ((m.lunge || m.rise) && f.t >= (m.on ?? 0) && f.t <= (m.off ?? 0) && chance(0.8)) this.add({ kind: f.kind === 'sausage' ? 'glow' : 'puff', x: f.x - f.face * 18, y: f.y + rand(15, 75), z: f.z - 1, vx: -f.face * 1.5, vy: f.kind === 'sausage' ? 1.6 : 0, color: hue(f.kind)[f.kind === 'sausage' ? 1 : 0], size: 14, life: 20 });
      }
    }
    for (const s of view.shots) {
      if (s.look === 'fire') { if (chance(0.35)) this.add({ kind: 'glow', x: s.x + rand(-24, 24), y: rand(4, 22), z: s.z + rand(-6, 6), vy: rand(1, 2.6), color: hue('fire')[Math.random() < 0.6 ? 1 : 2], size: 11, life: 24 }); }
      else if (s.look === 'stink') { if (chance(0.22)) this.add({ kind: 'bubble', x: s.x + rand(-0.7, 0.7) * s.r, y: rand(0, 30), z: s.z + rand(-20, 20), vy: 1.1, color: '#bfe066', size: 6, life: 40 }); }
      else if (s.look === 'oilpool') { if (chance(0.1)) this.add({ kind: 'bubble', x: s.x + rand(-0.6, 0.6) * s.r, y: 2, z: s.z, vy: 0.5, color: '#a89a2c', size: 6, life: 24 }); }
      else if (s.look === 'geyser' && s.age < 16 && chance(0.9)) this.add({ kind: 'glow', x: s.x + rand(-14, 14), y: rand(20, 90), z: s.z + 1, vx: rand(-2, 2), vy: 3, g: 0.25, color: '#ffbf66', size: 9, life: 24 });
      else if (['pearl', 'ice', 'pancake', 'pickle', 'oil', 'junk', 'ember', 'gust'].includes(s.look) && chance(0.55)) {
        this.add({ kind: s.look === 'ice' ? 'shard' : 'glow', x: s.x, y: s.y + rand(-6, 6), z: s.z - 1, color: hue({ pearl: 'boba', ice: 'mango', pancake: 'scallion', pickle: 'tofu', oil: 'drum', junk: 'trash', ember: 'fire', gust: 'bag' }[s.look])[1], size: s.look === 'ice' ? 5 : 10, life: 16, spin: 0.1 });
      }
    }
    for (const p of this.parts) {
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= p.g * dt; p.turn += p.spin * dt;
      if (p.drag < 1) { const d = p.drag ** dt; p.vx *= d; p.vy *= d; }
      if (p.y < 0 && p.g > 0) { p.y = 0; p.vy *= -0.35; p.vx *= 0.6; }
    }
    this.parts = this.parts.filter(p => p.age < p.life);
    for (const m of this.marks) m.age += dt;
    this.marks = this.marks.filter(m => m.age < m.life);
    this.shake *= 0.86 ** dt; this.flash *= 0.8 ** dt;
    if (this.notice && (this.notice.age += dt) > this.notice.life) this.notice = null;
    if (this.banner && (this.banner.age += dt) > this.banner.life) this.banner = null;
  }

  // Ground decals and zones, under the fighters.
  drawGround(c, view, spot) {
    if (this.banner) { const b = this.banner; c.globalAlpha = 0.5 * Math.min(1, b.age / 6, (b.life - b.age) / 14); c.fillStyle = '#0b0a1e'; c.fillRect(-30, -30, VW + 60, VH + 60); }
    for (const m of this.marks) {
      spot(m, () => {
        c.scale(1, 0.34); c.rotate(m.turn); c.globalAlpha = 0.5 * Math.min(1, (m.life - m.age) / 40); c.strokeStyle = m.color; c.lineCap = 'round';
        for (let i = 0; i < 9; i++) {
          const a = i * 0.698, r = m.r * (0.6 + (i * 37 % 10) / 22);
          c.lineWidth = m.kind === 'frost' ? 4 : 6; c.beginPath(); c.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); c.lineTo(Math.cos(a + 0.13) * r * 0.55, Math.sin(a + 0.13) * r * 0.55); c.lineTo(Math.cos(a - 0.04) * r, Math.sin(a - 0.04) * r); c.stroke();
        }
      });
    }
    for (const s of view.shots) {
      if (!s.r) continue;
      const fade = Math.min(1, s.life / 30, s.age / 6), col = hue({ stink: 'tofu', fire: 'fire', oilpool: 'drum', geyser: 'broth', spike: 'mango', quake: 'cutlet', flame: 'fire' }[s.look]);
      spot(s, () => {
        c.scale(1, 0.36);
        if (s.look === 'oilpool') { c.globalAlpha = 0.85 * fade; blob(c, '#4d4a1c', oval(0, 0, s.r, s.r)); blob(c, '#7d7429', oval(-s.r * 0.2, -s.r * 0.2, s.r * 0.6, s.r * 0.5), 0); }
        else stamp(c, col[1], 0, 0, s.r * 1.25, 0.5 * fade);
      });
    }
    c.globalAlpha = 1;
  }

  // Everything above the fighters. `spot` moves the canvas to a world position.
  drawFront(c, at) {
    for (const p of this.parts) {
      if (p.kind === 'text') continue;
      at(p, () => this.particle(c, p));
    }
    for (const p of this.parts) if (p.kind === 'text') at(p, () => {
      const k = p.age / p.life, pop = p.age < 5 ? 1.5 - p.age * 0.1 : 1;
      c.globalAlpha = Math.min(1, (1 - k) * 2.5); c.scale(pop, pop); c.font = `900 ${p.size}px ${FONT}`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = INK;
      c.strokeText(p.text, 0, 0); c.fillStyle = p.color; c.fillText(p.text, 0, 0);
    });
    c.globalAlpha = 1;
  }

  particle(c, p) {
    const k = p.age / p.life, fade = 1 - k;
    if (p.kind === 'glow') { c.globalCompositeOperation = 'lighter'; stamp(c, p.color, 0, 0, p.size * (p.grow ? 0.6 + k * p.grow : 0.4 + fade * 0.7), fade * 0.85); }
    else if (p.kind === 'puff') stamp(c, p.color, 0, 0, p.size * (0.6 + k * 0.9), fade * 0.5, false);
    else if (p.kind === 'spark') {
      const v = Math.hypot(p.vx, p.vy) || 1, n = Math.min(22, 5 + v * 2.4);
      c.globalAlpha = fade; c.strokeStyle = p.color; c.lineWidth = p.size * fade + 0.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-p.vx / v * n, p.vy / v * n); c.stroke();
    } else if (p.kind === 'star') {
      const r = p.size * (0.55 + 0.45 * Math.sqrt(k)); c.rotate(p.turn); c.globalAlpha = Math.min(1, fade * 1.8);
      c.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, q = i % 2 ? r * 0.36 : r * (i % 4 ? 0.7 : 1); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath();
      c.fillStyle = p.color; c.fill(); c.strokeStyle = p.edge; c.lineWidth = 4 * fade + 1; c.lineJoin = 'round'; c.stroke();
    } else if (p.kind === 'ring') {
      const r = p.size * (1 - fade ** 3); c.globalAlpha = fade; c.strokeStyle = p.color; c.lineWidth = p.width * fade + 0.5;
      c.beginPath(); c.ellipse(0, 0, r, p.flat ? r : r * 0.36, 0, 0, 7); c.stroke();
    } else if (p.kind === 'swirl') {
      c.globalAlpha = Math.sin(k * 3.14) * 0.75; c.strokeStyle = p.color; c.lineWidth = 6; c.lineCap = 'round'; c.scale(1, 0.4);
      for (let i = 0; i < 4; i++) { const a = i * 1.571 + k * 9, r = p.size * (1.05 - k * 0.8); c.beginPath(); c.arc(0, 0, r, a, a + 0.95); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.6, a + 0.7, a + 1.5); c.stroke(); }
    } else if (p.kind === 'bubble') {
      c.globalAlpha = fade * 0.85; c.fillStyle = p.color; c.beginPath(); c.arc(0, 0, p.size, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-p.size * 0.3, -p.size * 0.3, p.size * 0.25, 0, 7); c.fill();
    } else if (p.kind === 'plus') {
      c.globalAlpha = fade; c.fillStyle = p.color; c.fillRect(-p.size, -p.size * 0.32, p.size * 2, p.size * 0.64); c.fillRect(-p.size * 0.32, -p.size, p.size * 0.64, p.size * 2);
    } else { // chip, shard
      const s = p.size; c.rotate(p.turn); c.globalAlpha = Math.min(1, fade * 2); c.fillStyle = p.color; c.strokeStyle = INK; c.lineWidth = 1.4;
      c.beginPath(); if (p.kind === 'shard') { c.moveTo(0, -s * 1.5); c.lineTo(s * 0.7, 0); c.lineTo(0, s * 1.5); c.lineTo(-s * 0.7, 0); } else { c.moveTo(-s, -s * 0.5); c.lineTo(s * 0.4, -s); c.lineTo(s, s * 0.4); c.lineTo(-s * 0.4, s * 0.8); }
      c.closePath(); c.fill(); if (s > 4) c.stroke();
    }
    c.globalCompositeOperation = 'source-over';
  }

  // Level title at the start, and a warning when a boss arrives.
  drawNotice(c, view) {
    const n = this.notice; if (!n || this.banner) return;
    const a = Math.min(1, n.age / 10, (n.life - n.age) / 18), pop = 1 + 0.4 * Math.max(0, 1 - n.age / 10), lv = LEVELS[view.level], quest = view.mode === 'quest';
    const [big, small] = n.boss ? [KINDS[n.boss].name, '頭目出現！'] : n.wave === 1 && quest ? [lv.name, `第 ${view.level + 1} 關　${DIFFS[view.diff].name}`] : [`第 ${n.wave} 波`, ''];
    c.save(); c.globalAlpha = a; c.translate(VW / 2, 206); c.scale(pop, pop); c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = INK;
    c.font = `900 ${small ? 54 : 38}px ${FONT}`; c.lineWidth = 13; c.strokeText(big, 0, 0); c.fillStyle = n.boss ? '#ff6b4d' : '#ffd34d'; c.fillText(big, 0, 0);
    c.font = `900 22px ${FONT}`; c.lineWidth = 8; c.strokeText(small, 0, -56); c.fillStyle = '#fffbe8'; c.fillText(small, 0, -56);
    c.restore();
  }

  // Name card and portrait when someone unleashes an ultimate.
  drawBanner(c, icon) {
    if (this.flash > 0.02) { c.globalAlpha = this.flash; c.fillStyle = '#fff3cf'; c.fillRect(0, 0, VW, VH); c.globalAlpha = 1; }
    const b = this.banner; if (!b) return;
    const [light, main, deep] = hue(b.kind), ease = 1 - (1 - Math.min(1, b.age / 11)) ** 3, out = Math.max(0, (b.age - b.life + 12) / 12), y = 118;
    c.save(); c.globalAlpha = 1 - out; c.translate(-VW * (1 - ease) + out * 120, 0);
    blob(c, deep, poly([[-20, y - 40], [VW + 20, y - 60], [VW + 20, y + 42], [-20, y + 60]]), 0);
    blob(c, main, poly([[-20, y - 31], [VW + 20, y - 51], [VW + 20, y + 33], [-20, y + 51]]), 0);
    c.strokeStyle = light; c.lineWidth = 3; c.lineCap = 'round';
    for (let i = 0; i < 14; i++) { const lx = ((i * 197 + b.age * 26) % (VW + 200)) - 100, ly = y - 34 + (i * 29) % 70; c.globalAlpha = 0.45 * (1 - out); c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + 60 + i * 5, ly - 1.5); c.stroke(); }
    c.globalAlpha = 1 - out;
    c.save(); c.beginPath(); c.rect(-20, 0, VW + 40, y + 47); c.clip(); c.drawImage(icon, 120 + ease * 30, y - 104, 230, 230); c.restore();
    c.font = `900 52px ${FONT}`; c.textAlign = 'left'; c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = INK;
    const name = KINDS[b.kind].s4.name; c.strokeText(name, 400, y + 14); c.fillStyle = '#fffbe8'; c.fillText(name, 400, y + 14);
    c.restore();
  }
}

// ---------- attack trails, drawn in the fighter's own space (feet at 0, 0) ----------
export function drawTrail(c, f) {
  if (f.st !== 'atk') return;
  const m = moveOf(f.kind, f.mv), [light, main, deep] = hue(f.kind), size = KINDS[f.kind].size || 1;
  const on = m.on ?? 0, off = m.off ?? 0, live = f.t >= on && f.t <= off + 4, k = Math.min(1, Math.max(0, (f.t - on) / Math.max(1, off - on + 4)));
  if (!live) return;
  c.save(); c.scale(f.face * size, size); c.globalAlpha = 1 - k * 0.8;
  const crescent = (r, a0, a1, thick, x = 0, y = -46) => {
    const end = a0 + (a1 - a0) * Math.min(1, 0.45 + k), way = a1 < a0;
    for (const [col, th] of [[main, thick], [light, thick * 0.45]]) {
      c.fillStyle = col; c.beginPath(); c.arc(x, y, r, a0, end, way); c.arc(x + (way ? -1 : -1) * th * 0.8, y, r - th * 0.4, end, a0, !way); c.closePath(); c.fill();
    }
  };
  if (f.mv === 'a1' || f.mv === 'a2') { c.strokeStyle = light; c.lineCap = 'round'; for (const [y, w] of [[-60, 3], [-48, 5], [-37, 3]]) { c.lineWidth = w; c.beginPath(); c.moveTo(30 + k * 20, y); c.lineTo(62 + k * 12, y); c.stroke(); } }
  else if (f.mv === 'a3' || f.mv === 'run' || f.mv === 'air') crescent(66, 1.25, -0.9, 22);
  else if (f.kind === 'boba' && f.mv === 's2') { blob(c, main, poly([[10, -62], [108, -48], [10, -34]]), 0); blob(c, light, poly([[10, -55], [122, -48], [10, -41]]), 0); }
  else if (f.kind === 'sausage' && f.mv === 's1') { for (let i = 0; i < 3; i++) crescent(58, f.t * 0.55 + i * 2.09, f.t * 0.55 + i * 2.09 + 1.5, 22); }
  else if (f.kind === 'sausage' && f.mv === 's2') crescent(74, 1.3, -1.7, 30);
  else if (f.kind === 'sausage' && f.mv === 's4') {
    c.globalAlpha = 0.85;
    for (let i = 0; i < 5; i++) { const q = (f.t * 0.17 + i * 0.2) % 1, y = -28 - (i * 31 + Math.floor(f.t / 6) * 17) % 52; c.globalAlpha = 1 - q; blob(c, i % 2 ? light : main, oval(38 + q * 62, y, 15, 9), 2.5); }
  } else if (f.kind === 'scallion' && f.mv === 's3') {
    const reach = 232 * Math.sin(Math.min(1, k * 1.25 + 0.25) * 1.571);
    for (const [col, w] of [[INK, 15], [deep, 10], [main, 5]]) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(30, -48); c.bezierCurveTo(reach * 0.35, -96 + k * 50, reach * 0.65, -8, reach, -50); c.stroke(); }
    blob(c, main, c2 => { c2.moveTo(reach - 12, -58); c2.quadraticCurveTo(reach + 20, -72, reach + 34, -46); c2.quadraticCurveTo(reach + 10, -34, reach - 12, -44); c2.closePath(); });
  } else if (m.lunge && m.dmg) { c.strokeStyle = main; for (const [r, w] of [[62, 11], [76, 5]]) { c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.arc(0, -48, r, -0.95, 0.95); c.stroke(); } }
  c.restore();
}

// ---------- projectiles and zones, drawn at their own position ----------
export function drawShot(c, s) {
  const r = s.life * 0.3, grow = Math.min(1, s.age / 5);
  switch (s.look) {
    case 'pearl': stamp(c, '#d98a5a', 0, 0, 24, 0.55); c.globalAlpha = 1; blob(c, '#4a2430', oval(0, 0, 12, 12)); blob(c, '#8a4a4a', oval(2, 3, 7, 6), 0); blob(c, '#ffffff', oval(-4, -5, 3.4, 2.4, -0.6), 0); break;
    case 'mine': {
      const armed = s.age > 30, blink = armed && s.age % 40 < 8;
      c.scale(grow, grow); if (blink) { stamp(c, '#ff8a5a', 0, -8, 34, 0.8); c.globalAlpha = 1; }
      for (const [x, y] of [[-11, -6], [11, -6], [0, -9], [-5, -18], [6, -18]]) { blob(c, blink ? '#a83a3a' : '#4a2430', oval(x, y, 9, 9), 3); blob(c, '#ffffff', oval(x - 3, y - 4, 2.4, 1.8), 0); }
      break;
    }
    case 'pickle': c.rotate(r); blob(c, '#f3f0c8', rr(-15, -13, 30, 26, 9)); blob(c, '#c9d98a', rr(-15, 2, 30, 11, 7), 0); c.fillStyle = '#e2703a'; c.fillRect(-9, -5, 18, 5); break;
    case 'ice': stamp(c, '#9fdcff', 0, 0, 34, 0.6); c.globalAlpha = 1; c.rotate(r * 0.5); blob(c, '#8ccdf5', poly([[-18, 0], [-8, -16], [10, -15], [19, 2], [7, 17], [-11, 14]])); blob(c, '#f2fbff', poly([[-12, -1], [-5, -11], [7, -10], [2, 0]]), 0); blob(c, '#ffc531', rr(-1, 0, 10, 9, 2), 2); break;
    case 'pancake': stamp(c, '#d6f08a', 0, 0, 34, 0.45); c.globalAlpha = 1; c.rotate(r); blob(c, '#ecc777', oval(0, 0, 23, 19)); c.strokeStyle = '#c48934'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 13, 0.4, 5); c.stroke(); c.fillStyle = '#4c9a3c'; for (const [x, y] of [[-13, -4], [5, 8], [7, -11], [-4, 3]]) c.fillRect(x, y, 7, 4); break;
    case 'oil': blob(c, '#6b5f1a', oval(0, 0, 20, 15)); blob(c, '#b5a53a', oval(-5, -5, 8, 4), 0); break;
    case 'stink': {
      const a = Math.min(1, s.life / 50, s.age / 12), R = s.r;
      for (let i = 0; i < 12; i++) { const q = i * 2.4 + s.age * 0.01, d = R * 0.75 * Math.sqrt((i + 0.5) / 12); stamp(c, i % 3 ? '#a4cf4a' : '#dcef7a', Math.cos(q) * d, -24 + Math.sin(q) * d * 0.36 + Math.sin(s.age * 0.05 + i) * 5, R * 0.42, 0.46 * a, false); }
      c.globalAlpha = 1; break;
    }
    case 'fire': {
      const a = Math.min(1, s.life / 25) * grow;
      stamp(c, '#ff8a30', 0, -12, 46, 0.45 * a); c.globalAlpha = 1;
      for (let i = 0; i < 4; i++) { const h = (26 + 12 * Math.sin(s.age * 0.3 + i * 2)) * a, x = -24 + i * 16; for (const [col, z] of [['#e0402a', 1], ['#ff9a33', 0.72], ['#fff3a8', 0.4]]) { c.fillStyle = col; c.beginPath(); c.moveTo(x - 10 * z, 0); c.quadraticCurveTo(x - 11 * z, -h * 0.5 * z, x + Math.sin(s.age * 0.2 + i) * 4, -h * z * 1.3); c.quadraticCurveTo(x + 11 * z, -h * 0.5 * z, x + 10 * z, 0); c.fill(); } }
      break;
    }
    case 'gust': c.scale(s.dir, 1); c.lineCap = 'round'; for (const [col, w] of [['#5b7f95', 8], ['#eaf8ff', 4]]) { c.strokeStyle = col; c.lineWidth = w; for (const [y, q] of [[-11, 17], [0, 22], [11, 14]]) { c.beginPath(); c.moveTo(-q, y); c.quadraticCurveTo(q * 0.4, y - 7, q, y + Math.sin(s.age * 0.4 + y) * 3); c.stroke(); } } break;
    case 'junk': c.rotate(r * 0.4); blob(c, '#7a8a4a', rr(-15, -13, 30, 27, 5)); blob(c, '#c3ccd6', rr(-10, -20, 13, 14, 3), 2.5); blob(c, '#c9905a', poly([[2, 3], [17, -3], [18, 12], [5, 16]]), 2.5); break;
    case 'ember': stamp(c, '#ff9a33', 0, 0, 38, 0.8); c.globalAlpha = 1; blob(c, '#e0402a', oval(0, 0, 15, 17)); blob(c, '#fff3a8', oval(1, 4, 7, 8), 0); break;
    case 'flame': {
      const h = Math.sin(Math.min(1, s.age / 24) * 3.14) * 105;
      stamp(c, '#ff8a30', 0, -h * 0.4, 60, 0.5); c.globalAlpha = 1;
      for (const [col, z] of [['#e0402a', 1], ['#ff9a33', 0.7], ['#fff3a8', 0.38]]) { c.fillStyle = col; c.beginPath(); c.moveTo(-24 * z, 2); c.quadraticCurveTo(-30 * z, -h * 0.5 * z, Math.sin(s.age * 0.5) * 8, -h * z * 1.15); c.quadraticCurveTo(30 * z, -h * 0.5 * z, 24 * z, 2); c.fill(); }
      break;
    }
    case 'geyser': {
      const h = Math.sin(Math.min(1, s.age / 24) * 3.14) * 128, w = 17;
      for (const [col, z] of [['#7a3f1a', 1], ['#d98a35', 0.72], ['#ffe0a0', 0.34]]) { c.fillStyle = col; c.beginPath(); c.moveTo(-w * 1.5 * z, 2); c.quadraticCurveTo(-w * 0.6 * z, -h * 0.5, -w * 1.2 * z, -h * (0.7 + z * 0.3)); c.quadraticCurveTo(0, -h * (0.95 + z * 0.3), w * 1.2 * z, -h * (0.7 + z * 0.3)); c.quadraticCurveTo(w * 0.6 * z, -h * 0.5, w * 1.5 * z, 2); c.fill(); }
      break;
    }
    case 'spike': {
      const h = Math.min(1, s.age / 4) * Math.min(1, s.life / 6);
      stamp(c, '#9fdcff', 0, -26, 54, 0.45 * h); c.globalAlpha = Math.min(1, s.life / 8);
      for (const [x, t, w] of [[-20, 50, 11], [18, 58, 12], [0, 86, 15]]) { blob(c, '#7cc3f2', poly([[x - w, 3], [x + x * 0.35, -t * h], [x + w, 3]])); blob(c, '#eefaff', poly([[x - w * 0.5, 0], [x + x * 0.35, -t * h * 0.88], [x, 0]]), 0); }
      c.globalAlpha = 1; break;
    }
  }
}
