// lib/alberta/rail.js — Alberta Layer 5 rail + stations + trains
// (Dec 23 2026). Real track/station geometry: National Railway
// Network FEB2020 extract (OGL-Canada) in rail-data.js; Canadian
// Pacific labelled CPKC. Trains are modelled consists on real
// paths at true speeds (VIA 97/80, freight 64, shortline/tourist
// 40 km/h), not live positions or timetables.
import { AB_RAIL_NETWORK } from './rail-data.js';
import { makeRailLayer } from '../provinces/true-size-layers.js';

export const AB_RAIL = makeRailLayer(AB_RAIL_NETWORK, [{"id": "via-canadian-ab", "name": "VIA Rail \u00b7 The Canadian", "kind": "passenger", "operator": "Canadian National", "subdivisions": [], "speedKmh": 97, "cars": 10, "carM": 26, "color": "#f5c542"}, {"id": "rocky-ab", "name": "Rocky Mountaineer \u00b7 Banff", "kind": "passenger", "operator": "Canadian Pacific", "subdivisions": [], "speedKmh": 64, "cars": 12, "carM": 26, "color": "#1d4ed8"}, {"id": "cn-freight-ab", "name": "CN freight", "kind": "freight", "operator": "Canadian National", "subdivisions": [], "speedKmh": 64, "cars": 40, "carM": 18, "color": "#dc2626"}, {"id": "cpkc-freight-ab", "name": "CPKC freight", "kind": "freight", "operator": "Canadian Pacific", "subdivisions": [], "speedKmh": 64, "cars": 40, "carM": 18, "color": "#991b1b"}, {"id": "alberta-prairie", "name": "Alberta Prairie Railway steam", "kind": "tourist", "operator": "", "subdivisions": [], "speedKmh": 40, "cars": 5, "carM": 20, "color": "#78350f"}]);
