// lib/british-columbia/rail.js — BC Layer 5: rail + stations +
// trains on the true-size world (Merlin, Dec 23 2026: "Next layer").
//
// Real track + station geometry from the National Railway Network
// (NRWN, Open Government Licence - Canada), generated into
// rail-data.js by gen_bc_rail.py: 10,055 BC track segments chained
// by operator/owner/class/use/status/gauge/subdivision, and all
// 584 NRWN stations (89 passenger, 26 mixed, 461 freight,
// 3 intermodal, 5 unknown). Vintage honesty: the Esri-hosted
// service is the FEB2020 NRWN Canada extract, so "Canadian
// Pacific" is labelled CPKC (renamed 2023) and suspended Island
// Corridor passenger service is never presented as running.
// Centreline km count parallel tracks separately and chains are
// simplified (main 220 m, other 90 m), so totals are mapping
// centreline, not route length or survey.
//
// Trains are modelled consists on real NRWN paths at true speeds
// (not live positions, not timetables): freight 64 km/h (Class 3
// freight limit; Class 4 allows 97), VIA passenger 97 km/h
// (Class 3 passenger limit; The Canadian max 130), Rocky
// Mountaineer 64, West Coast Express 80, SkyTrain 80 (TransLink
// max), tourist/shortline 40. Transport Canada track-class limits
// + TransLink SkyTrain max in the evidence ledger.

import { BC_RAIL_NETWORK } from './rail-data.js';

const freeze = (o) => Object.freeze(o);

export const BC_RAIL_SUMMARY = freeze({ ...BC_RAIL_NETWORK.summary });
export const BC_RAIL_LINES = BC_RAIL_NETWORK.lines;
export const BC_RAIL_STATIONS = BC_RAIL_NETWORK.stations;

export const BC_RAIL_OPERATOR_LABEL = freeze({
  'Canadian National': 'CN',
  'Canadian Pacific': 'CPKC',
  'Southern Railway of British Columbia': 'SRY Rail Link',
  'Southern Railway of Vancouver Island': 'Island Corridor (SVI)',
  'British Columbia Railway Company': 'BC Rail (CN-operated)',
  'British Columbia Rapid Transit Company Ltd': 'SkyTrain (BCRTC)',
  'Protrans BC': 'Canada Line (Protrans BC)',
  'Burlington Northern Santa Fe Railway': 'BNSF',
  'White Pass & Yukon Railway Co.': 'White Pass & Yukon',
  'Kettle Valley Steam Railway': 'Kettle Valley Steam Railway',
});
export const bcOperatorLabel = (op) => BC_RAIL_OPERATOR_LABEL[op] || op;

export const BC_TRAIN_SPEEDS_KMH = freeze({
  freight: 64, passenger: 97, rockyMountaineer: 64,
  westCoastExpress: 80, skytrain: 80, tourist: 40, shortline: 40,
});

// Modelled consists on real paths. selector picks the longest
// matching main-line chain; speed is true km/h, cars true metres.
export const BC_TRAIN_SERVICES = freeze([
  freeze({ id: 'via-canadian', name: 'VIA Rail · The Canadian', kind: 'passenger', operator: 'Canadian National', subdivisions: ['Ashcroft', 'Clearwater'], speedKmh: BC_TRAIN_SPEEDS_KMH.passenger, cars: 10, carM: 26, color: '#f5c542' }),
  freeze({ id: 'via-rupert', name: 'VIA Rail · Jasper–Prince Rupert', kind: 'passenger', operator: 'Canadian National', subdivisions: ['Skeena', 'Bulkley', 'Telkwa', 'Nechako'], speedKmh: BC_TRAIN_SPEEDS_KMH.passenger, cars: 5, carM: 26, color: '#f5c542' }),
  freeze({ id: 'rocky-first-passage', name: 'Rocky Mountaineer · First Passage to the West', kind: 'passenger', operator: 'Canadian Pacific', subdivisions: ['Shuswap', 'Mountain', 'Thompson'], speedKmh: BC_TRAIN_SPEEDS_KMH.rockyMountaineer, cars: 12, carM: 26, color: '#1d4ed8' }),
  freeze({ id: 'rocky-clouds', name: 'Rocky Mountaineer · Journey Through the Clouds', kind: 'passenger', operator: 'Canadian National', subdivisions: ['Clearwater', 'Albreda'], speedKmh: BC_TRAIN_SPEEDS_KMH.rockyMountaineer, cars: 12, carM: 26, color: '#1d4ed8' }),
  freeze({ id: 'wce', name: 'West Coast Express', kind: 'passenger', operator: 'Canadian Pacific', subdivisions: ['Cascade'], speedKmh: BC_TRAIN_SPEEDS_KMH.westCoastExpress, cars: 6, carM: 26, color: '#7c3aed' }),
  freeze({ id: 'skytrain-expo', name: 'SkyTrain · Expo Line', kind: 'skytrain', operator: 'British Columbia Rapid Transit Company Ltd', subdivisions: ['Expo Line'], speedKmh: BC_TRAIN_SPEEDS_KMH.skytrain, cars: 4, carM: 17, color: '#2563eb' }),
  freeze({ id: 'skytrain-millennium', name: 'SkyTrain · Millennium Line', kind: 'skytrain', operator: 'British Columbia Rapid Transit Company Ltd', subdivisions: ['Millennium Line', 'Millennium Line Evergreen Extension'], speedKmh: BC_TRAIN_SPEEDS_KMH.skytrain, cars: 4, carM: 17, color: '#eab308' }),
  freeze({ id: 'canada-line', name: 'SkyTrain · Canada Line', kind: 'skytrain', operator: 'Protrans BC', subdivisions: ['Canada Line'], speedKmh: BC_TRAIN_SPEEDS_KMH.skytrain, cars: 2, carM: 20, color: '#0891b2' }),
  freeze({ id: 'cn-freight-skeena', name: 'CN freight · Skeena', kind: 'freight', operator: 'Canadian National', subdivisions: ['Skeena'], speedKmh: BC_TRAIN_SPEEDS_KMH.freight, cars: 40, carM: 18, color: '#dc2626' }),
  freeze({ id: 'cn-freight-nechako', name: 'CN freight · Nechako', kind: 'freight', operator: 'Canadian National', subdivisions: ['Nechako'], speedKmh: BC_TRAIN_SPEEDS_KMH.freight, cars: 40, carM: 18, color: '#dc2626' }),
  freeze({ id: 'cpkc-freight-mountain', name: 'CPKC freight · Mountain', kind: 'freight', operator: 'Canadian Pacific', subdivisions: ['Mountain', 'Shuswap'], speedKmh: BC_TRAIN_SPEEDS_KMH.freight, cars: 40, carM: 18, color: '#991b1b' }),
  freeze({ id: 'cn-bcrail-squamish', name: 'CN freight · BC Rail Squamish', kind: 'freight', operator: 'Canadian National', subdivisions: ['Squamish'], speedKmh: BC_TRAIN_SPEEDS_KMH.freight, cars: 30, carM: 18, color: '#166534' }),
  freeze({ id: 'sry-fraser-valley', name: 'SRY freight · Fraser Valley', kind: 'freight', operator: 'Southern Railway of British Columbia', subdivisions: ['Fraser Valley'], speedKmh: BC_TRAIN_SPEEDS_KMH.shortline, cars: 20, carM: 18, color: '#0f766e' }),
  freeze({ id: 'kettle-valley-steam', name: 'Kettle Valley Steam Railway', kind: 'tourist', operator: 'Kettle Valley Steam Railway', subdivisions: [], speedKmh: BC_TRAIN_SPEEDS_KMH.tourist, cars: 5, carM: 20, color: '#78350f' }),
]);

