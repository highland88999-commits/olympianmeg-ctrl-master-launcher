// lib/san-luis-potosi/true-size.js — San Luis Potosí Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Mexico batch 4, Dec 27 2026,
// fourth contiguous batch, 13 of 32 federal entities), same stack as
// completed BC/Canada provinces and USA states via the generic
// region-world factory. Researched data in ./data.js; register,
// roads, rail and airports generated from real open data
// (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { SAN_LUIS_POTOSI_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const SLP_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(SAN_LUIS_POTOSI_CFG));
