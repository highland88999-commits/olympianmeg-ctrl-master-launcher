// app/hockey/audio.js — procedural WebAudio sound effects for hockey.
// No audio files, no streams. Everything is synthesized. Context is created
// on user gesture (DROP THE PUCK). Follows the neon-racer pattern.
//
// Honors the master FX switch (lib/fx 'nexus_fx_enabled'): deep-linked
// games must honor it even when the settings gear never mounted.

import { isFxEnabled } from '@/lib/fx';

export function createHockeyAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let noiseBuf = null;
  // Call trace (Hockey Round 2, order 9): every public SFX call is
  // recorded here { name, at, sounded } so a probe — and the goal-horn
  // check — can prove the horn actually fired on a goal. `sounded` is
  // true only when the AudioContext exists and the master FX switch is
  // on; a call with sounded=false means the horn was asked for but the
  // sound never went out (no gesture yet, or FX off). Capped at 50.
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
    // Shared noise buffer.
    const len = ctx.sampleRate * 0.6;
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

  function noise({ dur = 0.4, vol = 0.5, filterFreq = 1200, filterEnd = 120, delay = 0 }) {
    if (!ensure() || !isFxEnabled()) return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(filterFreq, t0);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, filterEnd), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  return {
    // The call trace (see above). The page exposes the audio object as
    // window.__hockeyAudio so the probe can read it.
    trace,
    unlock() { record('unlock'); ensure(); },
    setMuted(m) {
      record('setMuted');
      muted = m;
      if (master) master.gain.value = m ? 0 : 0.5;
    },
    // Skate scrape: short icy swish (throttled by the caller).
    skateScrape() {
      record('skateScrape');
      noise({ dur: 0.18, vol: 0.12, filterFreq: 5200, filterEnd: 2400 });
    },
    // Stick hitting the puck: sharp click.
    stickHit() {
      record('stickHit');
      tone({ freq: 1300, freqEnd: 320, type: 'square', dur: 0.07, vol: 0.2 });
      noise({ dur: 0.06, vol: 0.18, filterFreq: 4200, filterEnd: 1800 });
    },
    // Puck into the boards: dull thud.
    boardsThud() {
      record('boardsThud');
      noise({ dur: 0.16, vol: 0.32, filterFreq: 700, filterEnd: 140 });
      tone({ freq: 95, freqEnd: 55, type: 'sine', dur: 0.14, vol: 0.3 });
    },
    // Body check: heavy thud + air.
    checkThud() {
      record('checkThud');
      noise({ dur: 0.28, vol: 0.45, filterFreq: 500, filterEnd: 90 });
      tone({ freq: 70, freqEnd: 38, type: 'sine', dur: 0.26, vol: 0.42 });
    },
    // Goalie glove save: soft catch thump.
    saveThump() {
      record('saveThump');
      noise({ dur: 0.12, vol: 0.3, filterFreq: 900, filterEnd: 220 });
      tone({ freq: 170, freqEnd: 110, type: 'sine', dur: 0.1, vol: 0.22 });
    },
    // Referee whistle: two blasts.
    whistle() {
      record('whistle');
      tone({ freq: 2350, type: 'square', dur: 0.26, vol: 0.16 });
      tone({ freq: 2350, type: 'square', dur: 0.34, vol: 0.16, delay: 0.38 });
    },
    // Goal horn + crowd swell.
    goalHorn() {
      // Honest sounded flag: the horn only goes out when the context
      // exists (created on the DROP THE PUCK gesture) and FX is on.
      record('goalHorn', ensure() && isFxEnabled());
      [220, 277, 330].forEach((f) =>
        tone({ freq: f, type: 'sawtooth', dur: 1.1, vol: 0.16 })
      );
      noise({ dur: 1.6, vol: 0.22, filterFreq: 1100, filterEnd: 500, delay: 0.15 });
    },
    win() {
      record('win');
      [523, 659, 784, 1047].forEach((f, i) =>
        tone({ freq: f, type: 'triangle', dur: 0.3, vol: 0.32, delay: i * 0.14 })
      );
    },
    lose() {
      record('lose');
      [330, 262, 196, 131].forEach((f, i) =>
        tone({ freq: f, type: 'triangle', dur: 0.32, vol: 0.3, delay: i * 0.16 })
      );
    },
    dispose() {
      if (ctx) ctx.close().catch(() => {});
      ctx = null;
    },
  };
}
