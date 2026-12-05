// app/music/page.jsx — MUSIC (Merlin, Dec 4, 2026).
//
// Your music library, on Olympus. Bring lists from Spotify, Apple Music &
// YouTube Music into one place, find each song on YouTube, add its audio
// file — files you add play with no connection. Plays in the background,
// from the lock screen, with a proper queue. No monthly fee to keep.
//
// Built from the standalone Music.html Merlin uploaded, as a real Olympus
// route (not an iframe). The preview's limit is gone: the library is
// per-user — it saves to your account and follows you to any device you
// sign in on (Supabase, one row per account), with localStorage as the
// offline cache and the signed-out fallback. Files you add stream from
// your own private Storage bucket (signed URLs) — nothing is kept on the
// device unless you tap Download for offline on that track. YouTube-linked
// tracks still need the app open until an audio file is attached to them —
// that limit is real and the page says so, it does not pretend otherwise.
// Spotify / Apple Music imports play 30-second previews straight from the
// service (Spotify needs your account connected; Apple uses the public
// iTunes lookup). Full playback is built: Spotify Premium plays full
// tracks through the Web Playback SDK, and Apple Music plays full tracks
// through MusicKit (needs the Apple Developer key — the onboarding row
// says so, with the cost). The source resolver picks the best source
// automatically — paid services first, then free ones — with no prompt,
// and the shared playback engine (lib/music/playback.js) plays it, the
// same engine the site radio uses. Signing into Spotify from /music
// lands back on /music (its own callback route).
//
// PWA background play: Olympus already ships a PWA manifest (display
// standalone, scope /). This page keeps the audio element alive and the
// Media Session wired, and it NEVER auto-pauses when the app goes hidden
// — that is the whole point. The phone is the real proof for background
// playback; the probe can only check the wiring.
//
// Design: the uploaded HTML's own look, with every class prefixed mu- so
// its styles cannot leak into the site-wide header, radio dock, or other
// pages. System fonts only — no Google Fonts fetch (the build's font
// handling + offline-first goal).

'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEMO_TRACKS,
  colorFor,
  initials,
  fmt,
  parseImportLines,
  parseYouTubeId,
  trackFromFileName,
  isOfflineReady,
  isCloudTrack,
  isDownloaded,
  cloudKind,
  isDuplicateTrack,
  sourceName,
  filterTracks,
  exportLibrary,
  importLibraryJson,
  advanceTrack,
  previousTrack,
  loadLibrary,
  saveLibrary,
  saveFileBlob,
  deleteFileBlob,
  loadAllFileBlobs,
  makeTrack,
  youTubeSearchUrl,
} from '@/lib/music/library';
import {
  fetchMusicLibrary,
  saveMusicLibrary,
  uploadTrackFile,
  deleteCloudFile,
  chooseInitialLibrary,
  SYNC_DEBOUNCE_MS,
} from '@/lib/music/sync';
import { fetchItunesPreview, fetchSpotifyPreview, soundcloudEmbedUrl, isSoundCloudUrl } from '@/lib/music/service-streams';
import { searchItunes, searchSpotify, ytMusicSearchUrl, listSpotifyPlaylists, listSpotifyPlaylistTracks } from '@/lib/music/search';
import { checkYouTubeAccess, listOwnPlaylists, listPlaylistTracks, pullYouTubeMusicLibrary, YT_LAST_SYNC_KEY, YT_SYNC_MIN_INTERVAL_MS } from '@/lib/music/youtube';
import { GOOGLE_SCOPES } from '@/lib/music/google-scopes';
import { resolveTrackSources } from '@/lib/music/sources';
import { createPlaybackEngine } from '@/lib/music/playback';
import { resolveCloudSrc } from '@/lib/music/cloud-urls';
import { fetchSpotifyAccessToken } from '@/lib/music/spotify-player';
import { fetchAppleDeveloperToken, configureMusicKit, authorizeAppleMusic, appleMusicConfigured, appleMusicAuthorized, setAppleMusicAuthorized } from '@/lib/music/musickit';
import { loadSpotifyIframeApi } from '@/lib/music/spotify-embed-api';
import { spotifyUpgradeNote, appleUpgradeNote } from '@/lib/music/paid-plans';
import { driveTokenFromSession, ensureDriveFolder, uploadDriveFile, searchDriveAudio, trashDriveFile, DRIVE_FOLDER_KEY } from '@/lib/music/drive';
import { fetchOneDriveStatus, uploadOneDriveFile, searchOneDriveAudio } from '@/lib/music/onedrive';
import { fetchDropboxStatus, uploadDropboxFile, searchDropboxAudio } from '@/lib/music/dropbox';
import { driveSearchItemsToTracks, driveLabel } from '@/lib/music/drives';
import { supabase } from '@/lib/supabase';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { randomString, codeChallenge, buildAuthorizeUrl as buildSpotifyAuthorizeUrl, redirectUriForMusic as spotifyRedirectUriForMusic } from '@/lib/radio/spotify-auth';
import { buildAuthorizeUrl as buildOneDriveAuthorizeUrl, redirectUriFor as onedriveRedirectUriFor } from '@/lib/onedrive/auth';
import { buildAuthorizeUrl as buildDropboxAuthorizeUrl, redirectUriFor as dropboxRedirectUriFor } from '@/lib/dropbox/auth';

const MUSIC_CSS = `
.mu-root{--bg:transparent;--surface:transparent;--surface2:rgba(255,255,255,.06);--text:#f5efe6;--muted:#cfc8bd;--line:rgba(255,255,255,.28);--accent:#e94e1b;--accent2:#111111;--green:#7ee2a8;--radius:18px;--player-bg:#111110;--player-text:#fff8f0;box-sizing:border-box;margin:0;background:transparent;color:var(--text);font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;-webkit-font-smoothing:antialiased;min-height:100vh;text-shadow:0 1px 10px rgba(0,0,0,.55)}
.mu-bg{position:fixed;inset:0;z-index:0;overflow:hidden;background:#0a1030}
.mu-bgPoster{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.mu-bgVideo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
@media (prefers-reduced-motion: reduce){.mu-bgVideo{display:none}}
.mu-wrap{position:relative;z-index:1}
.mu-root *{box-sizing:border-box}
.mu-root a{color:inherit}
.mu-root button,.mu-root input,.mu-root textarea,.mu-root select{font:inherit}
.mu-root button{min-height:44px}
.mu-wrap{max-width:760px;margin:0 auto;padding:20px 18px 0}
.mu-toprow{display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center}
.mu-eyebrow{font-size:11px;letter-spacing:.14em;text-transform:uppercase;font-weight:700;color:var(--accent)}
.mu-wrap h1{font-family:Georgia,'Times New Roman',serif;font-size:44px;line-height:.95;letter-spacing:-.02em;margin:8px 0 8px;font-weight:900;text-align:center}
.mu-wrap h1 em{font-style:normal;color:var(--accent)}
.mu-sub{color:var(--muted);font-size:15px;line-height:1.5;max-width:520px;margin:0 auto;text-align:center}
.mu-stats{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;justify-content:center}
.mu-pill{font-size:12px;font-weight:600;background:transparent;border:1px solid var(--line);padding:7px 10px;border-radius:999px}
.mu-pill b{color:var(--accent)}
.mu-pipeline{display:grid;grid-template-columns:1fr auto 1fr auto 1fr;align-items:center;gap:8px;background:transparent;color:var(--text);border:1px solid var(--line);border-radius:16px;padding:14px 14px;margin:18px 0}
.mu-pipeStep{text-align:center}
.mu-pipeStep strong{display:block;font-size:13px}
.mu-pipeStep span{font-size:11px;opacity:.7}
.mu-arrow{opacity:.5;font-size:18px}
@media(max-width:640px){.mu-wrap h1{font-size:36px}.mu-pipeline{grid-template-columns:1fr}.mu-arrow{transform:rotate(90deg);justify-self:center}}
.mu-tools{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:16px 0}
@media(max-width:640px){.mu-tools{grid-template-columns:1fr}}
.mu-tool{background:transparent;border:1px solid var(--line);border-radius:var(--radius);padding:16px}
.mu-tool h3{margin:0 0 4px;font-size:15px;text-align:center}
.mu-tool p{margin:0 0 12px;color:var(--muted);font-size:13px;line-height:1.5;text-align:center}
.mu-field{display:flex;gap:8px}
.mu-field input,.mu-field textarea{flex:1;min-width:0;background:rgba(0,0,0,.35);border:1px solid var(--line);border-radius:12px;padding:12px 12px;color:var(--text)}
.mu-field input::placeholder,.mu-field textarea::placeholder{color:var(--muted)}
.mu-field textarea{width:100%;min-height:86px;resize:vertical}
.mu-btn{border:0;border-radius:999px;padding:0 16px;font-weight:700;cursor:pointer;background:var(--accent);color:white;white-space:nowrap}
.mu-btn.mu-secondary{background:var(--player-bg);color:var(--player-text)}
.mu-btn.mu-ghost{background:transparent;color:var(--text);border:1px solid var(--line)}
.mu-smallNote{font-size:12px;color:var(--muted);margin-top:8px;line-height:1.5}
.mu-searchBar{display:flex;gap:8px;margin:20px 0 10px;align-items:center}
.mu-searchBar input{flex:1;background:rgba(0,0,0,.35);border:1px solid var(--line);border-radius:999px;padding:13px 16px;color:var(--text)}
.mu-searchBar input::placeholder{color:var(--muted)}
.mu-catSlider{position:sticky;top:0;z-index:30;display:flex;gap:14px;overflow-x:auto;padding:10px 4px 8px;margin:0 -4px;background:rgba(10,16,48,.94);border-bottom:1px solid var(--line);backdrop-filter:blur(6px);scrollbar-width:none}
.mu-catSlider::-webkit-scrollbar{display:none}
.mu-catSlider .mu-orbAction{flex:0 0 auto}
.mu-tool,.mu-category,.mu-queueSection,.mu-how,.mu-listHead,#mu-songs,#mu-search,#mu-more{scroll-margin-top:118px}
.mu-orbRowWrap{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;margin:16px 0 6px}
.mu-discoHead{font-size:13px;font-weight:800;margin:16px 4px 6px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
.mu-discoNote{font-size:13px;color:var(--muted);line-height:1.55;margin:4px 4px 10px}
.mu-list{margin-top:8px;display:flex;flex-direction:column;gap:8px}
.mu-track{display:flex;align-items:center;gap:12px;background:transparent;border:1px solid var(--line);border-radius:16px;padding:10px 12px}
.mu-track.mu-playing{border-color:var(--accent);outline:2px solid color-mix(in srgb, var(--accent) 25%, transparent)}
.mu-art{width:52px;height:52px;border-radius:12px;flex:0 0 52px;display:grid;place-items:center;font-weight:800;color:white;font-size:18px;letter-spacing:-.02em}
.mu-trackInfo{flex:1;min-width:0}
.mu-trackInfo strong{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px}
.mu-trackInfo span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--muted);font-size:12px;margin-top:2px}
.mu-badge{font-size:10px;letter-spacing:.06em;text-transform:uppercase;font-weight:800;padding:4px 6px;border-radius:999px;background:transparent;border:1px solid var(--line)}
.mu-empty{border:1.5px dashed var(--line);border-radius:16px;padding:28px 18px;text-align:center;color:var(--muted);background:transparent}
.mu-empty strong{color:var(--text);display:block;font-size:16px;margin-bottom:6px}
.mu-player{position:sticky;bottom:calc(104px + env(safe-area-inset-bottom, 0px));z-index:40;max-width:736px;margin:18px auto calc(104px + env(safe-area-inset-bottom, 0px));background:var(--player-bg);color:var(--player-text);border-radius:20px;padding:14px 14px 10px;box-shadow:0 16px 40px rgba(0,0,0,.28)}
.mu-player.mu-minimized{padding:10px 12px}
.mu-player.mu-minimized .mu-playerTop,.mu-player.mu-minimized .mu-progressWrap,.mu-player.mu-minimized .mu-controls,.mu-player.mu-minimized .mu-secondaryControls{display:none}
.mu-player.mu-minimized .mu-ytBox{display:none}
.mu-playerMini{display:none;align-items:center;gap:10px}
.mu-player.mu-minimized .mu-playerMini{display:flex}
.mu-playerMiniInfo{flex:1;min-width:0}
.mu-playerMiniInfo strong{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px}
.mu-playerMiniInfo span{display:block;font-size:12px;opacity:.65;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mu-playerTop{display:flex;gap:12px;align-items:center}
.mu-playerArt{width:54px;height:54px;border-radius:12px;display:grid;place-items:center;font-weight:800;color:white;flex:0 0 54px}
.mu-playerMeta{flex:1;min-width:0}
.mu-playerMeta strong{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px}
.mu-playerMeta span{font-size:12px;opacity:.65;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mu-playerMeta .mu-bgStatus{opacity:1;font-size:11px;font-weight:700;letter-spacing:.02em;margin-top:3px;color:#7ee2a8}
.mu-controls{display:flex;align-items:center;justify-content:center;gap:2px;margin-top:8px;flex-wrap:wrap}
.mu-progressWrap{display:flex;align-items:center;gap:10px;margin-top:8px;font-size:11px;opacity:.95}
.mu-progressWrap input{flex:1;accent-color:var(--accent)}
.mu-secondaryControls{display:flex;align-items:center;gap:8px;margin-top:6px;padding-top:8px;border-top:1px solid rgba(128,128,128,.18)}
.mu-volumeWrap{display:flex;align-items:center;gap:6px;flex:1;min-width:0}
.mu-volumeWrap input{flex:1;accent-color:var(--accent);max-width:130px}
.mu-queueBtn{margin-left:auto;display:flex;align-items:center;gap:7px;background:rgba(128,128,128,.14);border:1px solid rgba(128,128,128,.18);color:inherit;border-radius:999px;padding:0 12px;min-height:38px;font-size:12px;font-weight:700;cursor:pointer}
.mu-queueCount{background:var(--accent);color:#fff;min-width:20px;height:20px;border-radius:999px;display:grid;place-items:center;font-size:11px;padding:0 5px}
.mu-queueSection{margin-top:18px;background:transparent;border:1px solid var(--line);border-radius:var(--radius);padding:16px}
.mu-queueHead{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.mu-queueHead h3{margin:0;font-size:16px}
.mu-queueHead p{margin:4px 0 0;color:var(--muted);font-size:13px;line-height:1.45}
.mu-queueActions{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;margin-top:12px}
.mu-nowPlaying{display:flex;gap:12px;align-items:center;background:transparent;border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin-top:14px}
.mu-qList{margin-top:10px;display:flex;flex-direction:column;gap:6px}
.mu-qItem{display:flex;align-items:center;gap:10px;padding:9px 10px;border:1px solid var(--line);border-radius:12px;background:transparent}
.mu-qItem .mu-num{font-size:11px;font-weight:800;color:var(--muted);width:18px;text-align:center;flex:0 0 18px}
.mu-qItemInfo{flex:1;min-width:0}
.mu-qItemInfo strong{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mu-qItemInfo span{display:block;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mu-listHead{display:flex;align-items:center;justify-content:center;gap:14px;margin-top:18px}
.mu-listHead strong{font-size:15px}
.mu-listHeadBtns{display:flex;gap:8px;align-items:center}
.mu-ytBox{margin-top:10px;border-radius:12px;overflow:hidden;display:none}
.mu-ytBox.mu-open{display:block}
.mu-ytBox iframe{width:100%;height:200px;border:0;display:block}
.mu-footerSpacer{height:36px}
.mu-how{margin-top:22px;background:transparent;border:1px solid var(--line);border-radius:var(--radius);padding:16px}
.mu-how h3{margin:0 0 8px;text-align:center}
.mu-how ol{margin:0;padding-left:18px;color:var(--muted);font-size:13px;line-height:1.7}
.mu-toast{position:fixed;top:14px;left:50%;transform:translateX(-50%) translateY(-80px);background:#111;color:#fff;padding:12px 16px;border-radius:999px;font-size:13px;font-weight:600;z-index:50;transition:.3s;max-width:90vw;text-align:center}
.mu-toast.mu-show{transform:translateX(-50%) translateY(0)}
.mu-hiddenFile{display:none}
.mu-orbRow{display:flex;gap:22px;justify-content:center;margin:18px 0 6px}
.mu-orbAction{background:transparent;border:0;padding:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;min-height:0}
.mu-orbAction:disabled{opacity:.45;cursor:default}
.mu-orbCaption{font-size:12px;font-weight:700;color:var(--muted)}
.mu-destRow{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;margin:14px 0 4px}
.mu-destLabel{font-size:12px;font-weight:700;color:var(--muted);margin-right:2px}
.mu-category{margin-top:18px}
.mu-categoryHead{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;justify-content:center;text-align:center}
.mu-categoryHead h3{margin:0;font-size:15px}
.mu-categoryHead h3 span{color:var(--muted);font-weight:600}
.mu-categoryHead p{margin:0;color:var(--muted);font-size:12px}
.mu-onboard{position:fixed;inset:0;background:rgba(5,8,24,.94);z-index:70;display:flex;align-items:flex-end;justify-content:center}
.mu-onboardCard{background:#0a1030;color:var(--text);width:100%;max-width:560px;max-height:88vh;overflow-y:auto;border-radius:20px 20px 0 0;padding:20px 18px 24px}
.mu-onboardCard h2{margin:6px 0 8px;font-size:22px;text-align:center}
.mu-onboardCard p{margin:0 0 14px;color:var(--muted);font-size:13px;line-height:1.5;text-align:center}
.mu-serviceList{display:flex;flex-direction:column;gap:8px}
.mu-serviceRow{display:flex;align-items:center;gap:12px;background:transparent;border:1px solid var(--line);border-radius:14px;padding:12px}
.mu-onboardCta{display:flex;justify-content:center;margin-top:14px}
.mu-serviceInfo{flex:1;min-width:0}
.mu-serviceInfo strong{display:block;font-size:14px}
.mu-serviceKind{font-size:10px;letter-spacing:.06em;text-transform:uppercase;font-weight:800;color:var(--accent)}
.mu-serviceInfo span{display:block;font-size:12px;color:var(--muted);line-height:1.45;margin-top:2px}
.mu-serviceInfo .mu-serviceNote{color:var(--muted);font-size:11px}
`;

