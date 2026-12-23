// lib/alberta/layers.js — Alberta Layers 6-10 + Airports extra
// layers (Dec 23 2026), generic builders from the BC stack over
// researched geography. Every marker/line/mover names a mirrored
// texture wrap; modelled vs surveyed is labelled in INFO.
// Landlocked: ports are inland intermodal hubs, labelled so. Six provincial river ferries. Calgary CTrain downtown is a surface transit mall, no tunnel invented. Redwater is in the register (official patch where REM missed it).
import { ALBERTA } from './geography.js';
import { AB_AIRPORT_DATA } from './airports-data.js';
import {
  crossingsLayer, utilitiesLayer, builtLayer, natureLayer,
  airportsLayer, lifeLayer,
} from '../provinces/true-size-layers.js';

export const AB_CROSSINGS = crossingsLayer(ALBERTA, { ferrySpeedKmh: 10 });
export const AB_UTILITIES = utilitiesLayer(ALBERTA);
export const AB_BUILT = builtLayer(ALBERTA, {
  towers: [{"name": "Stantec Tower, Edmonton", "lat": 53.543, "lon": -113.496, "heightM": 250.8}, {"name": "Brookfield Place, Calgary", "lat": 51.048, "lon": -114.069, "heightM": 247}, {"name": "The Bow, Calgary", "lat": 51.047, "lon": -114.066, "heightM": 236}, {"name": "Telus Sky, Calgary", "lat": 51.046, "lon": -114.072, "heightM": 222}, {"name": "Calgary Tower", "lat": 51.044, "lon": -114.063, "heightM": 190.8}], seed: 23,
});
export const AB_NATURE = natureLayer(ALBERTA, {
  parkAreasHa: {"Wood Buffalo National Park": 4480700, "Jasper National Park": 1087800, "Banff National Park": 664100, "Waterton Lakes National Park": 50500, "Elk Island National Park": 19400, "Dinosaur Provincial Park": 7370},
});
export const AB_AIRPORTS = airportsLayer(AB_AIRPORT_DATA);
export const AB_LIFE = lifeLayer(ALBERTA, {
  animals: [{"species": "Grizzly bear", "lat": 51.3, "lon": -115.8, "habitat": "Rocky Mountain montane"}, {"species": "Wood bison", "lat": 58.8, "lon": -112.5, "habitat": "Wood Buffalo boreal plains"}, {"species": "Pronghorn", "lat": 50.2, "lon": -111.5, "habitat": "southern grassland"}, {"species": "Mountain goat", "lat": 52.4, "lon": -117.2, "habitat": "alpine"}, {"species": "Whooping crane", "lat": 59.3, "lon": -113.5, "habitat": "Wood Buffalo wetlands, nesting"}],
  climateNormals: [{"place": "Edmonton", "janMeanC": -10.4, "julMeanC": 17.7}, {"place": "Calgary", "janMeanC": -7.1, "julMeanC": 16.9}, {"place": "Fort McMurray", "janMeanC": -17.4, "julMeanC": 17.1}],
  boatRoutes: [{"name": "Athabasca River barge (modelled)", "speedKmh": 14, "speedKn": 7.6, "from": {"lat": 56.72, "lon": -111.38}, "to": {"lat": 58.7, "lon": -111.2}}],
});
export const AB_AIRPORT_SUMMARY = AB_AIRPORT_DATA.summary;
