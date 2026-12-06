// tests/mars2-space-round.test.mjs
// MARS 2 SPACE + EARTH 2 CAMERA ROUND (Merlin, Dec 2, 2026 — from his
// 125 s orb-spaceship phone video + a frost texture image).
//
//   1. The ring around the sphere craft wears the frost wrap
//      (the database entry fortress-crystal-frost — his sent image
//      IS that photograph, so no duplicate entry).
//   2. The planets outside Mars 2 wear their APPROPRIATE wraps:
//      the procedural maps were already there, but the space layer
//      showed them through a standard material + flat emissive
//      tint — at night the lit term died and only the uniform
//      emissive showed, so every planet read as a flat tinted
//      disc (Jupiter plain tan, no bands, in his video). The
//      space planets now wear their maps UNLIT, the way the Moon
//      photo and the sun/moon bodies already do in this file.
//      Jupiter keeps its Great Red Spot overlay; Saturn's rings
//      wear a banded wrap; Venus/Uranus/Neptune/Saturn get
//      softened bands (Jupiter's hard bands are wrong on a
//      featureless cream Venus or a nearly featureless Uranus).
//   3. Click a planet to enter: Earth/Moon/Jupiter (worlds exist)
//      navigate as before; the five world-less planets now take
//      a VISIT pull — the orb flies to a hover just off the
//      surface and faces the planet, instead of doing nothing.
//   4. The Earth 2 "ricochet camera" is a DIAGNOSIS, not a code
//      change in this round (see STATE.md): no such behaviour
//      exists by name; the one fly-back is the drive-look
//      ease-back, which IS Merlin's Nov 3 camera rule — its
//      removal waits on his word.
// Run: node --test tests/mars2-space-round.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';

import {
  planetMaps, PLANET_TEXTURE_SIZE,
  saturnRingTexture,
  spotSwirlTexture, spotAnchorOnSphere, GREAT_RED_SPOT_UV,
} from '../lib/planet-cgi/textures.js';
import {
  SOLAR_PLANETS, SOLAR_PLANET_PULL_STOP_M, SOLAR_PLANET_VISIT_CLEARANCE_M,
  solarPlanetPositions, solarPlanetTriggerRadiusM, pullTargetFor,
} from '../lib/mars2/space.js';
import { TEXTURE_DATABASE, textureById } from '../lib/textures/catalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(repo, p), 'utf8');

const colVar = (tex, x) => {
  const d = tex.image.data;
  const W = PLANET_TEXTURE_SIZE;
  let lo = 255;
  let hi = 0;
  for (let y = 0; y < W; y++) {
    const v = d[(y * W + x) * 4];
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return hi - lo;
};
const meanRgb = (tex) => {
  const d = tex.image.data;
  let r = 0;
  let g = 0;
  let b = 0;
  const n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) {
    r += d[i];
    g += d[i + 1];
    b += d[i + 2];
  }
  return [r / n, g / n, b / n];
};

