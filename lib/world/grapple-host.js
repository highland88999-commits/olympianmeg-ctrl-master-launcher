// lib/world/grapple-host.js — GRAPPLE HOST ADOPTION (Merlin
// Dec 21 2026: "Grapple should be universal"). The orb lives in
// ControlsCore and speaks the bridge events (lib/world/grapple.js);
// Earth 2 is the wired reference. This module is the reusable
// scene-side host every other realm adopts the same way:
//
//   const grapple = createGrappleHost({
//     world: 'paris',                 // ControlsCore world name
//     THREE, scene, camera,           // for the rope + tap raycast
//     getWalker: () => ({ x, y, z }), // FEET position, host units
//     setWalker: (w) => { ... },      // write the pulled feet back
//     groundYAt: (x, z) => 0,         // host ground height
//     canUse: () => true,             // false / string = refuse + notice
//     onNotice: (msg) => { ... },
//   });
//   // in the frame loop, after the host's own movement:
//   grapple.step(dt);
//   // skip joystick movement while grapple.ownsWalker() (pulling).
//
// The law is Earth 2's, unchanged: 200 m exact reach, hook flight,
// kinetic pull (grapplePullStep), dual alternating tethers,
// release, 3 s reel-in. All math runs in METRES; a host whose
// scene units are not metres (Hamunaptra's eye is 50 units)
// passes unitScale = units per metre and the 200 m stays 200 m
// in-world. Pure core (createGrappleHostState / grappleHostFire /
// grappleHostStep / grappleHostRelease) is test-pinned in
// tests/grapple-host.test.mjs; the binder adds window events,
// the tap raycast, the amber rope, and olympus:grapple-state
// reports so the ControlsCore orb reflects flying/pulling.
import {
  GRAPPLE_RANGE_M, GRAPPLE_COOLDOWN_MS, GRAPPLE_HOOK_SPEED_MPS,
  GRAPPLE_ROPE_COLOR, grapplePullStep, grappleHookStep,
  grappleReachedTarget, grappleThrowSlot, grappleDistanceLabel,
  grappleTapHitSkipped, GRAPPLE_EVENTS,
} from './grapple.js';

export const GRAPPLE_STATE_EVENT = 'olympus:grapple-state';

const dist3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Fresh host state. Positions are host units; scale converts. */
export function createGrappleHostState({ unitScale = 1 } = {}) {
  return {
    unitScale: unitScale > 0 ? unitScale : 1,
    armed: false,
    hook: null,      // { x,y,z,vx,vy,vz, target, from } flying main
    alt: null,       // second tether, same shape, while pulling
    pulling: false,
    anchor: null,    // { x, y, z } the pull runs toward
    vel: { x: 0, z: 0 }, // pull velocity, metres/sec
    standY: null,    // perch height (host units) after landing high
    cooldownUntil: 0,
    ropeUntil: 0,
  };
}

/** What the ControlsCore orb should show for this host. */
export function grappleHostOrbState(state, now = 0) {
  return {
    armed: !!state.armed,
    flying: !!state.hook,
    pulling: !!state.pulling,
    altFlying: !!state.alt,
    cooling: now < state.cooldownUntil,
  };
}

function launchHook(state, origin, target) {
  const s = state.unitScale;
  const d = dist3(origin, target) || 1;
  const v = (GRAPPLE_HOOK_SPEED_MPS * s) / d;
  return {
    x: origin.x, y: origin.y, z: origin.z,
    vx: (target.x - origin.x) * v,
    vy: (target.y - origin.y) * v,
    vz: (target.z - origin.z) * v,
    target: { ...target },
    from: { ...origin },
  };
}

/**
 * One throw. origin = eye, target = tapped surface point (host
 * units) or null. Returns { action, distM } where action is
 * 'thrown' | 'alt-thrown' | 'release' | 'cooldown' | 'too-far' |
 * 'nothing'. Exactly 200 m catches; past it refuses.
 */
