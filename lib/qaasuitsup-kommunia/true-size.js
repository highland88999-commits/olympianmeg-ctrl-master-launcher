// lib/qaasuitsup-kommunia/true-size.js — Qaasuitsup Kommunia Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Americas close + Europe start, Dec 27
// 2026, all 127 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { QAASUITSUP_KOMMUNIA_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const GLQK_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(QAASUITSUP_KOMMUNIA_CFG));
