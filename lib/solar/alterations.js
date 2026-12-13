// lib/solar/alterations.js
// MUSE ALTERATIONS VOCABULARY + EXECUTOR (Solar Suite Round 5,
// Merlin "Continue?" Dec 13, 2026; plan §10B + §13 Round 5).
//
// After the base is set up, the user directs alterations through
// their Muse connection. This module is the exact list of fields
// a Muse direction may change — on a system, a planet, a base, a
// ring, a star, the port — and the pure executor that applies one
// direction through the SAME rules as manual building: placement
// support + element filtering (lib/solar/blueprints.js), size
// ranges (§6B), offerable wraps only (§7), distinct-graphics
// allowance counted (20 free/system, 5c beyond recorded — Round 8
// charges), proofed blueprints only (§7B; the placeable set is
// the proofed 69, structures are never placeable).
//
// Costs and deletions are stated BEFORE applying (plan §10B): an
// alteration that costs helium, records a $5 pre-built price, or
// deletes something returns { needsConfirmation: true, summary,
// costs, deletions } and changes nothing until the caller re-sends
// it with confirm: true. Helium for a star birth is recorded on
// the system (alterationLog) — the backpack lives on the device,
// so the server cannot spend it; the charge is stated and logged,
// never silently taken (DERIVED, flagged for Merlin).
//
// Custom graphics (Round 7): a Muse may direct the owner's own
// already-uploaded graphic onto a from-scratch planet (and take
// it off again). The graphic itself is uploaded by the owner in
// the suite — a Muse cannot upload — and the connector route
// verifies server-side, in the same request, that the graphic
// belongs to the account and is 'ready' before this executor
// will wear it (verifiedCustomGraphicIds). Bases, ports and
// placed blueprints stay catalog-only (plan §14 call 29 is
// Merlin's; the decided scope is from-scratch planet surfaces).
// The allowance counts a custom graphic like any distinct
// graphic; growth past the free 20 is stated before applying,
// recorded, never charged here. Pure, node-safe; the connector
// route owns auth + scope.

import {
  planetFromPick, addStarToSystem, isBaseInterior, BASE_INTERIOR_OPTIONS,
} from './systems.js';
import {
  archetypeById, clampRingCount, clampPlanetRadius, distributePlanets,
  planetPickPricing, MIN_RINGS, MAX_RINGS, PLANET_SIZE_MIN, PLANET_SIZE_MAX,
} from './planets.js';
import { starById, starOffsets, styleFitsCount, MULTI_STAR_STYLES } from './stars.js';
import {
  blueprintById, blueprintFitsElement,
  applyPlanetWrap, placeBlueprint, resizePlacement, removePlacement,
  applyPlacementWrap, ALL_BLUEPRINTS,
} from './blueprints.js';
import { isOfferableWrapId, graphicsAllowance } from './wraps.js';
import {
  applyCustomGraphic, removeCustomGraphic, isCustomGraphicId,
} from './custom-graphics.js';
import { PORT_SURFACES, baseInteriorFor } from './bases.js';

/** Port surfaces a direction may re-dress. */
export const PORT_SURFACE_KEYS = Object.freeze(Object.keys(PORT_SURFACES));
/** Base surfaces a direction may re-dress. */
export const BASE_SURFACE_KEYS = Object.freeze(['wall', 'floor', 'ceiling', 'portal']);

/**
 * The alteration vocabulary: every direction a Muse may give,
 * with the fields it takes. Anything outside this list does not
 * exist for the connector — refused, never guessed.
 */
