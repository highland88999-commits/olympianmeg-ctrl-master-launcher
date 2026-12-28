// components/GodTower.jsx
// One tower satellite per god-menu category — the Zeus.jsx pattern,
// parameterized the way Merlin described it: copy Zeus, change the name
// and the color, one for each of the categories in the menu (2026-09-30).
//
// Each tower carries ONE BIG SCREEN per side (Merlin, Dec 8, 2026 —
// the 3-1 per-face conversion, re-confirmed the same day): the three
// stacked screens per side (TOP / MIDDLE / BOTTOM, "It's levels",
// 2026-10-27) are gone, replaced by a single tall screen spanning
// the whole stack. There are 24 towers × 4 faces = 96 faces; boards
// run 1–96 (billboardNumberFor) for the manager and manifest, and
// the badge visitors see IS the board number — no level offsets,
// no collisions. Each side's single screen carries that side's
// middle-level panel (the real billboard inventory, lib/partners.js,
// assigned deterministically by lib/tower-panels.js). The ring discs
// and name levels that used to slice the stack are gone too — they
// would cut the single screen back into three visible segments —
// and the god's name lives only on the floating label above the
// tower. The screens render BLACK (Merlin, Dec 8, 2026 — all ads
// removed, screens black; lib/billboards-blank.js), exactly like
// the three screens did. Whether the single screen later carries
// one placement or rotates is MERLIN'S call (open question).
// Panel 0 is ALWAYS Merlin's native stake.com placement — his own
// inventory, never removed, never rotated out. Panels 1–3 rotate the
// affiliate partners, Betty, and YOUR AD HERE fillers so the forty panels
// are no longer forty identical stake placeholders. Towers are
// PASS-THROUGH (Merlin, 2026-11-24): users fly/walk straight through
// them and their billboards freely — no collider is registered for a
// tower at all. Visually they stay fully solid, exactly as before:
// no transparency, no fading, no ghost effect, nothing that looks
// passable. They bob gently, Zeus-style; the old in-place spin is gone.

