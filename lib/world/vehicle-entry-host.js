// lib/world/vehicle-entry-host.js — DOOR CUTSCENE ADOPTION
// (Merlin Dec 21 2026, every realm). The law is
// lib/world/vehicle-entry.js (stop, reach, grab handle, pull,
// other arm opens, sit in the driver seat; exit is the exact
// reverse; SKIP). NYC is the wired reference. This module is
// the reusable driver other car realms adopt:
//
//   const entry = createVehicleEntryDriver({ THREE, onEvent });
//   entry.startEnter(vehicle, vehicleMesh);   // E / GRAB tap
//   entry.startExit(vehicle, vehicleMesh);    // E again
//   // frame loop, while entry.active(): it poses player+camera
//   // and owns both; skip driving/walking/camera-follow.
//   entry.step(dt, player, camera);           // -> owned bool
//   entry.skip();                             // SKIP / E again
//
// onEvent receives { type: 'entry_phase', phase, label } as the
// timeline crosses phases (the host shows label + SKIP), and
// { type: 'entered' | 'exited', vehicle } on completion — the
// host flips its own inVehicle/driving state there, never
// before, so a cutscene can never half-board. The driver door
// panel is attached to the car mesh on first use (hinged at the
// front edge, driver side) and posed from the law's doorAngle;
// it opens OUTWARD (pivot rotation = -doorAngle for a front
// hinge with the panel extending rearward).
import { vehicleEntryPose, ENTRY_DURATION_S } from './vehicle-entry.js';

/** Pure cutscene clock: start / step / skip, pose from the law. */
export function createEntryCutscene(vehicle, { exiting = false, side = -1 } = {}) {
  return { vehicle, exiting, side, t: 0, done: false, phase: null };
}
export function stepEntryCutscene(cut, dt) {
  if (!cut) return null;
  cut.t += Math.max(0, Number(dt) || 0);
  const pose = vehicleEntryPose(cut.t, cut.vehicle, {
    exiting: cut.exiting, side: cut.side,
  });
  cut.done = pose.done;
  const phaseChanged = pose.phase !== cut.phase;
  cut.phase = pose.phase;
  return { pose, done: cut.done, phaseChanged };
}
export function skipEntryCutscene(cut) {
  if (cut) cut.t = ENTRY_DURATION_S;
  return cut;
}
/**
 * Door pivot rotation for a front-hinged panel extending
 * rearward (-Z local, car forward +Z): the law's doorAngle is
 * signed by side, so the pivot turns the other way to swing
 * the panel away from the body on either side.
 */
export function doorPivotRotation(pose) {
  return -(pose ? pose.doorAngle : 0);
}

/**
 * Attach (once) the hinged driver-door panel to a car group
 * whose forward is local +Z and whose body half-width is ~1 m.
 * The panel sits proud of the body side so it reads as the
 * door when closed and swings clear when open. Returns the
 * pivot group (pose it with doorPivotRotation).
 */
export function attachDriverDoor(THREE, carGroup, { side = -1 } = {}) {
  if (!carGroup) return null;
  if (carGroup.userData.entryDoorPivot) return carGroup.userData.entryDoorPivot;
  // Door paint = the body mesh's material (first child mesh).
  let paint = null;
  carGroup.traverse((o) => {
    if (!paint && o.isMesh && o.material && o.material.isMeshStandardMaterial) {
      paint = o.material;
    }
  });
  if (!paint) paint = new THREE.MeshStandardMaterial({ color: 0x888888 });
  const pivot = new THREE.Group();
  // Hinge at the door's front edge: front-third, driver side —
  // the law's door point (forward 0.55, side 1.0) with the
  // panel extending rearward from there.
  pivot.position.set(side * 1.01, 0.95, 1.1);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.9, 1.15), paint);
  panel.position.set(0, 0, -0.58);
  panel.castShadow = true;
  pivot.add(panel);
  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.07, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.4, metalness: 0.6 }),
  );
  handle.position.set(side * 0.06, 0.28, -0.95);
  pivot.add(handle);
  pivot.userData.grappleSkip = true; // the door is never a grapple target mid-swing
  carGroup.add(pivot);
  carGroup.userData.entryDoorPivot = pivot;
  return pivot;
}

/**
 * The scene driver. player = { x, z, y, heading } (y = height
 * above ground, heading forward = sin/cos law), camera = a
 * three.js camera. While active it owns player pose + camera.
 */
export function createVehicleEntryDriver({ THREE, onEvent = () => {} } = {}) {
  let cut = null;
  let doorPivot = null;

  const begin = (vehicle, mesh, exiting) => {
    if (cut || !vehicle) return false;
    cut = createEntryCutscene(vehicle, { exiting });
    doorPivot = mesh && THREE ? attachDriverDoor(THREE, mesh) : null;
    if (doorPivot) doorPivot.rotation.y = 0;
    return true;
  };

  return {
    active: () => !!cut,
    exiting: () => !!(cut && cut.exiting),
    vehicle: () => (cut ? cut.vehicle : null),
    startEnter: (vehicle, mesh) => begin(vehicle, mesh, false),
    startExit: (vehicle, mesh) => begin(vehicle, mesh, true),
    skip() { skipEntryCutscene(cut); },
    cancel() {
      cut = null;
      if (doorPivot) doorPivot.rotation.y = 0;
      doorPivot = null;
    },
    /**
     * One frame. Returns true while the cutscene owns the
     * player + camera (host skips walk/drive/camera-follow).
     * On the finishing frame the end pose is applied, then
     * onEvent entered/exited fires and ownership releases.
     */
    step(dt, player, camera) {
      if (!cut) return false;
      const { pose, done, phaseChanged } = stepEntryCutscene(cut, dt);
      if (phaseChanged) {
        onEvent({
          type: 'entry_phase', phase: pose.phase,
          label: pose.phaseLabel, exiting: cut.exiting,
        });
      }
      player.x = pose.char.x;
      player.z = pose.char.z;
      player.y = pose.char.y;
      player.heading = pose.char.yaw;
      player.vx = 0; player.vz = 0;
      if (doorPivot) doorPivot.rotation.y = doorPivotRotation(pose);
      if (camera) {
        camera.position.set(pose.camera.x, pose.camera.y, pose.camera.z);
        camera.lookAt(pose.camera.lookX, pose.camera.lookY, pose.camera.lookZ);
      }
      if (done) {
        const finished = cut;
        cut = null;
        if (doorPivot) doorPivot.rotation.y = 0;
        doorPivot = null;
        onEvent({
          type: finished.exiting ? 'exited' : 'entered',
          vehicle: finished.vehicle,
        });
      }
      return true;
    },
  };
}
