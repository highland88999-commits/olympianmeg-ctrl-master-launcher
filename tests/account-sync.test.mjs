// tests/account-sync.test.mjs
// Account sync + journal meta (Dec 20): per-user JSON bundles for
// notepad/calendar/business-services/education/housing/job-board
// (public.user_sync_state behind /api/account-sync) and journal
// mood/weather/tags/photo/stickers account columns with a device
// fallback until supabase/journal-meta-columns.sql runs.
// - pure helpers: allowlist, 512KB cap, union/notes/calendar merges,
//   journal meta sanitising, missing-column detection
// - source pins: SQL shape + RLS, route allowlist/setupRequired,
//   exact sync copy on every wired page, no browser-only claims left
//
// Run: node --test tests/account-sync.test.mjs   (from the repo root)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  ACCOUNT_SYNC_KEYS,
  ACCOUNT_SYNC_MAX_BYTES,
  isAccountSyncKey,
  validateAccountSyncPayload,
  isMissingSyncTableError,
  unionArray,
  mergeSuiteBundle,
  mergeNotes,
  mergeCalendarBundle,
} from '../lib/account-sync.js';
import {
  sanitizeEntryInput,
  sanitizeJournalMeta,
  isMissingColumnError,
  JOURNAL_PHOTO_MAX,
} from '../lib/journal/entries.js';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const read = (p) => readFileSync(join(repo, p), 'utf8');

const EXACT_COPY = 'Saved on this device and synced to your account when signed in.';
const JOURNAL_COPY =
  'Mood, weather, tags, photo and stickers sync to your account when signed in; this device keeps a copy.';

describe('account-sync allowlist + size cap', () => {
  it('allowlist is exactly the wired apps', () => {
    assert.deepEqual([...ACCOUNT_SYNC_KEYS], [
      'notepad', 'calendar', 'business-services', 'education', 'housing', 'job-board', 'guillotine',
    ]);
    for (const key of ACCOUNT_SYNC_KEYS) assert.equal(isAccountSyncKey(key), true);
    for (const key of ['journal', 'resume', '', null, 42, 'NOTEPAD']) {
      assert.equal(isAccountSyncKey(key), false, String(key));
    }
  });

  it('payload must be a plain object within 512KB', () => {
    assert.equal(ACCOUNT_SYNC_MAX_BYTES, 512 * 1024);
    assert.equal(validateAccountSyncPayload('notepad', { notes: [] }).ok, true);
    assert.equal(validateAccountSyncPayload('nope', {}).status, 400);
    assert.equal(validateAccountSyncPayload('notepad', []).ok, false);
    assert.equal(validateAccountSyncPayload('notepad', null).ok, false);
    const big = { blob: 'x'.repeat(ACCOUNT_SYNC_MAX_BYTES) };
    const check = validateAccountSyncPayload('notepad', big);
    assert.equal(check.ok, false);
    assert.equal(check.status, 413);
  });

  it('missing-table detector matches PostgREST/Postgres shapes', () => {
    assert.equal(isMissingSyncTableError({ code: '42P01' }), true);
    assert.equal(isMissingSyncTableError({ code: 'PGRST205' }), true);
    assert.equal(isMissingSyncTableError({ message: 'relation "user_sync_state" does not exist' }), true);
    assert.equal(isMissingSyncTableError({ code: '23505', message: 'duplicate key' }), false);
    assert.equal(isMissingSyncTableError(null), false);
  });
});

