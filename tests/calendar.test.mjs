// tests/calendar.test.mjs — calendar upgrade: .ics parse/expand/dedupe,
// Canada holiday computation (2026/2027, federal + BC/AB), planner,
// prefs sanitizer + SSRF guard, background registry.
// Run: node --test tests/calendar.test.mjs (from the repo root)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseIcs, expandOccurrences, mergeImported, removeSource, buildIcs, normalizeTitle,
} from '../lib/calendar/ics.js';
import {
  easterSunday, holidaysForYear, dedupeHolidaysAgainst, CA_REGIONS,
} from '../lib/calendar/holidays.js';
import {
  hourlyTimeline, dueReminders, sanitizeTasksMap, plannerProgress,
} from '../lib/calendar/planner.js';
import {
  sanitizeCalendarPrefs, normalizeIcsUrl, isBlockedHost, guessProvider, PROVIDERS,
} from '../lib/calendar/prefs.js';
import { CALENDAR_BACKGROUNDS } from '../lib/calendar/backgrounds.js';

const SAMPLE = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'X-WR-CALNAME:Work',
  'BEGIN:VEVENT',
  'UID:abc-1@google.com',
  'SUMMARY:Dentist\\, checkup',
  'DTSTART;TZID=America/Edmonton:20261220T093000',
  'DTEND;TZID=America/Edmonton:20261220T103000',
  'LOCATION:Clinic',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:weekly-1',
  'SUMMARY:Team standup',
  'DTSTART:20261221T160000Z',
  'RRULE:FREQ=WEEKLY;BYDAY=MO,WE;COUNT=6',
  'EXDATE:20261223T160000Z',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:allday-1',
  'SUMMARY:Mom birthday',
  'DTSTART;VALUE=DATE:20270105',
  'RRULE:FREQ=YEARLY',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:fold-1',
  'SUMMARY:A very long title that was fold',
  ' ed across lines',
  'DTSTART:20261225',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

describe('ics parse', () => {
  it('parses calname, TZID wall time, escapes, folding, all-day', () => {
    const { calName, events, veventCount } = parseIcs(SAMPLE, { fromKey: '2026-01-01', toKey: '2027-12-31' });
    assert.equal(calName, 'Work');
    assert.equal(veventCount, 4);
    const dentist = events.find((e) => e.uid === 'abc-1@google.com');
    assert.equal(dentist.title, 'Dentist, checkup');
    assert.equal(dentist.dateKey, '2026-12-20');
    assert.equal(dentist.time, '09:30');
    assert.equal(dentist.endTime, '10:30');
    assert.equal(dentist.location, 'Clinic');
    const folded = events.find((e) => e.uid === 'fold-1');
    assert.equal(folded.title, 'A very long title that was folded across lines');
    assert.equal(folded.allDay, true);
    const bday = events.filter((e) => e.uid === 'allday-1');
    assert.deepEqual(bday.map((e) => e.dateKey), ['2027-01-05']);
  });

  it('expands weekly BYDAY with COUNT and EXDATE', () => {
    const { events } = parseIcs(SAMPLE, { fromKey: '2026-01-01', toKey: '2027-12-31' });
    const standups = events.filter((e) => e.uid === 'weekly-1');
    // Mon Dec 21 2026 start; MO/WE x6 produced, Dec 23 excluded.
    assert.equal(standups.length, 5);
    assert.ok(!standups.some((e) => e.dateKey === '2026-12-23'));
    assert.equal(standups[0].dateKey, '2026-12-21');
  });

  it('expands daily/monthly/yearly with INTERVAL and UNTIL, capped', () => {
    assert.deepEqual(
      expandOccurrences('2026-12-01', 'FREQ=DAILY;INTERVAL=3;UNTIL=20261210', [], '2026-01-01', '2027-01-01'),
      ['2026-12-01', '2026-12-04', '2026-12-07', '2026-12-10']);
    assert.deepEqual(
      expandOccurrences('2026-01-31', 'FREQ=MONTHLY;COUNT=4', [], '2026-01-01', '2027-01-01'),
      ['2026-01-31', '2026-03-31', '2026-05-31', '2026-07-31']);
    const endless = expandOccurrences('2026-01-01', 'FREQ=DAILY', [], '2026-01-01', '2030-01-01');
    assert.ok(endless.length <= 600);
  });

  it('buildIcs round-trips through parseIcs with VALARM', () => {
    const ics = buildIcs([{ id: 'x1', title: 'Gym, legs', dateKey: '2026-12-20', time: '07:00', reminderMins: 15 }]);
    assert.match(ics, /TRIGGER:-PT15M/);
    const { events } = parseIcs(ics, { fromKey: '2026-01-01', toKey: '2027-01-01' });
    assert.equal(events[0].title, 'Gym, legs');
    assert.equal(events[0].time, '07:00');
  });
});

