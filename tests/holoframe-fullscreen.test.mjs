// Holoframe fullscreen expand (Merlin Dec 25 2026): a frame
// expands full screen with full control and no capability
// restrictions, and a very small minimize button at the
// top-centre edge — where no control column stands — brings
// it back.
import fs from 'node:fs';
import path from 'node:path';
import {
  IFRAME_ALLOW, TINY_MINIMIZE_SIZE, tinyMinimizeStyle,
  requestFrameFullscreen, exitFrameFullscreen,
} from '../lib/holoframe/fullscreen.js';

let passed = 0, failed = 0;
const t = (n, c) => { if (c) passed++; else { failed++; console.error('FAIL: ' + n); } };
const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

// No capability restrictions: the allow list carries the lot.
for (const cap of ['fullscreen', 'autoplay', 'camera', 'microphone',
  'geolocation', 'accelerometer', 'gyroscope', 'clipboard-read',
  'clipboard-write', 'encrypted-media', 'picture-in-picture',
  'display-capture', 'web-share', 'xr-spatial-tracking', 'gamepad',
  'screen-wake-lock', 'storage-access']) {
  t('allow carries ' + cap, IFRAME_ALLOW.split('; ').includes(cap));
}

// The minimize button is very small and stands top-centre.
const tiny = tinyMinimizeStyle();
t('tiny minimize is very small', TINY_MINIMIZE_SIZE <= 30
  && tiny.width === TINY_MINIMIZE_SIZE && tiny.height === TINY_MINIMIZE_SIZE);
t('tiny minimize is a plain circle orb', tiny.borderRadius === '50%');
t('tiny minimize top-centre edge', tiny.left === '50%'
  && tiny.transform === 'translateX(-50%)' && /safe-area-inset-top/.test(tiny.top));
t('tiny minimize translucent over program', tiny.opacity < 0.7);
t('tiny minimize above everything', tiny.zIndex >= 9999);

// Native full screen is best-effort and never throws: no
// element, no API (iPhone), a rejecting request, a webkit one.
t('no element resolves false', await requestFrameFullscreen(null) === false);
t('no API resolves false', await requestFrameFullscreen({}) === false);
t('rejecting request resolves false',
  await requestFrameFullscreen({ requestFullscreen: () => Promise.reject(new Error('denied')) }) === false);
t('webkit request resolves true',
  await requestFrameFullscreen({ webkitRequestFullscreen: () => undefined }) === true);
let exited = false;
exitFrameFullscreen({ fullscreenElement: {}, exitFullscreen: () => { exited = true; } });
t('exit calls through', exited);
exitFrameFullscreen(null);
t('exit with no document is quiet', true);

const page = read('app/holoframe/page.jsx');
t('page imports fullscreen law', /from '@\/lib\/holoframe\/fullscreen\.js'/.test(page));
t('both frame iframes full capability',
  (page.match(/allow=\{IFRAME_ALLOW\} allowFullScreen/g) || []).length === 2);
t('no sandbox restricting frames', !/sandbox/.test(page));
t('Full orb expands frame', /label="Full" glyph="⛶" onClick=\{\(\) => enterFullscreen\(m\)\}/.test(page));
t('fullscreen overlay covers viewport',
  /\.hf-monitor\.fs\{position:fixed;inset:0;z-index:9999/.test(page)
  && /height:100dvh/.test(page));
t('frame header hidden full screen',
  /\.hf-monitor\.fs \.hf-mhead\{display:none\}/.test(page)
  && /\.hf-monitor:fullscreen \.hf-mhead\{display:none\}/.test(page));
t('tiny minimize rendered only full screen',
  /\{fsId === m\.id && \(/.test(page)
  && /className="hf-tinymin"/.test(page)
  && /aria-label="Minimize full screen frame"/.test(page)
  && /onClick=\{exitFullscreen\}/.test(page));
t('tiny minimize firms up under finger',
  /\.hf-tinymin:active,\.hf-tinymin:hover\{opacity:1!important\}/.test(page));
t('native exit syncs frame back',
  /addEventListener\('fullscreenchange'/.test(page)
  && /nativeFsRef\.current = false;\s*\n\s*setFsId\(null\);/.test(page));
t('min and remove leave full screen cleanly',
  (page.match(/if \(fsId === m\.id\) exitFullscreen\(\);/g) || []).length === 2);
t('max and shrink still stand', /label="Max"/.test(page) && /label="Shrink"/.test(page));

console.log(`holoframe-fullscreen: ${passed} pass, ${failed} fail`);
if (failed) process.exit(1);
