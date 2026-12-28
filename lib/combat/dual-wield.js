// lib/combat/dual-wield.js — ONE-WEAPON LAW (Merlin correction,
// Dec 22 2026, superseding the same-day dual-wield round): only
// ONE weapon is held and used at a time, by its proper grip;
// every unused weapon stays in the backpack. No free-hand second
// weapon, no alternating hands, no crossed guard.
//
// YODA: staff OR saber, never both. With a saber (or any weapon)
// equipped, that weapon alone is held and the staff stays put;
// with nothing equipped, Yoda holds his gimer staff — walking =
// cane work like Merlin/Gandalf (plant, lean, step), combat =
// Jet Li Forbidden Kingdom staff forms. Equipping the saber is
// how the user chooses saber over staff.
//
// Export names keep their old shape so hosts compile unchanged;
// the law inside them is the correction. Derived numbers
// flagged: form cycle order, spin rates, cane cadence.

export const TWO_HANDED_CLASSES = Object.freeze(['bow', 'spear', 'staff', 'axe', 'blunt']);
export const OFFHAND_CLASSES = Object.freeze(['blade', 'saber', 'firearm', 'native', 'cane']);

export function isTwoHanded(weaponClass) {
  return TWO_HANDED_CLASSES.includes(weaponClass);
}
export function canOffhand(weaponClass) {
  return OFFHAND_CLASSES.includes(weaponClass);
}

export function isYoda(characterId, characterName = '') {
  return /yoda/i.test(`${characterId || ''} ${characterName || ''}`);
}

/**
 * One-weapon law: there is no free-hand weapon. Every weapon
 * that is not the equipped one stays in the backpack.
 */
export function offhandEntryFor() {
  return null;
}

/**
 * The one held weapon beyond the equipped slot: Yoda's staff,
 * only when nothing is equipped (staff OR saber, never both).
 * Everyone else: null — the equipped weapon is the one held.
 */
export function freeHandFor({ characterId = '', characterName = '', equippedUid = null, mainClass = 'unarmed' } = {}) {
  const nothingEquipped = !equippedUid
    && (mainClass === 'unarmed' || mainClass === 'builtin' || !mainClass);
  if (isYoda(characterId, characterName) && nothingEquipped) {
    return { kind: 'staff', weaponClass: 'staff', label: 'Gimer staff' };
  }
  return null;
}

/** One weapon, one striking hand: always the main hand. */
export function strikeHandFor() {
  return 'main';
}

/**
 * Single-weapon pose for the drawn weapon group. ageS = seconds
 * since the strike; the one held weapon swings down/up through
 * the arc by its grip (tips up at rest), guarding raises it
 * alone. The offhand slot is kept in the return shape for host
 * compatibility and always rests — nothing is held there.
 */
export function dualWieldPose({ ageS = 99, guarding = false, weaponClass = null, lookPitch = 0 } = {}) {
  // Projectile handling (Dec 28 conviction audit): a fired gun/
  // bow/staff used to take the MELEE arc below — barrel plunging
  // to rx -1.2 on every shot, the opposite of recoil-up. A
  // projectile weapon carries level, tracks the aim pitch, and
  // kicks UP a bit on fire then settles (weapon-fire law).
  if (['firearm', 'native', 'bow', 'staff', 'portal', 'spear'].includes(weaponClass)) {
    const pitch = Math.max(-0.85, Math.min(0.85, Number(lookPitch) || 0));
    const restP = { rx: 0.02 + pitch * 0.92, ry: -0.04, rz: -0.03, y: 0, z: 0 };
    if (guarding) {
      return { main: { ...restP, rx: restP.rx + 0.1, y: 0.08, z: -0.1 },
        offhand: { rx: -0.18, ry: -0.1, rz: -0.12, y: 0, z: 0 }, form: 'aim' };
    }
    const kick = ageS >= 0 && ageS < 0.3
      ? Math.sin(Math.min(1, ageS / 0.3) * Math.PI) : 0;
    return {
      main: { ...restP, rx: restP.rx + kick * 0.12, z: kick * 0.05 },
      offhand: { rx: -0.18, ry: -0.1, rz: -0.12, y: 0, z: 0 },
      form: 'recoil',
    };
  }
  // Arc, not a wag (Dec 28 saber-arc fix, same law): cock up
  // and out, strike through forward, follow across, recover.
  // Old sin envelope retraced one extreme (rx -1.73, tip below
  // the hand) out and back along the same path.
  const rest = { rx: -0.18, ry: -0.1, rz: -0.12, y: 0, z: 0 };
  if (guarding) {
    return {
      main: { rx: -0.55, ry: -0.1, rz: -0.2, y: 0.14, z: -0.16 },
      offhand: rest,
      form: 'guard',
    };
  }
  const t = Math.max(0, Math.min(1, ageS / 0.34));
  const keys = [
    rest,
    { rx: 0.35, ry: -0.55, rz: -0.65, y: 0.14, z: 0.02 }, // windup
    { rx: -1.2, ry: 0.15, rz: 0.3, y: 0.08, z: -0.2 }, // strike through
    { rx: -0.85, ry: 0.45, rz: 0.5, y: 0.0, z: -0.1 }, // follow
    rest,
  ];
  const times = [0, 0.22, 0.5, 0.72, 1];
  let i = 0;
  while (i < times.length - 2 && t > times[i + 1]) i += 1;
  const u0 = (t - times[i]) / (times[i + 1] - times[i]);
  const u = u0 * u0 * (3 - 2 * u0);
  const main = {};
  for (const k of ['rx', 'ry', 'rz', 'y', 'z']) {
    main[k] = keys[i][k] + (keys[i + 1][k] - keys[i][k]) * u;
  }
  return { main, offhand: rest, form: 'main-strike' };
}

