// lib/combat/weapon-fire.js — PROJECTILE TRUTH (Merlin, Dec 28
// 2026: "projectiles barrel/bow direction, all weapon logic
// sound" + "recoil up a bit, not down a lot. Apply all
// projectile weapons").
//
// One pure law every host reads, so a shot can never again:
//   - spawn at the walker's chest centre (old combatShotOrigin
//     was player + 1.45 m, dead centre — bullets left the sternum,
//     arrows left the ribs, neither left the barrel/bow);
//   - fly a direction the aim never chose (flat heading-only
//     endpoints ignored pitch; a zero direction fell back to
//     world -Z, sideways/backwards whenever the walker faced
//     anywhere else);
//   - recoil DOWN a lot (pose-driver kicked the weapon arm
//     -0.38 rad ≈ 22° down, and only while walking — idle shots
//     did not recoil at all);
//   - fire silent (universal combat had no weapon sound at all;
//     only Enyo/Middle-earth/valhalla had their own).
//
// Heading space (the house convention, weapon-grip.js): forward
// is -Z, right is +X, up is +Y. Yaw forward is (-sin, -cos) —
// Blade Runner / Skyscraper / Middle-earth all agree. Pitch is
// positive looking UP (Enyo's recoilKick raises pitch).
//
// Derived numbers (builder derivations, Merlin to ratify):
// muzzle offsets measured off the NexusEngine WeaponModel
// variants, hand offset/height off the grip-attach carry, recoil
// magnitudes, and every synth sound spec. Firearm/native fire
// reuses the existing Enyo recordings (CC BY, credit in
// lib/enyo/sounds.js) — no new assets, no new cost.

/** Classes whose strike is a travelling projectile. Spear is
 *  here for its THROWN hand (cgi THROWN_SPEAR_FIRING); its melee
 *  thrust still swings. Portal is the Portal Gun bolt. */
export const PROJECTILE_CLASSES = Object.freeze([
  'firearm', 'native', 'bow', 'staff', 'portal', 'spear',
]);

export function isProjectileClass(weaponClass) {
  return PROJECTILE_CLASSES.includes(weaponClass);
}

/**
 * Where the projectile leaves the weapon, grip-local in heading
 * space (grip origin = fist centre, weapon-grip.js). Measured
 * off NexusEngine WeaponModel: firearm group z=-0.18, barrel
 * cylinder centre z=-0.38 length 0.30 → muzzle z=-0.71, y=0.22;
 * native blaster muzzle z=-0.55, y=0.20. Bow: the arrow leaves
 * the string at the grip, tip already past the limbs — spawn at
 * the bow centre a hand-span forward. Staff: blast leaves the
 * orb at the staff head. Spear (thrown): leaves the fist.
 * Melee classes return the grip — a swing arc starts in the hand.
 */
export const MUZZLE_LOCAL = Object.freeze({
  firearm: Object.freeze([0, 0.22, -0.71]),
  native: Object.freeze([0, 0.2, -0.55]),
  bow: Object.freeze([0, 0.02, -0.12]),
  staff: Object.freeze([0, 0.85, -0.05]),
  portal: Object.freeze([0, 0.18, -0.6]),
  spear: Object.freeze([0, 0.1, -0.3]),
});

export function muzzleLocalFor(weaponClass) {
  return MUZZLE_LOCAL[weaponClass] || Object.freeze([0, 0, -0.1]);
}

/** The carried fist in walker space (grip-attach carry: right
 *  hand, guard fold). Derived from the NexusEngine fallback
 *  offset [0.48, 1.05, -0.35] pulled to the posed carry. */
export const HAND_LOCAL = Object.freeze({ right: 0.42, height: 1.25, forward: 0.35 });

/** Aim direction from yaw + pitch. Never zero, never sideways:
 *  yaw 0 → -Z, pitch up tilts up, pitch is clamped so a shot
 *  can never loop backwards over the head. */
export function aimDirection(yaw = 0, pitch = 0) {
  const y = Number.isFinite(yaw) ? yaw : 0;
  const p = Math.max(-1.45, Math.min(1.45, Number.isFinite(pitch) ? pitch : 0));
  const cp = Math.cos(p);
  return { x: -Math.sin(y) * cp, y: Math.sin(p), z: -Math.cos(y) * cp };
}

