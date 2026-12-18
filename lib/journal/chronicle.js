// lib/journal/chronicle.js — parchment chronicle layer for the
// Journal: covers, parchment tones, fonts, page layouts,
// stickers/wraps, mood/weather/tags/photos, streak calendar,
// prompts, search and export. Pure, node-tested.
//
// Honesty: entries themselves live in the user's account rows
// (title/body, DB timestamps). Mood/weather/tags/photo/stickers and
// all customization live on this device only — the page says so —
// because the journal_entries table has no columns for them and
// adding columns needs SQL + Merlin's green light. Export carries
// everything, so nothing is trapped.

export const COVERS = Object.freeze([
  { id: 'omega-gold', label: 'Omega Gold', base: '#241a08', accent: '#e8c15a', ink: '#f7ead0' },
  { id: 'midnight', label: 'Midnight', base: '#0d1226', accent: '#8ab4ff', ink: '#e8ecff' },
  { id: 'forest', label: 'Forest', base: '#0d1f16', accent: '#34d399', ink: '#e6f5ec' },
  { id: 'ember', label: 'Ember', base: '#221008', accent: '#ff8a5c', ink: '#ffe9dd' },
  { id: 'violet', label: 'Violet', base: '#1a0f2e', accent: '#c4a6ff', ink: '#f0e8ff' },
  { id: 'rose', label: 'Rose', base: '#260f1c', accent: '#ff9ec4', ink: '#ffe8f1' },
]);

export const PARCHMENT_TONES = Object.freeze([
  { id: 'classic', label: 'Classic parchment', paper: '#f3e5c3', ink: '#3a2a14', edge: '#d9c08a' },
  { id: 'aged', label: 'Aged', paper: '#e8d5a8', ink: '#43300f', edge: '#c9a86a' },
  { id: 'ivory', label: 'Ivory', paper: '#faf3e0', ink: '#33302a', edge: '#e3d5b5' },
  { id: 'dusk', label: 'Dusk', paper: '#2a2438', ink: '#efe8ff', edge: '#4a4066' },
  { id: 'night', label: 'Night ink', paper: '#141824', ink: '#e8ecff', edge: '#2c3550' },
]);

export const JOURNAL_FONTS = Object.freeze([
  { id: 'chronicle', label: 'Chronicle serif', family: "Georgia, 'Times New Roman', serif" },
  { id: 'hand', label: 'Handwritten', family: "'Segoe Script', 'Bradley Hand', cursive" },
  { id: 'clean', label: 'Clean', family: "system-ui, -apple-system, 'Segoe UI', sans-serif" },
  { id: 'typewriter', label: 'Typewriter', family: "'Courier New', Courier, monospace" },
]);

export const PAGE_LAYOUTS = Object.freeze([
  { id: 'chronicle', label: 'Chronicle pages' },
  { id: 'cards', label: 'Cards' },
  { id: 'minimal', label: 'Minimal' },
]);

export const STICKERS = Object.freeze([
  { id: 'omega', label: 'Omega seal', glyph: 'Ω' },
  { id: 'star', label: 'Star', glyph: '★' },
  { id: 'moon', label: 'Moon', glyph: '☾' },
  { id: 'sun', label: 'Sun', glyph: '☀' },
  { id: 'leaf', label: 'Leaf', glyph: '❧' },
  { id: 'flame', label: 'Flame', glyph: '♨' },
  { id: 'wave', label: 'Wave', glyph: '≋' },
  { id: 'key', label: 'Key', glyph: '⚿' },
  { id: 'heart', label: 'Heart', glyph: '♥' },
  { id: 'dino', label: 'Dinosaur', glyph: '🦕' },
]);

export const MOODS = Object.freeze([
  { id: 'bright', label: 'Bright', glyph: '☀' },
  { id: 'calm', label: 'Calm', glyph: '☾' },
  { id: 'proud', label: 'Proud', glyph: '★' },
  { id: 'tired', label: 'Tired', glyph: '☁' },
  { id: 'heavy', label: 'Heavy', glyph: '🌧' },
  { id: 'fired', label: 'Fired up', glyph: '♨' },
  { id: 'grateful', label: 'Grateful', glyph: '♥' },
  { id: 'quiet', label: 'Quiet', glyph: '❧' },
]);

