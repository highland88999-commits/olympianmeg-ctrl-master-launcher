// lib/combat/creature-vitals.js — realistic creature health +
// shields, every realm (Merlin Dec 21 2026: "Assign realistic
// health+shields all creatures all realms species/size/tier law,
// HUD bars, damage/death/respawn, Sentinel dragons invulnerable
// exception, companions").
//
// One law: a creature's pools come from its SPECIES (real-world
// toughness at reference size), scaled by its actual SIZE, floored
// by its TIER (lib/combat/damage-law.js ENEMY_TIERS). Shields are
// not magic on everything: only armoured/hide/scale species and
// boss/apex tiers carry one, as a fraction of health, regenerating
// after 6 s without damage (same shape as the player universal
// shield). Sentinel dragons are the ONE invulnerable exception
// (Merlin Dec 20: "Sentinel dragons take no damage").
// All numbers DERIVED for Merlin to ratify/retune in this file.
import { ENEMY_TIERS } from './damage-law.js';
import { reportContactHole, globalContactHoles } from './contact-holes.js';
import {
  clearElementalEffects, tickElementalEffects,
} from './elemental-effects.js';

// species: { hp at refLengthM, shieldFrac (0 = no shield) }
export const SPECIES_VITALS = Object.freeze({
  insect:        { hp: 2,   refLengthM: 0.05, shieldFrac: 0 },
  'small-bird':  { hp: 6,   refLengthM: 0.2,  shieldFrac: 0 },
  rat:           { hp: 10,  refLengthM: 0.25, shieldFrac: 0 },
  rabbit:        { hp: 16,  refLengthM: 0.4,  shieldFrac: 0 },
  cat:           { hp: 26,  refLengthM: 0.5,  shieldFrac: 0 },
  dog:           { hp: 42,  refLengthM: 0.8,  shieldFrac: 0 },
  human:         { hp: 60,  refLengthM: 1.75, shieldFrac: 0 },
  zombie:        { hp: 70,  refLengthM: 1.75, shieldFrac: 0 },
  wolf:          { hp: 64,  refLengthM: 1.1,  shieldFrac: 0 },
  deer:          { hp: 84,  refLengthM: 1.6,  shieldFrac: 0 },
  orc:           { hp: 80,  refLengthM: 1.9,  shieldFrac: 0.1 },
  horse:         { hp: 150, refLengthM: 2.4,  shieldFrac: 0 },
  lion:          { hp: 180, refLengthM: 2.1,  shieldFrac: 0 },
  bear:          { hp: 240, refLengthM: 2.2,  shieldFrac: 0.1 },
  elephant:      { hp: 620, refLengthM: 5.5,  shieldFrac: 0.15 },
  turtle:        { hp: 60,  refLengthM: 0.8,  shieldFrac: 0.6 },
  crab:          { hp: 30,  refLengthM: 0.4,  shieldFrac: 0.5 },
  raptor:        { hp: 95,  refLengthM: 2.0,  shieldFrac: 0 },
  't-rex':       { hp: 480, refLengthM: 12,   shieldFrac: 0.15 },
  triceratops:   { hp: 360, refLengthM: 8,    shieldFrac: 0.35 },
  ankylosaurus:  { hp: 380, refLengthM: 7,    shieldFrac: 0.5 },
  stegosaurus:   { hp: 340, refLengthM: 9,    shieldFrac: 0.25 },
  brachiosaurus: { hp: 700, refLengthM: 22,   shieldFrac: 0.1 },
  dragon:        { hp: 720, refLengthM: 15,   shieldFrac: 0.4 },
  'fell-beast':  { hp: 560, refLengthM: 12,   shieldFrac: 0.3 },
  alien:         { hp: 110, refLengthM: 2.4,  shieldFrac: 0.1 },
  predator:      { hp: 220, refLengthM: 2.3,  shieldFrac: 0.35 },
  demon:         { hp: 200, refLengthM: 2.4,  shieldFrac: 0.25 },
  demogorgon:    { hp: 220, refLengthM: 2.7, shieldFrac: 0.25 },
  golem:         { hp: 420, refLengthM: 3.5,  shieldFrac: 0.5 },
  robot:         { hp: 140, refLengthM: 1.9,  shieldFrac: 0.3 },
});
export const TIER_SHIELD_FRAC = Object.freeze({
  trash: 0, standard: 0, sturdy: 0.1, heavy: 0.2, boss: 0.35, apex: 0.5,
});
export const CREATURE_SHIELD_REGEN_DELAY_MS = 6000; // derived
export const CREATURE_SHIELD_REGEN_FRAC_PER_SEC = 0.08; // derived: 8% of max/s

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function normalizeSpecies(species) {
  const s = String(species || '').toLowerCase().trim().replace(/[\s_]+/g, '-');
  if (SPECIES_VITALS[s]) return s;
  if (/tyrannosaurus|trex/.test(s)) return 't-rex';
  if (/velociraptor|raptor/.test(s)) return 'raptor';
  if (/dragon|wyvern/.test(s)) return 'dragon';
  if (/zombie|undead|shade|wraith/.test(s)) return 'zombie';
  if (/orc|goblin|uruk/.test(s)) return 'orc';
  if (/human|warrior|soldier|pedestrian|resident|villager|knight|raider|bot/.test(s)) return 'human';
  if (/wolf|warg/.test(s)) return 'wolf';
  if (/bear/.test(s)) return 'bear';
  if (/horse|pony/.test(s)) return 'horse';
  if (/alien|xenomorph|drone/.test(s)) return 'alien';
  if (/predator|yautja/.test(s)) return 'predator';
  if (/demon|balrog|anubis/.test(s)) return 'demon';
  if (/golem|statue|construct/.test(s)) return 'golem';
  if (/robot|android|mech|sentinel-bot/.test(s)) return 'robot';
  return 'human';
}
/**
 * Pools for one creature. sizeM = actual body length/height in
 * metres (companion raptor 1.5 m, companion T-Rex 1.0 m — Merlin's
 * size law — so companions are honestly frailer than wild adults).
 * tier floors health at the damage-law tier and adds tier shield.
 * sentinel:true = invulnerable exception (Sentinel dragons only).
 */