describe('import dedupe + source delete', () => {
  const occ = [
    { uid: 'u1', title: 'Dentist', dateKey: '2026-12-20', time: '09:30' },
    { uid: 'u2', title: 'Lunch', dateKey: '2026-12-20', time: '12:00' },
  ];
  it('his own entry wins; re-import adds nothing', () => {
    const mine = { '2026-12-20': [{ id: 'mine', title: 'dentist', time: '09:30' }] };
    const first = mergeImported(mine, occ, { id: 's1', label: 'Google' });
    assert.equal(first.added, 1);
    assert.equal(first.skipped, 1);
    assert.equal(first.events['2026-12-20'][0].id, 'mine');
    const second = mergeImported(first.events, occ, { id: 's1', label: 'Google' });
    assert.equal(second.added, 0);
    assert.equal(second.skipped, 2);
  });
  it('removeSource removes only that source', () => {
    const merged = mergeImported({}, occ, { id: 's1', label: 'Google' }).events;
    merged['2026-12-20'].push({ id: 'mine', title: 'Mine', time: '' });
    const { events, removed } = removeSource(merged, 's1');
    assert.equal(removed, 2);
    assert.deepEqual(events['2026-12-20'].map((e) => e.id), ['mine']);
  });
});

describe('Canada holidays', () => {
  const find = (list, title) => list.find((h) => h.title.startsWith(title));
  it('computus: Easter 2026-04-05, 2027-03-28', () => {
    assert.deepEqual(easterSunday(2026), { y: 2026, m: 3, d: 5 });
    assert.deepEqual(easterSunday(2027), { y: 2027, m: 2, d: 28 });
  });
  it('2026 federal: Good Friday Apr 3, Victoria May 18, Thanksgiving Oct 12', () => {
    const list = holidaysForYear(2026, { country: 'CA', region: 'AB' });
    assert.equal(find(list, 'Good Friday').dateKey, '2026-04-03');
    assert.equal(find(list, 'Victoria Day').dateKey, '2026-05-18');
    assert.equal(find(list, 'Thanksgiving').dateKey, '2026-10-12');
    assert.equal(find(list, 'Labour Day').dateKey, '2026-09-07');
    assert.equal(find(list, 'Canada Day').dateKey, '2026-07-01');
    assert.equal(find(list, 'National Day for Truth').dateKey, '2026-09-30');
    assert.equal(find(list, 'Easter Sunday').dateKey, '2026-04-05');
    assert.equal(find(list, 'Easter Monday').dateKey, '2026-04-06');
  });
  it('2027 federal: Good Friday Mar 26, Victoria May 24, Thanksgiving Oct 11', () => {
    const list = holidaysForYear(2027, { country: 'CA', region: 'BC' });
    assert.equal(find(list, 'Good Friday').dateKey, '2027-03-26');
    assert.equal(find(list, 'Victoria Day').dateKey, '2027-05-24');
    assert.equal(find(list, 'Thanksgiving').dateKey, '2027-10-11');
    assert.equal(find(list, 'Labour Day').dateKey, '2027-09-06');
  });
  it('BC vs AB provincial: Family Day Feb 16 2026 both, BC Day / Heritage Aug 3', () => {
    const bc = holidaysForYear(2026, { country: 'CA', region: 'BC' });
    const ab = holidaysForYear(2026, { country: 'CA', region: 'AB' });
    assert.equal(find(bc, 'Family Day').dateKey, '2026-02-16');
    assert.equal(find(bc, 'British Columbia Day').dateKey, '2026-08-03');
    assert.equal(find(ab, 'Family Day').dateKey, '2026-02-16');
    assert.equal(find(ab, 'Heritage Day').dateKey, '2026-08-03');
    assert.ok(!find(ab, 'British Columbia Day'));
  });
  it('every province/territory yields provincial days; layers toggle', () => {
    for (const r of CA_REGIONS) {
      const list = holidaysForYear(2026, { country: 'CA', region: r.code });
      assert.ok(list.some((h) => h.layer === 'provincial'), r.code);
    }
    const noObs = holidaysForYear(2026, { layers: { observance: false } });
    assert.ok(!noObs.some((h) => h.layer === 'observance'));
    const qc = holidaysForYear(2026, { country: 'CA', region: 'QC' });
    assert.ok(find(qc, "National Patriots' Day"));
    assert.ok(!qc.some((h) => h.title === 'Victoria Day'));
  });
  it('his entry dedupes the holiday, holiday otherwise remains', () => {
    const list = holidaysForYear(2026, { country: 'CA', region: 'AB' })
      .filter((h) => h.dateKey === '2026-12-25');
    assert.equal(dedupeHolidaysAgainst(list, [{ title: 'Christmas Day' }]).length, 0);
    assert.equal(dedupeHolidaysAgainst(list, [{ title: 'Dinner at Dave' }]).length, list.length);
    assert.equal(normalizeTitle('Fête nationale!'), 'fete nationale');
  });
});

