// lib/new-brunswick/true-size.js — New Brunswick Layers 0–10 +
// Airports + REM connected on true-size terrain (1 unit = 1
// metre) with scale-to-fit zoom (Merlin, Dec 23 2026), same
// stack as completed BC via the generic factory. Researched
// data in ./data.js; register in lib/rem/nb-register.js (REM 54
// verbatim + 24 official patches = 78 incl. Sackville historical
// entry; 77 official); roads/rail generated NRN/NRWN.

import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { NEW_BRUNSWICK_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const NB_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(NEW_BRUNSWICK_CFG));
