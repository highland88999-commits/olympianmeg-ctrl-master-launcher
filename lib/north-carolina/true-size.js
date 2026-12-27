// lib/north-carolina/true-size.js — North Carolina Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World USA batch 9, Dec 26 2026), same
// stack as completed BC/Canada provinces via the generic
// region-world factory. Researched data in ./data.js; register,
// roads, rail and airports generated from real open data.
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { NORTH_CAROLINA_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const NC_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(NORTH_CAROLINA_CFG));
