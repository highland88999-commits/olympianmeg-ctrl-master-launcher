// lib/yau-tsim-mong/true-size.js — Yau Tsim Mong Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Asia China+Mongolia+Taiwan+Hong Kong+Macau, Dec 28 2026, all 94 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { YAU_TSIM_MONG_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const HKYTM_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(YAU_TSIM_MONG_CFG));