export function grappleHostFire(state, { origin, target, now = 0 } = {}) {
  state.armed = false;
  if (state.pulling) {
    // DUAL TETHERS: a throw mid-pull fires the second hook; a
    // throw while that flies cuts both loose (Earth 2 law).
    if (grappleThrowSlot({ pulling: true, altFlying: !!state.alt }) === 'release') {
      grappleHostRelease(state, now);
      return { action: 'release', distM: 0 };
    }
    if (!target) return { action: 'nothing', distM: Infinity };
    const distM = dist3(origin, target) / state.unitScale;
    if (distM > GRAPPLE_RANGE_M) return { action: 'too-far', distM };
    state.alt = launchHook(state, origin, target);
    return { action: 'alt-thrown', distM };
  }
  if (state.hook) { // tap while flying cancels the throw
    grappleHostRelease(state, now);
    return { action: 'release', distM: 0 };
  }
  if (now < state.cooldownUntil) return { action: 'cooldown', distM: 0 };
  if (!target) return { action: 'nothing', distM: Infinity };
  const distM = dist3(origin, target) / state.unitScale;
  if (distM > GRAPPLE_RANGE_M) return { action: 'too-far', distM };
  state.hook = launchHook(state, origin, target);
  state.standY = null;
  state.cooldownUntil = now + GRAPPLE_COOLDOWN_MS;
  return { action: 'thrown', distM };
}

/** Cut loose: hook, alt tether, pull and perch all end. */
export function grappleHostRelease(state, now = 0) {
  const was = !!(state.hook || state.alt || state.pulling);
  state.armed = false;
  state.hook = null;
  state.alt = null;
  state.pulling = false;
  state.anchor = null;
  state.vel = { x: 0, z: 0 };
  state.standY = null;
  state.ropeUntil = 0;
  return was;
}

function stepHookFlight(state, hook, dt) {
  const s = state.unitScale;
  const prev = { x: hook.x, y: hook.y, z: hook.z };
  const next = grappleHookStep(hook, dt);
  hook.x = next.x; hook.y = next.y; hook.z = next.z;
  // The tap verified the target surface; the flown segment
  // reaching it catches (Earth 2 arrival law, arrive in metres).
  if (grappleReachedTarget(prev, next, hook.target, 0.6 * s)) return 'attached';
  if (dist3(hook, hook.from) > GRAPPLE_RANGE_M * s) return 'miss';
  return null;
}

/**
 * One frame. walker = feet { x, y, z } in host units, mutated
 * in place (the binder writes it back through setWalker).
 * groundYAt(x, z) is the host ground. Returns
 * { owned, events } — owned while pulling (host skips its own
 * joystick movement that frame); events name transitions for
 * notices: 'attached' | 'miss' | 'arrived' | 'alt-attached' |
 * 'alt-miss'. While perched on a high anchor the walker keeps
 * standY until it walks >6 m from the anchor (stand-upon law).
 */
