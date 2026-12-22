// tests/medusa-gaze.test.mjs
// MEDUSA'S GAZE PETRIFIES THE WALKER (Merlin, 2026-12-05): when
// the walker stands in Medusa's gaze, the walker turns to stone —
// their statue stands where they fell (solid, 1.4 m) and they wake
// in the Lake of Fire in Hell. The gaze is the SAME cone as the
// head's (50 m, ±24°); only the direction differs (she faces,
// not the holder). The head path is NOT touched by this round.
// Run: node --test tests/medusa-gaze.test.mjs   (from the repo root)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  MEDUSA_POS,
  PETRIFY_ARC_COS,
  PETRIFY_ARC_HALF_RAD,
  PETRIFY_RANGE_M,
  PETRIFY_RESPAWN,
  STATUE_SOLID_RADIUS_M,
  blockedByStatue,
  foesInPetrifyCone,
  medusaFacingYaw,
  sanitizeStatue,
  statueRecordFor,
  walkerInMedusaGaze,
} from '../lib/nether-realm/medusa.js';
import { CHAIN_RANGE_M } from '../lib/ghost-rider/chain.js';

const pageSrc = readFileSync(new URL('../app/nether-realm/page.jsx', import.meta.url), 'utf8');
const worldSrc = readFileSync(new URL('../app/nether-realm/world3d.js', import.meta.url), 'utf8');
const medusaSrc = readFileSync(new URL('../lib/nether-realm/medusa.js', import.meta.url), 'utf8');
const chainSrc = readFileSync(new URL('../lib/ghost-rider/chain.js', import.meta.url), 'utf8');
const routeSrc = readFileSync(new URL('../app/api/medusa/gaze-statues/route.js', import.meta.url), 'utf8');

/** Patrol position for angle a (6 m ring around the lair centre). */
function patrolPos(a) {
  return { x: MEDUSA_POS.x + 6 * Math.cos(a), z: MEDUSA_POS.z + 6 * Math.sin(a) };
}

/** Normalise an angle to [-π, π] for comparison. */
function norm(a) {
  return ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
}

describe('the gaze numbers', () => {
  it('is the head gaze cone: 50 m, ±24° — the chain.js "15 m" note was stale', () => {
    // Nov 15 ~04:19: "Expand the radius to 50 meters for medusas
    // gaze". The chain.js note ("the Medusa gaze is 15 m ±24°")
    // was written before that expansion.
    assert.equal(PETRIFY_RANGE_M, 50);
    assert.equal(PETRIFY_ARC_HALF_RAD, 0.42);
    assert.ok(Math.abs(PETRIFY_ARC_COS - Math.cos(0.42)) < 1e-12);
    assert.ok(!chainSrc.includes('the Medusa gaze is 15 m'), 'no stale 15 m gaze note survives');
    assert.ok(chainSrc.includes('PETRIFY_RANGE_M'), 'the chain note points at the gaze law');
    assert.equal(CHAIN_RANGE_M, 300, 'chain reaches 300 m (Dec 22), past the 50 m gaze');
  });

  it('wakes the victim in the Lake of Fire in Hell', () => {
    assert.deepEqual(PETRIFY_RESPAWN, { route: '/hell', place: 'the Lake of Fire' });
  });
});

describe("Medusa's facing, from her live patrol position alone", () => {
  it('faces along the patrol tangent at every quadrant', () => {
    // a=0: tangent (-sin 0, cos 0) = (0, +1) → yaw π.
    // (Compare by angular difference: π and -π are the same yaw.)
    assert.ok(Math.abs(norm(medusaFacingYaw(patrolPos(0).x, patrolPos(0).z) - Math.PI)) < 1e-9);
    // a=π/2: tangent (-1, 0) → yaw π/2.
    assert.ok(Math.abs(norm(medusaFacingYaw(patrolPos(Math.PI / 2).x, patrolPos(Math.PI / 2).z) - Math.PI / 2)) < 1e-9);
    // a=π: tangent (0, -1) → yaw 0.
    assert.ok(Math.abs(norm(medusaFacingYaw(patrolPos(Math.PI).x, patrolPos(Math.PI).z))) < 1e-9);
    // a=-π/2: tangent (+1, 0) → yaw -π/2.
    assert.ok(Math.abs(norm(medusaFacingYaw(patrolPos(-Math.PI / 2).x, patrolPos(-Math.PI / 2).z) + Math.PI / 2)) < 1e-9);
  });

  it('at the ring centre (reduced motion — she never leaves it) she faces yaw π', () => {
    assert.ok(Math.abs(norm(medusaFacingYaw(MEDUSA_POS.x, MEDUSA_POS.z) - Math.PI)) < 1e-9);
  });
});

