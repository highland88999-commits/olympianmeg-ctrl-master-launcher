// tests/venus-port.test.mjs — the Venus Port round: 4 dark blue
// metallic wraps (registered + wired) and the port build (ships
// spawn on the platform, the dock shows only owned ships).
// The graphics Muse sent 1 zip via Merlin (Dec 8 ~04:59): 4 unique
// JPGs, all 1170x1170, md5-verified against venus-port-map.csv
// (4 rows, 0 problems). The hab graphic serves BOTH hab modules.
// The beacon stays a light and the dome door stays invisible —
// neither ever gets a texture.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEXTURE_DATABASE, textureById, texturePath } from '../lib/textures/catalog.js';
import {
  VENUS_PORT_WRAP_PLAN, portWrapTextureId, portWrapSurfaces,
  missingPortGraphics, platformSpawn, visibleDockShipIds,
  visibleDockLayout, PLATFORM_TOP_LOCAL_Y,
} from '../lib/ships/venus-port.js';
import { dockLayout, DOCK_SHIPS } from '../lib/ships/dock.js';
import { emptyFleet, buildShip, ownsShip, notifyFleetChanged, FLEET_CHANGED_EVENT } from '../lib/ships/fleet.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RICH_WALLET = {
  'iron-ore': 1000, silicon: 1000, 'titanium-ore': 1000, 'water-ice': 1000,
};

test('the wrap plan covers all 4 port surfaces (arm, dome, hab, platform)', () => {
  assert.deepEqual(portWrapSurfaces(), ['arm', 'dome', 'hab', 'platform']);
  assert.equal(VENUS_PORT_WRAP_PLAN.length, 4);
  // the hab graphic serves BOTH hab modules — one catalog entry
  assert.equal(portWrapTextureId('hab'), 'venus-port-hab');
  assert.equal(portWrapTextureId('arm'), 'venus-port-arm');
  assert.equal(portWrapTextureId('dome'), 'venus-port-dome');
  assert.equal(portWrapTextureId('platform'), 'venus-port-platform');
  assert.equal(portWrapTextureId('beacon'), null, 'the beacon is a light, never a texture');
  assert.equal(portWrapTextureId('door'), null, 'the dome door is invisible, never a texture');
  assert.equal(portWrapTextureId('nope'), null);
});

test('every wrap-plan row resolves to a registered catalog entry with the right file', () => {
  for (const row of VENUS_PORT_WRAP_PLAN) {
    const entry = textureById(row.catalogId);
    assert.ok(entry, `${row.catalogId} is registered`);
    assert.equal(entry.file, `/textures/venus-port/${row.promptId}`);
    assert.equal(entry.status, 'current');
    assert.equal(entry.width, 1170, `${row.catalogId} width`);
    assert.equal(entry.height, 1170, `${row.catalogId} height`);
    assert.ok(existsSync(join(ROOT, 'public', entry.file.slice(1))),
      `${row.catalogId} file exists in the tree`);
    assert.equal(texturePath(row.catalogId), entry.file);
  }
});

test('the 4 port wraps are registered exactly once each (catalog 383 -> 711 with the 42 Jupiter 1 wraps + 92 hub + Christmas wraps + 24 god-planet graphics + 89 Phase 4 named-buildings graphics + 12 solar suite interface graphics + 24 full-site-sweep graphics + 10 solar-suite wraps + 15 perfect-storm loop wraps + 16 perfect-storm round-2 wraps + 12 alien-predator round-2 wraps + 58 backpack graphics + 10 wallet graphics)', () => {
  assert.equal(TEXTURE_DATABASE.length, 867);
  const portEntries = TEXTURE_DATABASE.filter((t) => t.file && t.file.startsWith('/textures/venus-port/'));
  assert.equal(portEntries.length, 4);
  const ids = portEntries.map((t) => t.id);
  assert.equal(new Set(ids).size, 4, 'port catalog ids are unique');
  for (const t of portEntries) {
    assert.match(t.md5, /^[0-9a-f]{32}$/, `${t.id} records an md5`);
    assert.ok(t.source.includes('Graphics Muse, Dec 8 2026'), `${t.id} source names the graphics Muse`);
  }
});

