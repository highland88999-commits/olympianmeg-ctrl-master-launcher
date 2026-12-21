// Skyscraper elevator law (pure, headless-testable).
// Phase 1 hybrid tower: destinations are the 101 tower levels
// (Ground + 100), grouped Lobby/Suites/God Gateways/Major
// Worlds/Growth/Crown, searchable, ride skippable. Every path
// still ends FREE_ROAM — no trap floors, ever.
import { TOWER_FLOORS, floorName, isUnderConstruction } from './tower-directory.js';

export const ELEVATOR_STATES = [
    'FREE_ROAM', 'PULLING_IN', 'UI_ACTIVE', 'ELEVATOR_MOVING', 'PUSHING_OUT',
];
export const BUILT_FLOORS = [1, 2, 3, 4, 99];
export const MAX_FLOOR = 100;

export function elevatorDestinations(currentFloor) {
    return TOWER_FLOORS.map(([floor, name, group]) => ({
        floor,
        name,
        group,
        label: floor === 0 ? 'GROUND · ARRIVAL PLAZA & LOBBY'
            : `FLOOR ${floor} · ${name.toUpperCase()}${isUnderConstruction(floor) ? ' · UNDER CONSTRUCTION' : ''}`,
        built: floor === 0 || BUILT_FLOORS.includes(floor),
        underConstruction: isUnderConstruction(floor),
        current: floor === currentFloor,
    }));
}

export function searchDestinations(q, currentFloor) {
    const s = String(q || '').trim().toLowerCase();
    const all = elevatorDestinations(currentFloor);
    if (!s) return all;
    return all.filter((d) => d.name.toLowerCase().includes(s)
        || d.group.toLowerCase().includes(s) || String(d.floor) === s);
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
            return event === 'call' ? 'PULLING_IN' : state;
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

export function elevatorArrivalPose(floor) {
    if (floor === 0) {
        // Arrival plaza facing flame foreground, tower behind it.
        return { player: [0, -478.3, 148], camera: [0, -476.4, 155], yaw: 0 };
    }
    if (floor === 99) {
        // Crown flame hearth: step out facing the flame.
        return { player: [0, 0, 16], camera: [0, 1.6, 21], yaw: 0 };
    }
    return { player: [0, 0, 10], camera: [0, 1.4, 6.5], yaw: Math.PI };
}

export function pullFactor(dt, rate = 2.4) {
    return 1 - Math.exp(-rate * Math.max(0, dt));
}

export const PULL_TIMEOUT_MS = 6000;
export { floorName };
