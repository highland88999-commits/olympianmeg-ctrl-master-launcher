// tests/grapple.test.mjs
// THE GRAPPLING HOOK — KINETIC (Merlin, 2026-11-03): the pure
// law in lib/earth2/grapple.js — range decisions, the hook's
// flight step, and the kinetic pull step (real velocity and
// acceleration, not a scripted zip).
//
// Run: node --test tests/grapple.test.mjs   (from the repo root)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as THREE from 'three';

import {
  GRAPPLE_RANGE_M,
  GRAPPLE_COOLDOWN_MS,
  GRAPPLE_HOOK_SPEED_MPS,
  GRAPPLE_PULL_ACCEL,
  GRAPPLE_PULL_MAX_SPEED,
  GRAPPLE_ARRIVE_DIST_M,
  GRAPPLE_ARMED_TAP_LIMITS,
  GRAPPLE_ARMED_TAP_MAX_DISPLACEMENT_PX,
  GRAPPLE_ARMED_TAP_MAX_DURATION_MS,
  GRAPPLE_HOOK_ITEM_ID,
  GRAPPLE_HOOK_SELF_SKIP_M,
  GRAPPLE_FOLIAGE_SKIP_HEIGHT_M,
  GRAPPLE_ROPE_COLOR,
  GRAPPLE_ROPE_LINGER_MS,
  GRAPPLE_ROPE_MAX_AGE_MS,
  isGrappleEquipped,
  isGrappleOwned,
  grappleOwnedUid,
  grappleRangeDecision,
  grappleButtonAction,
  grappleHookStep,
  grapplePullStep,
  grappleMinHitDistM,
  isGrappleSkippedFoliage,
  grappleHitSkipped,
  grappleTapHitSkipped,
  grappleTapPoint,
  grappleReachedTarget,
} from '../lib/earth2/grapple.js';
import {
  classifyTapGesture,
  TAP_MAX_DISPLACEMENT_PX,
  TAP_MAX_DURATION_MS,
} from '../lib/earth2/building.js';
import { EARTH2_MODEL_BY_SLUG } from '../lib/earth2/models.js';
import { STAGED_OBJECTS } from '../lib/earth2/staged-objects-data.js';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const scene = readFileSync(join(repo, 'components', 'earth2', 'Earth2World.jsx'), 'utf8');
const interiorRoom = readFileSync(join(repo, 'lib', 'earth2', 'interior-room.js'), 'utf8');

describe('grapple constants', () => {
  it('reaches 200 m, rests 3 s between throws', () => {
    assert.equal(GRAPPLE_RANGE_M, 200);
    assert.equal(GRAPPLE_COOLDOWN_MS, 3000);
  });
  it('has kinetic teeth: fast hook, strong pull, capped speed', () => {
    assert.ok(GRAPPLE_HOOK_SPEED_MPS > 0);
    assert.ok(GRAPPLE_PULL_ACCEL > 0);
    assert.ok(GRAPPLE_PULL_MAX_SPEED > 0);
    assert.ok(GRAPPLE_ARRIVE_DIST_M > 0);
  });
  it('pins the 200 m numbers: 120 m/s hook, 40 m/s pull cap, 12 s rope age', () => {
    // A 200 m throw crosses in ~1.7 s of flight; a 200 m pull
    // lands in ~5.3 s; the rope lives long enough for both plus
    // the 1 s linger (~8 s), with room under the 12 s cap.
    assert.equal(GRAPPLE_HOOK_SPEED_MPS, 120);
    assert.equal(GRAPPLE_PULL_MAX_SPEED, 40);
    assert.equal(GRAPPLE_ROPE_MAX_AGE_MS, 12000);
  });
  it('names the seeded hook item id', () => {
    assert.equal(GRAPPLE_HOOK_ITEM_ID, 'rusty-grappling-hook');
  });
});

describe('isGrappleEquipped', () => {
  it('is true for the equipped rusty grappling hook', () => {
    assert.equal(isGrappleEquipped({ kind: 'weapon', id: 'rusty-grappling-hook' }), true);
  });
  it('is false for other weapons, non-weapons and nothing', () => {
    assert.equal(isGrappleEquipped({ kind: 'weapon', id: 'preset-spear' }), false);
    assert.equal(isGrappleEquipped({ kind: 'material', id: 'rusty-grappling-hook' }), false);
    assert.equal(isGrappleEquipped(null), false);
    assert.equal(isGrappleEquipped(undefined), false);
  });
});

describe('isGrappleOwned / grappleOwnedUid', () => {
  const rec = { items: [
    { uid: 'a1', kind: 'material', id: 'wood' },
    { uid: 'h9', kind: 'weapon', id: 'rusty-grappling-hook' },
  ] };
  it('finds the hook anywhere in the backpack', () => {
    assert.equal(isGrappleOwned(rec), true);
    assert.equal(isGrappleOwned({ items: [] }), false);
    assert.equal(isGrappleOwned(null), false);
  });
  it('returns the hook uid for auto-equip', () => {
    assert.equal(grappleOwnedUid(rec), 'h9');
    assert.equal(grappleOwnedUid({ items: [] }), null);
  });
});

describe('grappleRangeDecision', () => {
  it('attaches at 200 m and under', () => {
    assert.equal(grappleRangeDecision(0), 'hit');
    assert.equal(grappleRangeDecision(200), 'hit');
    assert.equal(grappleRangeDecision(120), 'hit');
  });
  it('calls "too far" past 200 m', () => {
    assert.equal(grappleRangeDecision(200.01), 'too-far');
    assert.equal(grappleRangeDecision(250), 'too-far');
  });
  it('calls "nothing" when the ray found no ground at all', () => {
    assert.equal(grappleRangeDecision(Infinity), 'nothing');
  });
});

