// Peer-to-peer rooms. The host's browser runs the fight; guests send key states
// and receive snapshots. PeerJS's public broker is used only to introduce peers.
import { ALL_BITS } from './sim.js';
import { PLAYABLE, MODES, STAGES } from './fighters.js';
import { LEVELS, DIFFS } from './levels.js';
import { cleanBuilds } from './upgrades.js';

const PREFIX = 'nmrumble-v5-';
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const MAX_PLAYERS = 6;
export const cleanName = n => (String(n ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 10) || '客人');
export const cleanCode = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const roomCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => LETTERS[b % LETTERS.length]).join('');

const EXPLAIN = {
  'peer-unavailable': '找不到這個房間，請確認房號，或請房主重新開房。',
  network: '連不上配對伺服器，請檢查網路後再試一次。',
  'server-error': '配對伺服器暫時沒有回應，請稍後再試。',
  'browser-incompatible': '這個瀏覽器不支援連線對戰，請改用新版 Chrome、Edge、Firefox 或 Safari。',
};
const explain = e => EXPLAIN[e?.type] || '連線失敗，請再試一次。';

// The roster is an array of { slot, name, kind, team, bot }.
export class Host {
  constructor(on) { this.on = on; this.links = new Map(); this.inputs = {}; }

  open(tries = 3) {
    return new Promise((resolve, reject) => {
      const code = roomCode();
      const peer = (this.peer = new window.Peer(PREFIX + code));
      let opened = false;
      peer.on('open', () => { opened = true; this.code = code; resolve(code); });
      peer.on('error', e => {
        if (opened) return; // a guest failing to connect must not end the room
        peer.destroy();
        if (e.type === 'unavailable-id' && tries > 1) this.open(tries - 1).then(resolve, reject);
        else reject(new Error(explain(e)));
      });
      peer.on('disconnected', () => { if (opened && !peer.destroyed) setTimeout(() => !peer.destroyed && peer.reconnect(), 1500); });
      peer.on('connection', conn => this.accept(conn));
    });
  }

  accept(conn) {
    let slot = -1;
    conn.on('data', d => {
      if (!d || typeof d !== 'object') return;
      if (d.k === 'hello' && slot < 0) {
        slot = this.on.join(cleanName(d.name), cleanBuilds(d.builds));
        if (slot < 0) { conn.send({ k: 'full' }); setTimeout(() => conn.close(), 400); return; }
        this.links.set(slot, conn);
        this.inputs[slot] = { h: 0, p: 0, n: -1 };
        conn.send({ k: 'you', slot });
        this.on.change();
      } else if (slot < 0) return;
      else if (d.k === 'in' && Number.isInteger(d.h) && Number.isInteger(d.n)) {
        const i = this.inputs[slot];
        if (d.n <= i.n) return;
        const h = d.h & ALL_BITS;
        i.p |= h & ~i.h; i.h = h; i.n = d.n;
      } else if (d.k === 'pick') {
        this.on.pick(slot, PLAYABLE.includes(d.kind) ? d.kind : undefined, d.team === 1 || d.team === 2 ? d.team : undefined);
      } else if (d.k === 'builds') this.on.builds(slot, cleanBuilds(d.builds));
      else if (d.k === 'pause') this.on.pause(slot, d.on === true);
      else if (d.k === 'ping') conn.send({ k: 'pong', at: d.at });
    });
    const gone = () => {
      if (slot < 0 || this.links.get(slot) !== conn) return;
      this.links.delete(slot); delete this.inputs[slot];
      this.on.leave(slot);
    };
    conn.on('close', gone); conn.on('error', gone);
    conn.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') gone(); });
  }

  take(slot) { const i = this.inputs[slot]; if (!i) return { h: 0, p: 0 }; const r = { h: i.h, p: i.p }; i.p = 0; return r; }
  send(msg) { for (const c of this.links.values()) if (c.open) c.send(msg); }
  // Skip a snapshot for a guest whose connection is backed up, so lag cannot pile up.
  sendSnap(msg) { for (const c of this.links.values()) if (c.open && !((c.dataChannel?.bufferedAmount || 0) > 60000 && !msg.e.length)) c.send(msg); }
  close() { this.links.clear(); this.peer?.destroy(); }
}

export class Guest {
  constructor(on) { this.on = on; this.n = 0; this.last = -1; this.done = false; }

  join(code, name, builds) {
    return new Promise((resolve, reject) => {
      const peer = (this.peer = new window.Peer());
      const fail = msg => { clearTimeout(timer); this.close(); reject(new Error(msg)); };
      const timer = setTimeout(() => fail('連線逾時。有些公司或學校網路會擋住玩家直連，可以改用手機熱點試試。'), 20000);
      peer.on('error', e => { if (!this.slotted) fail(explain(e)); });
      peer.on('open', () => {
        const conn = (this.conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' }));
        conn.on('open', () => conn.send({ k: 'hello', name, builds }));
        conn.on('data', d => {
          if (!d || typeof d !== 'object') return;
          if (d.k === 'full') fail('房間已滿，或比賽正在進行中。請稍後再加入。');
          else if (d.k === 'you') { clearTimeout(timer); this.slotted = true; this.beat = setInterval(() => this.pulse(), 1000); resolve(d.slot); }
          else if (d.k === 'room' && Array.isArray(d.roster) && MODES[d.mode] && STAGES[d.stage] && LEVELS[d.level] && Object.hasOwn(DIFFS, d.diff)) this.on.room(d);
          else if (d.k === 'snap' && d.s && STAGES[d.s.g]) this.on.snap(d.s, d.e || []);
          else if (d.k === 'pause') this.on.pause(typeof d.by === 'string' ? cleanName(d.by) : null);
          else if (d.k === 'pong') this.on.ping(Math.round(performance.now() - d.at));
        });
        const lost = () => { if (this.done) return; if (!this.slotted) return fail('房主關閉了連線。'); this.close(); this.on.lost(); };
        conn.on('close', lost);
        conn.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') lost(); });
      });
    });
  }

  send(msg) { if (this.conn?.open) this.conn.send(msg); }
  input(h) { if (h !== this.last) { this.last = h; this.send({ k: 'in', h, n: this.n++ }); } }
  pulse() { this.send({ k: 'ping', at: performance.now() }); }
  close() { this.done = true; clearInterval(this.beat); this.peer?.destroy(); }
}
