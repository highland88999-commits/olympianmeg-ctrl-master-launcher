// lib/saskatchewan/true-size.js — Saskatchewan true-size mirror adapter
// (Dec 23 2026): Layer 0+1 REM register + true-size terrain + Layer 2 water on 1 unit = 1 metre terrain with
// scale-to-fit zoom, same stack as completed BC. Saskatoon spawn; Regina has no passenger train (CPKC freight only), labelled honestly.
// Honest modelled vs surveyed labelling in infoLines; movers are
// modelled at true speeds, never live. No Google runtime,
// telemetry or keys — MAP SEARCH is REM's cross-check link only.
import { SASKATCHEWAN } from './geography.js';
import { SK_REGISTER, SK_REGISTER_META } from '../rem/sk-register.js';
import { SK_WATER } from './water.js';

const G = SASKATCHEWAN;
const meta = SK_REGISTER_META;
const infoLines = [
  `Register: ${meta.total} municipalities plotted at true positions — ${meta.remCount} from Merlin's REM (Reverse Engineered Maps) verbatim (gold dots) + ${meta.patchCount} official patches REM was missing (cyan dots). Official total: ${meta.officialNote}. Register vs official residual is named, not hidden: the GeoNames ADM2 patch layer lags amalgamations and some urban municipalities, and REM duplicates/errors are kept verbatim and flagged (${meta.typeDisagreements.length} disagreements, ${meta.unmatched.length} unmatched plotted as unknown). Coordinates/population/elevation: GeoNames (CC BY 4.0).`,
  `Layer 2 water: ${SK_WATER.summary.lakes} lakes/reservoirs at researched surface elevations (simplified ellipse shorelines, not surveyed), ${SK_WATER.summary.rivers} rivers source to mouth with representative true-metre widths + centreline symbol at province zoom, ${SK_WATER.summary.waterfalls} waterfalls at researched heights. HUD names the water under screen centre.`,
];

export const SK_TRUE_SIZE = Object.freeze({
  name: 'Saskatchewan',
  layerTitle: '1 unit = 1 metre · Layer 2 water',
  layerHeading: 'Layer 0+1 REM register + true-size terrain + Layer 2 water on true-size terrain.',
  slug: 'saskatchewan',
  accent: '#16a34a',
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
  water: SK_WATER,
  register: SK_REGISTER,
  registerMeta: SK_REGISTER_META,
  introDescent: true,
  fitAltM: 1350000,
});
