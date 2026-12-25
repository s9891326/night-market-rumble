// Fight simulation. No DOM or network access: the host runs it, tests run it in Node.
import { KINDS, COMMON } from './fighters.js';
import { kitOf } from './upgrades.js';
import { LEVELS, DIFFS, ITEMS } from './levels.js';

export const W = 1800;   // arena width
export const DEPTH = 190; // walkable depth
export const B = { L: 1, R: 2, U: 4, D: 8, A: 16, J: 32, G: 64, S1: 128, S2: 256, S3: 512, S4: 1024 };
export const ALL_BITS = 2047;
const SKILLS = [['s1', B.S1], ['s2', B.S2], ['s3', B.S3], ['s4', B.S4]];
const GRAV = 0.55, MAX_MP = 100, GUARD = 60, PEST_TEAM = 99, DAZE = 75; // damage a boss takes before it reels
const FREE = new Set(['idle', 'walk', 'run', 'guard']);
const ACTIONS = B.A | B.J | B.S1 | B.S2 | B.S3 | B.S4, BUFFER = 10; // ticks an early press is remembered

const SURVIVAL = [
  { roach: 3 }, { roach: 3, rat: 1 }, { rat: 3 }, { roach: 4, rat: 2 }, { drum: 1, roach: 2 },
];

