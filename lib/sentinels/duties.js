// lib/sentinels/duties.js — real Sentinel duties, honest and local.
//
// The Sentinels are the watch of the Blade Runner world: patrol the
// gates and streets, report what threatens travellers, keep the lights
// on. They are NOT population control (that was a separate soul system
// in Merlin's Dec 2026 queue) and NOT the ARES sentinel agent.
//
// Everything here lives on this device (localStorage), like the roster.
// Standing is earned from patrols and reports. A gold reward is
// PROPOSED only — the rate is Merlin's call, nothing is credited until
// he ratifies it and a server path exists.

export const PATROL_POSTS = Object.freeze([
  { id: 'gate', name: 'The gate', detail: 'Stand the gate. Who comes and goes?' },
  { id: 'streets', name: 'The streets', detail: 'Walk the neon streets. Anything hunting?' },
  { id: 'wasteland', name: 'The wasteland', detail: 'Check the ruins between the cities.' },
  { id: 'lights', name: 'The lights', detail: 'Keep the lights on so travellers find home.' },
]);

export const REPORT_KINDS = Object.freeze([
  { id: 'zombie', name: 'Zombie', detail: 'The dead walking where they should not.' },
  { id: 'threat', name: 'Threat', detail: 'Something dangerous to travellers.' },
  { id: 'traveller', name: 'Traveller in need', detail: 'Someone lost in the rain.' },
  { id: 'all-clear', name: 'All clear', detail: 'The watch saw nothing. That counts too.' },
]);

export const STANDING_POINTS = Object.freeze({ patrol: 2, report: 3, fullWatch: 5 });

// PROPOSED reward, flagged for Merlin to ratify — NOT credited anywhere.
export const PROPOSED_GOLD_PER_FULL_WATCH = 10;

const KEY = 'sentinels-duty-log-v1';

export function todayKey(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export function emptyLog() {
  return { patrols: {}, reports: [] };
}

export function loadLog(storage) {
  try {
    const raw = (storage || globalThis.localStorage)?.getItem(KEY);
    if (!raw) return emptyLog();
    const parsed = JSON.parse(raw);
    return {
      patrols: parsed && typeof parsed.patrols === 'object' ? parsed.patrols : {},
      reports: Array.isArray(parsed?.reports) ? parsed.reports : [],
    };
  } catch {
    return emptyLog();
  }
}

export function saveLog(log, storage) {
  try {
    (storage || globalThis.localStorage)?.setItem(KEY, JSON.stringify(log));
  } catch { /* device-only log; a full disk just means no log */ }
  return log;
}

/** Toggle one patrol post for a day. Returns a new log. */
export function togglePatrol(log, postId, day = todayKey()) {
  if (!PATROL_POSTS.some((p) => p.id === postId)) return log;
  const dayPosts = { ...(log.patrols[day] || {}) };
  if (dayPosts[postId]) delete dayPosts[postId];
  else dayPosts[postId] = true;
  return { ...log, patrols: { ...log.patrols, [day]: dayPosts } };
}

export function isFullWatch(log, day = todayKey()) {
  const dayPosts = log.patrols[day] || {};
  return PATROL_POSTS.every((p) => dayPosts[p.id]);
}

/** File a sighting report. Returns a new log (newest first, capped). */
export function fileReport(log, kindId, note, now = new Date()) {
  if (!REPORT_KINDS.some((k) => k.id === kindId)) return log;
  const report = {
    kind: kindId,
    note: String(note || '').trim().slice(0, 240),
    at: now.toISOString(),
  };
  return { ...log, reports: [report, ...log.reports].slice(0, 100) };
}

/** Standing: patrols + reports + full-watch days, from the local log. */
export function standing(log) {
  let patrols = 0;
  let fullWatches = 0;
  for (const day of Object.keys(log.patrols)) {
    patrols += Object.keys(log.patrols[day]).length;
    if (isFullWatch(log, day)) fullWatches += 1;
  }
  const reports = log.reports.length;
  const points =
    patrols * STANDING_POINTS.patrol +
    reports * STANDING_POINTS.report +
    fullWatches * STANDING_POINTS.fullWatch;
  return { patrols, reports, fullWatches, points };
}

export function standingRank(points) {
  if (points >= 200) return 'Warden of the Watch';
  if (points >= 100) return 'Gatekeeper';
  if (points >= 40) return 'Street Sentinel';
  if (points >= 10) return 'Watch Recruit';
  return 'New to the watch';
}
