// lib/adrar-mauritania/true-size.js — Adrar Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Mauritania+Mali+
// Burkina Faso+Niger, Dec 28 2026, all 75 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { ADRAR_MAURITANIA_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const MRAM_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(ADRAR_MAURITANIA_CFG));
