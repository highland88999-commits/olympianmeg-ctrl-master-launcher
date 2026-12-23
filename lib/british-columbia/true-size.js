// lib/british-columbia/true-size.js — British Columbia Layer 0+1:
// REM register plotted on true-size landmass/terrain with
// scale-to-fit zoom (Merlin, Dec 22-23 2026). The compressed
// /british-columbia mirror stays live until this is phone-proven;
// this adapter feeds the shared TrueSizeProvincePage/Scene with
// BC's researched geography (lib/british-columbia/geography.js)
// plus the Layer 0 register (lib/rem/bc-register.js: REM 115
// verbatim + 46 official patches = all 161 municipalities).

import {
  BC_BOUNDS, BC_PLACES, BC_FOREST_ZONES, BC_PORTALS, placeByName,
  elevationLatLon, isBcLandLatLon, isWaterLatLon, forestZoneAt,
} from './geography.js';
import { BC_REGISTER, BC_REGISTER_META } from '../rem/bc-register.js';

export const BC_TRUE_SIZE = Object.freeze({
  name: 'British Columbia',
  slug: 'british-columbia-true',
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
  portals: Object.freeze([
    ...BC_PORTALS,
    Object.freeze({
      label: 'British Columbia (compressed mirror)',
      short: 'BC 1:869', route: '/british-columbia', kind: 'city',
    }),
  ]),
  register: BC_REGISTER,
  registerMeta: BC_REGISTER_META,
  introDescent: true, // Map Node world->you: fit BC, descend to spawn
  fitAltM: 1450000, // whole province on screen
});
