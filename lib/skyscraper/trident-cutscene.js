// Trident of Atlantis (Merlin Dec 28 2026): a gold-wrapped
// trident stands on its own plaza plot in /skyscraper. Tap it
// and the cutscene plays — the walker walks up to it, picks it
// up, raises it high, slams it down in a burst of sparks, and
// the slam carries them to Atlantis 2 (/atlantis-2, verified
// route app/atlantis-2/page.jsx). SKIP orb always on screen;
// FAILSAFE: hard-capped, every path (finish, skip, stall)
// ends in transport — never trapped. Same pattern as the
// Saber Forge cutscene (lib/skyscraper/saber-forge-cutscene)
// and the Eternal Flame cutscene: pure timeline math here,
// the scene renders it, node tests pin the phases.
//
// The gold graphic is Merlin-approved (Dec 28): the wavy gold
// wrap flows UPWARD over the trident and its pedestal — in
// three.js, decreasing texture.offset.y moves the pattern up
// the surface, so the flow step is negative (pinned in tests).
export const TRIDENT_ROUTE = '/atlantis-2';
export const TRIDENT_WRAP = '/textures/trident/gold-wavy-wrap.webp';
export const TRIDENT_HALO = 'TRIDENT · ATLANTIS 2';
export const TRIDENT_MAP_NAME = 'Trident · Atlantis 2';
// Free plaza plot east of Excalibur (3,3), south of the Omega
// Arch (4,4) — checked against every Plot in Exterior.jsx.
export const TRIDENT_PLOT = Object.freeze({ gridX: 4, gridZ: 3 });
export const TRIDENT_CUTSCENE_MS = 9000;
export const TRIDENT_CUTSCENE_REDUCED_MS = 2500;
/** Page/scene failsafe (ms): transport fires by this, whatever happens. */
export const TRIDENT_FAILSAFE_MS = 10000;
/** Upward gold flow speed (texture offsets per second, negative = up). */
export const TRIDENT_FLOW_PER_SEC = -0.35;
export function tridentFlowOffsetY(elapsedSec) {
  const t = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
  return (t * TRIDENT_FLOW_PER_SEC) % 1;
}
export const TRIDENT_PHASES = [
  { id: 'walk', start: 0, caption: 'THE TRIDENT CALLS' },
  { id: 'pickup', start: 2600, caption: 'TAKE IT UP' },
  { id: 'raise', start: 4200, caption: 'RAISE IT HIGH' },
  { id: 'slam', start: 6000, caption: 'SLAM IT DOWN' },
  { id: 'sparks', start: 6900, caption: 'ATLANTIS 2' },
];
const clamp01 = (v) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));
export const tridentSmooth = (v) => { const x = clamp01(v); return x * x * (3 - 2 * x); };
// Segment helper on the phase clock (0..TRIDENT_CUTSCENE_MS).
const seg = (scaled, from, to) => tridentSmooth((scaled - from) / Math.max(1, to - from));
/**
 * Cutscene state at `ms`. The walker starts 7 m south of the
 * pedestal and walks north (-z) to stand before the trident.
 * Returns everything the renderer needs:
 *  phase/caption, done (transport now)
 *  walker: [x,y,z], walking, armRaise 0..1 (reach -> overhead),
 *  bend 0..1 (pickup lean), tridentLift (m above its rest),
 *  tridentTilt (radians, planted -> upright -> slam),
 *  held 0..1, sparks 0..1 (burst strength), flash 0..1,
 *  shock 0..1 (ring), camera radius/angle/y.
 */
export function tridentCutsceneAt(ms, durationMs = TRIDENT_CUTSCENE_MS) {
  const duration = durationMs > 0 ? durationMs : TRIDENT_CUTSCENE_MS;
  const t = Math.min(duration, Math.max(0, Number.isFinite(ms) ? ms : 0));
  const scaled = (t / duration) * TRIDENT_CUTSCENE_MS;
  let phase = TRIDENT_PHASES[0];
  for (const p of TRIDENT_PHASES) if (scaled >= p.start) phase = p;
  const walk = seg(scaled, 0, 2600);
  const pickup = seg(scaled, 2600, 4200);
  const raise = seg(scaled, 4200, 6000);
  const slam = seg(scaled, 6000, 6900);
  const sparks = seg(scaled, 6900, 7800) * (1 - seg(scaled, 8400, 9000) * 0.55);
  return {
    ms: t, duration, progress: clamp01(t / duration), done: t >= duration,
    phase: phase.id, caption: phase.caption,
    // Walk in from z=7 to the pedestal face at z=1.6, bobbing.
    walker: [0, Math.abs(Math.sin(scaled / 190)) * 0.09 * (1 - walk), 7 - walk * 5.4],
    walking: scaled < 2600,
    bend: Math.sin(pickup * Math.PI) * (1 - raise),
    armRaise: pickup * 0.45 + raise * 0.55 - slam * 0.85,
    held: pickup,
    // Resting planted in the pedestal, lifted clear on pickup,
    // raised overhead, then driven back down on the slam.
    tridentLift: pickup * 0.9 + raise * 1.7 - slam * 2.45,
    tridentTilt: (1 - pickup) * 0.16 + raise * -0.1 + slam * 0.12,
    sparks,
    flash: seg(scaled, 6850, 7150) * (1 - seg(scaled, 7600, 9000)),
    shock: seg(scaled, 6900, 8600),
    glow: 0.35 + pickup * 0.3 + raise * 0.35 + sparks * 0.6,
    cameraRadius: 13 - seg(scaled, 0, 4200) * 3.5 + seg(scaled, 6900, 9000) * 2,
    cameraAngle: 0.5 - seg(scaled, 0, TRIDENT_CUTSCENE_MS) * 0.85,
    cameraY: 3.4 + raise * 1.2 - slam * 0.6,
  };
}