describe('grappleHookStep', () => {
  it('advances the hook along its velocity', () => {
    const n = grappleHookStep({ x: 0, y: 2, z: 0, vx: 60, vy: 0, vz: 0 }, 0.5);
    assert.equal(n.x, 30);
    assert.equal(n.y, 2);
    assert.equal(n.z, 0);
  });
});

describe('grappleButtonAction', () => {
  it('arms the gun when idle and unarmed', () => {
    assert.equal(
      grappleButtonAction({ armed: false, flying: false, pulling: false, cooling: false }),
      'arm',
    );
  });
  it('stands the gun down when armed and idle', () => {
    assert.equal(
      grappleButtonAction({ armed: true, flying: false, pulling: false, cooling: false }),
      'disarm',
    );
  });
  it('releases mid-flight or mid-pull, armed or not', () => {
    assert.equal(
      grappleButtonAction({ armed: true, flying: true, pulling: false, cooling: false }),
      'release',
    );
    assert.equal(
      grappleButtonAction({ armed: false, flying: false, pulling: true, cooling: false }),
      'release',
    );
    assert.equal(
      grappleButtonAction({ armed: true, flying: false, pulling: true, cooling: false }),
      'release',
    );
  });
  it('does nothing while reeling in', () => {
    assert.equal(
      grappleButtonAction({ armed: false, flying: false, pulling: false, cooling: true }),
      'cooldown',
    );
    assert.equal(
      grappleButtonAction({ armed: true, flying: false, pulling: false, cooling: true }),
      'cooldown',
    );
  });
});

// ---------------------------------------------------------------------------
// HOOK BUTTON FLOW (Merlin, 2026-11-13): the 🪝 button arms the gun;
// while armed, a tap on the scene fires the hook at the tapped
// object. Static wiring — the scene is too big to mount headless.
// ---------------------------------------------------------------------------
describe('hook button flow (scene wiring)', () => {
  it('the button shows the armed state: aria-pressed and an ARMED label', () => {
    assert.ok(scene.includes('aria-pressed={grappleArmed}'), 'button must expose the armed state');
    assert.ok(scene.includes("grappleArmed ? 'ARMED' : 'HOOK'"), 'button must read ARMED when live');
    assert.ok(
      scene.includes('Grappling hook armed — tap an object to grapple to it'),
      'armed button must say what a tap does next',
    );
  });
  it('the button click decides through grappleButtonAction, never fires directly', () => {
    assert.ok(scene.includes('grappleButtonAction({'), 'button must use the decision law');
    assert.ok(scene.includes("action === 'arm'"), 'button must arm');
    assert.ok(scene.includes("action === 'disarm'"), 'button must stand down');
    assert.ok(scene.includes("action === 'release'"), 'button must release mid-flight / mid-pull');
    assert.ok(!scene.includes("const status = grappleFireRef.current();\n            if (status === 'thrown')"),
      'button must not fire the hook itself any more');
  });
  it('an armed scene tap fires the hook at the tapped object', () => {
    assert.ok(scene.includes('function fireGrappleAtTap(e)'), 'tap-to-target must exist');
    const armedBranch = scene.slice(scene.indexOf('if (grappleArmedRef.current) {'));
    assert.ok(armedBranch.includes('fireGrappleAtTap(e);'),
      'handleTap must route armed taps to the grapple');
    assert.ok(armedBranch.includes('try {') && armedBranch.includes('Grapple misfired'),
      'a failed fire must be guarded and visible, never silent');
    assert.ok(scene.includes('startGrappleThrow({'), 'the tap must throw toward the tapped point');
    assert.ok(scene.includes('function startGrappleThrow(aimDir, target)'), 'the throw must take an aim and the tapped point');
  });
  it('the tap raycast skips shards, like the flying hook does', () => {
    // The tap reads the flag-only predicate (grappleTapPoint /
    // grappleTapHitSkipped) — the skip law itself is pinned by
    // the unit tests below, so this pins the wiring: the tap
    // must use the flag-only targeting, and shards must still
    // carry the flag the predicate reads.
    const fn = scene.slice(scene.indexOf('function fireGrappleAtTap(e)'));
    assert.ok(fn.includes('grappleTapPoint(hits)'), 'tap targeting must use the flag-only skip');
    assert.ok(interiorRoom.includes('group.userData.grappleSkip = true'), 'shards must carry grappleSkip');
  });
  it('a sky tap or a too-far tap keeps the gun armed', () => {
    const fn = scene.slice(scene.indexOf('function fireGrappleAtTap(e)'));
    assert.ok(fn.includes('Nothing to grab there'), 'sky tap must say so');
    assert.ok(fn.includes('Too far'), 'too-far tap must say so');
    assert.ok(fn.includes("pick.decision === 'too-far'"), 'range must gate the tap');
    assert.ok(fn.includes('grappleDistanceLabel(pick.dist)'), 'distance readout shown');
  });
  it('the scene reports live hook state to the button and stands down on teardown', () => {
    assert.ok(scene.includes('grappleStateRef.current = () => ({'), 'scene must report hook state');
    assert.ok(scene.includes('setGrappleArmed(false); // the gun stands down with the scene.'),
      'teardown must stand the gun down');
  });
});

