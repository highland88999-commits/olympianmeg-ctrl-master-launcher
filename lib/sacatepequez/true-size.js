// lib/sacatepequez/true-size.js — Sacatepéquez Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Guatemala all-22, Dec 27 2026,
// 22 of 22 departments, Guatemala complete), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { SACATEPEQUEZ_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const GTSA_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(SACATEPEQUEZ_CFG));
