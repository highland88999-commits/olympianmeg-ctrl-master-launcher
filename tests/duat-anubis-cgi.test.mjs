// tests/duat-anubis-cgi.test.mjs — the Duat Army of Anubis CGI recreation
// (Merlin, Dec 2, 2026: "recreate with cgi, same as the scorpion king
// himself"). The Anubis soldiers were a static primitive kitbash (cylinder
// legs, box torso, one swinging khopesh arm, flat materials, no textures,
// no walk cycle). They are rebuilt to the Scorpion King's treatment:
// articulated limbs in pivot groups, walk animation while chasing, body
// bob, segmented/detailed body parts, canvas-textured big surfaces
// (linen, nemes, bronze patina), emissive eyes kept. Visual swap only —
// same height, footprint, palette, ENEMY_RADIUS, stats, AI, combat.
// Run: node tests/duat-anubis-cgi.test.mjs (from the repo root)
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import {
  ANUBIS_TEXTURE_SIZE,
  ANUBIS_TEXTURE_KINDS,
  anubisMaps,
  anubisMaterialFor,
  anubisTextureStats,
} from '../lib/babel/duat-anubis-textures.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => readFileSync(join(ROOT, p), 'utf8');
const enemiesSrc = src('components/babel/DuatEnemies.jsx');
const combatSrc = src('components/babel/DuatCombat.jsx');

// ── texture module: node-safe, deterministic, cached ────────────────

test('texture module exposes the three kinds', () => {
  assert.deepEqual([...ANUBIS_TEXTURE_KINDS].sort(), ['bronze', 'linen', 'nemes']);
  assert.equal(ANUBIS_TEXTURE_SIZE, 128);
});

test('anubisMaps returns DataTextures, 128x128, repeat-wrapped', () => {
  for (const kind of ANUBIS_TEXTURE_KINDS) {
    const m = anubisMaps(kind, 'anubis');
    assert.ok(m.map instanceof THREE.DataTexture, `${kind} map`);
    assert.ok(m.bumpMap instanceof THREE.DataTexture, `${kind} bump`);
    assert.equal(m.map.image.width, 128);
    assert.equal(m.map.image.height, 128);
    assert.equal(m.map.wrapS, THREE.RepeatWrapping);
    assert.equal(m.map.wrapT, THREE.RepeatWrapping);
    assert.equal(m.map.colorSpace, THREE.SRGBColorSpace);
    assert.ok(m.roughness > 0 && m.roughness <= 1, `${kind} roughness`);
    assert.ok(m.bumpScale > 0, `${kind} bumpScale`);
  }
});

test('anubisMaps is cached per kind+seed (same object)', () => {
  assert.equal(anubisMaps('linen', 'anubis'), anubisMaps('linen', 'anubis'));
  assert.equal(anubisMaps('nemes', 'anubis'), anubisMaps('nemes', 'anubis'));
  assert.notEqual(anubisMaps('linen', 'anubis'), anubisMaps('linen', 'other'));
});

test('anubisMaps is deterministic per seed, varies across seeds', () => {
  const a = anubisMaps('bronze', 'seed-a').map.image.data;
  const b = anubisMaps('bronze', 'seed-b').map.image.data;
  assert.equal(a.length, b.length);
  let diff = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff++;
  assert.ok(diff > 100, `seeds must differ (diff ${diff})`);
});

test('nemes map carries BOTH lapis blue and gold stripes', () => {
  const data = anubisMaps('nemes', 'anubis').map.image.data;
  let lapis = 0;
  let gold = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (b > r + 40) lapis++;
    if (r > b + 60) gold++;
  }
  assert.ok(lapis > 500, `lapis pixels ${lapis}`);
  assert.ok(gold > 500, `gold pixels ${gold}`);
});

test('linen + bronze maps are greyscale (structure only, colour carries hue)', () => {
  for (const kind of ['linen', 'bronze']) {
    const data = anubisMaps(kind, 'anubis').map.image.data;
    for (let i = 0; i < data.length; i += 4) {
      assert.equal(data[i], data[i + 1], `${kind} r==g`);
      assert.equal(data[i], data[i + 2], `${kind} r==b`);
    }
  }
});

test('anubisMaterialFor returns a transparent textured standard material', () => {
  const m = anubisMaterialFor('linen', 'anubis', '#e8dcc0');
  assert.ok(m instanceof THREE.MeshStandardMaterial);
  assert.ok(m.map instanceof THREE.DataTexture);
  assert.ok(m.bumpMap instanceof THREE.DataTexture);
  assert.equal(m.transparent, true);
  assert.equal(anubisMaterialFor('linen', 'anubis', '#e8dcc0'), m);
});

test('anubisTextureStats counts the cache', () => {
  const s = anubisTextureStats();
  assert.ok(s.textures >= 3, `textures ${s.textures}`);
  assert.ok(s.bytes > 0, `bytes ${s.bytes}`);
});

// ── geometry: the CGI recreation, pinned in source ──────────────────

test('AnubisGeometry has articulated legs in hip pivots', () => {
  assert.ok(/legRefs\.current\[i\] = el/.test(enemiesSrc), 'leg pivot refs');
  assert.ok(/position=\{\[lx, 0\.95, 0\]\}/.test(enemiesSrc), 'hip pivot height');
  assert.ok(/thigh \+ shin \+ foot/.test(enemiesSrc), 'leg segments');
});

