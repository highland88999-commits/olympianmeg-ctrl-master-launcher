// Merlin Dec 28 2026 16:41: blue OMEGA TOWER graphic fitted
// to the placeholder sign plate above the entrance.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  OMEGA_TOWER_GRAPHIC_FILE, OMEGA_TOWER_GRAPHIC_SIZE,
  OMEGA_TOWER_SIGN_PLATE, OMEGA_TOWER_VIDEO_FILE,
  OMEGA_TOWER_VIDEO_SIZE, omegaTowerVideoCoverUV,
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
  it('approved aurora title video staged, cover-crop edge to edge', () => {
    assert.ok(statSync(join(ROOT, 'public', OMEGA_TOWER_VIDEO_FILE.slice(1))).size > 100000);
    const uv = omegaTowerVideoCoverUV();
    // Full width, centred centre-band crop: no stretch (the
    // sampled ratio equals the plate ratio), no letterbox.
    assert.equal(uv.repeatX, 1);
    assert.equal(uv.offsetX, 0);
    const sampled = (OMEGA_TOWER_VIDEO_SIZE.width * uv.repeatX)
      / (OMEGA_TOWER_VIDEO_SIZE.height * uv.repeatY);
    const plate = OMEGA_TOWER_SIGN_PLATE.width / OMEGA_TOWER_SIGN_PLATE.height;
    assert.ok(Math.abs(sampled - plate) < 0.001, `${sampled} vs ${plate}`);
    assert.ok(Math.abs(uv.offsetY - (1 - uv.repeatY) / 2) < 1e-9);
    // Title + slogan band (image y 0.33..0.67 top-down) sits
    // fully inside the crop (top-down uv.offsetY..+repeatY).
    assert.ok(uv.offsetY < 0.33 && uv.offsetY + uv.repeatY > 0.67);
  });
  it('component plays video muted loop, exact plate frame both faces', () => {
    const src = readFileSync(join(ROOT, 'app/skyscraper/components/OmegaTowerSign.jsx'), 'utf8');
    assert.match(src, /OMEGA_TOWER_VIDEO_FILE/);
    assert.match(src, /video\.muted = true/);
    assert.match(src, /video\.loop = true/);
    assert.match(src, /omegaTowerVideoCoverUV\(\)/);
    // Edge to edge: every video plane is exact plate size.
    assert.equal((src.match(/map=\{titleVideo\.texture\}/g) || []).length, 4);
    assert.ok((src.match(/planeGeometry args=\{\[width, height\]\}/g) || []).length >= 4);
  });
});
