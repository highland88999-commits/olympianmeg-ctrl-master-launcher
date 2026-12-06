// tests/music-audio-attach.test.mjs — /music YouTube audio attach (node, no browser).
// Run: node --test tests/music-audio-attach.test.mjs (from the repo root).
//
// Pins (Merlin, Dec 6 2026 — the second imperfect part of the Dec 6 push:
// "/music YouTube tracks still don't play in the background"):
//  - the resolver offers 'youtube-audio' (the direct audio stream) after
//    paid and before the 'free' YouTube embed, for youtube + ytmusic tracks;
//  - the route picks the best audio-only format (audio/mp4 first, by
//    bitrate) and answers honestly when there is none;
//  - the engine plays attached audio through the <audio> element
//    (background + lock-screen controls) and falls through to the embed
//    whenever the attach is missing, fails, or errors;
//  - the G4 boundary prefetch warms the NEXT track's attached audio the
//    same way it warms owned URLs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
register(new URL('./test-loader.mjs', import.meta.url));
const { createPlaybackEngine } = await import('../lib/music/playback.js');
const { makeTrack } = await import('../lib/music/library.js');
const { resolveTrackSources, SOURCE_PRIORITY } = await import('../lib/music/sources.js');
const { GET, POST } = await import('../app/api/youtube/audio/route.js');
const { pickAudioFormat, clearYoutubeAudioCache } = await import('../lib/music/youtube-audio.js');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class FakeAudio {
  constructor() {
    this.src = '';
    this.paused = true;
    this.currentTime = 0;
    this.duration = 120;
    this.volume = 1;
    this.playbackRate = 1;
    this.preload = '';
    this.loop = false;
    this.listeners = {};
    this.playCalls = 0;
  }
  addEventListener(type, fn) {
    (this.listeners[type] ||= []).push(fn);
  }
  removeEventListener(type, fn) {
    this.listeners[type] = (this.listeners[type] || []).filter((f) => f !== fn);
  }
  emit(type) {
    for (const fn of this.listeners[type] || []) fn();
  }
  async play() {
    this.playCalls += 1;
    this.paused = false;
    this.emit('play');
  }
  pause() {
    this.paused = true;
    this.emit('pause');
  }
}

function makeEngine(t, opts = {}) {
  const audio = new FakeAudio();
  const states = [];
  const notes = [];
  const embeds = [];
  const errors = [];
  const ended = [];
  const engine = createPlaybackEngine({
    createAudio: () => audio,
    capabilities: () => ({ spotifyPremium: false, appleMusic: false }),
    onState: (s) => states.push(s),
    onNote: (n) => notes.push(n),
    onEmbed: (e) => embeds.push(e),
    onError: (m) => errors.push(m),
    onEnded: (track) => ended.push(track),
    ...(opts.extra || {}),
  });
  t.after(() => engine.destroy());
  return { engine, audio, states, notes, embeds, errors, ended };
}

function ytTrack(ytId = 'dQw4w9WgXcQ') {
  return makeTrack({ title: 'Y', artist: 'B', source: 'youtube', ytId });
}

// --- sources: the youtube-audio candidate -------------------------------------

test('SOURCE_PRIORITY puts youtube-audio between paid and free', () => {
  assert.deepEqual(SOURCE_PRIORITY, ['device', 'owned', 'direct', 'paid', 'youtube-audio', 'free', 'preview', 'spotify-embed']);
});

test('a YouTube track offers attached audio before the free embed', () => {
  const out = resolveTrackSources(ytTrack());
  assert.deepEqual(out.map((c) => c.kind), ['youtube-audio', 'free']);
  assert.equal(out[0].ytId, 'dQw4w9WgXcQ');
  assert.equal(out[1].embed, 'youtube');
  assert.equal(out[1].ytId, 'dQw4w9WgXcQ');
});

test('a YouTube Music track offers attached audio before the free embed too', () => {
  const t = makeTrack({ title: 'Y', artist: 'B', source: 'ytmusic', ytId: 'dQw4w9WgXcQ' });
  assert.deepEqual(resolveTrackSources(t).map((c) => c.kind), ['youtube-audio', 'free']);
});

