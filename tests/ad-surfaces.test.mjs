// Omega Tower ad surfaces + elevator wrap (Merlin Dec 21 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  adSurfaceInventory, adSurfaceById, floorBandSurfaceId,
  surfaceCreativeFromManifest, backpackAdsOptedIn, recordImpression,
  checkSurfaceCreativeFit, AD_SURFACE_PRICE_STATUS,
} from '../lib/billboards/ad-surfaces.js';

test('inventory: backpack + 2 lobby + 100 floor bands, prices proposed only', () => {
  const inv = adSurfaceInventory();
  assert.equal(inv.length, 103);
  assert.equal(inv.filter((s) => s.kind === 'lobby').length, 2);
  assert.equal(inv.filter((s) => s.kind === 'floor-band').length, 100);
  const pack = adSurfaceById('backpack-display');
  assert.equal(pack.optIn, true);
  assert.ok(Math.abs(pack.widthM / pack.heightM - 0.44 / 0.30) < 1e-9);
  for (const s of inv) {
    assert.equal(s.priceStatus, AD_SURFACE_PRICE_STATUS, s.id);
    assert.ok(s.proposedCents > 0 && s.creative.widthPx > 0, s.id);
  }
  assert.equal(floorBandSurfaceId(1), 'floor-band-1');
  assert.equal(floorBandSurfaceId(100), 'floor-band-100');
  assert.equal(floorBandSurfaceId(0), null);
  assert.equal(floorBandSurfaceId(101), null);
});

test('creative from manifest only when wired; opt-in default off', () => {
  assert.equal(surfaceCreativeFromManifest(null, 'lobby-panel-left'), null);
  assert.equal(surfaceCreativeFromManifest({ surfaces: {} }, 'lobby-panel-left'), null);
  const c = surfaceCreativeFromManifest(
    { surfaces: { 'floor-band-7': { company: 'Acme', link: 'https://example.com', creativeUrl: '/x.jpg' } } },
    'floor-band-7');
  assert.equal(c.company, 'Acme');
  assert.equal(backpackAdsOptedIn(null), false);
  assert.equal(backpackAdsOptedIn('0'), false);
  assert.equal(backpackAdsOptedIn('1'), true);
});

test('impressions throttle one per surface per minute', () => {
  let r = recordImpression({}, 'lobby-panel-left', 100000);
  assert.equal(r.counted, true);
  r = recordImpression(r.state, 'lobby-panel-left', 100000 + 30000);
  assert.equal(r.counted, false);
  r = recordImpression(r.state, 'lobby-panel-left', 100000 + 61000);
  assert.equal(r.counted, true);
  r = recordImpression(r.state, 'lobby-panel-right', 100000 + 1000);
  assert.equal(r.counted, true);
});

test('surface creative fit accepts panel ratios, rejects others', () => {
  assert.equal(checkSurfaceCreativeFit(2560, 560).surface.kind, 'floor-band');
  assert.equal(checkSurfaceCreativeFit(1440, 800).surface.kind, 'lobby');
  assert.equal(checkSurfaceCreativeFit(880, 600).surface.kind, 'backpack');
  assert.equal(checkSurfaceCreativeFit(500, 500).ok, false);
  assert.equal(checkSurfaceCreativeFit(0, 0).ok, false);
});

test('wiring: panels in plaza/hall/backpack, elevator semi-transparent wrap', () => {
  const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  const exterior = read('app/skyscraper/components/Exterior.jsx');
  assert.ok(exterior.includes('surfaceId="lobby-panel-left"'));
  assert.ok(exterior.includes('surfaceId="lobby-panel-right"'));
  const hall = read('app/skyscraper/components/TowerHall.jsx');
  assert.ok(hall.includes('floorBandSurfaceId(floorNum)'));
  assert.ok(hall.includes('position={[0, 21, -29.2]}')); // above signage
  const engine = read('app/skyscraper/components/NexusEngine.jsx');
  assert.ok(engine.includes('surfaceId="backpack-display"'));
  assert.ok(engine.includes('enabled={backpackAdsOptIn}'));
  const page = read('app/skyscraper/page.jsx');
  assert.ok(page.includes('ADS ON') && page.includes('ADS OFF'));
  const elevator = read('app/skyscraper/components/Elevator.jsx');
  assert.ok(!elevator.includes('transmission'), 'no see-floors-pass material');
  assert.ok(!elevator.includes('AdaptivePOM'));
  assert.ok(elevator.includes("texturePath('kit-metal-floor-brushed-dark')"));
  assert.ok(elevator.includes("texturePath('eternal-flame-golden')")); // button universe wrap stays
  assert.ok((elevator.match(/MirroredRepeatWrapping/g) || []).length >= 6);
  assert.ok((elevator.match(/transparent opacity=/g) || []).length >= 8);
  const manifest = JSON.parse(read('public/billboards/manifest.json'));
  // Lobby side-wall monitors carry the Omega flag video
  // (Merlin Dec 28, replacing the Christmas Coca-Cola banner
  // on these two faces) — house creative, honestly labelled,
  // not a sold placement.
  for (const id of ['lobby-panel-left', 'lobby-panel-right']) {
    const c = surfaceCreativeFromManifest(manifest, id);
    assert.equal(c.creativeUrl, '/media/skyscraper/omega-flag.mp4', id);
    assert.equal(c.creativeType, 'video', id);
    assert.equal(c.house, true, id);
    assert.equal(c.company, 'Olympus', id);
  }
  assert.ok(exterior.includes('rotation={[0, 0.38, 0]}'), 'left monitor angled in');
  assert.ok(exterior.includes('rotation={[0, -0.38, 0]}'), 'right monitor angled in');
  const panel = read('app/skyscraper/components/AdPanel.jsx');
  assert.ok(panel.includes('Cover-crop, never stretch'), 'portrait banner crops, not smears');
});
