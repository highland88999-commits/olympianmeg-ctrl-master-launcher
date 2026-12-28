// lib/alien-predator/hunt.js — ROUND 2 three-way hunt core (pure).
//
// Merlin, Dec 15: "Aliens hunt predators, predators hunt aliens and
// both of them hunt you." This module is the shared brain the three
// worlds tick: faction targeting with aggro switching, honour-aware
// predator prey choice, pack probing, senses that cancel (cloak does
// not fool a xeno; a xeno has no heat signature for thermal), acid
// as the equaliser, movie-translated motion numbers, portal glow
// law, INFO-panel gating, and the backpack-weapon combat profile.
// No three, no React, no browser APIs: node-testable.
//
// Every number here is DERIVED (game translation of described film
// behaviour, see MOTION-RESEARCH) and gathered in HUNT_NUMBERS for
// Merlin's correction. Nothing here is a price, cap or economy rule.

import { clamp, clamp01, dist2d } from './shared.js';
import { saberBladeMetres, saberDesignOrDefault } from '../saber-forge/saber-forge.js';
import {
  EXCALIBUR_LIGHTNING_CONE_RAD,
  EXCALIBUR_LIGHTNING_RANGE_M,
  excaliburDamage,
  isExcaliburEntry,
} from '../excalibur/core.js';

export const HUNT_NUMBERS = {
  // Faction combat (derived).
  xenoClawDamage: 22,
  xenoClawCooldown: 1.3,
  xenoClawRange: 2.2,
  xenoTailDamage: 26,
  xenoTailRange: 2.8,
  xenoTailCooldown: 3.0,
  xenoTailWindup: 0.35, // coil before the thrust
  innerJawDamage: 58,
  innerJawRange: 1.2, // execution only, prey pinned/close
  innerJawCooldown: 3.2,
  hissSeconds: 0.9, // rise + hiss, then drop and charge
  dragSpeed: 1.5, // drag-don't-kill toward hive/vent
  predatorBladeDamage: 24,
  predatorBladeCooldown: 1.4,
  predatorBladeRange: 3.1,
  predatorCasterDamage: 40,
  predatorCasterRange: 34,
  predatorCasterLockSeconds: 1.1, // tri-dot convergence 0.6-1.2
  predatorCasterCooldown: 6.0,
  acidSplashDamage: 12, // close xeno kills/wounds splash the killer
  acidSplashRadius: 3.2,
  trophyRitualSeconds: 3.6, // vulnerable post-kill ritual window
  roarSeconds: 1.8,
  aggroSwitchMargin: 12, // hysteresis: new prey must win by this
  lastHurtBonus: 70, // who hurt me last outranks almost everything
  // Senses cancel (derived).
  thermalHumanRange: 46,
  thermalXenoRange: 8, // no heat signature: thermal is near-blind
  predatorSightRange: 30, // eyes / EM alien-vision still work
  xenoSenseRange: 34, // pheromone sense: cloak is no hiding place
  // Cloak shimmer by speed (derived): still / moving / fast.
  cloakOpacityStill: 0.08,
  cloakOpacityMoving: 0.22,
  cloakOpacityFast: 0.4,
  cloakFlickerOpacity: 0.65, // water / damage spark bursts
  // Motion translation (derived from MOTION-RESEARCH tables).
  xenoStalkSpeed: 1.3, // mantis glide, upright
  xenoProwlSpeed: 1.9, // quadruped prowl
  xenoSprintSpeed: 6.4, // hunched quad sprint burst
  xenoCeilingSpeed: 3.1,
  predatorStalkSpeed: 1.5, // heavy deliberate stalk
  predatorRunSpeed: 5.6,
  predatorLeapSpeed: 8.5,
  // Portal glow law (derived): floor near, max far so the door
  // reads across the room; nothing fully dark, ever.
  portalGlowFloor: 0.55,
  portalGlowMax: 1.6,
  portalGlowFarMetres: 55,
  portalPulseHz: 0.45,
  // INFO gating (house 7-second rule).
  infoFadeMs: 7000,
};

