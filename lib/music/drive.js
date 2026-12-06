// lib/music/drive.js
// /music — Google Drive, client side.
//
// Drive is an OPTIONAL storage service alongside the Supabase bucket
// (the bucket stays the default when Drive is not connected). The user
// signs in with Google already (Olympus auth); the Drive access comes
// from the Drive flow's own token — the token captured when the user
// tapped the Drive row (see lib/music/google-scopes.js), which needs
// the drive.file scope. The scope is requested in code — connectDrive()
// in app/music/page.jsx passes ONLY drive.file: Google refuses
// drive.file + youtube.readonly in ONE request, so each part signs in
// separately and each flow's token is stored in its own slot (v2,
// Dec 5, 2026 — v1's scope-union param was refused by
// Google on Merlin's phone). The Supabase dashboard has NO scopes
// field for the Google provider (verified in the dashboard Dec 4,
// 2026). The scope is listed on the Google Cloud OAuth consent screen
// (done Dec 4). Until the user signs in with Google again, the Drive
// calls answer 401/403 and the page says exactly that instead of
// failing silently.
//
// The token lives in memory only (read from its sessionStorage slot
// per call), never in localStorage. It lasts about an hour; when it
// expires the calls answer 'unauthorized' and the page asks the user
// to sign in with Google again to reconnect.
//
// Uploads go browser → Google directly (multipart upload). Playback
// fetches the file (alt=media) into an in-memory blob URL — the file
// plays after a short buffer, and nothing is saved on the device.
// Search lists audio files across the whole Drive (Drive queries are
// recursive by nature — no folder walking needed).

export const DRIVE_FOLDER_NAME = 'Olympus Music';
export const DRIVE_FOLDER_KEY = 'olympus:music:drive-folder:v1';
// The Drive scope, requested in code by connectDrive() alone
// (see lib/music/google-scopes.js) — the Supabase dashboard has no
// scopes field, so it cannot be set there.
export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
const DRIVE_AUDIO_QUERY = "mimeType contains 'audio/' and trashed = false";
const DRIVE_SEARCH_PAGE_SIZE = 100;
const DRIVE_SEARCH_MAX_PAGES = 3;

function driveHeaders(token) {
  return { Authorization: `Bearer ${token}` };
}

async function driveJson(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

// Find the "Olympus Music" folder, or null when there is none.
export async function findDriveFolder(token, fetchFn) {
  const doFetch = fetchFn || fetch;
  try {
    if (!token) return null;
    const q = `name = '${DRIVE_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
    const res = await doFetch(
      `${DRIVE_API}/files?q=${encodeURIComponent(q)}&fields=files(id,name)&pageSize=10`,
      { headers: driveHeaders(token) }
    );
    if (res.status === 401 || res.status === 403) return null;
    if (!res.ok) return null;
    const data = await driveJson(res);
    const files = (data && data.files) || [];
    return files.length ? files[0].id : null;
  } catch {
    return null;
  }
}

// The folder id, creating the folder when it does not exist yet.
export async function ensureDriveFolder(token, fetchFn) {
  const doFetch = fetchFn || fetch;
  try {
    const found = await findDriveFolder(token, doFetch);
    if (found) return found;
    const res = await doFetch(`${DRIVE_API}/files`, {
      method: 'POST',
      headers: { ...driveHeaders(token), 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: DRIVE_FOLDER_NAME, mimeType: 'application/vnd.google-apps.folder' }),
    });
    if (!res.ok) return null;
    const data = await driveJson(res);
    return (data && data.id) || null;
  } catch {
    return null;
  }
}

// Upload one audio file into the folder. Returns { status, id } —
// 'unauthorized' when the Drive connection has expired.
export async function uploadDriveFile(file, folderId, token, fetchFn) {
  const doFetch = fetchFn || fetch;
  try {
    if (!token) return { status: 'unauthorized' };
    const metadata = { name: file.name, mimeType: file.type || 'audio/mpeg', parents: folderId ? [folderId] : [] };
    const boundary = `olympus-music-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const metaPart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`;
    const filePartHeader = `--${boundary}\r\nContent-Type: ${file.type || 'application/octet-stream'}\r\n\r\n`;
    const endPart = `\r\n--${boundary}--`;
    const body = new Blob([metaPart, filePartHeader, file, endPart]);
    const res = await doFetch(`${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,name`, {
      method: 'POST',
      headers: { ...driveHeaders(token), 'Content-Type': `multipart/related; boundary=${boundary}` },
      body,
    });
    if (res.status === 401 || res.status === 403) return { status: 'unauthorized' };
    if (!res.ok) return { status: 'unavailable' };
    const data = await driveJson(res);
    if (!data || !data.id) return { status: 'unavailable' };
    return { status: 'ok', id: data.id, name: data.name || file.name };
  } catch {
    return { status: 'unavailable' };
  }
}

// The file's bytes, as a Blob (played from an in-memory object URL —
// nothing is saved on the device). Null when it cannot be read.
export async function fetchDriveFileBlob(fileId, token, fetchFn) {
  const doFetch = fetchFn || fetch;
  try {
    if (!token || !fileId) return null;
    const res = await doFetch(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?alt=media`, {
      headers: driveHeaders(token),
    });
    if (!res.ok) return null;
    return await res.blob();
  } catch {
    return null;
  }
}

// All audio files on the drive (files AND folders — Drive queries search
// the whole drive at once). Bounded: 100 per page, 3 pages max (300
// files). onProgress(foundSoFar) is called after each page.
export async function searchDriveAudio(token, fetchFn, onProgress) {
  const doFetch = fetchFn || fetch;
  try {
    if (!token) return { status: 'unauthorized', items: [] };
    const items = [];
    let pageToken = '';
    for (let page = 0; page < DRIVE_SEARCH_MAX_PAGES; page++) {
      const url =
        `${DRIVE_API}/files?q=${encodeURIComponent(DRIVE_AUDIO_QUERY)}` +
        `&fields=files(id,name,mimeType,size),nextPageToken&pageSize=${DRIVE_SEARCH_PAGE_SIZE}` +
        (pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '');
      const res = await doFetch(url, { headers: driveHeaders(token) });
      if (res.status === 401 || res.status === 403) return { status: 'unauthorized', items };
      if (!res.ok) return { status: 'unavailable', items };
      const data = await driveJson(res);
      for (const f of (data && data.files) || []) {
        items.push({ id: f.id || '', name: f.name || '', mimeType: f.mimeType || '', size: Number(f.size) || 0 });
      }
      if (typeof onProgress === 'function') onProgress(items.length);
      pageToken = (data && data.nextPageToken) || '';
      if (!pageToken) break;
    }
    return { status: 'ok', items };
  } catch {
    return { status: 'unavailable', items: [] };
  }
}

// Trash a file (reversible — Drive trash, not a permanent delete).
export async function trashDriveFile(fileId, token, fetchFn) {
  const doFetch = fetchFn || fetch;
  try {
    if (!token || !fileId) return false;
    const res = await doFetch(`${DRIVE_API}/files/${encodeURIComponent(fileId)}`, {
      method: 'PATCH',
      headers: { ...driveHeaders(token), 'Content-Type': 'application/json' },
      body: JSON.stringify({ trashed: true }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
