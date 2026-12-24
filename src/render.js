// Draws the world. Everything here is original vector art; PNGs listed in
// assets/manifest.json replace the matching fighter or stage when present.
import { W, DEPTH } from './sim.js';
import { KINDS, STAGES, moveOf } from './fighters.js';
import { LOOKS, drawCharacter } from './characters.js';
import { drawPest } from './pests.js';
import { NEW_PESTS, drawNewPest } from './pests2.js';
import { drawItem } from './items.js';
import { LEVELS, DIFFS } from './levels.js';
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
    (NEW_PESTS.has(f.kind) ? drawNewPest : drawPest)(c, f.kind, p, f.t);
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
export class Renderer {
  constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d'); this.fx = new Effects(); this.cam = null; }

  reset() { this.fx.reset(); this.cam = null; }

  event(ev) { this.fx.event(ev); }

  draw(view, me, names, still = false) {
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
      const h = 108 * (KINDS[e.kind].size || 1);
      if (e.armor) { c.globalAlpha = 0.12 + 0.05 * Math.sin(view.t * 0.2); blob(c, '#ffc23d', oval(0, -52, 48, 62), 0); c.globalAlpha = 0.9; c.strokeStyle = '#fff2b8'; c.lineWidth = 3.5; c.beginPath(); c.ellipse(0, -52, 48, 62, 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
      if (e.pow || e.haste) { const marks = [e.pow && ['攻', '#ff6b4d'], e.haste && ['速', '#5fd3c6']].filter(Boolean); marks.forEach(([s, col], i) => { const mx = (i - (marks.length - 1) / 2) * 22; blob(c, col, oval(mx, -h - 30, 9, 9), 2.5); c.font = '900 12px "Noto Sans TC","Microsoft JhengHei",sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(s, mx, -h - 26); }); }
      if (e.frozen) { c.globalAlpha = 0.6; blob(c, '#c9ecff', poly([[-34, 2], [-38, -60], [-18, -102], [20, -106], [38, -64], [34, 2]])); c.globalAlpha = 0.9; blob(c, '#ffffff', poly([[-26, -8], [-30, -58], [-20, -84], [-20, -12]]), 0); c.globalAlpha = 1; }
      if (e.st === 'guard') { c.lineCap = 'round'; for (const [q, col, w] of [[44, '#5aa0dc', 9], [44, '#e4f5ff', 4], [53, '#bfe6ff88', 3]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, -48, q, e.face > 0 ? -0.9 : Math.PI - 0.9, e.face > 0 ? 0.9 : Math.PI + 0.9); c.stroke(); } }
      if (e.st === 'ko') return;
      if (e.slot < 0) {
        if (KINDS[e.kind].boss) return; // bosses have the large bar at the top
        const w = 44 * (KINDS[e.kind].size || 1);
        c.fillStyle = INK; c.fillRect(-w / 2 - 2, -h - 12, w + 4, 8); c.fillStyle = '#e4553d'; c.fillRect(-w / 2, -h - 10, w * e.hp / e.maxHp, 4);
      } else {
        c.font = '700 14px "Noto Sans TC","Microsoft JhengHei",sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = INK; c.lineJoin = 'round';
        c.strokeText(names[e.slot] || '', 0, -h - 6); c.fillStyle = view.mode === 'team' ? '#fff' : slotColor(e.slot); c.fillText(names[e.slot] || '', 0, -h - 6);
      }
    });
    this.fx.drawFront(c, at);
    drawStageLive(c, STAGES[view.stage].id, cam, view.t);
    c.restore();
    if (this.fx.banner || this.fx.flash) this.fx.drawBanner(c, icon(this.fx.banner?.kind || 'boba'));
    this.hud(view, names, me);
    this.fx.drawNotice(c, view);
  }

  hud(view, names, me) {
    const c = this.c, list = view.fighters.filter(f => f.slot >= 0).sort((a, b) => a.slot - b.slot), w = Math.min(230, (VW - 20) / list.length);
    list.forEach((f, i) => {
      const x = 10 + i * w, y = VH - 50, bar = w - 54;
      c.globalAlpha = f.st === 'ko' ? 0.45 : 0.92;
      blob(c, f.slot === me ? '#33406b' : INK, rr(x, y, w - 6, 44, 8), 0);
      c.fillStyle = view.mode === 'team' ? TEAM[f.team] : slotColor(f.slot); c.fillRect(x, y + 6, 4, 32);
      c.drawImage(icon(f.kind), x - 3, y - 9, 54, 54);
      c.font = '700 13px "Noto Sans TC","Microsoft JhengHei",sans-serif'; c.textAlign = 'left'; c.fillStyle = '#fff6dc';
      c.save(); c.beginPath(); c.rect(x + 42, y, bar - 26, 20); c.clip(); c.fillText(names[f.slot] || '', x + 42, y + 15); c.restore();
      c.textAlign = 'right'; c.fillText(f.st === 'ko' ? 'KO' : String(f.hp), x + 42 + bar, y + 15);
      c.fillStyle = '#0d1324'; c.fillRect(x + 42, y + 20, bar, 9); c.fillRect(x + 42, y + 32, bar, 6);
      c.fillStyle = f.hp / f.maxHp < 0.3 ? '#ff6b4d' : '#8fd36b'; c.fillRect(x + 42, y + 20, bar * f.hp / f.maxHp, 9);
      const full = f.mp >= 100;
      c.fillStyle = full ? (view.t % 30 < 15 ? '#fff6dc' : '#ff8a3d') : '#ffd34d'; c.fillRect(x + 42, y + 32, bar * f.mp / 100, 6);
      if (full && f.st !== 'ko') { c.font = `900 12px "Noto Sans TC","Microsoft JhengHei",sans-serif`; c.textAlign = 'right'; c.lineWidth = 4; c.strokeStyle = INK; c.strokeText('大招！', x + 42 + bar, y + 41); c.fillStyle = '#ffd34d'; c.fillText('大招！', x + 42 + bar, y + 41); }
      c.globalAlpha = 1;
    });
    const boss = view.fighters.find(f => KINDS[f.kind].boss && f.st !== 'ko');
    if (boss && !this.fx.banner) {
      const bw = 420, x = (VW - bw) / 2, y = 104;
      blob(c, INK, rr(x - 4, y - 4, bw + 8, 20, 8), 0); blob(c, '#5b2230', rr(x, y, bw, 12, 5), 0);
      if (boss.hp > 0) blob(c, '#ff5a45', rr(x, y, Math.max(8, bw * boss.hp / boss.maxHp), 12, 5), 0);
      c.font = '900 15px "Noto Sans TC","Microsoft JhengHei",sans-serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = INK;
      c.strokeText(KINDS[boss.kind].name, VW / 2, y + 30); c.fillStyle = '#ffd3c4'; c.fillText(KINDS[boss.kind].name, VW / 2, y + 30);
    }
    if ((view.mode === 'coop' || view.mode === 'quest') && !this.fx.banner) {
      c.font = '900 20px "Noto Sans TC","Microsoft JhengHei",sans-serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = INK;
      const s = `${view.mode === 'quest' ? `第 ${view.level + 1} 關　` : ''}第 ${view.wave} / ${view.waves} 波`; c.strokeText(s, VW / 2, 92); c.fillStyle = '#ffd34d'; c.fillText(s, VW / 2, 92);
    }
  }
}
