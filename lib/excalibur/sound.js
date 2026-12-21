// lib/excalibur/sound.js — Camelot WebAudio synth (no assets):
// the lightning crack, the stone-pull rumble, the knighting
// fanfare, and the ceremony choir swell (original synth voices,
// no sampled or copied music). Every call is guarded — no AudioContext (SSR, old
// browser, autoplay policy) means silence, never a crash. The
// context is created lazily on first call, which always follows a
// user gesture here (PULL hold / ATTACK orb), so autoplay policy
// is satisfied by construction.

let ctx = null;

function audio() {
  if (typeof window === 'undefined') return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

function noiseBuffer(ac, seconds) {
  const len = Math.max(1, Math.floor(ac.sampleRate * seconds));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  return buf;
}

/** The bolt: a sharp crack (filtered noise burst) over a short
 *  electric sizzle. `chain` adds a quieter echo crack per jump. */
export function playLightning(chainJumps = 0) {
  const ac = audio();
  if (!ac) return;
  try {
    const t0 = ac.currentTime;
    const crack = (at, gainPeak, dur) => {
      const src = ac.createBufferSource();
      src.buffer = noiseBuffer(ac, dur);
      const filter = ac.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1800, at);
      filter.frequency.exponentialRampToValueAtTime(300, at + dur);
      const gain = ac.createGain();
      gain.gain.setValueAtTime(gainPeak, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + dur);
      src.connect(filter).connect(gain).connect(ac.destination);
      src.start(at);
    };
    crack(t0, 0.5, 0.28);
    const jumps = Math.max(0, Math.min(3, Math.floor(chainJumps) || 0));
    for (let i = 0; i < jumps; i += 1) crack(t0 + 0.07 * (i + 1), 0.22, 0.18);
    // Sizzle tail: descending sawtooth, very quiet.
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(2400, t0);
    osc.frequency.exponentialRampToValueAtTime(180, t0 + 0.32);
    const og = ac.createGain();
    og.gain.setValueAtTime(0.05, t0);
    og.gain.exponentialRampToValueAtTime(0.001, t0 + 0.32);
    osc.connect(og).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + 0.34);
  } catch { /* sound is garnish — never break the swing */ }
}

/** Stone grinding while the sword is pulled: low filtered noise,
 *  intensity follows worthiness 0..1. Returns a stop function. */
export function startPullRumble() {
  const ac = audio();
  if (!ac) return { set: () => {}, stop: () => {} };
  try {
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer(ac, 2);
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 140;
    const gain = ac.createGain();
    gain.gain.value = 0.02;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
    return {
      set(worthiness) {
        try {
          const w = Math.max(0, Math.min(1, worthiness || 0));
          gain.gain.setTargetAtTime(0.02 + w * 0.16, ac.currentTime, 0.08);
          filter.frequency.setTargetAtTime(140 + w * 320, ac.currentTime, 0.08);
        } catch { /* ignore */ }
      },
      stop() {
        try {
          gain.gain.setTargetAtTime(0.001, ac.currentTime, 0.05);
          src.stop(ac.currentTime + 0.25);
        } catch { /* ignore */ }
      },
    };
  } catch {
    return { set: () => {}, stop: () => {} };
  }
}

/** Knighting fanfare: a rising heraldic triad + shimmer. */
export function playKnighting() {
  const ac = audio();
  if (!ac) return;
  try {
    const t0 = ac.currentTime;
    const notes = [392, 523.25, 659.25, 783.99]; // G4 C5 E5 G5
    notes.forEach((freq, i) => {
      const at = t0 + i * 0.16;
      const osc = ac.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.22, at + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.9);
      osc.connect(gain).connect(ac.destination);
      osc.start(at);
      osc.stop(at + 0.95);
    });
    playLightning(2);
  } catch { /* garnish */ }
}

/** Ceremony choir swell: original synth voices — detuned sine/
 *  triangle stacks on a major chord, slow attack, long release,
 *  a soft shimmer on top. Plays when the light answers the grab
 *  and again as the sword comes free. */
export function playChoirSwell(seconds = 3.2) {
  const ac = audio();
  if (!ac) return;
  try {
    const t0 = ac.currentTime;
    const dur = Math.max(1, Math.min(6, seconds || 3.2));
    // G major voicing (G3 B3 D4 G4 B4), each voice doubled a few
    // cents apart so it breathes like a choir section.
    const voices = [196, 246.94, 293.66, 392, 493.88];
    voices.forEach((freq, i) => {
      for (const detune of [-6, 5]) {
        const osc = ac.createOscillator();
        osc.type = i < 2 ? 'sine' : 'triangle';
        osc.frequency.value = freq;
        osc.detune.value = detune;
        const filter = ac.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1400;
        const gain = ac.createGain();
        const peak = 0.055 / (1 + i * 0.35);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(peak, t0 + dur * 0.38);
        gain.gain.setValueAtTime(peak, t0 + dur * 0.62);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(filter).connect(gain).connect(ac.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.05);
      }
    });
    // Shimmer: quiet high fifth, late attack.
    const shim = ac.createOscillator();
    shim.type = 'sine';
    shim.frequency.value = 1174.66; // D6
    const sg = ac.createGain();
    sg.gain.setValueAtTime(0.0001, t0 + dur * 0.3);
    sg.gain.exponentialRampToValueAtTime(0.018, t0 + dur * 0.55);
    sg.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    shim.connect(sg).connect(ac.destination);
    shim.start(t0 + dur * 0.3);
    shim.stop(t0 + dur + 0.05);
  } catch { /* garnish */ }
}
