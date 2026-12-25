import { Sim, B, W, DEPTH, unpack, blend } from './sim.js';
import { FIGHTERS, PLAYABLE, STAGES, MODES } from './fighters.js';
import { LEVELS, CHAPTERS, DIFFS } from './levels.js';
import { Renderer, drawFighter, drawScene, drawHero, loadArt, slotColor, TEAM } from './render.js';
import { Host, Guest, cleanName, cleanCode, MAX_PLAYERS } from './net.js';
import { TRACKS, STATS, SKILLS, PERKS, PERK_AT, cleanBuilds, emptyBuild, levelOf, maxOf, priceOf, spentOn, botBuild, kitOf, rewardOf } from './upgrades.js';
import * as audio from './audio.js';

const $ = id => document.getElementById(id);
const show = id => { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; document.body.dataset.screen = id; };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

const G = { role: null, me: 0, roster: [], mode: 'quest', stage: 0, level: 0, diff: 'normal', fair: false, playing: false, paused: null, sim: null, host: null, guest: null, views: [], offset: null, events: [], shownOver: false };
const renderer = new Renderer($('game'));

// ---------- input ----------
const KEYS = { ArrowLeft: B.L, ArrowRight: B.R, ArrowUp: B.U, ArrowDown: B.D, KeyA: B.L, KeyD: B.R, KeyW: B.U, KeyS: B.D,
  KeyJ: B.A, KeyK: B.J, KeyL: B.G, KeyU: B.S1, KeyI: B.S2, KeyO: B.S3, KeyP: B.S4, KeyN: B.S3, KeyM: B.S4, KeyZ: B.A, KeyX: B.J, KeyC: B.G, KeyV: B.S1, KeyB: B.S2 };
const down = new Set();
let touchMask = 0, held = 0, pressed = 0;
function refresh() {
  let h = touchMask;
  for (const code of down) h |= KEYS[code];
  pressed |= h & ~held; held = h;
  if (G.playing) G.guest?.input(h);
}
addEventListener('keydown', e => {
  if ($('upgrade').open) return;
  if (e.code === 'Escape' && G.playing && !e.repeat) { e.preventDefault(); askPause(!G.paused); return; }
  if (!(e.code in KEYS) || !G.playing || G.paused || e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault(); down.add(e.code); refresh();
});
addEventListener('keyup', e => { if (down.delete(e.code)) refresh(); });
const letGo = () => { down.clear(); touchMask = 0; refresh(); };
addEventListener('blur', letGo);

function setupTouch() {
  const pad = $('pad'), nub = pad.firstElementChild;
  let id = null;
  const steer = e => {
    const r = pad.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1;
    let m = 0;
    if (x < -0.3) m |= B.L; if (x > 0.3) m |= B.R; if (y < -0.35) m |= B.U; if (y > 0.35) m |= B.D;
    const c = v => Math.max(-1, Math.min(1, v)) * 34;
    nub.style.transform = `translate(${c(x)}px, ${c(y)}px)`;
    touchMask = (touchMask & ~15) | m; refresh();
  };
  const stop = e => { if (e.pointerId !== id) return; id = null; nub.style.transform = ''; touchMask &= ~15; refresh(); };
  pad.addEventListener('pointerdown', e => { id = e.pointerId; pad.setPointerCapture(id); steer(e); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === id) steer(e); });
  pad.addEventListener('pointerup', stop); pad.addEventListener('pointercancel', stop);
  for (const b of document.querySelectorAll('[data-bit]')) {
    const bit = B[b.dataset.bit];
    b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); touchMask |= bit; refresh(); });
    for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { touchMask &= ~bit; refresh(); });
  }
}

// ---------- progress ----------
// Best stars per level, saved per difficulty in this browser.
const progress = (() => {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('nmr-progress')) || {}; } catch { /* unreadable: start over */ }
  return Object.fromEntries(Object.keys(DIFFS).map(d => [d, LEVELS.map((_, i) => Math.max(0, Math.min(3, Number(saved[d]?.[i]) || 0)))]));
})();
const unlocked = (diff, i) => i === 0 || progress[diff][i - 1] > 0;
function record(diff, i, stars) {
  if (stars <= progress[diff][i]) return;
  progress[diff][i] = stars;
  try { localStorage.setItem('nmr-progress', JSON.stringify(progress)); } catch { /* private mode: keep it for this visit */ }
}
const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);

