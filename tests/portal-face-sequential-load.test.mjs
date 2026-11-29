// tests/portal-face-sequential-load.test.mjs
// Sequential Concourse portal-face loading (Merlin, 2026-11-28):
// the Portals menu on his phone on LTE showed black circles and
// "It's struggling" — all 42 faces on a page used to start fetching
// within ~5 s of each other (a 120 ms stagger only spaces the
// starts; it never limits concurrency). Now the faces load ONE AT
// A TIME in displayed slot order (0, then 1, then 2, ...), never in
// parallel. A slow face never blocks the queue past the 5 s step
// timeout; a failed face never blocks the sequence. The hero video
// box, the paused-first-frame behaviour, the tap → fullscreen
// suck-in → travel flow, search and category pills are untouched —
// this change is only about the ORDER and pacing of the fetches.
// Run: node tests/portal-face-sequential-load.test.mjs (from the repo root).
// No browser, no network — asserts on the pure helper, on a
// faithful simulation of the queue runner, and on the wired source
// (same grep style as the hub suites).
//
// Rules under test:
// - Queue order is displayed slot order (0, 1, 2, ...), ties in
//   registration order; a late-mounting low slot still goes first.
// - One face loads at a time — max concurrency 1, always.
// - A shared face key never double-loads; an already-loaded face
//   never re-fetches while mounted.
// - A failed load never blocks the sequence.
// - A slow face never blocks the queue past the step timeout.
// - The queue owns ALL src assignment: the face's mount effect
//   never sets src; the queue step is the only src assignment.
// - Readiness is robust: canplay OR loadeddata OR playing, plus a
//   readyState poll — a face whose data arrived without an event
//   firing still shows its first frame.
// - The Nov 24 invariants survive: metadata-only, paused first
//   frame (no play on canplay), unmount unloads, tab-hide pause,
//   reduced-motion marker, swirl fallback, hero video untouched.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { pickNextPortalFaceLoad } from '../lib/portal-face-load.js';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const grid = readFileSync(join(repo, 'components/concourse/PortalFlatGrid.jsx'), 'utf8');
const panel = readFileSync(join(repo, 'components/ConcoursePortals.jsx'), 'utf8');

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error(`FAIL: ${name}`); }
}

// --- pure helper: pickNextPortalFaceLoad ---
{
  t('empty queue picks nothing', pickNextPortalFaceLoad([]) === -1);
  t('non-array picks nothing', pickNextPortalFaceLoad(null) === -1);
  t('single entry picks it', pickNextPortalFaceLoad([{ order: 3, seq: 0 }]) === 0);
  t('lowest slot order wins', pickNextPortalFaceLoad([
    { order: 5, seq: 0 }, { order: 1, seq: 1 }, { order: 3, seq: 2 },
  ]) === 1);
  t('ties break in registration order', pickNextPortalFaceLoad([
    { order: 0, seq: 2 }, { order: 0, seq: 0 }, { order: 0, seq: 1 },
  ]) === 1);
  t('a late-mounting low slot jumps the queue', pickNextPortalFaceLoad([
    { order: 7, seq: 0 }, { order: 9, seq: 1 }, { order: 0, seq: 2 },
  ]) === 2);
  t('malformed entries are skipped', pickNextPortalFaceLoad([
    null, { order: 2, seq: 0 }, undefined, 'nope',
  ]) === 1);
  t('missing order loads last', pickNextPortalFaceLoad([
    { seq: 0 }, { order: 0, seq: 1 },
  ]) === 1);
  t('a full page drains in slot order', (() => {
    // Shuffle the registration order — the pick must still drain 0..41.
    const shuffled = [41, 7, 0, 23, 3, 17, 40, 2, 11, 5, 30, 1, 9, 21, 4, 13,
      33, 6, 26, 8, 15, 38, 10, 19, 12, 29, 14, 36, 16, 24, 18, 31, 20, 27,
      22, 34, 25, 39, 28, 35, 32, 37].map((order, seq) => ({ order, seq }));
    const out = [];
    while (shuffled.length > 0) {
      const idx = pickNextPortalFaceLoad(shuffled);
      out.push(shuffled.splice(idx, 1)[0].order);
    }
    return JSON.stringify(out) === JSON.stringify(Array.from({ length: 42 }, (_, i) => i));
  })());
}

// --- faithful simulation of the queue runner ---
async function simulateQueue(entries, loadOne, stepTimeoutMs) {
  const queue = entries.map((e) => ({ ...e }));
  const seen = [];
  let inFlight = 0;
  let maxInFlight = 0;
  while (queue.length > 0) {
    const idx = pickNextPortalFaceLoad(queue);
    if (idx < 0) break;
    const [entry] = queue.splice(idx, 1);
    inFlight++;
    maxInFlight = Math.max(maxInFlight, inFlight);
    try {
      await Promise.race([
        loadOne(entry),
        new Promise((resolve) => setTimeout(() => resolve(false), stepTimeoutMs)),
      ]);
    } catch {
      // One face's load never breaks the queue.
    } finally {
      inFlight--;
    }
    seen.push(entry.key);
  }
  return { seen, maxInFlight };
}

{
  const entries = [5, 2, 0, 4, 1, 3].map((order, seq) => ({
    key: `face-${order}`, order, seq,
  }));
  const { seen, maxInFlight } = await simulateQueue(
    entries,
    async () => true,
    50,
  );
  t('simulation drains in slot order', JSON.stringify(seen) === JSON.stringify(
    ['face-0', 'face-1', 'face-2', 'face-3', 'face-4', 'face-5']));
  t('simulation never loads two faces at once', maxInFlight === 1);
}

