// lib/hub/wraps.js — the hub + Christmas wrap plan (Merlin, Dec 8, 2026).
//
// One row per hub/Christmas surface (148 rows from the Graphics Muse's
// filled map, hub-graphics-map-final.csv) plus one row per god planet
// (24 rows from god-planets-map-final.csv, Dec 8, 2026): which catalog
// texture dresses it. Shared wraps point several surfaces at the same
// catalog id — the graphic is registered once and wired to each surface
// id in the map. The god-planet graphics REPLACE the procedural wraps
// (lib/hub-planet-wraps.js) one planet at a time; a god with no real
// graphic yet keeps its procedural wrap (see components/GodOrbitRings.jsx).
//
// type: '3d' (loaded by useHubWrapTextures for the R3F scene, or by
// the imperative TextureLoader path for the Christmas world builders)
// or 'menu' (a DOM background, read through texturePath() — never
// loaded into the 3D scene).
//
// glow: the surface is a light source (Merlin, Dec 8 ~09:27 — light
// under the wraps so they read from a distance, the planets-light
// principle: emissiveMap = the wrap texture, no real point lights).
// Standard materials get emissiveMap = texture; basic materials are
// already unlit, so the map itself is the light. emissiveIntensity:
// null = keep the material's existing intensity (the surface already
// glowed); 0.6 = new emissive at PLANET_SURFACE_EMISSIVE_INTENSITY.
// tint: the material colour is a tint to KEEP (the graphic is drawn
// near-white and tinted per god / per ring / per colour by the build).
// tint=false means set colour white so the graphic reads true.
//
// The following NEVER glow (package glow rule + distance rule): snow,
// wood, stone, tower backing, menu pills, mistletoe, dark bases,
// plain fabric/paint (trim, gift boxes, mugs, toy boxes, gumdrops,
// peppermint, scarves, carrot, coal, cottage, road, pine, trunks).
// The separate Christmas worlds' non-glow surfaces are only seen up
// close in their own worlds, lit by world lighting — no emissive.
//
// The drone lens keeps its one-way-mirror rule: glossy black mirror
// with the gold omega inside — the graphic replaces the canvas-drawn
// Ω; the mirror stays real. The gold ring on the live-feed drone is
// a state indicator, not a surface — it keeps plain gold.
//
// The Krampus base/placeholder/figure identity was grounded by grep
// only — re-check when wiring (the base is the snow-globe stand).

