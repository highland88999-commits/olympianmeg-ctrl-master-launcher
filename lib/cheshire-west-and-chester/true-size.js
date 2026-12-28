// lib/cheshire-west-and-chester/true-size.js — Cheshire West and Chester Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Europe UK, Dec 27
// 2026, all 236 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { CHESHIRE_WEST_AND_CHESTER_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const GBCWA_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(CHESHIRE_WEST_AND_CHESTER_CFG));
