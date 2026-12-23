// lib/saskatchewan/roads.js — Saskatchewan Layer 4 roads + streetlights
// (Dec 23 2026). Real centrelines: Statistics Canada National
// Road Network (OGL-Canada) in roads-data.js; streetlights are
// modelled placement to municipal spacing/heights (local 7.6 m
// poles every 37 m, collector 9.1 m every 55 m staggered,
// arterial every 40 m; highways lit only near municipalities),
// not a fixture inventory. Widths representative by class.
import { SK_ROAD_NETWORK } from './roads-data.js';
import { makeRoadsLayer } from '../provinces/true-size-layers.js';

export const SK_ROADS = makeRoadsLayer(SK_ROAD_NETWORK, {"1": 95, "11": 92, "16": 92, "2": 88, "39": 84, "6": 82, "35": 80, "102": 78, "155": 78});
