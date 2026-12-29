// lib/characters/travelling-embodiment.js
//
// TRAVELLING CHARACTER (Merlin, Dec 21 2026): "the character you
// leave Skyscraper as is who you play as everywhere template,
// abilities travel."
//
// The pick chain already travels (lib/characters/embodiment.js:
// writeSurfaceOverride stamps the travelling/profile mirror, and
// resolveSurfaceCharacter reads that travelling pick first). What
// was missing outside skyscraper / mega-city / truman /
// babel-district was the SCENE half: hosts with their own native
// figure (Middle-earth's PLAYABLE hero, NYC/Paris charFig,
// Atlantis, Liberty, Hollow Earth...) never swapped that figure
// for the picked roster character. This is the shared scene
// adapter those hosts adopt — the walker-embodiment pattern
// (lib/gta/walker-embodiment.js) generalised to any host that can
// report its native figure's transform each frame:
//
//   const traveller = createTravellingEmbodiment({
//     parent: sceneOrGroup,      // same parent as the native figure
//     surface: 'middle-earth',   // ControlsCore world key
//     procSize: { x: 0.7, y: 1.85, z: 0.7 }, // native footprint
//   });
//   // per frame, after positioning the native figure:
//   const showing = traveller.update({
//     x, y, z,                   // native figure root (feet)
//     yaw,                       // native figure rotation.y
//     speed,                     // m/s of real travel (pose law)
//     hidden,                    // host hides the figure (1st person,
//                                // driving, cutscene-off...)
//     dt, now,                   // seconds
//   });
//   if (showing) nativeFigure.visible = false;
//
// FALLBACK LAW (Wave 0 contract, unchanged): no pick, unknown
// pick, no GLB, or GLB not ready yet => update() returns false
// and the host keeps its native figure — never a hole, never a
// capsule swap-in. The native figure hides only while the real
// roster model is on stage.
//
// LIVE PICKS: the adapter listens for the ControlsCore event
// `olympus:character-pick` { world, characterId } and swaps live
// when the world matches its surface, so a host needs no
// onCharacterPick plumbing for the model swap (hosts may still
// pass onCharacterPick for their own HUD/ability state; a double
// setCharacter of the same id is a no-op). The picker also
// reports the effective pick on mount, and the adapter resolves
// the travelling chain itself at creation, so spawn-as-picked
// holds even before the picker mounts.
//
// ABILITIES TRAVEL: travellerAbility(characterId) is the one
// read a host's combat path makes — the character's built-in
// weapon (lib/combat/martial-arts.js builtinWeaponFor: claws,
// laser eyes, tail, repulsors...) plus its handling profile.
// Hosts apply it when no backpack weapon arms the hand, exactly
// as Skyscraper does; an equipped weapon still wins.

import * as THREE from 'three';
import {
  createEmbodimentScene, prefetchCharacterGlbs,
} from './character-glb.js';
import {
  getEmbodiment, resolveSurfaceCharacter,
} from './embodiment.js';
import {
  builtinWeaponFor, handlingProfile,
} from '../combat/martial-arts.js';
import {
  ATTUNEMENT_STORAGE_KEY, auraFor, sanitizeAttunement,
} from '../combat/elemental-attunement.js';
import {
  effectiveAttunementForCharacter, wizardAuraFor, wizardElementalSummary,
} from './wizard-elemental.js';

/** The ControlsCore pick event (components/world/ControlsCore.jsx). */
export const CHARACTER_PICK_EVENT = 'olympus:character-pick';

/**
 * Pose law for a travelling figure: an explicit host pose
 * ('seated' on a horse, 'drive', 'block'...) always wins;
 * otherwise real travel speed picks idle / walk / run. Speeds are
 * the house walker bands (walk ~ up to 6 m/s, run above).
 */
export function travellingPoseFor(frame) {
  const f = frame || {};
  if (typeof f.pose === 'string' && f.pose) return f.pose;
  const speed = Number.isFinite(f.speed) ? Math.abs(f.speed) : 0;
  if (speed > 6) return 'run';
  if (speed > 0.4 || f.moving) return 'walk';
  return 'idle';
}

/**
 * Whether the roster model replaces the native figure this
 * frame: a handle exists, its model is ready, and the host is
 * showing its figure at all.
 */
export function travellerShowing(state) {
  const s = state || {};
  return !!(s.hasHandle && s.ready && !s.hidden);
}

/**
 * The travelling character's ability read for a host combat
 * path: { characterId, name, builtin, handling } or null when
 * there is no pick. `builtin` is the martial-arts built-in
 * weapon (null for characters whose body is not a weapon — they
 * fight with the host's native hand / martial combo law);
 * `handling` is the full handlingProfile for HUD teaching.
 */
