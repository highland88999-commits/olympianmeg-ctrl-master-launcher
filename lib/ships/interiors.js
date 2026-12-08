// lib/ships/interiors.js — SHIP INTERIORS (interiors/consoles round,
// Merlin Dec 8, 2026). Pure, node-safe: the scene and the tests share
// these numbers. No three.js here — only the room model.
//
// WHY FULL-SCALE PORTAL SCENES: the dock-scale hulls are far too
// small to walk inside (Astraeus ring tube 6 m x 0.2 dock scale =
// 1.2 units). Interiors are full-scale scenes entered through a
// portal/airlock on the docked ship — the Blade Runner interiors
// pattern (lib/blade-runner/interiors.js):
//   · one ship interior at a time; approach within 30 m preloads;
//   · exterior cached + hidden while inside; interior cached 30 s
//     after exit; entering a different ship unloads the prior
//     interior first; two interiors never in memory together;
//   · each texture loads once; exit returns the walker to the exact
//     dock spot facing out; look stays where left.
//   · seal rule: interior invisible/untouchable from outside; the
//     portal is the only way in.
// The mounting + walker entry (a HomeScene/appState touch) is the
// next step after this round — this module is the model the scene
// renders, and the scene component is built alongside it.
//
// ROOMS: from the design brief (~/workspace/ships-foundation/
// surface-assignments.md). A room is { id, label, deck, x, z, y0,
// w, d, h, floor, wall, props, console, archways }. x/z are the
// room centre in the interior local frame (metres, y0 = floor
// level). floor/wall name wrap-plan surfaces (null = plain tint —
// the plan names no graphic for that slot). props are simple boxes
// (kind, label, x, z, w, d, h, surface). archways name the walls
// with a full-height 3 m gap (the Blade Runner archway pattern —
// no lintel). stairs join decks/levels (rendered as ramps).
//
// PROVISIONAL (coordinator calls, Merlin can correct — open
// decision 9 stays open): Placeus sleeping pods sit on the MIDDLE
// deck (Food Court deck), aft — the brief leaves the deck
// unassigned, and the middle deck is where the crew already eats
// and gathers. The Ixion long version SHARES the small interior
// (open decision 3 stays open — no separate long interior built).

import { shipWrapTextureId } from './wraps.js';

/** Preload when the walker is within this distance of the airlock. */
export const SHIP_INTERIOR_PRELOAD_M = 30;

/** Unmount this long after exit. */
export const SHIP_INTERIOR_CACHE_S = 30;

/** Street <-> interior fade (s). */
export const SHIP_INTERIOR_FADE_S = 0.3;

/** Archway width (m) — the Blade Runner portal width. */
export const SHIP_ARCHWAY_WIDTH_M = 3;

/** The memory orbs one ship's cabinet holds (6 indents — the
 *  build-side call for this round, reversible if Merlin says
 *  otherwise; lib/ships/orbs.js reads this as MAX_ORBS_ABOARD). */
export const SHIP_ORB_CABINET_SLOTS = 6;

/** The orb cabinet's size (m) — a dark frame on the wall beside
 *  the room's main console, 2.4 m wide × 1.8 m tall × 0.5 m deep,
 *  with one indent per slot spaced 0.35 m apart. Build-side calls
 *  for this round, reversible if Merlin says otherwise. */
export const SHIP_ORB_CABINET_WIDTH = 2.4;
export const SHIP_ORB_CABINET_HEIGHT = 1.8;
export const SHIP_ORB_CABINET_DEPTH = 0.5;
export const SHIP_ORB_CABINET_SLOT_SPACING = 0.35;

/** Console variants and their button sets (one button per function
 *  the console handles — components/ships/ShipConsole.jsx renders
 *  these; every button is a real function, never a label). */
export const CONSOLE_BUTTON_SETS = Object.freeze({
  bridge: Object.freeze(['bookmarks', 'stars', 'create', 'status', 'navigation', 'messages', 'orbs', 'home', 'resources']),
  'cockpit-ixion': Object.freeze(['bookmarks', 'stars', 'status', 'navigation', 'crew', 'messages', 'orbs', 'home', 'resources']),
  'cockpit-placeus': Object.freeze(['bookmarks', 'stars', 'status', 'farm', 'food', 'medbay', 'orbs', 'resources', 'messages', 'home']),
  medbay: Object.freeze(['shop', 'doctor', 'ask', 'therapy', 'emergency']),
  pod: Object.freeze(['pod']),
});

