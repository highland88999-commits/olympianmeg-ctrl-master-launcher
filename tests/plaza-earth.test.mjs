// Merlin Dec 28 2026: plaza Christmas tree swapped for the hub
// Earth atop a Daily Planet plinth; tap = dive to /hub.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  PLAZA_EARTH_POSITION, PLAZA_EARTH_TIERS, PLAZA_EARTH_RADIUS,
  PLAZA_EARTH_PLINTH_H, PLAZA_EARTH_CENTRE_ABOVE_PLINTH,
  PLAZA_EARTH_LABEL, PLAZA_EARTH_LABEL_Y, PLAZA_EARTH_TOP_Y,
  PLAZA_EARTH_PHOTO_ORB, PLAZA_EARTH_TEXTURE, PLAZA_EARTH_SPIN_RAD_S,
  PLAZA_EARTH_ROUTE, plazaEarthHeightM, plazaEarthPathEdgeX,
  plazaEarthFlameClearanceM, plazaEarthSpawnBearingDeg,
  plazaEarthTopElevationDeg,
} from '../lib/skyscraper/plaza-earth.js';
import { PLAZA_TREE_POSITION, plazaTreeHeightM } from '../lib/skyscraper/plaza-tree.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

describe('plaza Earth placement (Daily Planet fit)', () => {
  it('stands where the tree stood, on the city floor left of the flame', () => {
    assert.deepEqual(PLAZA_EARTH_POSITION, PLAZA_TREE_POSITION);
    assert.equal(PLAZA_EARTH_POSITION[1], -479.9);
  });

  it('globe diameter overhangs cornice and shaft, nestled not floating', () => {
    const cornice = PLAZA_EARTH_TIERS.find((t) => t.name === 'cornice');
    const shaft = PLAZA_EARTH_TIERS.find((t) => t.name === 'shaft');
    assert.ok(PLAZA_EARTH_RADIUS * 2 > cornice.width, 'globe wider than cornice');
    assert.ok(PLAZA_EARTH_RADIUS * 2 > shaft.width, 'globe wider than shaft');
    // Centre above plinth top but below one radius: seated in cradle.
    assert.ok(PLAZA_EARTH_CENTRE_ABOVE_PLINTH > 0);
    assert.ok(PLAZA_EARTH_CENTRE_ABOVE_PLINTH < PLAZA_EARTH_RADIUS);
    assert.equal(PLAZA_EARTH_PLINTH_H,
      PLAZA_EARTH_TIERS.reduce((s, t) => s + t.height, 0));
  });

  it('total height fits the tree envelope it replaces', () => {
    assert.ok(plazaEarthHeightM() < plazaTreeHeightM(),
      `${plazaEarthHeightM()} < ${plazaTreeHeightM()}`);
    assert.ok(plazaEarthHeightM() > 34, 'still a landmark');
  });

  it('centre and top inside phone-portrait spawn frame', () => {
    const bearing = plazaEarthSpawnBearingDeg();
    assert.ok(bearing > 10 && bearing < 21, `bearing ${bearing}`);
    const elev = plazaEarthTopElevationDeg();
    assert.ok(elev > 15 && elev < 40, `elevation ${elev}`);
  });

  it('never blocks spawn -> flame -> entrance path (x=0)', () => {
    assert.ok(plazaEarthPathEdgeX() < -3, `edge ${plazaEarthPathEdgeX()}`);
    assert.ok(PLAZA_EARTH_PHOTO_ORB[0] < -3, 'photo orb off path');
  });

  it('clear of the Eternal Flame hearth', () => {
    assert.ok(plazaEarthFlameClearanceM() > 8,
      `clearance ${plazaEarthFlameClearanceM()}`);
  });

  it('label above the globe', () => {
    assert.equal(PLAZA_EARTH_LABEL, 'HUB');
    assert.ok(PLAZA_EARTH_LABEL_Y > PLAZA_EARTH_TOP_Y);
  });

  it('hub Earth treatment constants reused', () => {
    assert.equal(PLAZA_EARTH_TEXTURE, '/textures/earth/earth-day.jpg');
    assert.equal(PLAZA_EARTH_SPIN_RAD_S, 0.12);
    assert.equal(PLAZA_EARTH_ROUTE, '/hub?from=ground');
  });
});

describe('plaza Earth wiring', () => {
  it('component: turning hub Earth, tap dives to hub, no seasonal pieces', () => {
    const src = read('app/skyscraper/components/PlazaEarth.jsx');
    assert.match(src, /PLAZA_EARTH_TEXTURE/);
    assert.match(src, /spinRef\.current\.rotation\.y \+= step \* PLAZA_EARTH_SPIN_RAD_S/);
    assert.match(src, /onActivate\('ground'\)/);
    assert.match(src, /window\.location\.assign\(PLAZA_EARTH_ROUTE\)/);
    assert.match(src, /e\.delta > 6/, 'drag is not a tap');
    // Seasonal pieces at this spot are gone.
    assert.doesNotMatch(src, /buildChristmasTree|buildMistletoe|plazaTreeVisible|MERRY CHRISTMAS|decor-tree-platform/);
    // PHOTO orb (Dec 27 wraps) stays.
    assert.match(src, /PHOTO_POLE_WRAP_ID/);
    assert.match(src, /toDataURL/);
  });

  it('Exterior mounts PlazaEarth with the flame dive, tree unmounted', () => {
    const src = read('app/skyscraper/components/Exterior.jsx');
    assert.match(src, /import PlazaEarth from '\.\/PlazaEarth'/);
    assert.match(src, /<PlazaEarth onActivate=\{onFlameActivate\} \/>/);
    assert.doesNotMatch(src, /PlazaChristmasTree/);
  });

  it('Santa banner off the lobby panels, tower boards untouched', () => {
    const manifest = JSON.parse(read('public/billboards/manifest.json'));
    assert.equal(manifest.surfaces['lobby-panel-left'].creativeUrl, '/media/skyscraper/omega-flag.mp4'); // Omega flag video replaced Santa banner (Dec 28)
    assert.equal(manifest.surfaces['lobby-panel-right'].creativeUrl, '/media/skyscraper/omega-flag.mp4');
    assert.ok(Object.keys(manifest.billboards).length >= 96,
      'tower billboards are a different spot, left alone');
  });
});