'use client';
import { useState, useRef, useEffect, memo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import VanGoghText from './VanGoghText';
import * as THREE from 'three';
import {
  towerFixedYaw,
} from '@/lib/tower-collider';
import {
  createBillboardFaceCanvas,
  drawCoverFit,
} from '@/lib/billboard-face';
import {
  billboardFaceCacheKey,
  createFaceTextureCache,
} from '@/lib/billboard-face-cache';
import { STAKE_SLOT } from '@/lib/partners';
import { useScratchedMaterial } from '@/lib/portal/scratched-textures';
import { panelsForTower, billboardNumberFor, PANEL_SCALE } from '@/lib/tower-panels';
import {
  videoCoverFit,
  collectPanelVideoUrls,
  preloadInOrder,
  panelVideoBadgeOrder,
  pickNextPanelVideoLoad,
} from '@/lib/billboards/panel-video';
// Stopgap flag (Merlin, Nov 26, 2026): all billboard faces blank —
// see lib/billboards-blank.js. One edit there brings them back.
import { BILLBOARDS_BLANK } from '@/lib/billboards-blank';
// Billboard glow (Merlin, Dec 9, 2026 — "make the billboards glow like
// planets"): the face registers with the shared glow driver, same as
// the god-planet hulls, and its colour rides the unified ramp.
import { registerGlowMaterial } from '@/lib/glow-distance';
import { isOmegaHouseCreative, OMEGA_HOUSE_CREATIVE_URL } from '@/lib/billboards/omega-house';
import { omegaFlagCoverCrop } from '@/lib/skyscraper/omega-flag';

// Tower panel faces: a slot's real image creative paints cover-fit on
// a 1264×2733 canvas — the same 12.64:27.33 aspect as the single tall
// face, at the same ≈100px per local unit the face had before. The
// face fills the WHOLE panel frame edge to edge inside the border rim
// (Merlin, 2026-10-27: widen it, full length, video edge to the
// border's inner edge). Video slots play the real video instead
// (shared records below, one decode per unique URL, in-view panels
// only) — the canvas face is only the pre-load and failure fallback,
// never the video itself.
const FACE_PX_W = 1264;
const FACE_PX_H = 2733;

// The face plane itself, in panel-local units — the aspect the video
// cover-fit targets, and the geometry the video fills edge to edge.
// ONE BIG SCREEN per side (3-1 conversion, Dec 8, 2026): the face
// spans the whole three-level stack — inner [-21.6, 19.6], 41.0 tall
// — so in panel-local units (PANEL_SCALE 1.5) it is 41.0 / 1.5 =
// 27.33 tall, 0.1 inside the 41.2-tall backing/border on top and
// bottom, exactly as the old 7.0 face sat 0.1 inside the 7.2 border.
// The face is tall/portrait now (12.64 × 41.0 inner, ~1:3.24): a
// landscape 16:9 video creative cover-crops heavily on it when ads
// return — Merlin's call how it is filled. (History: the old face
// was 12.64×7.0, 16:9, measured 2026-10-27 off the house video
// 1280×720 — widened from 4.0×7.0 so the creative kept 100% of its
// width. That aspect is gone with the three levels.)
const FACE_PLANE_W = 12.64;
const FACE_PLANE_H = 41.0 / PANEL_SCALE; // 27.333…
// Backing box / border height, panel-local units: the full stack
// 41.2 inner / PANEL_SCALE.
const PANEL_BACKING_H = 41.2 / PANEL_SCALE; // 27.466…

// Same advertise-inquiry address as the street monuments.
const INQUIRIES_EMAIL = 'olympiannexus@gmail.com';

// Glitch-stabilized ad border (Merlin, 2026-09-30): the old flat
// meshBasicMaterial border plane sat coplanar with the backing box face
// (z=0.1) and only 0.01 under the ad face — on phone GPUs that strobes.
// Fix: a real canvas-generated brushed texture in the god color (Merlin's
// call: "add a texture to the border"), plus honest depth separation and
// polygonOffset so the stacked faces can never z-fight again.
//
// iPhone hardening (2026-10-01): one shared texture per god color, cached
// at module level — 10 canvases for the whole ring instead of 40 (one per
// panel). iOS aggressively reclaims 2D canvas contexts under memory
// pressure; getContext('2d') can return null, so every canvas here has an
// honest no-texture fallback instead of throwing.
const borderTextureCache = new Map();
function getBorderTexture(color) {
  if (!borderTextureCache.has(color)) {
    borderTextureCache.set(color, makeBorderTexture(color));
  }
  return borderTextureCache.get(color);
}

function makeBorderTexture(color) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 160;
  const g = c.getContext('2d');
  if (!g) return null; // iOS canvas exhaustion: caller falls back to flat color
  const base = new THREE.Color(color);
  const dark = base.clone().multiplyScalar(0.35);
  const mid = base.clone().multiplyScalar(0.6);
  const grad = g.createLinearGradient(0, 0, 128, 160);
  grad.addColorStop(0, `#${dark.getHexString()}`);
  grad.addColorStop(0.5, `#${mid.getHexString()}`);
  grad.addColorStop(1, `#${dark.getHexString()}`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 160);
  // Brushed streaks — break up flat-color banding/shimmer on mobile GPUs.
  for (let i = 0; i < 220; i++) {
    const x = Math.random() * 128;
    g.strokeStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + (Math.random() * 8 - 4), 160);
    g.stroke();
  }
  // Inner edge highlight so the rim reads as a frame around the creative.
  g.strokeStyle = 'rgba(255,255,255,0.28)';
  g.lineWidth = 3;
  g.strokeRect(2, 2, 124, 156);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Shared canvas-face textures (Merlin, 2026-11-26 — hub crash return
// path): one texture per distinct painted face, cached at module
// level like the border textures above — 6 textures for the whole
// ring instead of 249 per-panel canvases (881 MB CPU + ~1,175 MB
// GPU). Refcounted (lib/billboard-face-cache.js): a texture is
// disposed only when its last panel releases it, never while
// another panel still shows it.
const faceTextureCache = createFaceTextureCache();

// Static face texture for one panel's slot: the shared honest branded face,
// or the slot's real image creative cover-fit when one has shipped. The
// stake slot reuses the shared gold stake creative (never removed).
// Video slots ALSO get this honest face — as the pre-load and failure
// fallback only. The video itself plays through the shared records
// below (usePanelVideoState), never through this canvas path.
//
// CACHE: faces with the same paint share ONE canvas and ONE texture
// (billboardFaceCacheKey — kind, name, tagline, accent, tracking-URL
// presence, key length, or the image URL). A panel acquires its
// paint's texture in this effect and releases it on cleanup / slot
// change; the cache disposes it only at refcount zero. An image
// creative loads async as before, but its canvas is wrapped through
// the same cache — a second panel with the same image reuses the
// first panel's texture and its own canvas is dropped.
function usePanelFaceTexture(slot, stakeTex, skip = false) {
  const [tex, setTex] = useState(null);
  // The paint key is a render-time dep: any paint change (rotation
  // to a new entry, new manifest) re-runs the effect and re-acquires.
  const cacheKey = billboardFaceCacheKey(slot);
  useEffect(() => {
    // Stopgap (Nov 26, 2026 — BILLBOARDS_BLANK): no canvas faces at
    // all; the face renders the plain blank fallback below.
    if (BILLBOARDS_BLANK) return;
    // Omega house faces wear the ONE shared video texture below —
    // no per-panel 1264x2733 canvas paint (96 of those at hub mount
    // was a memory spike on the crash path).
    if (skip) return;
    if (slot.key === STAKE_SLOT.key) {
      setTex(stakeTex || null);
      return;
    }
    let cancelled = false;
    // The key this effect actually holds a ref on (null until a
    // non-null texture is acquired — a null acquire holds nothing
    // and needs no release).
    let heldKey = null;
    const wrapCanvas = (canvas) => {
      if (!canvas) return null;
      const t = new THREE.CanvasTexture(canvas);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };
    const acquireWith = (makeTexture) => {
      if (cancelled || !cacheKey) return null;
      const t = faceTextureCache.acquire(cacheKey, makeTexture);
      if (!t) {
        // iOS canvas exhaustion (or a failed paint): honest fallback,
        // flat face color, never a crash — and nothing cached, so the
        // next panel retries a fresh canvas.
        setTex(null);
        return null;
      }
      heldKey = cacheKey;
      if (!cancelled) setTex(t);
      return t;
    };
    const paintPlaceholder = () =>
      acquireWith(() => wrapCanvas(createBillboardFaceCanvas(slot, FACE_PX_W, FACE_PX_H)));
    const creative = slot.creatives && slot.creatives[0];
    if (creative && creative.imageUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        const canvas = document.createElement('canvas');
        canvas.width = FACE_PX_W;
        canvas.height = FACE_PX_H;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          // iOS canvas exhaustion on the cover-fit canvas: fall back
          // to the painted face (which itself may fall back to flat).
          paintPlaceholder();
          return;
        }
        drawCoverFit(ctx, img, FACE_PX_W, FACE_PX_H);
        acquireWith(() => wrapCanvas(canvas));
      };
      img.onerror = paintPlaceholder;
      img.src = creative.imageUrl;
    } else {
      paintPlaceholder();
    }
    return () => {
      cancelled = true;
      if (heldKey) faceTextureCache.release(heldKey);
      setTex(null);
    };
  }, [slot.key, cacheKey, stakeTex, skip]);
  return tex;
}

