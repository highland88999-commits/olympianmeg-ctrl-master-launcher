import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  PALETTES,
  paletteById,
  normalizeHue,
  hueFromWheelPoint,
  wheelMarker,
  hslToHex,
  hexToHsl,
  addCustomColor,
  sanitizeCustomColors,
  MAX_CUSTOM_COLORS,
} from '../lib/light-particle/colors.js';

describe('light-particle palettes', () => {
  it('original four modes kept, spectrum palettes added', () => {
    const ids = PALETTES.map((p) => p.id);
    for (const id of ['prism', 'ember', 'ice', 'mono', 'sunset', 'ocean', 'forest', 'violet', 'candy', 'gold']) {
      assert.ok(ids.includes(id), id);
    }
    for (const p of PALETTES) {
      assert.ok(p.hue >= 0 && p.hue < 360 && p.spread >= 0 && p.spread <= 180, p.id);
      assert.ok(p.saturation >= 0 && p.saturation <= 100, p.id);
    }
    assert.equal(paletteById('nope'), null);
  });
});

describe('light-particle hue wheel', () => {
  it('red at top, clockwise through the spectrum', () => {
    assert.equal(hueFromWheelPoint(0, -10), 0); // top = red
    assert.equal(hueFromWheelPoint(10, 0), 90); // right = chartreuse
    assert.equal(hueFromWheelPoint(0, 10), 180); // bottom = cyan
    assert.equal(hueFromWheelPoint(-10, 0), 270); // left = violet
    assert.equal(hueFromWheelPoint(0, 0), 0);
  });
  it('marker sits on the rim where the pointer maths says', () => {
    const top = wheelMarker(0);
    assert.equal(top.x, 50);
    assert.ok(top.y < 50);
    const right = wheelMarker(90);
    assert.ok(right.x > 50);
    assert.equal(Math.round(right.y), 50);
    // round trip: marker offset back through hueFromWheelPoint
    for (const hue of [0, 45, 120, 200, 359]) {
      const m = wheelMarker(hue);
      assert.equal(hueFromWheelPoint(m.x - 50, m.y - 50), hue);
    }
  });
  it('hue wraps', () => {
    assert.equal(normalizeHue(370), 10);
    assert.equal(normalizeHue(-10), 350);
    assert.equal(normalizeHue('x'), 0);
  });
});

describe('light-particle colour conversion', () => {
  it('hsl to hex primaries', () => {
    assert.equal(hslToHex(0, 100, 50), '#ff0000');
    assert.equal(hslToHex(120, 100, 50), '#00ff00');
    assert.equal(hslToHex(240, 100, 50), '#0000ff');
    assert.equal(hslToHex(0, 0, 100), '#ffffff');
    assert.equal(hslToHex(0, 0, 0), '#000000');
  });
  it('hex to hsl round-trips', () => {
    assert.deepEqual(hexToHsl('#ff0000'), { hue: 0, saturation: 100, lightness: 50 });
    assert.deepEqual(hexToHsl('#0f0'), { hue: 120, saturation: 100, lightness: 50 });
    const hsl = hexToHsl(hslToHex(275, 92, 62));
    assert.ok(Math.abs(hsl.hue - 275) <= 1 && Math.abs(hsl.saturation - 92) <= 1);
    assert.equal(hexToHsl('not-a-colour'), null);
    assert.equal(hexToHsl(''), null);
  });
});

describe('light-particle custom colours', () => {
  it('newest first, duplicates move up, capped, input untouched', () => {
    const a = { hue: 10, saturation: 90, lightness: 60 };
    const b = { hue: 200, saturation: 80, lightness: 50 };
    let list = addCustomColor([], a);
    list = addCustomColor(list, b);
    assert.deepEqual(list, [b, a]);
    list = addCustomColor(list, a);
    assert.deepEqual(list, [a, b]);
    for (let i = 0; i < 20; i++) list = addCustomColor(list, { hue: i * 17, saturation: 90, lightness: 60 });
    assert.equal(list.length, MAX_CUSTOM_COLORS);
  });
  it('storage junk is dropped, values clamped', () => {
    const clean = sanitizeCustomColors([
      { hue: 370, saturation: 140, lightness: -5 },
      { hue: 'x' },
      null,
      'red',
      { hue: 120 },
    ]);
    assert.deepEqual(clean, [
      { hue: 10, saturation: 100, lightness: 0 },
      { hue: 120, saturation: 90, lightness: 60 },
    ]);
    assert.deepEqual(sanitizeCustomColors('nope'), []);
  });
});
