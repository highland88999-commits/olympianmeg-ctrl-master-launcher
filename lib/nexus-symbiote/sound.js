// lib/nexus-symbiote/sound.js — sound rules for the Symbiote.
// Uploaded clips play WITH their sound. The camera never plays back
// (that is feedback squeal) — mic audio is for recordings only.
// The demo feed is painted, so its sound is a soft synth hum, optional.
export function videoMuted(sourceKind, soundOn) {
  if (sourceKind === "camera") return true; // never monitor the mic
  return !soundOn;
}
export function soundNote(sourceKind, soundOn, blocked) {
  if (blocked) return "Your phone blocked sound until you tap — tap the Sound orb.";
  if (sourceKind === "camera") return "Camera sound is never played back (feedback). Mic still records.";
  if (!soundOn) return "Sound is off. Tap Sound to hear your clip.";
  if (sourceKind === "demo") return "Demo hum on. Upload a clip to hear its own sound.";
  return "Your clip plays with its sound.";
}
/** Soft two-oscillator hum for the painted demo. Browser-only; returns
 *  null where WebAudio is unavailable. Created inside a tap gesture so
 *  iOS lets it start. */
export function createDemoSynth() {
  const AC = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  const ctx = new AC();
  const gain = ctx.createGain(); gain.gain.value = 0;
  const dest = ctx.createMediaStreamDestination();
  gain.connect(ctx.destination); gain.connect(dest);
  const o1 = ctx.createOscillator(); o1.type = "sine"; o1.frequency.value = 110;
  const o2 = ctx.createOscillator(); o2.type = "triangle"; o2.frequency.value = 165;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 18;
  lfo.connect(lfoGain); lfoGain.connect(o2.frequency);
  o1.connect(gain); o2.connect(gain);
  o1.start(); o2.start(); lfo.start();
  return {
    resume: () => ctx.resume().catch(() => {}),
    setOn(on) {
      const t = ctx.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.linearRampToValueAtTime(on ? 0.045 : 0, t + 0.6);
      if (on) ctx.resume().catch(() => {});
    },
    stream: () => dest.stream,
    get state() { return ctx.state; },
  };
}
