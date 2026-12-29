// lib/iles-eparses-de-l-ocean-indien/true-size.js — Iles Eparses de l'ocean Indien Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Antarctica finish, Dec 28 2026, all 7 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { ILES_EPARSES_DE_L_OCEAN_INDIEN_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const TFIED_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(ILES_EPARSES_DE_L_OCEAN_INDIEN_CFG));