// ---------- upgrades ----------
// Coins and every fighter's upgrades belong to the player and are saved in this browser.
const wallet = (() => {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem('nmr-wallet')); } catch { /* unreadable: start over */ }
  // Newcomers get a little to spend, and levels cleared before upgrades existed count too.
  const gift = 60 + 60 * Object.values(progress).flat().filter(Boolean).length;
  return { coins: Math.max(0, Math.floor(saved ? Number(saved.coins) || 0 : gift)), builds: cleanBuilds(saved?.builds) };
})();
function saveWallet() {
  try { localStorage.setItem('nmr-wallet', JSON.stringify(wallet)); } catch { /* private mode: keep it for this visit */ }
  showCoins();
}
const showCoins = () => { for (const e of document.querySelectorAll('.coin:not(#earned .coin)')) e.textContent = wallet.coins; };
// Upgrades changed: tell the room, unless the round is already under way there.
function shareBuilds() {
  if (G.role === 'guest') G.guest.send({ k: 'builds', builds: wallet.builds });
  else if (G.role === 'host') { const p = G.roster.find(q => q.slot === G.me); if (p) p.builds = wallet.builds; if (!G.playing) share(); }
}
function buy(kind, i) {
  const b = wallet.builds[kind], id = TRACKS[i], price = priceOf(id, b[i]);
  if (b[i] >= maxOf(id) || wallet.coins < price) return;
  wallet.coins -= price; b[i]++;
  G.upAt = performance.now(); audio.unlock(); audio.play(PERK_AT.includes(b[i]) && !STATS[id] ? 'ult' : 'item');
  saveWallet(); drawUpgrades(); shareBuilds();
}
function openUpgrades() { G.upKind = G.roster.find(p => p.slot === G.me)?.kind || G.upKind || PLAYABLE[0]; G.upAt = 0; drawUpgrades(); $('upgrade').showModal(); }

function drawUpgrades() {
  const kind = G.upKind, b = wallet.builds[kind], focus = document.activeElement?.dataset.key;
  $('upTabs').replaceChildren(...PLAYABLE.map(k => {
    const t = el('button', 'fighter'); t.dataset.key = 'tab-' + k; t.setAttribute('aria-pressed', String(k === kind));
    t.append(portrait(k, 46), el('strong', '', FIGHTERS[k].name), el('small', '', `Lv${levelOf(wallet.builds[k])}`));
    t.onclick = () => { G.upKind = k; G.upAt = performance.now(); drawUpgrades(); }; return t;
  }));
  $('upName').textContent = `${FIGHTERS[kind].name}　Lv${levelOf(b)}`;
  $('upReset').disabled = levelOf(b) === 1;
  const row = (id, title, lines) => {
    const i = TRACKS.indexOf(id), n = b[i], max = maxOf(id), full = n >= max, price = priceOf(id, n);
    const r = el('div', 'up'), text = el('div'), pips = el('i', 'pips');
    for (let k = 0; k < max; k++) pips.append(el('u', (k < n ? 'on' : '') + (!STATS[id] && PERK_AT.includes(k + 1) ? ' star' : '')));
    text.append(el('strong', '', title), pips, ...lines);
    const go = el('button', full ? 'done' : '', full ? '滿級' : String(price)); go.dataset.key = 'up-' + id;
    if (!full) { go.classList.add('coin'); go.setAttribute('aria-label', `升級${title}，${price} 夜市幣`); }
    go.disabled = full || wallet.coins < price; go.onclick = () => buy(kind, i);
    r.append(text, go); return r;
  };
  $('upStats').replaceChildren(...Object.entries(STATS).map(([id, s], i) => row(id, s.name, [el('span', '', b[i] ? s.text(b[i]) : `每級 ${s.text(1)}`)])));
  const kit = kitOf(kind, b);
  $('upSkills').replaceChildren(...SKILLS.map(id => {
    const n = b[TRACKS.indexOf(id)], m = kit[id];
    const lines = [el('span', '', `${n ? '' : '每級 '}威力 +${(n || 1) * 8}%${m.ult ? '' : `，香氣 ${m.cost}`}`)];
    PERKS[kind][id].forEach(([text], k) => lines.push(el('span', n >= PERK_AT[k] ? 'perk on' : 'perk', `${PERK_AT[k]} 級：${text}`)));
    return row(id, m.name, lines);
  }));
  if (focus) { const f = document.querySelector(`#upgrade [data-key="${focus}"]`); (f?.disabled ? $('upClose') : f)?.focus(); }
}
for (const id of ['menuUp', 'heroUp', 'resultUp']) $(id).onclick = openUpgrades;
$('upClose').onclick = () => $('upgrade').close();
$('upgrade').onclick = e => { if (e.target === $('upgrade')) $('upgrade').close(); };
$('upReset').onclick = () => {
  wallet.coins += spentOn(wallet.builds[G.upKind]); wallet.builds[G.upKind] = emptyBuild();
  audio.play('heal'); saveWallet(); drawUpgrades(); shareBuilds(); $('upClose').focus();
};

