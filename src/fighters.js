// Fighter and move data. Durations are in ticks (60 per second).
//
// Move fields: len total length, on/off active window, dmg, rx reach in front,
// stun hit-stun, launch [vx, vy] knocks the target into the air, lunge forward
// speed, rise initial upward speed, radius hits all around instead of in front,
// multi re-hit interval, shots ticks at which `shot` is fired, cloud, heal, armor.

export const COMMON = {
  a1: { len: 17, on: 4, off: 8, dmg: 5, rx: 62, stun: 18 },
  a2: { len: 18, on: 4, off: 9, dmg: 6, rx: 64, stun: 20 },
  a3: { len: 30, on: 8, off: 14, dmg: 10, rx: 74, launch: [4.5, 6], lunge: 1.5 },
  air: { len: 26, on: 3, off: 20, dmg: 9, rx: 62, launch: [4, 4] },
  run: { len: 34, on: 5, off: 18, dmg: 10, rx: 66, launch: [6, 5], lunge: 5.5 },
  toss: { len: 20 },
};

export const FIGHTERS = {
  boba: {
    name: '波波', dish: '珍珠奶茶', color: '#2aa7a0', hp: 105, speed: 2.9, power: 1,
    s1: { name: '珍珠連發', cost: 25, len: 38, shots: [8, 16, 24],
      shot: { look: 'pearl', v: 8.5, dmg: 7, life: 75, r: 14, stun: 18 } },
    s2: { name: '吸管突刺', cost: 30, len: 34, on: 6, off: 22, dmg: 15, rx: 82, lunge: 9, launch: [6, 6] },
  },
  tofu: {
    name: '阿臭', dish: '臭豆腐', color: '#c98a2b', hp: 115, speed: 2.6, power: 1,
    s1: { name: '香氣撲鼻', cost: 35, len: 40, shots: [14], cloud: { look: 'stink', r: 95, life: 200, dmg: 2, every: 20, ahead: 85 } },
    s2: { name: '泡菜炸彈', cost: 30, len: 34, shots: [12],
      shot: { look: 'pickle', v: 5.5, up: 5, grav: 0.34, dmg: 17, life: 90, r: 20, launch: [4, 8], burst: 70 } },
  },
  sausage: {
    name: '腸哥', dish: '大腸包小腸', color: '#d2452f', hp: 110, speed: 3.2, power: 1.05,
    s1: { name: '翻滾炭烤', cost: 30, len: 46, on: 6, off: 36, dmg: 6, rx: 50, radius: 52, lunge: 6, multi: 10, stun: 22 },
    s2: { name: '竹籤升空', cost: 35, len: 44, on: 5, off: 20, dmg: 19, rx: 60, rise: 9, lunge: 2, launch: [3, 10] },
  },
  cutlet: {
    name: '大雞排', dish: '炸雞排', color: '#e0982f', hp: 145, speed: 2.25, power: 1.2,
    s1: { name: '酥脆震地', cost: 35, len: 48, on: 18, off: 24, dmg: 17, radius: 125, launch: [5, 8] },
    s2: { name: '黃金麵衣', cost: 40, len: 26, shots: [10], armor: 420 },
  },
  mango: {
    name: '芒冰冰', dish: '芒果冰', color: '#f2b51d', hp: 100, speed: 2.8, power: 0.95,
    s1: { name: '剉冰飛球', cost: 35, len: 32, shots: [10],
      shot: { look: 'ice', v: 7, dmg: 8, life: 85, r: 18, freeze: 95 } },
    s2: { name: '霜霜旋風', cost: 45, len: 46, on: 12, off: 30, dmg: 9, radius: 105, freeze: 70 },
  },
  scallion: {
    name: '蔥蔥', dish: '蔥油餅', color: '#5c9e3a', hp: 108, speed: 2.9, power: 1,
    s1: { name: '迴旋餅', cost: 28, len: 32, shots: [9],
      shot: { look: 'pancake', v: 9, back: 0.24, dmg: 8, life: 76, r: 20, stun: 22, pierce: 24 } },
    s2: { name: '起鍋香氣', cost: 50, len: 40, shots: [16], heal: 28, healR: 150 },
  },
};

// Computer-only opponents for the co-op mode.
export const PESTS = {
  roach: { name: '小強', color: '#7a4a2c', hp: 38, speed: 2.7, power: 0.6, size: 0.8 },
  rat: { name: '溝鼠', color: '#737a86', hp: 62, speed: 2.4, power: 0.85, size: 0.95,
    s1: { cost: 45, len: 34, on: 6, off: 22, dmg: 12, rx: 70, lunge: 7, launch: [5, 5] } },
  drum: { name: '黑心油桶', color: '#4d5a3a', hp: 420, speed: 1.6, power: 1.35, size: 1.6, boss: true,
    s1: { cost: 40, len: 60, on: 28, off: 34, dmg: 20, radius: 160, launch: [6, 9] },
    s2: { cost: 30, len: 50, shots: [18, 28, 38], shot: { look: 'oil', v: 6, dmg: 9, life: 110, r: 20, stun: 24 } } },
};

export const KINDS = { ...FIGHTERS, ...PESTS };
export const PLAYABLE = Object.keys(FIGHTERS);
export const moveOf = (kind, id) => KINDS[kind][id] || COMMON[id];

export const STAGES = [
  { id: 'street', name: '夜市大街' },
  { id: 'rooftop', name: '頂樓水塔' },
  { id: 'temple', name: '廟口廣場' },
];
export const MODES = {
  ffa: { name: '大亂鬥', hint: '各打各的，撐到最後就贏' },
  team: { name: '分隊戰', hint: '紅隊對藍隊' },
  coop: { name: '守攤合作', hint: '一起趕走五波不速之客' },
};
