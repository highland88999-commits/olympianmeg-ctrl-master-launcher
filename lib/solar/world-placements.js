// lib/solar/world-placements.js
// WORLD ENGINE CREATIONS ON SOLAR-SUITE PLANETS (Merlin, Dec 19,
// 2026: the World Engine suite integrates into the Solar System
// Suite). A creation — generated world, asset, hologram, character
// — is placed on one planet of one of the user's solar systems.
// The placement rides the planet record itself
// (planet.worldEngine), so it persists exactly where systems
// already persist: device localStorage + the account copy the
// sync client pushes (lib/solar/sync-client.js). No SQL, no new
// table, no schema change; older systems simply have no
// worldEngine field until a creation is placed.
//
// Merlin's Add to Solar System states, exact:
//   - no solar system yet  -> the button takes the user to the
//     step they need to complete (create system / pick star),
//     with the creation held as pending so it lands on a planet
//     as soon as a system exists;
//   - exactly one system   -> add to that system;
//   - more than one        -> plain circle orbs of their systems
//     to pick which one, then plain circle planet orbs when the
//     chosen system has more than one planet (Merlin, Dec 29:
//     if more than one owned, they pick one — never a silent
//     first-free default).
// Pure and node-safe; storage helpers guard localStorage.

export const PENDING_PLACEMENT_KEY = 'solar:pending-world-placement:v1';

/** The three Add to Solar System states for a systems list. */
export function addToSolarState(systems) {
  const list = Array.isArray(systems)
    ? systems
    : (systems && Array.isArray(systems.systems) ? systems.systems : []);
  if (list.length === 0) return { state: 'none', systems: [] };
  if (list.length === 1) return { state: 'one', systems: list, system: list[0] };
  return { state: 'many', systems: list };
}

/** Normalise a creation reference, or null when it has no id. */
export function normalizeCreation(creation) {
  if (!creation || typeof creation !== 'object') return null;
  const id = creation.id != null ? String(creation.id).trim() : '';
  if (!id) return null;
  return {
    creationId: id,
    kind: typeof creation.kind === 'string' && creation.kind
      ? creation.kind
      : (typeof creation.category === 'string' && creation.category
        ? creation.category : 'world'),
    name: typeof creation.name === 'string' && creation.name.trim()
      ? creation.name.trim().slice(0, 120)
      : 'My creation',
    seed: typeof creation.seed === 'string' && creation.seed ? creation.seed : null,
    source: typeof creation.source === 'string' && creation.source
      ? creation.source : 'world-engine',
  };
}

/** Where a creation is placed, or null. { systemId, planetId, placement } */
export function placementForCreation(systems, creationId) {
  const list = Array.isArray(systems) ? systems : [];
  const id = creationId != null ? String(creationId) : '';
  if (!id) return null;
  for (const system of list) {
    for (const planet of (system && system.planets) || []) {
      const placed = planet && planet.worldEngine;
      if (placed && placed.creationId === id) {
        return { systemId: system.id, planetId: planet.id, placement: placed };
      }
    }
  }
  return null;
}

/** Every placement in a systems list, for library display. */
export function allPlacements(systems) {
  const list = Array.isArray(systems) ? systems : [];
  const out = [];
  for (const system of list) {
    for (const planet of (system && system.planets) || []) {
      if (planet && planet.worldEngine) {
        out.push({
          systemId: system.id,
          planetId: planet.id,
          planetKind: planet.archetypeId || planet.kind || null,
          ...planet.worldEngine,
        });
      }
    }
  }
  return out;
}

/**
 * Place a creation on a planet. planetId picks the slot; without
 * one the first planet with no creation wins. A creation lives in
 * exactly one place: placing it again moves it. Returns
 * { systems, systemId, planetId } or { error } ('no-creation' |
 * 'unknown-system' | 'unknown-planet' | 'no-free-planet').
 * Input is never mutated.
 */
