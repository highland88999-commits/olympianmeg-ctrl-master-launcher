// lib/hunters/navigation.js — hunter navigation law (Merlin,
// Dec 25 2026): "Teach this dragon and our sentinels how to use
// our system ... so that [they] can find users in any place and
// physically go to them."
//
// THE SYSTEM THEY USE, plainly:
//   - FIND: the app-wide presence heartbeat (SocialLayer ->
//     POST /api/friends/presence) reports every signed-in user's
//     current route as their realm, from everywhere in Olympus.
//     A hunter reads that realm — that is where the user IS.
//   - GO: the hunter flies the same roads users travel — out of
//     its home realm, through the Solar Hub, and into the
//     target's realm. No teleport: route legs take real seconds
//     and the banner names every leg as it flies it.
//   - FOLLOW: if the target changes realm mid-hunt, the hunter
//     re-routes from wherever it has reached and flies after
//     them. Changing worlds does not shake a hunter.
//   - ARRIVE: only when hunter and target share a realm does
//     the dragon enter the target's screen and strike.
//
// Pure law, no DOM, no three.js: the overlay renders + steps it,
// tests drive it headless. Numbers are builder-derived and
// flagged for Merlin to ratify.

import { DRAGON_SENTINEL_ROSTER } from '../sentinels/dragon-sentinels.js';

export const ICE_DRAGON_HUNTER = Object.freeze({
  id: 'ice-dragon',
  kind: 'ice',
  name: 'The Glacial Dragon',
  model: '/models/hollow-earth/sky-dragon.glb',
  homeRealm: '/ice-dragon',
  invulnerable: false,
});

// The Sentinels keep their standing law (invulnerable, target
// only, Omega Fury) — navigation is the new skill, nothing else
// about them changes. Their perch realm is the Omega Tower.
export const SENTINEL_HUNTERS = Object.freeze(
  DRAGON_SENTINEL_ROSTER.map((d) => Object.freeze({
    id: d.id,
    kind: 'sentinel',
    name: d.name,
    model: d.model,
    agentId: d.agentId,
    agentLabel: d.agentLabel,
    homeRealm: '/',
    invulnerable: true,
  })),
);

// Combat numbers (derived, Merlin to ratify): the ice dragon is
// a fight a friend can win — ten clean hits drive it off; its
// frost breath hurts through the universal vitals pool.
export const ICE_DRAGON_HP = 120;
export const ICE_DRAGON_STRIKE_DAMAGE = 12;
export const ICE_DRAGON_STRIKE_EVERY_MS = 6000;
export const ICE_DRAGON_TELEGRAPH_MS = 1400;
export const PLAYER_HIT_DAMAGE = 12;
export const PLAYER_HIT_COOLDOWN_MS = 800;
// Route leg seconds (derived): crossing Olympus is a flight,
// not a blink, but never a long wait on a phone.
export const LEG_SECONDS = Object.freeze({ home: 5, hub: 6, target: 7, same: 4 });