/**
 * World-space spawn point at the barrel/bow tip: walker pos +
 * right-hand offset + muzzle offset, the forward reach tilted by
 * pitch so aiming up raises the muzzle with the barrel. This is
 * the point tracers/projectiles/flashes must start from — never
 * the chest centre.
 */
export function muzzleWorldOrigin({ player, yaw = 0, pitch = 0, weaponClass } = {}) {
  const px = player && Number.isFinite(player.x) ? player.x : 0;
  const py = player && Number.isFinite(player.y) ? player.y : 0;
  const pz = player && Number.isFinite(player.z) ? player.z : 0;
  const dir = aimDirection(yaw, 0);
  const right = { x: -dir.z, z: dir.x }; // heading-space +X in world
  const m = muzzleLocalFor(weaponClass);
  const reach = HAND_LOCAL.forward - m[2]; // muzzle z is negative-forward
  const p = Math.max(-1.45, Math.min(1.45, Number.isFinite(pitch) ? pitch : 0));
  return {
    x: px + right.x * (HAND_LOCAL.right + m[0]) + dir.x * reach * Math.cos(p),
    y: py + HAND_LOCAL.height + m[1] + reach * Math.sin(p),
    z: pz + right.z * (HAND_LOCAL.right + m[0]) + dir.z * reach * Math.cos(p),
  };
}

/** Point on the crosshair/aim ray at a distance: eye + aim x d.
 *  The eye is the camera aim origin (walker + eye height); the
 *  barrel sits off-axis, so shots CONVERGE onto this ray. */
export function aimRayPoint(eye, yaw = 0, pitch = 0, distanceM = 24) {
  const e = eye || { x: 0, y: 0, z: 0 };
  const d = aimDirection(yaw, pitch);
  const r = Number.isFinite(distanceM) && distanceM > 0 ? distanceM : 24;
  return { x: e.x + d.x * r, y: e.y + d.y * r, z: e.z + d.z * r };
}

/** Bullet endpoint: leaves the BARREL (muzzle) and lands exactly
 *  on the aim ray at the target/range distance — parallax
 *  converged, ADS and hip alike. Direction muzzle->endpoint is
 *  therefore where the player is aiming, from the barrel. */
export function convergedShotEndpoint({ eye, muzzle, yaw = 0, pitch = 0, distanceM = 24 } = {}) {
  return aimRayPoint(eye || muzzle, yaw, pitch, distanceM);
}

/** STRAIGHT OUT THE BARREL (Merlin Dec 29 late: "bullets still
 *  not flying straight out of guns"). Convergence angled every
 *  shot inward from the off-axis muzzle to the eye ray — visible
 *  bend at room range, never parallel to the barrel. Visual shot
 *  leaves the muzzle along AIM exactly: endpoint = origin +
 *  aim x distance, collinear at every range, ADS and hip. Hit
 *  picking still reads the crosshair ray (aimRayClosest). */
export function straightShotEndpoint({ muzzle, yaw = 0, pitch = 0, distanceM = 24 } = {}) {
  return shotEndpoint(muzzle, yaw, pitch, distanceM);
}

/** Quaternion [x,y,z,w] rotating cylinder +Y onto a shot
 *  direction. Old host Euler [0, atan2(dx,dz), PI/2] put the
 *  cylinder axis exactly PERPENDICULAR to the shot (dot 0 every
 *  yaw, pitch ignored) — the broadside tan bar. */
export function cylinderAxisQuaternion(dir) {
  const d = dir || { x: 0, y: 0, z: -1 };
  const len = Math.hypot(d.x || 0, d.y || 0, d.z || 0) || 1;
  const x = (d.x || 0) / len, y = (d.y || 0) / len, z = (d.z || 0) / len;
  const ax = z, ay = 0, az = -x;
  const w = 1 + y;
  if (w < 1e-6) return [1, 0, 0, 0];
  const qlen = Math.hypot(ax, ay, az, w) || 1;
  return [ax / qlen, ay / qlen, az / qlen, w / qlen];
}

