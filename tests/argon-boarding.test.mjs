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

// --- Dec 28 second round: camera fix, speeder lasers, ship health --
import {
  cameraTrueDrive, turnCraftToward, dampValue,
  SPEEDER_LASER, laserVolley, laserDirection, laserOrbRect,
  RAID_SHIP_HULL, SHIP_SINK, applyShipDamage, shipHullState, shipListAngle,
} from '../lib/argon/boarding.js';
import { HUD_RIGHT, hudRects, rectsOverlap } from '../lib/world/hud-layout.js';
import { controlsLayout } from '../lib/world/controls-core.js';

test('camera fix: speeder/helm drive is camera-true at every look angle', () => {
  for (const yaw of [0, 1.1, -2.4, 3.0, Math.PI]) {
    const up = cameraTrueDrive(yaw, { x: 0, y: 1 }, { speed: 58 });
    // Stick up = camera forward, exactly like on-foot movement.
    assert.ok(Math.abs(up.vx / 58 - (-Math.sin(yaw))) < 1e-9, `up true ${yaw}`);
    assert.ok(Math.abs(up.vz / 58 - (-Math.cos(yaw))) < 1e-9);
    const right = cameraTrueDrive(yaw, { x: 1, y: 0 }, { speed: 58 });
    assert.ok(Math.abs(right.vx / 58 - Math.cos(yaw)) < 1e-9, `right true ${yaw}`);
    assert.ok(Math.abs(right.vz / 58 - (-Math.sin(yaw))) < 1e-9);
    // Same velocity as the on-foot camera law: one truth.
    const foot = cameraRelativeMove(yaw, { x: 0.3, y: 0.8 }, { speed: 58 });
    const craft = cameraTrueDrive(yaw, { x: 0.3, y: 0.8 }, { speed: 58 });
    assert.ok(Math.abs(foot.vx - craft.vx) < 1e-9 && Math.abs(foot.vz - craft.vz) < 1e-9);
    // Heading is the travel direction in math convention.
    assert.ok(Math.abs(Math.cos(craft.heading) - craft.vx / craft.speed) < 1e-9);
  }
  assert.equal(cameraTrueDrive(0, { x: 0, y: 0 }), null, 'dead zone');
  // Heading ease: shortest arc, capped, never the long spin.
  const turned = turnCraftToward(3.0, -3.0, 0.05, 2.6);
  assert.ok(turned > 3.0, 'turns the short way across the wrap');
  assert.ok(Math.abs(turned - 3.0) <= 2.6 * 0.05 + 1e-9, 'rate capped');
  // Camera framing eases, never snaps.
  const d = dampValue(34, 250, 0.016, 3.2);
  assert.ok(d > 34 && d < 60, `eases toward helm distance, got ${d}`);
  assert.ok(page.includes('cameraTrueDrive(S.camTarget.yaw'), 'drive wired camera-true');
  assert.ok(!page.includes('S.speederHeading += ix'), 'heading-relative steering gone');
  assert.ok(page.includes("renderer.domElement.style.touchAction = 'none'"), 'canvas owns touch');
  assert.ok(page.includes('dampValue(S.camDistLive'), 'camera distance eases');
  assert.ok(page.includes('pushOutOfColliders(camera.position'), 'camera not inside buildings');
});

