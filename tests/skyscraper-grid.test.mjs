import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GRID_TILES, GRID_LINE, TILE_WRAP, RAMP, rampGroundY } from '../lib/skyscraper/grid-dressing.js';
import { TUNNELS, tunnelCapture } from '../lib/skyscraper/tunnel.js';

const root = path.join(import.meta.dirname, '..');

test('one catalog tile per object type, slight tint, faint glow, reflective', () => {
  for (const type of ['floor', 'sky', 'road', 'tunnel', 'structures', 'lamps', 'blocks']) {
    const t = GRID_TILES[type];
    assert.ok(t, type);
    assert.ok(fs.existsSync(path.join(root, 'public', t.file)), `${type} file ${t.file}`);
    // slight tint: near-white multiplier, art never washed
    const rgb = [1, 3, 5].map((i) => parseInt(t.tint.slice(i, i + 2), 16));
    assert.ok(Math.min(...rgb) >= 0x60, `${type} tint subtle ${t.tint}`);
    assert.ok(t.emissiveIntensity > 0 && t.emissiveIntensity <= 1, `${type} faint glow`);
    if (type !== 'sky') assert.ok(t.roughness <= 0.4 && t.metalness >= 0.2, `${type} reflective`);
  }
  assert.equal(TILE_WRAP, 'mirrored-repeat');
  const src = fs.readFileSync(path.join(root, 'app/skyscraper/components/GridDressing.jsx'), 'utf8');
  assert.match(src, /MirroredRepeatWrapping/g);
  assert.ok((src.match(/MirroredRepeatWrapping/g) || []).length >= 2, 'both axes mirrored');
});

test('grid lines are emissive light sources with reflection streaks', () => {
  for (const realm of ['surface', 'underworld']) {
    assert.ok(GRID_LINE[realm].coreOpacity > 0.5);
    assert.ok(GRID_LINE[realm].streakWidth > GRID_LINE[realm].coreWidth * 4);
    assert.ok(GRID_LINE[realm].streakOpacity < 0.15, 'streak faint');
  }
});

test('ramp out of the sub-realm: ground height climbs both ways', () => {
  const under = TUNNELS.find((t) => t.id === 'underworld');
  const [ox, oy, oz] = under.origin;
  // Ramp lane: floor at start, deck level at mouth, monotonic.
  let prev = -Infinity;
  for (let z = RAMP.zStart; z <= 2; z += 6) {
    const y = rampGroundY([ox, oy + 1.7, oz + z]);
    assert.ok(y !== null, `ramp ground at z=${z}`);
    assert.ok(y <= prev + 1e-9 || prev === -Infinity, 'monotonic toward deck');
    prev = y;
  }
  assert.ok(Math.abs(rampGroundY([ox, oy, oz + RAMP.zStart]) - oy) < 0.01, 'starts at realm floor');
  assert.ok(Math.abs(rampGroundY([ox, oy, oz + 2]) - (oy + RAMP.deckOffset)) < 0.15, 'ends at deck');
  // Deck rises with the tube: walkable up the slope.
  const yNear = rampGroundY([ox, oy, oz + 60]);
  const yFar = rampGroundY([ox + 30, oy + 30, oz + 300]);
  assert.ok(yNear !== null && yFar !== null && yFar > yNear + 10, `deck climbs ${yNear} -> ${yFar}`);
  // Off-lane / far away: no claim.
  assert.equal(rampGroundY([ox + 200, oy, oz - 30]), null);
  assert.equal(rampGroundY([0, -478, 60]), null);
});

test('bike capture at crawl speed, wider funnel, reverse out', () => {
  const under = TUNNELS.find((t) => t.id === 'underworld');
  const [ox, oy, oz] = under.origin;
  const cap = tunnelCapture([ox + 16, oy + 0.5, oz - 40], [0, 0, 1]);
  assert.ok(cap && cap.mode === 'inside' && cap.tunnel === 'underworld');
  const src = fs.readFileSync(path.join(root, 'app/skyscraper/components/NexusEngine.jsx'), 'utf8');
  assert.match(src, /Math\.abs\(velocity\.current\.z\) > 0\.5/, 'crawl-speed capture');
  assert.match(src, /rampGroundY/, 'walk ground follows ramp');
});

test('labels and signs: no clipped DIRECTORY/PACK/Neo, signs both sides', () => {
  const dir = fs.readFileSync(path.join(root, 'app/skyscraper/components/TowerDirectory.jsx'), 'utf8');
  assert.match(dir, /size=\{64\}.*DIRECTORY|DIRECTORY/);
  assert.match(dir, /fontSize=\{7\.5\}>DIRECTORY/);
  const hud = fs.readFileSync(path.join(root, 'components/backpack/BackpackHud.jsx'), 'utf8');
  assert.match(hud, /fontSize: 7\.5, fontWeight: 800, letterSpacing: 0/);
  const picker = fs.readFileSync(path.join(root, 'components/characters/CharacterPicker.jsx'), 'utf8');
  assert.doesNotMatch(picker, /textOverflow: 'ellipsis'/);
  const ext = fs.readFileSync(path.join(root, 'app/skyscraper/components/Exterior.jsx'), 'utf8');
  assert.match(ext, /SignText/);
  assert.doesNotMatch(ext, />TUNNEL · INSIDE ↓<\/Text>/);
  assert.match(ext, /BackSide/, 'halo readable inside');
});
