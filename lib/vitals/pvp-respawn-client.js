// lib/vitals/pvp-respawn-client.js — the browser executor for
// the PvP respawn law (lib/vitals/pvp-respawn.js): a player
// killed by another player reappears 400 m from the kill spot
// in the SAME realm, no reload, no navigation.
//
// The move rides the realm's registered world adapter
// (lib/world/player-state-client.js — the same getPose/setPose
// seat the BASE orb and pose restore use), so every realm that
// registers an adapter gets the respawn in place. The realm
// may optionally expose groundYAt(x,z) / isSafeGround(x,z) on
// its adapter for safe-ground picking; without them the ring
// point stands at kill-spot height and the realm's own ground
// handling takes it from there.
//
// Never-trap: if the host clamps the landing short of 400 m
// (read back via getPose), another ring angle is tried; if
// setPose itself fails, the realm's base pose is the escape;
// if the realm has no adapter at all, the pending respawn is
// broadcast ('olympus:pvp-respawn') and parked in localStorage
// for the host to apply — the victim is never left dead or
// stuck at the kill spot by this code, and no barrier/clamp
// is added anywhere.
import {
  PVP_RESPAWN_DISTANCE_M, pvpRespawnPoint, sanitizePoint,
} from './pvp-respawn.js';
import {
  getWorldAdapterForRoute, getWorldAdapters, returnToBase,
  saveWorldPose,
} from '../world/player-state-client.js';

export const PVP_RESPAWN_EVENT = 'olympus:pvp-respawn';
export const PVP_RESPAWN_PENDING_KEY = 'olympus:pvp-respawn-pending:v1';
/** Derived: landing read-back must clear this to count as 400 m. */
export const PVP_RESPAWN_MIN_LANDING_M = 380;
const MAX_LANDING_ATTEMPTS = 3;

function currentPathname() {
  try {
    return typeof window !== 'undefined' ? window.location.pathname : null;
  } catch { return null; }
}

function resolveAdapter(pathname) {
  const route = pathname || currentPathname();
  if (route) {
    const byRoute = getWorldAdapterForRoute(route);
    if (byRoute) return byRoute;
  }
  // Same fallback the BASE orb overlay uses: most recently
  // registered adapter owns the realm page.
  const all = getWorldAdapters();
  return all.length ? all[all.length - 1] : null;
}

function safePose(adapter) {
  try {
    const pose = adapter && typeof adapter.getPose === 'function'
      ? adapter.getPose() : null;
    const point = sanitizePoint(pose);
    if (!point) return null;
    return {
      ...point,
      yaw: Number.isFinite(pose.yaw) ? pose.yaw : 0,
      pitch: Number.isFinite(pose.pitch) ? pose.pitch : 0,
    };
  } catch { return null; }
}

function broadcast(detail) {
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(PVP_RESPAWN_EVENT, { detail }));
    }
  } catch { /* listeners are best-effort */ }
}

/**
 * Execute a player-kill respawn. `death` is classifyDeath()'s
 * verdict (deathKind must be 'player'). Options exist for
 * tests/hosts: { adapter, pathname, rand }.
 * Returns { moved, via, from, to, distanceM, safeGround,
 * killerId, killerLabel, realm } — via: 'adapter' |
 * 'base-escape' | 'pending' (no adapter: host must apply).
 */
export function executePvpRespawn(death, options = {}) {
  const realm = (death && death.realm) || options.pathname
    || currentPathname();
  const adapter = options.adapter || resolveAdapter(options.pathname);
  const pose = adapter ? safePose(adapter) : null;
  const killSpot = sanitizePoint(death && death.killSpot)
    || (pose ? { x: pose.x, y: pose.y, z: pose.z } : null);
  const base = {
    moved: false, via: 'pending', from: killSpot, to: null,
    distanceM: 0, safeGround: false,
    killerId: (death && death.killerId) || null,
    killerLabel: (death && death.killerLabel) || null,
    realm,
  };
  if (!killSpot) { broadcast({ ...base, reason: 'no-kill-spot' }); return base; }

  const groundYAt = adapter && typeof adapter.groundYAt === 'function'
    ? (x, z) => adapter.groundYAt(x, z) : null;
  const isSafeGround = adapter && typeof adapter.isSafeGround === 'function'
    ? (x, z) => adapter.isSafeGround(x, z) : null;

  if (!adapter || typeof adapter.setPose !== 'function') {
    // No adapter in this realm: compute the point, park it and
    // broadcast — a host listener applies it; nothing reloads.
    const point = pvpRespawnPoint({
      killSpot, killerPos: death && death.killerPos, rand: options.rand,
    });
    const pending = {
      ...base, to: point, distanceM: point ? point.distanceM : 0,
      safeGround: !!(point && point.safeGround), at: Date.now(),
    };
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(PVP_RESPAWN_PENDING_KEY, JSON.stringify(pending));
      }
    } catch { /* parked copy is best-effort */ }
    broadcast(pending);
    return pending;
  }

  let lastPoint = null;
  for (let attempt = 0; attempt < MAX_LANDING_ATTEMPTS; attempt += 1) {
    // Later attempts rotate the preferred direction so a host
    // clamp on one bearing cannot pin the victim near the killer.
    const killerPos = attempt === 0 ? (death && death.killerPos) : null;
    const point = pvpRespawnPoint({
      killSpot, killerPos, groundYAt, isSafeGround,
      rand: options.rand,
    });
    if (!point) break;
    lastPoint = point;
    const target = {
      x: point.x, y: point.y, z: point.z,
      yaw: pose ? pose.yaw : 0, pitch: pose ? pose.pitch : 0,
    };
    try {
      adapter.setPose({ ...target }, { source: 'pvp-respawn', death });
    } catch {
      break; // fall through to the base escape below
    }
    const landed = safePose(adapter);
    const landedDist = landed
      ? Math.hypot(landed.x - killSpot.x, landed.z - killSpot.z)
      : point.distanceM;
    if (landedDist >= PVP_RESPAWN_MIN_LANDING_M
      || attempt === MAX_LANDING_ATTEMPTS - 1) {
      // Persist the landing as the realm pose so a later reload
      // or account restore never puts the victim back at the
      // kill spot. Adapter key may be absent in tests.
      if (adapter.key) {
        try { saveWorldPose(adapter.key, target, { force: true }); } catch { /* pose save best-effort */ }
      }
      const done = {
        ...base, moved: true, via: 'adapter', to: target,
        distanceM: landedDist, safeGround: point.safeGround,
        clamped: landedDist < PVP_RESPAWN_DISTANCE_M - 1,
      };
      broadcast(done);
      return done;
    }
    // Host clamped us short — try another bearing.
  }

  // Never-trap escape: the realm's own base pose.
  if (adapter.key) {
    try {
      const target = returnToBase(adapter.key);
      if (target) {
        const done = {
          ...base, moved: true, via: 'base-escape', to: target,
          distanceM: Math.hypot(target.x - killSpot.x, target.z - killSpot.z),
          safeGround: true,
        };
        broadcast(done);
        return done;
      }
    } catch { /* escape is best-effort */ }
  }
  const pending = {
    ...base, to: lastPoint,
    distanceM: lastPoint ? lastPoint.distanceM : 0,
    safeGround: !!(lastPoint && lastPoint.safeGround), at: Date.now(),
  };
  broadcast(pending);
  return pending;
}