/** Species a hunter will attack at all. Same species: never. */
export function isPreySpecies(hunterSpecies, candidateSpecies) {
  if (!hunterSpecies || !candidateSpecies) return false;
  if (hunterSpecies === candidateSpecies) return false;
  if (hunterSpecies === 'alien') return candidateSpecies === 'predator' || candidateSpecies === 'human';
  if (hunterSpecies === 'predator') return candidateSpecies === 'alien' || candidateSpecies === 'human';
  return false;
}

/**
 * Can the hunter sense this candidate at all?
 * - Xeno sense ignores cloak entirely (pheromone/enhanced senses).
 * - Predator thermal is near-blind to xenos (no heat signature);
 *   eyes/EM vision still find them inside sight range. Mud hides
 *   a human's heat from thermal.
 * opts: { thermalOnly } — a pure thermal scan (mask mode) vs the
 * hunter's full senses while moving through the world.
 */
export function canSense(hunter, candidate, opts = {}) {
  if (!hunter || !candidate || candidate.health <= 0) return false;
  if (!isPreySpecies(hunter.species, candidate.species)) return false;
  const d = dist2d(hunter, candidate);
  if (hunter.species === 'alien') {
    // Cloak deliberately not consulted: it does not fool a xeno.
    return d <= HUNT_NUMBERS.xenoSenseRange || candidate.lastHurtBy === hunter.id;
  }
  // Predator.
  if (candidate.species === 'alien') {
    if (opts.thermalOnly) return d <= HUNT_NUMBERS.thermalXenoRange;
    return d <= HUNT_NUMBERS.predatorSightRange || candidate.lastHurtBy === hunter.id;
  }
  if (opts.thermalOnly) {
    if (candidate.mud) return false;
    return d <= HUNT_NUMBERS.thermalHumanRange;
  }
  const detect = candidate.cloaked ? 9 : HUNT_NUMBERS.predatorSightRange;
  return d <= detect || candidate.lastHurtBy === hunter.id;
}

/**
 * Score one candidate for one hunter. Higher = hunted first.
 * - Predator honour: xeno is the ultimate prey; armed/worthy human
 *   next; unarmed human is ignored (score -Infinity) unless they
 *   hurt the hunter last — then they have made themselves worthy.
 * - Xeno: predator is the threat to swarm, human is host/prey;
 *   nearest and wounded rise; a wounded human is drag material.
 * - Who hurt me last dominates for both species.
 * Returns -Infinity for "will not hunt this".
 */
export function preyScore(hunter, candidate, opts = {}) {
  if (!canSense(hunter, candidate, opts)) return -Infinity;
  const d = dist2d(hunter, candidate);
  const hurtMe = candidate.id && hunter.lastHurtBy === candidate.id;
  let score = 0;
  if (hunter.species === 'predator') {
    if (candidate.species === 'alien') score += 90; // ultimate prey
    else if (candidate.armed || candidate.worthy) score += 62;
    else if (hurtMe) score += 45; // attacked us: now worthy
    else return -Infinity; // honour: unarmed prey is walked past
    // Strongest worthy prey first (threat/health read).
    score += clamp((candidate.threat ?? candidate.maxHealth ?? 100) / 10, 0, 22);
    if (candidate.id === 'queen') score += 8; // the final test, after her drones
  } else {
    // Alien.
    if (candidate.species === 'predator') score += 72; // swarm the threat
    else score += 56; // host / prey
    if (candidate.species === 'human'
      && candidate.health < (candidate.maxHealth ?? 100) * 0.45) {
      score += 16; // wounded host: drag, don't kill
    }
    if (candidate.carrying) score += 10; // carrying something of ours
    // Trophy ritual / roar is the vulnerable window: swarm it.
    if (candidate.state === 'trophy' || candidate.state === 'roar') score += 26;
    if (candidate.state === 'aim' || candidate.state === 'warn') score += 10;
  }
  score += clamp(30 - d, 0, 30); // nearest rises
  if (candidate.health < (candidate.maxHealth ?? 100) * 0.35) score += 10; // finishable
  if (hurtMe) score += HUNT_NUMBERS.lastHurtBonus;
  if (opts.currentTargetId && candidate.id === opts.currentTargetId) {
    score += HUNT_NUMBERS.aggroSwitchMargin; // stickiness / hysteresis
  }
  return score;
}

