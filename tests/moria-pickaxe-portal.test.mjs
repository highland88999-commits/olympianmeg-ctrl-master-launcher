// Headless tests for the Moria pickaxe portal (Merlin, Nov 29
// ~20:30) — the bridge for a user without the pickaxe at a
// mineable Dwarven-ring wall: the prompt gate (no pickaxe → prompt;
// pickaxe → nothing), the return record (which wall fired the
// prompt, single-use), the return spot (2.5 m outside the mouth,
// facing the wall), and the dialog's plain-words copy.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const PP = await import('../app/middle-earth/pickaxe-portal.js');
const MORIA = await import('../app/middle-earth/moria.js');

const fakeStorage = () => {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, v); },
    removeItem: (k) => { map.delete(k); },
  };
};

test('the return record round-trips and is single-use', () => {
  const st = fakeStorage();
  assert.equal(PP.readMoriaPickaxeReturn(st), null, 'nothing stored yet');
  assert.equal(PP.storeMoriaPickaxeReturn('moria-wall-hoard', st), true);
  assert.equal(PP.readMoriaPickaxeReturn(st), 'moria-wall-hoard', 'the wall that fired the prompt is remembered');
  assert.equal(PP.clearMoriaPickaxeReturn(st), true);
  assert.equal(PP.readMoriaPickaxeReturn(st), null, 'consumed — a second return does not repeat');
});

test('the return record refuses anything but a real Moria wall', () => {
  const st = fakeStorage();
  assert.equal(PP.storeMoriaPickaxeReturn('moria-wall-nope', st), false);
  assert.equal(PP.storeMoriaPickaxeReturn('', st), false);
  assert.equal(PP.storeMoriaPickaxeReturn(null, st), false);
  assert.equal(PP.readMoriaPickaxeReturn(st), null);
  st.setItem(PP.MORIA_PICKAXE_RETURN_KEY, 'not-a-wall');
  assert.equal(PP.readMoriaPickaxeReturn(st), null, 'a garbage stored value reads as nothing');
  assert.equal(PP.storeMoriaPickaxeReturn('moria-wall-hoard', null), false, 'no storage, no crash');
  assert.equal(PP.readMoriaPickaxeReturn(null), null);
  assert.equal(PP.clearMoriaPickaxeReturn(null), false);
});

test('every wall maps to its ring and a return spot outside the mouth, facing the wall', () => {
  for (const wallId of MORIA.MORIA_WALL_IDS) {
    const ringId = PP.moriaWallRingId(wallId);
    assert.ok(ringId, `${wallId} holds a ring`);
    assert.ok(ringId.startsWith('dwarven-ring-'), `${wallId} holds a Dwarven ring`);
    const spot = PP.moriaWallReturnSpot(wallId);
    assert.ok(spot, `${wallId} has a return spot`);
    const alcove = Object.values(MORIA.MORIA_ALCOVES).find((a) => a.wallId === wallId);
    assert.ok(alcove, `${wallId} has an alcove`);
    const dx = alcove.wall.x - spot.x;
    const dz = alcove.wall.z - spot.z;
    const dist = Math.hypot(dx, dz);
    assert.ok(Math.abs(dist - PP.MORIA_PICKAXE_RETURN_STANDOFF_M) < 1e-9, `${wallId}: spot stands ${PP.MORIA_PICKAXE_RETURN_STANDOFF_M} m out (got ${dist})`);
    /* the facing: forward (-sin yaw, -cos yaw) must point at the wall */
    const fx = -Math.sin(spot.yaw), fz = -Math.cos(spot.yaw);
    const dot = fx * (dx / dist) + fz * (dz / dist);
    assert.ok(dot > 0.999, `${wallId}: yaw faces the wall (dot ${dot})`);
    /* the spot is on the room side of the mouth, not inside the alcove */
    if (alcove.mouth === 'south') assert.ok(spot.z > alcove.wall.z, `${wallId}: south mouth — spot is south of the wall`);
    if (alcove.mouth === 'north') assert.ok(spot.z < alcove.wall.z, `${wallId}: north mouth — spot is north of the wall`);
    if (alcove.mouth === 'west') assert.ok(spot.x < alcove.wall.x, `${wallId}: west mouth — spot is west of the wall`);
    if (alcove.mouth === 'east') assert.ok(spot.x > alcove.wall.x, `${wallId}: east mouth — spot is east of the wall`);
  }
  assert.equal(PP.moriaWallReturnSpot('moria-wall-nope'), null);
  assert.equal(PP.moriaWallRingId('moria-wall-nope'), null);
});

test('the return spot lands inside MINE prompt reach', () => {
  /* the MINE prompt shows within 3.5 m (page.jsx) — the return
   * must land close enough that the prompt is live at once. */
  for (const wallId of MORIA.MORIA_WALL_IDS) {
    const spot = PP.moriaWallReturnSpot(wallId);
    const alcove = Object.values(MORIA.MORIA_ALCOVES).find((a) => a.wallId === wallId);
    assert.ok(Math.hypot(alcove.wall.x - spot.x, alcove.wall.z - spot.z) <= 3.5, `${wallId}: return spot is in MINE reach`);
  }
});

