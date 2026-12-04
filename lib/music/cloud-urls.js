// lib/music/cloud-urls.js
// /music — resolve a cloud track to something an <audio> element can
// play. Extracted from app/music/page.jsx (resolveCloudSrc) so the
// /music page AND the site radio (which now plays through the same
// system) share the exact same resolution — one behaviour, not two.
//
// - Bucket / OneDrive / Dropbox give a pre-authenticated URL, which
//   the audio element streams directly.
// - Google Drive needs the Authorization header, which <audio> cannot
//   send, so the file is fetched into an in-memory blob URL — it plays
//   after a short buffer, and nothing is saved on the device.
// - Null when the file cannot be reached (the caller falls through to
//   the next source). Never throws.

import { cloudKind } from '@/lib/music/library';
import { fetchSignedFileUrl } from '@/lib/music/sync';
import { fetchDriveFileBlob } from '@/lib/music/drive';
import { fetchOneDriveDownloadUrl } from '@/lib/music/onedrive';
import { fetchDropboxTempLink } from '@/lib/music/dropbox';

// getBearer: () => Promise<string|null> — the user's Supabase token.
// getDriveToken: () => Promise<string|null> — the Google provider token
// (from the Supabase session). Both are the caller's to wire.
export async function resolveCloudSrc(track, { getBearer, getDriveToken } = {}) {
  const kind = cloudKind(track);
  if (kind === 'bucket') {
    const r = await fetchSignedFileUrl(track.storagePath, getBearer);
    return r.status === 'ok' ? r.url : null;
  }
  if (kind === 'drive') {
    try {
      const token = typeof getDriveToken === 'function' ? await getDriveToken() : null;
      if (!token) return null;
      const blob = await fetchDriveFileBlob(track.driveFileId, token);
      return blob ? URL.createObjectURL(blob) : null;
    } catch {
      return null;
    }
  }
  if (kind === 'onedrive') {
    const r = await fetchOneDriveDownloadUrl(track.oneDriveFileId, getBearer);
    return r.status === 'ok' ? r.url : null;
  }
  if (kind === 'dropbox') {
    const r = await fetchDropboxTempLink(track.dropboxFileId, getBearer);
    return r.status === 'ok' ? r.url : null;
  }
  return null;
}
