// tests/ships-glow-boost.test.mjs — SHIPS VISUAL BOOST stage 1+2
// (Dec 15, 2026, staged, no push; plan section C). Pins: fog:false
// on every exterior ship/port/beacon/airlock material, near-white
// hull/port emissive tints, metalness down, physical point-light
// intensities with the distance gate + nearest-only cap, interior
// per-room colours + <=6 pool + emissive lift + ceiling strips,
// instanced running lights, far halo, additive engine cores, lit
// Placeus porthole discs. Glow law: hull/port emissive stays on
// the unified 0.6 -> 1.0 ramp; toneMapped:false accents are
// flagged in lib/ships/glow.js, colours <= 1, halo opacity <= 0.35.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SHIP_EXTERIOR_GLOW, PORT_GLOW, PORT_PLATFORM_LIGHT, PORT_BEACON_LIGHT,
  SHIP_POINT_LIGHTS, AIRLOCK_LIGHT, EXTERIOR_LIGHT_GATE_M,
  INTERIOR_LIGHTING, interiorRoomLight,
  RUNNING_LIGHT_COLORS, runningLightBrightness,
  FAR_HALO, haloOpacity, haloWorldSize,
  registerExteriorLights, updateExteriorLightGate,
} from '../lib/ships/glow.js';
import { shipInteriorRooms } from '../lib/ships/interiors.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => readFileSync(join(ROOT, p), 'utf8');
const HEX = /^#[0-9a-f]{6}$/;

const EXTERIOR_FILES = [
  'components/ships/OdysseyShip.jsx',
  'components/ships/PlaceusShip.jsx',
  'components/ships/RotaryShip.jsx',
  'components/ships/VenusPort.jsx',
  'components/ships/ShipInteriors.jsx',
  'components/ships/OneWayMirror.jsx',
  'components/ships/ShipGlowFx.jsx',
];

test('boost: every exterior ship/port/beacon/airlock material is fog:false', () => {
  for (const p of EXTERIOR_FILES) {
    const text = src(p);
    // Every material JSX tag (single- or multi-line) must carry
    // fog={false} before its closing />.
    const tags = text.match(/<mesh(?:Standard|Basic)Material\b[^>]*\/>/g) || [];
    const spriteTags = text.match(/<spriteMaterial\b[^>]*\/>/g) || [];
    assert.ok(tags.length + spriteTags.length > 0, `${p} has materials`);
    for (const tag of [...tags, ...spriteTags]) {
      assert.ok(tag.includes('fog={false}'), `${p} material without fog:false: ${tag.slice(0, 120)}`);
    }
  }
});

test('boost: hull/port emissive near-white, accents keep saturated colour', () => {
  assert.equal(SHIP_EXTERIOR_GLOW.astraeus.emissive, '#fff1e0');
  assert.equal(SHIP_EXTERIOR_GLOW.ixion.emissive, '#e8f0ff');
  assert.equal(SHIP_EXTERIOR_GLOW.placeus.emissive, '#fff6e0');
  assert.equal(PORT_GLOW.emissive, '#dfeaff');
  // Near-white = every channel >= 0xd0, so the wrap reads true.
  for (const hex of ['#fff1e0', '#e8f0ff', '#fff6e0', '#dfeaff']) {
    for (const ch of [1, 3, 5]) {
      assert.ok(parseInt(hex.slice(ch, ch + 2), 16) >= 0xd0, `${hex} channel near-white`);
    }
  }
  // Accents stay saturated in the components.
  assert.ok(src('components/ships/OdysseyShip.jsx').includes('emissive={REACTOR_COLOR}'));
  assert.ok(src('components/ships/RotaryShip.jsx').includes('emissive="#3f8cff"'));
  assert.ok(src('components/ships/PlaceusShip.jsx').includes('emissive={SEED_GOLD_COLOR}'));
  assert.ok(src('components/ships/VenusPort.jsx').includes('emissive="#ffbe4a"'));
});