const M_PER_DEG_LAT = 111190;
const mPerDegLon = (lat) => 111320 * Math.cos((lat * Math.PI) / 180);
export function bcRailPathKm(path) {
  let km = 0;
  for (let i = 0; i < path.length - 1; i++) {
    km += Math.hypot((path[i + 1][0] - path[i][0]) * M_PER_DEG_LAT,
      (path[i + 1][1] - path[i][1]) * mPerDegLon(path[i][0])) / 1000;
  }
  return km;
}

/** Longest real main-line chain matching a service selector. */
export function bcTrainPath(service) {
  let best = null;
  for (const line of BC_RAIL_LINES) {
    if (line.operator !== service.operator) continue;
    if (service.subdivisions.length
      && !service.subdivisions.includes(line.subdivision)) continue;
    if (line.cls !== 'Main' && line.cls !== 'Connecting') continue;
    for (const path of line.paths) {
      const km = bcRailPathKm(path);
      if (!best || km > best.km) best = { path, km, line };
    }
  }
  return best;
}

export function bcTrainRuns() {
  return BC_TRAIN_SERVICES.map((service) => {
    const found = bcTrainPath(service);
    return found ? { service, path: found.path, km: found.km, line: found.line } : null;
  }).filter(Boolean);
}

/** Subdivision label anchors: midpoint of each subdivision's longest main chain. */
export function bcRailAnchors() {
  const bySub = new Map();
  for (const line of BC_RAIL_LINES) {
    if (!line.subdivision || line.cls !== 'Main') continue;
    for (const path of line.paths) {
      const km = bcRailPathKm(path);
      const cur = bySub.get(line.subdivision);
      if (!cur || km > cur.km) {
        const mid = path[Math.floor(path.length / 2)];
        bySub.set(line.subdivision, {
          subdivision: line.subdivision, operator: line.operator,
          lat: mid[0], lon: mid[1], km,
        });
      }
    }
  }
  const core = { Skeena: 95, Nechako: 92, Ashcroft: 90, Mountain: 90, Shuswap: 88, Cascade: 88, Yale: 86, Squamish: 84, 'Fraser Valley': 82, 'Expo Line': 80, 'Canada Line': 80, Chetwynd: 78, Windermere: 76 };
  return [...bySub.values()].map((a) => ({
    ...a, priority: core[a.subdivision] || 62,
    label: `${bcOperatorLabel(a.operator)} ${a.subdivision} Sub`,
  }));
}

export function bcStationPriority(station) {
  if (station.users.some((u) => /VIA|West Coast|Rocky/i.test(u))) return 92;
  if (station.type === 'Passenger Station') return 84;
  if (station.type === 'Mixed') return 76;
  if (station.type === 'Intermodal') return 72;
  return 48;
}

/** Nearest NRWN station to a point, or null beyond ~40 km. */
export function bcNearestStation(lat, lon) {
  let best = null;
  for (const s of BC_RAIL_STATIONS) {
    const d = Math.hypot((s.lat - lat) * M_PER_DEG_LAT,
      (s.lon - lon) * mPerDegLon(lat));
    if (!best || d < best.distM) best = { ...s, distM: Math.round(d) };
  }
  return best && best.distM <= 40000 ? best : null;
}

export const BC_RAIL = freeze({
  summary: BC_RAIL_SUMMARY,
  lines: BC_RAIL_LINES,
  stations: BC_RAIL_STATIONS,
  services: BC_TRAIN_SERVICES,
  speedsKmh: BC_TRAIN_SPEEDS_KMH,
  operatorLabel: bcOperatorLabel,
  anchors: bcRailAnchors,
  trainRuns: bcTrainRuns,
  nearestStation: bcNearestStation,
  stationPriority: bcStationPriority,
});
