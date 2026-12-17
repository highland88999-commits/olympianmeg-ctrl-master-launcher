// lib/calendar/ics.js — iCalendar (.ics) parse / expand / export.
// Pure + node-safe (no React, no DOM) so tests and the page share it.
//
// Honest scope: VEVENT with DTSTART/DTEND/DURATION, all-day DATE values,
// UTC (Z), floating local, and TZID wall-time (the named zone is kept on
// the record; the wall time is shown as written — we do not fake a zone
// conversion we cannot verify). RRULE basics: FREQ=DAILY|WEEKLY|MONTHLY|
// YEARLY, INTERVAL, COUNT, UNTIL, BYDAY (weekly), BYMONTHDAY (monthly),
// plus EXDATE exclusions. Expansion is windowed + capped so a hostile or
// endless rule can never hang the page.

export const ICS_MAX_OCCURRENCES = 600;

export function normalizeTitle(t) {
  return String(t || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function dateKeyOf(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function unescapeText(s) {
  return String(s || '')
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

function escapeText(s) {
  return String(s || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/** Unfold continuation lines (RFC 5545 §3.1) and split into properties. */
export function unfoldLines(text) {
  const raw = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const out = [];
  for (const line of raw.split('\n')) {
    if ((line.startsWith(' ') || line.startsWith('\t')) && out.length) {
      out[out.length - 1] += line.slice(1);
    } else if (line.trim()) {
      out.push(line);
    }
  }
  return out;
}

function parseProp(line) {
  const colon = line.indexOf(':');
  if (colon < 0) return null;
  const head = line.slice(0, colon);
  const value = line.slice(colon + 1);
  const parts = head.split(';');
  const name = parts[0].trim().toUpperCase();
  const params = {};
  for (const p of parts.slice(1)) {
    const eq = p.indexOf('=');
    if (eq > 0) params[p.slice(0, eq).trim().toUpperCase()] = p.slice(eq + 1).trim();
  }
  return { name, params, value: value.trim() };
}

/**
 * Parse a DTSTART/DTEND value.
 * Returns { dateKey, time ('HH:MM' or ''), allDay, tzid, utc } or null.
 * UTC values are converted to the reader's local wall time (true local);
 * TZID/floating values keep their written wall time.
 */
export function parseIcsDate(value, params = {}) {
  const v = String(value || '').trim();
  const dateOnly = /^(\d{4})(\d{2})(\d{2})$/.exec(v);
  if (dateOnly || params.VALUE === 'DATE') {
    const m = dateOnly || /^(\d{4})(\d{2})(\d{2})/.exec(v);
    if (!m) return null;
    return {
      dateKey: `${m[1]}-${m[2]}-${m[3]}`,
      time: '',
      allDay: true,
      tzid: params.TZID || '',
      utc: false,
    };
  }
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/.exec(v);
  if (!m) return null;
  const [, y, mo, d, h, mi, , z] = m;
  if (z) {
    const dt = new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi));
    return {
      dateKey: dateKeyOf(dt.getFullYear(), dt.getMonth(), dt.getDate()),
      time: `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`,
      allDay: false,
      tzid: 'UTC',
      utc: true,
    };
  }
  return {
    dateKey: `${y}-${mo}-${d}`,
    time: `${h}:${mi}`,
    allDay: false,
    tzid: params.TZID || '',
    utc: false,
  };
}

function keyToDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function addDays(key, n) {
  const dt = keyToDate(key);
  dt.setDate(dt.getDate() + n);
  return dateKeyOf(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

const BYDAY = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };

export function parseRrule(value) {
  const out = {};
  for (const part of String(value || '').split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0) out[part.slice(0, eq).trim().toUpperCase()] = part.slice(eq + 1).trim().toUpperCase();
  }
  return out;
}

/**
 * Expand one recurring event into occurrence dateKeys inside [fromKey,toKey].
 * Non-recurring events return [startKey] when inside the window.
 */
export function expandOccurrences(startKey, rruleValue, exdates = [], fromKey, toKey) {
  const ex = new Set(exdates);
  if (!rruleValue) {
    return startKey >= fromKey && startKey <= toKey && !ex.has(startKey) ? [startKey] : [];
  }
  const r = parseRrule(rruleValue);
  const freq = r.FREQ;
  const interval = Math.max(1, parseInt(r.INTERVAL || '1', 10) || 1);
  const count = r.COUNT ? Math.max(0, parseInt(r.COUNT, 10) || 0) : Infinity;
  let untilKey = toKey;
  if (r.UNTIL) {
    const u = parseIcsDate(r.UNTIL, {});
    if (u && u.dateKey < untilKey) untilKey = u.dateKey;
  }
  const out = [];
  let produced = 0;
  const push = (key) => {
    produced += 1;
    if (produced > count) return false;
    if (key >= fromKey && key <= toKey && key <= untilKey && !ex.has(key)) out.push(key);
    return produced < count && out.length < ICS_MAX_OCCURRENCES;
  };

  if (freq === 'DAILY') {
    for (let key = startKey, guard = 0; key <= untilKey && guard < 5000; guard++) {
      if (!push(key)) break;
      key = addDays(key, interval);
    }
  } else if (freq === 'WEEKLY') {
    const days = r.BYDAY
      ? r.BYDAY.split(',').map((d) => BYDAY[d.replace(/^[+-]?\d+/, '')]).filter((d) => d !== undefined)
      : [keyToDate(startKey).getDay()];
    // Walk week by week from the Sunday of the start week.
    let weekStart = addDays(startKey, -keyToDate(startKey).getDay());
    for (let guard = 0; weekStart <= untilKey && guard < 600; guard++) {
      let stop = false;
      for (const dow of [...days].sort((a, b) => a - b)) {
        const key = addDays(weekStart, dow);
        if (key < startKey) continue;
        if (key > untilKey) { stop = true; break; }
        if (!push(key)) { stop = true; break; }
      }
      if (stop || produced >= count) break;
      weekStart = addDays(weekStart, 7 * interval);
    }
  } else if (freq === 'MONTHLY') {
    const start = keyToDate(startKey);
    const monthDays = r.BYMONTHDAY
      ? r.BYMONTHDAY.split(',').map((n) => parseInt(n, 10)).filter((n) => n >= 1 && n <= 31)
      : [start.getDate()];
    for (let i = 0, guard = 0; guard < 240; i += interval, guard++) {
      const y = start.getFullYear() + Math.floor((start.getMonth() + i) / 12);
      const mo = (start.getMonth() + i) % 12;
      const dim = new Date(y, mo + 1, 0).getDate();
      let stop = false;
      for (const d of [...monthDays].sort((a, b) => a - b)) {
        if (d > dim) continue;
        const key = dateKeyOf(y, mo, d);
        if (key < startKey) continue;
        if (key > untilKey) { stop = true; break; }
        if (!push(key)) { stop = true; break; }
      }
      if (stop || produced >= count) break;
      if (dateKeyOf(y, mo, 1) > untilKey) break;
    }
  } else if (freq === 'YEARLY') {
    const start = keyToDate(startKey);
    for (let i = 0, guard = 0; guard < 60; i += interval, guard++) {
      const key = dateKeyOf(start.getFullYear() + i, start.getMonth(), start.getDate());
      // Feb 29 on a non-leap year rolls to Mar 1 via Date; skip those.
      if (keyToDate(key).getMonth() !== start.getMonth()) continue;
      if (key > untilKey) break;
      if (!push(key)) break;
    }
  } else {
    return startKey >= fromKey && startKey <= toKey && !ex.has(startKey) ? [startKey] : [];
  }
  return [...new Set(out)].sort();
}

/**
 * Parse a whole .ics document into flat occurrence records:
 * { uid, title, dateKey, time, endTime, allDay, notes, location, tzid,
 *   recurring }
 * Window defaults to last year through +2 years from `now`.
 */
export function parseIcs(text, opts = {}) {
  const now = opts.now || new Date();
  const fromKey = opts.fromKey || dateKeyOf(now.getFullYear() - 1, 0, 1);
  const toKey = opts.toKey || dateKeyOf(now.getFullYear() + 2, 11, 31);
  const lines = unfoldLines(text);
  const events = [];
  let cur = null;
  let calName = '';
  for (const line of lines) {
    const p = parseProp(line);
    if (!p) continue;
    if (p.name === 'X-WR-CALNAME' && !cur) calName = unescapeText(p.value);
    if (p.name === 'BEGIN' && p.value.toUpperCase() === 'VEVENT') { cur = { exdates: [] }; continue; }
    if (p.name === 'END' && p.value.toUpperCase() === 'VEVENT') {
      if (cur && cur.start) events.push(cur);
      cur = null;
      continue;
    }
    if (!cur) continue;
    switch (p.name) {
      case 'UID': cur.uid = p.value; break;
      case 'SUMMARY': cur.title = unescapeText(p.value); break;
      case 'DESCRIPTION': cur.notes = unescapeText(p.value); break;
      case 'LOCATION': cur.location = unescapeText(p.value); break;
      case 'DTSTART': cur.start = parseIcsDate(p.value, p.params); break;
      case 'DTEND': cur.end = parseIcsDate(p.value, p.params); break;
      case 'RRULE': cur.rrule = p.value; break;
      case 'EXDATE':
        for (const v of p.value.split(',')) {
          const d = parseIcsDate(v, p.params);
          if (d) cur.exdates.push(d.dateKey);
        }
        break;
      default: break;
    }
  }
  const out = [];
  for (const ev of events) {
    const keys = expandOccurrences(ev.start.dateKey, ev.rrule, ev.exdates, fromKey, toKey);
    for (const dateKey of keys) {
      out.push({
        uid: ev.uid || '',
        title: ev.title || '(untitled)',
        dateKey,
        time: ev.start.time || '',
        endTime: ev.end && ev.end.dateKey === ev.start.dateKey ? ev.end.time || '' : '',
        allDay: !!ev.start.allDay,
        notes: ev.notes || '',
        location: ev.location || '',
        tzid: ev.start.tzid || '',
        recurring: !!ev.rrule,
      });
    }
    if (out.length >= ICS_MAX_OCCURRENCES * 4) break;
  }
  out.sort((a, b) => (a.dateKey + a.time).localeCompare(b.dateKey + b.time));
  return { calName, events: out, veventCount: events.length };
}

/** Identity used for dedupe: provider UID+date, else date+title+time. */
export function eventIdentity(ev, dateKey) {
  if (ev.uid) return `uid:${ev.uid}@${dateKey}`;
  return `t:${dateKey}|${normalizeTitle(ev.title)}|${ev.time || ''}`;
}

/**
 * Merge parsed occurrences into the stored events map
 * ({ 'YYYY-MM-DD': [event, ...] }). Existing entries always win; an
 * incoming occurrence is skipped when the same identity — or the same
 * date + normalized title + time — is already present (so re-importing
 * or refreshing a sync never duplicates, and Merlin's own entries are
 * never shadowed). Returns { events, added, skipped }.
 */
export function mergeImported(existing, occurrences, source) {
  const events = {};
  for (const [k, list] of Object.entries(existing || {})) events[k] = [...list];
  const seen = new Set();
  for (const [k, list] of Object.entries(events)) {
    for (const ev of list) {
      seen.add(eventIdentity(ev, k));
      seen.add(`t:${k}|${normalizeTitle(ev.title)}|${ev.time || ''}`);
    }
  }
  let added = 0;
  let skipped = 0;
  for (const occ of occurrences || []) {
    const idKey = eventIdentity(occ, occ.dateKey);
    const titleKey = `t:${occ.dateKey}|${normalizeTitle(occ.title)}|${occ.time || ''}`;
    if (seen.has(idKey) || seen.has(titleKey)) { skipped += 1; continue; }
    seen.add(idKey);
    seen.add(titleKey);
    const rec = {
      id: `imp-${source.id}-${occ.uid || normalizeTitle(occ.title).replace(/ /g, '-')}-${occ.dateKey}`,
      title: occ.title,
      time: occ.time || '',
      endTime: occ.endTime || '',
      allDay: !!occ.allDay,
      notes: occ.notes || '',
      location: occ.location || '',
      uid: occ.uid || '',
      sourceId: source.id,
      sourceLabel: source.label,
      imported: true,
      createdAt: Date.now(),
    };
    if (!events[occ.dateKey]) events[occ.dateKey] = [];
    events[occ.dateKey].push(rec);
    added += 1;
  }
  return { events, added, skipped };
}

/** Remove every event belonging to a source. Returns { events, removed }. */
export function removeSource(existing, sourceId) {
  const events = {};
  let removed = 0;
  for (const [k, list] of Object.entries(existing || {})) {
    const kept = list.filter((ev) => {
      if (ev.sourceId === sourceId) { removed += 1; return false; }
      return true;
    });
    if (kept.length) events[k] = kept;
  }
  return { events, removed };
}

/** Build an .ics document (export / planner day sheet, with VALARM). */
export function buildIcs(items, calName = 'Olympus Calendar') {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Olympus//Calendar//EN',
    `X-WR-CALNAME:${escapeText(calName)}`,
  ];
  for (const it of items || []) {
    const ymd = it.dateKey.replace(/-/g, '');
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${it.uid || `${it.id || ymd + normalizeTitle(it.title)}@olympusverse.com`}`);
    lines.push(`DTSTAMP:${stamp}`);
    if (it.time) {
      const hm = it.time.replace(':', '') + '00';
      lines.push(`DTSTART:${ymd}T${hm}`);
      const end = it.endTime || it.time;
      lines.push(`DTEND:${ymd}T${end.replace(':', '')}00`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${ymd}`);
    }
    lines.push(`SUMMARY:${escapeText(it.title)}`);
    if (it.notes) lines.push(`DESCRIPTION:${escapeText(it.notes)}`);
    if (it.location) lines.push(`LOCATION:${escapeText(it.location)}`);
    if (it.reminderMins !== undefined && it.reminderMins !== null && it.time) {
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(it.title)}`,
        `TRIGGER:-PT${Math.max(0, Math.floor(it.reminderMins))}M`, 'END:VALARM');
    }
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}