export const CONSOLE_BUTTON_LABELS = Object.freeze({
  bookmarks: 'Bookmarks',
  stars: 'Pick a star',
  create: 'Create',
  status: 'Ship status',
  navigation: 'Navigation',
  messages: 'Messages',
  home: 'Home',
  resources: 'Resources',
  crew: 'Crew',
  farm: 'Farm',
  food: 'Food Court',
  medbay: 'Med Bay',
  orbs: 'Memory Orbs',
  shop: 'Shop medical supplies',
  doctor: 'Find a doctor',
  ask: 'Ask about an injury or condition',
  therapy: 'Therapy',
  emergency: 'Emergency',
  pod: 'My pod',
});

/** The wrap-plan surface for a console body, or null (plain body —
 *  the pod console has no body graphic; the pod-room graphic
 *  dresses the room). */
export const CONSOLE_BODY_SURFACES = Object.freeze({
  bridge: 'astraeus-bridge-console',
  'cockpit-ixion': 'ixion-cockpit-console',
  'cockpit-placeus': 'placeus-cockpit-console',
  medbay: 'placeus-med-console',
  pod: null,
});

/** The button ids for a console variant, or null. */
export function consoleButtons(variant) {
  return CONSOLE_BUTTON_SETS[variant] || null;
}

function room(id, label, x, z, y0, w, d, h, floor, wall, extra = {}) {
  return {
    id, label, x, z, y0, w, d, h, floor, wall,
    deck: extra.deck || null,
    props: extra.props || [],
    console: extra.console || null,
    // The memory-orb cabinet in this room, or null: { x, z, ry,
    // slots } in room-local metres (the cabinet sits against the
    // wall beside the room's main console — lib/ships/orbs.js).
    orbCabinet: extra.orbCabinet || null,
    archways: extra.archways || [],
    note: extra.note || null,
  };
}

function prop(kind, label, x, z, w, d, h, surface = null) {
  return { kind, label, x, z, w, d, h, surface };
}

