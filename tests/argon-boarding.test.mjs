// tests/argon-boarding.test.mjs — Dec 28 Argon footage fixes:
// buildings solid, ships boardable, water moves, boarding
// destination menu, speeder hijack/summon, STATS overlap, black
// figure, crash hardening, universal user-look camera.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  rectCollider, circleCollider, ringCollider, pushOutOfColliders,
  shipGroundAt, shipWorld, pushOutOfHull, WATER_FLOW, waterOffset,
  boardingMenuVerdict, FREE_ROAM_RAID, SPEEDER, speederOrbVerdict,
} from '../lib/argon/boarding.js';
import {
  createCameraState, dragCamera, dampCamera, cameraRelativeMove,
} from '../lib/world/camera-law.js';

const page = readFileSync(new URL('../app/argo/page.jsx', import.meta.url), 'utf8');

test('buildings solid: rect push-out slides along wall, roof flyover allowed', () => {
  const wall = rectCollider(0, 0, 15, 15, 0, 80);
  const out = pushOutOfColliders({ x: 10, z: 0, y: 0 }, [wall], 1.7);
  assert.ok(Math.abs(out.x) >= 16.7 - 1e-9, 'pushed out of the building');
  assert.equal(out.z, 0, 'slides, does not teleport sideways');
  const over = pushOutOfColliders({ x: 0, z: 0, y: 90 }, [wall], 1.7);
  assert.equal(over.pushed, false, 'above roof height is free');
  const rotated = rectCollider(100, 0, 20, 10, Math.PI / 2, 50);
  const r = pushOutOfColliders({ x: 100, z: 0, y: 0 }, [rotated], 1.7);
  assert.ok(Math.hypot(r.x - 100, r.z) > 10, 'rotated building solid');
});

test('landmark/tree/dome colliders solid', () => {
  const tree = circleCollider(0, 0, 2.2, 14);
  assert.ok(pushOutOfColliders({ x: 1, z: 0, y: 0 }, [tree], 1.7).x >= 3.9 - 1e-9);
  const dome = ringCollider(0, 0, 92, 4, 92);
  const inside = pushOutOfColliders({ x: 0, z: 0, y: 0 }, [dome], 1.7);
  assert.equal(inside.pushed, false, 'dome interior open');
  const rim = pushOutOfColliders({ x: 92, z: 0, y: 0 }, [dome], 1.7);
  assert.ok(rim.x > 95, 'dome rim solid from outside');
});

const ship = { x: 0, y: 8, z: 430, rotY: 0, scale: 2.7, plankFootY: 0 };

test('ships boardable on foot: gangplank ramps dock to deck', () => {
  const foot = shipWorld({ lx: 0, lz: (3.2 + 16) * 2.7 }, ship);
  const gFoot = shipGroundAt({ x: foot.x, z: foot.z }, ship);
  assert.equal(gFoot.kind, 'plank');
  assert.ok(Math.abs(gFoot.y - 0) < 0.01, 'plank foot at dock height');
  const mid = shipWorld({ lx: 0, lz: (3.2 + 8) * 2.7 }, ship);
  const gMid = shipGroundAt({ x: mid.x, z: mid.z }, ship);
  assert.ok(gMid.y > 8 && gMid.y < 21.3, 'plank climbs');
  const deck = shipGroundAt({ x: 0, z: 430 }, ship);
  assert.equal(deck.kind, 'deck');
  assert.ok(Math.abs(deck.y - (8 + 4.9 * 2.7)) < 1e-9);
  // Whole deck rectangle walkable, rail edge included.
  const corner = shipWorld({ lx: 9.9 * 2.7, lz: 3.1 * 2.7 }, ship);
  assert.equal(shipGroundAt(corner, ship).kind, 'deck');
  assert.equal(shipGroundAt({ x: 0, z: 430 - 60 }, ship), null, 'off the far side is sea/land');
});

test('hull solid from outside, plank entry allowed', () => {
  const through = pushOutOfHull({ x: 0, y: 0, z: 430 }, ship, 1.7);
  assert.equal(through.pushed, true, 'cannot walk through hull at dock height');
  const onPlankPos = shipWorld({ lx: 0, lz: (3.2 + 4) * 2.7 }, ship);
  const g = shipGroundAt(onPlankPos, ship);
  const allowed = pushOutOfHull({ x: onPlankPos.x, y: g.y, z: onPlankPos.z }, ship, 1.7);
  assert.equal(allowed.pushed, false);
  const onDeck = pushOutOfHull({ x: 0, y: 21.3, z: 430 }, ship, 1.7);
  assert.equal(onDeck.pushed, false, 'deck height free');
});

test('water graphics move: offsets advance and wrap', () => {
  const a = waterOffset(WATER_FLOW.sea, 0);
  const b = waterOffset(WATER_FLOW.sea, 10);
  assert.notDeepEqual(a, b);
  const c = waterOffset(WATER_FLOW.overlay, 1000);
  assert.ok(c.x >= 0 && c.x < 1 && c.y >= 0 && c.y < 1);
  assert.ok(page.includes('seaOverlayMat') && page.includes('waterOffset(WATER_FLOW.sea'));
  assert.ok(page.includes('wakeMat'), 'wake flows astern');
});

