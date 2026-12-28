// Merlin Dec 28 2026 16:41: blue OMEGA TOWER graphic fitted
// to the placeholder sign plate above the entrance.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  OMEGA_TOWER_GRAPHIC_FILE, OMEGA_TOWER_GRAPHIC_SIZE,
  OMEGA_TOWER_SIGN_PLATE,
} from '../lib/skyscraper/omega-tower-sign.js';
const ROOT = new URL('..', import.meta.url).pathname;
describe('OMEGA TOWER graphic fit (Merlin Dec 28 2026)', () => {
  it('graphic ratio equals placeholder plate ratio, file staged', () => {
    const gr = OMEGA_TOWER_GRAPHIC_SIZE.width / OMEGA_TOWER_GRAPHIC_SIZE.height;
    const pr = OMEGA_TOWER_SIGN_PLATE.width / OMEGA_TOWER_SIGN_PLATE.height;
    assert.ok(Math.abs(gr - pr) < 0.02, `${gr} vs ${pr}`); // 0.3% - no visible stretch
    assert.ok(statSync(join(ROOT, 'public', OMEGA_TOWER_GRAPHIC_FILE.slice(1))).size > 50000);
  });
  it('component wears graphic full-bleed both faces, fallback kept', () => {
    const src = readFileSync(join(ROOT, 'app/skyscraper/components/OmegaTowerSign.jsx'), 'utf8');
    assert.match(src, /OMEGA_TOWER_GRAPHIC_FILE/);
    assert.equal((src.match(/wrap\.graphic \|\| wrap\.face/g) || []).length, 2);
    assert.match(src, /plate: graphic \|\| plate/);
    assert.match(src, /rotation=\{\[0, Math\.PI, 0\]\}/); // back turned, never mirrored
  });
});
