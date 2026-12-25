// Per-fighter upgrades. A build is nine whole numbers in the order of TRACKS: five
// stats (0 to 8) and four skills (0 to 5). No DOM access: the simulation uses kitOf.
import { KINDS, PLAYABLE } from './fighters.js';

const pct = n => `${Math.round(n * 1000) / 10}%`;
export const STATS = {
  hp: { name: '體力', max: 8, text: n => `體力 +${pct(n * 0.05)}` },
  atk: { name: '攻擊', max: 8, text: n => `攻擊 +${pct(n * 0.035)}` },
  def: { name: '防禦', max: 8, text: n => `受到的傷害 -${pct(n * 0.025)}` },
  spd: { name: '速度', max: 8, text: n => `移動 +${pct(n * 0.02)}` },
  mp: { name: '香氣', max: 8, text: n => `香氣回復 +${pct(n * 0.1)}` },
};
export const SKILLS = ['s1', 's2', 's3', 's4'];
export const SKILL_MAX = 5, PERK_AT = [3, 5];
export const TRACKS = [...Object.keys(STATS), ...SKILLS];
export const maxOf = id => STATS[id]?.max ?? SKILL_MAX;

// What each skill gains at levels 3 and 5: [description, change to the move].
export const PERKS = {
  boba: {
    s1: [['多射兩顆珍珠', m => { m.shots = [8, 14, 20, 26, 32]; }], ['珍珠會穿過敵人', m => { m.shot.pierce = 99; }]],
    s2: [['衝得更遠，範圍更大', m => { m.lunge = 11; m.rx = 96; }], ['不會被打斷', m => { m.tough = true; }]],
    s3: [['爆炸範圍更大', m => { m.mine.burst = 112; }], ['一次埋兩顆，最多六顆', m => { m.shots = [12, 13]; m.mine.max = 6; }]],
    s4: [['多落下六顆珍珠', m => { m.rain.n = 20; m.rain.every = 4; }], ['爆炸範圍更大', m => { m.rain.shot.burst = 86; }]],
  },
  tofu: {
    s1: [['毒霧範圍更大', m => { m.cloud.r = 128; }], ['毒霧留得更久', m => { m.cloud.life = 340; }]],
    s2: [['爆炸範圍更大', m => { m.shot.burst = 98; }], ['連丟兩顆泡菜', m => { m.shots = [12, 22]; }]],
    s3: [['多兩道噴泉', m => { m.line.n = 6; m.line.every = 5; }], ['噴泉範圍更大', m => { m.line.pop.r = 60; }]],
    s4: [['吸得更遠', m => { m.pull.r = 430; }], ['毒霧傷害多一半', m => { m.cloud.dmg *= 1.5; }]],
  },
  sausage: {
    s1: [['撞擊次數更多', m => { m.multi = 7; }], ['不會被打斷', m => { m.tough = true; }]],
    s2: [['跳得更高，範圍更大', m => { m.rise = 10.5; m.rx = 82; }], ['腳下留下火焰', m => { m.shots = [6]; m.cloud = { look: 'fire', r: 60, life: 180, dmg: 2.5, every: 18, ahead: 20, clean: true }; }]],
    s3: [['火焰留得更久', m => { m.cloud.life = 260; }], ['火焰範圍更大', m => { m.cloud.r = 54; }]],
    s4: [['最後一擊傷害多一半', m => { m.fin.dmg *= 1.5; }], ['出拳範圍更大', m => { m.rx = 128; }]],
  },
  cutlet: {
    s1: [['震波範圍更大', m => { m.radius = 165; }], ['不會被打斷', m => { m.tough = true; }]],
    s2: [['麵衣多撐三秒', m => { m.armor += 180; }], ['同時補自己的體力', m => { m.heal = 22; m.healR = 40; }]],
    s3: [['衝得更快更遠', m => { m.lunge = 10.5; }], ['範圍更大，撞得更遠', m => { m.rx = 98; m.launch = [11, 8]; }]],
    s4: [['震波範圍更大', m => { m.land.r = 275; }], ['跳起時穿上黃金麵衣', m => { m.shots = [10]; m.armor = 300; }]],
  },
  mango: {
    s1: [['連射兩顆冰球', m => { m.shots = [10, 20]; }], ['冰球會穿過敵人', m => { m.shot.pierce = 99; }]],
    s2: [['旋風範圍更大', m => { m.radius = 145; }], ['冰凍更久', m => { m.freeze = 110; }]],
    s3: [['多兩排冰錐', m => { m.line.n = 7; }], ['冰凍更久', m => { m.line.pop.freeze = 95; }]],
    s4: [['多落下六塊冰', m => { m.rain.n = 21; m.rain.every = 4; }], ['冰凍更久', m => { m.rain.shot.freeze = 85; }]],
  },
  scallion: {
    s1: [['連丟兩片餅', m => { m.shots = [9, 19]; }], ['飛得更快更遠', m => { m.shot.v = 11.5; m.shot.life = 92; }]],
    s2: [['範圍更大', m => { m.healR = 260; }], ['同時加速五秒', m => { m.hasten = 300; }]],
    s3: [['蔥鞭更長', m => { m.rx = 310; m.range = 290; }], ['打中會吸體力', m => { m.drain = 0.8; }]],
    s4: [['多丟兩輪', m => { m.fan.at = [18, 26, 34, 42, 50]; }], ['一次丟向更多方向', m => { m.fan.vz = [-3, -1.5, 0, 1.5, 3]; }]],
  },
};

