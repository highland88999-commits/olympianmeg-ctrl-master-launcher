// lib/skyscraper/photo-wrap.js
//
// Merlin Dec 27 2026 19:56-19:58 CST, sending three graphic
// wraps and a marked-up screenshot of the plaza Christmas-tree
// PHOTO sign (1 = pole, 2 = globe, 3 = sign): pole wears
// graphic wrap 1 (nebula), globe wears graphic wrap 2 (blue),
// sign background wears graphic wrap 3, and "the word photo
// should use our yellow sun wrap" (star-g-yellow-sun).
// Honest note: wrap 3 arrived byte-identical to wrap 2 (same
// blue graphic, same md5), so globe and sign background share
// the one blue file — exactly what he sent, no invented art.
// This replaces the Dec 23 one-graphic photo-function-wrap on
// this sign; that catalog entry/file stay for other surfaces.
// Mirrored in every edge (wrap law); orb light pulses.
// Merlin Dec 27 2026 19:58 CST: "make the graphics move
// downward like the light beam in the fortress" — every wrap
// on this sign (pole nebula, globe blue, sign blue, yellow-sun
// letters) flows DOWN at the Fortress beam rate, overriding
// the usual non-water-flows-up law for this sign only.
export const PHOTO_WRAP_FLOW_DIRECTION = 'down';
export const PHOTO_WRAP_FLOW_SPEED = 0.12; // Fortress beam rate

export const PHOTO_POLE_WRAP_ID = 'photo-pole-nebula-wrap';
export const PHOTO_POLE_WRAP_FILE = '/textures/skyscraper/photo-pole-nebula-wrap.jpg';
export const PHOTO_GLOBE_WRAP_ID = 'photo-globe-blue-wrap';
export const PHOTO_GLOBE_WRAP_FILE = '/textures/skyscraper/photo-globe-blue-wrap.jpg';
// Wrap 3 (sign background) is byte-identical to wrap 2.
export const PHOTO_SIGN_BG_WRAP_ID = PHOTO_GLOBE_WRAP_ID;
export const PHOTO_SIGN_BG_WRAP_FILE = PHOTO_GLOBE_WRAP_FILE;
export const PHOTO_WORD_WRAP_ID = 'star-g-yellow-sun';
export const PHOTO_WORD_WRAP_FILE = '/textures/stars/g-yellow-sun.jpg';

// Kept for any older importers; the sign no longer wears it.
export const PHOTO_WRAP_ID = 'photo-function-wrap';
export const PHOTO_WRAP_FILE = '/textures/skyscraper/photo-function-wrap.jpg';

export const PHOTO_WRAP_SURFACES = [
  'photo-post:wrap-1-nebula',
  'photo-orb:wrap-2-blue',
  'photo-sign-plate:wrap-3-blue',
  'photo-sign-words:yellow-sun',
];

export const PHOTO_WORD = 'PHOTO';

// Sign face canvas; ratio matches the 2.55 x 1.4 m sign plate.
export const PHOTO_SIGN_CANVAS = { width: 1024, height: 562 };

/** Paint one PHOTO sign face: background = wrap 3 (blue),
 *  letters filled with the yellow sun wrap. Pure canvas work —
 *  unit-tested with a stub context. Called with only (ctx, img)
 *  the same image serves both, as before. */
export function drawPhotoWordSign(ctx, bgImg, wordImg, width = PHOTO_SIGN_CANVAS.width, height = PHOTO_SIGN_CANVAS.height, flowPhase = 0) {
  if (!ctx || !bgImg) return false;
  if (typeof wordImg === 'number') { height = width; width = wordImg; wordImg = null; }
  const word = wordImg || bgImg;
  // Downward flow phase 0..1: background graphic and the sun
  // pattern inside the letters both travel down; the word
  // itself stays put and readable. Mirrored at the seam.
  const phase = ((flowPhase % 1) + 1) % 1;
  const flowY = phase * height;
  ctx.save();
  // Sign background: graphic wrap 3 flowing downward, lightly
  // deepened so the yellow-sun letters read against the blue.
  if (flowY > 0 && typeof ctx.scale === 'function') {
    ctx.save();
    ctx.scale(1, -1);
    ctx.drawImage(bgImg, 0, -flowY, width, height);
    ctx.restore();
  }
  ctx.drawImage(bgImg, 0, flowY, width, height);
  ctx.fillStyle = 'rgba(0, 24, 72, 0.30)';
  ctx.fillRect(0, 0, width, height);
  // Gold rim.
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, width - 10, height - 10);
  // The word PHOTO, filled with our yellow sun wrap.
  const pattern = typeof ctx.createPattern === 'function'
    ? ctx.createPattern(word, 'repeat')
    : null;
  if (pattern && typeof pattern.setTransform === 'function'
      && typeof DOMMatrix !== 'undefined') {
    pattern.setTransform(new DOMMatrix().translate(0, flowY).scale(0.42));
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
  ctx.shadowColor = 'rgba(255, 214, 64, 0.95)';
  ctx.shadowBlur = 28;
  ctx.lineWidth = 16;
  ctx.strokeStyle = '#2a1a00';
  ctx.strokeText(PHOTO_WORD, width / 2, height / 2 + 8);
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(PHOTO_WORD, width / 2, height / 2 + 8);
  ctx.fillStyle = pattern || '#ffd76a';
  ctx.fillText(PHOTO_WORD, width / 2, height / 2 + 8);
  ctx.shadowBlur = 0;
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#ffd76a';
  ctx.strokeText(PHOTO_WORD, width / 2, height / 2 + 8);
  ctx.restore();
  return true;
}
