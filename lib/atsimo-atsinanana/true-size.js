// lib/atsimo-atsinanana/true-size.js — Atsimo-Atsinanana Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Africa finish, Dec 28 2026, all 130 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { ATSIMO_ATSINANANA_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const MGAA2_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(ATSIMO_ATSINANANA_CFG));