export const emptyBuild = () => TRACKS.map(() => 0);
export const cleanBuild = b => TRACKS.map((id, i) => Math.max(0, Math.min(maxOf(id), Math.floor(Number(b?.[i])) || 0)));
export const cleanBuilds = all => Object.fromEntries(PLAYABLE.map(k => [k, cleanBuild(all?.[k])]));
export const levelOf = b => 1 + (b || []).reduce((s, n) => s + n, 0);

// Price of going from level n to n + 1.
export const priceOf = (id, n) => (STATS[id] ? 20 + n * 15 : 40 + n * 35);
export const spentOn = b => TRACKS.reduce((s, id, i) => { for (let n = 0; n < b[i]; n++) s += priceOf(id, n); return s; }, 0);

// Computer players grow along with the people in the room, a little behind them.
export function botBuild(level) {
  const b = emptyBuild();
  for (let left = Math.floor((level - 1) * 0.6), i = 0, dry = 0; left > 0 && dry < TRACKS.length; i = (i + 1) % TRACKS.length) {
    if (b[i] < maxOf(TRACKS[i])) { b[i]++; left--; dry = 0; } else dry++;
  }
  return b;
}

function boost(o, k) { // every damage and healing number, however deep in the move
  for (const [key, v] of Object.entries(o)) {
    if (v && typeof v === 'object') { if (!Array.isArray(v)) boost(v, k); } else if (key === 'dmg' || key === 'heal' || key === 'armor') o[key] = key === 'dmg' ? v * k : Math.round(v * k);
  }
}

const kits = new Map();
// The fighter's data with a build applied. Without upgrades it is the plain entry.
export function kitOf(kind, build) {
  const base = KINDS[kind];
  if (!PERKS[kind] || !build || !build.some(Boolean)) return base;
  const b = cleanBuild(build), key = kind + b.join();
  if (kits.has(key)) return kits.get(key);
  const lv = Object.fromEntries(TRACKS.map((id, i) => [id, b[i]]));
  const kit = structuredClone(base);
  kit.hp = Math.round(base.hp * (1 + lv.hp * 0.05));
  kit.power = base.power * (1 + lv.atk * 0.035);
  kit.speed = base.speed * (1 + lv.spd * 0.02);
  kit.taken = 1 - lv.def * 0.025;
  kit.flow = 1 + lv.mp * 0.1;
  for (const id of SKILLS) {
    const m = kit[id];
    boost(m, 1 + lv[id] * 0.08);
    if (!m.ult) m.cost = Math.round(m.cost * (1 - lv[id] * 0.04));
    PERK_AT.forEach((need, i) => { if (lv[id] >= need) PERKS[kind][id][i][1](m); });
  }
  if (kits.size > 200) kits.clear();
  kits.set(key, kit);
  return kit;
}

// Coins one player earns from a finished round.
const RATE = { easy: 0.7, normal: 1, hard: 1.5 };
export function rewardOf(view, slot, first = false) {
  const f = view.fighters.find(q => q.slot === slot);
  if (!f) return 0;
  const cleared = Math.max(0, view.wave - 1), won = view.winner === 0;
  if (view.mode === 'quest') return Math.round(((won ? 40 + view.level * 6 + view.stars * 12 : cleared * 10) + f.kos * 2) * RATE[view.diff]) + (first ? 60 : 0);
  if (view.mode === 'coop') return Math.round((cleared * 12 + (won ? 40 : 0) + f.kos * 2) * RATE[view.diff]);
  return 15 + f.kos * 10 + (view.winner === f.team ? 25 : 0);
}
