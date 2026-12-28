// Lightning front door (Merlin Dec 28 2026): the skyscraper
// front door — outside (city frame + cloud panel) AND the exit
// inside Floor 1 — is posted with two videos. The lightning
// wall loops; clicking the door (or entering/exiting through
// it) fades to the second video: at 1.5 s the wall opens like
// a door from an unseen seam to a blinding light, then shuts
// tight. Quick fade to and from each video. Passing through
// happens at the blinding moment, so the light is the doorway.
//
// One load of each video, shared by every door face (city,
// cloud, inside exit) via the component's texture cache key.
export const LIGHTNING_DOOR = Object.freeze({
    loopSrc: '/videos/skyscraper/lightning-door-loop.mp4',
    openSrc: '/videos/skyscraper/lightning-door-open.mp4',
    // Door starts opening 1.5 s into the open video (Merlin).
    seamOpensAtS: 1.5,
    // Derived, Merlin to ratify: pass through at the blinding
    // peak, quick 0.35 s crossfades each way.
    passAtS: 3.3,
    fadeS: 0.35,
    // Motion sensor (Merlin Dec 28 2026): getting within
    // 20 m of the entrance (either front level) opens the
    // door; walking through into the white light passes.
    // Exits have NO sensor — click or walk through only.
    sensorM: 20,
    doorX: 0,
    doorZ: -4.9,
    eventName: 'olympus:lightning-door',
});

/**
 * Pure door sequence state machine.
 * phase: 'loop' -> 'opening' (fade to open video, playing)
 *        -> 'loop' (video ended / shut, fade back).
 * step(state, event, nowMs) -> { state, pass }
 * event: 'trigger' | 'tick' | 'ended'
 * pass=true exactly once, when the blinding moment arrives
 * (unless playOnly: entering already happened walk-on style,
 * the door just plays). Retrigger while opening is ignored,
 * so double taps never double-pass.
 */
export function createLightningDoor() {
    return {
        phase: 'loop', startedAtMs: 0, passed: false,
        playOnly: false, sensor: false, reached: false,
    };
}

/**
 * Motion-sensor step (entrances only): fire when the walker
 * is within sensorM in front of the door AND moving toward
 * it. Spawn/lobby rest inside 20 m, so standing still never
 * opens it; approaching does. Pure: prevDist in, fire out.
 */
export function lightningSensorFire(prevDist, dist, inFront) {
    if (!inFront || !Number.isFinite(dist)) return false;
    if (dist > LIGHTNING_DOOR.sensorM) return false;
    return Number.isFinite(prevDist) && dist < prevDist - 0.01;
}

export function lightningDoorDist(x, z) {
    return Math.hypot(x - LIGHTNING_DOOR.doorX, z - LIGHTNING_DOOR.doorZ);
}

export function stepLightningDoor(state, event, nowMs, playOnly = false, sensor = false) {
    const s = state || createLightningDoor();
    if (event === 'trigger') {
        if (s.phase !== 'loop') return { state: s, pass: false };
        return {
            state: {
                phase: 'opening', startedAtMs: nowMs, passed: false,
                playOnly: !!playOnly, sensor: !!sensor, reached: false,
            },
            pass: false,
        };
    }
    // Walker reached the door plane / white light. Sensor
    // openings pass only once reached (approach alone never
    // teleports); click/walk openings are already reached.
    if (event === 'reach' && s.phase === 'opening' && !s.passed) {
        const reached = { ...s, reached: true };
        if (!s.playOnly && nowMs - s.startedAtMs >= LIGHTNING_DOOR.passAtS * 1000) {
            return { state: { ...reached, passed: true }, pass: true };
        }
        return { state: reached, pass: false };
    }
    if (event === 'tick' && s.phase === 'opening' && !s.passed && !s.playOnly
        && (!s.sensor || s.reached)) {
        if (nowMs - s.startedAtMs >= LIGHTNING_DOOR.passAtS * 1000) {
            return { state: { ...s, passed: true }, pass: true };
        }
    }
    if (event === 'ended' && s.phase === 'opening') {
        // Shut tight: back to the loop (fade handled by uMix).
        // Sensor opening nobody walked through: no pass, the
        // door just shuts. Reached/clicked: pass now if the
        // blinding moment was missed — never trapped.
        const pass = !s.passed && !s.playOnly && (!s.sensor || s.reached);
        return { state: createLightningDoor(), pass };
    }
    return { state: s, pass: false };
}

/** Crossfade mix 0 (loop) .. 1 (open) for a phase + elapsed. */
export function lightningDoorMix(phase, phaseElapsedS) {
    const t = Math.max(0, Math.min(1, phaseElapsedS / LIGHTNING_DOOR.fadeS));
    return phase === 'opening' ? t : 1 - t;
}