export const SHIP_INTERIORS = Object.freeze({
  astraeus: Object.freeze({
    id: 'astraeus',
    name: 'Astraeus',
    airlock: Object.freeze({
      label: 'Forward airlock',
      // Ship-local metres, on the forward-hull side (provisional —
      // the mount step places the portal on the docked ship).
      localPosition: Object.freeze([-105, 0, 18]),
    }),
    rooms: Object.freeze([
      room('dome', 'Bow dome — observation deck', -30, 0, 0, 24, 24, 8,
        'astraeus-dome-floor', 'astraeus-dome-wall', {
          props: [
            prop('bench', 'Bench', -8, -9, 6, 2, 1, 'astraeus-dome-bench'),
            prop('bench', 'Bench', -8, 9, 6, 2, 1, 'astraeus-dome-bench'),
            prop('bench', 'Bench', 8, -9, 6, 2, 1, 'astraeus-dome-bench'),
            prop('bench', 'Bench', 8, 9, 6, 2, 1, 'astraeus-dome-bench'),
          ],
          archways: [{ wall: 'east', at: 0 }],
        }),
      room('bridge', 'Bridge', -12, 0, 0, 12, 14, 4,
        'astraeus-bridge-floor', 'astraeus-bridge-wall', {
          console: { variant: 'bridge', x: -2, z: -5, ry: 0 },
          // The memory-orb cabinet, on the north wall beside the
          // bridge console (6 indents — SHIP_ORB_CABINET_SLOTS).
          orbCabinet: { x: 3, z: -6.75, ry: 0, slots: SHIP_ORB_CABINET_SLOTS },
          archways: [{ wall: 'west', at: 0 }, { wall: 'east', at: 0 }],
        }),
      room('spine', 'Spine corridor', 4, 0, 0, 20, 4, 4,
        null, 'astraeus-spine-wall', {
          archways: [{ wall: 'west', at: 0 }, { wall: 'east', at: 0 }],
        }),
      room('hub', 'Transfer hub', 18, 0, 0, 10, 10, 4,
        null, 'astraeus-hub-wall', {
          archways: [{ wall: 'west', at: 0 }, { wall: 'east', at: 0 }],
        }),
      room('ring', 'Habitat ring — living quarters', 32, 0, 0, 20, 12, 4,
        'astraeus-ring-floor', 'astraeus-ring-wall', {
          props: [
            prop('cabin', 'Cabin', -6, -4, 4, 3, 2.4, 'astraeus-ring-cabin'),
            prop('cabin', 'Cabin', -6, 4, 4, 3, 2.4, 'astraeus-ring-cabin'),
            prop('dining', 'Dining table', 2, 0, 6, 2, 1, 'astraeus-ring-dining'),
            prop('quiet', 'Quiet chairs', 7, -4, 3, 3, 1.2, 'astraeus-ring-quiet'),
          ],
          archways: [{ wall: 'west', at: 0 }, { wall: 'east', at: 0 }],
        }),
      room('engineering', 'Engineering + stores', 48, 0, 0, 12, 12, 4,
        'astraeus-engine-floor', null, {
          archways: [{ wall: 'west', at: 0 }, { wall: 'east', at: 0 }],
        }),
      room('reactor', 'Reactor chamber', 62, 0, 0, 16, 16, 8,
        null, 'astraeus-reactor-wall', {
          archways: [{ wall: 'west', at: 0 }],
          note: 'Walk-through vs glass-only is open decision 11 — the room is built walkable; the core itself stays behind its frame.',
        }),
    ]),
    stairs: Object.freeze([]),
  }),
  ixion: Object.freeze({
    id: 'ixion',
    name: 'Ixion',
    airlock: Object.freeze({
      label: 'Ring-deck airlock',
      // Ship-local metres, at the east hall's ring end (provisional).
      localPosition: Object.freeze([18, 0, 0]),
    }),
    rooms: Object.freeze([
      room('cockpit', 'Cockpit', 0, 0, 0, 9, 9, 4,
        'ixion-cockpit-floor', 'ixion-cockpit-wall', {
          console: { variant: 'cockpit-ixion', x: 0, z: -3, ry: 0 },
          // The memory-orb cabinet, on the north wall beside the
          // cockpit console (6 indents — SHIP_ORB_CABINET_SLOTS).
          orbCabinet: { x: 3, z: -4.25, ry: 0, slots: SHIP_ORB_CABINET_SLOTS },
          archways: [
            { wall: 'east', at: 0 }, { wall: 'west', at: 0 },
            { wall: 'north', at: 0 }, { wall: 'south', at: 0 },
          ],
        }),
      room('hall-east', 'Hall east', 11, 0, 0, 12, 2.4, 3,
        'ixion-hall-floor', 'ixion-hall-wall', {
          archways: [{ wall: 'west', at: 0 }, { wall: 'east', at: 0 }],
        }),
      room('hall-west', 'Hall west', -11, 0, 0, 12, 2.4, 3,
        'ixion-hall-floor', 'ixion-hall-wall', {
          archways: [{ wall: 'west', at: 0 }, { wall: 'east', at: 0 }],
        }),
      room('hall-north', 'Hall north', 0, -11, 0, 2.4, 12, 3,
        'ixion-hall-floor', 'ixion-hall-wall', {
          archways: [{ wall: 'north', at: 0 }, { wall: 'south', at: 0 }],
        }),
      room('hall-south', 'Hall south', 0, 11, 0, 2.4, 12, 3,
        'ixion-hall-floor', 'ixion-hall-wall', {
          archways: [{ wall: 'north', at: 0 }, { wall: 'south', at: 0 }],
        }),
      room('ring-east', 'Ring deck east', 20, 0, 0, 6, 10, 4,
        'ixion-ring-floor', 'ixion-ring-wall', {
          props: [prop('rail', 'Hollow rail', 2, 0, 0.2, 8, 1.1, 'ixion-hollow-rail')],
          archways: [{ wall: 'west', at: 0 }],
        }),
      room('ring-west', 'Ring deck west', -20, 0, 0, 6, 10, 4,
        'ixion-ring-floor', 'ixion-ring-wall', {
          props: [prop('rail', 'Hollow rail', -2, 0, 0.2, 8, 1.1, 'ixion-hollow-rail')],
          archways: [{ wall: 'east', at: 0 }],
        }),
      room('ring-north', 'Ring deck north', 0, -20, 0, 10, 6, 4,
        'ixion-ring-floor', 'ixion-ring-wall', {
          props: [prop('rail', 'Hollow rail', 0, -2, 8, 0.2, 1.1, 'ixion-hollow-rail')],
          archways: [{ wall: 'south', at: 0 }],
        }),
      room('pod-room', 'Sleeping pods', 0, 20, 0, 10, 6, 4,
        'ixion-pod-room', 'ixion-ring-wall', {
          props: [
            prop('bed', 'Pod bed', -3, 0, 2, 3, 1, null),
            prop('bed', 'Pod bed', 3, 0, 2, 3, 1, null),
          ],
          console: { variant: 'pod', x: 0, z: -2, ry: 0 },
          archways: [{ wall: 'north', at: 0 }],
        }),
      room('drive-room', 'Drive room', 0, 0, -4, 10, 10, 4,
        'ixion-drive-room', null, {
          note: 'Below deck, centre — the warm, humming heart under the quiet cockpit.',
        }),
    ]),
    stairs: Object.freeze([
      Object.freeze({ id: 'cockpit-drive-stairs', from: 'cockpit', to: 'drive-room', x: 3, z: 3, w: 2, len: 5, rise: 4 }),
    ]),
  }),
  placeus: Object.freeze({
    id: 'placeus',
    name: 'Placeus',
    airlock: Object.freeze({
      label: 'Mid-hull airlock',
      // Ship-local metres, on the mid-hull side (provisional).
      localPosition: Object.freeze([3, 0, 12]),
    }),
    rooms: Object.freeze([
      room('farm', 'Farm & Botany', 0, 0, 8, 40, 16, 4,
        'placeus-farm-floor', 'placeus-farm-wall', {
          deck: 'top',
          props: [
            prop('tank', 'Water tank', -10, 0, 4, 4, 3, 'placeus-farm-tank'),
            prop('tank', 'Water tank', 0, 0, 4, 4, 3, 'placeus-farm-tank'),
            prop('tank', 'Water tank', 10, 0, 4, 4, 3, 'placeus-farm-tank'),
            prop('vault', 'Seed vault', 17, -5, 4, 4, 2.4, 'placeus-farm-vault'),
          ],
        }),
      room('food-court', 'Food Court', 0, 0, 4, 40, 16, 4,
        'placeus-food-floor', 'placeus-food-wall', {
          deck: 'middle',
          props: [
            prop('table', 'Dining table', -10, 0, 6, 2, 1, 'placeus-food-table'),
            prop('table', 'Dining table', 0, 0, 6, 2, 1, 'placeus-food-table'),
            prop('table', 'Dining table', 10, 0, 6, 2, 1, 'placeus-food-table'),
            prop('cold', 'Cold storage', 17, -5, 4, 4, 2.4, 'placeus-food-cold'),
          ],
          archways: [{ wall: 'east', at: 0 }],
        }),
      room('med-bay', 'Med Bay', 0, 0, 0, 40, 16, 4,
        'placeus-med-floor', 'placeus-med-wall', {
          deck: 'bottom',
          props: [
            prop('surgical', 'Surgical table', -16, 0, 4, 2, 1, 'placeus-med-surgical'),
            prop('therapy', 'Therapy room', 14, -5, 4, 4, 2.4, 'placeus-med-therapy'),
            prop('therapy', 'Therapy room', 14, 5, 4, 4, 2.4, 'placeus-med-therapy'),
          ],
          console: { variant: 'medbay', x: -14, z: -6, ry: 0 },
        }),
      room('cockpit', 'Cockpit', -28, 0, 4, 12, 10, 4,
        'placeus-cockpit-floor', null, {
          deck: 'middle',
          console: { variant: 'cockpit-placeus', x: -3, z: -3, ry: 0 },
          // The memory-orb cabinet, on the north wall beside the
          // cockpit console (6 indents — SHIP_ORB_CABINET_SLOTS).
          orbCabinet: { x: 3, z: -4.75, ry: 0, slots: SHIP_ORB_CABINET_SLOTS },
          archways: [{ wall: 'east', at: 0 }],
        }),
      room('pod-room', 'Sleeping pods', 28, 0, 4, 12, 10, 4,
        'placeus-pod-room', 'placeus-food-wall', {
          deck: 'middle',
          props: [
            prop('bed', 'Pod bed', -3, -3, 2, 3, 1, null),
            prop('bed', 'Pod bed', -3, 3, 2, 3, 1, null),
            prop('bed', 'Pod bed', 3, -3, 2, 3, 1, null),
            prop('bed', 'Pod bed', 3, 3, 2, 3, 1, null),
          ],
          console: { variant: 'pod', x: 0, z: -4, ry: 0 },
          archways: [{ wall: 'west', at: 0 }],
          // PROVISIONAL (open decision 9 — Merlin's call): the
          // brief leaves the pod deck unassigned; the middle deck
          // aft is where the crew already eats and gathers.
          note: 'PROVISIONAL pod deck (middle, aft) — open decision 9, Merlin decides.',
        }),
      room('engine-room', 'Engine room', 28, 0, -4, 12, 12, 4,
        null, 'placeus-engine-wall', {
          deck: 'below',
        }),
    ]),
    stairs: Object.freeze([
      Object.freeze({ id: 'farm-food-stairs', from: 'farm', to: 'food-court', x: -14, z: 6, w: 2, len: 5, rise: 4 }),
      Object.freeze({ id: 'food-med-stairs', from: 'food-court', to: 'med-bay', x: 14, z: 6, w: 2, len: 5, rise: 4 }),
      Object.freeze({ id: 'med-engine-stairs', from: 'med-bay', to: 'engine-room', x: 20, z: -6, w: 2, len: 5, rise: 4 }),
    ]),
  }),
});

