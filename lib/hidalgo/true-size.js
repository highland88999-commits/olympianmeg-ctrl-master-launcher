// lib/hidalgo/true-size.js — Hidalgo Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Mexico batch 5, Dec 27 2026,
// fifth contiguous batch, 17 of 32 federal entities), same stack as
// completed BC/Canada provinces and USA states via the generic
// region-world factory. Researched data in ./data.js; register,
// roads, rail and airports generated from real open data
// (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { HIDALGO_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const HID_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(HIDALGO_CFG));
