// Staff elemental orb wraps + effects (Merlin Dec 28 2026 late).
import assert from 'node:assert';
import {
  STAFF_ORB_ELEMENTS, STAFF_ORB_WRAPS, STAFF_ORB_DORMANT,
  staffOrbWrap, staffOrbPulse, staffOrbTierScale,
  paintStaffOrbWrap, buildStaffOrbGroup, animateStaffOrbGroup,
} from '../lib/combat/staff-orb.js';
import { ELEMENTAL_ORB_WRAP_SPECS } from '../lib/combat/projectile-wraps.js';

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n += 1; };

// Seven multiverse elements, each its own wrap + effect.
ok(STAFF_ORB_ELEMENTS.length === 7, 'seven elements');
const patterns = new Set(); const kinds = new Set(); const motions = new Set();
for (const el of STAFF_ORB_ELEMENTS) {
  const w = STAFF_ORB_WRAPS[el];
  ok(w && w.element === el, `${el} wrap exists`);
  ok(w.pattern && w.effect && w.effect.label, `${el} pattern + effect label`);
  patterns.add(w.pattern); kinds.add(w.effect.kind); motions.add(w.effect.motion);
  // Same family as the orb it shoots: base/accent pinned.
  ok(w.base === ELEMENTAL_ORB_WRAP_SPECS[el].base, `${el} base matches projectile orb`);
  ok(w.accent === ELEMENTAL_ORB_WRAP_SPECS[el].accent, `${el} accent matches projectile orb`);
  ok(w.effect.particleCount >= 16 && w.effect.particleCount <= 64, `${el} particle count sane`);
  ok(w.effect.glowPulseHz > 0 && w.effect.haloOpacity > 0, `${el} glow + halo`);
}
ok(patterns.size === 7, 'every element its own wrap pattern');
ok(kinds.size === 7, 'every element its own effect');
ok(motions.size >= 6, 'effects move differently');

// Merlin's poison law reads in the effect: slow rise, slow pulse.
ok(STAFF_ORB_WRAPS.poison.effect.motion === 'rise-slow', 'poison bubbles rise slow');
ok(STAFF_ORB_WRAPS.poison.effect.glowPulseHz < STAFF_ORB_WRAPS.fire.effect.glowPulseHz,
  'poison pulses slower than fire');
ok(STAFF_ORB_WRAPS.lightning.effect.glowPulseHz > STAFF_ORB_WRAPS.sand.effect.glowPulseHz,
  'lightning strobes fastest-ish');

// Dormant fallback: no invented element, never a plain ball.
ok(staffOrbWrap(null) === STAFF_ORB_DORMANT, 'no element = dormant');
ok(staffOrbWrap('void') === STAFF_ORB_DORMANT, 'unknown element = dormant');
ok(staffOrbWrap('fire').element === 'fire', 'known element resolves');

// Cast tiers swell the orb monotonically.
const tiers = ['ward', 'bolt', 'rune', 'splash', 'expert', 'master-storm'];
for (let i = 1; i < tiers.length; i += 1) {
  ok(staffOrbTierScale(tiers[i]) > staffOrbTierScale(tiers[i - 1]),
    `${tiers[i]} bigger than ${tiers[i - 1]}`);
}
ok(staffOrbTierScale('nonsense') === 1, 'unknown tier = bolt size');

// Pulse: alive over time, bounded, tier-scaled.
for (const el of STAFF_ORB_ELEMENTS) {
  const a = staffOrbPulse(el, 'bolt', 0.1);
  const b = staffOrbPulse(el, 'master-storm', 0.1);
  ok(b.scale > a.scale, `${el} master-storm swells past bolt`);
  ok(a.emissiveIntensity > 0 && a.haloOpacity > 0 && a.haloOpacity <= 0.85,
    `${el} glow/halo bounded`);
  const c = staffOrbPulse(el, 'bolt', 0.1 + 0.37);
  ok(a.scale !== c.scale || a.emissiveIntensity !== c.emissiveIntensity,
    `${el} breathes over time`);
}

// Painter runs every pattern on a mock canvas.
for (const el of [...STAFF_ORB_ELEMENTS, null]) {
  let strokes = 0;
  const ctx = {
    fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1,
    fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
    quadraticCurveTo() {}, arc() {}, fill() {},
    stroke() { strokes += 1; },
    createRadialGradient() { return { addColorStop() {} }; },
  };
  const wrap = paintStaffOrbWrap(ctx, 256, el);
  ok(wrap.pattern && strokes > 0, `${el || 'dormant'} wrap paints`);
}

// Group builder + animator with a minimal THREE stand-in.
class V3 { constructor() { this.x = 0; this.y = 0; this.z = 0; }
  setScalar(v) { this.x = this.y = this.z = v; } }
class Obj {
  constructor() { this.children = []; this.userData = {}; this.name = '';
    this.scale = new V3(); this.rotation = { x: 0, y: 0, z: 0 }; this.frustumCulled = true; }
  add(c) { this.children.push(c); }
}
class Mesh extends Obj { constructor(geo, mat) { super(); this.geometry = geo; this.material = mat; } }
const THREE = {
  Group: Obj, Mesh,
  SphereGeometry: class {}, TorusGeometry: class {},
  MeshStandardMaterial: class { constructor(o) { Object.assign(this, o); } },
  MeshBasicMaterial: class { constructor(o) { Object.assign(this, o); } },
  PointsMaterial: class { constructor(o) { Object.assign(this, o); } },
  Color: class { constructor(c) { this.c = c; } },
  BufferGeometry: class { setAttribute(k, v) { this.attributes = { [k]: v }; } },
  BufferAttribute: class { constructor(array, size) { this.array = array; this.itemSize = size; } },
  Points: class extends Obj { constructor(geo, mat) { super(); this.geometry = geo; this.material = mat; } },
  AdditiveBlending: 2, MirroredRepeatWrapping: 1, SRGBColorSpace: 'srgb',
};
for (const el of STAFF_ORB_ELEMENTS) {
  const g = buildStaffOrbGroup(THREE, el);
  ok(g.name === `staff-orb-${el}`, `${el} group named`);
  ok(g.children.length === 4, `${el} core+halo+ring+particles`);
  const pulse = animateStaffOrbGroup(g, 'expert', 1.25, 0.016);
  ok(pulse && pulse.element === el, `${el} animates`);
  const pos = g.userData.staffOrb.particles.geometry.attributes.position.array;
  ok(pos.some((v) => v !== 0), `${el} particles placed`);
}
ok(animateStaffOrbGroup(null, 'bolt', 0) === null, 'animator null-safe');

console.log(`staff-orb-wraps: ${n} checks pass`);