export function travellerAbility(characterId) {
  const emb = getEmbodiment(characterId);
  if (!emb) return null;
  return {
    characterId: emb.id,
    name: emb.name,
    builtin: builtinWeaponFor(emb.id, emb.name),
    handling: handlingProfile(null, emb.id, emb.name),
    // Wizard elemental power (Merlin Dec 23 2026): innate
    // element assignment + aura for wizard characters, null
    // for everyone else.
    wizardElemental: wizardElementalSummary(emb.id),
    elementalAura: wizardAuraFor(emb.id),
  };
}

/**
 * Create the travelling embodiment for one scene host.
 * @param opts.parent|scene  THREE parent the anchor joins (the
 *   SAME parent as the native figure, so tilted/rotated world
 *   groups carry both identically)
 * @param opts.surface       ControlsCore world key
 *   ('middle-earth', 'new-york-city', ...)
 * @param opts.procSize      native figure footprint {x,y,z} —
 *   the GLB takes it, so the swap never changes the host's
 *   sense of scale. Defaults to a 1.9 m human figure.
 * @param opts.characterId   explicit initial pick; when the key
 *   is present (even null) it wins over the travelling chain.
 * @param opts.listen        listen for olympus:character-pick
 *   (default true; tests / prop-driven hosts may opt out)
 * @param opts.storage       injectable storage for the chain
 * @param opts.embodimentScene injectable Wave 0 scene (tests)
 * @param opts.eventTarget   injectable event target (tests);
 *   defaults to window when present
 */