export function placeCreation(systems, { systemId, planetId, creation, nowMs = Date.now() } = {}) {
  const list = Array.isArray(systems) ? systems : [];
  const normalized = normalizeCreation(creation);
  if (!normalized) return { error: 'no-creation' };
  const host = list.find((s) => s && s.id === systemId);
  if (!host) return { error: 'unknown-system' };
  const planets = Array.isArray(host.planets) ? host.planets : [];
  let slot = null;
  if (planetId) {
    slot = planets.find((p) => p && p.id === planetId) || null;
    if (!slot) return { error: 'unknown-planet' };
  } else {
    slot = planets.find((p) => p && !p.worldEngine) || null;
    if (!slot) return { error: 'no-free-planet' };
  }
  const placement = { ...normalized, placedAtMs: nowMs };
  const next = list.map((system) => ({
    ...system,
    planets: (system.planets || []).map((planet) => {
      if (system.id === host.id && planet.id === slot.id) {
        return { ...planet, worldEngine: placement };
      }
      if (planet.worldEngine && planet.worldEngine.creationId === normalized.creationId) {
        const { worldEngine, ...rest } = planet;
        return rest;
      }
      return planet;
    }),
  }));
  return { systems: next, systemId: host.id, planetId: slot.id, placement };
}

/** Remove a creation from wherever it sits. Returns { systems, removed }. */
export function removePlacement(systems, creationId) {
  const list = Array.isArray(systems) ? systems : [];
  const id = creationId != null ? String(creationId) : '';
  let removed = false;
  const next = list.map((system) => ({
    ...system,
    planets: (system.planets || []).map((planet) => {
      if (planet.worldEngine && planet.worldEngine.creationId === id) {
        removed = true;
        const { worldEngine, ...rest } = planet;
        return rest;
      }
      return planet;
    }),
  }));
  return { systems: next, removed };
}

/**
 * The walk-in link for a placed creation: the World Engine 3D
 * engine, seeded with the creation's own seed when it has one so
 * entering the planet walks the generated world itself.
 */
export function placementWalkPath(placement) {
  if (!placement) return '/world-engine/engine';
  const params = new URLSearchParams();
  if (placement.seed) params.set('seed', placement.seed);
  if (placement.creationId) params.set('creation', placement.creationId);
  const qs = params.toString();
  return `/world-engine/engine${qs ? `?${qs}` : ''}`;
}

// ── Pending placement (no system yet) ────────────────────────────
// The creation waits here while the user completes the create-
// system step; the Solar Suite page applies it to the first
// system that exists, then clears it.

export function savePendingPlacement(creation) {
  const normalized = normalizeCreation(creation);
  if (!normalized) return false;
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(PENDING_PLACEMENT_KEY, JSON.stringify(normalized));
    return true;
  } catch {
    return false;
  }
}

export function loadPendingPlacement() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(PENDING_PLACEMENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return normalizeCreation({ id: parsed && (parsed.creationId || parsed.id), ...parsed });
  } catch {
    return null;
  }
}

export function clearPendingPlacement() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(PENDING_PLACEMENT_KEY);
    }
  } catch {
    // storage unavailable — nothing to clear
  }
}

/**
 * Apply a pending creation to the first system with a free
 * planet. Returns placeCreation's result, or { error: 'none' }
 * when there is no pending creation or no system yet.
 */
export function applyPendingPlacement(systems, pending, nowMs = Date.now()) {
  const list = Array.isArray(systems) ? systems : [];
  if (!pending || list.length === 0) return { error: 'none' };
  for (const system of list) {
    const result = placeCreation(list, {
      systemId: system.id,
      creation: { id: pending.creationId, ...pending },
      nowMs,
    });
    if (!result.error) return result;
  }
  return { error: 'no-free-planet' };
}

/**
 * Picker law (Merlin, Dec 29): a choice is only asked when there
 * is more than one owned option, and then it is required.
 * One system / one planet needs no pick; many must be picked.
 */
export function placementPickState(systems, systemId, planetId) {
  const list = Array.isArray(systems) ? systems : [];
  const system = list.find((x) => x && x.id === systemId)
    || (list.length === 1 ? list[0] : null);
  const planets = system && Array.isArray(system.planets) ? system.planets : [];
  const planet = planets.find((x) => x && x.id === planetId)
    || (planets.length === 1 ? planets[0] : null);
  return {
    needsSystemPick: list.length > 1 && !system,
    needsPlanetPick: !!system && planets.length > 1 && !planet,
    system, planet,
    canPlace: !!system && !!planet,
  };
}