test('missingPortGraphics() is empty — every port surface has its graphic', () => {
  assert.deepEqual(missingPortGraphics(textureById), []);
});

test('every placed port JPG is byte-identical to its catalog md5', () => {
  for (const t of TEXTURE_DATABASE.filter((e) => e.file && e.file.startsWith('/textures/venus-port/'))) {
    const buf = readFileSync(join(ROOT, 'public', t.file.slice(1)));
    const md5 = createHash('md5').update(buf).digest('hex');
    assert.equal(md5, t.md5, `${t.id} tree file matches catalog md5`);
  }
});

test('platformSpawn rests each ship on the pad at its dock scale', () => {
  // Platform top local y 73.5 (arm 70 + platform centre 2 +
  // half-height 1.5); centre = top + bottom offset x scale.
  assert.equal(PLATFORM_TOP_LOCAL_Y, 73.5);
  const close = (a, b) => Math.abs(a - b) < 1e-9;
  const astraeus = platformSpawn('astraeus');
  assert.equal(astraeus.scale, 0.2);
  assert.ok(close(astraeus.position[1], 73.5 + 50 * 0.2), 'astraeus centre 83.5');
  assert.deepEqual(astraeus.position.slice(0, 1).concat(astraeus.position.slice(2)), [0, 0], 'centred on the pad');
  assert.equal(astraeus.rotationY, 0);
  const small = platformSpawn('ixion-small');
  assert.equal(small.scale, 1);
  assert.ok(close(small.position[1], 73.5 + 1.4), 'ixion-small centre 74.9');
  const long = platformSpawn('ixion-long');
  assert.equal(long.scale, 0.4);
  assert.ok(close(long.position[1], 73.5 + 1.4 * 0.4), 'ixion-long centre 74.06');
  const placeus = platformSpawn('placeus');
  assert.equal(placeus.scale, 0.45);
  assert.ok(close(placeus.position[1], 73.5 + 18 * 0.45), 'placeus centre 81.6');
  assert.equal(platformSpawn('nope'), null);
});

test('visibleDockShipIds shows only owned ships, minus the platform-spawned one', () => {
  assert.deepEqual(visibleDockShipIds(emptyFleet(), null), []);
  const fleet = buildShip(emptyFleet(), RICH_WALLET, 'astraeus', 1000).fleet;
  assert.ok(ownsShip(fleet, 'astraeus'));
  assert.deepEqual(visibleDockShipIds(fleet, null), ['astraeus']);
  // while it sits on the platform it must not appear twice
  assert.deepEqual(visibleDockShipIds(fleet, 'astraeus'), []);
  // on reload (no session spawn) it joins the dock row
  assert.deepEqual(visibleDockShipIds(fleet, null), ['astraeus']);
  // unknown ids are dropped — only DOCK_SHIPS can show
  const odd = { v: 1, ships: [{ shipId: 'astraeus', builtAtMs: 1, builtAt: 'venus-port' }, { shipId: 'nope', builtAtMs: 2, builtAt: 'venus-port' }] };
  assert.deepEqual(visibleDockShipIds(odd, null), ['astraeus']);
});

