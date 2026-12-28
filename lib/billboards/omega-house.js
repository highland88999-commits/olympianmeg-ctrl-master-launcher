// lib/billboards/omega-house.js — Omega flag house creative for ALL
// hub ad billboards (Merlin, Dec 28 2026): every one of the 96
// boards (24 tower satellites x 4 faces) wears the Omega flag
// video from the two Skyscraper lobby screens, replacing the
// Christmas Coca-Cola house banner. ONE load total: GodTower
// holds a single shared <video> + VideoTexture and every Omega
// face is a copy wearing that same texture — never one video
// element per board (96 decoders is a hub crash). A placed/paid
// ad overrides ONLY its designated board: manifestToOverrides
// drops the house entry on a board that carries a paid entry,
// and boards with no placed ad keep Omega. Pure helpers, no
// browser, so node tests pin the rule directly.

import { OMEGA_FLAG_VIDEO_SRC } from '../skyscraper/omega-flag.js';

export const OMEGA_HOUSE_CREATIVE_URL = OMEGA_FLAG_VIDEO_SRC;
export const OMEGA_HOUSE_ENTRY = Object.freeze({
  company: 'Olympus',
  link: 'https://olympusverse.com',
  creativeType: 'video',
  creativeUrl: OMEGA_FLAG_VIDEO_SRC,
  house: true,
});

/** True when an entry/slot is the shared Omega house creative. */
export function isOmegaHouseCreative(entry) {
  return !!entry
    && entry.house === true
    && entry.creativeType === 'video'
    && entry.creativeUrl === OMEGA_FLAG_VIDEO_SRC;
}

/**
 * The slot a board shows when no placed/paid ad designates it:
 * the Omega flag house video. Same slot shape overrideSlotFor
 * produces, so GodTower needs no special casing beyond the
 * shared-load path keyed by isOmegaHouseCreative.
 */
export function omegaHouseSlotFor(number) {
  return {
    key: `ad-${number}`,
    name: OMEGA_HOUSE_ENTRY.company,
    tagline: '',
    terms: 'Managed billboard',
    trackingUrl: OMEGA_HOUSE_ENTRY.link,
    accent: '#ffd700',
    kind: 'override',
    house: true,
    entries: [{ ...OMEGA_HOUSE_ENTRY }],
    intervalSeconds: 15,
    creatives: [],
    creativeType: 'video',
    creativeUrl: OMEGA_FLAG_VIDEO_SRC,
  };
}

/**
 * Apply the Omega default to one tower's panels: a panel whose
 * slot came from a manifest/solo override (kind 'override')
 * keeps it — that is a placed ad on its designated board (or an
 * explicit Omega manifest entry). Every other panel (the old
 * stake/partner/filler base assignment, or a board whose ad was
 * stopped) becomes Omega. Returns a new array when anything
 * changed; the input is never mutated.
 */
export function applyOmegaHouseDefault(panels, towerIndex, billboardNumberFor) {
  let changed = false;
  const next = panels.map((slot, panelIndex) => {
    if (slot && slot.kind === 'override') return slot;
    changed = true;
    return omegaHouseSlotFor(billboardNumberFor(towerIndex, panelIndex));
  });
  return changed ? next : panels;
}
