// lib/music/pwa-install.js — the /music "Get the app" decision.
// Pure functions (no DOM at import) so they are unit-testable; the page
// calls them with the live browser values.
//
// The rules (Merlin, Dec 5 ~03:10 CST — "Whatever works within the
// rules"): iOS has no in-app install prompt — the only install path on
// iPhone is Safari → Share → Add to Home Screen, and the Muse in-app
// browser cannot install a PWA directly. Android/Chrome use the native
// install prompt when the browser offers one. Everything else gets the
// plain steps for that browser. The option hides itself when the app is
// already running standalone.

// True when the page is already running as an installed PWA.
export function isStandalone(win) {
  try {
    if (!win) return false;
    if (win.matchMedia && win.matchMedia('(display-mode: standalone)').matches) return true;
    // iOS Safari's own flag.
    if (win.navigator && win.navigator.standalone === true) return true;
    return false;
  } catch {
    return false;
  }
}

// True on iPhone / iPad / iPod, including iPadOS pretending to be a Mac.
export function isIOS(ua, platform, maxTouchPoints) {
  try {
    const agent = String(ua || '');
    if (/iPad|iPhone|iPod/.test(agent)) return true;
    if (platform === 'MacIntel' && Number(maxTouchPoints || 0) > 1) return true;
    return false;
  } catch {
    return false;
  }
}

// True when the browser is Safari (not Chrome/Edge/Firefox on iOS, which
// carry their own token in the UA).
export function isSafari(ua) {
  try {
    const agent = String(ua || '');
    if (!/Safari/.test(agent)) return false;
    if (/Chrome|CriOS|FxiOS|Edg|OPR\//.test(agent)) return false;
    return true;
  } catch {
    return false;
  }
}

// The offer the page should show. Returns one of:
//   'none'    — already standalone: show nothing.
//   'native'  — the browser offered its install prompt (Android/Chrome):
//               tapping the button fires it.
//   'ios'     — iPhone/iPad: show the plain-words sheet (Open in Safari
//               + Share → Add to Home Screen).
//   'generic' — any other browser: show the plain steps for that browser.
export function getInstallOffer({ standalone, ios, deferredPrompt } = {}) {
  if (standalone) return 'none';
  if (deferredPrompt) return 'native';
  if (ios) return 'ios';
  return 'generic';
}

// The URL the "Open in Safari" button points at: this page, on this
// host, so the install lands on /music wherever the app is served.
export function musicAppUrl(origin) {
  const base = String(origin || '').replace(/\/$/, '');
  return `${base}/music`;
}
