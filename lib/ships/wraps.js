// lib/ships/wraps.js — the ship wrap plan (Merlin, Dec 8, 2026).
//
// One row per ship surface (76 rows from the graphics Muse's filled
// map, ship-wraps-map.csv): which catalog texture dresses it. Shared
// wraps point several surfaces at the same catalog id — the graphic is
// registered once and wired to each surface id in the map.
//
// The four real-glass surfaces have NO row here and never get a
// texture: astraeus-bow-dome (clear glass dome), ixion-cockpit-canopy
// (one-way mirror), placeus-canopy (dark glass point),
// placeus-porthole (real glass circles). The bow-ring graphic wires
// to the RING only — the dome glass stays clear (map note).
//
// The renderers do not consume this yet — the ship meshes are
// procedural (partMaterial colours). The interiors/consoles round
// applies these wraps to the meshes through texturePath().

export const SHIP_WRAP_PLAN = {
  'astraeus': [
    { surface: 'astraeus-bow-ring', promptId: 'astraeus-bow-ring.jpg', catalogId: 'astraeus-bow-ring', status: 'delivered' }, // Bow dome itself is clear glass, no texture.
    { surface: 'astraeus-forward-hull', promptId: 'astraeus-forward-hull.jpg', catalogId: 'astraeus-forward-hull', status: 'delivered' },
    { surface: 'astraeus-habitat-spokes', promptId: 'astraeus-forward-hull.jpg', catalogId: 'astraeus-forward-hull', status: 'delivered' }, // Shared wrap: same plating graphic as forward hull.
    { surface: 'astraeus-spine', promptId: 'astraeus-forward-hull.jpg', catalogId: 'astraeus-forward-hull', status: 'delivered' }, // Shared wrap: same plating graphic as forward hull.
    { surface: 'astraeus-reactor-frame', promptId: 'astraeus-forward-hull.jpg', catalogId: 'astraeus-forward-hull', status: 'delivered' }, // Shared wrap: same plating graphic as forward hull.
    { surface: 'astraeus-engine-ring', promptId: 'astraeus-forward-hull.jpg', catalogId: 'astraeus-forward-hull', status: 'delivered' }, // Shared wrap: same plating graphic as forward hull.
    { surface: 'astraeus-escort-1', promptId: 'astraeus-forward-hull.jpg', catalogId: 'astraeus-forward-hull', status: 'delivered' }, // Shared wrap: same plating graphic as forward hull.
    { surface: 'astraeus-escort-2', promptId: 'astraeus-forward-hull.jpg', catalogId: 'astraeus-forward-hull', status: 'delivered' }, // Shared wrap: same plating graphic as forward hull.
    { surface: 'astraeus-habitat-ring', promptId: 'astraeus-habitat-ring.jpg', catalogId: 'astraeus-habitat-ring', status: 'delivered' }, // Windows are real glass; wrap leaves their openings.
    { surface: 'astraeus-reactor-core', promptId: 'astraeus-reactor-core.jpg', catalogId: 'astraeus-reactor-core', status: 'delivered' },
    { surface: 'astraeus-exhaust', promptId: 'astraeus-exhaust.jpg', catalogId: 'astraeus-exhaust', status: 'delivered' }, // Blue flame, always.
    { surface: 'astraeus-dome-floor', promptId: 'astraeus-dome-floor.jpg', catalogId: 'astraeus-dome-floor', status: 'delivered' },
    { surface: 'astraeus-dome-wall', promptId: 'astraeus-dome-wall.jpg', catalogId: 'astraeus-dome-wall', status: 'delivered' },
    { surface: 'astraeus-dome-bench', promptId: 'astraeus-dome-bench.jpg', catalogId: 'astraeus-dome-bench', status: 'delivered' },
    { surface: 'astraeus-ring-floor', promptId: 'astraeus-ring-floor.jpg', catalogId: 'astraeus-ring-floor', status: 'delivered' },
    { surface: 'astraeus-ring-wall', promptId: 'astraeus-ring-wall.jpg', catalogId: 'astraeus-ring-wall', status: 'delivered' },
    { surface: 'astraeus-ring-cabin', promptId: 'astraeus-ring-cabin.jpg', catalogId: 'astraeus-ring-cabin', status: 'delivered' },
    { surface: 'astraeus-ring-dining', promptId: 'astraeus-ring-dining.jpg', catalogId: 'astraeus-ring-dining', status: 'delivered' },
    { surface: 'astraeus-ring-quiet', promptId: 'astraeus-ring-quiet.jpg', catalogId: 'astraeus-ring-quiet', status: 'delivered' },
    { surface: 'astraeus-bridge-floor', promptId: 'astraeus-bridge-floor.jpg', catalogId: 'astraeus-bridge-floor', status: 'delivered' },
    { surface: 'astraeus-bridge-wall', promptId: 'astraeus-bridge-wall.jpg', catalogId: 'astraeus-bridge-wall', status: 'delivered' },
    { surface: 'astraeus-bridge-console', promptId: 'astraeus-bridge-console.jpg', catalogId: 'astraeus-bridge-console', status: 'delivered' }, // Console body + see-through glass screen, not a fake interface.
    { surface: 'astraeus-reactor-wall', promptId: 'astraeus-reactor-wall.jpg', catalogId: 'astraeus-reactor-wall', status: 'delivered' },
    { surface: 'astraeus-engine-floor', promptId: 'astraeus-engine-floor.jpg', catalogId: 'astraeus-engine-floor', status: 'delivered' },
    { surface: 'astraeus-hub-wall', promptId: 'astraeus-hub-wall.jpg', catalogId: 'astraeus-hub-wall', status: 'delivered' },
    { surface: 'astraeus-spine-wall', promptId: 'astraeus-spine-wall.jpg', catalogId: 'astraeus-spine-wall', status: 'delivered' },
  ],
  'ixion': [
    { surface: 'ixion-hull', promptId: 'ixion-hull.jpg', catalogId: 'ixion-hull', status: 'delivered' },
    { surface: 'ixion-ring-deck', promptId: 'ixion-ring-deck.jpg', catalogId: 'ixion-ring-deck', status: 'delivered' },
    { surface: 'ixion-pod-1', promptId: 'ixion-pod.jpg', catalogId: 'ixion-pod', status: 'delivered' }, // Shared wrap: one graphic for all four pods.
    { surface: 'ixion-pod-2', promptId: 'ixion-pod.jpg', catalogId: 'ixion-pod', status: 'delivered' }, // Shared wrap: one graphic for all four pods.
    { surface: 'ixion-pod-3', promptId: 'ixion-pod.jpg', catalogId: 'ixion-pod', status: 'delivered' }, // Shared wrap: one graphic for all four pods.
    { surface: 'ixion-pod-4', promptId: 'ixion-pod.jpg', catalogId: 'ixion-pod', status: 'delivered' }, // Shared wrap: one graphic for all four pods.
    { surface: 'ixion-hall-1', promptId: 'ixion-hall.jpg', catalogId: 'ixion-hall', status: 'delivered' }, // Shared wrap: one graphic for all four halls. Windows are real glass; wrap leaves their openings.
    { surface: 'ixion-hall-2', promptId: 'ixion-hall.jpg', catalogId: 'ixion-hall', status: 'delivered' }, // Shared wrap: one graphic for all four halls. Windows are real glass; wrap leaves their openings.
    { surface: 'ixion-hall-3', promptId: 'ixion-hall.jpg', catalogId: 'ixion-hall', status: 'delivered' }, // Shared wrap: one graphic for all four halls. Windows are real glass; wrap leaves their openings.
    { surface: 'ixion-hall-4', promptId: 'ixion-hall.jpg', catalogId: 'ixion-hall', status: 'delivered' }, // Shared wrap: one graphic for all four halls. Windows are real glass; wrap leaves their openings.
    { surface: 'ixion-hollow-wall', promptId: 'ixion-hollow-wall.jpg', catalogId: 'ixion-hollow-wall', status: 'delivered' },
    { surface: 'ixion-belly', promptId: 'ixion-belly.jpg', catalogId: 'ixion-belly', status: 'delivered' },
    { surface: 'ixion-track', promptId: 'ixion-track.jpg', catalogId: 'ixion-track', status: 'delivered' }, // Blue glow arc is a lighting effect, not a texture.
    { surface: 'ixion-cockpit-floor', promptId: 'ixion-cockpit-floor.jpg', catalogId: 'ixion-cockpit-floor', status: 'delivered' },
    { surface: 'ixion-cockpit-wall', promptId: 'ixion-cockpit-wall.jpg', catalogId: 'ixion-cockpit-wall', status: 'delivered' },
    { surface: 'ixion-cockpit-console', promptId: 'ixion-cockpit-console.jpg', catalogId: 'ixion-cockpit-console', status: 'delivered' }, // Console body + see-through glass screen, not a fake interface.
    { surface: 'ixion-hall-floor', promptId: 'ixion-hall-floor.jpg', catalogId: 'ixion-hall-floor', status: 'delivered' },
    { surface: 'ixion-hall-wall', promptId: 'ixion-hall-wall.jpg', catalogId: 'ixion-hall-wall', status: 'delivered' },
    { surface: 'ixion-ring-floor', promptId: 'ixion-ring-floor.jpg', catalogId: 'ixion-ring-floor', status: 'delivered' },
    { surface: 'ixion-ring-wall', promptId: 'ixion-ring-wall.jpg', catalogId: 'ixion-ring-wall', status: 'delivered' },
    { surface: 'ixion-pod-room', promptId: 'ixion-pod-room.jpg', catalogId: 'ixion-pod-room', status: 'delivered' },
    { surface: 'ixion-drive-room', promptId: 'ixion-drive-room.jpg', catalogId: 'ixion-drive-room', status: 'delivered' },
    { surface: 'ixion-hollow-rail', promptId: 'ixion-hollow-rail.jpg', catalogId: 'ixion-hollow-rail', status: 'delivered' },
  ],
  'placeus': [
    { surface: 'placeus-nose', promptId: 'placeus-nose.jpg', catalogId: 'placeus-nose', status: 'delivered' },
    { surface: 'placeus-hull', promptId: 'placeus-hull.jpg', catalogId: 'placeus-hull', status: 'delivered' },
    { surface: 'placeus-gold-disc-top', promptId: 'placeus-gold-disc.jpg', catalogId: 'placeus-gold-disc', status: 'delivered' }, // Shared wrap: one graphic for top and bottom discs.
    { surface: 'placeus-gold-disc-bottom', promptId: 'placeus-gold-disc.jpg', catalogId: 'placeus-gold-disc', status: 'delivered' }, // Shared wrap: one graphic for top and bottom discs.
    { surface: 'placeus-jet-1', promptId: 'placeus-jet.jpg', catalogId: 'placeus-jet', status: 'delivered' }, // Shared wrap: one graphic for all three jets.
    { surface: 'placeus-jet-2', promptId: 'placeus-jet.jpg', catalogId: 'placeus-jet', status: 'delivered' }, // Shared wrap: one graphic for all three jets.
    { surface: 'placeus-jet-3', promptId: 'placeus-jet.jpg', catalogId: 'placeus-jet', status: 'delivered' }, // Shared wrap: one graphic for all three jets.
    { surface: 'placeus-jet-glow', promptId: 'placeus-jet-glow.jpg', catalogId: 'placeus-jet-glow', status: 'delivered' }, // Warm orange, not blue.
    { surface: 'placeus-sensor', promptId: 'placeus-sensor.jpg', catalogId: 'placeus-sensor', status: 'delivered' },
    { surface: 'placeus-antenna', promptId: 'placeus-antenna.jpg', catalogId: 'placeus-antenna', status: 'delivered' },
    { surface: 'placeus-farm-floor', promptId: 'placeus-farm-floor.jpg', catalogId: 'placeus-farm-floor', status: 'delivered' },
    { surface: 'placeus-farm-wall', promptId: 'placeus-farm-wall.jpg', catalogId: 'placeus-farm-wall', status: 'delivered' },
    { surface: 'placeus-farm-tank', promptId: 'placeus-farm-tank.jpg', catalogId: 'placeus-farm-tank', status: 'delivered' },
    { surface: 'placeus-farm-vault', promptId: 'placeus-farm-vault.jpg', catalogId: 'placeus-farm-vault', status: 'delivered' },
    { surface: 'placeus-food-floor', promptId: 'placeus-food-floor.jpg', catalogId: 'placeus-food-floor', status: 'delivered' },
    { surface: 'placeus-food-wall', promptId: 'placeus-food-wall.jpg', catalogId: 'placeus-food-wall', status: 'delivered' },
    { surface: 'placeus-food-table', promptId: 'placeus-food-table.jpg', catalogId: 'placeus-food-table', status: 'delivered' },
    { surface: 'placeus-food-cold', promptId: 'placeus-food-cold.jpg', catalogId: 'placeus-food-cold', status: 'delivered' },
    { surface: 'placeus-med-floor', promptId: 'placeus-med-floor.jpg', catalogId: 'placeus-med-floor', status: 'delivered' },
    { surface: 'placeus-med-wall', promptId: 'placeus-med-wall.jpg', catalogId: 'placeus-med-wall', status: 'delivered' },
    { surface: 'placeus-med-surgical', promptId: 'placeus-med-surgical.jpg', catalogId: 'placeus-med-surgical', status: 'delivered' },
    { surface: 'placeus-med-therapy', promptId: 'placeus-med-therapy.jpg', catalogId: 'placeus-med-therapy', status: 'delivered' },
    { surface: 'placeus-med-console', promptId: 'placeus-med-console.jpg', catalogId: 'placeus-med-console', status: 'delivered' }, // Console body + see-through glass screen, not a fake interface.
    { surface: 'placeus-cockpit-floor', promptId: 'placeus-cockpit-floor.jpg', catalogId: 'placeus-cockpit-floor', status: 'delivered' },
    { surface: 'placeus-cockpit-console', promptId: 'placeus-cockpit-console.jpg', catalogId: 'placeus-cockpit-console', status: 'delivered' }, // Console body + see-through glass screen, not a fake interface.
    { surface: 'placeus-engine-wall', promptId: 'placeus-engine-wall.jpg', catalogId: 'placeus-engine-wall', status: 'delivered' },
    { surface: 'placeus-pod-room', promptId: 'placeus-pod-room.jpg', catalogId: 'placeus-pod-room', status: 'delivered' },
  ],
};

/** The catalog texture id for a ship surface, or null when the
 *  surface is real glass (no wrap) or unknown. */
export function shipWrapTextureId(ship, surface) {
  const rows = SHIP_WRAP_PLAN[ship] || [];
  const row = rows.find((r) => r.surface === surface);
  return row ? row.catalogId : null;
}

/** Every wrapped surface id for a ship. */
export function shipWrapSurfaces(ship) {
  return (SHIP_WRAP_PLAN[ship] || []).map((r) => r.surface);
}

/** Surfaces in the plan whose catalog entry is missing — the
 *  ship equivalent of missingGraphics(). Takes the catalog's
 *  textureById so this module stays decoupled from it. */
export function missingShipGraphics(textureById) {
  const missing = [];
  for (const [ship, rows] of Object.entries(SHIP_WRAP_PLAN)) {
    for (const row of rows) {
      if (!textureById(row.catalogId)) missing.push(`${ship}:${row.surface}`);
    }
  }
  return missing;
}
