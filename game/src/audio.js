// Synthesised sound: every effect is a few oscillators and a noise burst,
// composed here. No audio files, nothing fetched.

let ctx = null;
let master = null;

function ensure() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return true;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return true;
}

function tone(freq, dur, type = "sine", gain = 0.2, delay = 0, slideTo = null) {
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, gain = 0.15, delay = 0, lowpass = 1200) {
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = lowpass;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

const EFFECTS = {
  beep: () => tone(880, 0.09, "square", 0.06),
  click: () => { tone(1400, 0.05, "square", 0.05); noise(0.04, 0.06, 0, 3000); },
  select: () => tone(660, 0.1, "triangle", 0.12),
  panel: () => { noise(0.16, 0.05, 0, 700); tone(392, 0.14, "triangle", 0.07); },
  pickup: () => { tone(784, 0.12, "triangle", 0.14); tone(1175, 0.18, "triangle", 0.12, 0.07); },
  hint: () => { tone(1047, 0.16, "sine", 0.1); tone(1568, 0.22, "sine", 0.08, 0.09); },
  error: () => { tone(196, 0.22, "sawtooth", 0.1); tone(185, 0.26, "sawtooth", 0.1, 0.05); },
  creak: () => tone(140, 0.35, "sawtooth", 0.045, 0, 90),
  drawer: () => { noise(0.4, 0.14, 0, 500); tone(220, 0.2, "triangle", 0.08, 0.32); },
  oil: () => { noise(0.3, 0.07, 0, 2400); tone(523, 0.2, "sine", 0.08, 0.18, 784); },
  unlock: () => {
    noise(0.09, 0.18, 0, 1800);
    tone(330, 0.16, "triangle", 0.16, 0.05);
    tone(494, 0.2, "triangle", 0.16, 0.16);
    tone(740, 0.34, "triangle", 0.16, 0.28);
  },
  doorReady: () => {
    tone(262, 0.5, "triangle", 0.18);
    tone(392, 0.5, "triangle", 0.16, 0.12);
    tone(523, 0.7, "triangle", 0.16, 0.24);
    noise(0.5, 0.08, 0.1, 400);
  },
  escape: () => {
    noise(0.9, 0.12, 0, 600);
    [523, 659, 784, 1047, 1319].forEach((f, i) =>
      tone(f, 0.55, "triangle", 0.15, 0.15 + i * 0.14));
  },
};

export function playSound(name) {
  try {
    if (!ensure()) return;
    const effect = EFFECTS[name];
    if (effect) effect();
  } catch {
    // Sound is garnish; never let it break the escape.
  }
}
