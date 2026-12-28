// lib/matabeleland-south/true-size.js — Matabeleland South Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Angola+Zambia+Zimbabwe, Dec 28 2026, all 38 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { MATABELELAND_SOUTH_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const ZWMS_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(MATABELELAND_SOUTH_CFG));
