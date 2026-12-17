// tests/bug-reports.test.mjs
// Headless tests for lib/bug-reports.js + source guards on the route/page.
// Run: node tests/bug-reports.test.mjs (from the repo root). No network.
import { readFileSync } from 'node:fs';
import {
  BUG_REPORT_STATUSES, BUG_REPORT_WRAPS, MERLIN_EMAILS,
  isMerlinEmail, isMissingTableError, resolveBugReportsView, bugReportWrap,
  TABLE_MISSING_CODE,
} from '../lib/bug-reports.js';

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

// --- Owner gate: BOTH Merlin accounts (the Dec 16 lockout root cause) ---
t('olympiannexus is Merlin', isMerlinEmail('olympiannexus@gmail.com'));
t('highland88999 is Merlin', isMerlinEmail('highland88999@gmail.com'));
t('case/space-insensitive', isMerlinEmail({ email: '  Highland88999@Gmail.com ' }));
t('stranger is not Merlin', !isMerlinEmail('someone@example.com'));
t('empty is not Merlin', !isMerlinEmail('') && !isMerlinEmail(null) && !isMerlinEmail({}));
t('both built-ins always present', MERLIN_EMAILS.includes('olympiannexus@gmail.com')
  && MERLIN_EMAILS.includes('highland88999@gmail.com'));

// --- Missing-table detection (honest degrade until SQL runs) ---
t('42P01 detected', isMissingTableError({ code: '42P01' }));
t('PGRST205 detected', isMissingTableError({ code: 'PGRST205' }));
t('PGRST204 detected', isMissingTableError({ code: 'PGRST204' }));
t('relation message detected', isMissingTableError({ message: 'relation "public.bug_reports" does not exist' }));
t('schema-cache message detected', isMissingTableError({ message: "Could not find the table 'public.bug_reports' in the schema cache" }));
t('unrelated error not flagged', !isMissingTableError({ code: '23505', message: 'duplicate key' }));
t('null not flagged', !isMissingTableError(null));

// --- One view at a time: loading never overlaps error/empty/list ---
t('loading wins over everything', resolveBugReportsView({ phase: 'loading', code: TABLE_MISSING_CODE, count: 5 }) === 'loading');
t('table-missing is setup, not error/empty', resolveBugReportsView({ phase: 'error', code: TABLE_MISSING_CODE, count: 0 }) === 'setup');
t('other failure is error', resolveBugReportsView({ phase: 'error', code: '', count: 0 }) === 'error');
t('ready + 0 is honest empty', resolveBugReportsView({ phase: 'ready', count: 0 }) === 'empty');
t('ready + rows is list', resolveBugReportsView({ phase: 'ready', count: 3 }) === 'list');

// --- Statuses + wrap registry ---
t('four statuses', BUG_REPORT_STATUSES.join(',') === 'open,in-progress,fixed,wont-fix');
t('wrap per status + banner/empty/setup/card', BUG_REPORT_WRAPS.length === 8
  && BUG_REPORT_STATUSES.every((s) => bugReportWrap(`status-${s}`))
  && ['inbox-banner', 'empty-clean', 'setup-pending', 'card-panel'].every((id) => bugReportWrap(id)));
t('wrap ids unique, planned paths match ids', new Set(BUG_REPORT_WRAPS.map((w) => w.id)).size === BUG_REPORT_WRAPS.length
  && BUG_REPORT_WRAPS.every((w) => w.planned === `public/textures/bug-reports/${w.id}.jpg`
    && w.url === `/textures/bug-reports/${w.id}.jpg` && w.prompt && !/magenta/i.test(w.prompt)));

// --- Source guards: route answers honestly, page has a single view ---
const route = readFileSync(new URL('../app/api/bug-report/route.js', import.meta.url), 'utf8');
t('route no longer uses single-account requireOwner', !route.includes('requireOwner'));
t('route gates on isMerlinEmail', route.includes('isMerlinEmail'));
t('route degrades honestly on missing table', route.includes('isMissingTableError') && route.includes('TABLE_MISSING_CODE'));
t('route never throws known failures into the guard', !/throw new Error/.test(route));
t('PATCH 404s on unknown id instead of fake ok', route.includes("fail(404, 'That report no longer exists.')"));

const page = readFileSync(new URL('../app/admin/bug-reports/page.jsx', import.meta.url), 'utf8');
t('page resolves a single view', page.includes('resolveBugReportsView'));
t('page renders each view exclusively', ['loading', 'setup', 'error', 'empty', 'list']
  .every((v) => page.includes(`view === '${v}'`)));
t('page has no independent loading/error overlap renders', !page.includes('{loading &&') && !page.includes('{error &&'));
t('page carries no hardcoded report rows', !/description:\s*['"]|reporter_email:\s*['"]/.test(page)
  && page.includes('useState([])'));

console.log(`bug-reports: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