test('boost: hull metalness 0.2-0.35, gold discs 0.4 (mirror excepted)', () => {
  for (const p of EXTERIOR_FILES) {
    if (p.endsWith('OneWayMirror.jsx')) continue; // it IS a mirror
    const text = src(p);
    for (const m of text.matchAll(/metalness(?:=\{|: )([0-9.]+)/g)) {
      const v = Number(m[1]);
      assert.ok(v <= 0.4, `${p} metalness ${v} <= 0.4`);
    }
  }
  assert.ok(src('components/ships/PlaceusShip.jsx').includes('metalness={0.4}'), 'gold discs 0.8 -> 0.4');
});

test('boost: physical point-light intensities pinned', () => {
  assert.deepEqual(SHIP_POINT_LIGHTS.astraeus.reactor, { intensity: 300, distance: 90 });
  assert.deepEqual(SHIP_POINT_LIGHTS.astraeus.exhaust, { intensity: 500, distance: 110 });
  assert.deepEqual(SHIP_POINT_LIGHTS.placeus.centre, { intensity: 100, distance: 55 });
  assert.deepEqual(SHIP_POINT_LIGHTS.placeus.jets, { intensity: 150, distance: 60 });
  assert.equal(SHIP_POINT_LIGHTS.ixion.cockpit.intensity, 80);
  assert.deepEqual(SHIP_POINT_LIGHTS.ixion.track, { intensity: 120, distance: 70 });
  assert.deepEqual(
    { intensity: PORT_BEACON_LIGHT.intensity, distance: PORT_BEACON_LIGHT.distance },
    { intensity: 200, distance: 130 },
  );
  assert.deepEqual(
    { intensity: PORT_PLATFORM_LIGHT.intensity, distance: PORT_PLATFORM_LIGHT.distance },
    { intensity: 300, distance: 110 },
  );
  assert.deepEqual(
    { intensity: AIRLOCK_LIGHT.intensity, distance: AIRLOCK_LIGHT.distance },
    { intensity: 40, distance: 25 },
  );
  assert.equal(EXTERIOR_LIGHT_GATE_M, 300);
  // Components wire them with decay 2.
  for (const p of EXTERIOR_FILES.slice(0, 5)) {
    assert.ok(src(p).includes('decay={2}'), `${p} physical decay`);
    assert.ok(src(p).includes('useExteriorLights'), `${p} registers with the gate`);
  }
});

test('boost: exterior gate — nearest ship/port/airlock only, off beyond 300', () => {
  const anchorAt = (x, y, z) => ({
    getWorldPosition(target) {
      target.setFromMatrixPosition({ elements: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, x, y, z, 1] });
      return target;
    },
  });
  const mk = () => [{ visible: true }, { visible: true }];
  const shipNear = mk(); const shipFar = mk();
  const portNear = mk(); const portFar = mk();
  const airNear = [{ visible: true }]; const airFar = [{ visible: true }];
  const offs = [
    registerExteriorLights('test-ship-near', 'ship', anchorAt(10, 0, 0), shipNear),
    registerExteriorLights('test-ship-far', 'ship', anchorAt(100, 0, 0), shipFar),
    registerExteriorLights('test-port-near', 'port', anchorAt(0, 20, 0), portNear),
    registerExteriorLights('test-port-far', 'port', anchorAt(0, 200, 0), portFar),
    registerExteriorLights('test-air-near', 'airlock', anchorAt(5, 0, 0), airNear),
    registerExteriorLights('test-air-far', 'airlock', anchorAt(50, 0, 0), airFar),
  ];
  try {
    updateExteriorLightGate({ x: 0, y: 0, z: 0 });
    assert.ok(shipNear.every((l) => l.visible), 'nearest ship on');
    assert.ok(shipFar.every((l) => !l.visible), 'farther ship capped off');
    assert.ok(portNear.every((l) => l.visible), 'nearest port on');
    assert.ok(portFar.every((l) => !l.visible), 'farther port capped off');
    assert.ok(airNear[0].visible && !airFar[0].visible, 'nearest airlock only');
    // Beyond the gate everything goes dark.
    updateExteriorLightGate({ x: 1000, y: 0, z: 0 });
    for (const group of [shipNear, shipFar, portNear, portFar, airNear, airFar]) {
      assert.ok(group.every((l) => !l.visible), 'all off beyond 300');
    }
  } finally {
    offs.forEach((off) => off());
  }
});

test('boost: interior per-room colours, physical room/stair, pool <= 6', () => {
  assert.equal(interiorRoomLight('farm').color, '#e8ffd8');
  assert.equal(interiorRoomLight('food-court').color, '#ffd9a0');
  assert.equal(interiorRoomLight('med-bay').color, '#eaf4ff');
  assert.equal(interiorRoomLight('cockpit').color, '#7fa8ff');
  assert.ok(interiorRoomLight('cockpit').intensity < INTERIOR_LIGHTING.room.intensity, 'cockpit dim');
  for (const id of ['reactor', 'engineering', 'engine-room', 'drive-room']) {
    assert.equal(interiorRoomLight(id).color, '#ff9a4a', `${id} orange`);
  }
  for (const id of ['hall-east', 'spine', 'ring', 'pod-room']) {
    assert.equal(interiorRoomLight(id).color, '#ffe3c0', `${id} neutral warm`);
  }
  assert.equal(interiorRoomLight('no-such-room').color, INTERIOR_LIGHTING.room.color, 'warm fallback');
  // Every real room resolves to a hex colour.
  for (const ship of ['astraeus', 'ixion', 'placeus']) {
    for (const room of shipInteriorRooms(ship)) {
      assert.match(interiorRoomLight(room.id).color, HEX, `${ship}/${room.id}`);
    }
  }
  assert.equal(INTERIOR_LIGHTING.room.intensity, 20);
  assert.equal(INTERIOR_LIGHTING.room.decay, 2);
  assert.equal(INTERIOR_LIGHTING.stair.intensity, 6);
  assert.equal(INTERIOR_LIGHTING.stair.distance, 12);
  assert.equal(INTERIOR_LIGHTING.poolMax, 6);
  assert.equal(INTERIOR_LIGHTING.wrapEmissive, '#2a2622');
  const scene = src('components/ships/ShipInteriorScene.jsx');
  assert.ok(scene.includes('INTERIOR_LIGHTING.poolMax'), 'scene enforces the pool');
  assert.ok(scene.includes('roomLightRefs'), 'scene pools room lights by ref');
  assert.ok(scene.includes('interiorRoomLight(room.id)'), 'per-room colour wired');
});

