// lib/sentinels/hunt.js — the poacher hunt, final design (Merlin).
//
// FINAL DESIGN: soul population control counts kills in ALL realms
// per user on a rolling timer — 40 kills in 10 minutes trips Omega
// Fury. Sentinels (the human arm of ARES) hunt the poacher: dispatch
// -> hunt -> kill cam recording -> the kill -> spawn at the Lake of
// Fire. The wall is public: anyone can view the watch. Two versions
// of this page: VIEWER (watch the wall, heat, kill cam) and
// ENFORCEMENT (patrol, report, standing, dispatch drill).
//
// HONEST LIMITS: multiplayer enforcement is NOT live. The hunt and
// kill cam here are a labelled SIMULATION on this device; the wall
// mixes this device's real log with clearly-labelled simulated
// entries. The real fury kill already runs in-world (Blade Runner,
// lib/soul-control/dispatch.js). Server wall + cross-user dispatch
// need the staged SQL (supabase/sentinels-wall.sql, NOT run) and
// Merlin's green light.

export const HUNT_STAGES = Object.freeze([
  { id: 'watching', name: 'Watching', detail: 'Sentinels on patrol. The counter rolls across every realm.' },
  { id: 'dispatched', name: 'Dispatched', detail: 'Omega Fury tripped — 40 kills in 10 minutes. ARES sends the hunt.' },
  { id: 'hunting', name: 'Hunting', detail: 'Sentinels and murder drones close on the poacher.' },
  { id: 'kill-cam', name: 'Kill cam', detail: 'The kill is recorded. The wall keeps the tape.' },
  { id: 'lake', name: 'Lake of Fire', detail: 'The poacher spawns at the Lake of Fire. Fury clears.' },
]);

export const PAGE_MODES = Object.freeze([
  { id: 'viewer', name: 'Viewer', detail: 'Anyone can watch: the wall, the heat, the kill cam.' },
  { id: 'enforcement', name: 'Enforcement', detail: 'Sentinels only: patrol, report, standing, dispatch drill.' },
]);

/** Kill counter by realm of origin, from the soul-control cycle. */
export function killsByRealm(state) {
  const counts = {};
  for (const kill of state?.cycleKills || []) {
    const realm = kill.origin || 'unknown realm';
    counts[realm] = (counts[realm] || 0) + 1;
  }
  return Object.entries(counts)
    .map(([realm, kills]) => ({ realm, kills }))
    .sort((a, b) => b.kills - a.kills);
}

// Simulated wall entries — labelled, never passed off as real people.
export const SIMULATED_WALL = Object.freeze([
  { id: 'sim-1', simulated: true, kind: 'dispatch', text: 'SIMULATED — Omega Fury tripped in Blade Runner. Hunt dispatched.', at: null },
  { id: 'sim-2', simulated: true, kind: 'kill-cam', text: 'SIMULATED — Kill cam tape sealed to the wall. Poacher to the Lake of Fire.', at: null },
  { id: 'sim-3', simulated: true, kind: 'patrol', text: 'SIMULATED — Full watch stood: gate, streets, wasteland, lights.', at: null },
]);

/** Public wall: this device's real log first, simulated entries labelled. */
export function wallEntries(log, heat) {
  const entries = [];
  if (heat?.furyActive) {
    entries.push({ id: 'heat-now', simulated: false, kind: 'dispatch',
      text: 'Omega Fury active on this device — ARES enforcement is the consequence.', at: null });
  }
  for (const [i, r] of (log?.reports || []).slice(0, 8).entries()) {
    entries.push({ id: `report-${i}`, simulated: false, kind: 'report',
      text: `Sighting reported: ${r.kind}${r.note ? ` — ${r.note}` : ''}`, at: r.at });
  }
  const patrolDays = Object.keys(log?.patrols || {}).sort().reverse();
  for (const day of patrolDays.slice(0, 3)) {
    const posts = Object.keys(log.patrols[day]).length;
    if (posts) entries.push({ id: `patrol-${day}`, simulated: false, kind: 'patrol',
      text: `${posts} of 4 patrol posts stood (${day}).`, at: null });
  }
  return [...entries, ...SIMULATED_WALL];
}
