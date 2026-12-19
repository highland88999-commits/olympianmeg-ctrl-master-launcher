'use client';

// PortalFlatGrid — the flat 2D portal menu (Merlin, Nov 18, 2026:
// "I don't want the 3d version of portals as seen in the video" —
// the 3D hall is gone). The portals look like the wall discs did,
// but BIGGER and flat: one circular video face per program, the
// destination name in BOLD underneath, 3 across (Merlin: "Maybe 3"),
// rows running down the screen. The grid scrolls vertically; one
// page at a time (42), so only the current page ever holds video
// elements — the wall-videos discipline, in flat terms.
//
// Each face wears its own portal video (/videos/portals/<key>.mp4,
// muted + inline) when it has one — PAUSED on its first frame, the
// Starforge tile pattern (Nov 24, 2026): preload="metadata" loads
// the opening frame only, nothing decodes or plays on load. A tap
// ignites the video in the fullscreen suck-in overlay, exactly as
// before. A portal with no video (earth-2 — by design) or whose
// video failed wears the shared painted swirl (lib/portal-swirl.js)
// with a ring in its section hue. Every face pauses while the tab
// is hidden, and a face unmount pauses its video and unloads it.
// Reduced motion keeps the first frame, unmoving — as does every
// face now. Tapping a portal hands its face rect to the parent,
// which sucks the user into the video.
//
// SEQUENTIAL LOADING (Merlin, Nov 28, 2026 — "Sequential loading
// in concourse please... / It's struggling"): the menu on his phone
// on LTE showed black circles — all 42 faces on a page used to
// start fetching within ~5 s of each other (a 120 ms stagger only
// spaces the starts; it never limits concurrency), so the first
// row competed with 39 others and most faces stayed black. Now
// faces are created unfetched and join a module-level queue (the
// billboard sequential-load pattern, Merlin Nov 24, 2026): the
// runner assigns src ONE face at a time in displayed slot order,
// awaiting each face's first frame — or a 5 s step timeout, so one
// slow video never stalls the rest. A timed-out face keeps loading
// in the background and shows its first frame through its
// permanent listeners when its data arrives. The first row loads
// first and is usable quickly; the rest fill in one by one down
// the page. Already-loaded faces stay loaded while mounted.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { portalHasVideo } from '@/lib/portal-videos';
import { SECTION_HUES, DEFAULT_SECTION_HUE } from '@/lib/portal-roster';
import { paintPortalSwirl, PORTAL_SWIRL_SIZE } from '@/lib/portal-swirl';
import { pickNextPortalFaceLoad } from '@/lib/portal-face-load';

// 3 across — Merlin's call (Nov 18, 2026: "Maybe 3").
export const FLAT_GRID_COLS = 3;

// Per-face timeout of the sequential load queue (Merlin, Nov 28,
// 2026 — same 5 s step as the billboard queue, Nov 24): a slow
// face never blocks the queue past this; its element keeps loading
// in the background and flips ready through its permanent
// listeners when its data arrives.
const PORTAL_FACE_QUEUE_STEP_TIMEOUT_MS = 5000;

// ---- Sequential face-video loading (Merlin, Nov 28, 2026) ----
// Load the faces ONE AT A TIME in displayed slot order (0, 1, 2,
// ...), never in parallel. Before this, every face set src in its
// own stagger slot — 42 elements fetching at menu open — which
// stalled the menu on his phone (black circles on LTE). Now a face
// is created unfetched (no src) and joins this queue; the runner
// below assigns src strictly in slot order, one face at a time.
// The queue is module-level and shared by every grid on the page
// (the Portals panel and the Concourse tiles panel mount together)
// — one choke point for the whole menu, exactly like the billboard
// queue is for the whole ring. Entries are keyed by face instance,
// not by program key, so the same program appearing in two grids
// can never swallow the other's load.
let portalFaceLoadQueue = [];
let portalFaceLoadSeq = 0;
let portalFaceLoadRunning = false;
let portalFaceInstanceSeq = 0;

function enqueuePortalFaceLoad(faceId, slotIndex, load) {
  if (portalFaceLoadQueue.some((e) => e.faceId === faceId)) return;
  portalFaceLoadQueue.push({
    faceId,
    order: slotIndex,
    seq: portalFaceLoadSeq++,
    load,
  });
  ensurePortalFaceLoadRunner();
}

function removePortalFaceLoad(faceId) {
  portalFaceLoadQueue = portalFaceLoadQueue.filter((e) => e.faceId !== faceId);
}

function ensurePortalFaceLoadRunner() {
  if (portalFaceLoadRunning) return;
  portalFaceLoadRunning = true;
  runPortalFaceLoadQueue()
    .catch(() => {})
    .finally(() => { portalFaceLoadRunning = false; });
}

