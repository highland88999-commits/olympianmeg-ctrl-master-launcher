// tests/referral-system.test.js
// Headless tests for the plain-English invite page. Run:
// node tests/referral-system.test.js (from repo root). No browser/network.
import { readFileSync } from 'fs';

const src = readFileSync('app/referral-system/page.jsx', 'utf8');
const wraps = readFileSync('lib/referral-system/wraps.js', 'utf8');
const overview = readFileSync('app/api/affiliates/overview/route.js', 'utf8');

let passed = 0;
let failed = 0;
function t(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error(`FAIL: ${name}`); }
}

// --- plain English, no jargon (Merlin Dec 19 2026) ---
t('plain headline', /Invite friends\. Earn when they buy\./.test(src));
t('how it works in 3 steps', /How it works/.test(src) && /Get your link/.test(src) && /Send it to friends/.test(src) && /Earn when they buy/.test(src));
t('no jargon left', !/Command Your Legion|The Architecture|Frictionless|Immersive Brand|Viral Distribution|Conversion rate|Active referrers|Tier|Bronze|Silver|Platinum|Program Status|Operational|Total Network|autonomous|decentralized|ROI|estimator/i.test(src));
t('no levels, said plainly', /No levels/.test(src) && /same rate from day one/.test(src));
t('honest rate: 10% of Olympus cut with example', /10% of Olympus/.test(src) && /keeps \$10 on a sale, you get \$1/.test(src));
t('seller share never touched', /seller or artist always keeps their full share/.test(src));
t('no-cut things pay nothing, no self-earn', /takes no cut at all, and those pay nothing/.test(src) && /cannot earn money\s+from your own buys/.test(src));
t('honest payout: $20 smallest, nothing automatic', /smallest payout is <b>\$20<\/b>/.test(src) && /Nothing is paid out on its own/.test(src));

// --- real wiring: join / link / share / numbers ---
t('loads real numbers from overview', /\/api\/affiliates\/overview/.test(src));
t('join makes a real link', /\/api\/affiliates\/code/.test(src) && /method: 'POST'/.test(src));
t('signed-out state with sign in orb', /signed-out/.test(src) && /Sign in/.test(src) && /concourse=1/.test(src));
t('copy and share link orbs', /Copy link/.test(src) && /Share link/.test(src) && /navigator\.share/.test(src));
t('plain stat labels', /People who joined/.test(src) && /Sales that paid you/.test(src) && /You have earned/.test(src) && /Paid to you so far/.test(src));
t('sales count is exact server-side, not the capped list', /sales_count/.test(src) && /sales_count: salesCount/.test(overview) && /count: 'exact', head: true/.test(overview));
t('error state offers try again', /Try again/.test(src));
t('money page linked', /\/affiliates/.test(src) && /Money page/.test(src));

// --- circle orbs, opaque plates, wraps ---
t('circle orbs with labels beneath', /border-radius: 50%/.test(src) && /rs-orblabel/.test(src));
t('no rectangle buttons', !/rs-btn/.test(src));
t('opaque plates, no backdrop blur ghosting', !/backdrop-filter/.test(src) && /wrapPlate/.test(src));
t('wrap registry has 10 rows', (wraps.match(/planned_path:/g) || []).length === 10);

// --- business sketch kept, in plain words ---
t('example price kept and honest', /\$3,500/.test(src) && /example price/.test(src) && /no checkout/.test(src));
t('plain money checker inputs', /Average sale/.test(src) && /Share you pay your helpers/.test(src) && /How many people buy/.test(src));
t('plain money checker outputs', /You pay your helpers/.test(src) && /Sales they bring in/.test(src) && /You keep/.test(src));
t('checker numbers stay on device', /referral-calc/.test(src) && /never leave this phone/.test(src));
t('copy numbers orb', /Copy numbers/.test(src));

// --- ask form kept, honest states ---
t('ask form exists in plain words', /Ask us to build it/.test(src) && /'Send'/.test(src));
t('inquiry validates before sending', /validateInquiry/.test(src));
t('offline fallback queues on-device and says so plainly',
  /queueInquiry/.test(src) && /Saved on this device/.test(src) && /hasn&apos;t reached us/.test(src));
t('fallback offers an email route', /Open it in your email app/.test(src) && /buildInquiryMailto/.test(src));
const queuedMatch = src.match(/iqState === 'queued' && \(([\s\S]*?)<\/div>\s*\)\}/);
t('queued state never says "sent"', !!queuedMatch && /Saved on this device/.test(queuedMatch[1]) && !/Got it|inquiry sent/i.test(queuedMatch[1]));

// --- audit: no tracking, no secrets ---
t('no telemetry or tracking', !/central_telemetry|ipify|logBrainAction|track_ping|nexus_visitor_id|createClient/.test(src));
t('supabase only session + inquiry insert', /supabase\.from\('referral_inquiries'\)\.insert/.test(src) && !/supabase\.from\('(?!referral_inquiries)/.test(src));
t('no external http(s) URLs', !/https?:\/\//.test(src));
t('no personal contact details', !/stakeme10000|3688852145/.test(src));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
