// tests/seasonal-overlay-video.test.mjs
// Seasonal overlay video routing (Merlin, Nov 27, 2026):
//   Nov 27 - Dec 24, 2026 : the early Christmas video (60 s, vertical)
//   Dec 25, 2026 - Jan 6, 2027 : the Christmas Day video (1:04, landscape)
// Thanksgiving plays Nov 26 only, Halloween Oct 31 only, Remembrance
// Day Nov 11 only — all on the viewer's LOCAL date.
//
// Regression: the Nov 27 Thanksgiving bug. The old Thanksgiving window
// was fixed absolute-UTC ("Thanksgiving Day across all timezones" =
// Nov 25 10:00Z -> Nov 27 12:00Z), which is still open at 07:31 UTC on
// Nov 27 — so the Thanksgiving video played first on load the morning
// of Nov 27, after the Christmas season had already begun. The routing
// is now on local calendar dates, so Nov 26 and Nov 27 can never overlap.
//
// THE ONCE-A-DAY RULE (Merlin, Dec 4, 2026 — EVERY holiday overlay):
// a greeting plays ONCE PER USER PER DAY, resetting at MIDNIGHT
// according to the USER'S DEVICE CLOCK. After its first play, NO TRACE
// until the next day. The day boundary is the viewer's LOCAL calendar
// date — never UTC, never "24 hours since last play". Each holiday
// records its dismissal under its own key, so dismissing one holiday
// never suppresses another.
//
// Run: node --test tests/seasonal-overlay-video.test.mjs   (from the repo root)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  CHRISTMAS_EARLY_VIDEO,
  CHRISTMAS_DAY_VIDEO,
  seasonalOverlayVideo,
  halloweenOverlayActive,
  thanksgivingOverlayActive,
  remembranceOverlayActive,
  overlaySeenToday,
  markOverlaySeen,
  OVERLAY_SEEN_KEY,
  HALLOWEEN_OVERLAY_SEEN_KEY,
  THANKSGIVING_OVERLAY_SEEN_KEY,
  REMEMBRANCE_OVERLAY_SEEN_KEY,
} from '../lib/seasonal/overlay-video.js';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const read = (p) => readFileSync(join(repo, p), 'utf8');

// Local-time constructor: month is 0-based, so November is 10.
const local = (y, m, d, h = 12, min = 0) => new Date(y, m - 1, d, h, min);

describe('halloweenOverlayActive — Oct 31 local only, never Oct 30 or Nov 1', () => {
  it('is active all day Oct 31, 2026', () => {
    assert.equal(halloweenOverlayActive(local(2026, 10, 31, 0, 0)), true);
    assert.equal(halloweenOverlayActive(local(2026, 10, 31, 12, 0)), true);
    assert.equal(halloweenOverlayActive(local(2026, 10, 31, 23, 59)), true);
  });

  it('is NOT active on Oct 30 or Nov 1 — the old UTC window bled into both', () => {
    assert.equal(halloweenOverlayActive(local(2026, 10, 30, 23, 59)), false);
    assert.equal(halloweenOverlayActive(local(2026, 11, 1, 0, 0)), false);
    assert.equal(halloweenOverlayActive(local(2026, 11, 1, 12, 0)), false);
  });

  it('is NOT active in other years', () => {
    assert.equal(halloweenOverlayActive(local(2025, 10, 31, 12, 0)), false);
    assert.equal(halloweenOverlayActive(local(2027, 10, 31, 12, 0)), false);
  });
});

describe('thanksgivingOverlayActive — Nov 26 local only, never Nov 27', () => {
  it('is active all day Nov 26, 2026', () => {
    assert.equal(thanksgivingOverlayActive(local(2026, 11, 26, 0, 0)), true);
    assert.equal(thanksgivingOverlayActive(local(2026, 11, 26, 1, 31)), true);
    assert.equal(thanksgivingOverlayActive(local(2026, 11, 26, 23, 59)), true);
  });

  it('is NOT active on Nov 27, 2026 — the bug repro time (01:31 local)', () => {
    assert.equal(thanksgivingOverlayActive(local(2026, 11, 27, 1, 31)), false);
    assert.equal(thanksgivingOverlayActive(local(2026, 11, 27, 0, 0)), false);
    assert.equal(thanksgivingOverlayActive(local(2026, 11, 27, 12, 0)), false);
  });

  it('is NOT active on Nov 25 or in other years', () => {
    assert.equal(thanksgivingOverlayActive(local(2026, 11, 25, 23, 59)), false);
    assert.equal(thanksgivingOverlayActive(local(2025, 11, 26, 12, 0)), false);
    assert.equal(thanksgivingOverlayActive(local(2027, 11, 26, 12, 0)), false);
  });
});

