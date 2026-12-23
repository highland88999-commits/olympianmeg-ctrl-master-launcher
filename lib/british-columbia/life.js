// lib/british-columbia/life.js — BC Layer 10: life — traffic,
// boats, people, animals, weather, sound. DATA ONLY (specs for
// the scene; no scene wiring, no live feeds claimed).
//
// Honesty rules for this layer:
// - Speeds are true km/h / knots from law or vessel/aircraft
//   practice; movement is modelled, never live traffic, live
//   AIS, live weather or a timetable.
// - Weather is 1991-2020 climate normals (Environment and
//   Climate Change Canada stations), labelled normals — a
//   normal is a 30-year average, not today's weather. A live
//   feed is a separate wiring decision with its own source.
// - Animals are habitat-pattern placements by region/season,
//   not tracked individuals. People are companion/pedestrian
//   archetypes, not real persons.
// - Sound is a spec (what should be audible where, at what
//   falloff), not audio assets; true recordings remain the
//   standing requirement when assets are wired.

import { BC_FERRIES, BC_FERRY_TERMINALS, BC_PORTS, BC_PLACES } from './geography.js';

const freeze = (o) => Object.freeze(o);
const KN_TO_KMH = 1.852;

// ---- Traffic -----------------------------------------------------
// BC Motor Vehicle Act s.146 defaults: 50 km/h in a
// municipality, 80 km/h outside, 30 km/h school/playground
// zones, unless signed otherwise. Highest posted limit in BC
// (and Canada) is 120 km/h on the Coquihalla (Hwy 5) Hope-
// Kamloops; Okanagan Connector + Island Hwy 120 sections were
// rolled back to 110 in 2018. Modelled traffic obeys the class
// speed, never a blanket highway speed.
export const BC_SPEED_LIMITS_KMH = freeze({
  schoolPlayground: 30, urbanDefault: 50, ruralDefault: 80,
  ruralHighwayTypical: 90, dividedHighway: 100,
  dividedHighwayHigh: 110, coquihallaOnly: 120,
  basis: 'BC Motor Vehicle Act defaults + posted-limit practice; signed limit governs in reality',
});
export const BC_VEHICLES = freeze([
  freeze({ id: 'car', label: 'Car', lengthM: 4.7, widthM: 1.85, heightM: 1.5, share: 0.62 }),
  freeze({ id: 'pickup', label: 'Pickup truck', lengthM: 5.9, widthM: 2.0, heightM: 1.95, share: 0.18 }),
  freeze({ id: 'suv', label: 'SUV / crossover', lengthM: 4.8, widthM: 1.95, heightM: 1.75, share: 0.12 }),
  freeze({ id: 'semi', label: 'Semi truck + trailer', lengthM: 22, widthM: 2.6, heightM: 4.1, share: 0.04 }),
  freeze({ id: 'bus', label: 'City / coach bus', lengthM: 12.2, widthM: 2.6, heightM: 3.2, share: 0.02 }),
  freeze({ id: 'rv', label: 'RV / camper', lengthM: 9, widthM: 2.5, heightM: 3.4, share: 0.01 }),
  freeze({ id: 'motorcycle', label: 'Motorcycle', lengthM: 2.2, widthM: 0.8, heightM: 1.3, share: 0.01 }),
]);
// Modelled density by road class: vehicles per km of centreline
// in view, a scene budget spec, not a traffic count.
export const BC_TRAFFIC_SPEC = freeze({
  freeway: freeze({ speedKmh: 100, vehiclesPerKm: 14 }),
  expressway: freeze({ speedKmh: 90, vehiclesPerKm: 10 }),
  arterial: freeze({ speedKmh: 60, vehiclesPerKm: 9 }),
  collector: freeze({ speedKmh: 50, vehiclesPerKm: 5 }),
  local: freeze({ speedKmh: 40, vehiclesPerKm: 2.5 }),
  ruralHighway: freeze({ speedKmh: 90, vehiclesPerKm: 2 }),
  coquihalla: freeze({ speedKmh: 120, vehiclesPerKm: 6 }),
  basis: 'modelled-density-and-class-speed-not-live-traffic',
});
export function bcTrafficSpeedKmh(roadClass, route) {
  if (route === '5') return BC_TRAFFIC_SPEC.coquihalla.speedKmh;
  return (BC_TRAFFIC_SPEC[roadClass] || BC_TRAFFIC_SPEC.ruralHighway).speedKmh;
}

