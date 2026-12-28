// components/radio/RadioProvider.jsx
// Global radio state: the site-wide Nexus radio dock. One mount
// (app/layout.jsx wraps the whole app), so the station keeps playing
// across every realm — the bar never unmounts and the embed never reloads.
//
// Dec 4, 2026 — the radio moved onto the /music system: the queue is
// /music-shaped, and playback runs through the shared playback engine
// (lib/music/playback.js) — the same library, the same source resolver
// (paid first, then free, no prompt), the same playback as /music.
// The house station (TRON: Legacy, "The Grid" first on every open)
// converts to /music tracks at the queue boundary
// (lib/radio/station.js stationTrackToMusicTrack); the second source
// is the listener's own /music library. The retired "My Spotify"
// radio source is gone — the user's Spotify content lives inside
// their unified library now.
//
// What the engine owns now: the Audio element, the Spotify Web
// Playback SDK (Premium full tracks), MusicKit (Apple full tracks),
// the cloud-URL resolution for owned files, the YouTube/SoundCloud
// embed boxes, and Media Session. What the provider still owns: the
// queue, the index, the dock, the source toggle, the Spotify OAuth
// connection, the module-contribution API, and the official Spotify
// Embed host (the embed controller is handed to the engine as the
// last-resort transport).
//
// Why the embed host still exists: the engine's 'spotify-embed'
// candidate needs a live Embed IFrame controller. SpotifyEmbed keeps
// that host alive (and keeps it playing when the user jumps between
// realms). The provider never reads the embed's state directly — it
// only registers the controller and forwards playback_update events
// to keep the bar honest.

'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  STATION,
  STATION_TRACKS,
  buildQueue,
  nextIndex,
  prevIndex,
  shuffleTracks,
  createContributionStore,
  stationTrackToMusicTrack,
} from '@/lib/radio/station';
import { loadPlaybackState, savePlaybackState } from '@/lib/radio/playback-state';
import { registerDockEntry, unregisterDockEntry, updateDockEntry } from '@/lib/window-dock/registry';
import { supabase } from '@/lib/supabase';
import {
  SOURCES,
  SOURCE_LABELS,
  isValidSource,
  normalizeSource,
  LS_SOURCE,
  SS_VERIFIER,
  SS_STATE,
  SS_REDIRECT_URI,
  buildAuthorizeUrl,
  codeChallenge,
  randomString,
  redirectUriFor,
} from '@/lib/radio/spotify-auth';
import { resolveUiSettings, readUiSettingsCache, UI_SETTINGS_EVENT } from '@/lib/ui-settings';
import { setFxEnabled } from '@/lib/fx';
import { createPlaybackEngine } from '@/lib/music/playback';
import { createAdvanceGate, isStaleEngineState } from '@/lib/music/player-state';
import { usePathname } from 'next/navigation';
import { resolveCloudSrc } from '@/lib/music/cloud-urls';
import { fetchSpotifyAccessToken } from '@/lib/music/spotify-player';
import { fetchAppleDeveloperToken, appleMusicAuthorized } from '@/lib/music/musickit';
import { fetchMusicLibrary } from '@/lib/music/sync';
import { deserializeLibrary, LIBRARY_STORAGE_KEY } from '@/lib/music/library';
import { DRIVE_FLOW, readGoogleToken } from '@/lib/music/google-scopes';

const RadioContext = createContext(null);
const SPOTIFY_CLIENT_ID = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID || '';

const LS_SHUFFLE = 'nexus.radio.shuffle';
// Key bumped Dec 20, 2026 (all-links sweep leftovers): the old key
// holds an auto-written open=0 for existing visitors, so everyone
// starts minimized ONCE under the new key; any choice made after
// (Concourse tile / minimize orb) is stored here and respected.
const LS_MINIMIZED = 'nexus.radio.minimized.v2';

function readLS(key, fallback) {
  try {
    const v = window.localStorage.getItem(key);
    return v === null ? fallback : v === '1';
  } catch {
    return fallback;
  }
}

const sessionKey = (key) => `nexus.radio.${key}`;

// Shared across the whole app: any pocket universe can contribute.
const contributionStore = createContributionStore();
export { contributionStore as radioContributions };

