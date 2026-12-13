// lib/solar/wraps.js
// PLANET WRAPS + THE TEXTURE PICKER'S DATA (Solar Suite Round 2,
// Merlin "Continue" Dec 12, 2026; plan §7 + §13 Round 2).
//
// Planets wear catalog wraps instead of plain colours. Standing
// wrap rules: every wrap is MIRRORED IN EVERY EDGE (the renderer
// sets MirroredRepeatWrapping on S and T) and its LIGHT ANIMATES
// (slow drift / emissive flicker — see wrapAnimationFor). The
// texture picker offers current-status catalog wraps only; the
// god-planet graphics and the Memory Vault starburst are house
// graphics and are never offered (§7). Alternate/unassigned wraps
// are not offered either (PROPOSED rule, plan §7).
//
// Free graphics allowance (REINS DECISION Dec 9): the first 20
// distinct graphics a system uses are free; each additional
// distinct graphic is 5 cents via Stripe when Stripe is set up
// (Round 8 — recorded here, never charged here). A base planet's
// own graphic is free and does not count.
//
// Custom graphics (Round 7): the picker's own-graphic square is
// live — upload with the §6 moderation guard
// (lib/solar/custom-graphics.js). A custom graphic counts as a
// distinct graphic for the allowance below.
//
// Default archetype wraps reuse the catalog first (680 entries).
// Terran continents and the jungle canopy landed Dec 13, 2026
// (Graphics Muse solar-suite-r6.zip, relayed by Merlin, verified
// 10/10 against the filled map) and replaced their placeholders;
// the eight landscape wraps from the same pack are wired in
// lib/solar/blueprints.js.
// Pure, node-safe.

import { TEXTURE_DATABASE, textureById } from '../textures/catalog.js';
import { archetypeById } from './planets.js';
import { customGraphicKey, isCustomGraphicId } from './custom-graphics.js';

/** Free distinct graphics per system (REINS DECISION, plan §7). */
export const FREE_GRAPHICS_PER_SYSTEM = 20;
/** Cents per additional distinct graphic (charged Round 8). */
export const EXTRA_GRAPHIC_PRICE_CENTS = 5;

/**
 * The custom-graphics slot the texture picker renders. Round 7
 * wired it to a real upload (JPEG/PNG/WebP, 8 MB, private by
 * default, report + takedown-first — plan §6).
 */
export const CUSTOM_GRAPHICS_HOOK = Object.freeze({
  id: 'custom-graphic',
  label: 'Your own graphic',
  available: true,
  note: 'Bring your own picture for this surface — JPEG, PNG or WebP, up to 8 MB. '
    + 'It stays private to your planet, never enters the catalog, '
    + 'and visitors who see it can report it.',
});

/**
 * Default wrap per archetype (catalog reuse first). `placeholder`
 * marks a stand-in whose real graphic is in the Round 6 package;
 * `emissiveWrapId` is the glowing companion where one exists.
 */
export const ARCHETYPE_WRAPS = Object.freeze({
  terran: Object.freeze({ wrapId: 'solar-terran-continents', tint: '#ffffff', placeholder: false }),
  ocean: Object.freeze({ wrapId: 'ocean-water', tint: '#ffffff', placeholder: false }),
  desert: Object.freeze({ wrapId: 'rock-sandstone', tint: '#ffffff', placeholder: false }),
  ice: Object.freeze({ wrapId: 'fortress-frost-floor-walls', tint: '#ffffff', placeholder: false }),
  jungle: Object.freeze({ wrapId: 'solar-jungle-canopy', tint: '#ffffff', placeholder: false }),
  rocky: Object.freeze({ wrapId: 'rock-stone', tint: '#ffffff', placeholder: false }),
  'gas-giant': Object.freeze({ wrapId: 'jupiter1-planet-bands', tint: '#ffffff', placeholder: false }),
  ringed: Object.freeze({ wrapId: 'jupiter1-clouds', tint: '#f4e3c2', placeholder: false }),
  volcanic: Object.freeze({
    wrapId: 'ghost-rider-lava-walls', tint: '#ffffff', placeholder: false,
    emissiveWrapId: 'ghost-rider-lava-floors',
  }),
});