// ---------- lobby ----------
const myName = () => cleanName($('name').value);
const freeSlot = () => { for (let i = 0; i < MAX_PLAYERS; i++) if (!G.roster.some(p => p.slot === i)) return i; return -1; };
const seat = (name, bot, builds) => {
  const slot = freeSlot();
  if (slot < 0) return -1;
  const kind = PLAYABLE.find(k => !G.roster.some(p => p.kind === k)) || PLAYABLE[slot % PLAYABLE.length];
  const red = G.roster.filter(p => p.team === 1).length, blue = G.roster.length - red;
  G.roster.push({ slot, name, kind, team: red <= blue ? 1 : 2, bot, builds });
  G.roster.sort((a, b) => a.slot - b.slot);
  return slot;
};
// Each seat's build for the coming round; computer players keep pace with the people.
function assignBuilds() {
  if (G.playing) return;
  const off = G.fair && (G.mode === 'ffa' || G.mode === 'team'), people = G.roster.filter(p => !p.bot);
  const mean = people.reduce((s, p) => s + levelOf(p.builds?.[p.kind]), 0) / Math.max(1, people.length);
  for (const p of G.roster) p.up = off ? emptyBuild() : p.bot ? botBuild(mean) : [...(p.builds?.[p.kind] || emptyBuild())];
}
function share() {
  if (G.role !== 'host') return;
  assignBuilds();
  // Builds of the fighters nobody is using stay with the host.
  G.host?.send({ k: 'room', roster: G.roster.map(({ builds, ...p }) => p), fair: G.fair, mode: G.mode, stage: G.stage, level: G.level, diff: G.diff, playing: G.playing });
  drawLobby();
}
function pick(slot, kind, team) {
  const p = G.roster.find(q => q.slot === slot);
  if (!p || G.playing) return;
  if (kind) p.kind = kind;
  if (team) p.team = team;
  share();
}
const choose = (kind, team) => { audio.play('jump'); if (G.role === 'host') pick(G.me, kind, team); else G.guest.send({ k: 'pick', kind, team }); };

function portrait(kind, size) {
  const cv = el('canvas'); cv.width = cv.height = size * 2; cv.style.width = size + 'px';
  const c = cv.getContext('2d'); c.translate(size, size * 1.88); c.scale(size / 72, size / 72);
  drawFighter(c, { kind, st: 'idle', mv: '', t: 0, face: 1 });
  return cv;
}