describe('mars-2 space round: softened gas-giant bands', () => {
  it('softBands 0 is byte-identical to no opt (the default never changes)', () => {
    const plain = planetMaps('gasGiant', 'soft-default');
    const zero = planetMaps('gasGiant', 'soft-default', { softBands: 0 });
    assert.equal(plain, zero, 'softBands 0 shares the plain cache key');
  });

  it('softBands flattens the bands toward the band mean, keeps the hue', () => {
    const plain = planetMaps('gasGiant', 'soft-venus').map;
    const soft = planetMaps('gasGiant', 'soft-venus', { softBands: 0.9 }).map;
    assert.notEqual(plain, soft, 'softened is a different map');
    const plainVar = colVar(plain, 40);
    const softVar = colVar(soft, 40);
    assert.ok(plainVar > 30, `plain bands vary down a column (${plainVar})`);
    assert.ok(softVar < plainVar * 0.5, `softened varies far less (${softVar} vs ${plainVar})`);
    assert.ok(softVar > 0, 'softened is not flat — some banding survives');
    const [pr, pg, pb] = meanRgb(plain);
    const [sr, sg, sb] = meanRgb(soft);
    assert.ok(Math.abs(pr - sr) < 15 && Math.abs(pg - sg) < 15 && Math.abs(pb - sb) < 15,
      `softening keeps the mean hue (${[pr, pg, pb].map(Math.round)} vs ${[sr, sg, sb].map(Math.round)})`);
  });

  it('softBands only touches gas giants — other families are byte-identical', () => {
    const plain = planetMaps('earthLike', 'soft-earth').map;
    const soft = planetMaps('earthLike', 'soft-earth', { softBands: 0.9 }).map;
    assert.deepEqual(
      Array.from(plain.image.data.slice(0, 4096)),
      Array.from(soft.image.data.slice(0, 4096)),
      'earthLike ignores softBands',
    );
  });

  it('each solar planet carries its band softness; routes are unchanged', () => {
    const soft = Object.fromEntries(SOLAR_PLANETS.map((p) => [p.key, p.bandSoftness ?? 0]));
    assert.deepEqual(soft, {
      earth: 0, moon: 0, jupiter: 0, venus: 0.85,
      mercury: 0, saturn: 0.35, uranus: 0.9, neptune: 0.55,
    });
    assert.deepEqual(
      Object.fromEntries(SOLAR_PLANETS.filter((p) => p.route).map((p) => [p.key, p.route])),
      { earth: '/earth-2', moon: '/moon', jupiter: '/jupiter-2' },
      'destinations unchanged — visits add no routes',
    );
  });
});

describe('mars-2 space round: Saturn ring wrap', () => {
  it('saturnRingTexture is a cached 256x256 banded disc with a translucent gap', () => {
    const a = saturnRingTexture();
    const b = saturnRingTexture();
    assert.equal(a, b, 'cached');
    assert.ok(a instanceof THREE.DataTexture);
    assert.equal(a.image.width, 256);
    assert.equal(a.image.height, 256);
    const d = a.image.data;
    // Corners sit outside the disc: transparent.
    assert.equal(d[3], 0, 'corner transparent');
    let opaque = 0;
    let gap = 0;
    let transparent = 0;
    for (let i = 3; i < d.length; i += 4) {
      if (d[i] === 255) opaque++;
      else if (d[i] === 0) transparent++;
      else gap++;
    }
    assert.ok(opaque > 0, 'pale-gold bands are opaque');
    assert.ok(gap > 0, 'the Cassini gap is translucent, not a hole');
    assert.ok(transparent > 0, 'inside the hole is transparent');
    // Opaque pixels are pale gold, never grey or blue.
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] !== 255) continue;
      assert.ok(d[i] > 180 && d[i + 1] > 150 && d[i + 2] > 90, 'band pixel is pale gold');
      assert.ok(d[i] >= d[i + 1] && d[i + 1] >= d[i + 2], 'gold runs r >= g >= b');
    }
  });
});

describe('mars-2 space round: Jupiter Great Red Spot anchor', () => {
  it('the spot sits on the sphere at its UV, lifted clear of the surface', () => {
    const jupiter = SOLAR_PLANETS.find((p) => p.key === 'jupiter');
    const anchor = spotAnchorOnSphere(GREAT_RED_SPOT_UV, jupiter.radiusM, 0.6);
    const r = Math.hypot(anchor.position.x, anchor.position.y, anchor.position.z);
    assert.ok(Math.abs(r - (jupiter.radiusM + 0.6)) < 1e-6, 'anchor rides radius + lift');
    assert.ok(Math.abs(Math.hypot(anchor.normal.x, anchor.normal.y, anchor.normal.z) - 1) < 1e-6, 'normal is unit');
    const q = anchor.quaternion;
    assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) < 1e-6, 'quaternion is unit');
    const tex = spotSwirlTexture();
    assert.equal(tex.image.width, 128);
  });
});