describe('merge helpers', () => {
  it('unionArray dedupes ids, entries and primitives, local first', () => {
    assert.deepEqual(unionArray(['a', 'b'], ['b', 'c']), ['a', 'b', 'c']);
    assert.deepEqual(
      unionArray([{ id: 1, v: 'local' }], [{ id: 1, v: 'server' }, { id: 2 }]),
      [{ id: 1, v: 'local' }, { id: 2 }]
    );
    assert.deepEqual(unionArray(null, ['x']), ['x']);
    assert.deepEqual(unionArray(['x'], undefined), ['x']);
  });

  it('mergeSuiteBundle unions arrays and merges checklists deeply', () => {
    const merged = mergeSuiteBundle(
      { shortlist: ['a'], checklists: { r1: { i1: true } } },
      { shortlist: ['b'], compare: ['c'], checklists: { r1: { i2: true }, r2: { i1: true } } }
    );
    assert.deepEqual(merged.shortlist, ['a', 'b']);
    assert.deepEqual(merged.compare, ['c']);
    assert.deepEqual(merged.checklists, { r1: { i1: true, i2: true }, r2: { i1: true } });
  });

  it('mergeNotes: newer updatedAt wins by id, sorted newest first', () => {
    const merged = mergeNotes(
      [{ id: 'a', body: 'local newer', createdAt: 1, updatedAt: 10 }, { id: 'b', body: 'local only', updatedAt: 5 }],
      [{ id: 'a', body: 'server older', createdAt: 1, updatedAt: 3 }, { id: 'c', body: 'server only', updatedAt: 7 }]
    );
    assert.deepEqual(merged.map((n) => n.id), ['a', 'c', 'b']);
    assert.equal(merged[0].body, 'local newer');
    const serverNewer = mergeNotes(
      [{ id: 'a', body: 'local', updatedAt: 2 }],
      [{ id: 'a', body: 'server', updatedAt: 9 }]
    );
    assert.equal(serverNewer[0].body, 'server');
  });

  it('mergeCalendarBundle: newer server stamp wins whole', () => {
    const merged = mergeCalendarBundle(
      { events: { '2026-12-20': [{ id: 'e1' }] }, tasks: {}, prefs: { a: 1 }, updatedAt: 100 },
      { events: { '2026-12-21': [{ id: 'e2' }] }, tasks: {}, prefs: { a: 2 }, updatedAt: 200 }
    );
    assert.deepEqual(Object.keys(merged.events), ['2026-12-21']);
    assert.equal(merged.prefs.a, 2);
    assert.equal(merged.updatedAt, 200);
  });

  it('mergeCalendarBundle: otherwise events/tasks union by id, local prefs stand', () => {
    const merged = mergeCalendarBundle(
      {
        events: { '2026-12-20': [{ id: 'e1' }] },
        tasks: { '2026-12-20': [{ id: 't1' }] },
        prefs: { a: 1 },
        updatedAt: 300,
      },
      {
        events: { '2026-12-20': [{ id: 'e1' }, { id: 'e2' }] },
        tasks: { '2026-12-21': [{ id: 't2' }] },
        prefs: { a: 2 },
        updatedAt: 200,
      }
    );
    assert.deepEqual(merged.events['2026-12-20'].map((e) => e.id), ['e1', 'e2']);
    assert.deepEqual(merged.tasks['2026-12-21'].map((t) => t.id), ['t2']);
    assert.equal(merged.prefs.a, 1);
    assert.equal(merged.updatedAt, 300);
  });
});

describe('journal meta sanitising', () => {
  it('accepts meta on create, sanitised and capped', () => {
    const clean = sanitizeEntryInput({
      title: 'Day',
      body: 'Dear journal',
      meta: {
        mood: ' calm ',
        weather: 'rain',
        tags: ['Family', 'family', ' work ', 42, ''],
        photo: 'data:image/jpeg;base64,abc',
        stickers: Array.from({ length: 30 }, (_, i) => `s${i}`),
      },
    });
    assert.equal(clean.ok, true);
    assert.equal(clean.value.mood, 'calm');
    assert.deepEqual(clean.value.tags, ['family', 'work']);
    assert.equal(clean.value.stickers.length, 20);
    assert.equal(clean.value.photo, 'data:image/jpeg;base64,abc');
  });

  it('partial edit with only meta is a real update; clearing works', () => {
    const clean = sanitizeEntryInput(
      { meta: { mood: null, weather: null, tags: [], photo: null, stickers: [] } },
      { partial: true }
    );
    assert.equal(clean.ok, true);
    assert.equal(clean.value.mood, null);
    assert.deepEqual(clean.value.tags, []);
  });

  it('rejects oversize / non-image photos and non-list tags', () => {
    const big = 'data:image/jpeg;base64,' + 'x'.repeat(JOURNAL_PHOTO_MAX);
    assert.equal(sanitizeJournalMeta({ photo: big }).ok, false);
    assert.equal(sanitizeJournalMeta({ photo: 'https://example.com/x.jpg' }).ok, false);
    assert.equal(sanitizeJournalMeta({ tags: 'family' }).ok, false);
    assert.equal(sanitizeJournalMeta({ mood: 42 }).ok, false);
    assert.equal(sanitizeJournalMeta({ photo: null }).value.photo, null);
  });

  it('missing-column detector is distinct from missing-table', () => {
    assert.equal(isMissingColumnError({ code: '42703' }), true);
    assert.equal(isMissingColumnError({ code: 'PGRST204' }), true);
    assert.equal(
      isMissingColumnError({ message: "Could not find the 'mood' column of 'journal_entries' in the schema cache" }),
      true
    );
    assert.equal(isMissingColumnError({ code: '42P01' }), false);
    assert.equal(isMissingColumnError(null), false);
  });
});

