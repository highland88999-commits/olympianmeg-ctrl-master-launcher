// lib/ontario/true-size.js — Ontario Layers 0–10 + Airports +
// REM connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Merlin, Dec 23 2026), same stack as
// completed BC via the generic factory. Researched data in
// ./data.js; register in lib/rem/on-register.js (REM 48 verbatim
// + 396 official patches = 444); roads/rail generated NRN/NRWN.

import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { ONTARIO_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const ON_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(ONTARIO_CFG));
