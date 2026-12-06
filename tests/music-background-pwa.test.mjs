// tests/music-background-pwa.test.mjs — Music Background (PWA) Fix, G1–G4
// (Merlin, Dec 6 2026).
//
// Pins:
//  G1 — lock-screen position state moves for YouTube / Spotify SDK /
//    SoundCloud transports (updatePositionState was audio-only, so the
//    lock screen sat at 0:00 for every non-audio track).
//  G2 — resume never seeks backwards (resolveStartAt = the later of
//    the saved position and the player's live clock); embed positions
//    save on every 1 s poll instead of the 5 s throttle.
//  G3 — SoundCloud wired through the Widget API like YouTube (the
//    engine's single embedPlayer slot serves both).
//  G4 — the next owned track's URL prefetches past 80% so the
//    loop-wrap never pauses the element during a backgrounded fetch.
//
// Run: node --test tests/music-background-pwa.test.mjs (from the repo root).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
register(new URL('./test-loader.mjs', import.meta.url));
const { createPlaybackEngine } = await import('../lib/music/playback.js');
const { makeTrack } = await import('../lib/music/library.js');
const { resolveStartAt } = await import('../lib/music/playback-position.js');
const { createSoundCloudWidget } = await import('../lib/music/soundcloud-player.js');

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

// A stand-in for a wired embed player — the YouTube IFrame API player
// and the SoundCloud Widget controller share this surface (the engine
// only needs it).
function makeFakeEmbedPlayer() {
  return {
    playCalls: 0,
    pauseCalls: 0,
    seekCalls: [],
    playing: false,
    time: 0,
    dur: 200,
    play() { this.playCalls += 1; this.playing = true; },
    pause() { this.pauseCalls += 1; this.playing = false; },
    seekTo(s) { this.seekCalls.push(s); this.time = s; },
    getCurrentTime() { return this.time; },
    getDuration() { return this.dur; },
    isPlaying() { return this.playing; },
    destroy() {},
  };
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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Fake navigator with a RECORDING Media Session: setPositionState
// calls land in positionStates (G1 pins what the lock screen sees).
function installFakeNavigator(t) {
  const positionStates = [];
  const handlers = {};
  const ms = {
    metadata: null,
    playbackState: 'none',
    setActionHandler(action, fn) { handlers[action] = fn || null; },
    setPositionState(state) { positionStates.push({ ...state }); },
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
  return { ms, handlers, positionStates };
}

function ytTrack() {
  return makeTrack({ title: 'Y', artist: 'B', source: 'youtube', ytId: 'dQw4w9WgXcQ' });
}

function scTrack() {
  return makeTrack({ title: 'S', artist: 'B', source: 'soundcloud', url: 'https://soundcloud.com/artist/track' });
}

function ownedTrack(id, title) {
  return { ...makeTrack({ title, artist: 'B', source: 'file', storagePath: `user/${id}.mp3` }), id };
}

function pageSrc() {
  return readFileSync(new URL('../app/music/page.jsx', import.meta.url), 'utf8');
}

// --- G1. Lock-screen position state ----------------------------------------

test('G1: reportEmbedState sets the lock-screen position for a YouTube track', async (t) => {
  const { positionStates } = installFakeNavigator(t);
  const { engine } = makeEngine(t);
  const player = makeFakeEmbedPlayer();
  player.playing = true;
  player.time = 20;
  player.dur = 3624;
  engine.setEmbedPlayer(player);
  await engine.playTrack(ytTrack());
  engine.reportEmbedState({ playing: true, position: 20, duration: 3624 });
  assert.deepEqual(positionStates.at(-1), { duration: 3624, playbackRate: 1, position: 20 });
});

test('G1: the YouTube 1 s poll advances the lock-screen position', async (t) => {
  const { positionStates } = installFakeNavigator(t);
  const { engine } = makeEngine(t);
  const player = makeFakeEmbedPlayer();
  player.playing = true;
  player.time = 20;
  player.dur = 3624;
  engine.setEmbedPlayer(player);
  await engine.playTrack(ytTrack());
  await sleep(1200);
  assert.equal(positionStates.at(-1).position, 20, 'first tick reports the wired player clock');
  player.time = 45;
  await sleep(1200);
  assert.equal(positionStates.at(-1).position, 45, 'the lock-screen scrubber moves with the video');
  assert.equal(positionStates.at(-1).duration, 3624);
});

test('G1: the audio-element path still drives the lock screen (no regression)', async (t) => {
  const { positionStates } = installFakeNavigator(t);
  const { engine, audio } = makeEngine(t);
  const track = { ...makeTrack({ title: 'A', artist: 'B', source: 'file' }), localUrl: 'blob:x' };
  await engine.playTrack(track);
  audio.currentTime = 50;
  audio.emit('timeupdate');
  assert.deepEqual(positionStates.at(-1), { duration: 120, playbackRate: 1, position: 50 });
});

test('G1: the Spotify SDK 1 s poll sets the lock-screen position from last-known state', async (t) => {
  // Fake the Spotify SDK global: connect() fires ready at once, and
  // getCurrentState reports a real position — the shape the SDK poll
  // reads once a second.
  class FakeSdkPlayer {
    constructor() {
      this.listeners = {};
      this.state = { position: 30000, duration: 200000, paused: false };
    }
    addListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
    async connect() {
      for (const fn of this.listeners.ready || []) fn({ device_id: 'dev1' });
      return true;
    }
    async getCurrentState() { return { ...this.state }; }
    async seek() {}
    async setVolume() {}
    disconnect() {}
  }
  const hadWindow = 'window' in globalThis;
  const prevWindow = globalThis.window;
  globalThis.window = { Spotify: { Player: FakeSdkPlayer } };
  // loadSpotifySdk needs a document global too (it rejects
  // 'no-window' without one).
  const hadDocument = 'document' in globalThis;
  const prevDocument = globalThis.document;
  globalThis.document = {};
  const prevFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({}) });
  t.after(() => {
    if (hadWindow) globalThis.window = prevWindow;
    else { try { delete globalThis.window; } catch {} }
    if (hadDocument) globalThis.document = prevDocument;
    else { try { delete globalThis.document; } catch {} }
    globalThis.fetch = prevFetch;
  });
  const { positionStates } = installFakeNavigator(t);
  const { engine } = makeEngine(t, {
    extra: {
      capabilities: () => ({ spotifyPremium: true, appleMusic: false }),
      getSpotifyToken: async () => ({ access_token: 'tok' }),
    },
  });
  const track = makeTrack({ title: 'S', artist: 'B', source: 'spotify', spotifyUri: 'spotify:track:12ZkaSkfGUpfsKujyiq1YK' });
  await engine.playTrack(track);
  await sleep(1200);
  assert.deepEqual(
    positionStates.at(-1),
    { duration: 200, playbackRate: 1, position: 30 },
    'the SDK poll keeps the lock screen at the real position, not 0:00',
  );
});

