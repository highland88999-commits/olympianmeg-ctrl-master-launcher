// Overlap bundle (Merlin, Dec 15, 2026): four sweep findings, one push.
// 1. ChristmasOverlay Skip vs radio dock / bottom orb row (fresh profile)
// 2. ControlsCore JUMP on Concourse master orb (winter worlds + sweep)
// 3. Radio dock vs Perfect Storm throttle orbs (fresh profile)
// 4. Babel VIDEO pill rectangle -> plain circle orb
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rightColumnHomeSlots } from '../lib/world/controls-core.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('winter jump column clears master orb by placement', () => {
  // Master orb home: bottom 96, 56 tall (96-152). columnBottom 96
  // puts JUMP home at bottom 162 — clear by 10 px, no lift needed
  // (lifting would drive the master orb into extra-orb stacks).
  // JUMP bottom-right (Merlin Dec 21 night): column floor is JUMP;
  // columnBottom 96 worlds park JUMP above the master-orb home row
  // and ControlsCore's game-orbs announcement lifts the master orb.
  assert.equal(rightColumnHomeSlots(14).jump.bottom, 14);
  assert.equal(rightColumnHomeSlots(96).jump.bottom, 96);
  for (const page of ['candy-cane-village', 'christmas-market', 'ice-skating-rink',
    'northern-lights', 'santas-workshop', 'snowman-village', 'greeting-globes',
    'mars-2', 'hamunaptra', 'skyscraper', 'land-of-the-dead', 'earth-4', 'new-earth']) {
    assert.match(read(`../app/${page}/page.jsx`.replace('earth-4/page.jsx','earth-4/page.jsx')),
      /columnBottom=\{96\}/, page);
  }
});


test('ControlsCore announces its column source-tagged', () => {
  const src = read('../components/world/ControlsCore.jsx');
  assert.match(src, /lift: 0, source: `controls:/);
  assert.match(src, /olympus:game-orbs/);
  assert.match(src, /source: `controls:\$\{config\.world\}`/);
});

test('Christmas overlay announces; radio + concourse park', () => {
  const overlay = read('../components/ChristmasOverlay.jsx');
  assert.match(overlay, /olympus:seasonal-overlay/);
  const radio = read('../components/radio/RadioBar.jsx');
  assert.match(radio, /olympus:seasonal-overlay/);
  assert.match(radio, /olympus:game-orbs/);
  assert.match(radio, /const parked = minimized \|\| \(\(gameSources\.size > 0 \|\| overlayUp\) && !expanded\)/);
  assert.match(radio, /if \(parked\)/);
  const concourse = read('../components/Concourse.jsx');
  assert.match(concourse, /olympus:seasonal-overlay/);
  assert.match(concourse, /seasonalOverlayUp\) return null/);
  // source-tagged max lift: one announcer leaving never cancels another
  assert.match(concourse, /Math\.max\(\.\.\.lifts\.values\(\)\)/);
});

test('ambience toggle is a plain circle orb, never a pill', () => {
  const src = read('../components/aphrodite/ambience.jsx');
  assert.match(src, /width: 56, height: 56/);
  assert.match(src, /borderRadius: '50%'/);
  assert.doesNotMatch(src, /borderRadius: 999/);
});
