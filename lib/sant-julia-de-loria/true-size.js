// lib/sant-julia-de-loria/true-size.js — Sant Julià de Lòria Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Europe France+Monaco+Andorra, Dec 27
// 2026, all 106 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { SANT_JULIA_DE_LORIA_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const ADSJD_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(SANT_JULIA_DE_LORIA_CFG));
