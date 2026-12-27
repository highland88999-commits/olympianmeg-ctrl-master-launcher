// lib/maine/true-size.js — Maine Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World USA batch 12, Dec 27 2026,
// completing all 50 states + DC), same stack as completed
// BC/Canada provinces via the generic region-world factory.
// Researched data in ./data.js; register, roads, rail and
// airports generated from real open data.
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { MAINE_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const ME_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(MAINE_CFG));