describe('mars-2 space round: click a planet to visit', () => {
  it('the visit hover sits outside the fly-into trigger, so it does not re-fire', () => {
    assert.equal(SOLAR_PLANET_VISIT_CLEARANCE_M, 8);
    for (const p of solarPlanetPositions()) {
      if (p.route) continue;
      assert.ok(p.radiusM + SOLAR_PLANET_VISIT_CLEARANCE_M > solarPlanetTriggerRadiusM(p),
        `${p.key}: hover at radius + 8, trigger at radius + 4`);
      const from = { x: p.pos.x + 100, y: p.pos.y, z: p.pos.z };
      const target = pullTargetFor(p.pos, from, p.radiusM + SOLAR_PLANET_VISIT_CLEARANCE_M);
      const d = Math.hypot(target.x - p.pos.x, target.y - p.pos.y, target.z - p.pos.z);
      assert.ok(Math.abs(d - (p.radiusM + SOLAR_PLANET_VISIT_CLEARANCE_M)) < 1e-6,
        `${p.key}: pull stops radius + 8 from the centre`);
    }
    // The destination pull still stops 4 short of the centre (screen full of planet).
    assert.equal(SOLAR_PLANET_PULL_STOP_M, 4);
  });
});

describe('mars-2 space round: wiring in Mars2Space.jsx', () => {
  it('the ring wears the frost wrap; the planets wear unlit maps; the spot + ring maps are wired', () => {
    const space = read('components/mars2/Mars2Space.jsx');
    // The ring (small fix): the database frost image, mirrored edges.
    assert.match(space, /CRYSTAL_FROST_IMAGE/, 'ring wears the catalog frost image');
    assert.match(space, /MirroredRepeatWrapping/, 'standing wrap rule: mirrored in every edge');
    assert.match(space, /torusGeometry/, 'the ring is still the torus');
    // The planets: unlit maps, never the standard material + emissive wash.
    assert.match(space, /planetMaps/, 'planets wear their procedural maps');
    assert.match(space, /MeshBasicMaterial/, 'unlit — the wrap reads at night');
    assert.ok(!space.includes('materialForPlanet'), 'no shared standard material on the space planets');
    assert.ok(!space.includes('emissiveIntensity'), 'no flat emissive wash on the space planets');
    // Jupiter's spot + Saturn's banded rings.
    assert.match(space, /spotSwirlTexture/, 'Jupiter wears its Great Red Spot');
    assert.match(space, /spotAnchorOnSphere/, 'the spot sits at its UV on the sphere');
    assert.match(space, /saturnRingTexture/, 'Saturn wears banded rings');
    // Click-to-enter: every planet is tappable, visits carry the ship.
    assert.match(space, /SOLAR_PLANET_VISIT_CLEARANCE_M/, 'visit hover clearance is named');
    assert.match(space, /shipRef/, 'the space layer can carry the ship on a visit pull');
    assert.ok(!space.includes('recenterLookOffset'), 'the gaze holds — no ease-back on release (Merlin Dec 6: look stays where left)');
    assert.match(space, /clampLookPitch/, 'the look runs to the hub ±84° pitch');
    assert.match(space, /applyLookOffset/, 'the pull steers orientation with the user look');
    const scene = read('components/mars2/Mars2Scene.jsx');
    assert.match(scene, /<Mars2SpaceBodies[^>]*shipRef=\{shipRef\}/, 'the scene threads the ship ref into the space layer');
  });

  it('the frost image is the database entry — no duplicate', () => {
    const entry = textureById('fortress-crystal-frost');
    assert.ok(entry, 'catalog entry exists');
    assert.equal(entry.file, '/textures/fortress/crystal-frost.jpg');
    assert.equal(entry.status, 'current');
    const onDisk = fs.readFileSync(path.join(repo, 'public/textures/fortress/crystal-frost.jpg'));
    assert.equal(onDisk.length, entry.bytes);
    assert.equal(crypto.createHash('md5').update(onDisk).digest('hex'), entry.md5);
    const sameFile = TEXTURE_DATABASE.filter((e) => e.file === entry.file);
    assert.equal(sameFile.length, 1, 'exactly one catalog entry points at the frost file');
    assert.match(read('components/mars2/Mars2Space.jsx'), /CRYSTAL_FROST_IMAGE/, 'the ring loads it through the Fortress constant');
  });
});