// ---- Omega house video: ONE load, every board a copy ----
// Merlin, Dec 28 2026: ALL ad billboards wear the Omega flag
// video (the Skyscraper lobby screens' creative), one load
// instance total — copies share. This module singleton is the
// only <video> + VideoTexture the house creative ever creates;
// all 96 faces sample the same texture (same tall face aspect,
// so one cover-crop serves every copy). It must NEVER go
// through the per-panel records below: 96 elements decoding
// the same file is exactly the hub-crash shape. A placed/paid
// ad on its designated board still uses its own per-panel
// record (independent play/pause), untouched.
let omegaHouseRecord = null;
function getOmegaHouseRecord() {
  if (omegaHouseRecord) return omegaHouseRecord;
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.loop = true;
  video.preload = 'auto';
  video.crossOrigin = 'anonymous';
  const texture = new THREE.VideoTexture(video);
  texture.colorSpace = THREE.SRGBColorSpace;
  const crop = omegaFlagCoverCrop(FACE_PLANE_W / FACE_PLANE_H);
  texture.repeat.set(crop.repeatX, crop.repeatY);
  texture.offset.set(crop.offsetX, crop.offsetY);
  const rec = { video, texture, ready: false, failed: false, listeners: new Set() };
  const notify = () => { for (const cb of [...rec.listeners]) { try { cb(); } catch {} } };
  rec.notify = notify;
  const markReady = () => { if (!rec.ready) { rec.ready = true; notify(); } };
  video.addEventListener('canplay', markReady);
  video.addEventListener('loadeddata', markReady);
  video.addEventListener('playing', markReady);
  video.addEventListener('error', () => { if (!rec.failed) { rec.failed = true; notify(); } });
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) video.pause();
      else { const pr = video.play(); if (pr && pr.catch) pr.catch(() => {}); }
    });
  }
  video.src = OMEGA_HOUSE_CREATIVE_URL;
  const pr = video.play();
  if (pr && pr.catch) pr.catch(() => {});
  omegaHouseRecord = rec;
  return rec;
}

// Subscribe a face to the shared Omega record. Disabled faces
// (placed ads) create nothing.
function useOmegaHouseVideoState(enabled) {
  const [state, setState] = useState({ texture: null, ready: false, failed: false });
  useEffect(() => {
    if (BILLBOARDS_BLANK || !enabled) return undefined;
    const rec = getOmegaHouseRecord();
    const sync = () => setState({ texture: rec.texture, ready: rec.ready, failed: rec.failed });
    sync();
    rec.listeners.add(sync);
    return () => { rec.listeners.delete(sync); };
  }, [enabled]);
  return state;
}

// ---- Per-panel hub video playback (browser-only) ----
// One video element + one VideoTexture PER PANEL (keyed by panel +
// URL), NOT one shared element per URL. Merlin, 2026-11-24: a
// billboard's video must play only while THAT billboard is in view,
// pause when it leaves the screen, and resume from where it paused
// when it comes back. The old shared record could not do that: the
// house video plays on all 192 level-1+3 faces, so the shared
// element played whenever ANY of its faces was in view —
// effectively always in the hub — and a
// face that left the screen kept playing (driven by another face),
// so coming back never resumed from where it paused. A shared
// element has one play state and one currentTime; only per-panel
// elements give per-panel play/pause/resume. The facing+frustum
// guard below is unchanged — only the record it notifies changed.
// Decode cost stays bounded: only front-facing in-frustum faces
// play (a handful at once from any camera), the rest sit paused.
// A failed video never takes a panel down: the panel keeps its
// honest branded canvas face. Rotation to a new entry creates
// that (panel, url) record; the old record stays paused with its
// position, so rotating back resumes it.
const panelVideoRecords = new Map();
const PANEL_VIDEO_LOAD_TIMEOUT_MS = 20000;
// Per-step timeout of the sequential load queue (Merlin, 2026-11-24):
// a slow panel never blocks the queue past this; its element keeps
// loading in the background and flips ready through its permanent
// listeners when its data arrives.
const PANEL_VIDEO_QUEUE_STEP_TIMEOUT_MS = 5000;
let panelVideoVisibilityWired = false;

// Record key: panel id + URL. Two faces showing the same file are
// two records — that is the whole point (independent play state).
function panelVideoRecordKey(viewerId, url) {
  return `${viewerId}::${url}`;
}

// Mark one panel's video ready and wake its subscribers. Shared by
// the canplay / loadeddata / playing listeners and by the readyState
// poll in awaitPanelVideoReady below.
function setPanelVideoReady(rec) {
  if (!rec || rec.ready) return;
  rec.ready = true;
  if (typeof rec.notify === 'function') rec.notify();
}

function refreshPanelVideoPlayback() {
  const hidden = typeof document !== 'undefined' && document.hidden;
  for (const rec of panelVideoRecords.values()) {
    if (rec.inView && !hidden) {
      if (rec.video.paused) {
        const p = rec.video.play();
        if (p && p.catch) p.catch(() => {});
      }
    } else if (!rec.video.paused) {
      rec.video.pause();
    }
  }
}

function getPanelVideoRecord(recordKey, url) {
  let rec = panelVideoRecords.get(recordKey);
  if (rec) return rec;
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.loop = true;
  // metadata, not auto: 288 faces each hold an element, and 'auto'
  // would buffer media on all of them at mount. Metadata is enough
  // for canplay; the media itself streams on first play, and the
  // honest canvas face covers the gap until the first frame arrives.
  // NO src here (Merlin, 2026-11-24 — sequential loading): the
  // record is created unfetched and joins the load queue below, which
  // assigns src one panel at a time in badge order. Setting src at
  // creation used to fetch ~192 videos in parallel at hub mount.
  video.preload = 'metadata';
  video.crossOrigin = 'anonymous';
  const texture = new THREE.VideoTexture(video);
  texture.colorSpace = THREE.SRGBColorSpace;
  rec = {
    url,
    video,
    texture,
    ready: false,
    failed: false,
    inView: false,
    srcAssigned: false,
    listeners: new Set(),
  };
  const notify = () => {
    for (const cb of [...rec.listeners]) {
      try { cb(); } catch { /* a listener failure never breaks playback */ }
    }
  };
  rec.notify = notify;
  video.addEventListener('loadedmetadata', () => {
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (vw > 0 && vh > 0) {
      const fit = videoCoverFit(FACE_PLANE_W, FACE_PLANE_H, vw, vh);
      if (fit) {
        texture.repeat.set(fit.repeat[0], fit.repeat[1]);
        texture.offset.set(fit.offset[0], fit.offset[1]);
      }
    }
  });
  // Ready on the first of canplay / loadeddata / playing: a detached
  // element on iOS may never fire canplay even once its data is there
  // (HomeScene's Oct 27 note), so one signal alone can leave a face
  // grey forever. 'playing' matters most: the in-view gate calls
  // play(), so a face that comes into view and starts playing lights
  // up even if canplay never fires. The readyState poll in
  // awaitPanelVideoReady below is the event-independent backstop.
  video.addEventListener('canplay', () => setPanelVideoReady(rec));
  video.addEventListener('loadeddata', () => setPanelVideoReady(rec));
  video.addEventListener('playing', () => setPanelVideoReady(rec));
  video.addEventListener('error', () => {
    if (!rec.failed) { rec.failed = true; notify(); }
  });
  panelVideoRecords.set(recordKey, rec);
  // Sequential loading (Merlin, 2026-11-24): this record's src is
  // assigned by the queue below, in badge order — never here.
  enqueuePanelVideoLoad(recordKey, url);
  if (!panelVideoVisibilityWired && typeof document !== 'undefined' && document.addEventListener) {
    panelVideoVisibilityWired = true;
    document.addEventListener('visibilitychange', refreshPanelVideoPlayback);
  }
  return rec;
}

