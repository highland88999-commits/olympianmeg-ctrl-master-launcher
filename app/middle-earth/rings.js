// MIDDLE-EARTH — THE RINGS OF POWER.
//
// Merlin, Nov 27: nineteen rings, each a unique ability. The Gondor
// ring is invisibility; the One Ring under Mordor's lava is ALL
// abilities. Merlin, Nov 28: "Invent their powers" — the seventeen
// catalogued rings now have theirs (this round). Every power is a
// REAL gameplay effect, wired into the hunt through the pure
// helpers below — never a label alone.
//
// THE DATA RULE: this module owns the ring catalogue, the ring
// state shape, and the pure effect math — nothing else. The zone
// steppers (orcs.js, dragons.js, boss.js, morgoth.js) read the
// two sense/timing numbers off the player object the zone builds;
// the page reads the rest off activeAbilities() at the exact
// choke point (a hit landing, a kill paying out, a strike
// leaving the hand). The One Ring's 'all' expands to
// IMPLEMENTED_ABILITIES — one place, so the One inherits every
// new power the moment it lands here.
//
// STATE (lives in the campaign record, campaign.js — localStorage,
// like the rest of Middle-earth progress; no new SQL):
//   rings: { owned: { [ringId]: true }, activeId: string | null,
//            enabled: bool }
// The ACTIVE ring is the One Ring when owned, else the ring most
// recently claimed (a found ring is worn the moment it is found),
// else the first owned ring with an implemented ability.
// Enable/disable never touches weapons or items — it flips one
// boolean, and the zone reads it live. A ring is worn one at a
// time; the One Ring is the only way to wear every power at once.
//
// ACQUISITION (still owed — this round invents and wires the
// powers, it does not place the chests): only the Gondor ring
// and the One Ring have chests in the world today, so only
// those two are claimable in play — and the One Ring carries
// all seventeen new powers with it. The other seventeen defs
// carry found: null until their chests are placed; claimRing
// already accepts any ring id, so a chest round only has to
// call it.
//
// A ring is a backpack item (kind 'ring', lib/backpack/backpack.js
// addRingItem — one of each ring per user, qty 1). The item input
// for a ring id lives here (ringItemInput), so the chest, the
// campaign mirror, and the tests all agree on the id, the name,
// and the meta.

export const RING_COUNT = 19;

/* The catalogue. Names and powers are Merlin's Nov 28 order —
 * invented here, each unique, each doing something observable
 * in the hunt. Balance numbers are PROVISIONAL (Merlin's call).
 *   Elven — preservation, healing, light, foresight, warding.
 *   Dwarven — stone, craft, fire, treasure-sense, endurance.
 *   Men — dominion, will, shadow, dread, ambition. */
