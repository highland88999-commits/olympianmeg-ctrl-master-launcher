// lib/tower-panels.js — Deterministic ad-panel assignment for the hub god
// towers. Pure helpers (headless-testable): given a tower index, return the
// four billboard slots its panels show.
//
// Panel 0 is ALWAYS Merlin's native stake.com placement — his own inventory,
// never removed, never rotated out. Panels 1–3 place each advertiser
// exactly ONCE across the ring (Merlin, 2026-11-13: no repeaters — one
// video per advertiser, one billboard per advertiser): the 7 affiliate
// partners + Betty + Muse fill towers 0–2, and every other rotating panel
// shows a YOUR AD HERE placeholder — the only repeater. So:
//   - no tower ever shows the same slot twice,
//   - every partner key appears on exactly one tower across the ring of 10,
//     which matters because spawn sits in the middle with all ten towers
//     visible (Merlin's hub design, 2026-09-30),
//   - the assignment is stable across reloads (no layout shift, no
//     hydration surprise).

import { billboardInventory, STAKE_SLOT } from './partners.js';

export const PANELS_PER_TOWER = 4;
export const TOWER_COUNT = 10;
// Ad-space screen size (Merlin, 2026-10-20: "make the screens for the
// ad spaces bigger"). Every billboard panel on every satellite scales
// uniformly by this factor about its own centre — face, border, backing,
// CTA strip and the number badge (a child of the panel) all grow
// together, so the creative is never stretched. Geometry-audited at
// 1.5×: neighbouring panels on the same tower keep 2.72 world units of
// clearance, the panel back clears the flared skirt by 0.56 world, the
// farthest panel point reaches only 20.2 of the 62.0 world units
// between adjacent towers, and everything stays ~7 world units inside
// the r=22 flight collider.
export const PANEL_SCALE = 1.5;

/**
 * The four billboard slots for tower `towerIndex` (0-based, matching the
 * GOD_TOWER_SPOTS order). Returns [stakeSlot, slotA, slotB, slotC].
 *
 * ONE-PLACEMENT RULE (Merlin, 2026-11-13): no repeaters. The rotating
 * panels run one continuous list across the ring: the 7 partners + Betty
 * + Muse (in inventory order) take the first 9 rotating slots — towers
 * 0–2, three each — and every rotating slot after that shows a YOUR AD
 * HERE placeholder, cycling the three filler keys. Panel 0 stays Stake
 * on every tower (Merlin's native placement, never removed).
 */
export function panelsForTower(towerIndex) {
  const slots = billboardInventory();
  const stake =
    slots.find((s) => s.key === STAKE_SLOT.key) || { ...STAKE_SLOT };
  // One-time slots in inventory order: the 7 partners, Betty, Muse.
  const once = slots.filter(
    (s) => s.key !== stake.key && !s.key.startsWith('your-ad-here')
  );
  const fillers = slots.filter((s) => s.key.startsWith('your-ad-here'));
  const panels = [stake];
  for (let k = 1; k < PANELS_PER_TOWER; k++) {
    const idx = towerIndex * (PANELS_PER_TOWER - 1) + (k - 1);
    if (idx < once.length) panels.push(once[idx]);
    else if (fillers.length > 0)
      panels.push(fillers[(idx - once.length) % fillers.length]);
    else panels.push(once[idx % once.length]);
  }
  return panels;
}

/**
 * The billboard number for one panel (Merlin, 2026-10-20): the
 * BOARD number — the numbering lives on the inventory itself, in
 * ONE continuous run across the whole ring — tower 0 (first in
 * GOD_TOWER_SPOTS band order) carries boards 1–4, tower 1 carries
 * 5–8, …, tower 23 carries 93–96. Within a tower, panels are
 * numbered in panelsForTower order 0–3. This is the manager /
 * manifest / override address for a board: manifest keys,
 * override lookups (lib/billboards/overrides.js), and the video
 * preload list (lib/billboards/panel-video.js) all use it. It is
 * ALSO the badge visitors see on the face (3-1 conversion,
 * Dec 8, 2026 — one big screen per side, no level offsets). This
 * replaces the old single number that floated under each orbiting
 * satellite.
 */
export function billboardNumberFor(towerIndex, panelIndex) {
  return towerIndex * PANELS_PER_TOWER + panelIndex + 1;
}

// ---- LEVELS REMOVED (3-1 conversion, Dec 8, 2026) ----
// The tower LEVELS are gone: one big screen per side now, so the
// top/middle/bottom badge bases and helpers
// (TOP_LEVEL_BADGE_BASE, MIDDLE_LEVEL_BADGE_BASE,
// BOTTOM_LEVEL_BADGE_BASE, top/middle/bottomLevelBillboardNumberFor)
// and the house-only level slot (houseLevelSlot,
// HOUSE_FALLBACK_ENTRY) are deleted — nothing references them
// anymore (components/GodTower.jsx carries the single screen, and
// its badge IS the board number). The old level comment block is
// kept in git history, not here.
