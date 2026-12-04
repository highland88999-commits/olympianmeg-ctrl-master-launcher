// app/api/dropbox/file-url/route.js
// GET /api/dropbox/file-url?id=<fileId>
//   -> { ok: true, url }
// A short-lived pre-authenticated download link for one of the caller's
// own Dropbox files. The browser fetches it into an in-memory blob —
// nothing is saved on the device.

export const dynamic = 'force-dynamic';

import { DROPBOX_API_BASE } from '@/lib/dropbox/auth';
import {
  getAdminClient,
  getDropboxClientId,
  getUserFromRequest,
  getAccessToken,
  jsonError,
} from '../_server';

export async function GET(req) {
  if (!getDropboxClientId()) {
    return jsonError('Dropbox sign-in is not configured yet.', 503);
  }

  const { user, error, status } = await getUserFromRequest(req);
  if (error) return jsonError(error, status);

  const id = new URL(req.url).searchParams.get('id') || '';
  if (!id) return jsonError('No file was named.', 400);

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
    const res = await fetch(`${DROPBOX_API_BASE}/files/get_temporary_link`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${access.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ path: id }),
    });
    if (res.status === 409) return jsonError('That file is not there any more.', 404);
    if (!res.ok) return jsonError('Could not open that file.', 500);
    const data = await res.json();
    if (!data || !data.link) return jsonError('Could not open that file.', 500);
    return Response.json({ ok: true, url: data.link });
  } catch {
    return jsonError('Could not open that file.', 500);
  }
}
