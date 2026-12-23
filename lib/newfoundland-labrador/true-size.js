// lib/newfoundland-labrador/true-size.js — Newfoundland and Labrador true-size mirror adapter
// (Dec 23 2026): Layer 0+1 REM register + true-size terrain on 1 unit = 1 metre terrain with
// scale-to-fit zoom, same stack as completed BC. St. John's spawn.
// Honest modelled vs surveyed labelling in infoLines; movers are
// modelled at true speeds, never live. No Google runtime,
// telemetry or keys — MAP SEARCH is REM's cross-check link only.
import { NEWFOUNDLAND_LABRADOR } from './geography.js';
import { NEWFOUNDLAND_LABRADOR_REGISTER, NEWFOUNDLAND_LABRADOR_REGISTER_META } from './register.js';

const G = NEWFOUNDLAND_LABRADOR;
const meta = NEWFOUNDLAND_LABRADOR_REGISTER_META;


const infoLines = [
  `Register: ${meta.registerTotal} municipalities plotted at true positions — ${meta.remCount} from Merlin's REM (Reverse Engineered Maps) verbatim (gold dots) + ${meta.patchCount} official patches REM was missing (cyan dots), covering ${meta.officialTotal} official municipalities. Representative points + population (GeoNames vintage): GeoNames CA dump, CC BY 4.0. Footprint discs are population-tier symbols, not boundaries. Search, target-lock and FLY THERE work on every entry. ` + (meta.registerTotal > meta.officialTotal ? 'Register holds more entries than the official total — the extra REM-only entries are kept verbatim and flagged in their notes, not hidden.' : ''),
  `Terrain: island of Newfoundland + mainland Labrador at 1 unit = 1 metre, scale-to-fit zoom province to street — the largest Atlantic province, St. John's to Torngat. Mount Caubvick 1,652 m (Torngat, Labrador–Quebec boundary; alternate figure 1,646 m flagged), island high The Cabox 814 m, Gros Morne 806 m. Coast simplified researched geometry through real anchors with peninsula bumps so coastal towns plot on land, elevation interpolated — a labelled mirror model, not a surveyed DEM. Register note: 42 REM + 233 official patches = 275 entries covering 274 official municipalities (3 cities, 266 towns, 5 Inuit community governments); REM entry Dildo is not in the current official incorporated list — kept verbatim and flagged. Other frames cite 276/277 municipalities; the 274 list used here is named in the evidence ledger.`,
];

export const NEWFOUNDLAND_LABRADOR_TRUE_SIZE = Object.freeze({
  name: 'Newfoundland and Labrador',
  layerTitle: '1 unit = 1 metre · Layer 0+1 REM register + true-size terrain',
  layerHeading: 'REM register on true-size Newfoundland and Labrador terrain, scale-to-fit zoom province to street.',
  slug: 'newfoundland-labrador',
  accent: '#fb923c',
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
  register: NEWFOUNDLAND_LABRADOR_REGISTER,
  registerMeta: NEWFOUNDLAND_LABRADOR_REGISTER_META,
  introDescent: true,
  fitAltM: 1600000,
});