function artworkDataUri(track) {
  const c = colorFor(`${track.title}${track.artist}`);
  const ini = initials(track.title);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" rx="64" fill="${c}"/><text x="50%" y="54%" font-family="Arial" font-size="190" font-weight="800" fill="white" text-anchor="middle" dominant-baseline="middle">${ini}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export default function MusicPage() {
  const [tracks, setTracks] = useState([]);
  const [loaded, setLoaded] = useState(false);
  // Per-user sync: 'loading' until the first sync settles, 'account' when
  // the library is saved to the signed-in account, 'local' when it lives
  // only on this device (signed out, or the cloud is unreachable).
  const [syncState, setSyncState] = useState('loading');
  // Files currently uploading to the bucket or a drive (count shown in
  // the stats row).
  const [uploadingCount, setUploadingCount] = useState(0);
  // Onboarding: shown on first open, and whenever the user taps
  // "Connections" to manage services. Returning users go straight in.
  const [showOnboarding, setShowOnboarding] = useState(false);
  // Per-service connection state: 'connected' | 'not-connected' |
  // 'ready' (no sign-in needed) | 'unconfigured' (needs a dashboard step).
  const [connections, setConnections] = useState({});
  // Where new uploads go: 'bucket' (the default) or a connected drive.
  const [uploadDest, setUploadDest] = useState('bucket');
  // Drive search: the found tracks, the ticked ones, and progress.
  const [driveSearch, setDriveSearch] = useState({ drive: null, searching: false, found: 0, items: [], selected: {} });
  // YouTube Music library pull: whether a pull is running right now.
  const [ytMusicSyncing, setYtMusicSyncing] = useState(false);
  // SoundCloud embed (public tracks play in full, like YouTube).
  const [scEmbedUrl, setScEmbedUrl] = useState('');
  const [scOpen, setScOpen] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [upNext, setUpNext] = useState([]);
  const [playHistory, setPlayHistory] = useState([]);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  // Discovery search (Merlin, Dec 4 ~03:56): what the services return
  // for the current query — Spotify (the connected account) and Apple
  // Music (the public iTunes API). YouTube / YouTube Music open the
  // service's own search page; SoundCloud search needs the API app
  // (not set up) and Amazon Music has no search — those rows say so.
  const [discovery, setDiscovery] = useState({ searching: false, query: '', spotify: [], apple: [], spotifyStatus: 'idle', appleStatus: 'idle' });
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState('off');
  const [playing, setPlaying] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [bgNote, setBgNote] = useState('● Background play ready');
  const [toastMsg, setToastMsg] = useState('');
  const [curTime, setCurTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(100);
  const [muted, setMuted] = useState(false);
  const [ytQuery, setYtQuery] = useState('');
  const [ytUrl, setYtUrl] = useState('');
  const [importSource, setImportSource] = useState('spotify');
  const [spotifyText, setSpotifyText] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [menuTrack, setMenuTrack] = useState(null);
  const [ytEmbedId, setYtEmbedId] = useState('');
  const [ytOpen, setYtOpen] = useState(false);
  // Minimizable player (Merlin, Dec 4 ~19:38): the player sits at the
  // bottom and folds to a slim bar (title + play/pause + restore). The
  // fold hides only the controls — the embed boxes stay mounted, so a
  // playing YouTube/SoundCloud track keeps playing. His phone proves
  // background play works (YouTube kept playing in Control Center);
  // the fold must never break that.
  const [playerMinimized, setPlayerMinimized] = useState(false);
  // Idle fold (SIMPLIFICATION round — the 7-year-old bar): while nothing
  // is playing yet, the player sits folded to its slim bar so the song
  // rows — the first screen — show instead of hiding behind the full
  // player (which is sticky-bottom and 304 px tall). The fold lifts the
  // moment a track starts. A fold the USER chose (the minimize orb,
  // saved in localStorage) is theirs and never auto-lifts.
  const idleFoldedRef = useRef(false);
  // Background video: the poster shows when the video cannot play
  // (HEVC) or the user prefers reduced motion (CSS hides the video).
  const [bgVideoFailed, setBgVideoFailed] = useState(false);
  // Service playlists (Merlin, Dec 4 ~19:38): the user's own playlists
  // from Spotify and YouTube Music, each addable to the library.
  const [servicePlaylists, setServicePlaylists] = useState({
    spotify: { status: 'idle', items: [] },
    ytmusic: { status: 'idle', items: [] },
  });
  const [playlistAdding, setPlaylistAdding] = useState(null);

  function togglePlayerMinimized() {
    idleFoldedRef.current = false;
    const next = !playerMinimized;
    try { localStorage.setItem('olympus:music:player-minimized:v1', next ? '1' : '0'); } catch { /* ignore */ }
    setPlayerMinimized(next);
  }

  // The shared playback engine (lib/music/playback.js — the same engine
  // the site radio uses): one Audio element, the Spotify Web Playback
  // SDK (Premium), MusicKit (Apple Music), the cloud-URL resolver, the
  // YouTube/SoundCloud embed boxes, the Spotify Embed controller, and
  // Media Session. The page owns the queue + the library; the engine
  // owns how a track sounds.
  const engineRef = useRef(null);
  const engineStartedRef = useRef(false);
  const spotifyEmbedRef = useRef(null);
  const spotifyEmbedElRef = useRef(null);
  const spotifyEmbedReadyRef = useRef(false);
  const [engineEmbed, setEngineEmbed] = useState(null);
  const [isPreview, setIsPreview] = useState(false);

  const fileInputRef = useRef(null);
  const attachInputRef = useRef(null);
  const importInputRef = useRef(null);
  const queueSectionRef = useRef(null);
  const searchInputRef = useRef(null);
  const playerRef = useRef(null);
  const attachTargetIdRef = useRef(null);
  const toastTimerRef = useRef(null);
  const lastVolumeRef = useRef(1);
  // Server-sync bookkeeping: the debounced save timer, whether the first
  // sync has settled (server saves start only after it), and the signed
  // playback URLs minted this session (1-hour life, re-minted on expiry).
  const syncStateRef = useRef(syncState);
  const syncDoneRef = useRef(false);
  const saveTimerRef = useRef(null);
  const signedUrlCacheRef = useRef(new Map());
  const uploadDestRef = useRef('bucket');
  const connectionsRef = useRef(connections);
  // YouTube Music pull guards: once per session for the automatic pull,
  // and never two pulls at once (manual "Sync now" included).
  const ytMusicPulledRef = useRef(false);
  const ytMusicPullingRef = useRef(false);

  async function getToken() {
    try {
      const { data } = await supabase.auth.getSession();
      return data && data.session ? data.session.access_token : null;
    } catch {
      return null;
    }
  }

  // Mirrors for the audio event listeners + Media Session handlers, which
  // are registered once and must always see the latest state.
  const tracksRef = useRef(tracks);
  const queueRef = useRef(upNext);
  const currentIdRef = useRef(currentId);
  const historyRef = useRef(playHistory);
  const shuffleRef = useRef(shuffle);
  const repeatModeRef = useRef(repeatMode);
  useEffect(() => { tracksRef.current = tracks; }, [tracks]);
  useEffect(() => { queueRef.current = upNext; }, [upNext]);
  useEffect(() => { currentIdRef.current = currentId; }, [currentId]);
  useEffect(() => { historyRef.current = playHistory; }, [playHistory]);
  useEffect(() => { shuffleRef.current = shuffle; }, [shuffle]);
  useEffect(() => { repeatModeRef.current = repeatMode; }, [repeatMode]);
  useEffect(() => { connectionsRef.current = connections; }, [connections]);

  const currentTrack = tracks.find((t) => t.id === currentId) || null;
  const filtered = useMemo(() => filterTracks(tracks, filter, query), [tracks, filter, query]);
  const offlineCount = useMemo(() => tracks.filter(isOfflineReady).length, [tracks]);

  // Discovery search: debounced on the query (the same query that
  // filters the library). Two letters minimum; a new keystroke cancels
  // the in-flight search. Spotify runs only when the account is
  // connected; Apple Music (iTunes) always runs.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setDiscovery((d) => (d.query ? { searching: false, query: '', spotify: [], apple: [], spotifyStatus: 'idle', appleStatus: 'idle' } : d));
      return undefined;
    }
    let cancelled = false;
    setDiscovery((d) => ({ ...d, searching: true, query: q }));
    const timer = setTimeout(async () => {
      const [apple, spotify] = await Promise.all([
        searchItunes(q),
        connectionsRef.current.spotify === 'connected'
          ? searchSpotify(q, getToken)
          : Promise.resolve({ status: 'not-connected', results: [] }),
      ]);
      if (cancelled) return;
      setDiscovery({ searching: false, query: q, apple: apple.results, appleStatus: apple.status, spotify: spotify.results, spotifyStatus: spotify.status });
    }, 500);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [query, connections.spotify]);

  function toast(msg) {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2600);
  }

  // The playback engine (one per mount, client-side). The resolver
  // picks the best source — paid first, then free, no prompt — and the
  // engine falls through on failure. The page never touches an audio
  // element directly; the engine owns playback, position, and Media
  // Session (lock screen + headphones + car).
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const engine = createPlaybackEngine({
      getBearer: getToken,
      getSpotifyToken: () => fetchSpotifyAccessToken(getToken),
      getAppleToken: () => fetchAppleDeveloperToken(),
      getDriveToken: async () => {
        try {
          const { data } = await supabase.auth.getSession();
          return driveTokenFromSession(data && data.session);
        } catch {
          return null;
        }
      },
      resolveOwned: (track) => resolveCloudSrc(track, {
        getBearer: getToken,
        getDriveToken: async () => {
          try {
            const { data } = await supabase.auth.getSession();
            return driveTokenFromSession(data && data.session);
          } catch {
            return null;
          }
        },
      }),
      spotifyEmbed: { getController: () => spotifyEmbedRef.current },
      capabilities: () => ({
        spotifyPremium: connectionsRef.current.spotifyPremium === true,
        appleMusic: appleMusicAuthorized(),
      }),
      mediaAlbum: 'Music — Your Library',
      artworkFor: (track) => artworkDataUri(track),
      onState: ({ playing: nowPlaying, position, duration: dur }) => {
        setPlaying(nowPlaying);
        if (Number.isFinite(position)) setCurTime(position);
        if (Number.isFinite(dur) && dur > 0) setDuration(dur);
        if (nowPlaying) setBgNote('● Playing in background — lock screen & headphone controls live');
      },
      onPreview: (preview) => setIsPreview(preview === true),
      onNote: (note) => { if (note) setBgNote(note); },
      onEmbed: (embed) => {
        setEngineEmbed(embed && embed.kind ? embed : null);
        if (embed && embed.kind === 'youtube') {
          setScEmbedUrl('');
          setScOpen(false);
          setYtEmbedId(embed.id);
          setYtOpen(true);
        } else if (embed && embed.kind === 'soundcloud') {
          setYtEmbedId('');
          setYtOpen(false);
          setScEmbedUrl(soundcloudEmbedUrl(embed.url));
          setScOpen(true);
        } else {
          setYtEmbedId('');
          setYtOpen(false);
          setScEmbedUrl('');
          setScOpen(false);
        }
      },
      onEnded: () => {
        if (repeatModeRef.current === 'one') {
          engine.seekTo(0);
          engine.resume();
          return;
        }
        stepForward(true);
      },
      onNext: () => stepForward(false),
      onPrev: () => stepBack(),
      onError: (message) => {
        setPlaying(false);
        // A track that failed from every source is not 'Now playing':
        // clear it, so no row claims it and the player shows nothing.
        setCurrentId(null);
        if (message) toast(message);
      },
    });
    engineRef.current = engine;
    return () => {
      try { engine.destroy(); } catch {}
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The Spotify Embed host (the engine's last-resort transport: the
  // official embed plays a 30-second preview with no sign-in at all).
  // Created once the library has a track with a Spotify URI; the box
  // only shows while an embed candidate is playing.
  useEffect(() => {
    if (typeof window === 'undefined' || spotifyEmbedReadyRef.current) return;
    const uri = (tracks || []).map((t) => t.spotifyUri).find((u) => typeof u === 'string' && u);
    if (!uri) return;
    const el = spotifyEmbedElRef.current;
    if (!el) return;
    spotifyEmbedReadyRef.current = true;
    loadSpotifyIframeApi().then((api) => {
      api.createController(
        el,
        { width: '100%', height: '152', uri },
        (controller) => {
          spotifyEmbedRef.current = controller;
          try {
            controller.addListener('playback_update', (e) => {
              const data = e && e.data;
              if (!data || typeof data.isPaused !== 'boolean') return;
              setPlaying(!data.isPaused);
              if (Number.isFinite(data.position) && Number.isFinite(data.duration) && data.duration > 0) {
                setCurTime(data.position / 1000);
                setDuration(data.duration / 1000);
              }
              // Natural end of the preview while we were playing: advance.
              const pos = Number(data.position);
              const dur = Number(data.duration);
              if (data.isPaused && Number.isFinite(pos) && Number.isFinite(dur) && dur > 0 && pos >= dur - 1500) {
                stepForward(true);
              }
            });
          } catch {}
        },
      );
    }).catch(() => {
      spotifyEmbedReadyRef.current = false;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracks]);

  // The document title follows the current track (Media Session lives
  // in the engine).
  useEffect(() => {
    if (currentTrack) {
      document.title = `${currentTrack.title} — ${currentTrack.artist} • Music`;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId]);

  // Idle fold lifts the moment a track starts — the full player
  // (transport, progress, embeds) is what you want once music plays.
  // A fold the user chose stays folded; only the idle fold lifts.
  useEffect(() => {
    if (currentId && idleFoldedRef.current) {
      idleFoldedRef.current = false;
      setPlayerMinimized(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId]);


  function playTrackById(id) {
    const t = tracksRef.current.find((x) => x.id === id);
    if (!t) return;
    if (currentIdRef.current && currentIdRef.current !== id) {
      const nextHistory = [...historyRef.current, currentIdRef.current];
      historyRef.current = nextHistory;
      setPlayHistory(nextHistory);
    }
    currentIdRef.current = id;
    setCurrentId(id);
    setCurTime(0);
    // Source selection (Merlin, Dec 4 ~03:08): the system resolves the
    // track to the optimal source automatically — paid services first,
    // then free ones — with no prompt. The engine tries the ordered
    // list in turn; a failure falls through to the next source.
    const engine = engineRef.current;
    if (!engine) {
      toast('Player is still loading — try again in a moment.');
      return;
    }
    engineStartedRef.current = true;
    if (!resolveTrackSources(t).length) {
      toast('No audio yet — tap ⋯ → Find on YouTube, then attach the file');
      window.open(youTubeSearchUrl(`${t.artist} ${t.title}`), '_blank');
      return;
    }
    engine.playTrack(t);
  }

  // ADD TO LIBRARY (discovery): a search result becomes a library
  // track. The dedupe rule decides — same service id, or same title +
  // artist, is "Already in your library" and nothing is added twice.
  // Returns the library track (new or existing) or null.
  function addDiscoveryTrack(result) {
    if (!result) return null;
    const existing = tracksRef.current;
    const dup = existing.find((t) => isDuplicateTrack(result, [t]));
    if (dup) {
      toast('Already in your library');
      return dup;
    }
    const track = {
      ...makeTrack({
        title: result.title,
        artist: result.artist,
        source: result.source,
        url: result.url || '',
        ytId: result.ytId || '',
        spotifyId: result.spotifyId || '',
        spotifyUri: result.spotifyUri || '',
        appleMusicId: result.appleMusicId || '',
      }),
      // Session-only: the 30-second preview stream (the service ids
      // above are what persist — the preview is re-fetchable).
      previewUrl: result.previewUrl || '',
    };
    const next = [...existing, track];
    tracksRef.current = next;
    setTracks(next);
    toast('Added to your library');
    return track;
  }

  // Play a discovery result: add it to the library first (deduped),
  // then play it through the normal queue + engine path.
  function playDiscoveryTrack(result) {
    const track = addDiscoveryTrack(result);
    if (track) playTrackById(track.id);
  }

  function stepForward(autoAdvance) {
    const result = advanceTrack({
      tracks: tracksRef.current,
      currentId: currentIdRef.current,
      queue: queueRef.current,
      shuffle: shuffleRef.current,
      repeatMode: repeatModeRef.current,
      autoAdvance,
    });
    queueRef.current = result.queue;
    setUpNext(result.queue);
    if (result.action === 'play') {
      playTrackById(result.id);
      return;
    }
    const engine = engineRef.current;
    if (engine) engine.stop();
    setPlaying(false);
    toast('End of library — queue more or turn on Repeat All');
  }

  function stepBack() {
    const engine = engineRef.current;
    const state = engine ? engine.getState() : null;
    const result = previousTrack({
      tracks: tracksRef.current,
      currentId: currentIdRef.current,
      history: historyRef.current,
      currentTime: state ? state.position : 0,
      shuffle: shuffleRef.current,
    });
    historyRef.current = result.history;
    setPlayHistory(result.history);
    if (result.action === 'restart') {
      if (engine) engine.seekTo(0);
      return;
    }
    if (result.action === 'play') playTrackById(result.id);
  }

  function togglePlay() {
    const t = tracksRef.current.find((x) => x.id === currentIdRef.current) || null;
    const engine = engineRef.current;
    if (!t) {
      if (queueRef.current.length) {
        const first = queueRef.current[0];
        queueRef.current = queueRef.current.slice(1);
        setUpNext(queueRef.current);
        playTrackById(first);
      } else if (tracksRef.current.length) {
        playTrackById(tracksRef.current[0].id);
      }
      return;
    }
    if (!engine) return;
    // A track that has not started yet starts fresh through the engine.
    if (!engineStartedRef.current || engine.getState().track?.id !== t.id) {
      playTrackById(t.id);
      return;
    }
    // The engine pauses/resumes whatever is playing — audio, the SDK,
    // MusicKit, the embed controller, or a YouTube/SoundCloud box
    // (pausing a free embed closes its box; resuming re-opens it).
    if (playing) engine.pause();
    else engine.resume();
  }

  // --- connections -----------------------------------------------------------
  // Each service's sign-in state, checked quietly after load. Services
  // that need no sign-in (YouTube, YouTube Music search, SoundCloud
  // embeds) are 'ready'. Spotify reports whether the account is
  // Premium (full tracks through the SDK) or free (30-second previews);
  // Apple reports whether the developer key is configured and whether
  // the user authorized MusicKit (full tracks). Drive / OneDrive /
  // Dropbox need a real connection; when their dashboard step is missing
  // they answer 'unconfigured' and the row says exactly what is needed.
  async function refreshConnections() {
    const next = {
      youtube: 'ready', ytmusic: 'ready', soundcloud: 'ready', apple: 'ready', amazon: 'ready',
      spotifyPremium: false, appleConfigured: false, appleAuthorized: false,
    };
    try {
      const { data } = await supabase.auth.getSession();
      const session = data && data.session;
      if (session) {
        const driveToken = driveTokenFromSession(session);
        if (driveToken) {
          try {
            const res = await fetch('https://www.googleapis.com/drive/v3/files?pageSize=1&fields=files(id)', {
              headers: { Authorization: `Bearer ${driveToken}` },
            });
            next.drive = res.ok ? 'connected' : 'not-connected';
          } catch {
            next.drive = 'not-connected';
          }
        } else {
          next.drive = 'not-connected';
        }
        // YouTube Music: the same provider_token, probed against the
        // YouTube Data API v3. 200 = the youtube.readonly scope is on
        // the token and the playlists can load; 403 = the scope is
        // missing or the API isn't enabled in the Cloud project (the
        // dashboard step); 401 = the token is stale. A network failure
        // leaves the row 'ready' — search + embeds still work, and the
        // playlists simply don't load.
        if (driveToken) {
          try {
            const yt = await checkYouTubeAccess(driveToken);
            if (yt.status === 'ok') next.ytmusic = 'connected';
            else if (yt.status === 'forbidden') next.ytmusic = 'unconfigured';
            else if (yt.status === 'unauthorized') next.ytmusic = 'not-connected';
          } catch {
            next.ytmusic = 'not-connected';
          }
        }
        const sp = await fetch('/api/spotify/token', {
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: 'no-store',
        }).catch(() => null);
        if (sp && sp.ok) {
          const b = await sp.json().catch(() => null);
          next.spotify = b && b.unconfigured ? 'unconfigured' : b && b.connected ? 'connected' : 'not-connected';
          next.spotifyPremium = !!(b && b.connected && b.premium === true);
        } else {
          next.spotify = 'not-connected';
        }
        next.appleConfigured = await appleMusicConfigured();
        next.appleAuthorized = appleMusicAuthorized();
        if (next.appleAuthorized) next.apple = 'connected';
        const od = await fetchOneDriveStatus(getToken);
        next.onedrive = od.status;
        const db = await fetchDropboxStatus(getToken);
        next.dropbox = db.status;
      } else {
        next.drive = 'not-connected';
        next.spotify = 'not-connected';
        next.onedrive = 'not-connected';
        next.dropbox = 'not-connected';
      }
    } catch {
      next.drive = next.drive || 'not-connected';
    }
    setConnections(next);
    return next;
  }

  // --- OAuth resume ----------------------------------------------------------
  // OneDrive + Dropbox + Spotify bounce back to /music with a code in
  // the query string (their callbacks land here — Spotify has its own
  // music callback route now, so signing in from /music comes back to
  // /music instead of the home page). Verify the state against
  // sessionStorage, exchange the code server-side, clean the URL, and
  // refresh the connection states.
  async function resumeOAuth() {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const jobs = [
      { key: 'onedrive', code: params.get('onedrive_code'), state: params.get('onedrive_state'), exchange: '/api/onedrive/exchange', redirect: onedriveRedirectUriFor(window.location.origin), error: params.get('onedrive_error') },
      { key: 'dropbox', code: params.get('dropbox_code'), state: params.get('dropbox_state'), exchange: '/api/dropbox/exchange', redirect: dropboxRedirectUriFor(window.location.origin), error: params.get('dropbox_error') },
      { key: 'spotify', code: params.get('music_spotify_code'), state: params.get('music_spotify_state'), exchange: '/api/spotify/exchange', redirect: spotifyRedirectUriForMusic(window.location.origin), error: params.get('music_spotify_error') },
    ];
    let cleaned = false;
    for (const job of jobs) {
      const label = job.key === 'spotify' ? 'Spotify' : driveLabel(job.key);
      if (job.error) {
        toast(job.error === 'denied' ? `${label} sign-in was cancelled.` : `Couldn\u2019t connect ${label} — please try again.`);
        cleaned = true;
        continue;
      }
      if (!job.code) continue;
      cleaned = true;
      const savedState = window.sessionStorage.getItem(`music:${job.key}:state`);
      const verifier = window.sessionStorage.getItem(`music:${job.key}:verifier`);
      window.sessionStorage.removeItem(`music:${job.key}:state`);
      window.sessionStorage.removeItem(`music:${job.key}:verifier`);
      if (!savedState || !verifier || (job.state && job.state !== savedState)) {
        toast(`That ${label} sign-in didn\u2019t match — please try again.`);
        continue;
      }
      const token = await getToken();
      if (!token) {
        toast('Sign in first, then connect your drive.');
        continue;
      }
      try {
        const res = await fetch(job.exchange, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ code: job.code, code_verifier: verifier, redirect_uri: job.redirect }),
        });
        const body = await res.json().catch(() => null);
        // Spotify's exchange answers { connected: true }; the drives
        // answer { ok: true }.
        const label = job.key === 'spotify' ? 'Spotify' : driveLabel(job.key);
        const connected = res.ok && body && (body.ok === true || body.connected === true);
        if (connected) {
          toast(job.key === 'spotify' ? 'Spotify connected — full tracks play with Premium.' : `${label} connected.`);
        } else {
          toast((body && body.error) || `Couldn\u2019t connect ${label}.`);
        }
      } catch {
        toast(`Couldn\u2019t connect ${job.key === 'spotify' ? 'Spotify' : driveLabel(job.key)} — check your connection and try again.`);
      }
    }
    if (cleaned) {
      const url = new URL(window.location.href);
      for (const p of ['onedrive_code', 'onedrive_state', 'onedrive_error', 'dropbox_code', 'dropbox_state', 'dropbox_error', 'music_spotify_code', 'music_spotify_state', 'music_spotify_error']) url.searchParams.delete(p);
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  }

  // --- load + persist --------------------------------------------------------
  // Load once: library from localStorage (seed the 3 demos on first run),
  // then re-attach the saved audio files from IndexedDB so "ready offline"
  // survives a reload. A saved empty library stays empty — it is not
  // re-seeded. When signed in, the server library is the source of truth:
  // if the server has a list it wins; local-only tracks merge in once
  // and are saved up (see chooseInitialLibrary). Signed out, or when the
  // server cannot be reached, the local library still works — it is the
  // offline cache and the signed-out library.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const saved = loadLibrary();
      let list = saved !== null ? saved : DEMO_TRACKS.map((t) => ({ ...t }));
      try {
        const blobs = await loadAllFileBlobs();
        list = list.map((t) => {
          const blob = blobs.get(t.id);
          if (blob) return { ...t, localUrl: URL.createObjectURL(blob) };
          return t;
        });
      } catch (e) { /* no saved files — file tracks will say "Needs audio" */ }
      const server = await fetchMusicLibrary(getToken);
      if (server.status === 'ok') {
        const picked = chooseInitialLibrary({ serverTracks: server.tracks, localTracks: list, hadLocalSave: saved !== null });
        list = picked.tracks;
        if (picked.needsUpload) await saveMusicLibrary(picked.tracks, getToken);
        setSyncState('account');
      } else if (server.status === 'signed-out') {
        setSyncState('local');
      } else {
        // 'unavailable': the table is missing or the service is down —
        // keep the local library and say so quietly.
        setSyncState('local');
      }
      if (!cancelled) {
        tracksRef.current = list;
        setTracks(list);
        setLoaded(true);
        const savedDest = localStorage.getItem('olympus:music:upload-dest:v1');
        if (savedDest && ['bucket', 'drive', 'onedrive', 'dropbox'].includes(savedDest)) {
          uploadDestRef.current = savedDest;
          setUploadDest(savedDest);
        }
        setShowOnboarding(localStorage.getItem('olympus:music:onboarded:v1') !== '1');
        try {
          const savedFold = localStorage.getItem('olympus:music:player-minimized:v1');
          if (savedFold === '1') setPlayerMinimized(true);
          else if (savedFold === null) { setPlayerMinimized(true); idleFoldedRef.current = true; }
        } catch { /* ignore */ }
        await resumeOAuth();
        const conn = await refreshConnections();
        if (conn && conn.ytmusic === 'connected') runYouTubeMusicPull();
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sign-in / sign-out: on sign-in, pull the server library (the source
  // of truth) and merge any local-only tracks in once; on sign-out, the
  // local library keeps working untouched.
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event) => {
      if (event === 'SIGNED_IN' && !syncDoneRef.current) {
        syncDoneRef.current = true;
        const server = await fetchMusicLibrary(getToken);
        if (server.status === 'ok') {
          const picked = chooseInitialLibrary({ serverTracks: server.tracks, localTracks: tracksRef.current, hadLocalSave: true });
          tracksRef.current = picked.tracks;
          setTracks(picked.tracks);
          if (picked.needsUpload) await saveMusicLibrary(picked.tracks, getToken);
          setSyncState('account');
          const conn = await refreshConnections();
          if (conn && conn.ytmusic === 'connected') runYouTubeMusicPull();
        }
      }
      if (event === 'SIGNED_OUT') {
        syncDoneRef.current = false;
        setSyncState('local');
      }
    });
    return () => { subscription.unsubscribe(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Every library change saves locally right away, and to the server
  // after a short debounce when signed in. The sync pill reads
  // 'syncing' while a save is in flight.
  useEffect(() => {
    if (loaded) saveLibrary(tracks);
    if (!loaded || syncStateRef.current === 'local') return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setSyncState('syncing');
    saveTimerRef.current = setTimeout(async () => {
      // saveMusicLibrary resolves a boolean, never throws: false when
      // signed out (no token) or the save failed. The pill is honest
      // about it — 'account' only when the server actually took the
      // save; a failed save keeps the local copy and retries on the
      // next change.
      const ok = await saveMusicLibrary(tracksRef.current, getToken);
      setSyncState(ok ? 'account' : 'local');
    }, SYNC_DEBOUNCE_MS);
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); };
  }, [tracks, loaded]);

  useEffect(() => { syncStateRef.current = syncState; }, [syncState]);

  // --- background behaviour ----------------------------------------------------
  // NEVER auto-pause when the tab/app goes hidden: background play is the
  // point of this page. This listener only updates the status pill.
  // (Playback, position, and Media Session live in the engine now —
  // there is no page-level audio element to listen to.)
  useEffect(() => {
    document.addEventListener('visibilitychange', onVisibility);
    function onVisibility() {
      // NEVER auto-pause here — the engine + Media Session keep the
      // music going when the PWA is backgrounded or the phone is locked.
      const engine = engineRef.current;
      const state = engine ? engine.getState() : null;
      setBgNote(document.hidden
        ? (state && state.playing ? '● Playing in background' : '● In background — paused')
        : '● Background play ready');
    }
    return () => document.removeEventListener('visibilitychange', onVisibility);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- online status + keyboard shortcuts --------------------------------------
  useEffect(() => {
    const updateNet = () => setIsOnline(navigator.onLine);
    updateNet();
    window.addEventListener('online', updateNet);
    window.addEventListener('offline', updateNet);
    const onKey = (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
      if (e.key === 'ArrowRight') {
        const engine = engineRef.current;
        if (engine) { const s = engine.getState(); engine.seekTo(Math.min(s.duration || 0, (s.position || 0) + 10)); }
      }
      if (e.key === 'ArrowLeft') {
        const engine = engineRef.current;
        if (engine) { const s = engine.getState(); engine.seekTo(Math.max(0, (s.position || 0) - 10)); }
      }
      if (e.key === 'n' || e.key === 'N') stepForward(false);
      if (e.key === 'p' || e.key === 'P') stepBack();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('online', updateNet);
      window.removeEventListener('offline', updateNet);
      document.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- library actions ---------------------------------------------------------
  function addToQueue(id, toFront) {
    if (!tracksRef.current.some((t) => t.id === id)) return;
    const next = toFront ? [id, ...queueRef.current] : [...queueRef.current, id];
    queueRef.current = next;
    setUpNext(next);
    const t = tracksRef.current.find((x) => x.id === id);
    toast(toFront ? `Playing next: ${t ? t.title : ''}` : `Added to queue: ${t ? t.title : ''}`);
  }

  // Upload one file to the user's chosen storage (bucket by default,
  // or a connected drive). Returns the cloud identity to store on the
  // track ({ storagePath } / { driveFileId } / ...) or null when the
  // file stays local. Nothing is kept on the device by default.
  async function uploadToDestination(file, trackId) {
    const dest = uploadDestRef.current;
    if (dest === 'drive') {
      try {
        const { data } = await supabase.auth.getSession();
        const token = driveTokenFromSession(data && data.session);
        if (!token) return { status: 'not-connected' };
        const folderId = await ensureDriveFolder(token);
        if (!folderId) return { status: 'unavailable' };
        const r = await uploadDriveFile(file, folderId, token);
        if (r.status === 'ok') return { status: 'ok', driveFileId: r.id };
        return { status: r.status };
      } catch {
        return { status: 'unavailable' };
      }
    }
    if (dest === 'onedrive') {
      const r = await uploadOneDriveFile(file, getToken);
      if (r.status === 'ok') return { status: 'ok', oneDriveFileId: r.id };
      return { status: r.status };
    }
    if (dest === 'dropbox') {
      const r = await uploadDropboxFile(file, getToken);
      if (r.status === 'ok') return { status: 'ok', dropboxFileId: r.id };
      return { status: r.status };
    }
    // Default: the Supabase bucket.
    const r = await uploadTrackFile(file, trackId, getToken);
    if (r.status === 'ok') return { status: 'ok', storagePath: r.path };
    return { status: r.status };
  }

  function destLabel(dest) {
    if (dest === 'drive') return 'Google Drive';
    if (dest === 'onedrive') return 'OneDrive';
    if (dest === 'dropbox') return 'Dropbox';
    return 'your library';
  }

  async function handleAddFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const dest = uploadDestRef.current;
    const signedIn = syncStateRef.current !== 'local';
    const added = [];
    let skipped = 0;
    let cloudFailed = false;
    setUploadingCount((n) => n + files.length);
    for (const file of files) {
      const { title, artist } = trackFromFileName(file.name);
      const candidate = makeTrack({ title, artist, source: 'file' });
      if (isDuplicateTrack(candidate, tracksRef.current) || isDuplicateTrack(candidate, added)) {
        skipped++;
        continue;
      }
      let track = candidate;
      if (signedIn) {
        // Default: stream from the cloud, nothing on the device.
        const up = await uploadToDestination(file, candidate.id);
        if (up.status === 'ok') {
          const { status: _status, ...cloud } = up;
          track = { ...candidate, ...cloud };
        } else {
          // The upload failed (or the drive is not connected) — keep the
          // file on this device instead of losing it, and say so.
          cloudFailed = true;
          track = { ...candidate, localUrl: URL.createObjectURL(file) };
          saveFileBlob(track.id, file).catch(() => { /* best-effort */ });
        }
      } else {
        // Signed out: the file lives on this device only.
        track = { ...candidate, localUrl: URL.createObjectURL(file) };
        saveFileBlob(track.id, file).catch(() => { /* best-effort */ });
      }
      added.push(track);
    }
    setUploadingCount(0);
    if (!added.length) {
      toast(skipped ? 'Already in your library — nothing added' : 'No files added');
      return;
    }
    const next = [...added.reverse(), ...tracksRef.current];
    tracksRef.current = next;
    setTracks(next);
    const destWord = signedIn && !cloudFailed ? destLabel(dest) : 'this device';
    toast(
      `${added.length} file${added.length === 1 ? '' : 's'} added — streams from ${destWord}` +
      (skipped ? ` · ${skipped} already in your library` : '') +
      (cloudFailed ? ' · some saved on this device instead (upload failed)' : '')
    );
    if (added.length) playTrackById(added[0].id);
  }

  async function handleAttachFile(file) {
    const targetId = attachTargetIdRef.current;
    attachTargetIdRef.current = null;
    if (!file || !targetId) return;
    const t = tracksRef.current.find((x) => x.id === targetId);
    if (!t) return;
    const signedIn = syncStateRef.current !== 'local';
    let patch = null;
    let storedLocally = false;
    if (signedIn) {
      // Attach to the same place the track already lives, or to the
      // chosen destination when it lives nowhere yet.
      const dest = cloudKind(t) === 'bucket' ? 'bucket' : cloudKind(t) === 'drive' ? 'drive' : cloudKind(t) === 'onedrive' ? 'onedrive' : cloudKind(t) === 'dropbox' ? 'dropbox' : uploadDestRef.current;
      const prev = uploadDestRef.current;
      uploadDestRef.current = dest;
      const up = await uploadToDestination(file, targetId);
      uploadDestRef.current = prev;
      if (up.status === 'ok') {
        const { status: _status, ...cloud } = up;
        patch = { ...cloud, localUrl: undefined };
        // The new file streams from the cloud now — drop the old
        // on-device copy, or the old audio would keep playing.
        if (t.localUrl) {
          try { URL.revokeObjectURL(t.localUrl); } catch (e) { /* ignore */ }
          deleteFileBlob(targetId).catch(() => { /* best-effort */ });
        }
      } else {
        storedLocally = true;
      }
    } else {
      storedLocally = true;
    }
    if (storedLocally) {
      saveFileBlob(targetId, file).catch(() => { /* best-effort */ });
      patch = { localUrl: URL.createObjectURL(file) };
    }
    const next = tracksRef.current.map((x) => (x.id === targetId ? { ...x, ...patch } : x));
    tracksRef.current = next;
    setTracks(next);
    toast(storedLocally ? 'Audio attached — now plays offline' : `Audio attached — streams from ${destLabel(cloudKind({ ...t, ...patch }) || 'bucket')}`);
    playTrackById(targetId);
  }

  // Download one cloud track to this device (the user's explicit
  // choice — never automatic). The track then plays offline.
  async function handleDownload(track) {
    if (!track || !isCloudTrack(track) || track.localUrl) return;
    setUploadingCount((n) => n + 1);
    const src = await resolveCloudSrc(track);
    setUploadingCount((n) => Math.max(0, n - 1));
    if (!src) {
      toast('Couldn\u2019t download that track — check your connection and try again');
      return;
    }
    try {
      const res = await fetch(src);
      if (!res.ok) throw new Error('download failed');
      const blob = await res.blob();
      await saveFileBlob(track.id, blob);
      const localUrl = URL.createObjectURL(blob);
      const next = tracksRef.current.map((x) => (x.id === track.id ? { ...x, localUrl } : x));
      tracksRef.current = next;
      setTracks(next);
      toast('Downloaded — now plays offline');
    } catch {
      toast('Couldn\u2019t download that track — check your connection and try again');
    }
  }

  // Remove the on-device copy. The cloud copy stays — the track still
  // streams, it just stops playing offline.
  function handleRemoveDownload(track) {
    if (!track || !track.localUrl) return;
    try { URL.revokeObjectURL(track.localUrl); } catch (e) { /* ignore */ }
    deleteFileBlob(track.id).catch(() => { /* best-effort */ });
    const next = tracksRef.current.map((x) => (x.id === track.id ? { ...x, localUrl: undefined } : x));
    tracksRef.current = next;
    setTracks(next);
    toast('Removed from this device — still streams from your library');
  }

  // Play a 30-second preview for a track with no audio yet (Spotify
  // when connected, otherwise iTunes). The preview is a fallback
  // source, never a full track — the player says so. The lookup also
  // keeps the service ids (Spotify's track id, Apple's catalog id) so
  // the paid transports can play the FULL track later when the service
  // is connected.
  async function handlePreview(track) {
    if (!track) return;
    const sp = await fetchSpotifyPreview(track.artist, track.title, getToken);
    let previewUrl = sp.status === 'ok' ? sp.previewUrl : null;
    let spotifyId = sp.status === 'ok' ? sp.spotifyId || '' : '';
    let appleMusicId = '';
    if (!previewUrl) {
      const it = await fetchItunesPreview(track.artist, track.title);
      if (it && it.previewUrl) {
        previewUrl = it.previewUrl;
        appleMusicId = it.appleMusicId || '';
      }
    }
    if (!previewUrl && !spotifyId && !appleMusicId) {
      toast('No preview found for that track — try Find on YouTube');
      return;
    }
    const next = tracksRef.current.map((x) => (x.id === track.id ? {
      ...x,
      previewUrl: previewUrl || x.previewUrl || '',
      spotifyId: spotifyId || x.spotifyId || '',
      appleMusicId: appleMusicId || x.appleMusicId || '',
    } : x));
    tracksRef.current = next;
    setTracks(next);
    playTrackById(track.id);
  }

  // --- connections -----------------------------------------------------------
  // Each service's real OAuth flow (or an honest "not available yet"
  // note where the dashboard step is missing). The bucket needs no
  // connection — it is the default.
  async function connectSpotify() {
    const clientId = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID || '';
    if (!clientId) {
      toast('Spotify sign-in is not set up yet — the app owner needs to add the client ID first.');
      return;
    }
    const verifier = randomString(64);
    const state = randomString(32);
    const challenge = await codeChallenge(verifier);
    window.sessionStorage.setItem('music:spotify:verifier', verifier);
    window.sessionStorage.setItem('music:spotify:state', state);
    toast('Signing in with Spotify — you\u2019ll come straight back to Music.');
    window.location.href = buildSpotifyAuthorizeUrl({
      clientId,
      redirectUri: spotifyRedirectUriForMusic(window.location.origin),
      state,
      challenge,
    });
  }

  // Apple Music: full playback through MusicKit. Needs the Apple
  // Developer key server-side (the onboarding row says so, with the
  // cost) and the user's Apple Music subscription. The sign-in sheet
  // appears here, on the user's tap — never during playback.
  async function connectApple() {
    const configured = await appleMusicConfigured();
    if (!configured) {
      toast('Apple Music full playback needs the Apple Developer key — see the note under Apple Music.');
      return;
    }
    try {
      const devToken = await fetchAppleDeveloperToken();
      const { music, error } = await configureMusicKit({ getDeveloperToken: async () => devToken });
      if (error || !music) {
        toast('Couldn\u2019t set up Apple Music — please try again.');
        return;
      }
      const ok = await authorizeAppleMusic(music);
      if (ok) {
        setAppleMusicAuthorized(true);
        setConnections((c) => ({ ...c, apple: 'connected', appleAuthorized: true }));
        toast('Apple Music connected — full tracks play now.');
      } else {
        toast('Apple Music sign-in was cancelled — previews still play.');
      }
    } catch {
      toast('Couldn\u2019t connect Apple Music — please try again.');
    }
  }

  // The Google sign-in is shared by Drive and YouTube Music: one
  // sign-in, one provider_token, carrying BOTH scopes (drive.file for
  // Drive, youtube.readonly for the YouTube Music pull). The scopes are
  // requested here, in code — the Supabase dashboard has NO scopes field
  // for the Google provider (verified in the dashboard Dec 4, 2026),
  // and the consent-screen side is already done, so signing in again
  // refreshes the token with both scopes.
  async function connectGoogle() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.href, scopes: GOOGLE_SCOPES },
    });
    if (error) toast('Couldn\u2019t start the Google sign-in — please try again.');
  }

  async function connectDrive() {
    return connectGoogle();
  }

  async function connectOneDrive() {
    const clientId = process.env.NEXT_PUBLIC_ONEDRIVE_CLIENT_ID || '';
    if (!clientId) {
      toast('OneDrive sign-in is not set up yet — the app owner needs to add the client ID first.');
      return;
    }
    const verifier = randomString(64);
    const state = randomString(32);
    const challenge = await codeChallenge(verifier);
    window.sessionStorage.setItem('music:onedrive:verifier', verifier);
    window.sessionStorage.setItem('music:onedrive:state', state);
    window.location.href = buildOneDriveAuthorizeUrl({
      clientId,
      redirectUri: onedriveRedirectUriFor(window.location.origin),
      state,
      challenge,
    });
  }

  async function connectDropbox() {
    const clientId = process.env.NEXT_PUBLIC_DROPBOX_CLIENT_ID || '';
    if (!clientId) {
      toast('Dropbox sign-in is not set up yet — the app owner needs to add the client ID first.');
      return;
    }
    const verifier = randomString(64);
    const state = randomString(32);
    const challenge = await codeChallenge(verifier);
    window.sessionStorage.setItem('music:dropbox:verifier', verifier);
    window.sessionStorage.setItem('music:dropbox:state', state);
    window.location.href = buildDropboxAuthorizeUrl({
      clientId,
      redirectUri: dropboxRedirectUriFor(window.location.origin),
      state,
      challenge,
    });
  }

  function finishOnboarding() {
    localStorage.setItem('olympus:music:onboarded:v1', '1');
    setShowOnboarding(false);
  }

  // --- drive search ----------------------------------------------------------
  // Search a connected drive for audio tracks (files AND folders), show
  // what it finds, and let the user pick SELECT ALL or tick tracks
  // manually. Only the selected tracks are added; duplicates are
  // skipped. The search is bounded (audio files only, a few hundred
  // max) and shows progress.
  async function startDriveSearch(drive) {
    if (!drive) return;
    setDriveSearch({ drive, searching: true, found: 0, items: [], selected: {} });
    let result;
    if (drive === 'drive') {
      try {
        const { data } = await supabase.auth.getSession();
        const token = driveTokenFromSession(data && data.session);
        if (!token) {
          setDriveSearch({ drive, searching: false, found: 0, items: [], selected: {} });
          toast('Connect Google Drive first.');
          return;
        }
        result = await searchDriveAudio(token, undefined, (n) => {
          setDriveSearch((s) => ({ ...s, found: n }));
        });
      } catch {
        result = { status: 'unavailable', items: [] };
      }
    } else if (drive === 'onedrive') {
      result = await searchOneDriveAudio(getToken, (n) => {
        setDriveSearch((s) => ({ ...s, found: n }));
      });
    } else {
      result = await searchDropboxAudio(getToken, (n) => {
        setDriveSearch((s) => ({ ...s, found: n }));
      });
    }
    if (result.status !== 'ok') {
      setDriveSearch({ drive, searching: false, found: 0, items: [], selected: {} });
      toast(result.status === 'not-connected' ? `Connect ${driveLabel(drive)} first.` : `Couldn\u2019t search ${driveLabel(drive)} — check your connection and try again.`);
      return;
    }
    const tracks = driveSearchItemsToTracks(result.items, drive);
    const selected = {};
    for (const t of tracks) selected[t.id] = true; // SELECT ALL is the default; untick to pick manually
    setDriveSearch({ drive, searching: false, found: tracks.length, items: tracks, selected });
    if (!tracks.length) toast(`No audio tracks found on ${driveLabel(drive)}.`);
  }

  function addDriveSelection() {
    const chosen = driveSearch.items.filter((t) => driveSearch.selected[t.id]);
    if (!chosen.length) {
      toast('Tick at least one track first');
      return;
    }
    const added = [];
    let skipped = 0;
    for (const t of chosen) {
      if (isDuplicateTrack(t, tracksRef.current) || isDuplicateTrack(t, added)) skipped++;
      else added.push(t);
    }
    if (!added.length) {
      toast(skipped ? 'Already in your library — nothing added' : 'Nothing to add');
      setDriveSearch({ drive: null, searching: false, found: 0, items: [], selected: {} });
      return;
    }
    const next = [...added.reverse(), ...tracksRef.current];
    tracksRef.current = next;
    setTracks(next);
    setDriveSearch({ drive: null, searching: false, found: 0, items: [], selected: {} });
    toast(`${added.length} track${added.length === 1 ? '' : 's'} added from ${driveLabel(driveSearch.drive)}` + (skipped ? ` · ${skipped} already in your library` : ''));
  }

  // --- service playlists -----------------------------------------------------
  // The user's own playlists from Spotify and YouTube Music, each
  // addable to the library (Merlin, Dec 4 ~19:38). Same dedupe + toast
  // wording as the Drive add. Apple Music has no playlist path yet —
  // the section says so instead of faking it.
  async function loadServicePlaylists(service) {
    if (service === 'spotify') {
      if (connections.spotify !== 'connected') { toast('Connect Spotify first.'); return; }
      setServicePlaylists((s) => ({ ...s, spotify: { status: 'loading', items: [] } }));
      const r = await listSpotifyPlaylists(getToken);
      if (r.status === 'ok' || r.status === 'none') {
        setServicePlaylists((s) => ({ ...s, spotify: { status: r.status, items: r.playlists } }));
        if (r.status === 'none') toast('No Spotify playlists found on that account.');
      } else if (r.status === 'not-connected') {
        setServicePlaylists((s) => ({ ...s, spotify: { status: 'not-connected', items: [] } }));
        toast('Connect Spotify first.');
      } else if (r.status === 'unconfigured') {
        setServicePlaylists((s) => ({ ...s, spotify: { status: 'unconfigured', items: [] } }));
        toast('Spotify sign-in isn\u2019t set up yet — the app needs its client ID first.');
      } else {
        setServicePlaylists((s) => ({ ...s, spotify: { status: 'unavailable', items: [] } }));
        toast('Couldn\u2019t load your Spotify playlists — check your connection and try again.');
      }
      return;
    }
    if (service === 'ytmusic') {
      setServicePlaylists((s) => ({ ...s, ytmusic: { status: 'loading', items: [] } }));
      let session = null;
      try { const { data } = await supabase.auth.getSession(); session = data && data.session; } catch { session = null; }
      const token = driveTokenFromSession(session);
      if (!token) {
        setServicePlaylists((s) => ({ ...s, ytmusic: { status: 'not-connected', items: [] } }));
        toast('Sign in with Google first.');
        return;
      }
      const access = await checkYouTubeAccess(token);
      if (access.status !== 'ok') {
        setServicePlaylists((s) => ({ ...s, ytmusic: { status: access.status, items: [] } }));
        if (access.status === 'forbidden') toast('Sign in with Google again — the last sign-in missed a permission.');
        else if (access.status === 'unauthorized') toast('Sign in with Google first.');
        else if (access.status === 'no-channel') toast('That Google account has no YouTube channel.');
        else toast('Couldn\u2019t reach YouTube — check your connection and try again.');
        return;
      }
      const lists = await listOwnPlaylists(token);
      if (lists.status !== 'ok') {
        setServicePlaylists((s) => ({ ...s, ytmusic: { status: lists.status, items: [] } }));
        toast('Couldn\u2019t load your YouTube Music playlists — check your connection and try again.');
        return;
      }
      const items = lists.playlists.map((p) => ({ id: p.id, name: p.title, trackCount: p.itemCount || 0 }));
      if (access.likesPlaylistId) items.unshift({ id: access.likesPlaylistId, name: 'Liked songs', trackCount: 0 });
      setServicePlaylists((s) => ({ ...s, ytmusic: { status: 'ok', items } }));
      if (!items.length) toast('No YouTube Music playlists found on that account.');
    }
  }

  async function addServicePlaylist(service, playlist) {
    if (!playlist || playlistAdding) return;
    setPlaylistAdding(`${service}:${playlist.id}`);
    let candidates = [];
    if (service === 'spotify') {
      const r = await listSpotifyPlaylistTracks(playlist.id, getToken);
      if (r.status !== 'ok') {
        setPlaylistAdding(null);
        toast(r.status === 'not-connected' ? 'Connect Spotify first.' : 'Couldn\u2019t load that playlist — check your connection and try again.');
        return;
      }
      candidates = r.results.map((t) => makeTrack(t));
    } else {
      let session = null;
      try { const { data } = await supabase.auth.getSession(); session = data && data.session; } catch { session = null; }
      const token = driveTokenFromSession(session);
      if (!token) {
        setPlaylistAdding(null);
        toast('Sign in with Google first.');
        return;
      }
      const r = await listPlaylistTracks(token, playlist.id);
      if (r.status !== 'ok') {
        setPlaylistAdding(null);
        toast(r.status === 'forbidden' ? 'Sign in with Google again — the last sign-in missed a permission.' : 'Couldn\u2019t load that playlist — check your connection and try again.');
        return;
      }
      candidates = r.tracks;
    }
    const added = [];
    let skipped = 0;
    for (const t of candidates) {
      if (isDuplicateTrack(t, tracksRef.current) || isDuplicateTrack(t, added)) skipped++;
      else added.push(t);
    }
    setPlaylistAdding(null);
    if (!added.length) {
      toast(skipped ? 'Already in your library — nothing added' : 'That playlist had no tracks to add');
      return;
    }
    const next = [...added.reverse(), ...tracksRef.current];
    tracksRef.current = next;
    setTracks(next);
    const from = service === 'spotify' ? 'Spotify' : 'YouTube Music';
    toast(`${added.length} track${added.length === 1 ? '' : 's'} added from ${playlist.name} · ${from}` + (skipped ? ` · ${skipped} already in your library` : ''));
  }

  // YouTube Music library pull (Merlin, Dec 4 ~17:36): liked songs +
  // playlists (+ tracks) from the official YouTube Data API v3, into
  // the library with the same dedupe + toast as the Drive add. Runs
  // automatically once per session after sign-in/sync, and at most
  // once per 24 h per device; "Sync now" on the row re-pulls any time.
  // Playback is unchanged — pulled tracks play through the existing
  // YouTube embed (sources.js).
  async function runYouTubeMusicPull({ manual = false } = {}) {
    if (ytMusicPullingRef.current) return;
    if (!manual && ytMusicPulledRef.current) return;
    if (!manual) {
      try {
        const last = Number(localStorage.getItem(YT_LAST_SYNC_KEY) || 0);
        if (last && Date.now() - last < YT_SYNC_MIN_INTERVAL_MS) return;
      } catch {}
    }
    let session = null;
    try {
      const { data } = await supabase.auth.getSession();
      session = data && data.session ? data.session : null;
    } catch {}
    const token = driveTokenFromSession(session);
    if (!token) {
      if (manual) toast('Sign in with Google to pull your YouTube Music library.');
      return;
    }
    if (!manual) ytMusicPulledRef.current = true;
    ytMusicPullingRef.current = true;
    setYtMusicSyncing(true);
    const result = await pullYouTubeMusicLibrary(token);
    ytMusicPullingRef.current = false;
    setYtMusicSyncing(false);
    if (result.status === 'forbidden') {
      setConnections((c) => ({ ...c, ytmusic: 'unconfigured' }));
      toast(result.reason === 'api'
        ? 'YouTube Music sync needs YouTube Data API v3 enabled in Google Cloud — then sign in with Google again.'
        : 'YouTube Music sync needs the YouTube scope — sign in with Google again so the token carries it.');
      return;
    }
    if (result.status === 'unauthorized') {
      if (manual) toast('Sign in with Google again to pull your YouTube Music library.');
      return;
    }
    if (result.status === 'no-channel') {
      if (manual) toast('Your Google account has no YouTube channel yet — like a song or make a playlist in YouTube Music first.');
      return;
    }
    if (result.status !== 'ok') {
      if (manual) toast('Couldn\u2019t reach YouTube Music — check your connection and try again.');
      return;
    }
    try { localStorage.setItem(YT_LAST_SYNC_KEY, String(Date.now())); } catch {}
    const added = [];
    let skipped = 0;
    for (const t of result.tracks) {
      if (isDuplicateTrack(t, tracksRef.current) || isDuplicateTrack(t, added)) skipped++;
      else added.push(t);
    }
    if (added.length) {
      const next = [...added.reverse(), ...tracksRef.current];
      tracksRef.current = next;
      setTracks(next);
    }
    if (!result.tracks.length) {
      toast('No tracks found in your YouTube Music library.');
      return;
    }
    const tail = [
      result.partial ? 'some playlists couldn\u2019t be read' : '',
      result.truncated ? 'stopped at 2,000 tracks' : '',
    ].filter(Boolean).join(' · ');
    toast(added.length
      ? `${added.length} track${added.length === 1 ? '' : 's'} added from YouTube Music` + (skipped ? ` · ${skipped} already in your library` : '') + (tail ? ` · ${tail}` : '')
      : `Already in your library — nothing added.${tail ? ` (${tail})` : ''}`);
  }

  function handleImportList() {
    const parsed = parseImportLines(spotifyText, importSource, []);
    const added = [];
    let skipped = 0;
    for (const t of parsed) {
      if (isDuplicateTrack(t, tracksRef.current) || isDuplicateTrack(t, added)) skipped++;
      else added.push(t);
    }
    if (!added.length) {
      toast(skipped ? 'Already in your library — nothing added' : 'Paste at least one track first');
      return;
    }
    const next = [...added.reverse(), ...tracksRef.current];
    tracksRef.current = next;
    setTracks(next);
    toast(`${added.length} track${added.length === 1 ? '' : 's'} autopopulated — tap ⋯ on each to find & attach audio` + (skipped ? ` · ${skipped} already in your library` : ''));
  }

  function handleAddYouTubeLink() {
    const v = ytUrl.trim();
    if (!v) { toast('Paste a YouTube link first'); return; }
    const id = parseYouTubeId(v);
    const q = ytQuery.trim();
    let title = q || 'YouTube track';
    let artist = 'YouTube';
    if (q && q.includes('—')) { const p = q.split('—'); artist = p[0].trim(); title = p.slice(1).join('—').trim(); }
    else if (q && q.includes(' - ')) { const p = q.split(' - '); artist = p[0].trim(); title = p.slice(1).join(' - ').trim(); }
    const track = makeTrack({ title, artist, source: 'youtube', url: v, ytId: id });
    if (isDuplicateTrack(track, tracksRef.current)) {
      toast('Already in your library');
      return;
    }
    const next = [track, ...tracksRef.current];
    tracksRef.current = next;
    setTracks(next);
    setYtUrl('');
    toast('Added from YouTube — attach audio to make it offline');
    if (id) playTrackById(track.id);
  }

  function handleAddDirectLink() {
    const v = urlInput.trim();
    if (!v) { toast('Paste an audio link first'); return; }
    let name = 'New song';
    try { name = decodeURIComponent(v.split('/').pop() || 'New song').replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '); } catch (e) { /* keep the fallback */ }
    // A SoundCloud link plays in full through the SoundCloud embed —
    // no sign-in, no key.
    const isSc = isSoundCloudUrl(v);
    const track = isSc
      ? makeTrack({ title: name || 'SoundCloud track', artist: 'SoundCloud', source: 'soundcloud', url: v })
      : makeTrack({ title: name || 'New song', artist: 'Direct link', source: 'url', url: v });
    if (isDuplicateTrack(track, tracksRef.current)) {
      toast('Already in your library');
      return;
    }
    const next = [track, ...tracksRef.current];
    tracksRef.current = next;
    setTracks(next);
    setUrlInput('');
    toast(isSc ? 'Added from SoundCloud — plays in full' : 'Song added');
    playTrackById(track.id);
  }

  function handleExport() {
    const data = exportLibrary(tracksRef.current);
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'my-music-list.json';
    a.click();
    toast('List exported — keep that file to restore your library');
  }

  function handleImportFile(file) {
    if (!file) return;
    file.text().then((txt) => {
      try {
        const arr = importLibraryJson(txt);
        const added = [];
        let skipped = 0;
        for (const t of arr) {
          if (isDuplicateTrack(t, tracksRef.current) || isDuplicateTrack(t, added)) skipped++;
          else added.push(t);
        }
        if (!added.length) {
          toast(skipped ? 'Already in your library — nothing added' : 'That file had no tracks');
          return;
        }
        const next = [...added.reverse(), ...tracksRef.current];
        tracksRef.current = next;
        setTracks(next);
        toast(`List imported — ${added.length} track${added.length === 1 ? '' : 's'} added` + (skipped ? ` · ${skipped} already in your library` : ''));
      } catch (err) {
        toast('That file could not be read');
      }
    });
  }

  async function removeTrack(id) {
    const t = tracksRef.current.find((x) => x.id === id);
    if (t && t.localUrl) {
      try { URL.revokeObjectURL(t.localUrl); } catch (e) { /* ignore */ }
      deleteFileBlob(id).catch(() => { /* best-effort */ });
    }
    if (t && t.storagePath) {
      // The file leaves the cloud library too.
      deleteCloudFile(t.storagePath, getToken).catch(() => { /* best-effort */ });
    }
    if (t && t.driveFileId) {
      try {
        const { data } = await supabase.auth.getSession();
        const token = driveTokenFromSession(data && data.session);
        if (token) await trashDriveFile(t.driveFileId, token);
      } catch { /* best-effort */ }
    }
    // OneDrive + Dropbox files stay where they are (removing the track
    // only removes it from the library — the file is the user's own,
    // and deleting it from their drive would be a surprise).
    queueRef.current = queueRef.current.filter((x) => x !== id);
    setUpNext(queueRef.current);
    const next = tracksRef.current.filter((x) => x.id !== id);
    tracksRef.current = next;
    setTracks(next);
    if (currentIdRef.current === id) {
      const engine = engineRef.current;
      if (engine) engine.stop();
      engineStartedRef.current = false;
      currentIdRef.current = null;
      setCurrentId(null);
      setPlaying(false);
    }
    toast('Removed');
  }

  function playAll() {
    queueRef.current = [];
    setUpNext([]);
    setShuffle(false);
    shuffleRef.current = false;
    if (tracksRef.current.length) {
      playTrackById(tracksRef.current[0].id);
      const rest = tracksRef.current.slice(1).map((t) => t.id);
      queueRef.current = rest;
      setUpNext(rest);
    }
  }

  function shufflePlay() {
    if (!tracksRef.current.length) return;
    setShuffle(true);
    shuffleRef.current = true;
    const first = tracksRef.current[Math.floor(Math.random() * tracksRef.current.length)];
    playTrackById(first.id);
    toast('Shuffle play');
  }

  // --- onboarding ------------------------------------------------------------
  // One place where everything converges (Merlin, Dec 4 ~03:06): the
  // six streaming services + the three drives + the bucket default.
  // Each is optional; sign into the ones you want, skip the rest, hit
  // CONTINUE. Returning users go straight to the library.
  // The Spotify + Apple rows carry the honest upgrade note: full
  // playback is built, and where it needs a paid upgrade the row says
  // what it costs (verified prices, lib/music/paid-plans.js).
  const spotifyNote = connections.spotify === 'connected'
    ? (connections.spotifyPremium
      ? 'Full tracks play through your Spotify Premium.'
      : spotifyUpgradeNote())
    : 'Connect to play full tracks with Premium — or keep 30-second previews without signing in.';
  const appleNote = connections.appleAuthorized
    ? 'Full tracks play through your Apple Music.'
    : (connections.appleConfigured
      ? 'Sign in with your Apple ID to play full tracks — Apple Music $11.99 CAD/month.'
      : `Coming soon — ${appleUpgradeNote()}`);
  // YouTube Music's row note follows the connection state. The
  // "unconfigured" line is the honest one when the token came back
  // without the YouTube scope — signing in with Google again refreshes
  // it (the scopes are requested in code now; see connectGoogle).
  const ytMusicNote = connections.ytmusic === 'connected'
    ? 'Your liked songs + playlists sync into your library, and your playlists are ready to add below, in Service playlists.'
    : connections.ytmusic === 'unconfigured'
      ? 'Sign in with Google again — the last sign-in missed a permission.'
      : connections.ytmusic === 'not-connected'
        ? 'Sign in with Google — your liked songs + playlists sync into your library, and your playlists are ready to add below, in Service playlists.'
        : 'No sign-in needed to search and play. Sign in with Google and your liked songs + playlists sync into your library — your playlists are ready to add below, in Service playlists.';
  const SERVICES = [
    { key: 'spotify', name: 'Spotify', kind: 'Streaming', gives: 'Your Spotify songs.', note: connections.spotify === 'unconfigured' ? 'Spotify sign-in isn\u2019t set up yet — the app owner needs to add the client ID first.' : spotifyNote },
    { key: 'apple', name: 'Apple Music', kind: 'Streaming', gives: 'Your Apple Music songs.', note: appleNote },
    { key: 'ytmusic', name: 'YouTube Music', kind: 'Streaming', gives: 'Your liked songs + playlists.', note: ytMusicNote },
    { key: 'soundcloud', name: 'SoundCloud', kind: 'Streaming', gives: 'Songs you add by link.', note: 'Songs play in full, no sign-in. Signing in — Coming soon.' },
    { key: 'amazon', name: 'Amazon Music', kind: 'Streaming', gives: 'Your Amazon Music lists.', note: 'No sign-in — Amazon doesn’t let other apps play its music.' },
    { key: 'youtube', name: 'YouTube', kind: 'Streaming', gives: 'Songs from YouTube.', note: 'No sign-in needed.' },
    { key: 'drive', name: 'Google Drive', kind: 'Storage', gives: 'Songs saved on your Google Drive.', note: 'Sign in with Google to connect it.' },
    { key: 'onedrive', name: 'OneDrive', kind: 'Storage', gives: 'Songs saved on your OneDrive.', note: 'Coming soon — OneDrive isn’t ready yet.' },
    { key: 'dropbox', name: 'Dropbox', kind: 'Storage', gives: 'Songs saved on your Dropbox.', note: 'Sign in with Dropbox to connect it.' },
  ];

  function serviceStatus(key) {
    return connections[key] || 'not-connected';
  }

  function connectService(key) {
    if (key === 'spotify') return connectSpotify();
    if (key === 'apple') return connectApple();
    if (key === 'drive') return connectDrive();
    if (key === 'ytmusic') return connectGoogle();
    if (key === 'onedrive') return connectOneDrive();
    if (key === 'dropbox') return connectDropbox();
    return null;
  }

  // One track row, used in both library categories (Streaming and
  // Downloads never mix — each track lives in exactly one).
  function trackRow(t) {
    const inQueue = upNext.includes(t.id);
    return (
      <div key={t.id} className={`mu-track${t.id === currentId ? ' mu-playing' : ''}`}>
        <div className="mu-art" style={{ background: colorFor(`${t.title}${t.artist}`) }} onClick={() => playTrackById(t.id)}>{initials(t.title)}</div>
        <div className="mu-trackInfo" onClick={() => playTrackById(t.id)}>
          <strong>{t.title}</strong>
          <span>{t.artist} • {sourceName(t)}{t.id === currentId ? ' • Now playing' : ''}</span>
        </div>
        {inQueue
          ? <span className="mu-badge" style={{ background: 'var(--accent)', color: '#fff', borderColor: 'var(--accent)' }}>Queued</span>
          : <span className="mu-badge">{isOfflineReady(t) ? 'Offline' : 'Online'}</span>}
        <OrbButton size={44} accent="#e94e1b" bg="transparent" ariaLabel="Add to queue" onClick={() => addToQueue(t.id, false)}><span style={{ fontSize: 13, fontWeight: 800 }}>+☰</span></OrbButton>
        <OrbButton size={44} accent="#e94e1b" bg="transparent" ariaLabel="Play" onClick={() => playTrackById(t.id)}><span style={{ fontSize: 15 }}>▶</span></OrbButton>
        <OrbButton size={44} accent="#e94e1b" bg="transparent" ariaLabel="More" onClick={() => setMenuTrack(t)}><span style={{ fontSize: 15 }}>⋯</span></OrbButton>
      </div>
    );
  }

  // One discovery row: a track from a connected service, not yet in
  // the library. Small print is the same "Artist • Service" as a
  // library row. + Add saves it (deduped); ▶ adds it and plays it.
  function discoveryRow(r) {
    const key = `${r.source}:${r.spotifyId || r.appleMusicId || r.title}`;
    const inLibrary = tracks.some((t) => isDuplicateTrack(r, [t]));
    return (
      <div key={key} className="mu-track">
        <div className="mu-art" style={{ background: colorFor(`${r.title}${r.artist}`) }}>{initials(r.title)}</div>
        <div className="mu-trackInfo">
          <strong>{r.title}</strong>
          <span>{r.artist} • {sourceName(r)}</span>
        </div>
        {inLibrary
          ? <span className="mu-badge" style={{ background: 'var(--accent)', color: '#fff', borderColor: 'var(--accent)' }}>In library</span>
          : <OrbButton size={44} accent="#e94e1b" bg="transparent" ariaLabel={`Add ${r.title} to library`} onClick={() => addDiscoveryTrack(r)}><span style={{ fontSize: 13, fontWeight: 800 }}>+ Add</span></OrbButton>}
        <OrbButton size={44} accent="#e94e1b" bg="transparent" ariaLabel={`Play ${r.title}`} onClick={() => playDiscoveryTrack(r)}><span style={{ fontSize: 15 }}>▶</span></OrbButton>
      </div>
    );
  }

  // Category slider (Dec 4, 2026 — the 7-year-old bar): one tap jumps to
  // that category. Services opens the Connections sheet (the service rows
  // live there); Search also focuses the search box, so a child can type.
  function jumpToCategory(key) {
    if (key === 'services') { setShowOnboarding(true); return; }
    const id = key === 'songs' ? 'mu-songs' : key === 'playlists' ? 'mu-service-playlists' : key === 'drive' ? 'mu-drive-search' : key === 'search' ? 'mu-search' : 'mu-more';
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (key === 'search') searchInputRef.current?.focus({ preventScroll: true });
  }

  // --- render ------------------------------------------------------------------
  const seekValue = duration ? Math.round((curTime / duration) * 1000) : 0;
  const peekNext = (() => {
    if (upNext.length || !currentTrack || tracks.length < 2) return null;
    if (shuffle) return null;
    const idx = tracks.findIndex((t) => t.id === currentId);
    return tracks[(idx + 1 + tracks.length) % tracks.length];
  })();

  return (
    <div className="mu-root">
      <style>{MUSIC_CSS}</style>
      <div className="mu-bg" aria-hidden="true">
        <img className="mu-bgPoster" src="/images/music/music-bg-poster.jpg" alt="" />
        {!bgVideoFailed && (
          <video className="mu-bgVideo" src="/videos/music/music-bg.mp4" poster="/images/music/music-bg-poster.jpg" autoPlay muted loop playsInline preload="metadata" onError={() => setBgVideoFailed(true)} />
        )}
      </div>
      <div className={`mu-toast${toastMsg ? ' mu-show' : ''}`} role="status">{toastMsg || 'Added to library'}</div>
      <div className="mu-wrap">
        <div className="mu-toprow">
          <div>
            <div className="mu-eyebrow">Your library • No subscription</div>
            <h1>Your music,<br /><em>on your phone.</em></h1>
            <p className="mu-sub">All your songs, in one place. Tap one to play.</p>
            <div className="mu-stats">
              <span className="mu-pill"><b>{tracks.length}</b> song{tracks.length === 1 ? '' : 's'}</span>
            </div>
          </div>
        </div>

        <nav className="mu-catSlider" aria-label="Music categories">
          {[
            ['songs', 'Songs', '♪', 'SONGS'],
            ['playlists', 'Playlists', '♫', 'LISTS'],
            ['services', 'Services', '🔗', 'LINK'],
            ['drive', 'Drive', '☁', 'DRIVE'],
            ['search', 'Search', '🔎', 'FIND'],
            ['more', 'More', '⋯', 'MORE'],
          ].map(([key, label, glyph, short]) => (
            <button key={key} type="button" className="mu-orbAction" onClick={() => jumpToCategory(key)}>
              <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel={label}><span style={{ fontSize: 18 }}>{glyph}</span><OrbLabel>{short}</OrbLabel></OrbButton>
              <span className="mu-orbCaption">{label}</span>
            </button>
          ))}
        </nav>
        <div className="mu-searchBar">
          <input ref={searchInputRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your library + services…" aria-label="Search music" />
        </div>
        {query.trim().length >= 2 && (
          <section className="mu-category" aria-label="Discovery">
            <div className="mu-categoryHead">
              <h3>Discovery <span>· “{discovery.query || query.trim()}”</span></h3>
              <p>Not in your library yet — from the services you&apos;re connected to. Tap + Add to save one, or ▶ to hear it (it joins your library).</p>
            </div>
            {discovery.searching ? (
              <div className="mu-empty"><strong>Searching the services…</strong></div>
            ) : (
              <>
                <div className="mu-discoHead">Spotify</div>
                {discovery.spotifyStatus === 'ok' && <div className="mu-list">{discovery.spotify.map(discoveryRow)}</div>}
                {discovery.spotifyStatus === 'not-connected' && (
                  <>
                    <p className="mu-discoNote">Connect Spotify to search it.</p>
                    <div style={{ display: 'flex', justifyContent: 'center', margin: '6px 0 10px' }}>
                      <button type="button" className="mu-orbAction" onClick={connectSpotify}>
                        <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Connect Spotify"><span style={{ fontSize: 18 }}>🔗</span><OrbLabel>LINK</OrbLabel></OrbButton>
                        <span className="mu-orbCaption">Connect Spotify</span>
                      </button>
                    </div>
                  </>
                )}
                {discovery.spotifyStatus === 'unconfigured' && <p className="mu-discoNote">Spotify sign-in isn&apos;t set up yet — the app needs its client ID first.</p>}
                {discovery.spotifyStatus === 'none' && <p className="mu-discoNote">No Spotify results for “{discovery.query}”.</p>}
                {discovery.spotifyStatus === 'unavailable' && <p className="mu-discoNote">Spotify search isn&apos;t reachable right now — try again in a moment.</p>}
                <div className="mu-discoHead">Apple Music</div>
                {discovery.appleStatus === 'ok' && <div className="mu-list">{discovery.apple.map(discoveryRow)}</div>}
                {discovery.appleStatus === 'none' && <p className="mu-discoNote">No Apple Music results for “{discovery.query}”.</p>}
                {discovery.appleStatus === 'unavailable' && <p className="mu-discoNote">Apple Music search isn&apos;t reachable right now — try again in a moment.</p>}
                <div className="mu-discoHead">YouTube &amp; YouTube Music</div>
                <p className="mu-discoNote">These two don&apos;t offer a search we can run in the app — use their own search, then paste the link back here to add it.</p>
                <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', justifyContent: 'center', margin: '0 4px 10px' }}>
                  <button type="button" className="mu-orbAction" onClick={() => window.open(youTubeSearchUrl(query.trim()), '_blank')}>
                    <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel={`Search YouTube for ${query.trim()}`}><span style={{ fontSize: 18 }}>▶</span><OrbLabel>YT</OrbLabel></OrbButton>
                    <span className="mu-orbCaption">Search YouTube for “{query.trim()}”</span>
                  </button>
                  <button type="button" className="mu-orbAction" onClick={() => window.open(ytMusicSearchUrl(query.trim()), '_blank')}>
                    <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel={`Search YouTube Music for ${query.trim()}`}><span style={{ fontSize: 18 }}>♫</span><OrbLabel>YTM</OrbLabel></OrbButton>
                    <span className="mu-orbCaption">Search YouTube Music for “{query.trim()}”</span>
                  </button>
                </div>
                <div className="mu-discoHead">SoundCloud &amp; Amazon Music</div>
                <p className="mu-discoNote">SoundCloud search needs the SoundCloud API app — not set up yet (you can still add a SoundCloud track by pasting its link above). Amazon Music has no search — import your lists above.</p>
                {discovery.spotifyStatus === 'none' && discovery.appleStatus === 'none' && (
                  <div className="mu-empty"><strong>No results for “{discovery.query}”</strong>Try a different spelling, or add it by link or file above.</div>
                )}
              </>
            )}
          </section>
        )}

        <div id="mu-songs">
        <div className="mu-listHead">
          <strong>Library</strong>
          <div className="mu-listHeadBtns">
            <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Play all" onClick={playAll}><span style={{ fontSize: 16 }}>▶</span><OrbLabel>PLAY</OrbLabel></OrbButton>
            <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Shuffle play" onClick={shufflePlay}><span style={{ fontSize: 16 }}>🔀</span><OrbLabel>MIX</OrbLabel></OrbButton>
          </div>
        </div>
        {!loaded ? (
          <div className="mu-empty"><strong>Loading your library…</strong></div>
        ) : (
          <>
            {filtered.length === 0 && (
              <div className="mu-empty">
                <strong>No tracks here yet</strong>
                Use the Search orb above to find a song — your first song takes under a minute.
              </div>
            )}
            <section className="mu-category" aria-label="Streaming">
              <div className="mu-categoryHead">
                <h3>Streaming <span>· {filtered.filter((t) => !isDownloaded(t)).length}</span></h3>
                <p>From your library, your drives, and the services — plays while you&apos;re online.</p>
              </div>
              <div className="mu-list">
                {filtered.filter((t) => !isDownloaded(t)).map(trackRow)}
              </div>
              {filtered.filter((t) => !isDownloaded(t)).length === 0 && filtered.length > 0 && (
                <div className="mu-empty"><strong>Nothing streaming here</strong>Everything in this view is downloaded — see Downloads below.</div>
              )}
            </section>
            <section className="mu-category" aria-label="Downloads">
              <div className="mu-categoryHead">
                <h3>Downloads <span>· {filtered.filter((t) => isDownloaded(t)).length}</span></h3>
                <p>On this device, by your choice — plays with no connection.</p>
              </div>
              <div className="mu-list">
                {filtered.filter((t) => isDownloaded(t)).map(trackRow)}
              </div>
              {filtered.filter((t) => isDownloaded(t)).length === 0 && filtered.length > 0 && (
                <div className="mu-empty"><strong>Nothing downloaded yet</strong>Tap ⋯ on any streaming track → Download for offline.</div>
              )}
            </section>
          </>
        )}

        </div>
        <section className="mu-tool" id="mu-service-playlists" style={{ marginBottom: 6 }}>
          <h3>♪ Service playlists</h3>
          <p>Your own playlists from Spotify and YouTube Music — tap one to add its tracks to your library. Apple Music playlists can&apos;t be added this way yet — Coming soon.</p>
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', justifyContent: 'center', marginTop: 8 }}>
            <button type="button" className="mu-orbAction" disabled={connections.spotify !== 'connected'} onClick={() => loadServicePlaylists('spotify')}>
              <OrbButton size={64} accent="#e94e1b" bg="transparent" ariaLabel="Load your Spotify playlists"><span style={{ fontSize: 20 }}>♫</span><OrbLabel>SPOT</OrbLabel></OrbButton>
              <span className="mu-orbCaption">Spotify playlists</span>
            </button>
            <button type="button" className="mu-orbAction" disabled={connections.ytmusic !== 'connected'} onClick={() => loadServicePlaylists('ytmusic')}>
              <OrbButton size={64} accent="#e94e1b" bg="transparent" ariaLabel="Load your YouTube Music playlists"><span style={{ fontSize: 20 }}>♫</span><OrbLabel>YT</OrbLabel></OrbButton>
              <span className="mu-orbCaption">YouTube Music playlists</span>
            </button>
          </div>
          {connections.spotify !== 'connected' && connections.ytmusic !== 'connected' && (
            <p className="mu-smallNote">Connect Spotify or sign in with Google (for YouTube Music) in Connections above to load your playlists.</p>
          )}
          {servicePlaylists.spotify.status === 'loading' && <p className="mu-smallNote">Loading your Spotify playlists…</p>}
          {servicePlaylists.spotify.items.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <div className="mu-discoHead">Spotify</div>
              <div className="mu-list">
                {servicePlaylists.spotify.items.map((p) => (
                  <div key={p.id} className="mu-track">
                    <div className="mu-trackInfo">
                      <strong>{p.name}</strong>
                      <span>{p.trackCount} track{p.trackCount === 1 ? '' : 's'}</span>
                    </div>
                    <button type="button" className="mu-orbAction" disabled={playlistAdding === `spotify:${p.id}`} onClick={() => addServicePlaylist('spotify', p)}>
                      <OrbButton size={48} accent="#e94e1b" bg="transparent" ariaLabel={`Add ${p.name} to your library`}><span style={{ fontSize: 15 }}>＋</span><OrbLabel>ADD</OrbLabel></OrbButton>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {servicePlaylists.ytmusic.status === 'loading' && <p className="mu-smallNote">Loading your YouTube Music playlists…</p>}
          {servicePlaylists.ytmusic.items.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <div className="mu-discoHead">YouTube Music</div>
              <div className="mu-list">
                {servicePlaylists.ytmusic.items.map((p) => (
                  <div key={p.id} className="mu-track">
                    <div className="mu-trackInfo">
                      <strong>{p.name}</strong>
                      <span>{p.trackCount ? `${p.trackCount} track${p.trackCount === 1 ? '' : 's'}` : 'Liked songs'}</span>
                    </div>
                    <button type="button" className="mu-orbAction" disabled={playlistAdding === `ytmusic:${p.id}`} onClick={() => addServicePlaylist('ytmusic', p)}>
                      <OrbButton size={48} accent="#e94e1b" bg="transparent" ariaLabel={`Add ${p.name} to your library`}><span style={{ fontSize: 15 }}>＋</span><OrbLabel>ADD</OrbLabel></OrbButton>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="mu-tool" id="mu-drive-search" style={{ marginBottom: 6 }}>
          <h3>☁ Find tracks on your drives</h3>
          <p>Connected a drive? Search it for audio tracks — files and folders — then pick which ones join your library.</p>
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', justifyContent: 'center', marginTop: 8 }}>
            {['drive', 'onedrive', 'dropbox'].map((d) => (
              <button
                key={d}
                type="button"
                className="mu-orbAction"
                disabled={driveSearch.searching || connections[d] !== 'connected'}
                onClick={() => startDriveSearch(d)}
              >
                <OrbButton size={64} accent="#e94e1b" bg="transparent" ariaLabel={`Search ${driveLabel(d)}`}><span style={{ fontSize: 20 }}>🔎</span><OrbLabel>FIND</OrbLabel></OrbButton>
                <span className="mu-orbCaption">{driveSearch.searching && driveSearch.drive === d ? `Searching… ${driveSearch.found} found` : `Search ${driveLabel(d)}`}</span>
              </button>
            ))}
          </div>
          {connections.drive !== 'connected' && connections.onedrive !== 'connected' && connections.dropbox !== 'connected' && (
            <p className="mu-smallNote">No drive connected yet — open Connections above to connect Google Drive, OneDrive, or Dropbox.</p>
          )}
          {driveSearch.items.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
                <strong style={{ fontSize: 13 }}>{driveSearch.items.length} track{driveSearch.items.length === 1 ? '' : 's'} found on {driveLabel(driveSearch.drive)}</strong>
                <button type="button" className="mu-orbAction" onClick={() => {
                  const selected = {};
                  for (const t of driveSearch.items) selected[t.id] = true;
                  setDriveSearch((s) => ({ ...s, selected }));
                }}>
                  <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Select all found tracks"><span style={{ fontSize: 18 }}>✓</span><OrbLabel>ALL</OrbLabel></OrbButton>
                  <span className="mu-orbCaption">Select all</span>
                </button>
                <button type="button" className="mu-orbAction" onClick={() => setDriveSearch((s) => ({ ...s, selected: {} }))}>
                  <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Clear selection"><span style={{ fontSize: 18 }}>✕</span><OrbLabel>CLEAR</OrbLabel></OrbButton>
                  <span className="mu-orbCaption">Clear</span>
                </button>
                <button type="button" className="mu-orbAction" onClick={addDriveSelection}>
                  <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Add selected tracks to library"><span style={{ fontSize: 18 }}>＋</span><OrbLabel>ADD</OrbLabel></OrbButton>
                  <span className="mu-orbCaption">Add selected ({driveSearch.items.filter((t) => driveSearch.selected[t.id]).length})</span>
                </button>
              </div>
              <div className="mu-list">
                {driveSearch.items.map((t) => (
                  <div key={t.id} className="mu-track" onClick={() => setDriveSearch((s) => ({ ...s, selected: { ...s.selected, [t.id]: !s.selected[t.id] } }))}>
                    <input type="checkbox" checked={!!driveSearch.selected[t.id]} onChange={() => {}} aria-label={`Select ${t.title}`} style={{ width: 20, height: 20, accentColor: '#e94e1b' }} />
                    <div className="mu-trackInfo">
                      <strong>{t.title}</strong>
                      <span>{t.artist} • {driveLabel(driveSearch.drive)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <div className="mu-destRow" aria-label="Where new files are saved">
          <span className="mu-destLabel">Save new files to</span>
          {[
            ['bucket', 'Your library', 'LIBRARY', '♪'],
            ['drive', 'Google Drive', 'DRIVE', '☁'],
            ['onedrive', 'OneDrive', 'ONE', '◍'],
            ['dropbox', 'Dropbox', 'DROP', '▣'],
          ].map(([value, label, short, glyph]) => {
            const connected = value === 'bucket' || connections[value] === 'connected';
            return (
              <button
                key={value}
                type="button"
                className="mu-orbAction"
                aria-pressed={uploadDest === value}
                onClick={() => {
                  if (!connected) {
                    setShowOnboarding(true);
                    toast(`Connect ${label} first — it\u2019s in Connections.`);
                    return;
                  }
                  uploadDestRef.current = value;
                  setUploadDest(value);
                  if (value !== 'bucket') localStorage.setItem('olympus:music:upload-dest:v1', value);
                  else localStorage.removeItem('olympus:music:upload-dest:v1');
                }}
              >
                <OrbButton size={64} accent="#e94e1b" bg="transparent" active={uploadDest === value} ariaLabel={`Save new files to ${label}`}><span style={{ fontSize: 20 }}>{glyph}</span><OrbLabel>{short}</OrbLabel></OrbButton>
                <span className="mu-orbCaption">{label}{connected ? '' : ' · connect'}</span>
              </button>
            );
          })}
        </div>
        <p className="mu-smallNote" style={{ marginTop: 2 }}>Files you add stream from your library by default — nothing is kept on this device unless you choose Download on a track. Pick a connected drive above to save new files there instead.</p>

        <div id="mu-search">
        <div className="mu-orbRow" role="group" aria-label="Music actions">
          <button type="button" className="mu-orbAction" onClick={() => { document.getElementById('mu-spotify-tool')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>
            <OrbButton size={64} accent="#e94e1b" bg="transparent" ariaLabel="Sync from Spotify"><span style={{ fontSize: 22 }}>♫</span><OrbLabel>SYNC</OrbLabel></OrbButton>
            <span className="mu-orbCaption">Sync a list</span>
          </button>
          <button type="button" className="mu-orbAction" onClick={() => { document.getElementById('mu-youtube-tool')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>
            <OrbButton size={64} accent="#e94e1b" bg="transparent" ariaLabel="Search YouTube"><span style={{ fontSize: 22 }}>▶</span><OrbLabel>FIND</OrbLabel></OrbButton>
            <span className="mu-orbCaption">Find a song</span>
          </button>
          <button type="button" className="mu-orbAction" onClick={() => fileInputRef.current?.click()}>
            <OrbButton size={64} accent="#e94e1b" bg="transparent" ariaLabel="Add audio files"><span style={{ fontSize: 22 }}>＋</span><OrbLabel>ADD</OrbLabel></OrbButton>
            <span className="mu-orbCaption">Add files</span>
          </button>
        </div>

        <div className="mu-tools">
          <section className="mu-tool" id="mu-youtube-tool">
            <h3>🔎 YouTube finder</h3>
            <p>Type a song and artist. We’ll open the exact YouTube search and prep the add-back.</p>
            <div className="mu-field">
              <input value={ytQuery} onChange={(e) => setYtQuery(e.target.value)} placeholder="e.g. Artist — Song title" autoComplete="off" aria-label="YouTube search" />
            </div>
            <div className="mu-field" style={{ marginTop: 8 }}>
              <input value={ytUrl} onChange={(e) => setYtUrl(e.target.value)} placeholder="Paste a YouTube link to add it" aria-label="YouTube link" />
            </div>
            <div style={{ display: 'flex', gap: 18, justifyContent: 'center', marginTop: 10 }}>
              <button type="button" className="mu-orbAction" onClick={() => { if (!ytQuery.trim()) { toast('Type a song name first'); return; } window.open(youTubeSearchUrl(ytQuery), '_blank'); toast('Opened YouTube — copy the link back here to add it'); }}>
                <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Search YouTube"><span style={{ fontSize: 18 }}>🔎</span><OrbLabel>FIND</OrbLabel></OrbButton>
                <span className="mu-orbCaption">Search</span>
              </button>
              <button type="button" className="mu-orbAction" onClick={handleAddYouTubeLink}>
                <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Add YouTube link"><span style={{ fontSize: 18 }}>＋</span><OrbLabel>ADD</OrbLabel></OrbButton>
                <span className="mu-orbCaption">Add link</span>
              </button>
            </div>
            <p className="mu-smallNote">Tip: On YouTube, use Share → Copy link, paste it above. To play offline, download the audio on your phone, then use “Add audio files” with that file.</p>
          </section>

          <section className="mu-tool" id="mu-spotify-tool">
            <h3>♫ Import from all 3 — autopopulate</h3>
            <p>Works for <b>Spotify, Apple Music &amp; YouTube Music</b>: open any playlist, copy its track names, paste below — one per line as <b>Artist — Title</b>.</p>
            <div className="mu-field" style={{ marginBottom: 8 }}>
              <select value={importSource} onChange={(e) => setImportSource(e.target.value)} style={{ flex: 1, background: 'rgba(0,0,0,.35)', border: '1px solid var(--line)', borderRadius: 12, padding: 12, color: 'var(--text)' }} aria-label="Import source">
                <option value="spotify">From Spotify</option>
                <option value="apple">From Apple Music</option>
                <option value="ytmusic">From YouTube Music</option>
              </select>
            </div>
            <div className="mu-field">
              <textarea value={spotifyText} onChange={(e) => setSpotifyText(e.target.value)} placeholder={'Daft Punk — Get Lucky\nFleetwood Mac — Dreams\n…one track per line'} aria-label="Playlist track list" />
            </div>
            <div style={{ display: 'flex', gap: 18, justifyContent: 'center', marginTop: 10, flexWrap: 'wrap' }}>
              <button type="button" className="mu-orbAction" onClick={handleImportList}>
                <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Autopopulate library"><span style={{ fontSize: 18 }}>＋</span><OrbLabel>ADD</OrbLabel></OrbButton>
                <span className="mu-orbCaption">Autopopulate library</span>
              </button>
              <button type="button" className="mu-orbAction" onClick={() => setSpotifyText('Daft Punk — Get Lucky\nFleetwood Mac — Dreams\nThe Weeknd — Blinding Lights')}>
                <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Try sample list"><span style={{ fontSize: 18 }}>✦</span><OrbLabel>TRY</OrbLabel></OrbButton>
                <span className="mu-orbCaption">Try sample list</span>
              </button>
            </div>
            <p className="mu-smallNote">Imported tracks show “Find on YouTube” — one tap searches that exact song so you can save its audio and attach it.</p>
          </section>
        </div>

        <section className="mu-tool" style={{ marginBottom: 6 }}>
          <h3>Add by direct audio link</h3>
          <p>If you have a direct .mp3 / .m4a link (your own files, a downloader result, cloud storage), paste it here and it’s added instantly.</p>
          <div className="mu-field">
            <input value={urlInput} onChange={(e) => setUrlInput(e.target.value)} placeholder="https://…/song.mp3" aria-label="Direct audio link" />
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}>
            <button type="button" className="mu-orbAction" onClick={handleAddDirectLink}>
              <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Add song from link"><span style={{ fontSize: 18 }}>＋</span><OrbLabel>ADD</OrbLabel></OrbButton>
              <span className="mu-orbCaption">Add song</span>
            </button>
          </div>
        </section>

        </div>
        <section id="mu-more" className="mu-tool" aria-label="More tools" style={{ marginTop: 18 }}>
          <h3>More</h3>
          <p>Everything else lives here — the tools you only need sometimes.</p>
        <div className="mu-pipeline" aria-label="How it works">
          <div className="mu-pipeStep"><strong>1 — Sync</strong><span>Spotify list or paste</span></div><div className="mu-arrow">→</div>
          <div className="mu-pipeStep"><strong>2 — Find &amp; Get</strong><span>Search YouTube, save audio</span></div><div className="mu-arrow">→</div>
          <div className="mu-pipeStep"><strong>3 — Play anywhere</strong><span>Offline, background &amp; lock screen</span></div>
        </div>

        <div className="mu-orbRowWrap">
          {[
            ['all', 'All', 'ALL'],
            ['offline', 'Ready offline', 'OFFLINE'],
            ['youtube', 'YouTube', 'YT'],
            ['spotify', 'From Spotify', 'SPOT'],
            ['file', 'My files', 'FILES'],
            ['apple', 'Apple / YT Music', 'APPLE'],
          ].map(([value, label, short]) => (
            <button key={value} type="button" className="mu-orbAction" onClick={() => setFilter(value)}>
              <OrbButton size={56} accent="#e94e1b" bg="transparent" active={filter === value} ariaLabel={label}><span style={{ fontSize: 18 }}>{value === 'all' ? '♪' : value === 'offline' ? '⬇' : value === 'youtube' ? '▶' : value === 'spotify' ? '♫' : value === 'file' ? '▣' : '🍎'}</span><OrbLabel>{short}</OrbLabel></OrbButton>
              <span className="mu-orbCaption">{label}</span>
            </button>
          ))}
        </div>

          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', justifyContent: 'center', marginTop: 10 }}>
            <button type="button" className="mu-orbAction" onClick={handleExport}>
              <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Export list"><span style={{ fontSize: 18 }}>⬇</span><OrbLabel>SAVE</OrbLabel></OrbButton>
              <span className="mu-orbCaption">Export list</span>
            </button>
            <button type="button" className="mu-orbAction" onClick={() => toast('In your browser menu, tap “Add to Home Screen” to install it as an app')}>
              <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Install app"><span style={{ fontSize: 20 }}>⬇</span><OrbLabel>APP</OrbLabel></OrbButton>
              <span className="mu-orbCaption">Install app</span>
            </button>
          </div>
        <section className="mu-queueSection" ref={queueSectionRef} aria-label="Playback queue">
          <div className="mu-queueHead">
            <div>
              <h3>Queue</h3>
              <p>Standard queue — Play Next jumps the line, Add to Queue lines up after it. The queue plays first, then your library continues in order.</p>
            </div>
            <span className="mu-badge">{shuffle ? 'Shuffle on · ' : ''}{repeatMode === 'one' ? 'Repeat one' : repeatMode === 'all' ? 'Repeat all' : 'Repeat off'}</span>
          </div>
          <div className="mu-nowPlaying">
            <div className="mu-art" style={{ background: currentTrack ? colorFor(`${currentTrack.title}${currentTrack.artist}`) : '#334155', width: 46, height: 46, flexBasis: 46, fontSize: 15 }}>♪</div>
            <div className="mu-trackInfo">
              <strong>{currentTrack ? currentTrack.title : 'Nothing playing'}</strong>
              <span>{currentTrack ? `${currentTrack.artist} • ${sourceName(currentTrack)}` : 'Tap ▶ on any track — then lock your phone, it keeps playing'}</span>
            </div>
            <span className="mu-badge" style={{ flexShrink: 0 }}>Now</span>
          </div>
          <div style={{ marginTop: 14, fontSize: 12, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--muted)' }}>Up next <span>· {upNext.length}</span></div>
          <div className="mu-qList">
            {upNext.map((id, idx) => {
              const t = tracks.find((x) => x.id === id);
              if (!t) return null;
              return (
                <div key={id} className="mu-qItem">
                  <span className="mu-num">{idx + 1}</span>
                  <div className="mu-art" style={{ width: 38, height: 38, flexBasis: 38, fontSize: 13, borderRadius: 9, background: colorFor(`${t.title}${t.artist}`) }}>{initials(t.title)}</div>
                  <div className="mu-qItemInfo"><strong>{t.title}</strong><span>{t.artist}</span></div>
                  <OrbButton size={36} accent="#e94e1b" bg="transparent" ariaLabel="Move up" onClick={() => {
                    if (idx === 0) return;
                    const next = [...upNext];
                    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                    queueRef.current = next;
                    setUpNext(next);
                  }}><span style={{ fontSize: 13 }}>↑</span></OrbButton>
                  <OrbButton size={36} accent="#e94e1b" bg="transparent" ariaLabel="Move down" onClick={() => {
                    if (idx === upNext.length - 1) return;
                    const next = [...upNext];
                    [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                    queueRef.current = next;
                    setUpNext(next);
                  }}><span style={{ fontSize: 13 }}>↓</span></OrbButton>
                  <OrbButton size={36} accent="#e94e1b" bg="transparent" ariaLabel="Play now" onClick={() => {
                    queueRef.current = upNext.filter((x) => x !== id);
                    setUpNext(queueRef.current);
                    playTrackById(id);
                  }}><span style={{ fontSize: 13 }}>▶</span></OrbButton>
                  <OrbButton size={36} accent="#e94e1b" bg="transparent" ariaLabel="Remove from queue" onClick={() => {
                    queueRef.current = upNext.filter((x) => x !== id);
                    setUpNext(queueRef.current);
                  }}><span style={{ fontSize: 13 }}>✕</span></OrbButton>
                </div>
              );
            })}
            {upNext.length === 0 && peekNext && (
              <div className="mu-smallNote" style={{ marginTop: 2 }}>After this: {peekNext.artist} — {peekNext.title} (library order{shuffle ? ', shuffled' : ''})</div>
            )}
          </div>
          {upNext.length === 0 && (
            <div className="mu-smallNote" style={{ marginTop: 8 }}>Queue is empty. Tap ⋯ on any track → <b>Play Next</b> or <b>Add to Queue</b>. When a song ends, the next queued song plays automatically.</div>
          )}
          <div className="mu-queueActions">
            <button type="button" className="mu-orbAction" onClick={() => { if (!upNext.length) { toast('Queue is empty — add tracks first'); return; } stepForward(false); playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>
              <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Play queue next"><span style={{ fontSize: 18 }}>▶</span><OrbLabel>PLAY</OrbLabel></OrbButton>
              <span className="mu-orbCaption">Play queue next</span>
            </button>
            <button type="button" className="mu-orbAction" onClick={() => {
              let n = 0;
              filtered.forEach((t) => { if (t.id !== currentId) { queueRef.current = [...queueRef.current, t.id]; n++; } });
              setUpNext(queueRef.current);
              toast(`${n} added to queue`);
            }}>
              <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Add all to queue"><span style={{ fontSize: 18 }}>＋</span><OrbLabel>ADD</OrbLabel></OrbButton>
              <span className="mu-orbCaption">Add all to queue</span>
            </button>
            <button type="button" className="mu-orbAction" onClick={() => { queueRef.current = []; setUpNext([]); toast('Queue cleared'); }}>
              <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Clear queue"><span style={{ fontSize: 18 }}>✕</span><OrbLabel>CLEAR</OrbLabel></OrbButton>
              <span className="mu-orbCaption">Clear queue</span>
            </button>
          </div>
          <p className="mu-smallNote">Background play: audio tracks (files &amp; direct links) keep playing when you switch apps, lock the screen, or the screen sleeps. Use your lock screen, headphones, or car controls — play / pause, next, previous, and seek all work there. YouTube and SoundCloud embeds need the app open, so attach the audio file to any track you want in the background.</p>
        </section>

        <div className="mu-how">
          <h3>Background play, lock screen &amp; offline</h3>
          <ol>
            <li><b>Install for best background play:</b> Tap “Install app” above, or in your browser menu choose “Add to Home Screen.” Installed, it behaves like a native music app.</li>
            <li><b>Background &amp; lock screen:</b> Start any audio track, then switch apps or lock your phone — it keeps playing. Pause, skip, go back, and seek from the lock screen, notification, headphones, or car. That&apos;s the Media Session controls built into this player.</li>
            <li><b>Queue it up:</b> ⋯ on a track → Play Next / Add to Queue. Shuffle, Repeat (off → all → one), ±10 second seek, and volume are in the player below.</li>
            <li><b>Go offline:</b> Tracks marked “Ready offline” (your added files) play with Airplane Mode on. YouTube-linked tracks need internet and the app open until you attach the saved audio file.</li>
            <li><b>Attach audio to a synced track:</b> Tap ⋯ on any track → Attach audio file, pick the file you saved for that song. It streams from your library (or the drive you chose) instead of living on this device.</li>
            <li><b>Keep your list:</b> Your library is saved to your account — it follows you, and it survives reloads. Signed out, it lives on this device. Use Export to save a copy of your list as a file you can re-import later.</li>
            <li><b>Download is your choice:</b> A track streams by default. Tap ⋯ → Download for offline to keep it on this device; Remove download takes it off again (it keeps streaming).</li>
            <li><b>The player picks the best source:</b> Paid services first, then free ones — no choosing, no prompts. If the best source fails, it falls back to the next one automatically. The small label on each track says where it plays from.</li>
          </ol>
          <div className="mu-field" style={{ marginTop: 12 }}>
            <input value="" placeholder="Import a previously exported list (.json)" readOnly aria-label="Import a previously exported list" />
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}>
            <button type="button" className="mu-orbAction" onClick={() => importInputRef.current?.click()}>
              <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Import a previously exported list"><span style={{ fontSize: 18 }}>⬆</span><OrbLabel>LOAD</OrbLabel></OrbButton>
              <span className="mu-orbCaption">Import</span>
            </button>
          </div>
        </div>

        </section>
        <div className="mu-footerSpacer" />
      </div>

      <div className={`mu-player${playerMinimized ? ' mu-minimized' : ''}`} ref={playerRef} aria-label="Music player">
        <div className="mu-playerMini">
          <OrbButton size={44} accent="#e94e1b" bg="transparent" ariaLabel={playing ? 'Pause' : 'Play'} onClick={togglePlay}><span style={{ fontSize: 16 }}>{playing ? '⏸' : '▶'}</span></OrbButton>
          <div className="mu-playerMiniInfo">
            <strong>{currentTrack ? currentTrack.title : 'Nothing playing'}</strong>
            <span>{currentTrack ? `${currentTrack.artist} • ${sourceName(currentTrack)}` : 'Pick a track to start'}</span>
          </div>
          <OrbButton size={44} accent="#e94e1b" bg="transparent" ariaLabel="Show full player" onClick={togglePlayerMinimized}><span style={{ fontSize: 16 }}>⤢</span></OrbButton>
        </div>
        <div className="mu-playerTop">
          <div className="mu-playerArt" style={{ background: currentTrack ? colorFor(`${currentTrack.title}${currentTrack.artist}`) : '#e94e1b' }}>♪</div>
          <div className="mu-playerMeta">
            <strong>{currentTrack ? currentTrack.title : 'Nothing playing'}</strong>
            <span>{currentTrack ? `${currentTrack.artist} • ${sourceName(currentTrack)}` : 'Pick a track to start'}</span>
            {isPreview && currentTrack && <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--accent)' }}>30-second preview — full track needs Premium or Apple Music</span>}
            <span className="mu-bgStatus">{bgNote}</span>
          </div>
          <OrbButton size={44} accent="#e94e1b" bg="transparent" ariaLabel="Stop" onClick={() => {
            const engine = engineRef.current;
            if (engine) engine.stop();
            engineStartedRef.current = false;
            setPlaying(false);
            toast('Stopped');
          }}><span style={{ fontSize: 16 }}>⏹</span></OrbButton>
          <OrbButton size={44} accent="#e94e1b" bg="transparent" ariaLabel="Minimize player" onClick={togglePlayerMinimized}><span style={{ fontSize: 16 }}>▾</span></OrbButton>
        </div>
        <div className={`mu-ytBox${ytOpen && ytEmbedId ? ' mu-open' : ''}`}>
          {ytEmbedId && <iframe src={`https://www.youtube.com/embed/${ytEmbedId}?autoplay=1`} allow="autoplay; encrypted-media" allowFullScreen title="YouTube player" />}
        </div>
        <div className={`mu-ytBox${scOpen && scEmbedUrl ? ' mu-open' : ''}`}>
          {scEmbedUrl && <iframe src={scEmbedUrl} allow="autoplay; encrypted-media" allowFullScreen title="SoundCloud player" />}
        </div>
        <div className={`mu-ytBox${engineEmbed && engineEmbed.kind === 'spotify-embed' ? ' mu-open' : ''}`}>
          <div ref={spotifyEmbedElRef} />
        </div>
        <div className="mu-progressWrap">
          <span>{fmt(curTime)}</span>
          <input type="range" min="0" max="1000" value={seekValue} aria-label="Seek" onChange={(e) => {
            const engine = engineRef.current;
            if (engine && duration) {
              engine.seekTo((duration * Number(e.target.value)) / 1000);
              setCurTime((duration * Number(e.target.value)) / 1000);
            }
          }} />
          <span>{fmt(duration)}</span>
        </div>
        <div className="mu-controls" role="group" aria-label="Playback controls">
          <OrbButton size={56} accent="#e94e1b" bg="transparent" active={shuffle} ariaLabel="Shuffle" onClick={() => { setShuffle((s) => !s); shuffleRef.current = !shuffleRef.current; toast(!shuffle ? 'Shuffle on' : 'Shuffle off'); }}><span style={{ fontSize: 17 }}>🔀</span></OrbButton>
          <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Previous track" onClick={stepBack}><span style={{ fontSize: 17 }}>⏮</span></OrbButton>
          <OrbButton size={48} accent="#e94e1b" bg="transparent" ariaLabel="Back 10 seconds" onClick={() => { const engine = engineRef.current; if (engine) { const s = engine.getState(); engine.seekTo(Math.max(0, (s.position || 0) - 10)); } }}><span style={{ fontSize: 12, fontWeight: 800 }}>−10</span></OrbButton>
          <OrbButton size={72} accent="#e94e1b" bg="transparent" ariaLabel="Play or pause" onClick={togglePlay}><span style={{ fontSize: 24 }}>{playing ? '⏸' : '▶'}</span></OrbButton>
          <OrbButton size={48} accent="#e94e1b" bg="transparent" ariaLabel="Forward 10 seconds" onClick={() => { const engine = engineRef.current; if (engine) { const s = engine.getState(); engine.seekTo(Math.min(s.duration || 0, (s.position || 0) + 10)); } }}><span style={{ fontSize: 12, fontWeight: 800 }}>+10</span></OrbButton>
          <OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Next track" onClick={() => stepForward(false)}><span style={{ fontSize: 17 }}>⏭</span></OrbButton>
          <OrbButton size={56} accent="#e94e1b" bg="transparent" active={repeatMode !== 'off'} ariaLabel="Repeat" onClick={() => {
            const nextMode = repeatMode === 'off' ? 'all' : repeatMode === 'all' ? 'one' : 'off';
            setRepeatMode(nextMode);
            repeatModeRef.current = nextMode;
            toast(nextMode === 'one' ? 'Repeat one' : nextMode === 'all' ? 'Repeat all' : 'Repeat off');
          }}><span style={{ fontSize: 17 }}>{repeatMode === 'one' ? '🔂' : '🔁'}</span></OrbButton>
        </div>
        <div className="mu-secondaryControls">
          <div className="mu-volumeWrap">
            <OrbButton size={38} accent="#e94e1b" bg="transparent" ariaLabel="Mute or unmute" onClick={() => {
              const engine = engineRef.current;
              if (muted || volume === 0) {
                const v = lastVolumeRef.current || 1;
                if (engine) engine.setVolume(v);
                setVolume(Math.round(v * 100));
                setMuted(false);
              } else {
                lastVolumeRef.current = volume / 100;
                if (engine) engine.setVolume(0);
                setVolume(0);
                setMuted(true);
              }
            }}><span style={{ fontSize: 15 }}>{muted || volume === 0 ? '🔇' : volume < 50 ? '🔉' : '🔊'}</span></OrbButton>
            <input type="range" min="0" max="100" value={volume} aria-label="Volume" onChange={(e) => {
              const v = Number(e.target.value) / 100;
              const engine = engineRef.current;
              if (engine) engine.setVolume(v);
              if (v > 0) lastVolumeRef.current = v;
              setMuted(v === 0);
              setVolume(Number(e.target.value));
            }} />
            <span style={{ fontSize: 11, minWidth: 30 }}>{volume}%</span>
          </div>
          <button type="button" className="mu-queueBtn" aria-label="View queue" onClick={() => queueSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>☰ Queue <span className="mu-queueCount">{upNext.length}</span></button>
        </div>
      </div>

      {menuTrack && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 60, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
          onClick={(e) => { if (e.target === e.currentTarget) setMenuTrack(null); }}
        >
          <div style={{ background: 'var(--surface)', color: 'var(--text)', width: '100%', maxWidth: 520, borderRadius: '20px 20px 0 0', padding: 16 }}>
            <strong style={{ display: 'block', marginBottom: 4 }}>{menuTrack.title}</strong>
            <span style={{ color: 'var(--muted)', fontSize: 13 }}>{menuTrack.artist}</span>
            <div style={{ display: 'grid', gap: 8, marginTop: 14 }}>
              <button type="button" className="mu-btn" style={{ minHeight: 48 }} onClick={() => { playTrackById(menuTrack.id); setMenuTrack(null); }}>▶ Play now</button>
              <button type="button" className="mu-btn mu-secondary" style={{ minHeight: 48 }} onClick={() => { addToQueue(menuTrack.id, true); setMenuTrack(null); }}>⏭ Play next</button>
              <button type="button" className="mu-btn mu-secondary" style={{ minHeight: 48 }} onClick={() => { addToQueue(menuTrack.id, false); setMenuTrack(null); }}>☰ Add to queue</button>
              <button type="button" className="mu-btn mu-ghost" style={{ minHeight: 48 }} onClick={() => { window.open(youTubeSearchUrl(`${menuTrack.artist} ${menuTrack.title}`), '_blank'); setMenuTrack(null); }}>🔎 Find on YouTube</button>
              <button type="button" className="mu-btn mu-ghost" style={{ minHeight: 48 }} onClick={() => { attachTargetIdRef.current = menuTrack.id; setMenuTrack(null); attachInputRef.current?.click(); }}>{isCloudTrack(menuTrack) ? '📎 Replace the audio file' : '📎 Attach audio file (make offline + background)'}</button>
              {isCloudTrack(menuTrack) && !menuTrack.localUrl && (
                <button type="button" className="mu-btn mu-ghost" style={{ minHeight: 48 }} onClick={() => { handleDownload(menuTrack); setMenuTrack(null); }}>⬇ Download for offline</button>
              )}
              {isCloudTrack(menuTrack) && menuTrack.localUrl && (
                <button type="button" className="mu-btn mu-ghost" style={{ minHeight: 48 }} onClick={() => { handleRemoveDownload(menuTrack); setMenuTrack(null); }}>✕ Remove download (keeps streaming)</button>
              )}
              {!resolveTrackSources(menuTrack).length && (
                <button type="button" className="mu-btn mu-ghost" style={{ minHeight: 48 }} onClick={() => { handlePreview(menuTrack); setMenuTrack(null); }}>▶ Preview (30 seconds)</button>
              )}
              <button type="button" className="mu-btn mu-ghost" style={{ minHeight: 48 }} onClick={() => { removeTrack(menuTrack.id); setMenuTrack(null); }}>Remove from library</button>
              <button type="button" className="mu-btn mu-ghost" style={{ minHeight: 48 }} onClick={() => setMenuTrack(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {showOnboarding && (
        <div className="mu-onboard" role="dialog" aria-label="Connect your music services">
          <div className="mu-onboardCard">
            <div className="mu-eyebrow">One place for all your music</div>
            <h2>Connect your services</h2>
            <p>Pick the music you use. Each one is your choice — skip the rest. You can change this any time from Connections.</p>
            <div className="mu-serviceList">
              {SERVICES.map((s) => {
                const status = serviceStatus(s.key);
                const connectable = ['spotify', 'apple', 'drive', 'onedrive', 'dropbox', 'ytmusic'].includes(s.key);
                return (
                  <div key={s.key} className="mu-serviceRow">
                    <div className="mu-serviceInfo">
                      <strong>{s.name} <span className="mu-serviceKind">{s.kind}</span></strong>
                      <span>{s.gives}</span>
                      {connectable && status !== 'connected' && <span className="mu-serviceNote">{s.note}</span>}
                      {!connectable && <span className="mu-serviceNote">{s.note}</span>}
                    </div>
                    {connectable ? (
                      status === 'connected' ? (
                        <span style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                          <span className="mu-badge" style={{ background: 'var(--accent)', color: '#fff', borderColor: 'var(--accent)', flexShrink: 0 }}>Connected ✓</span>
                          {s.key === 'ytmusic' && (
                            <button type="button" className="mu-btn mu-secondary" style={{ flexShrink: 0 }} disabled={ytMusicSyncing} onClick={() => runYouTubeMusicPull({ manual: true })}>
                              {ytMusicSyncing ? 'Syncing…' : 'Sync now'}
                            </button>
                          )}
                        </span>
                      ) : (
                        <button type="button" className="mu-orbAction" style={{ flexShrink: 0 }} onClick={() => connectService(s.key)}>
                          <OrbButton size={48} accent="#e94e1b" bg="transparent" ariaLabel={`Connect ${s.name}`}><span style={{ fontSize: 16 }}>🔗</span><OrbLabel>LINK</OrbLabel></OrbButton>
                        </button>
                      )
                    ) : (
                      <span className="mu-badge" style={{ flexShrink: 0 }}>Ready</span>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mu-onboardCta">
              <button type="button" className="mu-orbAction" onClick={finishOnboarding}>
                <OrbButton size={64} accent="#e94e1b" bg="transparent" ariaLabel="Continue to your library"><span style={{ fontSize: 20 }}>→</span><OrbLabel>GO</OrbLabel></OrbButton>
                <span className="mu-orbCaption">Continue</span>
              </button>
            </div>
            <p className="mu-smallNote">Your files stay in your own library and drives. Nothing is copied anywhere without you asking.</p>
          </div>
        </div>
      )}

      <input type="file" ref={fileInputRef} className="mu-hiddenFile" accept="audio/*" multiple onChange={(e) => { handleAddFiles(e.target.files); e.target.value = ''; }} />
      <input type="file" ref={attachInputRef} className="mu-hiddenFile" accept="audio/*" onChange={(e) => { handleAttachFile(e.target.files ? e.target.files[0] : null); e.target.value = ''; }} />
      <input type="file" ref={importInputRef} className="mu-hiddenFile" accept=".json,application/json" onChange={(e) => { handleImportFile(e.target.files ? e.target.files[0] : null); e.target.value = ''; }} />
    </div>
  );
}
