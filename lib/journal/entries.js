// lib/journal/entries.js
// Pure helpers for the Journal (/journal) — Merlin, 2026-10-22: a
// per-user journal in the UTILITIES menu. Entries are timestamped by
// the database (created_at default now() — the client NEVER supplies
// a timestamp), listed newest -> oldest by default, searchable, and
// shown in a horizontal carousel or a vertical list.
//
// Everything here is dependency-free and unit-tested
// (tests/journal.test.mjs). The API route (app/api/journal/route.js)
// and the page share these helpers so the rules live in exactly one
// place.

export const JOURNAL_ORDERS = ['desc', 'asc'];
export const JOURNAL_LAYOUTS = ['horizontal', 'vertical'];

export const JOURNAL_TITLE_MAX = 200;
export const JOURNAL_BODY_MAX = 20000;

// Entry metadata (Dec 20): mood/weather/tags/photo/stickers sync to
// the account columns added by supabase/journal-meta-columns.sql;
// the page also keeps a device copy as fallback.
export const JOURNAL_META_FIELDS = ['mood', 'weather', 'tags', 'photo', 'stickers'];
export const JOURNAL_META_TEXT_MAX = 40;
export const JOURNAL_META_LIST_MAX = 20;
export const JOURNAL_PHOTO_MAX = 2 * 1024 * 1024; // data-URL length cap

function sanitizeMetaText(raw, label) {
  if (raw == null || raw === '') return { ok: true, value: null };
  if (typeof raw !== 'string') return { ok: false, error: `${label} must be text.` };
  const value = raw.trim().slice(0, JOURNAL_META_TEXT_MAX);
  return { ok: true, value: value || null };
}

function sanitizeMetaList(raw, label, { lower = false } = {}) {
  if (raw == null) return { ok: true, value: [] };
  if (!Array.isArray(raw)) return { ok: false, error: `${label} must be a list.` };
  const value = [...new Set(
    raw
      .filter((item) => typeof item === 'string')
      .map((item) => (lower ? item.trim().toLowerCase() : item.trim()).slice(0, JOURNAL_META_TEXT_MAX))
      .filter(Boolean)
  )].slice(0, JOURNAL_META_LIST_MAX);
  return { ok: true, value };
}

/**
 * Validate + normalise entry metadata. Mood/weather are short
 * strings (or null), tags/stickers lists of at most 20 short
 * strings, photo a data URL of at most 2MB (or null).
 *   { ok: true, value: { mood, weather, tags, photo, stickers } }
 *   | { ok: false, error }
 */
export function sanitizeJournalMeta(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Entry metadata must be an object.' };
  }
  const mood = sanitizeMetaText(raw.mood, 'Mood');
  if (!mood.ok) return mood;
  const weather = sanitizeMetaText(raw.weather, 'Weather');
  if (!weather.ok) return weather;
  const tags = sanitizeMetaList(raw.tags, 'Tags', { lower: true });
  if (!tags.ok) return tags;
  const stickers = sanitizeMetaList(raw.stickers, 'Stickers');
  if (!stickers.ok) return stickers;

  let photo = null;
  if (raw.photo != null && raw.photo !== '') {
    if (typeof raw.photo !== 'string' || !raw.photo.startsWith('data:image/')) {
      return { ok: false, error: 'Photo must be an image data URL.' };
    }
    if (raw.photo.length > JOURNAL_PHOTO_MAX) {
      return { ok: false, error: 'Photo is too large (2MB cap).' };
    }
    photo = raw.photo;
  }

  return {
    ok: true,
    value: { mood: mood.value, weather: weather.value, tags: tags.value, photo, stickers: stickers.value },
  };
}

/** Sort order from an untrusted value: 'asc' opts in, else newest first. */
export function normalizeOrder(value) {
  return value === 'asc' ? 'asc' : 'desc';
}

/** Layout from an untrusted value: 'vertical' opts in, else the carousel. */
export function normalizeLayout(value) {
  return value === 'vertical' ? 'vertical' : 'horizontal';
}

/**
 * Sort a copy of the entries by created_at. 'desc' (default) is
 * newest -> oldest; 'asc' is oldest -> newest. Ties break on id so
 * the order is stable and total. Never mutates the input.
 */
export function sortEntries(entries, order) {
  const dir = normalizeOrder(order) === 'asc' ? 1 : -1;
  const list = Array.isArray(entries) ? [...entries] : [];
  list.sort((a, b) => {
    const ta = Date.parse(a && a.created_at) || 0;
    const tb = Date.parse(b && b.created_at) || 0;
    if (ta !== tb) return (ta - tb) * dir;
    return String((a && a.id) || '').localeCompare(String((b && b.id) || '')) * dir;
  });
  return list;
}