// Per-panel in-view seat: this panel's video plays only while THIS
// panel is in view. Pause keeps currentTime, so coming back resumes
// from where it paused — never a restart.
function setPanelVideoViewer(viewerId, url, inView) {
  const rec = panelVideoRecords.get(panelVideoRecordKey(viewerId, url));
  if (!rec) return;
  rec.inView = inView;
  refreshPanelVideoPlayback();
}

// ---- Sequential panel-video loading (Merlin, 2026-11-24) ----
// Load the billboard videos ONE AT A TIME in badge order (1, 2, 3,
// ...), never in parallel. Before this, every panel set src the
// moment its record was created — ~192 elements fetching at hub
// mount — which stalled the hub on his phone (grey faces, reload
// loop). Now a record is created unfetched (no src) and joins this
// queue; the runner below assigns src strictly in badge order, one
// panel at a time. A shared URL is fetched once over the network:
// the first panel with that URL does the real download, later panels
// with the same URL are served from the browser cache — one download
// serves the ring, and every face sharing it still plays it through
// its own per-panel element (per-panel play/pause/resume from
// 4ca42887 is untouched — only WHEN an element starts loading
// changes). A slow panel never blocks the queue past
// PANEL_VIDEO_QUEUE_STEP_TIMEOUT_MS: its element keeps loading in
// the background and flips ready through its permanent listeners
// when its data arrives.

// Billboard video load hold (Merlin, 2026-11-25 — hub crash round):
// billboard video CONTENT must not load until everything else has
// loaded AND the hub intro rotation has ended. The queue below is
// the single choke point: it waits on this release before its FIRST
// loadPanelVideoEntry, so no video element gets a src while held.
// Records are still created unfetched on mount (as before — the
// <video> element + VideoTexture with no src), the badge order, the
// 5 s step timeout, the multi-signal ready and the in-view
// play/pause/resume are all untouched; only WHEN the first src is
// assigned moves. One-way latch: once released it never re-holds —
// a user already in freeroam (rotation ended early on input, or
// ended behind the tutorial) releases immediately. The in-view
// play() path while held is harmless: play on a src-less element
// no-ops, caught.
let panelVideoLoadHeld = true;
let panelVideoLoadWaiters = [];

export function releasePanelVideoLoad() {
  if (!panelVideoLoadHeld) return;
  panelVideoLoadHeld = false;
  const waiters = panelVideoLoadWaiters;
  panelVideoLoadWaiters = [];
  for (const resolve of waiters) {
    try { resolve(); } catch { /* a waiter never blocks the release */ }
  }
}

function awaitPanelVideoLoadRelease() {
  if (!panelVideoLoadHeld) return Promise.resolve();
  return new Promise((resolve) => { panelVideoLoadWaiters.push(resolve); });
}

const panelVideoLoadQueue = [];
let panelVideoLoadSeq = 0;
let panelVideoLoadRunning = false;

function enqueuePanelVideoLoad(recordKey, url) {
  if (panelVideoLoadQueue.some((e) => e.recordKey === recordKey)) return;
  const viewerId = recordKey.slice(0, recordKey.lastIndexOf('::'));
  panelVideoLoadQueue.push({
    recordKey,
    url,
    order: panelVideoBadgeOrder(viewerId),
    seq: panelVideoLoadSeq++,
  });
  ensurePanelVideoLoadRunner();
}

function ensurePanelVideoLoadRunner() {
  if (panelVideoLoadRunning) return;
  panelVideoLoadRunning = true;
  runPanelVideoLoadQueue()
    .catch(() => {})
    .finally(() => { panelVideoLoadRunning = false; });
}

async function runPanelVideoLoadQueue() {
  // Held until the hub has loaded and the intro rotation has ended
  // (releasePanelVideoLoad, called from TextureProvider) — the
  // first src assignment waits here, so no billboard video fetches
  // or decodes during the landing flow.
  await awaitPanelVideoLoadRelease();
  while (panelVideoLoadQueue.length > 0) {
    const idx = pickNextPanelVideoLoad(panelVideoLoadQueue);
    if (idx < 0) return;
    const [entry] = panelVideoLoadQueue.splice(idx, 1);
    try {
      await loadPanelVideoEntry(entry);
    } catch {
      // One panel's load never breaks the queue — the next panel
      // still loads in its turn.
    }
  }
}

// Load one queued panel: assign its src (the ONLY src assignment in
// this file) and await its readiness, or the step timeout —
// whichever comes first. A timeout leaves the element loading in
// the background; the queue moves on.
async function loadPanelVideoEntry(entry) {
  const rec = panelVideoRecords.get(entry.recordKey);
  if (!rec || rec.failed) return false;
  if (rec.ready) return true;
  if (!rec.srcAssigned) {
    rec.video.src = entry.url;
    rec.srcAssigned = true;
  }
  return awaitPanelVideoReady(rec, PANEL_VIDEO_QUEUE_STEP_TIMEOUT_MS);
}

// Await one record's readiness: resolves true once its video can
// play, false on error or timeout. Readiness is event-independent:
// besides the canplay / loadeddata / playing listeners, a readyState
// poll catches a record whose data arrived without any event firing
// (HAVE_CURRENT_DATA = a frame is available). A timeout never marks
// the record failed and never throws: a slow video may still arrive
// later, and the subscribed panel upgrades to it when it does.
function awaitPanelVideoReady(rec, timeoutMs) {
  if (rec.ready) return Promise.resolve(true);
  if (rec.failed) return Promise.resolve(false);
  return new Promise((resolve) => {
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearInterval(poll);
      rec.listeners.delete(onChange);
      resolve(value);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    const poll = setInterval(() => {
      if (rec.ready) finish(true);
      else if (rec.failed) finish(false);
      else if (rec.video && rec.video.readyState >= 2) {
        setPanelVideoReady(rec);
        finish(true);
      }
    }, 250);
    const onChange = () => finish(rec.ready);
    rec.listeners.add(onChange);
  });
}

