// lib/saint-patrick-saint-vincent-and-the-grenadines/true-size.js — Saint Patrick Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Caribbean remainder, Dec 27
// 2026, all 127 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { SAINT_PATRICK_SAINT_VINCENT_AND_THE_GRENADINES_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const VCPA_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(SAINT_PATRICK_SAINT_VINCENT_AND_THE_GRENADINES_CFG));
