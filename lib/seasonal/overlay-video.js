// lib/seasonal/overlay-video.js
//
// Date routing for the fullscreen holiday greeting overlays.
//
// LESSON OF NOV 27, 2026 (the Thanksgiving bug): the overlays used to run
// on fixed absolute-UTC windows ("Thanksgiving Day across all timezones" =
// Nov 25 10:00Z -> Nov 27 12:00Z). That window is still open at 07:31 UTC
// on Nov 27, so anyone loading the site on the morning of Nov 27 — already
// Christmas season locally, tree already live — still got the Thanksgiving
// video first. A UTC window can never end exactly on a local date for
// every viewer: Nov 26 alone spans 48 hours of UTC. So the overlays are
// now routed on the VIEWER'S LOCAL calendar date. A date is a date: Nov 26
// is Thanksgiving, Nov 27 is Christmas, and the two can never overlap.
//
// THE ONCE-A-DAY RULE (Merlin, Dec 4, 2026 — for EVERY holiday overlay,
// not just Christmas): a greeting plays ONCE PER USER PER DAY, resetting
// at MIDNIGHT according to the USER'S DEVICE CLOCK. After its first play,
// NO TRACE of it until the next day. The day boundary is the viewer's
// LOCAL calendar date (dayNum below): never UTC, never "24 hours since
// last play" — a dismissal at 23:59 is spent two minutes later, at 00:01
// the next local day. Each holiday records its own dismissal under its
// own key, so dismissing one holiday never suppresses another.
//
// Christmas season videos (Merlin, Nov 27, 2026):
//   Nov 27 - Dec 24, 2026 : 2026-early.mp4 (60 s, vertical)
//   Dec 25, 2026 - Jan 6, 2027 : 2026-day.mp4 (1:04, landscape)
// The season ends with Twelfth Night (Jan 6); the tree is gone Jan 8.
// Pure functions — safe for tests. Pass a Date (defaults to now).

export const CHRISTMAS_EARLY_VIDEO = '/videos/holidays/christmas/2026-early.mp4';
export const CHRISTMAS_DAY_VIDEO = '/videos/holidays/christmas/2026-day.mp4';

// Local calendar day as a single comparable number: 20261127.
// Built from the viewer's LOCAL date parts (getFullYear / getMonth /
// getDate read the device clock), so the day rolls over at LOCAL
// midnight — never UTC midnight, never 24 h after the last play.
function dayNum(date) {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

/** True only when the viewer's local date is Halloween, Oct 31, 2026. */
export function halloweenOverlayActive(date = new Date()) {
  return dayNum(date) === 20261031;
}

/** True only when the viewer's local date is Thanksgiving Day, Nov 26, 2026. */
export function thanksgivingOverlayActive(date = new Date()) {
  return dayNum(date) === 20261126;
}

/** True only when the viewer's local date is Remembrance Day, Nov 11, 2026. */
export function remembranceOverlayActive(date = new Date()) {
  return dayNum(date) === 20261111;
}

/**
 * The Christmas-season video for the viewer's local date, or null when no
 * seasonal video should play. Nov 27-Dec 24 -> the early video; Dec 25
 * through Jan 6 -> the Christmas Day video.
 */
export function seasonalOverlayVideo(date = new Date()) {
  const d = dayNum(date);
  if (d >= 20261127 && d <= 20261224) return CHRISTMAS_EARLY_VIDEO;
  if (d >= 20261225 && d <= 20270106) return CHRISTMAS_DAY_VIDEO;
  return null;
}

// Once-a-day dismissal (Merlin, Dec 3, 2026 — the Earth 2 tab-kill
// round; extended to EVERY holiday overlay Dec 4, 2026): the overlay
// mounts globally, so after a jetsam kill + reload it used to replay
// the 60 s greeting before the user could get back to the world. A
// dismissal (skip, natural end, load error, or a stalled video giving
// up on its own) is now recorded against the viewer's LOCAL date, and
// the overlay stays down for the rest of that day — no trace until
// local midnight. Each holiday has its own key. Pure + storage-injected,
// so tests can run it headlessly; a null storage (server render) simply
// reports "not seen".
export const OVERLAY_SEEN_KEY = 'christmas-overlay-seen:v1';
export const HALLOWEEN_OVERLAY_SEEN_KEY = 'halloween-overlay-seen:v1';
export const THANKSGIVING_OVERLAY_SEEN_KEY = 'thanksgiving-overlay-seen:v1';
export const REMEMBRANCE_OVERLAY_SEEN_KEY = 'remembrance-overlay-seen:v1';

/** True when the overlay was already dismissed on the viewer's local date. */
export function overlaySeenToday(storage, date = new Date(), key = OVERLAY_SEEN_KEY) {
  try {
    if (!storage || typeof storage.getItem !== 'function') return false;
    return storage.getItem(key) === String(dayNum(date));
  } catch {
    return false;
  }
}

/** Record a dismissal for the viewer's local date. */
export function markOverlaySeen(storage, date = new Date(), key = OVERLAY_SEEN_KEY) {
  try {
    if (!storage || typeof storage.setItem !== 'function') return;
    storage.setItem(key, String(dayNum(date)));
  } catch {
    // storage unavailable (private mode) — the overlay simply
    // plays again next mount; never throw from here.
  }
}
