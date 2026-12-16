// lib/nyc/subway-ride.js — Phase 4 rideable subway (Merlin
// Dec 16 2026, plan §6). Trains run the Phase 0 graph
// (lib/nyc/subway.js) on a timetable-lite loop: headway ~40-60 s
// per service at a station, doors open at stops, express services
// skip the local stations their stop list passes through, elevated
// sections run in the open air, under-river segments run in an
// honest dark tube. Station layout data (entrance, stairs,
// mezzanine with walk-through turnstiles — no-barriers law —
// platform with yellow edge, columns, benches, mosaic band,
// service bullets) is pure and node-testable; the scene renders
// the nearest station and the trains near the player.
//
// FARE: Merlin's number only. Default is FREE — no fare gate, no
// charge, turnstiles are visual furniture you walk through. A
// proposal is recorded below for his call; nothing charges anyone.
import { SUBWAY_LINES, SIR_LINE, SUBWAY_STATIONS, TRUNK_COLOURS, stationByName } from './subway.js';
import { isWaterZone, nycZone } from './geography.js';

export const FARE = Object.freeze({
  currentGold: 0,
  status: 'free — no fare gate; any fare is Merlin\'s number to set',
  proposal: 'If Merlin wants a fare: propose 1 gold flat per ride '
    + '(100 gold = $1, so a penny a ride) or keep it free forever. '
    + 'Not decided, not charged.',
});
export const HEADWAY_S = 50; // timetable-lite target, plan §6 (40-60 s)
export const DWELL_S = 7; // doors-open time at a stop
export const PLATFORM_Y = -7; // underground platform floor
export const MEZZANINE_Y = -3.5;
export const ELEVATED_Y = 7;
export const TRACK_Y = -8.2;
export const SUBWAY_WRAP_CATALOG = Object.freeze({
  stationTile: 'public/textures/nyc/nyc-subway-station-tile.jpg',
  platformEdge: 'public/textures/nyc/nyc-subway-platform-edge.jpg',
  trainSide: 'public/textures/nyc/nyc-subway-train-side.jpg',
  trainInterior: 'public/textures/nyc/nyc-subway-train-interior.jpg',
  tunnelWall: 'public/textures/nyc/nyc-subway-tunnel-wall.jpg',
  elevatedSteel: 'public/textures/nyc/nyc-elevated-steel-structure.jpg',
  mezzanine: 'public/textures/nyc/nyc-subway-turnstile-mezzanine.jpg',
  entrance: 'public/textures/nyc/nyc-subway-entrance.jpg',
  platformFurniture: 'public/textures/nyc/nyc-subway-platform-furniture.jpg',
});
export { TRUNK_COLOURS };

// Every service that runs trains: the 23 subway services (branch
// variants run as their own pattern) plus the Staten Island
// Railway, labelled as itself, never as subway.
export const RIDEABLE_LINES = Object.freeze([...SUBWAY_LINES, SIR_LINE]);
export const EXPRESS_SERVICES = Object.freeze(['2', '3', '4', '5', 'A', 'B', 'D', 'N', 'Q']);
export const isExpressService = (id) => EXPRESS_SERVICES.includes(id);

// Stops a service actually opens its doors at, in order. Express
// services skip local stations: those stations exist on the trunk
// (the local sibling stops there) but are not in this list.
export function serviceStops(line) {
  return line.stops.map((s, i) => ({ ...s, index: i }));
}
export function lineById(id, branchName) {
  return RIDEABLE_LINES.find((l) => l.id === id
    && (!branchName || l.name === branchName)) || null;
}
export function skippedLocals(line) {
  // Local stations on the same trunk this service passes without
  // stopping (for the express test + INFO honesty).
  const mine = new Set(line.stops.map((s) => s.name));
  const skipped = new Set();
  for (const other of SUBWAY_LINES) {
    if (other.trunk !== line.trunk || other.id === line.id) continue;
    for (const s of other.stops) if (!mine.has(s.name)) skipped.add(s.name);
  }
  return [...skipped];
}