/**
 * The Ixion long version shares the small interior (open decision
 * 3 stays open — no separate long interior is built this round).
 */
export const IXION_LONG_SHARES_INTERIOR = true;

/** The interior model for a ship id ('ixion-long' shares 'ixion'), or null. */
export function shipInterior(shipId) {
  if (shipId === 'ixion-long' && IXION_LONG_SHARES_INTERIOR) return SHIP_INTERIORS.ixion;
  return SHIP_INTERIORS[shipId] || null;
}

/** The rooms of a ship's interior. */
export function shipInteriorRooms(shipId) {
  const entry = shipInterior(shipId);
  return entry ? [...entry.rooms] : [];
}

/** One room, or null. */
export function shipInteriorRoom(shipId, roomId) {
  return shipInteriorRooms(shipId).find((r) => r.id === roomId) || null;
}

/** The rooms on a Placeus deck ('top' | 'middle' | 'bottom' | 'below'). */
export function shipInteriorDeckRooms(shipId, deck) {
  return shipInteriorRooms(shipId).filter((r) => r.deck === deck);
}

/** Every console in a ship's interior: [{ roomId, roomLabel, variant, x, z, ry }]. */
export function shipInteriorConsoles(shipId) {
  const out = [];
  for (const r of shipInteriorRooms(shipId)) {
    if (r.console) {
      out.push({ roomId: r.id, roomLabel: r.label, variant: r.console.variant, x: r.x + r.console.x, z: r.z + r.console.z, y: r.y0, ry: r.console.ry });
    }
  }
  return out;
}