describe('remembranceOverlayActive — Nov 11 local only, never Nov 10 or Nov 12', () => {
  it('is active all day Nov 11, 2026', () => {
    assert.equal(remembranceOverlayActive(local(2026, 11, 11, 0, 0)), true);
    assert.equal(remembranceOverlayActive(local(2026, 11, 11, 12, 0)), true);
    assert.equal(remembranceOverlayActive(local(2026, 11, 11, 23, 59)), true);
  });

  it('is NOT active on Nov 10 or Nov 12 — the old UTC window bled into both', () => {
    assert.equal(remembranceOverlayActive(local(2026, 11, 10, 23, 59)), false);
    assert.equal(remembranceOverlayActive(local(2026, 11, 12, 0, 0)), false);
    assert.equal(remembranceOverlayActive(local(2026, 11, 12, 12, 0)), false);
  });

  it('is NOT active in other years', () => {
    assert.equal(remembranceOverlayActive(local(2025, 11, 11, 12, 0)), false);
    assert.equal(remembranceOverlayActive(local(2027, 11, 11, 12, 0)), false);
  });
});

describe('seasonalOverlayVideo — Christmas season routing', () => {
  it('is null before the season starts (Nov 26)', () => {
    assert.equal(seasonalOverlayVideo(local(2026, 11, 26, 12, 0)), null);
  });

  it('shows the early video Nov 27 through Dec 24', () => {
    assert.equal(seasonalOverlayVideo(local(2026, 11, 27, 0, 0)), CHRISTMAS_EARLY_VIDEO);
    assert.equal(seasonalOverlayVideo(local(2026, 11, 27, 1, 31)), CHRISTMAS_EARLY_VIDEO);
    assert.equal(seasonalOverlayVideo(local(2026, 12, 1, 12, 0)), CHRISTMAS_EARLY_VIDEO);
    assert.equal(seasonalOverlayVideo(local(2026, 12, 24, 23, 59)), CHRISTMAS_EARLY_VIDEO);
  });

  it('shows the Christmas Day video Dec 25 through Jan 6', () => {
    assert.equal(seasonalOverlayVideo(local(2026, 12, 25, 0, 0)), CHRISTMAS_DAY_VIDEO);
    assert.equal(seasonalOverlayVideo(local(2026, 12, 25, 12, 0)), CHRISTMAS_DAY_VIDEO);
    assert.equal(seasonalOverlayVideo(local(2026, 12, 31, 12, 0)), CHRISTMAS_DAY_VIDEO);
    assert.equal(seasonalOverlayVideo(local(2027, 1, 1, 12, 0)), CHRISTMAS_DAY_VIDEO);
    assert.equal(seasonalOverlayVideo(local(2027, 1, 6, 23, 59)), CHRISTMAS_DAY_VIDEO);
  });

  it('is null after Twelfth Night (Jan 7+) and in other years', () => {
    assert.equal(seasonalOverlayVideo(local(2027, 1, 7, 0, 0)), null);
    assert.equal(seasonalOverlayVideo(local(2027, 1, 8, 12, 0)), null);
    assert.equal(seasonalOverlayVideo(local(2027, 11, 27, 12, 0)), null);
    assert.equal(seasonalOverlayVideo(local(2025, 12, 25, 12, 0)), null);
  });

  it('points at the two shipped videos', () => {
    assert.equal(CHRISTMAS_EARLY_VIDEO, '/videos/holidays/christmas/2026-early.mp4');
    assert.equal(CHRISTMAS_DAY_VIDEO, '/videos/holidays/christmas/2026-day.mp4');
  });
});

describe('overlay components use the local-date routing (no UTC window left)', () => {
  // Strip line comments: the header comments document the old UTC window
  // as the bug's history, so the no-UTC-window check applies to code only.
  const code = (p) => read(p).replace(/^\/\/.*$/gm, '');

  it('ChristmasOverlay imports the router and names no fixed UTC window', () => {
    const src = code('components/ChristmasOverlay.jsx');
    assert.match(src, /seasonalOverlayVideo/);
    assert.doesNotMatch(src, /WINDOW_START|WINDOW_END|2026-12-24T10:00/);
    assert.doesNotMatch(src, /year-01\.mp4/);
  });

  it('ThanksgivingOverlay imports the local-date check and names no UTC window', () => {
    const src = code('components/ThanksgivingOverlay.jsx');
    assert.match(src, /thanksgivingOverlayActive/);
    assert.doesNotMatch(src, /WINDOW_START|WINDOW_END|2026-11-25T10:00|2026-11-27T12:00/);
  });

  it('HalloweenOverlay imports the local-date check and names no UTC window', () => {
    const src = code('components/HalloweenOverlay.jsx');
    assert.match(src, /halloweenOverlayActive/);
    assert.doesNotMatch(src, /WINDOW_START|WINDOW_END|2026-10-30T10:00|2026-11-01T15:33/);
  });

  it('RemembranceOverlay imports the local-date check and names no UTC window', () => {
    const src = code('components/RemembranceOverlay.jsx');
    assert.match(src, /remembranceOverlayActive/);
    assert.doesNotMatch(src, /WINDOW_START|WINDOW_END|2026-11-10T10:00|2026-11-12T12:00/);
  });

  it('both videos exist in the repo', async () => {
    const { existsSync } = await import('node:fs');
    assert.equal(existsSync(join(repo, 'public/videos/holidays/christmas/2026-early.mp4')), true);
    assert.equal(existsSync(join(repo, 'public/videos/holidays/christmas/2026-day.mp4')), true);
  });
});

