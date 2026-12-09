// God-planet diagnostic readout (Merlin, Dec 9, 2026): the ring-3
// god planets sit on the procedural fallback at distance — the themed
// graphics are not resolving at runtime — and the video analysis
// cannot name WHICH gods are null. The temporary on-phone readout
// names them. These tests pin the pure parts: the texture-report
// builder (counts + lookup keys per god), the store merge (texture
// report and hull samples combine by god without clobbering), and
// the glow-registry helper the hull sampler uses.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildGodPlanetsTextureReport,
  getGodPlanetsDiagnostic,
  setGodPlanetsDiagnosticTextureReport,
  updateGodPlanetsDiagnosticHullRow,
  clearGodPlanetsDiagnostic,
} from '../lib/god-planets-diagnostic.js';
import {
  registerGlowMaterial,
  unregisterGlowMaterial,
  clearGlowRegistry,
  isMaterialGlowRegistered,
} from '../lib/glow-distance.js';

const GODS = [{ god: 'ARES' }, { god: 'APOLLO' }, { god: 'HADES' }, { god: 'HERMES' }];
const LOOKUPS = {
  surfaceFor: (god) => `god-planet-${god.toLowerCase()}`,
  catalogIdFor: (surface) => (surface === 'god-planet-hermes' ? null : surface),
  pathFor: (catalogId) => `/textures/hub/god-planets/${catalogId}.jpg`,
};

test('texture report counts resolved gods and names the null ones', () => {
  const textures = {
    'god-planet-ares': { image: { width: 1170, height: 1170 } },
    'god-planet-apollo': {},
  };
  const report = buildGodPlanetsTextureReport({ gods: GODS, textures, ...LOOKUPS });
  assert.equal(report.total, 4);
  assert.equal(report.loaded, 2);
  const byGod = Object.fromEntries(report.gods.map((r) => [r.god, r]));
  assert.equal(byGod.ARES.resolved, true);
  assert.equal(byGod.ARES.imageWidth, 1170);
  assert.equal(byGod.ARES.imageHeight, 1170);
  assert.equal(byGod.APOLLO.resolved, true);
  assert.equal(byGod.APOLLO.imageWidth, null);
  assert.equal(byGod.HADES.resolved, false);
  assert.equal(byGod.HERMES.resolved, false);
});

test('texture report exposes the lookup keys for every god', () => {
  const report = buildGodPlanetsTextureReport({ gods: GODS, textures: {}, ...LOOKUPS });
  const byGod = Object.fromEntries(report.gods.map((r) => [r.god, r]));
  assert.equal(byGod.ARES.surface, 'god-planet-ares');
  assert.equal(byGod.ARES.catalogId, 'god-planet-ares');
  assert.equal(byGod.ARES.url, '/textures/hub/god-planets/god-planet-ares.jpg');
  // HERMES has no catalog id, so there is no URL to fetch — the
  // readout must show that, not a made-up path.
  assert.equal(byGod.HERMES.catalogId, null);
  assert.equal(byGod.HERMES.url, null);
});

test('store merges texture report and hull rows by god without clobbering', () => {
  clearGodPlanetsDiagnostic();
  const report = buildGodPlanetsTextureReport({
    gods: GODS,
    textures: { 'god-planet-ares': { image: { width: 1170, height: 1170 } } },
    ...LOOKUPS,
  });
  setGodPlanetsDiagnosticTextureReport(report);
  updateGodPlanetsDiagnosticHullRow('ARES', {
    hasEmissiveMap: true,
    emissiveIntensity: 0.62,
    glowRegistered: true,
  });
  const stored = getGodPlanetsDiagnostic();
  assert.ok(stored);
  assert.ok(Number.isFinite(stored.updatedAt) && stored.updatedAt > 0);
  const ares = stored.gods.find((r) => r.god === 'ARES');
  assert.equal(ares.surface, 'god-planet-ares');
  assert.equal(ares.resolved, true);
  assert.equal(ares.hasEmissiveMap, true);
  assert.equal(ares.emissiveIntensity, 0.62);
  assert.equal(ares.glowRegistered, true);
  // A hull sample for a god the texture report never named still
  // creates a row (texture fields stay null, not a crash).
  updateGodPlanetsDiagnosticHullRow('ZEUS', { hasEmissiveMap: false, emissiveIntensity: 0.12, glowRegistered: false });
  const zeus = getGodPlanetsDiagnostic().gods.find((r) => r.god === 'ZEUS');
  assert.equal(zeus.surface, null);
  assert.equal(zeus.resolved, false);
  assert.equal(zeus.emissiveIntensity, 0.12);
  clearGodPlanetsDiagnostic();
});

test('clear resets the store', () => {
  setGodPlanetsDiagnosticTextureReport(
    buildGodPlanetsTextureReport({ gods: GODS, textures: {}, ...LOOKUPS }),
  );
  assert.ok(getGodPlanetsDiagnostic());
  clearGodPlanetsDiagnostic();
  assert.equal(getGodPlanetsDiagnostic(), null);
});

test('isMaterialGlowRegistered tracks registration', () => {
  clearGlowRegistry();
  const mat = { emissiveIntensity: 0.6 };
  assert.equal(isMaterialGlowRegistered(mat), false);
  assert.equal(isMaterialGlowRegistered(null), false);
  registerGlowMaterial(mat, null);
  assert.equal(isMaterialGlowRegistered(mat), true);
  unregisterGlowMaterial(mat);
  assert.equal(isMaterialGlowRegistered(mat), false);
  clearGlowRegistry();
});

const RINGS = readFileSync(new URL('../components/GodOrbitRings.jsx', import.meta.url), 'utf8');
const HOME = readFileSync(new URL('../components/HomeScene.jsx', import.meta.url), 'utf8');
const READOUT = readFileSync(
  new URL('../components/GodPlanetDiagnosticReadout.jsx', import.meta.url),
  'utf8',
);

test('GodOrbitRings writes the texture report and hull samples, marked temporary', () => {
  assert.ok(RINGS.includes('TEMPORARY DIAGNOSTIC'));
  assert.ok(RINGS.includes('setGodPlanetsDiagnosticTextureReport'));
  assert.ok(RINGS.includes('updateGodPlanetsDiagnosticHullRow'));
  assert.ok(RINGS.includes('buildGodPlanetsTextureReport'));
  // The comment wraps across lines with // markers — strip those
  // and collapse whitespace to match the phrase.
  assert.ok(
    RINGS.replace(/\/\//g, '')
      .replace(/\s+/g, ' ')
      .includes('REMOVE before the real fix ships'),
  );
});

test('the readout is mounted in HomeScene and marked temporary', () => {
  assert.ok(HOME.includes('GodPlanetDiagnosticReadout'));
  assert.ok(READOUT.includes('TEMPORARY DIAGNOSTIC'));
  assert.ok(READOUT.includes('getGodPlanetsDiagnostic'));
  assert.ok(READOUT.includes('REMOVE BEFORE THE REAL FIX SHIPS'));
});
