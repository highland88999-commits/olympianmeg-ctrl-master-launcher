// lib/newfoundland-labrador/airports.js — curated airports/
// runways/routes (Dec 23 2026). YYT longest 2,591 m, YQX
// 3,109 m, YYR 3,368 m researched; smaller fields representative
// researched dims, modelled routes true cruise, never live.
export const NEWFOUNDLAND_LABRADOR_AIRPORTS = Object.freeze({
  airports: [
    { iata: 'YYT', icao: 'CYYT', name: "St. John's International", lat: 47.6186, lon: -52.7519, type: 'large_airport', longestRunwayM: 2591, runways: [{ lengthM: 2591, widthM: 61, headingDeg: 110 }, { lengthM: 2134, widthM: 61, headingDeg: 160 }] },
    { iata: 'YQX', icao: 'CYQX', name: 'Gander International', lat: 48.9369, lon: -54.5681, type: 'medium_airport', longestRunwayM: 3109, runways: [{ lengthM: 3109, widthM: 61, headingDeg: 30 }, { lengthM: 2713, widthM: 61, headingDeg: 130 }] },
    { iata: 'YYR', icao: 'CYYR', name: 'Goose Bay', lat: 53.3192, lon: -60.4258, type: 'medium_airport', longestRunwayM: 3368, runways: [{ lengthM: 3368, widthM: 61, headingDeg: 80 }, { lengthM: 2896, widthM: 61, headingDeg: 160 }] },
    { iata: 'YDF', icao: 'CYDF', name: 'Deer Lake Regional', lat: 49.2108, lon: -57.3914, type: 'medium_airport', longestRunwayM: 2438, runways: [{ lengthM: 2438, widthM: 61, headingDeg: 70 }] },
    { iata: 'YJT', icao: 'CYJT', name: 'Stephenville', lat: 48.5442, lon: -58.55, type: 'small_airport', longestRunwayM: 3048, runways: [{ lengthM: 3048, widthM: 61, headingDeg: 90 }] },
    { iata: 'YWK', icao: 'CYWK', name: 'Wabush', lat: 52.9219, lon: -66.8644, type: 'small_airport', longestRunwayM: 1829, runways: [{ lengthM: 1829, widthM: 61, headingDeg: 180 }] },
    { iata: 'YAY', icao: 'CYAY', name: 'St. Anthony', lat: 51.3919, lon: -56.0831, type: 'small_airport', longestRunwayM: 1524, runways: [{ lengthM: 1524, widthM: 46, headingDeg: 100 }] },
    { iata: 'YMN', icao: 'CYFT', name: 'Makkovik', lat: 55.0769, lon: -59.1864, type: 'small_airport', longestRunwayM: 762, runways: [{ lengthM: 762, widthM: 23, headingDeg: 180 }] },
    { iata: 'YDP', icao: 'CYDP', name: 'Nain', lat: 56.5486, lon: -61.6803, type: 'small_airport', longestRunwayM: 610, runways: [{ lengthM: 610, widthM: 23, headingDeg: 140 }] },
    { iata: 'YBI', icao: 'CCB4', name: 'Black Tickle', lat: 53.4667, lon: -55.7833, type: 'small_airport', longestRunwayM: 610, runways: [{ lengthM: 610, widthM: 23, headingDeg: 90 }] },
  ],
  externalGateways: [
    { iata: 'YHZ', name: 'Halifax Stanfield', lat: 44.8808, lon: -63.5086 },
    { iata: 'YYZ', name: 'Toronto Pearson', lat: 43.6777, lon: -79.6248 },
    { iata: 'YUL', name: 'Montreal Trudeau', lat: 45.4706, lon: -73.7408 },
    { iata: 'YOW', name: 'Ottawa', lat: 45.3225, lon: -75.6692 },
    { iata: 'YZV', name: 'Sept-Îles', lat: 50.2233, lon: -66.2656 },
  ],
  routes: [
    { from: 'YYT', to: 'YHZ', planeName: '737 MAX 8', cruiseKmh: 842, cruiseAltM: 10668, wingspanM: 35.9, lengthM: 39.5 },
    { from: 'YYT', to: 'YYZ', planeName: 'A321', cruiseKmh: 840, cruiseAltM: 10668, wingspanM: 35.8, lengthM: 44.5 },
    { from: 'YYT', to: 'YUL', planeName: 'A220-300', cruiseKmh: 829, cruiseAltM: 10668, wingspanM: 35.1, lengthM: 38.7 },
    { from: 'YYT', to: 'YQX', planeName: 'Q400', cruiseKmh: 667, cruiseAltM: 7620, wingspanM: 28.4, lengthM: 32.8 },
    { from: 'YYT', to: 'YDF', planeName: 'Q400', cruiseKmh: 667, cruiseAltM: 7620, wingspanM: 28.4, lengthM: 32.8 },
    { from: 'YYR', to: 'YYT', planeName: '737-700', cruiseKmh: 828, cruiseAltM: 10668, wingspanM: 34.3, lengthM: 33.6 },
    { from: 'YWK', to: 'YZV', planeName: 'Q400', cruiseKmh: 667, cruiseAltM: 7620, wingspanM: 28.4, lengthM: 32.8 },
    { from: 'YYR', to: 'YDP', planeName: 'Twin Otter', cruiseKmh: 296, cruiseAltM: 3050, wingspanM: 19.8, lengthM: 15.8 },
  ],
});
