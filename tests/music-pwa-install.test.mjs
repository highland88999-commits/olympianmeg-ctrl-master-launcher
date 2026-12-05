// tests/music-pwa-install.test.mjs — the /music "Get the app" decision
// (Merlin, Dec 5 ~03:10 CST: "Whatever works within the rules").
//
// iOS has no in-app install prompt — the only install path on iPhone is
// Safari → Share → Add to Home Screen. Android/Chrome use the native
// prompt when offered. The option hides when already standalone.
//
// Run: node --test tests/music-pwa-install.test.mjs (from the repo root).
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register(new URL('./test-loader.mjs', import.meta.url));
const {
  isStandalone,
  isIOS,
  isSafari,
  getInstallOffer,
  musicAppUrl,
} = await import('../lib/music/pwa-install.js');

function fakeWindow({ standaloneMedia = false, navigatorStandalone = undefined } = {}) {
  return {
    matchMedia: (q) => ({ matches: q === '(display-mode: standalone)' ? standaloneMedia : false }),
    navigator: navigatorStandalone === undefined ? {} : { standalone: navigatorStandalone },
  };
}

test('standalone hides the option (display-mode)', () => {
  assert.equal(isStandalone(fakeWindow({ standaloneMedia: true })), true);
  assert.equal(getInstallOffer({ standalone: true, ios: true }), 'none');
  assert.equal(getInstallOffer({ standalone: true, deferredPrompt: {} }), 'none');
});

test('standalone hides the option (iOS navigator.standalone)', () => {
  assert.equal(isStandalone(fakeWindow({ navigatorStandalone: true })), true);
});

test('a plain browser tab is not standalone', () => {
  assert.equal(isStandalone(fakeWindow()), false);
  assert.equal(isStandalone(null), false);
  assert.equal(isStandalone(undefined), false);
});

test('iPhone and iPad are iOS; iPadOS-as-Mac counts too', () => {
  assert.equal(isIOS('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15', 'iPhone', 5), true);
  assert.equal(isIOS('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15', 'iPad', 5), true);
  assert.equal(isIOS('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15', 'MacIntel', 5), true);
  assert.equal(isIOS('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15', 'MacIntel', 0), false);
  assert.equal(isIOS('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120', 'Linux armv8l', 5), false);
});

test('Safari means Safari, not Chrome/Firefox on iOS', () => {
  assert.equal(isSafari('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'), true);
  assert.equal(isSafari('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.0.0 Mobile/15E148 Safari/604.1'), false);
  assert.equal(isSafari('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'), false);
});

test('the offer follows the rules: native prompt first, then iOS guide, then generic', () => {
  assert.equal(getInstallOffer({ standalone: false, ios: false, deferredPrompt: {} }), 'native');
  assert.equal(getInstallOffer({ standalone: false, ios: true, deferredPrompt: null }), 'ios');
  assert.equal(getInstallOffer({ standalone: false, ios: false, deferredPrompt: null }), 'generic');
  assert.equal(getInstallOffer({}), 'generic');
  assert.equal(getInstallOffer(), 'generic');
});

test('the Open-in-Safari link points at /music on the current host', () => {
  assert.equal(musicAppUrl('https://olympusverse.com'), 'https://olympusverse.com/music');
  assert.equal(musicAppUrl('https://olympusverse.com/'), 'https://olympusverse.com/music');
  assert.equal(musicAppUrl('http://127.0.0.1:3230'), 'http://127.0.0.1:3230/music');
});
