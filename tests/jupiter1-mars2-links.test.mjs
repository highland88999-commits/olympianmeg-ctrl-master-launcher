// tests/jupiter1-mars2-links.test.mjs
// Headless tests for the Jupiter 1 <-> Mars 2 cross-link orbs + the
// Venus Port direct link (Merlin, Dec 8, 2026): a plain circle orb on
// /jupiter-1 goes to Mars 2, a plain circle orb on /mars-2 goes to
// Jupiter 1, and a PORT orb on both goes to the hub landing facing the
// Venus Port (and the owned docked ships) via ?to=venus-port. The
// existing HUB and BUILD orbs are unchanged, and the landing edge
// keeps the default spot when the param is absent.
// Run: node --test tests/jupiter1-mars2-links.test.mjs (from the repo root).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const jupiter1Src = readFileSync(join(ROOT, 'app/jupiter-1/page.jsx'), 'utf8');
const mars2Src = readFileSync(join(ROOT, 'app/mars-2/page.jsx'), 'utf8');
const homeSceneSrc = readFileSync(join(ROOT, 'components/HomeScene.jsx'), 'utf8');

test('Jupiter 1: MARS 2 + PORT orbs sit in the bottom-right column above BUILD, HUB unchanged', () => {
  const mars2Orb = jupiter1Src.indexOf("router.push('/mars-2')");
  const portOrb = jupiter1Src.indexOf("router.push('/?to=venus-port')");
  const buildOrb = jupiter1Src.indexOf('Enter build mode');
  const hubOrb = jupiter1Src.indexOf("router.push('/')");
  assert.ok(mars2Orb > 0, 'a MARS 2 orb navigates to /mars-2');
  assert.ok(portOrb > 0, 'a PORT orb navigates to /?to=venus-port');
  assert.ok(buildOrb > 0 && hubOrb > 0, 'BUILD and HUB orbs are present');
  // The cross-link orbs come before BUILD in the same column, and
  // BUILD comes before HUB — the existing order is untouched.
  assert.ok(mars2Orb < buildOrb && portOrb < buildOrb, 'MARS 2 and PORT sit above BUILD');
  assert.ok(buildOrb < hubOrb, 'BUILD still sits above HUB');
  // Plain circle orbs: 64 px like BUILD/HUB, labelled, destination
  // colours (Mars orange, Venus gold) — no glowing orb visuals.
  assert.ok(jupiter1Src.includes('accent="#e07840" size={64}'), 'MARS 2 orb is a 64 px circle in Mars orange');
  assert.ok(jupiter1Src.includes('accent="#e8c88a" size={64}'), 'PORT orb is a 64 px circle in Venus gold');
  assert.ok(jupiter1Src.includes('<OrbLabel>MARS 2</OrbLabel>'), 'MARS 2 orb is labelled MARS 2');
  assert.ok(jupiter1Src.includes('<OrbLabel>PORT</OrbLabel>'), 'PORT orb is labelled PORT');
  // The HUB orb still goes to the hub root and the FULL orb is untouched.
  assert.ok(jupiter1Src.includes("onClick={() => router.push('/')}"), 'HUB orb still goes to /');
});

test('Mars 2: JUPITER 1 + PORT orbs sit in the mode row after BUILD', () => {
  const jupiterOrb = mars2Src.indexOf('router.push("/jupiter-1")');
  const portOrb = mars2Src.indexOf('router.push("/?to=venus-port")');
  const buildOrb = mars2Src.indexOf('Enter build mode');
  assert.ok(jupiterOrb > 0, 'a JUPITER 1 orb navigates to /jupiter-1');
  assert.ok(portOrb > 0, 'a PORT orb navigates to /?to=venus-port');
  assert.ok(buildOrb > 0, 'BUILD orb is present');
  assert.ok(jupiterOrb > buildOrb && portOrb > buildOrb, 'JUPITER 1 and PORT sit after BUILD in the mode row');
  assert.ok(mars2Src.includes('accent="#d8b48a"'), 'JUPITER 1 orb wears a Jupiter band colour');
  assert.ok(mars2Src.includes('accent="#e8c88a"'), 'PORT orb wears Venus gold');
  assert.ok(mars2Src.includes('<OrbLabel>JUPITER</OrbLabel>'), 'JUPITER 1 orb is labelled JUPITER');
  assert.ok(mars2Src.includes('<OrbLabel>PORT</OrbLabel>'), 'PORT orb is labelled PORT');
  assert.ok(mars2Src.includes('ariaLabel="Go to Jupiter 1"'), 'the full Jupiter 1 name rides in the aria-label');
});

test('Hub: ?to=venus-port lands facing the Venus Port, the default spot stands otherwise', () => {
  assert.ok(homeSceneSrc.includes("import { venusPortViewSpot } from '../lib/hub-venus-port-view';"), 'HomeScene imports the port view spot');
  assert.ok(homeSceneSrc.includes('visibleDockLayout'), 'HomeScene imports the dock layout');
  assert.ok(homeSceneSrc.includes(".get('to') === 'venus-port'"), 'the landing edge reads ?to=venus-port');
  assert.ok(homeSceneSrc.includes('venusPortViewSpot(platform, venus.center, dock.map((d) => d.position))'), 'the spot is computed from the platform, Venus centre and owned dock ships');
  assert.ok(homeSceneSrc.includes('visibleDockLayout(platform, venus.center, loadFleet(), null)'), 'the owned dock layout comes from the saved fleet');
  // The default spot is the starting value and the fallback: a bad
  // URL or a missing spot never breaks the landing.
  assert.ok(homeSceneSrc.includes('let landingPos = HUB_LANDING_POS;'), 'the default landing position is the starting value');
  assert.ok(homeSceneSrc.includes('let landingLookAt = HUB_LANDING_LOOKAT;'), 'the default lookAt is the starting value');
  assert.ok(homeSceneSrc.includes('let landingFov = HUB_LANDING_FOV;'), 'the default fov is the starting value');
  assert.ok(homeSceneSrc.includes('if (spot) {'), 'the port spot only replaces the default when it exists');
  // The diagnostic still reports whichever spot was used.
  assert.ok(homeSceneSrc.includes('position: [...landingPos],'), 'the diagnostic reports the landing position used');
});