test('build then visible: a purchased ship joins the dock (and the layout follows)', () => {
  const platform = { x: 0, y: 0, z: 104 };
  const venus = { x: 0, y: 0, z: 0 };
  // nothing owned: the dock is empty (no showroom anymore)
  assert.deepEqual(visibleDockLayout(platform, venus, emptyFleet(), null), []);
  assert.equal(dockLayout(platform, venus, []).length, 0);
  // buy the Astraeus: it shows in the dock (on reload, no session spawn)
  const built = buildShip(emptyFleet(), RICH_WALLET, 'astraeus', 1000);
  assert.ok(!built.error);
  const shown = visibleDockLayout(platform, venus, built.fleet, null);
  assert.deepEqual(shown.map((e) => e.shipId), ['astraeus']);
  assert.deepEqual(shown[0].position, { x: -90, y: 0, z: 164 });
  // while it sits on the platform it is off the dock row
  assert.deepEqual(visibleDockLayout(platform, venus, built.fleet, 'astraeus'), []);
  // the unfiltered layout still holds all four (backward compatible)
  assert.equal(dockLayout(platform, venus).length, 4);
  assert.deepEqual(DOCK_SHIPS.map((s) => s.shipId), ['astraeus', 'ixion-small', 'placeus', 'ixion-long']);
});

test('notifyFleetChanged is a no-op without a window (node-safe)', () => {
  assert.equal(FLEET_CHANGED_EVENT, 'ships:fleet-changed');
  notifyFleetChanged('astraeus'); // must not throw in node
  notifyFleetChanged(null);
});

// ---- GLOW (Merlin Dec 8 ~05:44: ship exteriors glow, the port
// glows, interiors lit) ----
import {
  SHIP_EXTERIOR_GLOW, IXION_RING_DECK_GLOW, PORT_GLOW,
  PORT_PLATFORM_LIGHT, INTERIOR_LIGHTING, shipInteriorPointLightCount,
} from '../lib/ships/glow.js';
import { shipInteriorRooms } from '../lib/ships/interiors.js';

const HEX = /^#[0-9a-f]{6}$/;

test('glow: one hull tint per ship, low intensity, never washing the wrap', () => {
  for (const ship of ['astraeus', 'ixion', 'placeus']) {
    const g = SHIP_EXTERIOR_GLOW[ship];
    assert.match(g.emissive, HEX, `${ship} tint is a hex colour`);
    assert.ok(g.emissiveIntensity > 0 && g.emissiveIntensity < 1,
      `${ship} intensity ${g.emissiveIntensity} is a glow, not a wash`);
  }
  // Dec 15 visual boost: hull tints near-white so the wrap reads
  // true (saturated tints filtered it darker); the saturated
  // identity colour survives as the far-halo tint.
  assert.equal(SHIP_EXTERIOR_GLOW.astraeus.emissive, '#fff1e0');
  assert.equal(SHIP_EXTERIOR_GLOW.ixion.emissive, '#e8f0ff');
  assert.equal(SHIP_EXTERIOR_GLOW.placeus.emissive, '#fff6e0');
  assert.equal(SHIP_EXTERIOR_GLOW.astraeus.halo, '#ff8c42');
  assert.equal(SHIP_EXTERIOR_GLOW.ixion.halo, '#5a8cff');
  assert.equal(SHIP_EXTERIOR_GLOW.placeus.halo, '#ffc46b');
  // the Ixion ring-deck's gold trim glows gold, not blue.
  assert.equal(IXION_RING_DECK_GLOW.emissive, '#c9a227');
  assert.ok(IXION_RING_DECK_GLOW.emissiveIntensity > 0 && IXION_RING_DECK_GLOW.emissiveIntensity < 1);
});

test('glow: the port glows cool blue, the platform light is one bounded light', () => {
  assert.match(PORT_GLOW.emissive, HEX);
  assert.ok(PORT_GLOW.emissiveIntensity > 0 && PORT_GLOW.emissiveIntensity < 1);
  assert.equal(PORT_GLOW.emissive, '#dfeaff', 'near-white cool (Dec 15 boost) — wrap reads true');
  assert.match(PORT_PLATFORM_LIGHT.color, HEX);
  assert.equal(PORT_PLATFORM_LIGHT.intensity, 300, 'physical intensity (Dec 15 boost)');
  assert.equal(PORT_PLATFORM_LIGHT.distance, 110);
});