export function createTravellingEmbodiment(opts) {
  const o = opts || {};
  const parent = o.parent || o.scene || null;
  const surface = typeof o.surface === 'string' ? o.surface : '';
  const procSize = o.procSize || { x: 0.7, y: 1.9, z: 0.7 };
  const embScene = o.embodimentScene || createEmbodimentScene();

  const anchor = new THREE.Group();
  anchor.name = `travelling-embodiment-${surface || 'world'}`;
  anchor.visible = false;
  if (parent && typeof parent.add === 'function') parent.add(anchor);

  // ELEMENTAL AURA (Merlin, Dec 22 2026): the attunement earned
  // in the Monsterverse travels with the character. A flat ring
  // at the feet in the primary element's colour (a fainter outer
  // ring for the secondary) rides as the anchor's SIBLING, so it
  // shows around the native figure too, not only while a roster
  // model is on stage. No light — emissive-look basic material,
  // two draw calls, refreshed from storage at most twice a
  // second so a backpack equip change lands live.
  const auraGroup = new THREE.Group();
  auraGroup.name = `elemental-aura-${surface || 'world'}`;
  auraGroup.visible = false;
  const auraRing = (inner, outer, opacity) => {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(inner, outer, 40),
      new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity,
        depthWrite: false, side: THREE.DoubleSide,
      }),
    );
    mesh.rotation.x = -Math.PI / 2;
    auraGroup.add(mesh);
    return mesh;
  };
  const primaryRing = auraRing(0.55, 0.72, 0.55);
  const secondaryRing = auraRing(0.78, 0.88, 0.35);
  secondaryRing.visible = false;
  if (parent && typeof parent.add === 'function') parent.add(auraGroup);
  let currentAura = null;
  let currentId = null;
  let lastAuraCheckMs = 0;
  function refreshAura() {
    lastAuraCheckMs = Date.now();
    let raw = null;
    try {
      if (o.attunement) raw = o.attunement;
      else if (o.storage && typeof o.storage.getItem === 'function') {
        raw = JSON.parse(o.storage.getItem(ATTUNEMENT_STORAGE_KEY) || 'null');
      } else if (typeof localStorage !== 'undefined') {
        raw = JSON.parse(localStorage.getItem(ATTUNEMENT_STORAGE_KEY) || 'null');
      }
    } catch { raw = null; }
    currentAura = auraFor(effectiveAttunementForCharacter(sanitizeAttunement(raw), currentId));
    if (currentAura) {
      primaryRing.material.color.setHex(currentAura.hex);
      if (currentAura.secondary) {
        secondaryRing.material.color.setHex(currentAura.secondary.hex);
        secondaryRing.visible = true;
      } else {
        secondaryRing.visible = false;
      }
    }
    return currentAura;
  }
  refreshAura();

  let handle = null;
  let disposed = false;

  function detach() {
    if (!handle) return;
    handle.dispose();
    if (handle.group && handle.group.parent) {
      handle.group.parent.remove(handle.group);
    }
    handle = null;
  }

  /**
   * Swap the embodied character live. Roster-validated: an
   * unknown id is refused (returns false, current kept); null
   * returns the host to its native figure.
   */
  function setCharacter(id) {
    if (disposed) return false;
    const next = id === null
      ? null
      : (typeof id === 'string' && getEmbodiment(id) ? id : undefined);
    if (next === undefined) return false;
    if (next === currentId) return true;
    detach();
    currentId = next;
    refreshAura();
    if (next) {
      prefetchCharacterGlbs([next]);
      handle = embScene.attach({
        characterId: next,
        procSize,
        slotKey: `traveller:${surface || 'world'}`,
      });
      if (handle) anchor.add(handle.group);
    }
    anchor.visible = false;
    return true;
  }

  // Spawn as picked: explicit wins; otherwise the travelling
  // chain (who you left Skyscraper as > surface override > null
  // = the host's native figure).
  const initial = 'characterId' in o
    ? o.characterId
    : (resolveSurfaceCharacter(surface, { storage: o.storage }) || {}).id || null;
  if (initial) setCharacter(initial);

  // Live picks from the ControlsCore CHARACTER orb.
  const eventTarget = o.eventTarget
    || (typeof window !== 'undefined' ? window : null);
  const onPickEvent = (e) => {
    const detail = (e && e.detail) || {};
    if (detail.world !== surface) return;
    // characterId is the EFFECTIVE pick (the picker re-resolves
    // the travelling chain before reporting); null = no pick.
    setCharacter(detail.characterId ?? null);
  };
  if (o.listen !== false && eventTarget
    && typeof eventTarget.addEventListener === 'function') {
    eventTarget.addEventListener(CHARACTER_PICK_EVENT, onPickEvent);
  }

  /**
   * Per-frame: pin the anchor to the native figure's root, drive
   * the pose, report whether the roster model is showing (the
   * host hides its native figure exactly then). `yaw` is the
   * native figure's rotation.y; hosts on a curved plate
   * (Hollow Earth) pass `quaternion` instead and it is copied
   * verbatim. `now` is seconds (the pose driver's clock).
   */
  function update(frame) {
    if (disposed || !frame) return false;
    const hidden = !!frame.hidden;
    anchor.position.set(frame.x || 0, frame.y || 0, frame.z || 0);
    if (frame.quaternion && typeof anchor.quaternion.copy === 'function') {
      anchor.quaternion.copy(frame.quaternion);
    } else {
      anchor.rotation.set(0, frame.yaw || 0, 0);
    }
    const showing = travellerShowing({
      hasHandle: !!handle,
      ready: !!(handle && handle.isReady()),
      hidden,
    });
    anchor.visible = showing;
    // Aura ring follows the same feet (see creation note);
    // hidden with the figure (1st person / driving / cutscene).
    if (Date.now() - lastAuraCheckMs > 500) refreshAura();
    auraGroup.position.set(frame.x || 0, (frame.y || 0) + 0.06, frame.z || 0);
    if (frame.quaternion && typeof auraGroup.quaternion.copy === 'function') {
      auraGroup.quaternion.copy(frame.quaternion);
    } else {
      auraGroup.rotation.set(0, frame.yaw || 0, 0);
    }
    const pulse = 1 + 0.06 * Math.sin((frame.now || 0) * 3);
    auraGroup.scale.set(pulse, pulse, pulse);
    auraGroup.visible = !!currentAura && !hidden;
    if (handle && !hidden) {
      handle.update(
        travellingPoseFor(frame),
        frame.dt || 0,
        frame.now || 0,
        {
          moveDir: (frame.speed || 0) > 0.4 || frame.moving ? 1 : 0,
          speed: Number.isFinite(frame.speed) ? Math.abs(frame.speed) : 0,
          // Conviction ctx (Dec 28): hosts that know the look /
          // held weapon pass it through — head + weapon arm
          // track the aim in every realm, not just Skyscraper.
          lookYaw: frame.lookYaw,
          lookPitch: frame.lookPitch,
          yawRate: frame.yawRate,
          weaponHeld: !!frame.weaponHeld,
          weaponCarry: !!frame.weaponHeld,
          weaponSide: 'R',
          weaponClass: frame.weaponClass || null,
          recoil: frame.recoil || 0,
          // Courage posture (Merlin Dec 28 late): the player's
          // travelling body stands straight in every realm.
          courage: true,
          staff: frame.staff || null,
        },
      );
    }
    return showing;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (auraGroup.parent) auraGroup.parent.remove(auraGroup);
    for (const ring of [primaryRing, secondaryRing]) {
      ring.geometry.dispose();
      ring.material.dispose();
    }
    if (eventTarget && typeof eventTarget.removeEventListener === 'function') {
      eventTarget.removeEventListener(CHARACTER_PICK_EVENT, onPickEvent);
    }
    detach();
    if (anchor.parent) anchor.parent.remove(anchor);
  }

  return {
    group: anchor,
    update,
    setCharacter,
    characterId() { return currentId; },
    hasHandle() { return !!handle; },
    isReady() { return !!(handle && handle.isReady()); },
    /** This traveller's ability read (builtin weapon + handling). */
    ability() { return travellerAbility(currentId); },
    /** The elemental aura read (primary/secondary/colour/label) or null. */
    aura() { return currentAura; },
    refreshAura,
    bodySize() { return handle && handle.bodySize ? handle.bodySize() : null; },
    dispose,
  };
}