test('a paid track still wins over attached YouTube audio', () => {
  const t = {
    ...makeTrack({ title: 'Y', artist: 'B', source: 'youtube', ytId: 'dQw4w9WgXcQ', spotifyUri: 'spotify:track:12ZkaSkfGUpfsKujyiq1YK' }),
    previewUrl: 'https://x/preview.m4a',
  };
  const out = resolveTrackSources(t, { spotifyPremium: true });
  assert.deepEqual(out.map((c) => c.kind), ['paid', 'youtube-audio', 'free', 'preview', 'spotify-embed']);
  assert.equal(out[0].service, 'spotify');
});

test('no youtube-audio candidate without a ytId', () => {
  const t = makeTrack({ title: 'Y', artist: 'B', source: 'youtube' });
  assert.deepEqual(resolveTrackSources(t), []);
  const sc = makeTrack({ title: 'S', artist: 'B', source: 'soundcloud', url: 'https://soundcloud.com/x/a' });
  assert.deepEqual(resolveTrackSources(sc).map((c) => c.kind), ['free']);
});

// --- route: the format picker ---------------------------------------------------

function fmt(mimeType, bitrate, itag, url) {
  return { mimeType, bitrate, itag, url: url || `https://rr1.googlevideo.com/videoplayback?expire=1893456000&itag=${itag}` };
}

test('picker: best audio/mp4 by bitrate wins over webm, even a faster webm', () => {
  const picked = pickAudioFormat([
    fmt('audio/webm; codecs="opus"', 160000, 251),
    fmt('audio/mp4; codecs="mp4a.40.2"', 128000, 140),
    fmt('audio/mp4; codecs="mp4a.40.2"', 256000, 141),
    fmt('video/mp4; codecs="avc1.64001F, mp4a.40.2"', 2000000, 22),
  ]);
  assert.equal(picked.itag, 141);
  assert.equal(picked.mimeType, 'audio/mp4');
  assert.equal(picked.bitrate, 256000);
});

test('picker: webm-only falls back honestly and says webm', () => {
  const picked = pickAudioFormat([
    fmt('audio/webm; codecs="opus"', 160000, 251),
    fmt('audio/webm; codecs="opus"', 128000, 250),
  ]);
  assert.equal(picked.itag, 251);
  assert.equal(picked.mimeType, 'audio/webm');
});

test('picker: signatureCipher-only formats are not picked (no decipher in v1)', () => {
  const picked = pickAudioFormat([
    { mimeType: 'audio/mp4; codecs="mp4a.40.2"', bitrate: 128000, itag: 140, signatureCipher: 's=abc&url=https://x' },
    { mimeType: 'audio/webm; codecs="opus"', bitrate: 160000, itag: 251, signatureCipher: 's=abc&url=https://x' },
  ]);
  assert.equal(picked, null);
});

test('picker: no audio-only formats, or no list at all, is null', () => {
  assert.equal(pickAudioFormat([{ mimeType: 'video/mp4', bitrate: 1000, itag: 22, url: 'https://x/v.mp4' }]), null);
  assert.equal(pickAudioFormat([]), null);
  assert.equal(pickAudioFormat(null), null);
  assert.equal(pickAudioFormat(undefined), null);
});

// --- route: the handler with a stubbed fetch ------------------------------------

function stubInnertube(t, playerResponse, { ok = true, status = 200, throws = null } = {}) {
  const calls = [];
  const prevFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    if (throws) throw throws;
    return {
      ok,
      status,
      json: async () => playerResponse,
    };
  };
  t.after(() => { globalThis.fetch = prevFetch; });
  return calls;
}

function innertubeOk(formats, playability = { status: 'OK' }) {
  return { playabilityStatus: playability, streamingData: { adaptiveFormats: formats } };
}