/** The default wrap record for an archetype/terrain id, or null. */
export function defaultWrapFor(archetypeId) {
  const arch = archetypeById(archetypeId);
  if (!arch) return null;
  return ARCHETYPE_WRAPS[arch.id] || null;
}

/** House graphics never offered as user wraps (plan §7). */
export function isHouseOnlyWrap(id) {
  if (typeof id !== 'string') return true;
  return id.startsWith('god-planet-')
    || id.startsWith('memory-vault')
    || id.startsWith('solar-suite-')
    || id === 'ghost-aura';
}

/** True when a catalog wrap may be offered in the picker. */
export function isOfferableWrap(entry) {
  return !!entry
    && entry.status === 'current'
    && typeof entry.file === 'string'
    && entry.file.length > 0
    && !isHouseOnlyWrap(entry.id);
}

/** Every offerable wrap (current status, house graphics excluded). */
export function offerableWraps() {
  return TEXTURE_DATABASE.filter(isOfferableWrap);
}

/** True when this wrap id may dress a user component. */
export function isOfferableWrapId(id) {
  return isOfferableWrap(textureById(id));
}

// Suggested wraps per element — the picker shows these first so a
// volcanic world leads with lava, an ocean world with water. All
// ids are current catalog wraps (verified in tests).
const ELEMENT_SUGGESTIONS = Object.freeze({
  terran: ['solar-terran-continents', 'solar-meadow-grass', 'ocean-water', 'ruin-moss-vines'],
  ocean: ['ocean-water', 'solar-beach-sand', 'solar-reef-coral', 'wallace-pool-water'],
  desert: ['solar-dune-sea', 'solar-canyon-rock', 'rock-sandstone', 'rock-stone'],
  ice: ['solar-glacier-ice', 'fortress-frost-floor-walls', 'fortress-snow', 'fortress-crystal-frost'],
  jungle: ['solar-jungle-canopy', 'solar-mist-hollow', 'ruin-moss-vines', 'blade-runner-wrap-bamboo'],
  rocky: ['rock-stone', 'fortress-mountain-blue-rock', 'blade-runner-track-gravel'],
  'gas-giant': ['jupiter1-planet-bands', 'jupiter1-clouds'],
  ringed: ['jupiter1-clouds', 'jupiter1-planet-bands', 'solar-sail-gold-panels'],
  volcanic: ['ghost-rider-lava-walls', 'ghost-rider-lava-floors', 'solar-caldera-basalt', 'blade-runner-floor-ash'],
});

/**
 * Wraps for the picker: element suggestions first, then the rest
 * of the offerable catalog, optionally narrowed by a search string
 * (id or name). Returns catalog entries.
 */
export function pickerWraps({ element = null, search = '' } = {}) {
  const all = offerableWraps();
  const byId = new Map(all.map((t) => [t.id, t]));
  const arch = archetypeById(element);
  const suggested = arch
    ? (ELEMENT_SUGGESTIONS[arch.id] || []).map((id) => byId.get(id)).filter(Boolean)
    : [];
  const suggestedIds = new Set(suggested.map((t) => t.id));
  const ordered = [...suggested, ...all.filter((t) => !suggestedIds.has(t.id))];
  const q = String(search || '').trim().toLowerCase();
  if (!q) return ordered;
  return ordered.filter((t) => t.id.includes(q) || (t.name || '').toLowerCase().includes(q));
}

/**
 * How a wrap's light animates (standing wrap rule). Drift is in
 * texture-offset units per second — the ocean wrap's own law
 * (lib/textures/ocean.js: 0.008 / 0.005) is the reference; lava
 * and fire flicker their emissive instead of drifting fast.
 */
export function wrapAnimationFor(wrapId) {
  if (wrapId === 'ocean-water' || wrapId === 'wallace-pool-water') {
    return { driftX: 0.008, driftY: 0.005, flicker: 0 };
  }
  if (typeof wrapId === 'string' && (wrapId.includes('lava') || wrapId.includes('fire') || wrapId === 'solar-caldera-basalt')) {
    return { driftX: 0.002, driftY: 0.004, flicker: 0.35 };
  }
  if (typeof wrapId === 'string' && (wrapId.includes('cloud') || wrapId === 'solar-terran-continents')) {
    return { driftX: 0.006, driftY: 0.001, flicker: 0 };
  }
  return { driftX: 0.003, driftY: 0.002, flicker: 0 };
}

