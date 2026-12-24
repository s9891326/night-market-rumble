// Adventure levels, difficulty settings and pick-ups.
// waves: enemies per wave, for two or three players. par: seconds for the speed star.
// hazard: something that falls from above now and then ('oil' or 'fire').
export const LEVELS = [
  { name: '收攤時間', stage: 0, par: 50, waves: [{ roach: 2 }, { roach: 3 }, { roach: 3, rat: 1 }] },
  { name: '蚊子大軍', stage: 0, par: 50, waves: [{ skeeter: 2, roach: 1 }, { skeeter: 3 }, { skeeter: 2, rat: 1, roach: 1 }] },
  { name: '鼠老大', stage: 0, par: 45, boss: true, waves: [{ rat: 2, roach: 1 }, { ratboss: 1 }] },
  { name: '曬衣場怪影', stage: 1, par: 60, waves: [{ bag: 2 }, { bag: 2, roach: 2 }, { bag: 2, rat: 2 }] },
  { name: '漏油警報', stage: 1, par: 65, hazard: 'oil', waves: [{ roach: 3 }, { can: 1, skeeter: 2 }, { can: 2, bag: 1 }] },
  { name: '黑心油桶', stage: 1, par: 60, boss: true, waves: [{ bag: 2, can: 1 }, { drum: 1, roach: 1 }] },
  { name: '廟口圍攻', stage: 2, par: 70, waves: [{ rat: 2, skeeter: 2 }, { can: 2, roach: 2 }, { rat: 3, bag: 1 }] },
  { name: '火花四濺', stage: 2, par: 65, hazard: 'fire', waves: [{ skeeter: 4 }, { rat: 2, bag: 2 }, { can: 2, skeeter: 2 }] },
  { name: '焦黑鍋王', stage: 2, par: 65, boss: true, waves: [{ can: 2, rat: 1 }, { wok: 1, skeeter: 1 }] },
  { name: '深夜後巷', stage: 3, par: 95, waves: [{ rat: 3, skeeter: 1 }, { bag: 3, can: 1 }, { can: 2, rat: 2 }, { skeeter: 3, bag: 2 }] },
  { name: '回收場風暴', stage: 3, par: 90, hazard: 'oil', waves: [{ can: 3 }, { rat: 3, bag: 2 }, { ratboss: 1, skeeter: 2 }] },
  { name: '垃圾山大王', stage: 3, par: 100, boss: true, waves: [{ rat: 2, can: 1 }, { ratboss: 1, roach: 2 }, { trash: 1, bag: 1 }] },
];
export const CHAPTERS = ['夜市大街', '頂樓水塔', '廟口廣場', '深夜後巷']; // three levels each

// hp/dmg scale enemies, extra adds to each group, drop is the loot chance,
// think slows down (above 1) or speeds up enemy decisions.
export const DIFFS = {
  easy: { name: '輕鬆', hint: '敵人較弱，補給很多', hp: 0.7, dmg: 0.6, extra: -1, drop: 0.45, think: 1.6 },
  normal: { name: '普通', hint: '標準挑戰', hp: 1, dmg: 0.9, extra: 0, drop: 0.32, think: 1.1 },
  hard: { name: '地獄', hint: '敵人又多又兇，補給很少', hp: 1.15, dmg: 1.08, extra: 1, drop: 0.24, think: 0.85 },
};

// Eaten on pick-up unless `throw` is set. Durations are in ticks (60 per second).
export const ITEMS = {
  soda: { name: '彈珠汽水', weight: 20, hp: 25, mp: 40 },
  bun: { name: '刈包', weight: 14, hp: 50 },
  tea: { name: '青草茶', weight: 12, mp: 70 },
  chili: { name: '辣椒醬', weight: 10, pow: 600, note: '攻擊提升！' },
  coffee: { name: '冰咖啡', weight: 10, haste: 600, note: '速度提升！' },
  umbrella: { name: '花雨傘', weight: 8, armor: 420, note: '護盾！' },
  stool: { name: '塑膠椅', weight: 14, throw: { dmg: 14, launch: [5, 6] } },
  pan: { name: '鐵鍋', weight: 8, throw: { dmg: 22, launch: [7, 5] } },
  lamp: { name: '燈籠炸彈', weight: 8, throw: { dmg: 20, launch: [5, 8], burst: 95, el: 'fire' } },
};