/**
 * Pick the hunter's target from candidates (each {id, species, x, z,
 * health, ...}). Returns { target, score, reason } or null.
 * Aggro switching: the current target keeps a hysteresis bonus, so
 * a marginally nearer body does not steal the hunt — but whoever
 * hurt the hunter last breaks through immediately.
 */
export function chooseTarget(hunter, candidates, opts = {}) {
  let best = null;
  for (const candidate of candidates || []) {
    if (!candidate || candidate.id === hunter.id) continue;
    const score = preyScore(hunter, candidate, opts);
    if (!Number.isFinite(score)) continue;
    if (!best || score > best.score) {
      const hurtMe = hunter.lastHurtBy && hunter.lastHurtBy === candidate.id;
      best = {
        target: candidate,
        score,
        reason: hurtMe ? 'hurt-me-last'
          : hunter.species === 'predator' && candidate.species === 'alien' ? 'ultimate-prey'
            : hunter.species === 'alien' && candidate.species === 'predator' ? 'swarm-the-threat'
              : candidate.armed || candidate.worthy ? 'worthy-prey' : 'nearest-prey',
      };
    }
  }
  return best;
}

/**
 * Pack probing: each xeno in a pack takes a different approach lane
 * around the target (flank offsets by pack index), so the pack
 * tests the perimeter instead of queueing in a line. Returns the
 * approach point; inside strike range the lane collapses to the
 * target itself.
 */
export function packApproachPoint(xeno, target, packIndex = 0, packSize = 1) {
  if (!target) return null;
  const d = dist2d(xeno, target);
  if (packSize <= 1 || d < 6) return { x: target.x, z: target.z };
  const lane = ((packIndex % 5) - 2) * 0.55; // radians of flank
  const base = Math.atan2(xeno.x - target.x, xeno.z - target.z);
  const ring = clamp(d * 0.55, 4.5, 9);
  return {
    x: target.x + Math.sin(base + lane) * ring,
    z: target.z + Math.cos(base + lane) * ring,
  };
}

/** Cloak opacity by speed + flicker (water/damage). 0 = solid. */
export function cloakOpacity(speed = 0, flicker = 0) {
  const s = Math.abs(speed);
  const base = s < 0.25 ? HUNT_NUMBERS.cloakOpacityStill
    : s < 4 ? HUNT_NUMBERS.cloakOpacityMoving
      : HUNT_NUMBERS.cloakOpacityFast;
  return clamp01(base + clamp01(flicker) * (HUNT_NUMBERS.cloakFlickerOpacity - base));
}

/**
 * Movie-translated motion read for one creature this tick. Pure:
 * the scene interpolates root pitch/height and the pose driver
 * poses bones; logic owns gait/state. Numbers derived.
 */
