// lib/ville-de-n-djamena/true-size.js — Ville de N'Djamena Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Cameroon+Central African
// Republic+Chad, Dec 28 2026, all 49 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { VILLE_DE_N_DJAMENA_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const TDVDN_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(VILLE_DE_N_DJAMENA_CFG));