async function getBearer() {
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || null;
  } catch {
    return null;
  }
}

async function getDriveToken() {
  // Drive playback reads the DRIVE slot's own token (v2, Dec 5, 2026):
  // the session's provider_token belongs to whichever Google flow ran
  // last, so it cannot serve Drive after a YouTube tap.
  return readGoogleToken(DRIVE_FLOW);
}

// The initial station queue (music-shaped): the first track is always
// "The Grid" (Merlin's order), then the rest of the Legacy station in
// its curated order.
function initialMusicQueue() {
  return buildQueue(false, null).map(stationTrackToMusicTrack).filter(Boolean);
}

function readSourceLS() {
  try {
    const raw = window.localStorage.getItem(LS_SOURCE);
    return normalizeSource(isValidSource(raw) ? raw : SOURCES.NEXUS);
  } catch {
    return SOURCES.NEXUS;
  }
}

function storeSourceLS(source) {
  try {
    window.localStorage.setItem(LS_SOURCE, source);
  } catch {}
}

export function RadioProvider({ children }) {
  const [shuffle, setShuffle] = useState(() => (typeof window === 'undefined' ? true : readLS(LS_SHUFFLE, true)));
  // Default MINIMIZED on a first visit (all-links sweep, Dec 20, 2026):
  // the slim bar overlapped page controls on 91 of 336 probed routes.
  // A stored preference always wins (readLS fallback only fires when
  // the key is absent); the Concourse Radio tile un-minimizes and
  // opens the library (RadioBar's olympus:concourse-open handler),
  // and that choice is what gets stored from then on.
  const [minimized, setMinimized] = useState(() => (typeof window === 'undefined' ? true : readLS(LS_MINIMIZED, true)));
  const [expanded, setExpanded] = useState(false);
  // Collaborate invite: retired with the ENCOM ritual — the station is now an
  // album, not a collaborative playlist. The card stays dormant (never shown);
  // the component and dismiss plumbing remain so nothing else breaks.
  const [collabDismissed, setCollabDismissed] = useState(true);
  const showCollabInvite = false;
  const [initialPlayback, setInitialPlayback] = useState(null);
  const [queue, setQueue] = useState(() => initialMusicQueue());
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [engineReady, setEngineReady] = useState(false);
  const [engineError, setEngineError] = useState(null);
  const [engineEmbed, setEngineEmbed] = useState(null);
  const [engineNote, setEngineNote] = useState(null);
  const [isPreview, setIsPreview] = useState(false);
  const [contribVersion, setContribVersion] = useState(0);
  const [source, setSourceState] = useState(() => {
    if (typeof window === 'undefined') return SOURCES.NEXUS;
    return readSourceLS();
  });
  const [spotify, setSpotify] = useState({
    status: 'unknown',
    displayName: '',
    product: 'unknown',
    premium: false,
    connecting: false,
    error: null,
    revoked: false,
  });
  const [library, setLibrary] = useState([]);
  const [libraryLoaded, setLibraryLoaded] = useState(false);

  // The playback engine (one per mount). Created client-side only.
  const engineRef = useRef(null);
  const startedRef = useRef(false);
  const controllerRef = useRef(null);
  const indexRef = useRef(0);
  const queueRef = useRef(queue);
  const playingRef = useRef(false);
  const shuffleRef = useRef(false);
  const soundOnRef = useRef(true);
  const sourceRef = useRef(source);
  const spotifyRef = useRef(spotify);
  const libraryRef = useRef(library);
  const advanceGateRef = useRef(createAdvanceGate());
  const pathname = usePathname();

  useEffect(() => { queueRef.current = queue; }, [queue]);
  useEffect(() => { indexRef.current = index; }, [index]);
  useEffect(() => { playingRef.current = playing; }, [playing]);
  useEffect(() => { shuffleRef.current = shuffle; }, [shuffle]);
  useEffect(() => { soundOnRef.current = soundOn; }, [soundOn]);
  useEffect(() => { sourceRef.current = source; }, [source]);
  useEffect(() => { spotifyRef.current = spotify; }, [spotify]);
  useEffect(() => { libraryRef.current = library; }, [library]);

  // --- the playback engine ----------------------------------------------
  // Created once, client-side. The radio's capabilities: Premium when
  // the connected Spotify account is a Premium one; Apple Music when
  // the user authorized MusicKit (in /music). The engine falls through
  // the resolver's candidates on its own — paid, then free, then
  // preview, then the anonymous embed.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const engine = createPlaybackEngine({
      getBearer,
      getSpotifyToken: () => fetchSpotifyAccessToken(getBearer),
      getAppleToken: () => fetchAppleDeveloperToken(),
      getDriveToken,
      resolveOwned: (track) => resolveCloudSrc(track, { getBearer, getDriveToken }),
      spotifyEmbed: { getController: () => controllerRef.current },
      capabilities: () => ({
        spotifyPremium: spotifyRef.current.premium === true,
        // Apple Music when the user authorized it in /music (the flag
        // the Connect flow sets — the engine never pops the Apple
        // sign-in sheet on its own).
        appleMusic: appleMusicAuthorized(),
      }),
      mediaAlbum: 'Nexus Radio',
      onState: (payload) => {
        // Only the engine's state for the selected queue track
        // drives the bar/icon; stale reports are dropped.
        const selected = queueRef.current[indexRef.current];
        if (isStaleEngineState(selected ? selected.id : null, payload)) return;
        setPlaying(payload.playing);
        if (payload.playing) setEngineError(null);
      },
      onPreview: (preview) => setIsPreview(preview === true),
      onNote: (note) => setEngineNote(note),
      onEmbed: (embed) => setEngineEmbed(embed && embed.kind ? embed : null),
      onEnded: (track) => {
        const q = queueRef.current;
        const selected = q[indexRef.current];
        if (track && selected && track.id !== selected.id) return; // stale end
        if (q.length > 1 && advanceGateRef.current.claim('ended', selected ? selected.id : null)) {
          loadTrack(nextIndex(q, indexRef.current), true);
        }
      },
      onNext: () => {
        const q = queueRef.current;
        const selected = q[indexRef.current];
        if (q.length > 1 && advanceGateRef.current.claim('next', selected ? selected.id : null)) {
          loadTrack(nextIndex(q, indexRef.current), true);
        }
      },
      onPrev: () => {
        const q = queueRef.current;
        if (q.length > 1) loadTrack(prevIndex(q, indexRef.current), true);
      },
      onError: (message) => {
        setPlaying(false);
        setEngineError(message || 'Could not play this track.');
      },
    });
    engineRef.current = engine;
    setEngineReady(true);
    return () => {
      try { engine.destroy(); } catch {}
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- source -------------------------------------------------------------
  const setSource = useCallback((next) => {
    const normalized = normalizeSource(next);
    setSourceState(normalized);
    storeSourceLS(normalized);
    // Switching source pauses whatever was playing (clear cause/effect).
    try { engineRef.current?.pause(); } catch {}
    setPlaying(false);
    if (normalized === SOURCES.MY_MUSIC) {
      // The listener's own library, in library order (shuffled if on).
      const lib = libraryRef.current || [];
      const q = shuffleRef.current ? shuffleTracks(lib) : [...lib];
      setQueue(q);
      setIndex(0);
      indexRef.current = 0;
    } else {
      // Back to the house station — "The Grid" first (Merlin's order).
      const q = buildQueue(shuffleRef.current, null).map(stationTrackToMusicTrack).filter(Boolean);
      setQueue(q);
      setIndex(0);
      indexRef.current = 0;
    }
    // Persist server-side (best effort; localStorage is the fallback).
    (async () => {
      try {
        const bearer = await getBearer();
        if (!bearer) return;
        await fetch('/api/spotify/prefs', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${bearer}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ source: normalized }),
        });
      } catch {}
    })();
  }, []);

  // The listener's /music library (same library /music shows — the
  // server is the source of truth, localStorage the offline fallback).
  // Loads on mount and whenever the listener switches to My Music, so
  // songs added in /music show up here without a reload.
  const loadLibrary = useCallback(async () => {
    const bearer = await getBearer();
    let tracks = null;
    if (bearer) {
      const res = await fetchMusicLibrary(getBearer);
      if (res.ok) tracks = res.tracks || [];
    }
    if (!tracks) {
      try {
        const raw = window.localStorage.getItem(LIBRARY_STORAGE_KEY);
        tracks = raw ? deserializeLibrary(JSON.parse(raw)) : [];
      } catch {
        tracks = [];
      }
    }
    setLibrary(Array.isArray(tracks) ? tracks : []);
    setLibraryLoaded(true);
    // If the radio is on My Music right now, the queue follows the
    // library (keeping the current track at the head if still there).
    if (sourceRef.current === SOURCES.MY_MUSIC) {
      const currentId = queueRef.current[indexRef.current]?.id;
      const lib = Array.isArray(tracks) ? tracks : [];
      const q = shuffleRef.current ? shuffleTracks(lib) : [...lib];
      const keepAt = currentId ? q.findIndex((t) => t.id === currentId) : -1;
      if (keepAt > 0) {
        const [kept] = q.splice(keepAt, 1);
        q.unshift(kept);
      }
      setQueue(q);
      setIndex(0);
      indexRef.current = 0;
    }
  }, []);

  useEffect(() => {
    loadLibrary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (source === SOURCES.MY_MUSIC) loadLibrary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  // --- queue rebuild (station side) ---------------------------------------
  // Called when the station's contribution surface changes (a pocket
  // universe joins or leaves) or when the listener hits "reshuffle".
  // The current track, if still in the new queue, moves to the head.
  const rebuildQueue = useCallback((shuffleOn, keepUri) => {
    const currentUri = keepUri || queueRef.current[indexRef.current]?.spotifyUri || queueRef.current[indexRef.current]?.uri || null;
    const q = buildQueue(shuffleOn, currentUri).map(stationTrackToMusicTrack).filter(Boolean);
    setQueue(q);
    setIndex(0);
    indexRef.current = 0;
  }, []);

  useEffect(() => {
    if (contribVersion === 0) return;
    if (sourceRef.current !== SOURCES.NEXUS) return;
    rebuildQueue(shuffleRef.current, null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contribVersion]);

  // --- persisted state ------------------------------------------------------
  // Source: localStorage copy read on mount; server copy wins if it
  // answers (applied below). Shuffle + minimize live in their own
  // localStorage keys (head's pattern — not in ui-settings, whose
  // shape is only { sound, vgogh }).
  useEffect(() => {
    setInitialPlayback(loadPlaybackState(typeof window !== 'undefined' ? window.sessionStorage : null));
    // Server-side source wins over the local copy.
    (async () => {
      try {
        const bearer = await getBearer();
        if (!bearer) return;
        const res = await fetch('/api/spotify/prefs', {
          headers: { Authorization: `Bearer ${bearer}` },
          cache: 'no-store',
        });
        if (!res.ok) return;
        const body = await res.json().catch(() => null);
        const prefs = body && body.source;
        if (!prefs) return;
        const normalized = normalizeSource(prefs);
        setSourceState(normalized);
        sourceRef.current = normalized;
        storeSourceLS(normalized);
      } catch {}
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try { window.localStorage.setItem(LS_SHUFFLE, shuffle ? '1' : '0'); } catch {}
  }, [shuffle]);
  useEffect(() => {
    try { window.localStorage.setItem(LS_MINIMIZED, minimized ? '1' : '0'); } catch {}
  }, [minimized]);

  // Master sound wiring: the localStorage cache paints instantly;
  // the Settings sheet broadcasts changes on UI_SETTINGS_EVENT (the
  // Concourse also dispatches it when the account copy lands).
  useEffect(() => {
    const cached = readUiSettingsCache(typeof window !== 'undefined' ? window.localStorage : null);
    if (cached) {
      soundOnRef.current = cached.sound;
      setSoundOn(cached.sound);
    }
    const onChange = (e) => {
      const next = resolveUiSettings(e?.detail?.settings);
      soundOnRef.current = next.sound;
      setSoundOn(next.sound);
    };
    window.addEventListener(UI_SETTINGS_EVENT, onChange);
    return () => window.removeEventListener(UI_SETTINGS_EVENT, onChange);
  }, []);

  // Session playback state: saves the current track/queue on every
  // change (survives reloads, never autoplays).
  useEffect(() => {
    if (sourceRef.current !== SOURCES.NEXUS) return;
    savePlaybackState(typeof window !== 'undefined' ? window.sessionStorage : null, {
      index,
      queue: queue.map((t) => ({
        uri: t.spotifyUri || t.uri || '',
        title: t.title,
        artist: t.artist,
        source: t.source,
        moduleId: null,
        moduleName: t.moduleName || STATION.shortName,
      })),
      wasPlaying: playing,
    });
  }, [queue, index, playing]);

  // Master sound gate: fx follow the flag immediately; turning sound
  // off pauses playback (least destructive — nothing unloads, the
  // station resumes only when the user presses play with sound on).
  useEffect(() => {
    setFxEnabled(soundOn);
    if (!soundOn) {
      const ctl = engineRef.current;
      try { if (ctl && typeof ctl.pause === 'function') ctl.pause(); } catch {}
      setPlaying(false);
    }
  }, [soundOn]);

  // Restore the session queue on mount (never autoplays).
  useEffect(() => {
    if (!initialPlayback) return;
    const restored = (initialPlayback.tracks || [])
      .map(stationTrackToMusicTrack)
      .filter(Boolean);
    if (restored.length > 0) {
      setQueue(restored);
      queueRef.current = restored;
      const idx = Number.isInteger(initialPlayback.index) ? initialPlayback.index : 0;
      const safeIdx = Math.min(Math.max(idx, 0), restored.length - 1);
      setIndex(safeIdx);
      indexRef.current = safeIdx;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPlayback]);

  // --- playback -------------------------------------------------------------
  const loadTrack = useCallback((i, autoplay = true) => {
    const q = queueRef.current;
    if (!q.length) return;
    const safe = Math.min(Math.max(i, 0), q.length - 1);
    setIndex(safe);
    indexRef.current = safe;
    advanceGateRef.current.reset(q[safe] ? q[safe].id : null);
    if (!autoplay) return;
    const engine = engineRef.current;
    if (!engine) return;
    startedRef.current = true;
    engine.playTrack(q[safe]);
  }, []);

  const togglePlay = useCallback(() => {
    if (!soundOnRef.current) return; // master sound off — the radio stays paused
    const engine = engineRef.current;
    if (!engine) return; // engine not ready — button shows its loading state
    if (playingRef.current) {
      try { engine.pause(); } catch {}
      return;
    }
    const q = queueRef.current;
    if (!q.length) return;
    if (!startedRef.current) {
      // Nothing has played yet this mount — start the current track.
      loadTrack(indexRef.current, true);
      return;
    }
    try {
      const resumed = engine.resume();
      if (resumed && typeof resumed.catch === 'function') {
        resumed.catch(() => loadTrack(indexRef.current, true));
      }
    } catch {
      loadTrack(indexRef.current, true);
    }
  }, [loadTrack]);

  const next = useCallback(() => {
    // Manual Next vs natural ended: one advance per track total.
    const selected = queueRef.current[indexRef.current];
    if (selected && !advanceGateRef.current.claim('next', selected.id)) return;
    loadTrack(nextIndex(queueRef.current, indexRef.current), true);
  }, [loadTrack]);

  const prev = useCallback(() => {
    loadTrack(prevIndex(queueRef.current, indexRef.current), true);
  }, [loadTrack]);

  const playLibraryAt = useCallback((i) => {
    if (sourceRef.current !== SOURCES.MY_MUSIC) return;
    loadTrack(i, true);
  }, [loadTrack]);

  // Real playback events from the official Spotify embed (the
  // last-resort transport). The engine reports audio/SDK/MusicKit
  // state itself; the embed only reports here.
  const handlePlaybackUpdate = useCallback((e) => {
    // Report to the engine and nowhere else. This listener used to
    // setPlaying + advance directly, so a stale/paused embed flipped
    // the bar's icon and skipped tracks while another transport (or
    // the /music page player) was the one actually playing. The
    // engine accepts the update only while the embed candidate is
    // current and fires the natural end once; the bar paints from
    // engine onState.
    const engine = engineRef.current;
    if (engine) engine.reportSpotifyEmbedState(e && e.data);
  }, []);

  const registerController = useCallback((ctl) => {
    controllerRef.current = ctl;
  }, []);

  // --- Module contribution API (the "other items add to it" surface) ---
  // Usage from any pocket universe:
  //   const { contribute, removeContribution } = useRadio();
  //   useEffect(() => {
  //     contribute('nova', 'NOVA', [{ uri: 'spotify:track:…', title, artist }]);
  //     return () => removeContribution('nova');
  //   }, []);
  // Community edits to the actual Spotify playlist happen through Spotify's
  // own invite-collaborators — this only shapes in-app playback order.
  const contribute = useCallback((moduleId, moduleName, tracks) => {
    const res = contributionStore.contribute(moduleId, moduleName, tracks);
    if (res.ok) setContribVersion((v) => v + 1);
    return res;
  }, []);

  const removeContribution = useCallback((moduleId) => {
    const removed = contributionStore.removeContribution(moduleId);
    if (removed) setContribVersion((v) => v + 1);
    return removed;
  }, []);

  const contributions = useMemo(
    () => contributionStore.list(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [contribVersion]
  );

  // Dock paradigm: the radio registers itself in the shared window-dock
  // registry so the future universal dock picks it up automatically.
  // Until that dock ships, the radio renders its own interim dock chip.
  const restoreFromDock = useCallback(() => setMinimized(false), []);
  useEffect(() => {
    registerDockEntry({
      id: 'nexus-radio',
      title: 'Radio',
      module: 'launcher',
      minimized,
      onRestore: restoreFromDock,
    });
    return () => { unregisterDockEntry('nexus-radio'); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- toggle ---------------------------------------------------------------
  const toggleShuffle = useCallback(() => {
    const nextShuffle = !shuffleRef.current;
    setShuffle(nextShuffle);
    shuffleRef.current = nextShuffle;
    // Rebuild the current source's queue with the new order. For the
    // station the current track moves to the head; for the library the
    // queue re-shuffles in library order (or back to library order).
    if (sourceRef.current === SOURCES.MY_MUSIC) {
      const lib = libraryRef.current || [];
      const q = nextShuffle ? shuffleTracks(lib) : [...lib];
      setQueue(q);
      setIndex(0);
      indexRef.current = 0;
    } else {
      rebuildQueue(nextShuffle, null);
    }
  }, [rebuildQueue]);

  const dismissCollabInvite = useCallback(() => {
    setCollabDismissed(true);
  }, []);

  // --- Spotify OAuth actions --------------------------------------------

  // Reads the stored connection (refreshing the token server-side if needed).
  const refreshSpotifyStatus = useCallback(async () => {
    const bearer = await getBearer();
    if (!bearer) {
      setSpotify((s) => ({ ...s, status: 'disconnected' }));
      return { connected: false };
    }
    try {
      const res = await fetch('/api/spotify/token', {
        headers: { Authorization: `Bearer ${bearer}` },
      });
      if (!res.ok) {
        setSpotify((s) => ({ ...s, status: 'disconnected' }));
        return { connected: false };
      }
      const data = await res.json();
      if (!data?.connected) {
        setSpotify((s) => ({
          ...s,
          status: 'disconnected',
          revoked: data?.revoked === true,
          error: data?.revoked === true
            ? 'Your Spotify connection was revoked. Connect again to keep using My Music.'
            : null,
        }));
        // No fallback to Nexus: My Music is the /music library, and the
        // library does not need Spotify — disconnecting Spotify only
        // drops Premium playback, not the source.
        return { connected: false };
      }
      setSpotify((s) => ({
        ...s,
        status: 'connected',
        displayName: data.display_name || s.displayName,
        product: data.product || 'unknown',
        premium: data.product === 'premium',
        connecting: false,
        error: null,
        revoked: false,
      }));
      return data;
    } catch {
      // Network hiccup — leave the last known state alone (honest: unknown).
      return { connected: false };
    }
  }, []);

  // Short-lived access token for Spotify's own Web API / Playback SDK.
  // The refresh token never leaves the server.
  const getSpotifyToken = useCallback(async () => {
    const data = await refreshSpotifyStatus();
    return data && data.connected ? data : null;
  }, [refreshSpotifyStatus]);

  // Starts the Authorization Code + PKCE flow on Spotify's own login page.
  const connectSpotify = useCallback(async () => {
    if (!SPOTIFY_CLIENT_ID) {
      setSpotify((s) => ({ ...s, error: 'Spotify sign-in is not configured yet.' }));
      return;
    }
    const bearer = await getBearer();
    if (!bearer) {
      setSpotify((s) => ({ ...s, error: 'Sign in to Nexus first, then connect Spotify.' }));
      return;
    }
    setSpotify((s) => ({ ...s, connecting: true, error: null }));
    try {
      const verifier = randomString(64);
      const state = randomString(32);
      const challenge = await codeChallenge(verifier);
      const redirectUri = redirectUriFor(window.location.origin);
      try {
        window.sessionStorage.setItem(SS_VERIFIER, verifier);
        window.sessionStorage.setItem(SS_STATE, state);
        window.sessionStorage.setItem(SS_REDIRECT_URI, redirectUri);
      } catch {}
      const url = buildAuthorizeUrl({
        clientId: SPOTIFY_CLIENT_ID,
        redirectUri,
        state,
        challenge,
      });
      window.location.assign(url);
    } catch {
      setSpotify((s) => ({ ...s, connecting: false, error: 'Could not start Spotify sign-in. Please try again.' }));
    }
  }, []);

  // Finishes the flow after /api/spotify/callback bounces back to the app.
  // Runs once on mount: verifies `state`, exchanges code+verifier server-side.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get('spotify_code');
    const returnedState = params.get('spotify_state');
    const spotifyError = params.get('spotify_error');

    const cleanUrl = () => {
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('spotify_code');
        url.searchParams.delete('spotify_state');
        url.searchParams.delete('spotify_error');
        window.history.replaceState({}, '', url.toString());
      } catch {}
    };

    if (spotifyError) {
      cleanUrl();
      setSpotify((s) => ({
        ...s,
        connecting: false,
        error: spotifyError === 'denied'
          ? 'Spotify sign-in was cancelled — nothing was connected.'
          : 'Spotify sign-in failed. Please try again.',
      }));
      return;
    }
    if (!code) return;

    (async () => {
      let verifier = null;
      let redirectUri = null;
      try {
        const expectedState = window.sessionStorage.getItem(SS_STATE);
        verifier = window.sessionStorage.getItem(SS_VERIFIER);
        redirectUri = window.sessionStorage.getItem(SS_REDIRECT_URI);
        window.sessionStorage.removeItem(SS_STATE);
        window.sessionStorage.removeItem(SS_VERIFIER);
        window.sessionStorage.removeItem(SS_REDIRECT_URI);
        if (!expectedState || expectedState !== returnedState) {
          throw new Error('state-mismatch');
        }
      } catch {
        cleanUrl();
        setSpotify((s) => ({
          ...s,
          connecting: false,
          error: "That sign-in didn't match this browser session. Please try connecting again.",
        }));
        return;
      }
      cleanUrl();
      const bearer = await getBearer();
      if (!bearer) {
        setSpotify((s) => ({ ...s, connecting: false, error: 'Sign in to Nexus first, then connect Spotify.' }));
        return;
      }
      setSpotify((s) => ({ ...s, connecting: true, error: null }));
      try {
        const res = await fetch('/api/spotify/exchange', {
          method: 'POST',
          headers: { Authorization: `Bearer ${bearer}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, code_verifier: verifier, redirect_uri: redirectUri }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.connected) {
          throw new Error(data?.error || 'Spotify sign-in failed. Please try again.');
        }
        await refreshSpotifyStatus();
        // Connected — move the listener onto their music (clear
        // cause/effect): their Spotify content lives in the library now.
        setSource(SOURCES.MY_MUSIC);
      } catch (e) {
        setSpotify((s) => ({ ...s, connecting: false, error: e?.message || 'Spotify sign-in failed.' }));
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Quietly resolve the connection state on mount.
  useEffect(() => {
    refreshSpotifyStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const disconnectSpotify = useCallback(async () => {
    const bearer = await getBearer();
    if (bearer) {
      try {
        await fetch('/api/spotify/disconnect', {
          method: 'POST',
          headers: { Authorization: `Bearer ${bearer}` },
        });
      } catch {
        // Even if the request fails, the local state clears — the server
        // row is deleted on the next successful attempt or token refresh.
      }
    }
    setSpotify((s) => ({
      ...s, status: 'disconnected', displayName: '', product: 'unknown',
      premium: false, connecting: false, error: null, revoked: false,
    }));
    // No source switch: My Music is the /music library, and the
    // library does not need Spotify.
  }, []);

  // On /music the page player is the single source of truth: the
  // radio pauses and its sheet closes, so two engines never play or
  // advance over each other and the Spotify preview card cannot sit
  // stuck over the My Music list. Leaving /music does not auto-
  // resume — the listener presses play.
  useEffect(() => {
    if (pathname !== '/music') return;
    try { engineRef.current?.pause(); } catch {}
    setPlaying(false);
    setExpanded(false);
  }, [pathname]);

  const current = queue[index] || null;
  useEffect(() => {
    updateDockEntry('nexus-radio', {
      minimized,
      title: current ? `Radio — ${current.title}` : 'Radio',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minimized, current?.spotifyUri, current?.id]);

  const value = useMemo(() => ({
    station: STATION,
    stationTrackCount: STATION_TRACKS.length,
    queue,
    index,
    current: queue[index] || null,
    playing,
    soundOn,
    engineReady,
    engineError,
    engineEmbed,
    engineNote,
    isPreview,
    shuffle,
    minimized,
    expanded,
    contributions,
    // Collaborate invite (retired — always false; card stays dormant).
    isFirstLoad: false,
    showCollabInvite,
    dismissCollabInvite,
    togglePlay,
    next,
    prev,
    toggleShuffle,
    setMinimized,
    setExpanded,
    playAt: (i) => loadTrack(i, true),
    contribute,
    removeContribution,
    registerController,
    handlePlaybackUpdate,
    reshuffle: () => {
      if (sourceRef.current === SOURCES.MY_MUSIC) {
        const lib = libraryRef.current || [];
        setQueue(shuffleRef.current ? shuffleTracks(lib) : [...lib]);
        setIndex(0);
        indexRef.current = 0;
      } else {
        rebuildQueue(shuffleRef.current, null);
      }
    },
    // --- Playback source toggle ("Nexus Radio" <-> "My Music") ---
    source,
    sourceLabel: SOURCE_LABELS[source] || SOURCE_LABELS[SOURCES.NEXUS],
    setSource,
    spotify,
    spotifyConfigured: SPOTIFY_CLIENT_ID.length > 0,
    connectSpotify,
    disconnectSpotify,
    refreshSpotifyStatus,
    getSpotifyToken,
    // --- The listener's /music library (the "My Music" source) ---
    library,
    libraryLoaded,
    libraryIndex: source === SOURCES.MY_MUSIC ? index : -1,
    playLibraryAt,
  }), [
    queue, index, playing, soundOn, engineReady, engineError, engineEmbed,
    engineNote, isPreview, shuffle, minimized, expanded, contributions,
    togglePlay, next, prev, toggleShuffle, contribute, removeContribution,
    registerController, handlePlaybackUpdate, rebuildQueue, source, setSource,
    spotify, connectSpotify, disconnectSpotify, refreshSpotifyStatus,
    getSpotifyToken, showCollabInvite, dismissCollabInvite, library,
    libraryLoaded, playLibraryAt,
  ]);

  return <RadioContext.Provider value={value}>{children}</RadioContext.Provider>;
}

export function useRadio() {
  const ctx = useContext(RadioContext);
  if (!ctx) throw new Error('useRadio must be used inside <RadioProvider>');
  return ctx;
}

// Non-hook access for modules that can't use hooks (same shared store).
export function getRadioContributions() {
  return contributionStore;
}

export { shuffleTracks };
