// lib/music/playback.js
// /music + radio — THE shared playback engine.
//
// One engine, two hosts: the /music page and the site radio both play
// through this. The /music page's inline player (tryCandidate +
// resolveCloudSrc + Media Session) was extracted here verbatim in
// behaviour, and the radio's Spotify Embed controller joins as one
// transport among several — so a track plays the same way wherever
// the user presses play.
//
// How it works:
// - playTrack(track): the system resolves the track to an ORDERED
//   candidate list (lib/music/sources.js — paid first, then free, no
//   prompt) and tries them in turn, falling through automatically
//   when one fails. The user is never asked to pick a source.
// - Transports: the <audio> element (device / owned / direct /
//   preview), the YouTube + SoundCloud embed boxes (host-rendered,
//   the engine only says which to show), the Spotify Web Playback SDK
//   (Premium full tracks), MusicKit (Apple Music full tracks), and
//   the Spotify Embed controller (anonymous 30s previews — the last
//   resort, only when the host provides one, i.e. the radio).
// - Playing state is honest: audio/SDK/MusicKit events report it;
//   for the embed transports the host's real embed events are the
//   authority (the engine never invents a playing state for them).
// - Media Session (lock screen + headphones + car) is driven here:
//   metadata, position state, and the play/pause/next/previous/seek
//   handlers. Next/previous go back to the host (it owns the queue).
//
// The engine never fetches anything itself except through the
// callbacks the host wires (getBearer, getSpotifyToken, getAppleToken,
// resolveOwned). In Node (tests) there is no window/navigator/Audio —
// every browser global is guarded and the audio element is injected
// (createAudio), so the engine is headless-testable.

import { resolveTrackSources } from '@/lib/music/sources';
import { createSpotifyPlayer } from '@/lib/music/spotify-player';
import { configureMusicKit, playAppleSong, fetchAppleDeveloperToken, setAppleMusicAuthorized } from '@/lib/music/musickit';

function hasMediaSession() {
  return typeof navigator !== 'undefined' && navigator && 'mediaSession' in navigator;
}

