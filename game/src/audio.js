// audio.js — semua suara disintesis dengan WebAudio, tanpa file eksternal:
// sorakan penonton, peluit, bunyi tendangan, dan dengung kerumunan.
let ac = null;
let crowdGain = null;
let crowdSrc = null;
let muted = false;

export function setMuted(m) {
  muted = m;
  if (crowdGain) crowdGain.gain.value = muted ? 0 : 0.05;
}

export function isMuted() { return muted; }

// Dibuat saat interaksi pertama (browser mewajibkan gesture pengguna).
export function ensureAudio() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      // Dengung kerumunan: noise loop pelan yang gain-nya naik saat gol.
      const len = ac.sampleRate * 2;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 500;
      filter.Q.value = 0.6;
      crowdGain = ac.createGain();
      crowdGain.gain.value = muted ? 0 : 0.05;
      crowdSrc = ac.createBufferSource();
      crowdSrc.buffer = buf;
      crowdSrc.loop = true;
      crowdSrc.connect(filter);
      filter.connect(crowdGain);
      crowdGain.connect(ac.destination);
      crowdSrc.start();
    }
    if (ac.state === 'suspended') ac.resume();
  } catch (e) { /* audio opsional: game tetap jalan tanpa suara */ }
}

// Sorakan gol: dengung naik sesaat + noise keras yang mereda.
export function crowdCheer() {
  try {
    ensureAudio();
    if (!ac || muted) return;
    crowdGain.gain.setTargetAtTime(0.22, ac.currentTime, 0.05);
    crowdGain.gain.setTargetAtTime(0.05, ac.currentTime + 1.2, 0.8);
  } catch (e) { /* abaikan */ }
}

// Peluit: nada square 2200Hz dengan getar. kind: 'start' | 'half' | 'full' | 'foul'.
export function whistle(kind) {
  try {
    ensureAudio();
    if (!ac || muted) return;
    const blows = kind === 'full' ? 3 : kind === 'foul' ? 2 : 1;
    for (let i = 0; i < blows; i++) {
      const t0 = ac.currentTime + i * 0.45;
      const o = ac.createOscillator();
      o.type = 'square';
      o.frequency.value = 2200;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0, t0);
      g.gain.linearRampToValueAtTime(0.12, t0 + 0.02);
      g.gain.setValueAtTime(0.12, t0 + 0.28);
      g.gain.linearRampToValueAtTime(0.0, t0 + 0.36);
      const lfo = ac.createOscillator();
      lfo.frequency.value = 28;
      const lg = ac.createGain();
      lg.gain.value = 90;
      lfo.connect(lg);
      lg.connect(o.frequency);
      o.connect(g);
      g.connect(ac.destination);
      o.start(t0);
      o.stop(t0 + 0.4);
      lfo.start(t0);
      lfo.stop(t0 + 0.4);
    }
  } catch (e) { /* abaikan */ }
}

// Bunyi tendangan: dentum sinus rendah yang turun cepat.
export function kickSound(power) {
  try {
    ensureAudio();
    if (!ac || muted) return;
    const t0 = ac.currentTime;
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(160 + (power || 0) * 6, t0);
    o.frequency.exponentialRampToValueAtTime(55, t0 + 0.12);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.25, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t0);
    o.stop(t0 + 0.15);
  } catch (e) { /* abaikan */ }
}
