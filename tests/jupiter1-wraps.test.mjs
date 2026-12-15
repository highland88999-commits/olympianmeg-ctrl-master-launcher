// tests/jupiter1-wraps.test.mjs — the Jupiter 1 graphics round (Merlin, Dec 8, 2026).
// The Graphics Muse sent 7 zips via Merlin (Dec 8 ~08:34): 36 unique
// JPGs, all 1170x1170, md5-verified against jupiter1-graphics-map.csv
// (104 rows: 93 3D + 11 menu, 0 problems). Follow-up (Dec 8 ~15:23):
// 2 more zips, 6 unique JPGs, md5-verified against
// jupiter1-followup-map-final.csv (44 rows, 0 problems) — the plot
// marker spheres (the pre-mine state), the station + rig beacon
// spheres, and the beacon masts. The wraps dress the planet,
// stations, plot rings, rigs (all tiers — the wrap scales), crew decks,
// depots, the menu, and now the markers, beacons and masts. The helium
// tank's glass stays clear glass — its graphic is the glow inside it
// (emissiveMap only, never map). The orb spheres are unlit, so their
// graphic IS the light; the masts are plain grey metal — no glow,
// no scroll.
// Run: node --test tests/jupiter1-wraps.test.mjs (from the repo root)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEXTURE_DATABASE, textureById, texturePath } from '../lib/textures/catalog.js';
import {
  JUPITER1_WRAP_PLAN,
  jupiter1WrapTextureId, jupiter1WrapSurfaces, jupiter1Wrap3DSurfaces,
  jupiter1WrapMenuSurfaces, missingJupiter1Graphics,
  jupiter1PlanetSurface, jupiter1CloudSurface, jupiter1MoonSurface,
  jupiter1StationSurfaceForArea, jupiter1PlotSurfaceForPlot,
  jupiter1RigSurfaceForPlot, jupiter1CrewDeckSurfaceForPlot,
  jupiter1DepotSurfaceForPlot, jupiter1MenuSurface,
  jupiter1PlotMarkerSurfaceForPlot, jupiter1StationBeaconSurfaceForArea,
  jupiter1StationMastSurfaceForArea, jupiter1RigBeaconSurfaceForPlot,
  jupiter1RigMastSurfaceForPlot,
} from '../lib/jupiter1/wraps.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sceneSrc = readFileSync(join(ROOT, 'components/jupiter1/Jupiter1Scene.jsx'), 'utf8');
const panelSrc = readFileSync(join(ROOT, 'components/jupiter1/Jupiter1BuildPanel.jsx'), 'utf8');
const pageSrc = readFileSync(join(ROOT, 'app/jupiter-1/page.jsx'), 'utf8');

test('the wrap plan covers 148 surfaces: 137 3D + 11 menu, no duplicates', () => {
  assert.equal(JUPITER1_WRAP_PLAN.length, 148);
  assert.equal(jupiter1Wrap3DSurfaces().length, 137);
  assert.equal(jupiter1WrapMenuSurfaces().length, 11);
  assert.equal(new Set(jupiter1WrapSurfaces()).size, 148, 'surface ids are unique');
  const catalogIds = JUPITER1_WRAP_PLAN.map((r) => r.catalogId);
  assert.equal(new Set(catalogIds).size, 42, '42 unique graphics across 148 rows');
  for (const row of JUPITER1_WRAP_PLAN) {
    assert.ok(['3d', 'menu'].includes(row.type), `${row.surface} has a type`);
    assert.equal(row.status, 'delivered');
  }
});

test('every wrap-plan row resolves to a registered catalog entry with the right file', () => {
  for (const row of JUPITER1_WRAP_PLAN) {
    const entry = textureById(row.catalogId);
    assert.ok(entry, `${row.catalogId} is registered`);
    assert.equal(entry.file, `/textures/jupiter1/${row.zip.replace('jupiter1-', '').replace('.zip', '')}/${row.promptId}`);
    assert.equal(entry.status, 'current');
    assert.equal(entry.width, 1170, `${row.catalogId} width`);
    assert.equal(entry.height, 1170, `${row.catalogId} height`);
    assert.ok(existsSync(join(ROOT, 'public', entry.file.slice(1))),
      `${row.catalogId} file exists in the tree`);
    assert.equal(texturePath(row.catalogId), entry.file);
  }
});

