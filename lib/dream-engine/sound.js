// lib/dream-engine/sound.js — synth dream sounds from lexicon recipes.
// No audio files, no web: WebAudio oscillators + filtered noise.
import { SOUNDS } from './lexicon/materials.js';

let ctx = null;
function audio() {
  if (typeof window === 'undefined') return null;
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function playDreamSound(name, delay = 0) {
  const recipe = SOUNDS[name];
  const ac = audio();
  if (!recipe || !ac) return false;
  const t0 = ac.currentTime + delay;
  const master = ac.createGain();
  master.gain.setValueAtTime(0.0001, t0);
  master.connect(ac.destination);
  const peak = recipe.kind === 'noise' ? 0.12 : 0.16;
  master.gain.exponentialRampToValueAtTime(peak, t0 + (recipe.swell ? recipe.decay * 0.4 : 0.02));
  master.gain.exponentialRampToValueAtTime(0.0001, t0 + recipe.decay);

  if (recipe.kind === 'noise' || recipe.kind === 'click') {
    const len = Math.max(1, Math.floor(ac.sampleRate * recipe.decay));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = recipe.kind === 'click' ? 'highpass' : 'lowpass';
    filter.frequency.value = recipe.filter || recipe.freq || 800;
    src.connect(filter); filter.connect(master);
    src.start(t0); src.stop(t0 + recipe.decay + 0.05);
    return true;
  }
  const starts = recipe.double ? [t0, t0 + 0.28] : [t0];
  for (const start of starts) {
    for (const [idx, partial] of (recipe.partials || [1]).entries()) {
      const osc = ac.createOscillator();
      osc.type = recipe.wave || 'sine';
      osc.frequency.setValueAtTime(recipe.freq * partial, start);
      if (recipe.glide) osc.frequency.exponentialRampToValueAtTime(recipe.freq * partial * recipe.glide, start + recipe.decay * 0.8);
      const g = ac.createGain();
      g.gain.value = 1 / (idx + 1.5);
      osc.connect(g); g.connect(master);
      osc.start(start); osc.stop(start + recipe.decay + 0.05);
    }
  }
  return true;
}

export function playSceneSounds(scene) {
  const names = [...new Set((scene?.objects || []).map((o) => o.sound).filter(Boolean))].slice(0, 8);
  names.forEach((n, i) => playDreamSound(n, i * 0.45));
  return names;
}