test('G1: a SoundCloud report sets the lock-screen position too', async (t) => {
  const { ms, positionStates } = installFakeNavigator(t);
  const { engine } = makeEngine(t);
  const player = makeFakeEmbedPlayer();
  player.playing = true;
  player.time = 10;
  player.dur = 200;
  engine.setEmbedPlayer(player);
  await engine.playTrack(scTrack());
  engine.reportEmbedState({ playing: false, position: 10, duration: 200 });
  assert.equal(ms.playbackState, 'paused');
  assert.deepEqual(positionStates.at(-1), { duration: 200, playbackRate: 1, position: 10 });
});

// --- G2. Never seek backwards ----------------------------------------------

test('G2: resolveStartAt returns the later of saved and live', () => {
  assert.equal(resolveStartAt(9, 5), 9, 'saved wins when it is later');
  assert.equal(resolveStartAt(5, 9), 9, 'live wins when it is later');
  assert.equal(resolveStartAt(9, 9), 9, 'equal is fine');
  assert.equal(resolveStartAt(0, 9), 9, 'zero saved loses to live');
  assert.equal(resolveStartAt(9, 0), 9, 'zero live loses to saved');
  assert.equal(resolveStartAt(0, 0), 0, 'both zero is the top');
  assert.equal(resolveStartAt(NaN, 7), 7, 'invalid saved loses');
  assert.equal(resolveStartAt(7, NaN), 7, 'invalid live loses');
  assert.equal(resolveStartAt(undefined, undefined), 0, 'both invalid is the top');
  assert.equal(resolveStartAt(-3, 4), 4, 'a negative side loses');
});

