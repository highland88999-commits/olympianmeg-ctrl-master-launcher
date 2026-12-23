// lib/manitoba/rail.js — Manitoba Layer 5 rail + stations + trains
// (Dec 23 2026). Real track/station geometry: National Railway
// Network FEB2020 extract (OGL-Canada) in rail-data.js; Canadian
// Pacific labelled CPKC. Trains are modelled consists on real
// paths at true speeds (VIA 97/80, freight 64, shortline/tourist
// 40 km/h), not live positions or timetables.
import { MB_RAIL_NETWORK } from './rail-data.js';
import { makeRailLayer } from '../provinces/true-size-layers.js';

export const MB_RAIL = makeRailLayer(MB_RAIL_NETWORK, [{"id": "via-churchill-mb", "name": "VIA Rail \u00b7 Winnipeg\u2013Churchill", "kind": "passenger", "operator": "Canadian National", "subdivisions": [], "speedKmh": 80, "cars": 6, "carM": 26, "color": "#f5c542"}, {"id": "hudson-bay-railway", "name": "Hudson Bay Railway freight", "kind": "freight", "operator": "Hudson Bay Railway", "subdivisions": [], "speedKmh": 40, "cars": 30, "carM": 18, "color": "#0ea5e9"}, {"id": "cn-freight-mb", "name": "CN freight", "kind": "freight", "operator": "Canadian National", "subdivisions": [], "speedKmh": 64, "cars": 40, "carM": 18, "color": "#dc2626"}, {"id": "cpkc-freight-mb", "name": "CPKC freight", "kind": "freight", "operator": "Canadian Pacific", "subdivisions": [], "speedKmh": 64, "cars": 40, "carM": 18, "color": "#991b1b"}]);
