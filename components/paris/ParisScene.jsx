'use client';
// ParisScene — Paris around the guillotine plaza (Merlin
// Dec 16 2026, plan ~/workspace/paris/PLAN.md). Renders what
// lib/paris/city.js says: Seine + islands + bridges, 20
// arrondissements, Haussmann boulevards/fabric with zinc roofs,
// Paris street furniture, traffic + pedestrians, a rideable
// Métro subset with Guimard entrances, walkable Catacombs under
// Denfert-Rochereau, a climbable Eiffel Tower (stairs + LIFT orb
// to the tip platform), and Place de la Concorde as the spawn
// anchor with the historical guillotine scaffold. Procedural
// canvas wraps until the paris-graphics pack returns and is
// verified; every surface is wired by catalog path
// (PARIS_DELIVERED_WRAPS) so returned art drops in.
import { useEffect, useRef } from 'react';
import { createCharacterDroneSwarm } from '@/lib/drones/character-drone-swarm-three'; // drones follow the character in world (Dec 23 2026)
import * as THREE from 'three';
import {
  BOULEVARDS, CATACOMBS_ENTRANCE, CATACOMBS_EXIT, CATACOMBS_FLOOR_Y,
  CATACOMBS_ROUTE, EIFFEL_FLOORS, EIFFEL_POS, EIFFEL_TIP_Y,
  FURNITURE_COLOURS, ILE_DE_LA_CITE, ILE_SAINT_LOUIS, METRO_LINES,
  METRO_MEZZ_Y, METRO_PLATFORM_Y, METRO_STATIONS, PARIS_BRIDGES,
  PARIS_CHUNK_M, PARIS_HEIGHT_SCALE, PARIS_LANDMARKS, PARIS_WRAP_CATALOG,
  PARIS_GUILLOTINE, SEINE_HALF_WIDTH, SEINE_POINTS, SPAWN, VEHICLE_TYPES, arrondissementAt,
  boulevardLength, boulevardPoint, catacombsNearestFeature,
  catacombsWalls, createMetroSim, createParisPedestrians,
  createParisTraffic, eiffelLegPositions, eiffelStairHeight,
  isWaterZone, metroStationAxis, nearestMetroStation, onEiffelFloor,
  parisChunkBuildings, parisChunksAround, parisFarChunkBuildings,
  parisFarChunksAround, parisGroundHeight, parisLandmarkSolids,
  parisCollide, parisMove, parisSignalState, parisStreetChunk, parisZone,
  seineCenterZ, updateMetroSim, updateParisPedestrians,
  updateParisTraffic,
} from '@/lib/paris/city';
import { buildHorseFigure, updateHorseFigure, horseSpeed, HORSE_SEAT_EYE_M } from '@/lib/horse/figure';
import { buildGuillotineMachine, buildGuillotineTorches } from '@/lib/guillotine/machine';
import { TORCH_POSITIONS, torchFlicker } from '@/app/guillotine/torches.js';
import { createGrappleHost } from '@/lib/world/grapple-host';
import { ECOSYSTEM_VEHICLES, ecosystemVehicle, pickEcosystemVehicle } from '@/lib/world/ecosystem-vehicles';
import { vehicleEntryPose, hijackConsequence, ENTRY_DURATION_S } from '@/lib/world/vehicle-entry';
import { ensureEcosystemModel, attachEcosystemModel, detachEcosystemModel } from '@/lib/world/ecosystem-vehicle-model';
import { createVehicleModelPool } from '@/lib/world/ecosystem-vehicle-pool';
import { reportContactHole, syncContactHoleMeshes, globalContactHoles } from '@/lib/combat/contact-holes';
import { buildGoldBulletTracer } from '@/lib/combat/projectile-wraps';
import { createTravellingEmbodiment } from '@/lib/characters/travelling-embodiment';
import {
  dayNightFor, applyDayNightRig, dateMsForSolarTime,
  getDayNightPlace, requestDayNightPlace, fieldStars, starVector,
} from '@/lib/day-night';

