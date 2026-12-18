// audio.js — tiny synthesized bazaar sounds, no audio files: a paper snap when
// a card lands, a chime per suit, a low bell when lanterns take damage, and a
// small arpeggio for victory. Everything is WebAudio oscillators and noise.

let ctx = null;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, delay = 0, slideTo = null) {
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function snap() {
  const ac = ensureCtx();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * 0.07);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 2400;
  const amp = ac.createGain();
  amp.gain.value = 0.25;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

const SUIT_NOTES = { ember: 392, tide: 330, leaf: 440, star: 587 };

export const sfx = {
  deal() { snap(); },
  play(suit) { snap(); tone(SUIT_NOTES[suit] || 440, 0.22, 'triangle', 0.1); },
  strike() { tone(140, 0.35, 'sine', 0.2, 0, 70); snap(); },
  hurt() { tone(196, 0.4, 'sine', 0.16, 0, 98); },
  shield() { tone(660, 0.18, 'sine', 0.08); tone(880, 0.22, 'sine', 0.06, 0.06); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'sine', 0.12, i * 0.16)); },
  click() { tone(740, 0.06, 'triangle', 0.06); },
};
