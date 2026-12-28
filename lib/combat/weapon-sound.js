// lib/combat/weapon-sound.js — the weapon sound PLAYER
// (Merlin, Dec 28 2026: "all weapon logic sound").
//
// Renders the pure specs from weapon-fire.js: Enyo recordings
// for firearm/native, WebAudio synth for everything else, so
// every weapon class fires and hits audibly in every realm on
// the universal combat system. Browser-only and fully guarded —
// no AudioContext (SSR, node tests, a locked context) is a
// silent no-op, never a throw in the fire path. Respects the
// world-sounds mute (lib/world/world-sound.js): Merlin muted
// world sound, weapon sound obeys.
//
// One shared context, created on first fire (a user gesture —
// the FIRE orb — so autoplay policy is satisfied). Samples are
// fetched once and cached as buffers; until a sample lands the
// synth fallback for that class plays, so the first shot is
// never silent waiting on the network.

import { weaponSoundFor } from './weapon-fire.js';
import { WORLD_SOUND_KEY } from '../world/world-sound.js';

let ctx = null;
const buffers = new Map(); // sample url -> AudioBuffer | 'loading'

function audioCtx() {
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

function muted() {
  // Explicit mute only: worldSoundsOff() defaults OFF for ambient
  // world sound, but a weapon Merlin just fired must answer —
  // silence only when he actually set the mute ('1').
  try {
    return typeof window !== 'undefined'
      && window.localStorage.getItem(WORLD_SOUND_KEY) === '1';
  } catch {
    return false;
  }
}

function playSynth(ac, spec) {
  const t0 = ac.currentTime;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(Math.max(0.0001, spec.gain || 0.4), t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + spec.seconds);
  gain.connect(ac.destination);
  if (spec.noise) {
    const len = Math.max(1, Math.floor(ac.sampleRate * spec.seconds));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(spec.from, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, spec.to), t0 + spec.seconds);
    src.connect(filter).connect(gain);
    src.start(t0);
    src.stop(t0 + spec.seconds);
  }
  const osc = ac.createOscillator();
  osc.type = spec.wave || 'sine';
  osc.frequency.setValueAtTime(spec.from, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, spec.to), t0 + spec.seconds);
  osc.connect(gain);
  osc.start(t0);
  osc.stop(t0 + spec.seconds);
}

function playSample(ac, spec, fallbackSpec) {
  const cached = buffers.get(spec.sample);
  if (cached && cached !== 'loading') {
    const src = ac.createBufferSource();
    src.buffer = cached;
    const gain = ac.createGain();
    gain.gain.value = spec.gain || 0.8;
    src.connect(gain).connect(ac.destination);
    src.start();
    return;
  }
  if (!cached) {
    buffers.set(spec.sample, 'loading');
    fetch(spec.sample)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((ab) => ac.decodeAudioData(ab))
      .then((buf) => buffers.set(spec.sample, buf))
      .catch(() => buffers.delete(spec.sample));
  }
  // First shot while the recording loads: synth stand-in.
  if (fallbackSpec) playSynth(ac, fallbackSpec);
}

/**
 * Play a weapon's fire or hit sound. kind: 'fire' | 'hit'.
 * Never throws; returns true when a sound was started.
 */
export function playWeaponSound(weaponClass, kind = 'fire') {
  try {
    if (muted()) return false;
    const ac = audioCtx();
    if (!ac) return false;
    const spec = weaponSoundFor(weaponClass, kind);
    if (spec.sample) {
      // Synth stand-in shaped like the class until the sample lands.
      const standIn = weaponClass === 'native'
        ? { wave: 'square', from: 1600, to: 300, seconds: 0.12, gain: 0.35, noise: true }
        : { wave: 'square', from: 1100, to: 200, seconds: 0.16, gain: 0.4, noise: true };
      playSample(ac, spec, kind === 'hit' ? null : standIn);
    } else {
      playSynth(ac, spec);
    }
    return true;
  } catch {
    return false;
  }
}
