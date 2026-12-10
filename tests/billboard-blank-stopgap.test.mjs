// tests/billboard-blank-stopgap.test.mjs
// Blank billboards (Merlin, Nov 26, 2026 stopgap; Dec 8, 2026 removal):
// ALL billboard faces render pure black screens — no canvas art, no
// video. Nov 26 the flag blanked the faces while the hub crash was
// fixed; the crash was fixed by the shared canvas-face cache
// (tests/billboard-face-cache.test.mjs), the flag went OFF and the
// boards came back. Dec 8 Merlin ordered ALL ads removed and the
// screens black ("put them in a bucket and render the screens all
// black") — the flag is back ON, the blank face is pure black
// (#000000, not the dark-navy #0a0f1e fallback). The ads are
// archived (not deleted) in ~/workspace/billboards-remove/archive/
// with md5s + a README. Dec 9, 2026 (solar-suite-interface-
// register): Merlin ordered the Christmas Coca-Cola banner onto
// the billboards — the manifest now carries exactly that one
// house banner on all 96 boards and nothing else. Dec 9 ~17:44
// Merlin ordered the boards back on ("Switch the boards back on")
// — the flag is OFF and the banner shows on all 96 faces.
// Run: node tests/billboard-blank-stopgap.test.mjs (from the repo root).
// No browser, no network — asserts on the flag module, on the wired
// source (same grep style as the hub suites), and on the live manifest.
//
// Rules under test:
// - The flag exists in exactly one place and is false (boards on, banner showing).
// - GodTower: the canvas-face effect still checks the flag first;
//   the video-state effect still checks it before any record; the
//   hub preload still checks it before collecting URLs; the number
//   badge still renders only when not blank; the blank branch renders
//   a pure-black unlit material (#000000).
// - BillboardMonument: the effect still checks the flag before any
//   canvas or video is created; the blank face colour is #000000.
// - The round-1 deferral latch is intact (releasePanelVideoLoad
//   still exported, still the only src assignment in GodTower).
// - The manifest carries exactly the house Christmas Coca-Cola
//   banner on all 96 boards and nothing else, and
//   manifestToOverrides maps all 96 boards (no board falls back
//   to a Stake panel).
import { readFileSync } from 'node:fs';
import { BILLBOARDS_BLANK } from '../lib/billboards-blank.js';
import { manifestToOverrides } from '../lib/billboards/overrides.js';

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error(`FAIL: ${name}`); }
}

const godTower = readFileSync(new URL('../components/GodTower.jsx', import.meta.url), 'utf8');
const monument = readFileSync(new URL('../components/argo/BillboardMonument.jsx', import.meta.url), 'utf8');
const flagSrc = readFileSync(new URL('../lib/billboards-blank.js', import.meta.url), 'utf8');
const manifest = JSON.parse(readFileSync(new URL('../public/billboards/manifest.json', import.meta.url), 'utf8'));

// --- the flag itself: OFF — boards back on, banner showing (Dec 9) ---
t('flag module exports BILLBOARDS_BLANK false', BILLBOARDS_BLANK === false);
t('flag is the only definition', (flagSrc.match(/BILLBOARDS_BLANK\s*=\s*false/g) || []).length === 1);
t('flag module says how to blank the boards again', /set BILLBOARDS_BLANK[^a-zA-Z0-9]{0,10}to true/i.test(flagSrc));

// --- GodTower imports the flag ---
t('GodTower imports BILLBOARDS_BLANK from lib/billboards-blank',
  /import \{ BILLBOARDS_BLANK \} from '@\/lib\/billboards-blank'/.test(godTower));

// --- canvas faces: the effect returns before any canvas ---
{
  // usePanelFaceTexture's effect: the blank check must come before
  // the stake branch and before createBillboardFaceCanvas.
  const eff = godTower.slice(godTower.indexOf('function usePanelFaceTexture'));
  const blankAt = eff.indexOf('if (BILLBOARDS_BLANK) return;');
  const stakeAt = eff.indexOf('if (slot.key === STAKE_SLOT.key)');
  const canvasAt = eff.indexOf('createBillboardFaceCanvas(slot');
  t('face effect checks the flag first', blankAt !== -1 && blankAt < stakeAt && blankAt < canvasAt);
}

