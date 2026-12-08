// lib/jupiter1/mines-client.js
// Client fetch helpers for Jupiter 1 helium mine claims (offline mining).
// Same shape as lib/mars2/mines-client.js: pass the Supabase
// access token, fetch with no-store (never serve a stale cached
// GET on Safari). A 503 means the jupiter1-mine-claims SQL has not
// run yet — the caller treats that as "no server record", never
// as an error to show. The device-local copy is the fallback,
// exactly as the Mars 2 mines are. Pure fetch helpers, no React.

async function authed(token, path, body, keepalive = false) {
  const res = await fetch(path, {
    method: body ? 'POST' : 'GET',
    cache: 'no-store',
    keepalive,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 503) return { ok: false, unavailable: true, error: data.error || 'Helium mine claims are not set up yet.' };
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status}).`);
  return data;
}

/**
 * My helium mine claims from the server: [{ plotId, tier, crew, accrued,
 * lastSeenMs }]. [] when unavailable (table not run, signed out,
 * or no claims yet) — the caller merges what it gets and keeps
 * the local copy when it gets nothing.
 */
export async function fetchMyHeliumClaims(token) {
  if (!token) return [];
  const data = await authed(token, '/api/jupiter1/mines');
  if (!data.ok || !Array.isArray(data.claims)) return [];
  return data.claims;
}

/**
 * Save my helium mine claims to the server. { ok:true, saved } on
 * success, { ok:false, unavailable:true } when the table has not
 * run yet. Throws on any other failure so the caller can retry
 * on the next save cycle. `keepalive` is for the hide/unload
 * save — the request outlives the page.
 */
export async function saveMyHeliumClaims(token, claims, keepalive = false) {
  if (!token) return { ok: false, unavailable: true, error: 'Not signed in.' };
  if (!Array.isArray(claims) || claims.length === 0) return { ok: true, saved: 0 };
  return authed(token, '/api/jupiter1/mines', { claims }, keepalive);
}
