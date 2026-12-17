// lib/bug-reports.js
// Pure helpers for the bug-report inbox (app/api/bug-report +
// app/admin/bug-reports). No imports, so node tests load it directly.
//
// Root-cause note (Dec 16 2026, "something went wrong" on the admin
// page): the inbox gated on requireOwner from lib/wallet/server.js,
// which knows ONE Merlin email (olympiannexus@gmail.com) — the same
// single-account lockout ARES hit Dec 15. Signed in on his other
// account, Merlin got a 403, and lib/api-guard.js flattened every
// thrown error (status included) into 500 "Something went wrong.
// Please try again." So the page could only ever show that sentence,
// whatever actually failed. Fixes here + in the route:
//   1. Merlin gate knows BOTH his accounts (ARES pattern below).
//   2. The route answers known failures itself (401/403/400/404/503)
//      with honest plain-English JSON instead of throwing into the
//      guard's flattening. apiGuard stays as last-resort only.
//   3. A missing bug_reports table degrades honestly (code
//      'bug_reports_table_missing') until the staged SQL is run on
//      Merlin's green light — never fake data, never a fake save.

export const BUG_REPORT_STATUSES = Object.freeze(['open', 'in-progress', 'fixed', 'wont-fix']);

// Merlin's own accounts (ARES pattern, lib/ares/server.js Dec 15).
// Env can extend; it can never remove the two built-ins.
export const MERLIN_EMAILS = Object.freeze([
  'olympiannexus@gmail.com',
  'highland88999@gmail.com',
  ...String((typeof process !== 'undefined' && process.env && process.env.BUG_REPORT_OWNER_EMAILS) || '')
    .split(',').map((e) => e.trim().toLowerCase()).filter(Boolean),
]);

export function isMerlinEmail(userOrEmail) {
  const email = String(
    (userOrEmail && typeof userOrEmail === 'object' ? userOrEmail.email : userOrEmail) || '',
  ).toLowerCase().trim();
  return email.length > 0 && MERLIN_EMAILS.includes(email);
}

// PostgREST/Postgres signals that public.bug_reports does not exist
// (migration never run): 42P01 undefined_table, PGRST205 table not in
// schema cache, PGRST204 column not in schema cache.
export function isMissingTableError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  if (code === '42P01' || code === 'PGRST205' || code === 'PGRST204') return true;
  const msg = String(error.message || error.details || '');
  return /relation .*bug_reports.* does not exist|could not find the table .*bug_reports|bug_reports.*schema cache/i.test(msg);
}

export const TABLE_MISSING_CODE = 'bug_reports_table_missing';
export const TABLE_MISSING_MESSAGE =
  'The bug-reports table is not set up in the database yet, so there is nothing to load. ' +
  'The setup SQL is staged (supabase/bug-reports-setup.sql) and runs on Merlin\u2019s green light.';

// One view at a time on the admin page — loading, setup-pending,
// error, empty and list are mutually exclusive, so a spinner can
// never sit on top of an error or an empty state (the old page
// rendered loading + error + stale cards independently).
// phase: 'loading' | 'error' | 'ready'; code: API error code or '';
// count: reports in the current filter.
export function resolveBugReportsView({ phase, code, count } = {}) {
  if (phase === 'loading') return 'loading';
  if (phase === 'error') return code === TABLE_MISSING_CODE ? 'setup' : 'error';
  return count > 0 ? 'list' : 'empty';
}

// Wrap registry for the section (magenta = wrap me; catalogue first,
// coney-island pattern). Every surface renders its fallback colour
// today; returned art at the planned path swaps in with no layout
// change. Package: ~/workspace/your_files/bug-reports-graphics/
// (map CSV + relay, one row per entry here).
const wrap = (id, surface, base, accent, pattern, prompt) => Object.freeze({
  id, surface, base, accent, pattern, prompt,
  planned: `public/textures/bug-reports/${id}.jpg`,
  url: `/textures/bug-reports/${id}.jpg`,
});

export const BUG_REPORT_WRAPS = Object.freeze([
  wrap('inbox-banner', 'Admin inbox header banner', '#0d1226', '#3a86ff', 'panels',
    'Deep navy command-inbox banner, glowing blue circuit traces and small brass gears, calm and tidy, seamless tile, no text'),
  wrap('empty-clean', 'Empty state — no reports', '#0d1f1a', '#34d399', 'plain',
    'Peaceful deep-green night meadow under a clear starry sky, one friendly firefly, calm all-clear mood, no text'),
  wrap('setup-pending', 'Setup-pending state — table not created yet', '#1a1608', '#fbbf24', 'panels',
    'Warm amber workshop bench with an unopened toolbox and a blank blueprint, waiting-to-be-built mood, soft light, no text'),
  wrap('card-panel', 'Report card panel texture', '#0d1226', '#2a3352', 'panels',
    'Very dark navy brushed-metal panel, faint rivets in the corners, subtle and quiet enough to sit behind text, seamless tile, no text'),
  wrap('status-open', 'Status chip — open', '#2a0f14', '#f87171', 'plain',
    'Small round red alert beacon glowing on dark metal, centred, simple icon-like composition, no text'),
  wrap('status-in-progress', 'Status chip — in progress', '#241a08', '#fbbf24', 'plain',
    'Small round amber wrench-and-gear emblem glowing on dark metal, centred, simple icon-like composition, no text'),
  wrap('status-fixed', 'Status chip — fixed', '#0a2018', '#34d399', 'plain',
    'Small round green checkmark seal glowing on dark metal, centred, simple icon-like composition, no text'),
  wrap('status-wont-fix', 'Status chip — wont fix', '#17171c', '#a1a1aa', 'plain',
    'Small round grey archive-box emblem on dark metal, centred, simple icon-like composition, no text'),
]);

export function bugReportWrap(id) {
  return BUG_REPORT_WRAPS.find((w) => w.id === id) || null;
}
