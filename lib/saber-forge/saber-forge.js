// lib/saber-forge/saber-forge.js
// THE LIGHTSABER FORGE (Merlin, Dec 15, 2026: "Next up is the
// light saber forge and appearance/usage...").
//
// ASSUME=CHECK findings this builds on (verified in code):
//   - the backpack already carries a dedicated lightsaber slot
//     (lib/backpack/backpack.js lightsaberEntry), saber card art +
//     hilt icon (lib/backpack/art.js), and a locked slot tile;
//   - 'saber' is already a backpack weapon class (melee, dot
//     reticle) fighting in Alien / Predator / Crossover through
//     backpackWeaponProfile (lib/alien-predator/hunt.js);
//   - a procedural saber model + in-hand mount already exist
//     (lib/weapons/cgi.js buildSaber), and the star-wars realm
//     has an ignition state machine (app/star-wars/saber.js).
// What did NOT exist: a place to BUILD your own saber — hilt
// parts, crystal, blade colour/length — and have that exact
// design ride in the pack and in your hand. That is this module
// (pure: design law + minting into the backpack record) plus
// app/saber-forge/page.jsx (the bench) and the first-person
// viewmodel in components/alien-predator/shared-scene.jsx.
//
// PRICES: none decided here. Forging is free for now; any cost
// (gold / bars / materials / crystal hunt) is Merlin's call,
// proposed in the round report only — never invented in code.
// Damage is the one derived number: SABER_FORGE_DAMAGE sits in
// the patron band (5-40, lib/backpack/patrons.js) so a forged
// saber fights like the saber class already does.

import {
  createItem,
  sanitizeBackpackRecord,
  setActiveWeapon,
} from '../backpack/backpack.js';
import { cgiForClass } from '../weapons/cgi.js';

/** Drop-in art for the forge bench (graphics package lands here;
 *  the page layers these over the delivered pack-card-saber art,
 *  so a missing file never breaks the bench). */
export const SABER_FORGE_ART = {
  backdrop: '/textures/saber-forge/saber-forge-backdrop.jpg',
  bench: '/textures/saber-forge/saber-forge-workbench.jpg',
  crystalTray: '/textures/saber-forge/saber-forge-crystal-rack.jpg',
  panel: '/textures/saber-forge/saber-forge-panel.jpg',
};

// ── The parts shelf ──────────────────────────────────────────────
// Original Olympus design language throughout — part names are
// ours, no franchise names or assets in the copy.

export const SABER_EMITTERS = [
  { id: 'halo-ring', name: 'Halo Ring', blurb: 'A clean ring the blade pours through.' },
  { id: 'flared-bell', name: 'Flared Bell', blurb: 'A wide bell mouth, loud and bright.' },
  { id: 'crown-teeth', name: 'Crown Teeth', blurb: 'Four teeth guarding the blade root.' },
  { id: 'needle-guard', name: 'Needle Guard', blurb: 'A slim spike beside the emitter.' },
];

export const SABER_BODIES = [
  { id: 'obsidian', name: 'Obsidian Black', colour: '#23262e', blurb: 'Blackened alloy, quiet in the hand.' },
  { id: 'brushed-steel', name: 'Brushed Steel', colour: '#9aa7b4', blurb: 'Bright machined steel.' },
  { id: 'solar-brass', name: 'Solar Brass', colour: '#c9a227', blurb: 'Warm brass, sun-catcher trim.' },
  { id: 'deepwood', name: 'Deepwood', colour: '#5a3d22', blurb: 'Dark heartwood over a metal core.' },
];

export const SABER_GRIPS = [
  { id: 'ribbed-wrap', name: 'Ribbed Wrap', colour: '#15181f', bands: 5, blurb: 'Deep ribs that lock to the palm.' },
  { id: 'smooth-leather', name: 'Smooth Leather', colour: '#6b4423', bands: 0, blurb: 'One smooth hide wrap.' },
  { id: 'crossweave', name: 'Crossweave', colour: '#2e4a5a', bands: 3, blurb: 'Woven cord, crossed twice over.' },
  { id: 'bare-metal', name: 'Bare Metal', colour: '#7c8794', bands: 2, blurb: 'No wrap — cold metal, honest grip.' },
];

export const SABER_POMMELS = [
  { id: 'flat-cap', name: 'Flat Cap', blurb: 'A plain weighted cap.' },
  { id: 'spike', name: 'Spike', blurb: 'A short rear spike.' },
  { id: 'loop-ring', name: 'Loop Ring', blurb: 'A ring for belt or cord.' },
  { id: 'crystal-orb', name: 'Crystal Orb', blurb: 'A small orb echoing the crystal.' },
];

