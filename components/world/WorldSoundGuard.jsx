'use client';
// components/world/WorldSoundGuard.jsx — Merlin Dec 21 2026:
// sounds OFF in all WORLDS only (not every realm/program); the
// music function stays, programs keep their sounds, holo-call
// voice stays (data-keep-sound). Reversible via
// lib/world/world-sound.js setting + event.
//
// How: (1) Web Audio — every node connecting to a context
// destination in a muted world routes through a per-context gain
// held at 0 (1 elsewhere), so shared fx, the sound engine, and
// every realm synth go silent together without editing each one.
// (2) Media elements — <audio>/<video> in a muted world are muted
// unless marked data-keep-sound (music player, holo call), and
// restored when leaving the world or flipping the setting.
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { shouldMuteWorldSound, WORLD_SOUND_EVENT } from '@/lib/world/world-sound';

const gains = new WeakMap(); // AudioContext -> {gain, connected}
const liveGains = new Set(); // same entries, iterable for route flips
let patched = false;
let currentlyMuted = false;

function destinationGain(ctx) {
  let entry = gains.get(ctx);
  if (!entry) {
    const gain = ctx.createGain();
    gain.gain.value = currentlyMuted ? 0 : 1;
    // Connect the gate itself through the ORIGINAL connect.
    entry = { gain };
    gains.set(ctx, entry);
    liveGains.add(entry);
    entry.connectDest = () => {
      if (!entry.connected) {
        entry.connected = true;
        AudioNode.prototype.__olympusConnect.call(gain, ctx.destination);
      }
    };
  }
  return entry;
}

function installPatch() {
  if (patched || typeof window === 'undefined' || typeof AudioNode === 'undefined') return;
  patched = true;
  const original = AudioNode.prototype.connect;
  AudioNode.prototype.__olympusConnect = original;
  AudioNode.prototype.connect = function connect(dest, ...rest) {
    try {
      const ctx = this.context;
      if (ctx && dest === ctx.destination && this !== destinationGain(ctx).gain) {
        const entry = destinationGain(ctx);
        entry.connectDest();
        return original.call(this, entry.gain, ...rest);
      }
    } catch { /* fall through to the real connect */ }
    return original.call(this, dest, ...rest);
  };
}

function applyGain(muted) {
  currentlyMuted = muted;
  for (const entry of liveGains) {
    try { entry.gain.gain.value = muted ? 0 : 1; } catch { /* ctx closed */ }
  }
}

function applyMedia(muted) {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('audio, video').forEach((el) => {
    if (el.dataset && el.dataset.keepSound) return; // music + holo call voice
    if (muted) {
      if (!el.dataset.worldMuted) {
        el.dataset.worldMuted = el.muted ? 'was-muted' : 'was-audible';
      }
      el.muted = true;
    } else if (el.dataset.worldMuted) {
      el.muted = el.dataset.worldMuted === 'was-muted';
      delete el.dataset.worldMuted;
    }
  });
}

export default function WorldSoundGuard() {
  const pathname = usePathname();
  useEffect(() => {
    installPatch();
    const apply = () => {
      const muted = shouldMuteWorldSound(pathname);
      applyGain(muted);
      applyMedia(muted);
    };
    apply();
    // Worlds spawn media elements as they load — keep muting new
    // ones while in a muted world, restore on the way out.
    const observer = new MutationObserver(() => {
      if (shouldMuteWorldSound(pathname)) applyMedia(true);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    const onSetting = () => apply();
    window.addEventListener(WORLD_SOUND_EVENT, onSetting);
    return () => {
      observer.disconnect();
      window.removeEventListener(WORLD_SOUND_EVENT, onSetting);
      applyGain(false);
      applyMedia(false);
    };
  }, [pathname]);
  return null;
}
