// lib/saskatchewan/true-size.js — Saskatchewan true-size mirror adapter
// (Dec 23 2026): Layer 0+1 REM register + true-size terrain + Layer 2 water + Layer 3 REM placement validation + Layer 4 roads + streetlights + Layer 5 rail + stations + trains + Layer 6 bridges/tunnels/ferries/ports + Layer 7 power/dams/water-sewer underground + Layer 8 buildings/landmarks/addresses + Layer 9 parks/farms/forests/picnic + Airports runways/routes + Layer 10 life + REM connected final + texture wraps every layer on 1 unit = 1 metre terrain with
// scale-to-fit zoom, same stack as completed BC. Saskatoon spawn; Regina has no passenger train (CPKC freight only), labelled honestly.
// Honest modelled vs surveyed labelling in infoLines; movers are
// modelled at true speeds, never live. No Google runtime,
// telemetry or keys — MAP SEARCH is REM's cross-check link only.
import { SASKATCHEWAN } from './geography.js';
import { SK_REGISTER, SK_REGISTER_META } from '../rem/sk-register.js';
import { SK_PLACEMENT_SUMMARY, withSkPlacement } from '../rem/sk-placement.js';
import { SK_WATER } from './water.js';
import { SK_ROADS } from './roads.js';
import { SK_RAIL } from './rail.js';
import { SK_CROSSINGS, SK_UTILITIES, SK_BUILT, SK_NATURE, SK_AIRPORTS, SK_LIFE } from './layers.js';
import { PROVINCE_WRAP_SURFACES, provinceWrapSummary } from '../provinces/true-size-layers.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

