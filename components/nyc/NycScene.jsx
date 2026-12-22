'use client';
// NycScene — NYC accurate mirror, Phases 0-4 (Merlin Dec 16 2026).
// Renders what lib/nyc data says: true 1811 grid + Broadway, five
// borough fabrics, DOT sidewalks with furniture + pedestrians
// (Phase 2), traffic on the lane graph obeying signals (Phase 3),
// a rideable subway with entrances, mezzanines, platforms, trains
// and elevated sections (Phase 4), walk-in landmark interiors,
// harbour + Liberty flame always rolling. The city group is
// rotated 29 deg so uptown reads north-northeast; player and
// collision stay in city-local axes. Procedural canvas wraps until
// the relayed wrap packs return and are verified against their
// maps — every surface is wired by catalog path (see
// NYC_DELIVERED_WRAPS) so returned art drops in.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  CENTRAL_PARK, ELLIS_POS, FERRY_ROUTE, GOVERNORS_POS, LIBERTY_POS,
  NYC_AVENUES, NYC_BRIDGES, NYC_CHUNK_M, NYC_GRID_TILT_RAD, NYC_HEIGHT_SCALE,
  NYC_LANDMARKS, NYC_WRAP_PLAN, SHIP_CHANNEL, SPAWN, boroughAt, isWaterZone,
  nycChunkBuildings, nycChunksAround, nycFarChunkBuildings,
  nycFarChunksAround, nycGroundHeight, nycLandmarkSolids, nycMove, nycZone,
  signalState, streetZ,
} from '@/lib/nyc/city';
import {
  crossingPoints, maintainPeds, maintainTraffic, nycSignalsAround,
  nycStreetChunk, pedWalkState, signalColour, stepPeds, stepTraffic,
} from '@/lib/nyc/street';
import {
  RIDEABLE_LINES, builtStationLayoutsNear, canBoard, canExit, createTrains,
  rideReadout, stationFloorY, stationSolids, stepTrains, trainsNear,
} from '@/lib/nyc/subway-ride';
import { nearestStation } from '@/lib/nyc/subway';
import {
  LANDMARK_INTERIORS, allInteriorSolids, buildingEntrances,
  interiorFurnishings, isWalkInLandmark,
} from '@/lib/nyc/interiors';
import { buildHorseFigure, updateHorseFigure, horseSpeed, HORSE_SEAT_EYE_M } from '@/lib/horse/figure';
import { vehicleEntryPose, hijackConsequence, SPAWN_VEHICLES, ENTRY_DURATION_S } from '@/lib/world/vehicle-entry';

// Catalog paths whose art has returned AND been verified against
// its map. Empty until the Dec 16 packs come back; add a path here
// and that surface swaps from procedural canvas to the real wrap.
const NYC_DELIVERED_WRAPS = new Set([]);
function wrapMaterial(catalogPath, canvasTex, opts = {}) {
  const mat = new THREE.MeshLambertMaterial({ map: canvasTex, ...opts });
  if (catalogPath && NYC_DELIVERED_WRAPS.has(catalogPath)) {
    new THREE.TextureLoader().load(`/${catalogPath.replace(/^public\//, '')}`, (tex) => {
      tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      mat.map = tex; mat.needsUpdate = true;
    });
  }
  return mat;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function facadeTex(style) {
  return canvasTex(128, 256, (g) => {
    g.fillStyle = style.base; g.fillRect(0, 0, 128, 256);
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let y = 0; y < style.rows; y++) for (let x = 0; x < style.cols; x++) {
      g.fillStyle = rnd() < 0.18 ? '#ffd98a' : style.win;
      g.fillRect(8 + x * (112 / style.cols), 10 + y * (236 / style.rows), 112 / style.cols - 7, 236 / style.rows - 8);
    }
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, 0, 128, 7);
    if (style.stoop) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(52, 214, 24, 42); }
  });
}
const FAR_COLOURS = {
  brownstone: 0x6e4a38, limestone: 0xa79b88, walkup: 0x8a5f47, loft: 0x9a8a76,
  warehouse: 0x7a4636, 'queens-brick': 0x9c6a4a, 'bronx-deco': 0xb09a76,
  'staten-house': 0xc9bfa8, 'garden-apartment': 0xa87c58, slab: 0x7d8894,
  glass: 0x5f7d94, setback: 0xa89a84, 'jersey-tower': 0x6d8091,
};
const FURNITURE_COLOURS = {
  hydrant: 0xb8bcc2, basket: 0x2e5d3a, mailbox: 0x24406e, newsstand: 0x5a4a38,
  'cafe-table': 0xd8d2c4, stoop: 0x8a7a68, 'scaffold-post': 0x6a7076,
  'bike-dock': 0x1e7d8c, 'bus-shelter': 0x9fc4d8, 'steam-stack': 0xe8762a,
};
const CAR_COLOURS = [0xd8d8dc, 0x2c3138, 0x7a1e1e, 0x24406e, 0x5a6068, 0xe8e4da, 0x1e4d3a];
const PED_COLOURS = [0xb84a3a, 0x2c4a7a, 0x3a7a4a, 0xd8c84a, 0x7a3a6e, 0xe8e0d0, 0x3a3a42, 0xc47a3a];