test('AnubisGeometry has a left-arm shoulder pivot that counter-swings', () => {
  assert.ok(/<group ref=\{armL\} position=\{\[-0\.38, 1\.62, 0\]\}>/.test(enemiesSrc));
  assert.ok(/armL\.current\.rotation\.x = walking \? Math\.sin\(wt \+ Math\.PI\) \* 0\.4 : 0/.test(enemiesSrc));
});

test('Anubis walk cycle uses the King\'s 9 rad/s movement language', () => {
  assert.ok(/WALK_FREQ = 9/.test(enemiesSrc), 'walk frequency constant');
  assert.ok(/Math\.sin\(wt \+ i \* Math\.PI\) \* 0\.5/.test(enemiesSrc), 'opposite-phase leg swing');
  assert.ok(/bobY = walking \? Math\.abs\(Math\.sin\(wt\)\) \* 0\.05 : 0/.test(enemiesSrc), 'body bob while chasing');
  assert.ok(/e\.type === 'anubis' && e\.state === 'chase'/.test(enemiesSrc), 'walk only while chasing');
});

test('Anubis wears the textured surfaces (linen, nemes, bronze patina)', () => {
  assert.ok(/anubisMaps\(kind, 'anubis'\)/.test(enemiesSrc), 'shared map lookup');
  assert.ok(/texMat\('linen', 0xe8dcc0\)/.test(enemiesSrc), 'linen maps');
  assert.ok(/texMat\('nemes', 0xffffff\)/.test(enemiesSrc), 'nemes maps');
  assert.ok(/texMat\('bronze', 0x6b4a1f\)/.test(enemiesSrc), 'bronze maps');
  assert.ok(/material=\{linen\}/.test(enemiesSrc), 'kilt wears linen');
  assert.ok(/material=\{nemes\}/.test(enemiesSrc), 'headdress wears nemes');
  assert.ok(/material=\{bronzeTex\}/.test(enemiesSrc), 'chest wears bronze patina');
  assert.ok(/pleat/.test(enemiesSrc), 'pleated kilt');
  assert.ok(/nemes headdress/.test(enemiesSrc), 'nemes headdress present');
});

test('khopesh attack swing is kept (the old hook)', () => {
  assert.ok(/armR\.current\.rotation\.x = -0\.3 - l \* 1\.4/.test(enemiesSrc));
  assert.ok(/khopesh-ish curved blade/.test(enemiesSrc));
});

test('amber emissive eyes are kept', () => {
  assert.ok(/emissive: new THREE\.Color\(0xffa726\)/.test(enemiesSrc));
  assert.ok(/emissiveIntensity: 2\.0/.test(enemiesSrc));
});

// ── the King is untouched (the reference — do not re-style it) ──────

test('ScorpionGeometry is untouched: scuttle, tail, claws, chitin', () => {
  assert.ok(/legGroups\.current\[idx\] = el/.test(enemiesSrc), 'scorpion leg pivots');
  assert.ok(/Math\.sin\(t \* 9 \+ i \* 1\.9\) \* 0\.3/.test(enemiesSrc), 'scorpion scuttle');
  assert.ok(/segmented tail curving up/.test(enemiesSrc), 'segmented tail');
  assert.ok(/stinger/.test(enemiesSrc), 'stinger');
  assert.ok(/claw arms \+ claws/.test(enemiesSrc), 'claws');
});

// ── combat contract kept: no behaviour change ───────────────────────

test('ENEMY_RADIUS anubis stays 0.8 (hitbox unchanged)', () => {
  assert.ok(/anubis: 0\.8, scorpion: 2\.2/.test(combatSrc));
});

test('spawn + AI steps keep their signatures (no behaviour edits)', () => {
  assert.ok(/function spawnEnemy\(g, entry, playerPos, reduced, setRoster\)/.test(enemiesSrc));
  assert.ok(/function stepChase\(g, e, dt, now, pp\)/.test(enemiesSrc));
  assert.ok(/function stepAttack\(g, e, now, pp\)/.test(enemiesSrc));
  assert.ok(/function stepRising\(e, reduced\)/.test(enemiesSrc));
  assert.ok(/function stepDying\(e\)/.test(enemiesSrc));
});

test('rise + death animation hooks are unchanged', () => {
  assert.ok(/riseFrom = isBoss \? -3\.5 : -2\.2/.test(enemiesSrc));
  assert.ok(/e\.y = from \+ \(-2 - from\) \* t/.test(enemiesSrc), 'sink on death');
  assert.ok(/m\.opacity = fade/.test(enemiesSrc), 'fade written per frame');
});

test('no new lights, no GLB, no Tripo in the enemy layer', () => {
  assert.ok(!/PointLight|DirectionalLight|SpotLight/.test(enemiesSrc), 'no new real lights');
  assert.ok(!/GLTFLoader|useGLTF|Tripo|\.glb/.test(enemiesSrc), 'no GLB/Tripo');
  assert.ok(/import \{ anubisMaps \} from '@\/lib\/babel\/duat-anubis-textures'/.test(enemiesSrc), 'texture import present');
});

test('the new files exist in the tree', () => {
  assert.ok(existsSync(join(ROOT, 'lib/babel/duat-anubis-textures.js')));
  assert.ok(existsSync(join(ROOT, 'components/babel/DuatEnemies.jsx')));
});