function drawLobby() {
  if (G.playing) return;
  const host = G.role === 'host', me = G.roster.find(p => p.slot === G.me);
  // Rebuilding the buttons would drop keyboard focus, so remember which one had it.
  const focus = document.activeElement?.dataset.key;
  const key = (b, k) => { b.dataset.key = k; return b; };
  const quest = G.mode === 'quest', pve = quest || G.mode === 'coop';
  $('roster').replaceChildren(...G.roster.map(p => {
    const li = el('li', p.slot === G.me ? 'seat me' : 'seat'), row = el('div');
    li.style.setProperty('--c', G.mode === 'team' ? TEAM[p.team] : slotColor(p.slot));
    if (!p.bot) row.append(el('span', '', p.slot === G.me ? '你' : p.slot === 0 ? '房主' : '玩家'));
    if (host && p.bot) {
      if (G.mode === 'team') { const t = key(el('button', '', '換隊'), 'team' + p.slot); t.onclick = () => pick(p.slot, undefined, 3 - p.team); row.append(t); }
      const x = key(el('button', '', '移除'), 'drop' + p.slot); x.setAttribute('aria-label', `移除${p.name}`); x.onclick = () => { G.roster = G.roster.filter(q => q !== p); share(); }; row.append(x);
    }
    li.append(portrait(p.kind, 38), el('strong', '', p.name), row); row.prepend(el('em', '', `Lv${levelOf(p.up)}`)); li.title = `${p.name}：${FIGHTERS[p.kind].name}`;
    return li;
  }));
  $('empties').replaceChildren(...Array.from({ length: MAX_PLAYERS - G.roster.length }, (_, i) => {
    const b = key(el('button', 'seat', i ? '空位' : pve ? '加電腦隊友' : '加電腦對手'), 'empty' + i);
    if (!i) b.id = 'addBot'; else b.setAttribute('aria-label', '空位，加入電腦');
    if (!host) b.textContent = '空位';
    b.disabled = !host; b.onclick = addBot; return b;
  }));
  $('fighters').replaceChildren(...PLAYABLE.map(k => {
    const b = key(el('button', 'fighter'), 'f-' + k);
    b.setAttribute('aria-pressed', String(me?.kind === k));
    b.append(portrait(k, 74), el('strong', '', FIGHTERS[k].name)); b.onclick = () => choose(k); return b;
  }));
  if (me) {
    const f = kitOf(me.kind, me.up);
    if (G.hero !== me.kind) { G.hero = me.kind; G.heroAt = performance.now(); }
    $('heroName').textContent = f.name;
    $('heroDish').textContent = `${f.dish}，體力 ${f.hp}`;
    $('skills').replaceChildren(...['s1', 's2', 's3', 's4'].map((id, i) => {
      const row = el('div', f[id].ult ? 'skill ult' : 'skill');
      row.append(el('kbd', '', 'UIOP'[i]), el('strong', '', f[id].name), el('span', '', f[id].desc), el('em', '', f[id].ult ? '大招，集滿香氣' : `香氣 ${f[id].cost}`));
      return row;
    }));
    $('red').setAttribute('aria-pressed', String(me.team === 1)); $('blue').setAttribute('aria-pressed', String(me.team === 2));
  }
  const options = (box, list, now, set) => $(box).replaceChildren(...list.map(([v, label]) => {
    const b = key(el('button', 'pick', label), box + v); b.disabled = !host; b.setAttribute('aria-pressed', String(v === now)); b.onclick = () => { set(v); share(); }; return b;
  }));
  options('modes', Object.entries(MODES).map(([k, m]) => [k, m.name]), G.mode, v => { G.mode = v; });
  options('stages', STAGES.map((s, i) => [i, s.name]), G.stage, v => { G.stage = v; });
  $('fairBox').hidden = pve;
  options('fairs', [[false, '算升級'], [true, '公平對戰']], G.fair, v => { G.fair = v; });
  $('fairHint').textContent = G.fair ? '大家都不算升級，比技術' : '每個人的升級都有效';
  $('modeHint').textContent = MODES[G.mode].hint;
  $('questBox').hidden = !quest; $('stageBoxPick').hidden = quest; $('diffBox').hidden = !pve;
  options('diffs', Object.entries(DIFFS).map(([k, d]) => [k, d.name]), G.diff, v => { G.diff = v; while (!unlocked(v, G.level)) G.level--; });
  $('diffHint').textContent = DIFFS[G.diff].hint;
  if (quest) $('levels').replaceChildren(...CHAPTERS.map((c, n) => {
    const row = el('div', 'chapter'); row.append(el('span', '', c));
    LEVELS.slice(n * 3, n * 3 + 3).forEach((l, j) => {
      const i = n * 3 + j, open = unlocked(G.diff, i), b = key(el('button', l.boss ? 'pick level boss' : 'pick level'), 'level' + i);
      b.append(el('b', '', String(i + 1)), el('small', '', host && !open ? '未解鎖' : starText(progress[G.diff][i])));
      b.title = l.name; b.setAttribute('aria-label', `第 ${i + 1} 關 ${l.name}`); b.setAttribute('aria-pressed', String(i === G.level));
      b.disabled = !host || !open; b.onclick = () => { G.level = i; share(); }; row.append(b);
    });
    return row;
  }));
  const lv = LEVELS[G.level];
  $('levelName').textContent = `第 ${G.level + 1} 關　${lv.name}${lv.boss ? '（頭目）' : ''}${lv.hazard ? '　小心掉落物！' : ''}`;
  $('teamPick').hidden = G.mode !== 'team';
  $('start').hidden = !host;
  const sides = new Set(G.roster.map(p => (G.mode === 'team' ? p.team : p.slot))).size;
  const ready = pve || sides > 1;
  $('start').disabled = !ready;
  $('lobbyNote').textContent = !host ? '等待房主開打。' : ready ? '' : G.mode === 'team' ? '兩隊都要有人才能開打。' : '至少要兩位鬥士，可以加電腦對手。';
  if (focus) document.querySelector(`[data-key="${focus}"]`)?.focus();
}

