// lib/ice-hunt/hunt.js — open-world ice hunting, pure rules
// (Merlin, Dec 26 2026): /ice-monster and /ice-dragon become
// open snowy worlds you hunt in with the home (Skyscraper)
// controls. Ice Monster: Duat-style battle pacing — waves of
// mini ice monsters plus the big Frost Behemoth. Ice Dragon:
// the Glacial Dragon hunted in the open (the Dec 25 PvP hunt
// system is preserved beside it, untouched).
//
// ALL NUMBERS DERIVED — Merlin to ratify. Fairness shape: minis
// die in ~2 solid hits, the boss is a real hunt, enemy hits are
// survivable in numbers, waves grow but cap so a phone holds.

export const HUNT_KINDS = Object.freeze({
  monster: Object.freeze({
    bossName: 'THE FROST BEHEMOTH',
    miniName: 'Mini Ice Monster',
    bossHp: 650,
    miniHp: 34,
    bossDamage: 16, // slam / breath tick
    miniDamage: 6,
    bossSpeed: 3.4, // m/s, slower than the hunter, relentless
    miniSpeed: 4.6,
    bossAggroM: 75,
    miniAggroM: 90,
    bossAttackRangeM: 7.5,
    miniAttackRangeM: 2.6,
    attackCooldownS: 1.6,
  }),
  dragon: Object.freeze({
    bossName: 'THE GLACIAL DRAGON',
    miniName: 'Ice Drake',
    bossHp: 850,
    miniHp: 42,
    bossDamage: 14, // frost breath tick
    miniDamage: 7,
    bossSpeed: 13, // flight
    miniSpeed: 8.5, // drake flight
    bossAggroM: 140,
    miniAggroM: 110,
    bossAttackRangeM: 26, // breath reach while strafing
    miniAttackRangeM: 12,
    attackCooldownS: 2.2,
  }),
});

/** Wave composition (Duat pacing: clear the wave, brief breath,
 *  next wave bigger). Wave 1 = 5 minis; +2 per wave, cap 15.
 *  The boss is always in the world; each boss kill raises its
 *  next incarnation by +15% HP (bossLevel). */
export function waveComposition(kind, wave) {
  const w = Math.max(1, Math.floor(Number(wave) || 1));
  return {
    wave: w,
    minis: Math.min(15, 3 + w * 2),
    bossLevel: w,
  };
}

export function bossHpFor(kind, bossLevel) {
  const base = HUNT_KINDS[kind].bossHp;
  const lvl = Math.max(1, Math.floor(Number(bossLevel) || 1));
  return Math.round(base * (1 + 0.15 * (lvl - 1)));
}

export function miniHpFor(kind, wave) {
  const base = HUNT_KINDS[kind].miniHp;
  const w = Math.max(1, Math.floor(Number(wave) || 1));
  return Math.round(base * (1 + 0.08 * (w - 1)));
}

const MELEE_CLASSES = new Set([
  'blade', 'saber', 'axe', 'blunt', 'cane', 'native', 'spear', 'fist', 'melee',
]);

export function isMeleeProfile(profile) {
  if (!profile) return true;
  if (profile.melee === true) return true;
  if (profile.melee === false) return false;
  return MELEE_CLASSES.has(String(profile.weaponClass || 'native').toLowerCase());
}

/** Target-lock damage law (house rule): a LOCKED melee strike
 *  lands full damage; a LOCKED ranged shot lands half (the lock
 *  aims for you, so it pays for it). Unlocked hits are normal. */
export function huntDamage(profile) {
  const base = Math.max(0, Number(profile && profile.damage) || 20);
  if (profile && profile.targetLock && !isMeleeProfile(profile)) return base * 0.5;
  return base;
}

/** Effective strike reach: melee is arm's length plus the
 *  creature's body; ranged uses the weapon profile range. */
export function strikeReachM(profile, targetRadiusM = 1) {
  const r = Math.max(0, Number(targetRadiusM) || 0);
  if (isMeleeProfile(profile)) return 3.2 + r;
  return Math.max(10, Number(profile && profile.rangeM) || 45) + r;
}

/** One enemy step toward the hunter: seek with separation from
 *  packmates, stop at attack range. Pure; the scene integrates. */
export function enemyStep(enemy, player, pack, dt, stats) {
  const dx = player.x - enemy.x;
  const dz = player.z - enemy.z;
  const dist = Math.hypot(dx, dz) || 0.001;
  const range = enemy.boss ? stats.bossAttackRangeM : stats.miniAttackRangeM;
  const speed = (enemy.boss ? stats.bossSpeed : stats.miniSpeed)
    * (enemy.enraged ? 1.25 : 1);
  let vx = 0;
  let vz = 0;
  if (dist > range) {
    vx = (dx / dist) * speed;
    vz = (dz / dist) * speed;
  }
  // Separation so the pack reads as a pack, not a stack.
  for (const other of pack || []) {
    if (other === enemy || other.hp <= 0) continue;
    const ox = enemy.x - other.x;
    const oz = enemy.z - other.z;
    const od = Math.hypot(ox, oz);
    const minD = (enemy.radiusM || 1) + (other.radiusM || 1) + 0.6;
    if (od > 0.001 && od < minD) {
      vx += (ox / od) * speed * 0.7;
      vz += (oz / od) * speed * 0.7;
    }
  }
  return {
    x: enemy.x + vx * dt,
    z: enemy.z + vz * dt,
    dist,
    inRange: dist <= range + 0.4,
    heading: Math.atan2(dx, dz),
    moving: Math.hypot(vx, vz) > 0.05,
  };
}

/** Boss enrage under a third of its health: faster, breathier. */
export function bossEnraged(hp, maxHp) {
  return maxHp > 0 && hp > 0 && hp / maxHp < 1 / 3;
}