test('the 42 Jupiter 1 wraps are registered exactly once each (catalog 515 -> 711 with the 6 follow-up wraps + 24 god-planet graphics + 89 Phase 4 named-buildings graphics + 12 solar suite interface graphics + 24 full-site-sweep graphics + 10 solar-suite wraps + 15 perfect-storm loop wraps + 16 perfect-storm round-2 wraps + 12 alien-predator round-2 wraps + 58 backpack graphics + 10 wallet graphics)', () => {
  assert.equal(TEXTURE_DATABASE.length, 867);
  const j1 = TEXTURE_DATABASE.filter((t) => t.file && t.file.startsWith('/textures/jupiter1/'));
  assert.equal(j1.length, 42);
  const ids = j1.map((t) => t.id);
  assert.equal(new Set(ids).size, 42, 'Jupiter 1 catalog ids are unique');
  for (const t of j1) {
    assert.match(t.md5, /^[0-9a-f]{32}$/, `${t.id} records an md5`);
    assert.ok(t.source.includes('Graphics Muse, Dec 8 2026'), `${t.id} source names the graphics Muse`);
  }
});

test('missingJupiter1Graphics() is empty — every Jupiter 1 surface has its graphic', () => {
  assert.deepEqual(missingJupiter1Graphics(textureById), []);
  // with an empty catalog every surface is missing (the helper is honest)
  assert.equal(missingJupiter1Graphics(() => null).length, 148);
});

test('every placed Jupiter 1 JPG is byte-identical to its catalog md5', () => {
  for (const t of TEXTURE_DATABASE.filter((e) => e.file && e.file.startsWith('/textures/jupiter1/'))) {
    const buf = readFileSync(join(ROOT, 'public', t.file.slice(1)));
    const md5 = createHash('md5').update(buf).digest('hex');
    assert.equal(md5, t.md5, `${t.id} tree file matches catalog md5`);
  }
});