/** Crystals: the heart of the saber. Picking one tunes the
 *  blade colour to match; the blade colour can still be set
 *  apart afterwards (the crystal sings, the bearer decides). */
export const SABER_CRYSTALS = [
  { id: 'dawn', name: 'Dawn Crystal', colour: '#67e8f9', blurb: 'First light over still water.' },
  { id: 'ember', name: 'Ember Crystal', colour: '#ff5a3c', blurb: 'A coal that never cools.' },
  { id: 'verdant', name: 'Verdant Crystal', colour: '#4ade80', blurb: 'New growth after rain.' },
  { id: 'violet', name: 'Violet Crystal', colour: '#c084fc', blurb: 'Dusk between two worlds.' },
  { id: 'solar', name: 'Solar Crystal', colour: '#ffd23c', blurb: 'Noon held in stone.' },
  { id: 'rose', name: 'Rose Crystal', colour: '#fb7185', blurb: 'A bloom that cuts.' },
  { id: 'abyss', name: 'Abyss Crystal', colour: '#3d7bff', blurb: 'Deep water, deeper calm.' },
  { id: 'frost', name: 'Frost Crystal', colour: '#eaf6ff', blurb: 'Winter light, white and clean.' },
];

/** Blade colours on offer (the crystal palette, set apart). */
export const SABER_BLADE_COLOURS = SABER_CRYSTALS.map((c) => ({
  id: c.id, name: c.name.replace(' Crystal', ''), colour: c.colour,
}));

/** Blade lengths (derived, Merlin to correct): reach in the
 *  hunt worlds follows the blade a little — see hunt.js. */
export const SABER_BLADE_LENGTHS = [
  { id: 'short', name: 'Short', metres: 0.78, blurb: 'Quick, close, personal.' },
  { id: 'standard', name: 'Standard', metres: 1.02, blurb: 'The classic duelling length.' },
  { id: 'long', name: 'Long', metres: 1.26, blurb: 'Reach that keeps teeth away.' },
];

/** Derived damage for a forged saber (patron band 5-40). */
export const SABER_FORGE_DAMAGE = 28;

/** How long a swing guards you (derived): a bolt or shot that
 *  arrives inside this window, from in front of you, is turned
 *  aside by the blade. */
export const SABER_GUARD_SECONDS = 0.9;
/** Half-angle (radians) the guard covers in front of you. */
export const SABER_GUARD_CONE = 1.0;

const byId = (list, id) => list.find((x) => x.id === id) || null;
export const saberEmitterById = (id) => byId(SABER_EMITTERS, id);
export const saberBodyById = (id) => byId(SABER_BODIES, id);
export const saberGripById = (id) => byId(SABER_GRIPS, id);
export const saberPommelById = (id) => byId(SABER_POMMELS, id);
export const saberCrystalById = (id) => byId(SABER_CRYSTALS, id);
export const saberBladeLengthById = (id) => byId(SABER_BLADE_LENGTHS, id);

// Per-component graphic wraps (Merlin, Dec 26 2026; blade added
// Dec 28 2026 — "all parts wrappable"): EVERY part — blade,
// emitter, body, grip, pommel, crystal window — can wear ANY
// graphic from the Olympus texture catalog (4,296 entries, paged
// through /api/museum/graphics). A wrap is {id, src, title}; src
// must be an Olympus-hosted graphic path. Mirrored tiling is
// applied where it renders (lib/saber-forge/saber-3d.js: the real
// 3D object, MirroredRepeatWrapping on both axes — wrap rule:
// mirrored in every edge). Older saved designs simply gain
// wraps.blade = null through sanitize.
export const SABER_WRAP_COMPONENTS = ['blade', 'emitter', 'body', 'grip', 'pommel', 'crystal'];
const WRAP_SRC_RE = /^\/(textures|images)\/[A-Za-z0-9._\/-]+\.(jpe?g|png|webp|gif)$/i;
export function sanitizeSaberWrap(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const src = typeof raw.src === 'string' ? raw.src.trim() : '';
  if (!WRAP_SRC_RE.test(src) || src.includes('..')) return null;
  return {
    id: typeof raw.id === 'string' ? raw.id.slice(0, 80) : '',
    src,
    title: typeof raw.title === 'string' ? raw.title.slice(0, 60) : '',
  };
}
export function sanitizeSaberWraps(raw) {
  const out = {};
  const w = raw && typeof raw === 'object' ? raw : {};
  for (const c of SABER_WRAP_COMPONENTS) out[c] = sanitizeSaberWrap(w[c]);
  return out;
}

