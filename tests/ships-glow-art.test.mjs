import test from 'node:test';
import assert from 'node:assert/strict';
import { TEXTURE_DATABASE, textureById } from '../lib/textures/catalog.js';
import { SHIP_GLOW_ART, SHIP_GLOW_MASKS, shipGlowMaskId } from '../lib/ships/glow-art.js';

test('ships glow art: 42 registered, catalog 833', () => {
  assert.equal(Object.keys(SHIP_GLOW_ART).length, 42);
  assert.equal(TEXTURE_DATABASE.length, 867);
  for (const [surface, id] of Object.entries(SHIP_GLOW_ART)) {
    const entry = textureById(id);
    assert.ok(entry, surface);
    assert.equal(entry.file, `/textures/ships/glow/${surface}.jpg`);
    assert.equal(entry.width, 1170);
  }
});

test('ships glow masks: 9 emissive masks keyed by hull surface', () => {
  assert.equal(Object.keys(SHIP_GLOW_MASKS).length, 9);
  assert.equal(shipGlowMaskId('astraeus-forward-hull'), 'ships-glow-astraeus-forward-hull-emissive');
  assert.equal(shipGlowMaskId('venus-port-platform'), 'ships-glow-venus-port-platform-emissive');
  assert.equal(shipGlowMaskId('nope'), null);
});
