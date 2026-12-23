// lib/nova-scotia/true-size.js — Nova Scotia true-size mirror adapter
// (Dec 23 2026): Layer 0+1 REM register + true-size terrain on 1 unit = 1 metre terrain with
// scale-to-fit zoom, same stack as completed BC. Halifax spawn.
// Honest modelled vs surveyed labelling in infoLines; movers are
// modelled at true speeds, never live. No Google runtime,
// telemetry or keys — MAP SEARCH is REM's cross-check link only.
import { NOVA_SCOTIA } from './geography.js';
import { NOVA_SCOTIA_REGISTER, NOVA_SCOTIA_REGISTER_META } from './register.js';

const G = NOVA_SCOTIA;
const meta = NOVA_SCOTIA_REGISTER_META;


const infoLines = [
  `Register: ${meta.registerTotal} municipalities plotted at true positions — ${meta.remCount} from Merlin's REM (Reverse Engineered Maps) verbatim (gold dots) + ${meta.patchCount} official patches REM was missing (cyan dots), covering ${meta.officialTotal} official municipalities. Representative points + population (GeoNames vintage): GeoNames CA dump, CC BY 4.0. Footprint discs are population-tier symbols, not boundaries. Search, target-lock and FLY THERE work on every entry. ` + (meta.registerTotal > meta.officialTotal ? 'Register holds more entries than the official total — the extra REM-only entries are kept verbatim and flagged in their notes, not hidden.' : ''),
  `Terrain: Nova Scotia peninsula + Cape Breton Island + Sable Island at 1 unit = 1 metre, scale-to-fit zoom province to street. White Hill 535 m is the high point (Cape Breton Highlands; some sources say 533 m). Coastline is simplified researched geometry through real anchors, elevation interpolated between researched anchors — a labelled mirror model, not a surveyed DEM. ~5,400 lakes province-wide; the named researched set is plotted.`,
];

export const NOVA_SCOTIA_TRUE_SIZE = Object.freeze({
  name: 'Nova Scotia',
  layerTitle: '1 unit = 1 metre · Layer 0+1 REM register + true-size terrain',
  layerHeading: 'REM register on true-size Nova Scotia terrain, scale-to-fit zoom province to street.',
  slug: 'nova-scotia',
  accent: '#38bdf8',
  bounds: G.bounds,
  spawnPlace: G.spawnPlace,
  places: G.places,
  placeByName: G.placeByName,
  forestZones: G.forestZones,
  forestZoneAt: G.forestZoneAt,
  elevationLatLon: G.elevationLatLon,
  isProvinceLand: G.isProvinceLand,
  isWaterLatLon: G.isWaterLatLon,
  portals: G.portals,
  infoLines,
  register: NOVA_SCOTIA_REGISTER,
  registerMeta: NOVA_SCOTIA_REGISTER_META,
  introDescent: true,
  fitAltM: 700000,
});
