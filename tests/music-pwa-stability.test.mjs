// tests/music-pwa-stability.test.mjs — /music PWA playback stability
// (Merlin, Dec 5 2026).
//
// Pins the fixes for the phone video where a YouTube track died on
// background/return: the player showed stopped at 0:00 while the video
// played on at 0:20, the mini-player kept claiming "Playing in
// background", and tapping play restarted the track from the top.
//
// The root causes, each pinned here:
//  1. The engine's 1-second timer reported the IDLE audio element's
//     state for YouTube embeds (playing:false, position:0) — the page
//     flipped to stopped a second after the track started.
//  2. The engine had no way to hear the YouTube iframe (no IFrame API),
//     so pause hid the box (destroying the position) and resume
//     re-mounted it (restarting at 0:00).
//  3. No position was ever saved, so a return could not resume.
//  4. The position save/restore rules (same track, recent, mid-track).
//
// Run: node --test tests/music-pwa-stability.test.mjs (from the repo root).
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register(new URL('./test-loader.mjs', import.meta.url));
const { createPlaybackEngine } = await import('../lib/music/playback.js');
const { makeTrack } = await import('../lib/music/library.js');
const {
  savePlaybackPosition,
  loadPlaybackPosition,
  clearPlaybackPosition,
  PLAYBACK_POSITION_KEY,
} = await import('../lib/music/playback-position.js');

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

// A stand-in for the YouTube IFrame API player (the real one is
// lib/music/youtube-player.js; the engine only needs this surface).
function makeFakeYtPlayer() {
  return {
    playCalls: 0,
    pauseCalls: 0,
    seekCalls: [],
    playing: false,
    time: 0,
    dur: 3624,
    play() { this.playCalls += 1; this.playing = true; },
    pause() { this.pauseCalls += 1; this.playing = false; },
    seekTo(s) { this.seekCalls.push(s); this.time = s; },
    getCurrentTime() { return this.time; },
    getDuration() { return this.dur; },
    getPlayerState() { return this.playing ? 1 : 2; },
    isPlaying() { return this.playing; },
    destroy() {},
  };
}

function makeEngine(t, opts = {}) {
  const audio = new FakeAudio();
  const states = [];
  const notes = [];
  const embeds = [];
  const errors = [];
  const engine = createPlaybackEngine({
    createAudio: () => audio,
    capabilities: () => ({ spotifyPremium: false, appleMusic: false }),
    onState: (s) => states.push(s),
    onNote: (n) => notes.push(n),
    onEmbed: (e) => embeds.push(e),
    onError: (m) => errors.push(m),
    ...(opts.extra || {}),
  });
  t.after(() => engine.destroy());
  return { engine, audio, states, notes, embeds, errors };
}