export const RING_DEFS = {
  'gondor-ring': {
    id: 'gondor-ring', name: 'The Ring of Gondor',
    ability: 'invisibility', abilityLabel: 'Invisibility',
    abilityText: 'Unseen — orcs, dragons, Saruman and Morgoth cannot sight you.',
    found: 'The tunnels beneath the White City',
  },
  'one-ring': {
    id: 'one-ring', name: 'The One Ring',
    ability: 'all', abilityLabel: 'All abilities',
    abilityText: 'Every ring power at once.',
    found: 'The cave beneath the lava lake of Mount Doom',
  },
  'elven-ring-1': {
    id: 'elven-ring-1', name: 'The Ring of Dawnlight',
    ability: 'dawnlight', abilityLabel: 'Dawnlight',
    abilityText: 'Sense the nearest live dragon — distance and direction, through wall and dark.',
    found: null,
  },
  'elven-ring-2': {
    id: 'elven-ring-2', name: 'The Ring of Mending',
    ability: 'mending', abilityLabel: 'Mending',
    abilityText: 'Heal 2 health every second while worn.',
    found: null,
  },
  'elven-ring-3': {
    id: 'elven-ring-3', name: 'The Ring of Foresight',
    ability: 'foresight', abilityLabel: 'Foresight',
    abilityText: 'Enemy wind-ups, telegraphs and attack intervals stretch a third longer.',
    found: null,
  },
  'dwarven-ring-1': {
    id: 'dwarven-ring-1', name: 'The Ring of the Deep Forge',
    ability: 'forgefire', abilityLabel: 'Forgefire',
    abilityText: 'Dragon fire breath deals half damage.',
    found: null,
  },
  'dwarven-ring-2': {
    id: 'dwarven-ring-2', name: 'The Ring of Stoneheart',
    ability: 'stoneheart', abilityLabel: 'Stoneheart',
    abilityText: '+50 maximum health while worn.',
    found: null,
  },
  'dwarven-ring-3': {
    id: 'dwarven-ring-3', name: 'The Ring of the Hoard',
    ability: 'hoard', abilityLabel: 'Hoard',
    abilityText: 'Loot from kills is doubled — weapons stay one of a kind.',
    found: null,
  },
  'dwarven-ring-4': {
    id: 'dwarven-ring-4', name: 'The Ring of True Ore',
    ability: 'oresight', abilityLabel: 'Oresight',
    abilityText: 'Sense the nearest unopened ring chest — distance and direction.',
    found: null,
  },
  'dwarven-ring-5': {
    id: 'dwarven-ring-5', name: 'The Ring of the Anvil',
    ability: 'anvil', abilityLabel: 'Anvil',
    abilityText: 'Your dino companions strike half again as hard.',
    found: null,
  },
  'dwarven-ring-6': {
    id: 'dwarven-ring-6', name: 'The Ring of Emberstep',
    ability: 'emberstep', abilityLabel: 'Emberstep',
    abilityText: 'Walk a quarter faster on foot.',
    found: null,
  },
  'dwarven-ring-7': {
    id: 'dwarven-ring-7', name: 'The Ring of the Mountain',
    ability: 'stoneward', abilityLabel: 'Stoneward',
    abilityText: 'Once every 20 seconds, a blow is turned aside entirely.',
    found: null,
  },
  'mortal-ring-1': {
    id: 'mortal-ring-1', name: 'The Ring of Command',
    ability: 'command', abilityLabel: 'Command',
    abilityText: 'No hunting party is ever dispatched against you.',
    found: null,
  },
  'mortal-ring-2': {
    id: 'mortal-ring-2', name: 'The Ring of Dread',
    ability: 'dread', abilityLabel: 'Dread',
    abilityText: 'Every enemy blow deals a quarter less damage.',
    found: null,
  },
  'mortal-ring-3': {
    id: 'mortal-ring-3', name: 'The Ring of Shadows',
    ability: 'shadowstep', abilityLabel: 'Shadowstep',
    abilityText: 'Orcs, dragons and bosses sense you at half range.',
    found: null,
  },
  'mortal-ring-4': {
    id: 'mortal-ring-4', name: 'The Ring of Ambition',
    ability: 'ambition', abilityLabel: 'Ambition',
    abilityText: 'Your dino companions earn double experience.',
    found: null,
  },
  'mortal-ring-5': {
    id: 'mortal-ring-5', name: 'The Ring of the Tyrant',
    ability: 'tyranny', abilityLabel: 'Tyranny',
    abilityText: 'Your strikes deal half again as much damage.',
    found: null,
  },
  'mortal-ring-6': {
    id: 'mortal-ring-6', name: 'The Ring of the Wraith',
    ability: 'wraith', abilityLabel: 'Wraith',
    abilityText: 'Every kill restores 10 health.',
    found: null,
  },
  'mortal-ring-7': {
    id: 'mortal-ring-7', name: 'The Ring of the Long Night',
    ability: 'secondwind', abilityLabel: 'Second Wind',
    abilityText: 'Once per visit, a killing blow leaves you at 1 health instead.',
    found: null,
  },
};

export const RING_IDS = Object.keys(RING_DEFS);

/** The catalogue entry for a ring id, or null. */
export function ringDef(id) {
  return (id && RING_DEFS[id]) || null;
}

/** Abilities this round actually implements: invisibility plus
 *  the seventeen invented powers. The One Ring's 'all' expands
 *  to this list — one place to grow it. */
export const IMPLEMENTED_ABILITIES = [
  'invisibility',
  'dawnlight', 'mending', 'foresight',
  'forgefire', 'stoneheart', 'hoard', 'oresight', 'anvil', 'emberstep', 'stoneward',
  'command', 'dread', 'shadowstep', 'ambition', 'tyranny', 'wraith', 'secondwind',
];

/** The abilities a ring id grants (array, possibly empty). */
export function abilitiesOfRing(id) {
  const def = ringDef(id);
  if (!def || !def.ability) return [];
  if (def.ability === 'all') return [...IMPLEMENTED_ABILITIES];
  return [def.ability];
}

/** Whether a ring id's ability is owed (catalogued, unnamed).
 *  None are owed any more — every ring has its power. Kept so
 *  callers that used to ask still get an honest answer. */
export function ringAbilityOwed(id) {
  const def = ringDef(id);
  return !!def && def.ability == null;
}

/* ---------------- the effect math (pure) ----------------
 * Every power resolves to numbers here, in one place, so the
 * zone steppers, the page, and the tests all agree on what a
 * worn ring does. All numbers are PROVISIONAL (Merlin's call). */