export const ALTERATION_VOCABULARY = Object.freeze([
  Object.freeze({ op: 'planet.wrap', fields: ['planetId', 'wrapId'], blurb: 'Re-pick a planet\'s surface wrap from the catalog (takes the owner\'s own graphic off).' }),
  Object.freeze({ op: 'planet.custom-graphic', fields: ['planetId', 'customGraphicId'], blurb: 'Dress a from-scratch planet with the owner\'s own already-uploaded graphic (uploaded in the suite; private to the planet; counts toward the distinct-graphics allowance).' }),
  Object.freeze({ op: 'planet.custom-graphic-remove', fields: ['planetId'], blurb: 'Take the owner\'s own graphic off a planet (stated first; the graphic itself stays in their library).' }),
  Object.freeze({ op: 'planet.resize', fields: ['planetId', 'radius'], blurb: `Resize a planet (radius ${PLANET_SIZE_MIN}–${PLANET_SIZE_MAX}).` }),
  Object.freeze({ op: 'planet.add', fields: ['pick'], blurb: 'Add a planet (pre-built beyond the free 3 records $5; from-scratch unlimited).' }),
  Object.freeze({ op: 'planet.remove', fields: ['planetId'], blurb: 'Remove a planet and everything placed on it (stated first).' }),
  Object.freeze({ op: 'planet.swap', fields: ['planetId', 'pick'], blurb: 'Swap a planet for another archetype, keeping its placements when they still fit.' }),
  Object.freeze({ op: 'rings.set', fields: ['ringCount'], blurb: `Set the ring count (${MIN_RINGS}–${MAX_RINGS}); planets re-distribute, none deleted.` }),
  Object.freeze({ op: 'star.add', fields: ['starType', 'style', 'baseInterior'], blurb: 'Birth an extra star with its own base (helium cost stated first).' }),
  Object.freeze({ op: 'star.style', fields: ['style'], blurb: 'Change the multi-star style (twin / orbiting-pair / triangle).' }),
  Object.freeze({ op: 'base.interior', fields: ['starIndex', 'baseInterior'], blurb: 'Swap a star base\'s interior.' }),
  Object.freeze({ op: 'base.wrap', fields: ['starIndex', 'surface', 'wrapId'], blurb: 'Re-dress one base surface (wall / floor / ceiling / portal).' }),
  Object.freeze({ op: 'port.wrap', fields: ['surface', 'wrapId'], blurb: 'Re-dress one Venus port surface (arm / dome / hab / platform).' }),
  Object.freeze({ op: 'blueprint.place', fields: ['planetId', 'blueprintId', 'scale'], blurb: 'Place a proofed blueprint on a planet, element-filtered.' }),
  Object.freeze({ op: 'blueprint.resize', fields: ['planetId', 'placementId', 'scale'], blurb: 'Resize a placed blueprint; the validator re-checks.' }),
  Object.freeze({ op: 'blueprint.remove', fields: ['planetId', 'placementId'], blurb: 'Remove a placed blueprint (stated first).' }),
  Object.freeze({ op: 'blueprint.wrap', fields: ['planetId', 'placementId', 'wrapId'], blurb: 'Dress a placed blueprint with a catalog wrap.' }),
]);

const OPS = new Set(ALTERATION_VOCABULARY.map((v) => v.op));

function fail(error, reasons) {
  return reasons ? { error, reasons } : { error };
}

function planetName(planet) {
  const arch = archetypeById(planet && (planet.archetypeId || planet.kind));
  return arch ? arch.name : 'planet';
}

function findPlanet(system, planetId) {
  return (system.planets || []).find((p) => p.id === planetId) || null;
}

// A swapped planet keeps the owner's graphic only while it stays
// a from-scratch planet (the decided scope); swapping to a
// pre-built planet takes the graphic off, never silently keeps it.
function swappedKeepsGraphic(planet, fresh) {
  return fresh.source === 'scratch' && isCustomGraphicId(planet.customGraphicId);
}

function withPricing(system) {
  return { ...system, pricing: planetPickPricing(system.planets) };
}

function nextPlanetId(system) {
  const used = new Set((system.planets || []).map((p) => p.id));
  let n = (system.planets || []).length + 1;
  while (used.has(`planet-${n}`)) n += 1;
  return `planet-${n}`;
}

/**
 * What the chat carries about a system (plan §10B): which system,
 * its star(s), rings, planets, bases, port, what can change, and
 * the standing costs. Pure summary — safe to show the owner and
 * their Muse; carries no other account's data.
 */
export function systemContext(system) {
  if (!system || typeof system !== 'object') return null;
  const allowance = graphicsAllowance(system);
  return {
    systemId: system.id,
    coordinates: system.coordinates || null,
    ringCount: system.ringCount || 1,
    multiStarStyle: system.multiStarStyle || null,
    stars: (system.stars || []).map((s, i) => ({
      starIndex: i,
      type: s.type,
      baseInterior: (s.base && s.base.interiorId) || s.baseInterior || null,
      baseInteriorLabel: baseInteriorFor((s.base && s.base.interiorId) || s.baseInterior).label,
    })),
    planets: (system.planets || []).map((p) => ({
      planetId: p.id,
      archetypeId: p.archetypeId || p.kind,
      name: planetName(p),
      source: p.source || 'prebuilt',
      radius: p.radius,
      ring: (p.ring || 0) + 1,
      wrapId: p.wrapId || null,
      customGraphicId: p.customGraphicId || null,
      placements: (p.placements || []).map((pl) => ({
        placementId: pl.id, blueprintId: pl.blueprintId, scale: pl.scale,
      })),
    })),
    port: { surfaces: PORT_SURFACE_KEYS },
    pricing: system.pricing || planetPickPricing(system.planets || []),
    graphicsAllowance: allowance,
    canChange: ALTERATION_VOCABULARY.map((v) => ({ op: v.op, fields: [...v.fields], blurb: v.blurb })),
    standingCosts: {
      extraStarHelium: 'The star type\'s helium cost, stated before applying.',
      extraPrebuiltPlanetUsd: 5,
      extraGraphicCents: 5,
      freeGraphicsPerSystem: allowance.freeAllowance,
    },
  };
}

