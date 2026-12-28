// lib/buenos-aires/true-size.js — Buenos Aires Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Argentina, Dec 27 2026,
// 23 provinces + Ciudad de Buenos Aires complete), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { BUENOS_AIRES_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const ARB_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(BUENOS_AIRES_CFG));
