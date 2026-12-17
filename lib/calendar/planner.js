// lib/calendar/planner.js — daily planner pure logic: hourly timeline,
// per-day checklist tasks, in-page reminder due-checks. Persistence is
// the page's job (per-account localStorage key; honest label in UI).
// Reminders fire in-page while the calendar is open and ride along in
// the .ics export as VALARM — there is no push-notification pattern in
// Olympus yet, so none is faked here.

export const REMINDER_CHOICES = [
  { mins: null, label: 'No reminder' },
  { mins: 0, label: 'At start time' },
  { mins: 5, label: '5 minutes before' },
  { mins: 15, label: '15 minutes before' },
  { mins: 30, label: '30 minutes before' },
  { mins: 60, label: '1 hour before' },
  { mins: 1440, label: '1 day before' },
];

export function sanitizeTask(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = String(raw.title || '').trim().slice(0, 200);
  if (!title) return null;
  const time = /^\d{2}:\d{2}$/.test(raw.time || '') ? raw.time : '';
  const reminderMins =
    raw.reminderMins === null || raw.reminderMins === undefined
      ? null
      : Math.min(10080, Math.max(0, Math.floor(Number(raw.reminderMins)) || 0));
  return {
    id: String(raw.id || `t-${Date.now()}-${Math.floor(Math.random() * 1e6)}`),
    title,
    time,
    done: raw.done === true,
    reminderMins: time ? reminderMins : null,
    createdAt: Number(raw.createdAt) || Date.now(),
  };
}

export function sanitizeTasksMap(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, list] of Object.entries(raw)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !Array.isArray(list)) continue;
    const tasks = list.map(sanitizeTask).filter(Boolean).slice(0, 200);
    if (tasks.length) out[k] = tasks;
  }
  return out;
}

export function sortTasks(tasks) {
  return [...(tasks || [])].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return (a.time || '99:99').localeCompare(b.time || '99:99');
  });
}

/**
 * 24 hourly slots for the planner timeline. Each slot carries the
 * events + tasks starting in that hour; untimed items collect in
 * `anytime`. Hours run 0..23 (true local wall time).
 */
export function hourlyTimeline(dayEvents, dayTasks) {
  const slots = Array.from({ length: 24 }, (_, hour) => ({ hour, events: [], tasks: [] }));
  const anytime = { events: [], tasks: [] };
  for (const ev of dayEvents || []) {
    const h = ev.time ? parseInt(ev.time.slice(0, 2), 10) : NaN;
    if (Number.isInteger(h) && h >= 0 && h < 24) slots[h].events.push(ev);
    else anytime.events.push(ev);
  }
  for (const t of dayTasks || []) {
    const h = t.time ? parseInt(t.time.slice(0, 2), 10) : NaN;
    if (Number.isInteger(h) && h >= 0 && h < 24) slots[h].tasks.push(t);
    else anytime.tasks.push(t);
  }
  return { slots, anytime };
}

/**
 * Reminders due at `now` (a Date): items whose start minus reminder
 * offset has passed within the last `windowMins`, not yet fired
 * (firedIds), tasks not done. Items: { id, title, dateKey, time,
 * reminderMins, done? }.
 */
export function dueReminders(items, now, firedIds = new Set(), windowMins = 2) {
  const out = [];
  for (const it of items || []) {
    if (!it.time || it.reminderMins === null || it.reminderMins === undefined) continue;
    if (it.done || firedIds.has(it.id)) continue;
    const [y, m, d] = it.dateKey.split('-').map(Number);
    const [hh, mm] = it.time.split(':').map(Number);
    const start = new Date(y, m - 1, d, hh, mm);
    const fireAt = start.getTime() - it.reminderMins * 60000;
    if (now.getTime() >= fireAt && now.getTime() - fireAt <= windowMins * 60000) {
      out.push({ ...it, fireAt });
    }
  }
  return out;
}

export function plannerProgress(tasks) {
  const list = tasks || [];
  const done = list.filter((t) => t.done).length;
  return { total: list.length, done, pct: list.length ? Math.round((done / list.length) * 100) : 0 };
}
