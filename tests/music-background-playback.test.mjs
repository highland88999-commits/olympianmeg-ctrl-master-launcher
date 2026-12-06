// tests/music-background-playback.test.mjs — background + lock-screen playback.
// Run: node --test tests/music-background-playback.test.mjs (from the repo root).
// Pins the Dec 5 2026 fix (Merlin: "It's still not letting music play in the
// background or when device locked"):
// - The audio element NEVER reaches a natural end (loop = true). When it
//   wraps to 0:00 the engine runs the ended path — pause first (pausing
//   does not close the iOS audio session), then onEnded so the host
//   advances. A natural end used to close the session, and in the
//   background iOS would not let the app reopen it — the queue died at
//   the first track boundary (WebKit bug 261858: a standalone PWA stops
//   after one track).
// - navigator.audioSession.type = 'playback' (iOS 16.4+) where available.
// - Media Session handlers are re-registered on every playing transition,
//   so iOS sees them after the element becomes Now Playing (handlers
//   registered before that are ignored; without valid previous/next the
//   lock screen falls back to +/-10 s skip). The +/-10 s seek handlers
//   are KEPT — they are promised lock-screen behaviour.
// - The Spotify SDK device wait has a timeout, so a never-ready device
//   fails the candidate instead of hanging the track forever (the SDK
//   cannot become ready on iOS at all — Spotify does not support the Web
//   Playback SDK on mobile browsers).
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register(new URL('./test-loader.mjs', import.meta.url));
const { createPlaybackEngine } = await import('../lib/music/playback.js');
const { createSpotifyPlayer, SPOTIFY_DEVICE_WAIT_TIMEOUT_MS } = await import('../lib/music/spotify-player.js');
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
  if (opts.duration) audio.duration = opts.duration;
  const states = [];
  const ended = [];
  const engine = createPlaybackEngine({
    createAudio: () => audio,
    capabilities: () => ({ spotifyPremium: false, appleMusic: false }),
    onState: (s) => states.push(s),
    onEnded: (track) => ended.push(track),
    ...(opts.extra || {}),
  });
  t.after(() => engine.destroy());
  return { engine, audio, states, ended };
}

function deviceTrack() {
  return { ...makeTrack({ title: 'A', artist: 'B', source: 'file' }), localUrl: 'blob:x' };
}

// Install a fake navigator (mediaSession + audioSession) for one test.
// Mutates the existing navigator object (Node's global navigator is
// getter-only — it cannot be replaced), mirroring installFakeMediaSession
// in tests/music-pwa-stability.test.mjs.
function installFakeNavigator(t) {
  const handlers = {};
  const calls = [];
  const ms = {
    metadata: null,
    playbackState: 'none',
    setActionHandler(action, fn) { handlers[action] = fn || null; calls.push(action); },
    setPositionState() {},
  };
  const nav = globalThis.navigator;
  const hadMS = nav && 'mediaSession' in nav;
  const prevMS = hadMS ? nav.mediaSession : undefined;
  const hadAS = nav && 'audioSession' in nav;
  const prevAS = hadAS ? nav.audioSession : undefined;
  nav.mediaSession = ms;
  nav.audioSession = {};
  const hadMM = 'MediaMetadata' in globalThis;
  const prevMM = globalThis.MediaMetadata;
  globalThis.MediaMetadata = class { constructor(init) { Object.assign(this, init || {}); } };
  t.after(() => {
    if (hadMS) nav.mediaSession = prevMS;
    else { try { delete nav.mediaSession; } catch {} }
    if (hadAS) nav.audioSession = prevAS;
    else { try { delete nav.audioSession; } catch {} }
    if (hadMM) globalThis.MediaMetadata = prevMM;
    else { try { delete globalThis.MediaMetadata; } catch {} }
  });
  return { ms, handlers, calls };
}

test('the audio element loops, so it never reaches a natural end', async (t) => {
  const { audio } = makeEngine(t);
  assert.equal(audio.loop, true, 'loop is set at engine creation');
});

test('a loop wrap runs the ended path: pause first, then onEnded', async (t) => {
  const { engine, audio, ended, states } = makeEngine(t);
  const track = deviceTrack();
  await engine.playTrack(track);
  assert.equal(audio.paused, false);
  // Playing near the end, then the loop jumps back to ~0.
  audio.currentTime = 100;
  audio.emit('timeupdate');
  audio.currentTime = 0.1;
  audio.emit('timeupdate');
  assert.equal(ended.length, 1, 'the wrap fires onEnded once');
  assert.equal(ended[0].id, track.id, 'ended track is the one playing');
  assert.equal(audio.paused, true, 'pause first — pausing does not close the audio session');
  assert.equal(states[states.length - 1].playing, false);
});

