import assert from 'node:assert';
import { aimDirection, straightShotEndpoint, cylinderAxisQuaternion, muzzleWorldOrigin } from '../lib/combat/weapon-fire.js';
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
// Straight out the barrel: muzzle->endpoint is EXACTLY the aim
// direction at every range (no convergence bend), ADS/hip alike.
for (const [yaw, pitch] of [[0, 0], [1.2, 0.4], [-2.7, -0.5], [3.1, 0.9], [0.7, -1.2]]) {
  const muzzle = muzzleWorldOrigin({ player: { x: 3, y: 0, z: -2 }, yaw, pitch, weaponClass: 'firearm' });
  const aim = aimDirection(yaw, pitch);
  for (const dist of [2, 5, 24, 60]) {
    const to = straightShotEndpoint({ muzzle, yaw, pitch, distanceM: dist });
    const v = { x: to.x - muzzle.x, y: to.y - muzzle.y, z: to.z - muzzle.z };
    const len = Math.hypot(v.x, v.y, v.z);
    ok(Math.abs(len - dist) < 1e-9, 'travels the full distance');
    const dot = (v.x * aim.x + v.y * aim.y + v.z * aim.z) / len;
    ok(Math.abs(dot - 1) < 1e-9, `collinear with aim yaw=${yaw} pitch=${pitch} d=${dist}`);
  }
}
// Cylinder axis quaternion: rotating +Y by q lands ON the shot
// direction (old Euler was exactly perpendicular, dot 0).
function rotateYAxis(q) {
  const [x, y, z, w] = q;
  // v' = q * (0,1,0) * q^-1, expanded
  return {
    x: 2 * (x * y - z * w),
    y: 1 - 2 * (x * x + z * z),
    z: 2 * (y * z + x * w),
  };
}
for (const dir of [
  { x: 0, y: 0, z: -10 }, { x: 10, y: 0, z: 0 }, { x: 0, y: 0, z: 10 },
  { x: -10, y: 0, z: 0 }, { x: 3, y: 2, z: -4 }, { x: -1, y: -5, z: -2 },
  { x: 0, y: 10, z: 0 }, { x: 0, y: -10, z: 0 },
]) {
  const q = cylinderAxisQuaternion(dir);
  ok(Math.abs(Math.hypot(...q) - 1) < 1e-9, 'unit quaternion');
  const axis = rotateYAxis(q);
  const len = Math.hypot(dir.x, dir.y, dir.z);
  const dot = (axis.x * dir.x + axis.y * dir.y + axis.z * dir.z) / len;
  ok(Math.abs(dot - 1) < 1e-9, `tracer axis along shot ${JSON.stringify(dir)}`);
}
console.log('bullet-straight', n, 'pass');
