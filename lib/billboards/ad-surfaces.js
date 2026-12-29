// lib/billboards/ad-surfaces.js — Omega Tower ad inventory
// (Merlin Dec 21 2026): the backpack display panel, two huge
// lobby wall panels (cyan outline), and every tower floor's
// whole upper wall band above the gateway/signage. Sellable
// per surface through the ad-spaces machinery; creative comes
// from the billboard manifest `surfaces` entries (builder-wired
// after Merlin approves a request — same honest flow as the
// tower billboards, never auto-live, no fake sales).
//
// PRICES ARE PROPOSED ONLY — Merlin's call to ratify. Nothing
// here charges anyone; the request flow still prices billboard
// plans from lib/billboards/pricing.js. Proposals anchor to
// the settled billboard parity: rotating face $10 CAD/mo,
// solo whole billboard $100 CAD/mo.
//
// Impressions: counted on-device per surface (throttled, one
// per surface per minute per device) until a server counter
// exists — labelled device-local wherever shown, never
// presented as audited reach.

export const AD_SURFACE_PRICE_STATUS = 'proposed-merlin-call';

export const BACKPACK_AD_OPT_IN_KEY = 'olympus:backpack-ads-opt-in';
export const AD_IMPRESSIONS_KEY = 'olympus:ad-impressions:v1';
export const AD_IMPRESSION_THROTTLE_MS = 60000;

// Backpack display: the panel on the character's back
// (0.38 x 0.46 m in NexusEngine, filling the shell face) —
// ratio from the panel itself. House creative until a sold
// ad overrides: Merlin's Omega video on every backpack
// (Dec 28 2026 late), one shared load.
export const BACKPACK_AD_PANEL = { widthM: 0.38, heightM: 0.46 }; // Dec 28: panel fills the shell face edge to edge
// Lobby panels: huge wall panels flanking the tower entrance
// in the Arrival Plaza, cyan outline (Merlin's photos).
export const LOBBY_AD_PANEL = { widthM: 36, heightM: 20 };
// Floor upper band: hall wall is 64 x 28 m, signage banner
// tops out ~13.9 m; the whole upper section above it is the
// band: 64 x 14 m, one per floor, sellable per floor.
export const FLOOR_BAND_PANEL = { widthM: 64, heightM: 14 };
export const TOWER_FLOOR_COUNT = 100;

function creativeSpec(widthM, heightM) {
  // ~40 px per metre, capped; exact panel ratio.
  const scale = Math.min(40, 2560 / widthM);
  return {
    widthPx: Math.round(widthM * scale),
    heightPx: Math.round(heightM * scale),
    ratio: widthM / heightM,
  };
}

export function adSurfaceInventory() {
  const surfaces = [
    {
      id: 'backpack-display',
      kind: 'backpack',
      name: 'Backpack display (walking panel)',
      ...BACKPACK_AD_PANEL,
      creative: creativeSpec(BACKPACK_AD_PANEL.widthM, BACKPACK_AD_PANEL.heightM),
      optIn: true, // wearer chooses; default off, house panel otherwise
      proposedCents: 1000, // rotating-face parity $10 CAD/mo
      proposedLabel: '$10 CAD/month proposed (rotating-face parity)',
      priceStatus: AD_SURFACE_PRICE_STATUS,
    },
    {
      id: 'lobby-panel-left',
      kind: 'lobby',
      name: 'Lobby wall panel — left of tower entrance',
      ...LOBBY_AD_PANEL,
      creative: creativeSpec(LOBBY_AD_PANEL.widthM, LOBBY_AD_PANEL.heightM),
      optIn: false,
      proposedCents: 10000, // solo parity $100 CAD/mo
      proposedLabel: '$100 CAD/month proposed (solo billboard parity)',
      priceStatus: AD_SURFACE_PRICE_STATUS,
    },
    {
      id: 'lobby-panel-right',
      kind: 'lobby',
      name: 'Lobby wall panel — right of tower entrance',
      ...LOBBY_AD_PANEL,
      creative: creativeSpec(LOBBY_AD_PANEL.widthM, LOBBY_AD_PANEL.heightM),
      optIn: false,
      proposedCents: 10000,
      proposedLabel: '$100 CAD/month proposed (solo billboard parity)',
      priceStatus: AD_SURFACE_PRICE_STATUS,
    },
  ];
  for (let floor = 1; floor <= TOWER_FLOOR_COUNT; floor++) {
    surfaces.push({
      id: `floor-band-${floor}`,
      kind: 'floor-band',
      floor,
      name: `Floor ${floor} upper wall band`,
      ...FLOOR_BAND_PANEL,
      creative: creativeSpec(FLOOR_BAND_PANEL.widthM, FLOOR_BAND_PANEL.heightM),
      optIn: false,
      proposedCents: 2500, // between rotating and solo: one floor, whole band
      proposedLabel: '$25 CAD/month proposed (per floor, whole band)',
      priceStatus: AD_SURFACE_PRICE_STATUS,
    });
  }
  return surfaces;
}

export function adSurfaceById(id) {
  return adSurfaceInventory().find((s) => s.id === id) || null;
}

export function floorBandSurfaceId(floor) {
  const f = Math.round(Number(floor) || 0);
  return f >= 1 && f <= TOWER_FLOOR_COUNT ? `floor-band-${f}` : null;
}

/** Creative entry for a surface from the billboard manifest. */
export function surfaceCreativeFromManifest(manifest, surfaceId) {
  const entry = manifest && manifest.surfaces ? manifest.surfaces[surfaceId] : null;
  if (!entry || !entry.creativeUrl) return null;
  return {
    company: entry.company || '',
    link: entry.link || '',
    creativeType: entry.creativeType || 'image',
    creativeUrl: entry.creativeUrl,
    house: entry.house === true,
  };
}

/** Backpack ads are opt-in per wearer; anything but '1' is off. */
export function backpackAdsOptedIn(stored) {
  return stored === '1' || stored === true;
}

/**
 * Impression throttle law: one counted impression per surface
 * per device per minute. state: { [surfaceId]: lastCountedAt }
 * -> { counted, state }.
 */
export function recordImpression(state, surfaceId, now = Date.now()) {
  const prev = state && typeof state === 'object' ? state : {};
  const last = Number(prev[surfaceId]) || 0;
  if (now - last < AD_IMPRESSION_THROTTLE_MS) return { counted: false, state: prev };
  return { counted: true, state: { ...prev, [surfaceId]: now } };
}

/** Does a creative fit any ad surface (ratio within 5%)? */
export function checkSurfaceCreativeFit(w, h) {
  if (!(w > 0) || !(h > 0)) return { ok: false, surface: null };
  const aspect = w / h;
  const kinds = [];
  const seen = new Set();
  for (const s of adSurfaceInventory()) {
    if (seen.has(s.kind)) continue;
    seen.add(s.kind);
    kinds.push(s);
  }
  for (const s of kinds) {
    if (Math.abs(aspect - s.creative.ratio) / s.creative.ratio <= 0.05
      && w >= s.creative.widthPx / 2 && h >= s.creative.heightPx / 2) {
      return { ok: true, surface: s };
    }
  }
  return { ok: false, surface: null };
}