/** Closest approach of a point to the aim ray: { along, miss }.
 *  along <= 0 is behind the eye; miss is metres off the crosshair. */
export function aimRayClosest(eye, yaw = 0, pitch = 0, point) {
  const e = eye || { x: 0, y: 0, z: 0 }; const p = point || e;
  const d = aimDirection(yaw, pitch);
  const vx = p.x - e.x, vy = p.y - e.y, vz = p.z - e.z;
  const along = vx * d.x + vy * d.y + vz * d.z;
  const cx = e.x + d.x * along, cy = e.y + d.y * along, cz = e.z + d.z * along;
  return { along, miss: Math.hypot(p.x - cx, p.y - cy, p.z - cz) };
}

/** ARROW LAW (Merlin Dec 29: "No arrows flying from bows").
 *  A bow shot is a real arrow travelling bowstring -> aim point,
 *  straight along the converged aim line, slower than a bullet
 *  so the eye can follow shaft/head/fletching. Speed derived,
 *  Merlin to ratify: 55 m/s, flight clamped 120-420 ms (the fx
 *  life) so a long shot still lands inside the effect window. */
export const ARROW_SPEED_MPS = 55;
export function arrowFxLaw(distanceM) {
  const d = Number.isFinite(distanceM) && distanceM > 0 ? distanceM : 1;
  const ms = Math.max(120, Math.min(420, (d / ARROW_SPEED_MPS) * 1000));
  return Object.freeze({ speedMps: ARROW_SPEED_MPS, durationMs: ms, distanceM: d });
}
export function arrowPoint(from, to, ageMs, law) {
  const f = from || [0, 0, 0]; const t = to || f;
  const dur = law && law.durationMs > 0 ? law.durationMs : 300;
  const k = Math.max(0, Math.min(1, (Number.isFinite(ageMs) ? ageMs : 0) / dur));
  return [f[0] + (t[0] - f[0]) * k, f[1] + (t[1] - f[1]) * k, f[2] + (t[2] - f[2]) * k];
}
/** Arrow orientation: yaw/pitch of the flight line, so the shaft
 *  points exactly where it flies (never sideways/backwards). */
export function arrowOrientation(from, to) {
  const f = from || [0, 0, 0]; const t = to || f;
  const dx = t[0] - f[0], dy = t[1] - f[1], dz = t[2] - f[2];
  const flat = Math.hypot(dx, dz);
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, flat || 1e-6) };
}

/** Where a shot that hits nothing ends: origin + aim × range.
 *  Pitch-true — aiming at the sky sends it at the sky. */
export function shotEndpoint(origin, yaw = 0, pitch = 0, rangeM = 24) {
  const o = origin || { x: 0, y: 0, z: 0 };
  const d = aimDirection(yaw, pitch);
  const r = Number.isFinite(rangeM) && rangeM > 0 ? rangeM : 24;
  return { x: o.x + d.x * r, y: o.y + d.y * r, z: o.z + d.z * r };
}

/**
 * RECOIL LAW (Merlin: "recoil up a bit, not down a lot").
 * Every projectile weapon kicks UP a little and settles back —
 * pitchUp is never negative at any age, for any class. Melee
 * classes return zero (a swing is not a recoil). Magnitudes
 * derived: firearm 0.12 rad ≈ 7°, bow barely a nudge.
 */
export const RECOIL_UP_RAD = Object.freeze({
  firearm: 0.12, native: 0.1, bow: 0.04, staff: 0.06, portal: 0.08, spear: 0.05,
});
export const RECOIL_SECONDS = 0.22;

export function recoilUpRadFor(weaponClass) {
  return RECOIL_UP_RAD[weaponClass] || 0;
}

/** Recoil envelope 0..1 at an age: rises fast, settles by
 *  RECOIL_SECONDS, never below zero (never a downward kick). */
export function recoilEnvelope(ageS) {
  const t = Number.isFinite(ageS) ? ageS / RECOIL_SECONDS : 1;
  if (t <= 0 || t >= 1) return 0;
  return Math.sin(t * Math.PI);
}

export function recoilPose(weaponClass, ageS) {
  const env = recoilEnvelope(ageS);
  return {
    pitchUp: recoilUpRadFor(weaponClass) * env,
    envelope: env,
  };
}

