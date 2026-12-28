// lib/qeqqata-kommunia/true-size.js — Qeqqata Kommunia Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Americas close + Europe start, Dec 27
// 2026, all 127 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { QEQQATA_KOMMUNIA_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const GLQK2_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(QEQQATA_KOMMUNIA_CFG));
