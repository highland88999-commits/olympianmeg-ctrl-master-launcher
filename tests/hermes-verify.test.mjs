// tests/hermes-verify.test.mjs
// Headless tests for the Hermes return-trip verify
// (app/api/hermes/verify/route.js, wired into app/hermes/page.jsx):
// the verify logic's offline failure modes, and a tripwire that the
// /hermes page only claims "now live" after a session verifies paid.
// Run: node tests/hermes-verify.test.mjs (from the repo root).
// No browser, no network. The verify route itself is a thin wrapper
// (GET -> approvePaidSession -> NextResponse.json) whose static
// `next/server` import has no node-resolvable export, so the route
// file cannot be imported headlessly at all — the tests below import
// the shared approvePaidSession helper the route calls, which is the
// whole verify logic. The live paid-approval path (Stripe session
// retrieve + Supabase flip) needs real credentials, so it is covered by
// the owed end-to-end proof, not here.
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
register('./alias-loader.mjs', import.meta.url);

delete process.env.STRIPE_SECRET_KEY;

const { approvePaidSession } = await import('../app/api/hermes/_approve.js');

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

// --- Malformed session ids are rejected without touching Stripe ---
{
  const out = await approvePaidSession('not-a-session');
  t('garbage session id -> bad_session_id', out?.ok === false && out?.reason === 'bad_session_id');
}
{
  const out = await approvePaidSession('');
  t('missing session id -> bad_session_id', out?.ok === false && out?.reason === 'bad_session_id');
}
{
  const out = await approvePaidSession('cs_fake_123');
  t('wrong prefix -> bad_session_id', out?.ok === false && out?.reason === 'bad_session_id');
}
{
  const out = await approvePaidSession(null);
  t('null session id -> bad_session_id', out?.ok === false && out?.reason === 'bad_session_id');
}

// --- Well-formed id but no Stripe key: honest not_configured, never a throw ---
{
  const out = await approvePaidSession('cs_test_a1B2c3D4e5F6g7H8i9J0');
  t('well-formed id, no key -> not_configured', out?.ok === false && out?.reason === 'not_configured');
}

// --- Page tripwire: the live banner is gated on verification ---
{
  const src = readFileSync(new URL('../app/hermes/page.jsx', import.meta.url), 'utf8');
  t('page imports the verify helper', src.includes("import { approvePaidSession } from '../api/hermes/_approve.js'"));
  t('page reads session_id from the return URL', src.includes('searchParams?.session_id'));
  t(
    'page verifies before fetching listings (so a just-approved listing renders)',
    src.indexOf('approvePaidSession(sessionId)') !== -1 &&
      src.indexOf('approvePaidSession(sessionId)') < src.indexOf('const listings = await getListings();')
  );
  t('live banner only renders when verified', src.includes("verifyState === 'live'"));
  t('unverified return shows a confirming banner, never "live"', src.includes("verifyState === 'pending'") && src.includes('confirming it now'));
  t('price and term unchanged ($2.00 USD / 12 months)', src.includes('$2.00 USD / 12 months'));
}

console.log(`hermes-verify: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
