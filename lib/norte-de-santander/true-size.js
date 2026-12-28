// lib/norte-de-santander/true-size.js — Norte de Santander Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Colombia+Ecuador, Dec 27 2026,
// Colombia 33 + Ecuador 24 complete), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { NORTE_DE_SANTANDER_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const CONSA_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(NORTE_DE_SANTANDER_CFG));