test('surface helpers return the map surface ids (and null for unknown parts)', () => {
  assert.equal(jupiter1PlanetSurface(), 'jupiter1-planet');
  assert.equal(jupiter1CloudSurface(1), 'jupiter1-cloud-1');
  assert.equal(jupiter1CloudSurface(3), 'jupiter1-cloud-3');
  assert.equal(jupiter1MoonSurface('Europa'), 'jupiter1-moon-europa');
  assert.equal(jupiter1MoonSurface('Io'), 'jupiter1-moon-io');
  assert.equal(jupiter1StationSurfaceForArea('great-red-spot', 'ring'), 'jupiter1-station-ring-great-red-spot');
  assert.equal(jupiter1StationSurfaceForArea('io-approach', 'deck'), 'jupiter1-station-deck-io-approach');
  assert.equal(jupiter1StationSurfaceForArea('great-red-spot', 'dome'), null);
  assert.equal(jupiter1PlotSurfaceForPlot('helium-europa-approach-2'), 'jupiter1-plot-ring-helium-europa-approach-2');
  assert.equal(jupiter1RigSurfaceForPlot('helium-ganymede-approach-3', 'border'), 'jupiter1-rig-border-helium-ganymede-approach-3');
  assert.equal(jupiter1RigSurfaceForPlot('helium-ganymede-approach-3', 'tank'), 'jupiter1-rig-tank-helium-ganymede-approach-3');
  assert.equal(jupiter1RigSurfaceForPlot('helium-ganymede-approach-3', 'mast'), null);
  assert.equal(jupiter1CrewDeckSurfaceForPlot('crew-deck-1', 'hab'), 'jupiter1-crewdeck-hab-crew-deck-1');
  assert.equal(jupiter1DepotSurfaceForPlot('depot-2', 'dome'), 'jupiter1-depot-dome-depot-2');
  assert.equal(jupiter1MenuSurface('panel'), 'jupiter1-menu-panel');
  assert.equal(jupiter1MenuSurface('swap-from'), 'jupiter1-menu-swap-from');
  assert.equal(jupiter1PlotMarkerSurfaceForPlot('helium-great-red-spot-1'), 'jupiter1-plot-marker-helium-great-red-spot-1');
  assert.equal(jupiter1StationBeaconSurfaceForArea('great-red-spot'), 'jupiter1-station-beacon-great-red-spot');
  assert.equal(jupiter1StationMastSurfaceForArea('europa-approach'), 'jupiter1-station-mast-europa-approach');
  assert.equal(jupiter1RigBeaconSurfaceForPlot('helium-io-approach-3'), 'jupiter1-rig-beacon-helium-io-approach-3');
  assert.equal(jupiter1RigMastSurfaceForPlot('helium-ganymede-approach-2'), 'jupiter1-rig-mast-helium-ganymede-approach-2');
  assert.equal(jupiter1PlotMarkerSurfaceForPlot(null), null);
  assert.equal(jupiter1StationBeaconSurfaceForArea(42), null);
  assert.equal(jupiter1RigMastSurfaceForPlot(), null);
  assert.equal(jupiter1WrapTextureId('jupiter1-plot-marker-helium-great-red-spot-1'), 'jupiter1-orb-great-red-spot');
  assert.equal(jupiter1WrapTextureId('jupiter1-station-beacon-europa-approach'), 'jupiter1-orb-europa-approach');
  assert.equal(jupiter1WrapTextureId('jupiter1-rig-beacon-helium-io-approach-2'), 'jupiter1-orb-rig-beacon');
  assert.equal(jupiter1WrapTextureId('jupiter1-station-mast-ganymede-approach'), 'jupiter1-beacon-mast');
  assert.equal(jupiter1WrapTextureId('jupiter1-rig-mast-helium-great-red-spot-1'), 'jupiter1-beacon-mast');
  assert.equal(jupiter1WrapTextureId('jupiter1-planet'), 'jupiter1-planet-bands');
  assert.equal(jupiter1WrapTextureId('not-a-surface'), null);
});

test('rig borders are per area (4 graphics) and tiers share graphics', () => {
  // The helper takes no tier — the same plot id resolves the same
  // graphic at every tier; the rig grows, the wrap scales.
  const borders = new Set([
    'helium-great-red-spot-1', 'helium-europa-approach-1',
    'helium-ganymede-approach-1', 'helium-io-approach-1',
  ].map((p) => jupiter1WrapTextureId(jupiter1RigSurfaceForPlot(p, 'border'))));
  assert.equal(borders.size, 4, 'one border graphic per approach area');
  assert.ok(borders.has('jupiter1-rig-border-great-red-spot'));
  assert.ok(borders.has('jupiter1-rig-border-io-approach'));
});

test('the helium tank graphic is the glow inside it, not the glass', () => {
  // The tank surface points at the tank-glow catalog id, and the
  // scene wires it as emissiveMap only — never as the tank's map.
  assert.equal(jupiter1WrapTextureId(jupiter1RigSurfaceForPlot('helium-europa-approach-1', 'tank')), 'jupiter1-rig-tank-glow');
  assert.ok(sceneSrc.includes('emissiveMap={tankGlowTex'), 'tank glow is the emissive map');
  assert.ok(!sceneSrc.includes('map={tankGlowTex'), 'tank glow is never the tank map');
});