// Segment facts between consecutive stops: length, elevated,
// under-river (midpoint in a water zone — dark tube, honest).
export function segmentInfo(line, fromIndex, dir) {
  const a = line.stops[fromIndex];
  const b = line.stops[fromIndex + dir];
  if (!a || !b) return null;
  const mx = (a.x + b.x) / 2; const mz = (a.z + b.z) / 2;
  return {
    from: a, to: b,
    distanceM: Math.hypot(b.x - a.x, b.z - a.z),
    elevated: a.flags.includes('e') && b.flags.includes('e'),
    underRiver: isWaterZone(nycZone(mx, mz)),
    heading: Math.atan2(b.x - a.x, b.z - a.z),
  };
}
const cruiseSpeed = (seg) => (seg.elevated ? 17 : 23);
export function segmentTravelS(seg) {
  // Accelerate / cruise / brake, timetable-lite.
  return Math.max(6, seg.distanceM / cruiseSpeed(seg) + 5);
}
export function lineRoundTripS(line) {
  let oneWay = 0;
  for (let i = 0; i < line.stops.length - 1; i++)
    oneWay += segmentTravelS(segmentInfo(line, i, 1)) + DWELL_S;
  return oneWay * 2;
}
// Trains per direction so the headway at a station lands ~40-60 s.
export function trainsPerDirection(line) {
  return Math.max(2, Math.min(14, Math.round(lineRoundTripS(line) / 2 / HEADWAY_S)));
}

let trainSeq = 0;
export function createTrains() {
  const trains = [];
  for (const line of RIDEABLE_LINES) {
    const per = trainsPerDirection(line);
    for (const dir of [1, -1]) {
      for (let k = 0; k < per; k++) {
        const stopIndex = dir === 1
          ? Math.floor((k / per) * (line.stops.length - 1))
          : line.stops.length - 1 - Math.floor((k / per) * (line.stops.length - 1));
        trains.push({
          id: trainSeq++, line, service: line.id, trunk: line.trunk,
          dir, stopIndex, state: 'dwell', dwellLeft: (k * 3.7) % DWELL_S,
          s: 0, speed: 0, x: line.stops[stopIndex].x, z: line.stops[stopIndex].z,
          heading: 0, doorsOpen: 0, elevated: line.stops[stopIndex].flags.includes('e'),
          underRiver: false, nextStopName: null,
        });
      }
    }
  }
  return trains;
}
function trainPose(train) {
  const line = train.line;
  if (train.state === 'dwell') {
    const stop = line.stops[train.stopIndex];
    const seg = segmentInfo(line, train.stopIndex, train.dir);
    const back = seg || segmentInfo(line, train.stopIndex, -train.dir);
    train.heading = seg ? seg.heading : back ? back.heading + Math.PI : 0;
    // Track side by direction: island platform between the tracks.
    const rx = Math.cos(train.heading); const rz = -Math.sin(train.heading);
    train.x = stop.x + rx * 5.8; train.z = stop.z + rz * 5.8;
    train.elevated = stop.flags.includes('e');
    train.underRiver = false;
    return;
  }
  const seg = segmentInfo(line, train.stopIndex, train.dir);
  const t = seg.distanceM ? train.s / seg.distanceM : 0;
  const rx = Math.cos(seg.heading); const rz = -Math.sin(seg.heading);
  // Offset eases to the track side; mid-segment the offset keeps
  // opposing trains from sharing one centreline.
  train.x = seg.from.x + (seg.to.x - seg.from.x) * t + rx * 5.8;
  train.z = seg.from.z + (seg.to.z - seg.from.z) * t + rz * 5.8;
  train.heading = seg.heading;
  train.elevated = seg.elevated;
  train.underRiver = seg.underRiver;
}
// Advance every train. Pure state stepping, no rendering. A train
// dwells with doors open, then runs to its next stop (express
// services simply have fewer stops in their list, so they pass
// local platforms without opening), reverses at terminals.
export function stepTrains(trains, dt) {
  for (const train of trains) {
    const line = train.line;
    if (train.state === 'dwell') {
      train.doorsOpen = Math.min(1, train.doorsOpen + dt * 1.6);
      train.speed = 0;
      train.dwellLeft -= dt;
      if (train.dwellLeft <= 0) {
        // Reverse at a terminal before departing.
        if (train.stopIndex + train.dir < 0
          || train.stopIndex + train.dir >= line.stops.length)
          train.dir = -train.dir;
        train.state = 'run'; train.s = 0;
      }
    } else {
      train.doorsOpen = Math.max(0, train.doorsOpen - dt * 2.2);
      const seg = segmentInfo(line, train.stopIndex, train.dir);
      if (!seg) { train.state = 'dwell'; train.dwellLeft = DWELL_S; }
      else {
        const remaining = seg.distanceM - train.s;
        const target = Math.min(cruiseSpeed(seg), Math.max(2.2, remaining * 0.32));
        train.speed += Math.max(-6 * dt, Math.min(4.5 * dt, target - train.speed));
        train.s += train.speed * dt;
        if (train.s >= seg.distanceM - 0.5) {
          train.stopIndex += train.dir;
          train.state = 'dwell'; train.dwellLeft = DWELL_S; train.s = 0;
        }
      }
    }
    const nextIndex = train.state === 'dwell'
      ? train.stopIndex + (train.stopIndex + train.dir < 0
        || train.stopIndex + train.dir >= line.stops.length ? -train.dir : train.dir)
      : train.stopIndex + train.dir;
    train.nextStopName = line.stops[nextIndex] ? line.stops[nextIndex].name : null;
    train.currentStopName = train.state === 'dwell'
      ? line.stops[train.stopIndex].name : null;
    trainPose(train);
  }
  return trains;
}
export const trainsNear = (trains, x, z, radius = 420) => trains
  .filter((t) => Math.hypot(t.x - x, t.z - z) < radius);
