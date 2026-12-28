// lib/barking-and-dagenham/true-size.js — Barking and Dagenham Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Europe UK, Dec 27
// 2026, all 236 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { BARKING_AND_DAGENHAM_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const GBBAD_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(BARKING_AND_DAGENHAM_CFG));
