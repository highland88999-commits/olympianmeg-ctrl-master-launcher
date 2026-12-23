// lib/provinces/population-traffic.js — population-scaled town
// traffic, pedestrians and highway traffic for every true-size
// province/territory (Merlin, Dec 23 2026).
//
// Highways were already Layer 4 (real NRN centrelines in the
// provinces, researched territorial centrelines in the north;
// Nunavut honestly has no inter-community highway network, only
// the Arctic Bay–Nanisivik road, mine roads and local streets).
// This layer puts modelled vehicles ON those highways and in
// every register town, plus pedestrians in every town, with
// counts scaled to population: big cities bustle, villages have
// a car or two and a few people walking. Modelled density at
// true sizes/speeds, never live traffic or tracked people.
// Register population is GeoNames where held; where the register
// has no population figure, a labelled type-based estimate
// stands in so every town still scales sensibly.

const TYPE_POP_ESTIMATE = {
  City: 25000, Town: 2500, Village: 600, Hamlet: 250,
  District: 5000, Municipality: 3000, 'Regional Municipality': 20000,
  'Resort Municipality': 1500, County: 8000, Parish: 1200,
};

export function effectivePop(entry) {
  if (entry && entry.pop > 0) return { pop: entry.pop, estimated: false };
  const t = (entry && entry.type) || '';
  return { pop: TYPE_POP_ESTIMATE[t] || 800, estimated: true };
}

// Square-root scaling: counts grow with population but a city
// 100x a village reads ~10x as busy, not 100x (scene budget and
// how streets actually feel). Caps keep phone instancing sane.
export function townVehicleCount(pop) {
  return Math.max(1, Math.min(72, Math.round(1 + Math.sqrt(pop) / 24)));
}
export function townPedestrianCount(pop) {
  return Math.max(1, Math.min(96, Math.round(1 + Math.sqrt(pop) / 17)));
}

const distKm = (aLat, aLon, bLat, bLon) => Math.hypot(
  (bLat - aLat) * 111.19,
  (bLon - aLon) * 111.32 * Math.cos((aLat * Math.PI) / 180));

function loopPoints(lat, lon, radiusM, n = 18) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([
      lat + (Math.cos(a) * radiusM) / 111190,
      lon + (Math.sin(a) * radiusM) / (111320 * Math.cos(lat * Math.PI / 180)),
    ]);
  }
  pts.push(pts[0]);
  return pts;
}

function simplify(points, maxPts) {
  if (points.length <= maxPts) return points;
  const step = (points.length - 1) / (maxPts - 1);
  const out = [];
  for (let i = 0; i < maxPts; i++) out.push(points[Math.round(i * step)]);
  return out;
}

const CLASS_SPEED = {
  freeway: 100, expressway: 100, arterial: 80, collector: 70, local: 50,
};
const CLASS_BASE = {
  freeway: 10, expressway: 7, arterial: 4, collector: 2, local: 1,
};

