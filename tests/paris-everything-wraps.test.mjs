// Paris everything-wraps guard (Merlin Dec 21 2026): all 92 wraps
// generated in-house, delivered, and wired. Files exist at exact
// manifest dimensions, PARIS_DELIVERED_WRAPS covers the whole
// catalog, every catalog key is referenced by scene or page, bridge
// decks wear bridge stone (not quay), landmark buckets split by id.
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PARIS_WRAP_CATALOG } from '../lib/paris/city.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXPECTED = {
  'haussmann-facade': [2340, 1170], 'modern-facade': [2340, 1170], 'zinc-roof': [2340, 1170],
  'cafe-frontage': [2340, 1170], 'boulevard-road': [1170, 1170], 'concorde-plaza': [1170, 1170],
  'park-lawn': [1170, 1170], 'seine-quay': [2340, 1170], 'metro-tile': [2340, 1170],
  'metro-train': [2340, 1170], 'catacombs-bone-wall': [2340, 1170], 'quarry-stone': [2340, 1170],
  'eiffel-iron': [2340, 1170], 'guimard-entrance': [2340, 1170], 'notre-dame': [2340, 1170],
  'arc-triomphe': [2340, 1170], 'sacre-coeur': [2340, 1170], 'louvre-palace': [2340, 1170],
  'opera-facade': [2340, 1170], 'morris-column': [2340, 1170], 'wallace-fountain': [2340, 1170],
  'bouquiniste-box': [2340, 1170], 'bridge-stone': [2340, 1170], 'pantheon': [2340, 1170],
  'sky-day': [2340, 1170], 'sky-night': [2340, 1170], 'hero': [1600, 900],
  'orb-face': [1170, 1170], 'guillotine-orb': [1170, 1170], 'info-panel': [1600, 900],
  'metro-map-panel': [1600, 900], 'joystick-base': [1170, 1170], 'city-ground': [1170, 1170],
  'sidewalk-paving': [1170, 1170], 'tree-canopy': [1170, 1170], 'tree-trunk': [1170, 1170],
  'lamp-post': [2340, 1170], 'cafe-table': [2340, 1170], 'bench': [2340, 1170],
  'velib-dock': [2340, 1170], 'traffic-signal': [1170, 1170], 'car-body': [2340, 1170],
  'taxi-body': [2340, 1170], 'bus-body': [2340, 1170], 'scooter': [2340, 1170],
  'pedestrian-outfits': [2340, 1170], 'seine-water': [1170, 1170], 'bateau-mouche': [2340, 1170],
  'island-paving': [1170, 1170], 'limestone-block': [2340, 1170], 'limestone-column': [2340, 1170],
  'landmark-glass': [2340, 1170], 'green-ironwork': [1170, 1170], 'invalides': [2340, 1170],
  'madeleine': [2340, 1170], 'sainte-chapelle': [2340, 1170], 'conciergerie': [2340, 1170],
  'hotel-de-ville': [2340, 1170], 'palais-royal': [2340, 1170], 'luxembourg-palace': [2340, 1170],
  'palais-chaillot': [2340, 1170], 'sorbonne': [2340, 1170], 'july-column': [2340, 1170],
  'montparnasse-tower': [2340, 1170], 'grande-arche': [2340, 1170], 'moulin-rouge': [2340, 1170],
  'gare-du-nord': [2340, 1170], 'gare-de-lyon': [2340, 1170], 'station-clock': [1170, 1170],
  'louvre-pyramid-glass': [1170, 1170], 'obelisk-granite': [2340, 1170], 'concorde-fountain': [2340, 1170],
  'guillotine-scaffold': [2340, 1170], 'notre-dame-rose': [1170, 1170], 'sacre-coeur-dome': [1170, 1170],
  'opera-dome': [1170, 1170], 'eiffel-lift-cabin': [2340, 1170], 'eiffel-stair-treads': [1170, 1170],
  'metro-stair-ramp': [1170, 1170], 'metro-platform-floor': [1170, 1170], 'metro-track-bed': [1170, 1170],
  'metro-vault-ceiling': [2340, 1170], 'metro-tunnel-wall': [2340, 1170], 'metro-bench': [2340, 1170],
  'metro-turnstile': [2340, 1170], 'metro-elevated-canopy': [2340, 1170], 'metro-train-doors': [2340, 1170],
  'metro-interior-wall': [2340, 1170], 'metro-seat': [1170, 1170], 'metro-interior-floor': [1170, 1170],
  'catacombs-floor': [1170, 1170], 'catacombs-pavilion': [2340, 1170],
};
function jpegSize(buf) {
  let i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) { i += 1; continue; }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc)
      return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}
const paths = Object.values(PARIS_WRAP_CATALOG);
assert.equal(paths.length, 92, 'catalog holds all 92 wraps');
assert.equal(new Set(paths).size, 92, 'catalog paths unique');
for (const [id, [w, h]] of Object.entries(EXPECTED)) {
  assert.ok(paths.includes(`paris/${id}`), `catalog missing ${id}`);
  const file = path.join(root, 'public', 'textures', 'paris', `${id}.jpg`);
  assert.ok(fs.existsSync(file), `missing file ${id}.jpg`);
  const buf = fs.readFileSync(file);
  assert.deepEqual(jpegSize(buf), [w, h], `${id} dimensions`);
}
const scene = fs.readFileSync(path.join(root, 'components/paris/ParisScene.jsx'), 'utf8');
const page = fs.readFileSync(path.join(root, 'app/paris/page.jsx'), 'utf8');
const deliveredBlock = scene.match(/PARIS_DELIVERED_WRAPS = new Set\(\[([\s\S]*?)\]\);/);
assert.ok(deliveredBlock, 'delivered set present');
const delivered = [...deliveredBlock[1].matchAll(/'(paris\/[a-z0-9-]+)'/g)].map((m) => m[1]);
assert.equal(delivered.length, 92, 'delivered covers 92');
assert.deepEqual(new Set(delivered), new Set(paths), 'delivered == catalog');
for (const key of Object.keys(PARIS_WRAP_CATALOG))
  assert.ok(scene.includes(key) || page.includes(key), `wrap key unwired: ${key}`);
assert.ok(scene.includes('bridgeMat, decks'), 'bridge decks wear bridge stone');
assert.ok(!scene.includes('quayMat, decks'), 'bridge decks no longer wear quay');
assert.ok(scene.includes('PALACE_MAT') && scene.includes('DOME_MAT'),
  'palace/dome buckets split by landmark id');
assert.ok(scene.includes('skyDayDome') && scene.includes('skyNightDome'),
  'sky dome day/night wired');
console.log('paris-everything-wraps: 92/92 delivered, wired, exact dimensions');
