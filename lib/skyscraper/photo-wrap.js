// lib/skyscraper/photo-wrap.js
//
// Merlin Dec 23 2026 23:39 CST, over footage of the plaza
// Christmas-tree PHOTO orb (bare flat-green sphere, bare dark
// post, PHOTO in flat green on a bare black plate): "Create a
// wrap for this photo function and wrap the words in the same
// graphic".
//
// ONE graphic for the whole function: camera-lens apertures,
// film strip, pine sprigs and gold ornaments in emerald/gold,
// created for this surface and registered in the texture catalog
// as photo-function-wrap. The orb, its post and the sign plate
// wear it as a mirrored-repeat texture (wrap law: mirrored in
// every edge); the PHOTO letters are FILLED with the same graphic
// (drawPhotoWordSign paints the plate from it, darkened so the
// words read, then fills the glyphs with it at full strength
// under a gold rim and green flash glow). The orb's emissive
// light pulses so the wrap feels alive.

export const PHOTO_WRAP_ID = 'photo-function-wrap';
export const PHOTO_WRAP_FILE = '/textures/skyscraper/photo-function-wrap.jpg';

// Every surface of the photo function wears the same graphic.
export const PHOTO_WRAP_SURFACES = [
  'photo-orb',
  'photo-post',
  'photo-sign-plate',
  'photo-sign-words',
];

export const PHOTO_WORD = 'PHOTO';

// Sign face canvas; ratio matches the 2.55 x 1.4 m sign plate.
export const PHOTO_SIGN_CANVAS = { width: 1024, height: 562 };

/** Paint one PHOTO sign face from the wrap image: plate = the
 *  graphic darkened, words = the same graphic at full strength
 *  inside the letters. Pure canvas work — unit-tested with a
 *  stub context. */
export function drawPhotoWordSign(ctx, img, width = PHOTO_SIGN_CANVAS.width, height = PHOTO_SIGN_CANVAS.height) {
  if (!ctx || !img) return false;
  ctx.save();
  // Sign plate: the same graphic, darkened so the words read.
  ctx.drawImage(img, 0, 0, width, height);
  ctx.fillStyle = 'rgba(2, 12, 8, 0.78)';
  ctx.fillRect(0, 0, width, height);
  // Gold rim, echoing the lens rings in the graphic.
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, width - 10, height - 10);
  // The words themselves, filled with the same graphic.
  const pattern = typeof ctx.createPattern === 'function'
    ? ctx.createPattern(img, 'repeat')
    : null;
  if (pattern && typeof pattern.setTransform === 'function'
      && typeof DOMMatrix !== 'undefined') {
    pattern.setTransform(new DOMMatrix().scale(0.42));
  }
  let fontPx = Math.floor(height * 0.52);
  ctx.font = `900 ${fontPx}px "Arial Black", Arial, sans-serif`;
  if (typeof ctx.measureText === 'function') {
    while (fontPx > 40 && ctx.measureText(PHOTO_WORD).width > width * 0.92) {
      fontPx -= 8;
      ctx.font = `900 ${fontPx}px "Arial Black", Arial, sans-serif`;
    }
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(45, 255, 143, 0.9)';
  ctx.shadowBlur = 28;
  ctx.lineWidth = 16;
  ctx.strokeStyle = '#03130b';
  ctx.strokeText(PHOTO_WORD, width / 2, height / 2 + 8);
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(PHOTO_WORD, width / 2, height / 2 + 8);
  ctx.fillStyle = pattern || '#2dff8f';
  ctx.fillText(PHOTO_WORD, width / 2, height / 2 + 8);
  // Thin gold edge so the wrapped letters read against the plate.
  ctx.shadowBlur = 0;
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#ffd76a';
  ctx.strokeText(PHOTO_WORD, width / 2, height / 2 + 8);
  ctx.restore();
  return true;
}