test('G2: page saves embed positions on every 1 s poll; audio stays throttled', () => {
  const src = pageSrc();
  const saveStart = src.indexOf('Save the position while it moves');
  assert.ok(saveStart > -1, 'page has no position-save block');
  const slice = src.slice(saveStart, saveStart + 1400);
  assert.ok(slice.includes("candidate.kind === 'free'"), 'embed transports are not exempt from the 5 s save throttle');
  assert.ok(slice.includes('5000'), 'audio transports must keep the 5 s save throttle');
});

test('G2: page resumes from the later of saved and live, never backwards', () => {
  const src = pageSrc();
  assert.ok(src.includes('resolveStartAt(savedAt, livePosition)'), 'playTrackById does not resolve the start from saved + live');
  assert.ok(src.includes('engine.playTrack(t, { startAt: startAt || undefined })'), 'playTrackById does not pass the resolved start');
  assert.ok(src.includes('resolveStartAt } from'), 'page does not import resolveStartAt');
});

// --- G3. SoundCloud wiring ---------------------------------------------------

// One shared fake SC global for the whole file: the loader caches its
// promise, so every widget test uses the same fake object.
let fakeScWidget = null;
function installFakeSc(t) {
  class FakeWidget {
    constructor() {
      this.handlers = {};
      this.unbound = [];
      this.seekMs = null;
      this.playCalls = 0;
      this.pauseCalls = 0;
      fakeScWidget = this;
    }
    bind(event, fn) { this.handlers[event] = fn; }
    unbind(event) { this.unbound.push(event); delete this.handlers[event]; }
    emit(event, data) { if (typeof this.handlers[event] === 'function') this.handlers[event](data); }
    play() { this.playCalls += 1; }
    pause() { this.pauseCalls += 1; }
    seekTo(ms) { this.seekMs = ms; }
    getDuration(cb) { if (typeof cb === 'function') cb(200000); }
  }
  function WidgetFactory(iframeEl) {
    if (!iframeEl) throw new Error('no iframe');
    return new FakeWidget();
  }
  WidgetFactory.Events = { PLAY: 'play', PAUSE: 'pause', FINISH: 'finish', PLAY_PROGRESS: 'playProgress', READY: 'ready' };
  const hadWindow = 'window' in globalThis;
  const prevWindow = globalThis.window;
  globalThis.window = { SC: { Widget: WidgetFactory } };
  // The loader is Node-safe: it resolves null with no document, so
  // the fake needs one (an empty object — window.SC already exists,
  // so no script is ever appended).
  const hadDocument = 'document' in globalThis;
  const prevDocument = globalThis.document;
  globalThis.document = {};
  t.after(() => {
    if (hadWindow) globalThis.window = prevWindow;
    else { try { delete globalThis.window; } catch {} }
    if (hadDocument) globalThis.document = prevDocument;
    else { try { delete globalThis.document; } catch {} }
  });
}

test('G3: createSoundCloudWidget returns the YouTube controller interface', async (t) => {
  installFakeSc(t);
  const states = [];
  const controller = await createSoundCloudWidget({}, { onStateChange: (s) => states.push(s) });
  assert.ok(controller, 'null controller — the Widget API did not load');
  for (const fn of ['play', 'pause', 'seekTo', 'getCurrentTime', 'getDuration', 'isPlaying', 'destroy']) {
    assert.equal(typeof controller[fn], 'function', `controller is missing ${fn}()`);
  }
  assert.equal(controller.getDuration(), 200, 'duration seeds from getDuration at creation');
  assert.equal(controller.isPlaying(), false);
  controller.play();
  assert.equal(fakeScWidget.playCalls, 1);
  controller.pause();
  assert.equal(fakeScWidget.pauseCalls, 1);
  controller.seekTo(30);
  assert.equal(fakeScWidget.seekMs, 30000, 'seekTo takes seconds, the widget takes milliseconds');
  controller.destroy();
  assert.ok(fakeScWidget.unbound.length >= 5, 'destroy unbinds every bound event');
});

test('G3: PLAY_PROGRESS caches position/duration; PLAY/PAUSE/FINISH report state', async (t) => {
  installFakeSc(t);
  const states = [];
  const controller = await createSoundCloudWidget({}, { onStateChange: (s) => states.push(s) });
  fakeScWidget.emit('playProgress', { currentPosition: 20000, loadedProgress: 0.2, relativePosition: 0.1 });
  assert.equal(controller.getCurrentTime(), 20);
  assert.equal(controller.getDuration(), 200, 'duration derives from relativePosition');
  fakeScWidget.emit('play');
  assert.equal(controller.isPlaying(), true);
  assert.deepEqual(states, ['playing']);
  fakeScWidget.emit('pause');
  assert.equal(controller.isPlaying(), false);
  assert.deepEqual(states, ['playing', 'paused']);
  fakeScWidget.emit('finish');
  assert.deepEqual(states, ['playing', 'paused', 'ended']);
  controller.destroy();
});