/**
 * Escape a raw search string for a PostgREST ilike pattern: the
 * pattern wildcards (% _) and the escape char itself are neutralised
 * so users search for literal text, never pattern syntax.
 */
export function escapeIlikeTerm(raw) {
  return String(raw == null ? '' : raw)
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_');
}

/**
 * Build the PostgREST `.or(...)` filter that searches title + body.
 * Values are double-quoted so commas in the query cannot break the
 * filter grammar; embedded quotes/backslashes are stripped first.
 * Returns null when there is nothing to search for.
 */
export function buildSearchOrFilter(rawQuery) {
  const q = String(rawQuery == null ? '' : rawQuery).trim();
  if (!q) return null;
  const safe = q.replace(/["\\]/g, ' ').slice(0, 100);
  const pattern = `%${escapeIlikeTerm(safe)}%`;
  return `title.ilike."${pattern}",body.ilike."${pattern}"`;
}

/**
 * Validate + normalise a create/edit payload. ONLY title, body and
 * the metadata fields (meta: { mood, weather, tags, photo, stickers },
 * or the same fields flat) are ever read from the request —
 * created_at/updated_at are the database's business (server-side
 * default / route-side bump), so a client-supplied timestamp is
 * ignored by construction.
 *   { ok: true, value: { title, body, mood?, weather?, tags?,
 *     photo?, stickers? } } | { ok: false, error }
 * With { partial: true } (edits), absent fields stay absent; a
 * present meta sets all five metadata fields (so clearing works).
 */
export function sanitizeEntryInput(payload, { partial = false } = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, error: 'Entry must be an object.' };
  }
  const value = {};

  if (!partial || 'title' in payload) {
    const rawTitle = payload.title;
    if (rawTitle == null || rawTitle === '') {
      value.title = null;
    } else if (typeof rawTitle !== 'string') {
      return { ok: false, error: 'Title must be text.' };
    } else {
      const title = rawTitle.trim().slice(0, JOURNAL_TITLE_MAX);
      value.title = title || null;
    }
  }

  if (!partial || 'body' in payload) {
    const rawBody = payload.body;
    if (typeof rawBody !== 'string' || !rawBody.trim()) {
      return { ok: false, error: 'Write something first — an empty entry has nothing to keep.' };
    }
    if (rawBody.length > JOURNAL_BODY_MAX) {
      return { ok: false, error: `Entries are capped at ${JOURNAL_BODY_MAX} characters.` };
    }
    value.body = rawBody;
  }

  const flatMeta = {};
  for (const field of JOURNAL_META_FIELDS) {
    if (field in payload) flatMeta[field] = payload[field];
  }
  const rawMeta = 'meta' in payload ? payload.meta : (Object.keys(flatMeta).length ? flatMeta : undefined);
  if (rawMeta !== undefined) {
    const meta = sanitizeJournalMeta(rawMeta);
    if (!meta.ok) return meta;
    Object.assign(value, meta.value);
  }

  if (partial && !('title' in value) && !('body' in value) && !('mood' in value)) {
    return { ok: false, error: 'Nothing to update.' };
  }
  return { ok: true, value };
}

/**
 * True when a Supabase/PostgREST error means "the journal_entries
 * table isn't there yet" (migration not run) — the route then answers
 * with the honest setup-pending state instead of a fake save or a
 * crash. Same detector shape as the Earth 2 chamber routes.
 */
/**
 * True when a Supabase/PostgREST error means "the journal metadata
 * columns aren't there yet" (supabase/journal-meta-columns.sql not
 * run) — the route then retries without the meta fields and answers
 * metaStored:false, so the entry still saves and the page's device
 * copy carries the metadata. Checked BEFORE isMissingTableError,
 * whose message patterns also match missing-column errors.
 */
export function isMissingColumnError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '');
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    /column .* does not exist|could not find the .* column/i.test(msg)
  );
}

export function isMissingTableError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '');
  return code === '42P01' || code === 'PGRST205' || /does not exist|schema cache/i.test(msg);
}

/** Readable local date + time for an entry's automatic timestamp. */
export function formatEntryTimestamp(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return (
    d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) +
    ', ' +
    d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  );
}

/** An entry counts as edited when its update stamp is later than its creation stamp. */
export function entryWasEdited(entry) {
  if (!entry || !entry.created_at || !entry.updated_at) return false;
  return Date.parse(entry.updated_at) > Date.parse(entry.created_at);
}
