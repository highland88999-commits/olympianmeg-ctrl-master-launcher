// lib/grand-cape-mount/true-size.js — Grand Cape Mount Layers 0-10 + Airports +
// register connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Master World Senegal+Gambia+
// Guinea-Bissau+Guinea+Sierra Leone+Liberia, Dec 28 2026, all 82 units), same stack as
// completed BC/Canada provinces, USA states and Mexico via the
// generic region-world factory. Researched data in ./data.js;
// register, roads, rail and airports generated from real open
// data (GeoNames / OpenStreetMap / OurAirports).
import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { GRAND_CAPE_MOUNT_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const LRGCM_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(GRAND_CAPE_MOUNT_CFG));