test('route: Innertube success returns the audio URL with its expiry', async (t) => {
  clearYoutubeAudioCache();
  const expireAt = Math.floor(Date.now() / 1000) + 3600;
  stubInnertube(t, innertubeOk([
    fmt('audio/webm; codecs="opus"', 160000, 251, `https://rr1.googlevideo.com/videoplayback?expire=${expireAt}&itag=251`),
    fmt('audio/mp4; codecs="mp4a.40.2"', 128000, 140, `https://rr1.googlevideo.com/videoplayback?expire=${expireAt}&itag=140`),
  ]));
  const res = await POST({ json: async () => ({ videoId: 'dQw4w9WgXcQ' }), url: 'http://localhost/api/youtube/audio' });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.itag, 140);
  assert.equal(data.mimeType, 'audio/mp4');
  assert.equal(data.bitrate, 128000);
  assert.ok(data.audioUrl.includes('itag=140'), 'the returned URL is the picked format');
  assert.ok(data.expiresAt > Date.now() && data.expiresAt <= Date.now() + 4 * 60 * 60 * 1000, 'expiry is the URL expiry, capped at 4 h');
});

test('route: the second call for the same video uses the cache, no second fetch', async (t) => {
  clearYoutubeAudioCache();
  const calls = stubInnertube(t, innertubeOk([fmt('audio/mp4; codecs="mp4a.40.2"', 128000, 140)]));
  const req = () => ({ json: async () => ({ videoId: 'dQw4w9WgXcQ' }), url: 'http://localhost/api/youtube/audio' });
  assert.equal((await POST(req())).status, 200);
  assert.equal((await POST(req())).status, 200);
  assert.equal(calls.length, 1, 'the cache served the second call');
});

test('route: GET ?v= works the same as POST', async (t) => {
  clearYoutubeAudioCache();
  stubInnertube(t, innertubeOk([fmt('audio/mp4; codecs="mp4a.40.2"', 128000, 140)]));
  const res = await GET({ url: 'http://localhost/api/youtube/audio?v=dQw4w9WgXcQ' });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).itag, 140);
});

test('route: playability failure is an honest 404, never a stream', async (t) => {
  clearYoutubeAudioCache();
  stubInnertube(t, innertubeOk([], { status: 'LOGIN_REQUIRED', reason: 'Sign in to confirm your age' }));
  const res = await POST({ json: async () => ({ videoId: 'dQw4w9WgXcQ' }), url: 'http://localhost/api/youtube/audio' });
  assert.equal(res.status, 404);
  assert.match((await res.json()).error, /video unavailable/);
});

test('route: signatureCipher-only is an honest 503, the engine falls back', async (t) => {
  clearYoutubeAudioCache();
  stubInnertube(t, innertubeOk([
    { mimeType: 'audio/mp4; codecs="mp4a.40.2"', bitrate: 128000, itag: 140, signatureCipher: 's=abc&url=https://x' },
  ]));
  const res = await POST({ json: async () => ({ videoId: 'dQw4w9WgXcQ' }), url: 'http://localhost/api/youtube/audio' });
  assert.equal(res.status, 503);
  assert.match((await res.json()).error, /no direct audio stream/);
});

test('route: YouTube unreachable is a 502', async (t) => {
  clearYoutubeAudioCache();
  stubInnertube(t, null, { throws: new Error('fetch failed') });
  const res = await POST({ json: async () => ({ videoId: 'dQw4w9WgXcQ' }), url: 'http://localhost/api/youtube/audio' });
  assert.equal(res.status, 502);
  assert.match((await res.json()).error, /unreachable/);
});

test('route: a missing or malformed videoId is a 400', async (t) => {
  clearYoutubeAudioCache();
  const bad = await POST({ json: async () => ({ videoId: 'v1' }), url: 'http://localhost/api/youtube/audio' });
  assert.equal(bad.status, 400);
  const missing = await POST({ json: async () => ({}), url: 'http://localhost/api/youtube/audio' });
  assert.equal(missing.status, 400);
});

// --- engine: attached audio plays through the element ----------------------------

