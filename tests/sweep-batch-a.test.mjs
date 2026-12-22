// All-links sweep batch A (Dec 20, 2026): 336 routes probed at
// 390x844, all 200, no horizontal scroll. Findings fixed here:
// 1. Radio bar overlapped page controls on 91 routes -> first visit
//    starts minimized (stored preference wins; Concourse Radio tile
//    un-minimizes).
// 2. Concourse master orb overlapped on 84 routes -> page/shared
//    controls move, never the master orb (home: right 18, bottom
//    96-152). HORSE in god realms (25 routes) and ATTACK in
//    babel/mega-city/NYC/paris/planet-surface/truman move to a
//    bottom-162 floor (10px clear of the master orb).
// 3. Ghost translucent backdrop panels on 10 routes -> text panels
//    raised to bg-black/80+ (shared AresPanel /85 covers
//    omega-pinball + zeus-protocol and every ares-chrome program).
// 4. Loading stuck: achievements (non-OK left "Loading…" forever),
//    world-engine/settings + live-recordings (hung request, no
//    timeout) -> honest error/empty states with retry. Skyscraper
//    already force-unlocks at 4s; the probe sampled at 2.5s.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('radio: first visit minimized, stored preference respected', () => {
  const provider = read('../components/radio/RadioProvider.jsx');
  // Fallback only fires when the stored key is absent.
  assert.match(provider, /readLS\(LS_MINIMIZED, true\)/);
  assert.doesNotMatch(provider, /readLS\(LS_MINIMIZED, false\)/);
  // The Concourse Radio tile still un-minimizes and opens the library.
  const bar = read('../components/radio/RadioBar.jsx');
  assert.match(bar, /olympus:concourse-open/);
  assert.match(bar, /setMinimized\(false\);\s*\n\s*setExpanded\(true\);/);
});

test('horse orbs in god realms clear the master orb', () => {
  const page = read('../components/god-realms/GodRealmPage.jsx');
  assert.match(page, /<HorseOrbs[\s\S]{0,200}right: 16, bottom: 'calc\(env\(safe-area-inset-bottom,0px\) \+ 162px\)'/);
  assert.doesNotMatch(page, /HorseOrbs[\s\S]{0,200}\+ 96px/);
});

test('attack cluster anchors clear the master orb on flagged routes', () => {
  for (const page of ['new-york-city', 'paris', 'planet-surface']) {
    const src = read(`../app/${page}/page.jsx`);
    assert.match(src, /combatHudProps\(combat, \{ bottom: 162, right: 16 \}\)/, page);
    // Mode column (bottom 236+) stands down while combat is on.
    assert.match(src, /\{!combat\.combatOn && \(/, page);
  }
  for (const page of ['app/mega-city/page.jsx', 'app/truman/page.jsx', 'app/babel/page-gta.jsx']) {
    const src = read(`../${page}`);
    // Pre-touch controlsBottom=20 put ATTACK at 96, on the master orb.
    assert.match(src, /bottom: Math\.max\(controlsBottom \+ 76, 162\)/, page);
  }
});

test('ghost panels: text panels are no longer translucent ghosts', () => {
  for (const page of ['anti-life', 'argo', 'erebus', 'life', 'myriad', 'nova']) {
    const src = read(`../app/${page}/page.jsx`);
    assert.doesNotMatch(src, /bg-black\/(40|60) backdrop-blur-sm/, page);
    assert.match(src, /bg-black\/80 backdrop-blur-sm/, page);
  }
  // Waste extraction legacy page converted to fullscreen 3D Renewal
  // world (Dec 22) — no boxed panel left to ghost.
  const waste = read('../app/waste-extraction/page.jsx');
  assert.doesNotMatch(waste, /rgba\(15, 15, 25, 0\.45\)/);
  assert.match(waste, /RenewalWorldPage/);
  // Shared panel behind omega-pinball + zeus-protocol.
  const ares = read('../components/ares/ares-chrome.jsx');
  assert.match(ares, /bg-black\/85 backdrop-blur-sm/);
  // Closed library overlay is visibility-hidden, not an opacity ghost.
  const backpack = read('../components/world-engine/NeuralBackpack.jsx');
  assert.match(backpack, /invisible opacity-0 pointer-events-none/);
  assert.match(backpack, /bg-black\/80 backdrop-blur-sm/);
});

test('loading states resolve honestly instead of sticking', () => {
  const achievements = read('../app/achievements/page.jsx');
  assert.match(achievements, /AbortSignal\.timeout\(10000\)/);
  assert.match(achievements, /setFailed\(true\)/);
  assert.match(achievements, /TRY AGAIN/);
  assert.doesNotMatch(achievements, /if \(!res\.ok\) return;/);

  const settings = read('../app/world-engine/settings/page.jsx');
  assert.match(settings, /settings load timed out/);
  assert.match(settings, /finally \{\s*\n\s*setLoading\(false\);/);
  assert.match(settings, /showing defaults/);

  const recordings = read('../app/live-recordings/page.jsx');
  assert.match(recordings, /function withTimeout\(/);
  assert.match(recordings, /withTimeout\(supabase\s*\n\s*\.from\('live_recordings'\)/);
  assert.match(recordings, /onClick=\{load\}>Try again/);
});
