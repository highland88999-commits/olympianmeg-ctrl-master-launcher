// tests/sports-complex-cgi.test.mjs — CGI upgrade pins for the sports hub.
//
// The hub (app/sports-complex/page.jsx) was the last fully flat-colour
// sports scene: flat grass plaza, flat track, flat gold trophy, flat tori
// portals, flat night background. Wave 1 gives every hero piece a seeded
// procedural coat from lib/sports/cgi.js. These tests pin:
//   * every new hub builder is deterministic, repeat-wrapped, colour+bump
//   * track reads terracotta, stone reads grey, gold reads gold
//   * banners / portal rings tint to their sport colour
//   * nightSkyDome adds a vertex-coloured dome + stars above the horizon
//   * the page actually wires the builders in (no flat-only hero pieces)
// Run: node tests/sports-complex-cgi.test.mjs (from the repo root).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import {
  CGI_TEXTURE_SIZE,
  trackMaps, stoneMaps, metalMaps, goldMaps, bannerMaps, portalRingMaps,
  nightSkyDome, cachedMaps,
} from '../lib/sports/cgi.js';

function bytes(tex) {
  return Buffer.from(tex.image.data.buffer, tex.image.data.byteOffset, tex.image.data.byteLength);
}

const builders = { track: trackMaps, stone: stoneMaps, gold: goldMaps };

describe('hub surface maps', () => {
  for (const [kind, build] of Object.entries(builders)) {
    it(`${kind}: colour+bump DataTextures, repeat-wrapped, deterministic`, () => {
      const first = build(1234);
      const second = build(1234);
      const other = build(9876);
      for (const m of [first, second, other]) {
        assert.ok(m.map instanceof THREE.DataTexture);
        assert.ok(m.bumpMap instanceof THREE.DataTexture);
        assert.equal(m.map.wrapS, THREE.RepeatWrapping);
        assert.equal(m.map.wrapT, THREE.RepeatWrapping);
        assert.equal(m.map.colorSpace, THREE.SRGBColorSpace);
        assert.ok(m.map.image.width >= CGI_TEXTURE_SIZE);
        assert.ok(m.map.image.data.length > 0);
      }
      assert.ok(bytes(first.map).equals(bytes(second.map)), 'same seed, same coat');
      assert.ok(!bytes(first.map).equals(bytes(other.map)), 'different seed, different coat');
      assert.ok(bytes(first.bumpMap).equals(bytes(second.bumpMap)));
    });
  }
  it('track reads terracotta (red dominates green/blue)', () => {
    const d = trackMaps(5).map.image.data;
    let r = 0; let g = 0; let b = 0; let n = 0;
    for (let i = 0; i < d.length; i += 400) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    assert.ok(r / n > g / n && r / n > b / n, 'terracotta red leads');
    assert.ok(r / n > 120, 'track is warm, not dark');
  });
  it('stone reads grey (channels near-equal, mid-tone)', () => {
    const d = stoneMaps(5).map.image.data;
    let r = 0; let g = 0; let b = 0; let n = 0;
    for (let i = 0; i < d.length; i += 400) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    const ar = r / n; const ag = g / n; const ab = b / n;
    assert.ok(Math.abs(ar - ag) < 12 && Math.abs(ag - ab) < 16, 'stone is grey');
    assert.ok(ar > 80 && ar < 200, 'stone is mid-tone');
  });
  it('gold reads gold (red + green high, blue low)', () => {
    const d = goldMaps(5).map.image.data;
    let r = 0; let g = 0; let b = 0; let n = 0;
    for (let i = 0; i < d.length; i += 400) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    assert.ok(r / n > 180 && g / n > 140, 'gold is bright warm');
    assert.ok(b / n < 80, 'gold blue stays low');
  });
  it('metal tints to its base colour', () => {
    const steel = metalMaps(5, '#334155').map.image.data;
    const pale = metalMaps(5, '#e2e8f0').map.image.data;
    const avg = (d) => { let s = 0; for (let i = 0; i < d.length; i += 400) s += d[i]; return s / (d.length / 400); };
    assert.ok(avg(pale) > avg(steel) + 60, 'pale metal reads lighter than steel');
  });
  it('banner tints to its base colour and carries a gold chevron', () => {
    const blue = bannerMaps(5, '#1e40af').map.image.data;
    const green = bannerMaps(5, '#166534').map.image.data;
    assert.ok(blue[2] > blue[0], 'blue banner reads blue');
    assert.ok(green[1] > green[0], 'green banner reads green');
    // gold chevron pixels exist somewhere in the cloth (high red+green, low blue)
    let gold = 0;
    for (let i = 0; i < blue.length; i += 4) {
      if (blue[i] > 180 && blue[i + 1] > 140 && blue[i + 2] < 100) gold++;
    }
    assert.ok(gold > 50, 'gold chevron is painted');
  });
  it('portal ring tints to its sport colour', () => {
    const red = portalRingMaps(5, '#ef4444').map.image.data;
    const blue = portalRingMaps(5, '#0284c7').map.image.data;
    assert.ok(red[0] > red[2], 'red portal reads red');
    assert.ok(blue[2] > blue[0], 'blue portal reads blue');
  });
  it('cachedMaps shares one hub pair per kind+seed', () => {
    const a = cachedMaps('track', 77, trackMaps);
    const b = cachedMaps('track', 77, trackMaps);
    assert.equal(a, b);
  });
});

