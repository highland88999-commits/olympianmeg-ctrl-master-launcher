// lib/dadra-and-nagar-haveli-and-daman-and-diu/true-size.js — Dadra and Nagar Haveli and Daman and Diu Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Asia Pakistan+India, Dec 28 2026, all 44 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { DADRA_AND_NAGAR_HAVELI_AND_DAMAN_AND_DIU_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const INDAN_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(DADRA_AND_NAGAR_HAVELI_AND_DAMAN_AND_DIU_CFG));