// Resolve true once this panel's video can play, false on error or
// timeout. A timeout never marks the record failed: a slow video may
// still arrive later, and the subscribed panel upgrades to it when
// it does.
function ensurePanelVideo(url, panelKey) {
  const rec = getPanelVideoRecord(panelVideoRecordKey(panelKey, url), url);
  return awaitPanelVideoReady(rec, PANEL_VIDEO_LOAD_TIMEOUT_MS);
}

// Preload the ring's panel videos in strict board-number order
// (the whole board run — see lib/billboards/panel-video.js). Used
// by the hub load sequence before the towers present. Never
// rejects: failures resolve false and those panels keep their
// honest face. Warming creates the panel's own record
// (viewerId = panel-<board>) and awaits it through the sequential
// queue below, so its element is ready to play the moment its face
// comes into view; the same URL on other faces warms through the
// shared browser cache when the queue reaches their records.
export function preloadHubPanelVideos(towersPanels) {
  // Stopgap (Nov 26, 2026 — BILLBOARDS_BLANK): nothing to preload;
  // the queue never gets a record.
  if (BILLBOARDS_BLANK) return Promise.resolve([]);
  const items = collectPanelVideoUrls(towersPanels, billboardNumberFor)
    .filter((it) => it.url !== OMEGA_HOUSE_CREATIVE_URL); // Omega = one shared load, never per-panel
  const numberByUrl = new Map(items.map((it) => [it.url, it.number]));
  return preloadInOrder(items, (url) => {
    const number = numberByUrl.get(url);
    if (!Number.isInteger(number)) return Promise.resolve(false);
    return ensurePanelVideo(url, `panel-${number}`);
  });
}

// Subscribe a panel to its own video URL's ready/failed state.
// Returns { texture, ready, failed }; texture is null until the
// URL is known (no URL, no video). The honest canvas face covers
// the gap.
function usePanelVideoState(viewerId, creativeUrl) {
  const [state, setState] = useState({ texture: null, ready: false, failed: false });
  useEffect(() => {
    // Stopgap (Nov 26, 2026 — BILLBOARDS_BLANK): no video records
    // at all; the state stays { texture: null, ready: false } and
    // the face renders the plain blank fallback below.
    if (BILLBOARDS_BLANK) return undefined;
    if (!creativeUrl) {
      setState({ texture: null, ready: false, failed: false });
      return undefined;
    }
    const rec = getPanelVideoRecord(panelVideoRecordKey(viewerId, creativeUrl), creativeUrl);
    const sync = () => setState({ texture: rec.texture, ready: rec.ready, failed: rec.failed });
    sync();
    rec.listeners.add(sync);
    return () => { rec.listeners.delete(sync); };
  }, [viewerId, creativeUrl]);
  return state;
}

// Module temps for the per-frame in-view check (single-threaded
// render loop, reused synchronously — never stored across frames).
const _panelPos = new THREE.Vector3();
const _panelNormal = new THREE.Vector3();
const _panelToCam = new THREE.Vector3();
const _panelQuat = new THREE.Quaternion();
const _panelFrustum = new THREE.Frustum();
const _panelProj = new THREE.Matrix4();

// Manager-wired rotation (Merlin, 2026-10-27): a billboard holding
// more than one ad cycles its faces on its own timer, one panel at a
// time — each panel instance runs its own interval, so rotation
// state is per billboard and independent across billboards. A single
// entry stays static (no timer). Removing an entry just shortens
// the cycle: the index clamps back into range via the modulo.
function useRotatingEntry(slot) {
  const entries = slot.entries;
  const count = Array.isArray(entries) ? entries.length : 0;
  const [index, setIndex] = useState(0);
  const intervalMs = (slot.intervalSeconds || 15) * 1000;
  useEffect(() => {
    if (count <= 1) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), intervalMs);
    return () => clearInterval(id);
  }, [count, intervalMs, slot.key]);
  if (count === 0) return null;
  return entries[Math.min(index, count - 1)];
}

