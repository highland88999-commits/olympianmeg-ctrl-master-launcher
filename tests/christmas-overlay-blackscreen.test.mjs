// tests/christmas-overlay-blackscreen.test.mjs
// REGRESSION (Dec 4, 2026 — the Earth 2 / ARES black screen): the tab-kill
// round (commit d3841282) read the once-a-day dismissal in the `src`
// useState initializer of components/ChristmasOverlay.jsx. The server has
// no storage, so SSR always rendered the greeting dialog — but a user who
// had dismissed the greeting that day got a client first render of null.
// That SSR/client mismatch sits at the root layout (no Suspense boundary
// above it), so hydration failed and the whole app froze on the SSR
// dialog: a fullscreen black video, paused at 0, no Skip, no tap target,
// no app behind it — on EVERY page (Earth 2, ARES, Mars 2 too). The fix:
// the initializer is a pure function of the date (server and client
// agree), and the dismissal is checked in an effect after mount.
//
// These tests pin the structure: no storage read before the first
// useEffect, the dismissal check inside an effect, the video gated on
// the check having run, and the once-a-day dismissal still recorded.
//
// Run: node --test tests/christmas-overlay-blackscreen.test.mjs (repo root)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { overlaySeenToday, markOverlaySeen, OVERLAY_SEEN_KEY } from '../lib/seasonal/overlay-video.js';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
// Strip comments before the structural checks — the header comment tells
// the Dec 4 story and names overlaySeenToday; only the code may not.
const raw = readFileSync(join(repo, 'components/ChristmasOverlay.jsx'), 'utf8');
const src = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');

describe('ChristmasOverlay — no SSR/client mismatch (Dec 4 black-screen regression)', () => {
  it('the src initializer is a pure function of the date — no storage read before the first effect', () => {
    // Everything before the first useEffect is initializers + state.
    // A storage read there renders differently on the client than on the
    // server and freezes hydration on the SSR dialog.
    const beforeFirstEffect = src.split('useEffect(')[0];
    // (The import line names overlaySeenToday — only a CALL counts.)
    assert.ok(!beforeFirstEffect.includes('overlaySeenToday('),
      'initializer must not call overlaySeenToday (that was the Dec 4 black screen)');
    assert.ok(!beforeFirstEffect.includes('localStorage'),
      'initializer must not touch localStorage (server has none — SSR/client would differ)');
    assert.ok(beforeFirstEffect.includes('useState(() => seasonalOverlayVideo(new Date()))'),
      'initializer must be the pure seasonal video so server and client agree');
  });

  it('the once-a-day dismissal is checked in an effect (client-only, after mount)', () => {
    // The first useEffect is the seed check.
    const firstEffect = src.split('useEffect(')[1] || '';
    assert.ok(firstEffect.includes('overlaySeenToday'),
      'the dismissal check must live in an effect, not the initializer');
    assert.ok(firstEffect.includes('setSrc(null)'),
      'a dismissal earlier today must take the greeting down after mount');
    assert.ok(firstEffect.includes('setSeedChecked(true)'),
      'the check must record that it ran so the video can be gated on it');
  });

  it('the video never starts before the dismissal check has run', () => {
    // Both the skip-timer effect and the play effect must gate on seedChecked.
    const gated = (src.match(/if \(!active \|\| !seedChecked\) return;/g) || []).length;
    assert.ok(gated >= 2,
      `expected the skip-timer and play effects to gate on seedChecked, found ${gated}`);
    assert.ok(src.includes('}, [active, src, seedChecked ]);'),
      'the play effect must re-run once the check has run');
  });

  it('dismissal still records the once-a-day mark (the Dec 3 tab-kill behaviour is preserved)', () => {
    assert.ok(src.includes('markOverlaySeen('),
      'dismiss (Skip / natural end / load error) must still record the dismissal');
    // The dismiss function calls it, not the initializer.
    const dismissBody = src.split('const dismiss = () => {')[1]?.split('};')[0] || '';
    assert.ok(dismissBody.includes('markOverlaySeen('),
      'markOverlaySeen must be called from dismiss');
  });
});

describe('overlaySeenToday — the seed the fix relies on', () => {
  const mem = (value) => ({
    getItem: () => value,
    setItem: (_k, v) => { value = v; },
  });

  it('a dismissal recorded today suppresses the greeting (the value the effect reads)', () => {
    const storage = mem(null);
    markOverlaySeen(storage, new Date());
    assert.equal(storage.getItem(OVERLAY_SEEN_KEY), String(
      new Date().getFullYear() * 10000 + (new Date().getMonth() + 1) * 100 + new Date().getDate()));
    assert.equal(overlaySeenToday(storage, new Date()), true);
  });

  it('no dismissal recorded means the greeting shows', () => {
    assert.equal(overlaySeenToday(mem(null), new Date()), false);
  });
});
