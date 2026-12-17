// lib/trampoline/leaderboard.js — global board client + validation.
// Honest states: until supabase/trampoline-leaderboard.sql is run
// (Merlin's green light), the route answers offline and the page
// shows its on-device board labelled as such — never faked global.

import { trampolineRunPlausible, trampolineScore } from './reward.js';

export const BOARD_LIMIT = 10;
const LOCAL_KEY = 'trampoline_local_board';
const NAME_KEY = 'trampoline_name';

export function validateTrampolineScore(body = {}) {
  const username = typeof body.username === 'string' ? body.username.trim().slice(0, 24) : '';
  const peak = Number(body.peak);
  const stars = Number(body.stars);
  const bounces = Number(body.bounces);
  const seconds = Number(body.seconds);
  const victory = body.victory === true;
  if (!username) return { ok: false, error: 'Name required.' };
  if (!trampolineRunPlausible({ peak, stars, bounces, seconds, victory })) {
    return { ok: false, error: 'Run numbers are not plausible.' };
  }
  return {
    ok: true,
    entry: {
      username,
      score: trampolineScore({ peak, stars }),
      peak: Math.floor(peak),
      stars: Math.floor(stars),
      bounces: Math.floor(bounces),
    },
  };
}

export function topTrampolineEntries(entries, limit = BOARD_LIMIT) {
  return (Array.isArray(entries) ? entries : [])
    .filter((e) => e && Number.isFinite(Number(e.score)))
    .map((e) => ({
      username: String(e.username || 'Bouncer').slice(0, 24),
      score: Math.floor(Number(e.score)),
      peak: Math.floor(Number(e.peak) || 0),
      stars: Math.floor(Number(e.stars) || 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function getSavedTrampolineName() {
  try { return window.localStorage.getItem(NAME_KEY) || ''; } catch { return ''; }
}
export function saveTrampolineName(name) {
  try { window.localStorage.setItem(NAME_KEY, name); } catch { /* ignore */ }
}

function localBoard() {
  try {
    return topTrampolineEntries(JSON.parse(window.localStorage.getItem(LOCAL_KEY) || '[]'));
  } catch { return []; }
}
function saveLocal(entry) {
  const next = topTrampolineEntries([...localBoard(), entry]);
  try { window.localStorage.setItem(LOCAL_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}

/** { source: 'global'|'local', entries, offline } */
export async function fetchTrampolineBoard(limit = BOARD_LIMIT) {
  try {
    const res = await fetch(`/api/trampoline/leaderboard?limit=${limit}`);
    const data = await res.json();
    if (res.ok && data.ok) {
      return { source: 'global', entries: topTrampolineEntries(data.entries, limit), offline: false };
    }
  } catch { /* fall through to local */ }
  return { source: 'local', entries: localBoard(), offline: true };
}

/** Submit a run; always records locally, posts globally when live. */
export async function submitTrampolineScore(entry) {
  const local = saveLocal(entry);
  try {
    const res = await fetch('/api/trampoline/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
    const data = await res.json();
    if (res.ok && data.ok) return { source: 'global', entries: local, offline: false };
  } catch { /* local stands */ }
  return { source: 'local', entries: local, offline: true };
}
