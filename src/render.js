// Draws the world. Everything here is original vector art; PNGs listed in
// assets/manifest.json replace the matching fighter or stage when present.
import { W, DEPTH } from './sim.js';
import { KINDS, STAGES, moveOf } from './fighters.js';
import { LOOKS, drawCharacter } from './characters.js';
import { drawPest } from './pests.js';
import { drawItem } from './items.js';
import { LEVELS } from './levels.js';
import { kitOf } from './upgrades.js';
import { VW, VH, FLOOR, paintStage, drawStageLive } from './stages.js';
import { INK, blob, rr, oval, poly } from './draw.js';
import { Effects, drawTrail, drawShot } from './effects.js';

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
      else if (m.multi && !m.radius) { const q = Math.floor(t / 4) % 2; P.af = q ? [62, -52] : [16, -44]; P.ab = q ? [12, -44] : [56, -40]; P.lean = 0.22; P.cell = 3; }
      else if (m.multi) { P.spin = t * 0.5; P.cell = 5; }
      else if (m.land) { P.af = t < 46 ? [18, -92] : [30, -20]; P.ab = t < 46 ? [-16, -90] : [-26, -20]; P.lf = t < 46 ? [12, -14] : [16, 0]; P.lb = t < 46 ? [-10, -10] : [-16, 0]; P.lean = 0; P.cell = t < 46 ? 6 : 5; }
      else if (m.rain || m.summon || m.pull || m.line || m.fan) { P.af = [26, -80 + s(t * 0.4) * 5]; P.ab = [-20, -78 - s(t * 0.4) * 5]; P.lean = -0.06; P.cell = 5; }
      else if (m.rise) { P.af = [16, -88]; P.lean = 0; P.cell = 5; }
      else if (f.mv === 'a2') { P.ab = [18 + 38 * k, -46]; P.af = [14, -40]; }
      else { P.af = [22 + 38 * k, -48]; if (m.cost) P.cell = 5; }
    }
  }
  if (f.poison && P.mood === 'calm') P.mood = 'ouch';
  return P;
}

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
    if (LOOKS[f.kind]) { drawCharacter(c, f.kind, p, f.t); c.restore(); return; }
    drawPest(c, f.kind, p, f.t);
  }
  c.restore();
}

// Fighters are detailed, so the still pictures in the status bar are drawn once.
const icons = {};
function icon(kind) {
  if (icons[kind]) return icons[kind];
  const cv = document.createElement('canvas'); cv.width = 460; cv.height = 460;
  const c = cv.getContext('2d'); c.translate(230, 422); c.scale(3.07, 3.07);
  drawFighter(c, { kind, st: 'idle', mv: '', t: 0, face: 1 });
  return (icons[kind] = cv);
}

// ---------- stages ----------
const cache = {};
function backdrop(i) {
  const id = STAGES[i].id;
  if (cache[id]) return cache[id];
  const cv = document.createElement('canvas'); cv.width = W * 2; cv.height = VH * 2; // twice the size, so it stays sharp on large screens
  const c = cv.getContext('2d'); c.scale(2, 2);
  const img = art.stages[id];
  if (img) { c.drawImage(img, 0, 0, W, VH); return (cache[id] = cv); }
  paintStage(c, id);
  return (cache[id] = cv);
}

