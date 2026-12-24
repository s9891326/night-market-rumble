// Fighter and move data. Durations are in ticks (60 per second).
//
// Move fields: len total length, on/off active window, dmg, rx reach in front,
// stun hit-stun, launch [vx, vy] knocks the target into the air, lunge forward
// speed, rise initial upward speed, radius hits all around instead of in front,
// multi re-hit interval, fin a different last hit, shots ticks at which `shot`,
// `cloud` or `mine` is released, heal, armor, tough cannot be interrupted.
// line/rain/fan spawn several effects over time, pull drags foes in, land hits on
// touching down, ult needs a full meter, range tells computer players when to use it.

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
    name: '波波', dish: '珍珠奶茶', color: '#2aa7a0', hp: 114, speed: 3, power: 1.06,
    s1: { name: '珍珠連發', desc: '連射三顆珍珠', cost: 25, len: 38, shots: [8, 16, 24],
      shot: { look: 'pearl', v: 8.5, dmg: 7, life: 75, r: 14, stun: 18 } },
    s2: { name: '吸管突刺', desc: '向前猛衝刺擊', cost: 30, len: 34, on: 6, off: 22, dmg: 15, rx: 82, lunge: 9, launch: [6, 6] },
    s3: { name: '珍珠地雷', desc: '埋下踩到就爆的珍珠', cost: 25, len: 30, range: 200, shots: [12],
      mine: { look: 'mine', r: 36, burst: 80, dmg: 15, launch: [4, 8], life: 720, el: 'boba' } },
    s4: { name: '全糖珍珠雨', desc: '珍珠從天而降', ult: true, cost: 100, len: 104, range: 300,
      rain: { from: 24, every: 5, n: 14, ahead: 180, spread: 300,
        shot: { look: 'pearl', v: 0, grav: 0.25, dmg: 8, life: 120, r: 16, burst: 62, launch: [2, 6], el: 'boba' } } },
  },
  tofu: {
    name: '阿臭', dish: '臭豆腐', color: '#c98a2b', hp: 115, speed: 2.6, power: 1,
    s1: { name: '香氣撲鼻', desc: '留下一團毒霧', cost: 35, len: 40, shots: [14], cloud: { look: 'stink', r: 95, life: 200, dmg: 2, every: 20, ahead: 85 } },
    s2: { name: '泡菜炸彈', desc: '拋出會爆炸的泡菜', cost: 30, len: 34, shots: [12],
      shot: { look: 'pickle', v: 5.5, up: 5, grav: 0.34, dmg: 17, life: 90, r: 20, launch: [4, 8], burst: 70 } },
    s3: { name: '滷汁噴泉', desc: '一排滷汁往前噴發', cost: 35, len: 46, range: 250,
      line: { from: 14, every: 7, n: 4, start: 60, step: 62, pop: { look: 'geyser', r: 44, dmg: 9, launch: [1.5, 9], el: 'broth' } } },
    s4: { name: '萬里飄香', desc: '吸近敵人，再放巨大毒霧', ult: true, cost: 100, len: 96, range: 240, shots: [40],
      pull: { from: 20, to: 62, r: 330, force: 4.2 }, cloud: { look: 'stink', r: 190, life: 260, dmg: 3, every: 16, ahead: 0 } },
  },
  sausage: {
    name: '腸哥', dish: '大腸包小腸', color: '#d2452f', hp: 116, speed: 3.2, power: 1.08,
    s1: { name: '翻滾炭烤', desc: '滾動連續撞擊', cost: 30, len: 46, on: 6, off: 36, dmg: 6, rx: 50, radius: 52, lunge: 6, multi: 10, stun: 22 },
    s2: { name: '竹籤升空', desc: '對空上勾拳', cost: 35, len: 44, on: 5, off: 20, dmg: 19, rx: 60, rise: 9, lunge: 2, launch: [3, 10] },
    s3: { name: '炭火疾走', desc: '衝刺並留下一路火焰', cost: 35, len: 40, range: 230, on: 5, off: 30, dmg: 8, rx: 58, lunge: 7,
      launch: [4, 5], shots: [6, 12, 18, 24, 30], cloud: { look: 'fire', r: 38, life: 150, dmg: 2, every: 18, ahead: -20, clean: true } },
    s4: { name: '百串連打', desc: '一輪快拳，最後重擊', ult: true, cost: 100, len: 104, range: 105, on: 20, off: 90, dmg: 3.2, rx: 92,
      multi: 7, stun: 20, lunge: 1.6, fin: { on: 80, dmg: 20, launch: [8, 9] } },
  },
  cutlet: {
    name: '大雞排', dish: '炸雞排', color: '#e0982f', hp: 132, speed: 2.2, power: 1.06,
    s1: { name: '酥脆震地', desc: '震飛周圍敵人', cost: 35, len: 48, on: 18, off: 24, dmg: 17, radius: 125, launch: [5, 8] },
    s2: { name: '黃金麵衣', desc: '五秒內減傷、不會被打斷', cost: 40, len: 26, shots: [10], armor: 300 },
    s3: { name: '脆皮衝撞', desc: '不會被打斷的衝撞', cost: 35, len: 50, range: 280, on: 12, off: 38, dmg: 16, rx: 70, lunge: 8,
      tough: true, launch: [8, 6] },
    s4: { name: '巨無霸壓頂', desc: '高高跳起，砸出大範圍震波', ult: true, cost: 100, len: 84, range: 260, on: 2, off: 46, rise: 13.5, lunge: 4,
      land: { look: 'quake', r: 210, dmg: 38, launch: [7, 10], el: 'cutlet' } },
  },
  mango: {
    name: '芒冰冰', dish: '芒果冰', color: '#f2b51d', hp: 112, speed: 2.9, power: 1.06,
    s1: { name: '剉冰飛球', desc: '冰凍一名敵人', cost: 35, len: 32, shots: [10],
      shot: { look: 'ice', v: 7, dmg: 8, life: 85, r: 18, freeze: 95 } },
    s2: { name: '霜霜旋風', desc: '冰凍身邊敵人', cost: 45, len: 46, on: 12, off: 30, dmg: 9, radius: 105, freeze: 70 },
    s3: { name: '冰錐陣', desc: '地面竄出一排冰錐', cost: 40, len: 44, range: 270,
      line: { from: 12, every: 5, n: 5, start: 55, step: 50, pop: { look: 'spike', r: 38, dmg: 7, freeze: 60, el: 'mango' } } },
    s4: { name: '芒果大雪崩', desc: '大片冰塊砸下並冰凍', ult: true, cost: 100, len: 110, range: 300,
      rain: { from: 24, every: 5, n: 15, ahead: 170, spread: 360,
        shot: { look: 'ice', v: 0, grav: 0.22, dmg: 6, life: 120, r: 18, burst: 64, freeze: 50, el: 'mango' } } },
  },
  scallion: {
    name: '蔥蔥', dish: '蔥油餅', color: '#5c9e3a', hp: 108, speed: 2.9, power: 1,
    s1: { name: '迴旋餅', desc: '飛出去再飛回來', cost: 28, len: 32, shots: [9],
      shot: { look: 'pancake', v: 9, back: 0.24, dmg: 8, life: 76, r: 20, stun: 22, pierce: 24 } },
    s2: { name: '起鍋香氣', desc: '補自己和隊友的體力', cost: 50, len: 40, shots: [16], heal: 28, healR: 150 },
    s3: { name: '蔥鞭拉扯', desc: '把遠處敵人拉到身邊', cost: 30, len: 38, range: 220, on: 10, off: 16, dmg: 9, rx: 235, launch: [-8, 4] },
    s4: { name: '千層餅陣', desc: '向四面八方丟出迴旋餅', ult: true, cost: 100, len: 70, range: 300,
      fan: { at: [22, 32, 42], vz: [-1.5, 0, 1.5], dirs: [1, -1],
        shot: { look: 'pancake', v: 9, back: 0.2, dmg: 9, life: 90, r: 22, stun: 22, pierce: 24, el: 'scallion' } } },
  },
};

