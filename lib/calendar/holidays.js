// lib/calendar/holidays.js — computed holidays, no network, no table of
// years. Canada is the default (federal + every province/territory);
// US / UK / Australia federal basics ride along so the country picker is
// real. Easter uses the Gregorian computus; weekday-anchored days
// (Victoria Day, Thanksgiving, Family Day…) are computed per year.
//
// Layers: 'federal' | 'provincial' | 'observance'. Personal/imported
// entries live in the events map and always win dedupe (see
// dedupeHolidaysAgainst) — his added entries remain, never duplicated.

import { dateKeyOf, normalizeTitle } from './ics.js';

export const COUNTRIES = [
  { code: 'CA', label: 'Canada' },
  { code: 'US', label: 'United States' },
  { code: 'GB', label: 'United Kingdom' },
  { code: 'AU', label: 'Australia' },
];

export const CA_REGIONS = [
  { code: 'AB', label: 'Alberta' },
  { code: 'BC', label: 'British Columbia' },
  { code: 'MB', label: 'Manitoba' },
  { code: 'NB', label: 'New Brunswick' },
  { code: 'NL', label: 'Newfoundland and Labrador' },
  { code: 'NS', label: 'Nova Scotia' },
  { code: 'NT', label: 'Northwest Territories' },
  { code: 'NU', label: 'Nunavut' },
  { code: 'ON', label: 'Ontario' },
  { code: 'PE', label: 'Prince Edward Island' },
  { code: 'QC', label: 'Quebec' },
  { code: 'SK', label: 'Saskatchewan' },
  { code: 'YT', label: 'Yukon' },
];

export const HOLIDAY_LAYERS = ['federal', 'provincial', 'observance'];

/** Gregorian computus — Easter Sunday for a year. Returns {y,m,d} (m 0-based). */
export function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=Mar, 4=Apr
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { y: year, m: month - 1, d: day };
}

function key(y, m, d) { return dateKeyOf(y, m, d); }
function shiftKey(k, days) {
  const [y, m, d] = k.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return dateKeyOf(dt.getFullYear(), dt.getMonth(), dt.getDate());
}
/** nth weekday of month: nthWeekday(2026, 9, 1, 2) = 2nd Monday of Oct 2026. */
export function nthWeekday(year, month, dow, n) {
  const first = new Date(year, month, 1).getDay();
  const day = 1 + ((dow - first + 7) % 7) + (n - 1) * 7;
  return key(year, month, day);
}
export function lastWeekday(year, month, dow) {
  const dim = new Date(year, month + 1, 0).getDate();
  const lastDow = new Date(year, month, dim).getDay();
  return key(year, month, dim - ((lastDow - dow + 7) % 7));
}
/** Monday on or before May 24 (Victoria Day / National Patriots' Day). */
function victoriaDay(year) {
  const may24 = new Date(year, 4, 24);
  const back = (may24.getDay() + 6) % 7; // days back to Monday
  return key(year, 4, 24 - back);
}

function H(dateKey, title, layer) { return { dateKey, title, layer, holiday: true }; }

/** Weekend fixed-date federal days get a following-Monday observed entry. */
function withObserved(list, year, month, day, title, layer) {
  list.push(H(key(year, month, day), title, layer));
  const dow = new Date(year, month, day).getDay();
  if (dow === 0) list.push(H(shiftKey(key(year, month, day), 1), `${title} (observed)`, layer));
  if (dow === 6) list.push(H(shiftKey(key(year, month, day), 2), `${title} (observed)`, layer));
}

function canadaFederal(year) {
  const easter = easterSunday(year);
  const easterKey = key(easter.y, easter.m, easter.d);
  const list = [];
  withObserved(list, year, 0, 1, "New Year's Day", 'federal');
  list.push(H(shiftKey(easterKey, -2), 'Good Friday', 'federal'));
  list.push(H(victoriaDay(year), 'Victoria Day', 'federal'));
  withObserved(list, year, 6, 1, 'Canada Day', 'federal');
  list.push(H(nthWeekday(year, 8, 1, 1), 'Labour Day', 'federal'));
  withObserved(list, year, 8, 30, 'National Day for Truth and Reconciliation', 'federal');
  list.push(H(nthWeekday(year, 9, 1, 2), 'Thanksgiving', 'federal'));
  withObserved(list, year, 10, 11, 'Remembrance Day', 'federal');
  withObserved(list, year, 11, 25, 'Christmas Day', 'federal');
  withObserved(list, year, 11, 26, 'Boxing Day', 'federal');
  return list;
}

