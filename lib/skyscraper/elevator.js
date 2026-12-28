// Skyscraper elevator law (pure, headless-testable).
// Phase 1 hybrid tower: destinations are the 101 tower levels
// (Ground + 100), grouped Lobby/Suites/God Gateways/Major
// Worlds/Growth/Crown, searchable, ride skippable. Every path
// still ends FREE_ROAM — no trap floors, ever.
import { floorName, isUnderConstruction } from './tower-directory.js';
import { realmDestinations, GOD_SECTIONS } from './realm-floors.js';

export const ELEVATOR_STATES = [
    'FREE_ROAM', 'ELEVATOR_SCENE', 'PULLING_IN', 'UI_ACTIVE', 'ELEVATOR_MOVING', 'PUSHING_OUT',
];
export const BUILT_FLOORS = [1, 2, 3, 4, 99];
export const MAX_FLOOR = 100;

// One floor per realm, divided into god planet sections
// (Merlin Dec 23 2026): destinations are Ground, the realm
// floors, Eternal Flame and Miles' Planet only.
export function elevatorDestinations(currentFloor) {
    return realmDestinations(currentFloor).map((d) => ({
        ...d,
        built: true,
        underConstruction: isUnderConstruction(d.floor),
    }));
}

export function searchDestinations(q, currentFloor) {
    const s = String(q || '').trim().toLowerCase();
    const all = elevatorDestinations(currentFloor);
    if (!s) return all;
    const godMatch = GOD_SECTIONS.some((g) => g.god.toLowerCase().includes(s));
    return all.filter((d) => d.name.toLowerCase().includes(s)
        || (d.title || '').toLowerCase().includes(s)
        || (d.description || '').toLowerCase().includes(s)
        || (d.route || '').toLowerCase().includes(s)
        || d.group.toLowerCase().includes(s) || String(d.floor) === s
        || (godMatch && d.sections > 0));
}

export function canCallElevator(animState, currentFloor, distance) {
    return animState === 'FREE_ROAM' && currentFloor !== 0 && distance < 25;
}

export function elevatorRideMs(fromFloor, toFloor) {
    const span = Math.abs(toFloor - fromFloor);
    if (span === 0) return 0;
    return Math.min(1200 + span * 35, 3600); // express cap
}

export function nextElevatorState(state, event) {
    switch (state) {
        case 'FREE_ROAM':
            return event === 'call' ? 'ELEVATOR_SCENE' : state;
        case 'ELEVATOR_SCENE':
            // The character walks up, presses with the right
            // hand, doors open, steps in — then the menu.
            // Skip/timeout land in the same menu: no trap.
            if (event === 'entered' || event === 'skip' || event === 'timeout') return 'PULLING_IN';
            if (event === 'cancel') return 'FREE_ROAM';
            return state;
        case 'PULLING_IN':
            if (event === 'arrived' || event === 'timeout') return 'UI_ACTIVE';
            if (event === 'cancel') return 'PUSHING_OUT';
            return state;
        case 'UI_ACTIVE':
            if (event === 'select') return 'ELEVATOR_MOVING';
            if (event === 'cancel') return 'PUSHING_OUT';
            return state;
        case 'ELEVATOR_MOVING':
            return (event === 'ride-done' || event === 'skip') ? 'PUSHING_OUT' : state;
        case 'PUSHING_OUT':
            if (event === 'arrived' || event === 'timeout') return 'FREE_ROAM';
            return state;
        default:
            return 'FREE_ROAM';
    }
}

// Omega Tower spawn (Merlin Dec 28 2026, footage 08:54):
// DEFAULT SPAWN IS THE LOBBY — Ground, Arrival Plaza &
// Lobby, in front of the tower door facing it (heading 0
// = -Z, at the door and the elevator inside), between the
// lobby monitors, camera behind. Not the far side of the
// plaza (old z=148) and not already inside a tower hall.
// z=8 is 12.5 m clear of the door/ascension ring centre
// (0, -4.5, trigger radius 4, so spawn never auto-enters),
// south of the tower collision box (front face z=-5), over
// open street, clear of the lobby NPCs — no trap. Walk
// north onto the ring or tap ENTER TOWER to go in.
export const LOBBY_SPAWN = Object.freeze({
    floor: 0,
    player: Object.freeze([0, -478.3, 8]),
    camera: Object.freeze([0, -476.4, 15]),
    yaw: 0,
});
export function defaultSpawnPose() {
    return { floor: LOBBY_SPAWN.floor, player: [...LOBBY_SPAWN.player], camera: [...LOBBY_SPAWN.camera], yaw: LOBBY_SPAWN.yaw };
}

