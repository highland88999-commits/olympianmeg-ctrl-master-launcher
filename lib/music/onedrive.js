// lib/music/onedrive.js
// /music — Microsoft OneDrive, client side.
//
// OneDrive is an OPTIONAL storage service alongside the Supabase bucket
// (the bucket stays the default when OneDrive is not connected). The
// tokens live SERVER-side (onedrive_tokens, like spotify_tokens) — the
// browser never holds a OneDrive token. Uploads go through a
// pre-authenticated upload-session URL minted by /api/onedrive/
// upload-session (the file PUTs straight to Microsoft, never through
// Vercel); playback fetches a short-lived download URL from
// /api/onedrive/file-url and plays it from an in-memory blob — nothing
// is saved on the device.
//
// DASHBOARD STEP (Merlin): in the Azure Portal, App registrations,
// create an app ("Olympus Music"), set the redirect URI to
// https://olympusverse.com/api/onedrive/callback (and
// http://localhost:3000/api/onedrive/callback for local work), grant the
// delegated permissions Files.ReadWrite + offline_access, and set
// NEXT_PUBLIC_ONEDRIVE_CLIENT_ID in Vercel (public client + PKCE — no
// secret). Until that is done, /api/onedrive/status answers
// unconfigured and the page says exactly that.

export async function fetchOneDriveStatus(getToken) {
  try {
    const token = await getToken();
    if (!token) return { status: 'not-connected' };
    const res = await fetch('/api/onedrive/status', {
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

export async function fetchOneDriveDownloadUrl(fileId, getToken) {
  try {
    const token = await getToken();
    if (!token) return { status: 'not-connected' };
    const res = await fetch(`/api/onedrive/file-url?id=${encodeURIComponent(fileId)}`, {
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

// Upload one file: mint an upload session, PUT the bytes straight to
// Microsoft, read the finished item's id back from the final response.
export async function uploadOneDriveFile(file, getToken) {
  try {
    const token = await getToken();
    if (!token) return { status: 'not-connected' };
    const mint = await fetch('/api/onedrive/upload-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ fileName: file.name, sizeBytes: file.size || 0 }),
    });
    if (mint.status === 401) return { status: 'not-connected' };
    if (!mint.ok) {
      const body = await mint.json().catch(() => null);
      const msg = String((body && body.error) || '');
      if (/too large/i.test(msg)) return { status: 'too-large' };
      if (/only audio/i.test(msg)) return { status: 'unsupported' };
      return { status: 'unavailable' };
    }
    const { uploadUrl } = await mint.json();
    if (!uploadUrl) return { status: 'unavailable' };
    const put = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      body: file,
    });
    if (!put.ok) return { status: 'unavailable' };
    const item = await put.json().catch(() => null);
    if (!item || !item.id) return { status: 'unavailable' };
    return { status: 'ok', id: item.id, name: item.name || file.name };
  } catch {
    return { status: 'unavailable' };
  }
}

// Search the drive for audio tracks (server-side Graph search, bounded).
export async function searchOneDriveAudio(getToken, onProgress) {
  try {
    const token = await getToken();
    if (!token) return { status: 'not-connected', items: [] };
    const res = await fetch('/api/onedrive/search', {
      headers: { Authorization: `Bearer ${token}` },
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
