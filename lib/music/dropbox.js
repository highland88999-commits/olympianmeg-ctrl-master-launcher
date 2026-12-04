// lib/music/dropbox.js
// /music — Dropbox, client side.
//
// Dropbox is an OPTIONAL storage service alongside the Supabase bucket
// (the bucket stays the default when Dropbox is not connected). The
// refresh token lives SERVER-side (dropbox_tokens, like spotify_tokens).
// Uploads use a SHORT-LIVED access token minted by /api/dropbox/token
// (the same pattern as /api/spotify/token — the browser holds the token
// for minutes, never the refresh token) and go browser → Dropbox
// directly. Playback and search go through server routes that mint a
// temporary link / run the search with the server-held token — the
// browser fetches the file into an in-memory blob, nothing saved.
//
// DASHBOARD STEP (Merlin): in the Dropbox App Console, create a Scoped
// app, set the redirect URI to https://olympusverse.com/api/dropbox/
// callback (and http://localhost:3000/api/dropbox/callback for local
// work), grant files.content.write + files.content.read, and set
// NEXT_PUBLIC_DROPBOX_CLIENT_ID in Vercel (public client + PKCE — no
// secret). Until that is done, /api/dropbox/status answers unconfigured
// and the page says exactly that.

export async function fetchDropboxStatus(getToken) {
  try {
    const token = await getToken();
    if (!token) return { status: 'not-connected' };
    const res = await fetch('/api/dropbox/status', {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.status === 401) return { status: 'not-connected' };
    if (!res.ok) return { status: 'unavailable' };
    const body = await res.json();
    if (body && body.unconfigured) return { status: 'unconfigured' };
    return { status: body && body.connected ? 'connected' : 'not-connected' };
  } catch {
    return { status: 'unavailable' };
  }
}

async function fetchDropboxToken(getToken) {
  const token = await getToken();
  if (!token) return null;
  const res = await fetch('/api/dropbox/token', {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const body = await res.json();
  if (!body || body.connected !== true || typeof body.access_token !== 'string') return null;
  return body.access_token;
}

// A short-lived pre-authenticated download link for one file.
export async function fetchDropboxTempLink(fileId, getToken) {
  try {
    const token = await getToken();
    if (!token) return { status: 'not-connected' };
    const res = await fetch(`/api/dropbox/file-url?id=${encodeURIComponent(fileId)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.status === 401) return { status: 'not-connected' };
    if (!res.ok) return { status: 'unavailable' };
    const body = await res.json();
    if (!body || body.ok !== true || typeof body.url !== 'string' || !body.url) {
      return { status: 'unavailable' };
    }
    return { status: 'ok', url: body.url };
  } catch {
    return { status: 'unavailable' };
  }
}

// Upload one file straight to Dropbox with the short-lived token
// (single-shot upload — audio files fit the 150 MB single-call limit).
export async function uploadDropboxFile(file, getToken) {
  try {
    const accessToken = await fetchDropboxToken(getToken);
    if (!accessToken) return { status: 'not-connected' };
    const res = await fetch('https://content.dropboxapi.com/2/files/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/octet-stream',
        'Dropbox-API-Arg': JSON.stringify({
          path: `/Olympus Music/${file.name}`,
          mode: 'add',
          autorename: true,
          mute: true,
        }),
      },
      body: file,
    });
    if (res.status === 401) return { status: 'not-connected' };
    if (!res.ok) return { status: 'unavailable' };
    const data = await res.json().catch(() => null);
    if (!data || !data.id) return { status: 'unavailable' };
    return { status: 'ok', id: data.id, name: data.name || file.name };
  } catch {
    return { status: 'unavailable' };
  }
}

// Search the drive for audio tracks (server-side search, bounded).
export async function searchDropboxAudio(getToken, onProgress) {
  try {
    const token = await getToken();
    if (!token) return { status: 'not-connected', items: [] };
    const res = await fetch('/api/dropbox/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({}),
      cache: 'no-store',
    });
    if (res.status === 401) return { status: 'not-connected', items: [] };
    if (!res.ok) return { status: 'unavailable', items: [] };
    const body = await res.json();
    const items = Array.isArray(body && body.items) ? body.items : [];
    if (typeof onProgress === 'function') onProgress(items.length);
    return { status: 'ok', items };
  } catch {
    return { status: 'unavailable', items: [] };
  }
}
