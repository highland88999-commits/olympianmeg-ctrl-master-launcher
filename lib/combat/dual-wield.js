// lib/combat/dual-wield.js — free-hand weapon law (Merlin
// Dec 22 2026, priority round): "Character should hold other
// weapon with free hand and learn how to wield it."
//
// The equipped weapon stays in the main (right) hand. The OTHER
// weapon from the backpack rides in the free (left) hand, drawn
// whenever combat is on, and the character wields BOTH: strikes
// alternate main -> off-hand -> main, the off-hand guards while
// the main strikes and vice versa. Two-handed classes (bow,
// spear, staff, axe, blunt) keep both hands on the one weapon —
// no off-hand weapon while one of those is equipped, because the
// free hand is already working. A one-handed off-hand class only
// (blade/saber/firearm/native/cane): a bow in the left hand is
// not wielding, it is luggage.
//
// YODA'S STAFF (Merlin, same order): "Yoda has a staff. He
// should wield it like Merlin or Gandalf when walking, but in
// combat, think Jet Li in the Forbidden Kingdom." So Yoda's
// free hand always holds his gimer staff: walking = cane work
// (plant, lean, step — the old-master walk), combat = full
// staff forms (around-the-body spin, figure-eight, overhead
// helicopter, low sweep, thrust, two-hand block). The staff
// outranks a backpack off-hand weapon for Yoda; his saber stays
// main-hand. Derived numbers flagged: form cycle order, spin
// rates, cane plant cadence.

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
 * The free-hand weapon: first backpack weapon that is not the
 * equipped one and can be wielded one-handed. Returns the entry
 * or null. Yoda's staff is handled by freeHandFor below.
 */
export function offhandEntryFor(weapons, equippedUid, mainClass) {
  if (isTwoHanded(mainClass)) return null;
  if (!Array.isArray(weapons)) return null;
  return weapons.find((w) => w && w.uid !== equippedUid
    && canOffhand((w.meta && w.meta.weaponClass) || w.weaponClass)) || null;
}

/**
 * What the free hand holds: { kind:'staff' } for Yoda,
 * { kind:'weapon', entry, weaponClass } for a dual wielder,
 * null when the free hand is genuinely free (two-handed main,
 * or no second weapon in the pack).
 */
export function freeHandFor({ characterId = '', characterName = '', weapons = [], equippedUid = null, mainClass = 'unarmed' } = {}) {
  if (isYoda(characterId, characterName)) {
    return { kind: 'staff', weaponClass: 'staff', label: 'Gimer staff' };
  }
  const entry = offhandEntryFor(weapons, equippedUid, mainClass);
  if (!entry) return null;
  return {
    kind: 'weapon',
    entry,
    weaponClass: (entry.meta && entry.meta.weaponClass) || entry.weaponClass,
    label: entry.name || 'Off-hand weapon',
  };
}

/** Which hand strikes on this step: alternate, main first. */
export function strikeHandFor(step = 0, hasOffhand = false) {
  if (!hasOffhand) return 'main';
  return Math.abs(Math.floor(step) || 0) % 2 === 0 ? 'main' : 'offhand';
}

/**
 * Dual-wield pose for the two weapon groups. ageS = seconds
 * since the strike; hand = which hand is striking. The striking
 * weapon swings down/up through the arc (grip law), the other
 * rises into guard. Returns rotation offsets per hand.
 */
export function dualWieldPose({ hand = 'main', ageS = 99, guarding = false } = {}) {
  const t = Math.max(0, Math.min(1, ageS / 0.34));
  const s = Math.sin(t * Math.PI);
  const strike = { rx: -0.18 - 1.55 * s, rz: 0.12 - 0.85 * s, y: 0.16 * s, z: -0.22 * s };
  const guard = { rx: -0.55, rz: 0.5, y: 0.1, z: -0.1 };
  const rest = { rx: -0.18, rz: 0.12, y: 0, z: 0 };
  if (guarding) {
    // Crossed guard: both weapons up, tips crossed in front.
    return {
      main: { rx: -0.7, rz: -0.55, y: 0.14, z: -0.16 },
      offhand: { rx: -0.7, rz: 0.55, y: 0.14, z: -0.16 },
      form: 'crossed-guard',
    };
  }
  if (hand === 'offhand') {
    return {
      main: guard,
      offhand: { ...strike, rz: -(strike.rz) },
      form: 'offhand-strike',
    };
  }
  return { main: strike, offhand: { ...guard, rz: -guard.rz }, form: 'main-strike' };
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