// Computer-only opponents for the co-op mode.
export const PESTS = {
  roach: { name: '小強', color: '#7a4a2c', hp: 30, speed: 2.5, power: 0.5, size: 0.8 },
  rat: { name: '溝鼠', color: '#737a86', hp: 50, speed: 2.3, power: 0.7, size: 0.95,
    s1: { cost: 45, len: 34, on: 6, off: 22, dmg: 12, rx: 70, lunge: 7, launch: [5, 5] } },
  drum: { name: '黑心油桶', color: '#4d5a3a', hp: 285, speed: 1.5, power: 1, size: 1.6, boss: true,
    s1: { cost: 40, len: 60, on: 28, off: 34, dmg: 20, radius: 160, launch: [6, 9] },
    s2: { cost: 30, len: 50, shots: [18, 28, 38], shot: { look: 'oil', v: 6, dmg: 9, life: 110, r: 20, stun: 24 } },
    s3: { cost: 45, len: 50, range: 220, shots: [24], cloud: { look: 'oilpool', r: 90, life: 240, dmg: 3, every: 20, ahead: 120, clean: true } } },
  skeeter: { name: '吸血蚊', color: '#6a5a8c', hp: 22, speed: 3, power: 0.5, size: 0.75,
    s1: { cost: 35, len: 34, range: 170, on: 8, off: 20, dmg: 9, rx: 62, lunge: 8, stun: 20, drain: 0.8 } },
  bag: { name: '塑膠袋鬼', color: '#cfe0ea', hp: 38, speed: 2, power: 0.7, size: 0.95,
    s1: { cost: 45, len: 46, range: 360, shots: [20], shot: { look: 'gust', v: 5.5, dmg: 8, life: 90, r: 20, launch: [6, 4], el: 'bag' } } },
  can: { name: '過期罐頭', color: '#9aa3ad', hp: 70, speed: 1.6, power: 0.85, size: 1,
    s1: { cost: 50, len: 54, range: 260, on: 18, off: 42, dmg: 11, rx: 56, lunge: 6.5, tough: true, launch: [6, 5] } },
  ratboss: { name: '鼠老大', color: '#5c6680', hp: 230, speed: 2.2, power: 0.95, size: 1.45, boss: true,
    s1: { cost: 38, len: 50, range: 320, on: 18, off: 36, dmg: 15, rx: 70, lunge: 9, launch: [7, 6] },
    s2: { cost: 60, len: 50, range: 900, summon: { at: 26, kind: 'roach', n: 2 } } },
  wok: { name: '焦黑鍋王', color: '#3a3540', hp: 320, speed: 1.6, power: 1, size: 1.55, boss: true,
    s1: { cost: 40, len: 60, range: 380, line: { from: 26, every: 6, n: 6, start: 75, step: 60, pop: { look: 'flame', r: 44, dmg: 12, launch: [3, 8], el: 'fire' } } },
    s2: { cost: 50, len: 86, range: 300, on: 2, off: 42, rise: 12, lunge: 3.5, land: { look: 'quake', r: 165, dmg: 18, launch: [6, 9], el: 'fire' } } },
  trash: { name: '垃圾山大王', color: '#4f5a3c', hp: 440, speed: 1.35, power: 1.05, size: 1.7, boss: true,
    s1: { cost: 40, len: 62, range: 140, on: 30, off: 36, dmg: 18, radius: 170, launch: [6, 9] },
    s2: { cost: 50, len: 90, range: 520, rain: { from: 26, every: 9, n: 7, ahead: 220, spread: 420,
      shot: { look: 'junk', v: 0, grav: 0.2, dmg: 11, life: 140, r: 18, burst: 60, launch: [3, 7], el: 'trash' } } },
    s3: { cost: 60, len: 50, range: 900, summon: { at: 26, kind: 'skeeter', n: 2 } } },
};

export const KINDS = { ...FIGHTERS, ...PESTS };
export const PLAYABLE = Object.keys(FIGHTERS);
export const moveOf = (kind, id) => KINDS[kind][id] || COMMON[id];

export const STAGES = [
  { id: 'street', name: '夜市大街' },
  { id: 'rooftop', name: '頂樓水塔' },
  { id: 'temple', name: '廟口廣場' },
  { id: 'alley', name: '深夜後巷' },
];
export const MODES = {
  quest: { name: '闖關', hint: '一起打過十二關，每三關有一隻頭目' },
  ffa: { name: '大亂鬥', hint: '各打各的，撐到最後就贏' },
  team: { name: '分隊戰', hint: '紅隊對藍隊' },
  coop: { name: '守攤合作', hint: '一起趕走五波不速之客' },
};
