// Outer planets pins (Merlin, 2026-10-21): nine worlds expanded
// outward, Jupiter largest, nobody touching anybody. Eight are
// texture-wrapped; Miles' vault (Nov 28, 2026) wears three videos
// on a loop instead of a texture.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import { PLANETS, ORBIT_CENTER, EARTH_CENTER, EARTH_RADIUS, MARS_CENTER, MARS_RADIUS } from '../lib/god-orbits.js';
import { PLANET_SURFACE_EMISSIVE_INTENSITY } from '../lib/ships/glow.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const SUN = { x: 0, y: 158.75, z: 662.5 }; // matches StaticColliders
const OMEGA = { x: 0, y: 158.75, z: 1000 }; // lib/omega-arch OMEGA_POSITION

test('nine planets, unique keys, every texture/video surface present', () => {
  assert.equal(PLANETS.length, 9);
  assert.equal(new Set(PLANETS.map((p) => p.key)).size, 9);
  for (const p of PLANETS) {
    if (p.route) {
      // Route planet: no texture — its surface is videos, not a JPG.
      assert.ok(p.key === 'miles-vault', 'only miles-vault is a route planet');
      for (const f of ['surface-traffic-energy.mp4', 'surface-atlantis-seedling.mp4', 'surface-aura-genesis.mp4']) {
        assert.ok(existsSync('public/videos/miles-vault/' + f), 'miles-vault video ' + f + ' exists');
      }
      continue;
    }
    assert.ok(existsSync('public' + p.texture), p.key + ' texture exists');
    if (p.rings) {
      if (p.rings.rainbow) {
        // Rainbow ring (Venus Port Glow round, Merlin Dec 8 ~07:19):
        // procedurally generated on a canvas — no texture file.
        // It still clears its own sphere, like Saturn's rings.
        assert.ok(p.rings.inner > p.radius && p.rings.outer > p.rings.inner,
          p.key + ' rainbow ring clears its sphere');
      } else {
        assert.ok(existsSync('public' + p.rings.texture), p.key + ' ring texture exists');
      }
    }
  }
  assert.ok(existsSync('public/planets/mars.jpg'), 'mars rewrap texture exists');
});

test('Jupiter is the largest planet of the set', () => {
  const j = PLANETS.find((p) => p.key === 'jupiter');
  for (const p of PLANETS) assert.ok(j.radius >= p.radius, p.key);
});

test('every planet lives outward: center 300+ from the hub center', () => {
  for (const p of PLANETS) assert.ok(dist(p.center, ORBIT_CENTER) > 300, p.key);
});

test('no planet touches another planet, Earth, Mars, the Sun, or the Omega sightline', () => {
  for (let i = 0; i < PLANETS.length; i++) {
    const p = PLANETS[i];
    for (let j = i + 1; j < PLANETS.length; j++) {
      const q = PLANETS[j];
      assert.ok(dist(p.center, q.center) > p.radius + q.radius + 10, p.key + '/' + q.key);
    }
    assert.ok(dist(p.center, EARTH_CENTER) > p.radius + EARTH_RADIUS + 10, p.key + '/earth');
    assert.ok(dist(p.center, MARS_CENTER) > p.radius + MARS_RADIUS + 10, p.key + '/mars');
    assert.ok(dist(p.center, SUN) > p.radius + 68 + 10, p.key + '/sun');
    assert.ok(dist(p.center, OMEGA) > p.radius + 60, p.key + '/omega');
  }
});

test("Saturn's rings clear its own sphere and carry the strip texture", () => {
  const s = PLANETS.find((p) => p.key === 'saturn');
  assert.ok(s.rings && s.rings.inner > s.radius && s.rings.outer > s.rings.inner);
  assert.equal(s.rings.texture, '/planets/saturn-rings.jpg');
});