describe('SQL + route pins', () => {
  const syncSql = read('supabase/account-sync.sql');
  const metaSql = read('supabase/journal-meta-columns.sql');
  const syncRoute = read('app/api/account-sync/route.js');
  const journalRoute = read('app/api/journal/route.js');

  it('account-sync.sql: table shape, PK, RLS owner policies, index', () => {
    assert.ok(syncSql.includes('create table if not exists public.user_sync_state'));
    assert.ok(syncSql.includes('references auth.users (id) on delete cascade'));
    assert.ok(syncSql.includes('primary key (user_id, app_key)'));
    assert.ok(syncSql.includes('data       jsonb       not null'));
    assert.ok(syncSql.includes('enable row level security'));
    for (const op of ['select', 'insert', 'update', 'delete']) {
      assert.ok(syncSql.includes(`for ${op}`), op);
    }
    assert.ok(syncSql.includes('auth.uid() = user_id'));
    assert.ok(syncSql.includes('Merlin green-lit Dec 20'));
  });

  it('journal-meta-columns.sql: idempotent columns with defaults', () => {
    for (const col of ['mood', 'weather', 'tags', 'photo', 'stickers']) {
      assert.ok(metaSql.includes(`add column if not exists ${col}`), col);
    }
    assert.ok(metaSql.includes("default '[]'::jsonb"));
    assert.ok(metaSql.includes('Merlin green-lit Dec 20'));
  });

  it('account-sync route: allowlist, auth, upsert, 512KB, setupRequired', () => {
    assert.ok(syncRoute.includes('isAccountSyncKey'));
    assert.ok(syncRoute.includes('getUserFromRequest'));
    assert.ok(syncRoute.includes("onConflict: 'user_id,app_key'"));
    assert.ok(syncRoute.includes('ACCOUNT_SYNC_MAX_BYTES'));
    assert.ok(syncRoute.includes('setupRequired: true'));
    assert.ok(syncRoute.includes(".eq('user_id', user.id)"));
  });

  it('journal route: meta columns, metaStored fallback', () => {
    assert.ok(journalRoute.includes('mood, weather, tags, photo, stickers'));
    assert.ok(journalRoute.includes('metaStored'));
    assert.ok(journalRoute.includes('isMissingColumnError'));
    assert.ok(journalRoute.includes('withoutMeta'));
  });
});

describe('page wiring pins', () => {
  const pages = {
    notepad: read('app/notepad/page.jsx'),
    calendar: read('app/calendar/page.jsx'),
    'business-services': read('app/business-services/page.jsx'),
    education: read('app/education/page.jsx'),
    housing: read('app/housing/page.jsx'),
    'job-board': read('app/job-board/page.jsx'),
  };

  it('every wired page loads + saves its account bundle and carries the exact copy', () => {
    for (const [key, src] of Object.entries(pages)) {
      assert.ok(src.includes(`loadAccountSync("${key}")`) || src.includes(`loadAccountSync('${key}')`), `${key} load`);
      assert.ok(src.includes(`saveAccountSync("${key}"`) || src.includes(`saveAccountSync('${key}'`), `${key} save`);
      assert.ok(src.includes(EXACT_COPY), `${key} exact copy`);
      assert.ok(!/browser only|this browser only|localStorage only|do not sync to an account/i.test(src), `${key} no browser-only claim`);
    }
  });

  it('notepad merges by id; calendar merges by stamp; suites union', () => {
    assert.ok(pages.notepad.includes('mergeNotes'));
    assert.ok(pages.calendar.includes('mergeCalendarBundle'));
    for (const key of ['business-services', 'education', 'housing', 'job-board']) {
      assert.ok(pages[key].includes('mergeSuiteBundle'), key);
      assert.ok(pages[key].includes('pushSyncBundle'), key);
    }
  });

  it('job-board resume stays out of the sync bundle', () => {
    const bundleKeys = pages['job-board'].match(/SYNC_BUNDLE_KEYS = \[([^\]]+)\]/);
    assert.ok(bundleKeys);
    assert.ok(!bundleKeys[1].includes('RESUME'));
  });

  it('journal page sends meta and carries the exact meta copy', () => {
    const journal = read('app/journal/page.jsx');
    assert.ok(journal.includes(JOURNAL_COPY));
    assert.ok(journal.includes('metaStored'));
    assert.ok(!journal.includes('stay on this device; export carries them'));
  });
});
