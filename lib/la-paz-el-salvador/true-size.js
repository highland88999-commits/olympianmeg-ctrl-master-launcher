// lib/la-paz-el-salvador/true-size.js — La Paz (El Salvador) Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Honduras+El Salvador, Dec 27 2026,
// Honduras 18 + El Salvador 14 complete), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { LA_PAZ_EL_SALVADOR_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const SVPA_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(LA_PAZ_EL_SALVADOR_CFG));