function leave(message = '') {
  G.host?.close(); G.guest?.close();
  Object.assign(G, { role: null, host: null, guest: null, roster: [], playing: false, paused: null, sim: null, views: [] });
  audio.stopMusic(); letGo(); show('menu'); $('menuNote').textContent = message;
  history.replaceState(null, '', location.pathname);
}

async function busy(button, label, work) {
  const old = button.textContent; button.disabled = true; button.textContent = label; $('menuNote').textContent = '';
  try { await work(); } catch (e) { G.host = G.guest = G.role = null; $('menuNote').textContent = e.message; } finally { button.disabled = false; button.textContent = old; }
}
function enterLobby(code) {
  localStorage.setItem('nmr-name', $('name').value.trim());
  $('roomBox').hidden = !code; $('code').textContent = code || ''; $('ping').textContent = '';
  show('lobby'); drawLobby();
}
function hostLocal() {
  Object.assign(G, { role: 'host', me: 0, roster: [] });
  seat(myName(), false, wallet.builds); assignBuilds();
}

$('solo').onclick = () => { audio.unlock(); hostLocal(); seat('電腦一號', true); seat('電腦二號', true); assignBuilds(); enterLobby(''); };
$('create').onclick = () => { audio.unlock(); busy($('create'), '開房中…', async () => {
  const host = new Host({
    join: (name, builds) => (G.playing ? -1 : seat(name, false, builds)),
    builds: (slot, builds) => { const p = G.roster.find(q => q.slot === slot); if (p) { p.builds = builds; if (!G.playing) share(); } },
    change: share, pick,
    pause: (slot, on) => hostPause(on, G.roster.find(q => q.slot === slot)?.name),
    leave: slot => {
      const p = G.roster.find(q => q.slot === slot);
      if (G.playing && p) { // a computer takes over until the round ends
        p.bot = true; p.gone = true;
        const f = G.sim.fighters.find(q => q.slot === slot); if (f) f.bot = true;
      } else { G.roster = G.roster.filter(q => q.slot !== slot); share(); }
    },
  });
  const code = await host.open();
  G.host = host; hostLocal(); enterLobby(code);
  history.replaceState(null, '', '?room=' + code);
}); };
$('joinForm').onsubmit = e => {
  e.preventDefault(); audio.unlock();
  const code = cleanCode($('joinCode').value);
  if (code.length !== 5) { $('menuNote').textContent = '房號是 5 個英文或數字。'; return; }
  busy($('join'), '連線中…', async () => {
    const guest = new Guest({
      room: d => {
        Object.assign(G, { roster: d.roster, mode: d.mode, stage: d.stage, level: d.level, diff: d.diff, fair: d.fair === true });
        if (d.playing && !G.playing) begin(); else if (!d.playing && G.playing) backToLobby(); else drawLobby();
      },
      snap: (s, ev) => {
        if (!G.playing) return;
        ev.forEach(happen);
        const v = unpack(s), off = v.t - performance.now() * 0.06;
        if (G.offset !== null) G.jitter = Math.max(G.offset - off, G.jitter * 0.985);
        // Follow the freshest snapshots quickly, drift back slowly.
        G.offset = G.offset === null || Math.abs(off - G.offset) > 60 ? off : G.offset + (off - G.offset) * (off > G.offset ? 0.3 : 0.02);
        G.views.push(v); if (G.views.length > 30) G.views.shift();
      },
      pause: by => { if (G.playing) showPause(by); },
      ping: ms => { $('ping').textContent = `延遲 ${ms} 毫秒`; },
      lost: () => leave('和房主的連線中斷了。'),
    });
    G.guest = guest; G.role = 'guest';
    G.me = await guest.join(code, myName(), wallet.builds);
    enterLobby(code);
  });
};
$('leave').onclick = () => leave();
$('quit').onclick = () => (G.role === 'host' ? endRound() : leave());
$('pause').onclick = () => askPause(true);
$('resume').onclick = () => askPause(false);
$('again').onclick = () => endRound();
$('next').onclick = () => { G.roster = G.roster.filter(p => !p.gone); if (G.sim.stars) G.level = Math.min(LEVELS.length - 1, G.level + 1); restart(); };
function addBot() { const n = G.roster.filter(p => p.bot).length; seat('電腦' + '一二三四五六'[n] + '號', true); share(); }
$('red').onclick = () => choose(undefined, 1);
$('blue').onclick = () => choose(undefined, 2);
$('start').onclick = () => startRound();
$('copy').onclick = async () => {
  const url = `${location.origin}${location.pathname}?room=${G.host?.code || $('code').textContent}`;
  try { await navigator.clipboard.writeText(url); $('copy').textContent = '已複製'; } catch { prompt('複製這個連結給朋友：', url); }
  setTimeout(() => { $('copy').textContent = '複製邀請連結'; }, 1500);
};
$('mute').onclick = () => { audio.unlock(); $('mute').textContent = audio.toggleMute() ? '開啟聲音' : '關閉聲音'; };
$('mute').textContent = audio.isMuted() ? '開啟聲音' : '關閉聲音';

