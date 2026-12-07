// lib/blade-runner/player-state-client.js
// Client fetch helpers for the Blade Runner saved state (player last
// spot + parked vehicles). Same shape as lib/mars2/mines-client.js:
// pass the Supabase access token, fetch with no-store (never serve a
// stale cached GET on Safari). A 503 means the br_player_state /
// br_vehicle_state SQL has not run yet — the caller treats that as
// "no server record", never as an error to show. The device-local
// copy is the fallback, exactly as Mars 2's claims are. Pure fetch
// helpers, no React.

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
  if (res.status === 503) return { ok: false, unavailable: true, error: data.error || 'Player state is not set up yet.' };
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status}).`);
  return data;
}

/**
 * My saved state from the server: { player, vehicles } or null when
 * unavailable (table not run, signed out, or nothing saved yet).
 * `player` is { city, x, z, yaw, updatedAt }; `vehicles` is
 * [{ vehicleId, city, x, z, yaw, updatedAt }].
 */
export async function fetchMyPlayerState(token) {
  if (!token) return null;
  const data = await authed(token, '/api/blade-runner/state');
  if (!data.ok) return null;
  return { player: data.player || null, vehicles: Array.isArray(data.vehicles) ? data.vehicles : [] };
}

/**
 * Save my state to the server. { ok:true, saved } on success,
 * { ok:false, unavailable:true } when the tables have not run yet.
 * Throws on any other failure so the caller can retry on the next
 * save cycle. `keepalive` is for the hide/unload save — the request
 * outlives the page.
 */
export async function saveMyPlayerState(token, player, vehicles, keepalive = false) {
  if (!token) return { ok: false, unavailable: true, error: 'Not signed in.' };
  return authed(token, '/api/blade-runner/state', { player, vehicles }, keepalive);
}
