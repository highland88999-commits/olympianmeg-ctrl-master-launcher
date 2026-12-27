// lib/islas-de-la-bahia/true-size.js — Islas de la Bahía Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Honduras+El Salvador, Dec 27 2026,
// Honduras 18 + El Salvador 14 complete), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { ISLAS_DE_LA_BAHIA_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const HNIB_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(ISLAS_DE_LA_BAHIA_CFG));