export function creatureVitalsFor({ species, sizeM, tier, sentinel = false } = {}) {
  const key = normalizeSpecies(species);
  const def = SPECIES_VITALS[key];
  const size = Number.isFinite(sizeM) && sizeM > 0 ? sizeM : def.refLengthM;
  // Mass-ish scaling: area law, clamped so babies/giants stay sane.
  const scale = clamp((size / def.refLengthM) ** 2, 0.2, 4);
  let maxHp = Math.max(1, Math.round(def.hp * scale));
  const tierDef = tier && ENEMY_TIERS[tier];
  if (tierDef) maxHp = Math.max(maxHp, tierDef.hp);
  const shieldFrac = Math.max(def.shieldFrac, tier ? (TIER_SHIELD_FRAC[tier] || 0) : 0);
  const maxShield = Math.round(maxHp * shieldFrac);
  return {
    species: key, tier: tier || null,
    hp: maxHp, maxHp, shield: maxShield, maxShield,
    invulnerable: !!sentinel, dead: false, lastDamageAt: 0,
  };
}
/** Shield-first creature damage. Mutates c (host owns the object).
 *  opts.bypassShield: venom in the blood — poison ticks take
 *  HEALTH directly (Merlin: "poison slowly takes health").
 *  opts.shieldMult: acid melt deals double against shields. */
