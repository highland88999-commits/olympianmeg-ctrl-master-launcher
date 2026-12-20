// lib/world/user-world-controls.js — universal controls for worlds
// USERS build (Merlin, Dec 19 2026): "Make sure our universal
// controls are implemented into worlds that users build."
//
// One shared direction/look math + the audited entry-path registry,
// so a user-built world walks exactly like every Olympus realm:
// joystick true (push right = go right, push up = go forward),
// camera centred forward, swipe to look and the look eases back
// to centre while moving (exceptions Land of the Dead / orb
// spaceship / Blade Runner only — none of them user-built).
// Pure module: node tests drive it directly.

/** Info fades 7 s after load; tap INFO restores it. */
export const USER_WORLD_INFO_FADE_MS = 7000;

/** Look-offset ease-back rate (matches LOOK_RECENTER_RATE feel). */
export const LOOK_EASE_RATE = 0.8;

/**
 * True joystick movement vector in world XZ for a walker facing
 * `yaw` (forward = (-sin yaw, -cos yaw), right = (cos yaw, -sin yaw)).
 * joyX: -1 left .. 1 right. joyY: -1 back .. 1 forward (WalkJoystick
 * onMove convention). Magnitude capped at 1 so diagonals are no
 * faster than straight ahead.
 */
export function moveVector(yaw, joyX, joyY) {
  const x = Math.max(-1, Math.min(1, Number(joyX) || 0));
  const y = Math.max(-1, Math.min(1, Number(joyY) || 0));
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  let mx = -sin * y + cos * x;
  let mz = -cos * y - sin * x;
  const len = Math.hypot(mx, mz);
  if (len > 1) { mx /= len; mz /= len; }
  return { x: mx, z: mz };
}

/**
 * Swipe-look offset eases back to centre (0) while the user is
 * moving; standing still it stays where they put it so they can
 * look around. Exponential damp, frame-rate independent.
 */
export function easeLookOffset(offset, dt, moving) {
  if (!moving || !(dt > 0)) return offset;
  return offset * Math.exp(-LOOK_EASE_RATE * Math.min(dt, 0.1) * 4);
}

/** Drag-look step: drag right = look right, drag up = look up. */
export function dragLook(offset, pitch, dx, dy, sensitivity = 0.005, maxPitch = 1.1) {
  return {
    offset: offset - dx * sensitivity,
    pitch: Math.max(-maxPitch, Math.min(maxPitch, pitch - dy * sensitivity)),
  };
}

/**
 * Audited user-built-world entry paths (Dec 19 2026). Every path a
 * user can enter a world they built, and which universal controls
 * apply there. `attack`/`horse` only where combat/riding fit the
 * world; creative builders have no enemies to fight.
 */
export const USER_WORLD_CONTROL_PATHS = [
  { id: 'world-engine-walk', route: '/world-engine/engine', label: 'World Engine generated world (Walk)',
    joystick: true, info: true, fullscreen: true, mute: true, attack: false, horse: false, base: true,
    note: 'Creative builder: no enemies, so no ATTACK; BASE orb returns to spawn, walker position persists per seed.' },
  { id: 'solar-planet-walk', route: '/world-engine/engine?seed=', label: 'Solar Suite planet creation (Walk it)',
    joystick: true, info: true, fullscreen: true, mute: true, attack: false, horse: false, base: true,
    note: 'Same engine walk as World Engine, entered from a placed creation.' },
  { id: 'planet-surface', route: '/planet-surface', label: 'Solar planet surface landing',
    joystick: true, info: true, fullscreen: true, mute: false, attack: true, horse: true, base: false,
    note: 'Already universal: WalkJoystick, INFO 7 s, FULL top-right, ATTACK, horse.' },
  { id: 'seed-planets', route: '/aethelgard', label: 'Seed planets / Aethelgard',
    joystick: true, info: true, fullscreen: true, mute: false, attack: false, horse: true, base: false,
    note: 'Already universal: circle orbs, INFO 7 s, FULL, horse, solid endless regions.' },
  { id: 'communiverse-street', route: '/communiverse/world/[id]', label: 'Communiverse user world (Street level)',
    joystick: true, info: true, fullscreen: true, mute: true, attack: false, horse: false, base: true,
    note: 'Visiting/owning a forged world: no combat; BASE returns to spawn, position persists per world.' },
  { id: 'dream-walk', route: '/dream-engine', label: 'Dream Engine walk',
    joystick: true, info: true, fullscreen: true, mute: true, attack: false, horse: false, base: false,
    note: 'Dream scene: SOUND orb is its audio control; shared WalkJoystick, INFO 7 s.' },
  { id: 'geometry-preview', route: '/geometry-engine', label: 'Geometry Engine object preview',
    joystick: false, info: false, fullscreen: false, mute: false, attack: false, horse: false, base: false,
    note: 'Object preview, not a walkable world: true orbit drag/pinch + circle orbs already.' },
  { id: 'model-preview', route: '/nexus-model-generation', label: 'Model Generator preview',
    joystick: false, info: false, fullscreen: false, mute: false, attack: false, horse: false, base: false,
    note: 'Object preview, not a walkable world: orbit stage + circle orbs already.' },
];
