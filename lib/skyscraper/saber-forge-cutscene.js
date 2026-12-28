// Saber Forge cutscene timeline (Merlin Dec 27 2026 21:37 CST).
// Clicking the crossed sabers used to drop users into a mostly-black
// Death Star scene (video: black, dark sphere, black uplink bars to the
// old company site). Enhanced + longer: a 12s auto-playing approach ->
// dish charge -> red/blue clash -> forge ignition -> arrival, ending at
// our native /saber-forge. Pure/testable; scene reads it per frame.
export const SABER_CUTSCENE_MS = 12000;
export const SABER_CUTSCENE_REDUCED_MS = 3000;
export const SABER_FORGE_ROUTE = '/saber-forge';
export const SABER_CUTSCENE_PHASES = [
  { id: 'approach', start: 0, caption: 'THE FORGE AWAITS' },
  { id: 'charge', start: 3000, caption: 'THE DISH CHARGES' },
  { id: 'clash', start: 6000, caption: 'RED MEETS BLUE' },
  { id: 'ignition', start: 8500, caption: 'IGNITE THE FORGE' },
  { id: 'arrival', start: 10500, caption: 'SABER FORGE' },
];
const clamp01 = (v) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));
export const smoothstep = (v) => { const x = clamp01(v); return x * x * (3 - 2 * x); };
export function cutsceneAt(ms, durationMs = SABER_CUTSCENE_MS) {
  const duration = durationMs > 0 ? durationMs : SABER_CUTSCENE_MS;
  const t = Math.min(duration, Math.max(0, Number.isFinite(ms) ? ms : 0));
  const scaled = (t / duration) * SABER_CUTSCENE_MS; // phase clock
  let phase = SABER_CUTSCENE_PHASES[0];
  for (const p of SABER_CUTSCENE_PHASES) if (scaled >= p.start) phase = p;
  const next = SABER_CUTSCENE_PHASES[SABER_CUTSCENE_PHASES.indexOf(phase) + 1];
  const phaseEnd = next ? next.start : SABER_CUTSCENE_MS;
  return {
    ms: t, duration, progress: clamp01(t / duration), done: t >= duration,
    phase: phase.id, caption: phase.caption,
    phaseProgress: clamp01((scaled - phase.start) / Math.max(1, phaseEnd - phase.start)),
    // Camera dolly: far approach, slow orbit, clash push-in, arrival pull.
    cameraRadius: 26 - 13 * smoothstep(scaled / 6000) - 2.5 * smoothstep((scaled - 6000) / 2500) + 3 * smoothstep((scaled - 10500) / 1500),
    cameraAngle: -0.55 + 0.9 * smoothstep(scaled / SABER_CUTSCENE_MS),
    cameraY: 6 - 4 * smoothstep(scaled / 8500) + 1.5 * smoothstep((scaled - 10500) / 1500),
    dishCharge: smoothstep((scaled - 3000) / 3000),
    beam: smoothstep((scaled - 8500) / 1200) * (1 - smoothstep((scaled - 10500) / 1200)),
    sabersIn: smoothstep((scaled - 5500) / 900),
    clash: smoothstep((scaled - 6400) / 500) * (1 - smoothstep((scaled - 8200) / 600)),
    flash: smoothstep((scaled - 10200) / 900),
    implode: smoothstep((scaled - 9800) / 1700),
  };
}
