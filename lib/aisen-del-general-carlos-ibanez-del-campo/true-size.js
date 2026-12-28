// lib/aisen-del-general-carlos-ibanez-del-campo/true-size.js — Aisén del General Carlos Ibáñez del Campo Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Paraguay+Uruguay+Chile, Dec 27 2026,
// 26 states + Distrito Federal complete), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { AISEN_DEL_GENERAL_CARLOS_IBANEZ_DEL_CAMPO_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const CLAI_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(AISEN_DEL_GENERAL_CARLOS_IBANEZ_DEL_CAMPO_CFG));
