// lib/upper-takutu-upper-essequibo/true-size.js — Upper Takutu-Upper Essequibo Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Venezuela+Guyana+Suriname+
// French Guiana, Dec 27 2026, all 46 units complete), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { UPPER_TAKUTU_UPPER_ESSEQUIBO_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const GYUT_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(UPPER_TAKUTU_UPPER_ESSEQUIBO_CFG));