export function motionFor(species, entity = {}, targetDist = Infinity) {
  const state = entity.state || 'idle';
  const speed = Math.abs(entity.speed ?? (entity.moving ? 2 : 0));
  if (species === 'alien') {
    if (state === 'hiss') {
      return { gait: 'hiss-rise', pose: 'alien-queen-call', spinePitchDeg: 4, heightScale: 1.12, tailSwayHz: 0.4, tailCurl: 1, headScanDeg: 8, speed: 0 };
    }
    if (entity.surface === 'ceiling' || entity.surface === 'wall') {
      return { gait: 'ceiling-crawl', pose: 'alien-ceiling-crawl', spinePitchDeg: 70, heightScale: 0.9, tailSwayHz: 0.2, tailCurl: 0.3, headScanDeg: 30, speed: HUNT_NUMBERS.xenoCeilingSpeed };
    }
    if (state === 'stalk' || state === 'probe' || state === 'dormant') {
      // 1979 mantis stalk: upright, slow glide, freeze stillness.
      const frozen = state === 'dormant' || speed < 0.1;
      return {
        gait: frozen ? 'freeze' : 'mantis-stalk',
        pose: frozen ? 'alien-freeze' : 'alien-stalk',
        spinePitchDeg: frozen ? 14 : 32, heightScale: frozen ? 1.05 : 0.98,
        tailSwayHz: 0.4, tailCurl: 0.55, headScanDeg: 35,
        speed: HUNT_NUMBERS.xenoStalkSpeed,
      };
    }
    if (state === 'drag') {
      return { gait: 'drag', pose: 'alien-drag', spinePitchDeg: 48, heightScale: 0.92, tailSwayHz: 0.35, tailCurl: 0.4, headScanDeg: 40, speed: HUNT_NUMBERS.dragSpeed };
    }
    if (state === 'retreat' || state === 'wounded') {
      return { gait: 'quad-sprint', pose: 'alien-retreat', spinePitchDeg: 72, heightScale: 0.86, tailSwayHz: 2.0, tailCurl: 0.15, headScanDeg: 12, speed: HUNT_NUMBERS.xenoSprintSpeed };
    }
    // Hunt: hunched quadruped sprint, tail streams as counterweight.
    return {
      gait: targetDist < 7 ? 'quad-sprint' : 'quad-prowl',
      pose: 'alien-skitter', spinePitchDeg: targetDist < 7 ? 76 : 62,
      heightScale: 0.88, tailSwayHz: targetDist < 7 ? 2.1 : 1.2,
      tailCurl: 0.2, headScanDeg: 16,
      speed: targetDist < 7 ? HUNT_NUMBERS.xenoSprintSpeed : HUNT_NUMBERS.xenoProwlSpeed * 2,
    };
  }
  // Predator: heavy, deliberate; stillness then explosion.
  if (state === 'trophy' || state === 'roar') {
    return { gait: state, pose: state === 'trophy' ? 'predator-trophy' : 'predator-roar', spinePitchDeg: -8, heightScale: 1.06, dreadSwayHz: 0.5, headCockDeg: 24, speed: 0 };
  }
  if (state === 'perch' || state === 'observe' || state === 'scan') {
    return { gait: 'perch', pose: state === 'scan' ? 'predator-thermal-scan' : 'predator-perch', spinePitchDeg: 18, heightScale: 0.9, dreadSwayHz: 0.2, headCockDeg: 28, speed: 0 };
  }
  if (state === 'aim' || state === 'warn') {
    return { gait: 'caster-aim', pose: 'predator-cannon-aim', spinePitchDeg: 14, heightScale: 0.96, dreadSwayHz: 0.25, headCockDeg: 10, speed: 0 };
  }
  if (state === 'leap') {
    return { gait: 'leap', pose: 'predator-blade', spinePitchDeg: 24, heightScale: 0.94, dreadSwayHz: 1.4, headCockDeg: 6, speed: HUNT_NUMBERS.predatorLeapSpeed };
  }
  if (state === 'strike' || state === 'duel') {
    return { gait: 'blade-strike', pose: 'predator-blade', spinePitchDeg: 20, heightScale: 0.97, dreadSwayHz: 0.9, headCockDeg: 8, speed: HUNT_NUMBERS.predatorStalkSpeed };
  }
  return {
    gait: speed > 3.4 ? 'power-run' : 'deliberate-stalk',
    pose: entity.cloak > 0.02 && speed < 0.25 ? 'predator-cloak-still' : 'walk',
    spinePitchDeg: speed > 3.4 ? 12 : 16, heightScale: 0.98,
    dreadSwayHz: speed > 3.4 ? 1.1 : 0.35, headCockDeg: 22,
    speed: speed > 3.4 ? HUNT_NUMBERS.predatorRunSpeed : HUNT_NUMBERS.predatorStalkSpeed,
  };
}

/**
 * Portal glow (house glow law): brightness ramps floor -> max as
 * the viewer pulls away, so the door reads across the room and
 * nothing is ever fully dark. Pulse/shimmer rides on top.
 * Returns { intensity, opacity, pulse } for the scene to apply.
 */
