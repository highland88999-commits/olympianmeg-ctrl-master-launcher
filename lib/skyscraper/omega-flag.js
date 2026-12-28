// lib/skyscraper/omega-flag.js — Omega flag lobby video
// (Merlin Dec 28 2026): the flag video takes the two lobby
// side-wall monitor faces that carried the Christmas Coca-Cola
// house banner. ONE video load instance, TWO copies/faces
// wearing it (Merlin's clarify, Dec 28): Exterior loads the
// texture once and hands the same texture to both AdPanels —
// never one <video> per panel. Source clip: 1280x720, 10 s,
// HEVC+AAC 2.0 MB as delivered; shipped re-encoded H.264
// (HEVC decode is spotty in phone Chrome), audio stripped
// (the panels are muted), faststart for instant first frame.
export const OMEGA_FLAG_VIDEO_SRC = '/media/skyscraper/omega-flag.mp4';
export const OMEGA_FLAG_VIDEO_ASPECT = 1280 / 720;
// The two faces, exactly: left + right lobby monitors.
export const OMEGA_FLAG_SURFACE_IDS = ['lobby-panel-left', 'lobby-panel-right'];

// Cover-crop UVs, never stretch: repeat/offset that fills a
// panel of `panelAspect` with media of `mediaAspect`, cropping
// the overflow symmetrically. Positive repeat only — the flag
// and its Omega read outward correctly on every face, never
// mirrored (wrap-law mirroring does not apply to a flag).
export function omegaFlagCoverCrop(panelAspect, mediaAspect = OMEGA_FLAG_VIDEO_ASPECT) {
  if (!(panelAspect > 0) || !(mediaAspect > 0)) {
    return { repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0 };
  }
  if (mediaAspect < panelAspect) {
    const repeatY = mediaAspect / panelAspect;
    return { repeatX: 1, repeatY, offsetX: 0, offsetY: (1 - repeatY) / 2 };
  }
  if (mediaAspect > panelAspect) {
    const repeatX = panelAspect / mediaAspect;
    return { repeatX, repeatY: 1, offsetX: (1 - repeatX) / 2, offsetY: 0 };
  }
  return { repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0 };
}
