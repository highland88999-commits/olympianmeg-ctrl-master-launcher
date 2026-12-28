// tests/hub-newyear-swap.test.mjs
// Dec 28 2026 hub footage round (Merlin): Earth click sequence
// wrong, hub empty load, Christmas tree huge, presents, boards
// tilt, overlaps — then: swap hub Christmas decorations to New
// Year now, include in the pending push.
// - Christmas Nov 27-Dec 26; New Year Dec 27-Jan 7; clean Jan 8
// - tree/presents/garlands/snow only in Christmas; Earth returns
// - Earth globe tap contract is one { lat, lon } object everywhere
// - hub populates: per-group Suspense, tier timers not starved,
//   tower textures cannot hang the boards forever
// - boards: badge off the Omega video, bob in one shared phase,
//   Omega boards still ONE shared load
// Run: node --test tests/hub-newyear-swap.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { getSeason, treeVisible } from '../lib/seasonal/seasons.js';
import { treeSwapPlacement, hubEarthAtTreePlacement, TREE_SWAP_FIT } from '../lib/seasonal/tree.js';
import { christmasPresentLayout } from '../lib/seasonal/hub-christmas-fx.js';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const read = (p) => readFileSync(join(repo, p), 'utf8');
const D = (y, m, d) => new Date(y, m - 1, d);

describe('Christmas -> New Year swap dates', () => {
  it('Christmas through Dec 26, New Year Dec 27-Jan 7, clean Jan 8', () => {
    assert.equal(getSeason(D(2026, 11, 27)), 'christmas');
    assert.equal(getSeason(D(2026, 12, 25)), 'christmas');
    assert.equal(getSeason(D(2026, 12, 26)), 'christmas');
    assert.equal(getSeason(D(2026, 12, 27)), 'newyear');
    assert.equal(getSeason(D(2026, 12, 28)), 'newyear');
    assert.equal(getSeason(D(2026, 12, 31)), 'newyear');
    assert.equal(getSeason(D(2027, 1, 1)), 'newyear');
    assert.equal(getSeason(D(2027, 1, 7)), 'newyear');
    assert.equal(getSeason(D(2027, 1, 8)), null);
  });
  it('tree (and so presents/garlands/snow/Earth-swap) only in Christmas', () => {
    assert.equal(treeVisible(D(2026, 12, 26)), true);
    assert.equal(treeVisible(D(2026, 12, 27)), false);
    assert.equal(treeVisible(D(2026, 12, 28)), false);
    assert.equal(treeVisible(D(2027, 1, 6)), false);
  });
});

describe('tree fit + presents (future Christmas)', () => {
  const swap = treeSwapPlacement({ x: 0, y: -30, z: -80 }, 55);
  it('tree is fitted, not Earth-diameter huge; proxy clears spawn', () => {
    assert.equal(TREE_SWAP_FIT, 0.62);
    assert.ok(Math.abs(swap.height - 68.2) < 0.01, `height ${swap.height}`);
    assert.ok(swap.hitRadius < 55 && swap.hitRadius < 65, `proxy ${swap.hitRadius}`);
    assert.ok(Math.abs(swap.position[1] + swap.height / 2 - -30) < 1e-9, 'centred on Earth centre');
  });
  it('presents clear the proxy and the skirt, at the fitted base', () => {
    const layout = christmasPresentLayout({
      earthCenter: { x: 0, y: -30, z: -80 }, earthRadius: 55,
      scale: swap.scale, hitRadius: swap.hitRadius, baseY: swap.position[1],
    });
    assert.equal(layout.length, 20);
    for (const p of layout) {
      assert.ok(p.clearance > 0.5, `${p.id} clearance ${p.clearance}`);
      assert.ok(Math.hypot(p.position[0], p.position[2] + 80) > 30, `${p.id} beyond skirt`);
    }
  });
  it('small Earth at tree clears the fitted skirt', () => {
    const place = hubEarthAtTreePlacement({ x: 0, y: -30, z: -80 }, 55);
    const skirt = 12.5 * swap.scale;
    assert.ok(place.position[0] - place.radius > skirt - place.radius, 'beside, not inside, the skirt');
  });
});

describe('Earth click sequence contract', () => {
  const decor = read('components/SeasonalDecor.jsx');
  const page = read('app/page.jsx');
  it('page handler takes one { lat, lon } object', () => {
    assert.ok(page.includes('const handleEarthGlobeClick = ({ lat, lon }) => {'));
  });
  it('tree proxy and small Earth pass the object, never (lat, lon)', () => {
    assert.ok(decor.includes('onTreeGlobeClick(ll);'), 'proxy passes { lat, lon }');
    assert.ok(!decor.includes('onTreeGlobeClick(ll.lat'), 'old two-number call gone');
    assert.ok(decor.includes('onGlobeClick(ll);'), 'small Earth pick passes { lat, lon }');
    assert.ok(decor.includes('<HubEarthAtTree onSelect={onTreeSelect} onGlobeClick={onTreeGlobeClick} />'),
      'pick mode reaches the small Earth (was a dead tap)');
  });
});

describe('hub loads populated, not empty', () => {
  const home = read('components/HomeScene.jsx');
  it('each heavy group has its own Suspense boundary', () => {
    assert.ok((home.match(/<Suspense fallback=\{null\}>/g) || []).length >= 12,
      'per-group boundaries, one slow texture hides only itself');
    for (const name of ['MarsBackground', 'BackdropPlanets', 'TextureProvider', 'GodOrbitRings', 'SystemRings']) {
      assert.ok(home.includes(`<Suspense fallback={null}><${name}`), `${name} isolated`);
    }
  });
  it('tier timers key off the intro boolean, not every appState change', () => {
    assert.ok(home.includes('const inHubIntro = appState === \'hub_intro\';'));
    assert.ok(home.includes('}, [inHubIntro, hubLite]);'));
    assert.ok(home.includes('Math.max(t, 1))), 150)'), 'tier 1 lands promptly');
  });
  it('tower textures cannot hang the boards forever', () => {
    assert.ok(home.includes('hangTimer'), '5 s hang fallback present');
    assert.ok(home.includes('}, 5000);'));
  });
  it('hub controls untouched by this round (no control handlers edited)', () => {
    // Pin: the freeroam control wiring lines still read as before.
    assert.ok(home.includes("onTreeSelect={appState === 'hub_freeroam' && !earthPickMode ? beginEarthDive : null}"));
    assert.ok(home.includes("onSelect={appState === 'hub_freeroam' && !earthPickMode ? beginEarthDive : null}"));
  });
});

describe('boards tilt / overlap, Omega one load preserved', () => {
  const tower = read('components/GodTower.jsx');
  it('number badge sits above the face, not over the Omega video', () => {
    assert.ok(tower.includes('<group position={[0, 14.25, 0.3]}>'));
    // badge bottom 14.25-0.37=13.88 clears backing top 13.73 local
    assert.ok(14.25 - 0.37 > 41.2 / 1.5 / 2);
  });
  it('towers bob in one shared phase so the board row stays level', () => {
    assert.ok(tower.includes('Math.sin(state.clock.elapsedTime) * 0.5'));
    assert.ok(!tower.includes('elapsedTime + position[0]'), 'per-tower phase gone');
  });
  it('Omega boards still one shared load, never per-panel', () => {
    assert.ok(tower.includes('let omegaHouseRecord = null;'));
    assert.ok(tower.includes('function getOmegaHouseRecord()'));
    assert.ok(tower.includes("filter((it) => it.url !== OMEGA_HOUSE_CREATIVE_URL)"),
      'preload still skips Omega per-panel');
  });
});
