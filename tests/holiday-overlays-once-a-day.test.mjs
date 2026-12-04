// tests/holiday-overlays-once-a-day.test.mjs
// THE ONCE-A-DAY RULE (Merlin, Dec 4, 2026 — EVERY holiday overlay):
// a greeting plays ONCE PER USER PER DAY, resetting at MIDNIGHT
// according to the USER'S DEVICE CLOCK. After its first play, NO TRACE
// of it until the next day. The day boundary is the viewer's LOCAL
// calendar date — never UTC, never "24 hours since last play".
//
// FAIL-SAFE (Merlin, Dec 4, 2026): if the video cannot play, the
// overlay goes away on its own and never blocks the page. A stalled
// video fires no error, so each overlay runs a watchdog: if the video
// clock has not advanced a frame in 10 s, it dismisses itself (and
// records the day's play, so a broken video never replays on reload).
// The watchdog stands down while the overlay waits for the user's tap
// — the video CAN play there, it only needs one gesture, and the tap
// prompt is visible, not black — EXCEPT when the video errored: an
// errored video can never play, and the error can fire before hydration
// attaches onError, so the watchdog polls video.error too and dismisses
// at once.
//
// These tests pin the structure on all four overlays (Christmas,
// Halloween, Thanksgiving, Remembrance): a pure initializer (no
// storage read before the first effect — the Dec 4 black screen was
// exactly that read in the initializer), the dismissal check in an
// effect under the holiday's own key, the video gated on the check
// having run, dismissal recording the mark, and the watchdog.
//
// Run: node --test tests/holiday-overlays-once-a-day.test.mjs (repo root)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');

// Strip comments before the structural checks — the header comments
// tell the Dec 4 story and name the helpers; only the code may not.
const readCode = (p) => readFileSync(join(repo, p), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/(^|\s)\/\/.*$/gm, '$1');

// One entry per fullscreen holiday greeting overlay. `key` is the
// storage key the holiday records its dismissal under; `down` is the
// call that takes the overlay down after a dismissal.
const OVERLAYS = [
  {
    name: 'Christmas',
    path: 'components/ChristmasOverlay.jsx',
    key: 'OVERLAY_SEEN_KEY',
    down: 'setSrc(null)',
    init: 'useState(() => seasonalOverlayVideo(new Date()))',
    video: 'public/videos/holidays/christmas/2026-early.mp4',
  },
  {
    name: 'Halloween',
    path: 'components/HalloweenOverlay.jsx',
    key: 'HALLOWEEN_OVERLAY_SEEN_KEY',
    down: 'setActive(false)',
    init: 'useState(() => inWindow())',
    video: 'public/videos/holidays/halloween/year-01.mp4',
  },
  {
    name: 'Thanksgiving',
    path: 'components/ThanksgivingOverlay.jsx',
    key: 'THANKSGIVING_OVERLAY_SEEN_KEY',
    down: 'setActive(false)',
    init: 'useState(() => inWindow())',
    video: 'public/videos/holidays/thanksgiving/year-01.mp4',
  },
  {
    name: 'Remembrance',
    path: 'components/RemembranceOverlay.jsx',
    key: 'REMEMBRANCE_OVERLAY_SEEN_KEY',
    down: 'setActive(false)',
    init: 'useState(() => inWindow())',
    video: 'public/videos/holidays/remembrance/year-01.mp4',
  },
];

// The body of the Nth useEffect call (0-based), cut at its own close.
const effectBody = (src, n) => {
  const parts = src.split('useEffect(');
  const seg = parts[n + 1] || '';
  return seg.split('}, [')[0];
};

for (const o of OVERLAYS) {
  describe(`${o.name}Overlay — once a day, local midnight, fail-safe`, () => {
    const src = readCode(o.path);

    it('the initializer is a pure function of the date — no storage read before the first effect', () => {
      const beforeFirstEffect = src.split('useEffect(')[0];
      assert.ok(!beforeFirstEffect.includes('overlaySeenToday('),
        'initializer must not call overlaySeenToday (that was the Dec 4 black screen)');
      assert.ok(!beforeFirstEffect.includes('localStorage'),
        'initializer must not touch localStorage (server has none — SSR/client would differ)');
      assert.ok(beforeFirstEffect.includes(o.init),
        `initializer must be the pure date check (${o.init}) so server and client agree`);
    });

    it('the once-a-day dismissal is checked in an effect, under this holiday’s own key', () => {
      const firstEffect = effectBody(src, 0);
      assert.ok(firstEffect.includes('overlaySeenToday'),
        'the dismissal check must live in an effect, not the initializer');
      assert.ok(firstEffect.includes(o.key),
        `the check must use this holiday's own key (${o.key})`);
      assert.ok(firstEffect.includes(o.down),
        'a dismissal earlier today must take the greeting down after mount');
      assert.ok(firstEffect.includes('setSeedChecked(true)'),
        'the check must record that it ran so the video can be gated on it');
    });

    it('dismissal records the once-a-day mark under this holiday’s own key', () => {
      assert.ok(src.includes('markOverlaySeen('),
        'dismiss (Skip / natural end / load error / stall watchdog) must record the dismissal');
      const dismissBody = src.split('const dismiss = () => {')[1]?.split('};')[0] || '';
      assert.ok(dismissBody.includes('markOverlaySeen('),
        'markOverlaySeen must be called from dismiss');
      assert.ok(dismissBody.includes(o.key),
        `dismiss must record under this holiday's own key (${o.key})`);
      assert.ok(dismissBody.includes(o.down),
        'dismiss must take the overlay down');
    });

    it('the video never starts before the dismissal check has run', () => {
      // The scroll-lock, play, and watchdog effects must all gate on it.
      const gated = (src.match(/if \(!active \|\| !seedChecked\) return;/g) || []).length;
      assert.ok(gated >= 3,
        `expected the scroll-lock, play, and watchdog effects to gate on seedChecked, found ${gated}`);
    });

    it('after its first play there is no trace — a dismissed overlay returns null', () => {
      assert.ok(src.includes('if (!active) return null;'),
        'a dismissed overlay must render nothing until the next day');
    });

    it('a stalled video dismisses itself within 10 s (fail-safe watchdog)', () => {
      // The watchdog is the last effect in the file: it samples the
      // video clock once a second and dismisses when the picture has
      // not advanced a frame in 10 s. A stall fires no error, so
      // without this the overlay would sit black forever. It also
      // dismisses a video that errored — the error can fire before
      // hydration attaches onError (the SSR video starts loading
      // immediately), so without the poll a missing file leaves the
      // overlay on TAP FOR SOUND forever.
      const bodies = [...src.matchAll(/useEffect\(\(\) => \{([\s\S]*?)\}, \[[^\]]*\]\);/g)]
        .map((m) => m[1]);
      const watchdog = bodies[bodies.length - 1] || '';
      assert.ok(watchdog.includes('currentTime'),
        'the watchdog must sample the video clock');
      assert.ok(watchdog.includes('10000'),
        'the watchdog must give up after 10 s without a frame');
      assert.ok(watchdog.includes('dismiss()'),
        'the watchdog must dismiss the overlay, not just stop the video');
      assert.ok(watchdog.includes('needsTap'),
        'the watchdog must stand down while waiting for the user’s tap');
      assert.ok(watchdog.includes('.error'),
        'the watchdog must dismiss a video that errored, even while waiting for a tap');
    });

    it('the video file exists in the repo', () => {
      assert.equal(existsSync(join(repo, o.video)), true, `${o.video} must exist — a missing file the page waits on is a black screen`);
    });
  });
}