const G = SASKATCHEWAN;
const meta = SK_REGISTER_META;
const infoLines = [
  `Register: ${meta.total} municipalities plotted at true positions — ${meta.remCount} from Merlin's REM (Reverse Engineered Maps) verbatim (gold dots) + ${meta.patchCount} official patches REM was missing (cyan dots). Official total: ${meta.officialNote}. Register vs official residual is named, not hidden: the GeoNames ADM2 patch layer lags amalgamations and some urban municipalities, and REM duplicates/errors are kept verbatim and flagged (${meta.typeDisagreements.length} disagreements, ${meta.unmatched.length} unmatched plotted as unknown). Coordinates/population/elevation: GeoNames (CC BY 4.0).`,
  `Layer 2 water: ${SK_WATER.summary.lakes} lakes/reservoirs at researched surface elevations (simplified ellipse shorelines, not surveyed), ${SK_WATER.summary.rivers} rivers source to mouth with representative true-metre widths + centreline symbol at province zoom, ${SK_WATER.summary.waterfalls} waterfalls at researched heights. HUD names the water under screen centre.`,
  `Layer 3 placement validation: ${SK_PLACEMENT_SUMMARY.inside}/${SK_PLACEMENT_SUMMARY.total} register points inside province bounds; ${SK_PLACEMENT_SUMMARY.crossMatched} cross-checked against the GeoNames ADM2 point of the same municipality, median difference ${SK_PLACEMENT_SUMMARY.medianCrossM.toLocaleString()} m, worst ${SK_PLACEMENT_SUMMARY.worstCross} at ${(SK_PLACEMENT_SUMMARY.worstCrossM / 1000).toFixed(1)} km (representative points differ by definition; outliers named, nothing silently moved). Signposts name + REM type; footprint discs are population-tier symbols, not boundaries.`,
  `Layer 4 roads + streetlights: real centrelines from Statistics Canada National Road Network (OGL-Canada) — ${SK_ROADS.summary.routes} numbered routes, ${SK_ROADS.summary.highwayKm.toLocaleString()} km centreline (dual carriageways twice), ${SK_ROADS.summary.heldStreetsMatched}/${SK_ROADS.summary.heldStreetsTotal} researched named streets matched to real geometry with address ranges. True-width ribbons by class + centreline symbol at province zoom. Streetlights modelled to municipal spacing/heights, highways lit only near towns — placement model, not inventory. HUD names nearest road.`,
  `Layer 5 rail + stations + trains: National Railway Network (OGL-Canada, FEB2020 vintage, Canadian Pacific labelled CPKC) — ${SK_RAIL.summary.trackSegmentsFetched.toLocaleString()} track segments, ${SK_RAIL.summary.trackKm.toLocaleString()} km simplified centreline (${SK_RAIL.summary.mainKm.toLocaleString()} km main), ${SK_RAIL.summary.subdivisions.length} subdivisions, ${SK_RAIL.summary.stations} stations (${SK_RAIL.summary.passengerStations} passenger, ${SK_RAIL.summary.mixedStations} mixed, ${SK_RAIL.summary.freightStations} freight). Modelled trains on real paths at true speeds, not live. HUD names nearest station.`,
  `Layer 6 crossings: ${G.bridges.length} named bridges, ${G.tunnels.length} tunnels, ${G.caves.length} caves/underground, ${G.ferryTerminals.length} ferry terminals, ${G.ferries.length} ferry routes with modelled crossings, ${G.ports.length} ports/intermodal hubs — researched anchors, representative structure detail.`,
  `Layer 7 utilities: ${G.dams.length} dams/generating stations with published MW (capacity, never live output), ${G.powerLines.length} modelled transmission corridors (labelled modelled, not surveyed right-of-way), substations at host places, ${G.waterSystems.length} water/wastewater facilities with modelled underground pipes.`,
  `Layer 8 built: ${G.landmarks.length} landmarks, towers at true heights, modelled building clusters at ${G.places.length} researched places (modelled archetypes, not footprint extracts), ${G.streets.length} researched named streets and ${G.addressPlaques.length} address plaques on the odd/even law.`,
  `Layer 9 nature: ${G.parks.length} parks at researched areas (simplified discs, not surveyed boundaries), ${G.farms.length} farm regions, ${G.forestZones.length} forest/vegetation zones with species, ${G.picnicSites.length} picnic sites — exact table counts only where researched, labelled estimate ranges elsewhere, tables at true 1.8 m size.`,
  `Airports: OurAirports open-data curated subset with runways at true length/width/heading and modelled routes at true cruise speeds — modelled scheduled pattern, not live positions, timetables or navigation data.`,
  `Layer 10 life: modelled traffic on researched highways at true road speeds, vessels at true knots, people density by place, animal habitat patterns (not tracked), climate normals (not live weather; true local time governs day/night). All life modelled, never live tracking.`,
  `REM connected final: REM directory in-world over this same register — search name or type, filter, tap to target-lock at the true plotted position, FLY THERE. Texture wraps on every layer: 60 mirrored surfaces (catalog art where it fits, procedural elsewhere), dashed wrap patterns on map-symbol lines, no bare surfaces.`,
];

export const SK_TRUE_SIZE = withPopulationTraffic(Object.freeze({
  name: 'Saskatchewan',
  layerTitle: '1 unit = 1 metre · REM connected final + texture wraps every layer',
  layerHeading: 'Layer 0+1 REM register + true-size terrain + Layer 2 water + Layer 3 REM placement validation + Layer 4 roads + streetlights + Layer 5 rail + stations + trains + Layer 6 bridges/tunnels/ferries/ports + Layer 7 power/dams/water-sewer underground + Layer 8 buildings/landmarks/addresses + Layer 9 parks/farms/forests/picnic + Airports runways/routes + Layer 10 life + REM connected final + texture wraps every layer on true-size terrain.',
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
  roads: SK_ROADS,
  rail: SK_RAIL,
  extraLayers: [SK_CROSSINGS, SK_UTILITIES, SK_BUILT, SK_NATURE, SK_AIRPORTS, SK_LIFE],
  register: SK_REGISTER.map(withSkPlacement),
  placementSummary: SK_PLACEMENT_SUMMARY,
  registerMeta: SK_REGISTER_META,
  wraps: PROVINCE_WRAP_SURFACES,
  wrapSummary: provinceWrapSummary(),
  introDescent: true,
  fitAltM: 1350000,
}));
