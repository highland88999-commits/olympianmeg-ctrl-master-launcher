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
//   * lava reads dark crust with glowing cracks (Omega Olympia's, Nov 29)
//   * the page actually wires the builders in (no flat-only hero pieces)
//   * the Omega behaviour: 12 portals at 30 degrees, proximity videos,
//     suck-in + vortex transport, lava + stone path + podium + steam
// Run: node tests/sports-complex-cgi.test.mjs (from the repo root).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import {
  CGI_TEXTURE_SIZE,
  trackMaps, stoneMaps, metalMaps, goldMaps, bannerMaps, portalRingMaps,
  lavaMaps, crowdMaps,
  nightSkyDome, cachedMaps,
} from '../lib/sports/cgi.js';

function bytes(tex) {
  return Buffer.from(tex.image.data.buffer, tex.image.data.byteOffset, tex.image.data.byteLength);
}

const builders = { track: trackMaps, stone: stoneMaps, gold: goldMaps, lava: lavaMaps };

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
      // Mipmaps (Nov 29, 2026 — Omega Olympia's): without them the
      // speckled coats minify into TV static at distance (the stands
      // read as a full-width noise band from the spawn).
      assert.equal(first.map.generateMipmaps, true, 'colour map carries mipmaps');
      assert.equal(first.map.minFilter, THREE.LinearMipmapLinearFilter, 'colour map minifies linearly');
      assert.equal(first.bumpMap.generateMipmaps, true, 'bump map carries mipmaps');
      assert.equal(first.bumpMap.minFilter, THREE.LinearMipmapLinearFilter, 'bump map minifies linearly');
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
  it('lava reads dark crust with glowing cracks (red warm, blue near-black)', () => {
    const d = lavaMaps(5).map.image.data;
    let r = 0; let g = 0; let b = 0; let n = 0; let hot = 0;
    for (let i = 0; i < d.length; i += 400) {
      r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
      if (d[i] > 180 && d[i + 1] > 80 && d[i + 2] < 80) hot++;
    }
    const ar = r / n; const ag = g / n; const ab = b / n;
    assert.ok(ar > 90 && ar < 160, `lava mean red is warm-dark, got ${ar.toFixed(1)}`);
    assert.ok(ag > 30 && ag < 90, `lava mean green is low, got ${ag.toFixed(1)}`);
    assert.ok(ab < 50, `lava mean blue is near-black, got ${ab.toFixed(1)}`);
    assert.ok(hot / n > 0.1, `glowing crack pixels are a real minority share, got ${(hot / n).toFixed(2)}`);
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
  it('crowd reads dark (plain dark stand, Nov 30, 2026 — hockey round 5 supersedes Omega dimming)', () => {
    // Plain dark stand (hockey round 5, Nov 30) supersedes the Nov 29
    // dimmed-dots texture: no coloured texels at all, so the crowd
    // reads dark at any distance AND at magnification. Measured
    // crowdMaps(5) mean (16.8, 22.8, 40.9); bands carry margin.
    const d = crowdMaps(5).map.image.data;
    let r = 0; let g = 0; let b = 0; let n = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    const ar = r / n; const ag = g / n; const ab = b / n;
    assert.ok(ar > 10 && ar < 30, `crowd mean red is dark arena mass, got ${ar.toFixed(1)}`);
    assert.ok(ag > 15 && ag < 35, `crowd mean green is dark arena mass, got ${ag.toFixed(1)}`);
    assert.ok(ab > 30 && ab < 55, `crowd mean blue is dark arena mass, got ${ab.toFixed(1)}`);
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
    for (const name of ['grassMaps', 'trackMaps', 'stoneMaps', 'goldMaps', 'bannerMaps', 'portalRingMaps', 'lavaMaps', 'nightSkyDome']) {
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
  it('Omega Olympia\'s: 12 portals, one per 30 degrees, all with games', () => {
    const expected = [
      ['volleyball', 0], ['hockey', 30], ['soccer', 60], ['tennis', 90],
      ['table-tennis', 120], ['run-it-straight', 150], ['dodgeball', 180],
      ['beer-pong', 210], ['basketball', 240], ['air-hockey', 270],
      ['luge', 300], ['quidditch', 330],
    ];
    for (const [key, angle] of expected) {
      const line = src.split('\n').find((l) => l.includes(`key: '${key}'`));
      assert.ok(line, `sport ${key} still listed`);
      assert.ok(line.includes(`angle: ${angle}`), `sport ${key} sits at ${angle} degrees`);
    }
  });
  it('Omega Olympia\'s: the portals wear billboarded omega marks, not tori', () => {
    assert.ok(src.includes('omegaSpriteTexture'), 'an omega glyph texture is drawn');
    assert.ok(src.includes('omegaColorForIndex'), 'each portal takes an omega colour');
    assert.ok(src.includes("x.arc(128, 122, 76"), 'the omega glyph is a drawn arc, not text');
    // Strokes only (Nov 29, 2026): a solid-filled Ω swallowed the video
    // disc up close. The glyph must be an outline so the video shows through.
    assert.ok(src.includes("x.stroke()"), 'the omega glyph is stroked, not filled');
    assert.ok(!src.includes("fillText('Ω'") && !src.includes("strokeText('Ω'"), 'no text-drawn omega remains (a bold-serif strokeText closes the counter — measured 27% opaque, counter alpha 135)');
    assert.ok(src.includes('OMEGA OLYMPIA'), 'the header carries the new name');
    assert.ok(src.includes('Ω OMEGA OLYMPIA'), 'the header leads with an Ω');
    assert.ok(!src.includes('TorusGeometry(2, 0.08, 12, 32)'), 'the old torus portal rings are gone');
  });
  it('Omega Olympia\'s: proximity videos rest paused, play on approach', () => {
    assert.ok(src.includes('OMEGA_VIDEO_PLAY_DIST'), 'play distance comes from the omega module');
    assert.ok(src.includes('OMEGA_VIDEO_PAUSE_DIST'), 'pause distance comes from the omega module');
    assert.ok(src.includes('v.play()'), 'approach starts the disc video');
    assert.ok(src.includes('v.pause()'), 'walking away pauses the disc video');
    assert.ok(src.includes('Rest paused'), 'the rest-paused intent is written down');
  });
  it('Omega Olympia\'s: entry runs the usual transportation system', () => {
    assert.ok(src.includes('PortalSuckOverlay'), 'suck-in overlay is mounted');
    assert.ok(src.includes('PortalEnterOverlay'), 'vortex ride overlay is mounted');
    assert.ok(src.includes('startSuck(portal)'), 'click starts the suck-in');
    assert.ok(src.includes('startSuck(p)'), 'walk-through starts the suck-in');
    assert.ok(src.includes('routerRef.current.push(`/${entering.key}`)'), 'the vortex ride ends by pushing the sport route');
    // Raycast targets ring meshes, video discs AND the omega sprites.
    assert.ok(src.includes('targets.push(p.mesh, p.disc, p.omega)'), 'raycast targets rim + disc + omega');
    assert.ok(src.includes('raycaster.intersectObjects(targets)'), 'raycast runs over the rim+disc+omega targets');
  });
  it('Omega Olympia\'s: eternal lava, stone path, podium, steam, respawn', () => {
    assert.ok(src.includes('lavaMaps'), 'the lava wears its procedural coat');
    assert.ok(src.includes('isOnSafeGround'), 'the lava-fall check is wired in');
    assert.ok(src.includes('The lava claims you'), 'the lava toast is written');
    assert.ok(src.includes('podiumHeight'), 'the walker climbs the podium tiers');
    assert.ok(src.includes('stone path'), 'the stone path is named in the UI');
    assert.ok(src.includes('steamSprites'), 'steam puffs are mounted');
    assert.ok(src.includes('lavaAudio.splash()'), 'a lava fall splashes');
    assert.ok(src.includes('OMEGA_SPAWN'), 'the spawn comes from the omega module');
  });
});