test('engine: youtube-audio resolves and plays through the audio element', async (t) => {
  const calls = [];
  const { engine, audio, states, notes } = makeEngine(t, {
    extra: {
      resolveYoutubeAudio: async (ytId) => {
        calls.push(ytId);
        return { src: `https://rr1.googlevideo.com/${ytId}.m4a`, mimeType: 'audio/mp4' };
      },
    },
  });
  await engine.playTrack(ytTrack());
  assert.deepEqual(calls, ['dQw4w9WgXcQ']);
  assert.equal(audio.src, 'https://rr1.googlevideo.com/dQw4w9WgXcQ.m4a');
  assert.equal(audio.paused, false);
  assert.equal(states[states.length - 1].candidate.kind, 'youtube-audio');
  assert.ok(notes.some((n) => /Background & lock-screen controls on/.test(n)), 'the background note shows');
});

test('engine: null from resolveYoutubeAudio falls through to the embed', async (t) => {
  const { engine, audio, states, embeds } = makeEngine(t, {
    extra: { resolveYoutubeAudio: async () => null },
  });
  await engine.playTrack(ytTrack());
  assert.equal(audio.playCalls, 0, 'the element never played');
  assert.ok(embeds.some((e) => e.kind === 'youtube' && e.id === 'dQw4w9WgXcQ'), 'the embed opened instead');
  assert.equal(states[states.length - 1].candidate.kind, 'free');
  assert.equal(states[states.length - 1].playing, true);
});

test('engine: no resolveYoutubeAudio at all falls through immediately, never hangs', async (t) => {
  const { engine, audio, embeds } = makeEngine(t);
  await engine.playTrack(ytTrack());
  assert.equal(audio.playCalls, 0);
  assert.ok(embeds.some((e) => e.kind === 'youtube' && e.id === 'dQw4w9WgXcQ'));
});

test('engine: an audio error on attached audio falls through to the embed', async (t) => {
  const { engine, audio, embeds } = makeEngine(t, {
    extra: {
      resolveYoutubeAudio: async (ytId) => ({ src: `https://rr1.googlevideo.com/${ytId}.m4a`, mimeType: 'audio/mp4' }),
    },
  });
  await engine.playTrack(ytTrack());
  assert.equal(audio.paused, false);
  audio.emit('error');
  assert.ok(embeds.some((e) => e.kind === 'youtube' && e.id === 'dQw4w9WgXcQ'), 'the error fell through to the embed');
});

test('engine: the loop-wrap watch treats youtube-audio as an audio kind (boundary advance)', async (t) => {
  const { engine, audio, ended } = makeEngine(t, {
    extra: {
      resolveYoutubeAudio: async (ytId) => ({ src: `https://rr1.googlevideo.com/${ytId}.m4a`, mimeType: 'audio/mp4' }),
    },
  });
  await engine.playTrack(ytTrack());
  audio.duration = 120;
  audio.currentTime = 100;
  audio.emit('timeupdate');
  assert.equal(ended.length, 0, 'no advance mid-track');
  // The loop wrap: the element jumps back near 0 after running to the end.
  audio.currentTime = 0.5;
  audio.emit('timeupdate');
  assert.equal(ended.length, 1, 'the wrap advanced to the next track');
  assert.equal(ended[0].ytId, 'dQw4w9WgXcQ');
});

// --- engine: G4 prefetch for attached audio ----------------------------------------