export const RING_EFFECT_NUMBERS = {
  mendingHealPerSec: 2,
  foresightStretch: 1.33,
  forgefireMult: 0.5,
  stoneheartMaxHp: 50,
  hoardLootMult: 2,
  anvilCompanionDmgMult: 1.5,
  emberstepSpeedMult: 1.25,
  stonewardSeconds: 20,
  dreadDmgTakenMult: 0.75,
  shadowstepSightMult: 0.5,
  ambitionXpMult: 2,
  tyrannyDmgDealtMult: 1.5,
  wraithHealOnKill: 10,
};

/** The combined effects of a set of live abilities. */
export function ringEffects(abilities) {
  const has = (a) => Array.isArray(abilities) && abilities.includes(a);
  const N = RING_EFFECT_NUMBERS;
  return {
    invisibility: has('invisibility'),
    dragonSense: has('dawnlight'),
    chestSense: has('oresight'),
    regenPerSec: has('mending') ? N.mendingHealPerSec : 0,
    foresight: has('foresight') ? N.foresightStretch : 1,
    fireDmgMult: has('forgefire') ? N.forgefireMult : 1,
    maxHpBonus: has('stoneheart') ? N.stoneheartMaxHp : 0,
    lootMult: has('hoard') ? N.hoardLootMult : 1,
    companionDmgMult: has('anvil') ? N.anvilCompanionDmgMult : 1,
    moveSpeedMult: has('emberstep') ? N.emberstepSpeedMult : 1,
    wardSeconds: has('stoneward') ? N.stonewardSeconds : 0,
    command: has('command'),
    dmgTakenMult: has('dread') ? N.dreadDmgTakenMult : 1,
    sightMult: has('shadowstep') ? N.shadowstepSightMult : 1,
    xpMult: has('ambition') ? N.ambitionXpMult : 1,
    dmgDealtMult: has('tyranny') ? N.tyrannyDmgDealtMult : 1,
    healOnKill: has('wraith') ? N.wraithHealOnKill : 0,
    secondWind: has('secondwind'),
  };
}

/** The combined effects of a rings state's live abilities. */
export function ringEffectsOfState(state) {
  return ringEffects(activeAbilities(state));
}

/** Is the stoneward ready — a blow may be turned aside?
 *  lastMs null means never spent: ready. */
export function wardReady(lastMs, nowMs, seconds) {
  if (lastMs == null) return true;
  const s = seconds != null ? seconds : RING_EFFECT_NUMBERS.stonewardSeconds;
  return nowMs - lastMs >= s * 1000;
}

/**
 * Resolve one incoming blow against the live abilities. Pure —
 * the page owns the hunter, this only does the arithmetic.
 *   { hp, maxHp, dmg, attack, abilities, wardLastMs,
 *     secondWindUsed, nowMs }
 * attack is the dragon wind-up kind ('breath' | 'bite') when
 * known — forgefire only answers fire breath; boss and
 * Morgoth blows carry no kind and are never fire.
 * Returns { hp, died, blocked, secondWind, wardLastMs, dmg } —
 * dmg is the damage that actually landed (0 when blocked).
 * A blocked blow spends the ward; a killing blow spent on the
 * second wind leaves the hunter at 1 HP, alive.
 */
export function resolveIncomingHit(input) {
  const fx = ringEffects(input && input.abilities);
  const nowMs = input && Number.isFinite(input.nowMs) ? input.nowMs : Date.now();
  const hp = input && Number.isFinite(input.hp) ? input.hp : 0;
  const raw = input && Number.isFinite(input.dmg) ? input.dmg : 0;
  let wardLastMs = input ? input.wardLastMs : null;
  if (fx.wardSeconds > 0 && wardReady(wardLastMs, nowMs, fx.wardSeconds)) {
    return { hp, died: false, blocked: true, secondWind: false, wardLastMs: nowMs, dmg: 0 };
  }
  let d = raw * fx.dmgTakenMult;
  if (input && input.attack === 'breath') d *= fx.fireDmgMult;
  d = Math.max(0, Math.round(d));
  const nextHp = hp - d;
  if (nextHp > 0) {
    return { hp: nextHp, died: false, blocked: false, secondWind: false, wardLastMs, dmg: d };
  }
  if (fx.secondWind && !(input && input.secondWindUsed)) {
    return { hp: 1, died: false, blocked: false, secondWind: true, wardLastMs, dmg: d };
  }
  return { hp: 0, died: true, blocked: false, secondWind: false, wardLastMs, dmg: d };
}

/**
 * Scale a loot array by the hoard multiplier. Materials double
 * in quantity; weapons stay one of a kind (a second orc-cleaver
 * is a second instance, never a stack). Returns the input
 * unchanged when the multiplier is 1.
 */
export function scaleLoot(loot, mult) {
  if (!Array.isArray(loot) || !loot.length) return loot;
  if (!mult || mult === 1) return loot;
  return loot.map((entry) => {
    if (!entry || entry.weapon || !entry.id) return entry;
    return { ...entry, qty: Math.max(1, (entry.qty | 0) * mult) };
  });
}

