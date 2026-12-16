// Hub nano performance/visibility repair (Merlin, Dec 16 2026
// footage: loading struggling, nano invisible, tree white flash,
// reload loop) + Mars-2 mute orb. Source pins for the wiring; the
// phone is the real proof.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');

test('nano bots carry glow points, trails and assembling silhouettes', () => {
  const src = read('components/nano/NanoSwarm.jsx');
  assert.ok(src.includes('AdditiveBlending'), 'additive glow/trails');
  assert.ok(src.includes('<points'), 'glow points layer');
  assert.ok(src.includes('<lineSegments'), 'trail streams');
  assert.ok(src.includes('wireframe'), 'silhouette wireframes');
  assert.ok(src.includes('GOD_TOWER_SPOTS.map'), 'tower silhouettes');
  assert.ok(src.includes('s.scale * 1.15'), 'plates readable but still tiny');
  assert.ok(read('components/nano/NanoProgressOverlay.jsx').includes('ASSEMBLING OLYMPUS'), 'progress readout');
  assert.ok(src.includes('window.__olympusNano.progress = progress'), 'progress clock published');
});

test('heavy hub vista defers in staggered tiers until after assembly', () => {
  const src = read('components/HomeScene.jsx');
  assert.ok(src.includes('heavyTier'), 'tier state exists');
  assert.ok(src.includes("hubLite ? [1, 1]"), 'lite DPR 1');
  assert.ok(src.includes("[1, 1.5]"), 'freeroam DPR cap lowered');
  assert.ok(src.includes('NanoProgressOverlay'), 'progress overlay mounted');
  for (const heavy of ['<TextureProvider', '<ShipsDock', '<UserPlanets', '<BackdropPlanets', '<AsteroidField', '<HubTieFlight']) {
    const idx = src.indexOf(heavy);
    assert.ok(idx > 0, `${heavy} present`);
    assert.ok(src.slice(Math.max(0, idx - 120), idx).includes('heavyTier >='), `${heavy} tier-gated`);
  }
});

test('reload loop guard skips intro on repeated boots, never reloads', () => {
  const src = read('app/page.jsx');
  assert.ok(src.includes('recordHubBoot'), 'localStorage boot guard wired');
  assert.ok(src.includes('markHubStable'), 'stable freeroam clears the count');
  assert.ok(!src.includes('location.reload'), 'guard never reloads');
  assert.ok(!src.includes('olympus:hub-boots'), 'sessionStorage latch retired');
});

test('christmas tree no longer flashes white at spawn', () => {
  const tree = read('lib/seasonal/tree.js');
  assert.ok(tree.includes('vertexColors: false'), 'snow vertex colours off — map multiplies, they washed white');
  assert.ok(tree.includes('ramp * 0.35'), 'foliage emissive capped under the glow ramp');
  const wraps = read('lib/hub/wraps.js');
  const row = wraps.split('\n').find((l) => l.includes("'tree-foliage'"));
  assert.ok(row && row.includes('emissiveIntensity: 0.35'), 'foliage emissive gentler');
});

test('mars-2 mute orb toggles the persisted house FX setting', () => {
  const src = read('app/mars-2/page.jsx');
  assert.ok(src.includes('setFxEnabled(!isFxEnabled())'), 'house mute pattern');
  assert.ok(src.includes('eng.setMuted(m)'), 'engine master follows');
  assert.ok(src.includes('Mute Mars 2 sounds'), 'mute orb labelled');
  assert.ok(src.includes('MUTED'), 'muted state word in orb');
});

test('mars-2 loads in walk mode, fullscreen by default', () => {
  const src = read('app/mars-2/page.jsx');
  assert.ok(src.includes('useState("walk")'), 'walk is the automatic load-in');
  assert.ok(src.includes('const [fullscreen, setFullscreen] = useState(true)'), 'fullscreen default');
  assert.ok(src.includes('requestFullscreen'), 'best-effort native fullscreen on first tap');
});

test('earth-2 BASE orb spawns to base from chamber or walking', () => {
  const src = read('app/earth-2/page.jsx');
  assert.ok(src.includes("canReturn: () => gate === 'open'"), 'BASE shows once gate open');
  assert.ok(src.includes('setTravelSpawn({ x: pose.x, z: pose.z'), 'chamber spawn-to-base');
  const shell = read('components/world/WorldPersistence.jsx');
  assert.ok(shell.includes('fn="home"'), 'hub home orb icon');
  assert.ok(shell.includes('<OrbLabel>BASE</OrbLabel>'), 'labelled BASE');
});