test('the scene wires the wraps: planet, clouds, moons, stations, plots, rigs, crew decks, depots', () => {
  assert.ok(sceneSrc.includes('useJupiter1WrapTextures'), 'scene loads the wraps once');
  assert.ok(sceneSrc.includes('wrapTextureForJupiter1(textures, jupiter1PlanetSurface())'), 'planet wears its bands');
  assert.ok(sceneSrc.includes('jupiter1CloudSurface(index)'), 'cloud rings wear the shared cloud wrap');
  assert.ok(sceneSrc.includes('jupiter1MoonSurface(m.name)'), 'moons wear their surfaces');
  assert.ok(sceneSrc.includes('jupiter1StationSurfaceForArea(area.id, \'ring\')'), 'station ring wired');
  assert.ok(sceneSrc.includes('jupiter1StationSurfaceForArea(area.id, \'deck\')'), 'station deck wired');
  assert.ok(sceneSrc.includes('jupiter1PlotSurfaceForPlot(plot.id)'), 'plot ring wired');
  assert.ok(sceneSrc.includes('jupiter1RigSurfaceForPlot(plot.id, \'platform\')'), 'rig platform wired');
  assert.ok(sceneSrc.includes('jupiter1RigSurfaceForPlot(plot.id, \'border\')'), 'rig border wired');
  assert.ok(sceneSrc.includes('jupiter1RigSurfaceForPlot(plot.id, \'scoop\')'), 'rig scoop wired');
  assert.ok(sceneSrc.includes('jupiter1CrewDeckSurfaceForPlot(plot.id, \'hab\')'), 'crew deck hab wired');
  assert.ok(sceneSrc.includes('jupiter1DepotSurfaceForPlot(plot.id, \'tank\')'), 'depot tank wired');
  assert.ok(sceneSrc.includes('jupiter1DepotSurfaceForPlot(plot.id, \'dome\')'), 'depot dome wired');
  // the menu graphics in the scene: fly stick (the speed pill is
  // gone — the Dec 8 layout fix moved the speed readout into the
  // page title block, because the pill overlapped the portal orb
  // and the title; the speed graphic stays registered but unwired).
  assert.ok(!sceneSrc.includes("jupiter1MenuSurface('speed')"), 'no speed pill in the scene any more');
  assert.ok(sceneSrc.includes("jupiter1MenuSurface('stick')"), 'fly stick wears its graphic');
  assert.ok(sceneSrc.includes('onSpeed={onSpeed}'), 'scene reports speed up to the page');
  // the follow-up wiring: markers, beacons and masts wear their graphics
  assert.ok(sceneSrc.includes('jupiter1PlotMarkerSurfaceForPlot(plot.id)'), 'plot marker sphere wired');
  assert.ok(sceneSrc.includes('jupiter1StationBeaconSurfaceForArea(area.id)'), 'station beacon sphere wired');
  assert.ok(sceneSrc.includes('jupiter1StationMastSurfaceForArea(area.id)'), 'station mast wired');
  assert.ok(sceneSrc.includes('jupiter1RigBeaconSurfaceForPlot(plot.id)'), 'rig beacon sphere wired');
  assert.ok(sceneSrc.includes('jupiter1RigMastSurfaceForPlot(plot.id)'), 'rig mast wired');
  assert.ok(sceneSrc.includes('map={markerTex'), 'marker sphere wears the area orb');
  assert.ok(sceneSrc.includes('map={beaconTex'), 'beacon spheres wear their orbs');
  assert.ok(sceneSrc.includes('map={mastTex'), 'masts wear the grey metal');
  // nothing still unwrapped gets a texture: no sun or orb face
  assert.ok(!sceneSrc.includes('jupiter1-sun'), 'the sun has no graphic');
});