describe('grapplePullStep', () => {
  it('arrives immediately when already at the anchor', () => {
    const r = grapplePullStep({ x: 10, z: 5 }, { x: 0, z: 0 }, { x: 10, z: 5 }, 0.016);
    assert.equal(r.arrived, true);
    assert.equal(r.x, 10);
    assert.equal(r.z, 5);
  });
  it('accelerates toward the anchor and gains speed (kinetics, not a script)', () => {
    const anchor = { x: 20, z: 0 };
    const s1 = grapplePullStep({ x: 0, z: 0 }, { x: 0, z: 0 }, anchor, 0.016);
    const s2 = grapplePullStep({ x: s1.x, z: s1.z }, { x: s1.vx, z: s1.vz }, anchor, 0.016);
    assert.ok(!s1.arrived, 'should still be travelling');
    assert.ok(s1.x > 0, 'should have moved toward the anchor');
    const sp1 = Math.hypot(s1.vx, s1.vz);
    const sp2 = Math.hypot(s2.vx, s2.vz);
    assert.ok(sp2 >= sp1, `speed should grow: ${sp1} -> ${sp2}`);
  });
  it('never exceeds the max pull speed', () => {
    const anchor = { x: 100, z: 0 };
    let w = { x: 0, z: 0 };
    let v = { x: 0, z: 0 };
    for (let i = 0; i < 600 && !v.arrived; i++) {
      const r = grapplePullStep(w, v, anchor, 0.016);
      const sp = Math.hypot(r.vx, r.vz);
      assert.ok(sp <= GRAPPLE_PULL_MAX_SPEED + 1e-9, `speed ${sp} over cap`);
      w = { x: r.x, z: r.z };
      v = { x: r.vx, z: r.vz };
      if (r.arrived) break;
    }
  });
  it('lands on the anchor without overshooting, even at full speed', () => {
    const anchor = { x: 10, z: 0 };
    let w = { x: 0, z: 0 };
    let v = { x: 0, z: 0 };
    let arrived = false;
    for (let i = 0; i < 600; i++) {
      const r = grapplePullStep(w, v, anchor, 0.016);
      w = { x: r.x, z: r.z };
      v = { x: r.vx, z: r.vz };
      if (r.arrived) { arrived = true; break; }
    }
    assert.ok(arrived, 'should arrive');
    assert.ok(Math.hypot(w.x - anchor.x, w.z - anchor.z) <= GRAPPLE_ARRIVE_DIST_M + 1e-9,
      `landed at ${w.x},${w.z}, anchor at ${anchor.x},${anchor.z}`);
  });
  it('a full 200 m pull lands in reasonable time, never past the cap', () => {
    // Merlin, 2026-11-14: the hook reaches 200 m, so the pull
    // must cross 200 m too — in seconds, not a minute.
    const anchor = { x: 200, z: 0 };
    let w = { x: 0, z: 0 };
    let v = { x: 0, z: 0 };
    let arrived = false;
    let frames = 0;
    for (let i = 0; i < 600; i++) {
      const r = grapplePullStep(w, v, anchor, 1 / 60);
      const sp = Math.hypot(r.vx, r.vz);
      assert.ok(sp <= GRAPPLE_PULL_MAX_SPEED + 1e-9, `speed ${sp} over cap`);
      w = { x: r.x, z: r.z };
      v = { x: r.vx, z: r.vz };
      frames = i + 1;
      if (r.arrived) { arrived = true; break; }
    }
    assert.ok(arrived, 'a 200 m pull must land');
    assert.ok(frames <= 400, `200 m pull took ${frames} frames (${(frames / 60).toFixed(1)} s) — too slow`);
    assert.ok(Math.hypot(w.x - anchor.x, w.z - anchor.z) <= GRAPPLE_ARRIVE_DIST_M + 1e-9,
      'the walker must stop at the anchor, not past it');
  });
});

describe('the rope outlives the longest throw (200 m range)', () => {
  it('the rope max age covers flight + pull + linger, with room', () => {
    // Worst case, measured by the law itself: a 200 m hook
    // flight, a 200 m pull, then the 1 s linger — the rope must
    // still be up when the walker lands, not hidden mid-pull by
    // the old 6 s stuck-rope cap.
    const anchor = { x: 200, z: 0 };
    let w = { x: 0, z: 0 };
    let v = { x: 0, z: 0 };
    let pullFrames = 0;
    for (let i = 0; i < 600; i++) {
      const r = grapplePullStep(w, v, anchor, 1 / 60);
      w = { x: r.x, z: r.z };
      v = { x: r.vx, z: r.vz };
      pullFrames = i + 1;
      if (r.arrived) break;
    }
    const flightS = GRAPPLE_RANGE_M / GRAPPLE_HOOK_SPEED_MPS;
    const pullS = pullFrames / 60;
    const lingerS = GRAPPLE_ROPE_LINGER_MS / 1000;
    const maxAgeS = GRAPPLE_ROPE_MAX_AGE_MS / 1000;
    assert.ok(flightS + pullS + lingerS < maxAgeS,
      `longest throw runs ${flightS.toFixed(1)} + ${pullS.toFixed(1)} + ${lingerS} = ${(flightS + pullS + lingerS).toFixed(1)} s, cap is ${maxAgeS} s`);
  });
  it('the scene failsafes the rope by the law, not a magic number', () => {
    assert.ok(scene.includes('GRAPPLE_ROPE_MAX_AGE_MS'), 'the scene must use the rope age law');
    assert.ok(scene.includes('performance.now() - grapple.ropeBorn > GRAPPLE_ROPE_MAX_AGE_MS'),
      'the stuck-rope failsafe must read the law');
    assert.ok(!scene.includes('grapple.ropeBorn > 6000'), 'the old 6 s rope cap must be gone');
  });
});