// Headway proof helper: simulated seconds between door-openings of
// one service+direction at one station over a window.
export function measureHeadway(line, stationName, windowS = 600) {
  const trains = createTrains().filter((t) => t.line === line);
  const arrivals = [];
  let wasDwelling = new Set();
  for (let t = 0; t < windowS; t += 0.5) {
    stepTrains(trains, 0.5);
    for (const train of trains) {
      const key = train.id;
      const dwellingHere = train.state === 'dwell'
        && train.currentStopName === stationName && train.dir === 1;
      if (dwellingHere && !wasDwelling.has(key)) arrivals.push(t);
      if (dwellingHere) wasDwelling.add(key); else wasDwelling.delete(key);
    }
  }
  if (arrivals.length < 2) return { arrivals: arrivals.length, meanHeadwayS: null };
  const gaps = [];
  for (let i = 1; i < arrivals.length; i++) gaps.push(arrivals[i] - arrivals[i - 1]);
  return { arrivals: arrivals.length,
    meanHeadwayS: gaps.reduce((a, b) => a + b, 0) / gaps.length };
}

// ---- Station layout (plan §6 anatomy) ----------------------------
// Local frame: u along the platform axis, v across. Entrance on
// the sidewalk (green iron + globe lamps) -> stairs -> mezzanine
// (turnstiles visual, walk through — no barriers) -> stairs ->
// island platform, yellow edge, columns, benches, mosaic band,
// service bullets as coloured discs. Elevated stations mirror the
// heights into the open air with steel structure and street stairs.
export function stationLayout(station) {
  const line = RIDEABLE_LINES.find((l) => l.id === station.services[0]
    && l.stops.some((s) => s.name === station.name)) || RIDEABLE_LINES[0];
  const idx = line.stops.findIndex((s) => s.name === station.name);
  const a = line.stops[Math.max(0, idx - 1)]; const b = line.stops[Math.min(line.stops.length - 1, idx + 1)];
  let ux = b.x - a.x; let uz = b.z - a.z;
  const len = Math.hypot(ux, uz) || 1; ux /= len; uz /= len;
  const elevated = station.elevated;
  const platformY = elevated ? ELEVATED_Y : PLATFORM_Y;
  const mezzY = elevated ? ELEVATED_Y / 2 : MEZZANINE_Y;
  const layout = {
    station, line, ux, uz, vx: -uz, vz: ux, elevated,
    platformY, mezzY, platformHalfLen: 50, platformHalfWid: 3.4,
    trackOffset: 5.8, wallOffset: 8.6,
    entrance: { u: -18, v: 7.2 }, // sidewalk stair head
    bullets: station.services.map((id) => {
      const l = RIDEABLE_LINES.find((x) => x.id === id);
      return { id, colour: TRUNK_COLOURS[l ? l.trunk : 'grey'] };
    }),
  };
  layout.toWorld = (u, v) => ({
    x: station.x + ux * u + layout.vx * v,
    z: station.z + uz * u + layout.vz * v,
  });
  layout.toLocal = (x, z) => {
    const dx = x - station.x; const dz = z - station.z;
    return { u: dx * ux + dz * uz, v: dx * layout.vx + dz * layout.vz };
  };
  const e = layout.toWorld(layout.entrance.u, layout.entrance.v);
  layout.entrance.x = e.x; layout.entrance.z = e.z;
  return layout;
}
// Floor height inside a station, or null outside its floors.
// Regions: street stair ramp, mezzanine, platform stair ramp,
// platform, track bed. The scene uses this only while the player
// is in the station level (surface walking over a station never
// drops through the street; the stair head is the way in).
export function stationFloorY(layout, u, v) {
  const s = layout.elevated ? 1 : -1;
  // Street stair: u -30..-18, v 5.8..8.6, street <-> mezzanine.
  if (u >= -30 && u <= -18 && v >= 5.8 && v <= 8.6)
    return s * Math.abs(layout.mezzY) * ((-18 - u) / 12);
  // Platform stair: u -42..-34, v -0.5..4.2, mezzanine <-> platform.
  if (u >= -42 && u <= -34 && v >= -0.5 && v <= 4.2) {
    const t = (4.2 - v) / 4.7;
    return layout.mezzY + (layout.platformY - layout.mezzY) * t;
  }
  // Mezzanine floor.
  if (u >= -46 && u <= -28 && v >= 3.8 && v <= 12.5) return layout.mezzY;
  // Island platform.
  if (Math.abs(u) <= layout.platformHalfLen && Math.abs(v) <= layout.platformHalfWid)
    return layout.platformY;
  // Track bed / tunnel floor (walkable, no barriers).
  if (Math.abs(u) <= 90 && Math.abs(v) <= layout.wallOffset)
    return layout.elevated ? layout.platformY - 1.2 : TRACK_Y;
  return null;
}
export const inStationFootprint = (layout, u, v) =>
  stationFloorY(layout, u, v) !== null;
