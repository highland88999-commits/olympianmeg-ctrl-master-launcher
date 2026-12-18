// lib/light-particle/record.js — pure recording logic for the Light
// Particle Engine. No DOM: the page probes the browser and passes the
// answers in, so every claim the UI makes is tested here.
//
// Honest formats: a browser can only record what its MediaRecorder
// supports. iPhone Safari records MP4 (H.264) on recent iOS and
// nothing at all on older iOS; Chrome/Firefox record WebM. We never
// offer a format the device just told us it cannot make, and we say
// plainly where each format plays.

export const MAX_RECORD_SECONDS = 10;

/** Candidate formats, best first. `note` is shown to the user as-is. */
export const FORMAT_CANDIDATES = Object.freeze([
  {
    id: 'mp4',
    label: 'MP4',
    mimeTypes: ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4'],
    extension: 'mp4',
    note: 'Plays everywhere. On iPhone this is the one that saves to Photos.',
  },
  {
    id: 'webm-vp9',
    label: 'WebM (VP9)',
    mimeTypes: ['video/webm;codecs=vp9'],
    extension: 'webm',
    note: 'Smaller file, plays in browsers. iPhone Photos may refuse it.',
  },
  {
    id: 'webm-vp8',
    label: 'WebM (VP8)',
    mimeTypes: ['video/webm;codecs=vp8'],
    extension: 'webm',
    note: 'Plays in browsers. iPhone Photos may refuse it.',
  },
  {
    id: 'webm',
    label: 'WebM',
    mimeTypes: ['video/webm'],
    extension: 'webm',
    note: 'Plays in browsers. iPhone Photos may refuse it.',
  },
]);

/**
 * Which formats can this device actually record?
 * @param {(mime: string) => boolean} isTypeSupported MediaRecorder.isTypeSupported
 * @returns {Array} supported candidates, each with the exact mimeType to use
 */
export function supportedFormats(isTypeSupported) {
  if (typeof isTypeSupported !== 'function') return [];
  const out = [];
  for (const cand of FORMAT_CANDIDATES) {
    const mime = cand.mimeTypes.find((m) => {
      try { return !!isTypeSupported(m); } catch { return false; }
    });
    if (mime) out.push({ ...cand, mimeType: mime });
  }
  return out;
}

/** Resolution choices. `box` is the largest side budget in pixels. */
export const RESOLUTIONS = Object.freeze([
  { id: 'phone', label: 'Phone size', box: null, note: 'Exactly what is on your screen.' },
  { id: '1080', label: '1080p', box: 1920, note: 'Sharpest. Bigger file.' },
  { id: '720', label: '720p', box: 1280, note: 'Good balance for sharing.' },
  { id: '480', label: '480p', box: 854, note: 'Smallest file.' },
]);

/**
 * Fit the live canvas into a resolution box without stretching it.
 * Portrait stays portrait: a 390x844 phone at 720p records 591x1280.
 * Dimensions are rounded to even numbers (H.264 requires it).
 * @returns {{width:number, height:number}}
 */
export function fitResolution(canvasWidth, canvasHeight, resolutionId) {
  const w = Math.max(2, Math.floor(canvasWidth) || 2);
  const h = Math.max(2, Math.floor(canvasHeight) || 2);
  const res = RESOLUTIONS.find((r) => r.id === resolutionId) || RESOLUTIONS[0];
  if (!res.box) return { width: even(w), height: even(h) };
  const scale = Math.min(res.box / Math.max(w, h), 4);
  return { width: even(w * scale), height: even(h * scale) };
}

function even(n) {
  const v = Math.max(2, Math.round(n));
  return v % 2 === 0 ? v : v + 1;
}

/** Clamp a requested recording length to the 10-second house limit. */
export function clampSeconds(seconds) {
  const s = Number(seconds);
  if (!Number.isFinite(s) || s <= 0) return MAX_RECORD_SECONDS;
  return Math.min(s, MAX_RECORD_SECONDS);
}

/** Whole seconds left, for the on-screen countdown. Never negative. */
export function secondsLeft(startedAtMs, nowMs, limitSeconds = MAX_RECORD_SECONDS) {
  const elapsed = (nowMs - startedAtMs) / 1000;
  return Math.max(0, Math.ceil(clampSeconds(limitSeconds) - elapsed));
}

/** True once the recording has hit the limit and must stop itself. */
export function shouldStop(startedAtMs, nowMs, limitSeconds = MAX_RECORD_SECONDS) {
  return nowMs - startedAtMs >= clampSeconds(limitSeconds) * 1000;
}

/** File name for the saved clip, e.g. olympus-particles-20261217-2332.mp4 */
export function clipFileName(extension, date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  const stamp = `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}${p(date.getSeconds())}`;
  const ext = String(extension || 'mp4').replace(/[^a-z0-9]/gi, '') || 'mp4';
  return `olympus-particles-${stamp}.${ext}`;
}

/** Rough file-size estimate in MB, labelled as an estimate in the UI. */
export function estimateMegabytes(width, height, seconds) {
  const pixels = Math.max(1, width) * Math.max(1, height);
  const bitsPerSecond = Math.min(12_000_000, Math.max(800_000, pixels * 4));
  return Math.round(((bitsPerSecond * clampSeconds(seconds)) / 8 / 1_000_000) * 10) / 10;
}