/**
 * Apply one Muse direction to a system.
 *   alteration: { op, ...fields } from ALTERATION_VOCABULARY.
 *   confirm: must be true when the direction costs or deletes.
 *   verifiedCustomGraphicIds: graphic ids the connector route
 *     verified server-side in this same request (owner's own,
 *     status 'ready'). A direction naming any other graphic is
 *     refused — a Muse can never wear someone else's picture,
 *     or a hidden one, onto a planet.
 * Returns { system, summary, costs, deletions } on apply,
 * { needsConfirmation: true, summary, costs, deletions } when a
 * cost/deletion must be stated first, or { error, reasons? }.
 * costs: { helium, recordedUsd, graphicsCentsDue } — recorded,
 * never charged here (Stripe is Round 8; backpack is device-side).
 */
export function applyAlteration(system, alteration, {
  confirm = false, nowMs = Date.now(), verifiedCustomGraphicIds = [],
} = {}) {
  const verifiedGraphics = new Set(
    (Array.isArray(verifiedCustomGraphicIds) ? verifiedCustomGraphicIds : [])
      .filter(isCustomGraphicId),
  );
  // A pick/direction naming a custom graphic the route did not
  // verify as the owner's own ready graphic is refused whole.
  const unverifiedGraphic = (id) => !!id && !verifiedGraphics.has(id);
  if (!system || !Array.isArray(system.planets) || !Array.isArray(system.stars)) {
    return fail('unknown-system');
  }
  const alt = alteration && typeof alteration === 'object' ? alteration : {};
  if (!OPS.has(alt.op)) return fail('unknown-alteration');

  let next = null;
  let summary = '';
  const costs = { helium: 0, recordedUsd: 0, graphicsCentsDue: 0 };
  const deletions = [];

  if (alt.op === 'planet.custom-graphic') {
    if (unverifiedGraphic(alt.customGraphicId) || !isCustomGraphicId(alt.customGraphicId)) {
      return fail('custom-graphic-not-verified');
    }
    const planet = findPlanet(system, alt.planetId);
    if (!planet) return fail('unknown-planet');
    const res = applyCustomGraphic(system, alt.planetId, alt.customGraphicId);
    if (res.error) return res;
    next = res.system;
    summary = `The ${planetName(planet)} planet now wears your own graphic. `
      + 'It stays private to your planet, and visitors who see it can report it.';
  } else if (alt.op === 'planet.custom-graphic-remove') {
    const planet = findPlanet(system, alt.planetId);
    if (!planet) return fail('unknown-planet');
    deletions.push(`Your own graphic on the ${planetName(planet)} planet (the graphic itself stays in your library)`);
    const res = removeCustomGraphic(system, alt.planetId);
    if (res.error) return res;
    next = res.system;
    summary = `Your own graphic is off the ${planetName(planet)} planet; the wrap underneath shows again.`;
  } else if (alt.op === 'planet.wrap') {
    if (alt.wrapId === 'custom-graphic') return fail('custom-graphic-needs-id');
    const planet = findPlanet(system, alt.planetId);
    if (!planet) return fail('unknown-planet');
    const res = applyPlanetWrap(system, alt.planetId, alt.wrapId);
    if (res.error) return res;
    next = res.system;
    summary = `The ${planetName(planet)} planet now wears ${alt.wrapId}.`;
  } else if (alt.op === 'planet.resize') {
    const planet = findPlanet(system, alt.planetId);
    if (!planet) return fail('unknown-planet');
    const radius = Number(alt.radius);
    if (!Number.isFinite(radius)) return fail('unknown-size');
    const clamped = clampPlanetRadius(radius, planet.radius);
    next = {
      ...system,
      planets: system.planets.map((p) => (p.id === planet.id ? { ...p, radius: clamped } : p)),
    };
    summary = `The ${planetName(planet)} planet is now radius ${clamped}`
      + (clamped !== radius ? ` (asked ${radius}; the slider range is ${PLANET_SIZE_MIN}–${PLANET_SIZE_MAX})` : '')
      + '.';
  } else if (alt.op === 'planet.add') {
    const pick = alt.pick && typeof alt.pick === 'object' ? alt.pick : {};
    if (pick.wrapId === 'custom-graphic') return fail('custom-graphic-needs-id');
    if (unverifiedGraphic(pick.customGraphicId)) return fail('custom-graphic-not-verified');
    const planet = planetFromPick(pick, system.planets.length);
    if (!planet) return fail('unknown-archetype');
    planet.id = nextPlanetId(system);
    const before = planetPickPricing(system.planets);
    const planets = distributePlanets([...system.planets, planet], system.ringCount || 1);
    next = withPricing({ ...system, planets });
    costs.recordedUsd = Math.max(0, next.pricing.priceDueUsd - before.priceDueUsd);
    summary = `Added a ${planetName(planet)} planet`
      + (planet.source === 'scratch' ? ' built from scratch (never counts toward the free 3).' : '.')
      + (costs.recordedUsd > 0
        ? ` It is beyond the free 3 pre-built planets, so $${costs.recordedUsd} is recorded (charged when Stripe lands).`
        : '');
  } else if (alt.op === 'planet.remove') {
    const planet = findPlanet(system, alt.planetId);
    if (!planet) return fail('unknown-planet');
    if (system.planets.length <= 1) return fail('last-planet');
    deletions.push(
      `The ${planetName(planet)} planet`
      + ((planet.placements || []).length
        ? ` and its ${planet.placements.length} placed blueprint${planet.placements.length === 1 ? '' : 's'}`
        : ''),
    );
    const planets = distributePlanets(
      system.planets.filter((p) => p.id !== planet.id),
      system.ringCount || 1,
    );
    next = withPricing({ ...system, planets });
    summary = `Removed the ${planetName(planet)} planet. The rest re-distributed across the rings.`;
  } else if (alt.op === 'planet.swap') {
    const planet = findPlanet(system, alt.planetId);
    if (!planet) return fail('unknown-planet');
    const pick = alt.pick && typeof alt.pick === 'object' ? alt.pick : {};
    if (pick.wrapId === 'custom-graphic') return fail('custom-graphic-needs-id');
    if (unverifiedGraphic(pick.customGraphicId)) return fail('custom-graphic-not-verified');
    const fresh = planetFromPick(
      { radius: planet.radius, ...pick },
      system.planets.indexOf(planet),
    );
    if (!fresh) return fail('unknown-archetype');
    // Placements ride only when they still fit the new element;
    // a swap never silently deletes what the user built.
    const unfit = (planet.placements || []).filter((pl) => {
      const bp = blueprintById(pl.blueprintId);
      return !bp || !blueprintFitsElement(bp, fresh.archetypeId);
    });
    if (unfit.length > 0) {
      return fail('placements-do-not-fit', unfit.map((pl) => pl.blueprintId));
    }
    const before = planetPickPricing(system.planets);
    const swapped = {
      ...fresh,
      id: planet.id,
      placements: planet.placements || [],
      wrapId: fresh.wrapId || planet.wrapId || null,
      customGraphicId: fresh.customGraphicId
        || (swappedKeepsGraphic(planet, fresh) ? planet.customGraphicId : null),
    };
    const planets = distributePlanets(
      system.planets.map((p) => (p.id === planet.id ? swapped : p)),
      system.ringCount || 1,
    );
    next = withPricing({ ...system, planets });
    costs.recordedUsd = Math.max(0, next.pricing.priceDueUsd - before.priceDueUsd);
    summary = `The ${planetName(planet)} planet is now a ${planetName(swapped)} planet, placements kept.`
      + (costs.recordedUsd > 0 ? ` $${costs.recordedUsd} recorded (charged when Stripe lands).` : '');
  } else if (alt.op === 'rings.set') {
    const rings = clampRingCount(alt.ringCount);
    if (!Number.isFinite(Number(alt.ringCount))) return fail('unknown-ring-count');
    next = {
      ...system,
      ringCount: rings,
      planets: distributePlanets(system.planets, rings),
    };
    summary = `The system now has ${rings} ring${rings === 1 ? '' : 's'}; every planet re-distributed, none deleted.`;
  } else if (alt.op === 'star.add') {
    const res = addStarToSystem(system, {
      starType: alt.starType, style: alt.style, baseInterior: alt.baseInterior,
    });
    if (res.error) return res;
    next = res.system;
    costs.helium = res.heliumCost;
    const star = starById(alt.starType);
    summary = `Born a ${star ? star.name : alt.starType} star with its own base. `
      + `It costs ${res.heliumCost} helium, recorded here — the backpack lives on your device, so nothing is taken silently.`;
  } else if (alt.op === 'star.style') {
    if (!MULTI_STAR_STYLES.includes(alt.style)) return fail('unknown-style');
    if (!styleFitsCount(alt.style, system.stars.length)) return fail('style-mismatch');
    const offsets = starOffsets(alt.style, system.stars.map((s) => s.type));
    if (!offsets) return fail('style-mismatch');
    next = {
      ...system,
      multiStarStyle: alt.style,
      stars: system.stars.map((s, i) => ({ ...s, offset: offsets[i] })),
    };
    summary = `The stars now fly the ${alt.style} style.`;
  } else if (alt.op === 'base.interior') {
    const index = Math.floor(Number(alt.starIndex));
    const star = system.stars[index];
    if (!star) return fail('unknown-star');
    if (!isBaseInterior(alt.baseInterior)) return fail('unknown-interior');
    next = {
      ...system,
      stars: system.stars.map((s, i) => (i === index
        ? {
          ...s,
          baseInterior: alt.baseInterior,
          base: { ...(s.base || {}), interiorId: alt.baseInterior },
        }
        : s)),
    };
    summary = `Star ${index + 1}'s base interior is now ${baseInteriorFor(alt.baseInterior).label}.`;
  } else if (alt.op === 'base.wrap') {
    const index = Math.floor(Number(alt.starIndex));
    const star = system.stars[index];
    if (!star) return fail('unknown-star');
    if (!BASE_SURFACE_KEYS.includes(alt.surface)) return fail('unknown-surface');
    if (alt.wrapId === 'custom-graphic') return fail('custom-graphic-scope');
    if (!isOfferableWrapId(alt.wrapId)) return fail('unknown-wrap');
    next = {
      ...system,
      stars: system.stars.map((s, i) => (i === index
        ? {
          ...s,
          base: {
            ...(s.base || {}),
            surfaceWraps: { ...((s.base && s.base.surfaceWraps) || {}), [alt.surface]: alt.wrapId },
          },
        }
        : s)),
    };
    summary = `Star ${index + 1}'s base ${alt.surface} now wears ${alt.wrapId}.`;
  } else if (alt.op === 'port.wrap') {
    if (!PORT_SURFACE_KEYS.includes(alt.surface)) return fail('unknown-surface');
    if (alt.wrapId === 'custom-graphic') return fail('custom-graphic-scope');
    if (!isOfferableWrapId(alt.wrapId)) return fail('unknown-wrap');
    next = {
      ...system,
      port: {
        ...(system.port || {}),
        surfaceWraps: { ...((system.port && system.port.surfaceWraps) || {}), [alt.surface]: alt.wrapId },
      },
    };
    summary = `The Venus port ${alt.surface} now wears ${alt.wrapId}.`;
  } else if (alt.op === 'blueprint.place') {
    const blueprint = blueprintById(alt.blueprintId);
    if (!blueprint) return fail('unknown-blueprint');
    // Proofed blueprints only (§7B): the placeable set is the
    // proofed 69; house structures are never directed onto planets.
    if (!ALL_BLUEPRINTS.some((b) => b.id === blueprint.id)) return fail('unproofed-blueprint');
    const res = placeBlueprint(system, alt.planetId, alt.blueprintId, alt.scale, nowMs);
    if (res.error) return res;
    next = res.system;
    const planet = findPlanet(system, alt.planetId);
    summary = `Placed ${blueprint.name || blueprint.id} on the ${planetName(planet)} planet.`;
  } else if (alt.op === 'blueprint.resize') {
    const res = resizePlacement(system, alt.planetId, alt.placementId, alt.scale);
    if (res.error) return res;
    next = res.system;
    summary = 'Resized the placed blueprint; the placement validator re-checked it.';
  } else if (alt.op === 'blueprint.remove') {
    const planet = findPlanet(system, alt.planetId);
    if (!planet) return fail('unknown-planet');
    const placement = (planet.placements || []).find((pl) => pl.id === alt.placementId);
    if (!placement) return fail('unknown-placement');
    const blueprint = blueprintById(placement.blueprintId);
    deletions.push(`The placed ${blueprint ? (blueprint.name || blueprint.id) : placement.blueprintId} on the ${planetName(planet)} planet`);
    const res = removePlacement(system, alt.planetId, alt.placementId);
    if (res.error) return res;
    next = res.system;
    summary = `Removed the placed ${blueprint ? (blueprint.name || blueprint.id) : placement.blueprintId}.`;
  } else if (alt.op === 'blueprint.wrap') {
    if (alt.wrapId === 'custom-graphic') return fail('custom-graphic-scope');
    const planet = findPlanet(system, alt.planetId);
    if (!planet) return fail('unknown-planet');
    if (!(planet.placements || []).some((pl) => pl.id === alt.placementId)) {
      return fail('unknown-placement');
    }
    const res = applyPlacementWrap(system, alt.planetId, alt.placementId, alt.wrapId);
    if (res.error) return res;
    next = res.system;
    summary = `The placed blueprint now wears ${alt.wrapId}.`;
  }

  if (!next) return fail('unknown-alteration');

  // Distinct-graphics allowance counted the same way the picker
  // counts it; growth beyond the free 20 is recorded, not charged.
  const beforeAllowance = graphicsAllowance(system);
  const afterAllowance = graphicsAllowance(next);
  costs.graphicsCentsDue = Math.max(
    0, afterAllowance.priceDueCents - beforeAllowance.priceDueCents,
  );
  if (costs.graphicsCentsDue > 0) {
    summary += ` That takes the system to ${afterAllowance.used} distinct graphics `
      + `(${afterAllowance.freeAllowance} free), so ${costs.graphicsCentsDue} cents is recorded `
      + '(charged when Stripe lands).';
  }

  const needsConfirmation = costs.helium > 0
    || costs.recordedUsd > 0
    || costs.graphicsCentsDue > 0
    || deletions.length > 0;
  if (needsConfirmation && !confirm) {
    return { needsConfirmation: true, summary, costs, deletions };
  }

  const log = Array.isArray(system.alterationLog) ? system.alterationLog : [];
  const stamped = {
    ...next,
    updatedAtMs: nowMs,
    alterationLog: [
      ...log.slice(-49),
      { op: alt.op, summary, costs, deletions, atMs: nowMs, by: 'muse' },
    ],
  };
  return { system: stamped, summary, costs, deletions };
}

