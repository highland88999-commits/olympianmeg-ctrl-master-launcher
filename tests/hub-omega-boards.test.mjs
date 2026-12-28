// Dec 28 2026 (Merlin): ALL hub ad billboards wear the Omega flag
// video, one load total, copies share; a placed/paid ad overrides
// only its designated board. Christmas Coca-Cola boards gone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  OMEGA_HOUSE_ENTRY, OMEGA_HOUSE_CREATIVE_URL,
  isOmegaHouseCreative, omegaHouseSlotFor, applyOmegaHouseDefault,
} from '../lib/billboards/omega-house.js';
import { manifestToOverrides, applyOverridesToTowerPanels } from '../lib/billboards/overrides.js';
import { panelsForTower, billboardNumberFor } from '../lib/tower-panels.js';

const manifest = JSON.parse(readFileSync(new URL('../public/billboards/manifest.json', import.meta.url), 'utf8'));

test('manifest: all 96 boards Omega flag video house, no Christmas Coca-Cola', () => {
  const boards = Object.values(manifest.billboards);
  assert.equal(boards.length, 96);
  for (const b of boards) {
    assert.equal(b.entries.length, 1);
    assert.equal(isOmegaHouseCreative(b.entries[0]), true);
  }
  assert.equal(JSON.stringify(manifest.billboards).includes('christmas-coca-cola'), false);
  // the two Skyscraper lobby screens keep the same video
  assert.equal(manifest.surfaces['lobby-panel-left'].creativeUrl, OMEGA_HOUSE_CREATIVE_URL);
  assert.equal(manifest.surfaces['lobby-panel-right'].creativeUrl, OMEGA_HOUSE_CREATIVE_URL);
});

test('placed ad overrides only its designated board; others stay Omega', () => {
  const m = JSON.parse(JSON.stringify(manifest));
  m.billboards['7'].entries.push({
    company: 'Placed Co', link: 'https://example.com', creativeType: 'image',
    creativeUrl: '/placed.jpg', house: false, publishedAt: '2026-12-28T01:00:00Z',
  });
  const overrides = manifestToOverrides(m);
  // board 7: paid alone, house Omega dropped (no rotation back)
  assert.deepEqual(overrides.get(7).entries.map((e) => e.company), ['Placed Co']);
  // every other board: Omega house only
  for (const [n, board] of overrides) {
    if (n === 7) continue;
    assert.equal(board.entries.length, 1, `board ${n}`);
    assert.equal(isOmegaHouseCreative(board.entries[0]), true, `board ${n}`);
  }
});

test('no manifest / stopped ad: base panels default to Omega, override kept', () => {
  const base = panelsForTower(0);
  const out = applyOmegaHouseDefault(base, 0, billboardNumberFor);
  assert.equal(out.every((s) => isOmegaHouseCreative(s.entries[0])), true);
  assert.deepEqual(out.map((s) => s.key), ['ad-1', 'ad-2', 'ad-3', 'ad-4']);
  const placed = { ...omegaHouseSlotFor(2), kind: 'override', house: false, entries: [{ company: 'X', link: 'https://x.example', creativeType: 'image', creativeUrl: '/x.jpg', house: false }] };
  const mixed = applyOmegaHouseDefault([base[0], placed, base[2], base[3]], 0, billboardNumberFor);
  assert.equal(mixed[1], placed);
  assert.equal(isOmegaHouseCreative(mixed[0].entries[0]), true);
});

test('GodTower: one shared Omega load, no per-panel record/canvas for Omega', () => {
  const src = readFileSync(new URL('../components/GodTower.jsx', import.meta.url), 'utf8');
  assert.equal((src.match(/getOmegaHouseRecord\(\)/g) || []).length >= 1, true);
  assert.match(src, /let omegaHouseRecord = null;/);
  assert.match(src, /if \(omegaHouseRecord\) return omegaHouseRecord;/);
  assert.match(src, /videoUrl = !isOmegaHouse/);
  assert.match(src, /usePanelFaceTexture\(effectiveSlot, stakeTex, isOmegaHouse\)/);
  assert.match(src, /filter\(\(it\) => it\.url !== OMEGA_HOUSE_CREATIVE_URL\)/);
  // exactly one src assignment for the house creative
  assert.equal((src.match(/video\.src = OMEGA_HOUSE_CREATIVE_URL/g) || []).length, 1);
});

test('HomeScene: Omega default wired + sun halo overlap fix', () => {
  const src = readFileSync(new URL('../components/HomeScene.jsx', import.meta.url), 'utf8');
  assert.match(src, /applyOmegaHouseDefault\(/);
  assert.equal(src.includes('645 * (1'), false);
  assert.match(src, /300 \* \(1 \+ 0\.7 \* p\)/);
});