function ytTrack() {
  return makeTrack({ title: 'The world is falling apart', artist: 'Unknown', source: 'youtube', ytId: 'dQw4w9WgXcQ' });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// --- 1. The timer must not lie about YouTube embeds -------------------------

test('a YouTube track does not flip to stopped at 0:00 a second after starting', async (t) => {
  const { engine, states } = makeEngine(t);
  await engine.playTrack(ytTrack());
  assert.equal(states.length, 1, 'one optimistic state at start');
  assert.equal(states[0].playing, true);
  // Past one 1-second timer tick: the old code emitted playing:false,
  // position:0 here from the idle audio element.
  await sleep(1200);
  assert.equal(states.length, 1, 'the timer must emit nothing for an embed it cannot hear');
  assert.equal(states[0].playing, true);
});

test('reportEmbedState drives the UI from the real player', async (t) => {
  const { engine, states } = makeEngine(t);
  await engine.playTrack(ytTrack());
  engine.reportEmbedState({ playing: true, position: 20, duration: 3624 });
  assert.deepEqual(
    { playing: states.at(-1).playing, position: states.at(-1).position, duration: states.at(-1).duration },
    { playing: true, position: 20, duration: 3624 },
  );
  engine.reportEmbedState({ playing: false, position: 20, duration: 3624 });
  assert.equal(states.at(-1).playing, false);
  assert.equal(states.at(-1).position, 20, 'a pause keeps the position — it never resets to 0');
});

test('getState() returns the wired YouTube player truth, not the idle audio element', async (t) => {
  const { engine } = makeEngine(t);
  const player = makeFakeYtPlayer();
  player.playing = true;
  player.time = 20;
  engine.setEmbedPlayer(player);
  await engine.playTrack(ytTrack());
  const s = engine.getState();
  assert.equal(s.playing, true);
  assert.equal(s.position, 20);
  assert.equal(s.duration, 3624);
});

test('getState() after an optimistic YouTube play with no wired player returns the last-known embed state', async (t) => {
  // The IFrame API may never load (offline, blocked) — the page must
  // still read "playing" from the last-known state, never the idle
  // audio element. The return re-sync reads getState(); this is what
  // flipped the probe's player to stopped at 0:00 after a
  // background/return cycle.
  const { engine } = makeEngine(t);
  await engine.playTrack(ytTrack());
  const s = engine.getState();
  assert.equal(s.playing, true);
  assert.equal(s.position, 0, 'position unknown without a player — but never a false stop');
});

test('setEmbedPlayer(null) does not wipe the last-known embed state', async (t) => {
  // The host's effect cleanup calls this with null between tracks; it
  // must not erase the new track's optimistic state before the new
  // player wires in.
  const { engine } = makeEngine(t);
  await engine.playTrack(ytTrack());
  engine.setEmbedPlayer(null);
  assert.equal(engine.getState().playing, true);
  engine.setEmbedPlayer(makeFakeYtPlayer());
  assert.equal(engine.getState().playing, false, 'a wired paused player still wins once it exists');
});

// --- 2. Pause / resume in place (no box destroy, no restart) ----------------

test('pausing a YouTube track pauses in place — the embed box stays mounted', async (t) => {
  const { engine, states, embeds } = makeEngine(t);
  const player = makeFakeYtPlayer();
  player.time = 20;
  engine.setEmbedPlayer(player);
  await engine.playTrack(ytTrack());
  assert.deepEqual(embeds, [{ kind: 'youtube', id: 'dQw4w9WgXcQ' }]);
  await engine.pause();
  assert.equal(player.pauseCalls, 1);
  assert.deepEqual(embeds, [{ kind: 'youtube', id: 'dQw4w9WgXcQ' }], 'pause must not hide the box');
  assert.equal(states.at(-1).playing, false);
  assert.equal(states.at(-1).position, 20);
});

test('resuming a YouTube track plays in place — no re-mount, no restart at 0:00', async (t) => {
  const { engine, embeds } = makeEngine(t);
  const player = makeFakeYtPlayer();
  player.time = 20;
  engine.setEmbedPlayer(player);
  await engine.playTrack(ytTrack());
  await engine.pause();
  await engine.resume();
  assert.equal(player.playCalls, 1);
  assert.deepEqual(embeds, [{ kind: 'youtube', id: 'dQw4w9WgXcQ' }], 'resume must not re-open the box');
});

test('seekTo() seeks the YouTube player', async (t) => {
  const { engine, states } = makeEngine(t);
  const player = makeFakeYtPlayer();
  player.playing = true;
  engine.setEmbedPlayer(player);
  await engine.playTrack(ytTrack());
  engine.seekTo(42);
  assert.deepEqual(player.seekCalls, [42]);
  assert.equal(states.at(-1).position, 42);
});

// --- 3. Restore: a track resumes where it stopped ---------------------------

test('a YouTube track restores its saved position when the player reports playing', async (t) => {
  const { engine } = makeEngine(t);
  const player = makeFakeYtPlayer();
  engine.setEmbedPlayer(player);
  await engine.playTrack(ytTrack(), { startAt: 20 });
  engine.reportEmbedState({ playing: true, position: 0, duration: 3624 });
  assert.deepEqual(player.seekCalls, [20], 'the pending seek fires once, on first playing report');
});

test('an audio track restores its saved position on first timeupdate', async (t) => {
  const { engine, audio } = makeEngine(t);
  const track = { ...makeTrack({ title: 'A', artist: 'B', source: 'file' }), localUrl: 'blob:x' };
  await engine.playTrack(track, { startAt: 30 });
  assert.equal(audio.playCalls, 1);
  audio.emit('timeupdate');
  assert.equal(audio.currentTime, 30);
});

test('the audio timer still reports the real position for audio tracks', async (t) => {
  const { engine, audio, states } = makeEngine(t);
  const track = { ...makeTrack({ title: 'A', artist: 'B', source: 'file' }), localUrl: 'blob:x' };
  await engine.playTrack(track);
  audio.currentTime = 5;
  audio.emit('timeupdate');
  assert.equal(states.at(-1).playing, true);
  assert.equal(states.at(-1).position, 5);
});

// --- 4. Position save / load rules ------------------------------------------

function mapStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, v); },
    removeItem: (k) => { map.delete(k); },
    _map: map,
  };
}

