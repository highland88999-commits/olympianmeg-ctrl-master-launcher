// lib/argyll-and-bute/true-size.js — Argyll and Bute Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Europe UK, Dec 27
// 2026, all 236 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { ARGYLL_AND_BUTE_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const GBAAB_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(ARGYLL_AND_BUTE_CFG));
