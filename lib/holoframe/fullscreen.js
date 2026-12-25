// lib/holoframe/fullscreen.js — a frame expanded full screen
// keeps full control of itself (Merlin Dec 25 2026: "expand
// full screen from within this, with full control and no
// capability restrictions"). The program inside the frame is
// same-origin Olympus, so its iframe carries every capability
// a top-level page has and NO sandbox attribute — a sandbox
// would be exactly the restriction Merlin ruled out.

// Every Permissions-Policy capability a program can ask for.
// Unknown names are ignored by browsers that lack them, so
// listing the full set costs nothing and restricts nothing.
export const IFRAME_ALLOW = [
  'fullscreen', 'autoplay', 'camera', 'microphone',
  'geolocation', 'accelerometer', 'gyroscope', 'magnetometer',
  'clipboard-read', 'clipboard-write', 'encrypted-media',
  'picture-in-picture', 'display-capture', 'web-share',
  'xr-spatial-tracking', 'gamepad', 'midi', 'payment',
  'usb', 'serial', 'hid', 'bluetooth', 'screen-wake-lock',
  'idle-detection', 'local-fonts', 'window-management',
  'publickey-credentials-get', 'identity-credentials-get',
  'otp-credentials', 'storage-access', 'speaker-selection',
  'sync-xhr', 'document-domain', 'browsing-topics',
].join('; ');

// The one piece of Holoframe chrome left standing over a
// full-screen frame: a very small minimize orb at the top
// centre edge. Olympus controls live in the left and right
// columns, the bottom orb rows and the top corners, so the
// top-centre edge is the spot nothing else covers. It sits
// translucent so the program reads through it, and firms up
// under a finger.
export const TINY_MINIMIZE_SIZE = 28;
export function tinyMinimizeStyle() {
  return {
    position: 'absolute',
    top: 'calc(6px + env(safe-area-inset-top))',
    left: '50%',
    transform: 'translateX(-50%)',
    width: TINY_MINIMIZE_SIZE,
    height: TINY_MINIMIZE_SIZE,
    borderRadius: '50%',
    border: '1px solid rgba(165,243,252,.75)',
    color: '#eaffff',
    fontSize: 13,
    lineHeight: 1,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
    opacity: 0.55,
    zIndex: 2147483647,
    touchAction: 'manipulation',
    WebkitTapHighlightColor: 'transparent',
  };
}

// Ask the browser for true full screen on the frame element.
// iPhone Safari has no element full screen, so the caller
// always also drives the CSS full-viewport overlay; this
// resolves true only when the native request landed, and
// never throws either way.
export function requestFrameFullscreen(el) {
  try {
    if (!el) return Promise.resolve(false);
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return Promise.resolve(false);
    const out = req.call(el);
    if (out && typeof out.then === 'function') {
      return out.then(() => true).catch(() => false);
    }
    return Promise.resolve(true);
  } catch (e) {
    return Promise.resolve(false);
  }
}

export function exitFrameFullscreen(doc) {
  try {
    const d = doc || (typeof document !== 'undefined' ? document : null);
    if (!d || !(d.fullscreenElement || d.webkitFullscreenElement)) return;
    const exit = d.exitFullscreen || d.webkitExitFullscreen;
    if (exit) {
      const out = exit.call(d);
      if (out && typeof out.catch === 'function') out.catch(() => {});
    }
  } catch (e) { /* already out */ }
}
