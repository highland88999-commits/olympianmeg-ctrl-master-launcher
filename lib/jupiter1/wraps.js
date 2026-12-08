// lib/jupiter1/wraps.js — the Jupiter 1 wrap plan (Merlin, Dec 8, 2026).
//
// One row per Jupiter 1 surface (104 rows from the Graphics Muse's filled
// map, jupiter1-graphics-map.csv): which catalog texture dresses it. Shared
// wraps point several surfaces at the same catalog id — the graphic is
// registered once and wired to each surface id in the map.
//
// The helium tank's glass is CLEAR GLASS and never gets a texture:
// jupiter1-rig-tank-<plot> rows point at jupiter1-rig-tank-glow, the light
// INSIDE the tank (same rule as the Blade Runner memory orb). The sun,
// starfield, rig + station beacons, beacon masts, plot marker spheres,
// orb button faces, thrust orbs and the fullness bar fill have NO row here
// and never get a texture.
//
// type: '3d' (loaded by useJupiter1WrapTextures for the R3F scene) or
// 'menu' (a DOM background, read through texturePath() — never loaded
// into the 3D scene). The glow (emissive + scrolling, Mars 2 style)
// lands with the parallel build round (glow/collect-all/resource-swap/CSS);
// this module only maps surfaces to catalog textures.