/* The eight winds, the ranger tracking sense's own convention
 * (page.jsx): north is -z, east is +x. */
export const SENSE_WINDS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

/**
 * The nearest point to (px, pz): { distM, dir } — whole metres
 * and one of the eight winds — or null when there is nothing to
 * sense. The dawnlight and oresight chips share this reading.
 */
export function senseReading(points, px, pz) {
  let best = null, bestD = Infinity;
  for (const p of Array.isArray(points) ? points : []) {
    if (!p) continue;
    const d = Math.hypot(p.x - px, p.z - pz);
    if (d < bestD) { best = p; bestD = d; }
  }
  if (!best) return null;
  const dx = best.x - px, dz = best.z - pz;
  const idx = Math.round(((Math.atan2(dx, -dz) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8;
  return { distM: Math.round(bestD), dir: SENSE_WINDS[idx] };
}

/* ---------------- state (campaign.rings) ---------------- */

export function createRingState() {
  return { owned: {}, activeId: null, enabled: false };
}

/** The active ring for an owned set, when no claim order is
 *  known: the One Ring wins, else the Gondor ring, else the
 *  first owned ring with an implemented ability. */
export function deriveActiveRing(owned) {
  if (owned && owned['one-ring']) return 'one-ring';
  if (owned && owned['gondor-ring']) return 'gondor-ring';
  if (owned) {
    for (const id of RING_IDS) {
      if (owned[id] && ringDef(id) && ringDef(id).ability) return id;
    }
  }
  return null;
}

/** Sanitise a stored rings blob into the shape above. A stored
 *  active ring that is still owned and still grants something
 *  stays worn; anything else falls back to deriveActiveRing. */
export function sanitizeRingState(raw) {
  const out = createRingState();
  if (!raw || typeof raw !== 'object') return out;
  if (raw.owned && typeof raw.owned === 'object') {
    for (const id of Object.keys(raw.owned)) {
      if (raw.owned[id] && ringDef(id)) out.owned[id] = true;
    }
  }
  const stored = raw.activeId;
  out.activeId = (stored && out.owned[stored] && ringDef(stored) && ringDef(stored).ability)
    ? stored
    : deriveActiveRing(out.owned);
  out.enabled = raw.enabled === true && !!out.activeId;
  return out;
}

/** Record owning a ring. Returns a NEW rings state. A newly
 *  claimed ring with an implemented ability is worn at once —
 *  a found ring is worn the moment it is found — unless the
 *  One Ring is owned, which always wins. */
export function claimRingState(state, ringId) {
  const base = sanitizeRingState(state);
  if (!ringDef(ringId)) return base;
  const owned = { ...base.owned, [ringId]: true };
  const def = ringDef(ringId);
  const activeId = owned['one-ring']
    ? 'one-ring'
    : (def && def.ability ? ringId : base.activeId);
  return { owned, activeId, enabled: base.enabled };
}

/** Wear an owned ring (the wear switch the backpack row offers).
 *  Returns a NEW rings state, unchanged when the ring is not
 *  owned or grants nothing. The One Ring cannot be unseated by
 *  wearing another ring — it is worn while it is owned. */
export function selectRingState(state, ringId) {
  const base = sanitizeRingState(state);
  const def = ringDef(ringId);
  if (!def || !def.ability || !base.owned[ringId]) return base;
  if (base.owned['one-ring']) return { ...base, activeId: 'one-ring' };
  return { ...base, activeId: ringId };
}

/** Flip the active ring's enabled flag. Returns a NEW rings state
 *  (unchanged when there is no active ring). */
export function setRingEnabledState(state, enabled) {
  const base = sanitizeRingState(state);
  if (!base.activeId) return { ...base, enabled: false };
  return { ...base, enabled: !!enabled };
}

/** The abilities currently live for a rings state: the active
 *  ring's abilities, only while enabled. */
export function activeAbilities(state) {
  const base = sanitizeRingState(state);
  if (!base.enabled || !base.activeId) return [];
  return abilitiesOfRing(base.activeId);
}

/** Is invisibility live right now? The one question the zone,
 *  the senses, and the HUD all ask. */
export function invisibilityActive(state) {
  return activeAbilities(state).includes('invisibility');
}

/* ---------------- backpack item ---------------- */

/** The backpack addItem input for a ring id (kind 'ring'). */
export function ringItemInput(ringId) {
  const def = ringDef(ringId);
  if (!def) return null;
  return {
    id: def.id,
    kind: 'ring',
    name: def.name,
    qty: 1,
    meta: {
      ability: def.ability,
      abilityLabel: def.abilityLabel,
      abilityText: def.abilityText,
      source: 'middle-earth-ring',
      found: def.found,
    },
  };
}