describe('planner', () => {
  it('hourly timeline buckets events/tasks, untimed collect separately', () => {
    const { slots, anytime } = hourlyTimeline(
      [{ title: 'A', time: '09:30' }, { title: 'B', time: '' }],
      [{ title: 'T', time: '09:05' }, { title: 'U', time: '' }]);
    assert.equal(slots.length, 24);
    assert.equal(slots[9].events[0].title, 'A');
    assert.equal(slots[9].tasks[0].title, 'T');
    assert.equal(anytime.events[0].title, 'B');
    assert.equal(anytime.tasks[0].title, 'U');
  });
  it('due reminders respect offset, done, and fired set', () => {
    const items = [
      { id: 'a', title: 'A', dateKey: '2026-12-17', time: '10:00', reminderMins: 15 },
      { id: 'b', title: 'B', dateKey: '2026-12-17', time: '10:00', reminderMins: 15, done: true },
      { id: 'c', title: 'C', dateKey: '2026-12-17', time: '12:00', reminderMins: 15 },
    ];
    const now = new Date(2026, 11, 17, 9, 45);
    assert.deepEqual(dueReminders(items, now).map((i) => i.id), ['a']);
    assert.deepEqual(dueReminders(items, now, new Set(['a'])), []);
  });
  it('sanitize + progress', () => {
    const map = sanitizeTasksMap({ '2026-12-17': [{ title: ' X ', time: '9am', done: 1 }, { title: '' }], junk: [] });
    assert.equal(map['2026-12-17'].length, 1);
    assert.equal(map['2026-12-17'][0].time, '');
    assert.equal(map['2026-12-17'][0].done, false);
    assert.deepEqual(plannerProgress([{ done: true }, { done: false }]), { total: 2, done: 1, pct: 50 });
  });
});

describe('prefs + sync URL guard', () => {
  it('defaults Canada/Alberta, drops junk sources, keeps good ones', () => {
    const sane = sanitizeCalendarPrefs({
      country: 'XX', region: 'ZZ', layers: { federal: false },
      sources: [
        { id: 'a', label: 'G', url: 'webcal://calendar.google.com/calendar/ical/x/basic.ics' },
        { id: 'b', label: 'Bad', url: 'http://example.com/x.ics' },
        { id: 'c', label: 'Bad2', url: 'not a url' },
      ],
    });
    assert.equal(sane.country, 'CA');
    assert.equal(sane.region, 'AB');
    assert.equal(sane.layers.federal, false);
    assert.equal(sane.layers.personal, true);
    assert.equal(sane.sources.length, 1);
    assert.match(sane.sources[0].url, /^https:\/\/calendar\.google\.com\//);
    assert.equal(sane.sources[0].provider, 'google');
    assert.equal(sanitizeCalendarPrefs('junk'), null);
  });
  it('normalize + blocked hosts + provider guess', () => {
    assert.equal(normalizeIcsUrl('http://x.com/a.ics'), null);
    assert.equal(normalizeIcsUrl('https://user:pass@x.com/a.ics'), null);
    assert.ok(normalizeIcsUrl('webcal://p01.icloud.com/x.ics'));
    for (const h of ['localhost', '127.0.0.1', '10.0.0.5', '192.168.1.1', '172.16.0.1', '169.254.1.1', 'box.local']) {
      assert.ok(isBlockedHost(h), h);
    }
    assert.ok(!isBlockedHost('calendar.google.com'));
    assert.equal(guessProvider('https://outlook.office365.com/owa/calendar/x.ics'), 'outlook');
    assert.deepEqual(PROVIDERS.map((p) => p.id), ['google', 'apple', 'outlook', 'other']);
  });
});

describe('backgrounds registry', () => {
  it('12 wraps, procedural gradients, no magenta, unique paths', () => {
    assert.equal(CALENDAR_BACKGROUNDS.length, 12);
    const paths = new Set(CALENDAR_BACKGROUNDS.map((b) => b.path));
    assert.equal(paths.size, 12);
    for (const b of CALENDAR_BACKGROUNDS) {
      assert.match(b.gradient, /linear-gradient/);
      assert.ok(!/magenta|#f0f|#ff00ff/i.test(b.gradient + b.fallback), b.id);
      assert.match(b.path, /^\/textures\/calendar\/calendar-bg-.+\.jpg$/);
    }
  });
});
