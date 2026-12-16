// ARES server helpers — Node runtime only. Never import from client components.
import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';
import { hashIp } from './ip.js';
import { ARES_DEFAULTS } from './config.js';
import { labelEvent } from './labels.js';
import { CONSOLE_DESTINATION, SELF_TERMINATE_EVENT } from './self-terminate.js';

let _service = null;
export function serviceClient() {
  if (_service) return _service;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('ARES: Supabase service role is not configured.');
  _service = createClient(url, key, { auth: { persistSession: false } });
  return _service;
}

// Internal-token derivation (trap fix, Dec 1, 2026): the edge
// middleware and the internal routes share one secret header. When the
// dashboard-set ARES_INTERNAL_TOKEN is present it is the token, exactly
// as before. When it was never set, both sides derive the SAME token
// from the deployment's own service key — SHA-256 of a fixed label +
// the key — so the whole internal chain (ingest, trap, trap-check,
// phase1, check) functions with no dashboard action. The service key
// itself never travels: only its hash does, between two routes on the
// same deployment. Anyone who holds the service key already owns the
// database, so deriving from it expands no trust boundary. The edge
// middleware computes the identical digest with Web Crypto
// (crypto.subtle, same label + encoding) — see middleware.ts.
export const INTERNAL_TOKEN_LABEL = 'ares-internal-v1:';

/** The derived internal token for a service key, or null with no key. */
export function deriveInternalToken(serviceKey) {
  const key = String(serviceKey || '');
  if (!key) return null;
  return createHash('sha256').update(INTERNAL_TOKEN_LABEL + key, 'utf8').digest('hex');
}

/** The internal token this deployment uses: env token first, else derived. */
export function resolveInternalToken() {
  if (process.env.ARES_INTERNAL_TOKEN) return process.env.ARES_INTERNAL_TOKEN;
  return deriveInternalToken(process.env.SUPABASE_SERVICE_ROLE_KEY || '');
}

let _anon = null;
function anonClient() {
  if (_anon) return _anon;
  _anon = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false } }
  );
  return _anon;
}

// Dashboard API auth: the browser sends its Supabase access token as
// `Authorization: Bearer <token>`. We verify it; no token, no data.
export async function requireUser(request) {
  const header = request.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  try {
    const { data: { user } } = await anonClient().auth.getUser(token);
    return user || null;
  } catch {
    return null;
  }
}

// Dashboard lock: the ARES console is Merlin's private watchtower.
// Mirrors the Babel Keeper seal — keyed to the same owner email, and the
// email comparison always happens server-side, never in the browser.
export const ARES_OWNER_EMAIL = 'olympiannexus@gmail.com';
// Merlin's own accounts (Dec 15 2026 lockout: signed in on his
// other account, gate only knew one email). Env can extend.
export const ARES_OWNER_EMAILS = Object.freeze([
  ARES_OWNER_EMAIL,
  'highland88999@gmail.com',
  ...String(process.env.ARES_OWNER_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean),
]);

export function isOwnerEmail(user) {
  const email = String(user?.email || '').toLowerCase().trim();
  return email.length > 0 && ARES_OWNER_EMAILS.includes(email);
}

// Owner check for dashboard routes: a valid session is not enough — the
// session must belong to the owner. Returns the user, or null for both
// missing/invalid tokens and non-owner sessions (routes split 401/403
// themselves with requireUser + isOwnerEmail).
export async function requireOwner(request) {
  const user = await requireUser(request);
  if (!user || !isOwnerEmail(user)) return null;
  return user;
}

// Internal routes (ingest/check) are called by our own middleware and
// honeypots, authenticated with a shared secret header. The explicit
// ARES_INTERNAL_TOKEN wins when set; when it was never set, the token
// derived from the deployment's own service key is accepted instead
// (see deriveInternalToken above) — so a missing dashboard value can
// never silently kill the whole internal chain again.
export function checkInternal(request) {
  const presented = request.headers.get('x-ares-internal');
  if (!presented) return false;
  const expected = process.env.ARES_INTERNAL_TOKEN;
  if (expected) return presented === expected;
  const derived = deriveInternalToken(process.env.SUPABASE_SERVICE_ROLE_KEY || '');
  if (!derived) return false;
  return presented === derived;
}

// Settings with a short in-memory cache (30s) so hot paths stay fast.
let _settingsCache = null;
let _settingsAt = 0;
export function invalidateSettingsCache() {
  _settingsCache = null;
  _settingsAt = 0;
}
export async function getSettings() {
  const now = Date.now();
  if (_settingsCache && now - _settingsAt < 30_000) return _settingsCache;
  const merged = { ...ARES_DEFAULTS };
  try {
    const { data } = await serviceClient().from('ares_settings').select('key, value');
    for (const row of data || []) {
      if (row.key === 'sentinel_enabled') merged.sentinelEnabled = row.value === true || row.value === 'true';
      if (row.key === 'phalanx_enabled') merged.phalanxEnabled = row.value === true || row.value === 'true';
      // Phase 1 kill switch (dashboard-toggleable). The value is a
      // boolean-ish setting like the other toggles.
      if (row.key === 'phase1_kill_switch') merged.killSwitch = row.value === true || row.value === 'true';
    }
  } catch {
    // DB unreachable: fall back to env/defaults rather than failing open.
  }
  const env = process.env;
  if (env.ARES_SENTINEL_ENABLED !== undefined)
    merged.sentinelEnabled = env.ARES_SENTINEL_ENABLED === '1' || env.ARES_SENTINEL_ENABLED === 'true';
  if (env.ARES_PHALANX_ENABLED !== undefined)
    merged.phalanxEnabled = env.ARES_PHALANX_ENABLED === '1' || env.ARES_PHALANX_ENABLED === 'true';
  // Env forces the kill switch ON; it never forces it off — the
  // dashboard (or an unset env) is the only way back to Phase 1 live.
  if (env.ARES_PHASE1_KILL_SWITCH === '1' || env.ARES_PHASE1_KILL_SWITCH === 'true')
    merged.killSwitch = true;
  _settingsCache = merged;
  _settingsAt = now;
  return merged;
}