/** The memory-orb cabinet in a ship's interior — { roomId,
 *  roomLabel, x, z, y, ry, slots } in the interior frame — or
 *  null when the ship has none. One cabinet per ship, beside the
 *  main console (Astraeus bridge, Ixion cockpit, Placeus
 *  cockpit). */
export function shipOrbCabinet(shipId) {
  for (const r of shipInteriorRooms(shipId)) {
    if (r.orbCabinet) {
      return {
        roomId: r.id,
        roomLabel: r.label,
        x: r.x + r.orbCabinet.x,
        z: r.z + r.orbCabinet.z,
        y: r.y0,
        ry: r.orbCabinet.ry,
        slots: r.orbCabinet.slots,
      };
    }
  }
  return null;
}

/** Every wrap-plan surface a ship's interior uses (floors, walls,
 *  props, console bodies) — the textures the scene loads once. */
export function shipInteriorSurfaces(shipId) {
  const entry = shipInterior(shipId);
  if (!entry) return [];
  const surfaces = [];
  const add = (s) => {
    if (s && !surfaces.includes(s)) surfaces.push(s);
  };
  for (const r of entry.rooms) {
    add(r.floor);
    add(r.wall);
    for (const p of r.props) add(p.surface);
    if (r.console) add(CONSOLE_BODY_SURFACES[r.console.variant]);
  }
  return surfaces;
}

/** Interior surfaces whose catalog entry is missing — the ship
 *  equivalent of missingShipGraphics(), for the interior set. */
export function missingInteriorGraphics(textureById) {
  const missing = [];
  for (const shipId of Object.keys(SHIP_INTERIORS)) {
    for (const surface of shipInteriorSurfaces(shipId)) {
      const catalogId = shipWrapTextureId(shipId, surface);
      if (!catalogId || !textureById(catalogId)) missing.push(`${shipId}:${surface}`);
    }
  }
  return missing;
}
