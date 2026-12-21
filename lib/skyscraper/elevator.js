// Skyscraper elevator law (pure, headless-testable).
//
// Merlin Dec 20 2026 asked: is the elevator working? Audit found
// the ride itself worked floors 1-3, but three traps sat around
// it: the floor menu offered no GROUND and no cancel (once in,
// the only way out was another floor), Floor 4's early return in
// NexusEngine ran before the elevator states so a ride to/from
// Floor 4 never finished, and the pull-in camera lerp was
// per-frame with no timeout. This module is the one place the
// state machine, destinations, ride time, and arrival poses live,
// so tests can prove every path ends in FREE_ROAM.

export const ELEVATOR_STATES = [
    'FREE_ROAM', 'PULLING_IN', 'UI_ACTIVE', 'ELEVATOR_MOVING', 'PUSHING_OUT',
];

// Real built floors; 5..200 are honest under-construction pocket
// floors (FloorLoader), still rideable, labelled as such in menu.
export const BUILT_FLOORS = [1, 2, 3, 4];
export const MAX_FLOOR = 200;

// Every destination the menu offers, GROUND first — the elevator
// must always be able to take you back outside.
export function elevatorDestinations(currentFloor) {
    const list = [{ floor: 0, label: 'GROUND · OUTSIDE', built: true }];
    for (let f = 1; f <= MAX_FLOOR; f += 1) {
        list.push({
            floor: f,
            label: BUILT_FLOORS.includes(f) ? `FLOOR ${f}` : `FLOOR ${f} · UNDER CONSTRUCTION`,
            built: BUILT_FLOORS.includes(f),
        });
    }
    return list.map((d) => ({ ...d, current: d.floor === currentFloor }));
}

export function canCallElevator(animState, currentFloor, distance) {
    return animState === 'FREE_ROAM' && currentFloor !== 0 && distance < 25;
}

// Ride time grows with distance travelled, capped so a 200-floor
// ride never feels like a hang. Same-floor is not a ride.
export function elevatorRideMs(fromFloor, toFloor) {
    const span = Math.abs(toFloor - fromFloor);
    if (span === 0) return 0;
    return Math.min(1400 + span * 60, 4200);
}

// The state machine. Every state has an exit; UI_ACTIVE can
// cancel back out (PUSHING_OUT) without choosing a floor, and
// timeouts rescue PULLING_IN / PUSHING_OUT if the camera lerp
// ever stalls (low fps, tab hitch) instead of trapping the rider.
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
            return event === 'ride-done' ? 'PUSHING_OUT' : state;
        case 'PUSHING_OUT':
            if (event === 'arrived' || event === 'timeout') return 'FREE_ROAM';
            return state;
        default:
            return 'FREE_ROAM';
    }
}

// Where the rider steps out. Interior floors: south of the
// elevator box facing away from it (existing behaviour, kept).
// GROUND: city floor south of the tower entrance facing the
// tower, clear of the ascension portal ring (z -4.5, r 4) so
// arrival never re-triggers entry.
export function elevatorArrivalPose(floor) {
    if (floor === 0) {
        return {
            player: [0, -478.3, 14],
            camera: [0, -476.9, 17.5],
            yaw: 0, // facing -z, toward the tower
        };
    }
    return {
        player: [0, 0, 10],
        camera: [0, 1.4, 6.5],
        yaw: Math.PI, // facing +z, away from the elevator
    };
}

// dt-based camera pull factor (was a fixed 0.04/frame lerp, so
// pull-in speed was a frame-rate lottery).
export function pullFactor(dt, rate = 2.4) {
    return 1 - Math.exp(-rate * Math.max(0, dt));
}

export const PULL_TIMEOUT_MS = 6000;