test('speeder secondary fire: LASERS orb, twin bolts, camera aim', () => {
  const volley = laserVolley({ x: 0, y: 10, z: 0 }, 0, 0);
  assert.equal(volley.origins.length, 2, 'twin bolts');
  assert.ok(Math.abs(volley.dir.z + 1) < 1e-9, 'yaw 0 fires camera-forward -Z');
  const right = laserDirection(-Math.PI / 2, 0);
  assert.ok(Math.abs(right.x - 1) < 1e-9, 'look right, lasers go right');
  const up = laserDirection(0, 0.5);
  assert.ok(up.y > 0.47, 'pitch aims the bolts');
  const spread = Math.hypot(
    volley.origins[0].x - volley.origins[1].x,
    volley.origins[0].z - volley.origins[1].z,
  );
  assert.ok(Math.abs(spread - SPEEDER_LASER.twinOffsetM * 2) < 1e-9);
  assert.ok(SPEEDER_LASER.cooldownMs > 0 && SPEEDER_LASER.rangeM > 0);
  // Orb: secondary slot, only while riding, hold to fire.
  const slot = laserOrbRect(390, 844);
  assert.equal(slot.right, HUD_RIGHT.secondary.right, 'chain/GAZE slot right');
  assert.equal(slot.bottom, HUD_RIGHT.secondary.bottom, 'chain/GAZE slot bottom');
  assert.equal(slot.size, HUD_RIGHT.secondary.size, 'plain circle orb size');
  assert.ok(page.includes("hud.mode === 'speeder' && ("), 'LASERS only while riding');
  assert.ok(page.includes('setLaserHeld(true)'), 'hold to fire');
  assert.ok(page.includes("if (S.mode === 'speeder') { S.speederLasers(); return; }"),
    'ATTACK riding fires lasers, no dead sword lunge');
  assert.ok(page.includes("kind: 'laser'"), 'laser bolts broadcast + resolved');
});

test('LASERS orb overlaps nothing (portrait, landscape, narrow)', () => {
  for (const [w, h] of [[390, 844], [430, 932], [320, 568], [844, 390], [568, 320], [932, 430], [390, 700]]) {
    const slot = laserOrbRect(w, h);
    const rect = { x: slot.x, y: slot.y, w: slot.size, h: slot.size };
    const layout = controlsLayout({ width: w, height: h });
    for (const [k, r] of Object.entries(layout.rects)) {
      if (r && r.w) assert.ok(!rectsOverlap(rect, r), `${w}x${h} LASERS vs ${k}`);
    }
    assert.ok(!rectsOverlap(rect, hudRects(w, h).snap), `${w}x${h} LASERS vs SNAP`);
  }
});

test('ship health internal, sinks, NO visible bars or hull numbers', () => {
  assert.equal(shipHullState(900, 900), 'sound');
  assert.equal(shipHullState(100, 900), 'breaking');
  assert.equal(shipHullState(0, 900), 'sinking');
  let hull = RAID_SHIP_HULL;
  let out;
  for (let i = 0; i < 100 && hull > 0; i++) {
    out = applyShipDamage(hull, SPEEDER_LASER.shipDamage, RAID_SHIP_HULL);
    hull = out.hull;
  }
  assert.equal(hull, 0, 'lasers can sink the pirate ship');
  assert.equal(out.sunk, true);
  assert.ok(!/\d/.test(out.words), 'damage words carry no number');
  assert.ok(shipListAngle(900, 900) === 0, 'sound ship rides flat');
  assert.ok(shipListAngle(90, 900) > 0.12, 'hurt ship lists hard');
  assert.ok(SHIP_SINK.sinkSeconds > 0 && SHIP_SINK.respawnSeconds > SHIP_SINK.sinkSeconds);
  // No visible ship health anywhere in the page.
  assert.ok(!page.includes('Hull {hud.hull}'), 'no hull number in banner');
  assert.ok(!/Hull \$\{/.test(page), 'no hull number in messages');
  assert.ok(!page.includes('hull: S.hull,\n          x:'), 'hull not broadcast to peers');
  // healthBarSprite is characters only: pirate, rider, peer avatar.
  const barUses = page.split('healthBarSprite(').length - 1;
  assert.equal(barUses, 4, 'bar builder + pirate/rider/peer-avatar only, never a ship');
  assert.ok(page.includes('S.pirateHull = RAID_SHIP_HULL'), 'pirate ship has internal hull');
  assert.ok(page.includes('sinkPirateShip()'), 'pirate ship sinks');
  assert.ok(page.includes('npc.sinkStart = nowS'), 'haulers sink, not vanish');
  assert.ok(page.includes('shipListAngle(S.hull'), 'own damage shows as list');
});