export function grappleHostStep(state, walker, dt, { groundYAt = () => 0, now = 0 } = {}) {
  const s = state.unitScale;
  const events = [];
  const d = Math.max(0, Math.min(0.05, Number(dt) || 0));

  if (state.alt) {
    const res = stepHookFlight(state, state.alt, d);
    if (res === 'attached') {
      // Pull transfers to the second tether, momentum kept.
      state.anchor = { ...state.alt.target };
      state.alt = null;
      events.push('alt-attached');
    } else if (res === 'miss') {
      state.alt = null;
      events.push('alt-miss');
    }
  }
  if (state.hook) {
    const res = stepHookFlight(state, state.hook, d);
    if (res === 'attached') {
      state.anchor = { ...state.hook.target };
      state.hook = null;
      state.pulling = true;
      state.vel = { x: 0, z: 0 };
      state.standY = walker.y;
      events.push('attached');
    } else if (res === 'miss') {
      state.hook = null;
      events.push('miss');
    }
  }

  if (state.pulling && state.anchor) {
    // Kinetic pull in metres, Earth 2 law verbatim.
    const step = grapplePullStep(
      { x: walker.x / s, z: walker.z / s },
      state.vel,
      { x: state.anchor.x / s, z: state.anchor.z / s },
      d,
    );
    state.vel = { x: step.vx, z: step.vz };
    walker.x = step.x * s;
    walker.z = step.z * s;
    // Rise toward a high anchor so the walker lands ON it.
    const groundY = groundYAt(walker.x, walker.z);
    const targetY = Math.max(groundY, state.anchor.y);
    if (state.standY == null) state.standY = walker.y;
    state.standY += (targetY - state.standY) * Math.min(1, d * 6);
    walker.y = state.standY;
    if (step.arrived) {
      state.pulling = false;
      state.vel = { x: 0, z: 0 };
      const perchY = Math.max(groundY, state.anchor.y - 0.2 * s);
      state.standY = perchY > groundY + 0.5 * s ? perchY : null;
      if (state.standY != null) walker.y = state.standY;
      state.ropeUntil = now + 1000; // rope lingers a full second
      events.push('arrived');
    }
    return { owned: true, events };
  }

  if (state.standY != null && state.anchor) {
    const groundY = groundYAt(walker.x, walker.z);
    const near = Math.hypot(walker.x - state.anchor.x, walker.z - state.anchor.z) < 6 * s;
    if (!near || state.standY <= groundY + 0.3 * s) {
      state.standY = null; // stepped off — host ground takes over
    } else {
      walker.y = state.standY;
    }
  }
  return { owned: false, events };
}

/** Rope endpoints for the binder: main + alt, or nulls. */
export function grappleHostRopes(state, walker, eyeHeight, now = 0) {
  const eye = { x: walker.x, y: walker.y + eyeHeight, z: walker.z };
  let main = null;
  if (state.hook) main = { from: eye, to: { x: state.hook.x, y: state.hook.y, z: state.hook.z } };
  else if (state.pulling && state.anchor) main = { from: eye, to: state.anchor };
  else if (state.anchor && now < state.ropeUntil) main = { from: eye, to: state.anchor };
  const alt = state.alt
    ? { from: eye, to: { x: state.alt.x, y: state.alt.y, z: state.alt.z } }
    : null;
  return { main, alt };
}

const EVENT_NOTICES = {
  attached: '🪝 Hook attached!',
  miss: '🪝 Too far — get closer.',
  'alt-attached': '🪝 Second tether caught — alternating!',
  'alt-miss': '🪝 Second tether missed — first still holds.',
};

/**
 * Tap raycast picker: client point -> tapped surface point in
 * HOST walker coordinates. Skips flagged hits (grappleSkip /
 * isSky), back-side sky shells, points/lines and the rope
 * itself. transformPoint maps a scene-world hit back into
 * walker coordinates (NYC's tilted grid); default identity.
 * Returns { point } or { point: null }.
 */
export function makeGrapplePicker({ THREE, scene, camera, domElement, transformPoint } = {}) {
  const raycaster = new THREE.Raycaster();
  raycaster.far = 4000;
  return (clientX, clientY) => {
    const rect = domElement && domElement.getBoundingClientRect
      ? domElement.getBoundingClientRect()
      : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    if (!rect.width || !rect.height) return { point: null };
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(scene.children, true);
    for (const h of hits) {
      if (!h.object || !h.object.isMesh) continue;
      const mat = h.object.material;
      if (mat && mat.side === THREE.BackSide) continue; // sky shell
      if (grappleTapHitSkipped(h)) continue;
      const p = { x: h.point.x, y: h.point.y, z: h.point.z };
      return { point: transformPoint ? transformPoint(p) : p };
    }
    return { point: null };
  };
}