// ---------- rounds ----------
function begin() {
  Object.assign(G, { playing: true, paused: null, views: [], offset: null, jitter: 2, mine: null, prev: null, cur: null, shownOver: false });
  if ($('upgrade').open) $('upgrade').close();
  held = pressed = 0; if (G.guest) G.guest.last = -1;
  renderer.reset(); $('result').hidden = $('paused').hidden = true; $('pause').hidden = false; $('quit').textContent = G.role === 'host' ? '結束這局' : '離開房間';
  show('arena'); audio.startMusic();
}
function startRound() {
  assignBuilds();
  G.sim = new Sim({ mode: G.mode, stage: G.stage, level: G.level, diff: G.diff, players: G.roster, seed: crypto.getRandomValues(new Uint32Array(1))[0] });
  G.events = []; begin(); share();
}
// Go straight into another level: guests need to see the lobby state change to start afresh.
function restart() { G.playing = false; share(); startRound(); }
function endRound() {
  G.sim = null; G.roster = G.roster.filter(p => !p.gone); backToLobby(); share();
}
function backToLobby() { G.playing = false; G.paused = null; audio.stopMusic(); letGo(); show('lobby'); drawLobby(); }

// Pausing: the host decides and tells everyone; anyone may pause or resume.
function askPause(on) {
  if (!G.playing || G.shownOver) return;
  if (G.role === 'host') hostPause(on, G.roster.find(p => p.slot === G.me)?.name);
  else G.guest?.send({ k: 'pause', on });
}
function hostPause(on, name = '玩家') {
  if (!G.playing || !G.sim || G.sim.over || on === !!G.paused) return;
  const by = on ? name : null;
  G.host?.send({ k: 'pause', by });
  showPause(by);
}
function showPause(by) {
  if (by === G.paused) return;
  G.paused = by;
  letGo(); pressed = 0;
  $('paused').hidden = !by; $('pause').hidden = !!by;
  if (by) { $('pausedBy').textContent = `${by} 按了暫停`; audio.stopMusic(); $('resume').focus(); return; }
  document.activeElement?.blur();
  // The host's clock stood still, so a guest has to match it afresh.
  if (G.role === 'guest') Object.assign(G, { views: [], offset: null, jitter: 2 });
  audio.startMusic();
}
document.addEventListener('visibilitychange', () => { if (document.hidden && G.role === 'host' && !G.host) askPause(true); });

