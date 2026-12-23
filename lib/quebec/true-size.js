// lib/quebec/true-size.js — Quebec Layers 0–10 + Airports +
// REM connected on true-size terrain (1 unit = 1 metre) with
// scale-to-fit zoom (Merlin, Dec 23 2026), same stack as
// completed BC via the generic factory. Researched data in
// ./data.js; register in lib/rem/qc-register.js (REM 34 verbatim
// + 1,089 official patches = 1,123); roads/rail generated NRN/NRWN.

import { buildTrueSizeProvince } from '../provinces/true-size-factory.js';
import { QUEBEC_CFG } from './data.js';
import { withPopulationTraffic } from '../provinces/population-traffic.js';

export const QC_TRUE_SIZE = withPopulationTraffic(buildTrueSizeProvince(QUEBEC_CFG));