test('G3: createSoundCloudWidget returns null with no iframe', async (t) => {
  installFakeSc(t);
  assert.equal(await createSoundCloudWidget(null), null);
  assert.equal(await createSoundCloudWidget(undefined), null);
});

test('G3: a wired SoundCloud player is the truth for getState', async (t) => {
  const { engine } = makeEngine(t);
  const player = makeFakeEmbedPlayer();
  player.playing = true;
  player.time = 33;
  player.dur = 200;
  engine.setEmbedPlayer(player);
  await engine.playTrack(scTrack());
  const st = engine.getState();
  assert.equal(st.playing, true);
  assert.equal(st.position, 33);
  assert.equal(st.duration, 200);
});

test('G3: the 1 s poll updates position for a wired SoundCloud track', async (t) => {
  const { engine, states } = makeEngine(t);
  const player = makeFakeEmbedPlayer();
  player.playing = true;
  player.time = 33;
  engine.setEmbedPlayer(player);
  await engine.playTrack(scTrack());
  await sleep(1200);
  assert.equal(states.at(-1).position, 33);
  player.time = 40;
  await sleep(1200);
  assert.equal(states.at(-1).position, 40, 'the console seek bar follows the widget');
});

test('G3: pause / resume / seekTo go through the wired SoundCloud player', async (t) => {
  const { engine, states } = makeEngine(t);
  const player = makeFakeEmbedPlayer();
  player.playing = true;
  player.time = 33;
  engine.setEmbedPlayer(player);
  await engine.playTrack(scTrack());
  await engine.pause();
  assert.equal(player.pauseCalls, 1, 'pause goes to the widget, not the box');
  assert.equal(states.at(-1).playing, false);
  await engine.resume();
  assert.equal(player.playCalls, 1, 'resume plays in place, no re-mount');
  engine.seekTo(60);
  assert.deepEqual(player.seekCalls, [60]);
});

test('G3: toggle reads the wired SoundCloud player', async (t) => {
  const { engine } = makeEngine(t);
  const player = makeFakeEmbedPlayer();
  player.playing = true;
  engine.setEmbedPlayer(player);
  await engine.playTrack(scTrack());
  await engine.toggle();
  assert.equal(player.pauseCalls, 1, 'toggle pauses a playing widget');
  await engine.toggle();
  assert.equal(player.playCalls, 1, 'toggle resumes a paused widget');
});

test('G3: page wires the SoundCloud Widget API like YouTube', () => {
  const src = pageSrc();
  assert.ok(src.includes('createSoundCloudWidget'), 'page does not wire the SoundCloud Widget API');
  assert.ok(src.includes('scBoxRef'), 'page has no SoundCloud box ref');
  assert.ok(src.includes("}, [scEmbedUrl]);"), 'SoundCloud effect does not depend on scEmbedUrl');
  assert.ok(src.includes("box.querySelector('iframe')"), 'SoundCloud effect does not find the React iframe in its box');
});

// --- G4. Boundary prefetch ---------------------------------------------------

test('G4: past 80% the next owned track resolves while the current still plays', async (t) => {
  const current = ownedTrack('a', 'A');
  const next = ownedTrack('b', 'B');
  const calls = [];
  const { engine, audio } = makeEngine(t, {
    extra: {
      peekNextTrack: () => next,
      resolveOwned: async (track) => {
        calls.push(track.id);
        await sleep(50);
        return `https://cdn.example/${track.id}.mp3`;
      },
    },
  });
  await engine.playTrack(current);
  assert.deepEqual(calls, [current.id], 'only the current track resolved at start');
  assert.equal(audio.src, 'https://cdn.example/a.mp3');
  // 85% through the current track: the prefetch fires.
  audio.currentTime = 102;
  audio.emit('timeupdate');
  await sleep(150);
  assert.deepEqual(calls, [current.id, next.id], 'the next track resolved while the current still plays');
  assert.equal(audio.src, 'https://cdn.example/a.mp3', 'the current track keeps playing its own URL');
  // Playing the next track uses the prefetched URL — no second resolve.
  await engine.playTrack(next);
  assert.deepEqual(calls, [current.id, next.id], 'playTrack(next) did not resolve again');
  assert.equal(audio.src, 'https://cdn.example/b.mp3', 'the prefetched URL is what plays');
});

