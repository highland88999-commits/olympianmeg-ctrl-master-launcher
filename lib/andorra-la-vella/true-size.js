// lib/andorra-la-vella/true-size.js — Andorra la Vella Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Europe France+Monaco+Andorra, Dec 27
// 2026, all 106 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { ANDORRA_LA_VELLA_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const ADALV_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(ANDORRA_LA_VELLA_CFG));
