// lib/saint-louis-senegal/true-size.js — Saint-Louis Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Senegal+Gambia+
// Guinea-Bissau+Guinea+Sierra Leone+Liberia, Dec 28 2026, all 82 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { SAINT_LOUIS_SENEGAL_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const SNSLS_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(SAINT_LOUIS_SENEGAL_CFG));