// ---------- props ----------
function fit(cv, limit) {
  const dpr = Math.min(limit, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  return [w, h];
}

// The market as a backdrop for the menu and lobby, filling any window shape.
export function drawScene(cv, stage, cam, t, crowd) {
  const [w, h] = fit(cv, 1.5), c = cv.getContext('2d'), k = Math.max(w / VW, h / VH);
  if (!w || !h) return;
  c.setTransform(k, 0, 0, k, (w - VW * k) / 2, h - VH * k);
  c.drawImage(backdrop(stage), -cam, 0, W, VH);
  drawStageLive(c, STAGES[stage].id, cam, t);
  if (!crowd) return;
  // The six fighters wait on the street between the sign and the order slip.
  const tall = crowd[1] < crowd[0], px = w / cv.clientWidth, s = tall ? w / 560 : Math.min(h / 420, (crowd[1] - crowd[0]) * px / 400);
  const from = tall ? w * 0.1 : crowd[0] * px + 52 * s, to = tall ? w * 0.9 : crowd[1] * px - 46 * s;
  ['cutlet', 'mango', 'sausage', 'tofu', 'scallion', 'boba'].forEach((kind, i) => {
    const back = i % 2, x = from + (to - from) * i / 5, y = h * (tall ? (back ? 0.72 : 0.84) : back ? 0.79 : 0.93);
    c.setTransform(s, 0, 0, s, x, y);
    c.fillStyle = '#0d132466'; c.beginPath(); c.ellipse(0, 2, 32, 9, 0, 0, 7); c.fill();
    drawFighter(c, { kind, st: 'idle', mv: '', t: t + i * 17, face: i > 3 ? -1 : 1 });
  });
}

// The chosen fighter, large; plays a kick when just picked.
export function drawHero(cv, kind, mv, t) {
  const [w, h] = fit(cv, 2), c = cv.getContext('2d'), k = h / 152;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h);
  c.setTransform(k, 0, 0, k, w * 0.5, h * 0.93);
  c.fillStyle = '#0d132488'; c.beginPath(); c.ellipse(0, 2, 40, 8, 0, 0, 7); c.fill();
  drawFighter(c, { kind, st: mv ? 'atk' : 'idle', mv, t, face: 1 });
}

const FACE = '"NMR Round","Noto Sans TC","Microsoft JhengHei",sans-serif';
const touch = matchMedia('(pointer: coarse)');

export class Renderer {
  constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d'); this.fx = new Effects(); this.cam = null; }

  reset() { this.fx.reset(); this.cam = null; }

  event(ev) { this.fx.event(ev); }

