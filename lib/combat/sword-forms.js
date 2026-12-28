// lib/combat/sword-forms.js — UNIVERSAL sword wielding forms
// (Merlin Dec 21 2026): ALL characters, ALL swords — steel blade
// and lightsaber alike — share the same guards, swings, blocks
// and spins. One form law: combo chain cycles diagonal-right,
// diagonal-left, horizontal spin, overhead finisher; heavy is
// the overhead; leaping strike spins; parry is block-riposte;
// AIM holds the mid guard (block). Pure pose math: hosts pose
// arm/blade/body from swordPose(), damage stays in saber.js.
export const SWORD_CLASSES = Object.freeze(['blade', 'saber']);
export function isSwordClass(cls) { return SWORD_CLASSES.includes(cls); }

export const SWORD_FORMS = Object.freeze([
  { id: 'guard-mid', label: 'Mid guard', kind: 'guard' },
  { id: 'guard-high', label: 'High guard', kind: 'guard' },
  { id: 'guard-low', label: 'Low guard', kind: 'guard' },
  { id: 'diagonal-right', label: 'Diagonal right', kind: 'swing' },
  { id: 'diagonal-left', label: 'Diagonal left', kind: 'swing' },
  { id: 'horizontal-spin', label: 'Horizontal spin', kind: 'spin' },
  { id: 'overhead-finisher', label: 'Overhead finisher', kind: 'swing' },
  { id: 'block', label: 'Block', kind: 'block' },
  { id: 'parry-riposte', label: 'Parry riposte', kind: 'block' },
  { id: 'leaping-spin', label: 'Leaping spin', kind: 'spin' },
]);
export const COMBO_FORMS = Object.freeze([
  'diagonal-right', 'diagonal-left', 'horizontal-spin', 'overhead-finisher',
]);
export const SWING_DURATION_S = 0.38;