test('HomeScene renders the planets, collides them, and re-skins Mars', () => {
  const src = readFileSync('components/HomeScene.jsx', 'utf8');
  // Planet Program (2026-10-22): BackdropPlanets now receives the
  // freeroam-gated dive handler — planets are clickable into their
  // realms, so the old prop-less pin became this wired form.
  assert.match(src, /<BackdropPlanets onPlanetSelect=\{appState === 'hub_freeroam' \? beginPlanetDive : null\} \/>/);
  assert.match(src, /registerCollider\('planet-' \+ p\.key/);
  assert.match(src, /'\/planets\/mars\.jpg'/);
});

// Planets as light sources (Merlin, Dec 8 ~08:38): every planet's
// surface texture must read from a distance, so the surface
// material emits its own texture (emissive, not a real light per
// planet — the light budget stays flat).
test('planet surface emissive intensity is a sane fraction', () => {
  assert.ok(PLANET_SURFACE_EMISSIVE_INTENSITY > 0 && PLANET_SURFACE_EMISSIVE_INTENSITY <= 1,
    'emissive intensity in (0, 1]');
});

test("HomeScene gives every planet surface, Mars, and Saturn's rings an emissive map", () => {
  const src = readFileSync('components/HomeScene.jsx', 'utf8');
  // PlanetBody: textured planets emit their own texture (white =
  // true colours); untextured (user planets) emit their own colour.
  assert.match(src, /emissiveMap=\{map \|\| undefined\} emissive=\{map \? '#ffffff' : \(planet\.color \|\| '#777777'\)\} emissiveIntensity=\{PLANET_SURFACE_EMISSIVE_INTENSITY\}/);
  // Mars: same treatment, rust fallback when the map has not landed.
  assert.match(src, /emissiveMap=\{marsMap \|\| undefined\} emissive=\{marsMap \? '#ffffff' : '#b33900'\} emissiveIntensity=\{PLANET_SURFACE_EMISSIVE_INTENSITY\}/);
  // Saturn's rings: same treatment, so the strip texture reads too.
  assert.match(src, /emissiveMap=\{ringMap \|\| undefined\} emissive=\{ringMap \? '#ffffff' : '#b8a88f'\} emissiveIntensity=\{PLANET_SURFACE_EMISSIVE_INTENSITY\}/);
  assert.match(src, /PLANET_SURFACE_EMISSIVE_INTENSITY/);
});

test('no new real lights: still exactly the three pre-existing point lights', () => {
  const src = readFileSync('components/HomeScene.jsx', 'utf8');
  // Mars (0.8, d150), Jupiter storm (intensity 0), Sun (4.0, d800).
  // The planets-as-light-sources change is emissive, not lights.
  assert.equal((src.match(/<pointLight/g) || []).length, 3);
});

test('the Sun stays a basic material and Earth keeps its shader floor', () => {
  const homeSrc = readFileSync('components/HomeScene.jsx', 'utf8');
  // GLOW RULE (Merlin, Dec 8): the ref is the distance rule's handle
  // — it scales the sun's colour with distance. The sun is still a
  // basic material (map + #ffcc66 + toneMapped false), never a
  // standard material with an emissive. fog={false} (Dec 9): the hub
  // fog was swallowing the sun at ~700 units, so the disc ignores it.
  assert.match(homeSrc, /<meshBasicMaterial ref=\{sunMatRef\} map=\{sunMap\} color="#ffcc66" toneMapped=\{false\} fog=\{false\} \/>/);
  const earthSrc = readFileSync('components/ProceduralEarthGlobe.jsx', 'utf8');
  // Round 4 ambient floor: night side never naked black.
  assert.match(earthSrc, /col \+= dayColor \* 0\.14 \* \(1\.0 - dayMix\)/);
});

// Ships/planets glow round (Dec 15, 2026): fog was eating the
// ring-1 planets, Mars, user planets and hub orbit items — they
// ignore hub fog now, like the god planets have since Dec 9, and
// wear far beacon sprites. God planets, Moon, tower bodies
// untouched.
test('fog:false sweep: planet surface, rings, spot, Mars, garland, hub item hull', () => {
  const src = readFileSync('components/HomeScene.jsx', 'utf8');
  // PlanetBody surface + Saturn ring + Venus rainbow ring + Jupiter spot.
  assert.match(src, /emissiveIntensity=\{PLANET_SURFACE_EMISSIVE_INTENSITY\} roughness=\{roughness\} metalness=\{0\.05\} fog=\{false\}/);
  assert.match(src, /roughness=\{1\} metalness=\{0\} side=\{THREE\.DoubleSide\} fog=\{false\}/);
  assert.match(src, /opacity=\{VENUS_RAINBOW_RING\.opacity\} side=\{THREE\.DoubleSide\} depthWrite=\{false\} fog=\{false\}/);
  assert.match(src, /map=\{spotTex \|\| undefined\} transparent depthWrite=\{false\} fog=\{false\}/);
  // Mars surface.
  assert.match(src, /emissiveIntensity=\{PLANET_SURFACE_EMISSIVE_INTENSITY\} roughness=\{0\.9\} metalness=\{0\.1\} fog=\{false\}/);
  // Garland band + baubles + lights.
  assert.equal((src.match(/garland-(band|bauble-red|lights)[^>]*fog=\{false\}/g) || []).length, 3);
  // Hub orbit item hull (god planets untouched: one beacon use in
  // the file, inside HubOrbitItem — import + single JSX use).
  const god = readFileSync('components/GodOrbitRings.jsx', 'utf8');
  assert.match(god, /emissiveIntensity=\{0\.35\} roughness=\{0\.6\} metalness=\{0\.1\} fog=\{false\}/);
  assert.equal((god.match(/<PlanetBeacon/g) || []).length, 1, 'beacon only on hub items, never god planets');
});

test('beacon sprites: ring-1/user planets, Mars, hub items; shell under beacon', () => {
  const src = readFileSync('components/HomeScene.jsx', 'utf8');
  assert.match(src, /<PlanetBeacon radius=\{planet\.radius\} color=\{glowColor\} \/>/);
  assert.match(src, /<PlanetBeacon radius=\{MARS_RADIUS\} color="#ff4d1a" \/>/);
  const god = readFileSync('components/GodOrbitRings.jsx', 'utf8');
  assert.match(god, /<PlanetBeacon radius=\{size\} color="#5aff8a" \/>/);
  // Shell renderOrder 1 < beacon renderOrder 2.
  assert.match(src, /PLANET_GLOW_SHELL_SCALE, PLANET_GLOW_SHELL_SCALE, PLANET_GLOW_SHELL_SCALE\]\} renderOrder=\{1\}/);
  const beacon = readFileSync('components/PlanetBeacon.jsx', 'utf8');
  assert.match(beacon, /renderOrder=\{2\}/);
  assert.match(beacon, /blending=\{THREE\.AdditiveBlending\}/);
  assert.match(beacon, /depthWrite=\{false\}/);
  assert.match(beacon, /depthTest=\{true\}/);
  assert.match(beacon, /fog=\{false\}/);
  assert.match(beacon, /registerGlowBeacon\(sprite, sprite, radius\)/);
  assert.doesNotMatch(beacon, /useFrame\(/, 'no per-planet useFrame — the driver loop owns it');
});
