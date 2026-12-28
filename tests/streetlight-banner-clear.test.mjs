// Merlin Dec 28 2026 (screenshot, red X): delete the specific
// street lamp covering the Omega banner. The (-44, 6) lamp stood
// 3 m in front of the left lobby banner, just left of the gold
// omega; its (56, 6) twin intersects the right banner's plane.
// Both go, every other grid lamp stays.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  LOBBY_BANNER_PLACEMENTS,
  streetlightCoversLobbyBanner,
} from '../lib/skyscraper/streetlight-wrap.js';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

function gridLamps(gridSize = 20, blockSize = 100) {
  const pos = [];
  const half = (gridSize * blockSize) / 2;
  const step = blockSize / 2;
  for (let x = -half; x <= half; x += step) {
    for (let z = -half; z <= half; z += step) {
      if (x % blockSize === 0 || z % blockSize === 0) {
        if (Math.abs(x) < 50 && Math.abs(z) < 50) continue;
        pos.push([x + 6, z + 6]);
      }
    }
  }
  return pos;
}

test('the screenshot lamp and its banner twin cover the banners', () => {
  assert.equal(streetlightCoversLobbyBanner(-44, 6), true);
  assert.equal(streetlightCoversLobbyBanner(56, 6), true);
});

test('exactly those two lamps are removed from the whole grid', () => {
  const removed = gridLamps().filter(([x, z]) => streetlightCoversLobbyBanner(x, z));
  assert.deepEqual(removed, [[-44, 6], [56, 6]]);
});

test('banner placements mirror Exterior panels', () => {
  const exterior = read('app/skyscraper/components/Exterior.jsx');
  for (const panel of LOBBY_BANNER_PLACEMENTS) {
    assert.ok(exterior.includes(`surfaceId="${panel.id}"`), panel.id);
    assert.ok(
      exterior.includes(`position={[${panel.x}, -469.9, ${panel.z}]} rotation={[0, ${panel.rotationY}, 0]}`),
      panel.id,
    );
  }
});

test('StreetLights skips banner-covering lamps', () => {
  const lamps = read('app/skyscraper/components/StreetLights.jsx');
  assert.ok(lamps.includes('streetlightCoversLobbyBanner(x + 6, z + 6)'));
});
