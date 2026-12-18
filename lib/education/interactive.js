// lib/education/interactive.js — guided finder, shortlist, compare,
// application checklist and deadline-reminder logic for Omega
// Education. Pure — imports only the level/field tables — so node
// tests exercise it directly. Same suite as Business Services
// (lib/business-services/interactive.js), adapted to institutions.
//
// Honesty rules: matching reasons and checklist items are derived
// ONLY from fields the directory/search actually returns (name,
// level, fields, programs, description, location, online, url,
// source, distanceKm). The directory states NO application deadlines,
// fees or admission rules, so none are invented: deadline reminders
// are dates the user sets themselves (from the institution's own
// site), saved in this browser, exportable as a calendar (.ics) file.
// Eligibility is decided by the institution, never by this checklist.

import { LEVELS } from './levels.js';
import { FIELDS } from './fields.js';

// --- guided finder -----------------------------------------------------------

export const FINDER_QUESTIONS = Object.freeze([
  {
    id: 'who',
    prompt: 'Who is this learning for?',
    options: [
      { value: 'child', label: 'A child' },
      { value: 'self', label: 'Myself' },
      { value: 'either', label: 'Either — show me both' },
    ],
  },
  {
    id: 'level',
    prompt: 'What level are you looking for?',
    options: [
      ...LEVELS.map((l) => ({ value: l.id, label: l.label })),
      { value: 'all', label: 'Not sure — any level' },
    ],
  },
  {
    id: 'field',
    prompt: 'What subject or trade?',
    options: [
      ...FIELDS.filter((f) => f.id !== 'general').map((f) => ({ value: f.id, label: f.label })),
      { value: 'all', label: 'Any subject' },
    ],
  },
  {
    id: 'distance',
    prompt: 'How far are you willing to go?',
    options: [
      { value: '25', label: 'Close to home (25 km)' },
      { value: '100', label: 'Within 100 km' },
      { value: 'province', label: 'Anywhere in the province / state' },
      { value: 'anywhere', label: 'Anywhere — online counts too' },
    ],
  },
]);

const CHILD_LEVELS = new Set(['daycare', 'preschool', 'k12']);
const SELF_LEVELS = new Set(['trades', 'college', 'university', 'k12']);

function levelLabel(id) {
  const found = LEVELS.find((l) => l.id === id);
  return found ? found.label : id;
}
function fieldLabel(id) {
  const found = FIELDS.find((f) => f.id === id);
  return found ? found.label : id;
}

/**
 * Score search results against finder answers. Entries that cannot
 * fit the who/level answers are dropped; the rest sort best-first,
 * each with plain-English reasons taken from its own data. K-12
 * schools teach the full curriculum, so they match any field — the
 * reason says so instead of pretending a specialism.
 */
export function matchEntries(answers = {}, entries = []) {
  const { who = 'either', level = 'all', field = 'all', distance = 'anywhere' } = answers;
  const out = [];
  for (const e of Array.isArray(entries) ? entries : []) {
    if (who === 'child' && !CHILD_LEVELS.has(e.level)) continue;
    if (who === 'self' && !SELF_LEVELS.has(e.level)) continue;
    if (level !== 'all' && e.level !== level) continue;
    let score = 0;
    const reasons = [];
    if (level !== 'all') {
      score += 40;
      reasons.push(`Matches the level you asked for: ${levelLabel(e.level)}.`);
    } else {
      score += 10;
    }
    if (field !== 'all') {
      if (e.level === 'k12') {
        score += 15;
        reasons.push('K-12 school — teaches the full curriculum, so it covers this subject too.');
      } else if (Array.isArray(e.fields) && e.fields.includes(field)) {
        score += 35;
        reasons.push(`Lists ${fieldLabel(field)} among its fields.`);
      }
    }
    if (e.online) {
      score += 10;
      reasons.push('Can be taken online too.');
    }
    if (e.distanceKm != null && Number.isFinite(e.distanceKm)) {
      const cap = distance === '25' ? 25 : distance === '100' ? 100 : null;
      if (cap != null && e.distanceKm <= cap && !e.online) {
        score += 20;
        reasons.push(`${Math.round(e.distanceKm)} km away — inside the distance you picked.`);
      }
      score += Math.max(0, 15 - Math.floor(e.distanceKm / 20));
    }
    if (Array.isArray(e.programs) && e.programs.length) {
      score += 5;
      reasons.push(`Programs listed: ${e.programs.slice(0, 3).join(', ')}.`);
    }
    out.push({ entry: e, score, reasons });
  }
  out.sort((a, b) => b.score - a.score
    || ((a.entry.distanceKm ?? 1e9) - (b.entry.distanceKm ?? 1e9))
    || String(a.entry.name).localeCompare(String(b.entry.name)));
  return out;
}

