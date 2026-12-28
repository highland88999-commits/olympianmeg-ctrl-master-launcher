// lib/santo-domingo-de-los-tsachilas/true-size.js — Santo Domingo de los Tsáchilas Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Colombia+Ecuador, Dec 27 2026,
// Colombia 33 + Ecuador 24 complete), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { SANTO_DOMINGO_DE_LOS_TSACHILAS_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const ECSDT_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(SANTO_DOMINGO_DE_LOS_TSACHILAS_CFG));
