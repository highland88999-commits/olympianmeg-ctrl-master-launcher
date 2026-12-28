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
//   preview / youtube-audio), the YouTube + SoundCloud embed boxes (host-rendered,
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
// resolveOwned, resolveYoutubeAudio). In Node (tests) there is no window/navigator/Audio —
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
    // Attached YouTube audio: resolve a video id to the direct audio
    // stream the route returns ({ src, mimeType }) or null when there
    // is none — the candidate falls through to the embed. Absent (the
    // radio), the youtube-audio candidate falls through immediately.
    resolveYoutubeAudio = null,
    spotifyEmbed = null, // { getController: () => ctl | null } | null
    capabilities = () => ({ spotifyPremium: false, appleMusic: false }),
    onState = null, // ({ playing, track, candidate }) => void
    onEmbed = null, // ({ kind: 'youtube'|'soundcloud'|null, id?, url? }) => void
    onNote = null, // (note: string) => void
    onEnded = null, // (track) => void — natural end, host advances
    onPreview = null, // (isPreview: boolean) => void — current candidate is a 30s preview
    onError = null, // (message: string) => void
    onNext = null, // () => void — Media Session next
    onPrev = null, // () => void — Media Session previous
    artworkFor = null, // (track) => string | null (data URI)
    mediaAlbum = 'Music — Your Library',
    createAudio = null,
    // Host-provided lookahead for the boundary prefetch (G4): what
    // plays next, or null. The page answers from its queue (pure
    // advanceTrack over its refs, no mutation); the radio passes
    // nothing and gets no prefetch.
    peekNextTrack = null,
  } = options;

  const audio = typeof createAudio === 'function'
    ? createAudio()
    : (typeof Audio !== 'undefined' ? new Audio() : null);
  if (audio) {
    try { audio.preload = 'auto'; } catch {}
    // iOS: inline playback (no fullscreen takeover) for the audio element.
    try { audio.playsInline = true; } catch {}
    // Background / lock playback (Merlin, Dec 5 2026): this element must
    // NEVER reach a natural end. When it does and nothing else is
    // playing, WebKit closes the app's audio session, and in the
    // background iOS will not let the app reopen it — so the next track
    // never starts and the queue dies at the first track boundary
    // (WebKit bug 261858: a standalone PWA stops after one track). With
    // loop on, the track wraps to 0:00 instead of ending, and the
    // timeupdate watch below turns the wrap into the ended path.
    try { audio.loop = true; } catch {}
    // Music function stays audible in worlds (Merlin Dec 21 world-sound mute).
    try { audio.dataset.keepSound = 'music'; } catch {}
  }
  // Tell iOS this is a music app (iOS 16.4+): the playback audio session
  // plays over the silent switch and is the background-capable category.
  // Feature-detected; a no-op everywhere else.
  try {
    if (typeof navigator !== 'undefined' && navigator && navigator.audioSession) {
      navigator.audioSession.type = 'playback';
    }
  } catch {}

  let current = null; // { track, candidate, transport }
  let candidates = [];
  let candidateIdx = -1;
  let destroyed = false;
  let spotifyPlayerPromise = null;
  let musickitPromise = null;
  let lastPosition = 0;
  let lastDuration = 0;
  let positionTimer = null;
  // The YouTube player the host wires in (lib/music/youtube-player.js):
  // the one source of truth for a YouTube embed's playing state and
  // position. Without it the engine used to report the idle audio
  // element's state for embeds — playing:false, position:0 — which is
  // how the player showed stopped at 0:00 while the video played on.
  let embedPlayer = null;
  // Last state the embed player reported ({ playing, position, duration }).
  let embedState = null;
  // A position to restore once the new track's transport reports
  // playing (set by playTrack's { startAt }). Cleared on stop, on
  // track change, and once applied.
  let pendingSeek = null;
  // Boundary prefetch (G4): the next track's owned URL, resolved
  // while the current track is still playing ({ trackId, src }).
  // prefetched is the resolved URL; prefetchingFor is the track id a
  // prefetch was started for (in flight or already attempted — a
  // track is never prefetched twice).
  let prefetched = null;
  let prefetchingFor = null;
  // When the ENGINE last moved the audio element's playhead itself
  // (seekTo / applyPendingSeek / stop). A wrap seen within 2 s of one
  // is a seek the user or the page asked for, never a track ending.
  let lastEngineSeekAt = 0;
  // Session generation (Dec 28 skip/mismatch fix): every playTrack /
  // stop bumps it. Async candidate work (cloud resolve, SDK/MusicKit
  // start, YouTube-audio resolve) captures its generation and must
  // not emit state, start audio, or fall through once a newer track
  // has been selected — a slow resolve for the previous track used
  // to start it over the new one, so the row/bar showed one track
  // while another sounded (and its end then advanced the queue).
  let sessionGen = 0;
  // Natural end fires at most once per session, whichever transport
  // reports it (audio ended, loop-wrap, SDK, MusicKit, Spotify
  // Embed). Repeated end reports used to advance repeatedly.
  let endedFired = false;
  let embedWasPlaying = false;
  function fireEnded() {
    if (destroyed || !current || endedFired) return false;
    endedFired = true;
    if (typeof onEnded === 'function') {
      try { onEnded(current.track); } catch {}
    }
    return true;
  }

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

  function emitPreview(candidate) {
    if (typeof onPreview !== 'function') return;
    try { onPreview(Boolean(candidate && (candidate.kind === 'preview' || candidate.kind === 'spotify-embed'))); } catch {}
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
    // A YouTube/SoundCloud track's position lives in the wired embed
    // player, not the audio element — the lock screen reads it from here.
    if (current && hasWiredEmbedPlayer(current.candidate)) {
      const duration = embedPlayer.getDuration();
      const position = embedPlayer.getCurrentTime();
      if (duration > 0) {
        try {
          navigator.mediaSession.setPositionState({
            duration,
            playbackRate: 1,
            position: Math.min(position, duration),
          });
        } catch {}
      }
      return;
    }
    // Paid transports (Spotify SDK, MusicKit) and unwired embeds have
    // no audio element playing — the lock screen reads the last-known
    // position instead. This branch must run BEFORE the audio branch
    // below: the audio element is idle for these transports, and the
    // audio branch returns early when its duration is empty.
    if (current && current.candidate) {
      const c = current.candidate;
      const audioKind = c.kind === 'device' || c.kind === 'owned' || c.kind === 'direct' || c.kind === 'preview' || c.kind === 'youtube-audio';
      if (!audioKind && lastDuration > 0) {
        try {
          navigator.mediaSession.setPositionState({
            duration: lastDuration,
            playbackRate: 1,
            position: Math.min(Math.max(lastPosition, 0), lastDuration),
          });
        } catch {}
        return;
      }
    }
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
        const st = getState();
        seekTo(Math.max(0, (st.position || 0) - skip));
      });
      navigator.mediaSession.setActionHandler('seekforward', (details) => {
        const skip = (details && details.seekOffset) || 10;
        const st = getState();
        seekTo(Math.min(st.duration || 0, (st.position || 0) + skip));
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
          if (!paused) setMediaHandlers();
          emitState(!paused);
          // Natural end: the SDK fires no 'ended' event, so the engine
          // watches for a track that was playing and is now paused at
          // position 0 with a real duration. (A manual pause mid-track
          // has position > 0, so it never fires.)
          if (!paused) { sdkWasPlaying = true; sdkEndFired = false; return; }
          if (sdkWasPlaying && state.position === 0 && Number(state.duration) > 0 && !sdkEndFired) {
            sdkEndFired = true;
            sdkWasPlaying = false;
            fireEnded();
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
            if (state === 'playing') { mkEndFired = false; setMediaHandlers(); return; }
            if ((state === 'paused' || state === 'stopped') && !mkEndFired) {
              const dur = r.music.player ? Number(r.music.player.currentPlaybackDuration) : 0;
              const t = r.music.player ? Number(r.music.player.currentPlaybackTime) : 0;
              if (dur > 0 && t >= dur - 2) {
                mkEndFired = true;
                fireEnded();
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

  // A wired embed player (YouTube IFrame API / SoundCloud Widget
  // API): the engine's single embedPlayer slot serves both — the host
  // wires whichever embed is showing, and the wired player is the
  // truth for its position and playing state. An unwired embed (the
  // API script failed to load) has no player, so these branches do
  // not claim one.
  function hasWiredEmbedPlayer(c) {
    return Boolean(c && c.kind === 'free' && (c.embed === 'youtube' || c.embed === 'soundcloud') && embedPlayer);
  }

  // Boundary prefetch (G4): resolve the NEXT track's owned URL while
  // the current track is still playing, so the loop-wrap never pauses
  // the element during a backgrounded network fetch (a Drive/Dropbox
  // resolveOwned while locked is a silent window that risks the ~30 s
  // iOS suspension). Never throws; never prefetches twice for the
  // same track; never prefetches the track that is already current.
  async function maybePrefetchNext() {
    if (prefetched || prefetchingFor || typeof peekNextTrack !== 'function') return;
    let next = null;
    try { next = peekNextTrack(); } catch { return; }
    if (!next || !next.id || !current || next.id === current.track.id) return;
    let caps = { spotifyPremium: false, appleMusic: false };
    try { caps = (typeof capabilities === 'function' ? capabilities() : {}) || caps; } catch {}
    let nextCandidates = [];
    try { nextCandidates = resolveTrackSources(next, caps) || []; } catch { return; }
    const owned = nextCandidates.find((cand) => cand.kind === 'owned');
    if (owned && typeof resolveOwned === 'function') {
      prefetchingFor = next.id;
      try {
        const src = await resolveOwned(next);
        // Only cache for a track that is still NEXT: if the user already
        // moved on to it, the audio branch resolves it normally instead.
        if (src && current && next.id !== current.track.id) {
          prefetched = { trackId: next.id, src };
        }
      } catch {}
      return;
    }
    // No owned candidate (or no owned resolver): warm the next track's
    // attached YouTube audio the same way — the same never-twice /
    // stale-discard rules, the same cache the audio branch consumes.
    const ytAudio = nextCandidates.find((cand) => cand.kind === 'youtube-audio');
    if (!ytAudio || typeof resolveYoutubeAudio !== 'function') return;
    prefetchingFor = next.id;
    try {
      const resolved = await resolveYoutubeAudio(ytAudio.ytId);
      if (resolved && resolved.src && current && next.id !== current.track.id) {
        prefetched = { trackId: next.id, src: resolved.src };
      }
    } catch {}
    // prefetchingFor deliberately STAYS set after the attempt (hit or
    // miss): the same track is never prefetched twice. It clears when
    // the track becomes current (tryCandidate's owned branch), on
    // stop(), or on destroy().
  }

  // --- candidate fallthrough -------------------------------------------------

  async function tryCandidate(idx, gen = sessionGen) {
    if (destroyed || gen !== sessionGen) return;
    if (idx >= candidates.length) {
      current = null;
      emitPreview(null);
      emitError('Couldn\u2019t play that track from any source');
      if (typeof onState === 'function') {
        try { onState({ playing: false, track: null, candidate: null }); } catch {}
      }
      return;
    }
    candidateIdx = idx;
    const c = candidates[idx];
    emitPreview(c);
    const track = current ? current.track : null;
    if (!track) return;
    current = { track, candidate: c, transport: c.kind };
    // A fresh attempt starts with no last-known embed state: a stale
    // YouTube state must not leak into the next track's getState().
    embedState = null;

    // Embed boxes (YouTube / SoundCloud): the host renders them; the
    // engine only says which to show. Playing state for these starts
    // optimistic — but for YouTube the host wires the IFrame API
    // player in (setEmbedPlayer), and for SoundCloud the Widget API
    // player, and their events + the 1-second poll replace the guess
    // with the player's truth within a second. The timer NEVER reports
    // the idle audio element for embeds (that used to flip the page
    // to stopped at 0:00 a second after a track started).
    if (c.kind === 'free' && c.embed === 'youtube') {
      emitEmbed({ kind: 'youtube', id: c.ytId });
      emitNote('○ YouTube track — needs app open (attach audio for background)');
      applyMediaSession(track, true);
      // The optimistic state IS the last-known embed state until the
      // wired player reports otherwise — getState() (and the return
      // re-sync) must read this, never the idle audio element.
      embedState = { playing: true, position: lastPosition, duration: lastDuration };
      emitState(true);
      return;
    }
    if (c.kind === 'free' && c.embed === 'soundcloud') {
      emitEmbed({ kind: 'soundcloud', url: c.url });
      emitNote('○ SoundCloud track — needs app open (attach audio for background)');
      applyMediaSession(track, true);
      embedState = { playing: true, position: lastPosition, duration: lastDuration };
      emitState(true);
      return;
    }

    // Paid: Spotify Web Playback SDK (Premium full tracks).
    if (c.kind === 'paid' && c.service === 'spotify') {
      try {
        const player = await ensureSpotifyPlayer();
        if (gen !== sessionGen) return;
        await player.playUri(c.uri);
        if (gen !== sessionGen) { try { await player.pause(); } catch {} return; }
        applyPendingSeek();
        emitEmbed({ kind: null });
        emitNote('● Full track — Spotify Premium');
        applyMediaSession(track, true);
        emitState(true);
        return;
      } catch {
        tryCandidate(idx + 1, gen);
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
        if (gen !== sessionGen) return;
        if (!music || music.isAuthorized !== true) {
          try { setAppleMusicAuthorized(false); } catch {}
          emitNote('Apple Music sign-in needed for the full track — playing a preview instead');
          tryCandidate(idx + 1, gen);
          return;
        }
        await playAppleSong(music, c.appleId);
        if (gen !== sessionGen) { try { music.pause(); } catch {} return; }
        applyPendingSeek();
        emitEmbed({ kind: null });
        emitNote('● Full track — Apple Music');
        applyMediaSession(track, true);
        emitState(true);
        return;
      } catch {
        tryCandidate(idx + 1, gen);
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
        tryCandidate(idx + 1, gen);
        return;
      }
      try {
        ctl.loadUri(c.uri);
        if (typeof ctl.play === 'function') ctl.play();
        // The host shows the preview card ONLY while this candidate
        // is current (it used to emit kind:null, so the card never
        // opened in /music while preview audio played invisibly —
        // and in the radio it showed unconditionally, stuck over
        // the My Music list). Optimistic playing state until the
        // embed's own playback_update reports through
        // reportSpotifyEmbedState.
        emitEmbed({ kind: 'spotify-embed', uri: c.uri });
        emitNote('○ 30-second preview — full tracks need Spotify Premium');
        applyMediaSession(track, true);
        embedState = { playing: true, position: 0, duration: 0 };
        embedWasPlaying = true;
        emitState(true, 0, lastDuration);
        return;
      } catch {
        tryCandidate(idx + 1, gen);
        return;
      }
    }

    // Audio-element candidates: device / owned / direct / preview /
    // youtube-audio.
    let src = null;
    if (c.kind === 'youtube-audio') {
      // Boundary prefetch (G4): use the URL resolved while the
      // previous track was still playing — same shape and rules as
      // the owned branch above (stale cache dropped, attempt marker
      // cleared so the next track gets a fresh one).
      if (prefetched && prefetched.trackId === track.id) {
        src = prefetched.src;
        prefetched = null;
      } else if (prefetched) {
        prefetched = null;
      }
      prefetchingFor = null;
      if (!src) {
        const resolved = typeof resolveYoutubeAudio === 'function'
          ? await resolveYoutubeAudio(c.ytId)
          : null;
        src = resolved && resolved.src ? resolved.src : null;
      }
    } else if (c.kind === 'owned') {
      // Boundary prefetch (G4): use the URL resolved while the
      // previous track was still playing. A cached URL for a different
      // track is stale — drop it. The prefetch window for this track
      // is over either way (used, failed, or superseded), so the
      // attempt marker clears here and the next track gets a fresh one.
      // Never cleared in playTrack before this point — tryCandidate is
      // the first thing that consumes it.
      if (prefetched && prefetched.trackId === track.id) {
        src = prefetched.src;
        prefetched = null;
      } else if (prefetched) {
        prefetched = null;
      }
      prefetchingFor = null;
      if (!src) src = typeof resolveOwned === 'function' ? await resolveOwned(track) : null;
    } else {
      src = c.src || null;
    }
    if (gen !== sessionGen) return;
    if (!src || !audio) {
      tryCandidate(idx + 1, gen);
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
      if (gen !== sessionGen) return; // stopTransports of the newer track owns the element
      applyMediaSession(track, true);
    } catch {
      // A play() rejection (autoplay block or a bad stream) falls
      // through — unless the error listener already moved on.
      if (gen === sessionGen && candidateIdx === idx) tryCandidate(idx + 1, gen);
    }
  }

  // --- audio events (wired once) ----------------------------------------------

  function onAudioEnded() {
    if (destroyed || !current || endedFired) return;
    emitState(false);
    fireEnded();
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
    // Re-register the handlers now that the element is Now Playing:
    // iOS ignores handlers registered before that moment, and without
    // valid previous/next handlers the lock screen falls back to +/-10 s
    // skip buttons instead of previous/next.
    setMediaHandlers();
    emitState(true);
  }

  function onAudioPause() {
    if (destroyed || !current) return;
    setMediaPlaybackState(false);
    emitState(false);
  }

  function onAudioTimeUpdate() {
    // Loop-wrap = track end (see the loop note at the audio element):
    // with loop on, the element never fires 'ended' — it jumps back to
    // 0:00. Catch the jump and run the ended path. Pause first: pausing
    // does NOT close the audio session, so the next track can still
    // start while locked / backgrounded. Only for audio transports, and
    // only when the playhead really ran to the end — engine seeks mark
    // lastEngineSeekAt, and a user drag goes through seekTo, so neither
    // is ever mistaken for a track ending. Short tracks use a
    // duration-aware gate so they still advance.
    if (current && !destroyed && audio) {
      const c = current.candidate;
      const audioKind = c && (c.kind === 'device' || c.kind === 'owned' || c.kind === 'direct' || c.kind === 'preview' || c.kind === 'youtube-audio');
      if (audioKind) {
        const t = audio.currentTime || 0;
        const prev = lastPosition;
        const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
        const startGate = dur > 0 ? Math.min(3, dur * 0.5) : 3;
        const dropGate = dur > 0 ? Math.min(2, dur * 0.5) : 2;
        if (prev > startGate && t < 1.5 && (prev - t) > dropGate && (Date.now() - lastEngineSeekAt > 2000)) {
          lastPosition = t;
          try { audio.pause(); } catch {}
          onAudioEnded();
          return;
        }
        // Boundary prefetch (G4): past 80% of an owned or attached-
        // YouTube track, resolve the next track's URL now, while this
        // track is still playing — never during the backgrounded wrap
        // that follows.
        if ((c.kind === 'owned' || c.kind === 'youtube-audio') && dur > 0 && t / dur >= 0.8) {
          try { maybePrefetchNext(); } catch {}
        }
      }
    }
    lastPosition = audio ? audio.currentTime || 0 : 0;
    lastDuration = audio ? audio.duration || 0 : 0;
    updatePositionState();
    if (pendingSeek != null) applyPendingSeek();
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
        // Lock screen: the SDK has no audio element, so the 1 s poll
        // is the only thing that keeps its position state moving (G1).
        updatePositionState();
      }).catch(() => {});
      return;
    }
    if (c && c.kind === 'paid' && c.service === 'apple' && musickitPromise) {
      musickitPromise.then((music) => {
        if (!music || !music.player || !current) return;
        lastPosition = Number(music.player.currentPlaybackTime) || 0;
        lastDuration = Number(music.player.currentPlaybackDuration) || 0;
        emitState(true, lastPosition, lastDuration);
        // Lock screen: MusicKit's element is not ours, so the 1 s
        // poll is the only thing that keeps its position state moving (G1).
        updatePositionState();
      }).catch(() => {});
      return;
    }
    // Embed transports (YouTube / SoundCloud / the Spotify Embed
    // controller) have NO audio element playing — reporting the idle
    // element's state here is what flipped the page to stopped at 0:00
    // a second after a YouTube track started. For YouTube and
    // SoundCloud the wired player is the truth; for the rest, emit
    // nothing and keep the last known state rather than inventing a
    // stopped one.
    if (hasWiredEmbedPlayer(c)) {
      try {
        const playing = embedPlayer.isPlaying();
        const position = embedPlayer.getCurrentTime();
        const duration = embedPlayer.getDuration();
        lastPosition = position;
        if (duration > 0) lastDuration = duration;
        emitState(playing, position, duration > 0 ? duration : lastDuration);
        if (playing) applyPendingSeek();
        // Lock screen: the wired player is the only position source
        // for embeds — refresh it on every 1 s tick (G1).
        updatePositionState();
      } catch {}
      return;
    }
    if (c && (c.kind === 'free' || c.kind === 'spotify-embed')) return;
    if (audio) {
      lastPosition = audio.currentTime || 0;
      lastDuration = audio.duration || 0;
      emitState(!audio.paused, lastPosition, lastDuration);
    }
  }

  // One-shot restore: the page passes the saved position to playTrack
  // as { startAt }; the transport applies it the first time it reports
  // playing, then it clears. Never throws; a transport that cannot
  // seek simply leaves it unset and the track plays from the top.
  function applyPendingSeek() {
    if (pendingSeek == null || !current) return;
    const target = pendingSeek;
    pendingSeek = null;
    if (!Number.isFinite(target) || target <= 0) return;
    try {
      const c = current.candidate;
      if (hasWiredEmbedPlayer(c)) {
        embedPlayer.seekTo(target);
        return;
      }
      if (c && c.kind === 'paid' && c.service === 'spotify' && spotifyPlayerPromise) {
        spotifyPlayerPromise.then((p) => {
          if (p && typeof p.seek === 'function') p.seek(Math.round(target * 1000));
        }).catch(() => {});
        return;
      }
      if (c && c.kind === 'paid' && c.service === 'apple') {
        seekTo(target);
        return;
      }
      if (audio) {
        lastEngineSeekAt = Date.now();
        audio.currentTime = target;
      }
    } catch {}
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

  async function playTrack(track, opts = {}) {
    if (destroyed || !track) return;
    const gen = ++sessionGen;
    endedFired = false;
    embedWasPlaying = false;
    stopTransports(false);
    pendingSeek = Number.isFinite(opts.startAt) && opts.startAt > 0 ? opts.startAt : null;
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
    await tryCandidate(0, gen);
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
        // YouTube / SoundCloud: pause IN PLACE through the wired
        // player. Hiding the box here used to destroy the iframe —
        // and with it the position — every time the user paused.
        if (hasWiredEmbedPlayer(c)) {
          embedPlayer.pause();
          setMediaPlaybackState(false);
          emitState(false, embedPlayer.getCurrentTime(), embedPlayer.getDuration());
          return;
        }
        emitEmbed({ kind: null });
        setMediaPlaybackState(false);
        emitState(false);
        return;
      }
      if (c && c.kind === 'spotify-embed') {
        const ctl = embedController();
        if (ctl && typeof ctl.pause === 'function') ctl.pause();
        embedWasPlaying = false;
        embedState = { playing: false, position: lastPosition, duration: lastDuration };
        setMediaPlaybackState(false);
        emitState(false);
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
        // YouTube / SoundCloud: resume IN PLACE through the wired
        // player. Re-opening the box here used to re-mount the iframe,
        // restarting the track at 0:00.
        if (hasWiredEmbedPlayer(c)) {
          embedPlayer.play();
          setMediaPlaybackState(true);
          emitState(true, embedPlayer.getCurrentTime(), embedPlayer.getDuration());
          return;
        }
        // No wired player (the IFrame API failed to load) — re-open
        // the box; the embed autoplays.
        if (c.embed === 'youtube') emitEmbed({ kind: 'youtube', id: c.ytId });
        else if (c.embed === 'soundcloud') emitEmbed({ kind: 'soundcloud', url: c.url });
        setMediaPlaybackState(true);
        emitState(true);
        return;
      }
      if (c && c.kind === 'spotify-embed') {
        const ctl = embedController();
        if (ctl && typeof ctl.play === 'function') ctl.play();
        embedWasPlaying = true;
        embedState = { playing: true, position: lastPosition, duration: lastDuration };
        setMediaPlaybackState(true);
        emitState(true);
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
    if (hasWiredEmbedPlayer(c)) {
      // A wired YouTube / SoundCloud player has a readable state —
      // toggle from it.
      if (embedPlayer.isPlaying()) await pause();
      else await resume();
      return;
    }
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
    sessionGen += 1;
    endedFired = true;
    embedWasPlaying = false;
    emitPreview(null);
    stopTransports(true);
    stopPositionTimer();
    pendingSeek = null;
    embedState = null;
    embedPlayer = null;
    // The boundary prefetch belongs to the track that was playing —
    // a stopped engine has no next track to warm up for.
    prefetched = null;
    prefetchingFor = null;
    try {
      if (audio) { lastEngineSeekAt = Date.now(); audio.currentTime = 0; }
    } catch {}
    setMediaPlaybackState(false);
    if (current) emitState(false);
    current = null;
    candidates = [];
    candidateIdx = -1;
  }

  // Repeat-one / replay: the host seeks back and resumes after an
  // end; re-arm so the next natural end fires again (ended-once is
  // per play-through, not per session forever).
  function rearmEnded() { endedFired = false; }

  function seekTo(seconds) {
    const t = Number(seconds);
    if (!Number.isFinite(t) || t < 0) return;
    if (t < 2) rearmEnded();
    const c = current && current.candidate;
    try {
      if (hasWiredEmbedPlayer(c)) {
        embedPlayer.seekTo(t);
        lastPosition = t;
        updatePositionState();
        emitState(embedPlayer.isPlaying(), t, embedPlayer.getDuration());
        return;
      }
      if (c && c.kind === 'paid' && c.service === 'apple' && musickitPromise) {
        musickitPromise.then((music) => {
          if (music && typeof music.seekToTime === 'function') music.seekToTime(t);
        }).catch(() => {});
        return;
      }
      if (audio && audio.duration) {
        lastEngineSeekAt = Date.now();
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
    const c = current ? current.candidate : null;
    // YouTube / SoundCloud: the wired player is the truth — the audio
    // element is idle for embeds, and reporting it is what told the
    // page the player was paused at 0:00 while the video played on.
    if (hasWiredEmbedPlayer(c)) {
      return {
        track: current.track,
        candidate: c,
        playing: embedPlayer.isPlaying(),
        position: embedPlayer.getCurrentTime(),
        duration: embedPlayer.getDuration() || lastDuration,
      };
    }
    if (c && (c.kind === 'free' || c.kind === 'spotify-embed') && embedState) {
      return {
        track: current.track,
        candidate: c,
        playing: embedState.playing,
        position: embedState.position,
        duration: embedState.duration || lastDuration,
      };
    }
    return {
      track: current ? current.track : null,
      candidate: c,
      playing: audio ? !audio.paused : false,
      // The best-known position: the audio element's for audio
      // transports, the last polled position for SDK/MusicKit ones.
      position: current && c && c.kind === 'paid' ? lastPosition : (audio ? audio.currentTime || 0 : lastPosition),
      duration: lastDuration || (audio ? audio.duration || 0 : 0),
    };
  }

  // The host hands the engine its YouTube / SoundCloud player (or
  // null when the box closes). The engine never touches the DOM itself.
  function setEmbedPlayer(player) {
    embedPlayer = player || null;
    // Do NOT clear embedState here: the host's effect cleanup calls
    // this with null between tracks (and when the box closes), which
    // would wipe the new track's optimistic state before the new player
    // wires in — getState() would fall back to the idle audio element
    // and report stopped at 0:00. stop() owns clearing embedState.
  }

  // The host reports what the YouTube / SoundCloud player just did
  // (from the IFrame API's onStateChange / the Widget API's PLAY /
  // PAUSE / FINISH events). The engine stores it and re-emits it, so
  // the page's play/pause button, seek bar, and time display read the
  // player's truth instead of a guess.
  function reportEmbedState(state) {
    if (destroyed || !current) return;
    if (!state || typeof state !== 'object') return;
    embedState = {
      playing: state.playing === true,
      position: Number.isFinite(state.position) ? state.position : lastPosition,
      duration: Number.isFinite(state.duration) ? state.duration : lastDuration,
    };
    lastPosition = embedState.position;
    lastDuration = embedState.duration;
    // The lock screen reads playbackState: when the iframe suspends on
    // lock and reports paused, say paused; when it reports playing, say
    // playing. (Audio transports do this via onAudioPlay/onAudioPause;
    // embeds had no equivalent until now.)
    setMediaPlaybackState(embedState.playing);
    // Handlers re-registered once the embed is Now Playing (see
    // onAudioPlay — iOS ignores pre-playback registrations).
    if (embedState.playing) setMediaHandlers();
    if (typeof onState === 'function') {
      try {
        onState({
          playing: embedState.playing,
          track: current.track,
          candidate: current.candidate,
          position: embedState.position,
          duration: embedState.duration,
        });
      } catch {}
    }
    if (pendingSeek != null && embedState.playing) applyPendingSeek();
    // Lock screen: an embed report is a position report too — the
    // 1 s poll also refreshes it, but the event is the freshest truth
    // (G1). updatePositionState reads lastPosition/lastDuration, set
    // above from this very report.
    updatePositionState();
  }

  // The host forwards Spotify Embed playback_update events HERE and
  // nowhere else. Accepted only while the embed is the current
  // transport: an update from a paused/stale embed (the controller
  // lives for the whole session and keeps reporting) must not flip
  // the icon, move the seek bar, or advance the queue of whatever
  // MP3/SDK track is actually playing — that was the skipping bug.
  // Natural end fires onEnded once (fireEnded), however many
  // repeated end updates arrive. Returns true when accepted.
  function reportSpotifyEmbedState(data) {
    if (destroyed || !current || !data || typeof data.isPaused !== 'boolean') return false;
    const c = current.candidate;
    if (!c || c.kind !== 'spotify-embed') return false;
    const playing = !data.isPaused;
    const position = Number.isFinite(Number(data.position)) ? Number(data.position) / 1000 : lastPosition;
    const duration = Number.isFinite(Number(data.duration)) && Number(data.duration) > 0
      ? Number(data.duration) / 1000 : lastDuration;
    const wasPlaying = embedWasPlaying;
    embedWasPlaying = playing;
    embedState = { playing, position, duration };
    lastPosition = position;
    if (duration > 0) lastDuration = duration;
    setMediaPlaybackState(playing);
    if (playing) setMediaHandlers();
    emitState(playing, position, duration);
    updatePositionState();
    if (wasPlaying && !playing && duration > 0 && position >= duration - 1.5) {
      fireEnded();
    }
    return true;
  }

  function destroy() {
    destroyed = true;
    stopPositionTimer();
    prefetched = null;
    prefetchingFor = null;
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
    setEmbedPlayer,
    reportEmbedState,
    reportSpotifyEmbedState,
    rearmEnded,
    destroy,
    // Test/escape hatch: the underlying audio element.
    audio,
  };
}