test('position save/load round-trips for the same track', () => {
  const storage = mapStorage();
  assert.equal(savePlaybackPosition(storage, { trackId: 't1', position: 20, duration: 3624 }), true);
  assert.equal(loadPlaybackPosition(storage, 't1'), 20);
});

test('a saved position never restores for a different track', () => {
  const storage = mapStorage();
  savePlaybackPosition(storage, { trackId: 't1', position: 20, duration: 3624 });
  assert.equal(loadPlaybackPosition(storage, 't2'), 0);
});

test('positions under 5 seconds and within 5 seconds of the end do not restore', () => {
  const storage = mapStorage();
  savePlaybackPosition(storage, { trackId: 't1', position: 3, duration: 3624 });
  assert.equal(loadPlaybackPosition(storage, 't1'), 0);
  savePlaybackPosition(storage, { trackId: 't1', position: 3620, duration: 3624 });
  assert.equal(loadPlaybackPosition(storage, 't1'), 0);
});

test('a position older than 7 days does not restore', () => {
  const storage = mapStorage();
  savePlaybackPosition(storage, { trackId: 't1', position: 20, duration: 3624 });
  const record = JSON.parse(storage._map.get(PLAYBACK_POSITION_KEY));
  record.updatedAt = Date.now() - 8 * 24 * 60 * 60 * 1000;
  storage._map.set(PLAYBACK_POSITION_KEY, JSON.stringify(record));
  assert.equal(loadPlaybackPosition(storage, 't1'), 0);
});

// --- 5. Lock-screen continuation (Dec 5 ~03:09 CST) ------------------------
// The page never auto-pauses on hide (see the onVisibility handler) and
// the Media Session is the lock screen's view of the player. These pin
// the two engine halves of that: the lock-screen playbackState follows
// the real player, and the lock-screen seek buttons use the transport's
// position, not the idle audio element.

function installFakeMediaSession() {
  const handlers = {};
  const ms = {
    metadata: null,
    playbackState: 'none',
    handlers,
    setActionHandler(action, fn) { handlers[action] = fn || null; },
  };
  const nav = globalThis.navigator;
  const had = nav && 'mediaSession' in nav;
  const prev = had ? nav.mediaSession : undefined;
  nav.mediaSession = ms;
  // The engine builds `new MediaMetadata(...)` — Node has none.
  const hadMM = 'MediaMetadata' in globalThis;
  const prevMM = globalThis.MediaMetadata;
  globalThis.MediaMetadata = class { constructor(init) { Object.assign(this, init || {}); } };
  return {
    ms,
    handlers,
    restore() {
      if (had) nav.mediaSession = prev;
      else { try { delete nav.mediaSession; } catch {} }
      if (hadMM) globalThis.MediaMetadata = prevMM;
      else { try { delete globalThis.MediaMetadata; } catch {} }
    },
  };
}

test('the lock screen shows the real track and playing state', async (t) => {
  const installed = installFakeMediaSession();
  t.after(() => installed.restore());
  const { ms } = installed;
  const { engine } = makeEngine(t);
  await engine.playTrack(ytTrack());
  assert.equal(ms.metadata.title, 'The world is falling apart');
  assert.equal(ms.playbackState, 'playing');
});

