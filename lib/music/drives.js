// lib/music/drives.js
// /music — the three drives, one shape.
//
// DRIVE SEARCH (Merlin, Dec 4 ~03:06): once a drive is connected, the
// system searches it — within files AND folders — for audio tracks, and
// populates the library with what it finds. The user then picks SELECT
// ALL or ticks tracks manually; only the selected tracks are added.
// The same flow works for Google Drive, OneDrive, and Dropbox.
//
// Each drive's search returns items in one shape:
//   { id, name, mimeType, size }
// (Google Drive lists by mimeType query, OneDrive searches Graph,
// Dropbox searches files/search_v2 — all recursive by nature, so no
// folder walking is hand-rolled.) This module maps those items to
// library tracks: the file name becomes "Artist - Title" (or a title),
// the source is 'file', and the track carries the drive's file id so
// it streams from that drive. Duplicates are skipped at add time by
// the dedupe rule (lib/music/library.js) — a found track that is
// already in the library never lands twice.

import { makeTrack, trackFromFileName } from './library.js';

export const DRIVE_SEARCH_MAX_RESULTS = 300;

// One search item -> one library track for the given drive.
// drive: 'drive' | 'onedrive' | 'dropbox'.
export function driveSearchItemToTrack(item, drive) {
  if (!item || !item.id) return null;
  const { title, artist } = trackFromFileName(item.name || 'Untitled');
  const track = makeTrack({ title, artist, source: 'file' });
  if (drive === 'drive') track.driveFileId = String(item.id);
  else if (drive === 'onedrive') track.oneDriveFileId = String(item.id);
  else if (drive === 'dropbox') track.dropboxFileId = String(item.id);
  else return null;
  return track;
}

export function driveSearchItemsToTracks(items, drive) {
  const out = [];
  for (const item of items || []) {
    const track = driveSearchItemToTrack(item, drive);
    if (track) out.push(track);
  }
  return out;
}

// The human name for a drive key, used in the search UI + toasts.
export function driveLabel(drive) {
  if (drive === 'drive') return 'Google Drive';
  if (drive === 'onedrive') return 'OneDrive';
  if (drive === 'dropbox') return 'Dropbox';
  return 'Drive';
}