test('the follow-up orbs are shared per area, the rig beacon is always helium-pale, one mast serves all sixteen', () => {
  const areas = ['great-red-spot', 'europa-approach', 'ganymede-approach', 'io-approach'];
  for (const area of areas) {
    // The three plot markers and the station beacon in one area share
    // that area's orb graphic.
    const shared = new Set([1, 2, 3].map((n) => jupiter1WrapTextureId(jupiter1PlotMarkerSurfaceForPlot(`helium-${area}-${n}`))));
    shared.add(jupiter1WrapTextureId(jupiter1StationBeaconSurfaceForArea(area)));
    assert.equal(shared.size, 1, `one orb graphic for all ${area} markers + beacon`);
    assert.ok(shared.has(`jupiter1-orb-${area}`), `${area} orb is the area graphic`);
  }
  // All twelve rig beacons wear the same helium-pale orb, never area-tinted.
  const rigBeacons = new Set(areas.flatMap((area) => [1, 2, 3].map((n) => jupiter1WrapTextureId(jupiter1RigBeaconSurfaceForPlot(`helium-${area}-${n}`)))));
  assert.deepEqual([...rigBeacons], ['jupiter1-orb-rig-beacon']);
  // All sixteen masts (4 station + 12 rig) wear the same grey metal.
  const masts = new Set([
    ...areas.map((area) => jupiter1WrapTextureId(jupiter1StationMastSurfaceForArea(area))),
    ...areas.flatMap((area) => [1, 2, 3].map((n) => jupiter1WrapTextureId(jupiter1RigMastSurfaceForPlot(`helium-${area}-${n}`)))),
  ]);
  assert.deepEqual([...masts], ['jupiter1-beacon-mast']);
  // The 44 follow-up rows use exactly 6 unique graphics.
  const followup = JUPITER1_WRAP_PLAN.filter((r) => r.zip === 'jupiter1-orbs.zip' || r.zip === 'jupiter1-masts.zip');
  assert.equal(followup.length, 44);
  assert.equal(new Set(followup.map((r) => r.catalogId)).size, 6, '6 follow-up graphics across 44 rows');
  assert.equal(followup.filter((r) => r.zip === 'jupiter1-orbs.zip').length, 28, '28 orb rows');
  assert.equal(followup.filter((r) => r.zip === 'jupiter1-masts.zip').length, 16, '16 mast rows');
});

test('the orbs are the light and the masts are plain metal — no glow, no scroll on the masts', () => {
  // The marker + beacon spheres are meshBasicMaterial (unlit): their
  // map IS the light, so they need no emissiveMap and no GlowScroll.
  assert.ok(sceneSrc.includes('map={markerTex || undefined}'), 'marker orb is the map');
  assert.ok(sceneSrc.includes('map={beaconTex || undefined}'), 'beacon orb is the map');
  assert.ok(!sceneSrc.includes('emissiveMap={markerTex'), 'marker orb has no emissive map');
  assert.ok(!sceneSrc.includes('emissiveMap={beaconTex'), 'beacon orb has no emissive map');
  // The masts wear their graphic as a plain map only — no emissive,
  // no glow band, no scroll.
  assert.ok(!sceneSrc.includes('emissiveMap={mastTex'), 'mast has no emissive map');
  assert.ok(!sceneSrc.includes('useGlowBandTexture(mastTex'), 'mast has no glow band');
  assert.ok(!sceneSrc.includes('GlowScroll texture={mastTex'), 'mast never scrolls');
  // The glow bands are still exactly the five the glow round built.
  assert.equal(sceneSrc.match(/<GlowScroll/g).length, 5, 'five glow bands, unchanged');
});

test('the build panel + page wear the menu graphics', () => {
  assert.ok(panelSrc.includes("jupiter1MenuSurface('panel')"), 'panel wears its graphic');
  assert.ok(panelSrc.includes("jupiter1MenuSurface('callout')"), 'START HERE callout wears its graphic');
  assert.ok(panelSrc.includes("jupiter1MenuSurface('card')"), 'building cards wear their graphic');
  assert.ok(panelSrc.includes("jupiter1MenuSurface('collapsed')"), 'collapsed pill wears its graphic');
  assert.ok(pageSrc.includes("jupiter1MenuSurface('infobar')"), 'title bar wears its graphic');
  assert.ok(pageSrc.includes("jupiter1MenuSurface('toast')"), 'notice toast wears its graphic');
  assert.ok(pageSrc.includes("jupiter1MenuSurface('chip')"), 'rig count chip wears its graphic');
  assert.ok(pageSrc.includes('SPEED {speed} m/s'), 'title block carries the speed readout');
});
