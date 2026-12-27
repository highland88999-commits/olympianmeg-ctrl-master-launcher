// lib/baja-california-sur/true-size.js — Baja California Sur Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Mexico batch 1, Dec 27 2026,
// first contiguous batch of 32 federal entities), same stack as
// completed BC/Canada provinces and USA states via the generic
// region-world factory. Researched data in ./data.js; register,
// roads, rail and airports generated from real open data
// (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { BAJA_CALIFORNIA_SUR_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const BCS_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(BAJA_CALIFORNIA_SUR_CFG));
