// lib/mae-hong-son/true-size.js — Mae Hong Son Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Asia Myanmar+Thailand+Laos+Cambodia+Vietnam, Dec 28 2026, all 195 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { MAE_HONG_SON_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const THMHS_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(MAE_HONG_SON_CFG));