describe('walkerInMedusaGaze', () => {
  it('petrifies dead ahead inside 50 m, not behind, not past 50 m', () => {
    const m = patrolPos(0); // facing +z (yaw π)
    assert.equal(walkerInMedusaGaze(m.x, m.z + 10, m.x, m.z), true);
    assert.equal(walkerInMedusaGaze(m.x, m.z + 50, m.x, m.z), true);
    assert.equal(walkerInMedusaGaze(m.x, m.z + 51, m.x, m.z), false);
    assert.equal(walkerInMedusaGaze(m.x, m.z - 10, m.x, m.z), false);
    assert.equal(walkerInMedusaGaze(m.x + 10, m.z, m.x, m.z), false);
  });

  it('respects the ±24° cone edge (20° in, 25° out)', () => {
    const m = patrolPos(0); // facing +z
    const d = 10;
    const in20 = { x: m.x + d * Math.sin((20 * Math.PI) / 180), z: m.z + d * Math.cos((20 * Math.PI) / 180) };
    const out25 = { x: m.x + d * Math.sin((25 * Math.PI) / 180), z: m.z + d * Math.cos((25 * Math.PI) / 180) };
    assert.equal(walkerInMedusaGaze(in20.x, in20.z, m.x, m.z), true);
    assert.equal(walkerInMedusaGaze(out25.x, out25.z, m.x, m.z), false);
  });

  it('sweeps with her patrol — the danger is where she faces, every quadrant', () => {
    const mEast = patrolPos(Math.PI / 2); // facing -x
    assert.equal(walkerInMedusaGaze(mEast.x - 10, mEast.z, mEast.x, mEast.z), true);
    assert.equal(walkerInMedusaGaze(mEast.x + 10, mEast.z, mEast.x, mEast.z), false);
    const mNorth = patrolPos(Math.PI); // facing -z
    assert.equal(walkerInMedusaGaze(mNorth.x, mNorth.z - 10, mNorth.x, mNorth.z), true);
    const mWest = patrolPos(-Math.PI / 2); // facing +x
    assert.equal(walkerInMedusaGaze(mWest.x + 10, mWest.z, mWest.x, mWest.z), true);
    assert.equal(walkerInMedusaGaze(mWest.x - 10, mWest.z, mWest.x, mWest.z), false);
  });

  it('standing exactly on her is in the gaze; non-finite is not', () => {
    const m = patrolPos(0);
    assert.equal(walkerInMedusaGaze(m.x, m.z, m.x, m.z), true);
    assert.equal(walkerInMedusaGaze(NaN, m.z, m.x, m.z), false);
    assert.equal(walkerInMedusaGaze(m.x, undefined, m.x, m.z), false);
  });

  it('is the same cone as the head gaze, pointed by her yaw', () => {
    // The head's foesInPetrifyCone with the holder's yaw replaced
    // by Medusa's facing yaw must agree with the gaze everywhere
    // except the exact-zero point (the head cone skips it).
    const cases = [
      { a: 0, dx: 0, dz: 10 },
      { a: 0, dx: 0, dz: -10 },
      { a: 0, dx: 3.42, dz: 9.4 },
      { a: 0, dx: 4.23, dz: 9.06 },
      { a: Math.PI / 2, dx: -10, dz: 0 },
      { a: Math.PI / 2, dx: 10, dz: 0 },
      { a: Math.PI, dx: 0, dz: -10 },
      { a: -Math.PI / 2, dx: 10, dz: 0 },
    ];
    for (const c of cases) {
      const m = patrolPos(c.a);
      const wx = m.x + c.dx;
      const wz = m.z + c.dz;
      const gaze = walkerInMedusaGaze(wx, wz, m.x, m.z);
      const head = foesInPetrifyCone(m.x, m.z, medusaFacingYaw(m.x, m.z), [{ id: 'w', x: wx, z: wz }], 1);
      assert.equal(gaze, head.length === 1, `a=${c.a} dx=${c.dx} dz=${c.dz}`);
    }
  });
});