/**
 * SOUND LAW: every weapon class has a fire sound and a hit
 * sound. Firearm/native fire + hitmarker reuse the Enyo
 * recordings already in public/sounds/enyo/; everything else is
 * a synth spec the player (weapon-sound.js) renders with
 * WebAudio — no silent weapon, no new assets. Spec shape:
 * { sample } or { wave, from, to, seconds, gain, noise? }.
 * Derived specs, Merlin to ratify by ear.
 */
const SYNTH = (wave, from, to, seconds, gain, noise = false) =>
  Object.freeze({ wave, from, to, seconds, gain, noise });

export const WEAPON_SOUND = Object.freeze({
  firearm: Object.freeze({
    fire: Object.freeze({ sample: '/sounds/enyo/rifle-shot.mp3', gain: 0.9 }),
    hit: Object.freeze({ sample: '/sounds/enyo/hitmarker.mp3', gain: 0.7 }),
  }),
  native: Object.freeze({
    fire: Object.freeze({ sample: '/sounds/enyo/smg-shot.mp3', gain: 0.8 }),
    hit: Object.freeze({ sample: '/sounds/enyo/hitmarker.mp3', gain: 0.7 }),
  }),
  bow: Object.freeze({
    fire: SYNTH('triangle', 320, 90, 0.16, 0.5, true), // string snap + arrow hiss
    hit: SYNTH('sine', 180, 70, 0.14, 0.6), // thunk
  }),
  staff: Object.freeze({
    fire: SYNTH('sine', 240, 880, 0.28, 0.45), // blast charge-release
    hit: SYNTH('sine', 520, 130, 0.22, 0.55),
  }),
  portal: Object.freeze({
    fire: SYNTH('sine', 1400, 420, 0.2, 0.4),
    hit: SYNTH('sine', 900, 300, 0.18, 0.5),
  }),
  spear: Object.freeze({
    fire: SYNTH('triangle', 500, 200, 0.18, 0.35, true), // thrown whoosh
    hit: SYNTH('sine', 160, 60, 0.16, 0.65),
  }),
  blade: Object.freeze({
    fire: SYNTH('triangle', 900, 300, 0.14, 0.3, true), // swing whoosh
    hit: SYNTH('sawtooth', 700, 240, 0.12, 0.4), // steel bite
  }),
  saber: Object.freeze({
    fire: SYNTH('sawtooth', 160, 90, 0.24, 0.35), // hum sweep
    hit: SYNTH('sawtooth', 1100, 500, 0.16, 0.45), // clash
  }),
  blunt: Object.freeze({
    fire: SYNTH('triangle', 300, 120, 0.16, 0.35, true),
    hit: SYNTH('sine', 120, 50, 0.2, 0.7), // heavy thud
  }),
  cane: Object.freeze({
    fire: SYNTH('triangle', 420, 180, 0.14, 0.3, true),
    hit: SYNTH('sine', 200, 80, 0.14, 0.55),
  }),
  axe: Object.freeze({
    fire: SYNTH('triangle', 600, 200, 0.16, 0.35, true),
    hit: SYNTH('sawtooth', 500, 140, 0.16, 0.55),
  }),
  chain: Object.freeze({
    fire: SYNTH('square', 1800, 900, 0.2, 0.22, true), // links rattle out
    hit: SYNTH('square', 700, 200, 0.18, 0.4, true),
  }),
  medusa: Object.freeze({
    fire: SYNTH('sine', 660, 1320, 0.4, 0.4), // gaze rising
    hit: SYNTH('triangle', 240, 60, 0.35, 0.6), // stone set
  }),
  unarmed: Object.freeze({
    fire: SYNTH('triangle', 500, 220, 0.12, 0.25, true),
    hit: SYNTH('sine', 150, 65, 0.14, 0.6),
  }),
});

/** Fire/hit sound spec for a class; unknown classes fall back
 *  to unarmed — a weapon is never silent by omission. */
export function weaponSoundFor(weaponClass, kind = 'fire') {
  const entry = WEAPON_SOUND[weaponClass] || WEAPON_SOUND.unarmed;
  return entry[kind] || entry.fire;
}
