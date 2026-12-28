// lib/chinandega/true-size.js — Chinandega Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Nicaragua+Costa Rica+Panama, Dec 27 2026,
// Nicaragua 17 + Costa Rica 7 + Panama 13 complete), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { CHINANDEGA_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const NICI_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(CHINANDEGA_CFG));
