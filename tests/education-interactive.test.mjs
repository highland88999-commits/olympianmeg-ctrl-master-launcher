// tests/education-interactive.test.mjs — guided finder matching,
// shortlist/compare snapshots, application checklist, honest user-set
// deadline reminders + .ics, and the wraps registry.
// Run: node --test tests/education-interactive.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  COMPARE_MAX, FINDER_QUESTIONS, addReminder, applicationChecklist,
  buildReminderICS, checklistProgress, compareEntries, daysUntil,
  isValidISODate, makeReminder, matchEntries, pruneEntries,
  pruneReminders, removeReminder, sortedReminders,
  toggleChecklistItem, toggleCompareEntry, toggleEntry,
} from '../lib/education/interactive.js';
import { EDUCATION_WRAPS, educationWrap, proceduralPattern, wrapBackground } from '../lib/education/wraps.js';

const UNI = {
  id: 'u1', name: 'Example University', level: 'university',
  fields: ['health', 'science'], programs: ['Nursing', 'Biology'],
  description: 'A university.', location: { city: 'Edmonton', region: 'Alberta', country: 'Canada', lat: 53.5, lon: -113.5 },
  url: 'https://example.edu/', source: 'omega-directory', distanceKm: 60,
};
const K12 = {
  id: 'k1', name: 'Example School', level: 'k12', fields: ['general'],
  programs: ['Elementary', 'Senior High'], description: null,
  location: { city: 'Redwater', region: 'Alberta', country: 'Canada', lat: 53.9, lon: -113.1 },
  url: 'https://school.example/', source: 'alberta-open-data', distanceKm: 2,
};
const DAYCARE = {
  id: 'd1', name: 'Example Daycare', level: 'daycare', fields: ['early-childhood'],
  programs: [], description: null, online: false,
  location: { city: 'Redwater', region: 'Alberta', country: 'Canada', lat: 53.9, lon: -113.1 },
  url: 'https://daycare.example/', source: 'omega-directory', distanceKm: 1,
};
const ONLINE = {
  id: 'c1', name: 'Example Online College', level: 'college', fields: ['computing'],
  programs: ['Software'], description: null, online: true,
  location: { city: 'Toronto', region: 'Ontario', country: 'Canada', lat: 43.7, lon: -79.4 },
  url: 'https://college.example/', source: 'omega-directory', distanceKm: 0,
};

describe('guided finder', () => {
  it('has 4 step questions with options', () => {
    assert.equal(FINDER_QUESTIONS.length, 4);
    for (const q of FINDER_QUESTIONS) assert.ok(q.options.length >= 3, q.id);
  });
  it('child + k12 matches only the school, with reasons', () => {
    const m = matchEntries({ who: 'child', level: 'k12', field: 'health', distance: '25' }, [UNI, K12, DAYCARE]);
    assert.equal(m.length, 1);
    assert.equal(m[0].entry.id, 'k1');
    assert.ok(m[0].reasons.some((r) => r.includes('full curriculum')));
    assert.ok(m[0].reasons.some((r) => r.includes('inside the distance')));
  });
  it('self never matches daycare; field match outranks', () => {
    const m = matchEntries({ who: 'self', level: 'all', field: 'health', distance: 'anywhere' }, [UNI, K12, DAYCARE, ONLINE]);
    assert.ok(m.every(({ entry }) => entry.level !== 'daycare'));
    assert.equal(m[0].entry.id, 'u1');
    assert.ok(m[0].reasons.some((r) => r.includes('Health')));
  });
  it('sorted best-first', () => {
    const m = matchEntries({ who: 'either', level: 'all', field: 'all', distance: 'anywhere' }, [UNI, K12, DAYCARE, ONLINE]);
    for (let i = 1; i < m.length; i++) assert.ok(m[i - 1].score >= m[i].score);
  });
});

describe('shortlist + compare snapshots', () => {
  it('toggleEntry adds/removes whole snapshots, prunes junk', () => {
    let list = toggleEntry([], UNI);
    assert.equal(list.length, 1);
    list = toggleEntry(list, UNI);
    assert.equal(list.length, 0);
    assert.deepEqual(pruneEntries([UNI, UNI, null, { id: 'x' }, 'nope']), [UNI]);
  });
  it('compare caps at 3 and reports full', () => {
    let r = toggleCompareEntry([], UNI);
    r = toggleCompareEntry(r.list, K12);
    r = toggleCompareEntry(r.list, DAYCARE);
    assert.equal(r.list.length, COMPARE_MAX);
    const full = toggleCompareEntry(r.list, ONLINE);
    assert.equal(full.full, true);
    assert.equal(full.list.length, COMPARE_MAX);
    const removed = toggleCompareEntry(full.list, K12);
    assert.equal(removed.list.length, 2);
  });
  it('compare rows never invent deadlines or fees', () => {
    const { entries, rows } = compareEntries([UNI, K12]);
    assert.equal(entries.length, 2);
    const deadline = rows.find((r) => r.label === 'Application deadline');
    assert.ok(deadline.values.every((v) => v.startsWith('Not stated')));
    const fees = rows.find((r) => r.label === 'Fees');
    assert.ok(fees.values.every((v) => v.startsWith('Not stated')));
    const level = rows.find((r) => r.label === 'Level');
    assert.deepEqual(level.values, ['Universities', 'K-12 schools']);
  });
});