// ---- Boats -------------------------------------------------------
// Ferry figures: BC Ferries fleet practice. Spirit class
// service speed 19.5 kn (BC Ferries vessel stats; 20.6 kn
// maximum quoted elsewhere — service figure used). Coastal
// class 23 kn maximum, ~18 kn cruise. Queen of New Westminster
// 20 kn. Small island ferries ~12.5 kn. Inland lake ferries
// are free provincial highway ferries, slow cable/chain or
// conventional crossings — modelled at 8 kn, labelled.
export const BC_VESSELS = freeze([
  freeze({ id: 'spirit-ferry', label: 'Spirit-class ferry', lengthM: 167.5, beamM: 32.9, speedKn: 19.5, speedKmh: Math.round(19.5 * KN_TO_KMH), passengers: 2100, vehicles: 358 }),
  freeze({ id: 'coastal-ferry', label: 'Coastal-class ferry', lengthM: 160, beamM: 28.2, speedKn: 18, speedKmh: Math.round(18 * KN_TO_KMH), passengers: 1604, vehicles: 310, note: '23 kn maximum; 18 kn modelled cruise' }),
  freeze({ id: 'v-class-ferry', label: 'Queen of New Westminster (V-class)', lengthM: 129.9, beamM: 23.9, speedKn: 20, speedKmh: Math.round(20 * KN_TO_KMH), passengers: 1332, vehicles: 254 }),
  freeze({ id: 'northern-ferry', label: 'Northern ferry (Inside Passage / Haida Gwaii)', lengthM: 117, beamM: 20, speedKn: 17, speedKmh: Math.round(17 * KN_TO_KMH), passengers: 600, vehicles: 87, note: 'Northern Adventure pattern: 20.5 kn maximum, modelled channel cruise lower' }),
  freeze({ id: 'island-ferry', label: 'Small island ferry', lengthM: 85, beamM: 20, speedKn: 14, speedKmh: Math.round(14 * KN_TO_KMH), passengers: 462, vehicles: 85, note: 'smallest island ferries ~12.5 kn maximum; 14 kn is the modelled class cruise' }),
  freeze({ id: 'inland-ferry', label: 'Inland lake ferry (free highway ferry)', lengthM: 55, beamM: 16, speedKn: 10, speedKmh: Math.round(10 * KN_TO_KMH), passengers: 150, vehicles: 40, note: 'modelled crossing speed, varies by vessel' }),
  freeze({ id: 'tug', label: 'Harbour / coastal tug', lengthM: 30, beamM: 11, speedKn: 10, speedKmh: Math.round(10 * KN_TO_KMH) }),
  freeze({ id: 'fishing-boat', label: 'Commercial fishing boat', lengthM: 18, beamM: 6, speedKn: 9, speedKmh: Math.round(9 * KN_TO_KMH) }),
  freeze({ id: 'sailboat', label: 'Sailboat', lengthM: 11, beamM: 3.6, speedKn: 6, speedKmh: Math.round(6 * KN_TO_KMH) }),
  freeze({ id: 'kayak', label: 'Sea kayak', lengthM: 5.2, beamM: 0.6, speedKn: 3, speedKmh: Math.round(3 * KN_TO_KMH) }),
  freeze({ id: 'container-ship', label: 'Container ship', lengthM: 300, beamM: 48, speedKn: 18, speedKmh: Math.round(18 * KN_TO_KMH), note: 'representative large containership for Vancouver / Prince Rupert approaches' }),
  freeze({ id: 'cruise-ship', label: 'Cruise ship', lengthM: 290, beamM: 36, speedKn: 20, speedKmh: Math.round(20 * KN_TO_KMH), note: 'Alaska-season pattern, Vancouver / Victoria' }),
  freeze({ id: 'bulk-carrier', label: 'Bulk carrier', lengthM: 225, beamM: 32, speedKn: 13, speedKmh: Math.round(13 * KN_TO_KMH) }),
]);
export const vesselById = (id) => BC_VESSELS.find((v) => v.id === id) || null;

