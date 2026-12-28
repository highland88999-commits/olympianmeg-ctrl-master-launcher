// lib/san-juan-laventille/true-size.js — San Juan-Laventille Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Caribbean remainder, Dec 27
// 2026, all 127 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { SAN_JUAN_LAVENTILLE_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const TTSL_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(SAN_JUAN_LAVENTILLE_CFG));
