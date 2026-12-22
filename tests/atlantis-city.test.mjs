// Atlantis / Olympus Anchor guard (Merlin Dec 21): exact specs,
// scaled prototype FIRST + literal 5 km same world law, 500
// housing, 24 thrusters, roll, DPS/AIS, true-direction movement,
// no barriers, blueprint SPECS kept, circle orbs / INFO 7 s.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ANCHOR, DISTRICTS, MODES, RINGS, dpsReadout, layoutCity,
  lodTier, modeSpec, rollAngle, specRows, stepPlayer,
} from '../lib/atlantis/city.js';

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n += 1; };

// Exact prospectus numbers.
ok(ANCHOR.diameterM === 5000, '5 km diameter');
ok(ANCHOR.areaKm2 === 19.6, '19.6 km2');
ok(Math.abs(Math.PI * 2.5 ** 2 - 19.635) < 0.01, 'area math honest');
ok(ANCHOR.draftM === 85, '85 m draft');
ok(ANCHOR.massMt === 500 && ANCHOR.massKg === 500000000000, '500 Mt');
ok(ANCHOR.hull.includes('karbonite') && ANCHOR.hull.includes('titanium-basalt'), 'hull material');
ok(ANCHOR.housingUnits === 500, '500 housing');
ok(ANCHOR.soilM3 === 300000, 'soil volume');
ok(ANCHOR.thrusters === 24, '24 thrusters');
ok(ANCHOR.domeSealMinutes === 8, 'dome seal < 8 min');

// Scaled prototype first, literal after, same law.
ok(MODES.scaled.label === 'SCALED PROTOTYPE' && MODES.literal.label === 'LITERAL 5KM', 'honest labels');
const scaled = modeSpec('scaled');
const literal = modeSpec('literal');
ok(scaled.diameter === 250 && scaled.scaleText === '1:20', 'scaled 250 m at 1:20');
ok(literal.diameter === 5000 && literal.radius === 2500, 'literal 5 km');
ok(Math.abs(scaled.draft - 4.25) < 1e-9 && literal.draft === 85, 'draft scales');
ok(literal.dprCap <= 1.5 && scaled.dprCap <= 2, 'DPR caps');
ok(literal.flySpeed > scaled.flySpeed, 'literal fly crosses 5 km');

for (const mode of ['scaled', 'literal']) {
  const city = layoutCity(mode);
  const spec = modeSpec(mode);
  ok(city.housing.length === 500, `${mode}: exactly 500 housing units`);
  ok(city.thrusters.length === 24, `${mode}: exactly 24 thrusters`);
  ok(city.trees.length > 400, `${mode}: forest present (${city.trees.length})`);
  ok(city.honeycomb.length > 300, `${mode}: honeycomb deck (${city.honeycomb.length})`);
  ok(city.districts.length === 6 && DISTRICTS.length === 6, `${mode}: 6 districts`);
  const inRing = (h, ring) => {
    const f = Math.hypot(h.x, h.z) / spec.radius;
    return f >= ring[0] - 0.01 && f <= ring[1] + 0.01;
  };
  ok(city.housing.every((h) => inRing(h, RINGS.innerHousing) || inRing(h, RINGS.outerHousing)),
    `${mode}: housing only in housing rings`);
  ok(city.honeycomb.every((c) => {
    const f = Math.hypot(c.x, c.z) / spec.radius;
    return f >= RINGS.forest[0] - 0.02 && f <= RINGS.forest[1] + 0.02;
  }), `${mode}: honeycomb under forest ring`);
  ok(city.thrusters.every((t) => Math.abs(Math.hypot(t.x, t.z) - spec.radius * 0.985) < 0.01),
    `${mode}: thrusters on the rim`);
  ok(city.thrusters.every((t) => t.y < -spec.freeboard), `${mode}: thrusters below waterline`);
  const districtsUsed = new Set(city.housing.map((h) => h.district));
  ok(districtsUsed.size === 6, `${mode}: housing in all districts`);
  // Deterministic layout.
  ok(JSON.stringify(layoutCity(mode).housing[0]) === JSON.stringify(city.housing[0]),
    `${mode}: deterministic`);
}

// Roll: full eased 360.
ok(rollAngle(0) === 0 && Math.abs(rollAngle(1) - Math.PI * 2) < 1e-9, 'roll 0..360');
ok(Math.abs(rollAngle(0.5) - Math.PI) < 1e-9, 'roll halfway inverted');
ok(rollAngle(0.25) < rollAngle(0.5) && rollAngle(0.5) < rollAngle(0.75), 'roll monotonic');

