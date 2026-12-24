import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim, B, W, DEPTH, unpack, blend } from '../src/sim.js';
import { PLAYABLE, KINDS } from '../src/fighters.js';

const duel = (a = 'boba', b = 'tofu', gap = 45) => {
  const s = new Sim({ players: [{ slot: 0, kind: a }, { slot: 1, kind: b }] });
  const [p, q] = s.fighters;
  Object.assign(p, { x: 800, z: 90, face: 1, inv: 0, mp: 100 });
  Object.assign(q, { x: 800 + gap, z: 90, face: -1, inv: 0, mp: 100 });
  s.itemClock = 1e9;
  return [s, p, q];
};
const JAB = 5 * KINDS.boba.power, near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} is not ${b}`);
const press = (s, slot, p, h = p) => s.step({ [slot]: { h, p } });
const idle = (s, n, inp = {}) => { for (let i = 0; i < n; i++) s.step(inp); };

test('a jab hurts a nearby foe once, and misses one on another depth line', () => {
  const [s, , q] = duel();
  press(s, 0, B.A); idle(s, 15);
  near(q.maxHp - q.hp, JAB);
  const [s2, , q2] = duel();
  q2.z = 170;
  press(s2, 0, B.A); idle(s2, 15);
  assert.equal(q2.hp, q2.maxHp);
});

test('three jabs chain into a knockdown', () => {
  const [s, , q] = duel();
  const seen = new Set();
  for (let i = 0; i < 90; i++) { s.step(i % 8 === 0 && i < 48 ? { 0: { h: B.A, p: B.A } } : {}); seen.add(q.st); }
  assert.ok(seen.has('hurt') && seen.has('fly') && seen.has('down'));
});

test('guarding the right way blocks most damage, the wrong way does not', () => {
  const [s, , q] = duel();
  idle(s, 1, { 1: { h: B.G, p: B.G } });
  for (let i = 0; i < 15; i++) s.step({ 0: { h: B.A, p: i ? 0 : B.A }, 1: { h: B.G, p: 0 } });
  assert.ok(q.maxHp - q.hp > 0 && q.maxHp - q.hp < 1);
  const [s2, , q2] = duel();
  q2.face = 1;
  for (let i = 0; i < 15; i++) s2.step({ 0: { h: B.A, p: i ? 0 : B.A }, 1: { h: B.G, p: 0 } });
  near(q2.maxHp - q2.hp, JAB);
});

test('every skill of every fighter spends energy and has an effect', () => {
  for (const kind of PLAYABLE) for (const id of ['s1', 's2', 's3', 's4']) {
    const gap = { 'tofu s2': 220, 'boba s4': 180, 'mango s4': 170, 'cutlet s4': 150, 'scallion s3': 200 }[`${kind} ${id}`] || 60;
    const [s, p, q] = duel(kind, 'boba', gap);
    p.hp = 50;
    press(s, 0, B[id.toUpperCase()]);
    assert.equal(p.st, 'atk', `${kind} ${id} starts`);
    assert.ok(p.mp <= 100 - KINDS[kind][id].cost + 1);
    let effect = false;
    for (let i = 0; i < 200; i++) { s.step({}); effect ||= q.hp < q.maxHp || p.hp > 50 || p.armor > 0; }
    assert.ok(effect, `${kind} ${id} does something`);
  }
});

test('a skill without enough energy does not start', () => {
  const [s, p] = duel();
  p.mp = 3;
  press(s, 0, B.S1);
  assert.notEqual(p.st, 'atk');
});

test('double tap runs; fighters stay inside the arena', () => {
  const [s, p, q] = duel();
  q.x = 100;
  press(s, 0, B.R); idle(s, 3); press(s, 0, B.R);
  assert.equal(p.st, 'run');
  idle(s, 600, { 0: { h: B.R | B.D, p: 0 } });
  assert.ok(p.x <= W && p.z <= DEPTH);
});

test('ice freezes, soda heals, stools can be thrown', () => {
  const [s, , q] = duel('mango', 'boba', 120);
  press(s, 0, B.S1); idle(s, 30);
  assert.ok(q.frozen > 0);

  const [s2, p2, q2] = duel('boba', 'tofu', 200);
  p2.hp = 40;
  s2.items.push({ id: 900, look: 'soda', x: p2.x, z: p2.z, y: 0, vx: 0, vy: 0, by: 0 });
  press(s2, 0, B.A);
  assert.equal(p2.hp, 65);
  s2.items.push({ id: 901, look: 'stool', x: p2.x, z: p2.z, y: 0, vx: 0, vy: 0, by: 0 });
  press(s2, 0, B.A);
  assert.equal(p2.held, 901);
  press(s2, 0, B.A); idle(s2, 45);
  assert.ok(q2.hp < q2.maxHp);
});

test('a press just before recovery ends still comes out, an old one does not', () => {
  const after = early => {
    const [s, p] = duel('boba', 'tofu', 400);
    press(s, 0, B.S2); // 34 ticks long
    idle(s, 34 - early); press(s, 0, B.J);
    let jumped = false;
    for (let i = 0; i < 45; i++) { s.step({}); jumped ||= p.st === 'air'; }
    return jumped;
  };
  assert.equal(after(6), true);
  assert.equal(after(25), false);
});

test('ultimates need a full meter and pause the fight briefly', () => {
  const [s, p, q] = duel('sausage', 'boba');
  p.mp = 99;
  press(s, 0, B.S4);
  assert.notEqual(p.st, 'atk');
  idle(s, 12); p.mp = 100;
  press(s, 0, B.S4);
  assert.equal(p.mv, 's4');
  const t = p.t;
  idle(s, 10);
  assert.equal(p.t, t);
  idle(s, 150);
  assert.ok(q.maxHp - q.hp > 25, `ultimate dealt ${q.maxHp - q.hp}`);
});

test('the leaf whip pulls a distant foe closer, and mines wait for a victim', () => {
  const [s, p, q] = duel('scallion', 'boba', 200);
  press(s, 0, B.S3); idle(s, 60);
  assert.ok(q.x - p.x < 150);
  const [s2, p2, q2] = duel('boba', 'tofu', 500);
  press(s2, 0, B.S3); idle(s2, 100);
  assert.equal(q2.hp, q2.maxHp);
  assert.equal(s2.shots.length, 1);
  q2.x = p2.x + 38; idle(s2, 5);
  assert.ok(q2.hp < q2.maxHp && s2.shots.length === 0);
});

test('teammates cannot hurt each other', () => {
  const s = new Sim({ mode: 'team', players: [{ slot: 0, kind: 'boba', team: 1 }, { slot: 1, kind: 'tofu', team: 1 }, { slot: 2, kind: 'mango', team: 2 }] });
  const [p, q] = s.fighters;
  Object.assign(p, { x: 800, z: 90, face: 1 }); Object.assign(q, { x: 840, z: 90, inv: 0 });
  press(s, 0, B.A); idle(s, 15);
  assert.equal(q.hp, q.maxHp);
});

test('bot matches finish in every mode with valid numbers and small snapshots', () => {
  for (const mode of ['ffa', 'team', 'coop']) for (let seed = 1; seed <= 6; seed++) {
    const players = PLAYABLE.map((kind, slot) => ({ slot, kind, team: 1 + (slot % 2), bot: true }));
    const s = new Sim({ mode, players, seed });
    let biggest = 0;
    while (!s.over && s.t < 60 * 60 * 8) {
      s.step({}); s.events.length = 0;
      if (s.t % 50) continue;
      for (const f of s.fighters) for (const k of ['x', 'y', 'z', 'hp', 'mp']) assert.ok(Number.isFinite(f[k]), `${k} of ${f.kind}`);
      biggest = Math.max(biggest, JSON.stringify(s.pack()).length);
    }
    assert.ok(s.over, `${mode} seed ${seed} finished`);
    assert.ok(biggest < 8000, `snapshot was ${biggest} bytes`);
  }
});

test('views survive JSON and blend between snapshots', () => {
  const [s, p] = duel();
  const a = unpack(JSON.parse(JSON.stringify(s.pack())));
  const x0 = p.x;
  idle(s, 2, { 0: { h: B.R, p: 0 } });
  const mid = blend(a, unpack(s.pack()), 0.5).fighters[0].x;
  assert.ok(mid > x0 && mid < p.x);
});