describe('application checklist', () => {
  it('built only from entry data, institution decides', () => {
    const items = applicationChecklist(UNI);
    assert.ok(items.some((i) => i.label.includes('Nursing')));
    assert.ok(items.some((i) => i.label.includes('institution decides')));
    assert.ok(items.some((i) => i.label.includes('no date is stated here')));
    assert.deepEqual(applicationChecklist(null), []);
  });
  it('toggle + progress', () => {
    let state = toggleChecklistItem({}, 'u1', 'level');
    assert.equal(checklistProgress(state, UNI).done, 1);
    state = toggleChecklistItem(state, 'u1', 'level');
    assert.equal(checklistProgress(state, UNI).done, 0);
  });
});

describe('deadline reminders (user-set only)', () => {
  it('validates real ISO dates', () => {
    assert.equal(isValidISODate('2027-01-15'), true);
    assert.equal(isValidISODate('2027-02-30'), false);
    assert.equal(isValidISODate('15/01/2027'), false);
    assert.equal(makeReminder(UNI, 'not-a-date'), null);
  });
  it('add/sort/remove with status and days', () => {
    const r1 = makeReminder(UNI, '2027-01-15', 'Fall deadline');
    const r2 = makeReminder(K12, '2026-12-01');
    let list = addReminder([], r1);
    list = addReminder(list, r2);
    list = addReminder(list, r1); // same id replaces, never duplicates
    assert.equal(list.length, 2);
    const sorted = sortedReminders(list, '2026-12-17');
    assert.equal(sorted[0].date, '2026-12-01');
    assert.equal(sorted[0].status, 'passed');
    assert.equal(sorted[1].status, 'upcoming');
    assert.equal(daysUntil(r1, '2026-12-17'), 29);
    assert.equal(removeReminder(list, r1.id).length, 1);
    assert.deepEqual(pruneReminders([r1, r1, { id: 'x' }]), [r1]);
  });
  it('ics is an all-day event with the official url', () => {
    const ics = buildReminderICS(makeReminder(UNI, '2027-01-15', 'Fall; deadline'), '2026-12-17T00:00:00Z');
    assert.ok(ics.includes('DTSTART;VALUE=DATE:20270115'));
    assert.ok(ics.includes('DTEND;VALUE=DATE:20270116'));
    assert.ok(ics.includes('URL:https://example.edu/'));
    assert.ok(ics.includes('Fall\\; deadline'));
  });
});

describe('wraps registry', () => {
  it('12 wraps, unique ids, planned paths under education textures', () => {
    assert.equal(EDUCATION_WRAPS.length, 12);
    assert.equal(new Set(EDUCATION_WRAPS.map((w) => w.id)).size, 12);
    for (const w of EDUCATION_WRAPS) {
      assert.ok(w.planned_path.startsWith('public/textures/education/'), w.id);
      assert.ok(w.prompt.includes('no text'), w.id);
      assert.ok(!/magenta/i.test(w.prompt), w.id);
    }
  });
  it('wrapBackground layers veil, art, procedural fallback', () => {
    const bg = wrapBackground('finder-hero');
    assert.ok(bg.backgroundImage.includes('/textures/education/finder-hero.jpg'));
    assert.ok(proceduralPattern(educationWrap('finder-hero')).includes('repeating-linear-gradient'));
    assert.deepEqual(wrapBackground('nope'), {});
  });
});

describe('page wiring', () => {
  const PAGE = readFileSync(new URL('../app/education/page.jsx', import.meta.url), 'utf8');
  it('finder, shortlist, compare, reminders, checklist wired', () => {
    for (const s of ['guided-finder', 'shortlist-count', 'compare-panel', 'reminders-panel',
      'matchEntries', 'applicationChecklist', 'buildReminderICS', 'wrapBackground']) {
      assert.ok(PAGE.includes(s), s);
    }
  });
  it('circle orbs for actions, no rectangle action buttons', () => {
    assert.ok(PAGE.includes("borderRadius: '50%'"));
    assert.ok(!PAGE.includes('buttonPrimary'), 'no rectangle primary buttons left');
    assert.ok(!PAGE.includes('buttonGhost'), 'no rectangle ghost buttons left');
  });
  it('honest: no invented deadlines, account sync stated', () => {
    assert.ok(PAGE.includes('states no application deadlines'));
    assert.ok(PAGE.includes('Saved on this device and synced to your account when signed in.'));
  });
});