test('a manual seek back to 0:00 is not mistaken for a track ending', async (t) => {
  const { engine, audio, ended } = makeEngine(t);
  await engine.playTrack(deviceTrack());
  audio.currentTime = 100;
  audio.emit('timeupdate');
  // The user drags the bar back to the start through the engine.
  engine.seekTo(0);
  audio.currentTime = 0;
  audio.emit('timeupdate');
  assert.equal(ended.length, 0, 'an engine seek never fires onEnded');
  assert.equal(audio.paused, false, 'playback continues after the seek');
});

test('mid-track timeupdates never fire onEnded', async (t) => {
  const { engine, audio, ended } = makeEngine(t);
  await engine.playTrack(deviceTrack());
  audio.currentTime = 50;
  audio.emit('timeupdate');
  audio.currentTime = 50.4;
  audio.emit('timeupdate');
  assert.equal(ended.length, 0);
});

test('a short track still advances at its wrap', async (t) => {
  const { engine, audio, ended } = makeEngine(t, { duration: 2 });
  await engine.playTrack(deviceTrack());
  audio.currentTime = 1.9;
  audio.emit('timeupdate');
  audio.currentTime = 0.1;
  audio.emit('timeupdate');
  assert.equal(ended.length, 1, 'a 2-second track wraps and advances');
});

test('a wrap is ignored for a YouTube embed (the audio element is idle there)', async (t) => {
  const { engine, audio, ended } = makeEngine(t);
  const yt = { ...makeTrack({ title: 'Y', artist: 'B', source: 'youtube' }), ytId: 'dQw4w9WgXcQ' };
  await engine.playTrack(yt);
  // Even if the idle element's clock were forced high, the embed
  // candidate is not an audio transport — no wrap, no ended.
  audio.currentTime = 100;
  audio.emit('timeupdate');
  audio.currentTime = 0.1;
  audio.emit('timeupdate');
  assert.equal(ended.length, 0);
});

test('the real ended event still works as a backstop when loop is off', async (t) => {
  const { engine, audio, ended } = makeEngine(t);
  audio.loop = false;
  await engine.playTrack(deviceTrack());
  audio.emit('ended');
  assert.equal(ended.length, 1);
});

test('audioSession is set to playback where the browser offers it', async (t) => {
  const { ms } = installFakeNavigator(t);
  assert.ok(ms, 'fake media session installed');
  const { audio } = makeEngine(t);
  assert.equal(globalThis.navigator.audioSession.type, 'playback');
  assert.equal(audio.loop, true);
});

test('Media Session handlers are registered on play, and +/-10 s seek is kept', async (t) => {
  const { handlers, calls } = installFakeNavigator(t);
  const { engine } = makeEngine(t);
  await engine.playTrack(deviceTrack());
  assert.equal(typeof handlers.previoustrack, 'function', 'previous is registered once playing');
  assert.equal(typeof handlers.nexttrack, 'function', 'next is registered once playing');
  assert.equal(typeof handlers.play, 'function');
  assert.equal(typeof handlers.pause, 'function');
  assert.equal(typeof handlers.seekbackward, 'function', '+/-10 s seek is kept, not cleared');
  assert.equal(typeof handlers.seekforward, 'function');
  assert.ok(calls.filter((c) => c === 'previoustrack').length >= 1);
});

test('the Spotify device wait has a 10 s default', () => {
  assert.equal(SPOTIFY_DEVICE_WAIT_TIMEOUT_MS, 10000);
});

test('a never-ready Spotify device rejects instead of hanging forever', async (t) => {
  // Fake the Spotify SDK global: connect() succeeds but the ready
  // event never fires — the iOS shape (the SDK cannot become ready on
  // mobile browsers). The play path must fail the candidate fast.
  class FakePlayer {
    constructor() { this.listeners = {}; }
    addListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
    async connect() { return true; }
    async getCurrentState() { return null; }
    async seek() {}
    async setVolume() {}
    disconnect() {}
  }
  const prevWindow = globalThis.window;
  const hadWindow = 'window' in globalThis;
  globalThis.window = { Spotify: { Player: FakePlayer } };
  // The loader also needs a document global to exist (it only reads
  // window.Spotify after the null check, but the check needs both).
  const hadDocument = 'document' in globalThis;
  const prevDocument = globalThis.document;
  globalThis.document = {};
  t.after(() => {
    if (hadWindow) globalThis.window = prevWindow;
    else { try { delete globalThis.window; } catch {} }
    if (hadDocument) globalThis.document = prevDocument;
    else { try { delete globalThis.document; } catch {} }
  });
  const player = await createSpotifyPlayer({
    getToken: async () => ({ access_token: 'tok' }),
    deviceWaitTimeoutMs: 50,
  });
  t.after(() => player.disconnect());
  await assert.rejects(
    () => player.playUri('spotify:track:12ZkaSkfGUpfsKujyiq1YK'),
    /spotify-device-timeout/,
  );
});
