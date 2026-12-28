// lib/tajura-wa-an-nawahi-al-arba/true-size.js — Tajura' wa an Nawahi al Arba Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Libya+Egypt+Sudan+
// Western Sahara, Dec 28 2026, all 67 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { TAJURA_WA_AN_NAWAHI_AL_ARBA_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const LYTWA_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(TAJURA_WA_AN_NAWAHI_AL_ARBA_CFG));