/** Amber rope pair (main + alt) added to a host group/scene. */
export function makeGrappleRopes({ THREE, parent, unitScale = 1 } = {}) {
  const mk = () => {
    const geo = new THREE.CylinderGeometry(0.035 * unitScale, 0.035 * unitScale, 1, 6);
    const mat = new THREE.MeshBasicMaterial({ color: GRAPPLE_ROPE_COLOR });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    mesh.userData.grappleSkip = true; // never its own target
    mesh.frustumCulled = false;
    parent.add(mesh);
    return mesh;
  };
  const main = mk();
  const alt = mk();
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  const pose = (mesh, seg) => {
    if (!seg) { mesh.visible = false; return; }
    const dx = seg.to.x - seg.from.x;
    const dy = seg.to.y - seg.from.y;
    const dz = seg.to.z - seg.from.z;
    const len = Math.hypot(dx, dy, dz) || 0.001;
    mesh.position.set(
      (seg.from.x + seg.to.x) / 2,
      (seg.from.y + seg.to.y) / 2,
      (seg.from.z + seg.to.z) / 2,
    );
    mesh.scale.set(1, len, 1);
    dir.set(dx / len, dy / len, dz / len);
    mesh.quaternion.setFromUnitVectors(up, dir);
    mesh.visible = true;
  };
  return {
    set(ropes) { pose(main, ropes && ropes.main); pose(alt, ropes && ropes.alt); },
    hide() { main.visible = false; alt.visible = false; },
    dispose() {
      for (const m of [main, alt]) {
        parent.remove(m);
        m.geometry.dispose();
        m.material.dispose();
      }
    },
  };
}

/**
 * The binder: bridge events in, orb state reports out. Scene-
 * agnostic — three.js objects are passed in, never imported.
 * pickTarget defaults to makeGrapplePicker(THREE/scene/camera);
 * rope defaults to makeGrappleRopes under ropeParent || scene.
 */
