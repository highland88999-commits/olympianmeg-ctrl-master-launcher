// app/sports-complex/audio.js — procedural WebAudio ambience for the
// lava around Omega Olympia's. No audio files, no streams. Everything
// is synthesized. Context is created on user gesture (first tap/drag).
// Follows the soccer pattern (app/soccer/audio.js).
//
// The recipes come from the environmental-motion research
// (~/workspace/research_notes/environmental-motion-styles/notes.md,
// item 8 — lava): lava is much QUIETER than fire. A low, slow,
// filtered-noise bed at 80–200 Hz with very slow gain swells (5–15 s)
// for the flow, a low viscous "glug" for bubbles (sine/triangle sweep
// ~120 Hz down to ~60 Hz over 0.3–0.6 s), and crust cracking as a
// short dry mid-frequency snap (filtered noise, 800 Hz–2 kHz, 30–80 ms).
// Steam itself is silent in reality — it gets no sound of its own.
//
// Honors the master FX switch (lib/fx 'nexus_fx_enabled'): deep-linked
// games must honor it even when the settings gear never mounted.

import { isFxEnabled } from '@/lib/fx';

export function createLavaAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let noiseBuf = null;
  let bedSrc = null;
  let bedGain = null;
  let bedFilter = null;
  let timer = null;
  let started = false;
  // Call trace: every public call is recorded here { name, at, sounded }
  // so a probe can prove the ambience actually started. `sounded` is
  // true only when the AudioContext exists and the master FX switch is
  // on. Capped at 50.
  const trace = [];
  function record(name, sounded = true) {
    trace.push({ name, at: Date.now(), sounded });
    if (trace.length > 50) trace.shift();
  }

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    // Shared noise buffer (2 s of white noise, looped).
    const len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return true;
  }

  function tone({ freq = 440, freqEnd = null, type = 'sine', dur = 0.15, vol = 0.4, delay = 0 }) {
    if (!ensure() || !isFxEnabled()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst({ dur = 0.4, vol = 0.5, filterFreq = 1200, filterEnd = 120, delay = 0 }) {
    if (!ensure() || !isFxEnabled()) return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(filterFreq, t0);
    if (filterEnd) f.frequency.exponentialRampToValueAtTime(Math.max(20, filterEnd), t0 + dur);
    f.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  // One bubble glug: a low viscous sweep, 120 Hz down to 60 Hz.
  function glug() {
    tone({ freq: 120, freqEnd: 60, type: 'triangle', dur: 0.45, vol: 0.22 });
  }

  // One crust crack: a short dry snap, 800 Hz–2 kHz.
  function crack() {
    noiseBurst({ dur: 0.06, vol: 0.16, filterFreq: 1400, filterEnd: 900 });
  }

  // Slow bed swell: the flow breathing over 5–15 s.
  function swell() {
    if (!bedGain || !ctx) return;
    const target = 0.03 + Math.random() * 0.04;
    bedGain.gain.setTargetAtTime(target, ctx.currentTime, 2.5);
  }

  return {
    trace,
    unlock() { record('unlock'); ensure(); },
    setMuted(m) {
      record('setMuted');
      muted = m;
      if (master) master.gain.value = m ? 0 : 0.5;
    },
    // Start the lava ambience: the low bed + the glug/crack scheduler.
    // Idempotent — calling start twice starts nothing twice.
    start() {
      if (started) return;
      const ok = ensure() && isFxEnabled();
      record('start', ok);
      if (!ok) return;
      started = true;
      // The bed: looped noise through a lowpass at 140 Hz — the
      // 80–200 Hz flow bed. Barely there: gain 0.03–0.07.
      bedSrc = ctx.createBufferSource();
      bedSrc.buffer = noiseBuf;
      bedSrc.loop = true;
      bedFilter = ctx.createBiquadFilter();
      bedFilter.type = 'lowpass';
      bedFilter.frequency.value = 140;
      bedGain = ctx.createGain();
      bedGain.gain.value = 0.05;
      bedSrc.connect(bedFilter);
      bedFilter.connect(bedGain);
      bedGain.connect(master);
      bedSrc.start();
      // The scheduler: about once a second, maybe a glug, maybe a
      // crack, maybe a swell — lava is slow, so most seconds pass
      // with nothing but the bed.
      timer = setInterval(() => {
        if (!ctx || ctx.state !== 'running') return;
        const r = Math.random();
        if (r < 0.3) glug();
        else if (r < 0.45) crack();
        else if (r < 0.7) swell();
      }, 1000);
    },
    // A fall into the lava: a burst of glugs + a crack.
    splash() {
      record('splash', !!ctx && isFxEnabled());
      glug();
      tone({ freq: 110, freqEnd: 55, type: 'triangle', dur: 0.6, vol: 0.3, delay: 0.08 });
      crack();
    },
    stop() {
      record('stop');
      if (timer) { clearInterval(timer); timer = null; }
      if (bedSrc) { try { bedSrc.stop(); } catch {} bedSrc = null; }
      bedGain = null;
      bedFilter = null;
      started = false;
    },
    dispose() {
      this.stop();
      if (ctx) ctx.close().catch(() => {});
      ctx = null;
    },
  };
}
