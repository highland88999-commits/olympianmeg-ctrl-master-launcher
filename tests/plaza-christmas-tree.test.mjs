// Merlin Dec 20 2026 night: copy of our Christmas tree in the
// Skyscraper plaza where everyone can see it (spawn frame).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  PLAZA_TREE_POSITION, PLAZA_TREE_SCALE, PLAZA_TREE_LABEL_Y,
  PLAZA_TREE_PHOTO_ORB, plazaTreeVisible, plazaTreeHeightM,
  plazaTreeSpawnBearingDeg, plazaTreeStarElevationDeg,
  plazaTreePathEdgeX, plazaTreeFlameClearanceM,
} from '../lib/skyscraper/plaza-tree.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

describe('plaza Christmas tree placement', () => {
  it('stands on the city floor left of the flame', () => {
    assert.equal(PLAZA_TREE_POSITION[1], -479.9);
    assert.ok(PLAZA_TREE_POSITION[0] < 0, 'west of flame');
    assert.ok(plazaTreeHeightM() > 38 && plazaTreeHeightM() < 44, 'landmark height');
  });

  it('centre inside phone-portrait spawn frame (half-angle ~22.9deg)', () => {
    const bearing = plazaTreeSpawnBearingDeg();
    assert.ok(bearing > 10 && bearing < 21, `bearing ${bearing}`);
  });

  it('star inside vertical spawn frame (half-angle 42.5deg)', () => {
    const elev = plazaTreeStarElevationDeg();
    assert.ok(elev > 15 && elev < 40, `elevation ${elev}`);
  });

  it('never blocks spawn -> flame -> entrance path (x=0)', () => {
    assert.ok(plazaTreePathEdgeX() < -3, `edge ${plazaTreePathEdgeX()}`);
    assert.ok(PLAZA_TREE_PHOTO_ORB[0] < -3, 'photo orb off path');
  });

  it('clear of the Eternal Flame hearth', () => {
    assert.ok(plazaTreeFlameClearanceM() > 8, `clearance ${plazaTreeFlameClearanceM()}`);
  });

  it('label above the star, clear of HUB letters height band', () => {
    assert.ok(PLAZA_TREE_LABEL_Y > -479.9 + plazaTreeHeightM());
    assert.ok(PLAZA_TREE_LABEL_Y > -445);
  });

  it('seasonal on the hub tree law', () => {
    assert.equal(plazaTreeVisible(new Date(2026, 11, 20)), true);
    assert.equal(plazaTreeVisible(new Date(2027, 0, 3)), true);
    assert.equal(plazaTreeVisible(new Date(2027, 5, 15)), false);
  });
});

describe('plaza Christmas tree wiring', () => {
  it('component uses THE Olympus tree builder, gold star, wraps', () => {
    const src = read('app/skyscraper/components/PlazaChristmasTree.jsx');
    assert.match(src, /buildChristmasTree\(THREE, \{ topper: 'star' \}\)/);
    assert.match(src, /buildMistletoe/);
    assert.match(src, /decor-tree-platform/);
    assert.match(src, /plazaTreeVisible/);
    assert.match(src, /PHOTO/);
    assert.match(src, /toDataURL/);
  });

  it('Exterior mounts it beside the flame', () => {
    const src = read('app/skyscraper/components/Exterior.jsx');
    assert.match(src, /import PlazaChristmasTree from '\.\/PlazaChristmasTree'/);
    assert.match(src, /<PlazaChristmasTree \/>/);
  });

  it('scale is the pinned landmark scale', () => {
    assert.equal(PLAZA_TREE_SCALE, 1.3);
  });
});
