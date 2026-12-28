// lib/la-libertad-peru/true-size.js — La Libertad Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Peru+Bolivia, Dec 27 2026,
// Peru 25 regions + Lima Province + Bolivia 9 complete), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { LA_LIBERTAD_PERU_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const PELAL_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(LA_LIBERTAD_PERU_CFG));
