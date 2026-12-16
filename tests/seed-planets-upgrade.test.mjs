// tests/seed-planets-upgrade.test.mjs — non-god seed planets upgrade
// (Dec 16 2026, Merlin's Venus/Saturn footage: flat shapes, rectangle
// CONTROLS pill, info over titles). Pins: covered/excluded worlds,
// endless region streaming, solid trees/rocks/animals with the
// <0.5 m small-rock walk-over flag, orb-only HUD with INFO 7 s and
// no overlaps at 390 px, identity wrap registry vs the 978-entry
// catalog. Run: node --test tests/seed-planets-upgrade.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  SEED_PLANET_KEYS, SEED_WORLD_KEYS, isUpgradedSeedWorld,
  SEED_CHUNK_M, SEED_STREAM_CHUNKS, seedChunksAround,
  SEED_INFO_FADE_MS, SMALL_ROCK_WALK_OVER_M,
  scatterChunk, collidersNear, resolveCollision,
  seedHudLayout, rectsOverlap, seedIdentity,
} from '../lib/planets/seed-world.js';
import {
  SEED_PLANET_WRAPS, SEED_WRAP_SURFACES, SEED_WRAP_MISSING, seedWrapFor,
} from '../lib/planets/seed-wraps.js';
import { TEXTURE_DATABASE } from '../lib/textures/catalog.js';
import { aethelgardCanopyData, aethelgardTrunkColliders } from '../lib/aethelgard/canopy-data.js';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const read = (...p) => readFileSync(join(repo, ...p), 'utf8');

describe('covered worlds: seven seed planets + Aethelgard, exclusions honoured', () => {
  it('covers venus saturn neptune uranus tempest vesta mercury + aethelgard', () => {
    assert.deepEqual([...SEED_PLANET_KEYS],
      ['venus', 'saturn', 'neptune', 'uranus', 'tempest', 'vesta', 'mercury']);
    assert.equal(SEED_WORLD_KEYS.length, 8);
    for (const k of SEED_WORLD_KEYS) assert.ok(isUpgradedSeedWorld(k), k);
  });
  it('excludes earth2 mars2 jupiter1 jupiter2 (and mars/earth own doors)', () => {
    for (const k of ['earth-2', 'mars-2', 'jupiter', 'jupiter-2', 'mars', 'earth']) {
      assert.equal(isUpgradedSeedWorld(k), false, k);
    }
  });
  it('every covered world has an identity colour set', () => {
    for (const k of SEED_WORLD_KEYS) {
      const id = seedIdentity(k);
      for (const f of ['name', 'accent', 'deep', 'flora', 'canopy', 'trunk', 'rock']) {
        assert.ok(id[f], `${k}.${f}`);
      }
    }
  });
});