export function createPlaybackEngine(options = {}) {
  const {
    getBearer = null,
    getSpotifyToken = null,
    getAppleToken = null,
    resolveOwned = null,
    spotifyEmbed = null, // { getController: () => ctl | null } | null
    capabilities = () => ({ spotifyPremium: false, appleMusic: false }),
    onState = null, // ({ playing, track, candidate }) => void
    onEmbed = null, // ({ kind: 'youtube'|'soundcloud'|null, id?, url? }) => void
    onNote = null, // (note: string) => void
    onEnded = null, // (track) => void — natural end, host advances
    onError = null, // (message: string) => void
    onNext = null, // () => void — Media Session next
    onPrev = null, // () => void — Media Session previous
    artworkFor = null, // (track) => string | null (data URI)
    mediaAlbum = 'Music — Your Library',
    createAudio = null,
  } = options;

  const audio = typeof createAudio === 'function'
    ? createAudio()
    : (typeof Audio !== 'undefined' ? new Audio() : null);
  if (audio) {
    try { audio.preload = 'auto'; } catch {}
    // iOS: inline playback (no fullscreen takeover) for the audio element.
    try { audio.playsInline = true; } catch {}
  }

  let current = null; // { track, candidate, transport }
  let candidates = [];
  let candidateIdx = -1;
  let destroyed = false;
  let spotifyPlayerPromise = null;
  let musickitPromise = null;
  let lastPosition = 0;
  let lastDuration = 0;
  let positionTimer = null;

  function emitState(playing, position, duration) {
    if (typeof onState !== 'function' || !current) return;
    try {
      onState({
        playing,
        track: current.track,
        candidate: current.candidate,
        position: Number.isFinite(position) ? position : lastPosition,
        duration: Number.isFinite(duration) ? duration : lastDuration,
      });
    } catch {}
  }

  function emitNote(note) {
    if (typeof onNote === 'function') {
      try { onNote(note); } catch {}
    }
  }

  function emitError(message) {
    if (typeof onError === 'function') {
      try { onError(message); } catch {}
    }
  }

  function emitEmbed(embed) {
    if (typeof onEmbed === 'function') {
      try { onEmbed(embed); } catch {}
    }
  }

  function updatePositionState() {
    if (!hasMediaSession() || !('setPositionState' in navigator.mediaSession)) return;
    if (!audio || !audio.duration || !isFinite(audio.duration)) return;
    try {
      navigator.mediaSession.setPositionState({
        duration: audio.duration,
        playbackRate: audio.playbackRate || 1,
        position: Math.min(audio.currentTime || 0, audio.duration),
      });
    } catch {}
  }

  function setMediaHandlers() {
    if (!hasMediaSession()) return;
    try {
      navigator.mediaSession.setActionHandler('play', () => { resume(); });
      navigator.mediaSession.setActionHandler('pause', () => { pause(); });
      navigator.mediaSession.setActionHandler('previoustrack', () => { if (typeof onPrev === 'function') onPrev(); });
      navigator.mediaSession.setActionHandler('nexttrack', () => { if (typeof onNext === 'function') onNext(); });
      navigator.mediaSession.setActionHandler('seekbackward', (details) => {
        const skip = (details && details.seekOffset) || 10;
        seekTo(Math.max(0, (audio ? audio.currentTime : 0) - skip));
      });
      navigator.mediaSession.setActionHandler('seekforward', (details) => {
        const skip = (details && details.seekOffset) || 10;
        seekTo(Math.min((audio && audio.duration) || 0, (audio ? audio.currentTime : 0) + skip));
      });
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (!details || details.seekTime == null) return;
        seekTo(details.seekTime);
      });
      navigator.mediaSession.setActionHandler('stop', () => { stop(); });
    } catch {}
  }

  function applyMediaSession(track, playing) {
    if (!hasMediaSession()) return;
    if (!track) {
      try {
        navigator.mediaSession.metadata = null;
        navigator.mediaSession.playbackState = 'none';
      } catch {}
      return;
    }
    try {
      const artwork = typeof artworkFor === 'function' ? artworkFor(track) : null;
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title || 'Unknown track',
        artist: track.artist || '',
        album: mediaAlbum,
        ...(artwork ? { artwork: [{ src: artwork, sizes: '512x512', type: 'image/svg+xml' }] } : {}),
      });
      navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
    } catch {}
    setMediaHandlers();
  }

  function setMediaPlaybackState(playing) {
    if (!hasMediaSession()) return;
    try { navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'; } catch {}
  }

  // --- transports -----------------------------------------------------------

  // Natural-end watch state for the SDK (see onState, below).
  let sdkWasPlaying = false;
  let sdkEndFired = false;
  async function ensureSpotifyPlayer() {
    if (!spotifyPlayerPromise) {
      spotifyPlayerPromise = createSpotifyPlayer({
        getToken: async () => {
          if (typeof getSpotifyToken !== 'function') return null;
          const t = await getSpotifyToken();
          return t && t.access_token ? t : null;
        },
        name: 'Olympus Music',
        onState: (state) => {
          if (!state || !current || current.candidate?.kind !== 'paid' || current.candidate?.service !== 'spotify') return;
          const paused = state.paused === true;
          setMediaPlaybackState(!paused);
          emitState(!paused);
          // Natural end: the SDK fires no 'ended' event, so the engine
          // watches for a track that was playing and is now paused at
          // position 0 with a real duration. (A manual pause mid-track
          // has position > 0, so it never fires.)
          if (!paused) { sdkWasPlaying = true; sdkEndFired = false; return; }
          if (sdkWasPlaying && state.position === 0 && Number(state.duration) > 0 && !sdkEndFired) {
            sdkEndFired = true;
            sdkWasPlaying = false;
            if (onEnded) onEnded(current.track);
          }
        },
        onError: () => {
          // The SDK died while a Spotify candidate was current — fall
          // through to the next source instead of going silent.
          if (current && current.candidate?.kind === 'paid' && current.candidate?.service === 'spotify') {
            tryCandidate(candidateIdx + 1);
          }
        },
      }).catch((e) => {
        spotifyPlayerPromise = null;
        throw e;
      });
    }
    return spotifyPlayerPromise;
  }

  // Natural-end watch state for MusicKit (see below).
  let mkEndFired = false;
  async function ensureMusicKit() {
    if (!musickitPromise) {
      musickitPromise = configureMusicKit({
        getDeveloperToken: async () => {
          if (typeof getAppleToken === 'function') return getAppleToken();
          return fetchAppleDeveloperToken();
        },
      }).then((r) => {
        if (r.error) {
          musickitPromise = null;
          throw new Error(r.error);
        }
        // Natural end: at the end of a song MusicKit goes to 'paused'
        // with the playhead at (or within 2 s of) the duration. A
        // manual pause mid-song has the playhead well short of the
        // end, so it never fires.
        try {
          r.music.addEventListener('playbackStateDidChange', () => {
            const state = r.music.player ? r.music.player.playbackState : '';
            if (state === 'playing') { mkEndFired = false; return; }
            if ((state === 'paused' || state === 'stopped') && !mkEndFired) {
              const dur = r.music.player ? Number(r.music.player.currentPlaybackDuration) : 0;
              const t = r.music.player ? Number(r.music.player.currentPlaybackTime) : 0;
              if (dur > 0 && t >= dur - 2) {
                mkEndFired = true;
                if (onEnded) onEnded(current ? current.track : null);
              }
            }
          });
        } catch {}
        return r.music;
      }).catch((e) => {
        musickitPromise = null;
        throw e;
      });
    }
    return musickitPromise;
  }

  function embedController() {
    try {
      if (spotifyEmbed && typeof spotifyEmbed.getController === 'function') {
        return spotifyEmbed.getController();
      }
    } catch {}
    return null;
  }

  // --- candidate fallthrough -------------------------------------------------

  async function tryCandidate(idx) {
    if (destroyed) return;
    if (idx >= candidates.length) {
      current = null;
      emitError('Couldn\u2019t play that track from any source');
      if (typeof onState === 'function') {
        try { onState({ playing: false, track: null, candidate: null }); } catch {}
      }
      return;
    }
    candidateIdx = idx;
    const c = candidates[idx];
    const track = current ? current.track : null;
    if (!track) return;
    current = { track, candidate: c, transport: c.kind };

    // Embed boxes (YouTube / SoundCloud): the host renders them; the
    // engine only says which to show. Playing state for these is
    // optimistic (the embed has no playing events the engine can hear)
    // — the host's embed is the authority where one exists.
    if (c.kind === 'free' && c.embed === 'youtube') {
      emitEmbed({ kind: 'youtube', id: c.ytId });
      emitNote('○ YouTube track — needs app open (attach audio for background)');
      applyMediaSession(track, true);
      emitState(true);
      return;
    }
    if (c.kind === 'free' && c.embed === 'soundcloud') {
      emitEmbed({ kind: 'soundcloud', url: c.url });
      emitNote('○ SoundCloud track — needs app open (attach audio for background)');
      applyMediaSession(track, true);
      emitState(true);
      return;
    }

    // Paid: Spotify Web Playback SDK (Premium full tracks).
    if (c.kind === 'paid' && c.service === 'spotify') {
      try {
        const player = await ensureSpotifyPlayer();
        await player.playUri(c.uri);
        emitEmbed({ kind: null });
        emitNote('● Full track — Spotify Premium');
        applyMediaSession(track, true);
        emitState(true);
        return;
      } catch {
        tryCandidate(idx + 1);
        return;
      }
    }

    // Paid: MusicKit (Apple Music full tracks). The engine never asks
    // the user to authorize on its own — the /music page's Connect
    // flow is the only place that shows the Apple sign-in sheet. If
    // the user is not authorized (the flag went stale), fall through
    // to the next source and clear the flag.
    if (c.kind === 'paid' && c.service === 'apple') {
      try {
        const music = await ensureMusicKit();
        if (!music || music.isAuthorized !== true) {
          try { setAppleMusicAuthorized(false); } catch {}
          emitNote('Apple Music sign-in needed for the full track — playing a preview instead');
          tryCandidate(idx + 1);
          return;
        }
        await playAppleSong(music, c.appleId);
        emitEmbed({ kind: null });
        emitNote('● Full track — Apple Music');
        applyMediaSession(track, true);
        emitState(true);
        return;
      } catch {
        tryCandidate(idx + 1);
        return;
      }
    }

    // Last resort: the Spotify Embed controller (anonymous 30s previews).
    // Only the radio provides one. The embed's own playback_update events
    // are the authority for playing state — the engine does not emit a
    // state here; the host's embed handler does.
    if (c.kind === 'spotify-embed') {
      const ctl = embedController();
      if (!ctl || typeof ctl.loadUri !== 'function') {
        tryCandidate(idx + 1);
        return;
      }
      try {
        ctl.loadUri(c.uri);
        if (typeof ctl.play === 'function') ctl.play();
        emitEmbed({ kind: null });
        emitNote('○ 30-second preview — full tracks need Spotify Premium');
        applyMediaSession(track, true);
        return;
      } catch {
        tryCandidate(idx + 1);
        return;
      }
    }

    // Audio-element candidates: device / owned / direct / preview.
    let src = null;
    if (c.kind === 'owned') {
      src = typeof resolveOwned === 'function' ? await resolveOwned(track) : null;
    } else {
      src = c.src || null;
    }
    if (!src || !audio) {
      tryCandidate(idx + 1);
      return;
    }
    if (c.kind === 'preview') {
      emitNote('○ 30-second preview — attach the audio file for the full track');
    } else {
      emitNote('● Background & lock-screen controls on');
    }
    emitEmbed({ kind: null });
    try {
      if (audio.src !== src) audio.src = src;
    } catch {}
    try {
      await audio.play();
      applyMediaSession(track, true);
    } catch {
      // A play() rejection (autoplay block or a bad stream) falls
      // through — unless the error listener already moved on.
      if (candidateIdx === idx) tryCandidate(idx + 1);
    }
  }

  // --- audio events (wired once) ----------------------------------------------

  function onAudioEnded() {
    if (destroyed || !current) return;
    emitState(false);
    if (typeof onEnded === 'function') {
      try { onEnded(current.track); } catch {}
    }
  }

  function onAudioError() {
    if (destroyed || !current) return;
    // A stream error on the current candidate falls through to the next.
    if (candidateIdx >= 0 && candidateIdx < candidates.length) {
      tryCandidate(candidateIdx + 1);
    }
  }

  function onAudioPlay() {
    if (destroyed || !current) return;
    setMediaPlaybackState(true);
    emitState(true);
  }

  function onAudioPause() {
    if (destroyed || !current) return;
    setMediaPlaybackState(false);
    emitState(false);
  }

  function onAudioTimeUpdate() {
    lastPosition = audio ? audio.currentTime || 0 : 0;
    lastDuration = audio ? audio.duration || 0 : 0;
    updatePositionState();
    // The progress bar lives on this (the /music page's seek bar and
    // the radio's time display read it from onState).
    emitState(!audio.paused, lastPosition, lastDuration);
  }

  // The progress bar for the transports that have no audio element:
  // the SDK (polled once a second) and MusicKit (read synchronously).
  // The audio element reports its own position through timeupdate
  // (above); this timer covers the rest, and keeps the bar moving
  // while a Premium or Apple track plays.
  function emitPosition() {
    if (!current) return;
    const c = current.candidate;
    if (c && c.kind === 'paid' && c.service === 'spotify' && spotifyPlayerPromise) {
      spotifyPlayerPromise.then((p) => (p && typeof p.getCurrentState === 'function' ? p.getCurrentState() : null)).then((state) => {
        if (!state || !current) return;
        lastPosition = (Number(state.position) || 0) / 1000;
        lastDuration = (Number(state.duration) || 0) / 1000;
        emitState(true, lastPosition, lastDuration);
      }).catch(() => {});
      return;
    }
    if (c && c.kind === 'paid' && c.service === 'apple' && musickitPromise) {
      musickitPromise.then((music) => {
        if (!music || !music.player || !current) return;
        lastPosition = Number(music.player.currentPlaybackTime) || 0;
        lastDuration = Number(music.player.currentPlaybackDuration) || 0;
        emitState(true, lastPosition, lastDuration);
      }).catch(() => {});
      return;
    }
    if (audio) {
      lastPosition = audio.currentTime || 0;
      lastDuration = audio.duration || 0;
      emitState(!audio.paused, lastPosition, lastDuration);
    }
  }

  function startPositionTimer() {
    stopPositionTimer();
    try {
      positionTimer = setInterval(() => { emitPosition(); }, 1000);
    } catch {}
  }

  function stopPositionTimer() {
    if (positionTimer) {
      try { clearInterval(positionTimer); } catch {}
      positionTimer = null;
    }
  }

  if (audio && typeof audio.addEventListener === 'function') {
    audio.addEventListener('ended', onAudioEnded);
    audio.addEventListener('error', onAudioError);
    audio.addEventListener('play', onAudioPlay);
    audio.addEventListener('pause', onAudioPause);
    audio.addEventListener('timeupdate', onAudioTimeUpdate);
  }

  // --- public API ---------------------------------------------------------------

  async function playTrack(track) {
    if (destroyed || !track) return;
    stopTransports(false);
    current = { track, candidate: null, transport: null };
    let caps = { spotifyPremium: false, appleMusic: false };
    try {
      caps = (typeof capabilities === 'function' ? capabilities() : {}) || caps;
    } catch {}
    candidates = resolveTrackSources(track, caps);
    candidateIdx = -1;
    if (!candidates.length) {
      current = null;
      emitError('No audio yet — find it on YouTube, then attach the file');
      return;
    }
    applyMediaSession(track, false);
    lastPosition = 0;
    lastDuration = track && Number.isFinite(track.durationMs) ? track.durationMs / 1000 : 0;
    startPositionTimer();
    await tryCandidate(0);
  }

  function stopTransports(emitEmbedNull = true) {
    // Never let two transports play over each other: switching tracks
    // pauses the audio element, the SDK player, MusicKit, and the
    // Spotify Embed controller — whichever was playing.
    try { if (audio) audio.pause(); } catch {}
    if (spotifyPlayerPromise) {
      spotifyPlayerPromise.then((p) => p.pause()).catch(() => {});
    }
    if (musickitPromise) {
      musickitPromise.then((music) => {
        if (music && typeof music.pause === 'function') music.pause();
      }).catch(() => {});
    }
    try {
      const ctl = embedController();
      if (ctl && typeof ctl.pause === 'function') ctl.pause();
    } catch {}
    if (emitEmbedNull) emitEmbed({ kind: null });
  }

  async function pause() {
    if (!current) return;
    const c = current.candidate;
    try {
      if (c && c.kind === 'paid' && c.service === 'spotify' && spotifyPlayerPromise) {
        const player = await spotifyPlayerPromise.catch(() => null);
        if (player) await player.pause();
        return;
      }
      if (c && c.kind === 'paid' && c.service === 'apple' && musickitPromise) {
        const music = await musickitPromise.catch(() => null);
        if (music && typeof music.pause === 'function') await music.pause();
        setMediaPlaybackState(false);
        emitState(false);
        return;
      }
      if (c && c.kind === 'free') {
        emitEmbed({ kind: null });
        setMediaPlaybackState(false);
        emitState(false);
        return;
      }
      if (c && c.kind === 'spotify-embed') {
        const ctl = embedController();
        if (ctl && typeof ctl.pause === 'function') ctl.pause();
        return;
      }
      if (audio) audio.pause();
    } catch {}
  }

  async function resume() {
    if (!current) return;
    const c = current.candidate;
    try {
      if (c && c.kind === 'paid' && c.service === 'spotify' && spotifyPlayerPromise) {
        const player = await spotifyPlayerPromise.catch(() => null);
        if (player) await player.resume();
        return;
      }
      if (c && c.kind === 'paid' && c.service === 'apple' && musickitPromise) {
        const music = await musickitPromise.catch(() => null);
        if (music && typeof music.play === 'function') await music.play();
        setMediaPlaybackState(true);
        emitState(true);
        return;
      }
      if (c && c.kind === 'free') {
        // Re-open the embed box; the embed autoplays.
        if (c.embed === 'youtube') emitEmbed({ kind: 'youtube', id: c.ytId });
        else if (c.embed === 'soundcloud') emitEmbed({ kind: 'soundcloud', url: c.url });
        setMediaPlaybackState(true);
        emitState(true);
        return;
      }
      if (c && c.kind === 'spotify-embed') {
        const ctl = embedController();
        if (ctl && typeof ctl.play === 'function') ctl.play();
        return;
      }
      if (audio) await audio.play();
    } catch {
      if (candidateIdx >= 0) tryCandidate(candidateIdx + 1);
    }
  }

  async function toggle() {
    if (!current) return;
    // Playing state is tracked by the audio element / SDK / host events;
    // the host tells the engine the truth through resume/pause when it
    // knows better. Here: if the audio element is paused and the
    // candidate is audio-based, resume; otherwise pause.
    const c = current.candidate;
    if (c && (c.kind === 'free' || c.kind === 'spotify-embed')) {
      // Embed transports have no readable state here — the host drives
      // toggle through pause()/resume() instead. Default to pause.
      await pause();
      return;
    }
    if (audio && audio.paused) await resume();
    else await pause();
  }

  function stop() {
    stopTransports(true);
    stopPositionTimer();
    try {
      if (audio) audio.currentTime = 0;
    } catch {}
    setMediaPlaybackState(false);
    if (current) emitState(false);
    current = null;
    candidates = [];
    candidateIdx = -1;
  }

  function seekTo(seconds) {
    const t = Number(seconds);
    if (!Number.isFinite(t) || t < 0) return;
    const c = current && current.candidate;
    try {
      if (c && c.kind === 'paid' && c.service === 'apple' && musickitPromise) {
        musickitPromise.then((music) => {
          if (music && typeof music.seekToTime === 'function') music.seekToTime(t);
        }).catch(() => {});
        return;
      }
      if (audio && audio.duration) {
        audio.currentTime = Math.min(audio.duration, t);
        updatePositionState();
      }
    } catch {}
  }

  function setVolume(volume) {
    const v = Math.max(0, Math.min(1, Number(volume) || 0));
    try {
      if (audio) audio.volume = v;
    } catch {}
    if (spotifyPlayerPromise) {
      spotifyPlayerPromise.then((p) => p.setVolume(v)).catch(() => {});
    }
  }

  function getState() {
    return {
      track: current ? current.track : null,
      candidate: current ? current.candidate : null,
      playing: audio ? !audio.paused : false,
      // The best-known position: the audio element's for audio
      // transports, the last polled position for SDK/MusicKit ones.
      position: current && current.candidate && current.candidate.kind === 'paid' ? lastPosition : (audio ? audio.currentTime || 0 : lastPosition),
      duration: lastDuration || (audio ? audio.duration || 0 : 0),
    };
  }

  function destroy() {
    destroyed = true;
    stopPositionTimer();
    try {
      if (audio && typeof audio.removeEventListener === 'function') {
        audio.removeEventListener('ended', onAudioEnded);
        audio.removeEventListener('error', onAudioError);
        audio.removeEventListener('play', onAudioPlay);
        audio.removeEventListener('pause', onAudioPause);
        audio.removeEventListener('timeupdate', onAudioTimeUpdate);
      }
      if (audio) audio.pause();
    } catch {}
    if (spotifyPlayerPromise) {
      spotifyPlayerPromise.then((p) => p.disconnect()).catch(() => {});
    }
    current = null;
    candidates = [];
  }

  return {
    playTrack,
    pause,
    resume,
    toggle,
    stop,
    seekTo,
    setVolume,
    getState,
    destroy,
    // Test/escape hatch: the underlying audio element.
    audio,
  };
}
