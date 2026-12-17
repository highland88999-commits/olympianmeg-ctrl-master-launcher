// lib/calendar/prefs.js — calendar account preferences + provider sync
// honesty. Pure + node-safe: the page, /api/ui-state (sanitizer), and
// /api/calendar/fetch-ics (URL guard) all share this.
//
// Sync model (no fake OAuth): Google / Apple / Outlook each publish a
// private subscribe-by-URL (.ics) link. The user pastes that link; it
// is stored per account in account_state.preferences.calendar (the
// existing ui-state pattern — no new SQL), and Refresh re-fetches it
// through our server route (browsers block cross-origin .ics reads).
// It is one-way, read-only sync, and the UI says exactly that.

import { COUNTRIES, CA_REGIONS } from './holidays.js';
import { CALENDAR_BACKGROUNDS } from './backgrounds.js';

export const PROVIDERS = [
  {
    id: 'google',
    label: 'Google Calendar',
    steps: [
      'Open Google Calendar on a computer (calendar.google.com).',
      'Settings (gear) → Settings → pick your calendar under "Settings for my calendars".',
      'Scroll to "Integrate calendar" and copy the "Secret address in iCal format".',
      'Paste that link here. Anyone with the link can read that calendar, so keep it private.',
    ],
  },
  {
    id: 'apple',
    label: 'Apple iCloud Calendar',
    steps: [
      'Open iCloud.com/calendar (or the Calendar app on a Mac) and sign in.',
      'Click the share icon beside the calendar name.',
      'Turn on "Public Calendar" and copy the link it shows (it starts with webcal://).',
      'Paste that link here. Note: Apple makes that calendar readable by anyone with the link.',
    ],
  },
  {
    id: 'outlook',
    label: 'Outlook / Microsoft 365',
    steps: [
      'Open Outlook on the web (outlook.office.com) → Settings (gear) → View all Outlook settings.',
      'Calendar → Shared calendars → "Publish a calendar": pick the calendar and "Can view all details".',
      'Click Publish and copy the ICS link (not the HTML link).',
      'Paste that link here. Anyone with the link can read that calendar, so keep it private.',
    ],
  },
  {
    id: 'other',
    label: 'Other (.ics link)',
    steps: [
      'Find your calendar app\'s "subscribe", "publish", or "iCal feed" link.',
      'It should end in .ics or start with webcal://.',
      'Paste that link here.',
    ],
  },
];

export function providerById(id) {
  return PROVIDERS.find((p) => p.id === id) || PROVIDERS[PROVIDERS.length - 1];
}

/** Normalize a pasted sync/import URL. Returns https URL string or null. */
export function normalizeIcsUrl(raw) {
  let s = String(raw || '').trim();
  if (!s || s.length > 2000) return null;
  if (/^webcal:\/\//i.test(s)) s = 'https://' + s.slice('webcal://'.length);
  let u;
  try { u = new URL(s); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  if (u.username || u.password) return null;
  return u.toString();
}

/**
 * SSRF guard for the server fetch route: refuse loopback / private /
 * link-local hosts by name and by literal IP. (DNS rebinding beyond
 * this is out of scope for a user-pasted calendar link; redirects are
 * re-checked in the route.)
 */
export function isBlockedHost(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/\.$/, '');
  if (!h || h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (h === '::1' || h.startsWith('[')) return true;
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
    if (a >= 224) return true;
  }
  return false;
}

export function guessProvider(url) {
  const s = String(url || '').toLowerCase();
  if (s.includes('google.com')) return 'google';
  if (s.includes('icloud.com') || s.includes('apple.com')) return 'apple';
  if (s.includes('outlook') || s.includes('office365') || s.includes('live.com')) return 'outlook';
  return 'other';
}

const LAYER_KEYS = ['federal', 'provincial', 'observance', 'personal', 'imported'];

/**
 * Sanitize the `calendar` ui-state preference. Unknown/junk fields are
 * dropped, never stored. Returns a complete record or null for a
 * non-object (route rejects null with 400, like other keys).
 */
export function sanitizeCalendarPrefs(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const country = COUNTRIES.some((c) => c.code === raw.country) ? raw.country : 'CA';
  const region = CA_REGIONS.some((r) => r.code === raw.region) ? raw.region : 'AB';
  const layers = {};
  for (const k of LAYER_KEYS) layers[k] = !raw.layers || raw.layers[k] !== false;
  const bgIds = new Set(CALENDAR_BACKGROUNDS.map((b) => b.id));
  const bg = raw.bg === 'default' || raw.bg === 'upload' || bgIds.has(raw.bg) ? raw.bg : 'default';
  const sources = [];
  if (Array.isArray(raw.sources)) {
    for (const s of raw.sources.slice(0, 12)) {
      if (!s || typeof s !== 'object') continue;
      const url = normalizeIcsUrl(s.url);
      if (!url) continue;
      sources.push({
        id: String(s.id || '').slice(0, 80) || `src-${sources.length + 1}`,
        label: String(s.label || 'Synced calendar').trim().slice(0, 80) || 'Synced calendar',
        provider: PROVIDERS.some((p) => p.id === s.provider) ? s.provider : guessProvider(url),
        url,
        lastSyncAt: Number(s.lastSyncAt) || null,
      });
    }
  }
  return { country, region, layers, bg, sources };
}

export function defaultCalendarPrefs() {
  return sanitizeCalendarPrefs({});
}
