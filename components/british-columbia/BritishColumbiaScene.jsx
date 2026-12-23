'use client';

// BritishColumbiaScene — thin wrapper: BC geography (researched,
// lib/british-columbia/geography.js) into the shared ProvinceScene
// engine Alberta/Saskatchewan/Manitoba also ride (Dec 22 2026).

import ProvinceScene from '@/components/provinces/ProvinceScene';
import {
  BC_PLACES, BC_MOUNTAINS, BC_RANGES, BC_REGIONS, BC_FOREST_ZONES,
  BC_LAKES, BC_RIVERS, BC_ROADS, BC_RAILWAYS, BC_FERRIES, BC_BRIDGES,
  BC_DAMS, BC_POWER_LINES, BC_SUBSTATIONS, BC_PORTS, BC_PARKS,
  BC_FARMS, BC_LANDMARKS, BC_PORTALS, BC_TUNNELS, BC_WATER_SYSTEMS,
  BC_CAVES, BC_FERRY_TERMINALS, BC_TRAIN_STATIONS, BC_PICNIC_SITES,
  BC_STREETS, BC_ADDRESS_PLAQUES, BC_COMPASS_SIGHTS, BC_BOUNDS,
  BC_SPAWN_PLACE, BC_UNITS_PER_DEG_LAT, streetPoints, streetPointAt,
  placeByName, nearestPlace, groundHeightXZ, elevationLatLon,
  unproject, project, forestZoneAt, forestZoneById, isLandXZ,
  ELEV_UNITS_PER_M,
} from '@/lib/british-columbia/geography';

const a = project(BC_BOUNDS.latMin, BC_BOUNDS.lonMin);
const b = project(BC_BOUNDS.latMax, BC_BOUNDS.lonMax);
export const BC_DATA = Object.freeze({
  name: 'British Columbia', slug: 'british-columbia', accent: '#2dd4bf',
  seed: 20261222, spawnPlace: BC_SPAWN_PLACE, bounds: BC_BOUNDS,
  terrain: Object.freeze({
    w: Math.abs(b.x - a.x) + 260, h: Math.abs(b.z - a.z) + 260,
    cx: (a.x + b.x) / 2, cz: (a.z + b.z) / 2,
  }),
  places: BC_PLACES, mountains: BC_MOUNTAINS, ranges: BC_RANGES,
  regions: BC_REGIONS, forestZones: BC_FOREST_ZONES, lakes: BC_LAKES,
  rivers: BC_RIVERS, roads: BC_ROADS, railways: BC_RAILWAYS,
  ferries: BC_FERRIES, bridges: BC_BRIDGES, dams: BC_DAMS,
  powerLines: BC_POWER_LINES, substations: BC_SUBSTATIONS, ports: BC_PORTS,
  parks: BC_PARKS, farms: BC_FARMS, landmarks: BC_LANDMARKS,
  tunnels: BC_TUNNELS, waterSystems: BC_WATER_SYSTEMS, caves: BC_CAVES,
  ferryTerminals: BC_FERRY_TERMINALS, trainStations: BC_TRAIN_STATIONS,
  picnicSites: BC_PICNIC_SITES, streets: BC_STREETS,
  addressPlaques: BC_ADDRESS_PLAQUES, compassSights: BC_COMPASS_SIGHTS,
  portals: BC_PORTALS, streetPoints, streetPointAt, placeByName,
  nearestPlace, groundHeightXZ, elevationLatLon, unproject, project,
  forestZoneAt, forestZoneById, isLandXZ, ELEV_UNITS_PER_M,
  unitsPerDegLat: BC_UNITS_PER_DEG_LAT,
  cosLat0: Math.cos((54 * Math.PI) / 180),
});

export default function BritishColumbiaScene(props) {
  return <ProvinceScene data={BC_DATA} {...props} />;
}