const moveFor = (f, id) => f.kit[id] || COMMON[id];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Sim {
  // players: [{ slot, kind, team, bot, up }] where `up` is an upgrade build
  constructor({ mode = 'ffa', stage = 0, players, seed = 1, level = 0, diff = 'normal' }) {
    this.level = mode === 'quest' ? LEVELS[level] : null;
    this.levelNo = level; this.diffId = diff; this.diff = DIFFS[diff];
    this.pve = mode === 'coop' || mode === 'quest';
    this.waves = this.level?.waves || SURVIVAL;
    this.falls = 0; this.stars = 0; this.hazardClock = 300;
    if (this.level) stage = this.level.stage;
    Object.assign(this, { mode, stage, t: 0, wave: 0, over: false, winner: null, seed: seed >>> 0 });
    this.nextId = 1;
    this.fighters = []; this.shots = []; this.items = []; this.events = [];
    this.waveGap = 0; this.itemClock = 420; this.pause = 0;
    players.forEach((p, i) => {
      const team = this.pve ? 0 : mode === 'team' ? p.team : p.slot + 1;
      const x = this.pve ? 500 + i * 70 : W / 2 + (i - (players.length - 1) / 2) * 210;
      const f = this.spawn(p.kind, team, x, 40 + (i % 3) * 55, p.slot, !!p.bot, p.up);
      f.face = x < W / 2 ? 1 : -1;
    });
    this.playerCount = players.length;
    if (this.pve) this.nextWave();
  }

  rnd() { // mulberry32
    let a = (this.seed = (this.seed + 0x6d2b79f5) >>> 0);
    a = Math.imul(a ^ (a >>> 15), a | 1);
    a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
    return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
  }

  spawn(kind, team, x, z, slot = -1, bot = true, up = null) {
    const k = kitOf(kind, up);
    const f = { id: this.nextId++, kind, kit: k, team, slot, bot, x, z, y: 0, vx: 0, vz: 0, vy: 0, face: 1,
      st: 'idle', mv: '', t: 0, hp: k.hp, maxHp: k.hp, mp: 50, guard: GUARD, frozen: 0, poison: 0,
      poisonBy: 0, armor: 0, pow: 0, haste: 0, inv: 60, held: 0, chain: 0, chainT: 0, tapDir: 0, tapT: 0, hits: {},
      buf: 0, bufT: 0, daze: 0, kos: 0, ai: { wait: 0, mask: 0, skill: 60 } };
    this.fighters.push(f);
    return f;
  }

  // k names the fighter or element, so the renderer can pick matching colours.
  emit(type, x, y, z, v = 0, k = '') { this.events.push([type, Math.round(x), Math.round(y), Math.round(z), v, k]); }

  nextWave() {
    this.wave++;
    const extra = this.playerCount - 2 + this.diff.extra; // one fewer of each when playing alone
    for (const [kind, n] of Object.entries(this.waves[this.wave - 1])) {
      const count = KINDS[kind].boss ? n : clamp(n + extra, 1, 7);
      for (let i = 0; i < count; i++) {
        const right = i % 2 === 0;
        const f = this.spawn(kind, PEST_TEAM, right ? W - 40 - i * 25 : 40 + i * 25, this.rnd() * DEPTH);
        this.toughen(f);
        f.face = right ? -1 : 1;
      }
    }
    const boss = Object.keys(this.waves[this.wave - 1]).find(k => KINDS[k].boss);
    this.emit('wave', W / 2, 0, 0, this.wave, boss || '');
  }

  toughen(f) {
    const crowd = !KINDS[f.kind].boss ? 1 : this.playerCount === 1 ? 0.55 : 0.45 + 0.35 * this.playerCount;
    f.hp = f.maxHp = Math.round(f.hp * crowd * this.diff.hp);
  }

  powerOf(f) { return f.kit.power * (f.pow > 0 ? 1.4 : 1) * (this.pve && f.team === PEST_TEAM ? this.diff.dmg : 1); }

  // Debris from above. It aims near a random player, and its shadow gives a warning.
  stepHazard() {
    if (!this.level?.hazard || --this.hazardClock > 0) return;
    this.hazardClock = 150 + Math.floor(this.rnd() * 110);
    const alive = this.fighters.filter(f => f.team === 0 && f.st !== 'ko');
    if (!alive.length) return;
    const f = alive[Math.floor(this.rnd() * alive.length)], fire = this.level.hazard === 'fire';
    this.shots.push({ id: this.nextId++, owner: 0, team: PEST_TEAM, look: fire ? 'ember' : 'oil', x: clamp(f.x + (this.rnd() - 0.5) * 160, 30, W - 30),
      y: 420, z: clamp(f.z + (this.rnd() - 0.5) * 60, 0, DEPTH), vx: 0, vy: -1, vz: 0, dir: 1, age: 0, r: 0, life: 200, power: this.diff.dmg, hits: {},
      spec: { grav: 0.12, dmg: 10, r: 18, burst: 66, launch: [4, 7], el: fire ? 'fire' : 'drum' } });
  }

  dropLoot(x, z, look) {
    if (this.items.length >= 8) return;
    this.items.push({ id: this.nextId++, look: look || this.pickLoot(), x: clamp(x, 40, W - 40), z, y: 50, vx: (this.rnd() - 0.5) * 3, vy: 6, by: 0, life: 1500 });
  }
  pickLoot() {
    const list = Object.entries(ITEMS); let n = this.rnd() * list.reduce((s, [, i]) => s + i.weight, 0);
    for (const [k, i] of list) if ((n -= i.weight) < 0) return k;
    return 'soda';
  }

  // inputs: { [slot]: { h: held bits, p: newly pressed bits } }
  step(inputs) {
    this.t++;
    if (this.pause > 0) { // everyone holds still while an ultimate is announced
      this.pause--;
      for (const f of this.fighters) { const p = inputs[f.slot]?.p & ACTIONS; if (p && !f.bot) { f.buf = p; f.bufT = BUFFER; } }
      return;
    }
    for (const f of this.fighters) {
      const inp = f.bot ? this.think(f) : inputs[f.slot] || { h: 0, p: 0 };
      this.act(f, this.over ? 0 : inp.h, this.over ? 0 : inp.p);
    }
    for (const f of this.fighters) this.move(f);
    for (const f of this.fighters) this.strike(f);
    this.stepShots();
    this.stepItems();
    if (!this.over) this.stepHazard();
    this.fighters = this.fighters.filter(f => f.slot >= 0 || f.st !== 'ko' || f.t < 90);
    if (!this.over) this.judge();
  }

  set(f, st, mv = '') { f.st = st; f.mv = mv; f.t = 0; f.hits = {}; }

  start(f, id) {
    const m = moveFor(f, id);
    if (m.cost) { if (f.mp < m.cost) { this.emit('empty', f.x, 90, f.z); return false; } f.mp -= m.cost; }
    this.set(f, 'atk', id);
    if (m.rise) f.vy = m.rise;
    if (m.tough || m.ult) f.armor = Math.max(f.armor, m.len);
    if (m.ult) { this.pause = 26; this.emit('ult', f.x, 60, f.z, 0, f.kind); }
    else this.emit(m.cost ? 'skill' : 'swing', f.x, 60, f.z, 0, f.kind);
    return true;
  }

  act(f, h, p) {
    f.t++;
    if (f.inv > 0) f.inv--;
    if (f.armor > 0) f.armor--;
    if (f.pow > 0) f.pow--;
    if (f.haste > 0) f.haste--;
    if (f.chainT > 0 && --f.chainT === 0) f.chain = 0;
    if (f.tapT > 0) f.tapT--;
    if (p & ACTIONS) { f.buf = p & ACTIONS; f.bufT = BUFFER; } else if (f.bufT > 0) f.bufT--;
    if (f.st === 'ko') return;
    if (f.st !== 'guard') f.guard = Math.min(GUARD, f.guard + 0.25);
    f.mp = Math.min(MAX_MP, f.mp + 0.13 * (f.kit.flow || 1));
    if (f.poison > 0 && f.poison-- % 30 === 0) this.drain(f, 1, f.poisonBy);
    if (f.st === 'ko') return;
    if (f.frozen > 0) { f.frozen--; f.vx = f.vz = 0; return; }

    const dx = (h & B.R ? 1 : 0) - (h & B.L ? 1 : 0);
    const dz = (h & B.D ? 1 : 0) - (h & B.U ? 1 : 0);
    const speed = f.kit.speed * (f.haste > 0 ? 1.35 : 1);

    if (FREE.has(f.st)) {
      if (f.bufT > 0) { p |= f.buf; f.bufT = 0; }
      const tap = p & B.R ? 1 : p & B.L ? -1 : 0;
      let run = f.st === 'run' && dx === f.face;
      if (tap) { run = f.tapT > 0 && f.tapDir === tap; f.tapDir = tap; f.tapT = 16; }
      if (dx) f.face = dx;
      for (const [id, bit] of SKILLS) if (p & bit && f.kit[id] && this.start(f, id)) return;
      if (p & B.A) {
        if (f.held) { this.start(f, 'toss'); return; }
        if (this.pickUp(f)) return;
        if (run) { this.start(f, 'run'); return; }
        f.chain = (f.chain % 3) + 1;
        f.chainT = 40;
        this.start(f, 'a' + f.chain);
        return;
      }
      if (p & B.J) {
        this.set(f, 'air'); f.vy = 9.6;
        f.vx = dx * speed * (run ? 1.9 : 1.15); f.vz = dz * speed * 0.6;
        this.emit('jump', f.x, 0, f.z);
        return;
      }
      if (h & B.G) { if (f.st !== 'guard') this.set(f, 'guard'); f.vx = f.vz = 0; return; }
      const want = run ? 'run' : dx || dz ? 'walk' : 'idle';
      if (f.st !== want) this.set(f, want);
      f.vx = dx * speed * (run ? 1.85 : 1);
      f.vz = dz * speed * 0.68;
    } else if (f.st === 'air') {
      if (p & B.A) {
        f.bufT = 0;
        if (f.held) this.throwItem(f); else this.start(f, 'air');
      }
    } else if (f.st === 'atk') {
      this.runMove(f, p);
    } else if (f.st === 'hurt') {
      f.vx *= 0.85; f.vz = 0;
      if (f.t >= f.stun) this.set(f, 'idle');
    } else if (f.st === 'down') {
      f.vx *= 0.8; f.vz = 0;
      if (f.t > 38) { this.set(f, 'idle'); f.inv = 45; }
    }
  }

  runMove(f, p) {
    const m = moveFor(f, f.mv);
    const active = f.t >= (m.on ?? 0) && f.t <= (m.off ?? 0);
    if (f.mv !== 'air') {
      f.vx = m.lunge && active ? f.face * m.lunge : f.vx * 0.7;
      f.vz *= 0.7;
    }
    if (f.mv === 'toss' && f.t === 7) this.throwItem(f);
    if (m.shots?.includes(f.t)) this.release(f, m);
    if (m.radius && !m.multi && f.t === m.on) this.emit('shock', f.x, 0, f.z, m.radius, f.kind);
    this.unfold(f, m);
    // Pressing attack late in a jab flows into the next one.
    if (/^a[12]$/.test(f.mv) && p & B.A) { f.queued = true; f.bufT = 0; }
    if (f.t < m.len) return;
    const queued = f.queued; f.queued = false;
    if (f.y > 0) { this.set(f, 'air'); return; }
    if (queued && f.mv !== 'a3') { f.chain++; f.chainT = 40; this.start(f, 'a' + f.chain); }
    else this.set(f, 'idle');
  }

  addShot(f, o) {
    this.shots.push({ id: this.nextId++, owner: f.id, team: f.team, x: f.x, y: 0, z: f.z, vx: 0, vy: 0, vz: 0,
      dir: f.face, age: 0, r: 0, power: this.powerOf(f), hits: {}, ...o });
  }

  // A pop strikes once around a point on the ground, then lingers for show.
  addPop(f, pop, x) { this.addShot(f, { look: pop.look, x: clamp(x, 0, W), life: 26, r: pop.r, pop }); }

  // Skills that keep producing something while they play.
  unfold(f, m) {
    const nth = o => (f.t >= o.from && (f.t - o.from) % o.every === 0 ? (f.t - o.from) / o.every : -1);
    if (m.line) {
      const i = nth(m.line);
      if (i >= 0 && i < m.line.n) this.addPop(f, m.line.pop, f.x + f.face * (m.line.start + i * m.line.step));
    }
    if (m.rain) {
      const i = nth(m.rain), s = m.rain.shot;
      if (i >= 0 && i < m.rain.n) {
        this.addShot(f, { look: s.look, x: clamp(f.x + f.face * m.rain.ahead + (this.rnd() - 0.5) * m.rain.spread, 20, W - 20), y: 330,
          z: clamp(f.z + (this.rnd() - 0.5) * 90, 0, DEPTH), vx: f.face * 0.8, vy: -5, life: s.life, spec: s });
      }
    }
    if (m.summon && f.t === m.summon.at) {
      for (let i = 0; i < m.summon.n; i++) {
        const o = this.spawn(m.summon.kind, f.team, clamp(f.x + (i % 2 ? -90 : 90), 40, W - 40), this.rnd() * DEPTH);
        this.toughen(o); o.minion = true;
        this.emit('skill', o.x, 40, o.z, 0, o.kind);
      }
    }
    if (m.fan?.at.includes(f.t)) {
      const s = m.fan.shot;
      for (const d of m.fan.dirs) for (const vz of m.fan.vz) this.addShot(f, { look: s.look, x: f.x + d * 30, y: 42, vx: d * s.v, vz, dir: d, life: s.life, spec: s });
    }
    if (m.pull && f.t >= m.pull.from && f.t <= m.pull.to) {
      if (f.t === m.pull.from) this.emit('pull', f.x, 40, f.z, m.pull.r, f.kind);
      for (const o of this.fighters) {
        const dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz);
        if (o.team === f.team || o.st === 'ko' || o.inv || d > m.pull.r || d < 40) continue;
        const force = m.pull.force * (KINDS[o.kind].boss ? 0.3 : 1);
        o.x += dx / d * force; o.z = clamp(o.z + dz / d * force, 0, DEPTH);
      }
    }
  }

  release(f, m) {
    if (m.shot) {
      const s = m.shot;
      this.addShot(f, { look: s.look, x: f.x + f.face * 38, y: 42 * (KINDS[f.kind].size || 1), vx: f.face * s.v, vy: s.up || 0, life: s.life, spec: s });
    }
    if (m.mine) {
      const own = this.shots.filter(s => s.mine && s.owner === f.id);
      if (own.length >= (m.mine.max || 3)) own[0].life = 0;
      this.addShot(f, { look: m.mine.look, x: clamp(f.x + f.face * (38 + 70 * m.shots.indexOf(f.t)), 25, W - 25), life: m.mine.life, mine: m.mine });
    }
    if (m.cloud) {
      this.addShot(f, { look: m.cloud.look, x: clamp(f.x + f.face * m.cloud.ahead, 0, W), life: m.cloud.life, r: m.cloud.r, cloud: m.cloud });
    }
    if (m.armor) { f.armor = m.armor; this.emit('buff', f.x, 50, f.z); }
    if (m.heal) {
      for (const o of this.fighters) {
        if (o.team === f.team && o.st !== 'ko' && Math.hypot(o.x - f.x, o.z - f.z) < m.healR) {
          o.hp = Math.min(o.maxHp, o.hp + m.heal); o.poison = 0;
          if (m.hasten) o.haste = Math.max(o.haste, m.hasten);
          this.emit('heal', o.x, 80, o.z, m.heal);
        }
      }
    }
  }

  move(f) {
    f.x = clamp(f.x + f.vx, 25, W - 25);
    f.z = clamp(f.z + f.vz, 0, DEPTH);
    if (f.y > 0 || f.vy > 0) {
      f.y += f.vy; f.vy -= GRAV;
      if (f.y <= 0) {
        f.y = 0; f.vy = 0;
        if (f.st === 'air' || (f.st === 'atk' && f.mv === 'air')) { this.set(f, 'idle'); f.vx = 0; }
        else if (f.st === 'atk' && moveFor(f, f.mv).land) {
          const m = moveFor(f, f.mv);
          this.addPop(f, m.land, f.x); this.emit('quake', f.x, 0, f.z, m.land.r, f.kind);
          f.vx = 0; f.t = Math.max(f.t, m.len - 16);
        } else if (f.st === 'fly') { this.set(f, 'down'); this.emit('thud', f.x, 0, f.z); }
      }
    }
    if (f.st === 'ko') f.vx *= 0.88;
  }

  strike(f) {
    if (f.st !== 'atk' || f.frozen) return;
    const base = moveFor(f, f.mv);
    if (!base.dmg || f.t < base.on || f.t > base.off) return;
    const last = base.fin && f.t >= base.fin.on, m = last ? { ...base, multi: 0, ...base.fin } : base;
    const size = KINDS[f.kind].size || 1;
    for (const o of this.fighters) {
      if (o.team === f.team) continue;
      const key = last ? 'fin' + o.id : o.id, before = f.hits[key];
      if (before !== undefined && !(m.multi && f.t - before >= m.multi)) continue;
      const dx = (o.x - f.x) * f.face, dz = Math.abs(o.z - f.z), oSize = KINDS[o.kind].size || 1;
      const near = m.radius
        ? Math.hypot(dx, dz * 1.6) < m.radius * (f.kind === 'drum' ? 1 : size) + 14
        : dx > -14 && dx < m.rx * size + 12 * oSize && dz < 30;
      if (!near || Math.abs(o.y - f.y) > 62 * Math.max(size, oSize)) continue;
      if (this.hit(o, f, m, m.radius ? Math.sign(o.x - f.x) || f.face : f.face)) f.hits[key] = f.t;
    }
  }

  // Returns true if the attack connected, including against a guard.
  hit(o, src, m, dir, power = this.powerOf(src)) {
    if (o.inv > 0 || o.st === 'ko' || o.st === 'down') return false;
    let dmg = m.dmg * power * (o.kit.taken || 1);
    if (o.st === 'guard' && o.face === -dir && !o.frozen) {
      o.guard -= dmg;
      o.vx = dir * 1.5;
      this.emit('block', o.x + o.face * 20, 50 + o.y, o.z);
      if (o.guard <= 0) {
        this.set(o, 'hurt'); o.stun = 55; o.guard = GUARD;
        this.emit('break', o.x, 80, o.z);
      } else this.drain(o, dmg * 0.15, src.id);
      return true;
    }
    if (o.frozen) { o.frozen = 0; dmg *= 1.25; }
    const boss = KINDS[o.kind].boss, tough = o.armor > 0 || boss;
    if (o.armor > 0) dmg *= 0.6;
    this.emit(m.launch ? 'smash' : 'hit', o.x - dir * 12, 48 + o.y, o.z, Math.round(dmg), m.el || src.kind);
    src.mp = Math.min(MAX_MP, src.mp + 4);
    if (m.drain) src.hp = Math.min(src.maxHp, src.hp + dmg * m.drain);
    this.drain(o, dmg, src.id);
    if (o.st === 'ko') { o.vx = dir * 5; o.vy = 6; return true; }
    if (boss && o.st !== 'hurt' && (o.daze += dmg) >= DAZE) {
      o.daze = 0; this.set(o, 'hurt'); o.stun = 110; o.vx = 0;
      this.emit('daze', o.x, 150, o.z);
      return true;
    }
    if (m.freeze) o.frozen = KINDS[o.kind].boss ? m.freeze >> 2 : m.freeze;
    else if (tough) return true;
    else if (m.launch || o.y > 0) {
      const [vx, vy] = m.launch || [2, 4];
      this.set(o, 'fly'); o.vx = dir * vx; o.vy = vy; o.vz = 0;
      if (o.held) this.dropItem(o);
    } else { this.set(o, 'hurt'); o.stun = m.stun || 18; o.vx = dir * 2; }
    return true;
  }

  drain(f, dmg, byId) {
    if (f.st === 'ko') return;
    f.hp -= dmg;
    if (f.hp > 0) return;
    f.hp = 0; f.frozen = f.poison = f.armor = f.pow = f.haste = 0;
    if (f.slot >= 0) this.falls++;
    else if (KINDS[f.kind].boss) for (const look of ['bun', 'tea', this.pickLoot()]) this.dropLoot(f.x + (this.rnd() - 0.5) * 120, f.z, look);
    else if (!f.minion && this.rnd() < this.diff.drop) this.dropLoot(f.x, f.z);
    if (f.held) this.dropItem(f);
    this.set(f, 'ko');
    const by = this.fighters.find(o => o.id === byId);
    if (by && by !== f) by.kos++;
    this.emit('ko', f.x, 40, f.z);
  }

  stepShots() {
    for (const s of [...this.shots]) {
      if (s.life <= 0) continue;
      s.life--; s.age++;
      const src = this.fighters.find(f => f.id === s.owner) || { id: s.owner, mp: 0, kind: 'boba' };
      if (s.pop) {
        if (s.age === 1) this.blast(s, s.pop, src, s.pop.r);
        continue;
      }
      if (s.mine) {
        const near = s.age > 30 && this.fighters.some(o => o.team !== s.team && o.st !== 'ko' && o.st !== 'down' && !o.inv && o.y < 40 && Math.hypot(o.x - s.x, (o.z - s.z) * 1.4) < s.mine.r);
        if (near) { s.life = 0; this.emit('burst', s.x, 10, s.z, s.mine.burst, s.mine.el); this.blast(s, s.mine, src, s.mine.burst); }
        continue;
      }
      if (s.cloud) {
        if (s.life % s.cloud.every) continue;
        for (const o of this.fighters) {
          if (o.team !== s.team && o.st !== 'ko' && !o.inv && Math.hypot(o.x - s.x, (o.z - s.z) * 1.6) < s.cloud.r) {
            if (!s.cloud.clean) { o.poison = 90; o.poisonBy = s.owner; }
            this.drain(o, s.cloud.dmg * (o.kit.taken || 1), s.owner);
            this.emit('sting', o.x, 70, o.z, 0, s.look);
          }
        }
        continue;
      }
      const c = s.spec;
      s.x += s.vx; s.y += s.vy; s.z = clamp(s.z + s.vz, -20, DEPTH + 20);
      if (c.grav) s.vy -= c.grav;
      if (c.back) s.vx -= s.dir * c.back;
      if (s.x < -40 || s.x > W + 40) s.life = 0;
      let landed = c.grav && s.y <= 0;
      for (const o of this.fighters) {
        if (landed && !c.pierce) break;
        if (o.team === s.team || s.life <= 0) continue;
        if (c.pierce && s.hits[o.id] - s.life < c.pierce) continue;
        const size = KINDS[o.kind].size || 1;
        if (Math.abs(o.x - s.x) > c.r + 20 * size || Math.abs(o.z - s.z) > 26) continue;
        if (s.y < o.y - 8 || s.y > o.y + 88 * size) continue;
        if (c.burst) { landed = true; break; }
        if (this.hit(o, src, c, Math.sign(s.vx) || s.dir, s.power)) {
          if (c.pierce) s.hits[o.id] = s.life; else s.life = 0;
        }
      }
      if (landed) {
        s.life = 0;
        this.emit('burst', s.x, Math.max(0, s.y), s.z, c.burst, c.el || src.kind);
        this.blast(s, c, src, c.burst);
      }
    }
    this.shots = this.shots.filter(s => s.life > 0);
  }

  blast(s, spec, src, r) {
    for (const o of this.fighters) {
      if (o.team !== s.team && Math.hypot(o.x - s.x, (o.z - s.z) * 1.6) < r && o.y < 90) this.hit(o, src, spec, Math.sign(o.x - s.x) || s.dir, s.power);
    }
  }

  stepItems() {
    if (--this.itemClock <= 0 && !this.over) {
      this.itemClock = (this.pve ? 800 : 500) + Math.floor(this.rnd() * 300);
      if (this.items.length < 5) {
        this.items.push({ id: this.nextId++, look: this.pickLoot(), x: 120 + this.rnd() * (W - 240), z: this.rnd() * DEPTH, y: 320, vx: 0, vy: 0, by: 0, life: 1800 });
      }
    }
    for (const it of this.items) {
      const holder = it.by && this.fighters.find(f => f.id === it.by && f.held === it.id);
      if (holder) { it.x = holder.x + holder.face * 14; it.z = holder.z; it.y = holder.y + 112; continue; }
      it.by = 0;
      if (--it.life <= 0) { it.gone = true; continue; }
      if (it.y <= 0 && !it.vx) continue;
      it.x = clamp(it.x + it.vx, 20, W - 20); it.y += it.vy; it.vy -= 0.4;
      if (it.team !== undefined) {
        const src = this.fighters.find(f => f.id === it.from);
        for (const o of this.fighters) {
          if (!src || o.team === it.team || Math.abs(o.x - it.x) > 34 || Math.abs(o.z - it.z) > 28 || it.y > o.y + 90) continue;
          const t = ITEMS[it.look].throw;
          if (t.burst) { this.explode(it, src, t); break; }
          if (this.hit(o, src, t, Math.sign(it.vx) || 1, src.pow > 0 ? 1.4 : 1)) { it.gone = true; break; }
        }
        if (it.y <= 0 && !it.gone && src && ITEMS[it.look].throw.burst) this.explode(it, src, ITEMS[it.look].throw);
      }
      if (it.y <= 0) { it.y = 0; it.vx = it.vy = 0; it.team = undefined; }
    }
    this.items = this.items.filter(i => !i.gone);
  }

  pickUp(f) {
    const it = this.items.find(i => !i.by && i.y < 10 && Math.abs(i.x - f.x) < 42 && Math.abs(i.z - f.z) < 28);
    if (!it) return false;
    const what = ITEMS[it.look];
    if (!what.throw) {
      it.gone = true;
      f.hp = Math.min(f.maxHp, f.hp + (what.hp || 0)); f.mp = Math.min(MAX_MP, f.mp + (what.mp || 0));
      for (const k of ['pow', 'haste', 'armor']) if (what[k]) f[k] = Math.max(f[k], what[k]);
      if (what.hp) this.emit('heal', f.x, 80, f.z, what.hp);
      this.emit('item', f.x, 80, f.z, 0, it.look);
    } else { it.by = f.id; f.held = it.id; this.emit('jump', f.x, 40, f.z); }
    this.set(f, 'idle');
    return true;
  }

  explode(it, src, t) {
    it.gone = true;
    this.emit('burst', it.x, Math.max(0, it.y), it.z, t.burst, t.el);
    this.blast({ x: it.x, z: it.z, team: it.team, dir: 1, power: src.pow > 0 ? 1.4 : 1 }, t, src, t.burst);
  }

  throwItem(f) {
    const it = this.items.find(i => i.id === f.held);
    f.held = 0;
    if (it) Object.assign(it, { by: 0, vx: f.face * 9, vy: 2.5, y: f.y + 58, team: f.team, from: f.id });
  }

  dropItem(f) {
    const it = this.items.find(i => i.id === f.held);
    f.held = 0;
    if (it) Object.assign(it, { by: 0, vx: 0, vy: 1 });
  }

  think(f) {
    const ai = f.ai, none = { h: 0, p: 0 };
    if (f.st === 'ko' || this.over) return none;
    if (ai.skill > 0) ai.skill--;
    if (--ai.wait > 0) return { h: ai.mask & 15, p: 0 };
    ai.wait = Math.round((5 + this.rnd() * 7) * (this.pve && f.team === PEST_TEAM ? this.diff.think : 1));
    let foe = null, best = 1e9;
    for (const o of this.fighters) {
      if (o.team === f.team || o.st === 'ko') continue;
      const d = Math.abs(o.x - f.x) + Math.abs(o.z - f.z) * 1.5 + (o.st === 'down' ? 150 : 0);
      if (d < best) { best = d; foe = o; }
    }
    if (!foe) { ai.mask = 0; return none; }
    const dx = foe.x - f.x, dz = foe.z - f.z, k = f.kit;
    const toward = dx > 0 ? B.R : B.L, away = dx > 0 ? B.L : B.R;
    let h = 0, p = 0;
    if (Math.abs(dz) > 14) h |= dz > 0 ? B.D : B.U;
    const reach = 58 * (k.size || 1);
    if (foe.st === 'down' || foe.inv > 20) { if (Math.abs(dx) < 110) h |= away; }
    else if (Math.abs(dx) > reach) h |= toward;
    const lined = Math.abs(dz) < 24;
    if (ai.skill <= 0 && lined && foe.inv < 5) {
      const range = m => m.range ?? (m.radius ? m.radius * 0.8 : m.shot ? (m.shot.burst ? 290 : 420) : m.lunge ? 150 : m.cloud ? 160 : 0);
      const usable = [];
      for (const [id, bit] of SKILLS) {
        const m = k[id];
        if (!m || f.mp < m.cost) continue;
        if (m.summon && this.fighters.filter(o => o.team === f.team && o.st !== 'ko').length > 4) continue;
        if (m.heal ? f.hp < f.maxHp * 0.6 : m.armor ? !f.armor && best < 260 : Math.abs(dx) < range(m)) usable.push(bit);
      }
      if (usable.length && this.rnd() < 0.45) {
        p = usable[Math.floor(this.rnd() * usable.length)];
        f.face = dx > 0 ? 1 : -1;
        ai.skill = 100 + this.rnd() * 160;
        h = 0;
      }
    }
    if (!p && lined && Math.abs(dx) <= reach + 8) {
      const r = this.rnd();
      if (foe.st === 'atk' && r < 0.3 && !k.boss) { h = B.G; f.face = dx > 0 ? 1 : -1; ai.wait = 18; }
      else if (r < (k.boss ? 0.22 : f.slot < 0 ? 0.5 : 0.75)) { p = B.A; f.face = dx > 0 ? 1 : -1; h = 0; }
    }
    ai.mask = h;
    return { h: h | p, p };
  }

  judge() {
    const alive = this.fighters.filter(f => f.st !== 'ko');
    if (this.pve) {
      if (!alive.some(f => f.team === 0)) { this.finish(-1); return; }
      if (alive.some(f => f.team === PEST_TEAM)) return;
      if (this.wave >= this.waves.length) {
        if (this.level) this.stars = 1 + (this.falls === 0 ? 1 : 0) + (this.t < this.level.par * 60 ? 1 : 0);
        this.finish(0); return;
      }
      if (++this.waveGap < 150) return;
      this.waveGap = 0;
      for (const f of this.fighters) {
        if (f.team !== 0) continue;
        if (f.st === 'ko') { this.set(f, 'idle'); f.inv = 120; f.y = 0; f.vy = 0; }
        f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.4);
      }
      this.nextWave();
      return;
    }
    const teams = new Set(alive.map(f => f.team));
    if (teams.size <= 1) this.finish(teams.size ? [...teams][0] : -1);
  }

  finish(winner) { this.over = true; this.winner = winner; this.emit('over', W / 2, 0, 0, winner); }

  // Compact, JSON-friendly picture of the world for rendering and for the network.
  pack() {
    const r = v => Math.round(v * 10) / 10;
    return {
      t: this.t, m: this.mode, g: this.stage, w: this.wave, n: this.waves.length, l: this.levelNo, d: this.diffId, r: this.stars, o: this.over ? 1 : 0, v: this.winner,
      f: this.fighters.map(f => [f.id, f.kind, f.slot, f.team, r(f.x), r(f.y), r(f.z), f.face, f.st, f.mv, f.t,
        Math.ceil(f.hp), f.maxHp, Math.floor(f.mp), f.frozen ? 1 : 0, f.poison ? 1 : 0, f.armor ? 1 : 0, f.inv ? 1 : 0, f.kos, f.pow ? 1 : 0, f.haste ? 1 : 0]),
      s: this.shots.map(s => [s.id, s.look, r(s.x), r(s.y), r(s.z), s.dir, s.life, s.age, s.r]),
      i: this.items.map(i => [i.id, i.look, r(i.x), r(i.y), r(i.z)]),
    };
  }
}

