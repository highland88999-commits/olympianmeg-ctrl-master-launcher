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
    return { phase: 'loop', startedAtMs: 0, passed: false, playOnly: false };
}

export function stepLightningDoor(state, event, nowMs, playOnly = false) {
    const s = state || createLightningDoor();
    if (event === 'trigger') {
        if (s.phase !== 'loop') return { state: s, pass: false };
        return {
            state: { phase: 'opening', startedAtMs: nowMs, passed: false, playOnly: !!playOnly },
            pass: false,
        };
    }
    if (event === 'tick' && s.phase === 'opening' && !s.passed && !s.playOnly) {
        if (nowMs - s.startedAtMs >= LIGHTNING_DOOR.passAtS * 1000) {
            return { state: { ...s, passed: true }, pass: true };
        }
    }
    if (event === 'ended' && s.phase === 'opening') {
        // Shut tight: back to the loop (fade handled by uMix).
        // If the video somehow ended before the pass moment,
        // pass now — never trap the walker at a shut door.
        const pass = !s.passed && !s.playOnly;
        return { state: createLightningDoor(), pass };
    }
    return { state: s, pass: false };
}

/** Crossfade mix 0 (loop) .. 1 (open) for a phase + elapsed. */
export function lightningDoorMix(phase, phaseElapsedS) {
    const t = Math.max(0, Math.min(1, phaseElapsedS / LIGHTNING_DOOR.fadeS));
    return phase === 'opening' ? t : 1 - t;
}
