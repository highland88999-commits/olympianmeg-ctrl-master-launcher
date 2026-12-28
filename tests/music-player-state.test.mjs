// tests/music-player-state.test.mjs — one source of truth for playback
// state (Dec 28, 2026 phone footage: NOW PLAYING row vs bottom bar
// mismatch, wrong play/pause icon, tracks advancing/skipping,
// Spotify preview card stuck over My Music).
// Run: node --test tests/music-player-state.test.mjs (from repo root).
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register(new URL('./test-loader.mjs', import.meta.url));
const { createAdvanceGate, isStaleEngineState, isSpotifyEmbedEnd } =
  await import('../lib/music/player-state.js');
const { createPlaybackEngine } = await import('../lib/music/playback.js');
const { makeTrack } = await import('../lib/music/library.js');

class FakeAudio {
  constructor() {
    this.src = ''; this.paused = true; this.currentTime = 0;
    this.duration = 120; this.volume = 1; this.playbackRate = 1;
    this.listeners = {}; this.dataset = {};
  }
  addEventListener(t, fn) { (this.listeners[t] ||= []).push(fn); }
  removeEventListener(t, fn) { this.listeners[t] = (this.listeners[t] || []).filter((f) => f !== fn); }
  emit(t) { for (const fn of this.listeners[t] || []) fn(); }
  async play() { this.paused = false; this.emit('play'); }
  pause() { this.paused = true; this.emit('pause'); }
}

function makeEngine(opts = {}) {
  const audio = new FakeAudio();
  const states = []; const embeds = []; const ended = []; const previews = [];
  const engine = createPlaybackEngine({
    createAudio: () => audio,
    capabilities: () => ({ spotifyPremium: false, appleMusic: false }),
    spotifyEmbed: opts.spotifyEmbed || null,
    resolveOwned: opts.resolveOwned || null,
    onState: (s) => states.push(s),
    onEmbed: (e) => embeds.push(e),
    onEnded: (t) => ended.push(t),
    onPreview: (v) => previews.push(v),
  });
  return { engine, audio, states, embeds, ended, previews };
}

test('advance gate: ended + next together advance exactly once', () => {
  const gate = createAdvanceGate();
  gate.reset('a');
  assert.equal(gate.claim('ended', 'a', 1000), true);
  gate.reset('b'); // ended advance selected b
  assert.equal(gate.claim('next', 'b', 1100), false, 'tap aimed at ended track swallowed');
  assert.equal(gate.claim('next', 'b', 2000), true, 'later deliberate next works');
  gate.reset('c');
  assert.equal(gate.claim('ended', 'b', 2100), false, 'stale ended for previous track');
  assert.equal(gate.claim('ended', 'c', 2200), true);
  assert.equal(gate.claim('ended', 'c', 2300), false, 'repeated end report');
});

test('advance gate: manual next first, late ended does not skip', () => {
  const gate = createAdvanceGate();
  gate.reset('a');
  assert.equal(gate.claim('next', 'a', 1000), true);
  gate.reset('b');
  assert.equal(gate.claim('ended', 'a', 1050), false);
  assert.equal(gate.claim('next', 'b', 1200), true, 'no ended window after manual next');
});

test('stale engine state never paints onto the selected track', () => {
  assert.equal(isStaleEngineState('b', { track: { id: 'a' }, playing: true }), true);
  assert.equal(isStaleEngineState('b', { track: { id: 'b' }, playing: true }), false);
  assert.equal(isStaleEngineState('b', { track: null, playing: false }), false);
  assert.equal(isStaleEngineState(null, { track: { id: 'a' } }), true);
});

test('spotify embed end predicate needs was-playing at the end', () => {
  assert.equal(isSpotifyEmbedEnd({ isPaused: true, position: 29500, duration: 30000 }, true), true);
  assert.equal(isSpotifyEmbedEnd({ isPaused: true, position: 29500, duration: 30000 }, false), false);
  assert.equal(isSpotifyEmbedEnd({ isPaused: true, position: 10000, duration: 30000 }, true), false);
  assert.equal(isSpotifyEmbedEnd({ isPaused: false, position: 30000, duration: 30000 }, true), false);
});