export default function NycScene({ inputRef, modeRef, combatRef, registerFire, horseRef, transitRef }) {
  const mountRef = useRef(null);
  useEffect(() => {
    const mount = mountRef.current; if (!mount) return undefined;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9fc4e0);
    scene.fog = new THREE.Fog(0x9fc4e0, 380, 2600);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 7000);
    scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x4a4438, 1.15));
    const sun = new THREE.DirectionalLight(0xfff2d8, 2.0);
    sun.position.set(500, 700, 300); scene.add(sun);
    const stationLight = new THREE.PointLight(0xffe8c0, 0, 90, 1.6);
    scene.add(stationLight);

    const world = new THREE.Group();
    world.rotation.y = NYC_GRID_TILT_RAD;
    scene.add(world);
    const resize = () => {
      const w = mount.clientWidth || window.innerWidth, h = mount.clientHeight || window.innerHeight;
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize(); window.addEventListener('resize', resize);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(3400, 3400),
      new THREE.MeshLambertMaterial({ color: 0x6a6d63 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.08; world.add(ground);

    // Materials: procedural canvas now, catalog path wired for art.
    const mats = {};
    for (const [shape, style] of Object.entries(NYC_WRAP_PLAN))
      mats[shape] = wrapMaterial(style.planned, facadeTex(style));
    const waterTex = new THREE.TextureLoader().load('/textures/god-planets/liberty-harbour-water.jpg');
    waterTex.wrapS = waterTex.wrapT = THREE.MirroredRepeatWrapping; waterTex.repeat.set(3, 3);
    const waterMat = new THREE.MeshLambertMaterial({ map: waterTex, color: 0xa8cede });
    const parkMat = new THREE.MeshLambertMaterial({ color: 0x4a7d3c });
    const roadMat = wrapMaterial('public/textures/nyc/nyc-asphalt-crosswalk.jpg',
      canvasTex(128, 128, (g) => {
        g.fillStyle = '#33373c'; g.fillRect(0, 0, 128, 128);
        g.fillStyle = 'rgba(255,255,255,0.05)';
        for (let i = 0; i < 300; i++) g.fillRect((i * 37) % 128, (i * 53) % 128, 2, 2);
      }));
    const sidewalkMat = wrapMaterial('public/textures/nyc/nyc-sidewalk.jpg',
      canvasTex(128, 128, (g) => {
        g.fillStyle = '#a8a49a'; g.fillRect(0, 0, 128, 128);
        g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3;
        g.strokeRect(0, 0, 128, 128); g.beginPath();
        g.moveTo(64, 0); g.lineTo(64, 128); g.stroke();
      }));
    const leafMat = new THREE.MeshLambertMaterial({ color: 0x3d7a3a });
    const farMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const whiteMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x24282e });
    const zebraMat = new THREE.MeshLambertMaterial({ color: 0xe8e8e2 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const storefrontMat = wrapMaterial('public/textures/nyc/nyc-bodega-storefront.jpg',
      canvasTex(256, 96, (g) => {
        g.fillStyle = '#2c2118'; g.fillRect(0, 0, 256, 96);
        const cols = ['#e8762a', '#f5b81e', '#3a9a5a', '#c43a3a', '#3a7ac4', '#e8dcc0'];
        for (let x = 0; x < 8; x++) for (let y = 0; y < 3; y++) {
          g.fillStyle = cols[(x * 3 + y) % cols.length];
          g.fillRect(8 + x * 31, 10 + y * 28, 24, 20);
        }
        g.fillStyle = 'rgba(255,220,150,0.25)'; g.fillRect(0, 0, 256, 96);
      }));
    const trainSideMat = wrapMaterial('public/textures/nyc/nyc-subway-train-side.jpg',
      canvasTex(512, 128, (g) => {
        g.fillStyle = '#c8ccd2'; g.fillRect(0, 0, 512, 128);
        g.fillStyle = '#a8adb5'; for (let y = 70; y < 118; y += 8) g.fillRect(0, y, 512, 3);
        g.fillStyle = '#1c2733';
        for (let x = 0; x < 6; x++) g.fillRect(24 + x * 82, 26, 52, 34);
        g.fillStyle = '#8a9098';
        for (const x of [108, 272, 436]) { g.fillRect(x, 18, 44, 96); }
        g.fillStyle = '#24282e'; g.fillRect(0, 116, 512, 12);
      }));
    const stationTileMat = wrapMaterial('public/textures/nyc/nyc-subway-station-tile.jpg',
      canvasTex(256, 128, (g) => {
        g.fillStyle = '#e8e4da'; g.fillRect(0, 0, 256, 128);
        g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1;
        for (let x = 0; x <= 256; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
        for (let y = 0; y <= 128; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
        g.fillStyle = '#14532d'; g.fillRect(0, 18, 256, 22);
        g.fillStyle = '#c9a227';
        for (let x = 4; x < 256; x += 24) g.fillRect(x, 23, 12, 12);
        g.fillStyle = 'rgba(60,50,40,0.35)'; g.fillRect(0, 112, 256, 16);
      }));
    const boxGeo = new THREE.BoxGeometry(1, 1, 1); boxGeo.translate(0, 0.5, 0);
    const flatGeo = new THREE.BoxGeometry(1, 1, 1); flatGeo.translate(0, 0.5, 0);
    const coneGeo = new THREE.ConeGeometry(1.7, 1, 7); coneGeo.translate(0, 0.5, 0);
    const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 8); cylGeo.translate(0, 0.5, 0);
    const sphereGeo = new THREE.SphereGeometry(0.5, 10, 8);
    const capsuleGeo = new THREE.CapsuleGeometry(0.34, 0.95, 3, 8);
    const dummy = new THREE.Object3D(); dummy.rotation.order = 'YXZ';
    const colour = new THREE.Color();

    const nearGroup = new THREE.Group(); world.add(nearGroup);
    const farGroup = new THREE.Group(); world.add(farGroup);
    const signalGroup = new THREE.Group(); world.add(signalGroup);
    const entranceGroup = new THREE.Group(); world.add(entranceGroup);
    const elevatedGroup = new THREE.Group(); world.add(elevatedGroup);
    const stationGroup = new THREE.Group(); world.add(stationGroup);
    let surfaceSolids = nycLandmarkSolids();
    let chunkKey = '';
    let farPending = []; let farItems = []; let farDirty = false;
    const chunkCache = new Map();
    const cached = (key, make) => {
      if (!chunkCache.has(key)) {
        chunkCache.set(key, make());
        if (chunkCache.size > 640) chunkCache.delete(chunkCache.keys().next().value);
      }
      return chunkCache.get(key);
    };
    const clearGroup = (group) => {
      while (group.children.length) {
        const c = group.children.pop(); group.remove(c);
        if (c.dispose) c.dispose();
      }
    };
    const instanced = (group, geo, mat, list, place, colours) => {
      if (!list.length) return null;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((b, i) => {
        place(b, i);
        dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
        if (colours) { colour.setHex(colours(b, i)); im.setColorAt(i, colour); }
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.frustumCulled = false;
      group.add(im);
      return im;
    };
    const dynMesh = (geo, mat, max) => {
      const im = new THREE.InstancedMesh(geo, mat, max);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false; im.count = 0;
      world.add(im);
      return im;
    };
    const setDyn = (im, list, place, colours) => {
      const n = Math.min(list.length, im.instanceMatrix.count);
      for (let i = 0; i < n; i++) {
        place(list[i], i);
        dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
        if (colours) { colour.setHex(colours(list[i], i)); im.setColorAt(i, colour); }
      }
      im.count = n;
      im.instanceMatrix.needsUpdate = true;
      if (colours && im.instanceColor) im.instanceColor.needsUpdate = true;
    };

    // ---- Chunk rebuild: buildings, sidewalks, furniture, parked --
    let layoutsNear = [];
    let signalList = [];
    function rebuildNear(px, pz) {
      const items = []; const street = [];
      for (const [cx, cz] of nycChunksAround(px, pz)) {
        items.push(...cached(`n${cx},${cz}`, () => nycChunkBuildings(cx, cz)));
        street.push(...cached(`s${cx},${cz}`, () => nycStreetChunk(cx, cz)));
      }
      layoutsNear = builtStationLayoutsNear(px, pz, 380);
      // Keep stair heads clear of furniture.
      const clearOfEntrance = (b) => !b.solid || layoutsNear.every((l) =>
        Math.hypot(b.x - l.entrance.x, b.z - l.entrance.z) > 3.4);
      const streetItems = street.filter(clearOfEntrance);
      clearGroup(nearGroup);
      surfaceSolids = nycLandmarkSolids().concat(bridgeTowerSolids);
      const byShape = {};
      for (const b of items) {
        if (b.solid) surfaceSolids.push(b);
        if (b.kind === 'building') (byShape[b.shape] = byShape[b.shape] || []).push(b);
      }
      for (const b of streetItems) if (b.solid) surfaceSolids.push(b);
      for (const [shape, list] of Object.entries(byShape)) {
        instanced(nearGroup, boxGeo, mats[shape] || mats.slab, list, (b) => {
          dummy.position.set(b.x, 0, b.z); dummy.rotation.set(0, -(b.rot || 0), 0);
          dummy.scale.set(b.w, b.h, b.d);
        });
        const crowns = list.filter((b) => b.shape === 'setback' || b.waterTower);
        instanced(nearGroup, boxGeo, mats.setback, crowns, (b) => {
          const tower = b.waterTower && b.shape !== 'setback';
          dummy.position.set(b.x, b.h, b.z); dummy.rotation.set(0, -(b.rot || 0), 0);
          dummy.scale.set(tower ? 4 : b.w * 0.62, tower ? 5 : b.h * 0.22, tower ? 4 : b.d * 0.62);
        });
      }
      // Building entrances, storefronts, awnings, stoops.
      const entrances = buildingEntrances(items);
      for (const e of entrances) if (e.solid) surfaceSolids.push(e);
      instanced(nearGroup, boxGeo, darkMat, entrances.filter((e) => e.kind === 'door'), (e) => {
        dummy.position.set(e.x, 0, e.z); dummy.rotation.set(0, -(e.rot || 0), 0);
        dummy.scale.set(e.w, e.h, e.d);
      });
      instanced(nearGroup, boxGeo, storefrontMat, entrances.filter((e) => e.kind === 'storefront'), (e) => {
        dummy.position.set(e.x, 0, e.z); dummy.rotation.set(0, -(e.rot || 0), 0);
        dummy.scale.set(e.w, e.h, e.d);
      });
      instanced(nearGroup, boxGeo, whiteMat, entrances.filter((e) => e.kind === 'awning'), (e, i) => {
        dummy.position.set(e.x, e.y || 3.1, e.z); dummy.rotation.set(0, -(e.rot || 0), 0);
        dummy.scale.set(e.w, e.h, e.d);
      }, (e, i) => [0x9a2e2e, 0x1e5d4a, 0x24406e, 0xc47a2a][i % 4]);
      const stoops = streetItems.filter((b) => b.kind === 'stoop')
        .concat(entrances.filter((e) => e.kind === 'stoop'));
      instanced(nearGroup, boxGeo, whiteMat, stoops, (b) => {
        dummy.position.set(b.x, 0, b.z); dummy.rotation.set(0, -(b.rot || 0), 0);
        dummy.scale.set(b.w, b.h, b.d);
      }, () => FURNITURE_COLOURS.stoop);
      // Sidewalk slabs + zebras + roads + water + park.
      instanced(nearGroup, flatGeo, sidewalkMat, streetItems.filter((b) => b.kind === 'sidewalk'), (b) => {
        dummy.position.set(b.x, 0.03, b.z); dummy.rotation.set(0, -(b.rot || 0), 0);
        dummy.scale.set(b.w, 0.09, b.d);
      });
      instanced(nearGroup, flatGeo, zebraMat, streetItems.filter((b) => b.kind === 'zebra'), (b) => {
        dummy.position.set(b.x, 0.055, b.z); dummy.rotation.set(0, -(b.rot || 0), 0);
        dummy.scale.set(b.w, 0.03, b.d);
      });
      instanced(nearGroup, flatGeo, roadMat, items.filter((b) => b.kind === 'road'), (b) => {
        dummy.position.set(b.x, 0.01, b.z); dummy.rotation.set(0, -(b.rot || 0), 0);
        dummy.scale.set(b.w, 0.06, b.d);
      });
      instanced(nearGroup, flatGeo, waterMat, items.filter((b) => b.kind === 'water'), (b) => {
        dummy.position.set(b.x, 0.0, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, 0.1, b.d);
      });
      instanced(nearGroup, flatGeo, parkMat, items.filter((b) => b.kind === 'park-ground'), (b) => {
        dummy.position.set(b.x, 0.0, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, 0.08, b.d);
      });
      // Furniture: one instanced box set with per-kind colours,
      // lamps and trees get their own shapes.
      const furnBoxes = streetItems.filter((b) => FURNITURE_COLOURS[b.kind] && b.kind !== 'stoop');
      instanced(nearGroup, boxGeo, whiteMat, furnBoxes, (b) => {
        dummy.position.set(b.x, 0, b.z); dummy.rotation.set(0, -(b.rot || 0), 0);
        dummy.scale.set(b.w, b.h, b.d);
      }, (b) => FURNITURE_COLOURS[b.kind]);
      const lamps = streetItems.filter((b) => b.kind === 'lamp');
      instanced(nearGroup, cylGeo, darkMat, lamps, (b) => {
        dummy.position.set(b.x, 0, b.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.32, b.h, 0.32);
      });
      instanced(nearGroup, sphereGeo, glowMat, lamps, (b) => {
        dummy.position.set(b.x, b.h + 0.15, b.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.55, 0.55, 0.55);
      }, () => 0xffe2a8);
      const trees = items.filter((b) => b.kind === 'tree')
        .concat(streetItems.filter((b) => b.kind === 'street-tree'))
        .filter((b) => Math.hypot(b.x - SPAWN.x, b.z - SPAWN.z) > 16);
      instanced(nearGroup, cylGeo, new THREE.MeshLambertMaterial({ color: 0x5a4632 }), trees, (b) => {
        dummy.position.set(b.x, 0, b.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.4, 2.2, 0.4);
      });
      instanced(nearGroup, coneGeo, leafMat, trees, (b) => {
        dummy.position.set(b.x, 1.6, b.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1.15, b.h, 1.15);
      });
      instanced(nearGroup, boxGeo,
        wrapMaterial('public/textures/nyc/nyc-scaffolding-shed.jpg',
          canvasTex(128, 64, (g) => { g.fillStyle = '#1e4d3a'; g.fillRect(0, 0, 128, 64); })),
        streetItems.filter((b) => b.kind === 'scaffold-roof'), (b) => {
          dummy.position.set(b.x, b.h, b.z); dummy.rotation.set(0, -(b.rot || 0), 0);
          dummy.scale.set(b.w, 0.25, b.d);
        });
      const steamMat = new THREE.MeshLambertMaterial({
        color: 0xf2f4f6, transparent: true, opacity: 0.4 });
      instanced(nearGroup, cylGeo, steamMat, streetItems.filter((b) => b.kind === 'steam-stack'), (b) => {
        dummy.position.set(b.x, 0, b.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1.1, b.h + 3.5, 1.1);
      });
      // Parked rows + double-parked trucks, solid.
      const parked = streetItems.filter((b) => b.kind === 'parked-car');
      instanced(nearGroup, boxGeo, whiteMat, parked, (b) => {
        dummy.position.set(b.x, 0.25, b.z); dummy.rotation.set(0, -(b.rot || 0), 0);
        dummy.scale.set(b.w, 0.95, b.d);
      }, (b) => CAR_COLOURS[Math.floor((b.tone || 0) * CAR_COLOURS.length) % CAR_COLOURS.length]);
      instanced(nearGroup, boxGeo, darkMat, parked, (b) => {
        dummy.position.set(b.x, 1.05, b.z); dummy.rotation.set(0, -(b.rot || 0), 0);
        dummy.scale.set(b.w * 0.86, 0.62, b.d * 0.52);
      });
      instanced(nearGroup, boxGeo, whiteMat,
        streetItems.filter((b) => b.kind === 'double-parked-truck'), (b) => {
          dummy.position.set(b.x, 0.3, b.z); dummy.rotation.set(0, -(b.rot || 0), 0);
          dummy.scale.set(b.w, b.h, b.d);
        }, () => 0xe8e6e0);
      ground.position.x = Math.round(px / NYC_CHUNK_M) * NYC_CHUNK_M;
      ground.position.z = Math.round(pz / NYC_CHUNK_M) * NYC_CHUNK_M;
      rebuildSignals(px, pz);
      rebuildEntrances();
      rebuildElevated(px, pz);
    }
    function rebuildFar() {
      clearGroup(farGroup);
      instanced(farGroup, boxGeo, farMat, farItems.filter((b) => b.kind === 'building'), (b) => {
        dummy.position.set(b.x, 0, b.z); dummy.rotation.set(0, -(b.rot || 0), 0);
        dummy.scale.set(b.w, b.h, b.d);
      }, (b) => FAR_COLOURS[b.shape] || 0x8a8f96);
      instanced(farGroup, flatGeo, waterMat, farItems.filter((b) => b.kind === 'water'), (b) => {
        dummy.position.set(b.x, -0.02, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, 0.1, b.d);
      });
      instanced(farGroup, flatGeo, parkMat, farItems.filter((b) => b.kind === 'park-ground'), (b) => {
        dummy.position.set(b.x, -0.02, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, 0.08, b.d);
      });
    }
    function streamChunks(px, pz) {
      const key = `${Math.floor(px / NYC_CHUNK_M)},${Math.floor(pz / NYC_CHUNK_M)}`;
      if (key !== chunkKey) {
        chunkKey = key;
        rebuildNear(px, pz);
        farPending = nycFarChunksAround(px, pz);
        farItems = []; farDirty = true;
      }
      if (farPending.length) {
        for (let i = 0; i < 10 && farPending.length; i++) {
          const [cx, cz] = farPending.shift();
          farItems.push(...cached(`f${cx},${cz}`, () => nycFarChunkBuildings(cx, cz)));
        }
        farDirty = true;
      }
      if (farDirty && (farPending.length === 0 || farItems.length > 900)) {
        rebuildFar(); farDirty = false;
      }
    }

    // ---- Signals: mast arms, heads, ped walk/don't-walk ----------
    let signalLights = null; let pedLights = null;
    function rebuildSignals(px, pz) {
      signalList = nycSignalsAround(px, pz, 300);
      clearGroup(signalGroup);
      const poles = signalList;
      instanced(signalGroup, cylGeo, darkMat, poles, (s) => {
        dummy.position.set(s.x, 0, s.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.3, 5.8, 0.3);
      });
      instanced(signalGroup, boxGeo, darkMat, poles, (s) => {
        const avenue = NYC_AVENUES[s.ai];
        if (s.axis === 'avenue') {
          dummy.position.set((s.x + avenue.x) / 2, 5.55, s.z);
          dummy.rotation.set(0, 0, 0); dummy.scale.set(Math.abs(s.x - avenue.x), 0.18, 0.18);
        } else {
          dummy.position.set(s.x, 5.55, (s.z + streetZ(s.street)) / 2);
          dummy.rotation.set(0, 0, 0); dummy.scale.set(0.18, 0.18, Math.abs(s.z - streetZ(s.street)));
        }
      });
      instanced(signalGroup, boxGeo, darkMat, poles, (s) => {
        const avenue = NYC_AVENUES[s.ai];
        const hx = s.axis === 'avenue' ? avenue.x + Math.sign(s.x - avenue.x) * 3.2 : s.x;
        const hz = s.axis === 'avenue' ? s.z : streetZ(s.street) + Math.sign(s.z - streetZ(s.street)) * 2.4;
        dummy.position.set(hx, 4.35, hz); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.42, 1.15, 0.42);
      });
      signalLights = instanced(signalGroup, sphereGeo, glowMat, poles, (s) => {
        const avenue = NYC_AVENUES[s.ai];
        const hx = s.axis === 'avenue' ? avenue.x + Math.sign(s.x - avenue.x) * 3.2 : s.x;
        const hz = s.axis === 'avenue' ? s.z : streetZ(s.street) + Math.sign(s.z - streetZ(s.street)) * 2.4;
        dummy.position.set(hx, 4.95, hz); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.34, 0.34, 0.34);
      }, () => 0x33dd66);
      // Pedestrian heads on the same poles.
      instanced(signalGroup, boxGeo, darkMat, poles, (s) => {
        dummy.position.set(s.x, 2.7, s.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.4, 0.55, 0.4);
      });
      pedLights = instanced(signalGroup, sphereGeo, glowMat, poles, (s) => {
        dummy.position.set(s.x, 2.85, s.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.3, 0.3, 0.3);
      }, () => 0xffffff);
    }
    function updateSignalColours(timeS) {
      if (!signalLights || !signalLights.instanceColor) return;
      signalList.forEach((s, i) => {
        const state = signalState(timeS, s.street);
        let c = signalColour(timeS, s) === 'green' ? 0x2ee66b : 0xe63a2e;
        if (s.axis === 'avenue' && state.phase >= 13 && state.phase < 15) c = 0xf5b81e;
        if (s.axis === 'cross' && state.phase >= 24 && state.phase < 26) c = 0xf5b81e;
        colour.setHex(c); signalLights.setColorAt(i, colour);
        const crossing = s.axis === 'avenue' ? 'cross-street' : 'avenue';
        colour.setHex(pedWalkState(timeS, s.street, crossing) === 'walk' ? 0xffffff : 0xe8762a);
        if (pedLights) pedLights.setColorAt(i, colour);
      });
      signalLights.instanceColor.needsUpdate = true;
      if (pedLights && pedLights.instanceColor) pedLights.instanceColor.needsUpdate = true;
    }

    // ---- Subway entrances + elevated structure -------------------
    const greenIronMat = new THREE.MeshLambertMaterial({ color: 0x1e5d3a });
    function rebuildEntrances() {
      clearGroup(entranceGroup);
      const rails = [];
      const globes = [];
      const ramps = [];
      const bullets = [];
      for (const layout of layoutsNear) {
        const e = layout.entrance;
        const yaw = Math.atan2(layout.ux, layout.uz);
        // Green-iron railing around the stair head, globe lamps.
        for (const side of [-1, 1]) {
          const p = layout.toWorld(-24, 7.2 + side * 1.6);
          rails.push({ x: p.x, z: p.z, yaw, w: 0.18, d: 12.5, h: 1.05 });
          const g = layout.toWorld(-17.2, 7.2 + side * 1.9);
          globes.push({ x: g.x, z: g.z, elevated: layout.elevated });
        }
        const back = layout.toWorld(-30.2, 7.2);
        rails.push({ x: back.x, z: back.z, yaw: yaw + Math.PI / 2, w: 0.18, d: 3.4, h: 1.05 });
        const mid = layout.toWorld(-24, 7.2);
        ramps.push({ x: mid.x, z: mid.z, yaw, y: layout.mezzY / 2,
          pitch: -Math.atan((0 - layout.mezzY) / 12) });
        layout.bullets.slice(0, 4).forEach((b, i) => {
          const p = layout.toWorld(-16.6, 5.4 + i * 1.15);
          bullets.push({ x: p.x, z: p.z, colour: b.colour });
        });
      }
      instanced(entranceGroup, boxGeo, greenIronMat, rails, (r) => {
        dummy.position.set(r.x, 0, r.z); dummy.rotation.set(0, r.yaw, 0);
        dummy.scale.set(r.w, r.h, r.d);
      });
      instanced(entranceGroup, cylGeo, greenIronMat, globes, (g) => {
        dummy.position.set(g.x, 0, g.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.22, 3.1, 0.22);
      });
      instanced(entranceGroup, sphereGeo, glowMat, globes, (g) => {
        dummy.position.set(g.x, 3.35, g.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.62, 0.62, 0.62);
      }, (g) => (g.elevated ? 0xffe2a8 : 0x7dd87d));
      instanced(entranceGroup, boxGeo, darkMat, ramps, (r) => {
        dummy.position.set(r.x, r.y - 0.15, r.z);
        dummy.rotation.set(r.pitch, r.yaw, 0);
        dummy.scale.set(2.8, 0.3, 13.5);
      });
      instanced(entranceGroup, sphereGeo, glowMat, bullets, (b) => {
        dummy.position.set(b.x, 2.5, b.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.72, 0.72, 0.72);
      }, (b) => new THREE.Color(b.colour).getHex());
    }
    function rebuildElevated(px, pz) {
      clearGroup(elevatedGroup);
      const decks = []; const columns = [];
      const seen = new Set();
      for (const line of RIDEABLE_LINES) {
        for (let i = 0; i < line.stops.length - 1; i++) {
          const a = line.stops[i]; const b = line.stops[i + 1];
          if (!a.flags.includes('e') || !b.flags.includes('e')) continue;
          const mx = (a.x + b.x) / 2; const mz = (a.z + b.z) / 2;
          if (Math.hypot(mx - px, mz - pz) > 420) continue;
          const key = [a.x, a.z, b.x, b.z].map((v) => Math.round(v / 4)).join(',');
          const keyR = [b.x, b.z, a.x, a.z].map((v) => Math.round(v / 4)).join(',');
          if (seen.has(key) || seen.has(keyR)) continue;
          seen.add(key);
          const len = Math.hypot(b.x - a.x, b.z - a.z);
          const yaw = Math.atan2(b.x - a.x, b.z - a.z);
          decks.push({ x: mx, z: mz, yaw, len });
          const ux = (b.x - a.x) / len; const uz = (b.z - a.z) / len;
          for (let s = 10; s < len; s += 20) {
            for (const side of [-2.8, 2.8])
              columns.push({ x: a.x + ux * s - uz * side, z: a.z + uz * s + ux * side });
          }
        }
      }
      const steelMat = wrapMaterial('public/textures/nyc/nyc-elevated-steel-structure.jpg',
        canvasTex(128, 64, (g) => { g.fillStyle = '#3d4a44'; g.fillRect(0, 0, 128, 64); }));
      instanced(elevatedGroup, boxGeo, steelMat, decks, (d) => {
        dummy.position.set(d.x, 5.4, d.z); dummy.rotation.set(0, d.yaw, 0);
        dummy.scale.set(7.4, 0.9, d.len + 2);
      });
      instanced(elevatedGroup, boxGeo, steelMat, columns, (c) => {
        dummy.position.set(c.x, 0, c.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.55, 5.6, 0.55);
      });
    }

    // ---- Station interior (nearest / locked station) -------------
    let stationLayoutShown = null;
    function buildStation(layout) {
      stationLayoutShown = layout;
      clearGroup(stationGroup);
      if (!layout) return;
      const boxes = []; // {u,v,y,w,d,h,colour}
      const tileBoxes = [];
      const glowBoxes = [];
      const py = layout.platformY; const my = layout.mezzY;
      const add = (u, v, y, w, d, h, c) => boxes.push({ u, v, y, w, d, h, colour: c });
      // Platform, yellow edge, track beds, rails.
      add(0, 0, py - 0.5, 102, 7.6, 0.5, 0x8a8d90);
      add(0, 3.15, py, 102, 0.55, 0.06, 0xf5c81e);
      add(0, -3.15, py, 102, 0.55, 0.06, 0xf5c81e);
      const trackY = layout.elevated ? py - 1.2 : -8.2;
      add(0, 5.8, trackY - 0.3, 150, 4.6, 0.3, 0x2c2c30);
      add(0, -5.8, trackY - 0.3, 150, 4.6, 0.3, 0x2c2c30);
      for (const side of [-1, 1]) for (const off of [-0.75, 0.75])
        add(0, side * 5.8 + off, trackY, 150, 0.14, 0.16, 0xb8bcc2);
      if (!layout.elevated) {
        // Tiled tunnel walls with mosaic band, ceiling, end darkness.
        tileBoxes.push({ u: 0, v: 8.9, y: -8.2, w: 150, d: 0.6, h: 6.4 });
        tileBoxes.push({ u: 0, v: -8.9, y: -8.2, w: 150, d: 0.6, h: 6.4 });
        add(0, 0, -1.7, 150, 18.4, 0.5, 0x3a3e44); // ceiling
        add(76, 0, -8.2, 1, 18, 6.6, 0x14181e);
        add(-76, 0, -8.2, 1, 18, 6.6, 0x14181e);
        // Mezzanine floor/walls/ceiling.
        add(-37, 8.1, my - 0.4, 19, 9.4, 0.4, 0x9a968c);
        tileBoxes.push({ u: -37, v: 12.9, y: my, w: 19, d: 0.6, h: 3.4 });
        add(-37, 8.1, my + 3.3, 19, 9.4, 0.4, 0x3a3e44);
        // Stair ramps (street + platform).
        boxes.push({ u: -24, v: 7.2, y: my / 2 - 0.2, w: 13.5, d: 2.8, h: 0.3,
          colour: 0x6a6d70, pitch: -Math.atan((0 - my) / 12) });
        boxes.push({ u: -38, v: 1.85, y: (my + py) / 2 - 0.2, w: 8, d: 5.6, h: 0.3,
          colour: 0x6a6d70, roll: Math.atan((my - py) / 4.7) });
      } else {
        // Elevated: canopy on columns, open sides, mezzanine deck.
        add(0, 0, py + 4.6, 104, 9.5, 0.35, 0x3d4a44);
        add(-37, 8.1, my - 0.4, 19, 9.4, 0.4, 0x8a8d90);
        boxes.push({ u: -24, v: 7.2, y: my / 2 - 0.2, w: 13.5, d: 2.8, h: 0.3,
          colour: 0x5a6a62, pitch: -Math.atan((0 - my) / 12) });
        boxes.push({ u: -38, v: 1.85, y: (my + py) / 2 - 0.2, w: 8, d: 5.6, h: 0.3,
          colour: 0x5a6a62, roll: Math.atan((my - py) / 4.7) });
        for (let u = -48; u <= 48; u += 12) {
          add(u, 4.2, py, 0.4, 0.4, 4.6, 0x3d4a44);
          add(u, -4.2, py, 0.4, 0.4, 4.6, 0x3d4a44);
        }
      }
      // Columns, benches, turnstiles, booth, hanging glow signs.
      for (let u = -45; u <= 45; u += 9) add(u, 0, py, 0.55, 0.55, 4.4, 0x2e4a3e);
      for (const u of [-36, -12, 12, 36]) {
        add(u, 1.6, py, 3.2, 0.7, 0.55, 0x8a6238);
        add(u, -1.6, py, 3.2, 0.7, 0.55, 0x8a6238);
      }
      for (let i = 0; i < 5; i++) add(-32, 5 + i * 1.5, my, 1.7, 0.5, 1.05, 0xb8bcc2);
      add(-41, 10.8, my, 3.4, 2.6, 2.6, 0x4a5a52); // token booth
      for (const u of [-24, 0, 24]) glowBoxes.push({ u, v: 0, y: py + 3.6, w: 7, d: 0.3, h: 0.9 });
      for (let u = -60; u <= 60; u += 15) {
        glowBoxes.push({ u, v: 8.4, y: py + 3.4, w: 1.6, d: 0.2, h: 0.25 });
        glowBoxes.push({ u, v: -8.4, y: py + 3.4, w: 1.6, d: 0.2, h: 0.25 });
      }
      const yaw = Math.atan2(layout.ux, layout.uz);
      const place = (b) => {
        const p = layout.toWorld(b.u, b.v);
        dummy.position.set(p.x, b.y, p.z);
        dummy.rotation.set(b.pitch || 0, yaw, b.roll || 0);
        dummy.scale.set(b.d, b.h, b.w);
      };
      instanced(stationGroup, boxGeo, whiteMat, boxes, place, (b) => b.colour);
      instanced(stationGroup, boxGeo, stationTileMat, tileBoxes, place);
      instanced(stationGroup, boxGeo, glowMat, glowBoxes, place, () => 0xffe8c0);
      // Station name tablet + service bullets (canvas lettering in
      // code, never baked into art).
      const nameTex = canvasTex(512, 64, (g) => {
        g.fillStyle = '#14532d'; g.fillRect(0, 0, 512, 64);
        g.fillStyle = '#f2ead8'; g.font = 'bold 30px system-ui, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(layout.station.name.toUpperCase().slice(0, 34), 256, 34);
      });
      nameTex.wrapS = nameTex.wrapT = THREE.ClampToEdgeWrapping;
      const tablet = new THREE.Mesh(new THREE.PlaneGeometry(16, 2),
        new THREE.MeshBasicMaterial({ map: nameTex }));
      const tp = layout.toWorld(0, layout.elevated ? -4.4 : -8.5);
      tablet.position.set(tp.x, py + 3.1, tp.z);
      tablet.rotation.y = yaw - Math.PI / 2;
      stationGroup.add(tablet);
      const bulletTex = canvasTex(256, 64, (g) => {
        g.fillStyle = '#181c22'; g.fillRect(0, 0, 256, 64);
        layout.bullets.slice(0, 6).forEach((b, i) => {
          g.fillStyle = b.colour;
          g.beginPath(); g.arc(32 + i * 42, 32, 17, 0, Math.PI * 2); g.fill();
          g.fillStyle = b.id === 'N' || b.id === 'Q' || b.id === 'R' || b.id === 'W' ? '#181c22' : '#ffffff';
          g.font = 'bold 20px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(b.id === 'SIR' ? 'S' : b.id, 32 + i * 42, 34);
        });
      });
      bulletTex.wrapS = bulletTex.wrapT = THREE.ClampToEdgeWrapping;
      const bulletsPlane = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5),
        new THREE.MeshBasicMaterial({ map: bulletTex }));
      const bp = layout.toWorld(-18, layout.elevated ? 4.4 : 8.5);
      bulletsPlane.position.set(bp.x, py + 3.1, bp.z);
      bulletsPlane.rotation.y = yaw + Math.PI / 2;
      stationGroup.add(bulletsPlane);
    }

    // ---- Landmarks + walk-in interiors ---------------------------
    const stone = new THREE.MeshLambertMaterial({ color: 0xb8a888 });
    const glassM = new THREE.MeshLambertMaterial({ color: 0x8fb8cc });
    const steelM = new THREE.MeshLambertMaterial({ color: 0xc8ccd2 });
    const glowM = new THREE.MeshBasicMaterial({ color: 0xffd98a });
    for (const L of NYC_LANDMARKS) {
      if (L.shape === 'statue') continue;
      const h = Math.max(3, L.h * NYC_HEIGHT_SCALE);
      const spec = LANDMARK_INTERIORS[L.id];
      const roomH = spec ? spec.roomH : 0;
      const g = new THREE.Group(); g.position.set(L.x, 0, L.z); world.add(g);
      if (L.shape === 'plaza') {
        for (let i = 0; i < 8; i++) {
          const panel = new THREE.Mesh(new THREE.BoxGeometry(16, 12 + (i % 3) * 7, 2),
            i % 2 ? glowM : glassM);
          panel.position.set(i % 2 ? -20 : 20, 14 + (i % 3) * 6, -36 + i * 10);
          panel.rotation.y = i % 2 ? 0.5 : -0.5; g.add(panel);
        }
      } else if (L.shape === 'stadium') {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(L.w / 2, L.w / 2.3, h, 28, 1, true), stone);
        bowl.position.y = h / 2; g.add(bowl);
        const field = new THREE.Mesh(new THREE.CircleGeometry(L.w / 2.6, 28), parkMat);
        field.rotation.x = -Math.PI / 2; field.position.y = 1; g.add(field);
      } else if (L.shape === 'globe') {
        const globe = new THREE.Mesh(new THREE.SphereGeometry(h / 2, 18, 12),
          new THREE.MeshLambertMaterial({ color: 0xb8c4cc, wireframe: true }));
        globe.position.y = h / 2 + 4; g.add(globe);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(7, 9, 5, 12), stone);
        base.position.y = 2.5; g.add(base);
      } else if (L.shape === 'wheel') {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(h / 2, 0.8, 8, 32), steelM);
        rim.position.y = h / 2 + 2; g.add(rim);
        for (let i = 0; i < 6; i++) {
          const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, h, 5), steelM);
          spoke.position.y = h / 2 + 2; spoke.rotation.z = i * Math.PI / 6; g.add(spoke);
        }
      } else if (L.shape === 'hall') {
        if (spec) {
          // Walk-in hall: interior walls below (instanced), roof
          // slab at room height, upper mass above.
          const roof = new THREE.Mesh(new THREE.BoxGeometry(L.w * 1.04, 1.2, (L.d || L.w) * 1.04), steelM);
          roof.position.y = roomH + 0.6; g.add(roof);
          if (h > roomH + 2) {
            const upper = new THREE.Mesh(
              new THREE.BoxGeometry(L.w * 0.92, h - roomH, (L.d || L.w) * 0.92), stone);
            upper.position.y = roomH + (h - roomH) / 2; g.add(upper);
          }
        } else {
          const hall = new THREE.Mesh(new THREE.BoxGeometry(L.w, h, L.d || L.w), stone);
          hall.position.y = h / 2; g.add(hall);
          const roof = new THREE.Mesh(new THREE.BoxGeometry(L.w * 1.04, 2.4, (L.d || L.w) * 1.04), steelM);
          roof.position.y = h + 1.2; g.add(roof);
        }
      } else {
        const bodyH = Math.max(2, h - roomH);
        const geo = L.shape === 'taper'
          ? new THREE.CylinderGeometry(L.w * 0.22, L.w * 0.55, bodyH, 4)
          : L.shape === 'wedge' ? new THREE.CylinderGeometry(2, L.w * 0.6, bodyH, 3)
          : new THREE.BoxGeometry(L.w, bodyH, L.d || L.w);
        const m = new THREE.Mesh(geo, L.shape === 'taper' || L.shape === 'slab' ? glassM : stone);
        m.position.y = roomH + bodyH / 2; if (L.shape === 'taper') m.rotation.y = Math.PI / 4;
        g.add(m);
        if (spec) {
          const roof = new THREE.Mesh(new THREE.BoxGeometry(L.w * 1.05, 1, (L.d || L.w) * 1.05), stone);
          roof.position.y = roomH + 0.5; g.add(roof);
        }
        if (['setback-spire', 'crown', 'spire', 'setback'].includes(L.shape)) {
          const crown = new THREE.Mesh(
            L.shape === 'crown' ? new THREE.ConeGeometry(L.w * 0.34, h * 0.22, 12)
              : new THREE.CylinderGeometry(0.6, L.w * 0.2, h * 0.24, 8),
            L.shape === 'crown' ? steelM : stone);
          crown.position.y = h + h * 0.11; g.add(crown);
        }
      }
    }
    // Interior walls (solid three sides + entrance gap) instanced
    // across every walk-in landmark; furnishings instanced by kind.
    const interiorWalls = allInteriorSolids().filter((s) => !(s.w === 1.1 && s.d === 1.1));
    instanced(world, boxGeo, stone, interiorWalls, (s) => {
      const spec = LANDMARK_INTERIORS[s.landmark];
      const wallH = spec.kind === 'stadium' ? 5 : spec.roomH;
      dummy.position.set(s.x, 0, s.z); dummy.rotation.set(0, -(s.rot || 0), 0);
      dummy.scale.set(s.w, wallH, s.d);
    });
    const furnishings = Object.keys(LANDMARK_INTERIORS).flatMap(interiorFurnishings);
    const FURNISH_COLOURS = {
      bench: 0x8a6238, desk: 0x5a4632, counter: 0x7a6a52, booth: 0x8a6238,
      plinth: 0xd8d2c4, lion: 0xb8a888, steps: 0xc43a3a, ramp: 0xa89a84,
      dugout: 0x2e5d3a, seats: 0x24406e, elevator: 0xc8ccd2, mural: 0xc9a227,
    };
    instanced(world, boxGeo, whiteMat,
      furnishings.filter((f) => FURNISH_COLOURS[f.kind]), (f) => {
        dummy.position.set(f.x, 0, f.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(f.w, f.h, f.d);
      }, (f) => FURNISH_COLOURS[f.kind]);
    instanced(world, cylGeo, stone, furnishings.filter((f) => f.kind === 'column'), (f) => {
      dummy.position.set(f.x, 0, f.z); dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1.1, f.h, 1.1);
    });
    instanced(world, boxGeo, glowMat,
      furnishings.filter((f) => f.kind === 'board' || f.kind === 'panel'), (f) => {
        dummy.position.set(f.x, f.kind === 'board' ? 2.2 : 0, f.z);
        dummy.rotation.set(0, 0, 0); dummy.scale.set(f.w, f.h, f.d);
      }, () => 0xffd98a);
    instanced(world, boxGeo, whiteMat, furnishings.filter((f) => f.kind === 'flag'), (f, i) => {
      dummy.position.set(f.x, 0, f.z); dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1.5, f.h, 0.14);
    }, (f, i) => [0xc43a3a, 0x24406e, 0x3a9a5a, 0xf5b81e, 0xe8e4da, 0x7a3a6e][i % 6]);
    const reservoir = new THREE.Mesh(new THREE.CircleGeometry(1, 28), waterMat);
    reservoir.rotation.x = -Math.PI / 2;
    reservoir.scale.set(62, 120, 1);
    reservoir.position.set((CENTRAL_PARK.minX + CENTRAL_PARK.maxX) / 2, 0.16, streetZ(96));
    world.add(reservoir);

    // Bridges: segmented walkable decks, towers solid, cables.
    const bridgeTowerSolids = [];
    const bridgeMats = {
      stone, steel: steelM,
      'steel-blue': new THREE.MeshLambertMaterial({ color: 0x5a7d9c }),
      cantilever: new THREE.MeshLambertMaterial({ color: 0x8a9a8c }),
    };
    for (const b of NYC_BRIDGES) {
      const [x1, z1] = b.from; const [x2, z2] = b.to;
      const dx = x2 - x1; const dz = z2 - z1;
      const len = Math.hypot(dx, dz); const yaw = Math.atan2(dx, dz);
      const mat = bridgeMats[b.material] || steelM;
      const segments = 18;
      for (let i = 0; i < segments; i++) {
        const t = (i + 0.5) / segments;
        const sx = x1 + dx * t; const sz = z1 + dz * t;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(b.width, 1.6, len / segments + 0.6), mat);
        deck.position.set(sx, nycGroundHeight(sx, sz) - 0.8, sz);
        deck.rotation.y = yaw; world.add(deck);
      }
      for (const t of b.towers) {
        const tx = x1 + dx * t; const tz = z1 + dz * t;
        const tower = new THREE.Mesh(new THREE.BoxGeometry(b.width + 3, b.towerH, 7), mat);
        tower.position.set(tx, b.towerH / 2 - 2, tz); tower.rotation.y = yaw; world.add(tower);
        bridgeTowerSolids.push({ x: tx, z: tz, w: b.width + 3, d: 7, rot: -yaw, solid: true });
      }
      for (const side of [-1, 1]) {
        const px = Math.cos(yaw) * side * b.width / 2; const pz = -Math.sin(yaw) * side * b.width / 2;
        const pts = [new THREE.Vector3(x1 + px, 3, z1 + pz)];
        for (const t of b.towers) pts.push(new THREE.Vector3(x1 + dx * t + px, b.towerH - 3, z1 + dz * t + pz));
        pts.push(new THREE.Vector3(x2 + px, 3, z2 + pz));
        const curve = new THREE.CatmullRomCurve3(pts);
        world.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.4, 5), steelM));
      }
    }

    // Harbour islands + Liberty, flame always rolling.
    const islandMat = new THREE.MeshLambertMaterial({ color: 0x6a7a5a });
    for (const [pos, rx, rz] of [[ELLIS_POS, 95, 42], [GOVERNORS_POS, 95, 70]]) {
      const island = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.12, 3, 24), islandMat);
      island.scale.set(rx, 1, rz); island.position.set(pos.x, 1, pos.z); world.add(island);
    }
    const liberty = new THREE.Group(); liberty.position.set(LIBERTY_POS.x, 3, LIBERTY_POS.z);
    const robeTex = new THREE.TextureLoader().load('/textures/god-planets/liberty-robe.jpg');
    robeTex.wrapS = robeTex.wrapT = THREE.MirroredRepeatWrapping;
    const patina = new THREE.MeshLambertMaterial({ map: robeTex, color: 0xbfe0d4 });
    const libIsland = new THREE.Mesh(new THREE.CylinderGeometry(46, 54, 4, 24), islandMat);
    libIsland.position.y = -1; liberty.add(libIsland);
    const pedestalTex = new THREE.TextureLoader().load('/textures/god-planets/liberty-pedestal.jpg');
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(20, 26, 20),
      new THREE.MeshLambertMaterial({ map: pedestalTex }));
    pedestal.position.y = 14; liberty.add(pedestal);
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 9.5, 30, 12), patina);
    robe.position.y = 42; liberty.add(robe);
    const head = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 10), patina);
    head.position.y = 60; liberty.add(head);
    for (let i = 0; i < 7; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.55, 5.5, 6), patina);
      const a = (i / 6 - 0.5) * Math.PI * 1.15;
      spike.position.set(Math.sin(a) * 3.6, 64.5, Math.cos(a) * 1.2);
      spike.rotation.z = -a * 0.7; liberty.add(spike);
    }
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.9, 17, 8), patina);
    arm.position.set(7.5, 63, 0); arm.rotation.z = -0.62; liberty.add(arm);
    const tabletMesh = new THREE.Mesh(new THREE.BoxGeometry(5, 7, 1.2), patina);
    tabletMesh.position.set(-6.5, 49, 2.5); tabletMesh.rotation.z = 0.25; liberty.add(tabletMesh);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(2.6, 8, 10),
      new THREE.MeshBasicMaterial({ color: 0xffb43c, transparent: true, opacity: 0.92, fog: false }));
    flame.position.set(12.6, 76, 0); liberty.add(flame);
    const flameLight = new THREE.PointLight(0xffa63c, 900, 300, 1.8);
    flameLight.position.copy(flame.position); liberty.add(flameLight);
    world.add(liberty);

    const makeBoat = (hullColour, w, len, cabinH) => {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(w, 3.4, len),
        new THREE.MeshLambertMaterial({ color: hullColour }));
      hull.position.y = 1.7; boat.add(hull);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, cabinH, len * 0.72),
        new THREE.MeshLambertMaterial({ color: 0xf2f0ea }));
      cabin.position.y = 3.4 + cabinH / 2; boat.add(cabin);
      world.add(boat); return boat;
    };
    const ferry = makeBoat(0xe8762a, 11, 34, 6);
    const tug = makeBoat(0x2c3138, 6, 15, 4);
    const ship = makeBoat(0x7a3b2e, 17, 86, 10);
    const routePoint = (route, t) => {
      const total = route.length - 1;
      const seg = Math.min(total - 1, Math.floor(t * total));
      const local = t * total - seg;
      const [ax, az] = route[seg]; const [bx, bz] = route[seg + 1];
      return { x: ax + (bx - ax) * local, z: az + (bz - az) * local, yaw: Math.atan2(bx - ax, bz - az) };
    };

    // ---- Dynamic life: pedestrians, traffic, trains --------------
    const pedMesh = dynMesh(capsuleGeo, whiteMat, 90);
    const pedHeadMesh = dynMesh(sphereGeo,
      new THREE.MeshLambertMaterial({ color: 0xd8b898 }), 90);
    const vehicleBody = dynMesh(boxGeo, whiteMat, 110);
    const vehicleCabin = dynMesh(boxGeo, darkMat, 110);
    const vehicleSign = dynMesh(boxGeo, glowMat, 110);
    const trainBody = dynMesh(boxGeo, trainSideMat, 64);
    const trainStripe = dynMesh(boxGeo, glowMat, 64);
    const trainDoors = dynMesh(boxGeo, darkMat, 256);
    const tunnelLights = dynMesh(boxGeo, glowMat, 40);
    let peds = maintainPeds([], Math.random, SPAWN.x, SPAWN.z);
    let vehicles = maintainTraffic([], Math.random, SPAWN.x, SPAWN.z);
    const trains = createTrains();
    const VEHICLE_STYLE = {
      'taxi-yellow': { w: 1.9, h: 1.05, colour: 0xf5b81e, sign: true },
      'taxi-green': { w: 1.9, h: 1.05, colour: 0x7ac43a, sign: true },
      car: { w: 1.9, h: 1.0, colour: null, sign: false },
      bus: { w: 2.5, h: 2.9, colour: 0xe8ecf0, sign: false },
      truck: { w: 2.4, h: 2.9, colour: 0xdcd8d0, sign: false },
    };

    // Train interior, built once, posed around the camera riding.
    const interior = new THREE.Group(); interior.visible = false; world.add(interior);
    {
      const cream = new THREE.MeshLambertMaterial({ color: 0xe8e2d2 });
      const seatM = new THREE.MeshLambertMaterial({ color: 0x5a7a9c });
      const addBox = (mat, x, y, z, w, h, d) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z); interior.add(m); return m;
      };
      addBox(darkMat, 0, -0.1, 0, 3, 0.2, 15); // floor
      addBox(cream, 0, 3.1, 0, 3, 0.2, 15); // ceiling
      for (const side of [-1, 1]) {
        addBox(cream, side * 1.45, 0.55, 0, 0.12, 1.1, 15); // lower wall
        addBox(cream, side * 1.45, 2.75, 0, 0.12, 0.7, 15); // upper wall
        addBox(seatM, side * 1.05, 0.45, 0, 0.65, 0.5, 11); // bench
        for (let i = 0; i < 5; i++)
          addBox(cream, side * 1.45, 1.75, -6 + i * 3, 0.12, 1.3, 0.7); // pillars
        addBox(glowM, side * 1.38, 2.62, 0, 0.05, 0.42, 12); // ad glow strip
      }
      for (const z of [-4.5, 0, 4.5]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3, 6), steelM);
        pole.position.set(0, 1.5, z); interior.add(pole);
      }
      addBox(cream, 0, 1.5, -7.5, 3, 3, 0.15);
      addBox(cream, 0, 1.5, 7.5, 3, 3, 0.15);
    }

    const player = { x: SPAWN.x, y: 1.7, z: SPAWN.z, yaw: SPAWN.yaw, pitch: 0.02, vy: 0 };
    // ---- Cars: grab parked, hijack traffic, spawn list, drive ----
    // Universal entry cutscene (lib/world/vehicle-entry): stop,
    // reach, grab handle, pull, other arm opens, enter, sit.
    let driving = null; let cutscene = null; let heat = 0; let carNotice = '';
    let parkedCars = [];
    const parkedBody = dynMesh(boxGeo, whiteMat, 16);
    const parkedCabin = dynMesh(boxGeo, darkMat, 16);
    const carGroup = new THREE.Group(); carGroup.visible = false; world.add(carGroup);
    const carBodyMat = new THREE.MeshLambertMaterial({ color: 0x3a6ea8 });
    const carBody = new THREE.Mesh(boxGeo, carBodyMat); carBody.scale.set(1.9, 1.0, 4.4); carBody.position.y = 0.75; carGroup.add(carBody);
    const carCabin = new THREE.Mesh(boxGeo, darkMat); carCabin.scale.set(1.67, 0.62, 2.2); carCabin.position.set(0, 1.45, -0.2); carGroup.add(carCabin);
    const carSign = new THREE.Mesh(boxGeo, glowMat); carSign.scale.set(0.85, 0.28, 0.4); carSign.position.set(0, 1.95, -0.2); carGroup.add(carSign);
    for (const [wx, wz] of [[-0.85, 1.45], [0.85, 1.45], [-0.85, -1.45], [0.85, -1.45]]) {
      const wheel = new THREE.Mesh(cylGeo, darkMat);
      wheel.scale.set(0.62, 0.28, 0.62); wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.32, wz); carGroup.add(wheel);
    }
    const doorPivot = new THREE.Group(); doorPivot.position.set(-0.95, 0.95, 1.15); carGroup.add(doorPivot);
    const doorMesh = new THREE.Mesh(boxGeo, carBodyMat); doorMesh.scale.set(0.08, 0.95, 1.15); doorMesh.position.set(0, 0, -0.58); doorPivot.add(doorMesh);
    const handleMesh = new THREE.Mesh(boxGeo, glowMat); handleMesh.scale.set(0.06, 0.07, 0.3); handleMesh.position.set(-0.06, 0.28, -0.95); doorPivot.add(handleMesh);
    // Character figure for the cutscene (NYC is first-person on foot).
    const charFig = new THREE.Group(); charFig.visible = false; world.add(charFig);
    const charBody = new THREE.Mesh(capsuleGeo, new THREE.MeshLambertMaterial({ color: 0x24304a }));
    charBody.scale.set(0.62, 1.05, 0.62); charBody.position.y = 0.95; charFig.add(charBody);
    const charHead = new THREE.Mesh(sphereGeo, new THREE.MeshLambertMaterial({ color: 0xd8b898 }));
    charHead.scale.setScalar(0.42); charHead.position.y = 1.72; charFig.add(charHead);
    const mkArm = (sideX) => {
      const pivot = new THREE.Group(); pivot.position.set(sideX, 1.42, 0); charFig.add(pivot);
      const arm = new THREE.Mesh(capsuleGeo, charBody.material);
      arm.scale.set(0.2, 0.62, 0.2); arm.position.y = -0.34; pivot.add(arm);
      return pivot;
    };
    const armNear = mkArm(-0.36); const armOther = mkArm(0.36);
    function nearestGrabbable() {
      let best = null; let bestD = 5.5;
      for (const v of vehicles) {
        const d = Math.hypot(v.x - player.x, v.z - player.z);
        if (d < bestD) { bestD = d; best = { kind: 'traffic', v }; }
      }
      for (const v of parkedCars) {
        const d = Math.hypot(v.x - player.x, v.z - player.z);
        if (d < bestD) { bestD = d; best = { kind: 'parked', v }; }
      }
      return best;
    }
    function startEntry(vehicle, hadDriver) {
      const spec = SPAWN_VEHICLES.find((x) => x.id === vehicle.type) || SPAWN_VEHICLES[0];
      driving = { type: vehicle.type, x: vehicle.x, z: vehicle.z,
        heading: vehicle.heading, speed: 0, len: vehicle.len || spec.len,
        topSpeed: spec.topSpeed, colour: vehicle.colour ?? spec.colour, sign: !!spec.sign };
      const cons = hijackConsequence({ hadDriver, witnesses: peds.length });
      if (cons.hijack) {
        heat += cons.heat;
        peds.push({ x: vehicle.x + 2, z: vehicle.z, heading: vehicle.heading + 2.4,
          speed: 4.5, tone: Math.random(), hp: 60, maxHp: 60, down: 0, flee: true });
      }
      carNotice = cons.notice;
      cutscene = { t: 0, exiting: false };
      carBodyMat.color.setHex(driving.colour);
      carBody.scale.set(1.9, vehicle.type === 'bus' || vehicle.type === 'truck' ? 2.2 : 1.0, driving.len);
      carSign.visible = driving.sign;
      carGroup.visible = true; charFig.visible = true;
    }
    const horseFig = buildHorseFigure(THREE); world.add(horseFig);
    let lookDrag = null;
    const el = renderer.domElement;
    el.style.touchAction = 'none';
    const onDown = (e) => { if (!lookDrag) lookDrag = { id: e.pointerId, x: e.clientX, y: e.clientY }; };
    const onMove = (e) => {
      if (!lookDrag || e.pointerId !== lookDrag.id) return;
      player.yaw -= (e.clientX - lookDrag.x) * 0.005;
      player.pitch = Math.max(-1.1, Math.min(1.1, player.pitch - (e.clientY - lookDrag.y) * 0.004));
      lookDrag.x = e.clientX; lookDrag.y = e.clientY;
    };
    const onUp = (e) => { if (lookDrag && e.pointerId === lookDrag.id) lookDrag = null; };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp);

    if (registerFire) registerFire((profile) => {
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
      let best = null, bestD = profile.rangeM || 45;
      for (const p of peds) {
        if (p.down > 0) continue;
        const dx = p.x - player.x, dz = p.z - player.z, d = Math.hypot(dx, dz);
        if (d < bestD && (dx * fx + dz * fz) / (d || 1) > 0.86) { best = p; bestD = d; }
      }
      if (best) {
        best.hp -= profile.damage || 20;
        if (best.hp <= 0) { best.down = 20; best.hp = 60; best.maxHp = 60; } // human (creature law)
        return { hit: true };
      }
      return { hit: false };
    });

    // Level state: surface / station (underground or elevated) /
    // riding a train. The stair head is the way in and out.
    let level = 'surface';
    let lockedLayout = null;
    let riding = null; // { train, along, lateral }
    let maintainAt = 0; let signalAt = 0; let diagAt = 0;
    const transit = transitRef ? transitRef.current : null;

    function boardTrain(train) {
      const fx = Math.sin(train.heading); const fz = Math.cos(train.heading);
      const dx = player.x - train.x; const dz = player.z - train.z;
      riding = { train, along: Math.max(-40, Math.min(40, dx * fx + dz * fz)), lateral: 0 };
      level = 'riding';
      if (transit) transit.justBoarded = true;
    }
    function exitTrain() {
      if (!riding) return;
      const train = riding.train;
      const layout = layoutsNear.find((l) => l.station.name === train.currentStopName)
        || lockedLayout;
      if (layout) {
        const p = layout.toWorld(0, 0);
        player.x = p.x; player.z = p.z;
        lockedLayout = layout;
      }
      riding = null;
      level = 'station';
    }

    let raf = 0, last = performance.now();
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const t = now / 1000;
      const rawInp = inputRef.current || { x: 0, y: 0 };
      const mag = Math.hypot(rawInp.x || 0, rawInp.y || 0);
      const inp = { x: (rawInp.x || 0) / Math.max(1, mag),
        y: (rawInp.y || 0) / Math.max(1, mag), up: rawInp.up || 0 };
      const fly = modeRef.current === 'fly';
      const mounted = !fly && level === 'surface' && horseRef && horseRef.current.status === 'mounted';
      const zone = nycZone(player.x, player.z);

      // Transit orb actions from the page.
      if (transit && transit.action) {
        const action = transit.action; transit.action = null;
        if (action === 'board' && level === 'station') {
          const train = trainsNear(trains, player.x, player.z, 60)
            .find((tr) => canBoard(player, tr));
          if (train) boardTrain(train);
        } else if (action === 'exit' && riding && canExit({ riding: true }, riding.train)) {
          exitTrain();
        } else if (action === 'grab' && !driving && level === 'surface') {
          const near = nearestGrabbable();
          if (near) {
            if (near.kind === 'traffic') {
              vehicles = vehicles.filter((v) => v !== near.v);
              startEntry(near.v, true); // hijack: driver inside
            } else {
              parkedCars = parkedCars.filter((v) => v !== near.v);
              startEntry(near.v, false);
            }
          }
        } else if (action.startsWith('spawn:') && !driving) {
          const spec = SPAWN_VEHICLES.find((x) => x.id === action.slice(6)) || SPAWN_VEHICLES[0];
          const fx2 = -Math.sin(player.yaw), fz2 = -Math.cos(player.yaw);
          parkedCars.push({ type: spec.id, x: player.x + fx2 * 5, z: player.z + fz2 * 5,
            heading: Math.atan2(fx2, fz2), len: spec.len, colour: spec.colour });
          carNotice = `${spec.label} spawned ahead — walk up and GRAB it.`;
        } else if (action === 'exit-car' && driving && !cutscene) {
          cutscene = { t: 0, exiting: true }; charFig.visible = true;
        } else if (action === 'skip-cutscene' && cutscene) {
          cutscene.t = ENTRY_DURATION_S;
        }
      }

      // Simulations.
      stepTrains(trains, dt);
      if (level !== 'riding') {
        peds = stepPeds(peds, dt, { timeS: t, player });
        vehicles = stepTraffic(vehicles, dt,
          { timeS: t, player, crossing: crossingPoints(peds) });
        if (now - maintainAt > 2000) {
          maintainAt = now;
          peds = maintainPeds(peds, Math.random, player.x, player.z);
          vehicles = maintainTraffic(vehicles, Math.random, player.x, player.z);
          parkedCars = parkedCars.filter((v) => Math.hypot(v.x - player.x, v.z - player.z) < 220);
          while (parkedCars.length < 6) {
            const a = Math.random() * Math.PI * 2, r = 18 + Math.random() * 60;
            parkedCars.push({ type: 'car', x: player.x + Math.cos(a) * r,
              z: player.z + Math.sin(a) * r, heading: Math.round(Math.random() * 3) * Math.PI / 2,
              len: 4.4, colour: CAR_COLOURS[Math.floor(Math.random() * CAR_COLOURS.length)] });
          }
        }
      }
      if (now - signalAt > 200) { signalAt = now; updateSignalColours(t); }

      // Player movement by level.
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
      const rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
      let groundY = nycGroundHeight(player.x, player.z);
      if (riding) {
        const train = riding.train;
        // Walk inside the car; the train carries you.
        const yawDiff = player.yaw - train.heading;
        riding.along = Math.max(-42, Math.min(42, riding.along
          + (inp.y * -Math.cos(yawDiff) + inp.x * Math.sin(-yawDiff)) * 3.2 * dt));
        riding.lateral = Math.max(-0.9, Math.min(0.9, riding.lateral
          + (inp.x * Math.cos(yawDiff) + inp.y * Math.sin(yawDiff)) * 2.4 * dt));
        const tfx = Math.sin(train.heading); const tfz = Math.cos(train.heading);
        player.x = train.x + tfx * riding.along + tfz * riding.lateral;
        player.z = train.z + tfz * riding.along - tfx * riding.lateral;
        const floorY = train.elevated ? 7.1 : -6.9;
        player.y = floorY + 1.7;
        interior.visible = true;
        const carAlong = Math.round(riding.along / 15) * 15;
        interior.position.set(train.x + tfx * carAlong, floorY, train.z + tfz * carAlong);
        interior.rotation.y = train.heading;
        streamChunks(player.x, player.z);
      } else {
        interior.visible = false;
        const swimming = !fly && level === 'surface' && isWaterZone(zone) && groundY === 0;
        const speed = (fly ? 46 : horseSpeed(horseRef && horseRef.current, 5.6))
          * (swimming ? 0.55 : 1) * (mounted ? 1 : level === 'station' ? 0.75 : 1);
        const delta = { x: (fx * inp.y + rx * inp.x) * speed * dt,
          z: (fz * inp.y + rz * inp.x) * speed * dt };
        const solids = level === 'station' && lockedLayout
          ? stationSolids(lockedLayout) : surfaceSolids;
        const next = (!fly || player.y - groundY < 25)
          ? nycMove(player, delta, 0.4, solids)
          : { x: player.x + delta.x, z: player.z + delta.z };
        player.x = next.x; player.z = next.z;

        // Enter / leave a station by its stair head.
        if (level === 'surface' && !fly) {
          for (const layout of layoutsNear) {
            const { u, v } = layout.toLocal(player.x, player.z);
            if (u >= -30 && u <= -17.4 && v >= 5.6 && v <= 8.8) {
              level = 'station'; lockedLayout = layout;
              break;
            }
          }
        }
        if (level === 'station' && lockedLayout) {
          const { u, v } = lockedLayout.toLocal(player.x, player.z);
          const floor = stationFloorY(lockedLayout, u, v);
          if (u > -17.2 && v >= 5.4 && v <= 9) {
            level = 'surface'; lockedLayout = null;
            groundY = nycGroundHeight(player.x, player.z);
          } else if (lockedLayout.elevated && Math.abs(v) > 11 && floor === null) {
            level = 'surface'; lockedLayout = null; // stepped off: fall to street
            groundY = nycGroundHeight(player.x, player.z);
          } else {
            groundY = floor !== null ? floor
              : lockedLayout.elevated ? lockedLayout.platformY - 1.2 : -8.2;
          }
          // Walk through the open doors to board.
          if (level === 'station') {
            const train = trainsNear(trains, player.x, player.z, 60)
              .find((tr) => canBoard(player, tr)
                && Math.hypot(player.x - tr.x, player.z - tr.z) < 46
                && Math.abs(lockedLayout.toLocal(player.x, player.z).v) > 2.6);
            if (train) boardTrain(train);
          }
        }
        if (fly && level === 'station' && player.y > 3) {
          level = 'surface'; lockedLayout = null;
        }
        if (fly) player.y = Math.max(level === 'station' ? -6 : 2,
          Math.min(420, player.y + (inp.up || 0) * 30 * dt));
        else player.y = groundY + (mounted ? HORSE_SEAT_EYE_M
          : level === 'surface' && isWaterZone(zone) && groundY === 0 ? 0.95 : 1.7);
        streamChunks(player.x, player.z);
      }
      if (horseRef) updateHorseFigure(horseFig, horseRef.current,
        { x: player.x, y: nycGroundHeight(player.x, player.z), z: player.z, yaw: player.yaw,
          speed: Math.hypot(inp.x || 0, inp.y || 0) > 0.08 && level === 'surface' ? 9 : 0 }, dt);
      else horseFig.visible = false;
      horseFig.visible = level === 'surface';

      // Underground mood: short fog, station light follows player.
      const underground = level === 'riding'
        ? !riding.train.elevated
        : level === 'station' && lockedLayout && !lockedLayout.elevated;
      scene.fog.near = underground ? 12 : 380;
      scene.fog.far = underground ? 190 : 2600;
      scene.background.setHex(underground ? 0x14181e : 0x9fc4e0);
      farGroup.visible = !underground;
      stationLight.intensity = underground ? 260 : 0;
      const cosT = Math.cos(NYC_GRID_TILT_RAD); const sinT = Math.sin(NYC_GRID_TILT_RAD);
      stationLight.position.set(player.x * cosT + player.z * sinT, player.y + 2.5,
        -player.x * sinT + player.z * cosT);

      // Station interior follows the locked / nearest station.
      const wantLayout = lockedLayout
        || layoutsNear.find((l) => Math.hypot(l.station.x - player.x, l.station.z - player.z) < 150)
        || null;
      if ((wantLayout && wantLayout.station.id) !== (stationLayoutShown && stationLayoutShown.station.id))
        buildStation(wantLayout);

      // Flame + harbour life.
      flame.rotation.y = t * 2.6;
      flame.scale.set(1 + Math.sin(t * 7) * 0.14, 1 + Math.sin(t * 9.3) * 0.18, 1 + Math.cos(t * 6.1) * 0.14);
      flameLight.intensity = 850 + Math.sin(t * 8) * 160;
      const ferryT = (Math.sin(t * 0.045) + 1) / 2;
      const fp = routePoint(FERRY_ROUTE, ferryT);
      ferry.position.set(fp.x, 0, fp.z);
      ferry.rotation.y = Math.cos(t * 0.045) >= 0 ? fp.yaw : fp.yaw + Math.PI;
      const tugA = t * 0.07;
      tug.position.set(-120 + Math.cos(tugA) * 150, 0, 560 + Math.sin(tugA) * 90);
      tug.rotation.y = -tugA;
      const shipT = (t * 0.008) % 1;
      const sp = routePoint(SHIP_CHANNEL, shipT);
      ship.position.set(sp.x, 0, sp.z); ship.rotation.y = sp.yaw;

      setDyn(parkedBody, parkedCars, (v) => {
        dummy.position.set(v.x, 0.75, v.z); dummy.rotation.set(0, v.heading, 0);
        dummy.scale.set(1.9, 1.0, v.len || 4.4);
      }, (v) => v.colour || 0x3a6ea8);
      setDyn(parkedCabin, parkedCars, (v) => {
        dummy.position.set(v.x, 1.45, v.z); dummy.rotation.set(0, v.heading, 0);
        dummy.scale.set(1.67, 0.62, (v.len || 4.4) * 0.5);
      });
      // Pedestrians + traffic instances.
      setDyn(pedMesh, peds, (p) => {
        dummy.position.set(p.x, (level === 'surface' ? nycGroundHeight(p.x, p.z) : 0)
          + (p.down > 0 ? 0.4 : 0.95), p.z);
        dummy.rotation.set(p.down > 0 ? Math.PI / 2 : 0, p.heading, 0);
        dummy.scale.set(1, 1, 1);
      }, (p) => PED_COLOURS[Math.floor(p.tone * PED_COLOURS.length) % PED_COLOURS.length]);
      setDyn(pedHeadMesh, peds, (p) => {
        dummy.position.set(p.x, nycGroundHeight(p.x, p.z) + (p.down > 0 ? 0.45 : 1.72), p.z);
        dummy.rotation.set(0, 0, 0); dummy.scale.set(0.42, 0.42, 0.42);
      });
      setDyn(vehicleBody, vehicles, (v) => {
        const style = VEHICLE_STYLE[v.type];
        dummy.position.set(v.x, 0.28, v.z); dummy.rotation.set(0, v.heading, 0);
        dummy.scale.set(style.w, style.h, v.len);
      }, (v) => VEHICLE_STYLE[v.type].colour
        || CAR_COLOURS[Math.floor(v.tone * CAR_COLOURS.length) % CAR_COLOURS.length]);
      setDyn(vehicleCabin, vehicles, (v) => {
        const style = VEHICLE_STYLE[v.type];
        const busLike = v.type === 'bus' || v.type === 'truck';
        dummy.position.set(v.x, busLike ? 0.28 + style.h * 0.62 : 1.18, v.z);
        dummy.rotation.set(0, v.heading, 0);
        dummy.scale.set(style.w * 0.88, busLike ? style.h * 0.34 : 0.55, v.len * (busLike ? 0.92 : 0.5));
      });
      setDyn(vehicleSign, vehicles.filter((v) => VEHICLE_STYLE[v.type].sign), (v) => {
        dummy.position.set(v.x, 1.85, v.z); dummy.rotation.set(0, v.heading, 0);
        dummy.scale.set(0.85, 0.28, 0.4);
      }, () => 0xfff2d8);

      // Trains near the player (plus the one being ridden).
      const nearTrains = trainsNear(trains, player.x, player.z, 430).slice(0, 9);
      if (riding && !nearTrains.includes(riding.train)) nearTrains.push(riding.train);
      const cars = [];
      for (const train of nearTrains) {
        const tfx = Math.sin(train.heading); const tfz = Math.cos(train.heading);
        for (let c = 0; c < 6; c++) {
          const along = (c - 2.5) * 15;
          cars.push({ train, along,
            x: train.x + tfx * along, z: train.z + tfz * along,
            y: train.elevated ? 5.9 : -8.1 });
        }
      }
      setDyn(trainBody, cars, (car) => {
        const hide = riding && car.train === riding.train
          && Math.abs(car.along - Math.round(riding.along / 15) * 15) < 1;
        dummy.position.set(car.x, car.y, car.z);
        dummy.rotation.set(0, car.train.heading, 0);
        dummy.scale.set(hide ? 0.01 : 2.95, hide ? 0.01 : 3.55, 14.6);
      });
      setDyn(trainStripe, cars, (car) => {
        dummy.position.set(car.x, car.y + 2.95, car.z);
        dummy.rotation.set(0, car.train.heading, 0);
        dummy.scale.set(3.0, 0.42, 14.6);
      }, (car) => new THREE.Color(rideReadout(car.train).colour).getHex());
      const doors = [];
      for (const car of cars) {
        const train = car.train;
        const tfx = Math.sin(train.heading); const tfz = Math.cos(train.heading);
        for (const side of [-1, 1]) for (const off of [-4.5, 0, 4.5]) {
          const slide = train.doorsOpen * 0.85;
          doors.push({ train, side,
            x: car.x + tfx * (off + slide) + tfz * side * 1.5,
            z: car.z + tfz * (off + slide) - tfx * side * 1.5, y: car.y + 0.25 });
        }
      }
      setDyn(trainDoors, doors, (d) => {
        dummy.position.set(d.x, d.y, d.z);
        dummy.rotation.set(0, d.train.heading, 0);
        dummy.scale.set(0.12, 2.5, 1.5);
      });
      // Tunnel lights streaming past while riding underground.
      const lights = [];
      if (riding && !riding.train.elevated && riding.train.state === 'run') {
        const train = riding.train;
        const tfx = Math.sin(train.heading); const tfz = Math.cos(train.heading);
        const phase = (train.s % 14);
        for (let i = 0; i < 16; i++) {
          const along = i * 14 - 90 - phase;
          for (const side of [-1, 1])
            lights.push({ x: train.x + tfx * along + tfz * side * 4.6,
              z: train.z + tfz * along - tfx * side * 4.6, heading: train.heading });
        }
      }
      setDyn(tunnelLights, lights, (l) => {
        dummy.position.set(l.x, -4.4, l.z); dummy.rotation.set(0, l.heading, 0);
        dummy.scale.set(0.18, 0.3, 1.8);
      }, () => 0xffe8c0);

      // Car cutscene + driving.
      let camOverride = null;
      if (cutscene && driving) {
        cutscene.t += dt;
        const pose = vehicleEntryPose(cutscene.t, driving, { exiting: cutscene.exiting });
        charFig.position.set(pose.char.x, pose.char.y, pose.char.z);
        charFig.rotation.y = pose.char.yaw;
        charFig.rotation.x = pose.char.lean;
        armNear.rotation.x = pose.char.reachArm;
        armOther.rotation.x = pose.char.otherArm;
        doorPivot.rotation.y = pose.doorAngle;
        carGroup.position.set(driving.x, 0, driving.z);
        carGroup.rotation.y = driving.heading;
        player.x = pose.char.x; player.z = pose.char.z; player.y = 1.7;
        camOverride = pose.camera;
        carNotice = pose.phaseLabel + ' — SKIP orb skips.';
        if (pose.done) {
          if (cutscene.exiting) {
            parkedCars.push({ type: driving.type, x: driving.x, z: driving.z,
              heading: driving.heading, len: driving.len, colour: driving.colour });
            player.x = pose.char.x; player.z = pose.char.z;
            driving = null; carGroup.visible = false;
            carNotice = 'Out. The car stays parked where you left it.';
          } else {
            carNotice = 'Driving — joystick throttle/steer, EXIT orb to get out.';
          }
          cutscene = null; charFig.visible = false; doorPivot.rotation.y = 0;
        }
      } else if (driving) {
        const accel = inp.y * 14 - driving.speed * 0.35;
        driving.speed = Math.max(-8, Math.min(driving.topSpeed, driving.speed + accel * dt));
        if (Math.abs(inp.y) < 0.05) driving.speed *= Math.max(0, 1 - dt * 0.8);
        driving.heading -= inp.x * dt * 1.15 * Math.sign(driving.speed || 1)
          * Math.min(1, Math.abs(driving.speed) / 8);
        const cfx = Math.sin(driving.heading), cfz = Math.cos(driving.heading);
        const nextCar = nycMove(driving,
          { x: cfx * driving.speed * dt, z: cfz * driving.speed * dt }, 1.1, surfaceSolids);
        if (Math.hypot(nextCar.x - driving.x, nextCar.z - driving.z)
            < Math.abs(driving.speed) * dt * 0.4 && Math.abs(driving.speed) > 3) {
          driving.speed *= 0.35; // bump: shed speed, no pass-through
        }
        driving.x = nextCar.x; driving.z = nextCar.z;
        player.x = driving.x; player.z = driving.z; player.y = 1.7;
        player.yaw = Math.atan2(-cfx, -cfz);
        carGroup.position.set(driving.x, 0, driving.z);
        carGroup.rotation.y = driving.heading;
        streamChunks(player.x, player.z);
        camOverride = { x: driving.x - cfx * 9.5, y: 4.2, z: driving.z - cfz * 9.5,
          lookX: driving.x + cfx * 6, lookY: 1.2, lookZ: driving.z + cfz * 6 };
      }

      // Camera through the 29 deg tilt.
      if (camOverride) {
        camera.position.set(camOverride.x * cosT + camOverride.z * sinT, camOverride.y,
          -camOverride.x * sinT + camOverride.z * cosT);
        camera.lookAt(camOverride.lookX * cosT + camOverride.lookZ * sinT,
          camOverride.lookY, -camOverride.lookX * sinT + camOverride.lookZ * cosT);
      } else {
        camera.position.set(player.x * cosT + player.z * sinT, player.y,
          -player.x * sinT + player.z * cosT);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = player.yaw + NYC_GRID_TILT_RAD;
        camera.rotation.x = player.pitch;
      }
      renderer.render(scene, camera);

      if (now - diagAt > 300) {
        diagAt = now;
        const near = nearestStation(player.x, player.z);
        const boardable = level === 'station'
          ? trainsNear(trains, player.x, player.z, 60).find((tr) => canBoard(player, tr))
          : null;
        const readout = riding ? rideReadout(riding.train)
          : boardable ? rideReadout(boardable) : null;
        if (transit) {
          transit.state = {
            level, canBoard: !!boardable,
            canExit: !!(riding && canExit({ riding: true }, riding.train)),
            readout,
            station: lockedLayout ? lockedLayout.station.name
              : near ? near.station.name : null,
            borough: boroughAt(player.x, player.z), x: player.x, z: player.z,
            vehicle: { near: !driving && !!nearestGrabbable(), driving: !!driving,
              cutscene: !!cutscene, heat, notice: carNotice,
              speedKmh: driving ? Math.round(Math.abs(driving.speed) * 3.6) : 0 },
          };
        }
        window.__olympusNyc = { x: player.x, y: player.y, z: player.z, zone,
          borough: boroughAt(player.x, player.z), level,
          solids: surfaceSolids.length, chunks: chunkKey,
          farPending: farPending.length, vehicles: vehicles.length,
          peds: peds.length, drawCalls: renderer.info.render.calls,
          nearestStation: near ? near.station.name : null,
          riding: riding ? riding.train.service : null,
          nextStation: readout ? readout.nextStation : null };
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp);
      renderer.dispose(); mount.removeChild(el);
    };
  }, [inputRef, modeRef, combatRef, registerFire, horseRef, transitRef]);
  return <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} aria-label="New York City 3D" />;
}