// Per-billboard number badge: each panel face carries its OWN badge —
// the BOARD number (1–96, lib/tower-panels.js billboardNumberFor),
// no level offset (the 3-1 conversion, Dec 8, 2026, ended the
// top/middle/bottom badge ranges). White digits on a small black
// plate that only borders the number — the plate width follows the
// digit count, so it hugs one-digit and two-digit numbers alike.
// It sits proud of the panel's top area (no z-fighting) and rotates
// WITH the face — deliberately NOT a camera-facing billboard, so
// each of the four sides shows only its own number.
function BillboardNumberBadge({ number }) {
  const label = String(number);
  const plateW = label.length * 0.36 + 0.3;
  return (
    // Above the tall face, never on it (Merlin, Dec 28 2026 hub
    // footage: overlaps): the plate used to sit over the top of
    // the Omega video. Face top is FACE_PLANE_H / 2 (13.67 local),
    // backing top 13.73; badge centre 14.25 puts its bottom edge
    // (14.25 - 0.37) clear above the backing, z proud of the face
    // and clear of the propeller blade tip (see tower geometry).
    <group position={[0, 14.25, 0.3]}>
      <mesh>
        <planeGeometry args={[plateW, 0.74]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      <VanGoghText
        position={[0, 0, 0.01]}
        fontSize={0.52}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
        fontWeight="bold"
      >
        {label}
      </VanGoghText>
    </group>
  );
}

function TowerAdPanel({ slot, stakeTex, color, onLaunchExternal, badgeNumber, backingTex }) {
  const [hovered, setHovered] = useState(false);
  const faceRef = useRef(null);

  // One shared border texture per god color (module cache) — 10 canvases
  // for the whole ring, not 40. Null when iOS reclaims the 2D context;
  // the material below falls back to the flat god color.
  const borderTex = getBorderTexture(color);
  // Rotation: the face and the tap all follow the CURRENT
  // entry — tapping a rotating billboard always opens the face you
  // are looking at, never a stale one.
  const rotatingEntry = useRotatingEntry(slot);
  const effectiveSlot = rotatingEntry
    ? {
        ...slot,
        name: rotatingEntry.company,
        trackingUrl: rotatingEntry.link,
        creativeType: rotatingEntry.creativeType,
        creativeUrl: rotatingEntry.creativeUrl,
        house: rotatingEntry.house === true,
        creatives: rotatingEntry.creativeType === 'image' ? [{ imageUrl: rotatingEntry.creativeUrl }] : [],
      }
    : slot;
  const isOmegaHouse = isOmegaHouseCreative(effectiveSlot);
  const faceTex = usePanelFaceTexture(effectiveSlot, stakeTex, isOmegaHouse);
  const omegaState = useOmegaHouseVideoState(isOmegaHouse);

  // Real video playback for video slots: the shared record's texture
  // when loaded, the honest canvas face until then (and forever if
  // the video fails). Tapping the face still opens the entry's link;
  // panels without a link keep the inquiry fallback.
  const videoUrl = !isOmegaHouse && effectiveSlot.creativeType === 'video' ? effectiveSlot.creativeUrl : null;
  const viewerId = `panel-${badgeNumber ?? slot.key}`;
  const videoState = usePanelVideoState(viewerId, videoUrl);

  // BILLBOARD GLOW (Merlin, Dec 9, 2026 — "make the billboards glow
  // like planets and are light sources that make the graphic seen
  // from a distance"): the image face is a basic material wearing
  // the banner's exact pixels, and its COLOUR rides the unified
  // 0.6 -> 1.0 distance ramp via the shared glow driver
  // (colorScale), anchored to this face — so it matches the planets
  // at every distance, like the glow round's emissive did. A basic
  // material is view-independent (no lighting, no specular), so the
  // same banner reads on every face from every angle instead of
  // flipping white on the backs/sides (Dec 9 sun/ads round). The
  // hub fog (density 0.0016) swallows 91.6% of a face at ring-2
  // distance (~983 units), so the face ignores fog exactly like
  // the god-planet hulls do. The driver only scales the colour once
  // the texture has landed (the colour is dark navy until then), so
  // a face that has not loaded never glows early. A plain effect,
  // not useDistanceGlowMaterial: that hook registers once, but
  // this face's material remounts when the video branch flips and
  // when the face texture lands (the key-remount below) —
  // re-running on the face texture, the video-ready flag and the
  // hover state re-registers the fresh instance (and the cleanup
  // unregisters the old one when the video takes over). Hover is a
  // dep so the driver's stored base colour re-captures the hover
  // shade instead of scaling a stale white.
  const faceMatRef = useRef(null);
  useEffect(() => {
    const m = faceMatRef.current;
    if (!m) return undefined;
    return registerGlowMaterial(m, faceRef.current, { colorScale: true });
  }, [faceTex, videoState.ready, omegaState.ready, hovered]);
  const inViewRef = useRef(false);

  // GPU guard: a panel's video plays only while THAT panel is in
  // view (front-facing AND inside the camera frustum); off-screen
  // panels pause, and coming back resumes from where it paused.
  // Each panel owns its video element (per-panel record above), so
  // one face leaving the screen never pauses — or resumes — another.
  useFrame(({ camera }) => {
    if (!videoUrl || !faceRef.current) return;
    const mesh = faceRef.current;
    mesh.getWorldPosition(_panelPos);
    mesh.getWorldQuaternion(_panelQuat);
    _panelNormal.set(0, 0, 1).applyQuaternion(_panelQuat);
    _panelToCam.copy(camera.position).sub(_panelPos).normalize();
    const facing = _panelNormal.dot(_panelToCam) > 0;
    _panelProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _panelFrustum.setFromProjectionMatrix(_panelProj);
    const inView = facing && _panelFrustum.intersectsObject(mesh);
    if (inView !== inViewRef.current) {
      inViewRef.current = inView;
      setPanelVideoViewer(viewerId, videoUrl, inView);
    }
  });

  // Leaving the view or unmounting releases this panel's viewer seat
  // (and a rotation to a new entry moves it to the new video).
  useEffect(() => {
    const id = viewerId;
    const url = videoUrl;
    return () => {
      inViewRef.current = false;
      if (url) setPanelVideoViewer(id, url, false);
    };
  }, [videoUrl, viewerId]);

  const handleFaceClick = (e) => {
    e.stopPropagation();
    if (e.nativeEvent) e.nativeEvent.stopPropagation();
    if (effectiveSlot.trackingUrl) {
      onLaunchExternal(effectiveSlot.trackingUrl);
    } else {
      window.location.href = `mailto:${INQUIRIES_EMAIL}`;
    }
  };

  return (
    // Merlin, 2026-10-20: the ad-space screens grow 1.5× (PANEL_SCALE,
    // lib/tower-panels.js). The whole panel scales about its own
    // centre — mount point and facing on the tower are untouched, the
    // face keeps its aspect (no stretched creative), and the number
    // badge rides along as a child in the same relative spot.
    <group scale={[PANEL_SCALE, PANEL_SCALE, PANEL_SCALE]}>
      <mesh position={[0, 0, 0]} receiveShadow>
        <boxGeometry args={[12.84, PANEL_BACKING_H, 0.2]} />
        {/* Hub graphics (Dec 8, 2026): the tower backing wrap. The
            backing never glows (package glow rule) — with the wrap the
            dark emissive is removed and the graphic reads true; without
            it the plain dark backing stands. */}
        <meshStandardMaterial map={backingTex || undefined} color={backingTex ? '#ffffff' : '#222222'} metalness={0.8} roughness={0.4} emissive={backingTex ? '#000000' : '#121214'} emissiveIntensity={backingTex ? 0 : 0.5} />
      </mesh>

      {/* This panel's own billboard number, on the face's top area.
          Blank stopgap (Nov 26, 2026): no badges while the faces are
          blank — the accepted cost of the stopgap. */}
      {typeof badgeNumber === 'number' && !BILLBOARDS_BLANK && (
        <BillboardNumberBadge number={badgeNumber} />
      )}

      <mesh
        ref={faceRef}
        position={[0, 0, 0.24]}
        onClick={handleFaceClick}
        onPointerOver={() => { setHovered(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHovered(false); document.body.style.cursor = 'default'; }}
      >
        <planeGeometry args={[FACE_PLANE_W, FACE_PLANE_H]} />
        {BILLBOARDS_BLANK ? (
          // All ads removed (Merlin, Dec 8, 2026): the screens render
          // pure black — no canvas art, no video. meshBasicMaterial
          // is unlit, so the face is #000000 under any lighting.
          <meshBasicMaterial color="#000000" />
        ) : (omegaState.ready || videoState.ready) ? (
          // True color: unlit, untinted, exactly the video's pixels —
          // no hover shade, no scrim, nothing on top of the video.
          // The video fills the full face, cover-cropped inside the
          // frame (see the record's repeat/offset). fog: false —
          // the face is already full-bright, but the hub fog would
          // still swallow it at ring-2 distance, like the image
          // face below.
          <meshBasicMaterial map={omegaState.ready ? omegaState.texture : videoState.texture} color="#ffffff" toneMapped={false} fog={false} />
        ) : (
          // Planet pattern (Merlin, Dec 9, 2026) + stabilised faces
          // (sun/ads round, Dec 9, 2026): the face is a basic
          // material wearing the banner's exact pixels — unlit, so
          // the same graphic reads on every face from every angle
          // with no lighting or specular to wash it out. The shared
          // glow driver scales its colour 0.6 close to 1.0 far (see
          // the registration effect above), so it still matches the
          // planets at every distance. fog: false — the hub fog
          // would swallow 91.6% of the face at ring-2 distance
          // (~983 units). Colour is dark navy until the texture
          // lands, so an unloaded face never glows early and never
          // reads white. Key-remount on texture presence (house
          // pattern, EarthKart orb / MoonScene flag): the banner
          // loads async, and a material that first compiled
          // without a map keeps ignoring a map assigned later
          // (no needsUpdate), so the colour flipping white left a
          // white rectangle on every face first rendered before
          // the load — only a face first rendered after it showed
          // the banner ("Coca-Cola on only one face", Dec 15).
          // The key flips plain -> textured when the texture
          // lands, so the fresh material is created WITH the map
          // and compiles with it. Hover is deliberately not in
          // the key: hovering only re-colours, never remounts.
          // The glow effect above re-runs on faceTex, so the
          // remounted material re-registers (cleanup unregisters
          // the old one); R3F disposes the unmounted material,
          // and the texture itself is cache-owned, untouched.
          <meshBasicMaterial
            key={faceTex ? 'face-textured' : 'face-plain'}
            ref={faceMatRef}
            map={faceTex || undefined}
            color={faceTex ? (hovered ? '#dddddd' : '#ffffff') : '#0a0f1e'}
            toneMapped={false}
            fog={false}
          />
        )}
      </mesh>

      {/* Textured border: the full 12.84×27.47 box face, 0.08 above the
          backing box face (was coplanar at 0.1), 0.08 below the ad face
          (was 0.01), polygonOffset as a belt on top so the rim never
          fights the creative on any GPU. The 12.64×27.33 face sits 0.1
          inside it on all sides: creative edge to border inner edge. */}
      <mesh position={[0, 0, 0.16]}>
        <planeGeometry args={[12.84, PANEL_BACKING_H]} />
        <meshStandardMaterial
          map={borderTex || undefined}
          color={borderTex ? '#ffffff' : color}
          metalness={0.6}
          roughness={0.35}
          polygonOffset
          polygonOffsetFactor={2}
          polygonOffsetUnits={2}
        />
      </mesh>

    </group>
  );
}

function GodTower({ god, color, position, onLaunchExternal, textures, panels = panelsForTower(0), towerIndex = 0 }) {
  const satelliteRef = useRef();
  // Fixed yaw, square to the ring (Merlin, 2026-11-13: billboards out,
  // "perfect the geometry"): the tower no longer spins in place
  // (0.15 rad/s), so its square body no longer sweeps a 23.71 circle
  // that walled off the gaps between towers. Panel 0's face points at
  // the hub centre — the inward face reads from spawn, the faces stand
  // parallel/perpendicular to the radial direction, and the clear gap
  // between adjacent boxes is an even 8.00 (lib/tower-collider.js).
  // The bob stays: the tower still breathes ±0.5 vertically.
  const fixedYaw = towerFixedYaw(position);
  useFrame((state) => {
    if (satelliteRef.current) {
      // Bob around the mount point (inner group is already inside the
      // positioned outer group — offsetting by position[1] again would float
      // the tower at twice its height, away from its collider).
      // One shared phase for every tower (Dec 28 2026 footage:
      // boards tilt/uneven): per-tower phase (elapsed + position[0])
      // bobbed each board to a different height, so the board row
      // read tilted. Same phase = the whole ring breathes level.
      satelliteRef.current.position.y = Math.sin(state.clock.elapsedTime) * 0.5;
    }
  });

  // Pass-through (Merlin, 2026-11-24): NO collider is registered
  // for this tower — users fly/walk straight through the tower and
  // its billboards freely. The tower's square body used to wear one
  // oriented box collider (face plane 10.48 × 1.6 scale = 16.77
  // half-side); the box math stays in lib/tower-collider.js (the
  // fixed yaw below still squares the tower to the ring, and the
  // helpers stay tested), but nothing registers it anymore. The
  // tower LOOKS exactly as solid as before: no material, opacity,
  // texture, or geometry change here — only the invisible wall is
  // gone. Every other hub collider (planets, moon, asteroids,
  // satellites) is untouched and still solid.

  const { propTex, bodyTex, hullTex, tailTex, adTex, backingTex } = textures;
  // BRIGHT-GOLD scratched-metal wrap (Merlin, 2026-11-15): the tower's
  // trim wears bright gold; the fallback is the tower's existing dark
  // metal, so the trim never goes blank. The 3-1 conversion
  // (Dec 8, 2026) removed the four level-break RING discs — they
  // would slice the single screen — so the gold trim now lives on
  // the propeller hub cylinders, the only plain metal left on the
  // tower. NOT wrapped: the billboard panels and their faces/borders
  // (ads), the pillar (bodyTex), hull/tail cones, the propeller
  // blades, or the god-name labels.
  const ringWrapMat = useScratchedMaterial('bright-gold', { color: '#222222', metalness: 0.9, roughness: 0.2, emissive: '#121214', emissiveIntensity: 0.5 });

  return (
    <group position={position}>
      {/* Merlin, 2026-10-20: satellites 2× — group scale 0.8 → 1.6
          renders the tower at exactly twice its previous on-screen
          size. Body, skirt, propeller, name plates and the four ad
          panels (the AD SPACES, badges included) are all children of
          this group, so everything grows together, as ordered. */}
      <group ref={satelliteRef} scale={[1.6, 1.6, 1.6]} rotation={[0, fixedYaw, 0]}>

        {/* Floating god label, moved up with the pillar top (was
            y=16 over the old 12 top; now 24.5 over the new 20.5
            top, the same 4 above the pillar). It sits above the
            screen top (19.6), clear of the screen. */}
        <Billboard position={[0, 24.5, 0]}>
          <VanGoghText fontSize={1.6} color={color} letterSpacing={0.2} fontWeight="bold">
            {god}
          </VanGoghText>
        </Billboard>

        {/* Pillar, spanning the full single-screen stack: the same
            2.5-radius column, top 20.5 (propellers) to -22.5, 0.9
            below the screen bottom (-21.6). The god's name lives
            only on the floating label above the tower, not on the
            pillar and not above the box. */}
        <mesh position={[0, -1, 0]} receiveShadow>
          <cylinderGeometry args={[2.5, 2.5, 43, 32]} />
          <meshStandardMaterial map={bodyTex} color="#ffffff" metalness={0.6} roughness={0.4} emissive="#222222" emissiveIntensity={0.5} />
        </mesh>

        {/* Translucent hull cone, UNCHANGED (Merlin's call still
            open from the boxing round): radii 4.5/3.5 no longer reach the widened box faces
            (now at 10.48), so the cone sits enclosed inside the
            single screen instead of piercing it;
            cone spans y -6..2. */}
        <mesh position={[0, -2, 0]} receiveShadow>
          <cylinderGeometry args={[4.5, 3.5, 8, 8, 1, true]} />
          <meshStandardMaterial map={hullTex} metalness={0.9} roughness={0.1} side={THREE.DoubleSide} color="#ffffff" transparent={true} opacity={0.35} depthWrite={false} emissive="#121214" emissiveIntensity={0.5} />
        </mesh>

        {/* Tail cone, moved down to cap the stack (was y=-12, which
            would sit inside the screen): same geometry, now spanning
            -24.5..-22.5, meeting the pillar bottom exactly. */}
        <mesh position={[0, -23.5, 0]} receiveShadow>
          <cylinderGeometry args={[3.5, 4.5, 2, 8, 1, true]} />
          <meshStandardMaterial map={tailTex} metalness={0.8} roughness={0.3} side={THREE.DoubleSide} color="#ffffff" emissive="#121214" emissiveIntensity={0.5} />
        </mesh>

        {/* Merlin, 2026-11-13: spaces between the billboards — the four
            panels stand apart with a 2.0-unit space at every corner
            instead of closing into a box (the 2026-10-27 closed box
            had each face's edge landing exactly on its neighbor's
            edge at the corner). Box math, in this group's units
            (PANEL_SCALE 1.5): the video face is 12.64×1.5 = 18.96
            wide, half-width 9.48; its plane sits 10.48 from the axis
            (9.48 + 1.0 of space per face end), and the face sits
            0.24×1.5 = 0.36 in front of the panel origin, so the
            origin mounts at 10.48 − 0.36 = 10.12. The pillar
            (radius 2.5) stays enclosed with 7.98 clearance to the
            face planes. Every level below uses this same box. */}

        {/* ONE BIG SCREEN per side (3-1 conversion, Dec 8, 2026):
            the three stacked screens are gone. One TowerAdPanel per
            side, centred y=-1 (the stack centre), spanning the full
            stack [−21.6, 19.6] — face 12.64×41.0 inner, backing and
            border 12.84×41.2 inner. Each side carries that side's
            middle-level panel (the real inventory, boards 1–96) and
            its badge IS the board number. The four ring discs and
            the two name levels are REMOVED — they would slice the
            single screen back into three visible segments. The god's
            name lives only on the floating label above the tower.
            Mount 10.12, same rotations, same face/border/backing;
            the panel's own video record and in-view guard seat
            follow the board number (viewerId panel-<board>). */}
        {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((angle, i) => (
          <group key={`ad-${i}`} rotation={[0, angle, 0]}>
            <group position={[0, -1, 10.12]}>
              <TowerAdPanel
                slot={panels[i]}
                stakeTex={adTex}
                color={color}
                onLaunchExternal={onLaunchExternal}
                badgeNumber={billboardNumberFor(towerIndex, i)}
                backingTex={backingTex}
              />
            </group>
          </group>
        ))}

        {/* Propellers, moved up to the new pillar top (was y=12,
            which would sit inside the screen [−21.6, 19.6]): same
            geometry, now sweeping at 20.5, 0.9 above the screen top. */}
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((rot, i) => (
          <group key={`prop-${i}`} position={[0, 20.5, 0]} rotation={[0, rot, 0]}>
            <mesh position={[0, 0, 5.5]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
              <boxGeometry args={[1.5, 9, 0.1]} />
              <meshStandardMaterial map={propTex} metalness={0.6} roughness={0.4} color="#ffffff" emissive="#222222" emissiveIntensity={0.5} />
            </mesh>
            {/* Propeller hub — gold trim (symmetry round, Dec 8, 2026):
                the only plain metal left on the tower now wears the
                bright-gold scratched wrap. */}
            <mesh position={[0, 0, 1.5]} receiveShadow>
              <cylinderGeometry args={[0.1, 0.1, 3]} rotation={[Math.PI / 2, 0, 0]} />
              <meshStandardMaterial {...ringWrapMat} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

// Memoized around the ad inventory (stake.com native panel inside) —
// internals untouched.
export default memo(GodTower);