export const JUPITER1_WRAP_PLAN = [
  { surface: 'jupiter1-planet', promptId: 'jupiter1-planet-bands.jpg', catalogId: 'jupiter1-planet-bands', zip: 'jupiter1-planet.zip', type: '3d', status: 'delivered' }, // The giant banded sphere below the whole world (radius 400). Replaces the procedural canvas bands; the Great Red Spot oval is part of the graphic.
  { surface: 'jupiter1-cloud-1', promptId: 'jupiter1-clouds.jpg', catalogId: 'jupiter1-clouds', zip: 'jupiter1-planet.zip', type: '3d', status: 'delivered' }, // Shared wrap: same cloud graphic on all three rings; the build tints it per ring.
  { surface: 'jupiter1-cloud-2', promptId: 'jupiter1-clouds.jpg', catalogId: 'jupiter1-clouds', zip: 'jupiter1-planet.zip', type: '3d', status: 'delivered' }, // Shared wrap: same cloud graphic on all three rings; the build tints it per ring.
  { surface: 'jupiter1-cloud-3', promptId: 'jupiter1-clouds.jpg', catalogId: 'jupiter1-clouds', zip: 'jupiter1-planet.zip', type: '3d', status: 'delivered' }, // Shared wrap: same cloud graphic on all three rings; the build tints it per ring.
  { surface: 'jupiter1-moon-europa', promptId: 'jupiter1-moon-europa.jpg', catalogId: 'jupiter1-moon-europa', zip: 'jupiter1-planet.zip', type: '3d', status: 'delivered' }, // Europa, the ice moon (radius 7).
  { surface: 'jupiter1-moon-ganymede', promptId: 'jupiter1-moon-ganymede.jpg', catalogId: 'jupiter1-moon-ganymede', zip: 'jupiter1-planet.zip', type: '3d', status: 'delivered' }, // Ganymede, the grey-green moon (radius 10).
  { surface: 'jupiter1-moon-io', promptId: 'jupiter1-moon-io.jpg', catalogId: 'jupiter1-moon-io', zip: 'jupiter1-planet.zip', type: '3d', status: 'delivered' }, // Io, the sulphur moon (radius 6).
  { surface: 'jupiter1-station-ring-great-red-spot', promptId: 'jupiter1-station-ring-great-red-spot.jpg', catalogId: 'jupiter1-station-ring-great-red-spot', zip: 'jupiter1-stations.zip', type: '3d', status: 'delivered' }, // Great Red Spot station ring (torus radius 14). Glows and scrolls; the graphic is the map AND the glow.
  { surface: 'jupiter1-station-deck-great-red-spot', promptId: 'jupiter1-station-deck.jpg', catalogId: 'jupiter1-station-deck', zip: 'jupiter1-stations.zip', type: '3d', status: 'delivered' }, // Shared wrap: same deck plate on all four stations.
  { surface: 'jupiter1-station-ring-europa-approach', promptId: 'jupiter1-station-ring-europa-approach.jpg', catalogId: 'jupiter1-station-ring-europa-approach', zip: 'jupiter1-stations.zip', type: '3d', status: 'delivered' }, // Europa Approach station ring (torus radius 14). Glows and scrolls; the graphic is the map AND the glow.
  { surface: 'jupiter1-station-deck-europa-approach', promptId: 'jupiter1-station-deck.jpg', catalogId: 'jupiter1-station-deck', zip: 'jupiter1-stations.zip', type: '3d', status: 'delivered' }, // Shared wrap: same deck plate on all four stations.
  { surface: 'jupiter1-station-ring-ganymede-approach', promptId: 'jupiter1-station-ring-ganymede-approach.jpg', catalogId: 'jupiter1-station-ring-ganymede-approach', zip: 'jupiter1-stations.zip', type: '3d', status: 'delivered' }, // Ganymede Approach station ring (torus radius 14). Glows and scrolls; the graphic is the map AND the glow.
  { surface: 'jupiter1-station-deck-ganymede-approach', promptId: 'jupiter1-station-deck.jpg', catalogId: 'jupiter1-station-deck', zip: 'jupiter1-stations.zip', type: '3d', status: 'delivered' }, // Shared wrap: same deck plate on all four stations.
  { surface: 'jupiter1-station-ring-io-approach', promptId: 'jupiter1-station-ring-io-approach.jpg', catalogId: 'jupiter1-station-ring-io-approach', zip: 'jupiter1-stations.zip', type: '3d', status: 'delivered' }, // Io Approach station ring (torus radius 14). Glows and scrolls; the graphic is the map AND the glow.
  { surface: 'jupiter1-station-deck-io-approach', promptId: 'jupiter1-station-deck.jpg', catalogId: 'jupiter1-station-deck', zip: 'jupiter1-stations.zip', type: '3d', status: 'delivered' }, // Shared wrap: same deck plate on all four stations.
  { surface: 'jupiter1-plot-ring-helium-great-red-spot-1', promptId: 'jupiter1-plot-ring-great-red-spot.jpg', catalogId: 'jupiter1-plot-ring-great-red-spot', zip: 'jupiter1-plots.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Great Red Spot plot ring on all three plots in the area. Unclaimed plot frame; glows and scrolls.
  { surface: 'jupiter1-plot-ring-helium-great-red-spot-2', promptId: 'jupiter1-plot-ring-great-red-spot.jpg', catalogId: 'jupiter1-plot-ring-great-red-spot', zip: 'jupiter1-plots.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Great Red Spot plot ring on all three plots in the area. Unclaimed plot frame; glows and scrolls.
  { surface: 'jupiter1-plot-ring-helium-great-red-spot-3', promptId: 'jupiter1-plot-ring-great-red-spot.jpg', catalogId: 'jupiter1-plot-ring-great-red-spot', zip: 'jupiter1-plots.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Great Red Spot plot ring on all three plots in the area. Unclaimed plot frame; glows and scrolls.
  { surface: 'jupiter1-plot-ring-helium-europa-approach-1', promptId: 'jupiter1-plot-ring-europa-approach.jpg', catalogId: 'jupiter1-plot-ring-europa-approach', zip: 'jupiter1-plots.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Europa Approach plot ring on all three plots in the area. Unclaimed plot frame; glows and scrolls.
  { surface: 'jupiter1-plot-ring-helium-europa-approach-2', promptId: 'jupiter1-plot-ring-europa-approach.jpg', catalogId: 'jupiter1-plot-ring-europa-approach', zip: 'jupiter1-plots.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Europa Approach plot ring on all three plots in the area. Unclaimed plot frame; glows and scrolls.
  { surface: 'jupiter1-plot-ring-helium-europa-approach-3', promptId: 'jupiter1-plot-ring-europa-approach.jpg', catalogId: 'jupiter1-plot-ring-europa-approach', zip: 'jupiter1-plots.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Europa Approach plot ring on all three plots in the area. Unclaimed plot frame; glows and scrolls.
  { surface: 'jupiter1-plot-ring-helium-ganymede-approach-1', promptId: 'jupiter1-plot-ring-ganymede-approach.jpg', catalogId: 'jupiter1-plot-ring-ganymede-approach', zip: 'jupiter1-plots.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Ganymede Approach plot ring on all three plots in the area. Unclaimed plot frame; glows and scrolls.
  { surface: 'jupiter1-plot-ring-helium-ganymede-approach-2', promptId: 'jupiter1-plot-ring-ganymede-approach.jpg', catalogId: 'jupiter1-plot-ring-ganymede-approach', zip: 'jupiter1-plots.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Ganymede Approach plot ring on all three plots in the area. Unclaimed plot frame; glows and scrolls.
  { surface: 'jupiter1-plot-ring-helium-ganymede-approach-3', promptId: 'jupiter1-plot-ring-ganymede-approach.jpg', catalogId: 'jupiter1-plot-ring-ganymede-approach', zip: 'jupiter1-plots.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Ganymede Approach plot ring on all three plots in the area. Unclaimed plot frame; glows and scrolls.
  { surface: 'jupiter1-plot-ring-helium-io-approach-1', promptId: 'jupiter1-plot-ring-io-approach.jpg', catalogId: 'jupiter1-plot-ring-io-approach', zip: 'jupiter1-plots.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Io Approach plot ring on all three plots in the area. Unclaimed plot frame; glows and scrolls.
  { surface: 'jupiter1-plot-ring-helium-io-approach-2', promptId: 'jupiter1-plot-ring-io-approach.jpg', catalogId: 'jupiter1-plot-ring-io-approach', zip: 'jupiter1-plots.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Io Approach plot ring on all three plots in the area. Unclaimed plot frame; glows and scrolls.
  { surface: 'jupiter1-plot-ring-helium-io-approach-3', promptId: 'jupiter1-plot-ring-io-approach.jpg', catalogId: 'jupiter1-plot-ring-io-approach', zip: 'jupiter1-plots.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Io Approach plot ring on all three plots in the area. Unclaimed plot frame; glows and scrolls.
  { surface: 'jupiter1-rig-platform-helium-great-red-spot-1', promptId: 'jupiter1-rig-platform.jpg', catalogId: 'jupiter1-rig-platform', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same deck plate on all twelve rigs. Tiers share the graphic; the rig grows, the wrap scales.
  { surface: 'jupiter1-rig-border-helium-great-red-spot-1', promptId: 'jupiter1-rig-border-great-red-spot.jpg', catalogId: 'jupiter1-rig-border-great-red-spot', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Great Red Spot border on all three rigs in the area. The rig\'s own graphic; glows and scrolls, helium-pale core.
  { surface: 'jupiter1-rig-scoop-helium-great-red-spot-1', promptId: 'jupiter1-rig-scoop.jpg', catalogId: 'jupiter1-rig-scoop', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same scoop on all twelve rigs.
  { surface: 'jupiter1-rig-tank-helium-great-red-spot-1', promptId: 'jupiter1-rig-tank-glow.jpg', catalogId: 'jupiter1-rig-tank-glow', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same tank glow on all twelve rigs. The tank is clear glass; the graphic is the light inside it.
  { surface: 'jupiter1-rig-platform-helium-great-red-spot-2', promptId: 'jupiter1-rig-platform.jpg', catalogId: 'jupiter1-rig-platform', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same deck plate on all twelve rigs. Tiers share the graphic; the rig grows, the wrap scales.
  { surface: 'jupiter1-rig-border-helium-great-red-spot-2', promptId: 'jupiter1-rig-border-great-red-spot.jpg', catalogId: 'jupiter1-rig-border-great-red-spot', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Great Red Spot border on all three rigs in the area. The rig\'s own graphic; glows and scrolls, helium-pale core.
  { surface: 'jupiter1-rig-scoop-helium-great-red-spot-2', promptId: 'jupiter1-rig-scoop.jpg', catalogId: 'jupiter1-rig-scoop', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same scoop on all twelve rigs.
  { surface: 'jupiter1-rig-tank-helium-great-red-spot-2', promptId: 'jupiter1-rig-tank-glow.jpg', catalogId: 'jupiter1-rig-tank-glow', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same tank glow on all twelve rigs. The tank is clear glass; the graphic is the light inside it.
  { surface: 'jupiter1-rig-platform-helium-great-red-spot-3', promptId: 'jupiter1-rig-platform.jpg', catalogId: 'jupiter1-rig-platform', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same deck plate on all twelve rigs. Tiers share the graphic; the rig grows, the wrap scales.
  { surface: 'jupiter1-rig-border-helium-great-red-spot-3', promptId: 'jupiter1-rig-border-great-red-spot.jpg', catalogId: 'jupiter1-rig-border-great-red-spot', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Great Red Spot border on all three rigs in the area. The rig\'s own graphic; glows and scrolls, helium-pale core.
  { surface: 'jupiter1-rig-scoop-helium-great-red-spot-3', promptId: 'jupiter1-rig-scoop.jpg', catalogId: 'jupiter1-rig-scoop', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same scoop on all twelve rigs.
  { surface: 'jupiter1-rig-tank-helium-great-red-spot-3', promptId: 'jupiter1-rig-tank-glow.jpg', catalogId: 'jupiter1-rig-tank-glow', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same tank glow on all twelve rigs. The tank is clear glass; the graphic is the light inside it.
  { surface: 'jupiter1-rig-platform-helium-europa-approach-1', promptId: 'jupiter1-rig-platform.jpg', catalogId: 'jupiter1-rig-platform', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same deck plate on all twelve rigs. Tiers share the graphic; the rig grows, the wrap scales.
  { surface: 'jupiter1-rig-border-helium-europa-approach-1', promptId: 'jupiter1-rig-border-europa-approach.jpg', catalogId: 'jupiter1-rig-border-europa-approach', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Europa Approach border on all three rigs in the area. The rig\'s own graphic; glows and scrolls, helium-pale core.
  { surface: 'jupiter1-rig-scoop-helium-europa-approach-1', promptId: 'jupiter1-rig-scoop.jpg', catalogId: 'jupiter1-rig-scoop', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same scoop on all twelve rigs.
  { surface: 'jupiter1-rig-tank-helium-europa-approach-1', promptId: 'jupiter1-rig-tank-glow.jpg', catalogId: 'jupiter1-rig-tank-glow', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same tank glow on all twelve rigs. The tank is clear glass; the graphic is the light inside it.
  { surface: 'jupiter1-rig-platform-helium-europa-approach-2', promptId: 'jupiter1-rig-platform.jpg', catalogId: 'jupiter1-rig-platform', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same deck plate on all twelve rigs. Tiers share the graphic; the rig grows, the wrap scales.
  { surface: 'jupiter1-rig-border-helium-europa-approach-2', promptId: 'jupiter1-rig-border-europa-approach.jpg', catalogId: 'jupiter1-rig-border-europa-approach', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Europa Approach border on all three rigs in the area. The rig\'s own graphic; glows and scrolls, helium-pale core.
  { surface: 'jupiter1-rig-scoop-helium-europa-approach-2', promptId: 'jupiter1-rig-scoop.jpg', catalogId: 'jupiter1-rig-scoop', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same scoop on all twelve rigs.
  { surface: 'jupiter1-rig-tank-helium-europa-approach-2', promptId: 'jupiter1-rig-tank-glow.jpg', catalogId: 'jupiter1-rig-tank-glow', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same tank glow on all twelve rigs. The tank is clear glass; the graphic is the light inside it.
  { surface: 'jupiter1-rig-platform-helium-europa-approach-3', promptId: 'jupiter1-rig-platform.jpg', catalogId: 'jupiter1-rig-platform', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same deck plate on all twelve rigs. Tiers share the graphic; the rig grows, the wrap scales.
  { surface: 'jupiter1-rig-border-helium-europa-approach-3', promptId: 'jupiter1-rig-border-europa-approach.jpg', catalogId: 'jupiter1-rig-border-europa-approach', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Europa Approach border on all three rigs in the area. The rig\'s own graphic; glows and scrolls, helium-pale core.
  { surface: 'jupiter1-rig-scoop-helium-europa-approach-3', promptId: 'jupiter1-rig-scoop.jpg', catalogId: 'jupiter1-rig-scoop', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same scoop on all twelve rigs.
  { surface: 'jupiter1-rig-tank-helium-europa-approach-3', promptId: 'jupiter1-rig-tank-glow.jpg', catalogId: 'jupiter1-rig-tank-glow', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same tank glow on all twelve rigs. The tank is clear glass; the graphic is the light inside it.
  { surface: 'jupiter1-rig-platform-helium-ganymede-approach-1', promptId: 'jupiter1-rig-platform.jpg', catalogId: 'jupiter1-rig-platform', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same deck plate on all twelve rigs. Tiers share the graphic; the rig grows, the wrap scales.
  { surface: 'jupiter1-rig-border-helium-ganymede-approach-1', promptId: 'jupiter1-rig-border-ganymede-approach.jpg', catalogId: 'jupiter1-rig-border-ganymede-approach', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Ganymede Approach border on all three rigs in the area. The rig\'s own graphic; glows and scrolls, helium-pale core.
  { surface: 'jupiter1-rig-scoop-helium-ganymede-approach-1', promptId: 'jupiter1-rig-scoop.jpg', catalogId: 'jupiter1-rig-scoop', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same scoop on all twelve rigs.
  { surface: 'jupiter1-rig-tank-helium-ganymede-approach-1', promptId: 'jupiter1-rig-tank-glow.jpg', catalogId: 'jupiter1-rig-tank-glow', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same tank glow on all twelve rigs. The tank is clear glass; the graphic is the light inside it.
  { surface: 'jupiter1-rig-platform-helium-ganymede-approach-2', promptId: 'jupiter1-rig-platform.jpg', catalogId: 'jupiter1-rig-platform', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same deck plate on all twelve rigs. Tiers share the graphic; the rig grows, the wrap scales.
  { surface: 'jupiter1-rig-border-helium-ganymede-approach-2', promptId: 'jupiter1-rig-border-ganymede-approach.jpg', catalogId: 'jupiter1-rig-border-ganymede-approach', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Ganymede Approach border on all three rigs in the area. The rig\'s own graphic; glows and scrolls, helium-pale core.
  { surface: 'jupiter1-rig-scoop-helium-ganymede-approach-2', promptId: 'jupiter1-rig-scoop.jpg', catalogId: 'jupiter1-rig-scoop', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same scoop on all twelve rigs.
  { surface: 'jupiter1-rig-tank-helium-ganymede-approach-2', promptId: 'jupiter1-rig-tank-glow.jpg', catalogId: 'jupiter1-rig-tank-glow', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same tank glow on all twelve rigs. The tank is clear glass; the graphic is the light inside it.
  { surface: 'jupiter1-rig-platform-helium-ganymede-approach-3', promptId: 'jupiter1-rig-platform.jpg', catalogId: 'jupiter1-rig-platform', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same deck plate on all twelve rigs. Tiers share the graphic; the rig grows, the wrap scales.
  { surface: 'jupiter1-rig-border-helium-ganymede-approach-3', promptId: 'jupiter1-rig-border-ganymede-approach.jpg', catalogId: 'jupiter1-rig-border-ganymede-approach', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Ganymede Approach border on all three rigs in the area. The rig\'s own graphic; glows and scrolls, helium-pale core.
  { surface: 'jupiter1-rig-scoop-helium-ganymede-approach-3', promptId: 'jupiter1-rig-scoop.jpg', catalogId: 'jupiter1-rig-scoop', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same scoop on all twelve rigs.
  { surface: 'jupiter1-rig-tank-helium-ganymede-approach-3', promptId: 'jupiter1-rig-tank-glow.jpg', catalogId: 'jupiter1-rig-tank-glow', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same tank glow on all twelve rigs. The tank is clear glass; the graphic is the light inside it.
  { surface: 'jupiter1-rig-platform-helium-io-approach-1', promptId: 'jupiter1-rig-platform.jpg', catalogId: 'jupiter1-rig-platform', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same deck plate on all twelve rigs. Tiers share the graphic; the rig grows, the wrap scales.
  { surface: 'jupiter1-rig-border-helium-io-approach-1', promptId: 'jupiter1-rig-border-io-approach.jpg', catalogId: 'jupiter1-rig-border-io-approach', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Io Approach border on all three rigs in the area. The rig\'s own graphic; glows and scrolls, helium-pale core.
  { surface: 'jupiter1-rig-scoop-helium-io-approach-1', promptId: 'jupiter1-rig-scoop.jpg', catalogId: 'jupiter1-rig-scoop', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same scoop on all twelve rigs.
  { surface: 'jupiter1-rig-tank-helium-io-approach-1', promptId: 'jupiter1-rig-tank-glow.jpg', catalogId: 'jupiter1-rig-tank-glow', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same tank glow on all twelve rigs. The tank is clear glass; the graphic is the light inside it.
  { surface: 'jupiter1-rig-platform-helium-io-approach-2', promptId: 'jupiter1-rig-platform.jpg', catalogId: 'jupiter1-rig-platform', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same deck plate on all twelve rigs. Tiers share the graphic; the rig grows, the wrap scales.
  { surface: 'jupiter1-rig-border-helium-io-approach-2', promptId: 'jupiter1-rig-border-io-approach.jpg', catalogId: 'jupiter1-rig-border-io-approach', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Io Approach border on all three rigs in the area. The rig\'s own graphic; glows and scrolls, helium-pale core.
  { surface: 'jupiter1-rig-scoop-helium-io-approach-2', promptId: 'jupiter1-rig-scoop.jpg', catalogId: 'jupiter1-rig-scoop', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same scoop on all twelve rigs.
  { surface: 'jupiter1-rig-tank-helium-io-approach-2', promptId: 'jupiter1-rig-tank-glow.jpg', catalogId: 'jupiter1-rig-tank-glow', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same tank glow on all twelve rigs. The tank is clear glass; the graphic is the light inside it.
  { surface: 'jupiter1-rig-platform-helium-io-approach-3', promptId: 'jupiter1-rig-platform.jpg', catalogId: 'jupiter1-rig-platform', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same deck plate on all twelve rigs. Tiers share the graphic; the rig grows, the wrap scales.
  { surface: 'jupiter1-rig-border-helium-io-approach-3', promptId: 'jupiter1-rig-border-io-approach.jpg', catalogId: 'jupiter1-rig-border-io-approach', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same Io Approach border on all three rigs in the area. The rig\'s own graphic; glows and scrolls, helium-pale core.
  { surface: 'jupiter1-rig-scoop-helium-io-approach-3', promptId: 'jupiter1-rig-scoop.jpg', catalogId: 'jupiter1-rig-scoop', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same scoop on all twelve rigs.
  { surface: 'jupiter1-rig-tank-helium-io-approach-3', promptId: 'jupiter1-rig-tank-glow.jpg', catalogId: 'jupiter1-rig-tank-glow', zip: 'jupiter1-rigs.zip', type: '3d', status: 'delivered' }, // Shared wrap: same tank glow on all twelve rigs. The tank is clear glass; the graphic is the light inside it.
  { surface: 'jupiter1-crewdeck-hab-crew-deck-1', promptId: 'jupiter1-crewdeck-hab.jpg', catalogId: 'jupiter1-crewdeck-hab', zip: 'jupiter1-crewdeck.zip', type: '3d', status: 'delivered' }, // Shared wrap: same hab shell on all four crew decks. Amber windows glow.
  { surface: 'jupiter1-crewdeck-roof-crew-deck-1', promptId: 'jupiter1-crewdeck-roof.jpg', catalogId: 'jupiter1-crewdeck-roof', zip: 'jupiter1-crewdeck.zip', type: '3d', status: 'delivered' }, // Shared wrap: same roof cap on all four crew decks.
  { surface: 'jupiter1-crewdeck-ring-crew-deck-1', promptId: 'jupiter1-crewdeck-ring.jpg', catalogId: 'jupiter1-crewdeck-ring', zip: 'jupiter1-crewdeck.zip', type: '3d', status: 'delivered' }, // Shared wrap: same base ring on all four crew decks.
  { surface: 'jupiter1-crewdeck-hab-crew-deck-2', promptId: 'jupiter1-crewdeck-hab.jpg', catalogId: 'jupiter1-crewdeck-hab', zip: 'jupiter1-crewdeck.zip', type: '3d', status: 'delivered' }, // Shared wrap: same hab shell on all four crew decks. Amber windows glow.
  { surface: 'jupiter1-crewdeck-roof-crew-deck-2', promptId: 'jupiter1-crewdeck-roof.jpg', catalogId: 'jupiter1-crewdeck-roof', zip: 'jupiter1-crewdeck.zip', type: '3d', status: 'delivered' }, // Shared wrap: same roof cap on all four crew decks.
  { surface: 'jupiter1-crewdeck-ring-crew-deck-2', promptId: 'jupiter1-crewdeck-ring.jpg', catalogId: 'jupiter1-crewdeck-ring', zip: 'jupiter1-crewdeck.zip', type: '3d', status: 'delivered' }, // Shared wrap: same base ring on all four crew decks.
  { surface: 'jupiter1-crewdeck-hab-crew-deck-3', promptId: 'jupiter1-crewdeck-hab.jpg', catalogId: 'jupiter1-crewdeck-hab', zip: 'jupiter1-crewdeck.zip', type: '3d', status: 'delivered' }, // Shared wrap: same hab shell on all four crew decks. Amber windows glow.
  { surface: 'jupiter1-crewdeck-roof-crew-deck-3', promptId: 'jupiter1-crewdeck-roof.jpg', catalogId: 'jupiter1-crewdeck-roof', zip: 'jupiter1-crewdeck.zip', type: '3d', status: 'delivered' }, // Shared wrap: same roof cap on all four crew decks.
  { surface: 'jupiter1-crewdeck-ring-crew-deck-3', promptId: 'jupiter1-crewdeck-ring.jpg', catalogId: 'jupiter1-crewdeck-ring', zip: 'jupiter1-crewdeck.zip', type: '3d', status: 'delivered' }, // Shared wrap: same base ring on all four crew decks.
  { surface: 'jupiter1-crewdeck-hab-crew-deck-4', promptId: 'jupiter1-crewdeck-hab.jpg', catalogId: 'jupiter1-crewdeck-hab', zip: 'jupiter1-crewdeck.zip', type: '3d', status: 'delivered' }, // Shared wrap: same hab shell on all four crew decks. Amber windows glow.
  { surface: 'jupiter1-crewdeck-roof-crew-deck-4', promptId: 'jupiter1-crewdeck-roof.jpg', catalogId: 'jupiter1-crewdeck-roof', zip: 'jupiter1-crewdeck.zip', type: '3d', status: 'delivered' }, // Shared wrap: same roof cap on all four crew decks.
  { surface: 'jupiter1-crewdeck-ring-crew-deck-4', promptId: 'jupiter1-crewdeck-ring.jpg', catalogId: 'jupiter1-crewdeck-ring', zip: 'jupiter1-crewdeck.zip', type: '3d', status: 'delivered' }, // Shared wrap: same base ring on all four crew decks.
  { surface: 'jupiter1-depot-tank-depot-1', promptId: 'jupiter1-depot-tank.jpg', catalogId: 'jupiter1-depot-tank', zip: 'jupiter1-depot.zip', type: '3d', status: 'delivered' }, // Shared wrap: same brass tank on both depots.
  { surface: 'jupiter1-depot-dome-depot-1', promptId: 'jupiter1-depot-tank.jpg', catalogId: 'jupiter1-depot-tank', zip: 'jupiter1-depot.zip', type: '3d', status: 'delivered' }, // Shared wrap: the dome wears the same brass as the tank.
  { surface: 'jupiter1-depot-ring-depot-1', promptId: 'jupiter1-depot-ring.jpg', catalogId: 'jupiter1-depot-ring', zip: 'jupiter1-depot.zip', type: '3d', status: 'delivered' }, // Shared wrap: same gold ring on both depots.
  { surface: 'jupiter1-depot-tank-depot-2', promptId: 'jupiter1-depot-tank.jpg', catalogId: 'jupiter1-depot-tank', zip: 'jupiter1-depot.zip', type: '3d', status: 'delivered' }, // Shared wrap: same brass tank on both depots.
  { surface: 'jupiter1-depot-dome-depot-2', promptId: 'jupiter1-depot-tank.jpg', catalogId: 'jupiter1-depot-tank', zip: 'jupiter1-depot.zip', type: '3d', status: 'delivered' }, // Shared wrap: the dome wears the same brass as the tank.
  { surface: 'jupiter1-depot-ring-depot-2', promptId: 'jupiter1-depot-ring.jpg', catalogId: 'jupiter1-depot-ring', zip: 'jupiter1-depot.zip', type: '3d', status: 'delivered' }, // Shared wrap: same gold ring on both depots.
  { surface: 'jupiter1-menu-panel', promptId: 'jupiter1-menu-panel.jpg', catalogId: 'jupiter1-menu-panel', zip: 'jupiter1-menu.zip', type: 'menu', status: 'delivered' }, // BUILD MODE panel sheet (width 264, top 64, right 10). Flat background; no words in the graphic.
  { surface: 'jupiter1-menu-callout', promptId: 'jupiter1-menu-callout.jpg', catalogId: 'jupiter1-menu-callout', zip: 'jupiter1-menu.zip', type: 'menu', status: 'delivered' }, // START HERE callout box inside the panel. Flat background; no words in the graphic.
  { surface: 'jupiter1-menu-card', promptId: 'jupiter1-menu-card.jpg', catalogId: 'jupiter1-menu-card', zip: 'jupiter1-menu.zip', type: 'menu', status: 'delivered' }, // Shared wrap: same card background on every building row in YOUR BUILDINGS. Flat background; no words in the graphic.
  { surface: 'jupiter1-menu-collapsed', promptId: 'jupiter1-menu-collapsed.jpg', catalogId: 'jupiter1-menu-collapsed', zip: 'jupiter1-menu.zip', type: 'menu', status: 'delivered' }, // Collapsed panel pill (top 64, right 10). Flat background; no words in the graphic.
  { surface: 'jupiter1-menu-speed', promptId: 'jupiter1-menu-speed.jpg', catalogId: 'jupiter1-menu-speed', zip: 'jupiter1-menu.zip', type: 'menu', status: 'delivered' }, // Speed pill, top left (top 12, left 12). Flat background; no words in the graphic.
  { surface: 'jupiter1-menu-infobar', promptId: 'jupiter1-menu-infobar.jpg', catalogId: 'jupiter1-menu-infobar', zip: 'jupiter1-menu.zip', type: 'menu', status: 'delivered' }, // Title and leave-hub gate bar, top left (top 12, left 140). Flat background; no words in the graphic.
  { surface: 'jupiter1-menu-toast', promptId: 'jupiter1-menu-toast.jpg', catalogId: 'jupiter1-menu-toast', zip: 'jupiter1-menu.zip', type: 'menu', status: 'delivered' }, // Notice toast, bottom centre. Flat background; no words in the graphic.
  { surface: 'jupiter1-menu-chip', promptId: 'jupiter1-menu-chip.jpg', catalogId: 'jupiter1-menu-chip', zip: 'jupiter1-menu.zip', type: 'menu', status: 'delivered' }, // Rig count chip, bottom left (shown when build mode is off). Flat background; no words in the graphic.
  { surface: 'jupiter1-menu-stick', promptId: 'jupiter1-menu-stick.jpg', catalogId: 'jupiter1-menu-stick', zip: 'jupiter1-menu.zip', type: 'menu', status: 'delivered' }, // Fly stick base disc, bottom left (112 px). A control pad, not a button; flat and dark.
  { surface: 'jupiter1-menu-swap-from', promptId: 'jupiter1-menu-swap.jpg', catalogId: 'jupiter1-menu-swap', zip: 'jupiter1-menu.zip', type: 'menu', status: 'delivered' }, // Shared wrap: same dropdown background on the resource-swap FROM field. Flat background; no words in the graphic.
  { surface: 'jupiter1-menu-swap-to', promptId: 'jupiter1-menu-swap.jpg', catalogId: 'jupiter1-menu-swap', zip: 'jupiter1-menu.zip', type: 'menu', status: 'delivered' }, // Shared wrap: same dropdown background on the resource-swap TO field. Flat background; no words in the graphic.
];

/** The catalog texture id for a Jupiter 1 surface, or null when the
 *  surface is real glass (no wrap) or unknown. */
export function jupiter1WrapTextureId(surface) {
  const row = JUPITER1_WRAP_PLAN.find((r) => r.surface === surface);
  return row ? row.catalogId : null;
}

/** Every wrapped surface id (104). */
export function jupiter1WrapSurfaces() {
  return JUPITER1_WRAP_PLAN.map((r) => r.surface);
}

/** Every wrapped 3D surface id (93) — the ones the R3F scene loads. */
export function jupiter1Wrap3DSurfaces() {
  return JUPITER1_WRAP_PLAN.filter((r) => r.type === '3d').map((r) => r.surface);
}

/** Every wrapped menu surface id (11) — DOM backgrounds. */
export function jupiter1WrapMenuSurfaces() {
  return JUPITER1_WRAP_PLAN.filter((r) => r.type === 'menu').map((r) => r.surface);
}

/** Surfaces in the plan whose catalog entry is missing — the
 *  Jupiter 1 equivalent of missingGraphics(). Takes the catalog's
 *  textureById so this module stays decoupled from it. */
export function missingJupiter1Graphics(textureById) {
  const missing = [];
  for (const row of JUPITER1_WRAP_PLAN) {
    if (!textureById(row.catalogId)) missing.push(row.surface);
  }
  return missing;
}

// --- Surface ids for meshes (the renderers call these, never a
// hand-built string) -------------------------------------------

/** The planet sphere. */
export function jupiter1PlanetSurface() {
  return 'jupiter1-planet';
}

/** A cloud ring, 1-based (1..3). */
export function jupiter1CloudSurface(index) {
  return `jupiter1-cloud-${index}`;
}

/** A moon by name ('Europa' | 'Ganymede' | 'Io'). */
export function jupiter1MoonSurface(name) {
  if (typeof name !== 'string') return null;
  return `jupiter1-moon-${name.toLowerCase()}`;
}

/** A station's ring or deck by area id.
 *  part: 'ring' | 'deck'. */
export function jupiter1StationSurfaceForArea(areaId, part) {
  if (typeof areaId !== 'string') return null;
  if (part === 'ring') return `jupiter1-station-ring-${areaId}`;
  if (part === 'deck') return `jupiter1-station-deck-${areaId}`;
  return null;
}

/** An unclaimed plot's ring by plot id ('helium-<area>-<n>'). */
export function jupiter1PlotSurfaceForPlot(plotId) {
  if (typeof plotId !== 'string') return null;
  return `jupiter1-plot-ring-${plotId}`;
}

/** A rig's part by plot id ('helium-<area>-<n>').
 *  part: 'platform' | 'border' | 'scoop' | 'tank'. The tank is
 *  clear glass — its surface is the glow inside it. */
export function jupiter1RigSurfaceForPlot(plotId, part) {
  if (typeof plotId !== 'string') return null;
  if (part === 'platform') return `jupiter1-rig-platform-${plotId}`;
  if (part === 'border') return `jupiter1-rig-border-${plotId}`;
  if (part === 'scoop') return `jupiter1-rig-scoop-${plotId}`;
  if (part === 'tank') return `jupiter1-rig-tank-${plotId}`;
  return null;
}

/** A crew deck's part by plot id ('crew-deck-<n>').
 *  part: 'hab' | 'roof' | 'ring'. */
export function jupiter1CrewDeckSurfaceForPlot(plotId, part) {
  if (typeof plotId !== 'string') return null;
  if (part === 'hab') return `jupiter1-crewdeck-hab-${plotId}`;
  if (part === 'roof') return `jupiter1-crewdeck-roof-${plotId}`;
  if (part === 'ring') return `jupiter1-crewdeck-ring-${plotId}`;
  return null;
}

/** A depot's part by plot id ('depot-<n>').
 *  part: 'tank' | 'dome' (the dome wears the tank brass) | 'ring'. */
export function jupiter1DepotSurfaceForPlot(plotId, part) {
  if (typeof plotId !== 'string') return null;
  if (part === 'tank') return `jupiter1-depot-tank-${plotId}`;
  if (part === 'dome') return `jupiter1-depot-dome-${plotId}`;
  if (part === 'ring') return `jupiter1-depot-ring-${plotId}`;
  return null;
}

/** A menu surface by name: 'panel' | 'callout' | 'card' |
 *  'collapsed' | 'speed' | 'infobar' | 'toast' | 'chip' | 'stick' |
 *  'swap-from' | 'swap-to'. The swap fields share one graphic. */
export function jupiter1MenuSurface(name) {
  if (typeof name !== 'string') return null;
  return `jupiter1-menu-${name}`;
}
