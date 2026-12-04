// app/api/onedrive/file-url/route.js
// GET /api/onedrive/file-url?id=<itemId>
//   -> { ok: true, url }
// A short-lived pre-authenticated download URL for one of the caller's
// own OneDrive files. The browser fetches it into an in-memory blob —
// nothing is saved on the device.

export const dynamic = 'force-dynamic';

import { ONEDRIVE_GRAPH_BASE } from '@/lib/onedrive/auth';
import {
  getAdminClient,
  getOneDriveClientId,
  getUserFromRequest,
  getAccessToken,
  jsonError,
} from '../_server';

export async function GET(req) {
  if (!getOneDriveClientId()) {
    return jsonError('OneDrive sign-in is not configured yet.', 503);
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

  let accessToken;
  try {
    accessToken = await getAccessToken(admin, user);
  } catch (e) {
    return jsonError(e.message || 'OneDrive is not connected for this account.', e.status || 409);
  }

  try {
    const res = await fetch(
      `${ONEDRIVE_GRAPH_BASE}/me/drive/items/${encodeURIComponent(id)}?$select=id,name,@microsoft.graph.downloadUrl`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (res.status === 404) return jsonError('That file is not there any more.', 404);
    if (!res.ok) return jsonError('Could not open that file.', 500);
    const data = await res.json();
    const url = data && data['@microsoft.graph.downloadUrl'];
    if (!url) return jsonError('Could not open that file.', 500);
    return Response.json({ ok: true, url });
  } catch {
    return jsonError('Could not open that file.', 500);
  }
}