test('glow: interiors — one ambient, one light per room, one per stair', () => {
  assert.match(INTERIOR_LIGHTING.ambient.color, HEX);
  assert.ok(INTERIOR_LIGHTING.ambient.intensity > 0 && INTERIOR_LIGHTING.ambient.intensity < 1);
  assert.equal(INTERIOR_LIGHTING.room.color, '#ffd9a0');
  assert.equal(INTERIOR_LIGHTING.room.intensity, 20, 'physical room intensity (Dec 15 boost)');
  assert.equal(INTERIOR_LIGHTING.room.decay, 2);
  assert.ok(INTERIOR_LIGHTING.room.distanceExtra > 0, 'room reach is room-sized');
  assert.equal(INTERIOR_LIGHTING.stair.intensity, 6);
  assert.equal(INTERIOR_LIGHTING.stair.distance, 12, 'stair light reach is ramp-sized');
  assert.equal(INTERIOR_LIGHTING.poolMax, 6, 'nearest-room light pool cap');
  // Astraeus 7 rooms + 0 stairs, Ixion 10 + 1, Placeus 6 + 3.
  assert.equal(shipInteriorPointLightCount('astraeus'), 7);
  assert.equal(shipInteriorPointLightCount('ixion'), 11);
  assert.equal(shipInteriorPointLightCount('placeus'), 9);
  assert.equal(shipInteriorPointLightCount('nope'), 0);
  // the counts follow the room model (no drift between lib and data)
  for (const ship of ['astraeus', 'ixion', 'placeus']) {
    assert.ok(shipInteriorPointLightCount(ship) >= shipInteriorRooms(ship).length);
  }
});

test('glow: the ship + port + interior components wire the glow lib (source check)', () => {
  const src = (p) => readFileSync(join(ROOT, p), 'utf8');
  for (const p of [
    'components/ships/OdysseyShip.jsx',
    'components/ships/RotaryShip.jsx',
    'components/ships/PlaceusShip.jsx',
    'components/ships/VenusPort.jsx',
    'components/ships/ShipInteriorScene.jsx',
  ]) {
    assert.ok(src(p).includes('lib/ships/glow'), `${p} imports the glow lib`);
  }
  // exteriors + port emit through the wrap texture (the wrap is
  // the surface, the glow is the light)
  for (const p of [
    'components/ships/OdysseyShip.jsx',
    'components/ships/RotaryShip.jsx',
    'components/ships/PlaceusShip.jsx',
    'components/ships/VenusPort.jsx',
  ]) {
    assert.ok(src(p).includes('emissiveMap'), `${p} sets emissiveMap on its wraps`);
  }
  // interiors: an ambient over the mounted scene + a light per stair
  const scene = src('components/ships/ShipInteriorScene.jsx');
  assert.ok(scene.includes('<ambientLight'), 'interior scene has an ambient light');
  assert.ok(scene.includes('INTERIOR_LIGHTING.stair'), 'interior scene lights the stair ramps');
  // the console is untouched: its glass screens stay clear until
  // pressed — nothing lights a screen as if it were on.
  const consoleSrc = src('components/ships/ShipConsole.jsx');
  assert.ok(!consoleSrc.includes('lib/ships/glow'), 'ShipConsole does not take the glow lib');
  assert.ok(!consoleSrc.includes('emissiveMap'), 'ShipConsole adds no emissive to its screens');
});

// ---- ROUND 2 (Merlin Dec 8 ~05:58-06:02: one-way mirror, click
// to enter, moving booster graphics, sectional rendering, the
// corrected mutual-exclusion rule) ----
import { BOOSTER_FLOW, scrollFlowTexture } from '../lib/ships/glow.js';
import { shipCockpitEntry, SHIP_COCKPIT_ENTRY } from '../lib/ships/mount.js';
import {
  shipInteriorSections, sectionsCoverRooms, sectionForRoom,
  adjacentSections, roomAtPosition, visibleSectionsForPosition,
} from '../lib/ships/sections.js';
import { SHIP_WRAP_PLAN } from '../lib/ships/wraps.js';