// Solids inside a station: platform walls, columns, turnstile
// housings (gaps between them stay walk-through), benches. All
// visible, nothing invisible; the platform edge itself is open —
// falling to the track bed is allowed, stairs bring you back.
export function stationSolids(layout) {
  const solids = [];
  const add = (u, v, w, d) => {
    const p = layout.toWorld(u, v);
    solids.push({ x: p.x, z: p.z, w, d, rot: -Math.atan2(layout.ux, layout.uz) + Math.PI / 2, solid: true });
  };
  if (!layout.elevated) {
    add(0, layout.wallOffset + 0.6, 104, 1.2); // tunnel walls
    add(0, -layout.wallOffset - 0.6, 104, 1.2);
    add(-37, 12.9, 20, 1.2); // mezzanine back wall
    add(-46.6, 8, 1.2, 9); // mezzanine end wall
  }
  for (let u = -45; u <= 45; u += 9) add(u, 0, 0.55, 0.55); // platform columns
  for (const u of [-36, -12, 12, 36]) { // benches
    add(u, 1.6, 3.2, 0.7); add(u, -1.6, 3.2, 0.7);
  }
  // Turnstile housings on the mezzanine with walk-through gaps.
  for (let i = 0; i < 5; i++) add(-32, 5 + i * 1.5, 1.7, 0.5);
  return solids;
}
// Nearest built station whose entrance or footprint is in reach.
export function stationAt(x, z, maxDist = 130) {
  let best = null;
  for (const station of SUBWAY_STATIONS) {
    if (!station.built) continue;
    const d = Math.hypot(station.x - x, station.z - z);
    if (d < maxDist && (!best || d < best.distanceM)) best = { station, distanceM: d };
  }
  return best ? { ...best, layout: stationLayout(best.station) } : null;
}
export function builtStationLayoutsNear(x, z, radius = 340) {
  return SUBWAY_STATIONS.filter((s) => s.built
    && Math.hypot(s.x - x, s.z - z) < radius).map(stationLayout);
}
// Boarding / exiting rules (pure): doors open at a dwell, player
// on the platform beside the train. Walking in through the open
// doors works too; the BOARD/EXIT orbs are the same action.
export function canBoard(player, train) {
  if (!train || train.state !== 'dwell' || train.doorsOpen < 0.55) return false;
  const fx = Math.sin(train.heading); const fz = Math.cos(train.heading);
  const dx = player.x - train.x; const dz = player.z - train.z;
  const along = Math.abs(dx * fx + dz * fz);
  const lateral = Math.abs(dx * fz - dz * fx);
  return along < 48 && lateral < 7.5;
}
export function canExit(player, train) {
  if (!train || train.state !== 'dwell' || train.doorsOpen < 0.55) return false;
  return !!player.riding;
}
export function rideReadout(train) {
  if (!train) return null;
  const line = train.line;
  const stopsLeft = train.dir === 1
    ? line.stops.length - 1 - train.stopIndex : train.stopIndex;
  return {
    service: train.service, trunk: train.trunk,
    colour: TRUNK_COLOURS[train.trunk],
    lineName: line.name,
    atStation: train.currentStopName,
    nextStation: train.nextStopName,
    terminal: train.dir === 1
      ? line.stops[line.stops.length - 1].name : line.stops[0].name,
    stopsToTerminal: stopsLeft,
    express: isExpressService(train.service),
    elevated: train.elevated, underRiver: train.underRiver,
    doorsOpen: train.doorsOpen > 0.55,
  };
}
// Transfer proof: services at a complex + a path that changes line.
export function transferServices(stationName) {
  const station = stationByName(stationName);
  return station ? [...station.services] : [];
}
