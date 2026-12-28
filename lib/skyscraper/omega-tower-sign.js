// lib/skyscraper/omega-tower-sign.js
//
// Merlin Dec 28 2026: wrap the OMEGA TOWER words — the entrance
// lettering on the Skyscraper landing (Exterior, above the tower
// door, read from spawn) gets a graphic wrap. Builder pick, gold/
// omega theme, from the existing catalog (no new art):
//   letters  = omega-letter ("Omega — title letter wrap", the
//              purple/gold filigree already on the Omega Comms
//              orb), laid over a bright solid-gold base so the
//              words stay bright and readable at distance — the
//              filigree textures the gold, it never darkens the
//              letterforms into the backing.
//   backing  = omega-background (dark purple/gold omega wrap),
//              deepened, full-bleed and FRAMELESS — no rim, no
//              frame box; the backing exists only so the gold
//              words read against the tower/video behind them.
// Both catalog wraps are mirrored in every edge (wrap law); the
// backing tiles square (never stretched) and the letter pattern
// repeats the mirrored-edge artwork, so no seam ever cuts a word.
// Glow: gold shadow in the face canvas plus the component's
// additive halo — distance-readable like the portal/god titles
// (fog-free faces in the component). Words are painted once per
// face; the back face is turned, never mirrored text (sign law).
// Light animates on wraps: backing + letter pattern flow UP
// (non-water law, lib/wraps/flow.js) at the beam rate; the words
// themselves stay put. Same canvas pattern as the PHOTO sign
// (lib/skyscraper/photo-wrap.js), which is the house precedent
// for wrapped words.
export const OMEGA_TOWER_WORD = 'OMEGA TOWER';
export const OMEGA_TOWER_LETTER_WRAP_ID = 'omega-letter';
export const OMEGA_TOWER_LETTER_WRAP_FILE = '/textures/hub-olympus-omega/omega-letter.jpg';
export const OMEGA_TOWER_BACKING_WRAP_ID = 'omega-background';
export const OMEGA_TOWER_BACKING_WRAP_FILE = '/textures/hub-olympus-omega/omega-background.jpg';
export const OMEGA_TOWER_GLOW = '#7fd4ff';
// Merlin Dec 28 2026 16:41: the blue OMEGA \u03a9 TOWER wall
// graphic (jellyfish omega tank) fitted to the placeholder
// sign plate above the entrance - cropped centre-band to the
// plate ratio 2048x512, never stretched, whole words + tank
// inside the plate. Gold canvas below stays the fallback.
export const OMEGA_TOWER_GRAPHIC_FILE =
  '/textures/skyscraper/omega-tower-sign-graphic.jpg';
export const OMEGA_TOWER_GRAPHIC_SIZE = { width: 2048, height: 512 };
// Merlin Dec 28 2026 16:51 approved the aurora title video:
// OMEGA TOWER / DEFINE PEAK, faint northern-lights omega
// silhouette fading behind, light sweeping across the words,
// seamless loop. It replaces the static graphic on the same
// placeholder plate, edge to edge like the lightning door
// videos fill their frames - no letterbox, no gap, no
// stretch. The video is taller than the 4:1 plate, so it
// cover-crops the centre band (title + slogan sit dead
// centre, fully inside the crop; only empty sky above and
// below is trimmed). Static graphic stays the fallback if
// the video cannot play. Shipped 1600x686 muted, one load.
export const OMEGA_TOWER_VIDEO_FILE =
  '/videos/skyscraper/omega-tower-title-aurora-loop.mp4';
export const OMEGA_TOWER_VIDEO_SIZE = { width: 1600, height: 686 };

/** Cover-fit UV repeat/offset: video fills the plate edge to
 *  edge, centred, never stretched. Pure - unit-tested. */
export function omegaTowerVideoCoverUV(
    plate = OMEGA_TOWER_SIGN_PLATE,
    video = OMEGA_TOWER_VIDEO_SIZE) {
  const plateRatio = plate.width / plate.height;
  const videoRatio = video.width / video.height;
  if (plateRatio > videoRatio) {
    const repeatY = videoRatio / plateRatio;
    return { repeatX: 1, repeatY, offsetX: 0, offsetY: (1 - repeatY) / 2 };
  }
  const repeatX = plateRatio / videoRatio;
  return { repeatX, repeatY: 1, offsetX: (1 - repeatX) / 2, offsetY: 0 };
}
export const OMEGA_TOWER_FLOW_DIRECTION = 'up';
export const OMEGA_TOWER_FLOW_SPEED = 0.12; // Fortress beam rate