// Yoda staff forms. Walking: cane (Merlin/Gandalf). Combat:
// Jet Li, Forbidden Kingdom — the staff never stops moving:
// around-body spin, figure-eight, overhead helicopter, low
// sweep, thrust, block. Cycle order derived.
export const STAFF_WALK_FORM = 'cane-plant-step';
export const STAFF_COMBAT_FORMS = Object.freeze([
  'around-body-spin', 'figure-eight', 'overhead-helicopter',
  'low-sweep', 'thrust', 'two-hand-block',
]);
export function staffCombatFormFor(step = 0) {
  return STAFF_COMBAT_FORMS[Math.abs(Math.floor(step) || 0) % STAFF_COMBAT_FORMS.length];
}

/**
 * Staff pose. mode 'walk' (cane: vertical, plants ahead each
 * step, leans into it, top hand high like Gandalf) or 'combat'
 * (continuous spin forms; step picks the form, tS is the clock
 * so spins are continuous, strikeAgeS punches thrust/sweep).
 * Returns { form, pos:{x,y,z}, rot:{x,y,z}, spin } for the
 * staff group in avatar-local space (heading -Z, left = -X).
 */
export function yodaStaffPose({ mode = 'walk', moving = false, tS = 0, step = 0, strikeAgeS = 99 } = {}) {
  if (mode !== 'combat') {
    // Cane walk: staff near-vertical in the left hand, tip
    // plants ahead of the step and lifts as the body passes;
    // idle = both-weight lean, tip grounded beside the foot.
    const cadence = moving ? Math.sin(tS * 5.2) : 0;
    return {
      form: STAFF_WALK_FORM,
      pos: { x: -0.44, y: 0.62 + (moving ? Math.abs(Math.cos(tS * 5.2)) * 0.05 : 0), z: -0.18 - cadence * 0.16 },
      rot: { x: 0.22 + cadence * 0.3, y: 0, z: 0.1 },
      spin: 0,
    };
  }
  const form = staffCombatFormFor(step);
  const t = Math.max(0, Math.min(1, strikeAgeS / 0.4));
  const punch = Math.sin(t * Math.PI);
  switch (form) {
    case 'figure-eight':
      return {
        form,
        pos: { x: -0.3 + Math.sin(tS * 9) * 0.22, y: 1.05 + Math.sin(tS * 18) * 0.14, z: -0.42 },
        rot: { x: Math.sin(tS * 9) * 1.2, y: tS * 9, z: Math.cos(tS * 9) * 1.2 },
        spin: 9,
      };
    case 'overhead-helicopter':
      return {
        form,
        pos: { x: -0.1, y: 1.72, z: -0.1 },
        rot: { x: Math.PI / 2, y: 0, z: tS * 14 },
        spin: 14,
      };
    case 'low-sweep':
      return {
        form,
        pos: { x: -0.25, y: 0.45, z: -0.3 },
        rot: { x: 1.25, y: -punch * 2.4, z: 0.4 },
        spin: 0,
      };
    case 'thrust':
      return {
        form,
        pos: { x: -0.32, y: 1.0, z: -0.35 - punch * 0.55 },
        rot: { x: Math.PI / 2 - 0.12, y: 0, z: 0.08 },
        spin: 0,
      };
    case 'two-hand-block':
      return {
        form,
        pos: { x: -0.05, y: 1.15, z: -0.48 },
        rot: { x: 0.15, y: 0, z: Math.PI / 2 - 0.25 },
        spin: 0,
      };
    case 'around-body-spin':
    default:
      return {
        form: 'around-body-spin',
        pos: {
          x: Math.sin(tS * 7.5) * 0.52,
          y: 1.02 + Math.sin(tS * 15) * 0.1,
          z: Math.cos(tS * 7.5) * 0.52,
        },
        rot: { x: 0.5, y: tS * 7.5, z: 1.15 },
        spin: 7.5,
      };
  }
}