// Held ferry routes, classed by vessel. Straight-line distance
// is a lower bound; real sailings follow channels, so modelled
// minutes carry a channel factor and say so.
const FERRY_CLASS = (name) => {
  if (/Route 1 \u00b7|Route 30/.test(name)) return 'spirit-ferry';
  if (/Route 10|Route 11|Route 28/.test(name)) return 'northern-ferry';
  if (/Route 2 \u00b7/.test(name)) return 'coastal-ferry';
  if (/Kootenay Lake|Upper Arrow|Francois Lake/.test(name)) return 'inland-ferry';
  return 'island-ferry';
};
function distKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat); const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
export const BC_BOAT_ROUTES = freeze(BC_FERRIES.map((f) => {
  const vessel = vesselById(FERRY_CLASS(f.name));
  const straightKm = Math.round(distKm(f.from, f.to));
  const channelKm = Math.round(straightKm * 1.15);
  return freeze({
    name: f.name, from: freeze({ lat: f.from.lat, lon: f.from.lon }),
    to: freeze({ lat: f.to.lat, lon: f.to.lon }),
    vesselId: vessel.id, speedKn: vessel.speedKn, speedKmh: vessel.speedKmh,
    straightKm, channelKm,
    modelledMinutes: Math.max(8, Math.round((channelKm / vessel.speedKmh) * 60)),
    basis: 'modelled-sailing-channel-factor-1.15-not-timetable-not-live',
  });
}));

// ---- People ------------------------------------------------------
// Pedestrian / companion archetypes. Walk speeds are standard
// planning values; density follows place tier, modelled.
export const BC_PEOPLE_SPEC = freeze({
  walkKmh: 5, strollKmh: 3.5, jogKmh: 9, cycleKmh: 16,
  heightM: [1.6, 1.85],
  densityPerKm2ByTier: freeze({ 5: 900, 4: 520, 3: 300, 2: 140, 1: 60 }),
  basis: 'modelled-pedestrian-density-not-a-census-of-people-present',
});
export const BC_PEOPLE_PLACES = freeze(BC_PLACES.map((p) => freeze({
  place: p.name, lat: p.lat, lon: p.lon, tier: p.tier,
  modelledPeoplePerKm2: BC_PEOPLE_SPEC.densityPerKm2ByTier[p.tier],
})));

// ---- Animals -----------------------------------------------------
// Habitat-pattern anchors. BC context: ~1,130 vertebrate
// species (142 mammals, 488 birds, 468 fish in older BC
// forest-ministry summary); about a quarter of the world's
// grizzly bears and bald eagles, 60% of mountain goats, 75%
// of stone sheep in BC. Placements are where the species
// belongs, never a claim an animal is there now.
const AN = (species, habitat, lat, lon, season, note) => freeze({
  species, habitat, lat, lon, season, note, basis: 'habitat-pattern-not-tracked-animal',
});
export const BC_ANIMALS = freeze([
  AN('Orca (killer whale)', 'Johnstone Strait / Salish Sea', 50.55, -126.7, 'summer peak, year-round Bigg\u2019s', 'northern residents in Johnstone Strait; Robson Bight ecological reserve'),
  AN('Humpback whale', 'Vancouver Island west coast / North Coast', 49.3, -126.2, 'spring-autumn', 'feeding in coastal channels'),
  AN('Grey whale', 'Pacific Rim coast', 49.05, -125.8, 'spring migration', 'northbound migration past Tofino'),
  AN('Sea otter', 'Vancouver Island west coast', 49.6, -126.6, 'year-round', 'kelp beds, reintroduced population'),
  AN('Steller sea lion', 'coastal haulouts', 50.1, -127.4, 'year-round', 'rocky haulouts, North Island'),
  AN('Grizzly bear', 'Great Bear Rainforest / Khutzeymateen', 54.6, -130.3, 'spring-autumn, salmon fall peak', 'Khutzeymateen: Canada\u2019s first grizzly sanctuary'),
  AN('Kermode (spirit) bear', 'Princess Royal / Gribbell Island', 52.7, -128.6, 'autumn salmon', 'white-coated black bear, central coast only'),
  AN('Black bear', 'province-wide forest', 50.2, -123.2, 'spring-autumn', 'common, including Vancouver Island shoreline foraging'),
  AN('Moose', 'Sub-boreal / Peace / Cariboo wetlands', 54.4, -124.4, 'year-round', 'northern and central interior'),
  AN('Elk (Roosevelt)', 'Vancouver Island / Kootenays', 49.9, -125.9, 'year-round', 'Roosevelt elk on the Island, Rocky Mountain elk east'),
  AN('Mountain goat', 'Coast / Columbia / Rocky ranges', 51.2, -118.2, 'year-round', 'BC holds ~60% of world population'),
  AN('Stone sheep', 'Muskwa-Kechika / northern Rockies', 57.8, -124.5, 'year-round', 'BC holds ~75% of world population'),
  AN('Caribou', 'northern BC / high plateau', 58.2, -125.5, 'year-round', 'northern + mountain ecotypes, at risk in the south'),
  AN('Wolf', 'coastal + northern wilderness', 52.4, -128.0, 'year-round', 'coastal wolves in Great Bear Rainforest'),
  AN('Cougar', 'Vancouver Island / southern interior', 49.4, -124.6, 'year-round', 'highest density on Vancouver Island'),
  AN('Bald eagle', 'Squamish / Brackendale + coast', 49.77, -123.15, 'winter peak Nov-Feb', 'Brackendale winter count; salmon rivers'),
  AN('Sockeye salmon', 'Adams River / Fraser system', 50.9, -119.6, 'autumn run, dominant years 4-year cycle', 'Adams River run, Shuswap'),
  AN('Chinook salmon', 'Fraser / Skeena / coastal rivers', 53.9, -122.7, 'summer-autumn', 'largest Pacific salmon'),
  AN('Marmot (Vancouver Island)', 'Strathcona alpine', 49.75, -125.55, 'summer', 'endemic, recovery program'),
  AN('Pika + alpine birds', 'alpine tundra', 51.55, -125.6, 'summer', 'alpine zone life'),
]);

