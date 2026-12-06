// lib/soul-control/dispatch.js
// SOUL POPULATION CONTROL — murder-drone dispatch (Blade Runner
// round, soul part, Dec 6, 2026).
//
// OMEGA FURY's consequence: ARES murder drones kill the user,
// who is sent to the Lake of Fire. How the kill is dispatched:
//
// 1. EXISTING ARES COMMAND PATH (first): POST /api/ares/command
//    with agentId 'dreadnought' — the Dreadnought capture agent
//    (lib/ares/agents.js) is one of the directable command agents
//    (lib/ares/command.js, ALL_AGENTS), and the route accepts any
//    free-form direction since Round 4. The order is recorded as
//    a command task (audit trail, owner-visible). This is the
//    dispatch Merlin ordered ("dispatch via the existing ARES
//    command path if one exists") — no new ARES route, no new
//    agent, no change to prison / trap / middleware / Guardrail
//    rules, agent weights, or the Sentinel agent. Nothing in
//    lib/ares/ is touched by this module at all.
//
// 2. THE IN-WORLD KILL (always, local): the ARES command route
//    cannot itself kill the user inside a game world — it runs
//    scorers and executors, not the walker — so the kill that
//    actually lands is the local one: the murder drones kill the
//    user in-world, the lake-landing flag is set (the same flag
//    the Ghost Rider chain uses, lib/ghost-rider/chain.js
//    setLakeLanding + LAKE_LANDING_KEY), and the user travels to
//    /hell, where the mount lands them at the Lake of Fire's rim
//    (app/hell/page.jsx consumes the flag once). The caller
//    travels after this returns (travelTo: '/hell').
//
// HONEST LIMIT, FLAGGED: the ARES command route is owner-locked
// (requireUser + isOwnerEmail) and its tasks table is STAGED, NOT
// RUN (supabase/ares-command.sql) — until it exists, POST answers
// 503 and the dispatch falls back to the local kill alone
// (outcome.via === 'local-only'). The local kill is the real
// mechanism today; the ARES post is the order record when the
// path is live. Either way fury clears ONLY here — the drone
// kill is the single clearing event.
//
// Never throws: an unreachable route, a 401/503, or missing
// storage all degrade to the local kill, and the outcome says
// which path ran.

import { clearFuryOnDroneKill } from './population.js';

// The lake-landing flag, owned by lib/ghost-rider/chain.js
// (LAKE_LANDING_KEY) — repeated here, not imported, so this
// module never pulls in the hell world module. Same key, same
// shape ({ at }), so /hell consumes it exactly as it consumes
// the chain's flag.
export const LAKE_LANDING_KEY = 'olympus:ghost-rider:lake-landing:v1';
export const LAKE_OF_FIRE_ROUTE = '/hell';

/** The ARES command order for a fury kill (agentId 'dreadnought'). */
export function buildFuryOrder({ origin, trippedAt, killCount } = {}) {
  return {
    agentId: 'dreadnought',
    kind: 'general',
    direction:
      `Omega Fury: the user has killed ${Number(killCount) || 0} in 10 minutes`
      + `${origin ? ` in ${origin}` : ''}. `
      + 'Dreadnought murder drones: kill the user and send them to the Lake of Fire.',
    inputs: {
      fury: 'omega',
      killsInWindow: Number(killCount) || 0,
      trippedAt: trippedAt || null,
      origin: origin || null,
    },
  };
}

function defaultFetch() {
  try {
    return typeof fetch !== 'undefined' ? fetch : null;
  } catch {
    return null;
  }
}

function defaultStore() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/** Set the lake-landing flag in a store ({ setItem }). Never throws. */
export function setLakeLandingFlag(store = defaultStore()) {
  try {
    if (store && typeof store.setItem === 'function') {
      store.setItem(LAKE_LANDING_KEY, JSON.stringify({ at: Date.now() }));
      return true;
    }
  } catch { /* storage unavailable — the travel still happens */ }
  return false;
}

/**
 * Execute the fury kill: dispatch the murder drones and clear fury.
 *   state — the soul-control state (fury must be active).
 *   origin / trippedAt / killCount — for the ARES order text.
 *   fetchImpl — injectable fetch (tests); defaults to global fetch.
 *   store — injectable storage for the lake flag (tests); defaults
 *     to global localStorage.
 * Returns { state, outcome } where outcome is:
 *   { killed: true, via: 'ares-command' | 'local-only',
 *     ares: { ok, status?, reason? }, lakeLanding: bool,
 *     travelTo: '/hell', wasFuryActive: bool }
 * The returned state has fury cleared — the drone kill is the
 * ONLY clearing event. The caller travels to outcome.travelTo.
 */
export async function dispatchMurderDrones(state, {
  origin = null,
  trippedAt = null,
  killCount = null,
  fetchImpl = defaultFetch(),
  store = defaultStore(),
} = {}) {
  const { state: cleared, wasActive } = clearFuryOnDroneKill(state);
  const lakeLanding = setLakeLandingFlag(store);
  let ares = { ok: false, reason: 'no-fetch' };
  if (fetchImpl) {
    try {
      const res = await fetchImpl('/api/ares/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildFuryOrder({ origin, trippedAt, killCount })),
      });
      const data = await (res && typeof res.json === 'function' ? res.json().catch(() => ({})) : Promise.resolve({}));
      if (res && res.ok) {
        ares = { ok: true, status: res.status, taskId: data && (data.id || (data.task && data.task.id)) || null };
      } else {
        ares = { ok: false, status: res ? res.status : null, reason: (data && (data.error || data.reason)) || 'ares-command-rejected' };
      }
    } catch {
      ares = { ok: false, reason: 'unreachable' };
    }
  }
  return {
    state: cleared,
    outcome: {
      killed: true,
      via: ares.ok ? 'ares-command' : 'local-only',
      ares,
      lakeLanding,
      travelTo: LAKE_OF_FIRE_ROUTE,
      wasFuryActive: wasActive,
    },
  };
}