describe('the fall — statue where they fell, wake in the Lake of Fire', () => {
  it('the gaze record is a statue record: victim the walker, petrifier Medusa', () => {
    const rec = statueRecordFor({
      victim: { id: 'v-walker', name: 'Merlin', appearance: {} },
      petrifier: { id: null, name: 'Medusa' },
      x: -250,
      z: 118,
    });
    const s = sanitizeStatue({ ...rec, id: 's1' });
    assert.equal(s.victim_user_id, 'v-walker');
    assert.equal(s.victim_name, 'Merlin');
    assert.equal(s.petrifier_user_id, null);
    assert.equal(s.petrifier_name, 'Medusa');
    assert.equal(s.realm, 'hades');
    assert.deepEqual([s.x, s.z], [-250, 118]);
  });

  it('the statue is solid: the walker cannot step within 1.4 m of one', () => {
    assert.equal(STATUE_SOLID_RADIUS_M, 1.4);
    const statues = [{ x: 0, z: 0 }];
    assert.equal(blockedByStatue(1, 0, statues), true);
    assert.equal(blockedByStatue(2, 0, statues), false);
    assert.ok(worldSrc.includes('blockedByStatue(next.x, next.z, statues)'), 'movement honours statue solidity');
  });

  it('the page checks the gaze every tick, gated on her being alive', () => {
    assert.ok(pageSrc.includes('walkerInMedusaGaze(gp.x, gp.z, gm.x, gm.z)'), 'tick reads the live gaze');
    assert.ok(pageSrc.includes("bossRef.current.state === 'alive'"), 'dead Medusa has no gaze');
    assert.ok(pageSrc.includes('gazePetrifiedRef'), 'one fall per entry into the gaze');
    assert.ok(pageSrc.includes('petrifyByGaze'), 'the fall callback exists');
    assert.ok(pageSrc.includes("'/api/medusa/gaze-statues'"), 'the fall records through the gaze route');
    assert.ok(pageSrc.includes("petrifier: { id: null, name: 'Medusa' }"), 'Medusa is the petrifier');
  });

  it('the shared wake travels to the Lake of Fire — the 100 m teleport is gone', () => {
    assert.ok(pageSrc.includes('travel(PETRIFY_RESPAWN.route, PETRIFY_RESPAWN.place'), 'wake goes through PETRIFY_RESPAWN');
    assert.ok(pageSrc.includes('setLakeLanding(window.localStorage)'), 'the lake-landing flag is set');
    assert.ok(pageSrc.includes('you wake in the Lake of Fire'), 'the notice names the Lake of Fire');
    assert.ok(!pageSrc.includes('petrifyRespawnSpot(s.x'), 'no 100 m teleport survives');
    assert.ok(!pageSrc.includes('playerRef.current.x = spot.x'), 'no in-place respawn survives');
    assert.ok(!pageSrc.includes('you wake 100 m away'), 'no 100 m wake notice survives');
  });
});

describe('the head path is untouched', () => {
  it('onUseHead still records through the head route with the head gaze', () => {
    assert.ok(pageSrc.includes('onUseHead'), 'the head use callback still exists');
    assert.ok(pageSrc.includes("'/api/medusa/statues'"), 'the head route is still the head route');
    assert.ok(pageSrc.includes('foesInPetrifyCone(p.x, p.z, p.yaw, foesRef.current'), 'the head cone is still the holder cone');
    assert.ok(medusaSrc.includes('export function foesInPetrifyCone'), 'the head cone law is untouched');
    assert.ok(!routeSrc.includes(".from('medusa_heads')"), 'the gaze route never reads the head claim');
  });
});

describe('the gaze route', () => {
  it('is a POST-only route: auth in, victim is the caller, petrifier is Medusa', () => {
    assert.ok(routeSrc.includes('export const POST'), 'POST exists');
    assert.ok(!routeSrc.includes('export const GET'), 'no GET — listing stays on the statues route');
    assert.ok(!routeSrc.includes('export const DELETE'), 'no DELETE — crumble stays the only removal');
    assert.ok(routeSrc.includes('getUserFromRequest(req)'), 'signed-in only');
    assert.ok(routeSrc.includes('victim_user_id: auth.user.id'), 'the victim IS the caller');
    assert.ok(routeSrc.includes('petrifier_user_id: null'), 'Medusa is not a user id');
    assert.ok(routeSrc.includes("petrifier_name: 'Medusa'"), 'Medusa is the petrifier by name');
    assert.ok(routeSrc.includes("realm: 'hades'"), 'the realm is forced to hades');
    assert.ok(!routeSrc.includes('uses'), 'no head use counter moves');
    assert.ok(routeSrc.includes('duplicate'), 'a retry inside the window returns the standing statue');
  });
});

describe('the telegraph tells the truth now', () => {
  it('points where she faces, inside the gaze range — it no longer tracks the walker', () => {
    assert.ok(!worldSrc.includes('tel.rotation.y'), 'the cone is never rotated — it inherits her facing by construction');
    assert.ok(worldSrc.includes('d < PETRIFY_RANGE_M'), 'it shows inside the gaze range');
    assert.ok(!worldSrc.includes('tel.rotation.y = Math.atan2(pl.x - p.x, pl.z - p.z)'), 'no walker-tracking survives');
    assert.ok(!worldSrc.includes('green cone toward the walker, visual only'), 'no visual-only claim survives');
    assert.ok(!worldSrc.includes('tracking the walker inside 30 m'), 'no 30 m tracking claim survives');
    assert.ok(!worldSrc.includes('she does not petrify the player'), 'the old no-petrify law is gone');
  });
});

describe('lair walls', () => {
  it('there are none, and none are built here — the lair stays an open disc', () => {
    assert.ok(!worldSrc.includes('wallRing'), 'no wall ring structure');
    assert.ok(!worldSrc.includes('perimeterWall'), 'no perimeter wall structure');
    assert.ok(medusaSrc.includes('not a walled room'), 'the lair law still says it is not a walled room');
  });
});