function happen(ev) { if (!Array.isArray(ev)) return; renderer.event(ev); audio.play(ev[0]); }

function announce(view) {
  if (G.shownOver) return;
  G.shownOver = true; $('pause').hidden = true;
  let text;
  const quest = view.mode === 'quest', won = quest && view.winner === 0;
  const first = won && !progress[view.diff][view.level], coins = rewardOf(view, G.me, first);
  wallet.coins += coins; saveWallet();
  $('earned').replaceChildren(first ? '首次過關！獲得 ' : '獲得 ', el('span', 'coin', String(coins)));
  if (won) record(view.diff, view.level, view.stars);
  $('stars').hidden = !won; $('starNote').hidden = !won; $('next').hidden = !quest || G.role !== 'host' || (won && view.level === LEVELS.length - 1);
  if (won) {
    $('stars').textContent = starText(view.stars);
    $('starNote').textContent = `過關一顆星，全員沒有倒下加一顆，${LEVELS[view.level].par} 秒內完成再加一顆`;
  }
  $('next').textContent = won ? '下一關' : '再挑戰一次';
  if (quest) text = !won ? '闖關失敗' : view.level === LEVELS.length - 1 ? `${DIFFS[view.diff].name}難度全破！` : `第 ${view.level + 1} 關過關！`;
  else if (view.mode === 'coop') text = view.winner === 0 ? '守攤成功！' : '攤位失守了';
  else if (view.winner < 0) text = '平手！';
  else if (view.mode === 'team') text = view.winner === 1 ? '紅隊獲勝！' : '藍隊獲勝！';
  else text = `${G.roster.find(p => p.slot === view.winner - 1)?.name ?? ''} 獲勝！`;
  $('resultText').textContent = text;
  $('resultList').replaceChildren(...view.fighters.filter(f => f.slot >= 0).sort((a, b) => b.kos - a.kos)
    .map(f => { const li = el('li'); li.append(el('span', '', G.roster.find(p => p.slot === f.slot)?.name ?? ''), el('span', '', `擊倒 ${f.kos}`)); return li; }));
  $('again').hidden = G.role !== 'host'; $('resultWait').hidden = G.role === 'host';
  $('result').hidden = false;
}

// The host clock runs in a worker: page timers slow to a crawl in a background
// tab, which would freeze the match for everyone.
let last = performance.now(), debt = 0;
function tick() {
  const now = performance.now(), dt = Math.min(now - last, 250); last = now;
  if (!G.sim || !G.playing) { debt = 0; return; }
  if (G.paused) return;
  debt += dt * 0.06;
  while (debt >= 1) {
    debt--;
    const inputs = { [G.me]: { h: held, p: pressed } }; pressed = 0;
    for (const p of G.roster) if (!p.bot && p.slot !== G.me) inputs[p.slot] = G.host?.take(p.slot);
    G.sim.step(inputs);
    G.prev = G.cur; G.cur = unpack(G.sim.pack());
    for (const ev of G.sim.events) { happen(ev); G.events.push(ev); }
    G.sim.events = [];
    if (G.sim.t % 2 === 0 && G.host) { G.host.sendSnap({ k: 'snap', s: G.sim.pack(), e: G.events }); G.events = []; }
  }
}
const clock = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),8)'], { type: 'text/javascript' })));
clock.onmessage = tick;

