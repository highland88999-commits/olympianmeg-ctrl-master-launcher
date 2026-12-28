// lib/tamil-nadu/true-size.js — Tamil Nadu Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Asia Pakistan+India, Dec 28 2026, all 44 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { TAMIL_NADU_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const INTN_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(TAMIL_NADU_CFG));
