// tests/tower-light-wrap.test.mjs
// Merlin Dec 27 2026 20:06 CST: "Add this wrap to those towers
// (one load instance, copies wrapping each tower)" — the 10s
// seamless light-loop video wraps the four tensegrity node
// towers in /skyscraper (Node Alpha/Beta/Gamma/Delta).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  TUNNEL_TUBE_REPEAT, TUNNEL_TUBE_ROTATION, TUNNEL_DECK_REPEAT,
  TUNNEL_RAMP_REPEAT, TUNNEL_WRAP_TILE_M, TUNNEL_WRAP_AROUND,
  tunnelWrapAlong,
} from '../lib/skyscraper/tunnel-wrap.js';


const ROOT = new URL('..', import.meta.url).pathname;
const exterior = readFileSync(join(ROOT, 'app/skyscraper/components/Exterior.jsx'), 'utf8');
const engine = readFileSync(join(ROOT, 'app/skyscraper/components/NexusEngine.jsx'), 'utf8');

describe('tower light-loop wrap (Merlin Dec 27 2026)', () => {
  it('video loads exactly once', () => {
    // Dec 27 20:21 CST: the one load moved up to NexusEngine
    // (aura + trails + towers share it); still exactly one.
    const loads = (engine + exterior).match(/useVideoTexture\('\/media\/skyscraper\/light-loop-wrap\.mp4'/g) || [];
    assert.equal(loads.length, 1);
  });

  it('all four node towers receive the one wrap texture', () => {
    for (const name of ['NodeAlpha', 'NodeBeta', 'NodeGamma', 'NodeDelta']) {
      const line = exterior.split('\n').find((l) => l.includes(`name="${name}"`));
      assert.ok(line, `${name} plot exists`);
      assert.ok(line.includes('wrapTex={towerWrapTex}'), `${name} wrapped`);
    }
    // Dec 28 2026: + the two NeonTunnels = 6 consumers of the
    // one shared load (see tunnel suite below).
    assert.equal((exterior.match(/wrapTex=\{towerWrapTex\}/g) || []).length, 6);
  });

  it('wrap mirrors every edge, solid body + platform + crown', () => {
    assert.ok((exterior.match(/MirroredRepeatWrapping/g) || []).length >= 4);
    // Dec 28 footage: thin cone legs replaced by a solid wrapped
    // body on a solid wrapped platform; crown lines keep colour.
    assert.ok(exterior.includes('baseRadius'), 'solid tapered body');
    assert.ok(exterior.includes('platformRadius'), 'solid platform');
    assert.ok(!exterior.includes('edgesCone'), 'thin legs gone');
  });

  it('wrap video file ships, real mp4, phone-light', () => {
    const p = join(ROOT, 'public/media/skyscraper/light-loop-wrap.mp4');
    const { size } = statSync(p);
    assert.ok(size > 100_000 && size < 3_000_000, `size ${size}`);
    const head = readFileSync(p).subarray(4, 8).toString('ascii');
    assert.equal(head, 'ftyp');
  });
});

// Merlin Dec 28 2026: "wrap tunnels exterior+interior same
// light-loop graphic as towers" — both NeonTunnels (surface +
// underworld) clone the one shared towerWrapTex; the tube is
// DoubleSide so the same wrapped shell is the exterior and the
// interior, and the inside deck + entrance ramp wear it too.
describe('tunnel light-loop wrap (Merlin Dec 28 2026)', () => {
  it('both tunnels receive the one shared wrap texture, no new load', () => {
    assert.equal((exterior.match(/<NeonTunnel [^>]*wrapTex=\{towerWrapTex\}/g) || []).length, 2);
    assert.ok(!exterior.includes("useVideoTexture('/media/skyscraper/light-loop-wrap.mp4'"),
      'Exterior must not load the video again');
  });

  it('tube wrap covers exterior + interior, mirrored every edge', () => {
    const tube = exterior.slice(exterior.indexOf('const tubeMat'), exterior.indexOf('const wireMat'));
    assert.ok(tube.includes('cloneTunnelWrap(wrapTex, TUNNEL_TUBE_REPEAT, TUNNEL_TUBE_ROTATION)'));
    assert.ok(tube.includes('side: THREE.DoubleSide'), 'one shell, both faces');
    const clone = exterior.slice(exterior.indexOf('const cloneTunnelWrap'), exterior.indexOf('const NeonTunnel'));
    assert.ok(clone.includes('tex.wrapS = THREE.MirroredRepeatWrapping'));
    assert.ok(clone.includes('tex.wrapT = THREE.MirroredRepeatWrapping'));
    assert.ok(clone.includes('wrapTex.clone()'), 'clone of the shared handle');
  });

  it('flow matches the towers: u around, v along, 2 around, 14 m tile', () => {
    assert.equal(TUNNEL_WRAP_AROUND, 2);
    assert.equal(TUNNEL_WRAP_TILE_M, 14);
    assert.equal(TUNNEL_TUBE_ROTATION, Math.PI / 2);
    // TubeGeometry uv is u=along/v=around; the quarter turn maps
    // repeat.x (along) onto texture v and repeat.y (around)
    // onto texture u — the towers' orientation.
    assert.deepEqual(TUNNEL_TUBE_REPEAT, [tunnelWrapAlong(1592), 2]);
    assert.ok(TUNNEL_TUBE_REPEAT[0] > 100, 'tiles along the 1592 m tunnel');
    assert.deepEqual(TUNNEL_DECK_REPEAT, [1, TUNNEL_TUBE_REPEAT[0]]);
    assert.deepEqual(TUNNEL_RAMP_REPEAT, [1, tunnelWrapAlong(72)]);
  });

  it('inside deck + entrance ramp wrapped, with UVs to wear it', () => {
    assert.ok(exterior.includes('cloneTunnelWrap(wrapTex, TUNNEL_DECK_REPEAT)'));
    assert.ok(exterior.includes('cloneTunnelWrap(wrapTex, TUNNEL_RAMP_REPEAT)'));
    assert.ok(exterior.includes('uv.push(0, i / 120, 1, i / 120)'), 'deck uv across/along');
    assert.ok(exterior.includes('uv.push(0, i / steps, 1, i / steps)'), 'ramp uv across/along');
    assert.equal((exterior.match(/setAttribute\('uv'/g) || []).length, 2);
    assert.ok(exterior.includes('<mesh name="DRIVE_TunnelDeck" geometry={deckGeo} material={deckMat}'));
    assert.ok(exterior.includes('<mesh name="DRIVE_Ramp" geometry={rampGeo} material={rampMat}'));
  });

  it('plain fallback while loading, pass-through names untouched', () => {
    const tunnel = exterior.slice(exterior.indexOf('const NeonTunnel'), exterior.indexOf("NeonTunnel.displayName"));
    assert.ok(tunnel.includes('if (!wrapTex) return new THREE.MeshStandardMaterial'),
      'plain dark tube before the wrap arrives');
    for (const name of ['IGNORE_TunnelArc', 'IGNORE_TunnelRail', 'DRIVE_Ramp',
      'DRIVE_TunnelDeck', 'DRIVE_Tunnel', 'IGNORE_TunnelWire']) {
      assert.ok(tunnel.includes(`name="${name}"`), `${name} unchanged (no-barrier law)`);
    }
    assert.ok(tunnel.includes('TUNNEL · INSIDE'), 'inside lane sign stays');
  });
});