// ---- Weather (climate normals, not live) -------------------------
// ECCC 1991-2020 normals, airport stations except Victoria
// Gonzales where noted. Kelowna precipitation in some tables
// falls back to 1981-2010 because the composite station
// normals are incomplete — flagged, not blended silently.
export const BC_CLIMATE_NORMALS = freeze([
  freeze({ place: 'Vancouver', station: 'Vancouver Int\u2019l A', janMeanC: 4.1, julMeanC: 18.2, annualPrecipMm: 1160, annualSnowCm: 37 }),
  freeze({ place: 'Victoria', station: 'Victoria Gonzales (city) / Int\u2019l A precip differs', janMeanC: 5.8, julMeanC: 16.3, annualPrecipMm: 675, annualSnowCm: null, note: 'city station milder/drier than the airport; airport precip ~883 mm in 1981-2010 normals' }),
  freeze({ place: 'Kelowna', station: 'Kelowna (composite / airport)', janMeanC: -2.9, julMeanC: 19.9, annualPrecipMm: 387, annualSnowCm: 89, note: 'precip/snow from 1981-2010 airport normals; 1991-2020 composite incomplete' }),
  freeze({ place: 'Kamloops', station: 'Kamloops A', janMeanC: -2.7, julMeanC: 21.9, annualPrecipMm: 278, annualSnowCm: 64, note: 'among the driest, hottest-summer cities in Canada' }),
  freeze({ place: 'Prince George', station: 'Prince George A', janMeanC: -7.8, julMeanC: 15.9, annualPrecipMm: 590, annualSnowCm: 204 }),
  freeze({ place: 'Quesnel', station: 'Quesnel A', janMeanC: -6.9, julMeanC: 16.8, annualPrecipMm: 536, annualSnowCm: 162 }),
  freeze({ place: 'Terrace', station: 'Terrace A', janMeanC: -3.3, julMeanC: 16.6, annualPrecipMm: 1338, annualSnowCm: 328 }),
  freeze({ place: 'Prince Rupert', station: 'Prince Rupert A', janMeanC: 2.4, julMeanC: 13.4, annualPrecipMm: 2619, annualSnowCm: 92, note: 'one of Canada\u2019s wettest cities' }),
]);
export const BC_WEATHER_SPEC = freeze({
  basis: '1991-2020-climate-normals-not-live-weather',
  regimes: freeze([
    freeze({ id: 'coastal-rain', label: 'Coastal rain', where: 'coast + Vancouver Island west', note: 'mild, wet winters; rain shadow dries Victoria / Gulf Islands' }),
    freeze({ id: 'interior-dry', label: 'Dry interior', where: 'Okanagan / Thompson / Cariboo', note: 'hot dry summers, cold winters, wildfire smoke season possible' }),
    freeze({ id: 'sub-boreal-snow', label: 'Sub-boreal snow', where: 'Prince George / Nechako / Bulkley', note: 'long snowy winters' }),
    freeze({ id: 'northern-continental', label: 'Northern continental', where: 'Peace / Liard / Stikine', note: 'coldest winters, short summers, long summer daylight' }),
    freeze({ id: 'alpine', label: 'Alpine', where: 'high ranges', note: 'snow persists into summer; weather changes fast' }),
  ]),
  dayNight: 'true local solar time by longitude; Pacific Time most of BC, Mountain Time in the southeast (Cranbrook / Golden area) and northeast (Fort St John area observes MST year-round)',
});