const F_KEYS = ['id', 'kind', 'slot', 'team', 'x', 'y', 'z', 'face', 'st', 'mv', 't', 'hp', 'maxHp', 'mp', 'frozen', 'poison', 'armor', 'inv', 'kos', 'pow', 'haste'];
const S_KEYS = ['id', 'look', 'x', 'y', 'z', 'dir', 'life', 'age', 'r'];
const named = (keys, row) => Object.fromEntries(keys.map((k, i) => [k, row[i]]));

export function unpack(p) {
  return { t: p.t, mode: p.m, stage: p.g, wave: p.w, waves: p.n, level: p.l, diff: p.d, stars: p.r, over: !!p.o, winner: p.v,
    fighters: p.f.map(a => named(F_KEYS, a)), shots: p.s.map(a => named(S_KEYS, a)),
    items: p.i.map(a => named(['id', 'look', 'x', 'y', 'z'], a)) };
}

// Blend two unpacked views so remote players see smooth motion between snapshots.
export function blend(a, b, k) {
  const mix = (from, to) => {
    const old = new Map(from.map(e => [e.id, e]));
    return to.map(e => {
      const o = old.get(e.id);
      if (!o || Math.abs(o.x - e.x) > 200) return e;
      return { ...e, x: o.x + (e.x - o.x) * k, y: o.y + (e.y - o.y) * k, z: o.z + (e.z - o.z) * k };
    });
  };
  return { ...b, fighters: mix(a.fighters, b.fighters), shots: mix(a.shots, b.shots), items: mix(a.items, b.items) };
}
