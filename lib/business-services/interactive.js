// lib/business-services/interactive.js — guided finder, shortlist,
// compare, eligibility checklist and deadline logic for Business
// Services. Pure — imports only the static directory data — so node
// tests exercise it directly.
//
// Honesty rules: matching reasons, checklist items and deadlines are
// derived ONLY from fields already in resources.js (what/who/how/
// amount/note/source/url). No invented eligibility, amounts or dates:
// where the directory states none, we say so plainly. DEADLINE_FACTS
// below transcribes dates already written in resource `note` fields
// (checked November 21, 2026, per resources.js) — nothing new.

import { RESOURCES, categoryById, jurisdictionById } from './resources.js';

// --- guided finder -----------------------------------------------------------

// A province/state answer also matches its federal programs: an Alberta
// business can use Canada-federal help, a California one US-federal.
export const FEDERAL_FALLBACK = Object.freeze({
  alberta: 'canada-federal',
  california: 'us-federal',
  'new-york': 'us-federal',
});

export const FINDER_QUESTIONS = Object.freeze([
  {
    id: 'audience',
    prompt: 'Where are you starting from?',
    options: [
      { value: 'startup', label: 'Starting a new business' },
      { value: 'existing', label: 'Already running one' },
      { value: 'all', label: 'Either — show me both' },
    ],
  },
  {
    id: 'jurisdiction',
    prompt: 'Where is the business?',
    options: [
      { value: 'alberta', label: 'Alberta (includes Canada-wide)' },
      { value: 'canada-federal', label: 'Elsewhere in Canada' },
      { value: 'california', label: 'California (includes US-wide)' },
      { value: 'new-york', label: 'New York (includes US-wide)' },
      { value: 'us-federal', label: 'Elsewhere in the United States' },
      { value: 'all', label: 'Anywhere we cover' },
    ],
  },
  {
    id: 'category',
    prompt: 'What kind of help do you need most?',
    options: [
      { value: 'grants', label: 'Grants' },
      { value: 'loans', label: 'Loans and financing' },
      { value: 'mentorship', label: 'Mentorship and advice' },
      { value: 'registration', label: 'Registration and licensing' },
      { value: 'taxes', label: 'Taxes' },
      { value: 'hiring', label: 'Hiring help' },
      { value: 'exporting', label: 'Exporting and growth' },
      { value: 'all', label: 'Not sure — show me everything' },
    ],
  },
  {
    id: 'priority',
    prompt: 'What matters most right now?',
    options: [
      { value: 'free', label: 'Free help first' },
      { value: 'amount', label: 'Programs that state an amount' },
      { value: 'deadline', label: 'Anything with a known date' },
      { value: 'none', label: 'No preference' },
    ],
  },
]);

const DEADLINE_RESOURCE_IDS = new Set([
  'canexport-sme', 'canada-summer-jobs', 'sbir-sttr', 'ca-gobiz-incentives',
]);

/**
 * Score every resource against finder answers. Returns only resources
 * that fit audience + jurisdiction (federal fallback counts), sorted
 * best-first, each with plain-English reasons taken from its own data.
 */