// ---- Sound spec ---------------------------------------------------
// What the world should sound like, where, and how far it
// carries. Assets must be true recordings when wired; this
// spec never claims a sound exists yet.
export const BC_SOUND_SPEC = freeze([
  freeze({ id: 'ocean-surf', label: 'Ocean surf', where: 'Pacific coast + Strait beaches', radiusM: 400, note: 'continuous, swell-paced' }),
  freeze({ id: 'rainforest-rain', label: 'Rain on canopy', where: 'coastal rainforest in rain', radiusM: 120, note: 'weather-linked, never looped dry' }),
  freeze({ id: 'river', label: 'River / waterfall', where: 'rivers + falls', radiusM: 250, note: 'scales with river width class' }),
  freeze({ id: 'ferry-horn', label: 'Ferry horn', where: 'ferry terminals + sailings', radiusM: 2500, note: 'departure blast pattern, occasional' }),
  freeze({ id: 'harbour', label: 'Harbour: gulls, rigging, water on hulls', where: 'ports + marinas', radiusM: 300, note: 'gull cries are coastal, not interior' }),
  freeze({ id: 'traffic', label: 'Traffic wash', where: 'highways + arterials', radiusM: 350, note: 'fades to nothing on rural roads at night' }),
  freeze({ id: 'train', label: 'Train horn + rail rumble', where: 'rail lines + crossings', radiusM: 1500, note: 'horn at crossings, Doppler pass' }),
  freeze({ id: 'floatplane', label: 'Floatplane takeoff', where: 'harbour aerodromes', radiusM: 1800, note: 'propeller roar across water' }),
  freeze({ id: 'forest-birds', label: 'Forest birdsong', where: 'forest zones, dawn peak', radiusM: 90, note: 'zone-correct species; raven croaks coast + mountains' }),
  freeze({ id: 'wind-alpine', label: 'Alpine wind', where: 'ridges + alpine', radiusM: 200, note: 'gusting, no birdsong above treeline' }),
  freeze({ id: 'town', label: 'Town ambience', where: 'main streets', radiusM: 180, note: 'voices, doors, distant traffic; quiet in villages' }),
  freeze({ id: 'night-silence', label: 'Night quiet', where: 'rural / wilderness night', radiusM: 60, note: 'near-silence is the true sound; owl where habitat fits' }),
]);

export const BC_LIFE = freeze({
  layer: 10,
  speedLimitsKmh: BC_SPEED_LIMITS_KMH,
  vehicles: BC_VEHICLES,
  trafficSpec: BC_TRAFFIC_SPEC,
  trafficSpeedKmh: bcTrafficSpeedKmh,
  vessels: BC_VESSELS,
  boatRoutes: BC_BOAT_ROUTES,
  ferryTerminals: BC_FERRY_TERMINALS,
  ports: BC_PORTS,
  peopleSpec: BC_PEOPLE_SPEC,
  peoplePlaces: BC_PEOPLE_PLACES,
  animals: BC_ANIMALS,
  climateNormals: BC_CLIMATE_NORMALS,
  weatherSpec: BC_WEATHER_SPEC,
  soundSpec: BC_SOUND_SPEC,
  summary: freeze({
    vehicles: BC_VEHICLES.length,
    vehicleShareSum: Math.round(BC_VEHICLES.reduce((n, v) => n + v.share, 0) * 100) / 100,
    vessels: BC_VESSELS.length,
    boatRoutes: BC_BOAT_ROUTES.length,
    ferryTerminals: BC_FERRY_TERMINALS.length,
    peoplePlaces: BC_PEOPLE_PLACES.length,
    animals: BC_ANIMALS.length,
    climateStations: BC_CLIMATE_NORMALS.length,
    soundZones: BC_SOUND_SPEC.length,
    fastestRoadKmh: BC_SPEED_LIMITS_KMH.coquihallaOnly,
    fastestVesselKn: Math.max(...BC_VESSELS.map((v) => v.speedKn)),
    basis: 'modelled life at true speeds; climate normals not live weather; habitat-pattern animals; sound spec not assets',
  }),
});
