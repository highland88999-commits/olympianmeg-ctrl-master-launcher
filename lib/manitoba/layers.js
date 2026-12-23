// lib/manitoba/layers.js — Manitoba Layers 6-10 + Airports extra
// layers (Dec 23 2026), generic builders from the BC stack over
// researched geography. Every marker/line/mover names a mirrored
// texture wrap; modelled vs surveyed is labelled in INFO.
// Hudson Bay coast ~1,400 km; Port of Churchill is the only Arctic seaport on the North American rail grid. Red River Floodway is an open channel, not a tunnel. Baldy Mountain 832 m is Manitoba's highest point.
import { MANITOBA } from './geography.js';
import { MB_AIRPORT_DATA } from './airports-data.js';
import {
  crossingsLayer, utilitiesLayer, builtLayer, natureLayer,
  airportsLayer, lifeLayer,
} from '../provinces/true-size-layers.js';

export const MB_CROSSINGS = crossingsLayer(MANITOBA, { ferrySpeedKmh: 11 });
export const MB_UTILITIES = utilitiesLayer(MANITOBA);
export const MB_BUILT = builtLayer(MANITOBA, {
  towers: [{"name": "300 Main, Winnipeg", "lat": 49.891, "lon": -97.143, "heightM": 140.5}, {"name": "Richardson Building, Winnipeg", "lat": 49.892, "lon": -97.14, "heightM": 124}, {"name": "Manitoba Hydro Place, Winnipeg", "lat": 49.891, "lon": -97.148, "heightM": 115}], seed: 23,
});
export const MB_NATURE = natureLayer(MANITOBA, {
  parkAreasHa: {"Wapusk National Park": 1147500, "Riding Mountain National Park": 297400, "Duck Mountain Provincial Park": 142100, "Whiteshell Provincial Park": 272900, "Grass River Provincial Park": 228700, "Atikaki Provincial Park": 398100},
});
export const MB_AIRPORTS = airportsLayer(MB_AIRPORT_DATA);
export const MB_LIFE = lifeLayer(MANITOBA, {
  animals: [{"species": "Polar bear", "lat": 58.75, "lon": -94.17, "habitat": "Churchill Hudson Bay coast, Oct\u2013Nov"}, {"species": "Beluga whale", "lat": 58.8, "lon": -94.0, "habitat": "Churchill estuary, summer"}, {"species": "Moose", "lat": 50.8, "lon": -100.0, "habitat": "Riding Mountain"}, {"species": "Plains bison", "lat": 50.6, "lon": -99.9, "habitat": "Riding Mountain Lake Audy herd"}, {"species": "Snowy owl", "lat": 58.5, "lon": -94.5, "habitat": "Hudson Bay tundra"}],
  climateNormals: [{"place": "Winnipeg", "janMeanC": -16.4, "julMeanC": 19.7}, {"place": "Thompson", "janMeanC": -23.3, "julMeanC": 16.6}, {"place": "Churchill", "janMeanC": -26.0, "julMeanC": 12.0}],
  boatRoutes: [{"name": "Port of Churchill grain ship (modelled)", "speedKmh": 22, "speedKn": 12, "from": {"lat": 58.78, "lon": -94.2}, "to": {"lat": 59.5, "lon": -92.5}}, {"name": "Lake Winnipeg freighter (modelled)", "speedKmh": 18, "speedKn": 9.7, "from": {"lat": 50.4, "lon": -96.9}, "to": {"lat": 52.8, "lon": -97.8}}],
});
export const MB_AIRPORT_SUMMARY = MB_AIRPORT_DATA.summary;
