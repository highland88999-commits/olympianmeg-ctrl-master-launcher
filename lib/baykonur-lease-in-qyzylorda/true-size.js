// lib/baykonur-lease-in-qyzylorda/true-size.js — Baykonur lease in Qyzylorda Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Asia Japan+South Korea+North Korea+Timor-Leste+Territories, Dec 28 2026, all 96 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { BAYKONUR_LEASE_IN_QYZYLORDA_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const KABBLI_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(BAYKONUR_LEASE_IN_QYZYLORDA_CFG));