export function createGrappleHost(opts = {}) {
  const {
    world,
    getWalker, setWalker,
    groundYAt = () => 0,
    canUse = () => true,
    onNotice = () => {},
    collide = null,
    eyeHeight = 1.7,
    unitScale = 1,
    eventTarget = typeof window !== 'undefined' ? window : null,
    nowFn = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
  } = opts;
  const state = createGrappleHostState({ unitScale });
  const pickTarget = opts.pickTarget
    || (opts.THREE && opts.scene && opts.camera
      ? makeGrapplePicker({
        THREE: opts.THREE, scene: opts.scene, camera: opts.camera,
        domElement: opts.domElement, transformPoint: opts.transformPoint,
      })
      : () => ({ point: null }));
  const rope = opts.rope
    || (opts.THREE && (opts.ropeParent || opts.scene)
      ? makeGrappleRopes({ THREE: opts.THREE, parent: opts.ropeParent || opts.scene, unitScale })
      : null);

  // Notices go to the host's own channel AND the universal
  // grapple-notice bus, so a realm with no notice pill yet
  // still has the words on record for its HUD round.
  const notice = (msg) => {
    onNotice(msg);
    if (eventTarget && eventTarget.dispatchEvent && typeof CustomEvent !== 'undefined') {
      try {
        eventTarget.dispatchEvent(new CustomEvent('olympus:grapple-notice', {
          detail: { world, msg },
        }));
      } catch { /* bus is a courtesy */ }
    }
  };

  let lastReport = '';
  const report = () => {
    if (!eventTarget || !eventTarget.dispatchEvent) return;
    const orb = grappleHostOrbState(state, nowFn());
    const key = JSON.stringify(orb);
    if (key === lastReport) return;
    lastReport = key;
    try {
      const Evt = typeof CustomEvent !== 'undefined' ? CustomEvent : null;
      if (Evt) {
        eventTarget.dispatchEvent(new Evt(GRAPPLE_STATE_EVENT, {
          detail: { world, state: orb },
        }));
      }
    } catch { /* bus is a courtesy */ }
  };

  const forWorld = (e) => {
    const d = (e && e.detail) || {};
    return !d.world || d.world === world;
  };
  const onArm = (e) => { if (forWorld(e)) { state.armed = true; report(); } };
  const onDisarm = (e) => { if (forWorld(e)) { state.armed = false; report(); } };
  const onRelease = (e) => {
    if (!forWorld(e)) return;
    if (grappleHostRelease(state, nowFn())) notice('🪝 Released.');
    if (rope) rope.hide();
    report();
  };
  const onFire = (e) => {
    if (!forWorld(e)) return;
    const d = (e && e.detail) || {};
    const usable = canUse();
    if (usable !== true) {
      state.armed = false;
      notice(typeof usable === 'string' ? usable : '🪝 Not right now.');
      report();
      return;
    }
    const walker = getWalker();
    const origin = { x: walker.x, y: walker.y + eyeHeight, z: walker.z };
    const picked = pickTarget(d.clientX, d.clientY);
    const target = picked && picked.point ? picked.point : null;
    const res = grappleHostFire(state, { origin, target, now: nowFn() });
    if (res.action === 'too-far') {
      notice(`🪝 Too far — ${grappleDistanceLabel(res.distM)}. Get closer.`);
    } else if (res.action === 'nothing') {
      notice('🪝 Nothing to grab there — tap a surface within 200 m.');
    } else if (res.action === 'cooldown') {
      notice('🪝 Reeling in…');
    } else if (res.action === 'alt-thrown') {
      notice('🪝 Second tether away…');
    } else if (res.action === 'release') {
      notice('🪝 Released.');
    }
    report();
  };

  if (eventTarget && eventTarget.addEventListener) {
    eventTarget.addEventListener(GRAPPLE_EVENTS.arm, onArm);
    eventTarget.addEventListener(GRAPPLE_EVENTS.disarm, onDisarm);
    eventTarget.addEventListener(GRAPPLE_EVENTS.fire, onFire);
    eventTarget.addEventListener(GRAPPLE_EVENTS.release, onRelease);
  }

  return {
    state,
    /** True while the pull owns the walker (skip joystick move). */
    ownsWalker: () => state.pulling,
    orbState: () => grappleHostOrbState(state, nowFn()),
    release() { onRelease({ detail: { world } }); },
    /** One frame: call after the host's own movement. */
    step(dt) {
      const walker = getWalker();
      const wasActive = !!(state.hook || state.alt || state.pulling || state.standY != null);
      const res = grappleHostStep(state, walker, dt, { groundYAt, now: nowFn() });
      if (res.owned && collide) {
        const pushed = collide(walker.x, walker.z, walker.y);
        if (pushed) { walker.x = pushed.x; walker.z = pushed.z; }
      }
      // Write back only while the grapple is live: an idle step
      // must never fight the host's jump/gravity/ground snap.
      if (wasActive || res.events.length) setWalker(walker);
      for (const ev of res.events) {
        if (EVENT_NOTICES[ev]) notice(EVENT_NOTICES[ev]);
      }
      if (rope) rope.set(grappleHostRopes(state, walker, eyeHeight, nowFn()));
      report();
      return res.owned;
    },
    dispose() {
      if (eventTarget && eventTarget.removeEventListener) {
        eventTarget.removeEventListener(GRAPPLE_EVENTS.arm, onArm);
        eventTarget.removeEventListener(GRAPPLE_EVENTS.disarm, onDisarm);
        eventTarget.removeEventListener(GRAPPLE_EVENTS.fire, onFire);
        eventTarget.removeEventListener(GRAPPLE_EVENTS.release, onRelease);
      }
      grappleHostRelease(state, nowFn());
      if (rope) { rope.hide(); if (rope.dispose) rope.dispose(); }
      lastReport = '';
      report();
    },
  };
}