export function damageCreature(c, amount, now = Date.now(), contact = null, opts = {}) {
  // Stone takes no damage and never re-dies (Merlin Dec 28:
  // a petrified statue stays lifeless — lib/combat/medusa-gaze.js).
  if (!c || c.dead || c.petrified) return { dead: true, absorbed: 0, hpDamage: 0, invulnerable: false, petrified: !!(c && c.petrified) };
  if (c.invulnerable) return { dead: false, absorbed: 0, hpDamage: 0, invulnerable: true };
  const dmg = Math.max(0, Number(amount) || 0);
  const shieldMult = Math.max(1, Number(opts.shieldMult) || 1);
  const absorbed = opts.bypassShield
    ? 0
    : Math.min((c.shield || 0) / shieldMult, dmg);
  c.shield = Math.max(0, (c.shield || 0) - absorbed * shieldMult);
  const hpDamage = dmg - absorbed;
  c.hp = Math.max(0, c.hp - hpDamage);
  if (dmg > 0) c.lastDamageAt = now;
  c.dead = c.hp <= 0;
  // Contact hole in the creature (Merlin Dec 21): shield-absorbed
  // hits leave no body hole; health damage does, and healing /
  // regeneration closes it via updateTargetHealth below.
  if (hpDamage > 0 && contact && (contact.point || contact.anchor)) {
    reportContactHole({
      kind: 'body', weaponClass: contact.weaponClass || 'firearm',
      damage: dmg, hpDamage, hpAfter: c.hp, maxHp: c.maxHp,
      point: contact.point || null, normal: contact.normal || null,
      targetId: contact.targetId || c.id || null, realm: contact.realm || null,
      anchor: contact.anchor || null, offset: contact.offset || null, now,
    });
  } else if (c.id) {
    globalContactHoles.updateTargetHealth(c.id, c.hp, c.maxHp);
  }
  return { dead: c.dead, absorbed, hpDamage, invulnerable: false };
}
export function healCreature(c, amount) {
  if (!c || c.dead || c.petrified) return 0; // stone does not heal
  const before = c.hp;
  c.hp = Math.min(c.maxHp, c.hp + Math.max(0, Number(amount) || 0));
  if (c.id) globalContactHoles.updateTargetHealth(c.id, c.hp, c.maxHp);
  return c.hp - before;
}
/** Shield regen after the delay; health never auto-regens.
 *  Elemental effects tick here too (Merlin Dec 23 2026):
 *  poison slowly takes health one venom tick per second, fire
 *  burns, acid melts shields — every realm that ticks its
 *  creatures drains honestly. Events land on
 *  c.lastElementalEvents for HUDs; death by drain sets dead. */
export function tickCreature(c, dtSec, now = Date.now()) {
  if (!c || c.dead || c.petrified) return c; // no venom/burn/regen on stone
  const events = tickElementalEffects(c, now);
  c.lastElementalEvents = events;
  for (const ev of events) {
    if (ev.damage > 0 && !c.dead) {
      damageCreature(c, ev.damage, now, null, {
        bypassShield: ev.bypassShield, shieldMult: ev.shieldMult,
      });
    }
  }
  if (c.dead || !c.maxShield) return c;
  if (now - (c.lastDamageAt || 0) >= CREATURE_SHIELD_REGEN_DELAY_MS) {
    c.shield = Math.min(c.maxShield,
      (c.shield || 0) + c.maxShield * CREATURE_SHIELD_REGEN_FRAC_PER_SEC * Math.max(0, dtSec || 0));
  }
  return c;
}
/** Respawn: pools refilled, same species/size/tier law. */
export function respawnCreature(c) {
  if (!c) return c;
  c.hp = c.maxHp; c.shield = c.maxShield; c.dead = false; c.lastDamageAt = 0;
  // A respawn that DOES happen (host-scheduled for ordinary
  // deaths) stands clean — never a living statue. Gaze deaths
  // schedule no respawn at all (medusa-gaze.js).
  c.petrified = false; c.statue = false; c.petrifiedAt = 0;
  c.statuePos = null; c.statueHeading = null; c.engaged = false;
  clearElementalEffects(c); // respawn stands clean, no venom carried over
  c.lastElementalEvents = [];
  if (c.id) globalContactHoles.updateTargetHealth(c.id, c.hp, c.maxHp); // holes closed
  return c;
}
/** HUD bar fractions (0..1) for DOM bars and 3D sprite bars alike. */
export function creatureBarFractions(c) {
  if (!c) return { hpFrac: 0, shieldFrac: 0 };
  return {
    hpFrac: c.maxHp > 0 ? clamp(c.hp / c.maxHp, 0, 1) : 0,
    shieldFrac: c.maxShield > 0 ? clamp((c.shield || 0) / c.maxShield, 0, 1) : 0,
  };
}