export const WEATHERS = Object.freeze([
  { id: 'sun', label: 'Sunny', glyph: '☀' },
  { id: 'cloud', label: 'Cloudy', glyph: '☁' },
  { id: 'rain', label: 'Rain', glyph: '🌧' },
  { id: 'snow', label: 'Snow', glyph: '❄' },
  { id: 'storm', label: 'Storm', glyph: '⚡' },
  { id: 'wind', label: 'Windy', glyph: '≋' },
  { id: 'clear-night', label: 'Clear night', glyph: '☾' },
]);

export const PROMPTS = Object.freeze([
  'What is one thing today proved you can do?',
  'Who made today easier, and how?',
  'What are you carrying that you can set down tonight?',
  'Write the headline of today as if it were history.',
  'What did you notice today that you usually walk past?',
  'What is the next small step, and when will you take it?',
  'What would you tell yourself from one year ago?',
  'What made you laugh, even a little?',
  'Where did your mind keep returning today?',
  'What are you building, in one honest sentence?',
  'What does tomorrow need from you first?',
  'Name three things that are still standing.',
  'What did today cost, and was it worth it?',
  'Write a letter to the person you are becoming.',
]);

/** Deterministic prompt of the day — same all day, new tomorrow. */
export function promptOfDay(now = new Date()) {
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  return PROMPTS[((day % PROMPTS.length) + PROMPTS.length) % PROMPTS.length];
}

export const DEFAULT_CUSTOM = Object.freeze({
  cover: 'omega-gold', tone: 'classic', font: 'chronicle',
  pageLayout: 'chronicle', stickers: ['omega'],
});

function pick(list, id, fallback) {
  return list.some((x) => x.id === id) ? id : fallback;
}

/** Customization from untrusted storage: every field validated. */
export function normalizeCustom(raw = {}) {
  const stickers = Array.isArray(raw.stickers)
    ? [...new Set(raw.stickers.filter((id) => STICKERS.some((s) => s.id === id)))].slice(0, 6)
    : [...DEFAULT_CUSTOM.stickers];
  return {
    cover: pick(COVERS, raw.cover, DEFAULT_CUSTOM.cover),
    tone: pick(PARCHMENT_TONES, raw.tone, DEFAULT_CUSTOM.tone),
    font: pick(JOURNAL_FONTS, raw.font, DEFAULT_CUSTOM.font),
    pageLayout: pick(PAGE_LAYOUTS, raw.pageLayout, DEFAULT_CUSTOM.pageLayout),
    stickers,
  };
}

export function coverOf(custom) { return COVERS.find((c) => c.id === custom?.cover) || COVERS[0]; }
export function toneOf(custom) { return PARCHMENT_TONES.find((t) => t.id === custom?.tone) || PARCHMENT_TONES[0]; }
export function fontOf(custom) { return JOURNAL_FONTS.find((f) => f.id === custom?.font) || JOURNAL_FONTS[0]; }
export function stickerGlyph(id) { return STICKERS.find((s) => s.id === id)?.glyph || ''; }
export function moodOf(id) { return MOODS.find((m) => m.id === id) || null; }
export function weatherOf(id) { return WEATHERS.find((w) => w.id === id) || null; }

