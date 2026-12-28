// tests/music-playback.test.mjs — the shared playback engine (node, no browser).
// Run: node --test tests/music-playback.test.mjs (from the repo root).
// Pins the engine contract (Dec 4, 2026): one engine, two hosts (/music
// + the site radio). The resolver's ordered candidates are tried in turn
// — paid first, then free, then preview, then the anonymous embed — and
// a failure falls through to the next source, never a dead silence.
// In Node there is no window/Audio/navigator, so the SDK + MusicKit
// transports fail cleanly and the engine falls through to what can
// play; the fake audio element stands in for the browser's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register(new URL('./test-loader.mjs', import.meta.url));
const { createPlaybackEngine } = await import('../lib/music/playback.js');
const { makeTrack } = await import('../lib/music/library.js');

class FakeAudio {
  constructor() {
    this.src = '';
    this.paused = true;
    this.currentTime = 0;
    this.duration = 120;
    this.volume = 1;
    this.playbackRate = 1;
    this.preload = '';
    this.listeners = {};
    this.playCalls = 0;
    this.failSrcs = new Set();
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
    if ([...this.failSrcs].some((bad) => this.src.includes(bad))) {
      throw new Error('play-failed');
    }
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
    capabilities: opts.capabilities || (() => ({ spotifyPremium: false, appleMusic: false })),
    getSpotifyToken: opts.getSpotifyToken || (async () => ({ access_token: 'tok' })),
    getAppleToken: opts.getAppleToken || (async () => 'dev-token'),
    spotifyEmbed: opts.spotifyEmbed || null,
    onState: (s) => states.push(s),
    onNote: (n) => notes.push(n),
    onEmbed: (e) => embeds.push(e),
    onError: (m) => errors.push(m),
    onEnded: (track) => ended.push(track),
    ...(opts.extra || {}),
  });
  return { engine, audio, states, notes, embeds, errors, ended };
}

test('a device track plays through the audio element', async (t) => {
  const { engine, audio, states } = makeEngine();
  t.after(() => engine.destroy());
  const track = { ...makeTrack({ title: 'A', artist: 'B', source: 'file' }), localUrl: 'blob:x' };
  await engine.playTrack(track);
  assert.equal(audio.src, 'blob:x');
  assert.equal(audio.paused, false);
  assert.equal(states[states.length - 1].playing, true);
  assert.equal(states[states.length - 1].candidate.kind, 'device');
  assert.equal(engine.getState().track.id, track.id);
});

test('a direct track that fails falls through to the preview', async (t) => {
  const { engine, audio, states, notes } = makeEngine();
  t.after(() => engine.destroy());
  audio.failSrcs.add('bad.mp3');
  const track = {
    ...makeTrack({ title: 'A', artist: 'B', source: 'url', url: 'https://x/bad.mp3' }),
    previewUrl: 'https://x/preview.m4a',
  };
  await engine.playTrack(track);
  assert.equal(audio.src, 'https://x/preview.m4a');
  assert.equal(audio.paused, false);
  assert.equal(states[states.length - 1].candidate.kind, 'preview');
  assert.ok(notes.some((n) => /preview/i.test(n)), 'the player says it is a preview');
});

test('a Premium track tries the SDK first, then falls through to the preview when the SDK cannot load', async (t) => {
  const { engine, audio, states } = makeEngine(null, {
    capabilities: () => ({ spotifyPremium: true, appleMusic: false }),
  });
  t.after(() => engine.destroy());
  const track = {
    ...makeTrack({ title: 'A', artist: 'B', source: 'spotify', spotifyUri: 'spotify:track:12ZkaSkfGUpfsKujyiq1YK' }),
    previewUrl: 'https://x/preview.m4a',
  };
  await engine.playTrack(track);
  // In Node the SDK loader fails before a token is even requested, so
  // the paid candidate dies cleanly and the preview plays — the same
  // fallthrough a Premium-less browser takes, and the same order the
  // resolver pins (paid first, then preview).
  assert.equal(audio.src, 'https://x/preview.m4a');
  assert.equal(states[states.length - 1].candidate.kind, 'preview');
});

test('an Apple Music track tries MusicKit first, then falls through to the preview', async (t) => {
  const { engine, audio, states } = makeEngine(null, {
    capabilities: () => ({ spotifyPremium: false, appleMusic: true }),
  });
  t.after(() => engine.destroy());
  const track = {
    ...makeTrack({ title: 'A', artist: 'B', source: 'apple', appleMusicId: '1440833098' }),
    previewUrl: 'https://x/preview.m4a',
  };
  await engine.playTrack(track);
  assert.equal(audio.src, 'https://x/preview.m4a');
  assert.equal(states[states.length - 1].candidate.kind, 'preview');
});