test('booster flow: only the 4 signature glow/flow graphics move, on the right axes', () => {
  // Astraeus blue flame/exhaust + orange reactor core, Ixion blue
  // track around the ring, Placeus jet glow — the most important
  // ones only (Merlin Dec 8 ~05:59). Everything else stays still.
  assert.deepEqual(Object.keys(BOOSTER_FLOW).sort(), [
    'astraeus-exhaust', 'astraeus-reactor-core', 'ixion-track', 'placeus-jet-glow',
  ]);
  // flame/jets stream aft (v falls on the cone) and the core churns
  // slowly; the track runs around the ring with the pods (u rises).
  assert.equal(BOOSTER_FLOW['astraeus-exhaust'].axis, 'y');
  assert.ok(BOOSTER_FLOW['astraeus-exhaust'].rate < 0, 'exhaust streams aft');
  assert.equal(BOOSTER_FLOW['astraeus-reactor-core'].axis, 'y');
  assert.ok(BOOSTER_FLOW['astraeus-reactor-core'].rate > 0, 'core feeds aft');
  assert.ok(Math.abs(BOOSTER_FLOW['astraeus-reactor-core'].rate) < Math.abs(BOOSTER_FLOW['astraeus-exhaust'].rate), 'core churns slower than the flame');
  assert.equal(BOOSTER_FLOW['ixion-track'].axis, 'x');
  assert.ok(BOOSTER_FLOW['ixion-track'].rate > 0, 'track runs with the pods');
  assert.equal(BOOSTER_FLOW['placeus-jet-glow'].axis, 'y');
  assert.ok(BOOSTER_FLOW['placeus-jet-glow'].rate < 0, 'jets stream aft');
  for (const [name, f] of Object.entries(BOOSTER_FLOW)) {
    assert.ok(Number.isFinite(f.rate) && Math.abs(f.rate) <= 1, `${name} rate is sane`);
  }
});

test('booster flow: scrollFlowTexture moves a texture offset and wraps mod 1', () => {
  const tex = { offset: { x: 0.9, y: 0.9 } };
  scrollFlowTexture(tex, 1, { axis: 'y', rate: -0.5 });
  assert.ok(Math.abs(tex.offset.y - 0.4) < 1e-9, 'offset falls by rate*dt');
  assert.equal(tex.offset.x, 0.9, 'the other axis is untouched');
  scrollFlowTexture(tex, 2, { axis: 'y', rate: -0.5 });
  assert.ok(Math.abs(tex.offset.y - 0.4) < 1e-9, 'offset wraps mod 1 (0.4 - 1.0 -> 0.4)');
  scrollFlowTexture(null, 1, { axis: 'y', rate: -0.5 });
  scrollFlowTexture({ offset: null }, 1, { axis: 'y', rate: -0.5 });
});

test('cockpit entry: each ship spawns in its cockpit, facing out through the mirror', () => {
  // Astraeus bridge faces the bow dome (-x); Ixion cockpit faces
  // the ring-deck airlock (+x, mirror dome overhead); Placeus
  // cockpit faces the nose/canopy (-x). Consoles a step away.
  assert.equal(SHIP_COCKPIT_ENTRY.astraeus.room, 'bridge');
  assert.equal(SHIP_COCKPIT_ENTRY.astraeus.yaw, Math.PI / 2);
  assert.equal(SHIP_COCKPIT_ENTRY.ixion.room, 'cockpit');
  assert.equal(SHIP_COCKPIT_ENTRY.ixion.yaw, -Math.PI / 2);
  assert.equal(SHIP_COCKPIT_ENTRY.placeus.room, 'cockpit');
  assert.equal(SHIP_COCKPIT_ENTRY.placeus.yaw, Math.PI / 2);
  for (const id of ['astraeus', 'ixion', 'placeus']) {
    const e = shipCockpitEntry(id);
    assert.ok(e && Number.isFinite(e.x) && Number.isFinite(e.y) && Number.isFinite(e.z), `${id} entry has a position`);
    assert.equal(e.yaw, SHIP_COCKPIT_ENTRY[id].yaw, `${id} entry yaw matches`);
  }
  assert.equal(shipCockpitEntry('no-such-ship'), null);
});

