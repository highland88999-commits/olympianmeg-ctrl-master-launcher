// lib/racha-lechkhumi-kvemo-svaneti/true-size.js — Racha-Lechkhumi-Kvemo Svaneti Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Asia start, Dec 28 2026, all 130 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { RACHA_LECHKHUMI_KVEMO_SVANETI_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const GERLK_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(RACHA_LECHKHUMI_KVEMO_SVANETI_CFG));
