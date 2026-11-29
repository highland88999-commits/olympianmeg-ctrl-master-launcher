// lib/portal-face-load.js — Pure helpers for the Concourse portal
// face sequential load (Merlin, 2026-11-28: the Portals menu on his
// phone showed black circles and "It's struggling" — all 42 faces
// on a page fetched at once on LTE).
//
// The pattern is the billboard sequential load (Merlin, 2026-11-24,
// LIVE Nov 24, lib/billboards/panel-video.js): faces are created
// unfetched and join a module-level queue; the runner in
// components/concourse/PortalFlatGrid.jsx assigns src one face at a
// time in displayed order, with a per-face timeout so one slow video
// never stalls the rest. This module holds only the order logic, so
// node tests exercise it directly — the browser runner picks
// through this helper, so the order it loads in is exactly the
// order tested here.
//
// Order = the face's slot index in the displayed page (0 = top-left,
// the first face the user sees). Ties (two grids mounted at once —
// the Portals panel and the Concourse tiles panel share the grid
// component) break in registration order (seq): the grid that
// mounted first loads first.

/**
 * Pick the next entry off a sequential face-load queue: lowest slot
 * order first; ties in registration order (seq). Returns the
 * entry's index, or -1 when the queue is empty. Pure and
 * headless-testable.
 */
export function pickNextPortalFaceLoad(entries) {
  const list = Array.isArray(entries) ? entries : [];
  let best = -1;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (!e || typeof e !== 'object') continue;
    if (best < 0) { best = i; continue; }
    const a = list[best];
    const aOrder = typeof a.order === 'number' ? a.order : Infinity;
    const eOrder = typeof e.order === 'number' ? e.order : Infinity;
    const aSeq = typeof a.seq === 'number' ? a.seq : 0;
    const eSeq = typeof e.seq === 'number' ? e.seq : 0;
    if (eOrder < aOrder || (eOrder === aOrder && eSeq < aSeq)) best = i;
  }
  return best;
}