export function matchResources(answers = {}, resources = RESOURCES) {
  const { audience = 'all', jurisdiction = 'all', category = 'all', priority = 'none' } = answers;
  const places = jurisdiction === 'all'
    ? null
    : new Set([jurisdiction, FEDERAL_FALLBACK[jurisdiction]].filter(Boolean));
  const out = [];
  for (const r of resources) {
    if (audience !== 'all' && !r.audiences.includes(audience)) continue;
    if (places && !places.has(r.jurisdiction)) continue;
    let score = 0;
    const reasons = [];
    if (category !== 'all' && r.category === category) {
      score += 40;
      reasons.push(`Matches the help you asked for: ${(categoryById(r.category) || {}).label || r.category}.`);
    } else if (category === 'all') {
      score += 10;
    }
    if (jurisdiction !== 'all' && r.jurisdiction === jurisdiction) {
      score += 25;
      reasons.push(`Based in ${(jurisdictionById(r.jurisdiction) || {}).label || r.jurisdiction}.`);
    } else if (jurisdiction !== 'all') {
      score += 15;
      reasons.push(`Federal program — open to you in ${(jurisdictionById(jurisdiction) || {}).label || jurisdiction}.`);
    }
    if (audience !== 'all') {
      score += 15;
      reasons.push(audience === 'startup' ? 'Open to startups.' : 'Open to existing businesses.');
    }
    if (priority === 'free' && /\bfree\b/i.test(`${r.what} ${r.how}`)) {
      score += 20;
      reasons.push('The directory describes it as free.');
    }
    if (priority === 'amount' && r.amount) {
      score += 20;
      reasons.push(`States an amount: ${r.amount}.`);
    }
    if (priority === 'deadline' && DEADLINE_RESOURCE_IDS.has(r.id)) {
      score += 20;
      reasons.push('Has a date stated in this directory — see Deadlines below.');
    }
    out.push({ resource: r, score, reasons });
  }
  out.sort((a, b) => b.score - a.score || a.resource.name.localeCompare(b.resource.name));
  return out;
}

// --- shortlist + compare selection -------------------------------------------

export function toggleId(list, id) {
  const arr = Array.isArray(list) ? list : [];
  return arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];
}

export function pruneIds(list, resources = RESOURCES) {
  const known = new Set(resources.map((r) => r.id));
  return (Array.isArray(list) ? list : []).filter((id) => known.has(id));
}

export const COMPARE_MAX = 3;

/** Toggle a compare pick, capped at COMPARE_MAX. Returns {list, full}. */
export function toggleCompare(list, id) {
  const arr = Array.isArray(list) ? list : [];
  if (arr.includes(id)) return { list: arr.filter((x) => x !== id), full: false };
  if (arr.length >= COMPARE_MAX) return { list: arr, full: true };
  return { list: [...arr, id], full: false };
}

const NOT_STATED_AMOUNT = 'Not stated in this directory — check the official source.';
const NOT_STATED_NOTE = 'No deadline or note stated in this directory — check the official source.';

/** Side-by-side rows for the picked resources; unknown stays unknown. */
export function compareResources(ids, resources = RESOURCES) {
  const picked = pruneIds(ids, resources)
    .map((id) => resources.find((r) => r.id === id))
    .filter(Boolean);
  const audienceText = (r) => (r.audiences.length === 2
    ? 'Startups and existing businesses'
    : r.audiences[0] === 'startup' ? 'Startups' : 'Existing businesses');
  const fields = [
    ['Kind of help', (r) => (categoryById(r.category) || {}).label || r.category],
    ['Where', (r) => (jurisdictionById(r.jurisdiction) || {}).label || r.jurisdiction],
    ['Who it is for', (r) => `${audienceText(r)} — ${r.who}`],
    ['What it is', (r) => r.what],
    ['How to use it', (r) => r.how],
    ['Amount', (r) => r.amount || NOT_STATED_AMOUNT],
    ['Deadline / note', (r) => r.note || NOT_STATED_NOTE],
    ['Official source', (r) => r.source],
  ];
  return {
    resources: picked,
    rows: fields.map(([label, get]) => ({ label, values: picked.map(get) })),
  };
}

// --- eligibility checklist -----------------------------------------------------

/**
 * Checkable steps built only from the resource's own directory text.
 * This is a reading checklist, not an eligibility ruling — the
 * official source decides.
 */
export function eligibilityChecklist(resource) {
  if (!resource) return [];
  const items = [
    { id: 'who', label: `Check you fit who it is for: ${resource.who}` },
    { id: 'how', label: `Follow how to use it: ${resource.how}` },
  ];
  if (resource.amount) items.push({ id: 'amount', label: `Amount stated here: ${resource.amount} — confirm it on the official source.` });
  if (resource.note) items.push({ id: 'note', label: `Note to check: ${resource.note}` });
  items.push({ id: 'source', label: `Read the official source (${resource.source}) before applying — it is the authority.` });
  return items;
}

