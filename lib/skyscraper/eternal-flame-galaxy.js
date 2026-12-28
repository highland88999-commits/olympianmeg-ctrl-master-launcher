// lib/skyscraper/eternal-flame-galaxy.js — Eternal Flame galaxy
// area video (Merlin approved Dec 28 2026): the galaxy nebula
// loop wears the Eternal Flame AREA graphic on both twin
// hearths (ground spawn + crown Floor 99) — the backdrop disc
// behind the flame area and the backing plate behind the HUB
// letters, which before this round wore the golden wrap at
// 0.35 opacity (the only area/backdrop graphic the flame had;
// there was no separate backdrop panel in Exterior/TowerHall).
// The flame itself (golden centre orb, gyro rings, arch,
// sparkles, HUB letters) and the Dec 28 base/plinth flame wrap
// flowing downward (EternalFlameBase) are untouched.
//
// ONE load instance, copies share (Merlin's law): a single
// module-level <video> + VideoTexture in
// app/skyscraper/components/EternalFlameGalaxy.jsx feeds every
// copy — both hearths, disc + letters plate — never one decoder
// per copy. Source clip as delivered: 1280x720, 10 s, H.264+AAC
// 3.6 MB; shipped re-encoded 960x540 H.264, audio stripped (the
// area is muted), faststart, ~1.2 MB. Mirrored in every edge
// (wrap law); plain fallback (dark disc + golden letters plate)
// stands until the video can play and stays if it fails.
export const ETERNAL_FLAME_GALAXY_VIDEO_SRC =
  '/media/eternal-flame/galaxy-nebula-loop.mp4';
export const ETERNAL_FLAME_GALAXY_VIDEO_ASPECT = 960 / 540;
// The two hearths wearing it, exactly: ground + crown.
export const ETERNAL_FLAME_GALAXY_HEARTHS = ['ground', 'crown'];
// Backdrop disc behind the flame area (local to EternalFlame,
// which the crown hearth scales 1.35): centre above the orb,
// radius clearing the floor (6.8 - 6.2 = 0.6 above ground) and
// the letters at 11.2, behind the rings (z -2.4).
export const ETERNAL_FLAME_GALAXY_DISC = {
  position: [0, 6.8, -2.4],
  radius: 6.2,
  plainColor: '#0b0620',
};
// HUB letters backing plate, geometry exactly as it stood.
export const ETERNAL_FLAME_GALAXY_PLATE = { width: 4.6, height: 1.9 };

/**
 * Cover-crop UV transform, never stretch: repeat/offset that
 * fills a surface of `surfaceAspect` with the galaxy frame,
 * cropping the overflow symmetrically. Applied to each
 * surface's geometry UVs (not the texture), so every copy can
 * share the one texture instance while cropping to its own
 * shape. Positive repeat only; mirrored wrapping on the
 * texture covers every edge.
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
