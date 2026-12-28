// Discovery rings (Merlin, Dec 28 2026): "portals spread map
// all programs wrapped accordingly skip covered; infinite land
// further out more find. Rings discovery. Portals every
// direction."
//
// Every realm program not already standing on the plaza gets a
// wrapped portal out on the infinite land, in concentric
// discovery rings around the tower — every direction, further
// out ring by ring, so travelling outward keeps finding more.
// Programs stay in god-section order around each ring, so a
// direction is a neighbourhood. Pure + testable; the scene
// (DiscoveryRings.jsx) only places what this says.

// Already on the plaza / covered — never duplicated out here.
export const COVERED_SLUGS = Object.freeze(new Set([
  'excalibur', 'miles-vault', 'hub', 'hamunaptra', 'ice-dragon',
  'middle-earth', 'request-billboard', 'hermes', 'store',
  'colosseum', 'saber-forge', 'skyscraper', 'vortex',
  'underworld', // Abyssal Gate warp on the plaza
]));

// Derived placement numbers (Merlin to ratify): first ring
// clears the plaza plots/node towers (~850 m diagonal), rings
// step outward, portals spaced along the arc so each stands
// alone to be found.
export const PROVINCE_SLUGS = Object.freeze(new Set([
  'alberta', 'british-columbia', 'british-columbia-true', 'manitoba',
  'new-brunswick', 'newfoundland-labrador', 'northwest-territories',
  'nova-scotia', 'nunavut', 'ontario', 'prince-edward-island',
  'quebec', 'saskatchewan', 'yukon',
]));

export const DISCOVERY_RING_START_M = 1100;
export const DISCOVERY_RING_STEP_M = 450;
export const DISCOVERY_ARC_SPACING_M = 260;
export const DISCOVERY_PORTAL_RADIUS_M = 14;

export function discoveryPlacements(floors) {
  const queue = (floors || []).filter((f) => f && !COVERED_SLUGS.has(f.slug));
  const out = [];
  let ring = 0;
  while (queue.length) {
    const radius = DISCOVERY_RING_START_M + ring * DISCOVERY_RING_STEP_M;
    const capacity = Math.max(8, Math.floor((2 * Math.PI * radius) / DISCOVERY_ARC_SPACING_M));
    const batch = queue.splice(0, capacity);
    // Alternate rings offset half a step so portals never line
    // up radially — every direction keeps finding new ones.
    const offset = ring % 2 ? Math.PI / capacity : 0;
    batch.forEach((f, i) => {
      const angle = offset + (i / batch.length) * Math.PI * 2;
      out.push({
        slug: f.slug,
        route: f.route || `/${f.slug}`,
        name: f.name || f.slug,
        god: f.god || 'Utilities',
        accent: f.accent || '#7ee0ff',
        // Wrapped accordingly: own catalog graphic first;
        // provinces wear the Canada flag; the few realms with
        // no catalog art yet wear their god-section sun graphic
        // (honest fallback, same as their realm floor).
        wrap: (f.graphics && (f.graphics.centre || f.graphics.ground || f.graphics.sky))
          || (PROVINCE_SLUGS.has(f.slug) ? '/flags/canada.png' : null)
          || (f.sun && f.sun.file) || null,
        ring,
        radius,
        angle,
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius,
      });
    });
    ring += 1;
  }
  return out;
}
