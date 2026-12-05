// lib/music/track-artwork.js — what shows in a track row's art tile.
// (Merlin, Dec 5 ~04:04–04:05 CST: video thumbnails where the initials
// used to be; audio-only rows get the placeholder graphic, never the
// initial tile.)
//
// The library stores NO thumbnail: youTubeItemToTrack drops the API
// snippet's thumbnails and keeps only title/artist/source/ytId — so the
// thumbnail is derived from the video id (hqdefault always exists;
// maxresdefault does not exist for every video). A stored thumbnail wins
// when a track carries one (future-proofing; nothing stores one today).
// The <img> onError in the page falls back to the placeholder when the
// thumbnail host is unreachable, so an offline row never shows a broken
// tile.

// The house placeholder for audio-only rows (APPROVED by Merlin Dec 5
// ~04:15 CST, ❤️ — the generated graphic: gunmetal tile, molten-gold
// treble clef + eighth notes inlaid like neon, rain, blue neon rim, gold
// flare upward). It supersedes ALL the PNG versions (flat note, shiny
// note, background-video-styled, cinematic). NOT the initial tile.
export const AUDIO_PLACEHOLDER = '/images/music/audio-placeholder.webp';

// The video thumbnail for a YouTube / YouTube Music video id, or null.
export function youTubeThumbnailUrl(ytId) {
  const id = String(ytId || '').trim();
  if (!id) return null;
  return `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;
}

// The art tile source for a track: the video thumbnail for video tracks,
// the placeholder for everything else (audio-only, local files, direct
// links, paid-service tracks with no video).
export function trackArtwork(track) {
  if (!track) return AUDIO_PLACEHOLDER;
  if (typeof track.thumbnail === 'string' && track.thumbnail.trim()) return track.thumbnail.trim();
  if (track.source === 'youtube' || track.source === 'ytmusic') {
    return youTubeThumbnailUrl(track.ytId) || AUDIO_PLACEHOLDER;
  }
  return AUDIO_PLACEHOLDER;
}