/**
 * The wrap a planet actually wears: the user's pick when it is
 * offerable, else the archetype default. Returns
 * { wrapId, tint, emissiveWrapId, isDefault } — wrapId null only
 * when the archetype is unknown (renderer falls back to colour,
 * the magenta "wrap me" case never renders blank).
 */
export function planetWrap(planet) {
  if (!planet) {
    return {
      wrapId: null, tint: '#ffffff', emissiveWrapId: null,
      isDefault: true, customGraphicId: null,
    };
  }
  // Round 7: the owner's own graphic rides over the wrap; the
  // wrap underneath is the fallback read if it is ever hidden.
  const customGraphicId = isCustomGraphicId(planet.customGraphicId)
    ? planet.customGraphicId
    : null;
  const def = defaultWrapFor(planet.archetypeId || planet.kind || planet.terrain);
  if (planet.wrapId && isOfferableWrapId(planet.wrapId)) {
    return {
      wrapId: planet.wrapId,
      tint: '#ffffff',
      emissiveWrapId: def && planet.wrapId === def.wrapId ? (def.emissiveWrapId || null) : null,
      isDefault: !!def && planet.wrapId === def.wrapId,
      customGraphicId,
    };
  }
  if (!def) {
    return {
      wrapId: null, tint: '#ffffff', emissiveWrapId: null,
      isDefault: true, customGraphicId,
    };
  }
  return {
    wrapId: def.wrapId, tint: def.tint,
    emissiveWrapId: def.emissiveWrapId || null, isDefault: true,
    customGraphicId,
  };
}

/**
 * Distinct user-picked graphics a system uses (plan §7): picked
 * planet wraps that differ from the base planet's own graphic,
 * plus wrap overrides on placed blueprints. One graphic on ten
 * surfaces counts once.
 */
export function distinctGraphicsUsed(system) {
  const used = new Set();
  for (const planet of (system && system.planets) || []) {
    // Round 7: the owner's own graphic is a distinct graphic for
    // the allowance — one graphic on ten planets counts once.
    if (isCustomGraphicId(planet.customGraphicId)) {
      used.add(customGraphicKey(planet.customGraphicId));
    }
    const def = defaultWrapFor(planet.archetypeId || planet.kind || planet.terrain);
    if (planet.wrapId && isOfferableWrapId(planet.wrapId) && (!def || planet.wrapId !== def.wrapId)) {
      used.add(planet.wrapId);
    }
    for (const placement of planet.placements || []) {
      if (placement && placement.wrapId && isOfferableWrapId(placement.wrapId)) {
        used.add(placement.wrapId);
      }
    }
  }
  // Round 5: port/base surface overrides a Muse direction picked
  // count the same way — one graphic on ten surfaces counts once.
  const portWraps = (system && system.port && system.port.surfaceWraps) || {};
  for (const wrapId of Object.values(portWraps)) {
    if (isOfferableWrapId(wrapId)) used.add(wrapId);
  }
  for (const star of (system && system.stars) || []) {
    const baseWraps = (star && star.base && star.base.surfaceWraps) || {};
    for (const wrapId of Object.values(baseWraps)) {
      if (isOfferableWrapId(wrapId)) used.add(wrapId);
    }
  }
  return [...used];
}

/**
 * The free-allowance record for a system: how many distinct
 * graphics, how many free, how many beyond, and the cents that
 * will be due when Stripe lands (Round 8 — recorded, not charged).
 */
export function graphicsAllowance(system) {
  const used = distinctGraphicsUsed(system).length;
  const free = Math.min(used, FREE_GRAPHICS_PER_SYSTEM);
  const extra = Math.max(0, used - FREE_GRAPHICS_PER_SYSTEM);
  return {
    used, free, extra,
    freeAllowance: FREE_GRAPHICS_PER_SYSTEM,
    priceDueCents: extra * EXTRA_GRAPHIC_PRICE_CENTS,
  };
}