test('a Spotify-only track plays through the embed controller, last resort', async (t) => {
  const loaded = [];
  const controller = {
    loadUri: (uri) => { loaded.push(uri); },
    play: () => {},
    pause: () => {},
  };
  const { engine, states, notes, embeds } = makeEngine(null, {
    spotifyEmbed: { getController: () => controller },
  });
  t.after(() => engine.destroy());
  const track = makeTrack({ title: 'A', artist: 'B', source: 'spotify', spotifyUri: 'spotify:track:12ZkaSkfGUpfsKujyiq1YK' });
  await engine.playTrack(track);
  assert.deepEqual(loaded, ['spotify:track:12ZkaSkfGUpfsKujyiq1YK']);
  // Dec 28 single-truth fix: the engine opens the preview card
  // (emitEmbed spotify-embed) and reports optimistic playing like
  // the YouTube embed; the embed's playback_update then reports
  // through engine.reportSpotifyEmbedState and corrects it. The
  // host listener no longer writes playing/advance itself.
  assert.equal(embeds[embeds.length - 1].kind, 'spotify-embed');
  assert.equal(states[states.length - 1].candidate.kind, 'spotify-embed');
  assert.equal(states[states.length - 1].playing, true);
  assert.ok(notes.some((n) => /preview/i.test(n)));
});

test('a YouTube track opens the embed box and reports playing optimistically', async (t) => {
  const { engine, states, embeds } = makeEngine();
  t.after(() => engine.destroy());
  const track = makeTrack({ title: 'A', artist: 'B', source: 'youtube', ytId: 'abc12345678' });
  await engine.playTrack(track);
  assert.ok(embeds.some((e) => e.kind === 'youtube' && e.id === 'abc12345678'));
  assert.equal(states[states.length - 1].playing, true);
  assert.equal(states[states.length - 1].candidate.kind, 'free');
});

test('pause / resume / seek / volume / stop work on the audio transport', async (t) => {
  const { engine, audio } = makeEngine();
  t.after(() => engine.destroy());
  const track = makeTrack({ title: 'A', artist: 'B', source: 'url', url: 'https://x/a.mp3' });
  await engine.playTrack(track);
  assert.equal(audio.paused, false);
  await engine.pause();
  assert.equal(audio.paused, true);
  await engine.resume();
  assert.equal(audio.paused, false);
  engine.seekTo(30);
  assert.equal(audio.currentTime, 30);
  engine.setVolume(0.5);
  assert.equal(audio.volume, 0.5);
  engine.stop();
  assert.equal(audio.paused, true);
  assert.equal(engine.getState().track, null);
});

test('timeupdate reports position and duration to the host', async (t) => {
  const { engine, audio, states } = makeEngine();
  t.after(() => engine.destroy());
  const track = makeTrack({ title: 'A', artist: 'B', source: 'url', url: 'https://x/a.mp3' });
  await engine.playTrack(track);
  audio.currentTime = 42;
  audio.duration = 120;
  audio.emit('timeupdate');
  const last = states[states.length - 1];
  assert.equal(last.position, 42);
  assert.equal(last.duration, 120);
  assert.equal(engine.getState().position, 42);
});

test('a natural audio end fires onEnded so the host can advance', async (t) => {
  const { engine, audio, ended } = makeEngine();
  t.after(() => engine.destroy());
  const track = makeTrack({ title: 'A', artist: 'B', source: 'url', url: 'https://x/a.mp3' });
  await engine.playTrack(track);
  audio.emit('ended');
  assert.equal(ended.length, 1);
  assert.equal(ended[0].id, track.id);
});

test('a track with no audio at all reports an honest error, never silence', async (t) => {
  const { engine, errors, states } = makeEngine();
  t.after(() => engine.destroy());
  const track = makeTrack({ title: 'A', artist: 'B', source: 'spotify' });
  await engine.playTrack(track);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /No audio yet/);
  assert.equal(engine.getState().track, null);
  assert.equal(states.length, 0);
});

test('destroy is safe to call twice and stops the position timer', async (t) => {
  const { engine } = makeEngine();
  engine.destroy();
  engine.destroy();
  assert.equal(engine.getState().track, null);
});