/** Entry metadata (device-side): mood/weather/tags/photo/stickers. */
export function normalizeMeta(raw = {}) {
  const tags = Array.isArray(raw.tags)
    ? [...new Set(raw.tags.map((t) => String(t).trim().toLowerCase().replace(/^#/, '')).filter(Boolean))].slice(0, 12)
    : parseTags(raw.tags);
  return {
    mood: pick(MOODS, raw.mood, null),
    weather: pick(WEATHERS, raw.weather, null),
    tags,
    photo: typeof raw.photo === 'string' && raw.photo.startsWith('data:image/') ? raw.photo : null,
    stickers: Array.isArray(raw.stickers)
      ? [...new Set(raw.stickers.filter((id) => STICKERS.some((s) => s.id === id)))].slice(0, 6)
      : [],
  };
}

export function parseTags(text) {
  if (typeof text !== 'string') return [];
  return [...new Set(text.split(/[,\s]+/).map((t) => t.trim().toLowerCase().replace(/^#/, '')).filter(Boolean))].slice(0, 12);
}

/** Local search across title/body + device meta (tags/mood/weather). */
export function filterEntries(entries = [], metaById = {}, query = '') {
  const q = String(query || '').trim().toLowerCase().replace(/^#/, '');
  if (!q) return [...entries];
  return entries.filter((e) => {
    const meta = metaById[e.id] || {};
    const hay = [
      e.title || '', e.body || '',
      ...(meta.tags || []),
      moodOf(meta.mood)?.label || '', weatherOf(meta.weather)?.label || '',
    ].join(' ').toLowerCase();
    return q.split(/\s+/).every((word) => hay.includes(word));
  });
}

function dayKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/**
 * Streak calendar: current streak (days ending today or yesterday),
 * longest streak, and a month grid marking entry days.
 */
export function streakCalendar(entries = [], now = new Date()) {
  const days = new Set();
  for (const e of entries) {
    const d = new Date(e && e.created_at);
    if (!Number.isNaN(d.getTime())) days.add(dayKey(d));
  }
  let streak = 0;
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  let longest = 0;
  for (const key of days) {
    const d = new Date(`${key}T12:00:00`);
    const prev = new Date(d); prev.setDate(prev.getDate() - 1);
    if (days.has(dayKey(prev))) continue;
    let run = 0;
    const walk = new Date(d);
    while (days.has(dayKey(walk))) { run += 1; walk.setDate(walk.getDate() + 1); }
    longest = Math.max(longest, run);
  }
  const year = now.getFullYear();
  const month = now.getMonth();
  const first = new Date(year, month, 1);
  const cells = [];
  for (let i = 0; i < first.getDay(); i += 1) cells.push(null);
  const lastDay = new Date(year, month + 1, 0).getDate();
  for (let d = 1; d <= lastDay; d += 1) {
    const key = dayKey(new Date(year, month, d));
    cells.push({ day: d, key, hasEntry: days.has(key), isToday: d === now.getDate() });
  }
  return {
    streak, longest, totalDays: days.size,
    monthLabel: first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
    cells,
  };
}

/** Whole journal as a readable chronicle (Markdown). */
export function exportMarkdown(entries = [], metaById = {}, custom = DEFAULT_CUSTOM) {
  const cover = coverOf(normalizeCustom(custom));
  const lines = [`# My Journal — ${cover.label} chronicle`, ''];
  const sorted = [...entries].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  for (const e of sorted) {
    const meta = normalizeMeta(metaById[e.id] || {});
    lines.push(`## ${e.title || 'Untitled entry'}`);
    lines.push(`*${new Date(e.created_at).toLocaleString()}*`);
    const bits = [
      meta.mood ? `Mood: ${moodOf(meta.mood).label}` : null,
      meta.weather ? `Weather: ${weatherOf(meta.weather).label}` : null,
      meta.tags.length ? `Tags: ${meta.tags.map((t) => `#${t}`).join(' ')}` : null,
      meta.stickers.length ? `Stickers: ${meta.stickers.map(stickerGlyph).join(' ')}` : null,
      meta.photo ? 'Photo attached on device (not in this text export)' : null,
    ].filter(Boolean);
    if (bits.length) lines.push(bits.join(' · '));
    lines.push('', e.body || '', '');
  }
  return lines.join('\n');
}

/** Whole journal as JSON, meta included (photo data URLs included). */
export function exportJson(entries = [], metaById = {}, custom = DEFAULT_CUSTOM) {
  return JSON.stringify({
    exportedAt: new Date().toISOString(),
    custom: normalizeCustom(custom),
    entries: entries.map((e) => ({ ...e, meta: normalizeMeta(metaById[e.id] || {}) })),
  }, null, 2);
}
