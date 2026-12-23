// lib/prince-edward-island/true-size.js — Prince Edward Island true-size mirror adapter
// (Dec 23 2026): Layer 0+1 REM register + true-size terrain on 1 unit = 1 metre terrain with
// scale-to-fit zoom, same stack as completed BC. Charlottetown spawn.
// Honest modelled vs surveyed labelling in infoLines; movers are
// modelled at true speeds, never live. No Google runtime,
// telemetry or keys — MAP SEARCH is REM's cross-check link only.
import { PRINCE_EDWARD_ISLAND } from './geography.js';
import { PRINCE_EDWARD_ISLAND_REGISTER, PRINCE_EDWARD_ISLAND_REGISTER_META } from './register.js';

const G = PRINCE_EDWARD_ISLAND;
const meta = PRINCE_EDWARD_ISLAND_REGISTER_META;


const infoLines = [
  `Register: ${meta.registerTotal} municipalities plotted at true positions — ${meta.remCount} from Merlin's REM (Reverse Engineered Maps) verbatim (gold dots) + ${meta.patchCount} official patches REM was missing (cyan dots), covering ${meta.officialTotal} official municipalities. Representative points + population (GeoNames vintage): GeoNames CA dump, CC BY 4.0. Footprint discs are population-tier symbols, not boundaries. Search, target-lock and FLY THERE work on every entry. ` + (meta.registerTotal > meta.officialTotal ? 'Register holds more entries than the official total — the extra REM-only entries are kept verbatim and flagged in their notes, not hidden.' : ''),
  `Terrain: the whole island North Cape to East Point at 1 unit = 1 metre, scale-to-fit zoom island to street. Springton Peak 142 m is the high point — Canada's lowest provincial summit. Red sandstone coast simplified researched geometry through real anchors, elevation interpolated — a labelled mirror model, not a surveyed DEM. Smallest province, ~224 km tip to tip.`,
];

export const PRINCE_EDWARD_ISLAND_TRUE_SIZE = Object.freeze({
  name: 'Prince Edward Island',
  layerTitle: '1 unit = 1 metre · Layer 0+1 REM register + true-size terrain',
  layerHeading: 'REM register on true-size Prince Edward Island terrain, scale-to-fit zoom province to street.',
  slug: 'prince-edward-island',
  accent: '#f472b6',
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
  register: PRINCE_EDWARD_ISLAND_REGISTER,
  registerMeta: PRINCE_EDWARD_ISLAND_REGISTER_META,
  introDescent: true,
  fitAltM: 380000,
});