/** A realm is a route. Anything else resolves to the tower. */
export function normalizeRealmRoute(raw) {
  if (typeof raw !== 'string') return '/';
  let s = raw.trim().split(/[?#]/)[0];
  if (!s.startsWith('/')) s = `/${s}`;
  s = s.replace(/\/{2,}/g, '/').replace(/\/+$/, '') || '/';
  if (s.length > 80 || /[<>\s]/.test(s)) return '/';
  return s;
}

const REALM_NAMES = {
  '/': 'Omega Tower',
  '/hub': 'Solar Hub',
  '/ice-dragon': 'Ice Dragon',
  '/hell': 'Hell',
  '/land-of-the-dead': 'Land of the Dead',
  '/skyscraper': 'Omega Tower',
};

export function realmLabel(route) {
  const r = normalizeRealmRoute(route);
  if (REALM_NAMES[r]) return REALM_NAMES[r];
  const last = r.split('/').filter(Boolean).pop() || 'Olympus';
  return last.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * The flight plan from one realm to another, over the roads
 * users travel: home realm -> Solar Hub -> target realm. A
 * hunter already sharing the target's realm just closes in.
 * Returns legs [{ from, to, seconds, via }].
 */
export function planHuntRoute(fromRealm, toRealm) {
  const from = normalizeRealmRoute(fromRealm);
  const to = normalizeRealmRoute(toRealm);
  if (from === to) {
    return [{ from, to, seconds: LEG_SECONDS.same, via: 'closing in' }];
  }
  const legs = [];
  if (from !== '/hub') {
    legs.push({ from, to: '/hub', seconds: LEG_SECONDS.home, via: 'out through the Solar Hub' });
  }
  legs.push({ from: '/hub', to, seconds: to === '/' ? LEG_SECONDS.hub : LEG_SECONDS.target, via: 'into the realm' });
  return legs;
}

export function routeSummary(legs) {
  if (!legs || !legs.length) return '';
  const stops = [legs[0].from, ...legs.map((l) => l.to)];
  return stops.map(realmLabel).join(' → ');
}

export function createNavigation({ hunterId, fromRealm, targetRealm, now = Date.now() } = {}) {
  const from = normalizeRealmRoute(fromRealm);
  const target = normalizeRealmRoute(targetRealm);
  return {
    hunterId: hunterId || ICE_DRAGON_HUNTER.id,
    currentRealm: from,
    targetRealm: target,
    legs: planHuntRoute(from, target),
    legIndex: 0,
    legElapsed: 0,
    phase: 'travelling', // travelling | arrived
    startedAt: now,
    arrivedAt: null,
    reroutes: 0,
  };
}

/**
 * Step the hunter dt seconds toward the target's LIVE realm.
 * targetRealm is re-read every step (presence): if the user
 * moved, the hunter re-routes from the last realm it reached —
 * even after arriving. Returns { nav, event } with event one of
 * 'arrived' | 'target-moved' | 'leg' | null.
 */
export function stepNavigation(nav, { targetRealm, dt = 0, now = Date.now() } = {}) {
  if (!nav) return { nav, event: null };
  const target = normalizeRealmRoute(targetRealm || nav.targetRealm);
  let next = { ...nav, legs: nav.legs.map((l) => ({ ...l })) };
  let event = null;

  if (target !== next.targetRealm) {
    // The user moved. Re-route from where the hunter actually is:
    // the last realm it reached (currentRealm), never a teleport.
    next = {
      ...next,
      targetRealm: target,
      legs: planHuntRoute(next.currentRealm, target),
      legIndex: 0,
      legElapsed: 0,
      phase: 'travelling',
      arrivedAt: null,
      reroutes: next.reroutes + 1,
    };
    event = 'target-moved';
  }

  if (next.phase === 'arrived') return { nav: next, event };

  let remaining = Math.max(0, Number(dt) || 0);
  while (remaining > 0 && next.legIndex < next.legs.length) {
    const leg = next.legs[next.legIndex];
    const left = leg.seconds - next.legElapsed;
    if (remaining < left) {
      next.legElapsed += remaining;
      remaining = 0;
    } else {
      remaining -= left;
      next.currentRealm = leg.to;
      next.legIndex += 1;
      next.legElapsed = 0;
      if (!event) event = 'leg';
    }
  }

  if (next.legIndex >= next.legs.length) {
    next.phase = 'arrived';
    next.currentRealm = next.targetRealm;
    next.arrivedAt = now;
    event = 'arrived';
  }
  return { nav: next, event };
}

/** 0..1 across the whole route, for the banner progress. */
export function navigationProgress(nav) {
  if (!nav || !nav.legs.length) return 1;
  if (nav.phase === 'arrived') return 1;
  const total = nav.legs.reduce((s, l) => s + l.seconds, 0);
  const done = nav.legs.slice(0, nav.legIndex).reduce((s, l) => s + l.seconds, 0)
    + Math.min(nav.legElapsed, nav.legs[nav.legIndex]?.seconds || 0);
  return total > 0 ? Math.max(0, Math.min(1, done / total)) : 1;
}

export function currentLeg(nav) {
  if (!nav || nav.phase === 'arrived') return null;
  return nav.legs[nav.legIndex] || null;
}

/**
 * Realms whose own hosts already run the Sentinel kill (tower
 * dragons, Blade Runner drones) or where the consequence has
 * already landed (Hell). The global overlay stands down there
 * so the kill never lands twice; fleeing to any other realm
 * hands the hunt to the overlay.
 */
export const SENTINEL_HOST_REALMS = Object.freeze(['/skyscraper', '/blade-runner', '/hell']);
export function sentinelOverlayOwnsRealm(route) {
  return !SENTINEL_HOST_REALMS.includes(normalizeRealmRoute(route));
}
