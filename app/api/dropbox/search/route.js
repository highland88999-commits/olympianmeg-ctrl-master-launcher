// app/api/dropbox/search/route.js
// POST /api/dropbox/search -> { ok: true, items: [{ id, name, mimeType, size }] }
// Searches the caller's Dropbox for audio tracks (files AND folders —
// files/search_v2 searches the whole Dropbox at once). Bounded: the
// audio-extension filter + 200 results max, audio files only.

export const dynamic = 'force-dynamic';

import { DROPBOX_API_BASE } from '@/lib/dropbox/auth';
import { AUDIO_EXTENSIONS } from '@/lib/music/library';
import {
  getAdminClient,
  getDropboxClientId,
  getUserFromRequest,
  getAccessToken,
  jsonError,
} from '../_server';

const SEARCH_MAX_RESULTS = 200;

export async function POST(req) {
  if (!getDropboxClientId()) {
    return jsonError('Dropbox sign-in is not configured yet.', 503);
  }

  const { user, error, status } = await getUserFromRequest(req);
  if (error) return jsonError(error, status);

  let admin;
  try {
    admin = getAdminClient();
  } catch {
    return jsonError('The service is not configured yet.', 503);
  }

  let access;
  try {
    access = await getAccessToken(admin, user);
  } catch (e) {
    return jsonError(e.message || 'Dropbox is not connected for this account.', e.status || 409);
  }

  try {
    const res = await fetch(`${DROPBOX_API_BASE}/files/search_v2`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${access.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: '',
        options: { file_extensions: AUDIO_EXTENSIONS, max_results: SEARCH_MAX_RESULTS },
      }),
    });
    if (!res.ok) return jsonError('Could not search Dropbox.', 500);
    const data = await res.json();
    const items = [];
    for (const m of (data && data.matches) || []) {
      const meta = m && m.metadata && m.metadata.metadata;
      if (!meta || meta['.tag'] !== 'file' || !meta.id) continue;
      const name = meta.name || '';
      const ext = String(name.split('.').pop() || '').toLowerCase();
      if (!AUDIO_EXTENSIONS.includes(ext)) continue;
      items.push({ id: meta.id, name, mimeType: `audio/${ext}`, size: Number(meta.size) || 0 });
    }
    return Response.json({ ok: true, items });
  } catch {
    return jsonError('Could not search Dropbox.', 500);
  }
}