test('boarding destination menu law', () => {
  assert.equal(boardingMenuVerdict({ mode: 'foot', phase: 'docked', distanceM: 40, deckRadiusM: 35 }).ok, true);
  assert.equal(boardingMenuVerdict({ mode: 'foot', phase: 'docked', distanceM: 400, deckRadiusM: 35 }).reason, 'ship-away');
  assert.equal(boardingMenuVerdict({ mode: 'foot', phase: 'raid', distanceM: 0, deckRadiusM: 35 }).reason, 'raid');
  assert.equal(boardingMenuVerdict({ mode: 'speeder', phase: 'free', distanceM: 0, deckRadiusM: 35 }).reason, 'on-speeder');
  assert.ok(FREE_ROAM_RAID.firstAfterS > 0 && FREE_ROAM_RAID.thenEveryS > FREE_ROAM_RAID.firstAfterS);
  assert.ok(page.includes('FREE ROAM') && page.includes('chooseDestination'));
  assert.ok(page.includes("S.raidReturn = 'free'"), 'pirates raid free roam');
});

test('speeder summon/hijack law', () => {
  assert.equal(speederOrbVerdict({ mounted: true, enemyDistanceM: 1, ownDistanceM: 1 }).action, 'dismount');
  assert.equal(speederOrbVerdict({ mounted: false, enemyDistanceM: SPEEDER.hijackRangeM, ownDistanceM: 1 }).action, 'hijack');
  assert.equal(speederOrbVerdict({ mounted: false, enemyDistanceM: 500, ownDistanceM: 5 }).action, 'mount');
  assert.equal(speederOrbVerdict({ mounted: false, enemyDistanceM: Infinity, ownDistanceM: Infinity }).action, 'summon');
  assert.ok(page.includes('HIJACKED') && page.includes('Speeder summoned'));
  assert.ok(page.includes('SPEEDER.riderSouls'), 'rider killable for souls');
});

test('STATS overlap: banner and menu park below stats', () => {
  const hits = page.split('--olympus-stats-bottom').length - 1;
  assert.ok(hits >= 3, `stats-bottom used ${hits}x`);
  assert.ok(!page.includes("top: 8, left: 84"), 'old overlapping banner gone');
});

test('black figure: cards black-keyed, wraps placeholder, bright bodies', () => {
  assert.ok(page.includes('characterCard'), 'keyed card builder');
  assert.ok(page.includes('card.visible = false'), 'hidden until processed, no black flash');
  assert.ok(page.includes('placeholderTexture'), 'wrap placeholder instead of black');
  assert.ok(page.includes('wrapMatCache'), 'shared wrap cache');
  assert.ok(!page.includes('crewFigure'), 'dead black-card figure removed');
  assert.ok(!page.includes('new THREE.PointLight'), 'per-ship point lights removed (crash)');
  assert.ok(page.includes('disposeFigure'), 'geometry disposed on rebuild');
});

test('universal user-look camera: persistent, true directions', () => {
  // Drag right looks right, drag up looks up; result persists
  // (no recenter step exists in the law).
  const s0 = createCameraState({ yaw: 0, pitch: 0 });
  const s1 = dragCamera(s0, 100, 0, 400);
  assert.ok(s1.yaw < 0, 'drag right turns view right');
  const s2 = dragCamera(s0, 0, -100, 400);
  assert.ok(s2.pitch > 0, 'drag up looks up');
  const damped = dampCamera(s0, s1, 0.016);
  assert.ok(damped.yaw < 0 && damped.yaw > s1.yaw, 'damps shortest arc');
  // Stick up = camera forward (-sin yaw, -cos yaw); right = right.
  for (const yaw of [0, 1.1, -2.4, 3.0]) {
    const up = cameraRelativeMove(yaw, { x: 0, y: 1 }, { speed: 10 });
    assert.ok(Math.abs(up.vx / 10 - (-Math.sin(yaw))) < 1e-9, `up true at ${yaw}`);
    assert.ok(Math.abs(up.vz / 10 - (-Math.cos(yaw))) < 1e-9);
    const right = cameraRelativeMove(yaw, { x: 1, y: 0 }, { speed: 10 });
    assert.ok(Math.abs(right.vx / 10 - Math.cos(yaw)) < 1e-9, `right true at ${yaw}`);
    assert.ok(Math.abs(right.vz / 10 - (-Math.sin(yaw))) < 1e-9);
  }
  assert.ok(page.includes('createPointerOwner'), 'look owns its pointerId');
  assert.ok(page.includes('lookOwner.owns(e.pointerId)'), 'joystick finger cannot rotate camera');
  assert.ok(page.includes('cameraRelativeMove(S.camTarget.yaw'), 'movement camera-relative');
  assert.ok(!page.includes('S.yaw'), 'old bespoke yaw gone');
});