describe('overlaySeenToday / markOverlaySeen — once a day (Dec 3, 2026 tab-kill round)', () => {
  // Minimal storage stub, same shape as the garage tests' one.
  const store = () => {
    const m = new Map();
    return {
      getItem: (k) => (m.has(k) ? m.get(k) : null),
      setItem: (k, v) => { m.set(k, String(v)); },
      removeItem: (k) => { m.delete(k); },
      _map: m,
    };
  };

  it('is not seen before any dismissal, seen after one, on the same local day', () => {
    const s = store();
    assert.equal(overlaySeenToday(s, local(2026, 12, 3, 18, 0)), false);
    markOverlaySeen(s, local(2026, 12, 3, 18, 5));
    assert.equal(overlaySeenToday(s, local(2026, 12, 3, 23, 59)), true);
    assert.equal(s._map.get(OVERLAY_SEEN_KEY), '20261203');
  });

  it('a dismissal does not carry to the next local day', () => {
    const s = store();
    markOverlaySeen(s, local(2026, 12, 3, 18, 5));
    assert.equal(overlaySeenToday(s, local(2026, 12, 4, 0, 5)), false);
  });

  it('the day resets at LOCAL midnight, not 24 hours after the dismissal', () => {
    // Merlin's rule (Dec 4, 2026): a dismissal at 23:59 is spent two
    // minutes later. A "24 hours since last play" rule would keep the
    // greeting down until 23:59 the next day — this must NOT do that.
    const s = store();
    markOverlaySeen(s, local(2026, 12, 3, 23, 59));
    assert.equal(overlaySeenToday(s, local(2026, 12, 3, 23, 59)), true);
    assert.equal(overlaySeenToday(s, local(2026, 12, 4, 0, 1)), false);
  });

  it("the stored day is the viewer's LOCAL day, never the UTC day", () => {
    const s = store();
    const localDay = (d) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    const utcDay = (d) => d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
    // Two instants that straddle UTC midnight in opposite directions: in
    // any non-UTC timezone at least one has a local day != UTC day.
    const instants = [local(2026, 12, 3, 23, 30), local(2026, 12, 4, 0, 30)];
    let straddled = false;
    for (const d of instants) {
      markOverlaySeen(s, d);
      assert.equal(s._map.get(OVERLAY_SEEN_KEY), String(localDay(d)));
      if (localDay(d) !== utcDay(d)) straddled = true;
    }
    if (new Date().getTimezoneOffset() !== 0) {
      assert.ok(straddled, 'expected at least one test instant to straddle UTC midnight');
    }
  });

  it('each holiday has its own key — dismissing one never suppresses another', () => {
    assert.equal(HALLOWEEN_OVERLAY_SEEN_KEY, 'halloween-overlay-seen:v1');
    assert.equal(THANKSGIVING_OVERLAY_SEEN_KEY, 'thanksgiving-overlay-seen:v1');
    assert.equal(REMEMBRANCE_OVERLAY_SEEN_KEY, 'remembrance-overlay-seen:v1');
    assert.equal(OVERLAY_SEEN_KEY, 'christmas-overlay-seen:v1');
    const s = store();
    markOverlaySeen(s, local(2026, 12, 3, 18, 5), HALLOWEEN_OVERLAY_SEEN_KEY);
    assert.equal(overlaySeenToday(s, local(2026, 12, 3, 19, 0), HALLOWEEN_OVERLAY_SEEN_KEY), true);
    assert.equal(overlaySeenToday(s, local(2026, 12, 3, 19, 0), OVERLAY_SEEN_KEY), false);
    assert.equal(overlaySeenToday(s, local(2026, 12, 3, 19, 0), THANKSGIVING_OVERLAY_SEEN_KEY), false);
    assert.equal(overlaySeenToday(s, local(2026, 12, 3, 19, 0), REMEMBRANCE_OVERLAY_SEEN_KEY), false);
    markOverlaySeen(s, local(2026, 12, 3, 18, 5), THANKSGIVING_OVERLAY_SEEN_KEY);
    assert.equal(overlaySeenToday(s, local(2026, 12, 3, 19, 0), THANKSGIVING_OVERLAY_SEEN_KEY), true);
    assert.equal(overlaySeenToday(s, local(2026, 12, 3, 19, 0), HALLOWEEN_OVERLAY_SEEN_KEY), true);
    assert.equal(overlaySeenToday(s, local(2026, 12, 3, 19, 0), OVERLAY_SEEN_KEY), false);
  });

  it('a null storage never throws and never reports seen', () => {
    assert.equal(overlaySeenToday(null, local(2026, 12, 3, 12, 0)), false);
    assert.doesNotThrow(() => markOverlaySeen(null, local(2026, 12, 3, 12, 0)));
  });
});
