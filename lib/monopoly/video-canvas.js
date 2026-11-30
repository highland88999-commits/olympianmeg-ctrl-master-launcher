// lib/monopoly/video-canvas.js — ONE hub video, painted into many canvases.
//
// The hub video (hub.mp4) plays behind the whole board, behind every table
// card and behind the big tile in the sheet — but it is downloaded and
// decoded exactly ONCE. A single hidden <video> element lives in the page;
// one interval (~12 fps) paints its current frame into every registered
// canvas with a cover-fit drawImage. No <video> tags in cards or tiles.
//
// The hidden video is 2px and transparent, never display:none (some browsers
// pause display:none videos). It is muted + loop + playsInline so autoplay
// is allowed without a user gesture.
//
// Pure JS (no JSX) so node tests can import it. The HubVideoCanvas React
// component lives in app/monopoly/page.jsx and calls register/unregister.

export const HUB_VIDEO_SRC = '/videos/portals/hub.mp4';
export const PAINT_FPS = 12;
const PAINT_MS = Math.round(1000 / PAINT_FPS);

// Module-level singleton state (one per page load). Injectable `doc` keeps
// the registry testable in node with a stub document.
let hubVideo = null; // the single <video> element
let hubVideoDoc = null; // the document that created it
let canvases = new Set(); // registered canvas elements
let paintTimer = null;
let paintCount = 0; // frames painted (probe/diagnostics)

function getDoc(doc) {
  return doc || (typeof document !== 'undefined' ? document : null);
}

// Cover-fit draw: paint the video frame so it covers the canvas, cropping
// the overflow. Returns false when there is nothing to paint yet.
export function drawCover(ctx, video, cw, ch) {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh || !cw || !ch) return false;
  const scale = Math.max(cw / vw, ch / vh);
  const dw = vw * scale;
  const dh = vh * scale;
  ctx.drawImage(video, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
  return true;
}

// Return the one hub <video> element, creating it on first call.
export function ensureHubVideo(doc) {
  const d = getDoc(doc);
  if (!d) return null;
  if (hubVideo && hubVideoDoc === d) return hubVideo;
  const v = d.createElement('video');
  v.src = HUB_VIDEO_SRC;
  v.muted = true;
  v.loop = true;
  v.playsInline = true;
  v.preload = 'auto';
  v.setAttribute('aria-hidden', 'true');
  v.style.cssText = 'position:fixed;width:2px;height:2px;left:-10px;top:-10px;opacity:0;pointer-events:none;';
  d.body.appendChild(v);
  if (v.play) v.play().catch(() => {});
  hubVideo = v;
  hubVideoDoc = d;
  if (typeof window !== 'undefined') {
    window.__monopolyVideo = { stats: hubVideoStats };
  }
  return v;
}

function paintAll() {
  const v = hubVideo;
  if (!v || v.readyState < 2) return;
  paintCount += 1;
  const dpr = Math.min(1.5, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  for (const cv of [...canvases]) {
    if (!cv.isConnected) {
      canvases.delete(cv);
      continue;
    }
    const rect = cv.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    const ctx = cv.getContext('2d');
    if (ctx) drawCover(ctx, v, w, h);
  }
  if (canvases.size === 0) stopPainter();
}

function stopPainter() {
  if (paintTimer) {
    clearInterval(paintTimer);
    paintTimer = null;
  }
}

// Register a canvas to receive hub-video frames. Starts the one painter
// interval on first registration; paints immediately if a frame is ready.
export function registerHubCanvas(canvas, doc) {
  if (!canvas) return false;
  ensureHubVideo(doc);
  canvases.add(canvas);
  if (!paintTimer) paintTimer = setInterval(paintAll, PAINT_MS);
  paintAll();
  return true;
}

export function unregisterHubCanvas(canvas) {
  canvases.delete(canvas);
  if (canvases.size === 0) stopPainter();
  return true;
}

// Diagnostics for the probe (also exposed as window.__monopolyVideo.stats).
export function hubVideoStats() {
  return {
    videoElements: hubVideo ? 1 : 0,
    canvases: canvases.size,
    framesPainted: paintCount,
    src: hubVideo ? hubVideo.currentSrc || hubVideo.src : null,
  };
}

// Test-only reset: stops the painter, removes the video, clears state.
export function __resetHubVideoForTests() {
  stopPainter();
  if (hubVideo && hubVideo.remove) hubVideo.remove();
  hubVideo = null;
  hubVideoDoc = null;
  canvases = new Set();
  paintCount = 0;
}