describe('armed aim tap law (Merlin, 2026-11-13 — the gun seemed dead on his phone)', () => {
  const tap = (dx, dy, ms) => ({ downX: 100, downY: 100, upX: 100 + dx, upY: 100 + dy, durationMs: ms });
  it('the armed law is looser than the strict tap law', () => {
    assert.ok(GRAPPLE_ARMED_TAP_MAX_DISPLACEMENT_PX > TAP_MAX_DISPLACEMENT_PX, 'armed allows more wander');
    assert.ok(GRAPPLE_ARMED_TAP_MAX_DURATION_MS > TAP_MAX_DURATION_MS, 'armed allows a slower press');
    assert.deepEqual(GRAPPLE_ARMED_TAP_LIMITS, {
      maxDisplacementPx: GRAPPLE_ARMED_TAP_MAX_DISPLACEMENT_PX,
      maxDurationMs: GRAPPLE_ARMED_TAP_MAX_DURATION_MS,
    });
  });
  it('a slow, wandering aim tap fires when armed but not when unarmed', () => {
    // 50 px wander, 1.2 s press: past the strict law, inside the armed law.
    const g = tap(50, 0, 1200);
    assert.equal(classifyTapGesture(g), false, 'strict law rejects it');
    assert.equal(classifyTapGesture(g, GRAPPLE_ARMED_TAP_LIMITS), true, 'armed law accepts it');
  });
  it('a real drag still never taps, even when armed', () => {
    assert.equal(classifyTapGesture(tap(200, 0, 300), GRAPPLE_ARMED_TAP_LIMITS), false, 'far drag');
    assert.equal(classifyTapGesture(tap(0, 0, 3000), GRAPPLE_ARMED_TAP_LIMITS), false, 'long hold');
    assert.equal(classifyTapGesture(tap(10, 0, 300), GRAPPLE_ARMED_TAP_LIMITS), true, 'quick close tap');
  });
  it('the scene wires the armed law into pointerup and rescues a cancelled tap', () => {
    assert.ok(scene.includes('GRAPPLE_ARMED_TAP_LIMITS'), 'scene imports the armed limits');
    assert.ok(scene.includes('grappleArmedRef.current ? GRAPPLE_ARMED_TAP_LIMITS : undefined'),
      'pointerup uses the armed law only while armed');
    assert.ok(scene.includes('function onPointerCancel(e)'), 'pointercancel takes the event');
    assert.ok(scene.includes('PHONE TAP RESCUE'),
      'pointercancel rescue is labelled');
    assert.ok(scene.includes('Grapple misfired — ${why}'),
      'a failed fire shows a notice naming the reason instead of failing silently');
  });
});

describe('grappleMinHitDistM — the shrunken eye (Merlin, 2026-11-14: third grapple report)', () => {
  it('skips the leaves in a shrunken walker\'s face, not the world', async () => {
    const { grappleMinHitDistM } = await import('../lib/earth2/grapple.js');
    // Full size: the old 0.5 m skip (the walker's own body).
    assert.equal(grappleMinHitDistM(1), 0.5);
    // Shrunken (eye 0.425 m, inside the ground plants): the skip
    // grows to 1.0 m, past the leaves — a tap on a tree past the
    // plants reaches the tree instead of attaching to a leaf a
    // hand's breadth away and pulling nowhere.
    assert.equal(grappleMinHitDistM(0.25), 1.0);
    // Between the two it grows toward the leaf skip (0.5 m at
    // half size is 0.83 m — past the plants, short of the cap).
    assert.ok(grappleMinHitDistM(0.5) > 0.5 && grappleMinHitDistM(0.5) < 1.0);
    assert.ok(grappleMinHitDistM(0.5) > grappleMinHitDistM(0.75));
    // Never below the body skip, never above the leaf skip.
    assert.equal(grappleMinHitDistM(2), 0.5);
    assert.equal(grappleMinHitDistM(0), 1.0);
  });
});

// ---------------------------------------------------------------------------
// GRAPPLE GUN VIEWMODEL (Merlin, Dec 5, 2026 — ordered 04:29):
// the actual gun visible in hand when equipped. Earth 2 is
// first-person with no visible body, so the gun rides on the
// CAMERA (the same fitted GLB Middle-earth mounts on its hero's
// body), never a raycast target — it sits in front of the lens.
// ---------------------------------------------------------------------------
describe('grapple gun viewmodel (scene wiring)', () => {
  it('loads the rusty grappling hook GLB through the shared weapon CGI', () => {
    assert.ok(scene.includes("import { cgiForWeapon, loadWeaponGroup } from '@/lib/weapons/cgi';"),
      'the scene must use the shared weapon CGI');
    assert.ok(scene.includes('cgiForWeapon({ id: GRAPPLE_HOOK_ITEM_ID, weaponClass: \'spear\' })'),
      'the viewmodel must be the rusty grappling hook, spear class');
    assert.ok(scene.includes("weaponClass: 'spear'"), 'the fallback build must be the spear, not a blade');
  });
  it('mounts the gun on the camera, and the camera joins the scene', () => {
    assert.ok(scene.includes('scene.add(camera)'), 'camera children only render when the camera is in the scene');
    assert.ok(scene.includes("gunMount.name = 'grapple-gun-viewmodel'"), 'the mount must be named');
    assert.ok(scene.includes('camera.add(gunMount)'), 'the gun must ride on the camera');
    assert.ok(scene.includes('gunMount.visible = false'), 'the gun starts hidden');
  });
  it('the gun never raycasts — it sits in front of the lens', () => {
    assert.ok(scene.includes('group.traverse((o) => { o.raycast = () => {}; o.frustumCulled = false; });'),
      'every gun mesh must be raycast-proof and never culled');
  });
  it('the gun shows on foot while equipped, never while driving or building', () => {
    assert.ok(scene.includes('gunMount.visible = grappleEquippedRef.current && !drivingRef.current && !buildModeRef.current.active;'),
      'visibility must be equipped + on foot');
    assert.ok(scene.includes('grappleEquippedRef.current = grappleEquipped;'),
      'the frame loop must read the live equipped state through a ref');
    assert.ok(scene.includes("gunMount.position.y = grappleArmedRef.current ? -0.20 : -0.26;"),
      'armed, the gun must ride a touch higher — the ready cue');
  });
  it('the rope and the hook leave from the gun muzzle when it is up', () => {
    assert.ok(scene.includes('gunMuzzleObj.position.set(0, 1.75, 0)'), 'the muzzle must sit at the fitted tip');
    assert.ok(scene.includes('const muzzle = gunMuzzleWorldPos();'), 'the rope must start at the muzzle');
    assert.ok(scene.includes('const muzzlePos = gunMuzzleWorldPos();'), 'the hook must start at the muzzle');
    assert.ok(scene.includes('if (!gunMuzzleObj || !gunMount.visible) return null;'),
      'no muzzle, no viewmodel: the eye is the fallback');
  });
});

