// lib/billboards/creative-fit.js — Billboard graphic size
// (Merlin, 2026-12-19: "adjust the graphic size to match the
// billboard size as they are today"). The tower billboard face
// today is ONE TALL SCREEN per side (Dec 8 2026 conversion):
// 12.64 wide × 27.33 tall panel-local units, canvas 1264×2733
// (components/GodTower.jsx FACE_PX_W/H). So the graphic spec is
// that exact tall shape: 1264×2733 px recommended, 632×1367
// minimum. The old landscape 16:9 spec (1280×720) matched the
// retired 12.64×7.0 face and would crop to ruin on today's tall
// face — landscape and square graphics are now rejected. The
// creative fills the WHOLE face edge to edge, cover-crop, never
// stretched.
//
// Pure + headless-testable, except probeCreativeDimensions (browser
// only: reads an image/video file's real dimensions before upload).
// The upload UIs (public /request-billboard and owner /ad-spaces)
// reject files that fail this check BEFORE any upload starts, and
// show SIZE_NOTICE so uploaders know the size up front. Server-side
// dimension probing is not in this module: the request flow is
// review-gated (Merlin reviews every request before anything goes
// live) and the manager is owner-only, so a file that slips past the
// client check is still caught before it reaches a panel.

// Face shape today: 1264 wide : 2733 tall (tall tower screen).
export const FRAME_ASPECT_NUM = 1264;
export const FRAME_ASPECT_DEN = 2733;
export const FRAME_ASPECT = FRAME_ASPECT_NUM / FRAME_ASPECT_DEN;

// Graphic pixel sizes: 632×1367 minimum, 1264×2733 recommended
// (exact face canvas).
export const FRAME_MIN_W = 632;
export const FRAME_MIN_H = 1367;
export const FRAME_REC_W = 1264;
export const FRAME_REC_H = 2733;

// Aspect tolerance: within 5% of the tall face shape passes
// (landscape/square are far outside).
export const FRAME_ASPECT_TOLERANCE = 0.05;

/** True when w/h sits within tolerance of the billboard face shape. */
export function fitsFrameAspect(w, h) {
  if (!(w > 0) || !(h > 0)) return false;
  const aspect = w / h;
  return Math.abs(aspect - FRAME_ASPECT) / FRAME_ASPECT <= FRAME_ASPECT_TOLERANCE;
}

/** True when the file meets the frame's minimum pixel size. */
export function fitsFramePixels(w, h) {
  return w >= FRAME_MIN_W && h >= FRAME_MIN_H;
}

/**
 * Full frame-fit verdict for a creative of w×h pixels:
 * { ok, aspectOk, pixelsOk, width, height }.
 */
export function checkCreativeFit(w, h) {
  const aspectOk = fitsFrameAspect(w, h);
  const pixelsOk = fitsFramePixels(w, h);
  return { ok: aspectOk && pixelsOk, aspectOk, pixelsOk, width: w, height: h };
}

/** The size requirement, shown to uploaders before they pick a file. */
export const SIZE_NOTICE =
  'Make your graphic 1264×2733 px — tall, like the billboard itself. That is the exact face size. ' +
  'Minimum 632×1367 px, same tall shape. ' +
  'Wide or square graphics do not fit the billboard and will be rejected.';

/** Rejection message for a file that fails checkCreativeFit. */
export function fitRejectMessage(w, h, check) {
  const c = check || checkCreativeFit(w, h);
  if (!c.aspectOk) {
    return (
      `That graphic does not fit the billboard. The billboard is tall: ` +
      `1264×2733 shape (minimum 632×1367 px). Your file is ${w}×${h}.`
    );
  }
  return (
    `That graphic is too small for the billboard. Minimum 632×1367 px ` +
    `(1264×2733 px is exact). Your file is ${w}×${h}.`
  );
}

/**
 * Browser-only: read a File's real pixel dimensions. Images via an
 * <img> load, videos via loadedmetadata. Rejects when the file cannot
 * be read at all (an unreadable file could never display on a panel).
 * Callers treat a rejection as a failed upload with the error text.
 */
export function probeCreativeDimensions(file) {
  return new Promise((resolve, reject) => {
    if (!file || typeof file.type !== 'string') {
      reject(new Error('Could not read that file.'));
      return;
    }
    const url = URL.createObjectURL(file);
    const done = (fn) => (...args) => {
      URL.revokeObjectURL(url);
      fn(...args);
    };
    const fail = done(() =>
      reject(new Error('Could not read that file’s dimensions, so it can’t be checked against the frame. Please re-export it and try again.'))
    );
    const timer = setTimeout(fail, 15000);
    if (file.type.startsWith('video/')) {
      const vid = document.createElement('video');
      vid.preload = 'metadata';
      vid.onloadedmetadata = done(() => {
        clearTimeout(timer);
        resolve({ width: vid.videoWidth, height: vid.videoHeight });
      });
      vid.onerror = () => {
        clearTimeout(timer);
        fail();
      };
      vid.src = url;
    } else {
      const img = new Image();
      img.onload = done(() => {
        clearTimeout(timer);
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      });
      img.onerror = () => {
        clearTimeout(timer);
        fail();
      };
      img.src = url;
    }
  });
}
