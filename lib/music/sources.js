// lib/music/sources.js
// /music — WHERE A TRACK PLAYS FROM, decided by the system, not the user.
//
// SOURCE SELECTION (Merlin, Dec 4 ~03:08): "Agents handle serving users
// their music from the optimal source, prioritizing paid subscription
// services, and then free ones. No prompt required for selection."
//
// The player resolves every track to an ORDERED list of candidates and
// tries them in order, falling through automatically when one fails.
// The user is never asked to pick a source; the track's source shows
// quietly (the small source label on the track), nothing more.
//
// Priority order:
//   1. device — downloaded to this device. Offline, instant, always first.
//   2. owned — the user's own cloud file (bucket / Google Drive /
//      OneDrive / Dropbox). Full track, background-capable, theirs.
//   3. direct — a direct audio link. Full track through the player.
//   4. paid — a paid subscription's FULL playback. Spotify Premium
//      plays full tracks through the Web Playback SDK
//      (lib/music/spotify-player.js); Apple Music plays full tracks
//      through MusicKit (lib/music/musickit.js). The resolver only
//      offers a paid candidate when the caller says the service is
//      ready — opts.spotifyPremium / opts.appleMusic — and the track
//      carries the service's id (spotifyUri/spotifyId, appleMusicId).
//      The resolver picks the user's primary connected paid service
//      first (the first connected paid service, in onboarding order,
//      that has the track). When a paid candidate fails, the player
//      falls through to the free sources — never a dead end, never a
//      prompt.
//   5. youtube-audio — the direct audio stream for a YouTube / YouTube
//      Music track (app/api/youtube/audio), played through the phone's
//      own <audio> element: full track, background-capable. Above the
//      embed, below paid — paid full tracks still win.
//   6. free — free full playback: the YouTube embed, the SoundCloud embed.
//      Full track, but needs the app open.
//   7. preview — 30-second previews (Spotify, iTunes). Last resort before
//      the anonymous embed fallback; the player says so ("30-second preview").
//   8. spotify-embed — the official Spotify Embed, last of all: it plays
//      a 30-second preview with NO sign-in at all, so the radio never
//      goes silent for a listener with no connected account. Only
//      offered when the track has a spotifyUri; only playable when the
//      host provides the embed controller (the radio does).
//
// A candidate is { kind, ... }: 'device' | 'owned' | 'direct' | 'paid'
// | 'youtube-audio' | 'free' | 'preview' | 'spotify-embed'. 'paid' candidates carry
// { service: 'spotify' | 'apple', uri | appleId }; 'spotify-embed'
// carries { uri }; 'owned' candidates carry the cloud reference (the
// player resolves it to a playable URL); 'free' candidates carry the
// embed details (the player opens the embed box). The resolver is pure
// and headless-testable — it never fetches anything.

export const SOURCE_PRIORITY = ['device', 'owned', 'direct', 'paid', 'youtube-audio', 'free', 'preview', 'spotify-embed'];

// Paid services that COULD serve full playback, in the order the resolver
// prefers them when more than one is connected. Spotify + Apple are
// wired (see above); YouTube Music + Amazon have no in-app full
// playback API, so they never offer a paid candidate — the onboarding
// row says so. The onboarding order is the same order — the user's
// primary paid service is the first connected one.
export const PAID_SERVICES = ['spotify', 'apple', 'ytmusic', 'amazon'];

// The Spotify track id from a spotify:track: URI, or ''.
export function spotifyIdFromUri(uri) {
  if (typeof uri !== 'string') return '';
  const m = uri.match(/^spotify:track:([A-Za-z0-9]{10,})$/);
  return m ? m[1] : '';
}

export function resolveTrackSources(track, opts = {}) {
  if (!track) return [];
  const out = [];
  if (track.localUrl) {
    out.push({ kind: 'device', src: track.localUrl });
  }
  if (track.storagePath) {
    out.push({ kind: 'owned', cloud: 'bucket', ref: track.storagePath });
  } else if (track.driveFileId) {
    out.push({ kind: 'owned', cloud: 'drive', ref: track.driveFileId });
  } else if (track.oneDriveFileId) {
    out.push({ kind: 'owned', cloud: 'onedrive', ref: track.oneDriveFileId });
  } else if (track.dropboxFileId) {
    out.push({ kind: 'owned', cloud: 'dropbox', ref: track.dropboxFileId });
  }
  if (track.url && track.source !== 'file') {
    // A direct candidate is a real audio stream — a plain 'url' track,
    // or a link ending in an audio extension. A YouTube page URL is
    // NOT a direct stream (it plays through the embed, below).
    const isAudioLink = /\.(mp3|m4a|wav|ogg|flac|aac|webm)(\?|#|$)/i.test(track.url);
    if (track.source === 'url' || isAudioLink) {
      out.push({ kind: 'direct', src: track.url });
    }
  }
  // 'paid' slot: full in-app playback from a paid subscription, above
  // the free sources. Only offered when the caller says the service is
  // ready AND the track carries the service's id. Spotify first
  // (onboarding order), then Apple.
  const spotifyUri = typeof track.spotifyUri === 'string' && track.spotifyUri
    ? track.spotifyUri
    : (typeof track.spotifyId === 'string' && track.spotifyId ? `spotify:track:${track.spotifyId}` : '');
  if (opts.spotifyPremium && spotifyUri) {
    out.push({ kind: 'paid', service: 'spotify', uri: spotifyUri });
  }
  if (opts.appleMusic && track.appleMusicId) {
    out.push({ kind: 'paid', service: 'apple', appleId: String(track.appleMusicId) });
  }
  // YouTube / YouTube Music tracks carry the same YouTube video id.
  // First try the attached audio stream (background-capable, through
  // the <audio> element); the embed stays the fallback below.
  if ((track.source === 'youtube' || track.source === 'ytmusic') && track.ytId) {
    out.push({ kind: 'youtube-audio', ytId: track.ytId });
  }
  if ((track.source === 'youtube' || track.source === 'ytmusic') && track.ytId) {
    out.push({ kind: 'free', embed: 'youtube', ytId: track.ytId });
  } else if (track.source === 'soundcloud' && track.url) {
    out.push({ kind: 'free', embed: 'soundcloud', url: track.url });
  }
  if (track.previewUrl) {
    out.push({ kind: 'preview', src: track.previewUrl });
  }
  // Last of all: the official Spotify Embed — a 30-second preview with
  // no sign-in at all. Only when the track has a Spotify URI; only
  // playable when the host provides the embed controller (the radio).
  if (spotifyUri) {
    out.push({ kind: 'spotify-embed', uri: spotifyUri });
  }
  return out;
}

// The quiet source word shown on the track / in the player: where this
// track will play from, in plain words.
export function sourceWord(track) {
  if (!track) return '';
  if (track.localUrl) return 'On device';
  if (track.storagePath) return 'Your library';
  if (track.driveFileId) return 'Google Drive';
  if (track.oneDriveFileId) return 'OneDrive';
  if (track.dropboxFileId) return 'Dropbox';
  if (track.source === 'station') return 'Nexus Radio';
  if ((track.source === 'youtube' || track.source === 'ytmusic') && track.ytId) return 'YouTube';
  if (track.source === 'soundcloud') return 'SoundCloud';
  if (track.previewUrl) return 'Preview';
  if (track.url) return 'Direct link';
  return 'No audio yet';
}
