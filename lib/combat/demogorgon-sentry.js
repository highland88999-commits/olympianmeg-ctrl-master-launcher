// lib/combat/demogorgon-sentry.js — training Demogorgons stand
// sentry (Merlin Dec 21 2026): "The demogorgons should stand
// sentry unless engaged with... only the demogorgon engaged with
// engages with user. Upon death of the demogorgon, it resumes
// sentry mode." So: idle at its post, no chase, no attack, even
// with the user standing beside it, until the user damages THAT
// one. Engaging one never wakes the others. Death clears the
// engagement; the respawn stands sentry again.
export const DEMOGORGON_HEIGHT_M = 2.2; // Hawkins adult, not a tower
export const DEMOGORGON_STRIKE_DAMAGE = 12;
export const DEMOGORGON_STRIKE_RANGE_M = 2.2;
export const DEMOGORGON_STRIKE_COOLDOWN_MS = 1100;
export const DEMOGORGON_CHASE_SPEED = 3.4;
export const DEMOGORGON_LEASH_M = 26;

/** Engage exactly one (the one the user hit); all others sentry. */
export function engageOnly(list, id) {
  return (list || []).map((d) => ({ ...d, engaged: d.id === id && d.hp > 0 }));
}
/** Death/respawn: engagement cleared, sentry resumes. */
export function disengage(list, id) {
  return (list || []).map((d) => (d.id === id ? { ...d, engaged: false } : d));
}

/**
 * One frame of sentry/engaged movement.
 * state {x,z,attackAt} · home [x,y,z] post · player {x,z}
 * Returns {x,z,speed,heading,attack,attackAt}.
 */
export function demogorgonStep({ state, home, engaged, player, dt, now }) {
  const step = Math.max(0, Math.min(0.05, dt || 0));
  let { x, z, attackAt } = state;
  const homeDist = Math.hypot(x - home[0], z - home[2]);
  const dx = player.x - x, dz = player.z - z;
  const dist = Math.hypot(dx, dz);
  let speed = 0; let attack = false;
  if (!engaged) {
    // Sentry: return to post if displaced, then stand. Never
    // chases, never strikes — proximity alone is not engagement.
    if (homeDist > 0.05) {
      speed = 1.2;
      x += ((home[0] - x) / homeDist) * speed * step;
      z += ((home[2] - z) / homeDist) * speed * step;
    }
    return { x, z, speed, heading: 0, attack, attackAt };
  }
  // Engaged: only this one fights the user.
  if (dist < DEMOGORGON_STRIKE_RANGE_M) {
    if (now - attackAt > DEMOGORGON_STRIKE_COOLDOWN_MS) { attack = true; attackAt = now; }
  } else if (homeDist > DEMOGORGON_LEASH_M) {
    speed = 1.2; // leashed: walk back toward post, still engaged
    x += ((home[0] - x) / homeDist) * speed * step;
    z += ((home[2] - z) / homeDist) * speed * step;
  } else if (dist > 0.01) {
    speed = DEMOGORGON_CHASE_SPEED;
    x += (dx / dist) * speed * step;
    z += (dz / dist) * speed * step;
  }
  return { x, z, speed, heading: Math.atan2(dx, dz), attack, attackAt };
}