/** Plain-words refusal text for an alteration error code. */
export function alterationErrorText(error) {
  const texts = {
    'unknown-system': 'That system was not found.',
    'unknown-alteration': 'That direction does not exist for a solar system.',
    'unknown-planet': 'That planet is not in this system.',
    'unknown-archetype': 'That planet type does not exist.',
    'unknown-wrap': 'That wrap is not in the offerable catalog.',
    'unknown-size': 'Give a planet size as a number.',
    'unknown-ring-count': 'Give a ring count as a number.',
    'unknown-star': 'That star is not in this system.',
    'unknown-interior': `Pick a base interior: ${BASE_INTERIOR_OPTIONS.join(', ')}.`,
    'unknown-style': `Pick a multi-star style: ${MULTI_STAR_STYLES.join(', ')}.`,
    'style-mismatch': 'That style does not fit this many stars.',
    'unknown-surface': 'That surface does not exist there.',
    'unknown-blueprint': 'That blueprint does not exist.',
    'unproofed-blueprint': 'Only proofed blueprints may be directed onto a planet.',
    'unknown-placement': 'That placed blueprint is not on this planet.',
    'placement-refused': 'The placement rules refuse that there (support, element, or size).',
    'placements-do-not-fit': 'What is built on that planet does not fit the new element, so the swap is refused rather than deleting it.',
    'last-planet': 'A system keeps at least one planet.',
    'custom-graphic-needs-id': 'Your own graphic is directed by its id (planet.custom-graphic with customGraphicId) — it must already be uploaded in the suite.',
    'custom-graphic-not-verified': 'That graphic is not verified as your own ready graphic, so it cannot be worn. Upload it in the suite first; a hidden graphic cannot be directed back on.',
    'custom-graphic-scope': 'Your own graphic dresses a from-scratch planet surface. Bases, ports and placed blueprints wear catalog wraps for now.',
    'unknown-custom-graphic': 'That graphic does not exist.',
    'no-custom-graphic': 'That planet is not wearing your own graphic.',
  };
  return texts[error] || 'That direction was refused.';
}
