// lib/solar/sync.js
// SOLAR SUITE ROUND 3 — server storage + linking, pure half.
//
// Systems live on the server (Supabase `solar_systems`, plan §9);
// the device keeps a copy as a cache. This module is the pure,
// testable core shared by the API route and the client sync:
// definition sanitising, row <-> system mapping, device/server
// merge (newest updatedAtMs wins, nothing is ever dropped by a
// merge), boundary-registry entries for the warp search, and the
// fast-travel journey plan at the long-range speed law (330
// units/s outside every boundary, 110 inside — plan §10).
// No imports beyond the solar libs, no fetch, no storage access.

import {
  sanitizeSystems, systemBoundaryRadius, encodeCoordinates,
  EDGE_PARK_CLEARANCE,
} from './systems.js';
import { LONG_RANGE_OUTSIDE_SPEED, SOLAR_SAIL_SPEED } from '../ships/speed.js';

/** Largest definition the server accepts, bytes of JSON (derived). */
export const MAX_DEFINITION_BYTES = 262144;
/** Most systems one save/migrate request may carry (derived). */
export const MAX_SYSTEMS_PER_SAVE = 100;
/** Most boundary entries one registry read returns (derived). */
export const MAX_BOUNDARY_ENTRIES = 500;
/** Longest the travel transition plays on screen, ms (derived). */
export const MAX_TRAVEL_MS = 6000;
/** Shortest the travel transition plays on screen, ms (derived). */
export const MIN_TRAVEL_MS = 1200;

/**
 * One system definition, cleaned the same way the device store
 * cleans it, or null when it is not a system at all. Coordinates
 * are rounded integers (the share-link form); updatedAtMs is
 * stamped by the caller when missing.
 */
export function sanitizeSystemDefinition(raw, nowMs = Date.now()) {
  const clean = sanitizeSystems({ v: 1, systems: [raw] }).systems[0];
  if (!clean) return null;
  const coordinates = {
    x: Math.round(Number(clean.coordinates.x) || 0),
    y: Math.round(Number(clean.coordinates.y) || 0),
    z: Math.round(Number(clean.coordinates.z) || 0),
  };
  const updatedAtMs = Number.isFinite(Number(clean.updatedAtMs))
    ? Number(clean.updatedAtMs)
    : (Number.isFinite(Number(clean.createdAtMs)) ? Number(clean.createdAtMs) : nowMs);
  return { ...clean, coordinates, updatedAtMs };
}

/** True when a definition fits the server size cap. */
export function definitionFits(definition) {
  try {
    return JSON.stringify(definition).length <= MAX_DEFINITION_BYTES;
  } catch {
    return false;
  }
}

/** A system definition as a solar_systems row (owner set by route). */
export function systemToRow(system, ownerId, nowMs = Date.now()) {
  const definition = sanitizeSystemDefinition(system, nowMs);
  if (!definition || !ownerId) return null;
  return {
    id: definition.id,
    owner_id: ownerId,
    coord_x: definition.coordinates.x,
    coord_y: definition.coordinates.y,
    coord_z: definition.coordinates.z,
    boundary_radius: systemBoundaryRadius(definition),
    definition: { ...definition, ownerId },
    updated_at: new Date(definition.updatedAtMs).toISOString(),
  };
}

/** A solar_systems row back to a system definition, or null. */
export function rowToSystem(row) {
  if (!row || typeof row !== 'object' || !row.definition) return null;
  const definition = sanitizeSystemDefinition(row.definition);
  if (!definition) return null;
  return {
    ...definition,
    id: typeof row.id === 'string' ? row.id : definition.id,
    ownerId: row.owner_id || definition.ownerId || null,
    coordinates: {
      x: Math.round(Number(row.coord_x) || 0),
      y: Math.round(Number(row.coord_y) || 0),
      z: Math.round(Number(row.coord_z) || 0),
    },
  };
}

/**
 * Merge device-cached systems with server systems. Union by id;
 * for the same id the newest updatedAtMs wins. A merge NEVER
 * drops a system that exists on only one side — that is what
 * makes first-load migration and offline births lossless.
 */
