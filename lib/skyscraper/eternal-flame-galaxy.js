// lib/skyscraper/eternal-flame-galaxy.js — Eternal Flame galaxy
// area video (Merlin approved Dec 28 2026): the galaxy nebula
// loop first wore the Eternal Flame AREA graphic as a flat
// backdrop disc behind the flame plus the HUB letters plate.
// Merlin Dec 28 2026 (evening, footage): wrap the ACTUAL
// mechanism that rises — centre orb, portal arch and both
// gyro rings, the group that lifts out of the flame in the
// hub cutscene — in that galaxy graphic, and REMOVE the flat
// disc behind it. The letters plate keeps the galaxy; the
// Dec 28 base/plinth flame wrap flowing downward
// (EternalFlameBase) is untouched. Until the video can play
// (and if it fails) the mechanism stands in its golden orb
// wrap — never a hole, never a dead flame.
//
// ONE load instance, copies share (Merlin's law): a single
// module-level <video> + VideoTexture in
// app/skyscraper/components/EternalFlameGalaxy.jsx feeds every
// copy — both hearths, rising mechanism + letters plate —
// never one decoder per copy. Source clip as delivered:
// 1280x720, 10 s, H.264+AAC 3.6 MB; shipped re-encoded
// 960x540 H.264, audio stripped (muted), faststart, ~1.2 MB.
// Mirrored in every edge (wrap law); golden fallback stands
// until the video can play and stays if it fails.
export const ETERNAL_FLAME_GALAXY_VIDEO_SRC =
  '/media/eternal-flame/galaxy-nebula-loop.mp4';
export const ETERNAL_FLAME_GALAXY_VIDEO_ASPECT = 960 / 540;
// The two hearths wearing it, exactly: ground + crown.
export const ETERNAL_FLAME_GALAXY_HEARTHS = ['ground', 'crown'];
// The rising mechanism wearing the galaxy, exactly: centre
// orb + portal arch + both gyro rings (the riseT group in
// EternalFlame.jsx). No flat disc behind the flame any more.
// Ring totals match the golden ring law's density (arch 3,
// gyro 4, outer gyro 5 repeats around, 1 around the tube —
// integer totals, mirrored seam meets itself); the orb wears
// one galaxy frame around its equator. Density lives in each
// geometry's UVs, never a cloned texture, so the one shared
// VideoTexture feeds every part.
export const ETERNAL_FLAME_GALAXY_MECHANISM = [
  { name: 'orb', repeat: [1, 1] },
  { name: 'arch', repeat: [3, 1] },
  { name: 'gyro', repeat: [4, 1] },
  { name: 'gyro2', repeat: [5, 1] },
];

/** Scale a mechanism geometry's UVs to its galaxy repeat.
 *  Idempotent per geometry instance, null-safe. */
export function scaleGalaxyMechanismUvs(geometry, part) {
  if (!geometry || !part || !geometry.attributes || !geometry.attributes.uv) {
    return geometry;
  }
  if (geometry.userData && geometry.userData.galaxyMechanismUvScaled) {
    return geometry;
  }
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(i, uv.getX(i) * part.repeat[0], uv.getY(i) * part.repeat[1]);
  }
  uv.needsUpdate = true;
  if (geometry.userData) geometry.userData.galaxyMechanismUvScaled = true;
  return geometry;
}
// HUB letters backing plate, geometry exactly as it stood.
export const ETERNAL_FLAME_GALAXY_PLATE = { width: 4.6, height: 1.9 };

/**
 * Cover-crop UV transform, never stretch: repeat/offset that
 * fills a surface of `surfaceAspect` with the galaxy frame,
 * cropping the overflow symmetrically. Applied to each
 * surface's geometry UVs (not the texture), so every copy can
 * share the one texture instance while cropping to its own
 * shape (the letters plate). Positive repeat only; mirrored
 * wrapping on the texture covers every edge.
 */
export function galaxyCoverUv(surfaceAspect, mediaAspect = ETERNAL_FLAME_GALAXY_VIDEO_ASPECT) {
  if (!(surfaceAspect > 0) || !(mediaAspect > 0)) {
    return { repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0 };
  }
  if (mediaAspect > surfaceAspect) {
    const repeatX = surfaceAspect / mediaAspect;
    return { repeatX, repeatY: 1, offsetX: (1 - repeatX) / 2, offsetY: 0 };
  }
  if (mediaAspect < surfaceAspect) {
    const repeatY = mediaAspect / surfaceAspect;
    return { repeatX: 1, repeatY, offsetX: 0, offsetY: (1 - repeatY) / 2 };
  }
  return { repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0 };
}