export const DEFAULT_SABER_DESIGN = {
  emitter: 'halo-ring',
  body: 'obsidian',
  grip: 'ribbed-wrap',
  pommel: 'flat-cap',
  crystal: 'dawn',
  bladeColour: '#67e8f9',
  bladeLength: 'standard',
  wraps: { blade: null, emitter: null, body: null, grip: null, pommel: null, crystal: null },
};

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

/** Coerce anything into a valid design. Unknown parts fall back
 *  to the default piece; a bad colour falls back to the
 *  crystal's own light. */
export function sanitizeSaberDesign(raw) {
  const d = raw && typeof raw === 'object' ? raw : {};
  const crystal = saberCrystalById(d.crystal) || saberCrystalById(DEFAULT_SABER_DESIGN.crystal);
  return {
    emitter: saberEmitterById(d.emitter) ? d.emitter : DEFAULT_SABER_DESIGN.emitter,
    body: saberBodyById(d.body) ? d.body : DEFAULT_SABER_DESIGN.body,
    grip: saberGripById(d.grip) ? d.grip : DEFAULT_SABER_DESIGN.grip,
    pommel: saberPommelById(d.pommel) ? d.pommel : DEFAULT_SABER_DESIGN.pommel,
    crystal: crystal.id,
    bladeColour: typeof d.bladeColour === 'string' && HEX_RE.test(d.bladeColour)
      ? d.bladeColour.toLowerCase()
      : crystal.colour,
    bladeLength: saberBladeLengthById(d.bladeLength) ? d.bladeLength : DEFAULT_SABER_DESIGN.bladeLength,
    wraps: sanitizeSaberWraps(d.wraps),
  };
}

/** The design an entry carries, or null when it is not a forged
 *  saber. A saber-class weapon from elsewhere (a patron
 *  commission) reads as the default design in its class colour
 *  via saberDesignOrDefault — the hand still shows a blade. */
export function saberDesignOf(entry) {
  if (!entry || entry.kind !== 'weapon' || !entry.meta || !entry.meta.saberForge) return null;
  return sanitizeSaberDesign(entry.meta.saberForge);
}

export function isForgedSaber(entry) {
  return !!saberDesignOf(entry);
}

/** Design for rendering/fighting: the forged design when there
 *  is one, the default design for any other saber-class weapon,
 *  null for everything else. */
export function saberDesignOrDefault(entry) {
  const forged = saberDesignOf(entry);
  if (forged) return forged;
  if (entry && entry.kind === 'weapon' && entry.meta && entry.meta.weaponClass === 'saber') {
    return { ...DEFAULT_SABER_DESIGN };
  }
  return null;
}

/** The blade colour an entry fights with, or null. */
export function saberBladeColour(entry) {
  const design = saberDesignOrDefault(entry);
  return design ? design.bladeColour : null;
}

/** Blade length in metres for a design (standard when unknown). */
export function saberBladeMetres(design) {
  const len = design && saberBladeLengthById(design.bladeLength);
  return len ? len.metres : 1.02;
}

/** A name for a design when the bearer does not give one. */
export function defaultSaberName(design) {
  const d = sanitizeSaberDesign(design);
  const crystal = saberCrystalById(d.crystal);
  const stem = crystal ? crystal.name.replace(' Crystal', '') : 'Dawn';
  return `${stem} Lightsaber`;
}

