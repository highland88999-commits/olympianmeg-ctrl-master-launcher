// app/api/onedrive/search/route.js
// GET /api/onedrive/search -> { ok: true, items: [{ id, name, mimeType, size }] }
// Searches the caller's OneDrive for audio tracks (files AND folders —
// Graph search is recursive). Bounded: one search per audio extension,
// 50 results each, 300 files max, audio mime types only.

export const dynamic = 'force-dynamic';

import { ONEDRIVE_GRAPH_BASE } from '@/lib/onedrive/auth';
import { AUDIO_EXTENSIONS } from '@/lib/music/library';
import {
  getAdminClient,
  getOneDriveClientId,
  getUserFromRequest,
  getAccessToken,
  jsonError,
} from '../_server';

const SEARCH_TOP = 50;
const SEARCH_MAX_RESULTS = 300;

export async function GET(req) {
  if (!getOneDriveClientId()) {
    return jsonError('OneDrive sign-in is not configured yet.', 503);
  }

  const { user, error, status } = await getUserFromRequest(req);
  if (error) return jsonError(error, status);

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
    const seen = new Set();
    const items = [];
    for (const ext of AUDIO_EXTENSIONS) {
      if (items.length >= SEARCH_MAX_RESULTS) break;
      const res = await fetch(
        `${ONEDRIVE_GRAPH_BASE}/me/drive/search(q='${encodeURIComponent(ext)}')?$top=${SEARCH_TOP}&$select=id,name,file,size`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!res.ok) continue;
      const data = await res.json();
      for (const v of (data && data.value) || []) {
        if (!v || !v.id || seen.has(v.id)) continue;
        const mimeType = (v.file && v.file.mimeType) || '';
        if (!mimeType.startsWith('audio/')) continue;
        seen.add(v.id);
        items.push({ id: v.id, name: v.name || '', mimeType, size: Number(v.size) || 0 });
        if (items.length >= SEARCH_MAX_RESULTS) break;
      }
    }
    return Response.json({ ok: true, items });
  } catch {
    return jsonError('Could not search OneDrive.', 500);
  }
}
