// lib/kinshasa-city/true-size.js — Kinshasa City Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Equatorial Guinea+Gabon+Republic of the Congo+
// DR Congo, Dec 28 2026, all 39 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { KINSHASA_CITY_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const CDKC_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(KINSHASA_CITY_CFG));