// All 92 wraps generated in-house (Merlin Dec 21: we create the
// graphics ourselves) and verified against the everything-wrap map
// (count, dimensions, md5). Box all-faces wrap is acceptable for
// furniture/vehicles/landmarks at phone scale.
const PARIS_DELIVERED_WRAPS = new Set([
  'paris/haussmann-facade', 'paris/modern-facade', 'paris/zinc-roof', 'paris/cafe-frontage',
  'paris/boulevard-road', 'paris/concorde-plaza', 'paris/park-lawn', 'paris/seine-quay',
  'paris/metro-tile', 'paris/metro-train', 'paris/catacombs-bone-wall', 'paris/quarry-stone',
  'paris/eiffel-iron', 'paris/guimard-entrance', 'paris/notre-dame', 'paris/arc-triomphe',
  'paris/sacre-coeur', 'paris/louvre-palace', 'paris/opera-facade', 'paris/morris-column',
  'paris/wallace-fountain', 'paris/bouquiniste-box', 'paris/bridge-stone', 'paris/pantheon',
  'paris/sky-day', 'paris/sky-night', 'paris/hero', 'paris/orb-face',
  'paris/guillotine-orb', 'paris/info-panel', 'paris/metro-map-panel', 'paris/joystick-base',
  'paris/city-ground', 'paris/sidewalk-paving', 'paris/tree-canopy', 'paris/tree-trunk',
  'paris/lamp-post', 'paris/cafe-table', 'paris/bench', 'paris/velib-dock',
  'paris/traffic-signal', 'paris/car-body', 'paris/taxi-body', 'paris/bus-body',
  'paris/scooter', 'paris/pedestrian-outfits', 'paris/seine-water', 'paris/bateau-mouche',
  'paris/island-paving', 'paris/limestone-block', 'paris/limestone-column', 'paris/landmark-glass',
  'paris/green-ironwork', 'paris/invalides', 'paris/madeleine', 'paris/sainte-chapelle',
  'paris/conciergerie', 'paris/hotel-de-ville', 'paris/palais-royal', 'paris/luxembourg-palace',
  'paris/palais-chaillot', 'paris/sorbonne', 'paris/july-column', 'paris/montparnasse-tower',
  'paris/grande-arche', 'paris/moulin-rouge', 'paris/gare-du-nord', 'paris/gare-de-lyon',
  'paris/station-clock', 'paris/louvre-pyramid-glass', 'paris/obelisk-granite', 'paris/concorde-fountain',
  'paris/guillotine-scaffold', 'paris/notre-dame-rose', 'paris/sacre-coeur-dome', 'paris/opera-dome',
  'paris/eiffel-lift-cabin', 'paris/eiffel-stair-treads', 'paris/metro-stair-ramp', 'paris/metro-platform-floor',
  'paris/metro-track-bed', 'paris/metro-vault-ceiling', 'paris/metro-tunnel-wall', 'paris/metro-bench',
  'paris/metro-turnstile', 'paris/metro-elevated-canopy', 'paris/metro-train-doors', 'paris/metro-interior-wall',
  'paris/metro-seat', 'paris/metro-interior-floor', 'paris/catacombs-floor', 'paris/catacombs-pavilion',
]);
function wrapMaterial(catalogPath, canvasTexture, opts = {}) {
  const { repeat, ...matOpts } = opts;
  if (repeat) canvasTexture.repeat.set(repeat, repeat);
  const mat = new THREE.MeshLambertMaterial({ map: canvasTexture, ...matOpts });
  if (catalogPath && PARIS_DELIVERED_WRAPS.has(catalogPath)) {
    new THREE.TextureLoader().load(`/textures/${catalogPath}.jpg`, (tex) => {
      tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      if (repeat) tex.repeat.set(repeat, repeat);
      mat.map = tex; mat.needsUpdate = true;
    });
  }
  return mat;
}
function deliveredTex(catalogPath, repeatX = 1) {
  const tex = new THREE.TextureLoader().load(`/textures/${catalogPath}.jpg`);
  tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(repeatX, 1);
  return tex;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const plainTex = (hex) => canvasTex(4, 4, (g) => {
  g.fillStyle = hex; g.fillRect(0, 0, 4, 4);
});
const wrapMat = (key, hex, opts) =>
  wrapMaterial(PARIS_WRAP_CATALOG[key], plainTex(hex), opts);
const CAR_COLOURS = [0xd8d8dc, 0x2c3138, 0x7a1e1e, 0x24406e, 0x5a6068, 0xe8e4da, 0x1e4d3a];
const PED_COLOURS = [0xb84a3a, 0x2c4a7a, 0x3a7a4a, 0xd8c84a, 0x7a3a6e, 0xe8e0d0, 0x3a3a42, 0xc47a3a];
const CREAM_TINTS = [0xffffff, 0xf2e6cc, 0xe8dcc0, 0xf7efdd, 0xdfd0ae];

export default function ParisScene({ inputRef, modeRef, combatRef, registerFire, horseRef, transitRef, skyRef }) {
  const mountRef = useRef(null);
  useEffect(() => {
    const mount = mountRef.current; if (!mount) return undefined;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xa8c8e4);
    scene.fog = new THREE.Fog(0xa8c8e4, 420, 2800);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 7000);
    const hemi = new THREE.HemisphereLight(0xd8e8ff, 0x5a5040, 1.2);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff0d0, 2.0);
    sun.position.set(-600, 750, 350); scene.add(sun);
    const moonLight = new THREE.DirectionalLight(0xbcccf0, 0);
    scene.add(moonLight);
    // Day/night (Merlin Dec 20): the shared Earth-2 sky law
    // (lib/day-night) — true local sun/moon, Sydney fallback,
    // AUTO/DAY/NIGHT orb override. Stars + moon disc ride the
    // camera so the sky never ends.
    requestDayNightPlace();
    const starGeo = new THREE.BufferGeometry();
    {
      const place0 = getDayNightPlace();
      const pts = fieldStars()
        .map((st) => starVector(st, Date.now(), place0.lat, place0.lon))
        .filter((v) => v.altDeg > 2);
      const arr = new Float32Array(pts.length * 3);
      pts.forEach((p, i) => {
        arr[i * 3] = p.x * 3200; arr[i * 3 + 1] = p.y * 3200;
        arr[i * 3 + 2] = p.z * 3200;
      });
      starGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    }
    const starMat = new THREE.PointsMaterial({
      color: 0xffffff, size: 2.2, sizeAttenuation: false,
      transparent: true, opacity: 0, depthWrite: false, fog: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    stars.frustumCulled = false; scene.add(stars);
    const moonDisc = new THREE.Mesh(new THREE.SphereGeometry(90, 20, 14),
      new THREE.MeshBasicMaterial({ color: 0xe8ecf4, fog: false }));
    moonDisc.visible = false; scene.add(moonDisc);
    // Sky dome wraps (day/night) crossfaded by the same AUTO/DAY/
    // NIGHT rig that drives sun, moon, stars and fog.
    const skyDayMat = new THREE.MeshBasicMaterial({
      map: deliveredTex(PARIS_WRAP_CATALOG.skyDay, 3), side: THREE.BackSide,
      fog: false, transparent: true, depthWrite: false });
    const skyNightMat = new THREE.MeshBasicMaterial({
      map: deliveredTex(PARIS_WRAP_CATALOG.skyNight, 3), side: THREE.BackSide,
      fog: false, transparent: true, opacity: 0, depthWrite: false });
    const skyGeo = new THREE.SphereGeometry(3400, 32, 16);
    const skyDayDome = new THREE.Mesh(skyGeo, skyDayMat);
    const skyNightDome = new THREE.Mesh(skyGeo, skyNightMat);
    skyDayDome.renderOrder = -2; skyNightDome.renderOrder = -1;
    skyDayDome.frustumCulled = false; skyNightDome.frustumCulled = false;
    scene.add(skyDayDome); scene.add(skyNightDome);
    let skyNight = 0;
    const underLight = new THREE.PointLight(0xffe2b8, 0, 95, 1.6);
    scene.add(underLight);
    const world = new THREE.Group(); scene.add(world);
    const contactHoleGroup = new THREE.Group(); world.add(contactHoleGroup);
    // THE GUILLOTINE MACHINE BEHIND SPAWN (Merlin, Dec 26 2026):
    // the exact /guillotine machine from the shared builder, as a
    // physical solid object 10 m behind where the user spawns,
    // front facing the spawn. /guillotine itself is NOT deleted —
    // Merlin reviews Paris first, then rules. Torch flames flicker
    // on the same curve as /guillotine (no extra point lights:
    // Paris already lights its plaza). Solids live in
    // parisGuillotineSolids() (lib/paris/city.js).
    const guillotineWrapTex = (url) => {
      const t = new THREE.TextureLoader().load(url);
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const { machine: guillotineMachine } =
      buildGuillotineMachine(THREE, guillotineWrapTex);
    const { torchGroup: guillotineTorches, torchFlames: guillotineFlames } =
      buildGuillotineTorches(THREE, TORCH_POSITIONS, { lights: false });
    const guillotineGroup = new THREE.Group();
    guillotineGroup.add(guillotineMachine, guillotineTorches);
    guillotineGroup.scale.setScalar(PARIS_GUILLOTINE.scale);
    guillotineGroup.position.set(PARIS_GUILLOTINE.x,
      parisGroundHeight(PARIS_GUILLOTINE.x, PARIS_GUILLOTINE.z),
      PARIS_GUILLOTINE.z);
    guillotineGroup.rotation.y = PARIS_GUILLOTINE.rotY;
    guillotineGroup.name = 'guillotine-machine-behind-spawn';
    world.add(guillotineGroup);
    const resize = () => {
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize(); window.addEventListener('resize', resize);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(3600, 3600),
      wrapMat('cityGround', '#8a8d80', { repeat: 110 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.08; world.add(ground);

    // ---- Materials: procedural canvas now, catalog-wired --------
    const haussmannMat = wrapMaterial(PARIS_WRAP_CATALOG.haussmannFacade,
      canvasTex(256, 256, (g) => {
        g.fillStyle = '#e6d7b4'; g.fillRect(0, 0, 256, 256);
        g.fillStyle = '#d8c69c';
        for (let y = 0; y < 6; y++) g.fillRect(0, 8 + y * 42, 256, 3);
        let seed = 11;
        const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
        for (let row = 0; row < 6; row++) for (let col = 0; col < 6; col++) {
          const x = 12 + col * 42; const y = 14 + row * 42;
          g.fillStyle = rnd() < 0.16 ? '#ffd98a' : '#33404e';
          g.fillRect(x, y, 20, 30);
          g.strokeStyle = 'rgba(40,36,30,0.75)'; g.lineWidth = 2;
          g.strokeRect(x - 3, y + 18, 26, 14); // balcony rail
          g.beginPath(); g.moveTo(x + 10, y); g.lineTo(x + 10, y + 30); g.stroke();
        }
        g.fillStyle = 'rgba(90,70,40,0.35)'; g.fillRect(0, 244, 256, 12);
      }));
    const modernMat = wrapMaterial(PARIS_WRAP_CATALOG.modernFacade,
      canvasTex(128, 256, (g) => {
        g.fillStyle = '#7d94a8'; g.fillRect(0, 0, 128, 256);
        for (let y = 0; y < 12; y++) for (let x = 0; x < 5; x++) {
          g.fillStyle = (x + y) % 4 ? '#4a6076' : '#c8dde8';
          g.fillRect(6 + x * 25, 6 + y * 21, 19, 15);
        }
      }));
    const zincMat = wrapMaterial(PARIS_WRAP_CATALOG.zincRoof,
      canvasTex(128, 128, (g) => {
        g.fillStyle = '#6d7d8c'; g.fillRect(0, 0, 128, 128);
        g.strokeStyle = 'rgba(30,38,48,0.55)'; g.lineWidth = 2;
        for (let x = 0; x <= 128; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
        g.fillStyle = '#54636f';
        for (let x = 8; x < 128; x += 32) g.fillRect(x, 46, 16, 30); // dormers
        g.fillStyle = '#2e3842';
        for (let x = 11; x < 128; x += 32) g.fillRect(x, 52, 10, 18);
      }));
    const cafeMat = wrapMaterial(PARIS_WRAP_CATALOG.cafeFrontage,
      canvasTex(256, 64, (g) => {
        g.fillStyle = '#3a2c1e'; g.fillRect(0, 0, 256, 64);
        for (let x = 0; x < 6; x++) {
          g.fillStyle = '#ffd98a'; g.fillRect(8 + x * 42, 18, 32, 40);
          g.fillStyle = x % 2 ? '#7a1e1e' : '#1e5d3a';
          g.beginPath(); g.moveTo(4 + x * 42, 18); g.lineTo(44 + x * 42, 18);
          g.lineTo(38 + x * 42, 6); g.lineTo(10 + x * 42, 6); g.fill();
        }
      }));
    const roadMat = wrapMaterial(PARIS_WRAP_CATALOG.boulevardRoad,
      canvasTex(128, 128, (g) => {
        g.fillStyle = '#3c4046'; g.fillRect(0, 0, 128, 128);
        g.fillStyle = 'rgba(255,255,255,0.06)';
        for (let i = 0; i < 260; i++) g.fillRect((i * 37) % 128, (i * 53) % 128, 2, 2);
        g.fillStyle = '#e8e4d4'; g.fillRect(60, 8, 8, 44); g.fillRect(60, 76, 8, 44);
      }));
    const sidewalkMaterial = wrapMat('sidewalkPaving', '#b4aea0', { repeat: 3 });
    const plazaMat = wrapMaterial(PARIS_WRAP_CATALOG.concordePlaza,
      canvasTex(128, 128, (g) => {
        g.fillStyle = '#c9bda2'; g.fillRect(0, 0, 128, 128);
        g.strokeStyle = 'rgba(90,76,54,0.5)'; g.lineWidth = 2;
        for (let i = -128; i < 256; i += 32) {
          g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke();
          g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke();
        }
      }));
    const parkMat = wrapMaterial(PARIS_WRAP_CATALOG.parkLawn,
      canvasTex(128, 128, (g) => {
        g.fillStyle = '#4d7d3c'; g.fillRect(0, 0, 128, 128);
        g.fillStyle = 'rgba(255,255,220,0.08)';
        for (let i = 0; i < 200; i++) g.fillRect((i * 29) % 128, (i * 43) % 128, 3, 3);
      }));
    const waterMat = wrapMat('seineWater', '#3d6d7d', { repeat: 2 });
    const quayMat = wrapMaterial(PARIS_WRAP_CATALOG.seineQuay,
      canvasTex(128, 64, (g) => {
        g.fillStyle = '#9a9282'; g.fillRect(0, 0, 128, 64);
        g.strokeStyle = 'rgba(50,44,36,0.5)';
        for (let y = 0; y <= 64; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
        for (let x = 0; x <= 128; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 64); g.stroke(); }
      }));
    const metroTileMat = wrapMaterial(PARIS_WRAP_CATALOG.metroTile,
      canvasTex(256, 128, (g) => {
        g.fillStyle = '#f0ece0'; g.fillRect(0, 0, 256, 128);
        g.strokeStyle = 'rgba(90,90,80,0.35)'; g.lineWidth = 1;
        for (let x = 0; x <= 256; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
        for (let y = 0; y <= 128; y += 10) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
        g.fillStyle = '#1e6d4a'; g.fillRect(0, 16, 256, 18);
        g.fillStyle = 'rgba(70,60,45,0.4)'; g.fillRect(0, 112, 256, 16);
      }));
    const metroTrainMat = wrapMaterial(PARIS_WRAP_CATALOG.metroTrain,
      canvasTex(512, 128, (g) => {
        g.fillStyle = '#d8dcd8'; g.fillRect(0, 0, 512, 128);
        g.fillStyle = '#1e7d6a'; g.fillRect(0, 88, 512, 22);
        g.fillStyle = '#1c2733';
        for (let x = 0; x < 6; x++) g.fillRect(24 + x * 82, 24, 52, 36);
        g.fillStyle = '#9aa39c';
        for (const x of [108, 272, 436]) g.fillRect(x, 16, 44, 98);
        g.fillStyle = '#2c3138'; g.fillRect(0, 116, 512, 12);
      }));
    const boneMat = wrapMaterial(PARIS_WRAP_CATALOG.catacombsBone,
      canvasTex(256, 128, (g) => {
        g.fillStyle = '#cbbd9c'; g.fillRect(0, 0, 256, 128);
        for (let row = 0; row < 5; row++) for (let col = 0; col < 10; col++) {
          const x = 14 + col * 25; const y = 14 + row * 25;
          if ((row + col) % 3 === 0) { // skull roundel, abstract
            g.fillStyle = '#e8dfc8'; g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#4a3d2c';
            g.beginPath(); g.arc(x - 3, y - 1, 2, 0, Math.PI * 2); g.fill();
            g.beginPath(); g.arc(x + 3, y - 1, 2, 0, Math.PI * 2); g.fill();
          } else { // crossed femurs, abstract
            g.strokeStyle = '#e2d5b4'; g.lineWidth = 5;
            g.beginPath(); g.moveTo(x - 8, y - 7); g.lineTo(x + 8, y + 7); g.stroke();
            g.beginPath(); g.moveTo(x + 8, y - 7); g.lineTo(x - 8, y + 7); g.stroke();
          }
        }
      }));
    const quarryMat = wrapMaterial(PARIS_WRAP_CATALOG.quarryStone,
      canvasTex(128, 128, (g) => {
        g.fillStyle = '#a89a7c'; g.fillRect(0, 0, 128, 128);
        g.strokeStyle = 'rgba(60,50,36,0.55)'; g.lineWidth = 3;
        for (let y = 0; y <= 128; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
        for (let row = 0; row < 4; row++)
          for (let x = (row % 2) * 32; x <= 128; x += 64) {
            g.beginPath(); g.moveTo(x, row * 32); g.lineTo(x, row * 32 + 32); g.stroke();
          }
      }));
    const stoneMat = wrapMat('limestoneBlock', '#cdbb96');
    const stoneDarkMat = wrapMat('limestoneBlock', '#a8946e', { color: 0xcbb894 });
    const glassMat = wrapMat('landmarkGlass', '#8fb8cc');
    const goldMat = new THREE.MeshLambertMaterial({ color: 0xd8a83c });
    const whiteMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x2c3138 });
    const greenIronMat = wrapMat('greenIronwork', '#1e6d4a');
    const ironMat = wrapMaterial(PARIS_WRAP_CATALOG.eiffelIron,
      canvasTex(64, 64, (g) => {
        g.fillStyle = '#6d5136'; g.fillRect(0, 0, 64, 64);
        g.strokeStyle = 'rgba(30,20,12,0.6)'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.stroke();
        g.beginPath(); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke();
      }));
    const leafMat = wrapMat('treeCanopy', '#4a7d3c');
    const trunkMat = wrapMat('treeTrunk', '#5a4632');
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xcfd4d8 });
    const zebraMat = new THREE.MeshLambertMaterial({ color: 0xece8da });
    // Every remaining delivered wrap, one material per catalog row.
    const columnMat = wrapMat('limestoneColumn', '#e2d2ac');
    const bridgeMat = wrapMat('bridgeStone', '#9a9282');
    const islandMat = wrapMat('islandPaving', '#b8a888', { repeat: 6 });
    const guimardMat = wrapMat('guimardEntrance', '#1e6d4a');
    const morrisMat = wrapMat('morrisColumn', '#2e4a3e');
    const wallaceMat = wrapMat('wallaceFountain', '#2e6d4a');
    const bouquinisteMat = wrapMat('bouquinisteBox', '#3a6d4a');
    const cafeTableMat = wrapMat('cafeTable', '#e8e2d2');
    const benchMat = wrapMat('bench', '#2e6d4a');
    const velibMat = wrapMat('velibDock', '#7d94a8');
    const lampPostMat = wrapMat('lampPost', '#1e6d4a');
    const signalMat = wrapMat('trafficSignal', '#2c3138');
    const carMat = wrapMat('carBody', '#c8ccd0');
    const taxiMat = wrapMat('taxiBody', '#f0ece2');
    const busMat = wrapMat('busBody', '#2e7d6a');
    const scooterMat = wrapMat('scooter', '#a83a32');
    const pedMat = wrapMat('pedestrianOutfits', '#b84a3a');
    const bateauMat = wrapMat('bateauMouche', '#2c4a5e');
    const eiffelLiftMat = wrapMat('eiffelLiftCabin', '#8fb8cc');
    const eiffelStairMat = wrapMat('eiffelStairTreads', '#6d5a44');
    const metroStairMat = wrapMat('metroStairRamp', '#9a968c');
    const metroPlatformMat = wrapMat('metroPlatformFloor', '#8a8d90', { repeat: 4 });
    const metroTrackMat = wrapMat('metroTrackBed', '#3c3c40', { repeat: 3 });
    const metroVaultMat = wrapMat('metroVaultCeiling', '#f0ece0', { repeat: 3 });
    const metroTunnelMat = wrapMat('metroTunnelWall', '#4a4e52', { repeat: 3 });
    const metroBenchMat = wrapMat('metroBench', '#8a6238');
    const metroTurnstileMat = wrapMat('metroTurnstile', '#b8bcc2');
    const metroCanopyMat = wrapMat('metroElevatedCanopy', '#2e5d3a');
    const metroDoorsMat = wrapMat('metroTrainDoors', '#d8dcd8');
    const metroInteriorMat = wrapMat('metroInteriorWall', '#e8e2d2');
    const metroSeatMat = wrapMat('metroSeat', '#2e6d5a');
    const metroFloorMat = wrapMat('metroInteriorFloor', '#2c2c30', { repeat: 3 });
    const catacombsFloorMat = wrapMat('catacombsFloor', '#a89a7c', { repeat: 3 });
    const catacombsPavilionMat = wrapMat('catacombsPavilion', '#cdbb96');
    // Per-landmark wraps: shared palace/dome/arch buckets split by
    // landmark id so each landmark wears its own art.
    const LANDMARK_MATS = {
      notreDame: wrapMat('notreDame', '#cdbb96'),
      notreDameRose: wrapMat('notreDameRose', '#3a5a8c'),
      arcTriomphe: wrapMat('arcTriomphe', '#cdbb96'),
      sacreCoeur: wrapMat('sacreCoeur', '#f2ead8'),
      sacreCoeurDome: wrapMat('sacreCoeurDome', '#f2ead8'),
      louvrePalace: wrapMat('louvrePalace', '#cdbb96'),
      louvrePyramidGlass: wrapMat('louvrePyramidGlass', '#9fc8d8'),
      operaFacade: wrapMat('operaFacade', '#cdbb96'),
      operaDome: wrapMat('operaDome', '#3d7d5c'),
      pantheonDome: wrapMat('pantheonDome', '#cdbb96'),
      invalides: wrapMat('invalides', '#cdbb96'),
      madeleine: wrapMat('madeleine', '#e2d2ac'),
      sainteChapelle: wrapMat('sainteChapelle', '#cdbb96'),
      conciergerie: wrapMat('conciergerie', '#cdbb96'),
      hotelDeVille: wrapMat('hotelDeVille', '#cdbb96'),
      palaisRoyal: wrapMat('palaisRoyal', '#e8dcc0'),
      luxembourgPalace: wrapMat('luxembourgPalace', '#cdbb96'),
      palaisChaillot: wrapMat('palaisChaillot', '#e8dcc0'),
      sorbonne: wrapMat('sorbonne', '#cdbb96'),
      julyColumn: wrapMat('julyColumn', '#8a6238'),
      montparnasseTower: wrapMat('montparnasseTower', '#2c3138'),
      grandeArche: wrapMat('grandeArche', '#e8e8e4'),
      moulinRouge: wrapMat('moulinRouge', '#a83a2e'),
      gareDuNord: wrapMat('gareDuNord', '#cdbb96'),
      gareDeLyon: wrapMat('gareDeLyon', '#cdbb96'),
      stationClock: wrapMat('stationClock', '#f2ead8'),
      obeliskGranite: wrapMat('obeliskGranite', '#c9a0a0'),
      concordeFountain: wrapMat('concordeFountain', '#3d7d6a'),
      guillotineScaffold: wrapMat('guillotineScaffold', '#6d5136'),
    };

    const boxGeo = new THREE.BoxGeometry(1, 1, 1); boxGeo.translate(0, 0.5, 0);
    const boxCenterGeo = new THREE.BoxGeometry(1, 1, 1);
    const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 10); cylGeo.translate(0, 0.5, 0);
    const coneGeo = new THREE.ConeGeometry(0.5, 1, 10); coneGeo.translate(0, 0.5, 0);
    const sphereGeo = new THREE.SphereGeometry(0.5, 12, 9);
    const capsuleGeo = new THREE.CapsuleGeometry(0.34, 0.95, 3, 8);
    const torusGeo = new THREE.TorusGeometry(1, 0.09, 6, 16, Math.PI);
    const dummy = new THREE.Object3D(); dummy.rotation.order = 'YXZ';
    const colour = new THREE.Color();

    const nearGroup = new THREE.Group(); world.add(nearGroup);
    const farGroup = new THREE.Group(); world.add(farGroup);
    const signalGroup = new THREE.Group(); world.add(signalGroup);
    const entranceGroup = new THREE.Group(); world.add(entranceGroup);
    const stationGroup = new THREE.Group(); world.add(stationGroup);
    const catacombsGroup = new THREE.Group(); world.add(catacombsGroup);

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
        dummy.quaternion.identity();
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
        dummy.quaternion.identity();
        place(list[i], i);
        dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
        if (colours) { colour.setHex(colours(list[i], i)); im.setColorAt(i, colour); }
      }
      im.count = n;
      im.instanceMatrix.needsUpdate = true;
      if (colours && im.instanceColor) im.instanceColor.needsUpdate = true;
    };
    // Segment box between two 3D points (lattice, ramps, rails).
    const segment = (ax, ay, az, bx, by, bz, thick) => ({
      ax, ay, az, bx, by, bz, thick,
      len: Math.hypot(bx - ax, by - ay, bz - az),
    });
    const placeSegment = (s) => {
      dummy.position.set((s.ax + s.bx) / 2, (s.ay + s.by) / 2, (s.az + s.bz) / 2);
      dummy.lookAt(s.bx, s.by, s.bz);
      dummy.scale.set(s.thick, s.thick, s.len);
    };

    // ---- Métro station layouts (entrance, mezzanine, platform) --
    const ELEVATED_STATIONS = new Set(['Cambronne',
      'La Motte-Picquet-Grenelle', 'Dupleix', 'Bir-Hakeim', 'Trocadéro']);
    const landmarkSolids = parisLandmarkSolids();
    const stationLayouts = [];
    {
      const seen = new Set();
      for (const line of METRO_LINES) {
        line.stations.forEach((name, index) => {
          if (seen.has(name)) return;
          seen.add(name);
          const st = METRO_STATIONS[name];
          const axis = metroStationAxis(line, index);
          const ux = Math.sin(axis); const uz = Math.cos(axis);
          const rx = Math.cos(axis); const rz = -Math.sin(axis);
          const elevated = ELEVATED_STATIONS.has(name);
          const layout = {
            name, line, index, x: st.x, z: st.z, axis, ux, uz, rx, rz,
            elevated,
            platformY: elevated ? 6.5 : METRO_PLATFORM_Y,
            mezzY: elevated ? 3.2 : METRO_MEZZ_Y,
            lines: METRO_LINES.filter((l) => l.stations.includes(name)),
          };
          layout.toWorld = (u, v) => ({
            x: st.x + ux * u + rx * v, z: st.z + uz * u + rz * v });
          layout.toLocal = (x, z) => {
            const dx = x - st.x; const dz = z - st.z;
            return { u: dx * ux + dz * uz, v: dx * rx + dz * rz };
          };
          // Guimard entrance on the sidewalk, pushed clear of any
          // landmark solid it would otherwise sit inside.
          let entrance = layout.toWorld(-16, 10);
          for (const s of landmarkSolids) {
            if (Math.abs(entrance.x - s.x) < s.w / 2 + 2.5
              && Math.abs(entrance.z - s.z) < s.d / 2 + 2.5) {
              const dx = entrance.x - s.x; const dz = entrance.z - s.z;
              const d = Math.hypot(dx, dz) || 1;
              const push = Math.max(s.w, s.d) / 2 + 4;
              entrance = { x: s.x + (dx / d) * push, z: s.z + (dz / d) * push };
            }
          }
          layout.entrance = entrance;
          layout.entranceLocal = layout.toLocal(entrance.x, entrance.z);
          layout.entranceY = parisGroundHeight(entrance.x, entrance.z);
          stationLayouts.push(layout);
        });
      }
    }
    const layoutByName = (name) => stationLayouts.find((l) => l.name === name);
    function stationFloorY(layout, u, v) {
      const eu = layout.entranceLocal.u;
      // Street stair: entrance -> mezzanine.
      if (v >= 7 && v <= 13.5 && u <= eu + 1 && u >= -40) {
        const t = Math.max(0, Math.min(1, (eu - u) / Math.max(4, eu + 38)));
        return layout.entranceY + (layout.mezzY - layout.entranceY) * t;
      }
      if (u >= -40 && u <= -16 && v >= 4.5 && v <= 13.5) return layout.mezzY;
      // Platform stair: mezzanine -> platform.
      if (u >= -40 && u <= -28 && v >= 0 && v <= 7) {
        const t = Math.max(0, Math.min(1, v / 7));
        return layout.platformY + (layout.mezzY - layout.platformY) * t;
      }
      if (u >= -42 && u <= 42 && Math.abs(v) <= 3.6) return layout.platformY;
      if (u >= -58 && u <= 58 && Math.abs(v) <= 8.6) return layout.platformY - 1.3;
      return null;
    }
    function stationSolids(layout) {
      const mk = (u, v, w, d) => {
        const p = layout.toWorld(u, v);
        return { x: p.x, z: p.z, w, d, rot: -layout.axis, solid: true };
      };
      return [
        mk(43, 0, 19, 1.2), mk(-43, 0, 19, 1.2), // end walls
        mk(14, 8.9, 1, 58), mk(0, -8.9, 1, 86), // track walls
        mk(-28, 14, 1, 26), // mezzanine outer wall
      ];
    }
    const containsPoint = (s, x, z, pad = 0) => {
      const rot = s.rot || 0;
      const cos = Math.cos(rot); const sin = Math.sin(rot);
      const dx = x - s.x; const dz = z - s.z;
      const lx = dx * cos + dz * sin; const lz = -dx * sin + dz * cos;
      return Math.abs(lx) < (s.w || 4) / 2 + pad
        && Math.abs(lz) < (s.d || s.w || 4) / 2 + pad;
    };

    // ---- Chunk rebuild -------------------------------------------
    let surfaceSolids = landmarkSolids.slice();
    let chunkKey = '';
    let farPending = []; let farItems = []; let farDirty = false;
    let signalList = [];
    let signalLights = null;
    function rebuildSignals(px, pz) {
      signalList = [];
      const zebras = [];
      for (const b of BOULEVARDS) {
        const len = boulevardLength(b);
        for (let s = 80; s < len; s += 160) {
          const p = boulevardPoint(b, s);
          if (Math.hypot(p.x - px, p.z - pz) > 330) continue;
          const rx = Math.cos(p.heading); const rz = -Math.sin(p.heading);
          for (const side of [-1, 1])
            signalList.push({
              x: p.x + rx * side * (b.width / 2 + 1.2),
              z: p.z + rz * side * (b.width / 2 + 1.2),
              heading: p.heading,
            });
          for (let i = -2; i <= 2; i++)
            zebras.push({ x: p.x + rx * i * 3.4, z: p.z + rz * i * 3.4,
              heading: p.heading, w: b.width });
        }
      }
      clearGroup(signalGroup);
      instanced(signalGroup, cylGeo, signalMat, signalList, (s) => {
        dummy.position.set(s.x, parisGroundHeight(s.x, s.z), s.z);
        dummy.rotation.set(0, 0, 0); dummy.scale.set(0.3, 4.6, 0.3);
      });
      instanced(signalGroup, boxGeo, signalMat, signalList, (s) => {
        dummy.position.set(s.x, parisGroundHeight(s.x, s.z) + 3.5, s.z);
        dummy.rotation.set(0, s.heading, 0); dummy.scale.set(0.45, 1.2, 0.45);
      });
      signalLights = instanced(signalGroup, sphereGeo, glowMat, signalList, (s) => {
        dummy.position.set(s.x, parisGroundHeight(s.x, s.z) + 4.35, s.z);
        dummy.rotation.set(0, 0, 0); dummy.scale.set(0.36, 0.36, 0.36);
      }, () => 0x2ee66b);
      instanced(signalGroup, boxGeo, zebraMat, zebras, (z) => {
        dummy.position.set(z.x, 0.14, z.z);
        dummy.rotation.set(0, z.heading, 0); dummy.scale.set(2.2, 0.03, 4.6);
      });
    }
    function updateSignalColours(t) {
      if (!signalLights || !signalLights.instanceColor) return;
      signalList.forEach((s, i) => {
        const state = parisSignalState(s.x, s.z, t);
        colour.setHex(state === 'green' ? 0x2ee66b
          : state === 'amber' ? 0xf5b81e : 0xe63a2e);
        signalLights.setColorAt(i, colour);
      });
      signalLights.instanceColor.needsUpdate = true;
    }
    function rebuildEntrances(px, pz) {
      clearGroup(entranceGroup);
      const near = stationLayouts.filter((l) =>
        Math.hypot(l.entrance.x - px, l.entrance.z - pz) < 460);
      const posts = []; const arches = []; const signs = []; const ramps = [];
      const panels = [];
      const rails = [];
      for (const layout of near) {
        const e = layout.entrance;
        const gy = layout.entranceY;
        for (const side of [-1, 1]) {
          posts.push({ x: e.x + layout.rx * side * 1.7,
            z: e.z + layout.rz * side * 1.7, y: gy });
          const railFrom = layout.toWorld(layout.entranceLocal.u + 1,
            layout.entranceLocal.v + side * 1.7);
          const railTo = layout.toWorld(-34, layout.entranceLocal.v + side * 1.7);
          rails.push(segment(railFrom.x, gy + 1, railFrom.z,
            railTo.x, layout.mezzY + 1, railTo.z, 0.14));
        }
        arches.push({ x: e.x, z: e.z, y: gy + 3.1, axis: layout.axis });
        panels.push({ x: e.x + layout.rx * 3.1, z: e.z + layout.rz * 3.1,
          y: gy, axis: layout.axis });
        signs.push({ x: e.x, z: e.z, y: gy + 3.1, axis: layout.axis,
          colour: layout.line.colour });
        const foot = layout.toWorld(-36, layout.entranceLocal.v);
        ramps.push(segment(e.x, gy - 0.15, e.z, foot.x, layout.mezzY - 0.15, foot.z, 3.1));
      }
      instanced(entranceGroup, cylGeo, guimardMat, posts, (p) => {
        dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.22, 3.2, 0.22);
      });
      instanced(entranceGroup, torusGeo, guimardMat, arches, (a) => {
        dummy.position.set(a.x, a.y, a.z);
        dummy.rotation.set(0, a.axis + Math.PI / 2, 0);
        dummy.scale.set(1.75, 1.75, 1.75);
      });
      instanced(entranceGroup, sphereGeo, glowMat, signs, (s) => {
        dummy.position.set(s.x, s.y + 0.55, s.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.85, 0.85, 0.85);
      }, (s) => new THREE.Color(s.colour).getHex());
      instanced(entranceGroup, boxGeo, guimardMat, panels, (p) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.axis, 0); dummy.scale.set(0.22, 2.6, 3.2);
      });
      instanced(entranceGroup, boxCenterGeo, metroStairMat, ramps, placeSegment);
      instanced(entranceGroup, boxCenterGeo, greenIronMat, rails, placeSegment);
    }
    function rebuildNear(px, pz) {
      const items = []; const street = [];
      for (const [cx, cz] of parisChunksAround(px, pz)) {
        items.push(...cached(`n${cx},${cz}`, () => parisChunkBuildings(cx, cz)));
        street.push(...cached(`s${cx},${cz}`, () => parisStreetChunk(cx, cz)));
      }
      const nearEntrances = stationLayouts
        .filter((l) => Math.hypot(l.entrance.x - px, l.entrance.z - pz) < 520)
        .map((l) => l.entrance);
      const clearOfEntrance = (b) => !b.solid
        || (nearEntrances.every((e) => !containsPoint(b, e.x, e.z, 2.2))
          && !containsPoint(b, CATACOMBS_ENTRANCE.x, CATACOMBS_ENTRANCE.z, 5)
          && !containsPoint(b, CATACOMBS_EXIT.x + 14, CATACOMBS_EXIT.z + 10, 5));
      const kept = items.filter(clearOfEntrance);
      const streetItems = street.filter(clearOfEntrance);
      clearGroup(nearGroup);
      surfaceSolids = landmarkSolids.concat(
        eiffelLegPositions().map((p) => ({ x: p.x, z: p.z, w: 7.5, d: 7.5, rot: 0, solid: true })));
      for (const b of kept) if (b.solid) surfaceSolids.push(b);
      for (const b of streetItems) if (b.solid) surfaceSolids.push(b);

      const buildings = kept.filter((b) => b.kind === 'building');
      const haussmann = buildings.filter((b) => b.shape === 'haussmann');
      const modern = buildings.filter((b) => b.shape === 'modern');
      const baseY = (b) => parisGroundHeight(b.x, b.z) - 0.5;
      instanced(nearGroup, boxGeo, haussmannMat, haussmann, (b) => {
        dummy.position.set(b.x, baseY(b), b.z);
        dummy.rotation.set(0, -(b.rot || 0), 0); dummy.scale.set(b.w, b.h, b.d);
      });
      instanced(nearGroup, boxGeo, modernMat, modern, (b) => {
        dummy.position.set(b.x, baseY(b), b.z);
        dummy.rotation.set(0, -(b.rot || 0), 0); dummy.scale.set(b.w, b.h, b.d);
      });
      // Zinc mansard roofs: two stepped slabs per Haussmann block.
      const roofs = [];
      for (const b of haussmann) {
        roofs.push({ ...b, y: baseY(b) + b.h, w: b.w * 0.96, d: b.d * 0.88, h: 2.1 });
        roofs.push({ ...b, y: baseY(b) + b.h + 2.1, w: b.w * 0.8, d: b.d * 0.58, h: 1.5 });
      }
      instanced(nearGroup, boxGeo, zincMat, roofs, (b) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, -(b.rot || 0), 0); dummy.scale.set(b.w, b.h, b.d);
      });
      // Café frontage band at street level.
      instanced(nearGroup, boxGeo, cafeMat, haussmann, (b) => {
        const rot = b.rot || 0;
        const fx = -Math.sin(rot); const fz = Math.cos(rot);
        dummy.position.set(b.x + fx * (b.d / 2 + 0.12), baseY(b) + 0.4,
          b.z + fz * (b.d / 2 + 0.12));
        dummy.rotation.set(0, -rot, 0); dummy.scale.set(b.w * 0.97, 3.1, 0.28);
      });
      instanced(nearGroup, boxGeo, waterMat, kept.filter((b) => b.kind === 'water'), (b) => {
        dummy.position.set(b.x, -0.08, b.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.w, 0.14, b.d);
      });
      instanced(nearGroup, boxGeo, parkMat, kept.filter((b) => b.kind === 'park-ground'), (b) => {
        dummy.position.set(b.x, parisGroundHeight(b.x, b.z) - 0.04, b.z);
        dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, 0.1, b.d);
      });
      instanced(nearGroup, boxGeo, plazaMat, kept.filter((b) => b.kind === 'plaza'), (b) => {
        dummy.position.set(b.x, 0.0, b.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.w, 0.09, b.d);
      });
      instanced(nearGroup, boxGeo, sidewalkMaterial,
        streetItems.filter((b) => b.kind === 'sidewalk'), (b) => {
          dummy.position.set(b.x, parisGroundHeight(b.x, b.z) + 0.01, b.z);
          dummy.rotation.set(0, -(b.rot || 0), 0); dummy.scale.set(b.w, 0.09, b.d);
        });
      instanced(nearGroup, boxGeo, roadMat, kept.filter((b) => b.kind === 'road'), (b) => {
        dummy.position.set(b.x, parisGroundHeight(b.x, b.z) + 0.05, b.z);
        dummy.rotation.set(0, -(b.rot || 0), 0); dummy.scale.set(b.w, 0.07, b.d);
      });
      // Furniture: boxes / cylinders / globes / trees / parked rows.
      const furnBoxMats = { 'cafe-table': cafeTableMat, bench: benchMat,
        'velib-dock': velibMat, 'bouquiniste-box': bouquinisteMat };
      for (const [kind, mat] of Object.entries(furnBoxMats))
        instanced(nearGroup, boxGeo, mat,
          streetItems.filter((b) => b.kind === kind), (b) => {
            dummy.position.set(b.x, parisGroundHeight(b.x, b.z) + 0.1, b.z);
            dummy.rotation.set(0, -(b.rot || 0), 0); dummy.scale.set(b.w, b.h, b.d);
          });
      const furnCylMats = { 'morris-column': morrisMat,
        'wallace-fountain': wallaceMat, lamp: lampPostMat };
      for (const [kind, mat] of Object.entries(furnCylMats))
        instanced(nearGroup, cylGeo, mat,
          streetItems.filter((b) => b.kind === kind), (b) => {
            dummy.position.set(b.x, parisGroundHeight(b.x, b.z) + 0.1, b.z);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(b.kind === 'lamp' ? 0.3 : b.w, b.h,
              b.kind === 'lamp' ? 0.3 : b.d);
          });
      instanced(nearGroup, sphereGeo, lampMat,
        streetItems.filter((b) => b.kind === 'lamp'), (b) => {
          dummy.position.set(b.x, parisGroundHeight(b.x, b.z) + b.h + 0.35, b.z);
          dummy.rotation.set(0, 0, 0); dummy.scale.set(0.6, 0.6, 0.6);
        }, () => 0xffe2a8);
      const trees = kept.filter((b) => b.kind === 'tree')
        .concat(streetItems.filter((b) => b.kind === 'plane-tree')
          .map((b) => ({ ...b, h: 7 })));
      instanced(nearGroup, cylGeo, trunkMat, trees, (b) => {
        dummy.position.set(b.x, parisGroundHeight(b.x, b.z), b.z);
        dummy.rotation.set(0, 0, 0); dummy.scale.set(0.42, 2.6, 0.42);
      });
      instanced(nearGroup, sphereGeo, leafMat, trees, (b) => {
        dummy.position.set(b.x, parisGroundHeight(b.x, b.z) + 2.4 + b.h * 0.32, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(3.4, b.h * 0.85, 3.4);
      });
      // Parked rows: actual models via the pool (no flat cars).
      staticParked = streetItems.filter((b) => b.kind === 'parked-car')
        .map((b) => ({ type: b.type || 'taxi', x: b.x, z: b.z,
          heading: -(b.rot || 0), len: b.d }));
      ground.position.x = Math.round(px / PARIS_CHUNK_M) * PARIS_CHUNK_M;
      ground.position.z = Math.round(pz / PARIS_CHUNK_M) * PARIS_CHUNK_M;
      rebuildSignals(px, pz);
      rebuildEntrances(px, pz);
    }
    function rebuildFar() {
      clearGroup(farGroup);
      const buildings = farItems.filter((b) => b.kind === 'building');
      for (const [list, mat] of [[buildings.filter((b) => !b.modern), haussmannMat],
        [buildings.filter((b) => b.modern), modernMat]])
        instanced(farGroup, boxGeo, mat, list, (b) => {
          dummy.position.set(b.x, parisGroundHeight(b.x, b.z) - 0.5, b.z);
          dummy.rotation.set(0, -(b.rot || 0), 0); dummy.scale.set(b.w, b.h, b.d);
        });
      instanced(farGroup, boxGeo, zincMat,
        buildings.filter((b) => !b.modern), (b) => {
          dummy.position.set(b.x, parisGroundHeight(b.x, b.z) - 0.5 + b.h, b.z);
          dummy.rotation.set(0, -(b.rot || 0), 0);
          dummy.scale.set(b.w * 0.94, 2.4, b.d * 0.8);
        });
      instanced(farGroup, boxGeo, waterMat, farItems.filter((b) => b.kind === 'water'), (b) => {
        dummy.position.set(b.x, -0.1, b.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.w, 0.14, b.d);
      });
      instanced(farGroup, boxGeo, parkMat, farItems.filter((b) => b.kind === 'park-ground'), (b) => {
        dummy.position.set(b.x, parisGroundHeight(b.x, b.z) - 0.06, b.z);
        dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, 0.1, b.d);
      });
      instanced(farGroup, boxGeo, plazaMat, farItems.filter((b) => b.kind === 'plaza'), (b) => {
        dummy.position.set(b.x, -0.02, b.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.w, 0.09, b.d);
      });
    }
    function streamChunks(px, pz) {
      const key = `${Math.floor(px / PARIS_CHUNK_M)},${Math.floor(pz / PARIS_CHUNK_M)}`;
      if (key !== chunkKey) {
        chunkKey = key;
        rebuildNear(px, pz);
        farPending = parisFarChunksAround(px, pz);
        farItems = []; farDirty = true;
      }
      if (farPending.length) {
        for (let i = 0; i < 10 && farPending.length; i++) {
          const [cx, cz] = farPending.shift();
          farItems.push(...cached(`f${cx},${cz}`, () => parisFarChunkBuildings(cx, cz)));
        }
        farDirty = true;
      }
      if (farDirty && (farPending.length === 0 || farItems.length > 900)) {
        rebuildFar(); farDirty = false;
      }
    }

    // ---- Landmarks, bridges, quais, islands (static, instanced) --
    let moulinBlades = null;
    {
      const boxes = { stone: [], stoneDark: [], glass: [], gold: [],
        white: [], red: [], green: [], dark: [], zinc: [], water: [] };
      const cyls = []; const spheres = []; const cones = [];
      const box = (mat, x, y, z, w, h, d, rot = 0) => {
        if (!boxes[mat]) boxes[mat] = [];
        boxes[mat].push({ x, y, z, w, h, d, rot });
      };
      const cyl = (x, y, z, r, h, colour, mat = null) =>
        cyls.push({ x, y, z, r, h, colour, mat });
      const sphere = (x, y, z, sx, sy, sz, colour, mat = null) =>
        spheres.push({ x, y, z, sx, sy, sz, colour, mat });
      const cone = (x, y, z, r, h, colour, rot = 0, mat = null) =>
        cones.push({ x, y, z, r, h, colour, rot, mat });
      const PALACE_MAT = { louvre: 'louvrePalace', conciergerie: 'conciergerie',
        'hotel-de-ville': 'hotelDeVille', 'palais-royal': 'palaisRoyal',
        'luxembourg-palace': 'luxembourgPalace',
        'trocadero-palais': 'palaisChaillot' };
      const DOME_MAT = { pantheon: 'pantheonDome', invalides: 'invalides',
        'pantheon-dome-note': 'sorbonne' };
      for (const L of PARIS_LANDMARKS) {
        if (L.id === 'eiffel') continue;
        const w = L.w * PARIS_HEIGHT_SCALE;
        const d = (L.d || L.w) * PARIS_HEIGHT_SCALE;
        const h = Math.max(2.5, L.h * PARIS_HEIGHT_SCALE);
        const gy = parisGroundHeight(L.x, L.z) - 0.4;
        if (L.shape === 'arch' || L.shape === 'arche') {
          const rot = -1.18;
          const rx = Math.cos(1.18); const rz = -Math.sin(1.18);
          const pierW = L.shape === 'arch' ? 7.5 : 9;
          const off = L.shape === 'arch' ? 9.75 : 16.5;
          const archMat = L.id === 'grande-arche' ? 'grandeArche' : 'arcTriomphe';
          for (const side of [-1, 1])
            box(archMat, L.x + rx * side * off, gy, L.z + rz * side * off,
              pierW, h * 0.82, d, rot);
          box(archMat, L.x, gy + h * 0.82, L.z, w, h * 0.18, d, rot);
          if (L.shape === 'arch') box('stoneDark', L.x, gy + h * 0.62, L.z, w * 0.52, h * 0.2, d * 0.4, rot);
        } else if (L.shape === 'cathedral') {
          box('notreDame', L.x, gy, L.z, w, h * 0.55, d);
          for (const side of [-1, 1]) {
            box('notreDame', L.x + side * w * 0.3, gy, L.z - d * 0.36, w * 0.34, h, d * 0.24);
            box('stoneDark', L.x + side * w * 0.3, gy + h, L.z - d * 0.36, w * 0.38, 1.4, d * 0.28);
          }
          cyl(L.x, gy + h * 0.62, L.z - d * 0.49, w * 0.16, 0.6, 0xffffff,
            LANDMARK_MATS.notreDameRose);
          cone(L.x, gy + h * 0.55, L.z + d * 0.08, 3.2, h * 0.62, 0x4a5a52);
          box('zinc', L.x, gy + h * 0.55, L.z, w * 0.8, 2.4, d * 0.9);
        } else if (L.shape === 'basilica') {
          box('sacreCoeur', L.x, gy, L.z, w, h * 0.42, d);
          sphere(L.x, gy + h * 0.42, L.z, w * 0.52, h * 0.62, w * 0.52, 0xffffff,
            LANDMARK_MATS.sacreCoeurDome);
          cyl(L.x, gy + h * 0.86, L.z, 2.2, h * 0.16, 0xffffff,
            LANDMARK_MATS.sacreCoeurDome);
          for (const side of [-1, 1])
            sphere(L.x + side * w * 0.34, gy + h * 0.4, L.z, w * 0.3, h * 0.36,
              w * 0.3, 0xffffff, LANDMARK_MATS.sacreCoeurDome);
        } else if (L.shape === 'dome' || L.shape === 'gold-dome') {
          box(DOME_MAT[L.id] || 'stone', L.x, gy, L.z, w, h * 0.34, d);
          cyl(L.x, gy + h * 0.34, L.z, w * 0.3, h * 0.2, 0xffffff, columnMat);
          sphere(L.x, gy + h * 0.5, L.z, w * 0.62, h * 0.52, w * 0.62,
            L.shape === 'gold-dome' ? 0xd8a83c : 0x9aaaba,
            L.shape === 'gold-dome' ? null : stoneMat);
          cyl(L.x, gy + h * 0.94, L.z, 1.4, h * 0.1, 0xd8a83c);
          for (let i = -3; i <= 3; i++)
            cyl(L.x + i * w * 0.13, gy, L.z - d / 2 - 1.6, 0.75, h * 0.34,
              0xffffff, columnMat);
          box('stoneDark', L.x, gy + h * 0.34, L.z - d / 2 - 1.6, w, 1.6, 4);
        } else if (L.shape === 'palace') {
          const palaceMat = PALACE_MAT[L.id] || 'stone';
          box(palaceMat, L.x, gy, L.z, w, h * 0.82, d);
          box('zinc', L.x, gy + h * 0.82, L.z, w * 0.97, h * 0.2, d * 0.82);
          for (const side of [-1, 1])
            box(palaceMat, L.x + side * w * 0.46, gy, L.z, w * 0.1, h, d * 1.04);
          box('glass', L.x, gy + h * 0.18, L.z - d / 2 - 0.15, w * 0.9, h * 0.42, 0.3);
        } else if (L.shape === 'pyramid') {
          cone(L.x, gy, L.z, w * 0.72, h, 0xffffff, Math.PI / 4,
            LANDMARK_MATS.louvrePyramidGlass);
        } else if (L.shape === 'opera') {
          box('operaFacade', L.x, gy, L.z, w, h * 0.62, d);
          sphere(L.x, gy + h * 0.6, L.z, w * 0.5, h * 0.42, w * 0.5, 0xffffff,
            LANDMARK_MATS.operaDome);
          for (const side of [-1, 1]) sphere(L.x + side * w * 0.42, gy + h * 0.72, L.z - d * 0.3, 3, 4.4, 3, 0xd8a83c);
          box('glass', L.x, gy + h * 0.14, L.z - d / 2 - 0.15, w * 0.86, h * 0.4, 0.3);
        } else if (L.shape === 'temple') {
          box('stoneDark', L.x, gy, L.z, w * 1.06, 2.2, d * 1.1);
          box('madeleine', L.x, gy + 2.2, L.z, w * 0.78, h * 0.62, d * 0.72);
          for (let i = -5; i <= 5; i++) {
            cyl(L.x + i * w * 0.09, gy + 2.2, L.z - d / 2, 0.8, h * 0.72,
              0xffffff, columnMat);
            cyl(L.x + i * w * 0.09, gy + 2.2, L.z + d / 2, 0.8, h * 0.72,
              0xffffff, columnMat);
          }
          box('madeleine', L.x, gy + 2.2 + h * 0.72, L.z, w, h * 0.16, d * 1.08);
        } else if (L.shape === 'chapel') {
          box('sainteChapelle', L.x, gy, L.z, w, h * 0.66, d);
          box('glass', L.x - w / 2 - 0.15, gy + h * 0.16, L.z, 0.3, h * 0.44, d * 0.86);
          box('glass', L.x + w / 2 + 0.15, gy + h * 0.16, L.z, 0.3, h * 0.44, d * 0.86);
          cone(L.x, gy + h * 0.66, L.z, 2.6, h * 0.5, 0x3d5a6e);
        } else if (L.shape === 'column') {
          cyl(L.x, gy, L.z, 2.1, h, 0xffffff, LANDMARK_MATS.julyColumn);
          sphere(L.x, gy + h + 1.6, L.z, 2.2, 3.4, 2.2, 0xd8a83c);
          box('stoneDark', L.x, gy, L.z, 8, 3, 8);
        } else if (L.shape === 'slab') {
          box('montparnasseTower', L.x, gy, L.z, w, h, d);
          box('montparnasseTower', L.x, gy + h * 0.06, L.z - d / 2 - 0.15,
            w * 0.92, h * 0.88, 0.3);
          cyl(L.x, gy + h, L.z, 0.35, 9, 0xb8bcc2);
        } else if (L.shape === 'moulin') {
          box('moulinRouge', L.x, gy, L.z, w, h * 0.66, d);
          box('zinc', L.x, gy + h * 0.66, L.z, w * 1.02, 2, d * 1.05);
          cyl(L.x - w * 0.32, gy, L.z - d * 0.2, 3.4, h * 1.05, 0xffffff,
            LANDMARK_MATS.moulinRouge);
          moulinBlades = new THREE.Group();
          moulinBlades.position.set(L.x - w * 0.32, gy + h * 1.02, L.z - d * 0.2 - 3.8);
          for (let i = 0; i < 4; i++) {
            const blade = new THREE.Mesh(new THREE.BoxGeometry(1.5, 11, 0.3),
              new THREE.MeshLambertMaterial({ color: 0xe8dfc8 }));
            blade.position.y = 5.5;
            const holder = new THREE.Group();
            holder.rotation.z = (i * Math.PI) / 2;
            holder.add(blade); moulinBlades.add(holder);
          }
          world.add(moulinBlades);
        } else if (L.shape === 'station') {
          box(L.id === 'gare-de-lyon' ? 'gareDeLyon' : 'gareDuNord',
            L.x, gy, L.z, w, h * 0.78, d);
          box('zinc', L.x, gy + h * 0.78, L.z, w * 0.94, h * 0.24, d * 0.8);
          box('glass', L.x, gy + h * 0.12, L.z - d / 2 - 0.15, w * 0.7, h * 0.52, 0.3);
          sphere(L.x, gy + h * 0.72, L.z - d / 2 - 0.7, 3.4, 3.4, 0.8, 0xffffff,
            LANDMARK_MATS.stationClock);
        } else if (L.shape === 'canal') {
          box('water', L.x, -0.5, L.z, w * 0.8, 0.5, d);
          box('bridge', L.x - w * 0.48, -0.4, L.z, 2.4, 1.6, d);
          box('quay', L.x + w * 0.48, -0.4, L.z, 2.4, 1.6, d);
          for (let i = -2; i <= 2; i++)
            box('green', L.x, 0, L.z + i * d * 0.18, w * 0.8, 1.1, 1.2);
        } else if (L.shape === 'obelisk') {
          box('stoneDark', L.x, 0, L.z, 6.5, 3.2, 6.5);
          cyl(L.x, 3.2, L.z, 1.15, h - 3.2, 0xffffff,
            LANDMARK_MATS.obeliskGranite);
          cone(L.x, h, L.z, 1.5, 2.2, 0xd8a83c, Math.PI / 4);
          for (const fz of [-42, 42]) {
            cyl(L.x, 0, fz, 5.4, 1.3, 0xffffff, LANDMARK_MATS.concordeFountain);
            cyl(L.x, 1.3, fz, 0.7, 3.4, 0xffffff, LANDMARK_MATS.concordeFountain);
            sphere(L.x, 5.2, fz, 3.6, 2.2, 3.6, 0xbfe0e8);
          }
        } else if (L.shape === 'guillotine') {
          // Historical scaffold, scenery only — the game itself is
          // /guillotine via the GUILLOTINE orb.
          box('plaza', L.x, 0, L.z, 8, 1.1, 6);
          for (const side of [-1, 1])
            box('guillotineScaffold', L.x + side * 1.5, 1.1, L.z, 0.42, 4.6, 0.42);
          box('guillotineScaffold', L.x, 5.5, L.z, 3.6, 0.45, 0.5);
          box('white', L.x, 4.35, L.z, 2.7, 0.95, 0.14, 0.12);
          box('guillotineScaffold', L.x, 1.1, L.z + 1.7, 0.8, 0.9, 3.4);
          cyl(L.x, 1.1, L.z - 1.7, 0.85, 0.9, 0xffffff,
            LANDMARK_MATS.guillotineScaffold);
        }
      }
      const matByKey = { stone: stoneMat, stoneDark: stoneDarkMat,
        glass: glassMat, gold: goldMat, white: whiteMat,
        red: LANDMARK_MATS.moulinRouge,
        green: greenIronMat, dark: darkMat, zinc: zincMat, water: waterMat,
        bridge: bridgeMat, quay: quayMat, plaza: plazaMat, ...LANDMARK_MATS };
      for (const [key, list] of Object.entries(boxes))
        instanced(world, boxGeo, matByKey[key], list, (b) => {
          dummy.position.set(b.x, b.y, b.z);
          dummy.rotation.set(0, b.rot || 0, 0); dummy.scale.set(b.w, b.h, b.d);
        });
      const grouped = (geo, list, place) => {
        instanced(world, geo, whiteMat, list.filter((i) => !i.mat), place,
          (i) => i.colour);
        for (const mat of new Set(list.filter((i) => i.mat).map((i) => i.mat)))
          instanced(world, geo, mat, list.filter((i) => i.mat === mat), place,
            (i) => i.colour);
      };
      grouped(cylGeo, cyls, (c) => {
        dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(c.r * 2, c.h, c.r * 2);
      });
      grouped(sphereGeo, spheres, (s) => {
        dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(s.sx, s.sy, s.sz);
      });
      grouped(coneGeo, cones, (c) => {
        dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(0, c.rot || 0, 0);
        dummy.scale.set(c.r * 2, c.h, c.r * 2);
      });

      // Bridges: segmented walkable decks + rails + piers.
      const decks = []; const rails = []; const piers = [];
      for (const b of PARIS_BRIDGES) {
        for (let i = 0; i < 9; i++) {
          const z = b.z - 64 + (i + 0.5) * (128 / 9);
          const y = parisGroundHeight(b.x, z);
          decks.push({ x: b.x, y: y - 1.15, z, w: b.width, d: 128 / 9 + 0.7 });
          for (const side of [-1, 1])
            rails.push({ x: b.x + side * (b.width / 2 - 0.4), y: y + 0.55, z });
        }
        for (const dz of [-20, 0, 20]) piers.push({ x: b.x, z: b.z + dz });
      }
      instanced(world, boxGeo, bridgeMat, decks, (d) => {
        dummy.position.set(d.x, d.y, d.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(d.w, 1.15, d.d);
      });
      instanced(world, boxGeo, greenIronMat, rails, (r) => {
        dummy.position.set(r.x, r.y, r.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.28, 0.75, 14.6);
      });
      instanced(world, cylGeo, bridgeMat, piers, (p) => {
        dummy.position.set(p.x, -2.4, p.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(5.5, 5.6, 5.5);
      });
      // Quay walls along both banks + the two islands.
      const quays = [];
      for (let i = 0; i < SEINE_POINTS.length - 1; i++) {
        const [ax, az] = SEINE_POINTS[i]; const [bx, bz] = SEINE_POINTS[i + 1];
        const len = Math.hypot(bx - ax, bz - az);
        const heading = Math.atan2(bx - ax, bz - az);
        const rx = Math.cos(heading); const rz = -Math.sin(heading);
        for (const side of [-1, 1])
          quays.push({ x: (ax + bx) / 2 + rx * side * (SEINE_HALF_WIDTH + 1.6),
            z: (az + bz) / 2 + rz * side * (SEINE_HALF_WIDTH + 1.6),
            heading, len });
      }
      instanced(world, boxGeo, quayMat, quays, (q) => {
        dummy.position.set(q.x, -2.25, q.z);
        dummy.rotation.set(0, q.heading, 0); dummy.scale.set(3.4, 2.3, q.len + 2);
      });
      for (const isl of [ILE_DE_LA_CITE, ILE_SAINT_LOUIS]) {
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.06, 2.5, 28), quayMat);
        mesh.scale.set(isl.rx, 1, isl.rz);
        mesh.position.set(isl.x, 0.75, isl.z);
        world.add(mesh);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.24, 28),
          islandMat);
        top.scale.set(isl.rx * 0.97, 1, isl.rz * 0.94);
        top.position.set(isl.x, 1.95, isl.z);
        world.add(top);
      }
      // Line 6 viaduct over the western elevated section.
      const line6 = METRO_LINES.find((l) => l.id === '6');
      const viaduct = []; const viaductCols = [];
      if (line6) {
        for (let i = 0; i < line6.stations.length - 1; i++) {
          const a = METRO_STATIONS[line6.stations[i]];
          const b = METRO_STATIONS[line6.stations[i + 1]];
          if (a.x > -350 || b.x > -350) continue;
          viaduct.push(segment(a.x, 5.1, a.z, b.x, 5.1, b.z, 6.4));
          const len = Math.hypot(b.x - a.x, b.z - a.z);
          for (let s = 14; s < len; s += 28)
            viaductCols.push({ x: a.x + (b.x - a.x) * (s / len),
              z: a.z + (b.z - a.z) * (s / len) });
        }
      }
      instanced(world, boxCenterGeo, greenIronMat, viaduct, (s) => {
        placeSegment(s); dummy.scale.set(6.4, 1.1, s.len);
      });
      instanced(world, cylGeo, greenIronMat, viaductCols, (c) => {
        dummy.position.set(c.x, 0, c.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1.1, 5.4, 1.1);
      });
    }

    // ---- Eiffel Tower lattice + floors + stair + lift cabin -----
    let eiffelBeacon = null;
    {
      const levels = [
        { y: 0, half: 37 }, { y: 34, half: 26 }, { y: 69, half: 17 },
        { y: 110, half: 10 }, { y: 140, half: 7 }, { y: 166, half: 4 },
        { y: 192, half: 1.4 },
      ];
      const iron = [];
      const corner = (lv, sx, sz) => [EIFFEL_POS.x + sx * lv.half, lv.y,
        EIFFEL_POS.z + sz * lv.half];
      for (let i = 0; i < levels.length - 1; i++) {
        const a = levels[i]; const b = levels[i + 1];
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const p = corner(a, sx, sz); const q = corner(b, sx, sz);
          iron.push(segment(p[0], p[1], p[2], q[0], q[1], q[2],
            Math.max(0.55, 2.1 - i * 0.28)));
          // Cross brace to the neighbouring leg.
          const q2 = corner(b, -sx, sz);
          iron.push(segment(p[0], p[1], p[2], q2[0], q2[1], q2[2], 0.4));
        }
        for (const [sx, sz, tx, tz] of [[-1, -1, 1, -1], [1, -1, 1, 1],
          [1, 1, -1, 1], [-1, 1, -1, -1]]) {
          const p = corner(b, sx, sz); const q = corner(b, tx, tz);
          iron.push(segment(p[0], p[1], p[2], q[0], q[1], q[2], 0.55));
        }
      }
      instanced(world, boxCenterGeo, ironMat, iron, placeSegment);
      const slabs = []; const railings = [];
      for (const floor of EIFFEL_FLOORS.slice(1)) {
        slabs.push({ x: EIFFEL_POS.x, y: floor.y - 1.1, z: EIFFEL_POS.z,
          w: floor.half * 2, d: floor.half * 2 });
        for (const side of [-1, 1]) {
          railings.push({ x: EIFFEL_POS.x + side * floor.half, y: floor.y,
            z: EIFFEL_POS.z, w: 0.22, d: floor.half * 2 });
          railings.push({ x: EIFFEL_POS.x, y: floor.y,
            z: EIFFEL_POS.z + side * floor.half, w: floor.half * 2, d: 0.22 });
        }
      }
      instanced(world, boxGeo, ironMat, slabs, (s) => {
        dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(s.w, 1.1, s.d);
      });
      instanced(world, boxGeo, ironMat, railings, (r) => {
        dummy.position.set(r.x, r.y, r.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(r.w, 1.05, r.d);
      });
      // Stair ramp in the south-east leg + lift cabin and cable.
      const stairSegs = [segment(EIFFEL_POS.x + 30, 0.4, EIFFEL_POS.z + 34,
        EIFFEL_POS.x + 12, EIFFEL_FLOORS[2].y, EIFFEL_POS.z + 12, 3.2)];
      instanced(world, boxCenterGeo, eiffelStairMat, stairSegs, (s) => {
        placeSegment(s); dummy.scale.set(3.2, 0.45, s.len);
      });
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.4, 4.6), eiffelLiftMat);
      cabin.position.set(EIFFEL_POS.x, 2.2, EIFFEL_POS.z); world.add(cabin);
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09,
        EIFFEL_FLOORS[3].y, 5), darkMat);
      cable.position.set(EIFFEL_POS.x, EIFFEL_FLOORS[3].y / 2, EIFFEL_POS.z);
      world.add(cable);
      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.7,
        EIFFEL_TIP_Y - 190, 6), ironMat);
      antenna.position.set(EIFFEL_POS.x, (EIFFEL_TIP_Y + 190) / 2, EIFFEL_POS.z);
      world.add(antenna);
      eiffelBeacon = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xffd98a, fog: false }));
      eiffelBeacon.position.set(EIFFEL_POS.x, EIFFEL_TIP_Y + 1.2, EIFFEL_POS.z);
      world.add(eiffelBeacon);
    }

    // ---- Catacombs (static underground) --------------------------
    {
      const walls = catacombsWalls();
      const floors = walls.filter((w) => w.kind === 'gallery-floor');
      instanced(catacombsGroup, boxGeo, catacombsFloorMat, floors, (f) => {
        dummy.position.set(f.x, CATACOMBS_FLOOR_Y - 0.3, f.z);
        dummy.rotation.set(0, -(f.rot || 0), 0); dummy.scale.set(f.w, 0.3, f.d);
      });
      instanced(catacombsGroup, boxGeo, quarryMat, floors, (f) => {
        dummy.position.set(f.x, CATACOMBS_FLOOR_Y + 3.35, f.z);
        dummy.rotation.set(0, -(f.rot || 0), 0); dummy.scale.set(f.w + 3, 0.5, f.d);
      });
      instanced(catacombsGroup, boxGeo, boneMat,
        walls.filter((w) => w.kind === 'bone-wall'), (w) => {
          dummy.position.set(w.x, CATACOMBS_FLOOR_Y, w.z);
          dummy.rotation.set(0, -(w.rot || 0), 0); dummy.scale.set(w.w, w.h, w.d);
        });
      instanced(catacombsGroup, boxGeo, quarryMat,
        walls.filter((w) => w.kind === 'quarry-wall'), (w) => {
          dummy.position.set(w.x, CATACOMBS_FLOOR_Y, w.z);
          dummy.rotation.set(0, -(w.rot || 0), 0); dummy.scale.set(w.w, w.h, w.d);
        });
      // Entrance + exit stair ramps and pavilions.
      const first = CATACOMBS_ROUTE[1];
      const ramps = [
        segment(CATACOMBS_ENTRANCE.x, -0.2, CATACOMBS_ENTRANCE.z,
          first.x, CATACOMBS_FLOOR_Y, first.z, 3.4),
        segment(CATACOMBS_EXIT.x, CATACOMBS_FLOOR_Y, CATACOMBS_EXIT.z,
          CATACOMBS_EXIT.x + 16, -0.2, CATACOMBS_EXIT.z + 12, 3.4),
      ];
      instanced(catacombsGroup, boxCenterGeo, quarryMat, ramps, (s) => {
        placeSegment(s); dummy.scale.set(3.4, 0.5, s.len);
      });
      const pavilions = [
        { x: CATACOMBS_ENTRANCE.x - 4.5, z: CATACOMBS_ENTRANCE.z - 2 },
        { x: CATACOMBS_ENTRANCE.x + 4.5, z: CATACOMBS_ENTRANCE.z - 2 },
        { x: CATACOMBS_EXIT.x + 12, z: CATACOMBS_EXIT.z + 16 },
        { x: CATACOMBS_EXIT.x + 20, z: CATACOMBS_EXIT.z + 8 },
      ];
      instanced(world, boxGeo, catacombsPavilionMat, pavilions, (p) => {
        dummy.position.set(p.x, 0, p.z); dummy.rotation.set(0, 0.4, 0);
        dummy.scale.set(3.4, 5.2, 3.4);
      });
      const pediment = new THREE.Mesh(new THREE.BoxGeometry(13, 1.1, 5),
        catacombsPavilionMat);
      pediment.position.set(CATACOMBS_ENTRANCE.x, 5.7, CATACOMBS_ENTRANCE.z - 2);
      world.add(pediment);
      // Sepulchral lamps glowing along the route.
      const lamps = CATACOMBS_ROUTE.filter((_, i) => i % 2 === 0);
      instanced(catacombsGroup, sphereGeo, glowMat, lamps, (p) => {
        dummy.position.set(p.x, CATACOMBS_FLOOR_Y + 2.7, p.z);
        dummy.rotation.set(0, 0, 0); dummy.scale.set(0.5, 0.5, 0.5);
      }, () => 0xffc98a);
      catacombsGroup.visible = false;
    }

    // ---- Métro station interior (nearest / locked station) -------
    let stationShown = null;
    function buildStation(layout) {
      stationShown = layout;
      clearGroup(stationGroup);
      if (!layout) return;
      const boxes = []; const tileBoxes = []; const glowBoxes = [];
      const py = layout.platformY; const my = layout.mezzY;
      const add = (u, v, y, w, d, h, colour, mat = null) =>
        boxes.push({ u, v, y, w, d, h, colour, mat });
      add(0, 0, py - 0.5, 7.6, 86, 0.5, 0xffffff, metroPlatformMat); // platform
      add(0, 3.15, py, 0.55, 86, 0.07, 0xf5c81e);
      add(0, -3.15, py, 0.55, 86, 0.07, 0xf5c81e);
      const trackY = py - 1.3;
      add(0, 5.9, trackY - 0.3, 4.8, 118, 0.3, 0xffffff, metroTrackMat);
      add(0, -5.9, trackY - 0.3, 4.8, 118, 0.3, 0xffffff, metroTrackMat);
      for (const side of [-1, 1]) for (const off of [-0.75, 0.75])
        add(off + side * 5.9, 0, trackY, 0.14, 118, 0.16, 0xb8bcc2);
      if (!layout.elevated) {
        tileBoxes.push({ u: 0, v: 8.9, y: trackY, w: 0.6, d: 118, h: 6.6 });
        tileBoxes.push({ u: 0, v: -8.9, y: trackY, w: 0.6, d: 118, h: 6.6 });
        add(0, 0, py + 4.9, 18.6, 118, 0.5, 0xffffff, metroVaultMat);
        add(0, 59, trackY, 18, 1, 6.8, 0xffffff, metroTunnelMat);
        add(0, -59, trackY, 18, 1, 6.8, 0xffffff, metroTunnelMat);
        add(-28, 9, my - 0.4, 9.4, 24, 0.4, 0xffffff, metroPlatformMat);
        tileBoxes.push({ u: -28, v: 13.9, y: my, w: 0.6, d: 24, h: 3.4 });
        add(-28, 9, my + 3.3, 9.6, 24, 0.4, 0xffffff, metroVaultMat);
      } else {
        add(0, 0, py + 4.4, 10.5, 88, 0.35, 0xffffff, metroCanopyMat);
        add(-28, 9, my - 0.4, 9.4, 24, 0.4, 0xffffff, metroPlatformMat);
        for (let u = -40; u <= 40; u += 10) {
          add(u, 4.4, py, 0.4, 0.4, 4.4, 0xffffff, metroCanopyMat);
          add(u, -4.4, py, 0.4, 0.4, 4.4, 0xffffff, metroCanopyMat);
        }
      }
      for (let u = -36; u <= 36; u += 9)
        add(u, 0, py, 0.55, 0.55, 4.4, 0xffffff, greenIronMat);
      for (const u of [-27, -9, 9, 27]) {
        add(u, 1.7, py, 0.7, 3.4, 0.55, 0xffffff, metroBenchMat);
        add(u, -1.7, py, 0.7, 3.4, 0.55, 0xffffff, metroBenchMat);
      }
      // Turnstiles: visual only, walk-through (no barriers law).
      for (let i = 0; i < 5; i++)
        add(-24, 5.6 + i * 1.6, my, 0.5, 1.7, 1.05, 0xffffff, metroTurnstileMat);
      for (const u of [-18, 0, 18])
        glowBoxes.push({ u, v: 0, y: py + 3.7, w: 0.3, d: 7, h: 0.85 });
      const placeLocal = (b) => {
        const p = layout.toWorld(b.u, b.v);
        dummy.position.set(p.x, b.y, p.z);
        dummy.rotation.set(0, layout.axis, 0);
        dummy.scale.set(b.w, b.h, b.d);
      };
      instanced(stationGroup, boxGeo, whiteMat, boxes.filter((b) => !b.mat),
        placeLocal, (b) => b.colour);
      for (const mat of new Set(boxes.filter((b) => b.mat).map((b) => b.mat)))
        instanced(stationGroup, boxGeo, mat, boxes.filter((b) => b.mat === mat),
          placeLocal, (b) => b.colour);
      instanced(stationGroup, boxGeo, metroTileMat, tileBoxes, placeLocal);
      instanced(stationGroup, boxGeo, glowMat, glowBoxes, placeLocal, () => 0xffe8c0);
      // Station name tablet + line bullets (lettering in code).
      const nameTex = canvasTex(512, 64, (g) => {
        g.fillStyle = '#173a5e'; g.fillRect(0, 0, 512, 64);
        g.strokeStyle = '#f2ead8'; g.lineWidth = 3; g.strokeRect(4, 4, 504, 56);
        g.fillStyle = '#f2ead8'; g.font = 'bold 29px system-ui, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(layout.name.toUpperCase().slice(0, 32), 256, 34);
      });
      nameTex.wrapS = nameTex.wrapT = THREE.ClampToEdgeWrapping;
      const tablet = new THREE.Mesh(new THREE.PlaneGeometry(15, 1.9),
        new THREE.MeshBasicMaterial({ map: nameTex }));
      const tp = layout.toWorld(0, layout.elevated ? -4.6 : -8.5);
      tablet.position.set(tp.x, py + 3.1, tp.z);
      tablet.rotation.y = layout.axis + Math.PI / 2;
      stationGroup.add(tablet);
      const bulletTex = canvasTex(256, 64, (g) => {
        g.fillStyle = '#181c22'; g.fillRect(0, 0, 256, 64);
        layout.lines.slice(0, 5).forEach((line, i) => {
          g.fillStyle = line.colour;
          g.beginPath(); g.arc(34 + i * 48, 32, 19, 0, Math.PI * 2); g.fill();
          g.fillStyle = line.id === '1' || line.id === '7' ? '#181c22' : '#ffffff';
          g.font = 'bold 21px system-ui, sans-serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(line.id, 34 + i * 48, 34);
        });
      });
      bulletTex.wrapS = bulletTex.wrapT = THREE.ClampToEdgeWrapping;
      const bullets = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 2.4),
        new THREE.MeshBasicMaterial({ map: bulletTex }));
      const bp = layout.toWorld(-14, layout.elevated ? 4.6 : 8.5);
      bullets.position.set(bp.x, py + 3.1, bp.z);
      bullets.rotation.y = layout.axis - Math.PI / 2;
      stationGroup.add(bullets);
    }

    // ---- Seine boats (bateau mouche) ------------------------------
    const seineRoute = (() => {
      const cum = [0];
      for (let i = 1; i < SEINE_POINTS.length; i++)
        cum.push(cum[i - 1] + Math.hypot(
          SEINE_POINTS[i][0] - SEINE_POINTS[i - 1][0],
          SEINE_POINTS[i][1] - SEINE_POINTS[i - 1][1]));
      return { cum, total: cum[cum.length - 1] };
    })();
    function seinePoint(s) {
      const clamped = Math.max(0, Math.min(seineRoute.total, s));
      let i = 1;
      while (i < seineRoute.cum.length - 1 && seineRoute.cum[i] < clamped) i++;
      const seg = Math.max(0.001, seineRoute.cum[i] - seineRoute.cum[i - 1]);
      const t = (clamped - seineRoute.cum[i - 1]) / seg;
      const [ax, az] = SEINE_POINTS[i - 1]; const [bx, bz] = SEINE_POINTS[i];
      return { x: ax + (bx - ax) * t, z: az + (bz - az) * t,
        heading: Math.atan2(bx - ax, bz - az) };
    }
    const makeBoat = () => {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.8, 26), bateauMat);
      hull.position.y = 0.9; boat.add(hull);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.2, 19), bateauMat);
      cabin.position.y = 2.9; boat.add(cabin);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.35, 20),
        glassMat);
      roof.position.y = 4.2; boat.add(roof);
      world.add(boat);
      return boat;
    };
    const boats = [makeBoat(), makeBoat()];

    // ---- Dynamic life ---------------------------------------------
    const pedMesh = dynMesh(capsuleGeo, pedMat, 96);
    const pedHeadMesh = dynMesh(sphereGeo,
      new THREE.MeshLambertMaterial({ color: 0xd8b898 }), 96);
    // Every ecosystem vehicle: Paris wraps for city types,
    // colours for the fleet (driven one gets its actual GLB).
    const vehicleMats = {};
    for (const spec of ECOSYSTEM_VEHICLES)
      vehicleMats[spec.id] = spec.id === 'taxi' ? taxiMat
        : spec.id === 'bus' ? busMat
        : spec.id === 'scooter' ? scooterMat
        : spec.id === 'truck' ? carMat
        : new THREE.MeshLambertMaterial({ color: spec.colour,
          emissive: spec.glow || 0x000000, emissiveIntensity: spec.glow ? 0.55 : 0 });
    // NO FLAT CARS: nearest traffic+parked as actual models.
    const vehiclePool = createVehicleModelPool(world, { max: 28 });
    let staticParked = [];
    const trainBody = dynMesh(boxGeo, metroTrainMat, 56);
    const trainStripe = dynMesh(boxGeo, glowMat, 56);
    const trainDoors = dynMesh(boxGeo, metroDoorsMat, 340);
    const tunnelLights = dynMesh(boxGeo, glowMat, 36);
    const trafficState = createParisTraffic();
    const pedState = createParisPedestrians();
    const metroSim = createMetroSim();
    let vehicles = updateParisTraffic(trafficState, 0.016, 0, SPAWN);
    let peds = updateParisPedestrians(pedState, 0.016, 0, SPAWN);
    const VEHICLE_STYLE = Object.fromEntries(
      VEHICLE_TYPES.map((v) => [v.type, v]));
    const trainFloorY = (train) =>
      (train.line.id === '6' && train.x < -380 ? 6.5 : METRO_PLATFORM_Y);

    // Train interior, posed around the camera while riding.
    const interior = new THREE.Group(); interior.visible = false; world.add(interior);
    {
      const cream = metroInteriorMat;
      const seatM = metroSeatMat;
      const addBox = (mat, x, y, z, w, h, d) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z); interior.add(m); return m;
      };
      addBox(metroFloorMat, 0, -0.1, 0, 2.7, 0.2, 13.5);
      addBox(cream, 0, 2.85, 0, 2.7, 0.2, 13.5);
      for (const side of [-1, 1]) {
        addBox(cream, side * 1.32, 0.5, 0, 0.12, 1, 13.5);
        addBox(cream, side * 1.32, 2.5, 0, 0.12, 0.7, 13.5);
        addBox(seatM, side * 0.95, 0.42, 0, 0.6, 0.48, 10);
        for (let i = 0; i < 4; i++)
          addBox(cream, side * 1.32, 1.6, -4.5 + i * 3, 0.12, 1.25, 0.65);
        addBox(glowMat, side * 1.25, 2.38, 0, 0.05, 0.36, 11);
      }
      for (const z of [-4, 0, 4]) {
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.035, 2.8, 6), darkMat);
        pole.position.set(0, 1.4, z); interior.add(pole);
      }
      addBox(cream, 0, 1.4, -6.75, 2.7, 2.8, 0.15);
      addBox(cream, 0, 1.4, 6.75, 2.7, 2.8, 0.15);
    }

    // ---- Player + levels ------------------------------------------
    const player = { x: SPAWN.x, y: 1.7, z: SPAWN.z, yaw: SPAWN.yaw,
      pitch: 0.02, vy: 0 };
    const horseFig = buildHorseFigure(THREE); world.add(horseFig);
    let lookDrag = null;
    const el = renderer.domElement;
    el.style.touchAction = 'none';
    const onDown = (e) => { lookDrag = { id: e.pointerId, x: e.clientX, y: e.clientY }; };
    const onMove = (e) => {
      if (!lookDrag || e.pointerId !== lookDrag.id) return;
      player.yaw -= (e.clientX - lookDrag.x) * 0.005;
      player.pitch = Math.max(-1.15, Math.min(1.15,
        player.pitch - (e.clientY - lookDrag.y) * 0.004));
      lookDrag.x = e.clientX; lookDrag.y = e.clientY;
    };
    const onUp = () => { lookDrag = null; };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    if (registerFire) registerFire((profile) => {
      const fx = -Math.sin(player.yaw); const fz = -Math.cos(player.yaw);
      let best = null; let bestD = profile.rangeM || 45;
      for (const p of peds) {
        if (p.down > 0) continue;
        const dx = p.x - player.x; const dz = p.z - player.z;
        const d = Math.hypot(dx, dz);
        if (d < bestD && (dx * fx + dz * fz) / (d || 1) > 0.86) { best = p; bestD = d; }
      }
      if (!profile.weaponClass || ['firearm','native','blaster'].includes(profile.weaponClass)) {
        const gy = parisGroundHeight(player.x, player.z);
        const dist = best ? bestD : (profile.rangeM || 45);
        const tracer = buildGoldBulletTracer(THREE,
          { x: player.x + fx * .5, y: gy + 1.45, z: player.z + fz * .5 },
          { x: player.x + fx * dist, y: gy + 1.35, z: player.z + fz * dist });
        scene.add(tracer);
        setTimeout(() => { scene.remove(tracer); tracer.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }, 220);
      }
      if (best) {
        best.hp = (best.hp === undefined ? 100 : best.hp) - (profile.damage || 20);
        best.lastHitAt = performance.now();
        if (!best.holeId) best.holeId = `paris-ped-${Math.random().toString(36).slice(2, 9)}`;
        const hpAfter = Math.max(0, best.hp);
        if (best.hp <= 0) {
          best.down = 14; best.hp = 100; best.maxHp = 100; // NPC 100 health (Merlin Dec 21)
          best.downX = best.x; best.downZ = best.z;
        }
        // Bullet contact hole in the NPC (Merlin Dec 21); their
        // health regeneration closes it (ped tick below).
        return { hit: true, damage: profile.damage || 20, hpAfter, maxHp: 100,
          targetId: best.holeId, anchor: best,
          offset: { x: 0, y: parisGroundHeight(best.x, best.z) + 1.25, z: 0.27 },
          normal: { x: -fx, y: 0, z: -fz } };
      }
      // Missed shot striking the ground leaves a world hole.
      if (player.pitch < -0.03) {
        const eyeY = player.y + parisGroundHeight(player.x, player.z);
        const tHit = (parisGroundHeight(player.x, player.z) - eyeY) / Math.sin(player.pitch);
        if (tHit > 0 && tHit < (profile.rangeM || 45)) {
          reportContactHole({ kind: 'world', weaponClass: profile.weaponClass,
            damage: profile.damage || 20, realm: 'paris',
            point: { x: player.x + fx * tHit, y: parisGroundHeight(player.x + fx * tHit, player.z + fz * tHit), z: player.z + fz * tHit },
            normal: { x: 0, y: 1, z: 0 } });
        }
      }
      return { hit: false };
    });

    let grapple = null; // universal grapple host (wired below)
    let grappleNotice = '';
    let level = 'surface'; // surface | station | riding | catacombs | eiffel
    let lockedLayout = null;
    let riding = null;
    let eiffelFloor = 0;
    let airborne = false;
    let signalAt = 0; let diagAt = 0;
    const transit = transitRef ? transitRef.current : null;
    const projSeg = (x, z, ax, az, bx, bz) => {
      const dx = bx - ax; const dz = bz - az;
      const t = Math.max(0, Math.min(1,
        ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      return { t, dist: Math.hypot(x - (ax + dx * t), z - (az + dz * t)) };
    };
    const catacombsGroundY = (x, z) => {
      const first = CATACOMBS_ROUTE[1];
      const entry = projSeg(x, z, CATACOMBS_ENTRANCE.x, CATACOMBS_ENTRANCE.z,
        first.x, first.z);
      if (entry.dist < 4.5)
        return CATACOMBS_FLOOR_Y * entry.t;
      const exit = projSeg(x, z, CATACOMBS_EXIT.x, CATACOMBS_EXIT.z,
        CATACOMBS_EXIT.x + 16, CATACOMBS_EXIT.z + 12);
      if (exit.dist < 4.5)
        return CATACOMBS_FLOOR_Y * (1 - exit.t);
      return CATACOMBS_FLOOR_Y;
    };
    const boardableTrain = () => (level === 'station' && lockedLayout
      ? metroSim.trains.find((tr) => tr.atStation === lockedLayout.name
        && tr.doorsOpen
        && Math.hypot(tr.x - player.x, tr.z - player.z) < 55) || null
      : null);
    function boardTrain(train) {
      if (grapple) grapple.release();
      const fx = Math.sin(train.heading); const fz = Math.cos(train.heading);
      const dx = player.x - train.x; const dz = player.z - train.z;
      riding = { train,
        along: Math.max(-30, Math.min(30, dx * fx + dz * fz)), lateral: 0 };
      level = 'riding';
      if (transit) transit.justBoarded = true;
    }
    function exitTrain() {
      if (!riding || !riding.train.atStation) return;
      const layout = layoutByName(riding.train.atStation) || lockedLayout;
      if (layout) {
        const p = layout.toWorld(0, 0);
        player.x = p.x; player.z = p.z; player.y = layout.platformY + 1.7;
        lockedLayout = layout;
      }
      riding = null;
      level = 'station';
    }
    const canLiftNow = () => level === 'eiffel'
      || (level === 'surface'
        && Math.hypot(player.x - EIFFEL_POS.x, player.z - EIFFEL_POS.z) < 62);
    function useLift() {
      if (!canLiftNow()) return;
      if (grapple) grapple.release();
      if (level === 'eiffel' && eiffelFloor >= EIFFEL_FLOORS.length - 1) {
        level = 'surface'; eiffelFloor = 0;
        player.x = EIFFEL_POS.x + 20; player.z = EIFFEL_POS.z + 50;
        player.y = parisGroundHeight(player.x, player.z) + 1.7;
      } else {
        eiffelFloor = level === 'eiffel' ? eiffelFloor + 1 : 1;
        level = 'eiffel';
        const floor = EIFFEL_FLOORS[eiffelFloor];
        const off = floor.half > 5 ? floor.half * 0.35 : 0;
        player.x = EIFFEL_POS.x + off; player.z = EIFFEL_POS.z + off;
        player.y = floor.y + 1.7;
      }
      airborne = false; player.vy = 0;
      if (transit) transit.justBoarded = true;
    }

    // UNIVERSAL GRAPPLE host adoption (Dec 21 2026): the
    // ControlsCore GRAPPLE orb drives this scene through the
    // shared host (lib/world/grapple-host) — 200 m exact, dual
    // tethers, kinetic pull, perch on rooftops. Surface + Eiffel
    // only; never while riding, underground, flying or mounted.
    grapple = createGrappleHost({
      world: 'paris',
      THREE, scene, camera, domElement: renderer.domElement, ropeParent: world,
      eyeHeight: 1.7,
      getWalker: () => ({ x: player.x, y: player.y - 1.7, z: player.z }),
      setWalker: (w) => {
        player.x = w.x; player.z = w.z; player.y = w.y + 1.7;
        airborne = false; player.vy = 0;
      },
      groundYAt: (x, z) => parisGroundHeight(x, z),
      collide: (x, z, y) => (y < 3 ? parisCollide({ x, z }, 0.4, surfaceSolids) : { x, z }),
      canUse: () => {
        if (driving) return '🪝 Not while driving.';
        if (riding) return '🪝 Not while riding the Métro.';
        if (level === 'station' || level === 'catacombs') return '🪝 Not underground — surface first.';
        if (modeRef.current === 'fly') return '🪝 Not while flying.';
        if (horseRef && horseRef.current.status === 'mounted') return '🪝 Not from horseback.';
        return true;
      },
      onNotice: (msg) => { grappleNotice = msg; },
    });


    // ---- Cars: grab parked, hijack traffic, spawn list, drive ----
    // Every ecosystem vehicle (Merlin Dec 21 2026) + universal
    // door cutscene: stop, reach, grab handle, pull, other arm
    // opens, sit in the driver seat. Exit is the exact reverse.
    let driving = null; let carCutscene = null; let carHeat = 0;
    let carNotice = ''; let parkedCars = [];
    // (parked models ride the same pool)
    const carGroup = new THREE.Group(); carGroup.visible = false; world.add(carGroup);
    const carBody = new THREE.Mesh(boxGeo, taxiMat); carGroup.add(carBody);
    const carCabin = new THREE.Mesh(boxGeo, darkMat); carGroup.add(carCabin);
    const carSign = new THREE.Mesh(boxGeo, glowMat);
    carSign.scale.set(0.85, 0.28, 0.4); carGroup.add(carSign);
    for (const [wx, wz] of [[-0.85, 1.45], [0.85, 1.45], [-0.85, -1.45], [0.85, -1.45]]) {
      const wheel = new THREE.Mesh(cylGeo, darkMat);
      wheel.scale.set(0.62, 0.28, 0.62); wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.32, wz); carGroup.add(wheel);
    }
    const doorPivot = new THREE.Group(); doorPivot.position.set(-0.95, 0.95, 1.15); carGroup.add(doorPivot);
    const doorMesh = new THREE.Mesh(boxGeo, taxiMat);
    doorMesh.scale.set(0.08, 0.95, 1.15); doorMesh.position.set(0, 0, -0.58); doorPivot.add(doorMesh);
    const handleMesh = new THREE.Mesh(boxGeo, glowMat);
    handleMesh.scale.set(0.06, 0.07, 0.3); handleMesh.position.set(-0.06, 0.28, -0.95); doorPivot.add(handleMesh);
    const charFig = new THREE.Group(); charFig.visible = false; world.add(charFig);
    const droneSwarm = createCharacterDroneSwarm();
    world.add(droneSwarm.group); // drones follow the character in world
    const charBody = new THREE.Mesh(capsuleGeo,
      new THREE.MeshLambertMaterial({ color: 0x3a4a6a, transparent: true, opacity: 0.62 }));
    charBody.scale.set(0.62, 1.05, 0.62); charBody.position.y = 0.95; charFig.add(charBody);
    const charHead = new THREE.Mesh(sphereGeo,
      new THREE.MeshLambertMaterial({ color: 0xd8b898, transparent: true, opacity: 0.62 }));
    charHead.scale.setScalar(0.42); charHead.position.y = 1.72; charFig.add(charHead);
    const mkArm = (sideX) => {
      const pivot = new THREE.Group(); pivot.position.set(sideX, 1.42, 0); charFig.add(pivot);
      const arm = new THREE.Mesh(capsuleGeo, charBody.material);
      arm.scale.set(0.2, 0.62, 0.2); arm.position.y = -0.34; pivot.add(arm);
      return pivot;
    };
    const armNear = mkArm(-0.36); const armOther = mkArm(0.36);
    const packMesh = new THREE.Mesh(boxGeo,
      new THREE.MeshLambertMaterial({ color: 0x243447, transparent: true, opacity: 0.62 }));
    packMesh.scale.set(0.42, 0.54, 0.18); packMesh.position.set(0, 1.12, -0.36); charFig.add(packMesh);
    // TRAVELLING CHARACTER (Merlin, Dec 21 2026): who you leave
    // Skyscraper as is who you walk as here — the roster GLB at
    // charFig's footprint, pinned to charFig's transform each
    // frame; charFig hides exactly while the model shows, and
    // stands as the native figure with no pick / while loading.
    const traveller = createTravellingEmbodiment({
      parent: world, surface: 'paris',
      procSize: { x: 0.7, y: 1.9, z: 0.7 },
    });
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
      if (grapple) grapple.release();
      const spec = ecosystemVehicle(vehicle.type);
      driving = { type: vehicle.type, x: vehicle.x, z: vehicle.z,
        heading: vehicle.heading, speed: 0, len: vehicle.len || spec.len,
        topSpeed: spec.topSpeed, colour: spec.colour, sign: !!spec.sign };
      const cons = hijackConsequence({ hadDriver, witnesses: peds.length });
      if (cons.hijack) {
        carHeat += cons.heat;
        peds.push({ x: vehicle.x + 2, z: vehicle.z, heading: vehicle.heading + 2.4,
          speed: 4.5, tone: Math.random(), hp: 100, maxHp: 100, down: 0 });
      }
      carNotice = cons.notice;
      carCutscene = { t: 0, exiting: false };
      carBody.material = vehicleMats[driving.type] || taxiMat;
      doorMesh.material = carBody.material;
      carBody.scale.set(spec.w, spec.h * 0.72, driving.len);
      carBody.position.y = 0.28 + (spec.hoverM || 0);
      carCabin.scale.set(spec.w * 0.88, spec.h * 0.34, driving.len * 0.5);
      carCabin.position.set(0, 0.28 + spec.h * 0.72 + (spec.hoverM || 0), -0.2);
      carSign.visible = driving.sign;
      carSign.position.y = 0.28 + spec.h + 0.15;
      carGroup.visible = true; charFig.visible = true;
      detachEcosystemModel(carGroup);
      carBody.visible = true; carCabin.visible = true;
      if (spec.glbUrl) {
        const wantType = driving.type;
        ensureEcosystemModel(wantType).then(() => {
          if (!driving || driving.type !== wantType) return;
          if (attachEcosystemModel(carGroup, wantType)) {
            carBody.visible = false; carCabin.visible = false;
          }
        });
      }
    }

    let raf = 0; let last = performance.now();
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const t = now / 1000;
      const inp = inputRef.current || { x: 0, y: 0 };
      const fly = modeRef.current === 'fly';
      const mounted = !fly && level === 'surface'
        && horseRef && horseRef.current.status === 'mounted';
      const zone = parisZone(player.x, player.z);
      // Guillotine torch flames flicker on the /guillotine curve.
      for (let i = 0; i < guillotineFlames.length; i++) {
        const f = torchFlicker(i, t);
        guillotineFlames[i].scale.set(f, 0.85 + f * 0.3, f);
      }

      if (transit && transit.action) {
        const action = transit.action; transit.action = null;
        if (action === 'board') {
          const train = boardableTrain();
          if (train) boardTrain(train);
        } else if (action === 'exit' && riding && riding.train.doorsOpen
          && riding.train.atStation) exitTrain();
        else if (action === 'lift') useLift();
        else if (action === 'grab' && !driving && level === 'surface' && !fly) {
          const near = nearestGrabbable();
          if (near) {
            if (near.kind === 'traffic') {
              trafficState.vehicles = trafficState.vehicles.filter((v) => v !== near.v);
              vehicles = trafficState.vehicles;
              startEntry(near.v, true); // hijack: driver inside
            } else {
              parkedCars = parkedCars.filter((v) => v !== near.v);
              startEntry(near.v, false);
            }
          }
        } else if (action.startsWith('spawn:') && !driving && level === 'surface') {
          const spec = ecosystemVehicle(action.slice(6));
          const sfx = -Math.sin(player.yaw), sfz = -Math.cos(player.yaw);
          parkedCars.push({ type: spec.id, x: player.x + sfx * 5, z: player.z + sfz * 5,
            heading: Math.atan2(sfx, sfz), len: spec.len, colour: spec.colour });
          carNotice = `${spec.label} spawned ahead — walk up and GRAB it.`;
        } else if (action === 'exit-car' && driving && !carCutscene) {
          carCutscene = { t: 0, exiting: true }; charFig.visible = true;
        } else if (action === 'skip-cutscene' && carCutscene) {
          carCutscene.t = ENTRY_DURATION_S;
        }
      }

      updateMetroSim(metroSim, dt);
      if (level === 'surface' || level === 'eiffel') {
        vehicles = updateParisTraffic(trafficState, dt, t, player);
        peds = updateParisPedestrians(pedState, dt, t, player);
        for (const p of peds) {
          if (p.hp === undefined) { p.hp = 100; p.maxHp = 100; p.down = 0; }
          if (p.down > 0) p.down -= dt;
          // NPC health regeneration (derived 2/s after 6 s) —
          // closes their bullet holes (Merlin Dec 21).
          else if (p.hp < 100 && performance.now() - (p.lastHitAt || 0) > 6000) {
            p.hp = Math.min(100, p.hp + 2 * dt);
            if (p.holeId) globalContactHoles.updateTargetHealth(p.holeId, p.hp, 100);
          }
        }
      }
      if (now - signalAt > 220) { signalAt = now; updateSignalColours(t); }

      const fx = -Math.sin(player.yaw); const fz = -Math.cos(player.yaw);
      const rx = Math.cos(player.yaw); const rz = -Math.sin(player.yaw);
      if (riding) {
        const train = riding.train;
        const yawDiff = player.yaw - train.heading;
        riding.along = Math.max(-31, Math.min(31, riding.along
          + (inp.y * -Math.cos(yawDiff) + inp.x * Math.sin(-yawDiff)) * 3.2 * dt));
        riding.lateral = Math.max(-0.85, Math.min(0.85, riding.lateral
          + (inp.x * Math.cos(yawDiff) + inp.y * Math.sin(yawDiff)) * 2.4 * dt));
        const tfx = Math.sin(train.heading); const tfz = Math.cos(train.heading);
        player.x = train.x + tfx * riding.along + tfz * riding.lateral;
        player.z = train.z + tfz * riding.along - tfx * riding.lateral;
        const floorY = trainFloorY(train);
        player.y += (floorY + 1.7 - player.y) * Math.min(1, dt * 6);
        interior.visible = true;
        const carAlong = Math.round(riding.along / 14) * 14;
        interior.position.set(train.x + tfx * carAlong, floorY,
          train.z + tfz * carAlong);
        interior.rotation.y = train.heading;
        streamChunks(player.x, player.z);
      } else {
        interior.visible = false;
        const swimming = !fly && level === 'surface'
          && isWaterZone(zone) && parisGroundHeight(player.x, player.z) === 0;
        const baseSpeed = fly ? 46
          : level === 'surface' ? horseSpeed(horseRef && horseRef.current, 8)
          : 6;
        const speed = baseSpeed * (swimming ? 0.55 : 1);
        const grappleOwns = grapple.ownsWalker();
        const delta = (grappleOwns || driving) ? { x: 0, z: 0 }
          : { x: (fx * inp.y + rx * inp.x) * speed * dt,
            z: (fz * inp.y + rz * inp.x) * speed * dt };
        const solids = level === 'station' && lockedLayout
          ? stationSolids(lockedLayout)
          : level === 'catacombs'
            ? catacombsWalls().filter((w) => w.solid)
            : surfaceSolids;
        const skipCollision = fly && player.y - parisGroundHeight(player.x, player.z) > 25;
        const next = skipCollision
          ? { x: player.x + delta.x, z: player.z + delta.z }
          : parisMove(player, delta, mounted ? 0.85 : 0.4, solids);
        player.x = next.x; player.z = next.z;

        // Level transitions.
        const stairH = eiffelStairHeight(player.x, player.z);
        if (level === 'surface' && !fly) {
          for (const layout of stationLayouts) {
            const { u, v } = layout.toLocal(player.x, player.z);
            if (Math.abs(u - layout.entranceLocal.u) < 3.2
              && Math.abs(v - layout.entranceLocal.v) < 3.2) {
              level = 'station'; lockedLayout = layout;
              if (transit) transit.justBoarded = true;
              break;
            }
          }
          if (level === 'surface') {
            const first = CATACOMBS_ROUTE[1];
            const entry = projSeg(player.x, player.z,
              CATACOMBS_ENTRANCE.x, CATACOMBS_ENTRANCE.z, first.x, first.z);
            if (entry.dist < 3.4 && entry.t > 0.04) {
              level = 'catacombs';
              if (transit) transit.justBoarded = true;
            } else if (stairH !== null && stairH > 30) {
              level = 'eiffel';
              eiffelFloor = stairH > 52 ? 2 : 1;
            }
          }
        } else if (level === 'station' && lockedLayout) {
          const { u, v } = lockedLayout.toLocal(player.x, player.z);
          if (u > lockedLayout.entranceLocal.u + 3.6 && v >= 6.5 && v <= 13.5) {
            level = 'surface'; lockedLayout = null;
          } else {
            const train = boardableTrain();
            if (train && Math.abs(v) > 3.1) boardTrain(train);
          }
        } else if (level === 'catacombs') {
          const first = CATACOMBS_ROUTE[1];
          const entry = projSeg(player.x, player.z,
            CATACOMBS_ENTRANCE.x, CATACOMBS_ENTRANCE.z, first.x, first.z);
          const exit = projSeg(player.x, player.z,
            CATACOMBS_EXIT.x, CATACOMBS_EXIT.z,
            CATACOMBS_EXIT.x + 16, CATACOMBS_EXIT.z + 12);
          if ((entry.dist < 3.6 && entry.t < 0.03)
            || (exit.dist < 3.6 && exit.t > 0.97)) level = 'surface';
        } else if (level === 'eiffel' && !fly) {
          if (stairH !== null && stairH < 2
            && !onEiffelFloor(player.x, player.z, Math.max(1, eiffelFloor))) {
            level = 'surface'; eiffelFloor = 0;
          } else if (stairH === null
            && !onEiffelFloor(player.x, player.z, eiffelFloor)) {
            level = 'surface'; airborne = true; player.vy = 0; eiffelFloor = 0;
          }
        }
        if (fly && (level === 'station' || level === 'catacombs')
          && player.y > 4) { level = 'surface'; lockedLayout = null; }

        // Ground + eye height by level.
        let groundY;
        if (level === 'station' && lockedLayout) {
          const { u, v } = lockedLayout.toLocal(player.x, player.z);
          const floor = stationFloorY(lockedLayout, u, v);
          groundY = floor !== null ? floor : lockedLayout.platformY - 1.3;
        } else if (level === 'catacombs') {
          groundY = catacombsGroundY(player.x, player.z);
        } else if (level === 'eiffel') {
          groundY = stairH !== null && !onEiffelFloor(player.x, player.z, eiffelFloor)
            ? stairH : EIFFEL_FLOORS[eiffelFloor].y;
        } else {
          groundY = parisGroundHeight(player.x, player.z);
          if (stairH !== null && player.y - 1.7 < stairH + 2.5)
            groundY = Math.max(groundY, stairH);
        }
        const eye = mounted ? HORSE_SEAT_EYE_M : swimming ? 0.95 : 1.7;
        if (fly) {
          player.y = Math.max(level === 'station' || level === 'catacombs' ? -12 : 1.2,
            Math.min(460, player.y + (inp.up || 0) * 30 * dt));
          airborne = false;
        } else if (airborne) {
          player.vy -= 22 * dt;
          player.y += player.vy * dt;
          if (player.y <= groundY + eye) {
            player.y = groundY + eye; airborne = false; player.vy = 0;
          }
        } else {
          const target = groundY + eye;
          if (target < player.y - 2.4
            && (level === 'surface' || level === 'eiffel')) {
            airborne = true; player.vy = 0;
          } else {
            player.y += (target - player.y) * Math.min(1, dt * 11);
          }
        }
        streamChunks(player.x, player.z);
      }

      // Grapple pull/perch overrides the ground snap above.
      grapple.step(dt);
      if (horseRef) updateHorseFigure(horseFig, horseRef.current,
        { x: player.x, y: parisGroundHeight(player.x, player.z), z: player.z,
          yaw: player.yaw,
          speed: mounted
            ? Math.hypot(inp.x || 0, inp.y || 0) * horseSpeed(horseRef.current, 8)
            : 0 }, dt);
      else horseFig.visible = false;
      horseFig.visible = level === 'surface';

      const underground = level === 'catacombs'
        || (level === 'station' && lockedLayout && !lockedLayout.elevated)
        || (level === 'riding' && trainFloorY(riding.train) < 0);
      scene.fog.near = underground ? 10 : 420;
      scene.fog.far = underground ? 175 : 2800;
      if (underground) {
        scene.background.setHex(0x16130e);
        scene.fog.color.setHex(0x16130e);
        stars.visible = false; moonDisc.visible = false;
        skyDayDome.visible = false; skyNightDome.visible = false;
      } else {
        // Refresh the sky ~2x/sec: real sun/moon for the walker's
        // place (Sydney fallback), DAY/NIGHT orb forces solar
        // noon/midnight through the same law.
        if (now - (frame.skyAt || 0) > 500) {
          frame.skyAt = now;
          const place = getDayNightPlace();
          const mode = skyRef ? skyRef.current : 'auto';
          const when = mode === 'day'
            ? dateMsForSolarTime(0.5, place.lat, place.lon)
            : mode === 'night'
              ? dateMsForSolarTime(0, place.lat, place.lon)
              : Date.now();
          const dn = dayNightFor(when, place.lat, place.lon);
          skyNight = dn.night;
          applyDayNightRig(
            { sunLight: sun, moonLight, hemiLight: hemi,
              fog: scene.fog, background: scene.background },
            dn.palette, dn.sunVec, dn.moon, dn.moonVec);
          // Ambient floor: Paris never goes fully dark.
          hemi.intensity = Math.max(0.32, hemi.intensity);
          starMat.opacity = dn.night * 0.9;
          skyDayMat.opacity = 1 - dn.night;
          skyNightMat.opacity = dn.night;
          skyDayDome.visible = dn.night < 0.98;
          skyNightDome.visible = dn.night > 0.02;
          stars.visible = dn.night > 0.03;
          moonDisc.visible = dn.night > 0.05 && dn.moon.altDeg > -2;
          moonDisc.position.set(
            player.x + dn.moonVec.x * 3000,
            Math.max(120, dn.moonVec.y * 3000),
            player.z + dn.moonVec.z * 3000);
          // Lamps + lit windows wake at night.
          lampMat.color.setHex(dn.night > 0.25 ? 0xffd98a : 0xcfd4d8);
          haussmannMat.emissive = haussmannMat.emissive || new THREE.Color(0);
          haussmannMat.emissive.setRGB(
            dn.night * 0.16, dn.night * 0.11, dn.night * 0.04);
          if (transit) transit.sky = {
            mode, night: dn.night, clock: dn.clock, phase: dn.phase,
          };
        }
        stars.position.set(player.x, 0, player.z);
        skyDayDome.position.set(player.x, 0, player.z);
        skyNightDome.position.set(player.x, 0, player.z);
      }
      farGroup.visible = !underground;
      underLight.intensity = underground ? 240 : 0;
      underLight.position.set(player.x, player.y + 2.4, player.z);
      const wantLayout = lockedLayout
        || stationLayouts.find((l) =>
          Math.hypot(l.x - player.x, l.z - player.z) < 175) || null;
      if ((wantLayout && wantLayout.name) !== (stationShown && stationShown.name))
        buildStation(wantLayout);
      catacombsGroup.visible = level === 'catacombs'
        || Math.hypot(player.x - CATACOMBS_ENTRANCE.x,
          player.z - CATACOMBS_ENTRANCE.z) < 320
        || Math.hypot(player.x - CATACOMBS_EXIT.x,
          player.z - CATACOMBS_EXIT.z) < 320;
      if (moulinBlades) moulinBlades.rotation.z = t * 0.65;
      if (eiffelBeacon) {
        const pulse = 1 + Math.sin(t * 2.4) * 0.35;
        eiffelBeacon.scale.set(pulse, pulse, pulse);
      }
      boats.forEach((boat, i) => {
        const span = seineRoute.total - 500;
        const phase = ((t * 6.5 + i * span * 0.53) % (span * 2)) / span;
        const s = 250 + (phase < 1 ? phase : 2 - phase) * span;
        const p = seinePoint(s);
        boat.position.set(p.x, 0.12, p.z);
        boat.rotation.y = phase < 1 ? p.heading : p.heading + Math.PI;
      });

      // Dynamic instances: pedestrians, traffic, trains.
      setDyn(pedMesh, peds, (p) => {
        const down = p.down > 0;
        const px = down ? p.downX : p.x; const pz = down ? p.downZ : p.z;
        dummy.position.set(px, parisGroundHeight(px, pz) + (down ? 0.4 : 0.95), pz);
        dummy.rotation.set(down ? Math.PI / 2 : 0, p.heading, 0);
        dummy.scale.set(1, 1, 1);
      });
      setDyn(pedHeadMesh, peds, (p) => {
        const down = p.down > 0;
        const px = down ? p.downX : p.x; const pz = down ? p.downZ : p.z;
        dummy.position.set(px, parisGroundHeight(px, pz) + (down ? 0.45 : 1.72), pz);
        dummy.rotation.set(0, 0, 0); dummy.scale.set(0.42, 0.42, 0.42);
      });
      // Parked ecosystem vehicles (spawned / left behind) + keep a
      // few grabbable near the walker.
      parkedCars = parkedCars.filter((v) =>
        Math.hypot(v.x - player.x, v.z - player.z) < 220);
      if (level === 'surface' && !driving)
        while (parkedCars.length < 5) {
          const a = Math.random() * Math.PI * 2, r = 16 + Math.random() * 55;
          const spec = pickEcosystemVehicle(Math.random, 'paris');
          parkedCars.push({ type: spec.id, x: player.x + Math.cos(a) * r,
            z: player.z + Math.sin(a) * r,
            heading: Math.round(Math.random() * 3) * Math.PI / 2,
            len: spec.len, colour: spec.colour });
        }
      vehiclePool.update(
        [...vehicles, ...parkedCars, ...staticParked], player,
        (x, z) => parisGroundHeight(x, z));
      const nearTrains = metroSim.trains
        .filter((tr) => Math.hypot(tr.x - player.x, tr.z - player.z) < 430)
        .slice(0, 10);
      if (riding && !nearTrains.includes(riding.train)) nearTrains.push(riding.train);
      const cars = [];
      for (const train of nearTrains) {
        const tfx = Math.sin(train.heading); const tfz = Math.cos(train.heading);
        for (let c = 0; c < 5; c++) {
          const along = (c - 2) * 14;
          cars.push({ train, along,
            x: train.x + tfx * along, z: train.z + tfz * along,
            y: trainFloorY(train) - 1.1 });
        }
      }
      setDyn(trainBody, cars, (car) => {
        const hide = riding && car.train === riding.train
          && Math.abs(car.along - Math.round(riding.along / 14) * 14) < 1;
        dummy.position.set(car.x, car.y, car.z);
        dummy.rotation.set(0, car.train.heading, 0);
        dummy.scale.set(hide ? 0.01 : 2.6, hide ? 0.01 : 3.4, 13.5);
      });
      setDyn(trainStripe, cars, (car) => {
        dummy.position.set(car.x, car.y + 2.85, car.z);
        dummy.rotation.set(0, car.train.heading, 0);
        dummy.scale.set(2.66, 0.4, 13.5);
      }, (car) => new THREE.Color(car.train.line.colour).getHex());
      const doors = [];
      for (const car of cars) {
        const train = car.train;
        const tfx = Math.sin(train.heading); const tfz = Math.cos(train.heading);
        for (const side of [-1, 1]) for (const off of [-4, 0, 4]) {
          const slide = train.doorsOpen ? 0.8 : 0;
          doors.push({ train, side,
            x: car.x + tfx * (off + slide) + tfz * side * 1.34,
            z: car.z + tfz * (off + slide) - tfx * side * 1.34,
            y: car.y + 0.25 });
        }
      }
      setDyn(trainDoors, doors, (d) => {
        dummy.position.set(d.x, d.y, d.z);
        dummy.rotation.set(0, d.train.heading, 0);
        dummy.scale.set(0.12, 2.4, 1.45);
      });
      const lights = [];
      if (riding && trainFloorY(riding.train) < 0 && riding.train.dwell <= 0) {
        const train = riding.train;
        const tfx = Math.sin(train.heading); const tfz = Math.cos(train.heading);
        const phase = train.s % 14;
        for (let i = 0; i < 16; i++) {
          const along = i * 14 - 90 - phase;
          for (const side of [-1, 1])
            lights.push({ x: train.x + tfx * along + tfz * side * 4.4,
              z: train.z + tfz * along - tfx * side * 4.4, heading: train.heading });
        }
      }
      setDyn(tunnelLights, lights, (l) => {
        dummy.position.set(l.x, METRO_PLATFORM_Y + 2.6, l.z);
        dummy.rotation.set(0, l.heading, 0); dummy.scale.set(0.18, 0.3, 1.8);
      }, () => 0xffe8c0);

      // Car cutscene + driving (door law, chase camera).
      let camOverride = null;
      if (carCutscene && driving) {
        carCutscene.t += dt;
        const pose = vehicleEntryPose(carCutscene.t, driving,
          { exiting: carCutscene.exiting });
        const gy = parisGroundHeight(driving.x, driving.z);
        charFig.position.set(pose.char.x, gy + pose.char.y, pose.char.z);
        charFig.rotation.y = pose.char.yaw;
        charFig.rotation.x = pose.char.lean;
        armNear.rotation.x = pose.char.reachArm;
        armOther.rotation.x = pose.char.otherArm;
        doorPivot.rotation.y = pose.doorAngle;
        carGroup.position.set(driving.x, gy, driving.z);
        carGroup.rotation.y = driving.heading;
        player.x = pose.char.x; player.z = pose.char.z; player.y = gy + 1.7;
        camOverride = { x: pose.camera.x, y: gy + pose.camera.y, z: pose.camera.z,
          lookX: pose.camera.lookX, lookY: gy + pose.camera.lookY, lookZ: pose.camera.lookZ };
        carNotice = pose.phaseLabel + ' — SKIP orb skips.';
        if (pose.done) {
          if (carCutscene.exiting) {
            parkedCars.push({ type: driving.type, x: driving.x, z: driving.z,
              heading: driving.heading, len: driving.len, colour: driving.colour });
            player.x = pose.char.x; player.z = pose.char.z;
            driving = null; carGroup.visible = false;
            carNotice = 'Out. The vehicle stays parked where you left it.';
          } else {
            carNotice = 'Driving — joystick throttle/steer, EXIT orb to get out.';
          }
          carCutscene = null; charFig.visible = false; doorPivot.rotation.y = 0;
        }
      } else if (driving) {
        const accel = inp.y * 14 - driving.speed * 0.35;
        driving.speed = Math.max(-8,
          Math.min(driving.topSpeed, driving.speed + accel * dt));
        if (Math.abs(inp.y) < 0.05) driving.speed *= Math.max(0, 1 - dt * 0.8);
        driving.heading -= inp.x * dt * 1.15 * Math.sign(driving.speed || 1)
          * Math.min(1, Math.abs(driving.speed) / 8);
        const cfx = Math.sin(driving.heading), cfz = Math.cos(driving.heading);
        const nextCar = parisMove(driving,
          { x: cfx * driving.speed * dt, z: cfz * driving.speed * dt },
          1.1, surfaceSolids);
        if (Math.hypot(nextCar.x - driving.x, nextCar.z - driving.z)
            < Math.abs(driving.speed) * dt * 0.4 && Math.abs(driving.speed) > 3)
          driving.speed *= 0.35; // bump: shed speed, no pass-through
        driving.x = nextCar.x; driving.z = nextCar.z;
        const gy = parisGroundHeight(driving.x, driving.z);
        player.x = driving.x; player.z = driving.z; player.y = gy + 1.7;
        player.yaw = Math.atan2(-cfx, -cfz);
        carGroup.position.set(driving.x, gy, driving.z);
        carGroup.rotation.y = driving.heading;
        streamChunks(player.x, player.z);
        camOverride = { x: driving.x - cfx * 9.5, y: gy + 4.2, z: driving.z - cfz * 9.5,
          lookX: driving.x + cfx * 6, lookY: gy + 1.2, lookZ: driving.z + cfz * 6 };
      }

      if (camOverride) {
        camera.position.set(camOverride.x, camOverride.y, camOverride.z);
        camera.lookAt(camOverride.lookX, camOverride.lookY, camOverride.lookZ);
      } else {
        camera.position.set(player.x, player.y, player.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = player.yaw;
        camera.rotation.x = player.pitch;
      }
      // Travelling character rides charFig's transform (third
      // person / door cutscene); hidden whenever charFig is
      // (first person, driving, riding).
      if (traveller.update({
        x: charFig.position.x, y: charFig.position.y, z: charFig.position.z,
        yaw: charFig.rotation.y,
        speed: Math.hypot(inp.x || 0, inp.y || 0) * 6,
        hidden: !charFig.visible, dt, now: now / 1000,
      })) charFig.visible = false;
      syncContactHoleMeshes(THREE, contactHoleGroup, globalContactHoles, { realm: 'paris' });
      droneSwarm.update(dt, { x: player.x, y: player.y - 1.7, z: player.z, yaw: player.yaw }); // character feet, not cutscene charFig
renderer.render(scene, camera);

      if (now - diagAt > 300) {
        diagAt = now;
        const near = nearestMetroStation(player.x, player.z);
        const boardable = boardableTrain();
        const readoutTrain = riding ? riding.train : boardable;
        const readout = readoutTrain ? {
          service: readoutTrain.line.id,
          colour: readoutTrain.line.colour,
          atStation: readoutTrain.atStation,
          nextStation: readoutTrain.nextStation,
          terminal: readoutTrain.dir > 0
            ? readoutTrain.line.stations[readoutTrain.line.stations.length - 1]
            : readoutTrain.line.stations[0],
        } : null;
        const arr = arrondissementAt(player.x, player.z);
        if (transit) {
          transit.state = {
            level, canBoard: !!boardable,
            canExit: !!(riding && riding.train.doorsOpen && riding.train.atStation),
            canLift: canLiftNow(),
            liftLabel: level === 'eiffel'
              ? (eiffelFloor >= EIFFEL_FLOORS.length - 1
                ? 'LIFT DOWN' : `LIFT · ${EIFFEL_FLOORS[eiffelFloor + 1].name.toUpperCase()}`)
              : 'LIFT · FIRST FLOOR',
            readout,
            station: lockedLayout ? lockedLayout.name
              : near ? near.station.name : null,
            arrondissement: `${arr.n}${arr.n === 1 ? 'er' : 'e'} ${arr.name}`,
            zone,
            eiffelFloor: level === 'eiffel' ? EIFFEL_FLOORS[eiffelFloor].name : null,
            catacombsFeature: level === 'catacombs'
              ? catacombsNearestFeature(player.x, player.z).name : null,
            x: player.x, z: player.z, grappleNotice,
            vehicle: { near: !driving && level === 'surface' && !!nearestGrabbable(),
              driving: !!driving, cutscene: !!carCutscene, heat: carHeat,
              notice: carNotice,
              speedKmh: driving ? Math.round(Math.abs(driving.speed) * 3.6) : 0 },
          };
        }
        window.__olympusParis = { x: player.x, y: player.y, z: player.z,
          zone, level, arrondissement: arr.n,
          solids: surfaceSolids.length, chunks: chunkKey,
          farPending: farPending.length, vehicles: vehicles.length,
          peds: peds.length, drawCalls: renderer.info.render.calls,
          nearestStation: near ? near.station.name : null,
          riding: riding ? riding.train.line.id : null,
          nextStation: readout ? readout.nextStation : null,
          eiffelFloor: level === 'eiffel' ? EIFFEL_FLOORS[eiffelFloor].name : null };
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      grapple.dispose();
      traveller.dispose();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      renderer.dispose(); mount.removeChild(el);
    };
    // Refs only: rebuilding this scene resets the player to spawn
    // (the Dec 20 snap-back glitch), so no prop identity may ever
    // retrigger the effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} aria-label="Paris 3D" />;
}