const STRIKE_TYPES = new Set(['honeypot_hit', 'bot_blocked', 'scanner_path']);

export function hashVisitorIp(ip) {
  return hashIp(ip, process.env.ARES_IP_SALT || '');
}

// Write one evidence event. For strike-worthy events, count strikes and
// apply a temporary ban when the threshold is crossed (Phalanx).
//
// Learning pipeline: when the caller supplies ml ({ features,
// feature_version }), the event is labeled (threat_class, confidence,
// agent_source) and the whole bundle is stored under details.ares_ml.
// Until the final consolidated SQL adds real columns, the JSONB details
// column carries the training payload — no schema change needed today.
export async function logEvent({ ip, eventType, path = null, userAgent = null, details = {}, ml = null }) {
  const settings = await getSettings();
  if (!settings.sentinelEnabled) return { logged: false, reason: 'sentinel-disabled' };
  const ipHash = hashVisitorIp(ip);
  const enriched = { ...(details || {}) };
  if (ml && Array.isArray(ml.features)) {
    enriched.ares_ml = {
      feature_version: ml.feature_version,
      features: ml.features,
      ...labelEvent({ eventType }),
    };
  }
  const db = serviceClient();
  const { error } = await db.from('ares_events').insert([{
    ip_hash: ipHash,
    event_type: eventType,
    path,
    user_agent: userAgent ? String(userAgent).slice(0, 300) : null,
    details: enriched,
  }]);
  if (error) return { logged: false, reason: 'db-error' };

  let banned = false;
  if (settings.phalanxEnabled && STRIKE_TYPES.has(eventType)) {
    banned = await applyStrike(db, ipHash, settings, eventType);
  }
  return { logged: true, ipHash, banned };
}

// ARES scout doctrine (Merlin, Nov 15 ~00:49): a captured agent sends
// ONE report home to command, then terminates itself. This is the
// production report sink for the self-terminate protocol — it goes
// through the existing console logEvent path (ares_events), never to a
// trap and never to an external address. Reports from any other
// destination are refused. The ip is a fixed sentinel label, not a
// visitor address — a captured agent has no visitor IP to hash, and no
// real address is ever attached to this report.
export async function reportAgentSelfTerminate(report) {
  if (!report || report.destination !== CONSOLE_DESTINATION) {
    return { logged: false, reason: 'wrong-destination' };
  }
  return logEvent({
    ip: 'agent-self-terminate',
    eventType: SELF_TERMINATE_EVENT,
    path: null,
    userAgent: null,
    details: {
      agent: report.agentId,
      agent_name: report.agentName,
      reason: report.reason,
      signals: Array.isArray(report.signals) ? report.signals : [],
      host: report.host || 'unknown',
      feature_summary: report.featureSummary || null,
    },
  });
}

async function applyStrike(db, ipHash, settings, eventType) {
  const { data: existing } = await db
    .from('ares_blocks')
    .select('strikes, expires_at')
    .eq('ip_hash', ipHash)
    .single();

  const strikes = (existing?.strikes || 0) + 1;
  const shouldBan = strikes >= settings.strikesBeforeBan;
  const expiresAt = shouldBan
    ? new Date(Date.now() + settings.banMinutes * 60_000).toISOString()
    : new Date(Date.now() + 24 * 3600_000).toISOString(); // watchlist row

  await db.from('ares_blocks').upsert([{
    ip_hash: ipHash,
    reason: shouldBan ? `Auto-ban: ${strikes} strikes (last: ${eventType})` : `Watching: ${strikes} strike(s)`,
    strikes,
    expires_at: expiresAt,
  }], { onConflict: 'ip_hash' });
  return shouldBan;
}

export async function isBlocked(ip) {
  const ipHash = hashVisitorIp(ip);
  const { data } = await serviceClient()
    .from('ares_blocks')
    .select('reason, expires_at, strikes')
    .eq('ip_hash', ipHash)
    .single();
  if (!data) return { blocked: false };
  if (new Date(data.expires_at).getTime() < Date.now()) return { blocked: false };
  // Only treat it as a ban when strikes hit the threshold; below that it
  // is just a watchlist entry.
  const settings = await getSettings();
  if ((data.strikes || 0) < settings.strikesBeforeBan) return { blocked: false };
  return { blocked: true, reason: data.reason, expiresAt: data.expires_at };
}