// Provincial/territorial statutory days BEYOND the federal list above
// (days a province also observes federally are not repeated; the layer
// toggle still shows them under federal). Where a province does NOT
// observe a federal day (e.g. Ontario + Remembrance Day), that is noted
// in the UI copy rather than silently removing a federal entry.
function canadaProvincial(year, region) {
  const feb3rdMon = nthWeekday(year, 1, 1, 3);
  const aug1stMon = nthWeekday(year, 7, 1, 1);
  const P = (k, t) => H(k, t, 'provincial');
  switch (region) {
    case 'BC': return [P(feb3rdMon, 'Family Day (BC)'), P(aug1stMon, 'British Columbia Day')];
    case 'AB': return [P(feb3rdMon, 'Family Day (Alberta)'), P(aug1stMon, 'Heritage Day (Alberta)')];
    case 'SK': return [P(feb3rdMon, 'Family Day (Saskatchewan)'), P(aug1stMon, 'Saskatchewan Day')];
    case 'MB': return [P(feb3rdMon, 'Louis Riel Day'), P(aug1stMon, 'Terry Fox Day')];
    case 'ON': return [P(feb3rdMon, 'Family Day (Ontario)'), P(aug1stMon, 'Civic Holiday (Ontario)')];
    case 'QC': return [
      P(victoriaDay(year), "National Patriots' Day"),
      P(key(year, 5, 24), 'Fête nationale du Québec (Saint-Jean-Baptiste Day)'),
    ];
    case 'NB': return [P(feb3rdMon, 'Family Day (New Brunswick)'), P(aug1stMon, 'New Brunswick Day')];
    case 'NS': return [P(feb3rdMon, 'Nova Scotia Heritage Day'), P(aug1stMon, 'Natal Day')];
    case 'PE': return [P(feb3rdMon, 'Islander Day')];
    case 'NL': return [
      P(key(year, 2, 17), "St. Patrick's Day (Newfoundland and Labrador)"),
      P(key(year, 5, 24), 'Discovery Day (Newfoundland and Labrador)'),
      P(key(year, 6, 1), 'Memorial Day (Newfoundland and Labrador)'),
      P(key(year, 6, 12), "Orangemen's Day"),
    ];
    case 'YT': return [
      // Yukon Heritage Day: Friday before the last Sunday of February.
      P(shiftKey(lastWeekday(year, 1, 0), -2), 'Yukon Heritage Day'),
      P(key(year, 5, 21), 'National Indigenous Peoples Day (Yukon)'),
      P(nthWeekday(year, 7, 1, 3), 'Discovery Day (Yukon)'),
    ];
    case 'NT': return [
      P(key(year, 5, 21), 'National Indigenous Peoples Day (Northwest Territories)'),
      P(aug1stMon, 'Civic Holiday (Northwest Territories)'),
    ];
    case 'NU': return [
      P(key(year, 6, 9), 'Nunavut Day'),
      P(aug1stMon, 'Civic Holiday (Nunavut)'),
    ];
    default: return [];
  }
}

function observances(year, country) {
  const easter = easterSunday(year);
  const easterKey = key(easter.y, easter.m, easter.d);
  const O = (k, t) => H(k, t, 'observance');
  const list = [
    O(key(year, 1, 14), "Valentine's Day"),
    O(shiftKey(easterKey, -7), 'Palm Sunday'),
    O(shiftKey(easterKey, -46), 'Ash Wednesday'),
    O(easterKey, 'Easter Sunday'),
    O(shiftKey(easterKey, 1), 'Easter Monday'),
    O(nthWeekday(year, 4, 0, 2), "Mother's Day"),
    O(nthWeekday(year, 5, 0, 3), "Father's Day"),
    O(key(year, 9, 31), 'Halloween'),
    O(key(year, 11, 24), 'Christmas Eve'),
    O(key(year, 11, 31), "New Year's Eve"),
  ];
  if (country === 'CA') {
    list.push(
      O(key(year, 1, 2), 'Groundhog Day'),
      O(key(year, 2, 17), "St. Patrick's Day"),
      O(key(year, 3, 1), "April Fools' Day"),
      O(key(year, 3, 22), 'Earth Day'),
      O(key(year, 5, 21), 'National Indigenous Peoples Day'),
      O(lastWeekday(year, 10, 0), 'Daylight Saving Time Ends'),
      O(nthWeekday(year, 2, 0, 2), 'Daylight Saving Time Begins'),
    );
  }
  return list;
}