test('G4: no prefetch before 80%', async (t) => {
  const current = ownedTrack('a', 'A');
  const next = ownedTrack('b', 'B');
  const calls = [];
  const { engine, audio } = makeEngine(t, {
    extra: {
      peekNextTrack: () => next,
      resolveOwned: async (track) => {
        calls.push(track.id);
        return `https://cdn.example/${track.id}.mp3`;
      },
    },
  });
  await engine.playTrack(current);
  audio.currentTime = 50;
  audio.emit('timeupdate');
  await sleep(100);
  assert.deepEqual(calls, [current.id], 'nothing prefetched at 41%');
});

test('G4: no prefetch when the next track is the current track', async (t) => {
  const current = ownedTrack('a', 'A');
  const calls = [];
  const { engine, audio } = makeEngine(t, {
    extra: {
      peekNextTrack: () => current,
      resolveOwned: async (track) => {
        calls.push(track.id);
        return `https://cdn.example/${track.id}.mp3`;
      },
    },
  });
  await engine.playTrack(current);
  audio.currentTime = 102;
  audio.emit('timeupdate');
  await sleep(100);
  assert.deepEqual(calls, [current.id], 'the current track is never prefetched for itself');
});

test('G4: a stale prefetch is discarded when a different track plays', async (t) => {
  const current = ownedTrack('a', 'A');
  const next = ownedTrack('b', 'B');
  const other = ownedTrack('c', 'C');
  const calls = [];
  const { engine, audio } = makeEngine(t, {
    extra: {
      peekNextTrack: () => next,
      resolveOwned: async (track) => {
        calls.push(track.id);
        return `https://cdn.example/${track.id}.mp3`;
      },
    },
  });
  await engine.playTrack(current);
  audio.currentTime = 102;
  audio.emit('timeupdate');
  await sleep(100);
  assert.deepEqual(calls, [current.id, next.id], 'B prefetched at 85%');
  // The user jumps to C instead: C resolves fresh, B's URL is dropped.
  await engine.playTrack(other);
  assert.deepEqual(calls, [current.id, next.id, other.id], 'C resolved fresh — the stale prefetch was not used');
  assert.equal(audio.src, 'https://cdn.example/c.mp3');
  // And B afterwards resolves fresh too — the discarded prefetch is gone.
  await engine.playTrack(next);
  assert.deepEqual(calls, [current.id, next.id, other.id, next.id], 'B resolved again after its prefetch was discarded');
  assert.equal(audio.src, 'https://cdn.example/b.mp3');
});

test('G4: a failed prefetch never retries for the same track', async (t) => {
  const current = ownedTrack('a', 'A');
  const next = ownedTrack('b', 'B');
  const calls = [];
  const { engine, audio } = makeEngine(t, {
    extra: {
      peekNextTrack: () => next,
      resolveOwned: async (track) => {
        calls.push(track.id);
        if (track.id === next.id) return null; // the fetch fails
        return `https://cdn.example/${track.id}.mp3`;
      },
    },
  });
  await engine.playTrack(current);
  audio.currentTime = 102;
  audio.emit('timeupdate');
  audio.currentTime = 105;
  audio.emit('timeupdate');
  audio.currentTime = 108;
  audio.emit('timeupdate');
  await sleep(100);
  assert.deepEqual(calls, [current.id, next.id], 'one prefetch attempt only, however many ticks pass 80%');
});

test('G4: page passes peekNextTrack from pure advanceTrack', () => {
  const src = pageSrc();
  assert.ok(src.includes('peekNextTrack:'), 'page does not pass peekNextTrack to the engine');
  const peekStart = src.indexOf('peekNextTrack:');
  const slice = src.slice(peekStart, peekStart + 800);
  assert.ok(slice.includes('advanceTrack({'), 'peekNextTrack does not use advanceTrack');
  assert.ok(slice.includes("result.action !== 'play'"), 'peekNextTrack does not filter to play actions');
  assert.ok(slice.includes('autoAdvance: true'), 'peekNextTrack does not advance the queue');
});
