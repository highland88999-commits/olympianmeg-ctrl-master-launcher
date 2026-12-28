// lib/appenzell-ausserrhoden/true-size.js — Appenzell Ausserrhoden Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Europe Italy+Switzerland+Austria+Liechtenstein+San Marino+Vatican, Dec 28
// 2026, all 166 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { APPENZELL_AUSSERRHODEN_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const CHAA_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(APPENZELL_AUSSERRHODEN_CFG));
