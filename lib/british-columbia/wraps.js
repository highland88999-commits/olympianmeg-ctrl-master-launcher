// lib/british-columbia/wraps.js — texture wraps for EVERY BC layer
// (Merlin, Dec 23 2026: "Now add texture wraps to each layer?").
//
// Wrap law (standing): every surface wears a texture wrap mirrored
// in every edge (MirroredRepeatWrapping on S and T), catalog art
// where the texture database has a fit (lib/textures/catalog.js,
// swapped in async by the scene), procedural canvas pattern
// everywhere else. No bare flat colours, no magenta (magenta means
// "wrap me" in-world). Symbol lines (centrelines, routes, corridors
// — map symbols, not surfaces) wear a dashed wrap pattern instead:
// dash/gap per layer, named honestly in INFO.
//
// This inventory is the single source: the scene paints one
// material per entry, extraLayers markers/movers/lines name their
// wrap id in lib/british-columbia/true-size.js, and
// tests/bc-layer-wraps.test.mjs proves every layer 0-10 +
// airports + REM is covered and no scene material is bare.

const S = (id, layer, kind, base, accent, extra = {}) => Object.freeze({
  id, layer, kind, base, accent, repeat: 1, catalog: null, ...extra,
});

export const BC_WRAP_SURFACES = Object.freeze([
  // Layer 0 — REM register plotted.
  S('register-dot', 0, 'dot', '#f5c542', '#7a5410'),
  S('register-label', 0, 'label-plate', '#062030', '#f5c542'),
  // Layer 1 — landmass / terrain / sky.
  S('terrain-ground', 1, 'terrain', '#4a7d3c', '#7ab85a', { repeat: 160 }),
  S('sky-dome', 1, 'sky', '#3a7bd5', '#cfe8f7'),
  S('sun-disc', 1, 'glow', '#ffe9a8', '#ffb84d'),
  S('scale-post', 1, 'painted-post', '#f5c542', '#7a5410'),
  // Layer 2 — water (sea wears catalog ocean art, procedural until loaded).
  S('sea', 2, 'waves', '#155e8a', '#bfe9ff', { catalog: '/textures/ocean/ocean.jpg' }),
  S('lake', 2, 'waves', '#1d7fb8', '#dff4ff'),
  S('river', 2, 'waves', '#2e93cc', '#eaf7ff'),
  S('waterfall', 2, 'falls', '#dff2fc', '#7dd3fc', { repeat: 3 }),
  S('falls-mist', 2, 'mist', '#eaf7ff', '#9fd0f2'),
  S('river-centreline', 2, 'dash', '#7dd3fc', '#0b3a5c', { dash: [9000, 4500] }),
  // Layer 3 — REM placement validation.
  S('footprint-disc', 3, 'rings', '#f5c542', '#22d3ee'),
  S('signpost-pole', 3, 'wood', '#8a6414', '#4a3208'),
  // Layer 4 — roads + streetlights.
  S('road-asphalt', 4, 'asphalt', '#33373c', '#e8e4d8'),
  S('road-centreline', 4, 'dash', '#ffe9a8', '#8a6414', { dash: [12000, 6000] }),
  S('streetlight-pole', 4, 'galvanized', '#9aa3ab', '#5a646e'),
  S('streetlight-head', 4, 'led-head', '#fff3c4', '#ffb84d'),
  S('streetlight-glow', 4, 'glow-pool', '#ffd76a', '#ff9d2e'),
  // Layer 5 — rail + stations + trains.
  S('rail-ballast', 5, 'rail', '#5a5148', '#c9d2d9'),
  S('rail-centreline', 5, 'dash', '#93c5fd', '#1e3a5f', { dash: [14000, 7000] }),
  S('rail-ferry-link', 5, 'dash', '#67e8f9', '#155e75', { dash: [6000, 6000] }),
  S('station-platform', 5, 'concrete', '#d6cdbd', '#8a7f6a'),
  S('train-car', 5, 'livery', '#e8e2d8', '#334155'),
  // Layer 6 — crossings: bridges, tunnels, ferries, ports.
  S('bridge-steel', 6, 'truss', '#d8dee6', '#64748b'),
  S('tunnel-portal', 6, 'rock', '#5b4a68', '#2e2438', { catalog: '/textures/rock/grey-green.jpg' }),
  S('ferry-terminal', 6, 'glass', '#1d7fb8', '#dff4ff'),
  S('port-containers', 6, 'containers', '#8a6d3b', '#b45309'),
  S('named-bridge-line', 6, 'dash', '#f5c542', '#7a5410', { dash: [3000, 1500] }),
  S('ferry-route', 6, 'dash', '#39c2d7', '#0e4a5c', { dash: [8000, 5000] }),
  S('ferry-hull', 6, 'hull', '#eaf6ff', '#1d7fb8'),
  // Layer 7 — utilities: power, dams, water/sewer, underground.
  S('generating-dam', 7, 'dam-concrete', '#c8cfd4', '#f5c542'),
  S('storage-dam', 7, 'dam-concrete', '#b8c4c9', '#64748b'),
  S('substation', 7, 'copper-grid', '#e86a92', '#7a2e4a'),
  S('water-facility', 7, 'tanks', '#2e9db8', '#dff4ff'),
  S('underground-rock', 7, 'rock', '#7a5c3e', '#3d2c1c', { catalog: '/textures/rock/stone.jpg' }),
  S('transmission-line', 7, 'dash', '#ffdf6b', '#8a6414', { dash: [5000, 2500] }),
  S('pipe-line', 7, 'dash', '#39c2d7', '#0e4a5c', { dash: [4000, 4000] }),
  // Layer 8 — built: landmarks, towers, building clusters.
  S('landmark-stone', 8, 'stone', '#e8e4d8', '#9a8a68', { catalog: '/textures/rock/sandstone.jpg' }),
  S('tower-windows', 8, 'windows', '#c9d2d9', '#2e4a5f', { repeat: 6 }),
  S('cluster-buildings', 8, 'windows', '#e6ddcb', '#5f5340', { repeat: 3 }),
  // Layer 9 — nature: parks, farms, forests, picnic tables.
  S('park-canopy', 9, 'canopy', '#2f7d4f', '#7ab85a', { repeat: 24 }),
  S('farm-rows', 9, 'crop-rows', '#7fae4c', '#c9a227', { repeat: 18 }),
  S('forest-canopy', 9, 'canopy', '#3d6b3a', '#1e3d1c', { repeat: 16 }),
  S('picnic-wood', 9, 'planks', '#8a5a33', '#4a2e14'),
  // Airports — runways, terminals, routes, aircraft.
  S('runway', 'airports', 'runway', '#3a4048', '#eaf6ff'),
  S('airport-terminal', 'airports', 'glass', '#d8dee6', '#2e7db8'),
  S('air-route', 'airports', 'dash', '#7dd3fc', '#155e8a', { dash: [20000, 10000] }),
  S('runway-centreline', 'airports', 'dash', '#eaf6ff', '#64748b', { dash: [120, 60] }),
  S('aircraft', 'airports', 'fuselage', '#ffffff', '#2e7db8'),
  // Layer 10 — life: people, animals, vessels.
  S('people-cloth', 10, 'weave', '#e8b88a', '#b45309'),
  S('vehicle-body', 10, 'livery', '#f5c542', '#334155'),
  S('animal-fur', 10, 'fur', '#6b8e5a', '#3d5230'),
  S('vessel-hull', 10, 'hull', '#ffffff', '#b91c1c'),
  // REM connected + traveller (target-lock, route, character).
  S('target-beam', 'rem', 'beam', '#f5c542', '#fff3c4'),
  S('route-line', 'rem', 'dash', '#f5c542', '#7a5410', { dash: [2500, 1200] }),
  S('player-marker', 'rem', 'rings', '#f5c542', '#7a5410'),
  S('character-cloth', 'rem', 'weave', '#2e7db8', '#123f63'),
  S('character-skin', 'rem', 'skin', '#e8b88a', '#c98d5a'),
  S('character-pack', 'rem', 'canvas-pack', '#8a4a21', '#4a2408'),
]);

export const BC_WRAP_BY_ID = Object.freeze(
  Object.fromEntries(BC_WRAP_SURFACES.map((s) => [s.id, s])),
);

export const BC_WRAP_LAYERS = Object.freeze(
  [...new Set(BC_WRAP_SURFACES.map((s) => s.layer))],
);

export function bcWrapSummary() {
  const byLayer = {};
  for (const s of BC_WRAP_SURFACES) {
    byLayer[s.layer] = (byLayer[s.layer] || 0) + 1;
  }
  return Object.freeze({
    surfaces: BC_WRAP_SURFACES.length,
    catalog: BC_WRAP_SURFACES.filter((s) => s.catalog).length,
    procedural: BC_WRAP_SURFACES.filter((s) => !s.catalog).length,
    dashSymbols: BC_WRAP_SURFACES.filter((s) => s.kind === 'dash').length,
    byLayer: Object.freeze(byLayer),
  });
}
