// lib/massachusetts/true-size.js — Massachusetts Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World USA batch 11, Dec 26 2026), same
// stack as completed BC/Canada provinces via the generic
// region-world factory. Researched data in ./data.js; register,
// roads, rail and airports generated from real open data.
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { MASSACHUSETTS_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const MA_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(MASSACHUSETTS_CFG));