export function mergeSystems(deviceSystems, serverSystems) {
  const byId = new Map();
  const consider = (raw) => {
    const system = sanitizeSystemDefinition(raw);
    if (!system) return;
    const existing = byId.get(system.id);
    if (!existing || system.updatedAtMs >= existing.updatedAtMs) {
      byId.set(system.id, system);
    }
  };
  for (const s of Array.isArray(deviceSystems) ? deviceSystems : []) consider(s);
  for (const s of Array.isArray(serverSystems) ? serverSystems : []) consider(s);
  return [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * Which of the merged systems still need pushing up: device
 * systems the server does not have, or has an older copy of.
 * Only the owner's own systems are pushable.
 */
export function systemsNeedingPush(deviceSystems, serverSystems, ownerId) {
  if (!ownerId) return [];
  const serverById = new Map();
  for (const raw of Array.isArray(serverSystems) ? serverSystems : []) {
    const s = sanitizeSystemDefinition(raw);
    if (s) serverById.set(s.id, s);
  }
  const push = [];
  for (const raw of Array.isArray(deviceSystems) ? deviceSystems : []) {
    const s = sanitizeSystemDefinition(raw);
    if (!s) continue;
    if (s.ownerId && s.ownerId !== ownerId) continue;
    const server = serverById.get(s.id);
    if (!server || s.updatedAtMs > server.updatedAtMs) push.push(s);
  }
  return push.slice(0, MAX_SYSTEMS_PER_SAVE);
}

/**
 * One boundary-registry entry: everything the warp search and
 * the speed law need about a system the device may not hold.
 * Shaped like a minimal system so findFreeSpace /
 * isInsideSystemBoundary read it unchanged.
 */
export function boundaryEntry(rowOrSystem) {
  if (!rowOrSystem || typeof rowOrSystem !== 'object') return null;
  const coords = rowOrSystem.coordinates
    || (Number.isFinite(Number(rowOrSystem.coord_x))
      ? { x: Number(rowOrSystem.coord_x), y: Number(rowOrSystem.coord_y) || 0, z: Number(rowOrSystem.coord_z) || 0 }
      : null);
  if (!coords || typeof rowOrSystem.id !== 'string') return null;
  const radius = Number(rowOrSystem.boundary_radius)
    || systemBoundaryRadius(rowOrSystem);
  return {
    id: rowOrSystem.id,
    coordinates: {
      x: Math.round(coords.x || 0),
      y: Math.round(coords.y || 0),
      z: Math.round(coords.z || 0),
    },
    // findFreeSpace measures systemBoundaryRadius(system), which
    // reads planets; a registry entry carries its radius directly
    // via a synthetic outermost planet at radius - clearance.
    planets: [{
      distance: Math.max(0, radius - EDGE_PARK_CLEARANCE),
      radius: 0,
    }],
    boundaryRadius: radius,
  };
}

/**
 * The fast-travel journey: from the hub to the system's edge,
 * flown at the speed law. The real distance/speed gives the
 * honest journey time; the on-screen transition is that time
 * clamped so a far system does not hold the user hostage
 * (derived clamp, flagged). Arrival parks at the edge, never
 * at the owner's port.
 */
export function travelPlan(system) {
  if (!system || !system.coordinates) return null;
  const coords = system.coordinates;
  const distance = Math.sqrt(
    coords.x * coords.x + coords.y * coords.y + coords.z * coords.z,
  );
  const boundaryRadius = systemBoundaryRadius(system);
  const parkDistance = boundaryRadius;
  const outsideDistance = Math.max(0, distance - boundaryRadius);
  const insideDistance = Math.min(distance, boundaryRadius);
  const outsideSpeed = LONG_RANGE_OUTSIDE_SPEED;
  const insideSpeed = SOLAR_SAIL_SPEED;
  const journeySeconds = (outsideDistance / outsideSpeed)
    + (insideDistance / insideSpeed);
  const transitionMs = Math.round(Math.min(
    MAX_TRAVEL_MS,
    Math.max(MIN_TRAVEL_MS, journeySeconds * 1000),
  ));
  const len = distance || 1;
  return {
    systemId: system.id,
    coordinates: { ...coords },
    coordinateLabel: encodeCoordinates(coords),
    distance: Math.round(distance),
    boundaryRadius: Math.round(boundaryRadius),
    parkDistance: Math.round(parkDistance),
    parkedAt: 'edge',
    parkPosition: {
      x: Math.round(coords.x + (coords.x / len) * parkDistance),
      y: Math.round(coords.y + (coords.y / len) * parkDistance),
      z: Math.round(coords.z + (coords.z / len) * parkDistance),
    },
    outsideSpeed,
    insideSpeed,
    journeySeconds: Math.round(journeySeconds * 10) / 10,
    transitionMs,
  };
}

/** True when a Supabase error means the table is not there yet. */
export function isTableMissingError(error) {
  if (!error) return false;
  const text = `${error.code || ''} ${error.message || ''}`.toLowerCase();
  return text.includes('42p01')
    || text.includes('pgrst205')
    || text.includes('does not exist')
    || text.includes('could not find the table')
    || text.includes('schema cache');
}