export const HUB_WRAP_PLAN = [
  { surface: 'god-orbit-line', promptId: 'hub-god-orbit-band.jpg', catalogId: 'hub-god-orbit-band', zip: 'hub-rings.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // The 24 god orbit rings (one per god planet). One graphic, tinted per god by the build.
  { surface: 'god-orbit-accent-ring', promptId: 'hub-god-orbit-band.jpg', catalogId: 'hub-god-orbit-band', zip: 'hub-rings.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // The 24 god equatorial accent rings. Shares the god orbit band graphic, tinted per god.
  { surface: 'system-ring', promptId: 'hub-system-ring-band.jpg', catalogId: 'hub-system-ring-band', zip: 'hub-rings.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // The 24 system rings around Mars. One graphic, tinted per ring by the build.
  { surface: 'exp-ring-gold', promptId: 'hub-gold-ring-band.jpg', catalogId: 'hub-gold-ring-band', zip: 'hub-rings.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: null }, // The gold core of each exponential planet ring. Glows and is the light.
  { surface: 'exp-ring-green', promptId: 'hub-green-glow-band.jpg', catalogId: 'hub-green-glow-band', zip: 'hub-rings.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: null }, // The green glow of each exponential planet ring. Glows and is the light.
  { surface: 'hub-orbit-item', promptId: 'hub-orbit-item.jpg', catalogId: 'hub-orbit-item', zip: 'hub-rings.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: null }, // The sphere that carries a user creation sent to the hub. Glassy, glows softly.
  { surface: 'hub-orbit-item-ring', promptId: 'hub-green-glow-band.jpg', catalogId: 'hub-green-glow-band', zip: 'hub-rings.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: null }, // The green accent rings on HubOrbitItem spheres. Shares the green glow band graphic.
  { surface: 'god-tower-backing', promptId: 'hub-tower-backing.jpg', catalogId: 'hub-tower-backing', zip: 'hub-tower.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The dark metal backing slab behind each god tower\'s ad face. Shared across all towers.
  { surface: 'flight-axis-pill', promptId: 'hub-flight-axis-pill.jpg', catalogId: 'hub-flight-axis-pill', zip: 'hub-menu.zip', type: 'menu', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The FLIGHT AXIS HORIZONTAL toggle pill background. Flat dark; no words in the graphic.
  { surface: 'tap-hint-pill', promptId: 'hub-tap-hint-pill.jpg', catalogId: 'hub-tap-hint-pill', zip: 'hub-menu.zip', type: 'menu', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The CLICK THE EARTH TO DESCEND hint pill background. Flat dark; no words in the graphic.
  { surface: 'angle-view-orb', promptId: 'hub-angle-view-orb.jpg', catalogId: 'hub-angle-view-orb', zip: 'hub-icons.zip', type: 'menu', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The hub angle-view orb face (app/page.jsx, bottom 364). Full-bleed square, cropped to a circle; inline SVG kept underneath as the fallback if the image fails.
  { surface: 'glider-dismount-orb', promptId: 'hub-glider-dismount-orb.jpg', catalogId: 'hub-glider-dismount-orb', zip: 'hub-icons.zip', type: 'menu', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The glider dismount orb face (app/page.jsx, bottom 148). Full-bleed square, cropped to a circle; text eject glyph kept underneath as the fallback.
  { surface: 'baseball-quit-orb', promptId: 'hub-baseball-quit-orb.jpg', catalogId: 'hub-baseball-quit-orb', zip: 'hub-icons.zip', type: 'menu', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The baseball QUIT orb face (app/page.jsx, bottom 80, 96 px). Full-bleed square, cropped to a circle; text cross glyph kept underneath as the fallback.
  { surface: 'omega-portal', promptId: 'hub-omega-portal.jpg', catalogId: 'hub-omega-portal', zip: 'hub-icons.zip', type: 'menu', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The Omega Portal button face (app/page.jsx, 72 px circle, program menu). Full-bleed square, cropped to a circle; Omega glyph kept underneath as the fallback.
  { surface: 'home-button', promptId: 'hub-home-button.jpg', catalogId: 'hub-home-button', zip: 'hub-icons.zip', type: 'menu', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The home button face (returns the user to the initial spawn point; ordered Dec 9 ~12:31). Full-bleed square, cropped to a circle. The button itself is built by the hub-home-button round — this row maps the face so that round can wear it; the orb currently wears an inline SVG house.
  { surface: 'drone-body', promptId: 'drone-body.jpg', catalogId: 'drone-body', zip: 'hub-drones.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: null }, // The body sphere of a streaming drone. Dark gunmetal with gold streaks flowing up. The graphic is the map AND the glow; the streaks scroll up fast. Purpose-made to match the reference video; the body currently wears Merlin\'s gold-streaks photo.
  { surface: 'drone-body-panels', promptId: 'drone-body.jpg', catalogId: 'drone-body', zip: 'hub-drones.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: null }, // The black between the gold: the dark gunmetal panels between the gold streaks and around the omega inlays. Shares the body graphic; the black is the ground the gold runs on.
  { surface: 'drone-lens', promptId: 'drone-lens.jpg', catalogId: 'drone-lens', zip: 'hub-drones.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The lens disc of a streaming drone: a glossy black one-way mirror with a smaller gold omega inside it. Replaces the canvas-drawn omega.
  { surface: 'drone-lens-surround', promptId: 'drone-lens.jpg', catalogId: 'drone-lens', zip: 'hub-drones.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The black between the gold on the lens: the glossy black mirror face around the gold omega. Shares the lens graphic.
  { surface: 'drone-omega-inlay', promptId: 'drone-omega-inlay.jpg', catalogId: 'drone-omega-inlay', zip: 'hub-drones.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: null }, // The gold double-arch omega inlays on a streaming drone. The graphic is the map AND the glow; the arches are the light. The build currently uses emissive gold torus arcs; this graphic is the texture form of the inlays.
  { surface: 'drone-inlay-bed', promptId: 'drone-omega-inlay.jpg', catalogId: 'drone-omega-inlay', zip: 'hub-drones.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: null }, // The black between the gold on the inlays: the dark gunmetal bed under and beside the gold omega arches. Shares the inlay graphic.
  { surface: 'tree-trunk', promptId: 'tree-trunk.jpg', catalogId: 'tree-trunk', zip: 'christmas-tree.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The trunk of the Christmas tree in the hub.
  { surface: 'tree-foliage', promptId: 'tree-foliage.jpg', catalogId: 'tree-foliage', zip: 'christmas-tree.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.35 }, // The foliage of the Christmas tree: 7 layered cones, shared. Pine needles with snow dusting.
  { surface: 'tree-ornament-red', promptId: 'tree-ornament.jpg', catalogId: 'tree-ornament', zip: 'christmas-tree.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Red bauble. Shares the bauble graphic; the build tints it red.
  { surface: 'tree-ornament-gold', promptId: 'tree-ornament.jpg', catalogId: 'tree-ornament', zip: 'christmas-tree.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Gold bauble. Shares the bauble graphic; the build tints it gold.
  { surface: 'tree-ornament-silver', promptId: 'tree-ornament.jpg', catalogId: 'tree-ornament', zip: 'christmas-tree.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Silver-blue bauble. Shares the bauble graphic; the build tints it silver-blue.
  { surface: 'tree-ornament-darkred', promptId: 'tree-ornament.jpg', catalogId: 'tree-ornament', zip: 'christmas-tree.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Dark red bauble. Shares the bauble graphic; the build tints it dark red.
  { surface: 'tree-ornament-blue', promptId: 'tree-ornament.jpg', catalogId: 'tree-ornament', zip: 'christmas-tree.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Blue bauble. Shares the bauble graphic; the build tints it blue.
  { surface: 'tree-ornament-yellow', promptId: 'tree-ornament.jpg', catalogId: 'tree-ornament', zip: 'christmas-tree.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Yellow bauble. Shares the bauble graphic; the build tints it yellow.
  { surface: 'tree-ornament-cap', promptId: 'tree-ornament-cap.jpg', catalogId: 'tree-ornament-cap', zip: 'christmas-tree.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The gold cap on top of each bauble.
  { surface: 'tree-lights', promptId: 'tree-lights.jpg', catalogId: 'tree-lights', zip: 'christmas-tree.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // The 320 warm bulbs on the Christmas tree. One bulb graphic, shared; the build tints it per bulb colour. The graphic is the map AND the glow.
  { surface: 'tree-star-topper', promptId: 'tree-star.jpg', catalogId: 'tree-star', zip: 'christmas-tree.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: null }, // The gold star on top of the Christmas tree. The graphic is the map AND the glow.
  { surface: 'tree-blue-sun-topper', promptId: 'tree-blue-sun.jpg', catalogId: 'tree-blue-sun', zip: 'christmas-tree.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: null }, // The blue giant sun that crowns the tree when it stands in Earth\'s place. The graphic is the map AND the glow.
  { surface: 'present-box-red', promptId: 'present-box.jpg', catalogId: 'present-box', zip: 'christmas-presents.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Red present box. Shares the box graphic; the build tints it red. Serves the tree-base presents and the hub presents.
  { surface: 'present-box-blue', promptId: 'present-box.jpg', catalogId: 'present-box', zip: 'christmas-presents.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Blue present box. Shares the box graphic; the build tints it blue.
  { surface: 'present-box-green', promptId: 'present-box.jpg', catalogId: 'present-box', zip: 'christmas-presents.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Green present box. Shares the box graphic; the build tints it green.
  { surface: 'present-box-purple', promptId: 'present-box.jpg', catalogId: 'present-box', zip: 'christmas-presents.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Purple present box. Shares the box graphic; the build tints it purple.
  { surface: 'present-box-gold', promptId: 'present-box.jpg', catalogId: 'present-box', zip: 'christmas-presents.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Gold present box. Shares the box graphic; the build tints it gold.
  { surface: 'present-box-silver', promptId: 'present-box.jpg', catalogId: 'present-box', zip: 'christmas-presents.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Silver present box. Shares the box graphic; the build tints it silver.
  { surface: 'present-ribbon', promptId: 'present-ribbon.jpg', catalogId: 'present-ribbon', zip: 'christmas-presents.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // The gold ribbon around each present box.
  { surface: 'present-bow', promptId: 'present-bow.jpg', catalogId: 'present-bow', zip: 'christmas-presents.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // The gold bow on top of each hub present.
  { surface: 'garland-band', promptId: 'garland-band.jpg', catalogId: 'garland-band', zip: 'christmas-garland.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: null }, // The green garland torus wrapped around each backdrop planet.
  { surface: 'garland-bauble-red', promptId: 'garland-bauble.jpg', catalogId: 'garland-bauble', zip: 'christmas-garland.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Red bauble on the garland. Shares the bauble graphic; the build tints it red.
  { surface: 'garland-bauble-gold', promptId: 'garland-bauble.jpg', catalogId: 'garland-bauble', zip: 'christmas-garland.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Gold bauble on the garland. Shares the bauble graphic; the build tints it gold.
  { surface: 'garland-lights', promptId: 'garland-lights.jpg', catalogId: 'garland-lights', zip: 'christmas-garland.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // The 28 blinking lights on the garland. One bulb graphic, shared. The graphic is the map AND the glow.
  { surface: 'decor-string-lights', promptId: 'decor-string-lights.jpg', catalogId: 'decor-string-lights', zip: 'christmas-decor.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // The bulbs of the Christmas string-light ring in the hub. One bulb graphic, shared. The graphic is the map AND the glow.
  { surface: 'decor-tree-platform', promptId: 'decor-tree-platform.jpg', catalogId: 'decor-tree-platform', zip: 'christmas-decor.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The snowy platform disc under the Christmas tree in the hub.
  { surface: 'decor-mistletoe-stem', promptId: 'decor-mistletoe-stem.jpg', catalogId: 'decor-mistletoe-stem', zip: 'christmas-decor.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The stem of the mistletoe hanging in the hub.
  { surface: 'decor-mistletoe-leaves', promptId: 'decor-mistletoe-leaves.jpg', catalogId: 'decor-mistletoe-leaves', zip: 'christmas-decor.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The leaves of the mistletoe hanging in the hub.
  { surface: 'decor-mistletoe-berries', promptId: 'decor-mistletoe-berries.jpg', catalogId: 'decor-mistletoe-berries', zip: 'christmas-decor.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The berries of the mistletoe hanging in the hub.
  { surface: 'market-snow-ground', promptId: 'market-snow.jpg', catalogId: 'market-snow', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The snow ground of the Christmas market.
  { surface: 'market-ice-rink', promptId: 'market-ice-rink.jpg', catalogId: 'market-ice-rink', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The ice rink in the Christmas market.
  { surface: 'market-tree-green', promptId: 'market-tree-green.jpg', catalogId: 'market-tree-green', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The green cones of the market tree.
  { surface: 'market-tree-trunk', promptId: 'market-tree-trunk.jpg', catalogId: 'market-tree-trunk', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The trunk of the market tree. Shares the trunk graphic with the market pines.
  { surface: 'market-pine-trunk', promptId: 'market-tree-trunk.jpg', catalogId: 'market-tree-trunk', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The trunks of the market pines. Shares the market tree trunk graphic.
  { surface: 'market-tree-ornament-red', promptId: 'market-ornament.jpg', catalogId: 'market-ornament', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: 0.6 }, // Red bauble on the market tree. Shares the bauble graphic; the build tints it red.
  { surface: 'market-tree-ornament-green', promptId: 'market-ornament.jpg', catalogId: 'market-ornament', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: 0.6 }, // Green bauble on the market tree. Shares the bauble graphic; the build tints it green.
  { surface: 'market-tree-ornament-blue', promptId: 'market-ornament.jpg', catalogId: 'market-ornament', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: 0.6 }, // Blue bauble on the market tree. Shares the bauble graphic; the build tints it blue.
  { surface: 'market-tree-ornament-gold', promptId: 'market-ornament.jpg', catalogId: 'market-ornament', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: 0.6 }, // Gold bauble on the market tree. Shares the bauble graphic; the build tints it gold.
  { surface: 'market-tree-ornament-pink', promptId: 'market-ornament.jpg', catalogId: 'market-ornament', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: 0.6 }, // Pink bauble on the market tree. Shares the bauble graphic; the build tints it pink.
  { surface: 'market-stall-ornament', promptId: 'market-ornament.jpg', catalogId: 'market-ornament', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: 0.6 }, // The baubles on the market stalls. Shares the market bauble graphic.
  { surface: 'market-tree-star', promptId: 'market-tree-star.jpg', catalogId: 'market-tree-star', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: null }, // The gold star on top of the market tree. The graphic is the map AND the glow.
  { surface: 'market-stall-wood', promptId: 'market-stall-wood.jpg', catalogId: 'market-stall-wood', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The wood of the market stalls. Shared by all stalls; the stall posts use this graphic too.
  { surface: 'market-stall-counter', promptId: 'market-stall-counter.jpg', catalogId: 'market-stall-counter', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The counter of each market stall.
  { surface: 'market-stall-trim-red', promptId: 'market-stall-trim.jpg', catalogId: 'market-stall-trim', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // Red stall trim. Shares the trim graphic; the build tints it red.
  { surface: 'market-stall-trim-blue', promptId: 'market-stall-trim.jpg', catalogId: 'market-stall-trim', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // Blue stall trim. Shares the trim graphic; the build tints it blue.
  { surface: 'market-stall-trim-green', promptId: 'market-stall-trim.jpg', catalogId: 'market-stall-trim', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // Green stall trim. Shares the trim graphic; the build tints it green.
  { surface: 'market-stall-trim-gold', promptId: 'market-stall-trim.jpg', catalogId: 'market-stall-trim', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // Gold stall trim. Shares the trim graphic; the build tints it gold.
  { surface: 'market-awning-underside', promptId: 'market-awning-underside.jpg', catalogId: 'market-awning-underside', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The cream underside of each stall awning. The awning top already wears a red-and-cream stripe canvas texture; this is the underside only.
  { surface: 'market-gift-box', promptId: 'market-gift-box.jpg', catalogId: 'market-gift-box', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // The small gift boxes on the market stalls.
  { surface: 'market-bow', promptId: 'market-bow.jpg', catalogId: 'market-bow', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The gold bows on the stall gift boxes.
  { surface: 'market-mug', promptId: 'market-mug.jpg', catalogId: 'market-mug', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // The ceramic mugs on the market stalls.
  { surface: 'market-string-light-red', promptId: 'market-string-lights.jpg', catalogId: 'market-string-lights', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Red string light bulb. Shares the bulb graphic; the build tints it red. The graphic is the map AND the glow.
  { surface: 'market-string-light-green', promptId: 'market-string-lights.jpg', catalogId: 'market-string-lights', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Green string light bulb. Shares the bulb graphic; the build tints it green.
  { surface: 'market-string-light-gold', promptId: 'market-string-lights.jpg', catalogId: 'market-string-lights', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Gold string light bulb. Shares the bulb graphic; the build tints it gold.
  { surface: 'market-string-light-blue', promptId: 'market-string-lights.jpg', catalogId: 'market-string-lights', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Blue string light bulb. Shares the bulb graphic; the build tints it blue.
  { surface: 'market-pine', promptId: 'market-pine.jpg', catalogId: 'market-pine', zip: 'christmas-market.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The foliage of the market pines.
  { surface: 'workshop-snow-ground', promptId: 'workshop-snow.jpg', catalogId: 'workshop-snow', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The snow ground of Santa\'s workshop.
  { surface: 'workshop-floor', promptId: 'workshop-floor.jpg', catalogId: 'workshop-floor', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The wooden floor of Santa\'s workshop. The floor seams are part of the floor graphic.
  { surface: 'workshop-timber', promptId: 'workshop-timber.jpg', catalogId: 'workshop-timber', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The timber posts and beams of Santa\'s workshop.
  { surface: 'workshop-roof', promptId: 'workshop-roof.jpg', catalogId: 'workshop-roof', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The roof of Santa\'s workshop.
  { surface: 'workshop-roof-snow', promptId: 'workshop-roof-snow.jpg', catalogId: 'workshop-roof-snow', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The snow cap on the roof of Santa\'s workshop.
  { surface: 'workshop-walls', promptId: 'workshop-walls.jpg', catalogId: 'workshop-walls', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The wooden walls of Santa\'s workshop.
  { surface: 'workshop-fireplace-firebox', promptId: 'workshop-fireplace.jpg', catalogId: 'workshop-fireplace', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The firebox of the fireplace. Shares the fireplace stone graphic.
  { surface: 'workshop-fireplace-hearth', promptId: 'workshop-fireplace.jpg', catalogId: 'workshop-fireplace', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The hearth of the fireplace. Shares the fireplace stone graphic.
  { surface: 'workshop-fireplace-chimney', promptId: 'workshop-fireplace.jpg', catalogId: 'workshop-fireplace', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The chimney of the fireplace. Shares the fireplace stone graphic.
  { surface: 'workshop-logs', promptId: 'workshop-logs.jpg', catalogId: 'workshop-logs', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The firewood logs in the fireplace.
  { surface: 'workshop-window-frame', promptId: 'workshop-window-frame.jpg', catalogId: 'workshop-window-frame', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The dark wood frames of the workshop windows. The window glass stays real glass, never a texture.
  { surface: 'workshop-workbench', promptId: 'workshop-workbench.jpg', catalogId: 'workshop-workbench', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The workbench in Santa\'s workshop. The bench legs use this graphic too.
  { surface: 'workshop-toy-box-red', promptId: 'workshop-toy-box.jpg', catalogId: 'workshop-toy-box', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // Red toy box. Shares the toy box graphic; the build tints it red.
  { surface: 'workshop-toy-box-green', promptId: 'workshop-toy-box.jpg', catalogId: 'workshop-toy-box', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // Green toy box. Shares the toy box graphic; the build tints it green.
  { surface: 'workshop-toy-box-blue', promptId: 'workshop-toy-box.jpg', catalogId: 'workshop-toy-box', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // Blue toy box. Shares the toy box graphic; the build tints it blue.
  { surface: 'workshop-toy-box-gold', promptId: 'workshop-toy-box.jpg', catalogId: 'workshop-toy-box', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // Gold toy box. Shares the toy box graphic; the build tints it gold.
  { surface: 'workshop-belt-toy-box', promptId: 'workshop-toy-box.jpg', catalogId: 'workshop-toy-box', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // The toy boxes on the conveyor belt. Shares the toy box graphic.
  { surface: 'workshop-toy-wheel', promptId: 'workshop-toy-wheel.jpg', catalogId: 'workshop-toy-wheel', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The dark wheel of a toy in the workshop.
  { surface: 'workshop-toy-ball', promptId: 'workshop-toy-ball.jpg', catalogId: 'workshop-toy-ball', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The white ball of a toy in the workshop.
  { surface: 'workshop-belt-frame', promptId: 'workshop-belt-frame.jpg', catalogId: 'workshop-belt-frame', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The dark metal frame of the conveyor belt.
  { surface: 'workshop-belt', promptId: 'workshop-belt.jpg', catalogId: 'workshop-belt', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The dark rubber belt of the conveyor. The belt stripes are part of the belt graphic.
  { surface: 'workshop-pine', promptId: 'workshop-pine.jpg', catalogId: 'workshop-pine', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The foliage of the pine in Santa\'s workshop.
  { surface: 'workshop-pine-ornament-red', promptId: 'workshop-pine-ornament.jpg', catalogId: 'workshop-pine-ornament', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: 0.6 }, // Red bauble on the workshop pine. Shares the bauble graphic; the build tints it red.
  { surface: 'workshop-pine-ornament-gold', promptId: 'workshop-pine-ornament.jpg', catalogId: 'workshop-pine-ornament', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: 0.6 }, // Gold bauble on the workshop pine. Shares the bauble graphic; the build tints it gold.
  { surface: 'workshop-pine-ornament-blue', promptId: 'workshop-pine-ornament.jpg', catalogId: 'workshop-pine-ornament', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: 0.6 }, // Blue bauble on the workshop pine. Shares the bauble graphic; the build tints it blue.
  { surface: 'workshop-pine-ornament-pink', promptId: 'workshop-pine-ornament.jpg', catalogId: 'workshop-pine-ornament', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: 0.6 }, // Pink bauble on the workshop pine. Shares the bauble graphic; the build tints it pink.
  { surface: 'workshop-pine-star', promptId: 'workshop-pine-star.jpg', catalogId: 'workshop-pine-star', zip: 'santas-workshop.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: null }, // The gold star on top of the workshop pine. The graphic is the map AND the glow.
  { surface: 'lightdrive-snow-ground', promptId: 'lightdrive-snow.jpg', catalogId: 'lightdrive-snow', zip: 'christmas-light-drive.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The snow ground of the Christmas light drive.
  { surface: 'lightdrive-snow-mounds', promptId: 'lightdrive-snow.jpg', catalogId: 'lightdrive-snow', zip: 'christmas-light-drive.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The snow mounds along the Christmas light drive. Shares the snow graphic.
  { surface: 'lightdrive-road', promptId: 'lightdrive-road.jpg', catalogId: 'lightdrive-road', zip: 'christmas-light-drive.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The dark asphalt road of the Christmas light drive.
  { surface: 'lightdrive-road-edge', promptId: 'lightdrive-road-edge.jpg', catalogId: 'lightdrive-road-edge', zip: 'christmas-light-drive.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The white edge of the road. The graphic is the map AND the glow.
  { surface: 'lightdrive-crosswalk', promptId: 'lightdrive-crosswalk.jpg', catalogId: 'lightdrive-crosswalk', zip: 'christmas-light-drive.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The white crosswalk stripes on the road. The graphic is the map AND the glow.
  { surface: 'lightdrive-bulb-red', promptId: 'lightdrive-bulb.jpg', catalogId: 'lightdrive-bulb', zip: 'christmas-light-drive.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Red arch bulb. Shares the bulb graphic; the build tints it red. The graphic is the map AND the glow.
  { surface: 'lightdrive-bulb-green', promptId: 'lightdrive-bulb.jpg', catalogId: 'lightdrive-bulb', zip: 'christmas-light-drive.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Green arch bulb. Shares the bulb graphic; the build tints it green.
  { surface: 'lightdrive-bulb-gold', promptId: 'lightdrive-bulb.jpg', catalogId: 'lightdrive-bulb', zip: 'christmas-light-drive.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Gold arch bulb. Shares the bulb graphic; the build tints it gold.
  { surface: 'lightdrive-bulb-blue', promptId: 'lightdrive-bulb.jpg', catalogId: 'lightdrive-bulb', zip: 'christmas-light-drive.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Blue arch bulb. Shares the bulb graphic; the build tints it blue.
  { surface: 'lightdrive-bulb-pink', promptId: 'lightdrive-bulb.jpg', catalogId: 'lightdrive-bulb', zip: 'christmas-light-drive.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // Pink arch bulb. Shares the bulb graphic; the build tints it pink.
  { surface: 'lightdrive-bulb-gold-2', promptId: 'lightdrive-bulb.jpg', catalogId: 'lightdrive-bulb', zip: 'christmas-light-drive.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: null }, // The gold bulb set on the arches. Shares the bulb graphic; the build tints it gold.
  { surface: 'lightdrive-pine', promptId: 'lightdrive-pine.jpg', catalogId: 'lightdrive-pine', zip: 'christmas-light-drive.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The foliage of the pines along the Christmas light drive.
  { surface: 'lightdrive-pine-trunk', promptId: 'lightdrive-pine-trunk.jpg', catalogId: 'lightdrive-pine-trunk', zip: 'christmas-light-drive.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The trunks of the pines along the Christmas light drive.
  { surface: 'candycane-snow-ground', promptId: 'candycane-snow.jpg', catalogId: 'candycane-snow', zip: 'christmas-candycane.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The snow ground of the candy cane village.
  { surface: 'candycane-snow-mounds', promptId: 'candycane-snow.jpg', catalogId: 'candycane-snow', zip: 'christmas-candycane.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The snow mounds in the candy cane village. Shares the snow graphic.
  { surface: 'candycane-door', promptId: 'candycane-door.jpg', catalogId: 'candycane-door', zip: 'christmas-candycane.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The purple door of a house in the candy cane village.
  { surface: 'candycane-trim', promptId: 'candycane-trim.jpg', catalogId: 'candycane-trim', zip: 'christmas-candycane.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The white trim of a house in the candy cane village.
  { surface: 'candycane-bauble-red', promptId: 'candycane-bauble.jpg', catalogId: 'candycane-bauble', zip: 'christmas-candycane.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: 0.6 }, // Red bauble on an arch. Shares the bauble graphic; the build tints it red.
  { surface: 'candycane-bauble-blue', promptId: 'candycane-bauble.jpg', catalogId: 'candycane-bauble', zip: 'christmas-candycane.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: 0.6 }, // Blue bauble on an arch. Shares the bauble graphic; the build tints it blue.
  { surface: 'candycane-bauble-green', promptId: 'candycane-bauble.jpg', catalogId: 'candycane-bauble', zip: 'christmas-candycane.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: 0.6 }, // Green bauble on an arch. Shares the bauble graphic; the build tints it green.
  { surface: 'candycane-pine-ornament', promptId: 'candycane-bauble.jpg', catalogId: 'candycane-bauble', zip: 'christmas-candycane.zip', type: '3d', status: 'delivered', glow: true, tint: true, emissiveIntensity: 0.6 }, // The baubles on the candy cane pines. Shares the bauble graphic.
  { surface: 'candycane-gumdrop-pink', promptId: 'candycane-gumdrop.jpg', catalogId: 'candycane-gumdrop', zip: 'christmas-candycane.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // Pink gumdrop. Shares the gumdrop graphic; the build tints it pink.
  { surface: 'candycane-gumdrop-blue', promptId: 'candycane-gumdrop.jpg', catalogId: 'candycane-gumdrop', zip: 'christmas-candycane.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // Blue gumdrop. Shares the gumdrop graphic; the build tints it blue.
  { surface: 'candycane-gumdrop-green', promptId: 'candycane-gumdrop.jpg', catalogId: 'candycane-gumdrop', zip: 'christmas-candycane.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // Green gumdrop. Shares the gumdrop graphic; the build tints it green.
  { surface: 'candycane-gumdrop-orange', promptId: 'candycane-gumdrop.jpg', catalogId: 'candycane-gumdrop', zip: 'christmas-candycane.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // Orange gumdrop. Shares the gumdrop graphic; the build tints it orange.
  { surface: 'candycane-gumdrop-purple', promptId: 'candycane-gumdrop.jpg', catalogId: 'candycane-gumdrop', zip: 'christmas-candycane.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // Purple gumdrop. Shares the gumdrop graphic; the build tints it purple.
  { surface: 'candycane-peppermint-red', promptId: 'candycane-peppermint.jpg', catalogId: 'candycane-peppermint', zip: 'christmas-candycane.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // Red peppermint disc. Shares the peppermint graphic; the build tints it red.
  { surface: 'candycane-peppermint-white', promptId: 'candycane-peppermint.jpg', catalogId: 'candycane-peppermint', zip: 'christmas-candycane.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // White peppermint disc. Shares the peppermint graphic; the build tints it white.
  { surface: 'candycane-pine', promptId: 'candycane-pine.jpg', catalogId: 'candycane-pine', zip: 'christmas-candycane.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The foliage of the pines in the candy cane village.
  { surface: 'candycane-pine-trunk', promptId: 'candycane-pine-trunk.jpg', catalogId: 'candycane-pine-trunk', zip: 'christmas-candycane.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The trunks of the pines in the candy cane village.
  { surface: 'snowman-snow-ground', promptId: 'snowman-snow.jpg', catalogId: 'snowman-snow', zip: 'christmas-snowman.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The snow ground of the snowman village.
  { surface: 'snowman-snow-mounds', promptId: 'snowman-snow.jpg', catalogId: 'snowman-snow', zip: 'christmas-snowman.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The snow mounds in the snowman village. Shares the snow graphic.
  { surface: 'snowman-body', promptId: 'snowman-body.jpg', catalogId: 'snowman-body', zip: 'christmas-snowman.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The white snow of a snowman. One graphic, shared by every snowman\'s three balls.
  { surface: 'snowman-coal-eyes', promptId: 'snowman-coal.jpg', catalogId: 'snowman-coal', zip: 'christmas-snowman.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The coal eyes of a snowman. Shares the coal graphic.
  { surface: 'snowman-coal-buttons', promptId: 'snowman-coal.jpg', catalogId: 'snowman-coal', zip: 'christmas-snowman.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The coal buttons of a snowman. Shares the coal graphic.
  { surface: 'snowman-carrot', promptId: 'snowman-carrot.jpg', catalogId: 'snowman-carrot', zip: 'christmas-snowman.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The carrot nose of a snowman.
  { surface: 'snowman-stick-arms', promptId: 'snowman-stick-arms.jpg', catalogId: 'snowman-stick-arms', zip: 'christmas-snowman.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The stick arms of a snowman.
  { surface: 'snowman-scarf-red', promptId: 'snowman-scarf.jpg', catalogId: 'snowman-scarf', zip: 'christmas-snowman.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // Red scarf. Shares the scarf graphic; the build tints it red.
  { surface: 'snowman-scarf-green', promptId: 'snowman-scarf.jpg', catalogId: 'snowman-scarf', zip: 'christmas-snowman.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // Green scarf. Shares the scarf graphic; the build tints it green.
  { surface: 'snowman-scarf-blue', promptId: 'snowman-scarf.jpg', catalogId: 'snowman-scarf', zip: 'christmas-snowman.zip', type: '3d', status: 'delivered', glow: false, tint: true, emissiveIntensity: null }, // Blue scarf. Shares the scarf graphic; the build tints it blue.
  { surface: 'snowman-hat', promptId: 'snowman-hat.jpg', catalogId: 'snowman-hat', zip: 'christmas-snowman.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The black top hat of a snowman.
  { surface: 'snowman-cottage-wall', promptId: 'snowman-cottage-wall.jpg', catalogId: 'snowman-cottage-wall', zip: 'christmas-snowman.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The cream walls of a cottage in the snowman village.
  { surface: 'snowman-cottage-roof', promptId: 'snowman-cottage-roof.jpg', catalogId: 'snowman-cottage-roof', zip: 'christmas-snowman.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The red-brown roof of a cottage in the snowman village.
  { surface: 'snowman-cottage-door', promptId: 'snowman-cottage-door.jpg', catalogId: 'snowman-cottage-door', zip: 'christmas-snowman.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The brown door of a cottage in the snowman village.
  { surface: 'snowman-pine', promptId: 'snowman-pine.jpg', catalogId: 'snowman-pine', zip: 'christmas-snowman.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The foliage of the pines in the snowman village.
  { surface: 'snowman-pine-trunk', promptId: 'snowman-pine-trunk.jpg', catalogId: 'snowman-pine-trunk', zip: 'christmas-snowman.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The trunks of the pines in the snowman village.
  { surface: 'snowman-path', promptId: 'snowman-path.jpg', catalogId: 'snowman-path', zip: 'christmas-snowman.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The ice path discs in the snowman village.
  { surface: 'krampus-base', promptId: 'krampus-base.jpg', catalogId: 'krampus-base', zip: 'christmas-krampus.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The dark base of the Krampus world. Most of Krampus is already canvas-textured; only the base and the pines are plain.
  { surface: 'krampus-pine', promptId: 'krampus-pine.jpg', catalogId: 'krampus-pine', zip: 'christmas-krampus.zip', type: '3d', status: 'delivered', glow: false, tint: false, emissiveIntensity: null }, // The dark pine cones of the Krampus world.
  { surface: 'god-planet-ares', promptId: 'god-planet-ares.jpg', catalogId: 'god-planet-ares', zip: 'god-planet-ares.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Ares, god of war. Replaces the procedural bands wrap (red #ef4444). The graphic is the map AND the glow.
  { surface: 'god-planet-apollo', promptId: 'god-planet-apollo.jpg', catalogId: 'god-planet-apollo', zip: 'god-planet-apollo.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Apollo, god of music, arts and light. Replaces the procedural craters wrap (amber #f59e0b). The graphic is the map AND the glow.
  { surface: 'god-planet-hermes', promptId: 'god-planet-hermes.jpg', catalogId: 'god-planet-hermes', zip: 'god-planet-hermes.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Hermes, god of commerce, travel and messages. Replaces the procedural storm wrap (gold #eab308). The graphic is the map AND the glow.
  { surface: 'god-planet-hephaestus', promptId: 'god-planet-hephaestus.jpg', catalogId: 'god-planet-hephaestus', zip: 'god-planet-hephaestus.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Hephaestus, god of the forge and craft. Replaces the procedural streaks wrap (orange #fb923c). The graphic is the map AND the glow.
  { surface: 'god-planet-athena', promptId: 'god-planet-athena.jpg', catalogId: 'god-planet-athena', zip: 'god-planet-athena.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Athena, goddess of wisdom and strategy. Replaces the procedural plates wrap (indigo #818cf8). The graphic is the map AND the glow.
  { surface: 'god-planet-artemis', promptId: 'god-planet-artemis.jpg', catalogId: 'god-planet-artemis', zip: 'god-planet-artemis.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Artemis, goddess of the hunt, the wilds and the moon. Replaces the procedural marble wrap (teal #2dd4bf). The graphic is the map AND the glow.
  { surface: 'god-planet-hestia', promptId: 'god-planet-hestia.jpg', catalogId: 'god-planet-hestia', zip: 'god-planet-hestia.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Hestia, goddess of the hearth and home. Replaces the procedural dunes wrap (yellow #fde047). The graphic is the map AND the glow.
  { surface: 'god-planet-dionysus', promptId: 'god-planet-dionysus.jpg', catalogId: 'god-planet-dionysus', zip: 'god-planet-dionysus.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Dionysus, god of wine, revelry and theatre. Replaces the procedural cracks wrap (purple #c084fc). The graphic is the map AND the glow.
  { surface: 'god-planet-plutus', promptId: 'god-planet-plutus.jpg', catalogId: 'god-planet-plutus', zip: 'god-planet-plutus.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Plutus, god of wealth. Replaces the procedural clouds wrap (green #4ade80). The graphic is the map AND the glow.
  { surface: 'god-planet-aphrodite', promptId: 'god-planet-aphrodite.jpg', catalogId: 'god-planet-aphrodite', zip: 'god-planet-aphrodite.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Aphrodite, goddess of love and beauty. Replaces the procedural scales wrap (pink #f472b6). The graphic is the map AND the glow.
  { surface: 'god-planet-utilities', promptId: 'god-planet-utilities.jpg', catalogId: 'god-planet-utilities', zip: 'god-planet-utilities.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Utilities, the everyday tools. Replaces the procedural rings wrap (indigo #818cf8). The graphic is the map AND the glow.
  { surface: 'god-planet-hades', promptId: 'god-planet-hades.jpg', catalogId: 'god-planet-hades', zip: 'god-planet-hades.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Hades, god of the underworld. Replaces the procedural speckle wrap (purple #c084fc). The graphic is the map AND the glow.
  { surface: 'god-planet-helheim', promptId: 'god-planet-helheim.jpg', catalogId: 'god-planet-helheim', zip: 'god-planet-helheim.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Helheim, Hel's hall. Replaces the procedural bands wrap (teal #2dd4bf). The graphic is the map AND the glow.
  { surface: 'god-planet-yomi', promptId: 'god-planet-yomi.jpg', catalogId: 'god-planet-yomi', zip: 'god-planet-yomi.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Yomi, the Japanese land of the dead. Replaces the procedural craters wrap (purple #c084fc). The graphic is the map AND the glow.
  { surface: 'god-planet-annwn', promptId: 'god-planet-annwn.jpg', catalogId: 'god-planet-annwn', zip: 'god-planet-annwn.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Annwn, Arawn's otherworld. Replaces the procedural storm wrap (indigo #818cf8). The graphic is the map AND the glow.
  { surface: 'god-planet-duat', promptId: 'god-planet-duat.jpg', catalogId: 'god-planet-duat', zip: 'god-planet-duat.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Duat, the Egyptian underworld. Replaces the procedural streaks wrap (gold #eab308). The graphic is the map AND the glow.
  { surface: 'god-planet-mictlan', promptId: 'god-planet-mictlan.jpg', catalogId: 'god-planet-mictlan', zip: 'god-planet-mictlan.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Mictlan, the Aztec underworld. Replaces the procedural plates wrap (red #ef4444). The graphic is the map AND the glow.
  { surface: 'god-planet-xibalba', promptId: 'god-planet-xibalba.jpg', catalogId: 'god-planet-xibalba', zip: 'god-planet-xibalba.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Xibalba, the Maya place of fear. Replaces the procedural marble wrap (teal #2dd4bf). The graphic is the map AND the glow.
  { surface: 'god-planet-hell', promptId: 'god-planet-hell.jpg', catalogId: 'god-planet-hell', zip: 'god-planet-hell.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Hell, the pit. Replaces the procedural dunes wrap (red #ef4444). The graphic is the map AND the glow.
  { surface: 'god-planet-naraka', promptId: 'god-planet-naraka.jpg', catalogId: 'god-planet-naraka', zip: 'god-planet-naraka.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Naraka, Yama's realm. Replaces the procedural cracks wrap (orange #fb923c). The graphic is the map AND the glow.
  { surface: 'god-planet-diyu', promptId: 'god-planet-diyu.jpg', catalogId: 'god-planet-diyu', zip: 'god-planet-diyu.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Diyu, the ten courts of hell. Replaces the procedural clouds wrap (gold #eab308). The graphic is the map AND the glow.
  { surface: 'god-planet-kur', promptId: 'god-planet-kur.jpg', catalogId: 'god-planet-kur', zip: 'god-planet-kur.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Kur, the great below. Replaces the procedural scales wrap (orange #fb923c). The graphic is the map AND the glow.
  { surface: 'god-planet-nav', promptId: 'god-planet-nav.jpg', catalogId: 'god-planet-nav', zip: 'god-planet-nav.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Nav, the damp realm of the dead. Replaces the procedural rings wrap (teal #2dd4bf). The graphic is the map AND the glow.
  { surface: 'god-planet-orun', promptId: 'god-planet-orun.jpg', catalogId: 'god-planet-orun', zip: 'god-planet-orun.zip', type: '3d', status: 'delivered', glow: true, tint: false, emissiveIntensity: 0.6 }, // The planet of Orun, the ancestors' realm. Replaces the procedural speckle wrap (amber #f59e0b). The graphic is the map AND the glow.
];

/** The catalog texture id for a hub surface, or null when unknown. */
export function hubWrapTextureId(surface) {
  const row = HUB_WRAP_PLAN.find((r) => r.surface === surface);
  return row ? row.catalogId : null;
}

/** Every surface in the plan. */
export function hubWrapSurfaces() {
  return HUB_WRAP_PLAN.map((r) => r.surface);
}

/** The 3D surfaces (loaded into the scene). */
export function hubWrap3DSurfaces() {
  return HUB_WRAP_PLAN.filter((r) => r.type === '3d').map((r) => r.surface);
}

/** The menu surfaces (DOM backgrounds, never loaded into the scene). */
export function hubWrapMenuSurfaces() {
  return HUB_WRAP_PLAN.filter((r) => r.type === 'menu').map((r) => r.surface);
}

/** The surfaces that glow (emissiveMap on standard materials; the map
 *  itself is the light on basic materials). */
export function hubWrapGlowSurfaces() {
  return HUB_WRAP_PLAN.filter((r) => r.glow).map((r) => r.surface);
}

/** The plan row for a surface, or null. */
export function hubWrapRow(surface) {
  return HUB_WRAP_PLAN.find((r) => r.surface === surface) || null;
}

/** The surfaces whose catalog graphic is missing from the texture
 *  database — the caller passes textureById from the catalog. */
export function missingHubGraphics(textureById) {
  return HUB_WRAP_PLAN.filter((r) => !textureById(r.catalogId)).map((r) => r.surface);
}

/** The catalog texture ids the hub needs, one per unique graphic. */
export function hubWrapTextureIds() {
  return [...new Set(HUB_WRAP_PLAN.map((r) => r.catalogId))];
}

/** A hub ring surface by kind: 'line' | 'accent' | 'system' |
 *  'gold' | 'green' | 'item' | 'item-ring'. */
export function hubRingSurface(kind) {
  if (kind === 'line') return 'god-orbit-line';
  if (kind === 'accent') return 'god-orbit-accent-ring';
  if (kind === 'system') return 'system-ring';
  if (kind === 'gold') return 'exp-ring-gold';
  if (kind === 'green') return 'exp-ring-green';
  if (kind === 'item') return 'hub-orbit-item';
  if (kind === 'item-ring') return 'hub-orbit-item-ring';
  return null;
}

/** A drone surface by part: 'body' | 'panels' | 'lens' |
 *  'lens-surround' | 'inlay' | 'inlay-bed'. */
export function droneSurface(part) {
  if (part === 'body') return 'drone-body';
  if (part === 'panels') return 'drone-body-panels';
  if (part === 'lens') return 'drone-lens';
  if (part === 'lens-surround') return 'drone-lens-surround';
  if (part === 'inlay') return 'drone-omega-inlay';
  if (part === 'inlay-bed') return 'drone-inlay-bed';
  return null;
}

/** A tree surface by part. part: 'trunk' | 'foliage' | 'star' |
 *  'blue-sun' | 'lights' | 'cap' | 'ornament-<colour>'. */
export function treeSurface(part) {
  if (typeof part !== 'string') return null;
  return `tree-${part}`;
}

/** A present surface by part. part: 'box-<colour>' | 'ribbon' | 'bow'. */
export function presentSurface(part) {
  if (typeof part !== 'string') return null;
  return `present-${part}`;
}

/** A garland surface by part: 'band' | 'bauble-red' | 'bauble-gold' | 'lights'. */
export function garlandSurface(part) {
  if (typeof part !== 'string') return null;
  return `garland-${part}`;
}

/** A hub decor surface by part: 'string-lights' | 'tree-platform' |
 *  'mistletoe-stem' | 'mistletoe-leaves' | 'mistletoe-berries'. */
export function decorSurface(part) {
  if (typeof part !== 'string') return null;
  return `decor-${part}`;
}

/** A Christmas-world surface by world and part. world: 'market' |
 *  'workshop' | 'lightdrive' | 'candycane' | 'snowman' | 'krampus'. */
export function christmasWorldSurface(world, part) {
  if (typeof world !== 'string' || typeof part !== 'string') return null;
  return `${world}-${part}`;
}

/** A hub menu surface by name: 'flight-axis-pill' | 'tap-hint-pill'. */
export function hubMenuSurface(name) {
  if (typeof name !== 'string') return null;
  return name;
}

/** A god-planet surface by god name: 'ARES' -> 'god-planet-ares'.
 *  The god name in lib/god-menus.js is UPPERCASE; the map surface id
 *  is lowercase. UTILITIES is not a god (it is the tools menu) but it
 *  has a planet all the same — wire it as packaged, never "correct"
 *  it into a god. */
export function godPlanetSurface(god) {
  if (typeof god !== 'string' || !god) return null;
  return `god-planet-${god.toLowerCase()}`;
}

/** The zip files carrying the god-planet graphics (one per god). */
export function godPlanetZips() {
  return HUB_WRAP_PLAN.filter((r) => r.surface.startsWith('god-planet-')).map((r) => r.zip);
}
