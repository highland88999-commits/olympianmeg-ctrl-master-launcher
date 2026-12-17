// tests/compass-epic.test.mjs — epic wraps+fix round: cardinal
// hysteresis (no W/WSW flicker), bearing/distance, typed target
// coordinates, wraps registry, page wiring (single opaque view,
// tabular digits, fullscreen orb, privacy copy).
// Run: node --test tests/compass-epic.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  angularDifference,
  cardinalWithHysteresis,
  degreesToCardinal16,
  haversineDistanceKm,
  initialBearingDegrees,
  navigationToTarget,
  parseTargetCoords,
} from '../lib/compass/navigation.js';
import { COMPASS_WRAPS, compassWrap } from '../lib/compass/wraps.js';

const page = readFileSync(new URL('../app/compass/page.jsx', import.meta.url), 'utf8');

describe('cardinal hysteresis deadband', () => {
  it('holds W through jitter across the W/WSW boundary (258.75)', () => {
    // Plain mapping flickers on this exact sequence:
    const jitter = [259, 258.4, 259.2, 258.6, 259.4, 258.2];
    const plain = jitter.map((h) => degreesToCardinal16(h));
    assert.ok(new Set(plain).size > 1, 'plain mapping flickers');
    let label = 'W';
    for (const h of jitter) {
      label = cardinalWithHysteresis(label, h, 3);
      assert.equal(label, 'W', `heading ${h}`);
    }
  });

  it('switches only after passing the boundary by the deadband', () => {
    assert.equal(cardinalWithHysteresis('W', 256, 3), 'W'); // 2.75 past
    assert.equal(cardinalWithHysteresis('W', 255.7, 3), 'WSW'); // >3 past
    assert.equal(cardinalWithHysteresis('WSW', 261, 3), 'WSW');
    assert.equal(cardinalWithHysteresis('WSW', 262, 3), 'W');
  });

  it('holds across north and for every boundary pair', () => {
    assert.equal(cardinalWithHysteresis('N', 349.5, 3), 'N');
    assert.equal(cardinalWithHysteresis('N', 345, 3), 'NNW');
    for (let i = 0; i < 16; i++) {
      const centre = i * 22.5;
      const label = degreesToCardinal16(centre);
      assert.equal(cardinalWithHysteresis(label, centre + 13, 3), label);
      assert.notEqual(cardinalWithHysteresis(label, centre + 16, 3), label);
    }
  });

  it('seeds from plain mapping and survives bad input', () => {
    assert.equal(cardinalWithHysteresis(null, 270), 'W');
    assert.equal(cardinalWithHysteresis('W', 'x'), 'W');
    assert.equal(angularDifference(350, 10), 20);
    assert.equal(angularDifference(10, 350), -20);
  });
});

describe('target bearing + distance (haversine)', () => {
  const edmonton = { lat: 53.5462, lon: -113.4912 };
  const paris = { latitude: 48.8566, longitude: 2.3522 };

  it('typed coordinates parse and validate', () => {
    assert.deepEqual(parseTargetCoords('48.8566', '2.3522'), paris);
    assert.equal(parseTargetCoords('91', '0'), null);
    assert.equal(parseTargetCoords('', '2'), null);
    assert.equal(parseTargetCoords('north', '2'), null);
  });

  it('bearing/distance to a typed-coordinate target', () => {
    const nav = navigationToTarget(edmonton, parseTargetCoords('48.8566', '2.3522'));
    assert.ok(Math.abs(nav.bearingDegrees - 41.1) < 2);
    assert.ok(Math.abs(nav.distanceKm - 7138) < 60);
    assert.equal(nav.cardinal, 'NE');
    // Due-north sanity + antipode-ish distance ceiling.
    assert.ok(Math.abs(initialBearingDegrees({ lat: 0, lon: 0 }, { lat: 10, lon: 0 })) < 0.01);
    assert.ok(haversineDistanceKm({ lat: 0, lon: 0 }, { lat: 0, lon: 180 }) > 20000);
  });
});

describe('wraps registry', () => {
  it('has ~10 surfaces, safe fallbacks, none ready, no magenta', () => {
    const entries = Object.entries(COMPASS_WRAPS);
    assert.ok(entries.length >= 10);
    for (const [id, w] of entries) {
      assert.ok(w.path.startsWith('/textures/compass/'), id);
      assert.match(w.fallback, /^#[0-9a-f]{6}$/i, id);
      assert.notEqual(w.fallback.toLowerCase(), '#ff00ff', id);
      assert.equal(w.ready, false, id);
    }
    assert.equal(compassWrap('nope').fallback, '#0b1c33');
  });
});

describe('page wiring', () => {
  it('single active view mounted, opaque (no ghost double-text)', () => {
    assert.ok(page.includes('view === "dial"'));
    assert.ok(page.includes('view === "target"'));
    assert.ok(!page.includes('opacity-'), 'no translucent stacked panels');
    assert.ok(!page.includes('transition-opacity'), 'no crossfade');
  });

  it('brass rose, glow stars, gold target arrow', () => {
    assert.ok(page.includes('compass-brass'));
    assert.ok(page.includes('GLOW_STARS'));
    assert.ok(page.includes('rosePoint'));
    assert.ok(page.includes('target bearing arrow'));
  });

  it('tabular heading digits, padded degrees', () => {
    assert.ok(page.includes('tabular-nums'));
    assert.ok(page.includes('padStart(3, "0")'));
  });

  it('fullscreen orb top-right, plain circle', () => {
    assert.ok(page.includes('fixed right-3 top-3'));
    assert.ok(page.includes('rounded-full'));
    assert.ok(page.includes('requestFullscreen'));
  });

  it('privacy clear + only place-name fetch', () => {
    assert.ok(page.includes('never sent to a server'));
    assert.ok(page.includes('only the place name you type'));
    assert.equal((page.match(/fetch\(/g) || []).length, 1);
    assert.ok(page.includes('fetch(buildGeocodingUrl(trimmed, 6))'));
  });

  it('typed target coordinates + hysteresis wired', () => {
    assert.ok(page.includes('parseTargetCoords(latText, lonText)'));
    assert.ok(page.includes('cardinalWithHysteresis(cardinalRef.current, smoothed, 3)'));
    assert.ok(page.includes('Set target'));
  });
});
