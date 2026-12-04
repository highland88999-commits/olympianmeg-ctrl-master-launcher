// app/api/onedrive/upload-session/route.js
// POST /api/onedrive/upload-session { fileName, sizeBytes }
//   -> { ok: true, uploadUrl }
//
// Mints a pre-authenticated resumable-upload session URL for one audio
// file in the user's "Olympus Music" folder (created when missing). The
// phone PUTs the file straight to Microsoft — the bytes never pass
// through Vercel, and the browser never holds a OneDrive token.
// Mirrors the Supabase signed-upload pattern (mint a URL server-side,
// bytes go direct).

export const dynamic = 'force-dynamic';

import { ONEDRIVE_GRAPH_BASE, ONEDRIVE_FOLDER_NAME } from '@/lib/onedrive/auth';
import { AUDIO_EXT_BY_TYPE } from '@/lib/music/library';
import {
  getAdminClient,
  getOneDriveClientId,
  getUserFromRequest,
  getAccessToken,
  jsonError,
} from '../_server';

const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB per file

async function graph(accessToken, path, init) {
  const res = await fetch(`${ONEDRIVE_GRAPH_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init && init.headers ? init.headers : {}),
    },
  });
  return res;
}

async function ensureMusicFolder(accessToken) {
  const encoded = encodeURIComponent(ONEDRIVE_FOLDER_NAME);
  let res = await graph(accessToken, `/me/drive/root:/${encoded}`);
  if (res.ok) {
    const item = await res.json();
    return item.id;
  }
  if (res.status !== 404) return null;
  res = await graph(accessToken, '/me/drive/root/children', {
    method: 'POST',
    body: JSON.stringify({ name: ONEDRIVE_FOLDER_NAME, folder: {} }),
  });
  if (!res.ok) return null;
  const item = await res.json();
  return item.id || null;
}

export async function POST(req) {
  if (!getOneDriveClientId()) {
    return jsonError('OneDrive sign-in is not configured yet.', 503);
  }

  const { user, error, status } = await getUserFromRequest(req);
  if (error) return jsonError(error, status);

  let body;
  try { body = await req.json(); } catch { body = {}; }
  const fileName = typeof body?.fileName === 'string' ? body.fileName : '';
  const sizeBytes = body?.sizeBytes;
  const ext = String(fileName.split('.').pop() || '').toLowerCase();
  if (!fileName || !Object.values(AUDIO_EXT_BY_TYPE).includes(ext)) {
    return jsonError('Only audio files can be added (MP3, M4A, WAV, OGG, FLAC, AAC).', 400);
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_FILE_BYTES) {
    return jsonError('That file is too large (50 MB limit).', 400);
  }

  let admin;
  try {
    admin = getAdminClient();
  } catch {
    return jsonError('The service is not configured yet.', 503);
  }

  let accessToken;
  try {
    accessToken = await getAccessToken(admin, user);
  } catch (e) {
    return jsonError(e.message || 'OneDrive is not connected for this account.', e.status || 409);
  }

  try {
    const folderId = await ensureMusicFolder(accessToken);
    if (!folderId) {
      return jsonError('Could not open the OneDrive music folder.', 500);
    }
    const res = await graph(
      accessToken,
      `/me/drive/items/${folderId}:/${encodeURIComponent(fileName)}:/createUploadSession`,
      {
        method: 'POST',
        body: JSON.stringify({ item: { '@microsoft.graph.conflictBehavior': 'replace' } }),
      }
    );
    if (!res.ok) {
      return jsonError('Could not start the OneDrive upload.', 500);
    }
    const data = await res.json();
    if (!data || !data.uploadUrl) {
      return jsonError('Could not start the OneDrive upload.', 500);
    }
    return Response.json({ ok: true, uploadUrl: data.uploadUrl });
  } catch {
    return jsonError('Could not start the OneDrive upload.', 500);
  }
}