// --- shortlist + compare selection -------------------------------------------
// Shortlist/compare store whole entry snapshots (not just ids) so the
// panels work without re-running a search. Browser-only — no account
// table exists for this directory, so nothing claims to sync.

export function isEntrySnapshot(e) {
  return Boolean(e && typeof e === 'object' && e.id && e.name && e.url);
}

export function pruneEntries(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).filter((e) => {
    if (!isEntrySnapshot(e) || seen.has(e.id)) return false;
    seen.add(e.id);
    return true;
  });
}

export function toggleEntry(list, entry) {
  const arr = pruneEntries(list);
  if (!isEntrySnapshot(entry)) return arr;
  return arr.some((e) => e.id === entry.id)
    ? arr.filter((e) => e.id !== entry.id)
    : [...arr, entry];
}

export const COMPARE_MAX = 3;

/** Toggle a compare pick, capped at COMPARE_MAX. Returns {list, full}. */
export function toggleCompareEntry(list, entry) {
  const arr = pruneEntries(list);
  if (!isEntrySnapshot(entry)) return { list: arr, full: false };
  if (arr.some((e) => e.id === entry.id)) {
    return { list: arr.filter((e) => e.id !== entry.id), full: false };
  }
  if (arr.length >= COMPARE_MAX) return { list: arr, full: true };
  return { list: [...arr, entry], full: false };
}

const NOT_STATED = 'Not stated in this directory — check the official site.';

function locationText(e) {
  if (!e.location) return NOT_STATED;
  const parts = [e.location.city, e.location.region, e.location.country].filter(Boolean);
  return parts.length ? parts.join(', ') : NOT_STATED;
}

/** Side-by-side rows for the picked entries; unknown stays unknown. */
export function compareEntries(list) {
  const picked = pruneEntries(list).slice(0, COMPARE_MAX);
  const fields = [
    ['Level', (e) => levelLabel(e.level)],
    ['Where', locationText],
    ['Distance', (e) => (e.online
      ? 'Online too'
      : e.distanceKm != null && Number.isFinite(e.distanceKm)
        ? `${Math.round(e.distanceKm)} km from the search centre`
        : NOT_STATED)],
    ['Fields', (e) => (Array.isArray(e.fields) && e.fields.length
      ? e.fields.map(fieldLabel).join(', ')
      : NOT_STATED)],
    ['Programs listed', (e) => (Array.isArray(e.programs) && e.programs.length
      ? e.programs.join(' · ')
      : NOT_STATED)],
    ['About', (e) => e.description || NOT_STATED],
    ['Application deadline', () => NOT_STATED],
    ['Fees', () => NOT_STATED],
    ['Directory source', (e) => e.source || NOT_STATED],
  ];
  return {
    entries: picked,
    rows: fields.map(([label, get]) => ({ label, values: picked.map(get) })),
  };
}

// --- application / eligibility checklist ---------------------------------------

/**
 * Checkable steps built only from the entry's own directory data.
 * This is a reading checklist, not an admission ruling — the
 * institution decides eligibility, fees and deadlines.
 */