/** state: { [resourceId]: { [itemId]: true } } — returns a new state. */
export function toggleChecklistItem(state, resourceId, itemId) {
  const next = { ...(state || {}) };
  const forResource = { ...(next[resourceId] || {}) };
  if (forResource[itemId]) delete forResource[itemId];
  else forResource[itemId] = true;
  next[resourceId] = forResource;
  return next;
}

export function checklistProgress(state, resource) {
  const items = eligibilityChecklist(resource);
  const done = items.filter((i) => state && state[resource.id] && state[resource.id][i.id]).length;
  return { done, total: items.length };
}

// --- deadlines -----------------------------------------------------------------

// Dates transcribed from `note` fields already in resources.js
// (checked November 21, 2026). kind says what the date actually is —
// an authority end date is not dressed up as an application deadline.
export const DEADLINE_FACTS = Object.freeze([
  { resourceId: 'canexport-sme', date: '2026-08-31', kind: 'intake-ended', label: 'The 2026–27 intake ended August 31, 2026 — between intakes, check the page for the next window.' },
  { resourceId: 'canada-summer-jobs', date: '2026-12-03', kind: 'applications-close', label: 'Employer applications for summer 2027 close December 3, 2026.' },
  { resourceId: 'ca-gobiz-incentives', date: '2027-01-25', kind: 'window-closes', label: 'California Competes Tax Credit window runs January 4–25, 2027.' },
  { resourceId: 'ca-gobiz-incentives', date: '2027-03-15', kind: 'window-closes', label: 'California Competes Tax Credit window runs March 1–15, 2027.' },
  { resourceId: 'ca-gobiz-incentives', date: '2027-04-30', kind: 'deadline', label: 'State Trade Expansion Program reimburses export costs up to $10,000 (deadline April 30, 2027).' },
  { resourceId: 'sbir-sttr', date: '2031-09-30', kind: 'authority-through', label: 'Authority extended through September 30, 2031 (not an application deadline).' },
]);

/** 'passed' | 'today' | 'upcoming', against an ISO yyyy-mm-dd day. */
export function deadlineStatus(fact, todayISO) {
  if (fact.date < todayISO) return 'passed';
  if (fact.date === todayISO) return 'today';
  return 'upcoming';
}

export function sortedDeadlines(todayISO) {
  return [...DEADLINE_FACTS]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((fact) => ({ ...fact, status: deadlineStatus(fact, todayISO) }));
}

/** Whole days from todayISO to the fact's date (negative = passed). */
export function daysUntil(fact, todayISO) {
  const ms = Date.parse(`${fact.date}T00:00:00Z`) - Date.parse(`${todayISO}T00:00:00Z`);
  return Math.round(ms / 86400000);
}

/**
 * All-day calendar file (.ics) for one stated date. No time is
 * invented — the directory gives a day, so the event is that day.
 */
export function buildICS(fact, resource, stampISO) {
  const compact = fact.date.replace(/-/g, '');
  const next = new Date(Date.parse(`${fact.date}T00:00:00Z`) + 86400000)
    .toISOString().slice(0, 10).replace(/-/g, '');
  const stamp = (stampISO || new Date().toISOString()).replace(/[-:]/g, '').replace(/\.\d+/, '');
  const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Olympus Business Services//Deadlines//EN',
    'BEGIN:VEVENT',
    `UID:${resource.id}-${compact}@olympusverse.com`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact}`,
    `DTEND;VALUE=DATE:${next}`,
    `SUMMARY:${esc(`${resource.name} — stated date`)}`,
    `DESCRIPTION:${esc(`${fact.label}\nOfficial source: ${resource.source}\n${resource.url}`)}`,
    `URL:${resource.url}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
