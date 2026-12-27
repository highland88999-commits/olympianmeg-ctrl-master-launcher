// lib/michoacan/true-size.js — Michoacán Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Mexico batch 6, Dec 27 2026,
// sixth contiguous batch, 20 of 32 federal entities), same stack as
// completed BC/Canada provinces and USA states via the generic
// region-world factory. Researched data in ./data.js; register,
// roads, rail and airports generated from real open data
// (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { MICHOACAN_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const MIC_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(MICHOACAN_CFG));
