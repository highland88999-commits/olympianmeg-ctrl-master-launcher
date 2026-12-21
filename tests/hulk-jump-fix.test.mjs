// Hulk jump-flip / invisible dragons+T-Rex / duplicate JUMP /
// weapon slab / label overlap (Merlin Dec 21 2026 footage).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DRAGON_SENTINEL_ROSTER } from '../lib/sentinels/dragon-sentinels.js';
import { companionRenderLengthM, babyModelPath } from '../lib/earth2/breeding.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const engine = read('app/skyscraper/components/NexusEngine.jsx');

function glbExtensions(rel) {
  const buf = fs.readFileSync(path.join(ROOT, 'public', rel.replace(/^\//, '')));
  assert.equal(buf.toString('ascii', 0, 4), 'glTF', `${rel} is a real GLB`);
  const len = buf.readUInt32LE(12);
  const json = JSON.parse(buf.toString('utf8', 20, 20 + len));
  return json.extensionsUsed || [];
}

test('both tower GLB loaders carry the MeshoptDecoder', () => {
  const loaders = engine.match(/setMeshoptDecoder\(MeshoptDecoder\)/g) || [];
  assert.equal(loaders.length, 2, 'dragon + companion loaders');
  assert.ok(!engine.includes('new GLTFLoader().load('), 'no decoder-less load');
});

test('sentinel dragons are the actual Mordor GLBs, meshopt-compressed', () => {
  for (const d of DRAGON_SENTINEL_ROSTER) {
    assert.match(d.model, /^\/models\/middle-earth\/(dragon|fell-beast)\.glb$/);
    assert.ok(glbExtensions(d.model).includes('EXT_meshopt_compression'), d.model);
    assert.ok(d.scale >= 2.2, 'visible scale');
  }
  const lifts = DRAGON_SENTINEL_ROSTER.map((d) => d.labelLift);
  assert.equal(new Set(lifts).size, lifts.length, 'label lifts staggered, never stacked');
});

test('companion T-Rex/raptor baby GLBs exist; size law 1.0m / 1.5m', () => {
  assert.ok(glbExtensions(babyModelPath('tyrannosaurus')).length >= 0);
  assert.ok(fs.existsSync(path.join(ROOT, 'public', babyModelPath('velociraptor'))));
  assert.equal(companionRenderLengthM(1, 12.3, 'tyrannosaurus-rex'), 1.0);
  assert.equal(companionRenderLengthM(1, 2, 'velociraptor'), 1.5);
  assert.ok(engine.includes('babyModelPath(name)'), 'tower loader tries baby GLB first');
});

test('no Euler channel writes on the quaternion-slerped avatar group', () => {
  assert.ok(!/avatarWalkingRef\.current\.rotation\./.test(engine),
    'rotation.z write flips Hulk upside-down at heading ~pi');
  assert.ok(engine.includes('strikeRollRef'), 'strike roll rides the gait group');
  assert.ok(engine.includes("hopRef.current.y > 0.05 ? 'idle'"), 'airborne driver pose idles');
});

test('weapon is shaped per class, never a plain slab', () => {
  assert.ok(!engine.includes('boxGeometry args={[0.09, 0.95, 0.09]}'), 'gold slab gone');
  assert.ok(!engine.includes('boxGeometry args={[0.08, 0.9, 0.08]}'), 'white slab gone');
  for (const v of ['blade', 'saber', 'firearm', 'native', 'bow', 'blunt']) {
    assert.ok(engine.includes(`name="${v}"`), `variant ${v}`);
  }
});

test('exactly one JUMP orb in the tower', () => {
  const page = read('app/skyscraper/page.jsx');
  assert.ok(page.includes('showJump={false}'), 'combat cluster JUMP suppressed');
  assert.ok(page.includes('onJump={animState'), 'ControlsCore owns the one JUMP');
  const combat = read('components/combat/AttackOrbCombat.jsx');
  assert.ok(combat.includes('showJump = true'), 'other realms keep combat JUMP by default');
  assert.ok(combat.includes('{showJump && ('), 'JUMP orb gated');
});