// --- video records: the effect returns before any record ---
{
  const eff = godTower.slice(godTower.indexOf('function usePanelVideoState'));
  const blankAt = eff.indexOf('if (BILLBOARDS_BLANK) return undefined;');
  const recAt = eff.indexOf('getPanelVideoRecord(');
  t('video effect checks the flag before creating a record', blankAt !== -1 && blankAt < recAt);
}

// --- hub preload: returns before collecting URLs ---
{
  const fn = godTower.slice(godTower.indexOf('export function preloadHubPanelVideos'));
  const blankAt = fn.indexOf('if (BILLBOARDS_BLANK) return Promise.resolve([]);');
  const collectAt = fn.indexOf('collectPanelVideoUrls(');
  t('preload checks the flag before collecting URLs', blankAt !== -1 && blankAt < collectAt);
}

// --- number badge: does not render while blank ---
t('badge render is gated on !BILLBOARDS_BLANK',
  /typeof badgeNumber === 'number' && !BILLBOARDS_BLANK/.test(godTower));

// --- blank branch renders pure black (Dec 8: #000000, not #0a0f1e) ---
t('GodTower blank branch renders pure-black unlit material',
  /\{BILLBOARDS_BLANK \? \(\s*\/\/[^\n]*\n[^]*?<meshBasicMaterial color="#000000" \/>/.test(godTower));
t('non-blank fallback is still the dark material when a face has no texture',
  /color=\{faceTex \? \(hovered \? '#dddddd' : '#ffffff'\) : '#0a0f1e'\}/.test(godTower));

// --- round-1 deferral latch intact (flag on, latch still gates) ---
t('releasePanelVideoLoad still exported', /export function releasePanelVideoLoad\(\)/.test(godTower));
t('still exactly one video.src assignment in GodTower',
  (godTower.match(/\.video\.src = /g) || []).length === 1);
t('hold latch still starts held', /let panelVideoLoadHeld = true;/.test(godTower));

// --- BillboardMonument imports the flag and gates its effect ---
t('Monument imports BILLBOARDS_BLANK from lib/billboards-blank',
  /import \{ BILLBOARDS_BLANK \} from '\.\.\/\.\.\/lib\/billboards-blank'/.test(monument));
{
  const eff = monument.slice(monument.indexOf('useEffect(() => {'));
  const blankAt = eff.indexOf('if (BILLBOARDS_BLANK) return undefined;');
  const canvasAt = eff.indexOf("document.createElement('canvas')");
  const videoAt = eff.indexOf("document.createElement('video')");
  t('monument effect checks the flag before canvas/video', blankAt !== -1 && blankAt < canvasAt && blankAt < videoAt);
}
t('monument blank fallback is pure black',
  /color: texture \? '#ffffff' : \(BILLBOARDS_BLANK \? '#000000' : '#0a0f1e'\)/.test(monument));

// --- the manifest carries only the house Christmas banner (Dec 9) ---
{
  const boards = manifest && typeof manifest.billboards === 'object' ? manifest.billboards : null;
  const total = boards ? Object.values(boards).reduce((n, b) => n + (Array.isArray(b.entries) ? b.entries.length : 0), 0) : -1;
  t('manifest billboards object exists', boards !== null);
  t('manifest has all 96 boards', boards !== null && Object.keys(boards).length === 96);
  t('manifest carries 96 entries, one per board', total === 96);
  let bannerOk = boards !== null;
  for (let n = 1; n <= 96; n++) {
    const b = boards[String(n)];
    const e = b && Array.isArray(b.entries) ? b.entries[0] : null;
    if (!b || b.entries.length !== 1 || !e || e.company !== 'Olympus'
      || e.link !== 'https://olympusverse.com' || e.creativeType !== 'image'
      || e.creativeUrl !== '/textures/hub/tower/christmas-coca-cola-banner.jpg'
      || e.house !== true) bannerOk = false;
  }
  t('every board carries exactly the Christmas Coca-Cola banner', bannerOk);
  const overrides = manifestToOverrides(manifest);
  t('manifest maps to 96 overrides (no board falls back to a Stake panel)',
    overrides instanceof Map && overrides.size === 96);
}

console.log(`billboard-blank-stopgap: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
