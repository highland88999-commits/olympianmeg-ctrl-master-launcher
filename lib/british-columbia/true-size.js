// lib/british-columbia/true-size.js — British Columbia Layer 0+1+2+3+4+5:
// REM register plotted on true-size landmass/terrain with
// scale-to-fit zoom (Merlin, Dec 22-23 2026). This true version
// overwrites the compressed/cluttered /british-columbia route;
// this adapter feeds the shared TrueSizeProvincePage/Scene with
// BC's researched geography (lib/british-columbia/geography.js)
// plus the Layer 0 register (lib/rem/bc-register.js: REM 115
// verbatim + 46 official patches = all 161 municipalities).

import {
  BC_BOUNDS, BC_PLACES, BC_FOREST_ZONES, BC_PORTALS, placeByName,
  elevationLatLon, isBcLandLatLon, isWaterLatLon, forestZoneAt,
} from './geography.js';
import { BC_REGISTER, BC_REGISTER_META } from '../rem/bc-register.js';
import { BC_WATER } from './water.js';
import { BC_ROADS } from './roads.js';
import { BC_RAIL } from './rail.js';
import { BC_PLACEMENT_SUMMARY, withBcPlacement } from '../rem/bc-placement.js';

export const BC_TRUE_SIZE = Object.freeze({
  name: 'British Columbia',
  slug: 'british-columbia',
  accent: '#2dd4bf',
  bounds: BC_BOUNDS,
  spawnPlace: 'Vancouver',
  // Terrain flattening / nearest-town HUD use the researched
  // 31-place geography; register places plot as dots + labels.
  places: BC_PLACES,
  placeByName,
  forestZones: BC_FOREST_ZONES,
  forestZoneAt,
  elevationLatLon,
  isProvinceLand: isBcLandLatLon,
  isWaterLatLon,
  portals: BC_PORTALS,
  water: BC_WATER, // Layer 2: sea/lakes/rivers/waterfalls
  roads: BC_ROADS, // Layer 4: NRN highways/streets + modelled streetlights
  rail: BC_RAIL, // Layer 5: NRWN track/stations + modelled trains
  register: BC_REGISTER.map(withBcPlacement), // Layer 3 validated placement
  placementSummary: BC_PLACEMENT_SUMMARY,
  registerMeta: BC_REGISTER_META,
  introDescent: true, // Map Node world->you: fit BC, descend to spawn
  fitAltM: 1450000, // whole province on screen
});