test('the prompt gate: only without the pickaxe, wall standing, in outline range, no portal up', () => {
  const base = { hasPickaxe: false, wallBroken: false, distM: 3, portalUp: false };
  assert.equal(PP.shouldShowPickaxePortal(base), true, 'no pickaxe, near a standing wall — the prompt appears');
  assert.equal(PP.shouldShowPickaxePortal({ ...base, hasPickaxe: true }), false, 'with the pickaxe, no prompt and no portal');
  assert.equal(PP.shouldShowPickaxePortal({ ...base, wallBroken: true }), false, 'mined-open wall needs no bridge');
  assert.equal(PP.shouldShowPickaxePortal({ ...base, portalUp: true }), false, 'a portal already up does not re-prompt');
  assert.equal(PP.shouldShowPickaxePortal({ ...base, distM: 6 }), true, 'at the outline edge it still shows');
  assert.equal(PP.shouldShowPickaxePortal({ ...base, distM: 6.01 }), false, 'past the outline range it stays quiet');
  assert.equal(PP.shouldShowPickaxePortal({ ...base, distM: NaN }), false);
  assert.equal(PP.shouldShowPickaxePortal({ ...base, distM: undefined }), false);
});

test('the dialog says WHAT, WHERE and HOW TO COME BACK in plain words', () => {
  const body = PP.pickaxePortalBody('Hoard');
  assert.ok(body.includes('build your first mine on Mars 2'), 'WHAT: build your first mine');
  assert.ok(body.includes('Iron Flats'), 'WHERE: Iron Flats');
  assert.ok(body.includes('Silica Dunes'), 'WHERE: Silica Dunes');
  assert.ok(body.includes('Titanium Ridge'), 'WHERE: Titanium Ridge');
  assert.ok(body.includes('Ice Cap'), 'WHERE: Ice Cap');
  assert.ok(body.includes('first mine in each area is free'), 'WHERE: the first mine is free');
  assert.ok(body.includes('Return to Moria'), 'HOW: the Return to Moria tap');
  assert.ok(body.includes('back here, in front of this wall'), 'HOW: lands back at this wall');
  assert.ok(body.includes('Hoard'), 'names the ring behind this wall');
  assert.equal(PP.PICKAXE_PORTAL_AGREE_LABEL, 'Open the portal to Mars 2');
  assert.equal(PP.PICKAXE_PORTAL_DECLINE_LABEL, 'Not now');
});

test('the Mars 2 return offer is a circle orb, not a rectangular button', async () => {
  /* the orb-controls law (Merlin, Nov 16): no <button> anywhere in
   * app/mars-2/page.jsx — the return offer wears OrbButton like
   * SUMMON and OUT do, and routes back to Middle-earth. */
  const { readFileSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const mars2 = readFileSync(fileURLToPath(new URL('../app/mars-2/page.jsx', import.meta.url)), 'utf8');
  assert.doesNotMatch(mars2, /<button/, 'no rectangular button in the Mars 2 page');
  assert.match(mars2, /<OrbButton accent="#e07840" onClick=\{\(\) => router\.push\("\/middle-earth"\)\} ariaLabel="Return to Moria">/);
  assert.match(mars2, /<OrbLabel>MORIA<\/OrbLabel>/);
  assert.match(mars2, /moriaReturnOffer/);
  assert.match(mars2, /readMoriaPickaxeReturn\(window\.sessionStorage\)/);
});

test('the pickaxe portal needs its own tighter mouth — the shared one auto-fires', async () => {
  /* THE GEOMETRY (proven in the headless probe: the URL flipped
   * ~3 s after Agree with no joystick input). The return spot
   * stands 2.5 m from the wall's centre; the wall's rock face is
   * a 0.7 m slab, 0.35 m proud of the centre — so a wall-flush
   * portal seat lands 2.15 m from the walker. The shared
   * training-portal mouth is 2.2 m: the walker would be inside it
   * the moment the portal appears. The pickaxe mouth (1.2 m) sits
   * between: outside it at the return spot, inside it after a
   * ~1 m walk up to the ring. */
  const TP = await import('../app/middle-earth/training-portal.js');
  const WALL_FACE_PROUD_M = 0.35; // buildMineableWall: face box 0.7 deep
  for (const wallId of MORIA.MORIA_WALL_IDS) {
    const spot = PP.moriaWallReturnSpot(wallId);
    const alcove = Object.values(MORIA.MORIA_ALCOVES).find((a) => a.wallId === wallId);
    const centreDist = Math.hypot(alcove.wall.x - spot.x, alcove.wall.z - spot.z);
    assert.ok(Math.abs(centreDist - PP.MORIA_PICKAXE_RETURN_STANDOFF_M) < 1e-9, `${wallId}: return spot is 2.5 m from the wall centre`);
    const faceDist = centreDist - WALL_FACE_PROUD_M;
    assert.ok(faceDist > PP.PICKAXE_PORTAL_TRIGGER_R_M, `${wallId}: wall face ${faceDist} m out — outside the pickaxe mouth, no auto-entry`);
    assert.ok(faceDist < TP.TRAINING_PORTAL_TRIGGER_R, `${wallId}: wall face ${faceDist} m out — inside the shared 2.2 m mouth, which is why the pickaxe mouth exists`);
  }
  const seat = { position: { x: 0, z: 2.15 } };
  assert.equal(TP.isInsideTrainingPortal({ x: 0, z: 0 }, seat, PP.PICKAXE_PORTAL_TRIGGER_R_M), false, '2.15 m out, pickaxe mouth 1.2 m — not yet through');
  assert.equal(TP.isInsideTrainingPortal({ x: 0, z: 0 }, seat), true, 'same spot, shared mouth 2.2 m — would have auto-fired');
  assert.equal(TP.isInsideTrainingPortal({ x: 0, z: 1.0 }, { position: { x: 0, z: 2.15 } }, PP.PICKAXE_PORTAL_TRIGGER_R_M), true, 'walked up to 1.15 m — through');
});
