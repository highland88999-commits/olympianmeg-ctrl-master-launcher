// tests/billboard-frame-fit.test.mjs
// Billboard graphic size (Merlin, Dec 19 2026: match the billboard
// size as they are today). Tower face today is one tall screen:
// canvas 1264×2733. Uploads must fit that tall shape (enforced at
// both upload points, size stated up front); the old landscape
// 16:9 spec is retired.
// Run: node tests/billboard-frame-fit.test.mjs (from the repo root).
// No browser, no network — asserts on the pure fit helpers and on the
// wired source (same grep style as the hub suites).
import { readFileSync } from 'node:fs';
import {
  FRAME_ASPECT,
  FRAME_MIN_W,
  FRAME_MIN_H,
  FRAME_REC_W,
  FRAME_REC_H,
  fitsFrameAspect,
  fitsFramePixels,
  checkCreativeFit,
  SIZE_NOTICE,
  fitRejectMessage,
} from '../lib/billboards/creative-fit.js';

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error(`FAIL: ${name}`); }
}
const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

// --- frame spec: tall 1264:2733, min 632×1367, recommended 1264×2733 ---
t('frame aspect is 1264:2733 tall', Math.abs(FRAME_ASPECT - 1264 / 2733) < 1e-12);
t('frame minimum is 632×1367', FRAME_MIN_W === 632 && FRAME_MIN_H === 1367);
t('frame recommended is 1264×2733', FRAME_REC_W === 1264 && FRAME_REC_H === 2733);

// --- aspect rule: exact tall passes; landscape/square fail ---
t('exact tall face passes', checkCreativeFit(1264, 2733).ok);
t('half-size tall passes', checkCreativeFit(632, 1367).ok);
t('old landscape 1280×720 fails aspect', !checkCreativeFit(1280, 720).aspectOk);
t('square 1:1 fails aspect', !checkCreativeFit(1080, 1080).aspectOk);
t('short portrait 720×1280 fails aspect', !checkCreativeFit(720, 1280).aspectOk);
t('zero dims fail', !checkCreativeFit(0, 2733).ok && !checkCreativeFit(1264, 0).ok);

// --- pixel rule: below the 632×1367 minimum fails even at exact aspect ---
t('exact aspect but too small fails pixels', !checkCreativeFit(316, 684).pixelsOk && !checkCreativeFit(316, 684).ok);
t('631 wide fails pixels', !checkCreativeFit(631, 1367).pixelsOk);
t('1366 tall fails pixels', !checkCreativeFit(632, 1366).pixelsOk);
t('pixels helper agrees with check', fitsFramePixels(632, 1367) && !fitsFramePixels(631, 1367));
t('aspect helper agrees with check', fitsFrameAspect(1264, 2733) && !fitsFrameAspect(2733, 1264));

// --- messages state the size plainly ---
t('size notice states exact 1264×2733', SIZE_NOTICE.includes('1264×2733'));
t('size notice states minimum 632×1367', SIZE_NOTICE.includes('632×1367'));
t('aspect rejection names the size and the file size',
  fitRejectMessage(1280, 720).includes('1264×2733') &&
  fitRejectMessage(1280, 720).includes('632×1367') &&
  fitRejectMessage(1280, 720).includes('1280×720'));
t('pixel rejection names the minimum and the file size',
  fitRejectMessage(316, 684).includes('632×1367') &&
  fitRejectMessage(316, 684).includes('316×684'));

// --- wired source: hub face fills the whole frame, edge to edge ---
// One tall screen per side (3-1 conversion, hub symmetry round Dec 8, 2026):
// the face is 12.64 wide and 41.0 tall, canvas 1264×2733, backing 41.2 tall.
const godTower = src('../components/GodTower.jsx');
t('hub face plane is 12.64×27.33 (one tall screen)', godTower.includes('FACE_PLANE_W = 12.64') && godTower.includes('FACE_PLANE_H = 41.0 / PANEL_SCALE'));
t('hub face canvas is 1264×2733', godTower.includes('FACE_PX_W = 1264') && godTower.includes('FACE_PX_H = 2733'));
t('hub face is centered on the box (no dark slab below it)',
  godTower.includes('position={[0, 0, 0.24]}'));
t('hub border covers the full box face (12.84×PANEL_BACKING_H), face 0.1 inside it',
  godTower.includes('position={[0, 0, 0.16]}') && godTower.includes('args={[12.84, PANEL_BACKING_H]}'));
t('hub backing box is 12.84×PANEL_BACKING_H (41.2 tall)', godTower.includes('args={[12.84, PANEL_BACKING_H, 0.2]}'));
t('hub number badge stays overlaid on the face', godTower.includes('BillboardNumberBadge'));
t('hub stake texture cover-fits to the new face',
  src('../components/HomeScene.jsx').includes('applyCoverFit(ad, ad.image.width, ad.image.height, 12.64, 41.0 / 1.5)'));
t('hub panels still carry no prompt texts',
  !godTower.includes('VISIT SITE') && !godTower.includes('Advertise Here: Email Us'));

// --- wired source: monuments are 16:9 too (Merlin, 2026-11-13) ---
const monument = src('../components/argo/BillboardMonument.jsx');
t('monument face is 28.0×15.75 (16:9)', monument.includes('FACE_W = 28.0') && monument.includes('FACE_H = 15.75'));
t('monument canvas matches the 16:9 face', monument.includes('CANVAS_W = 3200') && monument.includes('CANVAS_H = 1800'));
t('monument still carries no prompt texts',
  !monument.includes('VISIT SITE') && !monument.includes('Advertise Here: Email Us'));

// --- wired source: both upload points enforce fit and state the size ---
const request = src('../app/request-billboard/page.jsx');
const manager = src('../app/ad-spaces/page.jsx');
for (const [name, page] of [['request page', request], ['manager page', manager]]) {
  t(`${name} probes dimensions before upload`, page.includes('probeCreativeDimensions(file)'));
  t(`${name} rejects on fit failure`, page.includes('checkCreativeFit(') && page.includes('fitRejectMessage('));
  t(`${name} shows the size notice`, page.includes('SIZE_NOTICE'));
}

console.log(`\nbillboard-frame-fit: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