// Move a guest's own fighter the moment a key is pressed, then ease it onto the
// position the host reports. Attacks and hits always come from the host.
let mineAt = 0;
function predict(view) {
  const now = performance.now(), dt = G.paused ? 0 : Math.min(6, (now - mineAt) * 0.06); mineAt = now;
  const real = G.views[G.views.length - 1].fighters.find(f => f.slot === G.me);
  if (!real) return view;
  const m = G.mine ??= { x: real.x, y: real.y, z: real.z, t: 0, face: real.face };
  const free = !view.over && !real.frozen && ['idle', 'walk', 'run'].includes(real.st);
  const dx = free && !(held & B.G) ? !!(held & B.R) - !!(held & B.L) : 0;
  const dz = free && !(held & B.G) ? !!(held & B.D) - !!(held & B.U) : 0;
  const run = real.st === 'run' && dx === real.face, speed = kitOf(real.kind, G.roster.find(p => p.slot === G.me)?.up).speed * (real.haste ? 1.35 : 1);
  m.x += dx * speed * (run ? 1.85 : 1) * dt; m.z += dz * speed * 0.68 * dt;
  const pull = Math.abs(real.x - m.x) > 160 ? 1 : 1 - (dx || dz ? 0.95 : free ? 0.88 : 0.65) ** dt;
  m.x = Math.max(25, Math.min(W - 25, m.x + (real.x - m.x) * pull));
  m.z = Math.max(0, Math.min(DEPTH, m.z + (real.z - m.z) * pull));
  m.y = real.y > 0 ? m.y + (real.y - m.y) * (1 - 0.5 ** dt) : Math.max(0, m.y - 9 * dt);
  m.t = dx || dz ? m.t + dt : 0;
  const shown = { ...real, x: m.x, y: m.y, z: m.z };
  if (free) {
    shown.st = run ? 'run' : dx || dz ? 'walk' : 'idle';
    shown.t = dx || dz ? m.t : real.t;
    if (dx) shown.face = dx;
  }
  return { ...view, fighters: view.fighters.map(f => (f.slot === G.me ? shown : f)) };
}

function currentView() {
  if (G.sim) {
    tick(); // catch up right before drawing instead of waiting for the worker
    return G.prev ? blend(G.prev, G.cur, Math.min(1, debt)) : G.cur;
  }
  const v = G.views;
  if (!v.length) return null;
  const t = performance.now() * 0.06 + G.offset - Math.max(3, Math.min(12, 2.5 + G.jitter)); // stay just far enough behind to hide jitter
  for (let i = v.length - 1; i > 0; i--) if (v[i - 1].t <= t) return blend(v[i - 1], v[i], Math.max(0, Math.min(1, (t - v[i - 1].t) / (v[i].t - v[i - 1].t || 1))));
  return v[0];
}
// The painted market behind the menu and lobby, at about 30 frames a second.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let paintedAt = 0;
function backstage() {
  const now = performance.now(); if (now - paintedAt < 30) return; paintedAt = now;
  const t = calm.matches ? 0 : now * 0.06, lobby = !!G.role && !$('lobby').hidden;
  const cam = 420 + Math.sin(t * 0.0025) * 150;
  if (!lobby) {
    // the fighters stand in the gap between the sign and the order slip
    const sign = document.querySelector('h1').getBoundingClientRect(), slip = $('counter').getBoundingClientRect();
    drawScene($('scene'), 0, 330 + Math.sin(t * 0.0025) * 90, t, [sign.right, slip.left]); return;
  }
  drawScene($('scene'), G.mode === 'quest' ? LEVELS[G.level].stage : G.stage, cam, t, false);
  if (G.hero) { const since = calm.matches ? 999 : (now - G.heroAt) * 0.06; drawHero($('hero'), G.hero, since < 30 ? 'a3' : '', since < 30 ? since : t); }
}

function frame() {
  requestAnimationFrame(frame);
  if ($('upgrade').open) {
    const now = performance.now(), since = calm.matches ? 999 : (now - (G.upAt || -1e6)) * 0.06;
    drawHero($('upCanvas'), G.upKind, since < 30 ? 'a3' : '', since < 30 ? since : calm.matches ? 0 : now * 0.06);
  }
  if (!G.playing) { backstage(); return; }
  let view = currentView();
  if (!view) return;
  if (G.role === 'guest') view = predict(view);
  renderer.draw(view, G.me, Object.fromEntries(G.roster.map(p => [p.slot, `${p.name} Lv${levelOf(p.up)}`])), !!G.paused, Object.fromEntries(G.roster.map(p => [p.slot, p.up])));
  if (view.over) announce(view);
}

$('name').value = localStorage.getItem('nmr-name') || '';
const invited = cleanCode(new URLSearchParams(location.search).get('room'));
if (invited) { $('joinCode').value = invited; $('menuNote').textContent = '朋友邀請你加入。輸入暱稱後按「加入房間」。'; }
setupTouch(); showCoins();
Promise.allSettled([loadArt(), document.fonts.load('700 20px "NMR Round"', '夜市')]).then(() => {
  if (G.role) drawLobby(); // already past the menu: just refresh the pictures
  requestAnimationFrame(frame);
});
