// lib/ahuachapan/true-size.js — Ahuachapán Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Honduras+El Salvador, Dec 27 2026,
// Honduras 18 + El Salvador 14 complete), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { AHUACHAPAN_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const SVAH_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(AHUACHAPAN_CFG));
