// lib/saskatchewan/layers.js — Saskatchewan Layers 6-10 + Airports extra
// layers (Dec 23 2026), generic builders from the BC stack over
// researched geography. Every marker/line/mover names a mirrored
// texture wrap; modelled vs surveyed is labelled in INFO.
// Landlocked: ports are inland intermodal/potash loadouts, labelled so. Twelve cable ferries + Wollaston barge, seasonal. Cypress Hills high point 1,392 m on the Saskatchewan side. Outlook SkyTrail closed since 2013, labelled closed.
import { SASKATCHEWAN } from './geography.js';
import { SK_AIRPORT_DATA } from './airports-data.js';
import {
  crossingsLayer, utilitiesLayer, builtLayer, natureLayer,
  airportsLayer, lifeLayer,
} from '../provinces/true-size-layers.js';

export const SK_CROSSINGS = crossingsLayer(SASKATCHEWAN, { ferrySpeedKmh: 9 });
export const SK_UTILITIES = utilitiesLayer(SASKATCHEWAN);
export const SK_BUILT = builtLayer(SASKATCHEWAN, {
  towers: [{"name": "Nutrien Tower, Saskatoon", "lat": 52.132, "lon": -106.662, "heightM": 88.5}, {"name": "Mosaic Tower, Regina", "lat": 50.449, "lon": -104.618, "heightM": 84.5}, {"name": "Delta Bessborough, Saskatoon", "lat": 52.129, "lon": -106.653, "heightM": 58}], seed: 23,
});
export const SK_NATURE = natureLayer(SASKATCHEWAN, {
  parkAreasHa: {"Grasslands National Park": 90600, "Prince Albert National Park": 387400, "Cypress Hills Interprovincial Park": 18200, "Moose Mountain Provincial Park": 39900, "Duck Mountain Provincial Park": 26100, "Meadow Lake Provincial Park": 160100, "Lac La Ronge Provincial Park": 353700, "Athabasca Sand Dunes Provincial Park": 192500},
});
export const SK_AIRPORTS = airportsLayer(SK_AIRPORT_DATA);
export const SK_LIFE = lifeLayer(SASKATCHEWAN, {
  animals: [{"species": "Plains bison", "lat": 49.2, "lon": -107.6, "habitat": "Grasslands National Park"}, {"species": "Pronghorn", "lat": 49.6, "lon": -108.5, "habitat": "mixed grassland"}, {"species": "Whooping crane", "lat": 52.5, "lon": -106.5, "habitat": "prairie pothole migration"}, {"species": "Woodland caribou", "lat": 57.5, "lon": -106.5, "habitat": "boreal shield"}, {"species": "White pelican", "lat": 53.2, "lon": -105.8, "habitat": "northern lakes"}],
  climateNormals: [{"place": "Saskatoon", "janMeanC": -16.2, "julMeanC": 18.8}, {"place": "Regina", "janMeanC": -14.1, "julMeanC": 19.0}, {"place": "Prince Albert", "janMeanC": -16.9, "julMeanC": 17.6}],
  boatRoutes: [{"name": "Wollaston Lake barge (modelled)", "speedKmh": 12, "speedKn": 6.5, "from": {"lat": 58.35, "lon": -103.6}, "to": {"lat": 58.1, "lon": -103.2}}],
});
export const SK_AIRPORT_SUMMARY = SK_AIRPORT_DATA.summary;