export function portalGlow(distance = 0, t = 0) {
  const ramp = clamp01(Math.max(0, distance) / HUNT_NUMBERS.portalGlowFarMetres);
  const pulse = 0.5 + 0.5 * Math.sin(t * HUNT_NUMBERS.portalPulseHz * Math.PI * 2);
  const base = HUNT_NUMBERS.portalGlowFloor
    + (HUNT_NUMBERS.portalGlowMax - HUNT_NUMBERS.portalGlowFloor) * ramp;
  return {
    intensity: base * (0.88 + pulse * 0.24),
    opacity: clamp01(0.34 + ramp * 0.3 + pulse * 0.1),
    pulse,
    ramp,
  };
}

/**
 * INFO gating (Perfect Storm pattern, Merlin Dec 15: "make sure
 * any text is tied to the info screen"): all status/objective/log
 * text shows only while INFO is up — on load, fading after 7 s,
 * INFO orb toggles it back / away. Briefing/outcome own the
 * screen regardless (hudLive false hides everything).
 */
export function infoVisible({ now = 0, shownAt = 0, pinned = false, hidden = false, hudLive = true } = {}) {
  if (!hudLive || hidden) return false;
  if (pinned) return true;
  return now - shownAt < HUNT_NUMBERS.infoFadeMs;
}

/** Toggle INFO: tap INFO shows (pinned), tap again hides. */
export function nextInfoState(current, now = 0) {
  const visible = infoVisible({ ...current, now });
  if (visible) return { shownAt: current.shownAt || now, pinned: false, hidden: true };
  return { shownAt: now, pinned: true, hidden: false };
}

const CLASS_RANGE = {
  firearm: 38, bow: 30, spear: 4.4, blade: 3.2, blunt: 3.0,
  cane: 3.0, staff: 3.6, saber: 3.4,
};
const CLASS_CONE = {
  firearm: 0.5, bow: 0.42, spear: 0.7, blade: 0.85, blunt: 0.9,
  cane: 0.9, staff: 0.85, saber: 0.85,
};
const MELEE_CLASSES = ['blade', 'blunt', 'spear', 'staff', 'cane', 'saber'];
const RETICLE_BY_CLASS_LOCAL = {
  firearm: 'crosshair', bow: 'chevron', spear: 'chevron',
  blade: 'dot', blunt: 'dot', cane: 'dot', staff: 'dot', saber: 'dot',
};

/**
 * Backpack weapon -> hunt-world combat profile. The equipped
 * weapon arms its hand: ranged classes modify FIRE (range/cone by
 * class, reticle law), melee classes turn FIRE/BLADE into a close
 * strike (no ammo spent). Damage is the weapon's own rating when
 * it carries one (house equippedDamageForSlot pattern), else the
 * world's native number. No weapon equipped: native profile.
 * entry: { name, meta: { weaponClass, damage, reticle } } | null.
 */
