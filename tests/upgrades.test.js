import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim, B } from '../src/sim.js';
import { PLAYABLE, KINDS } from '../src/fighters.js';
import { TRACKS, SKILLS, PERKS, kitOf, emptyBuild, cleanBuild, maxOf, priceOf, spentOn, levelOf, botBuild, rewardOf } from '../src/upgrades.js';

const FULL = TRACKS.map(maxOf);
const only = (id, n) => TRACKS.map(t => (t === id ? n : 0));
const duel = (up, foeUp, a = 'boba', b = 'tofu', gap = 45) => {
  const s = new Sim({ players: [{ slot: 0, kind: a, up }, { slot: 1, kind: b, up: foeUp }] });
  const [p, q] = s.fighters;
  Object.assign(p, { x: 800, z: 90, face: 1, inv: 0, mp: 100 }); Object.assign(q, { x: 800 + gap, z: 90, face: -1, inv: 0, mp: 100 });
  s.itemClock = 1e9; return [s, p, q];
};
const jab = (up, foeUp) => { const [s, , q] = duel(up, foeUp); s.step({ 0: { h: B.A, p: B.A } }); for (let i = 0; i < 15; i++) s.step({}); return q.maxHp - q.hp; };

test('no upgrades leaves a fighter exactly as before, and kits never alter the originals', () => {
  const before = JSON.stringify(KINDS);
  for (const k of PLAYABLE) { assert.equal(kitOf(k, emptyBuild()), KINDS[k]); assert.equal(kitOf(k, null), KINDS[k]); kitOf(k, FULL); }
  assert.equal(JSON.stringify(KINDS), before);
});

test('stats do what they say', () => {
  assert.equal(duel(only('hp', 8))[1].maxHp, Math.round(KINDS.boba.hp * 1.4));
  assert.ok(Math.abs(jab(only('atk', 8)) / jab() - 1.28) < 0.001);
  assert.ok(Math.abs(jab(null, only('def', 8)) / jab() - 0.8) < 0.001);
  const walk = up => { const [s, p] = duel(up, null, 'boba', 'tofu', 500); for (let i = 0; i < 20; i++) s.step({ 0: { h: B.L, p: 0 } }); return 800 - p.x; };
  assert.ok(walk(only('spd', 8)) > walk() * 1.1);
  const regen = up => { const [s, p] = duel(up, null, 'boba', 'tofu', 500); p.mp = 0; for (let i = 0; i < 100; i++) s.step({}); return p.mp; };
  assert.ok(regen(only('mp', 8)) > regen() * 1.7);
});

test('every skill gets stronger or cheaper, and both perks change the move', () => {
  for (const kind of PLAYABLE) for (const id of SKILLS) {
    const at = n => JSON.stringify(kitOf(kind, only(id, n))[id]);
    assert.equal(PERKS[kind][id].length, 2);
    for (const [text, change] of PERKS[kind][id]) {
      const m = structuredClone(KINDS[kind][id]), was = JSON.stringify(m); change(m);
      assert.notEqual(JSON.stringify(m), was, `${kind} ${id} ${text}`);
    }
    for (let n = 1; n <= 5; n++) assert.notEqual(at(n), at(n - 1), `${kind} ${id} level ${n}`);
  }
});

test('fully upgraded skills all work', () => {
  for (const kind of PLAYABLE) for (const id of SKILLS) {
    const gap = { 'tofu s2': 220, 'boba s4': 180, 'mango s4': 170, 'cutlet s4': 150, 'scallion s3': 280 }[`${kind} ${id}`] || 60;
    const [s, p, q] = duel(FULL, null, kind, 'boba', gap); p.hp = 50; let effect = false;
    s.step({ 0: { h: B[id.toUpperCase()], p: B[id.toUpperCase()] } });
    assert.equal(p.st, 'atk', `${kind} ${id} starts`);
    for (let i = 0; i < 200; i++) { s.step({}); effect ||= q.hp < q.maxHp || p.hp > 50 || p.armor > 0; assert.ok(Number.isFinite(p.hp + q.hp + p.x + q.x)); }
    assert.ok(effect, `${kind} ${id}`);
  }
});

test('builds from other players are cleaned', () => {
  assert.deepEqual(cleanBuild([99, -5, 'x', 2.7, null, 9, NaN, Infinity]), [8, 0, 0, 2, 0, 5, 0, 5, 0]);
  assert.deepEqual(cleanBuild('nonsense'), emptyBuild());
  assert.deepEqual(cleanBuild(undefined), emptyBuild());
});

test('prices rise, refunds match what was paid, computers stay a little behind', () => {
  assert.ok(priceOf('hp', 3) > priceOf('hp', 2) && priceOf('s1', 1) > priceOf('s1', 0));
  assert.equal(spentOn(only('s1', 2)), priceOf('s1', 0) + priceOf('s1', 1));
  assert.equal(levelOf(botBuild(1)), 1);
  assert.equal(levelOf(botBuild(21)), 13);
  assert.ok(levelOf(botBuild(levelOf(FULL))) < levelOf(FULL));
});

test('rewards favour winning and harder settings', () => {
  const view = (o = {}) => ({ mode: 'quest', diff: 'normal', level: 2, stars: 3, wave: 2, winner: 0, fighters: [{ slot: 0, team: 0, kos: 3 }], ...o });
  assert.ok(rewardOf(view(), 0) > rewardOf(view({ winner: -1 }), 0));
  assert.ok(rewardOf(view({ diff: 'hard' }), 0) > rewardOf(view(), 0));
  assert.equal(rewardOf(view(), 0, true) - rewardOf(view(), 0), 60);
  assert.equal(rewardOf(view(), 5), 0);
  assert.ok(rewardOf(view({ mode: 'ffa', winner: 1, fighters: [{ slot: 0, team: 1, kos: 1 }] }), 0) > 0);
});