test('engine: past 80% the next track\'s attached audio prefetches once, and plays from it', async (t) => {
  const current = ytTrack('dQw4w9WgXcQ');
  const next = ytTrack('9bZkp7q19f0');
  const calls = [];
  const { engine, audio } = makeEngine(t, {
    extra: {
      peekNextTrack: () => next,
      resolveYoutubeAudio: async (ytId) => {
        calls.push(ytId);
        await sleep(10);
        return { src: `https://rr1.googlevideo.com/${ytId}.m4a`, mimeType: 'audio/mp4' };
      },
    },
  });
  await engine.playTrack(current);
  assert.deepEqual(calls, ['dQw4w9WgXcQ'], 'only the current track resolved at start');
  audio.currentTime = 102;
  audio.emit('timeupdate');
  audio.currentTime = 105;
  audio.emit('timeupdate');
  audio.currentTime = 108;
  audio.emit('timeupdate');
  await sleep(100);
  assert.deepEqual(calls, ['dQw4w9WgXcQ', '9bZkp7q19f0'], 'the next track resolved once, however many ticks pass 80%');
  await engine.playTrack(next);
  assert.deepEqual(calls, ['dQw4w9WgXcQ', '9bZkp7q19f0'], 'playTrack(next) did not resolve again');
  assert.equal(audio.src, 'https://rr1.googlevideo.com/9bZkp7q19f0.m4a', 'the prefetched URL is what plays');
});

test('engine: a stale youtube-audio prefetch is discarded when a different track plays', async (t) => {
  const current = ytTrack('dQw4w9WgXcQ');
  const next = ytTrack('9bZkp7q19f0');
  const other = ytTrack('kJQP7kiw5Fk');
  const calls = [];
  const { engine, audio } = makeEngine(t, {
    extra: {
      peekNextTrack: () => next,
      resolveYoutubeAudio: async (ytId) => {
        calls.push(ytId);
        return { src: `https://rr1.googlevideo.com/${ytId}.m4a`, mimeType: 'audio/mp4' };
      },
    },
  });
  await engine.playTrack(current);
  audio.currentTime = 102;
  audio.emit('timeupdate');
  await sleep(100);
  assert.deepEqual(calls, ['dQw4w9WgXcQ', '9bZkp7q19f0'], 'B prefetched at 85%');
  await engine.playTrack(other);
  assert.deepEqual(calls, ['dQw4w9WgXcQ', '9bZkp7q19f0', 'kJQP7kiw5Fk'], 'C resolved fresh — the stale prefetch was not used');
  assert.equal(audio.src, 'https://rr1.googlevideo.com/kJQP7kiw5Fk.m4a');
  await engine.playTrack(next);
  assert.deepEqual(calls, ['dQw4w9WgXcQ', '9bZkp7q19f0', 'kJQP7kiw5Fk', '9bZkp7q19f0'], 'B resolved again after its prefetch was discarded');
});

test('engine: stop() clears the youtube-audio prefetch', async (t) => {
  const current = ytTrack('dQw4w9WgXcQ');
  const next = ytTrack('9bZkp7q19f0');
  const calls = [];
  const { engine, audio } = makeEngine(t, {
    extra: {
      peekNextTrack: () => next,
      resolveYoutubeAudio: async (ytId) => {
        calls.push(ytId);
        return { src: `https://rr1.googlevideo.com/${ytId}.m4a`, mimeType: 'audio/mp4' };
      },
    },
  });
  await engine.playTrack(current);
  audio.currentTime = 102;
  audio.emit('timeupdate');
  await sleep(100);
  assert.deepEqual(calls, ['dQw4w9WgXcQ', '9bZkp7q19f0']);
  engine.stop();
  await engine.playTrack(next);
  assert.deepEqual(calls, ['dQw4w9WgXcQ', '9bZkp7q19f0', '9bZkp7q19f0'], 'the stopped prefetch is gone — B resolves fresh');
});

// --- page: the callback is wired ---------------------------------------------------

test('page: the engine gets resolveYoutubeAudio with a session cache over POST /api/youtube/audio', () => {
  const src = readFileSync(new URL('../app/music/page.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('resolveYoutubeAudio:'), 'page does not pass resolveYoutubeAudio to the engine');
  const start = src.indexOf('resolveYoutubeAudio:');
  const slice = src.slice(start, start + 1400);
  assert.ok(slice.includes("fetch('/api/youtube/audio'"), 'the callback does not POST /api/youtube/audio');
  assert.ok(slice.includes('ytAudioCache'), 'the callback has no session cache');
  assert.ok(slice.includes('if (!res.ok) return null'), 'a non-OK response does not return null');
});