test('sections: every room belongs to exactly one section; adjacency is symmetric', () => {
  for (const id of ['astraeus', 'ixion', 'placeus']) {
    assert.ok(sectionsCoverRooms(id), `${id} sections cover every room exactly once`);
    const sections = shipInteriorSections(id);
    assert.ok(sections.length >= 3, `${id} has at least 3 sections`);
    for (const s of sections) {
      assert.ok(s.rooms.length > 0, `${id}/${s.id} is not empty`);
      for (const adj of adjacentSections(id, s.id)) {
        const other = sections.find((o) => o.id === adj);
        assert.ok(other, `${id}/${s.id} names a real adjacent section ${adj}`);
        assert.ok(adjacentSections(id, adj).includes(s.id), `${id} adjacency is symmetric (${s.id} <-> ${adj})`);
      }
    }
  }
  assert.equal(shipInteriorSections('astraeus').length, 3);
  assert.equal(shipInteriorSections('ixion').length, 3);
  assert.equal(shipInteriorSections('placeus').length, 4);
});

test('sections: the walker sees only their section + adjacents', () => {
  // Astraeus mid is adjacent to both fore and aft — honest worst
  // case, all three render. Placeus med-bay sees bottom + middle
  // + below (its own section and its neighbours).
  assert.equal(roomAtPosition('astraeus', -30, 0, 0), 'dome');
  assert.equal(roomAtPosition('astraeus', 4, 0, 0), 'spine');
  assert.deepEqual(visibleSectionsForPosition('astraeus', 4, 0, 0).sort(), ['aft', 'fore', 'mid']);
  assert.equal(roomAtPosition('placeus', 0, 10, 0), 'farm');
  assert.equal(roomAtPosition('placeus', 0, 2, 0), 'med-bay');
  assert.deepEqual(visibleSectionsForPosition('placeus', 0, 2, 0).sort(), ['below', 'bottom', 'middle']);
  assert.equal(roomAtPosition('ixion', 0, -2, 0), 'drive-room');
  assert.equal(sectionForRoom('placeus', 'med-bay'), 'bottom');
  assert.equal(sectionForRoom('ixion', 'cockpit'), 'centre');
  assert.equal(roomAtPosition('no-such-ship', 0, 0, 0), null);
  assert.deepEqual(visibleSectionsForPosition('no-such-ship', 0, 0, 0), []);
});

test('one-way mirror: all three cockpits render it as a material, never a wrap', () => {
  const src = (p) => readFileSync(join(ROOT, p), 'utf8');
  for (const p of [
    'components/ships/OdysseyShip.jsx',
    'components/ships/RotaryShip.jsx',
    'components/ships/PlaceusShip.jsx',
  ]) {
    assert.ok(src(p).includes('OneWayMirror'), `${p} renders the one-way mirror`);
  }
  const mirror = src('components/ships/OneWayMirror.jsx');
  assert.ok(mirror.includes('FrontSide'), 'outer shell faces out');
  assert.ok(mirror.includes('BackSide'), 'inner shell faces in');
  // the canopy surfaces have NO wrap rows — a mirror is a material,
  // not a graphic; the wrap plan never textures glass.
  const rows = Object.values(SHIP_WRAP_PLAN).flat();
  assert.equal(rows.length, 76, 'wrap plan still 76 rows');
  for (const surface of ['astraeus-bow-dome', 'ixion-cockpit-canopy', 'placeus-canopy']) {
    assert.equal(rows.filter((r) => r.surface === surface).length, 0, `${surface} has no wrap`);
  }
});