describe('grappleReachedTarget — the hook attaches when it reaches the tapped spot', () => {
  it('the self-skip is only the hook head: 5 cm', () => {
    assert.equal(GRAPPLE_HOOK_SELF_SKIP_M, 0.05);
  });
  it('attaches when the segment passes the target, even stepping over it', () => {
    // 120 m/s at 60 fps: a 2 m segment stepping over a point at 1 m.
    assert.equal(grappleReachedTarget({ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), true);
    // The segment passes 0.5 m beside the target — inside the 0.6 m arrive distance.
    assert.equal(grappleReachedTarget({ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 1, y: 0.5, z: 0 }), true);
    // Exactly at the arrive distance.
    assert.equal(grappleReachedTarget({ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 1, y: 0.6, z: 0 }), true);
  });
  it('does not attach when the segment misses the target', () => {
    assert.equal(grappleReachedTarget({ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 1, y: 2, z: 0 }), false);
    assert.equal(grappleReachedTarget({ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 5, y: 0, z: 0 }), false);
    assert.equal(grappleReachedTarget({ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }), false);
  });
  it('needs a real segment and a real target', () => {
    assert.equal(grappleReachedTarget(null, { x: 2, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), false);
    assert.equal(grappleReachedTarget({ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, null), false);
    // A zero-length segment still counts when it sits on the target.
    assert.equal(grappleReachedTarget({ x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), true);
  });
});

describe('fire + pull end to end (Merlin, 2026-11-14 — fourth grapple report)', () => {
  it('a throw at a 10 m target flies there, attaches, and the pull carries the walker to it', () => {
    // The law, end to end: the hook flies at 120 m/s toward the
    // tapped point; once it arrives the kinetic pull accelerates
    // the walker to the anchor and lands there, never past it.
    const target = { x: 10, y: 1.7, z: 0 };
    // grappleHookStep returns the new position only — the
    // velocity lives with the caller, as in the scene. The
    // attach check reads the flown SEGMENT through the arrival
    // law (grappleReachedTarget) — at 120 m/s one frame spans
    // 2 m, so an endpoint check would step over the target.
    let hx = 0, hy = 1.7, hz = 0;
    const hvx = GRAPPLE_HOOK_SPEED_MPS, hvz = 0;
    let attached = false;
    for (let i = 0; i < 120; i++) {
      const px = hx, py = hy, pz = hz;
      const n = grappleHookStep({ x: hx, y: 1.7, z: hz, vx: hvx, vy: 0, vz: hvz }, 1 / 60);
      hx = n.x; hy = n.y; hz = n.z;
      if (grappleReachedTarget({ x: px, y: py, z: pz }, { x: hx, y: hy, z: hz }, target)) { attached = true; break; }
    }
    assert.ok(attached, 'the hook must reach the tapped point');
    let walker = { x: 0, z: 0 };
    let vel = { x: 0, z: 0 };
    let arrived = false;
    for (let i = 0; i < 600; i++) {
      const r = grapplePullStep(walker, vel, target, 1 / 60);
      walker = { x: r.x, z: r.z };
      vel = { x: r.vx, z: r.vz };
      if (r.arrived) { arrived = true; break; }
    }
    assert.ok(arrived, 'the pull must land the walker at the anchor');
    assert.ok(Math.hypot(walker.x - target.x, walker.z - target.z) <= GRAPPLE_ARRIVE_DIST_M + 1e-9,
      'the walker must stop at the anchor, not past it');
  });
  it('the tick steps the flying hook and applies the kinetic pull while pulling', () => {
    assert.ok(scene.includes("if (grapple.flying && !grapple.attached) {"),
      'the tick must step the flying hook');
    assert.ok(scene.includes('const res = stepGrappleHook(dt);'),
      'the tick must run the hook flight step');
    assert.ok(scene.includes('if (grapple.pulling) {'),
      'the tick must run the pull block while pulling');
    assert.ok(scene.includes('const step = grapplePullStep('),
      'the pull block must use the kinetic pull law');
    assert.ok(scene.includes('grapple.pulling = true;'),
      'attaching the hook must start the pull');
  });
});

describe('visible rope + hook head (Merlin, 2026-11-14 — fourth grapple report: "not slinging the rope")', () => {
  it('the rope is a real cylinder with width, not a 1 px line', () => {
    // THREE.Line linewidth is ignored on phones — the old rope
    // was invisible even when the throw worked, so the sling
    // never showed. A cylinder has real width at any distance.
    assert.ok(scene.includes('CylinderGeometry(0.035, 0.035, 1, 6, 1, true)'),
      'the rope must be a cylinder with real width');
    assert.ok(!scene.includes('new THREE.Line(geo, mat)'),
      'no 1 px line rope must remain');
    assert.ok(scene.includes('setFromUnitVectors(_ropeUp, _ropeDir)'),
      'the rope must stretch between the hand and the hook/anchor every frame');
  });
  it('a bright hook head rides the rope far end, unlit so it reads at night', () => {
    assert.ok(scene.includes('hookHead: null'), 'the grapple state must carry the hook head');
    assert.ok(scene.includes('SphereGeometry(0.12, 10, 8)'), 'the hook head must be a visible sphere');
    assert.ok(scene.includes("MeshBasicMaterial({ color: 0xffc44d })"),
      'the hook head must be bright amber and unlit');
    assert.ok(scene.includes('grapple.hookHead.position.set(bx, by, bz)'),
      'the hook head must track the hook while flying and the anchor once attached');
  });
  it('hiding the rope hides the hook head too, and both are disposed', () => {
    const fn = scene.slice(scene.indexOf('function hideGrappleRope()'));
    assert.ok(fn.includes('scene.remove(grapple.hookHead)'), 'hide must remove the hook head');
    assert.ok(fn.includes('grapple.hookHead.geometry.dispose()'), 'hide must dispose the hook head');
    assert.ok(fn.includes('grapple.hookHead = null'), 'hide must clear the hook head');
  });
  it('the rope is posed from the first frame of the throw, not one frame late', () => {
    const fn = scene.slice(scene.indexOf('function showGrappleRope()'));
    assert.ok(fn.includes('updateGrappleRope();'), 'showing the rope must pose it at once');
  });
});

// ---------------------------------------------------------------------------
// GROUND FOLIAGE (Merlin, 2026-11-14 — fifth grapple report): the
// distance skip was not enough — the plants on his parcel stretch
// past 1.0 m, so every throw still caught the first leaf. Short
// plants are never a target now: the hook flies past their leaves.
// ---------------------------------------------------------------------------
describe('isGrappleSkippedFoliage — ground leaves, not targets', () => {
  it('skips short plants, keeps tall trees grappleable', () => {
    assert.equal(GRAPPLE_FOLIAGE_SKIP_HEIGHT_M, 4, 'the line sits in the clean gap (3 m cover, 7 m trees)');
    assert.equal(isGrappleSkippedFoliage('plant', 0.6), true, 'fern ground cover');
    assert.equal(isGrappleSkippedFoliage('plant', 3), true, 'cycad palm');
    assert.equal(isGrappleSkippedFoliage('plant', 8), false, 'tree fern keeps its trunk');
    assert.equal(isGrappleSkippedFoliage('vegetation', 2), true, 'shrub cluster');
    assert.equal(isGrappleSkippedFoliage('vegetation', 22), false, 'lodgepole pine keeps its trunk');
  });
  it('only foliage kinds skip, and only with a real height', () => {
    assert.equal(isGrappleSkippedFoliage('building', 2), false, 'a 2 m building is still a target');
    assert.equal(isGrappleSkippedFoliage('dinosaur', 1), false, 'a small dino is still a target');
    assert.equal(isGrappleSkippedFoliage('plant', undefined), false, 'no height, no skip');
    assert.equal(isGrappleSkippedFoliage('plant', NaN), false, 'a bad height never skips');
    assert.equal(isGrappleSkippedFoliage('plant', 4), false, 'exactly 4 m is a target, not leaves');
  });
});

describe('ground foliage, against the real data', () => {
  it('every native plant classifies on the right side of the line', () => {
    const small = ['fern-ground-cover', 'club-moss', 'horsetail-reeds', 'cycad-palm', 'bennettitales'];
    const tall = ['tree-fern', 'magnolia', 'ginkgo-tree', 'araucaria', 'giant-conifer'];
    for (const slug of small) {
      const e = EARTH2_MODEL_BY_SLUG.get(slug);
      assert.ok(e, `model ${slug} must exist`);
      assert.equal(isGrappleSkippedFoliage(e.kind, e.scaleM), true, `${slug} (${e.scaleM} m) must skip`);
    }
    for (const slug of tall) {
      const e = EARTH2_MODEL_BY_SLUG.get(slug);
      assert.ok(e, `model ${slug} must exist`);
      assert.equal(isGrappleSkippedFoliage(e.kind, e.scaleM), false, `${slug} (${e.scaleM} m) must stay grappleable`);
    }
  });
  it('every staged vegetation placement classifies: only tufts and shrubs skip', () => {
    const veg = STAGED_OBJECTS.filter((o) => o.category === 'vegetation');
    assert.equal(veg.length, 1141, 'staged vegetation count must match the inventory');
    const skipped = veg.filter((o) => isGrappleSkippedFoliage(o.category, o.scaleM));
    assert.equal(skipped.length, 448, 'only the 2 m tufts and shrubs skip');
    assert.deepEqual(
      [...new Set(skipped.map((o) => o.assetId))].sort(),
      ['e002-prairie-grass-tufts', 'e020-shrub-cluster'],
      'no tree may ever skip',
    );
    assert.equal(veg.length - skipped.length, 693, 'every staged tree stays grappleable');
  });
});

// A toy scene for the raycaster tests: a flagged fern (a leaf
// in the walker's face) in front of a rock (the real target).
// The flag sits on the fern's GROUP, not the mesh — exactly as
// the scene sets it at build time — so the ancestor walk is
// what the test exercises.
function toyScene() {
  const s = new THREE.Scene();
  const fern = new THREE.Group();
  fern.userData.grappleSkip = true;
  const fernMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.2), new THREE.MeshBasicMaterial());
  fernMesh.position.set(0, 0.5, 1.5);
  fern.add(fernMesh);
  const rock = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial());
  rock.position.set(0, 1, 6);
  s.add(fern, rock);
  s.updateMatrixWorld(true);
  return { s, fern, fernMesh, rock };
}

describe('grappleHitSkipped / grappleTapPoint — the shared skip, with a real raycaster', () => {
  it('the tap ray passes the flagged fern and lands on the rock behind it', () => {
    const { s } = toyScene();
    const rc = new THREE.Raycaster(new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(0, 0, 1), 0, GRAPPLE_RANGE_M);
    const hits = rc.intersectObjects(s.children, true);
    assert.ok(hits.length >= 2, 'the ray must meet both the fern and the rock');
    const point = grappleTapPoint(hits, 0.5);
    assert.ok(point, 'a target must remain after the skip');
    assert.ok(Math.abs(point.z - 5) < 1e-6, `the point must be the rock face at z=5, got z=${point.z}`);
  });
  it('without the flag the same ray catches the fern — the flag is what saves the throw', () => {
    const { s, fern } = toyScene();
    fern.userData.grappleSkip = false;
    const rc = new THREE.Raycaster(new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(0, 0, 1), 0, GRAPPLE_RANGE_M);
    const hits = rc.intersectObjects(s.children, true);
    const point = grappleTapPoint(hits, 0.5);
    assert.ok(Math.abs(point.z - 1.4) < 1e-6, `unflagged, the point must be the fern face at z=1.4, got z=${point.z}`);
  });
  it('a near unflagged hit IS the target — the old distance skip ate what the user touched', () => {
    // EARTH 2 IN-BETWEEN (Dec 5, 2026): the tap no longer skips
    // a solid surface for being near. His video: the camera
    // against a dino's skin, tap, "Too far" — the skin a hand's
    // breadth away was skipped, so the tap promised nothing.
    // The fern face sits 1.4 m out, unflagged: it is the target.
    const { s, fern } = toyScene();
    fern.userData.grappleSkip = false;
    const rc = new THREE.Raycaster(new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(0, 0, 1), 0, GRAPPLE_RANGE_M);
    const hits = rc.intersectObjects(s.children, true);
    const point = grappleTapPoint(hits);
    assert.ok(Math.abs(point.z - 1.4) < 1e-6, `unflagged and near, the point must be the fern face at z=1.4, got z=${point.z}`);
    // The flag is what saves a throw from the leaves now — flag
    // the fern and the same tap lands on the rock behind it.
    fern.userData.grappleSkip = true;
    const hits2 = rc.intersectObjects(s.children, true);
    const point2 = grappleTapPoint(hits2);
    assert.ok(Math.abs(point2.z - 5) < 1e-6, `flagged, the point must be the rock face at z=5, got z=${point2.z}`);
  });
  it('grappleTapHitSkipped skips only flags — never a near solid surface', () => {
    const { fernMesh, rock } = toyScene();
    assert.equal(grappleTapHitSkipped({ distance: 0.1, object: rock }), false,
      'a rock a hand\'s breadth away is a target');
    assert.equal(grappleTapHitSkipped({ distance: 5, object: fernMesh }), true,
      'the flagged fern skips at any distance');
    assert.equal(grappleTapHitSkipped({ distance: 0.1, object: fernMesh }), true,
      'the flagged fern skips even point-blank');
    const sky = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    sky.userData.isSky = true;
    assert.equal(grappleTapHitSkipped({ distance: 5, object: sky }), true, 'sky skips');
  });
  it('grappleHitSkipped walks ancestors: a flag on the group skips the mesh inside it', () => {
    const { fernMesh, rock } = toyScene();
    assert.equal(
      grappleHitSkipped({ distance: 5, object: fernMesh }, 0.5), true,
      'the mesh inherits the group flag',
    );
    assert.equal(
      grappleHitSkipped({ distance: 5, object: rock }, 0.5), false,
      'an unflagged mesh with unflagged parents never skips',
    );
  });
  it('grappleHitSkipped also skips the sky, and returns null when nothing may catch', () => {
    const sky = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    sky.userData.isSky = true;
    assert.equal(grappleHitSkipped({ distance: 5, object: sky }, 0.5), true, 'sky skips');
    assert.equal(grappleTapPoint([], 0.5), null, 'no hits, no point');
    assert.equal(grappleTapPoint(null, 0.5), null, 'no ray, no point');
  });
  it('both scene raycasts skip flags — the hook with a 5 cm self-skip, the tap with no distance skip', () => {
    const hook = scene.slice(scene.indexOf('function stepGrappleHook'));
    assert.ok(hook.includes('grappleHitSkipped(h, GRAPPLE_HOOK_SELF_SKIP_M)'),
      'the flying hook must skip only its own head');
    assert.ok(hook.includes('grappleReachedTarget(prev, next, grapple.target)'),
      'the flying hook must attach when it reaches the tapped point');
    const tap = scene.slice(scene.indexOf('function fireGrappleAtTap(e)'));
    assert.ok(tap.includes('grappleTapPoint(hits)'), 'the tap ray must use the flag-only skip');
  });
  it('the tap point rides with the throw, and a camera-aimed throw carries none', () => {
    const fn = scene.slice(scene.indexOf('function startGrappleThrow(aimDir, target)'));
    assert.ok(fn.includes('grapple.target = target || null;'), 'the throw must own its tapped point');
    const tap = scene.slice(scene.indexOf('function fireGrappleAtTap(e)'));
    assert.ok(tap.includes('}, point);'), 'the tap must hand its point to the throw');
  });
});

describe('tap → throw → rope → pull, end to end (fifth report)', () => {
  it('a tap on the rock throws the hook there, the rope shows, and the pull carries the walker to it', () => {
    // TAP: the ray passes the flagged fern and picks the rock.
    const { s } = toyScene();
    const rc = new THREE.Raycaster(new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(0, 0, 1), 0, GRAPPLE_RANGE_M);
    const hits = rc.intersectObjects(s.children, true);
    const point = grappleTapPoint(hits);
    assert.ok(point, 'the tap must find a target past the leaves');
    // RANGE: the rock face is 5 m out — inside the 200 m reach.
    const dist = Math.hypot(point.x - 0, point.y - 0.5, point.z - 0);
    assert.equal(grappleRangeDecision(dist), 'hit');
    // THROW: the hook flies at 120 m/s toward the tapped point.
    const dir = { x: (point.x - 0) / dist, y: (point.y - 0.5) / dist, z: (point.z - 0) / dist };
    let hx = 0, hy = 0.5, hz = 0;
    let attached = false;
    for (let i = 0; i < 120; i++) {
      const px = hx, py = hy, pz = hz;
      const n = grappleHookStep(
        { x: hx, y: hy, z: hz, vx: dir.x * GRAPPLE_HOOK_SPEED_MPS, vy: dir.y * GRAPPLE_HOOK_SPEED_MPS, vz: dir.z * GRAPPLE_HOOK_SPEED_MPS },
        1 / 60,
      );
      hx = n.x; hy = n.y; hz = n.z;
      // The scene attaches by the arrival law
      // (grappleReachedTarget) when the flown segment passes the
      // tapped point — at 120 m/s one frame spans 2 m, so an
      // endpoint check would step over the target.
      if (grappleReachedTarget(
        { x: px, y: py, z: pz }, { x: hx, y: hy, z: hz }, point)) { attached = true; break; }
    }
    assert.ok(attached, 'the hook must reach the tapped point');
    // PULL: the kinetic pull carries the walker to the anchor.
    let walker = { x: 0, z: 0 };
    let vel = { x: 0, z: 0 };
    let arrived = false;
    for (let i = 0; i < 600; i++) {
      const r = grapplePullStep(walker, vel, { x: point.x, z: point.z }, 1 / 60);
      walker = { x: r.x, z: r.z };
      vel = { x: r.vx, z: r.vz };
      if (r.arrived) { arrived = true; break; }
    }
    assert.ok(arrived, 'the pull must land the walker at the anchor');
    assert.ok(Math.hypot(walker.x - point.x, walker.z - point.z) <= GRAPPLE_ARRIVE_DIST_M + 1e-9,
      'the walker must stop at the anchor, not past it');
    // ROPE: the throw shows it — the scene wires the throw to the
    // rope, and the rope is black with a 1 s linger.
    const throwFn = scene.slice(scene.indexOf('function startGrappleThrow(aimDir, target)'));
    assert.ok(throwFn.includes('showGrappleRope();'), 'the throw must show the rope');
    assert.equal(GRAPPLE_ROPE_COLOR, 0x000000, 'the rope must be black (Merlin Dec 27)');
    assert.equal(GRAPPLE_ROPE_LINGER_MS, 1000, 'the rope must linger a full second after landing');
  });
});

describe('the foliage flag is set where the meshes are built (fifth report)', () => {
  it('native plants, dressing foliage, and staged clones all flag short plants', () => {
    const plantFn = scene.slice(
      scene.indexOf('async function placePlantSpecies'),
      scene.indexOf('async function placeLandSpecies'),
    );
    assert.ok(
      plantFn.includes('if (isGrappleSkippedFoliage(entry.kind, entry.scaleM)) root.userData.grappleSkip = true;'),
      'native plants must flag short plants at build time',
    );
    const scatterFn = scene.slice(
      scene.indexOf('async function placeScatterUnit'),
      scene.indexOf('async function placeStreamUnit'),
    );
    assert.ok(
      scatterFn.includes('if (isGrappleSkippedFoliage(entry.kind, entry.scaleM)) root.userData.grappleSkip = true;'),
      'dressing foliage must flag short plants at build time',
    );
    const stagedFn = scene.slice(
      scene.indexOf('function updateStagedVisibility()'),
      scene.indexOf('// The dressing\'s procedural assets'),
    );
    assert.ok(
      stagedFn.includes('if (isGrappleSkippedFoliage(rec.p.category, rec.p.scaleM)) clone.userData.grappleSkip = true;'),
      'staged vegetation clones must flag short plants at build time',
    );
  });
});

describe('the notice renders at top level (fifth report)', () => {
  it('the pill left the CONTROLS panel and sits below the steal button', () => {
    const panelStart = scene.indexOf('🎛️ CONTROLS');
    const panelEnd = scene.indexOf('</E2Panel>', panelStart);
    const panelBody = scene.slice(panelStart, panelEnd);
    assert.ok(!panelBody.includes('{notice && ('), 'the notice must not live inside the CONTROLS panel any more');
    const stealIdx = scene.indexOf('STEAL PROMPT — TOP LEVEL');
    const noticeIdx = scene.indexOf('NOTICE — TOP LEVEL');
    assert.ok(stealIdx > 0 && noticeIdx > stealIdx, 'the notice must sit below the steal button, never over it');
    const pillStart = scene.indexOf('{notice && (', noticeIdx);
    const pill = scene.slice(pillStart, pillStart + 500);
    assert.ok(pill.includes('pointer-events-none'), 'the notice must let taps through to the scene');
    // COMPASS + COMPANION ROUND (Merlin, Dec 2, 2026): the pill
    // moved to bottom-centre — at top-centre it overlapped the
    // floating creature labels (the "Pteranodon returns to your
    // backpack" toast sat on the "Pterodactylus" label in his Dec
    // 2 video). It still sits below the steal button in the file,
    // clear of it, and clear of the joystick/HOOK/driving strip.
    assert.ok(pill.includes('bottom-[6rem]'), 'the notice must sit at bottom-centre, clear of the labels and the steal button');
    assert.ok(pill.includes('{notice}'), 'the pill must render the notice text');
  });
  it('the notice is not gated to on-foot-only: driving and building messages still show', () => {
    const noticeIdx = scene.indexOf('NOTICE — TOP LEVEL');
    const pillStart = scene.indexOf('{notice && (', noticeIdx);
    const pill = scene.slice(pillStart, pillStart + 500);
    assert.ok(!pill.includes('!driving'), 'no driving gate on the notice');
    assert.ok(!pill.includes('!buildMode'), 'no build-mode gate on the notice');
  });
});

describe('the rope is black everywhere (Merlin Dec 27 2026)', () => {
  it('the rope is black, not amber/cyan/rusty tan', () => {
    assert.ok(!scene.includes('0xd9a45b'), 'no rusty-tan rope must remain');
    assert.ok(!/altRope.*0x6ee7ff/.test(scene), 'no cyan alt rope must remain');
    assert.ok(scene.includes('GRAPPLE_ROPE_COLOR'), 'the scene must use the rope colour law');
    assert.ok(scene.includes('MeshBasicMaterial({ color: GRAPPLE_ROPE_COLOR })'),
      'the rope must be unlit black (GRAPPLE_ROPE_COLOR)');
  });
  it('the rope lingers a full second after landing', () => {
    assert.ok(scene.includes('performance.now() + GRAPPLE_ROPE_LINGER_MS'),
      'landing must linger by the law, not a magic number');
    assert.ok(!scene.includes('performance.now() + 350'), 'the old 350 ms linger must be gone');
  });
});
