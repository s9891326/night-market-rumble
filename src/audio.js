// Synthesised sound effects and an original looping tune; no audio files needed.
let ac, master, music, timer, step = 0;
let muted = localStorage.getItem('nmr-muted') === '1';

export function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ac.destination);
  music = ac.createGain(); music.gain.value = 0.28; music.connect(master);
}
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted; localStorage.setItem('nmr-muted', muted ? '1' : '0');
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(type, from, to, dur, vol, out = master, at = ac.currentTime) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + dur);
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  o.connect(g).connect(out); o.start(at); o.stop(at + dur + 0.02);
}
let noiseBuf;
function noise(dur, vol, freq, out = master, at = ac.currentTime) {
  if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  s.connect(f).connect(g).connect(out); s.start(at); s.stop(at + dur);
}
const SFX = {
  swing: () => noise(0.09, 0.25, 1800),
  hit: () => { noise(0.09, 0.9, 900); tone('square', 190, 80, 0.08, 0.25); },
  smash: () => { noise(0.2, 1.1, 500); tone('sine', 170, 40, 0.24, 0.8); },
  block: () => tone('triangle', 620, 420, 0.09, 0.4),
  break: () => { noise(0.25, 0.8, 2600); tone('sawtooth', 500, 90, 0.25, 0.3); },
  skill: () => tone('triangle', 330, 880, 0.18, 0.35),
  jump: () => tone('sine', 260, 520, 0.12, 0.25),
  thud: () => tone('sine', 110, 40, 0.16, 0.6),
  burst: () => { noise(0.35, 1.2, 380); tone('sine', 140, 35, 0.35, 0.8); },
  ult: () => { [220, 330, 440, 660].forEach((f, i) => tone('sawtooth', f, f * 1.5, 0.3, 0.22, master, ac.currentTime + i * 0.06)); noise(0.5, 0.5, 2400); },
  shock: () => { noise(0.3, 1.1, 320); tone('sine', 130, 34, 0.35, 0.9); },
  quake: () => { noise(0.6, 1.4, 220); tone('sine', 100, 26, 0.7, 1); },
  pull: () => tone('sine', 700, 120, 0.7, 0.35),
  daze: () => [880, 700, 560].forEach((f, i) => tone('triangle', f, f, 0.14, 0.35, master, ac.currentTime + i * 0.09)),
  heal: () => { tone('sine', 523, 523, 0.14, 0.3); tone('sine', 784, 784, 0.2, 0.3, master, ac.currentTime + 0.1); },
  buff: () => tone('sawtooth', 220, 440, 0.25, 0.2),
  sting: () => noise(0.06, 0.25, 3200),
  empty: () => tone('square', 150, 130, 0.08, 0.12),
  ko: () => { tone('sawtooth', 420, 60, 0.5, 0.4); noise(0.3, 0.8, 600); },
  item: () => { tone('sine', 660, 990, 0.12, 0.35); tone('sine', 990, 1320, 0.14, 0.25, master, ac.currentTime + 0.08); },
  wave: () => [392, 494, 587].forEach((f, i) => tone('triangle', f, f, 0.2, 0.4, master, ac.currentTime + i * 0.11)),
  over: () => [523, 440, 523, 698].forEach((f, i) => tone('triangle', f, f, 0.28, 0.45, master, ac.currentTime + i * 0.15)),
};
export function play(name) { if (ac && !muted && SFX[name]) SFX[name](); }

// Steps through chord roots and wanders over a pentatonic scale.
const ROOTS = [110, 130.8, 98, 146.8], SCALE = [0, 3, 5, 7, 10, 12, 15];
let note = 3;
export function startMusic() {
  if (!ac || timer) return;
  let next = ac.currentTime + 0.05;
  timer = setInterval(() => {
    if (next < ac.currentTime) next = ac.currentTime + 0.05; // tab was asleep
    while (next < ac.currentTime + 0.25) {
      const beat = step % 16, root = ROOTS[(step >> 4) % 4];
      if (beat % 8 === 0) tone('sine', 120, 45, 0.16, 0.9, music, next);
      if (beat % 8 === 4) noise(0.1, 0.5, 1500, music, next);
      if (beat % 2) noise(0.03, 0.18, 7000, music, next);
      if ([0, 3, 6, 10, 12].includes(beat)) tone('triangle', root, root, 0.2, 0.55, music, next);
      if (beat % 4 !== 3 && Math.random() < 0.55) {
        note = Math.max(0, Math.min(SCALE.length - 1, note + Math.floor(Math.random() * 5) - 2));
        const f = 440 * 2 ** (SCALE[note] / 12); tone('square', f, f, 0.12, 0.11, music, next);
      }
      step++; next += 0.125;
    }
  }, 80);
}
export function stopMusic() { clearInterval(timer); timer = null; }
