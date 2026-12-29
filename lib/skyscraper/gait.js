// lib/skyscraper/gait.js — heavy walk/sprint/jump orientation
// (Merlin Dec 20 2026 night, footage): "It's supposed to be a
// walk/sprint like the hulk and jump character orientation as
// seen in the video.. a little faulty."
//
// THE LAW:
//   - Character walks FORWARDS, back + backpack to the user,
//     camera behind the heading — always (third-person law).
//   - Heavy characters (Hulk, Thanos — the big brutes) move
//     HEAVY: slower cadence, bigger arm swing, torso roll and
//     lean, a double-dip footfall bob. Sprint (stick full /
//     super-speed) leans them into it, arms pumping.
//   - Jump orientation: launch crouch, rising lean-back with
//     arms up, apex level, falling lean-forward arms windmilling
//     down, landing squash — facing the heading the whole arc,
//     never spinning to camera.
//   - Facing never lags into a sideways slide: ground speed
//     scales by how aligned facing is with desired heading, so
//     the character turns, THEN runs forward.
//
// Pure numbers; the engine applies them to the avatar group +
// arm groups. The GLB pose driver still runs its walk gait
// underneath — this layer is the weight on top.

export const HEAVY_CHARACTER_IDS = Object.freeze(['q033-hulk', 'q036-thanos']);

export function isHeavyCharacter(characterId) {
  const key = String(characterId || '').toLowerCase();
  return HEAVY_CHARACTER_IDS.includes(key)
    || key.includes('hulk') || key.includes('thanos');
}

/**
 * Speed authority while turning: full speed only when facing
 * the desired heading; a 180 turn starts at a shuffle, not a
 * sideways sprint. cos curve, floored so the turn still moves.
 */
export function turnSpeedFactor(facingYaw, desiredYaw) {
  let d = (desiredYaw - facingYaw) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  const align = Math.cos(d);
  return Math.max(0.18, (align + 1) / 2);
}

/**
 * Gait pose for one frame.
 *   speedMps — ground speed; sprintMps — sprint threshold
 *   tSeconds — clock; heavy — brute profile
 *   airborne / vy — jump arc state (vy + up, - down)
 *   landedAgoMs — ms since touchdown (landing squash), or null
 * Returns { bob, lean, roll, armSwing, armSpread, pitch,
 *           squash, cadence } — radians/metres for the engine.
 */
export function gaitPose({
  speedMps = 0, sprintMps = 9, tSeconds = 0, heavy = false,
  airborne = false, vy = 0, landedAgoMs = null,
  phase = null, accelMps2 = 0, yawRate = 0, courage = false,
} = {}) {
  const speed = Math.max(0, Number(speedMps) || 0);
  const t = Number(tSeconds) || 0;
  const sprinting = speed >= sprintMps;
  const moving = speed > 0.35;

  // Landing squash: knees take the 15x jump for ~220 ms.
  let squash = 1;
  if (landedAgoMs != null && landedAgoMs >= 0 && landedAgoMs < 220) {
    squash = 1 - Math.sin((landedAgoMs / 220) * Math.PI) * (heavy ? 0.16 : 0.10);
  }

  if (airborne) {
    // Jump arc orientation: rising = chest up, arms thrown up;
    // falling = lean into the landing, arms driving down.
    const rising = vy > 0.5;
    const falling = vy < -0.5;
    return {
      bob: 0,
      lean: rising ? -0.16 : falling ? 0.24 : 0.04,
      roll: 0,
      armSwing: rising ? -2.4 : falling ? 0.9 : -1.2,
      armSpread: heavy ? 0.55 : 0.35,
      pitch: rising ? -0.14 : falling ? 0.20 : 0.02,
      squash,
      cadence: 0,
      sprinting,
    };
  }

  if (!moving) {
    return {
      bob: Math.abs(Math.sin(t * 1.4)) * 0.012, // breathing lift only — signed bob dips feet through floor (Dec 28)
      lean: courage ? 0 : heavy ? 0.05 : 0.01, // Dec29 player upright idle
      roll: Math.sin(t * 0.7) * (heavy ? 0.02 : 0.008),
      armSwing: Math.sin(t * 1.4) * 0.05,
      armSpread: heavy ? 0.34 : 0.14, // brutes stand wide
      pitch: 0,
      squash,
      cadence: 0,
      sprinting: false,
    };
  }

  // Cadence: heavy = slow thunder; sprint = faster, longer.
  // Conviction (Dec 28): cadence scales smoothly with speed
  // (no walk->sprint step), and the host may pass an
  // accumulated phase — phase = t*cadence teleported the
  // swing/bob whenever cadence changed. Lean/arm pump ease
  // in with speed instead of snapping at the moving threshold,
  // launch accel leans in, braking sits back, turns bank.
  const speedFrac = Math.max(0, Math.min(1.35, speed / sprintMps));
  // FLASH RUN (Merlin Dec 29): super-speed (20x) used to clamp
  // to the same group pose as a jog. flash ramps past sprint:
  // ankle lean, cheek-to-hip arm pump, flight-phase bob.
  const flash = Math.max(0, Math.min(1, (speed / sprintMps - 1) / 2.2));
  const cadence = (heavy ? 4.6 : 7.4) * (0.72 + speedFrac * 0.62 + flash * 0.85);
  const ph = Number.isFinite(phase) ? phase : t * cadence;
  const amp = heavy ? 1 : 0.62;
  const ease = Math.min(1, speed / 3.2); // start/stop conviction ease
  const accel = Math.max(-18, Math.min(18, Number(accelMps2) || 0));
  const bank = Math.max(-0.17, Math.min(0.17, (Number(yawRate) || 0) * 0.055));
  return {
    bob: (Math.abs(Math.sin(ph)) * (0.085 + flash * 0.075) * amp
      + Math.abs(Math.sin(ph * 2)) * 0.018 * amp) * ease,
    // Group lean stays modest (pose driver carries the spine
    // share; stacking both was the Dec 29 slouch) — Flash adds
    // ankle lean only, head stays up in the driver.
    lean: Math.min(courage ? 0.07 + flash * 0.09 : 0.3 + flash * 0.08,
      ((0.05 + speedFrac * 0.2) * (heavy ? 1.15 : 0.8)
      + Math.max(-0.13, Math.min(0.16, accel * 0.011))) * ease * (courage ? 0.4 : 1)
      + flash * 0.09 * ease),
    roll: Math.sin(ph) * (0.075 - flash * 0.03) * amp * ease + bank * ease,
    armSwing: Math.sin(ph) * (0.55 + speedFrac * 0.75 + flash * 0.85) * amp * ease,
    flash,
    armSpread: heavy ? 0.42 : 0.18,
    pitch: ((0.02 + speedFrac * 0.12) * (heavy ? 1.2 : 0.8)) * ease,
    squash,
    cadence,
    sprinting,
  };
}
