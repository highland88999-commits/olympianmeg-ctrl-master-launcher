// God-realm portal media (Merlin, Dec 15 2026): Apollo portals
// share the concourse videos; borders wear the planet exterior
// wrap with the house glow. Pure-logic pins.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BORDER_GLOW_FLOOR,
  BORDER_GLOW_MAX,
  borderGlowForDistance,
  doorwayCoverFit,
  playingPortalKeys,
  portalBorderSpecForGod,
  portalVideoUrlFor,
  godRealmRoute,
  godFromRealmSlug,
  godRealmPortals,
  godRealmPortalLayout,
}  from '../lib/god-realms/portal-media.js';
import { apolloPortals } from '../lib/god-realms/apollo.js';
import { GOD_BANDS } from '../lib/god-orbits.js';

test('every Apollo portal shares its concourse video', () => {
  for (const portal of apolloPortals()) {
    assert.equal(portalVideoUrlFor(portal.key), `/videos/portals/${portal.key}.mp4`, portal.key);
  }
  assert.equal(portalVideoUrlFor('no-such-program'), null);
  assert.equal(portalVideoUrlFor(''), null);
  assert.equal(portalVideoUrlFor(null), null);
});

test('doorway cover-fit crops centred, never stretches', () => {
  const fit = doorwayCoverFit(1280, 720);
  assert.ok(fit);
  assert.ok(Math.abs(fit.repeat[0] - (3 / 4) / (16 / 9)) < 1e-9);
  assert.equal(fit.repeat[1], 1);
  assert.ok(Math.abs(fit.offset[0] - (1 - fit.repeat[0]) / 2) < 1e-9);
  assert.equal(doorwayCoverFit(3, 4), null);
  assert.equal(doorwayCoverFit(0, 720), null);
});

test('only the nearest doorways play, within range', () => {
  const portals = [
    { key: 'a', x: 0, z: -10 },
    { key: 'b', x: 0, z: -20 },
    { key: 'c', x: 0, z: -30 },
    { key: 'd', x: 0, z: -40 },
    { key: 'e', x: 0, z: -90 },
  ];
  const playing = playingPortalKeys(portals, { x: 0, z: 0 });
  assert.deepEqual([...playing].sort(), ['a', 'b', 'c']);
});

test('border glow ramps floor to max, nothing fully dark', () => {
  assert.equal(borderGlowForDistance(100), BORDER_GLOW_FLOOR);
  assert.equal(borderGlowForDistance(0), BORDER_GLOW_MAX);
  assert.ok(BORDER_GLOW_FLOOR > 0);
  const mid = borderGlowForDistance(30);
  assert.ok(mid > BORDER_GLOW_FLOOR && mid < BORDER_GLOW_MAX);
});

test('border spec is the planet exterior wrap identity per god', () => {
  const apollo = portalBorderSpecForGod('APOLLO');
  const band = GOD_BANDS.find((b) => b.god === 'APOLLO');
  assert.equal(apollo.color, band.color);
  assert.equal(apollo.index, GOD_BANDS.indexOf(band));
  for (const b of GOD_BANDS) {
    assert.ok(portalBorderSpecForGod(b.god), b.god);
  }
  assert.equal(portalBorderSpecForGod('NOPE'), null);
});

test('all 24 god planets route to a realm, portals = concourse menu', async () => {
  const { GOD_MENUS } = await import('../lib/god-menus.js');
  assert.equal(GOD_MENUS.length, 24);
  for (const menu of GOD_MENUS) {
    assert.ok(godRealmRoute(menu.god), menu.god);
    assert.equal(godFromRealmSlug(menu.god.toLowerCase()), menu.god);
    const portals = godRealmPortals(menu.god);
    assert.deepEqual(portals.map((p) => p.key), menu.satellites, menu.god);
    for (const p of portals) assert.equal(p.route, `/${p.key}`);
    const layout = godRealmPortalLayout(menu.god);
    assert.equal(layout.length, portals.length);
  }
  assert.equal(godRealmRoute('APOLLO'), '/apollo-realm');
  assert.equal(godRealmRoute('ARES'), '/god-realm/ares');
  assert.equal(godRealmRoute('NOPE'), null);
});