test('engine: spotify-embed candidate opens the card, reports preview, ends once', async (t) => {
  const calls = [];
  const ctl = {
    loadUri: (uri) => calls.push(['load', uri]),
    play: () => calls.push(['play']),
    pause: () => calls.push(['pause']),
  };
  const { engine, states, embeds, ended, previews } = makeEngine({
    spotifyEmbed: { getController: () => ctl },
  });
  t.after(() => engine.destroy());
  const track = makeTrack({
    title: 'Preview Song', artist: 'A', source: 'spotify',
    spotifyUri: 'spotify:track:12ZkaSkfGUpfsKujyiq1YK',
  });
  await engine.playTrack(track);
  assert.equal(embeds[embeds.length - 1].kind, 'spotify-embed', 'card opens only for this candidate');
  assert.equal(previews[previews.length - 1], true);
  assert.equal(engine.getState().playing, true);
  assert.equal(engine.getState().track.id, track.id);

  // Repeated end updates advance once, not per update (the skipping).
  for (let i = 0; i < 3; i += 1) {
    engine.reportSpotifyEmbedState({ isPaused: true, position: 30000, duration: 30000 });
  }
  assert.equal(ended.length, 1);
  assert.equal(ended[0].id, track.id);
  assert.equal(states[states.length - 1].playing, false);
});

test('engine: embed updates are ignored while an MP3 candidate plays', async (t) => {
  const ctl = { loadUri() {}, play() {}, pause() {} };
  const { engine, audio, states, ended } = makeEngine({
    spotifyEmbed: { getController: () => ctl },
  });
  t.after(() => engine.destroy());
  const track = { ...makeTrack({ title: 'File', artist: 'B', source: 'file' }), localUrl: 'blob:x' };
  await engine.playTrack(track);
  assert.equal(audio.paused, false);
  const before = states.length;
  const accepted = engine.reportSpotifyEmbedState({ isPaused: true, position: 30000, duration: 30000 });
  assert.equal(accepted, false, 'stale embed cannot flip icon or advance');
  assert.equal(states.length, before);
  assert.equal(ended.length, 0);
  assert.equal(engine.getState().playing, true);
});

test('engine: audio ended fires once however often reported', async (t) => {
  const { engine, audio, ended } = makeEngine();
  t.after(() => engine.destroy());
  const track = { ...makeTrack({ title: 'File', artist: 'B', source: 'file' }), localUrl: 'blob:x' };
  await engine.playTrack(track);
  audio.emit('ended'); audio.emit('ended'); audio.emit('ended');
  assert.equal(ended.length, 1);
});

test('engine: slow resolve for a previous track cannot start over the new one', async (t) => {
  let releaseOwned;
  const ownedGate = new Promise((r) => { releaseOwned = r; });
  const { engine, audio, states } = makeEngine({
    resolveOwned: async () => { await ownedGate; return 'https://x/owned.mp3'; },
  });
  t.after(() => engine.destroy());
  const slow = { ...makeTrack({ title: 'Slow', artist: 'A', source: 'file', storagePath: 'u/a.mp3' }) };
  const fast = { ...makeTrack({ title: 'Fast', artist: 'B', source: 'file' }), localUrl: 'blob:fast' };
  const slowPlay = engine.playTrack(slow);
  await engine.playTrack(fast);
  assert.equal(audio.src, 'blob:fast');
  releaseOwned();
  await slowPlay;
  assert.equal(audio.src, 'blob:fast', 'stale resolve never touches the element');
  assert.equal(engine.getState().track.id, fast.id);
  assert.ok(states.every((s) => !s.track || s.track.id !== slow.id || s.playing !== true),
    'no playing state emitted for the superseded track');
});

test('engine: rearmEnded lets repeat-one end again on the next play-through', async (t) => {
  const { engine, audio, ended } = makeEngine();
  t.after(() => engine.destroy());
  const track = { ...makeTrack({ title: 'Loop', artist: 'B', source: 'file' }), localUrl: 'blob:x' };
  await engine.playTrack(track);
  audio.emit('ended');
  engine.rearmEnded();
  engine.seekTo(0);
  await engine.resume();
  audio.emit('ended');
  assert.equal(ended.length, 2);
});