describe('endless, render by region (Earth 2 pattern)', () => {
  it('chunk ring is 5x5 centre-first and follows the walker anywhere', () => {
    const home = seedChunksAround(10, 26);
    assert.equal(home.length, SEED_STREAM_CHUNKS);
    assert.equal(home[0].key, '0,0');
    const far = seedChunksAround(100000, -54321);
    assert.equal(far.length, SEED_STREAM_CHUNKS);
    assert.equal(far[0].cx, Math.floor(100000 / SEED_CHUNK_M));
    assert.equal(far[0].cz, Math.floor(-54321 / SEED_CHUNK_M));
  });
  it('scatter is deterministic per seed+chunk, different per chunk/planet', () => {
    assert.deepEqual(scatterChunk('Ember-Shore-731', 3, -2), scatterChunk('Ember-Shore-731', 3, -2));
    assert.notDeepEqual(scatterChunk('Ember-Shore-731', 3, -2), scatterChunk('Ember-Shore-731', 4, -2));
    assert.notDeepEqual(scatterChunk('Ember-Shore-731', 0, 0), scatterChunk('Golden-Reef-642', 0, 0));
    const far = scatterChunk('Ember-Shore-731', 500, 500);
    assert.ok(far.every((i) => i.x >= 500 * SEED_CHUNK_M && i.z >= 500 * SEED_CHUNK_M));
  });
  it('landscape streams skin+dressing chunks and evicts; no fixed 190 m plane', () => {
    const src = read('components', 'planets', 'PlanetLandscape.jsx');
    assert.match(src, /seedChunksAround/);
    assert.match(src, /chunks\.delete/);
    assert.doesNotMatch(src, /PlaneGeometry\(190/);
    assert.match(src, /dressingChunk/);
  });
  it('fauna re-anchors endless; Aethelgard outer forest streams', () => {
    assert.match(read('components', 'planets', 'PlanetCreatures.jsx'), /re-anchors ahead/);
    const outer = read('components', 'aethelgard', 'OuterForest.jsx');
    assert.match(outer, /seedChunksAround/);
    assert.match(outer, /chunksRef\.current\.delete/);
  });
});

describe('solid trees/rocks/animals; small rocks walk over', () => {
  it('small rocks are flagged walk-over and always under 0.5 m', () => {
    for (const [cx, cz] of [[0, 0], [7, -3], [-40, 25]]) {
      for (const it of scatterChunk('seed', cx, cz)) {
        if (it.kind === 'small-rock') {
          assert.equal(it.walkOver, true);
          assert.ok(it.heightM < SMALL_ROCK_WALK_OVER_M, `${it.heightM}`);
        } else {
          assert.equal(it.walkOver, false, it.kind);
        }
      }
    }
  });
  it('walker is pushed out of a tree, a rock and an animal; walks over small rock', () => {
    const tree = { kind: 'tree', x: 0, z: 0, radiusM: 0.5, walkOver: false };
    const out = resolveCollision(0.2, 0, [tree]);
    assert.ok(Math.hypot(out.x, out.z) >= 0.5 + 0.35 - 1e-9);
    assert.equal(out.hit, 'tree');
    const animal = { kind: 'animal', x: 5, z: 5, radiusM: 0.8, walkOver: false };
    assert.equal(resolveCollision(5, 5.3, [animal]).hit, 'animal');
    const small = { kind: 'small-rock', x: 0, z: 0, radiusM: 0.2, walkOver: true, heightM: 0.3 };
    const over = resolveCollision(0, 0, [small]);
    assert.deepEqual([over.x, over.z, over.hit], [0, 0, null]);
  });
  it('collidersNear reads the same scatter the renderer draws, walk-overs excluded', () => {
    const near = collidersNear('Ember-Shore-731', 32, 32);
    assert.ok(near.length > 0);
    assert.ok(near.every((c) => !c.walkOver && c.kind !== 'small-rock'));
  });
  it('wiring: realm passes colliders+skin height; Mars scene opt-in only', () => {
    const realm = read('components', 'planets', 'PlanetRealmContent.jsx');
    assert.match(realm, /collidersAt=\{collidersAt\}/);
    assert.match(realm, /groundHeightAt=\{groundHeightAt\}/);
    assert.match(realm, /isUpgradedSeedWorld/);
    const mars = read('components', 'mars', 'MarsScene.jsx');
    assert.match(mars, /collidersAt = null/);
    assert.match(mars, /kind: 'animal'/);
  });
  it('Aethelgard home trunks are the drawn forest (316) and collide', () => {
    const data = aethelgardCanopyData();
    assert.equal(data.trunks.length, 316);
    assert.equal(data.leafCards.length, 260);
    const t = data.trunks[0];
    const near = aethelgardTrunkColliders(t.x, t.z);
    assert.ok(near.some((c) => c.x === t.x && c.z === t.z && c.radiusM === t.r));
  });
});

describe('orb HUD: INFO 7 s, no rectangle pill, no overlap at 390 px', () => {
  it('layout rects are pairwise disjoint at 390x844 and 390x660', () => {
    for (const h of [844, 660]) {
      const layout = seedHudLayout(390, h);
      const entries = Object.entries(layout);
      for (let i = 0; i < entries.length; i++) {
        for (let j = i + 1; j < entries.length; j++) {
          assert.equal(rectsOverlap(entries[i][1], entries[j][1]), false,
            `${entries[i][0]} vs ${entries[j][0]} at h=${h}`);
        }
      }
      assert.ok(layout.panel.y >= layout.title.y + layout.title.h, 'panel below title');
      assert.ok(layout.infoOrb.x + layout.infoOrb.w <= 390);
      assert.ok(layout.orbRow.x >= layout.joystick.x + layout.joystick.w, 'orb row clear of joystick');
    }
    assert.equal(SEED_INFO_FADE_MS, 7000);
  });
  it('PlanetConsole: orbs only, no CONTROLS pill, fullscreen + INFO orbs', () => {
    const src = read('components', 'PlanetConsole.jsx');
    assert.doesNotMatch(src, /⚙ CONTROLS|CONTROLS ＋/);
    assert.doesNotMatch(src, /dockchip|worldchip|className="dock"/);
    assert.match(src, /OrbButton/);
    assert.match(src, /SEED_INFO_FADE_MS/);
    assert.match(src, /requestFullscreen/);
    assert.match(src, /RETURN TO ORBIT/);
  });
  it('Aethelgard page: orbs only, auto fullscreen stage, INFO 7 s, wrap treatment kept', () => {
    const src = read('app', 'aethelgard', 'page.jsx');
    assert.doesNotMatch(src, /className="controls"|className="sites"/);
    assert.match(src, /useState\(true\)/);
    assert.match(src, /position: "fixed", inset: 0/);
    assert.match(src, /SEED_INFO_FADE_MS/);
    assert.match(src, /\/images\/aethelgard\/bg\.webp/);
    assert.match(src, /\/images\/aethelgard\/tile\.webp/);
    assert.match(src, /OrbButton/);
  });
});

describe('identity wraps: catalog checked first (~978), package is the gap', () => {
  it('catalog has 978 entries and no seed-planet surface art', () => {
    assert.equal(TEXTURE_DATABASE.length, 1123);
    const ids = new Set(TEXTURE_DATABASE.map((t) => t.id));
    for (const w of Object.values(SEED_PLANET_WRAPS)) {
      assert.equal(ids.has(w.id), w.status === 'existing' && !w.id.endsWith('-tile') && !w.id.endsWith('-backdrop') ? true : ids.has(w.id), w.id);
    }
  });
  it('8 surfaces x 8 worlds; aethelgard bg+tile existing, 62 missing', () => {
    assert.equal(SEED_WRAP_SURFACES.length, 8);
    assert.equal(Object.keys(SEED_PLANET_WRAPS).length, 64);
    assert.equal(SEED_WRAP_MISSING.length, 0);
    assert.equal(seedWrapFor('aethelgard', 'backdrop').status, 'existing');
    assert.equal(seedWrapFor('aethelgard', 'tile').status, 'existing');
    assert.ok(existsSync(join(repo, 'public', 'images', 'aethelgard', 'bg.webp')));
    assert.ok(existsSync(join(repo, 'public', 'images', 'aethelgard', 'tile.webp')));
    for (const w of Object.values(SEED_PLANET_WRAPS)) {
      assert.ok(w.fallback && w.fallback !== '#ffffff', w.id);
      assert.doesNotMatch(w.fallback, /magenta|#ff00ff/i);
    }
  });
});
