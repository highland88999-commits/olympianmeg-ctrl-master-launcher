// Jump camera follow (Merlin Dec 21 2026: "the camera should
// follow them as they jump"). Simulates the real ballistic arc
// (stepJump + streak velocities) at 60 fps and pins the camera
// follow: rises with single/double/triple, backpack framed
// (bounded lag/lead), landing eases, never ground-clips.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  stepJump, jumpStreakVelocity, JUMP_APEX_M,
  stepJumpCameraFollow, chaseCameraOffset, cameraGroundFloorY,
  CAMERA_JUMP_MAX_LAG_M, CAMERA_JUMP_MAX_LEAD_M, CAMERA_BACKPACK_LOOK_M,
} from '../lib/skyscraper/movement.js';
import { cameraPose, createCameraState } from '../lib/world/camera-law.js';

const DT = 1 / 60;
function simulateArc(streak) {
  let hop = { y: 0, v: jumpStreakVelocity(streak) };
  let follow = 0;
  let apex = 0, followAtApex = 0, maxLag = 0, maxLead = 0, maxFollowStep = 0;
  let landed = false, settleFrames = 0, prevFollow = 0;
  for (let i = 0; i < 60 * 12; i++) {
    hop = stepJump(hop, DT);
    follow = stepJumpCameraFollow(follow, { hopY: hop.y, vy: hop.v, dt: DT });
    maxFollowStep = Math.max(maxFollowStep, Math.abs(follow - prevFollow));
    prevFollow = follow;
    if (hop.y > apex) { apex = hop.y; followAtApex = follow; }
    if (hop.y > 0) {
      maxLag = Math.max(maxLag, hop.y - follow);
      maxLead = Math.max(maxLead, follow - hop.y);
    }
    if (!landed && hop.y === 0 && i > 10) landed = true;
    if (landed) {
      settleFrames++;
      if (follow < 0.02) break;
    }
  }
  return { apex, followAtApex, maxLag, maxLead, maxFollowStep, settleFrames, follow };
}

for (const [streak, mult] of [[1, 1], [2, 2], [3, 3]]) {
  test(`camera follows ${mult}x jump arc, backpack framed, landing eases`, () => {
    const r = simulateArc(streak);
    assert.ok(Math.abs(r.apex - JUMP_APEX_M * mult) < JUMP_APEX_M * 0.05,
      `apex ${r.apex} vs ${JUMP_APEX_M * mult}`);
    // Follow reaches the top of the arc with the character.
    assert.ok(r.followAtApex > r.apex - CAMERA_JUMP_MAX_LAG_M,
      `follow at apex ${r.followAtApex} vs apex ${r.apex}`);
    // Never trails or hovers beyond the framing bounds.
    assert.ok(r.maxLag <= CAMERA_JUMP_MAX_LAG_M + 1e-9, `lag ${r.maxLag}`);
    assert.ok(r.maxLead <= CAMERA_JUMP_MAX_LEAD_M + 1e-9, `lead ${r.maxLead}`);
    // No per-frame snap anywhere on the arc or the landing.
    assert.ok(r.maxFollowStep < 0.6, `max follow step/frame ${r.maxFollowStep}`);
    // Landing settle: eased (takes some frames), but completes.
    assert.ok(r.settleFrames > 5 && r.settleFrames < 120,
      `settle frames ${r.settleFrames}`);
    assert.ok(r.follow < 0.02, `follow settled ${r.follow}`);
  });
}

test('chase offset height rides the arc above backpack height', () => {
  const ground = chaseCameraOffset({});
  assert.ok(Math.abs(ground.height - (CAMERA_BACKPACK_LOOK_M + 0.3)) < 1e-9);
  const triple = chaseCameraOffset({ hopY: JUMP_APEX_M * 3, followY: JUMP_APEX_M * 3 });
  // Camera is up at triple apex with them, not at 55% of it.
  assert.ok(triple.height > JUMP_APEX_M * 3, `height ${triple.height}`);
  assert.ok(triple.back > ground.back, 'pulls back as arc climbs');
  // Smoothed follow (mid-rise) is honoured, not raw hop.
  const mid = chaseCameraOffset({ hopY: 20, followY: 18 });
  assert.ok(Math.abs(mid.height - (CAMERA_BACKPACK_LOOK_M + 0.3 + 18)) < 1e-9);
});

test('camera ground floor never clips, surface or underground', () => {
  assert.equal(cameraGroundFloorY(0), 0.45);
  assert.ok(cameraGroundFloorY(-548.3) > -548.3);
  assert.equal(cameraGroundFloorY(undefined), 0.45);
});

test('engine wiring: follow law drives free-roam camera, floor applied last', () => {
  const src = fs.readFileSync(new URL('../app/skyscraper/components/NexusEngine.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('stepJumpCameraFollow(jumpCamFollowRef.current'));
  assert.ok(src.includes('hopY: jumpCamFollowRef.current'), 'stable camera pose rides jump follow');
  assert.ok(src.includes('cameraGroundFloorY(currentFloor === 0 ? playerPos.current.y : 0)'));
  // Hall ceiling rises with the jump instead of capping at 15.
  assert.ok(src.includes('playerPos.current.y + hopRef.current.y + 2.2'));
  // Look target comes from the stable camera pose (hop-aware).
  assert.ok(src.includes('lookTarget.set(pose.look.x, pose.look.y, pose.look.z)'));
});

test('cameraPose counts the hop once: camera rises WITH the character, not 1.85x', () => {
  // Merlin Dec 23 2026 footage: "The camera is jumping, but not
  // the character?" eyeY already carries hopY; the pose must not
  // add it again or the body sinks out of frame mid-arc.
  const player = { x: 0, y: 1.6, z: 0 };
  for (const viewMode of ['third', 'first']) {
    const ground = cameraPose(player, createCameraState({ viewMode }), { hopY: 0 });
    const apex = cameraPose(player, createCameraState({ viewMode }), { hopY: 15 });
    assert.ok(Math.abs((apex.position.y - ground.position.y) - 15) < 1e-9,
      `${viewMode} camera rise ${apex.position.y - ground.position.y}`);
    assert.ok(Math.abs((apex.look.y - ground.look.y) - 15) < 1e-9,
      `${viewMode} look rise ${apex.look.y - ground.look.y}`);
  }
});
