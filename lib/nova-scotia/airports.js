// lib/nova-scotia/airports.js — curated airports/runways/routes
// (Dec 23 2026). Runway lengths researched (YHZ 05/23 3,200 m,
// 14/32 2,347 m); smaller fields representative researched dims,
// labelled modelled routes at true cruise speeds, never live.
export const NOVA_SCOTIA_AIRPORTS = Object.freeze({
  airports: [
    { iata: 'YHZ', icao: 'CYHZ', name: 'Halifax Stanfield International', lat: 44.8808, lon: -63.5086, type: 'large_airport', longestRunwayM: 3200, runways: [{ lengthM: 3200, widthM: 61, headingDeg: 50 }, { lengthM: 2347, widthM: 61, headingDeg: 140 }] },
    { iata: 'YQY', icao: 'CYQY', name: 'Sydney / J.A. Douglas McCurdy', lat: 46.1614, lon: -60.0478, type: 'medium_airport', longestRunwayM: 2155, runways: [{ lengthM: 2155, widthM: 61, headingDeg: 60 }] },
    { iata: 'YQI', icao: 'CYQI', name: 'Yarmouth', lat: 43.8269, lon: -66.0881, type: 'small_airport', longestRunwayM: 1829, runways: [{ lengthM: 1829, widthM: 61, headingDeg: 60 }] },
    { iata: 'YZX', icao: 'CYZX', name: 'CFB Greenwood', lat: 44.9844, lon: -64.9169, type: 'medium_airport', longestRunwayM: 2438, runways: [{ lengthM: 2438, widthM: 61, headingDeg: 80 }, { lengthM: 1372, widthM: 46, headingDeg: 130 }] },
    { iata: 'YAW', icao: 'CYAW', name: 'CFB Shearwater', lat: 44.6397, lon: -63.4994, type: 'small_airport', longestRunwayM: 1680, runways: [{ lengthM: 1680, widthM: 61, headingDeg: 160 }] },
    { iata: 'YPD', icao: 'CYPD', name: 'Port Hawkesbury', lat: 45.6569, lon: -61.3681, type: 'small_airport', longestRunwayM: 1524, runways: [{ lengthM: 1524, widthM: 46, headingDeg: 140 }] },
    { iata: 'YAU', icao: 'CYAU', name: 'Liverpool / South Shore Regional', lat: 44.1039, lon: -64.8594, type: 'small_airport', longestRunwayM: 1189, runways: [{ lengthM: 1189, widthM: 23, headingDeg: 70 }] },
    { iata: 'YZX2', icao: 'CCZ9', name: 'Debert', lat: 45.4186, lon: -63.4603, type: 'small_airport', longestRunwayM: 1372, runways: [{ lengthM: 1372, widthM: 46, headingDeg: 160 }] },
  ],
  externalGateways: [
    { iata: 'YYZ', name: 'Toronto Pearson', lat: 43.6777, lon: -79.6248 },
    { iata: 'YUL', name: 'Montreal Trudeau', lat: 45.4706, lon: -73.7408 },
    { iata: 'YOW', name: 'Ottawa', lat: 45.3225, lon: -75.6692 },
    { iata: 'YYT', name: "St. John's", lat: 47.6186, lon: -52.7519 },
    { iata: 'YYG', name: 'Charlottetown', lat: 46.29, lon: -63.1211 },
    { iata: 'BOS', name: 'Boston Logan', lat: 42.3656, lon: -71.0096 },
  ],
  routes: [
    { from: 'YHZ', to: 'YYZ', planeName: 'A321', cruiseKmh: 840, cruiseAltM: 10668, wingspanM: 35.8, lengthM: 44.5 },
    { from: 'YHZ', to: 'YUL', planeName: 'A220-300', cruiseKmh: 829, cruiseAltM: 10668, wingspanM: 35.1, lengthM: 38.7 },
    { from: 'YHZ', to: 'YOW', planeName: 'Q400', cruiseKmh: 667, cruiseAltM: 7620, wingspanM: 28.4, lengthM: 32.8 },
    { from: 'YHZ', to: 'YYT', planeName: '737 MAX 8', cruiseKmh: 842, cruiseAltM: 10668, wingspanM: 35.9, lengthM: 39.5 },
    { from: 'YHZ', to: 'YQY', planeName: 'Q400', cruiseKmh: 667, cruiseAltM: 7620, wingspanM: 28.4, lengthM: 32.8 },
    { from: 'YHZ', to: 'YYG', planeName: 'Q400', cruiseKmh: 667, cruiseAltM: 6100, wingspanM: 28.4, lengthM: 32.8 },
    { from: 'YHZ', to: 'BOS', planeName: 'E175', cruiseKmh: 797, cruiseAltM: 10668, wingspanM: 26, lengthM: 31.7 },
  ],
});