test('click-to-enter + mutual exclusion: dock and frames board on tap, hide inside', () => {
  const src = (p) => readFileSync(join(ROOT, p), 'utf8');
  const dock = src('components/ships/ShipsDock.jsx');
  assert.ok(dock.includes('onBoardShip'), 'dock takes the board callback');
  assert.ok(dock.includes('visible={!insideThisShip}'), 'dock hides the entered ship (cached, not destroyed)');
  assert.ok(dock.includes('interiorIdForDockShip'), 'dock maps the ship to its interior');
  const frames = src('components/ships/ShipInteriors.jsx');
  assert.ok(frames.includes('onBoardShip'), 'frames take the board callback');
  assert.ok(frames.includes('visible={!hidden}'), 'frame hides with its ship while inside');
  const home = src('components/HomeScene.jsx');
  assert.ok(home.includes('const onBoardShip = useCallback'), 'HomeScene defines the board callback');
  assert.ok(home.includes('boardRequested: null'), 'board flag starts null');
  assert.ok(home.includes('shipInteriorRef.current.boardRequested'), 'controller consumes the board flag');
  assert.ok(home.includes('shipCockpitEntry(boardId)'), 'board lands in the cockpit');
});

test('sectional rendering: the interior scene renders by section, exit in the first', () => {
  const src = (p) => readFileSync(join(ROOT, p), 'utf8');
  const scene = src('components/ships/ShipInteriorScene.jsx');
  assert.ok(scene.includes('shipInteriorSections'), 'scene groups rooms by section');
  assert.ok(scene.includes('visibleSectionsForPosition'), 'scene computes visible sections from the walker');
  assert.ok(scene.includes('useFrame'), 'scene flips section visibility per frame');
  assert.ok(scene.includes('firstSectionId'), 'exit portal lives in the first room section');
  assert.ok(scene.includes('stairRefs'), 'stairs render with either endpoint section');
});

// ---- Venus Port Glow round (Merlin Dec 8 ~07:18–07:21: the port
// itself, then Venus, then ALL the planets, plus a miniature
// rainbow ring around Venus) ----
import {
  PLANET_GLOW_SHELL_SCALE, PLANET_GLOW, VENUS_RAINBOW_RING,
} from '../lib/ships/glow.js';
import { PLANETS } from '../lib/god-orbits.js';

test('port glow (stronger): the port glows clearly, wraps never wash out', () => {
  assert.equal(PORT_GLOW.emissive, '#dfeaff', 'near-white cool (Dec 15 boost)');
  assert.equal(PORT_GLOW.emissiveIntensity, 0.6, 'clearly glowing, rides the unified ramp');
  assert.ok(PORT_GLOW.emissiveIntensity > 0 && PORT_GLOW.emissiveIntensity < 1, 'still under 1, wraps never wash out');
  assert.equal(PORT_PLATFORM_LIGHT.color, '#7fb2ff');
  assert.equal(PORT_PLATFORM_LIGHT.intensity, 300, 'physical intensity (Dec 15 boost — was 1.0, ~nothing at 10 m)');
  assert.equal(PORT_PLATFORM_LIGHT.distance, 110);
});

test('planet glow: every hub planet has a glow tint in its own colours', () => {
  assert.equal(PLANET_GLOW_SHELL_SCALE, 1.04, 'shell sits just outside the surface');
  assert.ok(PLANET_GLOW_SHELL_SCALE > 1 && PLANET_GLOW_SHELL_SCALE < 1.1, 'subtle halo, not a balloon');
  for (const p of PLANETS) {
    assert.match(p.glow, HEX, `${p.key} has a glow tint`);
    assert.equal(p.glow, PLANET_GLOW[p.key], `${p.key} table glow matches the lib map`);
  }
  // The tints suit their planets (spot-check the ones with a
  // strong identity — blue Neptune, cyan Uranus, gold Venus).
  assert.equal(PLANET_GLOW.neptune, '#4a7dd8', 'Neptune deep blue');
  assert.equal(PLANET_GLOW.uranus, '#8fd8d8', 'Uranus pale cyan');
  assert.equal(PLANET_GLOW.venus, '#e8c88a', 'Venus warm cream/gold');
  assert.equal(PLANET_GLOW['miles-vault'], '#3a8a92', 'the vault teal, brighter than its #14343a surface');
});