export function populationTrafficMovers(data) {
  const register = data.register || [];
  const movers = [];
  let townVehicles = 0; let pedestrians = 0; let highwayVehicles = 0;
  let estimatedPops = 0;

  for (const entry of register) {
    const { pop, estimated } = effectivePop(entry);
    if (estimated) estimatedPops++;
    const vehicles = townVehicleCount(pop);
    const people = townPedestrianCount(pop);
    townVehicles += vehicles; pedestrians += people;
    const radiusM = Math.max(160, Math.min(3200, 140 + Math.sqrt(pop) * 2.1));
    const maxAlt = pop > 100000 ? 90000 : pop > 10000 ? 50000 : 30000;
    movers.push({
      kind: 'traffic', instances: vehicles,
      points: loopPoints(entry.lat, entry.lon, radiusM),
      speedKmh: pop > 50000 ? 45 : 40, w: 1.9, d: 4.8, h: 1.55, lift: 1,
      color: '#f5c542', wrap: 'vehicle-body', maxAlt,
      label: null, population: pop, populationEstimated: estimated,
      place: entry.name,
    });
    movers.push({
      kind: 'pedestrian', instances: people,
      points: loopPoints(entry.lat, entry.lon, radiusM * 0.55),
      speedKmh: 5, w: 0.45, d: 0.3, h: 1.75, lift: 0.9,
      color: '#e8b88a', wrap: 'people-cloth',
      maxAlt: pop > 100000 ? 45000 : 22000,
      label: null, population: pop, populationEstimated: estimated,
      place: entry.name,
    });
  }

  // Highway traffic on the Layer 4 highway centrelines between
  // towns: count scales with the population gravity of the towns
  // the highway serves (nearest register towns to its ends and
  // middle) plus its class and length.
  const highways = (data.roads && data.roads.highways) || [];
  for (const hwy of highways) {
    const paths = (hwy.paths || []).filter((p) => p && p.length > 1);
    if (!paths.length) continue;
    const path = paths.reduce((a, b) => (b.length > a.length ? b : a));
    const samples = [path[0], path[Math.floor(path.length / 2)], path[path.length - 1]];
    let gravity = 0;
    for (const [lat, lon] of samples) {
      let best = 0;
      for (const entry of register) {
        const d = distKm(lat, lon, entry.lat, entry.lon);
        const { pop } = effectivePop(entry);
        const pull = pop / (1 + d / 25);
        if (pull > best) best = pull;
      }
      gravity += best;
    }
    gravity /= samples.length;
    const cls = hwy.cls || 'arterial';
    const spacingKm = { freeway: 0.4, expressway: 0.8, arterial: 1.6,
      collector: 3, local: 4 }[cls] || 1.6;
    const lengthCap = Math.max(2, Math.ceil((hwy.km || 10) / spacingKm));
    const count = Math.max(1, Math.min(56, lengthCap, Math.round(
      (CLASS_BASE[cls] || 4) + Math.sqrt(gravity) / 95
      + Math.min(10, (hwy.km || 0) / 160))));
    highwayVehicles += count;
    movers.push({
      kind: 'traffic', instances: count,
      points: simplify(path, 90),
      speedKmh: hwy.speedKmh || CLASS_SPEED[cls] || 90,
      w: 2, d: 5.2, h: 1.7, lift: 1,
      color: '#ffffff', wrap: 'vehicle-body', maxAlt: 140000,
      label: null, route: hwy.route || null,
      highway: hwy.name || `Highway ${hwy.route || ''}`.trim(),
    });
  }

  return {
    movers,
    summary: Object.freeze({
      towns: register.length,
      townVehicles, pedestrians, highwayVehicles,
      highways: highways.length,
      estimatedPopulations: estimatedPops,
      basis: 'population-scaled modelled density (sqrt), GeoNames register pop, type estimate where missing; not live traffic',
    }),
  };
}

export function withPopulationTraffic(data) {
  const { movers, summary } = populationTrafficMovers(data);
  const extraLayers = (data.extraLayers || []).map((layer) => {
    if (layer.id !== 'life') return layer;
    // Drop the old fixed handful of traffic movers; population
    // traffic replaces them. Boats/animals/people markers stay.
    const kept = (layer.movers || []).filter(
      (m) => !/traffic/i.test(m.label || ''));
    return { ...layer, movers: [...kept, ...movers] };
  });
  const info = `Population traffic + pedestrians: every one of the ${summary.towns} register towns carries modelled vehicles (${summary.townVehicles.toLocaleString()}) and pedestrians (${summary.pedestrians.toLocaleString()}) scaled to its population — big cities bustle, villages have a car or two — and ${summary.highwayVehicles.toLocaleString()} modelled vehicles run the ${summary.highways} Layer 4 highways between towns, scaled by the population of the towns each highway serves. Counts use square-root population scaling at true vehicle/pedestrian sizes and road speeds; register population is GeoNames where held, a labelled type-based estimate for ${summary.estimatedPopulations} towns without a figure. Modelled density, never live traffic or tracked people.`;
  return Object.freeze({
    ...data,
    extraLayers,
    trafficSummary: summary,
    infoLines: [...(data.infoLines || []), info],
  });
}
