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
      lean: heavy ? 0.05 : 0.01,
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
  const cadence = heavy
    ? (sprinting ? 7.2 : 4.6)
    : (sprinting ? 10.5 : 7.4);
  const phase = t * cadence;
  const amp = heavy ? 1 : 0.62;
  return {
    // Double-dip footfall bob: two dips per stride cycle.
    // Lift-only bob (Dec 28 floor law): the old signed term
    // took the whole body below the floor at each footfall dip.
    bob: Math.abs(Math.sin(phase)) * 0.085 * amp
      + Math.abs(Math.sin(phase * 2)) * 0.018 * amp,
    lean: (sprinting ? 0.30 : 0.13) * (heavy ? 1.15 : 0.8),
    roll: Math.sin(phase) * 0.075 * amp,
    armSwing: Math.sin(phase) * (sprinting ? 1.25 : 0.85) * amp,
    armSpread: heavy ? 0.42 : 0.18,
    pitch: (sprinting ? 0.16 : 0.06) * (heavy ? 1.2 : 0.8),
    squash,
    cadence,
    sprinting,
  };
}
