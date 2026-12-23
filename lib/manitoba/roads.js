// lib/manitoba/roads.js — Manitoba Layer 4 roads + streetlights
// (Dec 23 2026). Real centrelines: Statistics Canada National
// Road Network (OGL-Canada) in roads-data.js; streetlights are
// modelled placement to municipal spacing/heights (local 7.6 m
// poles every 37 m, collector 9.1 m every 55 m staggered,
// arterial every 40 m; highways lit only near municipalities),
// not a fixture inventory. Widths representative by class.
import { MB_ROAD_NETWORK } from './roads-data.js';
import { makeRoadsLayer } from '../provinces/true-size-layers.js';

export const MB_ROADS = makeRoadsLayer(MB_ROAD_NETWORK, {"1": 95, "75": 90, "6": 90, "16": 88, "10": 86, "100": 82, "101": 82});
