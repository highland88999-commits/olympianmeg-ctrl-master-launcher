// lib/agora/labels.js — market label layout law (pure, node-safe).
//
// Merlin, Dec 16, 2026: the market labels were huge, clipped and
// overlapping on his phone. The old drei Html distanceFactor
// scaled a label by 1/distance — gigantic close up, and centred
// on its anchor so edge labels clipped half off the stage (the
// Jupiter 2 / Mars 2 lesson). Labels now render at ONE small
// constant screen size, projected and clamped inside the stage,
// fading out when far (or right on top of the walker), and any
// label that would sit on a higher-priority one hides instead
// of overlapping. These pure helpers are that law; the scene's
// projector only applies them.

export const LABEL_NEAR_FADE_M = 7;   // closer than this: fade out
export const LABEL_FAR_FADE_M = 70;   // start fading with distance
export const LABEL_HIDE_M = 95;       // gone beyond this
export const LABEL_TOP_BAND_PX = 46;  // clear of the wind/hint pills
export const LABEL_BOTTOM_BAND_PX = 64; // clear of the walk stick

/** Opacity 0..1 for a label `dist` metres from the camera. */
export function labelOpacity(dist) {
  if (!Number.isFinite(dist) || dist >= LABEL_HIDE_M) return 0;
  if (dist < LABEL_NEAR_FADE_M) {
    // Right at the stall the goods say what it is; the sign
    // would only cover the view.
    return Math.max(0, dist / LABEL_NEAR_FADE_M) * 0.9;
  }
  if (dist > LABEL_FAR_FADE_M) {
    const f = 1 - (dist - LABEL_FAR_FADE_M) / (LABEL_HIDE_M - LABEL_FAR_FADE_M);
    return Math.max(0, Math.min(1, f));
  }
  return 1;
}

/**
 * Clamp a label centre inside the stage so the whole label
 * reads, clear of the top pill band and the bottom stick band.
 */
export function clampLabelCentre(x, y, w, h, stageW, stageH) {
  const cx = Math.max(w / 2 + 4, Math.min(stageW - w / 2 - 4, x));
  const top = LABEL_TOP_BAND_PX + h / 2;
  const bottom = stageH - LABEL_BOTTOM_BAND_PX - h / 2;
  const cy = bottom <= top
    ? Math.max(h / 2 + 4, Math.min(stageH - h / 2 - 4, y))
    : Math.max(top, Math.min(bottom, y));
  return { x: cx, y: cy };
}

function rectsOverlap(a, b, pad = 4) {
  return Math.abs(a.x - b.x) * 2 < a.w + b.w + pad * 2
    && Math.abs(a.y - b.y) * 2 < a.h + b.h + pad * 2;
}

/**
 * Greedy de-overlap: items arrive in priority order (temple,
 * fountain, nearest stalls first); an item shows only if its
 * rect clears every already-shown rect. Returns a Set of the
 * keys to show. No two shown labels ever overlap.
 */
export function visibleLabelKeys(items) {
  const shown = [];
  const keys = new Set();
  for (const item of items) {
    if (!item || item.opacity <= 0.02) continue;
    if (shown.some((s) => rectsOverlap(s, item))) continue;
    shown.push(item);
    keys.add(item.key);
  }
  return keys;
}