// Same footprint the plain SignText held (fontSize 5, 11 chars:
// plate 11 * 5 * 0.62 wide, 5 * 1.7 high) so nothing moves.
export const OMEGA_TOWER_SIGN_PLATE = { width: 34.1, height: 8.5 };
// Face canvas at the plate ratio (34.1:8.5 ~ 4:1).
export const OMEGA_TOWER_SIGN_CANVAS = { width: 2048, height: 512 };

/** Paint one OMEGA TOWER sign face: frameless omega-background
 *  backing (deepened), OMEGA TOWER in bright gold wearing the
 *  omega-letter wrap, gold glow. Pure canvas work — unit-tested
 *  with a stub context. flowPhase 0..1 moves backing + letter
 *  pattern up, mirrored at the seam; the word stays readable. */
export function drawOmegaTowerSign(ctx, bgImg, letterImg,
    width = OMEGA_TOWER_SIGN_CANVAS.width,
    height = OMEGA_TOWER_SIGN_CANVAS.height,
    flowPhase = 0) {
  if (!ctx || !bgImg) return false;
  const word = letterImg || bgImg;
  const phase = ((flowPhase % 1) + 1) % 1;
  const flowY = phase * height;
  ctx.save();
  // Frameless backing: square tiles of the omega wrap (never
  // stretched), flowing up; a vertically mirrored row follows
  // below the seam so the flow never shows a cut edge.
  const tile = height;
  const cols = Math.ceil(width / tile);
  for (let row = 0; row < 2; row++) {
    if (row === 1 && flowY === 0) break;
    for (let col = 0; col < cols; col++) {
      if (row === 0) {
        ctx.drawImage(bgImg, col * tile, -flowY, tile, tile);
      } else if (typeof ctx.scale === 'function') {
        ctx.save();
        ctx.scale(1, -1);
        ctx.drawImage(bgImg, col * tile, -(2 * height - flowY), tile, tile);
        ctx.restore();
      }
    }
  }
  // Deepen so the gold words read from spawn distance.
  ctx.fillStyle = 'rgba(8, 2, 24, 0.55)';
  ctx.fillRect(0, 0, width, height);
  // No frame/rim stroke: frameless backing (Merlin Dec 28).
  const pattern = typeof ctx.createPattern === 'function'
    ? ctx.createPattern(word, 'repeat')
    : null;
  if (pattern && typeof pattern.setTransform === 'function'
      && typeof DOMMatrix !== 'undefined') {
    // Pattern flows up with the backing; scaled so the filigree
    // reads inside the letterforms, not as noise.
    pattern.setTransform(new DOMMatrix().translate(0, -flowY).scale(0.5));
  }
  let fontPx = Math.floor(height * 0.62);
  ctx.font = `900 ${fontPx}px "Arial Black", Arial, sans-serif`;
  if (typeof ctx.measureText === 'function') {
    while (fontPx > 40 && ctx.measureText(OMEGA_TOWER_WORD).width > width * 0.94) {
      fontPx -= 8;
      ctx.font = `900 ${fontPx}px "Arial Black", Arial, sans-serif`;
    }
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Gold glow (portal-title readable) under a dark outline, then
  // the bright gold base, then the omega-letter wrap over it at
  // partial alpha so the words stay bright, then a fine bright
  // edge so the letterforms hold at distance.
  ctx.shadowColor = 'rgba(255, 190, 60, 0.95)';
  ctx.shadowBlur = 36;
  ctx.lineWidth = 22;
  ctx.strokeStyle = '#1c0e00';
  ctx.strokeText(OMEGA_TOWER_WORD, width / 2, height / 2 + 6);
  ctx.fillStyle = OMEGA_TOWER_GLOW;
  ctx.fillText(OMEGA_TOWER_WORD, width / 2, height / 2 + 6);
  ctx.shadowBlur = 0;
  if (pattern) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = pattern;
    ctx.fillText(OMEGA_TOWER_WORD, width / 2, height / 2 + 6);
    ctx.globalAlpha = 1;
  }
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#fff3c4';
  ctx.strokeText(OMEGA_TOWER_WORD, width / 2, height / 2 + 6);
  ctx.restore();
  return true;
}
