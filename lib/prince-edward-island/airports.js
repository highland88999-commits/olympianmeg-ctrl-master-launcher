// lib/prince-edward-island/airports.js — curated airports/
// runways/routes (Dec 23 2026). YYG runway 03/21 2,134 m
// researched; smaller fields representative researched dims,
// modelled routes at true cruise speeds, never live.
export const PRINCE_EDWARD_ISLAND_AIRPORTS = Object.freeze({
  airports: [
    { iata: 'YYG', icao: 'CYYG', name: 'Charlottetown', lat: 46.29, lon: -63.1211, type: 'medium_airport', longestRunwayM: 2134, runways: [{ lengthM: 2134, widthM: 61, headingDeg: 30 }, { lengthM: 1524, widthM: 46, headingDeg: 100 }] },
    { iata: 'YSU', icao: 'CYSU', name: 'Summerside (former CFB)', lat: 46.4406, lon: -63.8333, type: 'small_airport', longestRunwayM: 2438, runways: [{ lengthM: 2438, widthM: 61, headingDeg: 60 }, { lengthM: 1829, widthM: 61, headingDeg: 130 }] },
    { iata: 'YGS', icao: 'CCW2', name: 'Souris (small field)', lat: 46.37, lon: -62.28, type: 'small_airport', longestRunwayM: 762, runways: [{ lengthM: 762, widthM: 23, headingDeg: 70 }] },
  ],
  externalGateways: [
    { iata: 'YHZ', name: 'Halifax Stanfield', lat: 44.8808, lon: -63.5086 },
    { iata: 'YYZ', name: 'Toronto Pearson', lat: 43.6777, lon: -79.6248 },
    { iata: 'YUL', name: 'Montreal Trudeau', lat: 45.4706, lon: -73.7408 },
    { iata: 'YOW', name: 'Ottawa', lat: 45.3225, lon: -75.6692 },
  ],
  routes: [
    { from: 'YYG', to: 'YHZ', planeName: 'Q400', cruiseKmh: 667, cruiseAltM: 6100, wingspanM: 28.4, lengthM: 32.8 },
    { from: 'YYG', to: 'YYZ', planeName: 'A220-300', cruiseKmh: 829, cruiseAltM: 10668, wingspanM: 35.1, lengthM: 38.7 },
    { from: 'YYG', to: 'YUL', planeName: 'Q400', cruiseKmh: 667, cruiseAltM: 7620, wingspanM: 28.4, lengthM: 32.8 },
    { from: 'YYG', to: 'YOW', planeName: 'Q400', cruiseKmh: 667, cruiseAltM: 7620, wingspanM: 28.4, lengthM: 32.8 },
  ],
});
