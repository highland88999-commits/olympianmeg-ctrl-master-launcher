// lib/saskatchewan/water.js — Saskatchewan Layer 2 water on the true-size
// world (Dec 23 2026), generic builder from the BC stack.
// Lakes at researched surface elevations (simplified ellipse
// shorelines, not surveyed), rivers source->mouth with
// representative true-metre widths, waterfalls at researched
// heights. Landlocked: ports are inland intermodal/potash loadouts, labelled so. Twelve cable ferries + Wollaston barge, seasonal. Cypress Hills high point 1,392 m on the Saskatchewan side. Outlook SkyTrail closed since 2013, labelled closed.
import { SASKATCHEWAN } from './geography.js';
import { makeWaterLayer } from '../provinces/true-size-layers.js';

export const SK_WATER = makeWaterLayer(SASKATCHEWAN, {
  lakeMeta: {"Lake Athabasca": {"kind": "natural", "areaKm2": 7935, "priority": 92}, "Reindeer Lake": {"kind": "natural", "areaKm2": 6650, "priority": 90}, "Wollaston Lake": {"kind": "natural", "areaKm2": 2681, "priority": 86}, "Cree Lake": {"kind": "natural", "areaKm2": 1434, "priority": 82}, "Lac La Ronge": {"kind": "natural", "areaKm2": 1413, "priority": 84}, "Lake Diefenbaker": {"kind": "reservoir", "areaKm2": 430, "priority": 86, "note": "Gardiner Dam reservoir, 556.8 m"}},
  riverMeta: {"North Saskatchewan River": {"lengthKm": 1287, "widthM": 550, "outlet": "Saskatchewan River", "priority": 90}, "South Saskatchewan River": {"lengthKm": 1392, "widthM": 600, "outlet": "Saskatchewan River", "priority": 90}, "Saskatchewan River": {"lengthKm": 1939, "widthM": 700, "outlet": "Lake Winnipeg (1939 km system)", "priority": 92}, "Churchill River": {"lengthKm": 1609, "widthM": 600, "outlet": "Hudson Bay at Churchill, Manitoba", "priority": 90}, "Qu'Appelle River": {"lengthKm": 430, "widthM": 150, "outlet": "Assiniboine River", "priority": 80}, "Assiniboine River": {"lengthKm": 1070, "widthM": 280, "outlet": "Red River at Winnipeg", "priority": 84}, "Souris River": {"lengthKm": 700, "widthM": 180, "outlet": "Assiniboine River", "priority": 76}, "Beaver River": {"lengthKm": 491, "widthM": 200, "outlet": "Churchill River system", "priority": 74}, "Clearwater River": {"lengthKm": 187, "widthM": 180, "outlet": "Athabasca River", "priority": 72}, "Fond du Lac River": {"lengthKm": 236, "widthM": 220, "outlet": "Lake Athabasca", "priority": 72}, "Battle River": {"lengthKm": 800, "widthM": 160, "outlet": "North Saskatchewan River", "priority": 74}},
  waterfalls: [{"name": "Nistowiak Falls", "lat": 55.417, "lon": -104.583, "heightM": 10, "priority": 80, "note": "one of Saskatchewan's highest, Rapid River"}],
  seaAnchors: [],
  seaPolygons: [],
});