function cleanSaberName(name, design) {
  const cleaned = typeof name === 'string'
    ? name.replace(/[<>&\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60)
    : '';
  return cleaned || defaultSaberName(design);
}

function designSummary(design) {
  const d = sanitizeSaberDesign(design);
  const crystal = saberCrystalById(d.crystal);
  const emitter = saberEmitterById(d.emitter);
  const body = saberBodyById(d.body);
  const length = saberBladeLengthById(d.bladeLength);
  return `A lightsaber forged at the saber forge: ${crystal ? crystal.name.toLowerCase() : 'crystal'} heart, `
    + `${body ? body.name.toLowerCase() : 'alloy'} body, ${emitter ? emitter.name.toLowerCase() : 'ring'} emitter, `
    + `${length ? length.name.toLowerCase() : 'standard'} blade.`;
}

/**
 * Mint a backpack weapon entry for a design — through createItem,
 * so the reticle law stamps the saber dot. The design rides in
 * meta.saberForge (small, survives sanitize + the account copy),
 * which is what makes the same saber appear in the pack card,
 * the profile, and the hand in the hunt worlds.
 */
export function saberItemFor(design, name, forgedAt) {
  const d = sanitizeSaberDesign(design);
  const itemName = cleanSaberName(name, d);
  return createItem({
    id: `saber-forge-${Date.now().toString(36)}-${Math.floor(Math.random() * 4294967296).toString(36)}`,
    kind: 'weapon',
    name: itemName,
    meta: {
      weaponClass: 'saber',
      damage: SABER_FORGE_DAMAGE,
      rarity: 'epic',
      reticle: { style: 'dot' },
      cgi: cgiForClass('saber'),
      source: 'saber-forge',
      saberForge: d,
      forgedAt: typeof forgedAt === 'string' && forgedAt ? forgedAt : new Date().toISOString(),
      description: designSummary(d),
    },
  });
}

/** Every forged saber in a record, in record order. */
export function forgedSabers(record) {
  const rec = sanitizeBackpackRecord(record);
  return rec.items.filter(isForgedSaber);
}

/**
 * Forge into a record. PURE — record in, new record out.
 *   - no uid: a NEW saber joins the pack (multiple sabers are
 *     supported; the pack's lightsaber slot shows the first,
 *     the rest list with the weapons) and is equipped, so the
 *     bearer walks out holding what they just built.
 *   - uid of an existing forged saber: RE-FORGE in place — same
 *     uid, same equip state, new parts/crystal/blade/name.
 * Returns { ok, record, item, reforged }.
 */
export function forgeSaberIntoRecord(record, { design, name, uid } = {}) {
  const rec = sanitizeBackpackRecord(record);
  const d = sanitizeSaberDesign(design);
  if (typeof uid === 'string' && uid) {
    const existing = rec.items.find((e) => e.uid === uid);
    if (existing && isForgedSaber(existing)) {
      const fresh = saberItemFor(d, name, existing.meta.forgedAt);
      const item = { ...fresh, uid: existing.uid, id: existing.id };
      const items = rec.items.map((e) => (e.uid === uid ? item : e));
      return { ok: true, record: { ...rec, items }, item, reforged: true };
    }
  }
  const item = saberItemFor(d, name);
  if (!item) return { ok: false, record: rec, item: null, reforged: false };
  const withItem = { ...rec, items: [...rec.items, item] };
  return { ok: true, record: setActiveWeapon(withItem, item.uid, 'saber-forge'), item, reforged: false };
}

// ── Usage: swing guard + deflection (derived) ────────────────────

/** Stamp a saber swing on a hunt-world player: the viewmodel
 *  reads saberSwingAt to swing the arm; the guard window reads
 *  saberGuardUntil to turn bolts aside. */
export function stampSaberSwing(player, time) {
  if (!player) return player;
  player.saberSwingAt = Number.isFinite(time) ? time : 0;
  player.saberGuardUntil = player.saberSwingAt + SABER_GUARD_SECONDS;
  return player;
}

/** Is the player's swing guard up at this world time? Only a
 *  saber in hand guards — the equipped entry must read as one. */
export function saberGuardActive(player, time) {
  if (!player || !saberDesignOrDefault(player.backpackWeapon)) return false;
  return Number.isFinite(time) && Number.isFinite(player.saberGuardUntil)
    && time <= player.saberGuardUntil;
}

/**
 * Can this incoming shot be turned aside? The guard must be up
 * (a swing just made) and the shooter must be in front of the
 * bearer (inside SABER_GUARD_CONE of the facing yaw, world
 * convention: forward is (sin yaw, cos yaw)). Behind you, the
 * blade cannot help — that is the skill of it.
 */
export function canDeflectShot(player, shooter, time) {
  if (!player || !shooter || !saberGuardActive(player, time)) return false;
  const bearing = Math.atan2((shooter.x || 0) - (player.x || 0), (shooter.z || 0) - (player.z || 0));
  const diff = Math.atan2(Math.sin(bearing - (player.yaw || 0)), Math.cos(bearing - (player.yaw || 0)));
  return Math.abs(diff) <= SABER_GUARD_CONE;
}

/** Ignition curve: easeOutCubic over [0,1] — the blade's
 *  rendered length as it extends (same film behaviour the
 *  star-wars saber state machine uses). */
export function saberIgnitionEase(t) {
  const c = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  return 1 - Math.pow(1 - c, 3);
}