export function backpackWeaponProfile(entry, native = {}) {
  const nativeDamage = native.damage ?? 34;
  const nativeRange = native.range ?? 34;
  const nativeCone = native.cone ?? 0.5;
  if (!entry || (entry.kind !== 'weapon' && entry.kind !== 'flaming-chain' && entry.kind !== 'medusa-head')) {
    return {
      equipped: false, name: null, weaponClass: null, hand: null,
      damage: nativeDamage, range: nativeRange, cone: nativeCone,
      reticle: 'crosshair', spendsAmmo: true, lightning: false,
      bladeColour: null, bladeLengthM: null,
    };
  }
  const weaponClass = entry.kind === 'flaming-chain'
    ? 'chain'
    : entry.kind === 'medusa-head'
      ? 'medusa'
      : ((entry.meta && entry.meta.weaponClass) || 'blade');
  // FLAMING CHAIN HELD (Merlin, Dec 27 2026): equipped, ATTACK /
  // FIRE throws the chain — permanent/endless, 300 m, wraps 3
  // turns, pull burns to the Lake of Fire (lib/ghost-rider/
  // chain.js). No ammo, no generic swing damage: the throw IS
  // the attack, so damage reads 0 here and hosts key on
  // profile.chain to run the throw/pull instead of a strike.
  if (weaponClass === 'chain') {
    return {
      equipped: true,
      name: entry.name || 'Flaming Chain',
      weaponClass,
      hand: 'secondary',
      damage: 0,
      utility: true,
      chain: true,
      secondary: true,
      range: 300,
      cone: 0.52,
      reticle: 'chevron',
      spendsAmmo: false,
      lightning: false,
      bladeColour: null,
      bladeLengthM: null,
    };
  }
  // MEDUSA'S HEAD SECONDARY (Merlin, Dec 27 2026): secondary
  // fire is the gaze — 300 m (same reach as the chain,
  // Merlin Dec 28; up to five statues one hit), ±24° cone
  // (lib/nether-realm/medusa.js law), permanent, no ammo,
  // no generic
  // damage: petrify IS the attack. Hosts key on profile.medusa.
  if (weaponClass === 'medusa') {
    return {
      equipped: true,
      name: entry.name || "Medusa's Head",
      weaponClass,
      hand: 'secondary',
      damage: 0,
      utility: true,
      medusa: true,
      secondary: true,
      range: 300,
      cone: 0.42,
      reticle: 'crosshair',
      spendsAmmo: false,
      lightning: false,
      bladeColour: null,
      bladeLengthM: null,
    };
  }
  // EXCALIBUR (Merlin, Dec 19 2026): the sword from the stone is a
  // blade that fights at distance — 300% damage (exactly 3x this
  // realm's base/native damage, whatever realm hosts the ATTACK
  // orb) and a lightning bolt instead of a swing, so it arms the
  // ranged hand, spends no ammo (the storm is endless), and aims
  // down a crosshair. One bridge, every realm inherits it.
  if (isExcaliburEntry(entry)) {
    return {
      equipped: true,
      name: entry.name || 'Excalibur',
      weaponClass,
      hand: 'ranged',
      damage: excaliburDamage(nativeDamage),
      range: EXCALIBUR_LIGHTNING_RANGE_M,
      cone: EXCALIBUR_LIGHTNING_CONE_RAD,
      reticle: 'crosshair',
      spendsAmmo: false,
      lightning: true,
      bladeColour: null,
      bladeLengthM: null,
    };
  }
  const hand = MELEE_CLASSES.includes(weaponClass) ? 'melee' : 'ranged';
  const rated = Math.floor(Number(entry.meta && entry.meta.damage));
  // Utility weapons (portal gun, damage 0): zero is the rating,
  // not a missing one — equipping it must never fire the native
  // blaster's damage (damage-law audit Dec 20). No ammo either.
  const utility = Number.isFinite(rated) && rated === 0;
  const reticle = entry.meta && entry.meta.reticle && entry.meta.reticle.style
    ? entry.meta.reticle.style
    : (RETICLE_BY_CLASS_LOCAL[weaponClass] || 'crosshair');
  // A saber fights as the one its bearer built (Dec 15, 2026):
  // blade colour for the slash arc, and reach that follows the
  // blade length a little (derived: +/-0.8 m of reach per metre
  // of blade off standard; standard keeps the class range).
  const saberDesign = weaponClass === 'saber' ? saberDesignOrDefault(entry) : null;
  const bladeLengthM = saberDesign ? saberBladeMetres(saberDesign) : null;
  const classRange = CLASS_RANGE[weaponClass] ?? nativeRange;
  return {
    equipped: true,
    name: entry.name || 'Backpack weapon',
    weaponClass,
    hand,
    damage: utility ? 0 : (Number.isFinite(rated) && rated > 0 ? rated : nativeDamage),
    utility,
    range: bladeLengthM ? classRange + (bladeLengthM - 1.02) * 0.8 : classRange,
    cone: CLASS_CONE[weaponClass] ?? nativeCone,
    reticle,
    spendsAmmo: hand === 'ranged' && !utility,
    lightning: false,
    bladeColour: saberDesign ? saberDesign.bladeColour : null,
    bladeLengthM,
  };
}