describe('night sky dome', () => {
  it('adds a vertex-coloured dome and stars above the horizon', () => {
    const scene = new THREE.Scene();
    const { dome, stars } = nightSkyDome(scene);
    assert.ok(scene.children.includes(dome));
    assert.ok(scene.children.includes(stars));
    assert.ok(dome.geometry.attributes.color, 'dome is vertex-coloured');
    assert.equal(dome.material.side, THREE.BackSide);
    assert.equal(dome.material.fog, false);
    const pos = stars.geometry.attributes.position;
    assert.ok(pos.count >= 100, 'a real star field, not a handful');
    for (let i = 0; i < pos.count; i++) {
      assert.ok(pos.getY(i) > 0, 'every star sits above the horizon');
    }
  });
});

describe('hub page wiring', () => {
  const src = readFileSync(new URL('../app/sports-complex/page.jsx', import.meta.url), 'utf8');
  it('imports the hub CGI builders from lib/sports/cgi.js', () => {
    for (const name of ['grassMaps', 'trackMaps', 'stoneMaps', 'goldMaps', 'bannerMaps', 'portalRingMaps', 'nightSkyDome']) {
      assert.ok(src.includes(name), `page imports ${name}`);
    }
  });
  it('no flat-colour-only hero pieces remain', () => {
    assert.ok(!src.includes('RingGeometry(3 + i'), 'flat mow-stripe rings are gone');
    assert.ok(!src.includes("scene.background = new THREE.Color"), 'flat background colour is gone');
    assert.ok(!src.includes("color: '#1d5c2a'"), 'flat plaza green is gone');
    assert.ok(!src.includes("color: '#a83a2a'"), 'flat track terracotta is gone');
    assert.ok(!src.includes("color: '#ffd700'"), 'flat trophy gold is gone');
  });
  it('trophy is modelled (handles) and portals glow per sport', () => {
    assert.ok(src.includes('handleR') && src.includes('handleL'), 'trophy has two handles');
    assert.ok(src.includes('emissiveIntensity'), 'portal rings are emissive');
    assert.ok(src.includes('nightSkyDome(scene)'), 'night sky dome is mounted');
  });
  it('behaviour is untouched: portal keys, angles and click routing', () => {
    for (const key of ['volleyball', 'hockey', 'soccer', 'tennis', 'table-tennis', 'run-it-straight', 'dodgeball', 'beer-pong']) {
      assert.ok(src.includes(`key: '${key}'`), `sport ${key} still listed`);
    }
    // Routing goes through the once-guarded enterSport helper (the walk-through
    // entry shares it with click/tap); the push still routes by portal key.
    assert.ok(src.includes('routerRef.current.push(`/${key}`)'), 'enterSport still routes by portal key');
    assert.ok(src.includes('enterSport(portal.key)'), 'click still routes by portal key');
    // Raycast targets ring meshes AND their video discs.
    assert.ok(src.includes('targets.push(p.mesh, p.disc)'), 'raycast still targets ring meshes (plus video discs)');
    assert.ok(src.includes('raycaster.intersectObjects(targets)'), 'raycast runs over the ring+disc targets');
  });
});