{
  const entries = ['good-1', 'bad', 'good-2'].map((key, order) => ({
    key, order, seq: order,
  }));
  let threw = false;
  const { seen } = await simulateQueue(
    entries,
    async (entry) => {
      if (entry.key === 'bad') throw new Error('dead video');
      return true;
    },
    50,
  ).catch(() => { threw = true; return { seen: [] }; });
  t('failure never blocks the sequence', !threw && JSON.stringify(seen) === JSON.stringify(
    ['good-1', 'bad', 'good-2']));
}

{
  // A face whose load never resolves: the step timeout moves the
  // queue on, and the later faces still load.
  const entries = ['slow', 'after-1', 'after-2'].map((key, order) => ({
    key, order, seq: order,
  }));
  const started = [];
  const { seen } = await simulateQueue(
    entries,
    async (entry) => {
      started.push(entry.key);
      if (entry.key === 'slow') return new Promise(() => {});
      return true;
    },
    5,
  );
  t('a slow face never blocks the queue past the step timeout',
    JSON.stringify(seen) === JSON.stringify(['slow', 'after-1', 'after-2'])
    && JSON.stringify(started) === JSON.stringify(['slow', 'after-1', 'after-2']));
}

// --- the wired source: the queue owns ALL src assignment ---
{
  const srcAssignments = grid.match(/video\.src = /g) || [];
  t('exactly ONE src assignment in the grid file', srcAssignments.length === 1);
  t('the one src assignment is the portal video URL, in the queue step',
    grid.includes('video.src = `/videos/portals/${item.key}.mp4`'));
  t('no stagger constant remains', !grid.includes('VIDEO_START_STAGGER_MS'));
  t('no stagger multiplication remains', !grid.includes('slotIndex * '));
  t('the grid imports the queue-order helper',
    grid.includes("import { pickNextPortalFaceLoad } from '@/lib/portal-face-load'"));
  t('the queue functions exist', grid.includes('enqueuePortalFaceLoad')
    && grid.includes('removePortalFaceLoad')
    && grid.includes('ensurePortalFaceLoadRunner')
    && grid.includes('runPortalFaceLoadQueue')
    && grid.includes('awaitPortalFaceReady'));
  t('the queue picks through the pure helper',
    grid.includes('pickNextPortalFaceLoad(portalFaceLoadQueue)'));
  t('the runner awaits each face load in turn', grid.includes('await entry.load()'));
  t('the step timeout is 5 s', grid.includes('PORTAL_FACE_QUEUE_STEP_TIMEOUT_MS = 5000'));
  t('the step timeout gates the ready await',
    grid.includes('PORTAL_FACE_QUEUE_STEP_TIMEOUT_MS, () => disposed'));
  t('a face enqueues on mount, in slot order',
    grid.includes('enqueuePortalFaceLoad(faceId, slotIndex, loadFace)'));
  t('unmount drops a still-waiting queue entry',
    grid.includes('removePortalFaceLoad(faceId)'));
  t('an already-loaded face never re-fetches while mounted',
    grid.includes('srcAssignedRef') && grid.includes('if (!srcAssignedRef.current)'));
}

// --- the wired source: readiness is robust ---
{
  t('ready on canplay', grid.includes("addEventListener('canplay'"));
  t('ready on loadeddata', grid.includes("addEventListener('loadeddata'"));
  t('ready on playing', grid.includes("addEventListener('playing'"));
  t('readyState poll is the event-independent backstop',
    grid.includes('video.readyState >= 2'));
  t('the poll runs often enough to feel instant', grid.includes('}, 250)'));
}

// --- the Nov 24 invariants survive ---
{
  t('faces load metadata only — first frame, no decode burst',
    grid.includes("video.preload = 'metadata'") && grid.includes('preload="metadata"'));
  t('no face preloads auto', !grid.includes("preload = 'auto'") && !grid.includes('preload="auto"'));
  t('faces stay paused on their first frame — no play on canplay',
    !grid.includes('.play()') && grid.includes('No play() here'));
  t('grid face videos never loop', !/<video[^>]*\bloop\b/.test(grid));
  t('unmount unloads the video', grid.includes("removeAttribute('src')"));
  t('tab-hide pause survives', grid.includes('visibilitychange') && grid.includes('document.hidden'));
  t('reduced-motion marker survives',
    grid.includes("matchMedia('(prefers-reduced-motion: reduce)')") && grid.includes('gridStill'));
  t('swirl fallback survives', grid.includes('getSwirlDataUrl') && grid.includes('portalHasVideo(item.key)'));
  t('the grid still renders one page at a time', grid.includes('pageItems.map'));
  t('the tap still hands the face rect to the parent',
    grid.includes('getBoundingClientRect()') && grid.includes('onTap(item,'));
}

// --- the hero video box is untouched ---
{
  t('the hero video still lives in the panel, not the grid',
    panel.includes('PORTALS_HERO_VIDEO') && !grid.includes('PORTALS_HERO_VIDEO'));
  t('the hero video still preloads auto and loops',
    panel.includes('preload="auto"') && panel.includes('src={PORTALS_HERO_VIDEO}'));
  t('the grid never touches the hero', !grid.includes('Hero') && !grid.includes('hero'));
}

console.log(`portal-face-sequential-load: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