test('reportEmbedState drives the lock-screen playbackState', async (t) => {
  const installed = installFakeMediaSession();
  t.after(() => installed.restore());
  const { ms } = installed;
  const { engine } = makeEngine(t);
  await engine.playTrack(ytTrack());
  engine.reportEmbedState({ playing: false, position: 20, duration: 3624 });
  assert.equal(ms.playbackState, 'paused', 'iframe suspended on lock must read paused, not playing');
  engine.reportEmbedState({ playing: true, position: 20, duration: 3624 });
  assert.equal(ms.playbackState, 'playing');
});

test('lock-screen seek buttons use the player position, not the idle audio element', async (t) => {
  const installed = installFakeMediaSession();
  t.after(() => installed.restore());
  const { ms, handlers } = installed;
  const { engine } = makeEngine(t);
  const player = makeFakeYtPlayer();
  player.playing = true;
  player.time = 20;
  engine.setEmbedPlayer(player);
  await engine.playTrack(ytTrack());
  assert.equal(typeof handlers.seekbackward, 'function');
  assert.equal(typeof handlers.seekforward, 'function');
  handlers.seekbackward({ seekOffset: 10 });
  assert.deepEqual(player.seekCalls, [10], 'back 10 from 20 is 10 — not 0 from the idle audio element');
  player.time = 20;
  handlers.seekforward({ seekOffset: 10 });
  assert.deepEqual(player.seekCalls, [10, 30]);
  assert.equal(ms.playbackState, 'playing');
});

test('lock-screen seek buttons still seek audio tracks from the audio element', async (t) => {
  const installed = installFakeMediaSession();
  t.after(() => installed.restore());
  const { handlers } = installed;
  const { engine, audio } = makeEngine(t);
  const track = { ...makeTrack({ title: 'A', artist: 'B', source: 'file' }), localUrl: 'blob:x' };
  await engine.playTrack(track);
  audio.currentTime = 50;
  handlers.seekbackward({ seekOffset: 10 });
  assert.equal(audio.currentTime, 40);
  handlers.seekforward({ seekOffset: 10 });
  assert.equal(audio.currentTime, 50);
});

// --- 6. YouTube controls <-> console controls, two-way (Dec 5 ~04:07 CST)
// One shared state, two faces of it: pressing play/pause/seek in the
// YouTube player's own controls must move the console, and the console's
// controls must move the player. Console -> player is pinned by the
// pause/resume/seekTo tests above; this pins player -> console, which
// rides the engine's 1-second poll of the wired player (the IFrame API
// fires no seek event, so the poll is the mechanism).
test('a seek made in the YouTube player reaches the console within a second', async (t) => {
  const { engine, states } = makeEngine(t);
  const player = makeFakeYtPlayer();
  player.playing = true;
  player.time = 20;
  engine.setEmbedPlayer(player);
  await engine.playTrack(ytTrack());
  // The user drags the YouTube player's own seek bar to 0:45.
  player.time = 45;
  await sleep(1200);
  const last = states.at(-1);
  assert.equal(last.playing, true);
  assert.equal(last.position, 45, 'the console seek bar follows the player');
});

test('a pause made in the YouTube player reaches the console within a second', async (t) => {
  const { engine, states } = makeEngine(t);
  const player = makeFakeYtPlayer();
  player.playing = true;
  player.time = 20;
  engine.setEmbedPlayer(player);
  await engine.playTrack(ytTrack());
  // The user taps pause in the YouTube player's own controls.
  player.playing = false;
  await sleep(1200);
  assert.equal(states.at(-1).playing, false, 'the console play button flips to play');
  assert.equal(states.at(-1).position, 20, 'the position is kept, not reset');
});

test('clear removes the saved position; null storage never throws', () => {
  const storage = mapStorage();
  savePlaybackPosition(storage, { trackId: 't1', position: 20, duration: 3624 });
  assert.equal(clearPlaybackPosition(storage), true);
  assert.equal(loadPlaybackPosition(storage, 't1'), 0);
  assert.equal(savePlaybackPosition(null, { trackId: 't1', position: 20 }), false);
  assert.equal(loadPlaybackPosition(null, 't1'), 0);
  assert.equal(clearPlaybackPosition(null), false);
});