test('venus rainbow ring: miniature, rainbow, Venus-only', () => {
  const venus = PLANETS.find((p) => p.key === 'venus');
  assert.ok(venus.rings, 'Venus has a rings entry');
  assert.equal(venus.rings.rainbow, true, 'rainbow, not a texture');
  assert.equal(venus.rings.inner, VENUS_RAINBOW_RING.inner);
  assert.equal(venus.rings.outer, VENUS_RAINBOW_RING.outer);
  assert.equal(VENUS_RAINBOW_RING.inner, 44, 'inner 1.29x the radius');
  assert.equal(VENUS_RAINBOW_RING.outer, 56, 'outer 1.65x the radius');
  assert.ok(VENUS_RAINBOW_RING.outer < 2 * venus.radius, 'miniature — outer under 2x the radius');
  assert.ok((VENUS_RAINBOW_RING.outer - VENUS_RAINBOW_RING.inner) < 54,
    'a 12-unit band, far narrower than Saturn (54)');
  assert.equal(VENUS_RAINBOW_RING.colors.length, 7, 'seven rainbow bands');
  for (const c of VENUS_RAINBOW_RING.colors) assert.match(c, HEX);
  assert.equal(VENUS_RAINBOW_RING.colors[0], '#ff0000', 'inner band red');
  assert.equal(VENUS_RAINBOW_RING.colors[6], '#9400d3', 'outer band violet');
  assert.ok(VENUS_RAINBOW_RING.opacity > 0 && VENUS_RAINBOW_RING.opacity < 1, 'subtle, never opaque');
  // No other planet gets a rainbow ring.
  for (const p of PLANETS) {
    if (p.key === 'venus') continue;
    assert.ok(!p.rings || !p.rings.rainbow, `${p.key} has no rainbow ring`);
  }
  // Saturn keeps its own (textured) rings — untouched.
  const saturn = PLANETS.find((p) => p.key === 'saturn');
  assert.equal(saturn.rings.texture, '/planets/saturn-rings.jpg');
  assert.ok(!saturn.rings.rainbow, 'Saturn is not rainbow');
});

test('planet glow + rainbow ring: wired in PlanetBody, Mars pattern', () => {
  const src = (p) => readFileSync(join(ROOT, p), 'utf8');
  const home = src('components/HomeScene.jsx');
  assert.ok(home.includes("from '../lib/ships/glow'"), 'HomeScene imports the glow lib');
  assert.ok(home.includes('PLANET_GLOW_SHELL_SCALE'), 'shell scale from the lib');
  assert.ok(home.includes('VENUS_RAINBOW_RING'), 'ring constants from the lib');
  assert.ok(home.includes('function PlanetGlowShell'), 'glow shell component exists');
  assert.ok(home.includes('THREE.AdditiveBlending'), 'additive, like the Mars shell');
  assert.ok(home.includes('THREE.BackSide'), 'BackSide, like the Mars shell');
  assert.ok(home.includes('glowColor'), 'the shell takes the planet tint as a uniform');
  assert.ok(home.includes('planet.glow || planet.color'), 'PLANETS use glow, user planets fall back to seed colour');
  assert.ok(home.includes('<PlanetGlowShell'), 'PlanetBody renders the shell');
  assert.ok(home.includes('createLinearGradient'), 'rainbow drawn as a gradient');
  assert.ok(home.includes('CanvasTexture'), 'rainbow is a canvas texture, not a file');
  assert.ok(home.includes('meshBasicMaterial'), 'rainbow ring is a basic material (reads as light)');
  assert.ok(home.includes('planet.rings.rainbow'), 'rainbow branch is conditional');
  // Earth, Mars and the Sun keep their own glow — not rebuilt here.
  assert.ok(home.includes('MarsBackground'), 'Mars keeps its own shell');
});
