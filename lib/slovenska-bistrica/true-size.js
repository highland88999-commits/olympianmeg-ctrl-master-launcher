// lib/slovenska-bistrica/true-size.js — Slovenska Bistrica Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Europe Slovenia+Croatia+Bosnia+Serbia+Montenegro+Albania+North Macedonia, Dec 28
// 2026, all 374 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { SLOVENSKA_BISTRICA_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const SISB_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(SLOVENSKA_BISTRICA_CFG));
