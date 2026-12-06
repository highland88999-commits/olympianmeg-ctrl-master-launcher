// lib/music/youtube-audio.js
// /music — the YouTube audio-attach resolver (server side).
//
// This lives in lib/ (NOT in the route module) on purpose: a Next.js
// route module may ONLY export route handlers (GET/POST/...) and route
// config — an extra exported helper (pickAudioFormat, the cache
// clearer) fails the build's route type check ("does not match the
// required types of a Next.js Route"). The route at
// app/api/youtube/audio/route.js imports from here and exports only
// its handlers.
//
// What it does: given a YouTube video id, POST to YouTube's Innertube
// player endpoint (the same data the web player uses) and pick the
// best direct audio-stream URL YouTube itself serves for the video.
// STREAMING, not downloading: no file is ever written, stored, or
// re-hosted, and no bytes are proxied — the caller only gets a URL,
// and the phone's own <audio> element plays it straight from
// googlevideo.com.
//
// ToS note (honest, in the record): this fetches YouTube's own player
// response and returns the direct audio-stream URL YouTube itself
// serves. No DRM is circumvented (DRM-protected content has no usable
// adaptive format and falls back to the embed). This is the gray area
// Merlin approved Dec 6 ~08:09 ("Green light it all except wiki").
// It can break if YouTube changes its player response format, and
// YouTube may rate-limit datacenter IPs — both failure modes fall
// back to the embed, never to silence.
//
// No API key, no secret, no cost. SignatureCipher-only formats (no
// direct `url`) are NOT deciphered in v1 — the resolver answers 503
// 'no direct audio stream' and the engine falls back to the embed.

const INNERTUBE_URL = 'https://www.youtube.com/youtubei/v1/player';
const CACHE_MAX_ENTRIES = 200;
const CACHE_TTL_MAX_MS = 4 * 60 * 60 * 1000; // 4 h cap on the URL's own expiry
const CACHE_TTL_DEFAULT_MS = 60 * 60 * 1000; // 1 h when the URL carries no expiry

// In-memory cache keyed by videoId: { audioUrl, mimeType, itag,
// bitrate, expiresAt }. Bounded — the oldest entry goes when full.
const cache = new Map();

export function clearYoutubeAudioCache() {
  cache.clear();
}

// Pick the best AUDIO-ONLY format from an Innertube adaptiveFormats
// list. Prefers audio/mp4 (itag 140/141 — m4a/aac, plays natively in
// Safari's <audio>) by bitrate; falls back to any other audio-only
// format (e.g. audio/webm) and says so honestly via the mimeType.
// Only formats with a direct `url` are picked — signatureCipher-only
// entries are skipped, never deciphered. Returns null when nothing
// usable is there.
export function pickAudioFormat(adaptiveFormats) {
  if (!Array.isArray(adaptiveFormats)) return null;
  const audioOnly = adaptiveFormats.filter((f) => (
    f
    && typeof f.url === 'string'
    && f.url
    && typeof f.mimeType === 'string'
    && f.mimeType.startsWith('audio/')
  ));
  if (!audioOnly.length) return null;
  const mp4 = audioOnly.filter((f) => f.mimeType.startsWith('audio/mp4'));
  const pool = mp4.length ? mp4 : audioOnly;
  let best = null;
  for (const f of pool) {
    const bitrate = Number(f.bitrate) || 0;
    if (!best || bitrate > best.bitrate) {
      best = {
        url: f.url,
        mimeType: f.mimeType.split(';')[0].trim(),
        itag: f.itag,
        bitrate,
      };
    }
  }
  return best;
}

function expiryFromUrl(audioUrl) {
  const now = Date.now();
  try {
    const expire = new URL(audioUrl).searchParams.get('expire');
    const expireMs = expire ? Number(expire) * 1000 : NaN;
    if (Number.isFinite(expireMs) && expireMs > now) {
      return Math.min(expireMs, now + CACHE_TTL_MAX_MS);
    }
  } catch {}
  return now + CACHE_TTL_DEFAULT_MS;
}

function cacheGet(videoId) {
  const hit = cache.get(videoId);
  if (!hit) return null;
  if (!hit.expiresAt || hit.expiresAt <= Date.now()) {
    cache.delete(videoId);
    return null;
  }
  return hit;
}

function cacheSet(videoId, entry) {
  if (cache.size >= CACHE_MAX_ENTRIES) {
    // Evict the oldest entry (Map keeps insertion order).
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(videoId, entry);
}

// Resolve a video id to its attached-audio stream entry, or
// { error, status } on failure. The entry is cached per videoId.
export async function resolveYoutubeAudioStream(videoId) {
  const cached = cacheGet(videoId);
  if (cached) return cached;

  let res;
  try {
    res = await fetch(INNERTUBE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        videoId,
        context: { client: { clientName: 'WEB', clientVersion: '2.20240111.09.00' } },
      }),
    });
  } catch {
    return { error: 'YouTube is unreachable', status: 502 };
  }
  if (!res || !res.ok) {
    return { error: `YouTube is unreachable (HTTP ${res ? res.status : '?'})`, status: 502 };
  }
  let playerResponse;
  try {
    playerResponse = await res.json();
  } catch {
    return { error: 'unexpected response from YouTube', status: 503 };
  }
  const playability = playerResponse && playerResponse.playabilityStatus;
  if (!playability || playability.status !== 'OK') {
    const reason = (playability && (playability.reason || playability.status)) || 'unavailable';
    return { error: `video unavailable: ${reason}`, status: 404 };
  }
  const formats = playerResponse.streamingData && playerResponse.streamingData.adaptiveFormats;
  const picked = pickAudioFormat(formats);
  if (!picked) {
    return { error: 'no direct audio stream', status: 503 };
  }
  const entry = {
    audioUrl: picked.url,
    mimeType: picked.mimeType,
    itag: picked.itag,
    bitrate: picked.bitrate,
    expiresAt: expiryFromUrl(picked.url),
  };
  cacheSet(videoId, entry);
  return entry;
}
