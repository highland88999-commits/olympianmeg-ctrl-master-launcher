// tests/plaza-floor-wrap.test.mjs — Merlin Dec 28 2026: node-tower
// platforms share the light-loop graphic; the floor itself wears a
// separate invented-theme graphic ("Omega Current") that pops and
// moves toward the platforms/player.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  PLAZA_FLOOR_WRAP, PLAZA_FLOOR_SPAWN_DIRECTION,
  plazaFloorFlowDirection, plazaFloorSmoothDirection, plazaFloorOffsetDelta,
} from '../lib/skyscraper/plaza-floor-wrap.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const near = (a, b) => Math.abs(a - b) < 1e-9;

describe('plaza floor wrap (Omega Current)', () => {
  it('is its own graphic, not the tower/platform light-loop', () => {
    assert.equal(PLAZA_FLOOR_WRAP.id, 'plaza-floor-omega-current');
    assert.ok(!PLAZA_FLOOR_WRAP.file.includes('light-loop'));
    assert.ok(existsSync(join(root, 'public', PLAZA_FLOOR_WRAP.file)), 'graphic file ships');
  });

  it('one 40 m tile everywhere: home repeat, slab repeat, chunk tileM agree', () => {
    assert.equal(PLAZA_FLOOR_WRAP.homeRepeat * PLAZA_FLOOR_WRAP.tileM, 4000);
    assert.ok(near(PLAZA_FLOOR_WRAP.slabRepeat * PLAZA_FLOOR_WRAP.tileM, 88));
    assert.ok(PLAZA_FLOOR_WRAP.speedMps > 0 && PLAZA_FLOOR_WRAP.speedMps <= 4, 'visible, not nauseating');
    assert.ok(PLAZA_FLOOR_WRAP.emissiveIntensity >= 0.5, 'pops after dark');
  });

  it('flow direction points from plaza centre toward the player/platform side', () => {
    // Spawn side (+z), Node Alpha side (-600,-600), east platform.
    assert.deepEqual(plazaFloorFlowDirection(0, 148), { x: 0, z: 1 });
    const alpha = plazaFloorFlowDirection(-600, -600);
    assert.ok(near(alpha.x, -Math.SQRT1_2) && near(alpha.z, -Math.SQRT1_2));
    assert.deepEqual(plazaFloorFlowDirection(600, 0), { x: 1, z: 0 });
  });

  it('near centre / bad input holds previous, else spawn direction', () => {
    assert.deepEqual(plazaFloorFlowDirection(1, 1, { x: 1, z: 0 }), { x: 1, z: 0 });
    assert.deepEqual(plazaFloorFlowDirection(0, 0), { ...PLAZA_FLOOR_SPAWN_DIRECTION });
    assert.deepEqual(plazaFloorFlowDirection(NaN, undefined, { x: 0, z: -2 }), { x: 0, z: -1 });
  });

  it('smoothing eases toward target and stays unit', () => {
    const next = plazaFloorSmoothDirection({ x: 0, z: 1 }, { x: 1, z: 0 }, 0.5);
    assert.ok(next.x > 0 && next.z > 0 && next.x < 1, 'swings, does not snap');
    assert.ok(near(Math.hypot(next.x, next.z), 1));
    assert.deepEqual(plazaFloorSmoothDirection({ x: 0, z: 1 }, { x: 0, z: -1 }, 0), { x: 0, z: 1 });
  });

  it('offset delta moves the pattern toward the player (sign law)', () => {
    // Player at +z: pattern travels +z. Home/slab v runs toward
    // -z and sampled uv = uv*repeat + offset, so offset.y rises.
    const south = plazaFloorOffsetDelta({ x: 0, z: 1 }, 1);
    assert.ok(near(south.u, 0) && south.v > 0);
    // Player at +x: pattern travels +x, offset.x falls.
    const east = plazaFloorOffsetDelta({ x: 1, z: 0 }, 1);
    assert.ok(east.u < 0 && near(east.v, 0));
    // Magnitude: speedMps metres of pattern per second over tileM
    // (dt=1 s here is clamped to 0.1 s, see below).
    assert.ok(near(Math.abs(east.u), (PLAZA_FLOOR_WRAP.speedMps * 0.1) / PLAZA_FLOOR_WRAP.tileM));
    // dt is clamped: a 5 s hitch never jumps the floor.
    assert.deepEqual(plazaFloorOffsetDelta({ x: 1, z: 0 }, 5), plazaFloorOffsetDelta({ x: 1, z: 0 }, 0.1));
    assert.deepEqual(plazaFloorOffsetDelta(null, -1), { u: -0, v: 0 });
  });

  it('Exterior wiring: floor wears it, platforms keep light-loop, ground logic untouched', () => {
    const ext = read('app/skyscraper/components/Exterior.jsx');
    assert.ok(ext.includes("from '@/lib/skyscraper/plaza-floor-wrap'"));
    assert.ok(ext.includes('material={plazaFloorMat}'), 'home floor');
    assert.ok(ext.includes('tileM={PLAZA_FLOOR_WRAP.tileM}'), 'streamed chunks same tile');
    assert.ok(ext.includes('plazaFloorMaterial(PLAZA_FLOOR_WRAP.slabRepeat)'), 'plot slabs');
    assert.ok(ext.includes('THREE.MirroredRepeatWrapping'), 'mirrored every edge');
    assert.ok(ext.includes('plazaFloorFlowDirection(camera.position.x, camera.position.z'), 'toward player');
    assert.ok(ext.includes('vSign'), 'chunk v-flip compensated');
    // Platforms/towers still share the one light-loop load.
    assert.equal((ext.match(/wrapTex=\{towerWrapTex\}/g) || []).length, 6); // 4 towers + 2 tunnels
    assert.ok(ext.includes('platformRadius'));
    // Ground names/geometry the bike + walker raycast against stay.
    assert.ok(ext.includes('name="DRIVE_CityFloor" rotation-x={-Math.PI / 2} position-y={-480}'));
    assert.ok(ext.includes('<planeGeometry args={[4000, 4000]} />'));
  });
});
