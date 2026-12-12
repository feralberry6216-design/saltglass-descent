// audio.js — synthesised WebAudio effects and a slow tide drone. No files.
let ctx = null;
let muted = false;
let droneNodes = null;

export function setMuted(value) {
  muted = value;
  if (muted && droneNodes) { droneNodes.gain.gain.value = 0; }
  if (!muted && droneNodes && ctx) { droneNodes.gain.gain.value = 0.035; }
}
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, vol = 0.12, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buffer;
  const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
  const gain = ac.createGain(); gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  play() { tone(520, 0.12, 'triangle', 0.12, 760); },
  hit() { noise(0.14, 0.16); tone(150, 0.16, 'square', 0.08, 70); },
  block() { tone(300, 0.14, 'triangle', 0.13, 210); noise(0.06, 0.05); },
  hurt() { tone(220, 0.22, 'sawtooth', 0.1, 110); },
  heal() { tone(660, 0.2, 'sine', 0.11, 990); tone(990, 0.24, 'sine', 0.08, 1320, 0.1); },
  brine() { tone(880, 0.16, 'sine', 0.09, 440); noise(0.1, 0.05); },
  buff() { tone(440, 0.14, 'triangle', 0.11, 660); },
  debuff() { tone(440, 0.18, 'triangle', 0.11, 260); },
  kill() { tone(392, 0.3, 'sine', 0.14, 196); noise(0.25, 0.1); },
  coin() { tone(1320, 0.09, 'square', 0.06); tone(1760, 0.14, 'square', 0.06, null, 0.07); },
  bell() { tone(196, 1.1, 'sine', 0.2); tone(294, 0.9, 'sine', 0.1); tone(588, 0.6, 'sine', 0.05); },
  turn() { tone(392, 0.1, 'triangle', 0.09, 523); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.13, null, i * 0.14)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'sine', 0.13, null, i * 0.18)); },
};

export function startDrone() {
  if (droneNodes || muted) return;
  const ac = ensure();
  if (!ac) return;
  const gain = ac.createGain(); gain.gain.value = 0.035;
  const oscA = ac.createOscillator(); oscA.type = 'sine'; oscA.frequency.value = 98;
  const oscB = ac.createOscillator(); oscB.type = 'sine'; oscB.frequency.value = 147.3;
  const lfo = ac.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ac.createGain(); lfoGain.gain.value = 0.018;
  lfo.connect(lfoGain).connect(gain.gain);
  oscA.connect(gain); oscB.connect(gain); gain.connect(ac.destination);
  oscA.start(); oscB.start(); lfo.start();
  droneNodes = { gain };
}
