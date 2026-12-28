// lib/territoire-de-belfort/true-size.js — Territoire de Belfort Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Europe France+Monaco+Andorra, Dec 27
// 2026, all 106 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { TERRITOIRE_DE_BELFORT_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const FRTDB_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(TERRITOIRE_DE_BELFORT_CFG));