test('boost: interior wraps emissiveMap = same tiled clone, strips per room', () => {
  const scene = src('components/ships/ShipInteriorScene.jsx');
  assert.ok(scene.includes('emissiveMap={tiled}'), 'walls share the tiled clone');
  assert.ok(scene.includes('emissiveMap={floorTiled}'), 'floors share the tiled clone');
  assert.ok(scene.includes('emissiveMap={pTiled}'), 'props share the tiled clone');
  assert.ok(scene.includes('INTERIOR_LIGHTING.wrapEmissive'), 'dark lift colour');
  assert.ok(scene.includes('strip-${dz}'), 'ceiling light strips');
  assert.ok(scene.includes('color={roomLight.color}'), 'strips wear the room colour');
  // tiledTexture memoised per texture + size.
  const tex = src('components/ships/shipTextures.jsx');
  assert.ok(tex.includes('tiledCache'), 'tiled clones memoised');
  assert.ok(tex.includes('WeakMap'), 'cache keyed on the source texture');
  // Console untouched: screens stay clear until pressed.
  const consoleSrc = src('components/ships/ShipConsole.jsx');
  assert.ok(!consoleSrc.includes('emissiveMap'), 'ShipConsole screens unchanged');
});

test('boost: running lights instanced + blink, halo ramp, engine cores', () => {
  assert.equal(RUNNING_LIGHT_COLORS.port, '#ff2a2a');
  assert.equal(RUNNING_LIGHT_COLORS.starboard, '#2aff5a');
  assert.equal(RUNNING_LIGHT_COLORS.strobe, '#ffffff');
  assert.match(RUNNING_LIGHT_COLORS.gold, HEX);
  assert.equal(runningLightBrightness('strobe', 0.02), 1, 'strobe flash');
  assert.ok(runningLightBrightness('strobe', 0.5) < 0.1, 'strobe dark between flashes');
  assert.ok(runningLightBrightness('port', 1) > 0.4, 'nav never fully dark');
  assert.ok(runningLightBrightness('gold', 3) > 0.8, 'gold strip steady');
  // Halo: invisible near, capped far, min screen size with cap.
  assert.equal(haloOpacity(50), 0);
  assert.equal(haloOpacity(FAR_HALO.farM + 100), FAR_HALO.maxOpacity);
  assert.ok(FAR_HALO.maxOpacity <= 0.35, 'halo inside the glow law');
  assert.equal(haloWorldSize(10, 0), 26, 'base 2.6R');
  assert.equal(haloWorldSize(10, 10000), 80, 'cap 8R');
  assert.ok(haloWorldSize(10, 2000) >= 60, 'min screen clamp grows with distance');
  const fx = src('components/ships/ShipGlowFx.jsx');
  assert.ok(fx.includes('<instancedMesh'), 'running lights instanced');
  assert.ok(fx.includes('setColorAt'), 'blink through instanceColor');
  assert.ok(fx.includes('toneMapped={false}'), 'running lights toneMapped false (flagged)');
  assert.ok(fx.includes('<sprite'), 'far halo sprite');
  assert.ok(fx.includes('AdditiveBlending'), 'halo + cores additive');
  for (const p of EXTERIOR_FILES.slice(0, 4)) {
    const text = src(p);
    assert.ok(text.includes('<RunningLights'), `${p} running lights`);
    assert.ok(text.includes('<FarHalo'), `${p} far halo`);
  }
  assert.ok(src('components/ships/OdysseyShip.jsx').includes('<EngineCore'), 'astraeus cores');
  assert.ok(src('components/ships/PlaceusShip.jsx').includes('<EngineCore'), 'placeus jet cores');
  assert.ok(src('components/ships/RotaryShip.jsx').includes('track core'), 'ixion track core');
  // Lit porthole discs on Placeus.
  const placeus = src('components/ships/PlaceusShip.jsx');
  assert.ok(placeus.includes("part.id.startsWith('porthole-')"), 'porthole discs');
  assert.ok(placeus.includes('<circleGeometry'), 'disc geometry');
});
