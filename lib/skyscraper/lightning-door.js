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
    // Poster still (loop frame) under the videos: door never a hole.
    posterSrc: '/textures/skyscraper/lightning-door-poster.jpg',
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

// Merlin Dec 28 2026 17:47-17:49: the door videos sit in a
// frame UNDER the OMEGA TOWER title video, edge to edge with
// it (red outline = rough sketch of exactly that): the door
// frame's outer left/right edges line up with the title
// frame's outer edges, its top border sits flush under the
// title frame's bottom border, and it runs down to the
// ground. Title plate 34.1 x 8.5, centre 17.9 m above the
// city ground (Exterior sign at y=-462, ground -479.9),
// blue border 0.7 m on every frame. So the door FACE is the
// plate width (34.1) and ground-to-title-bottom-border
// (17.9 - 8.5/2 - 0.7 - 0.7 = 12.25) high; outer frame
// 35.5 wide, top at 12.95, flush under the title border.
export const OMEGA_TITLE_FRAME = Object.freeze({
    plateWidth: 34.1, plateHeight: 8.5,
    centreAboveGround: 17.9, border: 0.7, z: -4,
});
export function frontDoorFrameUnderTitle() {
    const t = OMEGA_TITLE_FRAME;
    const titleBottomOuter = t.centreAboveGround - t.plateHeight / 2 - t.border;
    const height = titleBottomOuter - t.border;
    return Object.freeze({
        width: t.plateWidth,
        height,
        centreAboveGround: height / 2,
        outerWidth: t.plateWidth + 2 * t.border,
        outerTop: titleBottomOuter,
        titleOuterWidth: t.plateWidth + 2 * t.border,
        titleBottomOuter,
        z: t.z,
    });
}
// Merlin Dec 28 2026 17:50: the upper outdoor (cloud)
// level mirrors the lobby/city level - TITLE VID on top,
// DOOR VID under it, same frames edge to edge. One law for
// both levels: given a level's ground Y, the title centre
// and the door face sit at the exact same heights above
// that ground, on the same plane z, at the same sizes.
// City ground -479.9 -> title y=-462 (the standing sign),
// door centre -473.775; cloud ground 0 -> title y=17.9,
// door centre 6.125. Same components, same shared video
// loads, as many instances as needed - never a second copy
// of the geometry to drift apart.
export function frontEntranceMirror(groundY) {
    const t = OMEGA_TITLE_FRAME;
    const door = frontDoorFrameUnderTitle();
    return Object.freeze({
        groundY,
        title: Object.freeze({
            x: 0, y: groundY + t.centreAboveGround, z: t.z,
            width: t.plateWidth, height: t.plateHeight,
            outerWidth: door.titleOuterWidth,
            bottomOuterY: groundY + door.titleBottomOuter,
        }),
        door: Object.freeze({
            x: 0, y: groundY + door.centreAboveGround, z: door.z,
            width: door.width, height: door.height,
            outerWidth: door.outerWidth,
            outerTopY: groundY + door.outerTop,
            bottomY: groundY,
        }),
    });
}
// Walk-through reach for the wide front frame: anywhere
// across the frame width at the door plane counts as
// walking through the white light (arm-on-exit in the
// engine keeps spawn/restore from auto-entering).
export function insideFrontDoorReach(x, z) {
    const f = frontDoorFrameUnderTitle();
    return Math.abs(x) <= f.width / 2 && z <= f.z + 0.5 && z >= f.z - 2;
}
// Merlin Dec 28 2026 17:49, inside exit: the circle over
// the exit portal goes, the door video goes where the black
// is (Floor1 VortexExit black plane 12 x 12, centre y=5,
// z=29.9), and the red EXIT sign stays above it.
export const EXIT_DOOR_FRAME = Object.freeze({
    width: 12, height: 12, centreY: 5, z: 29.9,
    exitSignY: 12.5,
});
export function insideExitDoorReach(x, z) {
    return Math.abs(x) <= EXIT_DOOR_FRAME.width / 2 && z > 26;
}
// Door videos ship 960x540 (16:9). Every face cover-crops
// the centre band so the lightning/seam is never stretched
// whatever the frame ratio (wide front frame, square exit).
export const LIGHTNING_DOOR_VIDEO_SIZE = Object.freeze({ width: 960, height: 540 });
export function lightningDoorCoverUV(width, height,
    video = LIGHTNING_DOOR_VIDEO_SIZE) {
    const frameRatio = width / height;
    const videoRatio = video.width / video.height;
    if (frameRatio > videoRatio) {
        const repeatY = videoRatio / frameRatio;
        return { repeatX: 1, repeatY, offsetX: 0, offsetY: (1 - repeatY) / 2 };
    }
    const repeatX = frameRatio / videoRatio;
    return { repeatX, repeatY: 1, offsetX: (1 - repeatX) / 2, offsetY: 0 };
}