// DPS/AIS readout.
const dps = dpsReadout(120, 'literal', 0);
ok(dps.thrustersOnline === 24 && dps.diameterM === 5000 && dps.draftM === 85, 'DPS literal numbers');
ok(dps.ais.includes('AIS') && dps.dome.includes('AEGIS'), 'AIS + dome status');
const rolling = dpsReadout(120, 'scaled', 0.5);
ok(rolling.rollDeg === 180 && rolling.dome.includes('SEALED'), 'roll readout');
ok(JSON.stringify(dpsReadout(120, 'literal', 0)) === JSON.stringify(dps), 'DPS deterministic');

// Movement: true directions, walk deck, swim off rim, fly free.
const spawn = { x: 0, y: 0, z: 50, yaw: 0, heading: Math.PI, moving: false };
const fwd = stepPlayer(spawn, { x: 0, y: 1, up: 0, fly: false }, 1, 'scaled');
ok(fwd.z < spawn.z && Math.abs(fwd.x) < 1e-9, 'joystick up walks away from camera (-z at yaw 0)');
const right = stepPlayer(spawn, { x: 1, y: 0, up: 0, fly: false }, 1, 'scaled');
ok(right.x > 0 && Math.abs(right.z - spawn.z) < 1e-9, 'joystick right strafes right');
const turned = stepPlayer({ ...spawn, yaw: Math.PI / 2 }, { x: 0, y: 1, up: 0, fly: false }, 1, 'scaled');
ok(turned.x < 0, 'forward follows camera yaw');
const offRim = stepPlayer({ ...spawn, x: 200, z: 0 }, { x: 0, y: 0, up: 0, fly: false }, 0.1, 'scaled');
ok(offRim.y < 0, 'off the rim = swimming at waterline, no barrier');
const dive = stepPlayer(spawn, { x: 0, y: 0, up: -1, fly: true }, 2, 'literal');
ok(dive.y < -50, 'fly/swim can dive under the hull');
const climb = stepPlayer(spawn, { x: 0, y: 0, up: 1, fly: true }, 2, 'literal');
ok(climb.y > 100, 'fly can climb over the dome side');

// LOD tiers.
ok(lodTier(10, 'literal') === 'full', 'LOD full near');
ok(lodTier(99999, 'literal') === 'culled', 'LOD culled far');

// Spec rows carry exact numbers both modes.
ok(specRows('literal').some(([, v]) => v.includes('5,000 m')), 'literal rows 5,000 m');
ok(specRows('scaled').some(([, v]) => v.includes('1:20')), 'scaled rows honest');

// Source guards: blueprint kept, world wired, orbs law.
const page = readFileSync(new URL('../app/atlantis/page.jsx', import.meta.url), 'utf8');
const engine = readFileSync(new URL('../app/atlantis/engine.js', import.meta.url), 'utf8');
const scene = readFileSync(new URL('../components/atlantis/AtlantisScene.jsx', import.meta.url), 'utf8');
ok(engine.includes('export const SPECS'), 'blueprint SPECS kept');
ok(page.includes('SPECS.map'), 'blueprint cards still render');
ok(page.includes('AtlantisScene') && page.includes('ControlsCore'), '3D world + universal controls wired');
ok(page.includes('OrbButton') && page.includes('infoTitle'), 'circle orbs + INFO overlay');
const core = readFileSync(new URL('../components/world/ControlsCore.jsx', import.meta.url), 'utf8');
ok(core.includes('UNIVERSAL_INFO_FADE_MS') && core.includes('REALM'), 'INFO 7 s fade + REALM orb in universal controls');
ok(page.includes('5KM') && page.includes('ROLL') && page.includes('FLY'), 'scale/roll/fly orbs');
ok(scene.includes('InstancedMesh'), 'instanced housing/forest');
ok(scene.includes('backpack faces the camera'), 'back/backpack camera');
ok(!/barrierMesh|wallMesh|clampToRadius/.test(scene), 'no barriers in scene');
ok(scene.includes("guardCanvasContext(renderer.domElement, { label: 'ATLANTIS' })"), 'Atlantis WebGL context guard wired');
ok(scene.includes('if (contextGuard.isLost()) return;'), 'Atlantis loop freezes while context lost');
ok(scene.includes('contextGuard.dispose();'), 'Atlantis context guard disposed on teardown');
ok(scene.includes('fallbackGuard.showFallback();'), 'Atlantis no-WebGL fallback surfaces instead of blank realm');

console.log(`atlantis-city: ${n} checks passed`);
