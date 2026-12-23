// lib/saskatchewan/rail.js — Saskatchewan Layer 5 rail + stations + trains
// (Dec 23 2026). Real track/station geometry: National Railway
// Network FEB2020 extract (OGL-Canada) in rail-data.js; Canadian
// Pacific labelled CPKC. Trains are modelled consists on real
// paths at true speeds (VIA 97/80, freight 64, shortline/tourist
// 40 km/h), not live positions or timetables.
import { SK_RAIL_NETWORK } from './rail-data.js';
import { makeRailLayer } from '../provinces/true-size-layers.js';

export const SK_RAIL = makeRailLayer(SK_RAIL_NETWORK, [{"id": "via-canadian-sk", "name": "VIA Rail \u00b7 The Canadian", "kind": "passenger", "operator": "Canadian National", "subdivisions": [], "speedKmh": 97, "cars": 10, "carM": 26, "color": "#f5c542"}, {"id": "via-churchill-sk", "name": "VIA Rail \u00b7 Winnipeg\u2013Churchill (SK stops)", "kind": "passenger", "operator": "Canadian National", "subdivisions": [], "speedKmh": 80, "cars": 5, "carM": 26, "color": "#f59e0b"}, {"id": "cn-freight-sk", "name": "CN freight", "kind": "freight", "operator": "Canadian National", "subdivisions": [], "speedKmh": 64, "cars": 40, "carM": 18, "color": "#dc2626"}, {"id": "cpkc-freight-sk", "name": "CPKC freight \u00b7 potash/grain", "kind": "freight", "operator": "Canadian Pacific", "subdivisions": [], "speedKmh": 64, "cars": 50, "carM": 18, "color": "#991b1b"}]);