  // builds: { [slot]: upgrade build }, for skill prices in the status bar.
  draw(view, me, names, still = false, builds = {}) {
    const { cv, c } = this;
    // Effects and camera advance by elapsed time, so they match on any display.
    const now = performance.now(), dt = still ? 0 : Math.min(6, (now - (this.at ?? now)) * 0.06);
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
    this.fx.update(view, dt);
    const cam = this.cam, shake = still ? 0 : this.fx.shake, sx = Math.sin(now * 0.12) * shake, sy = Math.cos(now * 0.16) * shake * 0.6;
    c.save();
    c.translate(sx, sy);
    c.drawImage(backdrop(view.stage), -cam, 0, W, VH);
    const ground = z => FLOOR + 14 + z * (VH - FLOOR - 34) / DEPTH;
    const at = (e, fn) => { c.save(); c.translate(e.x - cam, ground(e.z) - e.y); fn(); c.restore(); };
    this.fx.drawGround(c, view, (e, fn) => at({ x: e.x, y: 0, z: e.z }, fn));
    const shadow = (e, w) => { c.fillStyle = '#0d132455'; c.beginPath(); c.ellipse(e.x - cam, ground(e.z) + 2, w, w * 0.3, 0, 0, 7); c.fill(); };

    for (const f of view.fighters) {
      shadow(f, 27 * (KINDS[f.kind].size || 1));
      if (f.slot >= 0 && f.st !== 'ko') {
        c.strokeStyle = view.mode === 'team' ? TEAM[f.team] : slotColor(f.slot); c.lineWidth = f.slot === me ? 4 : 2;
        c.beginPath(); c.ellipse(f.x - cam, ground(f.z) + 2, 31, 10, 0, 0, 7); c.stroke();
      }
    }
    for (const s of view.shots) if (!s.r) shadow(s, 12);
    for (const i of view.items) shadow(i, 14);
    const all = [...view.fighters.map(e => ({ e, k: 0 })), ...view.items.map(e => ({ e, k: 1 })), ...view.shots.map(e => ({ e, k: 2 }))].sort((a, b) => a.e.z - b.e.z);
    for (const { e, k } of all) at(e, () => {
      if (k === 1) return drawItem(c, e.look, view.t, e.y < 5);
      if (k === 2) return drawShot(c, e);
      if (e.inv && e.st !== 'ko' && view.t % 8 < 3) c.globalAlpha = 0.45;
      if (e.st === 'ko' && e.slot < 0) c.globalAlpha = Math.max(0, 1 - e.t / 90);
      drawFighter(c, e);
      drawTrail(c, e);
      c.globalAlpha = 1;
      const h = (e.slot < 0 ? 108 : 114) * (KINDS[e.kind].size || 1);
      if (e.armor) { c.globalAlpha = 0.12 + 0.05 * Math.sin(view.t * 0.2); blob(c, '#ffc23d', oval(0, -52, 48, 62), 0); c.globalAlpha = 0.9; c.strokeStyle = '#fff2b8'; c.lineWidth = 3.5; c.beginPath(); c.ellipse(0, -52, 48, 62, 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
      if (e.pow || e.haste) { const marks = [e.pow && ['攻', '#ff6b4d'], e.haste && ['速', '#5fd3c6']].filter(Boolean); marks.forEach(([s, col], i) => { const mx = (i - (marks.length - 1) / 2) * 22; blob(c, col, oval(mx, -h - 30, 9, 9), 2.5); c.font = '900 12px "NMR Round","Noto Sans TC","Microsoft JhengHei",sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(s, mx, -h - 26); }); }
      if (e.frozen) { c.globalAlpha = 0.6; blob(c, '#c9ecff', poly([[-34, 2], [-38, -60], [-18, -102], [20, -106], [38, -64], [34, 2]])); c.globalAlpha = 0.9; blob(c, '#ffffff', poly([[-26, -8], [-30, -58], [-20, -84], [-20, -12]]), 0); c.globalAlpha = 1; }
      if (e.st === 'guard') { c.lineCap = 'round'; for (const [q, col, w] of [[44, '#5aa0dc', 9], [44, '#e4f5ff', 4], [53, '#bfe6ff88', 3]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, -48, q, e.face > 0 ? -0.9 : Math.PI - 0.9, e.face > 0 ? 0.9 : Math.PI + 0.9); c.stroke(); } }
      if (e.st === 'ko') return;
      if (e.slot < 0) {
        if (KINDS[e.kind].boss) return; // bosses have the large bar at the top
        const w = 44 * (KINDS[e.kind].size || 1);
        c.fillStyle = INK; c.fillRect(-w / 2 - 2, -h - 12, w + 4, 8); c.fillStyle = '#e4553d'; c.fillRect(-w / 2, -h - 10, w * e.hp / e.maxHp, 4);
      } else {
        c.font = '700 14px "NMR Round","Noto Sans TC","Microsoft JhengHei",sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = INK; c.lineJoin = 'round';
        c.strokeText(names[e.slot] || '', 0, -h - 6); c.fillStyle = view.mode === 'team' ? '#fff' : slotColor(e.slot); c.fillText(names[e.slot] || '', 0, -h - 6);
      }
    });
    this.fx.drawFront(c, at);
    drawStageLive(c, STAGES[view.stage].id, cam, view.t);
    c.restore();
    if (this.fx.banner || this.fx.flash) this.fx.drawBanner(c, icon(this.fx.banner?.kind || 'boba'));
    this.hud(view, names, me, builds);
    this.fx.drawNotice(c, view);
  }

  hud(view, names, me, builds) {
    const c = this.c, list = view.fighters.filter(f => f.slot >= 0).sort((a, b) => (b.slot === me) - (a.slot === me) || a.slot - b.slot);
    const own = list[0]?.slot === me, wide = own ? 270 : 0, w = Math.min(190, (VW - 16 - wide) / Math.max(1, list.length - (own ? 1 : 0)));
    const label = (s, x, y, size, color, align = 'left', edge = 0) => {
      c.font = `700 ${size}px ${FACE}`; c.textAlign = align;
      if (edge) { c.lineWidth = edge; c.strokeStyle = INK; c.lineJoin = 'round'; c.strokeText(s, x, y); }
      c.fillStyle = color; c.fillText(s, x, y);
    };
    list.forEach((f, i) => {
      const mine = own && i === 0, x = mine ? 8 : 8 + wide + (i - (own ? 1 : 0)) * w, pw = (mine ? wide : w) - 6, y = VH - (mine ? 62 : 48), h = mine ? 56 : 42;
      const tint = view.mode === 'team' ? TEAM[f.team] : slotColor(f.slot), r = mine ? 25 : 18, cx = x + r + 4, cy = y + h / 2, bx = cx + r + 7, bw = x + pw - 9 - bx;
      c.globalAlpha = f.st === 'ko' ? 0.5 : 1;
      blob(c, '#1a1230e6', rr(x, y, pw, h, 9), 0);
      // portrait in a ring of the player's colour
      c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = '#4d3a6e'; c.fill(); c.clip(); c.drawImage(icon(f.kind), cx - r * 1.9, cy - r * 1.3, r * 3.8, r * 3.8); c.restore();
      c.lineWidth = 3; c.strokeStyle = tint; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
      c.save(); c.beginPath(); c.rect(bx, y, bw - 30, h); c.clip(); label(names[f.slot] || '', bx, y + 15, mine ? 14 : 12, '#fffaf3'); c.restore();
      label(f.st === 'ko' ? '倒下' : String(f.hp), bx + bw, y + 15, mine ? 14 : 12, '#fffaf3', 'right');
      const meter = (my, mh, part, color) => { blob(c, '#0b0718', rr(bx, my, bw, mh, mh / 2), 0); if (part > 0) blob(c, color, rr(bx, my, Math.max(mh, bw * part), mh, mh / 2), 0); };
      const full = f.mp >= 100;
      meter(y + 20, mine ? 9 : 8, f.hp / f.maxHp, f.hp / f.maxHp < 0.3 ? '#ff5a45' : '#5fd08a');
      meter(y + (mine ? 32 : 31), 5, f.mp / 100, full ? (view.t % 30 < 15 ? '#fff3b8' : '#ffd23f') : '#e0a92e');
      if (mine && f.st !== 'ko') {
        // which moves the energy covers right now
        const gap = (bw - 3 * 5) / 4;
        const kit = kitOf(f.kind, builds[f.slot]);
        ['s1', 's2', 's3', 's4'].forEach((id, n) => {
          const ready = f.mp >= kit[id].cost, sx = bx + n * (gap + 5), ult = n === 3;
          blob(c, ready ? (ult ? '#ffd23f' : '#fffaf3') : '#43345c', rr(sx, y + 40, gap, 13, 4), 0);
          label((touch.matches ? ['絕一', '絕二', '絕三', '大招'] : ['U', 'I', 'O', 'P 大招'])[n], sx + gap / 2, y + 50.5, 10.5, ready ? INK : '#b7a9c9', 'center');
        });
      }
      c.globalAlpha = 1;
    });
    if (this.fx.banner) return;
    const pve = view.mode === 'coop' || view.mode === 'quest', boss = view.fighters.find(f => KINDS[f.kind].boss && f.st !== 'ko');
    if (pve) {
      // a small lit sign with one lamp per wave
      const s = view.mode === 'quest' ? `第 ${view.level + 1} 關　${LEVELS[view.level].name}` : '守攤合作';
      c.font = `700 17px ${FACE}`; const tw = c.measureText(s).width, sw = tw + 40 + view.waves * 17, x = (VW - sw) / 2;
      blob(c, '#ffd23f', rr(x, 58, sw, 30, 6), 3.5); label(s, x + 14, 79, 17, '#c8203c');
      for (let n = 0; n < view.waves; n++) blob(c, n < view.wave ? '#c8203c' : '#fff3b8', oval(x + tw + 32 + n * 17, 73, 5, 5), 2);
    }
    if (boss) {
      const bw = 400, x = (VW - bw) / 2, y = 100;
      blob(c, '#0b0718', rr(x, y, bw, 13, 6.5), 3.5); if (boss.hp > 0) blob(c, '#ff5a45', rr(x, y, Math.max(13, bw * boss.hp / boss.maxHp), 13, 6.5), 0);
      label(KINDS[boss.kind].name, VW / 2, y + 33, 17, '#fffaf3', 'center', 5);
    }
  }
}
