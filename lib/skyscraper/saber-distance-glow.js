// Crossed-saber distance glow (Merlin Dec 27 2026 21:36 CST:
// "Make the blades glow and be seen from a distance please").
// Distance glow law, same as the portal titles: floor brightness
// close up, ramping to maximum moving away, fog off on the blade
// materials so city fog (far 800) can never swallow the cross.
// Pure numbers here so the ramp is testable without a canvas.

export const SABER_GLOW_FLOOR_DISTANCE = 25; // m: at/inside, floor glow
export const SABER_GLOW_MAX_DISTANCE = 180; // m: at/beyond, max glow

// 0 at the floor distance, 1 at max distance, smoothstep between
// so the swell eases in instead of stepping as you walk away.
export function saberDistanceGlowFactor(distance) {
    if (!Number.isFinite(distance)) return 1;
    const t = (distance - SABER_GLOW_FLOOR_DISTANCE)
        / (SABER_GLOW_MAX_DISTANCE - SABER_GLOW_FLOOR_DISTANCE);
    const clamped = Math.min(1, Math.max(0, t));
    return clamped * clamped * (3 - 2 * clamped);
}

const lerp = (floor, max, factor) => floor + (max - floor) * factor;

// Everything the node applies per frame for a given factor.
// Opacities stay under 1 so the white-hot core still reads through
// the sheaths; sheath/core girth grows with distance so the thin
// blades stay visible across the plaza, not just brighter.
export function saberGlowAt(factor) {
    const f = Math.min(1, Math.max(0, factor));
    return {
        innerOpacity: lerp(0.38, 0.88, f),
        outerOpacity: lerp(0.10, 0.40, f),
        innerScale: lerp(1, 1.5, f),
        outerScale: lerp(1, 2.1, f),
        coreScale: lerp(1, 1.6, f),
        coreBrightness: lerp(1, 1.9, f),
    };
}
