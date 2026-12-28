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

/**
 * Pose offsets for arm/blade/body. ageS = seconds since swing
 * stamp; guarding = AIM held (block form). Returns
 * { form, phase, arm:{x,y,z,rx,ry,rz}, bodyYaw } — hosts add
 * arm offsets to their idle guard anchor.
 */
export function swordPose({ move = 'light', step = 0, ageS = 99, guarding = false, form: formOpt = null } = {}) {
  // Style guard (Dec 28): each Argon style guards at its own
  // height — saber flow high, rapier mid, cutlass low — blade
  // across the body, both hands set on the ONE hilt.
  if (guarding && ageS > SWING_DURATION_S) {
    const guard = ['guard-high', 'guard-mid', 'guard-low'].includes(formOpt)
      ? formOpt : 'block';
    const lift = guard === 'guard-high' ? 0.22 : guard === 'guard-low' ? -0.02 : 0.08;
    return { form: guard, phase: 0, bodyYaw: 0.18,
      arm: { x: -0.10, y: lift, z: 0.0, rx: -0.25, ry: 0.35, rz: 0.95 } };
  }
  // Explicit form (a style move's own form, lib/combat/
  // sword-operator.js) beats the generic combo cycle.
  const form = SWORD_FORMS.some((f) => f.id === formOpt)
    ? formOpt : swordFormFor(move, step);
  const t = clamp01(ageS / SWING_DURATION_S);
  const swing = Math.sin(t * Math.PI); // out and back
  const through = ease(t); // windup -> strike -> recover arc
  switch (form) {
    case 'diagonal-right':
      return { form, phase: swing, bodyYaw: -0.55 * swing,
        arm: { x: -0.30 * swing, y: 0.10 * swing, z: -0.06 * swing,
          rx: -0.55 * swing, ry: 0.30 * swing, rz: -1.65 * swing } };
    case 'diagonal-left':
      return { form, phase: swing, bodyYaw: 0.55 * swing,
        arm: { x: 0.22 * swing, y: 0.08 * swing, z: -0.06 * swing,
          rx: -0.50 * swing, ry: -0.35 * swing, rz: 1.45 * swing } };
    case 'horizontal-spin':
    case 'leaping-spin': {
      const spin = through * Math.PI * 2;
      return { form, phase: swing, bodyYaw: spin,
        arm: { x: -0.18 * swing, y: (form === 'leaping-spin' ? 0.22 : 0.10) * swing,
          z: -0.10 * swing, rx: -0.35 * swing, ry: spin * 0.25, rz: -1.2 * swing } };
    }
    case 'overhead-finisher':
      return { form, phase: swing, bodyYaw: -0.2 * swing,
        arm: { x: -0.12 * swing, y: 0.30 * Math.sin(Math.min(1, t * 1.4) * Math.PI),
          z: -0.14 * swing, rx: -1.5 * swing, ry: 0.1 * swing, rz: -0.35 * swing } };
    case 'parry-riposte':
      return { form, phase: swing, bodyYaw: 0.3 * swing,
        arm: { x: -0.16 * swing, y: 0.05 * swing, z: -0.20 * swing,
          rx: -0.3 * swing, ry: 0.5 * swing, rz: 0.9 * (1 - swing) - 0.8 * swing } };
    case 'guard-high':
    case 'guard-mid':
    case 'guard-low':
    case 'block': {
      const lift = form === 'guard-high' ? 0.22 : form === 'guard-low' ? -0.02 : 0.08;
      return { form, phase: 0, bodyYaw: 0.18,
        arm: { x: -0.10, y: lift, z: 0, rx: -0.25, ry: 0.35, rz: 0.95 } };
    }
    default:
      return { form: 'guard-mid', phase: 0, bodyYaw: 0,
        arm: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 } };
  }
}