export function applicationChecklist(entry) {
  if (!isEntrySnapshot(entry)) return [];
  const items = [
    { id: 'level', label: `Check the level fits: ${levelLabel(entry.level)}.` },
  ];
  if (Array.isArray(entry.programs) && entry.programs.length) {
    items.push({ id: 'programs', label: `Check the program you want is listed: ${entry.programs.slice(0, 4).join(', ')}.` });
  }
  if (Array.isArray(entry.fields) && entry.fields.length) {
    items.push({ id: 'fields', label: `Fields listed here: ${entry.fields.map(fieldLabel).join(', ')} — confirm yours on the official site.` });
  }
  items.push(
    { id: 'admission', label: 'Read the admission / eligibility rules on the official site — this directory does not state them, and the institution decides.' },
    { id: 'fees', label: 'Check fees and funding on the official site — no amount is stated here.' },
    { id: 'deadline', label: 'Find the application deadline on the official site, then set your own reminder below — no date is stated here.' },
    { id: 'source', label: 'Apply only through the official site — Olympus never takes the application.' },
  );
  return items;
}

/** state: { [entryId]: { [itemId]: true } } — returns a new state. */
export function toggleChecklistItem(state, entryId, itemId) {
  const next = { ...(state || {}) };
  const forEntry = { ...(next[entryId] || {}) };
  if (forEntry[itemId]) delete forEntry[itemId];
  else forEntry[itemId] = true;
  next[entryId] = forEntry;
  return next;
}

export function checklistProgress(state, entry) {
  const items = applicationChecklist(entry);
  const done = items.filter((i) => state && entry && state[entry.id] && state[entry.id][i.id]).length;
  return { done, total: items.length };
}

// --- deadline reminders (user-set dates only) ----------------------------------
// The directory states no deadlines. A reminder is a date the user
// found on the institution's official site and typed in themselves:
// { id, entryId, name, url, date: 'yyyy-mm-dd', label }.

export function isValidISODate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
  const ms = Date.parse(`${s}T00:00:00Z`);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === s;
}

export function makeReminder(entry, date, label) {
  if (!isEntrySnapshot(entry) || !isValidISODate(date)) return null;
  return {
    id: `${entry.id}-${date}`,
    entryId: entry.id,
    name: entry.name,
    url: entry.url,
    date,
    label: String(label || '').trim() || 'Application deadline (date you set from the official site)',
  };
}

export function pruneReminders(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).filter((r) => {
    if (!r || !r.id || !r.name || !isValidISODate(r.date) || seen.has(r.id)) return false;
    seen.add(r.id);
    return true;
  });
}

export function addReminder(list, reminder) {
  const arr = pruneReminders(list);
  if (!reminder) return arr;
  return [...arr.filter((r) => r.id !== reminder.id), reminder];
}

export function removeReminder(list, id) {
  return pruneReminders(list).filter((r) => r.id !== id);
}

/** 'passed' | 'today' | 'upcoming', against an ISO yyyy-mm-dd day. */
export function reminderStatus(reminder, todayISO) {
  if (reminder.date < todayISO) return 'passed';
  if (reminder.date === todayISO) return 'today';
  return 'upcoming';
}

export function sortedReminders(list, todayISO) {
  return pruneReminders(list)
    .sort((a, b) => a.date.localeCompare(b.date) || String(a.name).localeCompare(String(b.name)))
    .map((r) => ({ ...r, status: reminderStatus(r, todayISO) }));
}

/** Whole days from todayISO to the reminder's date (negative = passed). */
export function daysUntil(reminder, todayISO) {
  const ms = Date.parse(`${reminder.date}T00:00:00Z`) - Date.parse(`${todayISO}T00:00:00Z`);
  return Math.round(ms / 86400000);
}

/**
 * All-day calendar file (.ics) for one user-set reminder date. No
 * time is invented — the user set a day, so the event is that day.
 */
export function buildReminderICS(reminder, stampISO) {
  const compact = reminder.date.replace(/-/g, '');
  const next = new Date(Date.parse(`${reminder.date}T00:00:00Z`) + 86400000)
    .toISOString().slice(0, 10).replace(/-/g, '');
  const stamp = (stampISO || new Date().toISOString()).replace(/[-:]/g, '').replace(/\.\d+/, '');
  const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Olympus Education//Reminders//EN',
    'BEGIN:VEVENT',
    `UID:${reminder.id}@olympusverse.com`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact}`,
    `DTEND;VALUE=DATE:${next}`,
    `SUMMARY:${esc(`${reminder.name} — education reminder`)}`,
    `DESCRIPTION:${esc(`${reminder.label}\nOfficial site: ${reminder.url}`)}`,
    `URL:${reminder.url}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