async function runPortalFaceLoadQueue() {
  while (portalFaceLoadQueue.length > 0) {
    // Min slot order each iteration, so a late-mounting low slot
    // still goes first; ties in registration order.
    const idx = pickNextPortalFaceLoad(portalFaceLoadQueue);
    if (idx < 0) return;
    const [entry] = portalFaceLoadQueue.splice(idx, 1);
    try {
      await entry.load();
    } catch {
      // One face's load never breaks the queue — the next face
      // still loads in its turn.
    }
  }
}

// Await one face's first frame: resolves true once its video can
// show a frame, false on error, timeout, or unmount. Readiness is
// event-independent: besides the canplay / loadeddata / playing
// listeners, a readyState poll catches a face whose data arrived
// without any event firing (HAVE_CURRENT_DATA = a frame is
// available). A timeout never marks the face failed and never
// throws: a slow video may still arrive later, and the face shows
// its first frame through its permanent listeners when it does.
function awaitPortalFaceReady(video, timeoutMs, isDisposed) {
  if (!video) return Promise.resolve(false);
  if (video.readyState >= 2) return Promise.resolve(true);
  return new Promise((resolve) => {
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearInterval(poll);
      video.removeEventListener('canplay', onReady);
      video.removeEventListener('loadeddata', onReady);
      video.removeEventListener('playing', onReady);
      video.removeEventListener('error', onFail);
      resolve(value);
    };
    const onReady = () => finish(true);
    const onFail = () => finish(false);
    const timer = setTimeout(() => finish(false), timeoutMs);
    const poll = setInterval(() => {
      if (typeof isDisposed === 'function' && isDisposed()) { finish(false); return; }
      if (video.readyState >= 2) finish(true);
    }, 250);
    video.addEventListener('canplay', onReady);
    video.addEventListener('loadeddata', onReady);
    video.addEventListener('playing', onReady);
    video.addEventListener('error', onFail);
  });
}

// The shared swirl face, painted once per page load and cached as a
// data URL — the same painting the 3D hall wore as a texture.
let swirlDataUrlCache = null;
export function getSwirlDataUrl() {
  if (swirlDataUrlCache) return swirlDataUrlCache;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = PORTAL_SWIRL_SIZE;
  canvas.height = PORTAL_SWIRL_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  paintPortalSwirl(ctx, PORTAL_SWIRL_SIZE);
  swirlDataUrlCache = canvas.toDataURL('image/png');
  return swirlDataUrlCache;
}

// One portal's face: its own video when it has one, the shared
// swirl while the video loads or when it has none / failed. The
// video element lives only while this face is mounted — the grid
// mounts one page at a time, so only the current page ever holds
// video elements.
function FlatPortalFace({ item, slotIndex, registerVideo }) {
  const videoRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const hasVideo = portalHasVideo(item.key) && !failed;
  const swirlUrl = useMemo(() => getSwirlDataUrl(), []);
  const hue = SECTION_HUES[item.section] || DEFAULT_SECTION_HUE;
  // Stable per-mount identity for the load queue (one entry per
  // face instance, never per program key).
  const [faceId] = useState(() => ++portalFaceInstanceSeq);
  // Already-loaded faces stay loaded while mounted: the queue
  // assigns src at most once per mount.
  const srcAssignedRef = useRef(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !hasVideo) return undefined;
    const reduced =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false;
    let disposed = false;
    const onError = () => {
      if (!disposed) setFailed(true);
    };
    const onCanPlay = () => {
      if (disposed) return;
      video.dataset.gridReady = '1';
      if (reduced) {
        video.dataset.gridStill = '1';
      }
      // No play() here — every face stays paused on its first frame
      // (Starforge tile pattern, Nov 24, 2026). The video ignites
      // only on tap, in the fullscreen suck-in overlay.
    };
    video.addEventListener('error', onError);
    video.addEventListener('canplay', onCanPlay);
    // Sequential loading (Merlin, Nov 28, 2026): this face's src
    // is assigned by the module-level queue above, ONE face at a
    // time in displayed slot order — never here at mount, never
    // in a stagger slot. The video element carries no src in its
    // JSX on purpose — the queue is the load gate. preload=
    // "metadata": the first frame only, so the paused face shows
    // its opening frame — never a decode burst on load.
    const loadFace = async () => {
      if (disposed) return false;
      if (!srcAssignedRef.current) {
        video.src = `/videos/portals/${item.key}.mp4`;
        srcAssignedRef.current = true;
        video.preload = 'metadata';
        video.load();
      }
      return awaitPortalFaceReady(video, PORTAL_FACE_QUEUE_STEP_TIMEOUT_MS, () => disposed);
    };
    enqueuePortalFaceLoad(faceId, slotIndex, loadFace);
    registerVideo(item.key, video);
    return () => {
      disposed = true;
      removePortalFaceLoad(faceId);
      video.removeEventListener('error', onError);
      video.removeEventListener('canplay', onCanPlay);
      video.pause();
      video.removeAttribute('src');
      try {
        video.load();
      } catch {}
      registerVideo(item.key, null);
    };
  }, [item.key, slotIndex, hasVideo, registerVideo, faceId]);

  return (
    <span
      data-face
      aria-hidden="true"
      className="relative mx-auto block aspect-square w-full max-w-[148px] overflow-hidden rounded-full border-2 bg-[#0a0618]"
      style={{ borderColor: hue, boxShadow: `0 0 18px ${hue}33` }}
    >
      {hasVideo ? (
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover"
          muted
          playsInline
          preload="metadata"
        />
      ) : (
        <span
          className="absolute inset-0 bg-cover bg-center"
          style={swirlUrl ? { backgroundImage: `url(${swirlUrl})` } : undefined}
        >
          <span className="absolute inset-0 flex items-center justify-center text-4xl text-amber-200/70">
            Ω
          </span>
        </span>
      )}
    </span>
  );
}

