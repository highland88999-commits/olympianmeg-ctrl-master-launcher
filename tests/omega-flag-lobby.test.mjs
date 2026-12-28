// Omega flag lobby video (Merlin Dec 28 2026): ONE video load
// instance, TWO copies/faces — the left+right lobby monitors
// that carried the Christmas Coca-Cola house banner.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  OMEGA_FLAG_VIDEO_SRC, OMEGA_FLAG_VIDEO_ASPECT,
  OMEGA_FLAG_SURFACE_IDS, omegaFlagCoverCrop,
} from '../lib/skyscraper/omega-flag.js';
import { LOBBY_AD_PANEL, surfaceCreativeFromManifest } from '../lib/billboards/ad-surfaces.js';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('exactly two faces, both lobby panels, manifest wears the flag video', () => {
  assert.deepEqual(OMEGA_FLAG_SURFACE_IDS, ['lobby-panel-left', 'lobby-panel-right']);
  const manifest = JSON.parse(read('public/billboards/manifest.json'));
  for (const id of OMEGA_FLAG_SURFACE_IDS) {
    const c = surfaceCreativeFromManifest(manifest, id);
    assert.equal(c.creativeType, 'video', id);
    assert.equal(c.creativeUrl, OMEGA_FLAG_VIDEO_SRC, id);
    assert.ok(!/coca/i.test(c.creativeUrl), id);
  }
});

test('one load in Exterior, shared by both panels; AdPanel loads nothing for it', () => {
  const exterior = read('app/skyscraper/components/Exterior.jsx');
  // Exactly one useVideoTexture call for the flag, muted/loop/inline.
  assert.equal((exterior.match(/useVideoTexture\(OMEGA_FLAG_VIDEO_SRC/g) || []).length, 1);
  assert.ok(exterior.includes(
    'useVideoTexture(OMEGA_FLAG_VIDEO_SRC, { muted: true, loop: true, playsInline: true })'));
  // Both copies receive the same texture instance.
  assert.equal((exterior.match(/sharedTex=\{omegaFlagTex\}/g) || []).length, 2);
  for (const id of OMEGA_FLAG_SURFACE_IDS) {
    assert.ok(exterior.includes(`surfaceId="${id}"`), id);
  }
  // No Coca-Cola creative reference left on these faces in code.
  assert.ok(!exterior.includes('christmas-coca-cola-banner'));
  const panel = read('app/skyscraper/components/AdPanel.jsx');
  assert.ok(!panel.includes('christmas-coca-cola-banner'));
  assert.ok(panel.includes('sharedTex = null'));
  assert.ok(panel.includes('if (sharedTex || !creative'), 'creative load skipped when shared');
  assert.ok(panel.includes('const tex = sharedTex ||'));
  // Back face is a PI-rotated plane, so the flag reads outward
  // correctly on both sides — never mirrored.
  assert.ok(panel.includes('rotation={[0, Math.PI, 0]}'));
});

test('cover-crop fills the 36x20 lobby panel without stretch or mirroring', () => {
  const panelAspect = LOBBY_AD_PANEL.widthM / LOBBY_AD_PANEL.heightM; // 1.8
  const crop = omegaFlagCoverCrop(panelAspect);
  assert.equal(crop.repeatX, 1);
  assert.ok(Math.abs(crop.repeatY - OMEGA_FLAG_VIDEO_ASPECT / panelAspect) < 1e-12);
  assert.ok(crop.repeatY > 0 && crop.repeatY < 1, 'positive repeat: never mirrored');
  assert.ok(Math.abs(crop.offsetY - (1 - crop.repeatY) / 2) < 1e-12);
  assert.equal(crop.offsetX, 0);
  // Degenerate inputs fall back to the full frame.
  assert.deepEqual(omegaFlagCoverCrop(0), { repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0 });
});

test('shipped video file exists in public and is phone-sized', () => {
  const p = new URL(`../public${OMEGA_FLAG_VIDEO_SRC}`, import.meta.url);
  const stat = fs.statSync(p);
  assert.ok(stat.size > 100_000, 'real clip, not a stub');
  assert.ok(stat.size < 2_000_000, `re-encoded under the 2.0 MB source, got ${stat.size}`);
});
