// lib/distrito-federal-brazil/true-size.js — Distrito Federal Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Brazil, Dec 27 2026,
// 26 states + Distrito Federal complete), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { DISTRITO_FEDERAL_BRAZIL_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const BRDF_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(DISTRITO_FEDERAL_BRAZIL_CFG));