// ENTERING THE TOWER (same order): spawn INSIDE the door
// facing the elevator, not on the far side of it (the
// z=-8 ride-arrival pose stands behind the elevator box
// facing the centre portal — that stays ride-exit only).
// Entry is the proven ENTER TOWER step-out spot: just
// inside the door in the Floor 1 hall, on the lobby
// (south) side of the elevator box (south face z=6, call
// button [3, 1.2, 6.05]), 4 m clear of the box, inside the
// hall bounds (+-28), heading 0 = facing -Z, straight at
// the elevator. No collision box, portal plane (z=-20) or
// walk-on ring can reach it — no trap.
export const TOWER_SPAWN = Object.freeze({
    floor: 1,
    player: Object.freeze([0, 0, 10]),
    camera: Object.freeze([0, 1.9, 14.6]),
    yaw: 0,
});
export function towerSpawnPose(floor) {
    const f = Number.isInteger(floor) && floor !== 0 ? floor : TOWER_SPAWN.floor;
    return { floor: f, player: [...TOWER_SPAWN.player], camera: [...TOWER_SPAWN.camera], yaw: TOWER_SPAWN.yaw };
}

export function elevatorArrivalPose(floor) {
    if (floor === 0) {
        // Riding down to GROUND steps out in the lobby at
        // the tower door, facing it — the default spawn
        // spot (LOBBY_SPAWN), clear of the door ring so
        // there is no instant re-entry.
        const pose = defaultSpawnPose();
        return { player: pose.player, camera: pose.camera, yaw: pose.yaw };
    }
    if (floor === 99) {
        // Crown flame hearth: step out facing the flame.
        return { player: [0, 0, 16], camera: [0, 1.6, 21], yaw: 0 };
    }
    // Out the elevator REAR door, facing the centre portal
    // (z=-20): walk forward, cross its plane, boom — world.
    return { player: [0, 0, -8], camera: [0, 1.9, -3.4], yaw: 0 };
}

export function pullFactor(dt, rate = 2.4) {
    return 1 - Math.exp(-rate * Math.max(0, dt));
}

export const PULL_TIMEOUT_MS = 6000;
export { floorName };

// ── Elevator scene law (Merlin Dec 20 2026 night): "When
// they go up to the elevator, the user clicks the button.
// The character as a scene, then walks up to the elevator,
// reaches out with their right hand, presses the button and
// enters the elevator." Pure timeline; the engine poses the
// character, SKIP/timeout always rescue to the menu.
export const ELEVATOR_BUTTON_POS = [3, 1.2, 6.05];
export const ELEVATOR_STAND_POS = [3, 0, 7.6]; // before the button
export const ELEVATOR_INSIDE_POS = [0, 0, 2]; // stepped in
export const ELEVATOR_SCENE_TIMEOUT_MS = 14000;
export const ELEVATOR_SCENE_PHASES = ['walk', 'press', 'doors', 'enter', 'done'];
export function elevatorSceneDurations(walkDistanceM = 0) {
  const walk = Math.min(6000, Math.max(600, (Number(walkDistanceM) || 0) / 3.2 * 1000));
  return { walk, press: 1100, doors: 900, enter: 1400 };
}
export function elevatorScenePhase(elapsedMs, walkDistanceM = 0) {
  const d = elevatorSceneDurations(walkDistanceM);
  let t = Math.max(0, Number(elapsedMs) || 0);
  for (const phase of ['walk', 'press', 'doors', 'enter']) {
    if (t < d[phase]) return { phase, phaseT: t / d[phase], totalMs: d.walk + d.press + d.doors + d.enter };
    t -= d[phase];
  }
  return { phase: 'done', phaseT: 1, totalMs: d.walk + d.press + d.doors + d.enter };
}