function usFederal(year) {
  const list = [];
  const F = (k, t) => list.push(H(k, t, 'federal'));
  withObserved(list, year, 0, 1, "New Year's Day", 'federal');
  F(nthWeekday(year, 0, 1, 3), 'Martin Luther King Jr. Day');
  F(nthWeekday(year, 1, 1, 3), "Presidents' Day");
  F(lastWeekday(year, 4, 1), 'Memorial Day');
  withObserved(list, year, 5, 19, 'Juneteenth', 'federal');
  withObserved(list, year, 6, 4, 'Independence Day', 'federal');
  F(nthWeekday(year, 8, 1, 1), 'Labor Day');
  F(nthWeekday(year, 9, 1, 2), 'Columbus Day');
  withObserved(list, year, 10, 11, 'Veterans Day', 'federal');
  F(nthWeekday(year, 10, 4, 4), 'Thanksgiving');
  withObserved(list, year, 11, 25, 'Christmas Day', 'federal');
  return list;
}

function gbFederal(year) {
  const easter = easterSunday(year);
  const easterKey = key(easter.y, easter.m, easter.d);
  const list = [];
  const F = (k, t) => list.push(H(k, t, 'federal'));
  withObserved(list, year, 0, 1, "New Year's Day", 'federal');
  F(shiftKey(easterKey, -2), 'Good Friday');
  F(shiftKey(easterKey, 1), 'Easter Monday');
  F(nthWeekday(year, 4, 1, 1), 'Early May Bank Holiday');
  F(lastWeekday(year, 4, 1), 'Spring Bank Holiday');
  F(lastWeekday(year, 7, 1), 'Summer Bank Holiday');
  withObserved(list, year, 11, 25, 'Christmas Day', 'federal');
  withObserved(list, year, 11, 26, 'Boxing Day', 'federal');
  return list;
}

function auFederal(year) {
  const easter = easterSunday(year);
  const easterKey = key(easter.y, easter.m, easter.d);
  const list = [];
  const F = (k, t) => list.push(H(k, t, 'federal'));
  withObserved(list, year, 0, 1, "New Year's Day", 'federal');
  withObserved(list, year, 0, 26, 'Australia Day', 'federal');
  F(shiftKey(easterKey, -2), 'Good Friday');
  F(shiftKey(easterKey, -1), 'Easter Saturday');
  F(shiftKey(easterKey, 1), 'Easter Monday');
  withObserved(list, year, 3, 25, 'ANZAC Day', 'federal');
  F(nthWeekday(year, 5, 1, 2), "King's Birthday");
  withObserved(list, year, 11, 25, 'Christmas Day', 'federal');
  withObserved(list, year, 11, 26, 'Boxing Day', 'federal');
  return list;
}

/**
 * All holidays for a year. layers = { federal, provincial, observance }
 * booleans (missing = on). Cross-layer duplicates (same date + same
 * normalized title) collapse to the strongest layer
 * (federal > provincial > observance).
 */
export function holidaysForYear(year, { country = 'CA', region = 'AB', layers = {} } = {}) {
  const on = (l) => layers[l] !== false;
  let list = [];
  if (on('federal')) {
    if (country === 'CA') list = list.concat(canadaFederal(year));
    else if (country === 'US') list = list.concat(usFederal(year));
    else if (country === 'GB') list = list.concat(gbFederal(year));
    else if (country === 'AU') list = list.concat(auFederal(year));
  }
  if (on('provincial') && country === 'CA') {
    list = list.concat(canadaProvincial(year, region));
    // Quebec marks the May Monday as National Patriots' Day, not
    // Victoria Day — don't show both names for the same day.
    if (region === 'QC') list = list.filter((h) => h.title !== 'Victoria Day');
  }
  if (on('observance')) list = list.concat(observances(year, country));
  const rank = { federal: 0, provincial: 1, observance: 2 };
  const byId = new Map();
  for (const h of list) {
    const id = `${h.dateKey}|${normalizeTitle(h.title.replace(/\s*\([^)]*\)\s*$/, ''))}`;
    const prev = byId.get(id);
    if (!prev || rank[h.layer] < rank[prev.layer]) byId.set(id, h);
  }
  return [...byId.values()].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
}

/** Holidays spanning the years a month grid can touch, keyed by dateKey. */
export function holidaysByDate(years, opts) {
  const map = {};
  for (const y of years) {
    for (const h of holidaysForYear(y, opts)) {
      if (!map[h.dateKey]) map[h.dateKey] = [];
      map[h.dateKey].push(h);
    }
  }
  return map;
}

/**
 * His entries win: drop any holiday whose date + normalized title
 * matches a personal/imported event that day (parenthetical region
 * suffixes on provincial titles are ignored for the match).
 */
export function dedupeHolidaysAgainst(holidays, dayEvents) {
  const mine = new Set((dayEvents || []).map((ev) => normalizeTitle(ev.title)));
  return (holidays || []).filter((h) => {
    const bare = normalizeTitle(h.title.replace(/\s*\([^)]*\)\s*$/, ''));
    return !mine.has(bare) && !mine.has(normalizeTitle(h.title));
  });
}
