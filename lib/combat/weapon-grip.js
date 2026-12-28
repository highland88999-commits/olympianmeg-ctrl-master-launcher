// lib/combat/weapon-grip.js — the held-weapon grip attach
// (Merlin, Dec 28 2026, phone footage: Thanos in the Skyscraper
// with the saber/gun floating beside his hand).
//
// ROOT CAUSE this module exists to kill: the drawn weapon was
// parked at a FIXED avatar-local offset ([0.48, 1.05, -0.35] in
// NexusEngine) while the character model's arm hangs at its side
// (relaxed stance), counter-rotates with the chest, breathes and
// bobs — and for left-hand loadouts (Thanos's gauntlet) the pose
// driver was pinning the OTHER arm. A fixed point can never be a
// grip. The weapon's grip origin must sit on the hand BONE,
// measured after the pose driver has posed the arm that frame.
//
// ONE-WEAPON LAW unchanged: this attaches the ONE equipped
// primary weapon. Unused weapons stay in the backpack; the
// chain/Medusa secondary exception is a different system and is
// untouched here.
//
// Orientation stays host-owned (heading space: tips up, barrel
// forward, strike/recoil arc from dual-wield.js) because hand-bone
// bind orientations differ per rig dialect (Tripo vs Mixamo) —
// taking the bone quaternion would point sabers sideways on some
// rigs. Position is the bone's; rotation is the host's.
//
// No three.js import: duck-typed on Object3D surface
// (traverse/getWorldPosition/worldToLocal/position.clone), so it
// is headless-testable with real THREE objects in node tests.

/** Hand/forearm bone names per side, most specific first.
 *  Tripo humanoid template + Mixamo dialect are the measured
 *  roster rigs (lib/kombat/pose-driver.js bone maps); the generic
 *  spellings cover future rigs. Creature chains have no hand
 *  bone — findArmBones returns null and the host keeps its
 *  fixed-offset fallback (honest gap, never a fake grip). */
export const HAND_BONE_NAMES = Object.freeze({
  R: Object.freeze(['R_Hand', 'mixamorigRightHand', 'RightHand', 'hand_r', 'Hand_R']),
  L: Object.freeze(['L_Hand', 'mixamorigLeftHand', 'LeftHand', 'hand_l', 'Hand_L']),
});
export const FOREARM_BONE_NAMES = Object.freeze({
  R: Object.freeze(['R_Forearm', 'mixamorigRightForeArm', 'RightForeArm', 'forearm_r', 'Forearm_R']),
  L: Object.freeze(['L_Forearm', 'mixamorigLeftForeArm', 'LeftForeArm', 'forearm_l', 'Forearm_L']),
});

function isDescendantOf(node, root) {
  let n = node;
  while (n) {
    if (n === root) return true;
    n = n.parent;
  }
  return false;
}

/**
 * Find { hand, fore } bones for a side ('R' default — the main
 * hand the one-weapon law holds the primary in) under a model
 * root. Cached on root.userData, but the cache is re-validated
 * against the live parent chain every call: a character swap
 * removes the old model from the host, and a stale bone would
 * park the weapon on a detached skeleton.
 */
export function findArmBones(root, side = 'R') {
  if (!root || typeof root.traverse !== 'function') return null;
  const s = side === 'L' ? 'L' : 'R';
  const cache = root.userData && root.userData.__weaponGripBones;
  if (cache && cache.side === s && cache.hand && isDescendantOf(cache.hand, root)) {
    return cache;
  }
  const handNames = HAND_BONE_NAMES[s];
  const foreNames = FOREARM_BONE_NAMES[s];
  let hand = null;
  let fore = null;
  let handRank = Infinity;
  let foreRank = Infinity;
  root.traverse((o) => {
    if (!o || !o.name) return;
    const hr = handNames.indexOf(o.name);
    if (hr >= 0 && hr < handRank) { hand = o; handRank = hr; }
    const fr = foreNames.indexOf(o.name);
    if (fr >= 0 && fr < foreRank) { fore = o; foreRank = fr; }
  });
  if (!hand) return null;
  const found = { side: s, hand, fore };
  if (root.userData) root.userData.__weaponGripBones = found;
  return found;
}

/**
 * Park a weapon group's grip origin on the model's hand.
 *   weapon     the drawn-weapon group (grip at its origin —
 *              WeaponModel variants are built that way)
 *   parent     the group the weapon is a child of (its local
 *              space is what weapon.position speaks)
 *   modelRoot  the embodiment host/group containing the bones
 *   side       'R' (main hand) unless a host says otherwise
 *   palmRatio  fist centre beyond the wrist bone, as a fraction
 *              of the forearm length (wrist->elbow), so it scales
 *              with the character (Yoda small, Thanos broad)
 * Returns true when the bone attach landed; false when there is
 * no hand bone (capsule fallback body, billboard, creature rig)
 * and the host's fixed offset must stand.
 * MUST be called AFTER the pose driver updates the arm for the
 * frame, or the grip lags one pose behind the hand.
 */
export function attachWeaponToHand({ weapon, parent, modelRoot, side = 'R', palmRatio = 0.28 } = {}) {
  if (!weapon || !parent || !modelRoot) return false;
  if (!weapon.position || typeof weapon.position.clone !== 'function') return false;
  if (typeof parent.worldToLocal !== 'function') return false;
  const bones = findArmBones(modelRoot, side);
  if (!bones || typeof bones.hand.getWorldPosition !== 'function') return false;
  // Fresh world matrices for THIS frame's pose: ancestors (avatar
  // heading/gait bob) and the bone chain the driver just wrote.
  if (bones.hand.updateWorldMatrix) bones.hand.updateWorldMatrix(true, false);
  if (parent.updateWorldMatrix) parent.updateWorldMatrix(true, false);
  const palm = weapon.position.clone();
  bones.hand.getWorldPosition(palm);
  if (bones.fore && typeof bones.fore.getWorldPosition === 'function') {
    const elbow = weapon.position.clone();
    bones.fore.getWorldPosition(elbow);
    const dir = palm.clone().sub(elbow);
    const foreLen = dir.length();
    if (foreLen > 1e-6) {
      // Wrist bone -> fist centre, proportional to the forearm,
      // clamped so a degenerate rig cannot fling the grip.
      const reach = Math.max(0.02, Math.min(0.12, foreLen * palmRatio));
      palm.addScaledVector(dir.normalize(), reach);
    }
  }
  parent.worldToLocal(palm);
  weapon.position.copy(palm);
  return true;
}
