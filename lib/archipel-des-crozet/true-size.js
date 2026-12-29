// lib/archipel-des-crozet/true-size.js — Archipel des Crozet Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Antarctica finish, Dec 28 2026, all 7 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { ARCHIPEL_DES_CROZET_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const TFADC_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(ARCHIPEL_DES_CROZET_CFG));
