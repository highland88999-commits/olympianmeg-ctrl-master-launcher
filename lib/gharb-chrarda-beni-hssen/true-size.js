// lib/gharb-chrarda-beni-hssen/true-size.js — Gharb - Chrarda - Béni Hssen Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Kosovo+Morocco+
// Algeria+Tunisia, Dec 28 2026, all 117 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { GHARB_CHRARDA_BENI_HSSEN_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const MAGCB_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(GHARB_CHRARDA_BENI_HSSEN_CFG));