// The sign-in portal face (Merlin, Dec 19, 2026): a graphic that
// could pass for a portal video — glowing arch, swirling light,
// slow shimmer — but there is NO video here and tapping plays
// none. It opens the sign-in / sign-out panel directly.
function AuthPortalFace() {
  return (
    <span
      data-face
      data-auth-portal-face
      aria-hidden="true"
      className="relative mx-auto block aspect-square w-full max-w-[148px] overflow-hidden rounded-full border-2 bg-[#0a0618]"
      style={{ borderColor: '#ffd97a', boxShadow: '0 0 22px rgba(255,217,122,0.4)' }}
    >
      <style>{`@keyframes auth-portal-swirl { from { transform: rotate(0deg) scale(1.15); } to { transform: rotate(360deg) scale(1.15); } }
@keyframes auth-portal-shimmer { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .auth-portal-anim { animation: none !important; } }`}</style>
      <span
        className="auth-portal-anim absolute inset-0"
        style={{
          background:
            'conic-gradient(from 0deg, rgba(255,217,122,.85), rgba(34,211,238,.55), rgba(10,6,24,.95), rgba(167,139,250,.6), rgba(255,217,122,.85))',
          animation: 'auth-portal-swirl 14s linear infinite',
        }}
      />
      <span
        className="auth-portal-anim absolute inset-[16%] rounded-full"
        style={{
          background:
            'radial-gradient(circle at 50% 68%, rgba(255,244,214,.98), rgba(255,217,122,.75) 38%, rgba(34,211,238,.35) 62%, rgba(10,6,24,.92) 82%)',
          boxShadow: 'inset 0 0 24px rgba(255,217,122,.8), 0 0 26px rgba(255,217,122,.55)',
          animation: 'auth-portal-shimmer 3.2s ease-in-out infinite',
        }}
      />
      <span className="absolute inset-0 flex items-center justify-center text-4xl text-amber-50" style={{ textShadow: '0 0 14px rgba(255,217,122,.95)' }}>
        Ω
      </span>
    </span>
  );
}

export default function PortalFlatGrid({ pageItems, onTap, paused }) {
  // Live grid videos by program key — the tab-hidden pause and the
  // suck-in pause below walk this map; a face registers on mount,
  // unregisters on unmount, so only the mounted page's videos are
  // ever in it.
  const videosRef = useRef(new Map());
  const registerVideo = useCallback((key, vid) => {
    if (vid) videosRef.current.set(key, vid);
    else videosRef.current.delete(key);
  }, []);

  // Every grid video pauses while the tab is hidden. Nothing resumes
  // on return — faces stay paused on their first frame (Starforge
  // tile pattern, Nov 24, 2026); the video ignites only on tap, in
  // the fullscreen suck-in overlay.
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        for (const vid of videosRef.current.values()) vid.pause();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // While the user is being sucked into a portal video, the grid
  // faces behind the fullscreen overlay pause. Nothing resumes when
  // the suck-in closes without traveling — faces stay paused on
  // their first frame until the next tap.
  useEffect(() => {
    if (!paused) return undefined;
    for (const vid of videosRef.current.values()) vid.pause();
    return undefined;
  }, [paused]);

  return (
    <div
      className="mx-auto grid w-full max-w-[520px] grid-cols-3 gap-x-3 gap-y-5"
      role="list"
      aria-label="Portals"
    >
      {pageItems.map((item, i) => (
        <button
          key={item.key}
          type="button"
          data-item-key={item.key}
          onClick={(e) => {
            const face = e.currentTarget.querySelector('[data-face]');
            const r = face ? face.getBoundingClientRect() : e.currentTarget.getBoundingClientRect();
            onTap(item, { left: r.left, top: r.top, width: r.width, height: r.height });
          }}
          className="group block w-full focus:outline-none"
          aria-label={`Enter ${item.title}`}
        >
          {item.authPortal ? (
            <AuthPortalFace />
          ) : (
            <FlatPortalFace
              item={item}
              slotIndex={i}
              registerVideo={registerVideo}
            />
          )}
          {/* The name in BOLD underneath — where the portal goes. */}
          <span className="mt-2 block truncate px-0.5 text-center text-[12px] font-bold tracking-wide text-zinc-100 group-hover:text-amber-100">
            {item.title}
          </span>
        </button>
      ))}
    </div>
  );
}
