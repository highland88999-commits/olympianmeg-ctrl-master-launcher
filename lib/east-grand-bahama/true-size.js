// lib/east-grand-bahama/true-size.js — East Grand Bahama Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Caribbean batch 1, Dec 27
// 2026, all 102 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { EAST_GRAND_BAHAMA_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const BSEG_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(EAST_GRAND_BAHAMA_CFG));