/** Which form a move performs. step = combo step BEFORE swing. */
export function swordFormFor(move, step = 0) {
  if (move === 'heavy') return 'overhead-finisher';
  if (move === 'jump') return 'leaping-spin';
  if (move === 'parry') return 'parry-riposte';
  if (move === 'spin') return 'horizontal-spin';
  if (move === 'block' || move === 'guard') return 'block';
  if (move === 'sprint') return 'diagonal-right';
  return COMBO_FORMS[Math.abs(Math.floor(step) || 0) % COMBO_FORMS.length];
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => { const t = clamp01(v); return t * t * (3 - 2 * t); };

// SABER ARC FIX (Merlin, Dec 28 2026: "lightsaber attacks
// wonky"). Root causes in the old math, all measured:
//  1. swing = sin(t*pi) scaled ONE extreme pose out and back
//     along the SAME path — a wag, not a cut. Velocity was
//     maximal at t=0 (instant snap, no windup) and the blade
//     retraced itself instead of following through.
//  2. The extremes were past horizontal: diagonal-left rz
//     +1.45 put the blade level, pointing left THROUGH the
//     torso from the right hand; overhead rx -1.5 pointed it
//     level-forward, tip below the hand; guard rz +0.95 laid
//     it diagonally across the face. Horizontal-spin ry was
//     clamped to 0.85 by the operator, so the spin stalled
//     mid-arc and snapped back.
//  3. Hosts composed the angles as XYZ Euler with extra
//     offsets (Nexus -0.18/+0.12, rz*0.8), twisting the arc
//     plane as rz grew.
// Fix: each form is a keyframed ARC — guard -> windup (cocked
// opposite the cut) -> strike (through the target line) ->
// follow-through -> guard — interpolated monotonically, so
// the blade crosses the body once, in front (dir.z < 0 at the
// crossing), tip never below hand height (dir.y > 0.2: a
// 0.93 m blade on a ~1.05 m hand cannot reach the floor).
// Angles are YXZ Euler (yaw sweeps the arc, pitch sets blade
// height, roll sets the diagonal plane — no XYZ twist).
// `blade` is the full weapon-group Euler; `arm` is the scaled
// bone version hosts pose the arm with (grip then parks the
// hilt on that hand, lib/combat/weapon-grip.js).
export const GUARD_BLADE = Object.freeze({ rx: -0.32, ry: -0.12, rz: -0.14 });

/** Blade direction (avatar-local: x right, y up, z back) for
 *  a YXZ blade Euler. Blade model axis is +Y (grip origin). */
export function bladeDir({ rx = 0, ry = 0, rz = 0 } = {}) {
  const x0 = -Math.sin(rz);
  const y0 = Math.cos(rz);
  const y1 = Math.cos(rx) * y0;
  const z1 = Math.sin(rx) * y0;
  return {
    x: Math.cos(ry) * x0 + Math.sin(ry) * z1,
    y: y1,
    z: -Math.sin(ry) * x0 + Math.cos(ry) * z1,
  };
}

// Keyframes: [windup, strike, follow] blade Euler + hand
// offset (arm x/y/z, avatar-local, z forward-negative) +
// bodyYaw. Guard is the shared start/end of every arc.
const G = { ...GUARD_BLADE, x: 0, y: 0, z: -0.04, yaw: 0 };
const ARCS = Object.freeze({
  // Upper-right cock -> diagonal through -> lower-left follow.
  'diagonal-right': [
    { rx: -0.10, ry: -0.80, rz: -0.72, x: 0.18, y: 0.14, z: -0.02, yaw: -0.35 },
    { rx: -0.88, ry: 0.18, rz: 0.38, x: -0.16, y: 0.04, z: -0.16, yaw: 0.30 },
    { rx: -0.62, ry: 0.52, rz: 0.62, x: -0.26, y: -0.02, z: -0.10, yaw: 0.45 },
  ],
  // Backhand: cocked across the front (never through the
  // torso — blade stays z<0), cuts back to the right.
  'diagonal-left': [
    { rx: -0.48, ry: 0.50, rz: 0.42, x: -0.20, y: 0.12, z: -0.14, yaw: 0.35 },
    { rx: -0.88, ry: -0.22, rz: -0.36, x: 0.14, y: 0.04, z: -0.16, yaw: -0.30 },
    { rx: -0.60, ry: -0.55, rz: -0.60, x: 0.22, y: -0.02, z: -0.08, yaw: -0.45 },
  ],
  // Full horizontal carry: yaw runs monotonic -2.6 -> +2.6
  // through the front, blade pitched forward-up, never level
  // with the floor and never stalled by a clamp.
  'horizontal-spin': [
    { rx: -0.80, ry: -2.60, rz: -0.18, x: 0.16, y: 0.10, z: 0.02, yaw: -0.6 },
    { rx: -1.05, ry: 0.0, rz: -0.12, x: -0.04, y: 0.16, z: -0.18, yaw: 0.0 },
    { rx: -0.90, ry: 2.60, rz: -0.10, x: -0.16, y: 0.10, z: 0.02, yaw: 0.6 },
  ],
  'leaping-spin': [
    { rx: -0.70, ry: -2.60, rz: -0.25, x: 0.16, y: 0.22, z: 0.02, yaw: -0.6 },
    { rx: -1.10, ry: 0.0, rz: -0.15, x: -0.04, y: 0.30, z: -0.18, yaw: 0.0 },
    { rx: -0.85, ry: 2.60, rz: -0.10, x: -0.16, y: 0.18, z: 0.02, yaw: 0.6 },
  ],
  // Cocked overhead behind the head -> chop through forward
  // -> follow stops tip-up (rx -1.25, dir.y ~0.31), no floor.
  'overhead-finisher': [
    { rx: 0.55, ry: -0.15, rz: -0.10, x: 0.08, y: 0.30, z: 0.02, yaw: -0.15 },
    { rx: -0.95, ry: 0.0, rz: 0.05, x: -0.04, y: 0.14, z: -0.18, yaw: 0.10 },
    { rx: -1.25, ry: 0.10, rz: 0.15, x: -0.08, y: 0.0, z: -0.14, yaw: 0.20 },
  ],
  // Block across the front -> point thrust -> recover right.
  'parry-riposte': [
    { rx: -0.25, ry: 0.45, rz: 0.50, x: -0.14, y: 0.10, z: -0.14, yaw: 0.25 },
    { rx: -1.35, ry: -0.05, rz: -0.05, x: 0.02, y: 0.06, z: -0.22, yaw: -0.10 },
    { rx: -0.70, ry: -0.35, rz: -0.30, x: 0.14, y: 0.02, z: -0.10, yaw: -0.25 },
  ],
});
const ARC_TIMES = Object.freeze([0, 0.22, 0.5, 0.72, 1]);

function arcAt(form, t) {
  const keys = [G, ...ARCS[form], G];
  let i = 0;
  while (i < ARC_TIMES.length - 2 && t > ARC_TIMES[i + 1]) i += 1;
  const span = ARC_TIMES[i + 1] - ARC_TIMES[i];
  const u = ease(span > 0 ? (t - ARC_TIMES[i]) / span : 0);
  const a = keys[i];
  const b = keys[i + 1];
  const out = {};
  for (const k of ['rx', 'ry', 'rz', 'x', 'y', 'z', 'yaw']) {
    out[k] = a[k] + (b[k] - a[k]) * u;
  }
  return out;
}

function poseFromArc(form, t, phase) {
  const k = arcAt(form, t);
  const blade = { rx: k.rx, ry: k.ry, rz: k.rz };
  const spin = form === 'horizontal-spin' || form === 'leaping-spin';
  return {
    form, phase,
    // Spin turns the whole body through once (hosts clamp for
    // bones); other forms yaw with the cut and settle back.
    bodyYaw: spin ? ease(t) * Math.PI * 2 : k.yaw,
    blade,
    arm: {
      x: k.x, y: k.y, z: k.z,
      rx: blade.rx * 0.62, ry: blade.ry * 0.35, rz: blade.rz * 0.85,
    },
  };
}

function guardPose(form) {
  const lift = form === 'guard-high' ? 0.22 : form === 'guard-low' ? -0.02 : 0.08; // block = mid
  const blade = {
    rx: form === 'guard-high' ? -0.45 : form === 'guard-low' ? -0.18 : -0.32,
    ry: -0.12, rz: -0.14,
  };
  return {
    form, phase: 0, bodyYaw: 0.12, blade,
    arm: { x: -0.04, y: lift, z: -0.06, rx: blade.rx * 0.62, ry: blade.ry * 0.35, rz: blade.rz * 0.85 },
  };
}

/**
 * Pose offsets for arm/blade/body. ageS = seconds since swing
 * stamp; guarding = AIM held (block form). Returns
 * { form, phase, blade:{rx,ry,rz} (YXZ), arm:{x,y,z,rx,ry,rz},
 * bodyYaw } — hosts set the weapon group from `blade`, pose
 * bones from `arm`, park the grip on the hand bone.
 */
export function swordPose({ move = 'light', step = 0, ageS = 99, guarding = false, form: formOpt = null } = {}) {
  // Style guard (Dec 28): each Argon style guards at its own
  // height — saber flow high, rapier mid, cutlass low — blade
  // up in front of the right shoulder (not across the face),
  // both hands set on the ONE hilt.
  if (guarding && ageS > SWING_DURATION_S) {
    const guard = ['guard-high', 'guard-mid', 'guard-low'].includes(formOpt)
      ? formOpt : 'block';
    return guardPose(guard);
  }
  // Explicit form (a style move's own form, lib/combat/
  // sword-operator.js) beats the generic combo cycle.
  const form = SWORD_FORMS.some((f) => f.id === formOpt)
    ? formOpt : swordFormFor(move, step);
  if (form.startsWith('guard-') || form === 'block') {
    return guardPose(form);
  }
  const t = clamp01(ageS / SWING_DURATION_S);
  // Phase still peaks mid-swing (elbow extension / crouch
  // envelope for the pose driver); the ARC itself is the
  // keyframed path above, never phase-scaled.
  return poseFromArc(form, t, Math.sin(t * Math.PI));
}
