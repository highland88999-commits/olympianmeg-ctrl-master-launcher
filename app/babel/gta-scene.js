// app/babel/gta-scene.js — Three.js GTA scene controller for BABEL.
// THE TOWER district: realistic tower + plaza + vault entrance at the base.
// Walk, drive, wanted system, missions. Vault door → /miles-vault (the vault lives on Miles' planet now).

import * as THREE from 'three';
import { createCharacterDroneSwarm } from '@/lib/drones/character-drone-swarm-three'; // drones follow the character in world (Dec 23 2026)
import { guardCanvasContext } from '../../lib/scene-context-guard.js';
import {
  generateBabelDistrict,
  buildTowerMeshes,
  buildVaultDoorMesh,
  createBabelGroundTexture,
  VAULT_DOOR,
  BABEL,
} from './babel-district.js';
import {
  buildBabelCgi,
  materialForBabelStone,
  materialForBabelGlass,
  pedestrianFor,
  BABEL_CGI,
} from './cgi.js';
import { createPlayer, updatePlayer } from '@/lib/gta/player.js';
import { createVehicle, updateVehicle, enterVehicle, exitVehicle, nearestVehicle, VEHICLE_TYPES } from '@/lib/gta/vehicle.js';
import { createVehicleEntryDriver } from '@/lib/world/vehicle-entry-host.js';
import { createWanted, commitCrime, updateWanted, updateCop, checkBusted, resetWanted } from '@/lib/gta/wanted.js';
import { createMission, updateMission, startMission, currentObjective, MISSION_STATE, BABEL_MISSIONS } from '@/lib/gta/missions.js';
import { createInput } from '@/lib/gta/input.js';
// UNIVERSAL COMBAT (Merlin, Dec 15, 2026 19:43): pedestrian damage
// + vehicle ram, speed-scaled, through the one combat core (Mega
// City pattern). Kills arrive in the Land of the Dead; hits raise
// wanted heat (hitPedestrian was already in the crime table).
import { combatConeRad, vehicleRamDamage } from '@/lib/combat/core.js';
import { goldBulletMaterial } from '@/lib/combat/projectile-wraps.js';
import { recordSoulArrival } from '@/lib/land-of-the-dead/souls.js';
import { easeCamYaw, shouldEaseCam, GTA_LOOK_HOLD_MS } from '@/lib/gta/camera.js';
import { findClearSpot, buildColliders } from '@/lib/gta/collisions.js';
import { ChunkRing } from '@/lib/infinite/streaming.js';
import { generateBabelBlock, blocksInChunk, isHomeBlock } from '@/lib/gta/blocks.js';
import { chunkGroundMesh, createBabelGroundTileTexture } from '@/lib/gta/streaming.js';
import { createWalkerEmbodiment, capsuleProcSize } from '@/lib/gta/walker-embodiment.js';
import { buildVehicleMesh, buildCopMesh, copFlashAt, materialForFacade } from '@/lib/gta/city-cgi.js';

function mulberry32(seed) {
  let s = seed >>> 0;
  return function () {
    s |= 0; s = (s + 0x6D2B79F5) | 0;
    let z = Math.imul(s ^ (s >>> 15), 1 | s);
    z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGTAScene(canvas, opts = {}) {
  const onEvent = opts.onEvent || (() => {});

  // Renderer
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  // Context-loss guard (Dec 12 treatment — Mega City and Truman
  // already had it; Babel district was the one GTA scene missing it).
  const contextGuard = guardCanvasContext(canvas, { label: 'BABEL' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Scene + camera. No flat background colour any more — the CGI
  // sky dome (app/babel/cgi.js) is the sky; fog still blends the
  // far district into the horizon.
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x87ceeb, 120, 600);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1500);

  // Lights
  const sun = new THREE.DirectionalLight(0xffffff, 1.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -120; sun.shadow.camera.right = 120;
  sun.shadow.camera.top = 120; sun.shadow.camera.bottom = -120;
  sun.shadow.camera.far = 600;
  scene.add(sun);
  scene.add(sun.target); // shadow frustum follows the player (see updateTimeOfDay)
  scene.add(new THREE.HemisphereLight(0xbdd7ff, 0x3a3f45, 0.6));

  // District
  const district = generateBabelDistrict(2026);

  // Ground
  const groundTex = createBabelGroundTexture();
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(BABEL.size, BABEL.size),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.9 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // THE TOWER — textured stone with gold veining + streaked glass
  // (app/babel/cgi.js). The streetlight bulb material rides on the
  // group so the scene can drive it brighter at night.
  const towerGroup = buildTowerMeshes(scene, {
    stone: materialForBabelStone(),
    glass: materialForBabelGlass(),
  });
  const streetlightBulbMat = towerGroup.userData.streetlightBulbMat || null;

  // Vault door at the base
  buildVaultDoorMesh(scene);

  // CGI sky + life (app/babel/cgi.js): gradient dome with Babel's
  // gold horizon, one golden sun, clouds, stars, gold dust, ring-road
  // traffic, plaza pedestrians. No new real lights.
  const cgi = buildBabelCgi(THREE);
  scene.add(cgi.group);
  // The sky pieces ride the player (dome + sun + stars + clouds);
  // the traffic, pedestrians and motes stay home — they live on the
  // district's own streets, and the motes already follow the player
  // inside cgi.update. The sun sprite's position is reset by
  // cgi.update every frame, so its player offset is applied after
  // each update (see the loop).
  const babelDome = cgi.group.getObjectByName('babel-sky-dome');
  const babelSun = cgi.group.getObjectByName('babel-sun');
  const babelStars = cgi.group.getObjectByName('babel-stars');
  const babelClouds = cgi.group.getObjectByName('babel-clouds');
  // Plaza pedestrian meshes live inside the CGI group (named +
  // indexed there); collect them so combat can hide the downed.
  const pedestrianMeshes = [];
  cgi.group.traverse((o) => {
    if (o.name === 'babel-pedestrian') pedestrianMeshes[o.userData.pedestrianIndex] = o;
  });
  // Pedestrian combat state (universal ATTACK orb, Mega City
  // pattern): 60 hp, down 20 s, then back on their feet with full
  // health (the operator keeps walking them; mesh hides while down).
  const pedState = new Map();
  const pedHp = (i) => {
    let st = pedState.get(i);
    if (!st) { st = { hp: 60, downUntil: 0, lastRamAt: 0 }; pedState.set(i, st); }
    return st;
  };
  // Shot tracer: a thin additive bolt, fades in ~160 ms.
  // Gun shot: reflective metallic-gold bullet slug (stretched tracer).
  const tracer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 1, 12, 1, false),
    goldBulletMaterial(THREE, { transparent: true, opacity: 0 }),
  );
  tracer.visible = false;
  scene.add(tracer);
  let tracerUntil = 0;
  function showTracer(x1, z1, x2, z2) {
    const len = Math.max(0.1, Math.hypot(x2 - x1, z2 - z1));
    tracer.position.set((x1 + x2) / 2, 1.35, (z1 + z2) / 2);
    tracer.scale.set(1, len, 1);
    tracer.rotation.set(Math.PI / 2, 0, 0);
    tracer.rotation.y = Math.atan2(x2 - x1, z2 - z1);
    tracer.material.opacity = 0.95;
    tracer.visible = true;
    tracerUntil = performance.now() + 160;
  }
  function damagePedestrian(i, damage, nowSec) {
    const st = pedHp(i);
    if (nowSec < st.downUntil) return { hit: false, killed: false };
    st.hp -= damage;
    commitCrime(wanted, 'hitPedestrian', nowSec);
    if (st.hp <= 0) {
      st.hp = 60;
      st.downUntil = nowSec + 20;
      try {
        recordSoulArrival({
          kind: 'creature', name: 'Plaza pedestrian', origin: 'babel', diedAt: Date.now(),
        });
      } catch { /* a soul record never breaks a hit */ }
      return { hit: true, killed: true };
    }
    return { hit: true, killed: false };
  }


  // Surrounding buildings (instanced) — shared CGI facade: lit
  // windows at night via the emissive map, no new lights. The old
  // flat material is gone; instance colours still tint.
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const buildMat = materialForFacade('slab', 2026);
  const buildMesh = new THREE.InstancedMesh(boxGeo, buildMat, district.buildings.length);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  district.buildings.forEach((b, i) => {
    dummy.position.set(b.x, b.h / 2, b.z);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.updateMatrix();
    buildMesh.setMatrixAt(i, dummy.matrix);
    col.setHex(b.color);
    buildMesh.setColorAt(i, col);
  });
  buildMesh.castShadow = true;
  buildMesh.receiveShadow = true;
  scene.add(buildMesh);

  // ---- ENDLESS (Wave 4, Nov 18, 2026): no edge, no wall, no turn-back.
  // The home district above is byte-identical. Beyond ±300 m the
  // ground streams in 64 m chunks around the player (same road grid,
  // tiled every 44 m — the tile aligns with the home painter's grid),
  // and the blocks keep growing from the block-local generator
  // (lib/gta/blocks.js — same plaza skip, same height law). The
  // tower, the plaza, the vault door, the traffic and the pedestrians
  // stay home-region features; the outskirts are open streets.
  const groundTileTex = createBabelGroundTileTexture();
  const groundTileMat = new THREE.MeshStandardMaterial({ map: groundTileTex, roughness: 0.9 });
  const streamGroup = new THREE.Group();
  scene.add(streamGroup);
  let activeColliders = district.colliders.slice();
  function rebuildColliders() {
    activeColliders = district.colliders.slice();
    for (const v of streamRing.loaded.values()) activeColliders.push(...v.colliders);
  }
  const streamRing = new ChunkRing({
    radius: 3, budget: 2,
    onLoad: (key, cx, cz) => {
      const group = new THREE.Group();
      group.add(chunkGroundMesh(cx, cz, groundTileMat, 44, -300, -300, -0.02));
      const buildings = [];
      for (const { bx, bz } of blocksInChunk(cx, cz, { blockSize: 44, homeHalf: 300 })) {
        if (isHomeBlock(bx, bz, 300)) continue;
        buildings.push(...generateBabelBlock(bx, bz, {
          seed: 2026, blockSize: 44, roadWidth: 14, plazaRadius: BABEL.plazaRadius,
        }).buildings);
      }
      if (buildings.length) {
        const dummy = new THREE.Object3D();
        const col = new THREE.Color();
        const mesh = new THREE.InstancedMesh(boxGeo, buildMat, buildings.length);
        buildings.forEach((b, i) => {
          dummy.position.set(b.x, b.h / 2, b.z);
          dummy.scale.set(b.w, b.h, b.d);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          col.setHex(b.color);
          mesh.setColorAt(i, col);
        });
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
      streamGroup.add(group);
      return { group, colliders: buildColliders(buildings) };
    },
    onDrop: (key, value) => {
      if (!value) return;
      streamGroup.remove(value.group);
      value.group.traverse((o) => {
        if (!o.isMesh) return;
        if (o.name === 'endless-ground') o.geometry.dispose();
        else if (o.isInstancedMesh) o.dispose();
      });
    },
  });
  streamRing.update(0, 80);
  rebuildColliders();

  // Player — spawn on the plaza, facing the tower
  const spawn = findClearSpot(0, 80, district.colliders, 2);
  const player = createPlayer(spawn.x, spawn.z);
  // DOOR CUTSCENE adoption (Merlin Dec 21 2026, every realm):
  // E at a car runs the universal entry law (stop, reach, grab
  // handle, pull, other arm opens, sit driver seat; exit exact
  // reverse) via lib/world/vehicle-entry-host. E again SKIPs.
  // inVehicle flips only when the cutscene completes.
  const entry = createVehicleEntryDriver({
    THREE,
    onEvent: (e) => {
      if (e.type === 'entry_phase') {
        onEvent({ type: 'entry_phase', phase: e.phase, label: e.label, exiting: e.exiting });
      } else if (e.type === 'entered') {
        enterVehicle(player, e.vehicle);
        commitCrime(wanted, 'stealCar', performance.now() / 1000);
        onEvent({ type: 'enter_vehicle', wanted: wanted.stars });
      } else if (e.type === 'exited') {
        const stand = { x: player.x, z: player.z, heading: player.heading };
        exitVehicle(player);
        player.x = stand.x; player.z = stand.z; player.heading = stand.heading;
        onEvent({ type: 'exit_vehicle' });
      }
    },
  });
  const playerMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.5, 1.0, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0xd4a24e, roughness: 0.6 })
  );
  playerMesh.castShadow = true;
  scene.add(playerMesh);
  const droneSwarm = createCharacterDroneSwarm();
  scene.add(droneSwarm.group); // drones follow the character in world

  // Wave 1 (characters everywhere): the walker IS your character —
  // shared adapter (lib/gta/walker-embodiment.js); the capsule
  // stays as the native fallback until the model is ready.
  const walker = createWalkerEmbodiment({
    scene, surface: 'babel', procSize: capsuleProcSize(0.5, 1.0),
  });

  // Vehicles (parked around the district)
  const vehicles = [];
  const vehicleMeshes = new Map();
  const rand = mulberry32(99);
  const vTypes = Object.keys(VEHICLE_TYPES);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const x = Math.cos(angle) * (100 + rand() * 120);
    const z = Math.sin(angle) * (100 + rand() * 120);
    const spot = findClearSpot(x, z, district.colliders, 3);
    const type = vTypes[Math.floor(rand() * vTypes.length)];
    const v = createVehicle(type, spot.x, spot.z, rand() * Math.PI * 2);
    vehicles.push(v);

    // Parked car: shared CGI builder (wheels, glass, lights).
    const carGroup = buildVehicleMesh(type, [0x8a6a2f, 0x2a2d38, 0xd4a24e, 0x4a5568, 0x1a1a1a][i % 5]);
    carGroup.position.set(v.x, 0, v.z);
    carGroup.rotation.y = v.heading;
    scene.add(carGroup);
    vehicleMeshes.set(v, carGroup);
  }

  // Police cars
  const cops = [];
  const copMeshes = new Map();
  for (let i = 0; i < 2; i++) {
    const cop = { x: 120 + i * 60, z: -100, heading: 0, speed: 0, vx: 0, vz: 0, radius: 1.6 };
    cops.push(cop);
    const g = buildCopMesh();
    g.position.set(cop.x, 0, cop.z);
    g.visible = false;
    scene.add(g);
    copMeshes.set(cop, g);
  }

  // Wanted + missions
  const wanted = createWanted();
  const missions = BABEL_MISSIONS.map(m => createMission(m.id, m));
  let activeMission = null;
  const bustTimer = { t: 0 };
  let money = 0;

  // Input
  const input = createInput();
  input.attach();

  // Camera
  let camYaw = Math.PI, camPitch = 0.35, camDist = 9; // start facing the tower
  let lookHoldUntil = 0; // manual-look hold for the ease-back law

  // Day/night — the scene's own 10-minute cycle, unchanged.
  // dayness / sunDir are shared with the CGI layer (dome tint, sun
  // sprite, stars, motes, window glow) via the per-frame update.
  let timeOfDay = 0.5;
  let dayness = 1;
  let sunDir = { x: 0, y: 1, z: 0 };

  function updateTimeOfDay(dt) {
    timeOfDay = (timeOfDay + dt / 600) % 1;
    const sunAngle = timeOfDay * Math.PI * 2;
    // The sun + its shadow frustum follow the player, so the light
    // stays overhead wherever the endless district runs to.
    sun.position.set(
      player.x + Math.cos(sunAngle) * 250,
      Math.sin(sunAngle) * 180 + 60,
      player.z + 120
    );
    sun.target.position.set(player.x, 0, player.z);
    sun.target.updateMatrixWorld();
    const len = Math.hypot(sun.position.x, sun.position.y, sun.position.z);
    sunDir = {
      x: sun.position.x / len,
      y: sun.position.y / len,
      z: sun.position.z / len,
    };
    dayness = Math.max(0, Math.sin(sunAngle));
    sun.intensity = 0.2 + dayness * 1.0;
    // Facade windows glow after dark (emissive only, no new lights).
    buildMat.emissiveIntensity = 0.05 + (1 - dayness) * 1.15;
    // Plaza streetlight bulbs brighten at night (emissive only).
    if (streetlightBulbMat) streetlightBulbMat.emissiveIntensity = 0.5 + (1 - dayness) * 1.3;
    // Fog blends the far district into the horizon. The sky itself
    // is the CGI dome now — no flat scene.background any more.
    const skyColor = new THREE.Color().lerpColors(
      new THREE.Color(0x0a0a20),
      new THREE.Color(0x87ceeb),
      dayness
    );
    scene.fog.color = skyColor;
  }

  // Vault door proximity check
  function nearVaultDoor() {
    const dx = player.x - VAULT_DOOR.x;
    const dz = player.z - VAULT_DOOR.z;
    return Math.sqrt(dx * dx + dz * dz) < VAULT_DOOR.promptRadius;
  }

  let lastT = performance.now();
  let raf = 0;

  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (contextGuard.isLost()) return; // frozen while the context is gone
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    const inp = input.update();
    updateTimeOfDay(dt);

    // CGI sky + life on the wall clock (Date.now, not the rAF
    // timestamp — the operators are pure functions of the device
    // clock, so every phone shows the same street at the same time).
    cgi.update(Date.now(), { player, dayness, sunDir, parked: vehicles, dt });
    // A plaza pedestrian put down by combat/ram hides until they
    // recover (cgi.update just placed them on the ring).
    for (let i = 0; i < pedestrianMeshes.length; i++) {
      const st = pedState.get(i);
      if (pedestrianMeshes[i]) {
        pedestrianMeshes[i].visible = !(st && Date.now() / 1000 < st.downUntil);
      }
    }
    if (tracer.visible && performance.now() > tracerUntil) tracer.visible = false;
    // VEHICLE RAM: hitting a pedestrian with a vehicle damages
    // them, speed-scaled, per-pedestrian cooldown (no shredding).
    if (player.inVehicle) {
      const ramDamage = vehicleRamDamage(Math.abs(player.inVehicle.speed || 0));
      if (ramDamage) {
        const nowSec = Date.now() / 1000;
        const nowMsRam = performance.now();
        for (let i = 0; i < BABEL_CGI.pedestrianCount; i++) {
          const st = pedHp(i);
          if (nowSec < st.downUntil || nowMsRam - st.lastRamAt < 900) continue;
          const spec = pedestrianFor(i, Date.now());
          if (Math.hypot(spec.x - player.x, spec.z - player.z) <= 2.6) {
            st.lastRamAt = nowMsRam;
            const res = damagePedestrian(i, ramDamage, nowSec);
            if (res.hit) {
              showTracer(player.x, player.z, spec.x, spec.z);
              onEvent({ type: 'pedestrian_hit', damage: ramDamage, killed: res.killed, ram: true });
            }
          }
        }
      }
    }

    // Endless ground + sky follow the player (the sun sprite is
    // re-placed by cgi.update above, so its offset lands after it).
    const ringRes = streamRing.update(player.x, player.z);
    if (ringRes.built > 0 || ringRes.dropped > 0) rebuildColliders();
    if (babelDome) babelDome.position.set(player.x, 0, player.z);
    if (babelStars) babelStars.position.set(player.x, 0, player.z);
    if (babelClouds) babelClouds.position.set(player.x, 0, player.z);
    if (babelSun) { babelSun.position.x += player.x; babelSun.position.z += player.z; }

    // E: enter/exit vehicle (door cutscene; E again SKIPs), or
    // open the vault door
    if (inp.action && entry.active()) {
      entry.skip();
      inp.action = false;
      input.keys['KeyE'] = false;
    } else if (inp.action) {
      if (player.inVehicle) {
        entry.startExit(player.inVehicle, vehicleMeshes.get(player.inVehicle));
      } else if (nearVaultDoor()) {
        // The vault door — routes to the real Miles' vault page
        onEvent({ type: 'vault_enter' });
      } else {
        const v = nearestVehicle(player.x, player.z, vehicles);
        if (v) entry.startEnter(v, vehicleMeshes.get(v));
      }
      inp.action = false;
      input.keys['KeyE'] = false;
    }

    // Vault prompt hint (on foot, near door)
    const vaultNear = !player.inVehicle && nearVaultDoor();

    if (entry.active()) {
      // Door cutscene poses the player below; no walk/drive.
    } else if (player.inVehicle) {
      const v = player.inVehicle;
      const res = updateVehicle(v, inp, activeColliders, dt);
      player.x = v.x; player.z = v.z;
      if (res.crashed && res.impact > 15) {
        commitCrime(wanted, 'recklessDriving', now / 1000);
      }
      const mesh = vehicleMeshes.get(v);
      if (mesh) {
        mesh.position.set(v.x, 0, v.z);
        mesh.rotation.y = v.heading;
      }
    } else {
      updatePlayer(player, inp, camYaw, activeColliders, dt);
    }

    // Camera ease-back (universal controls): centred behind the
    // direction of travel once a manual look is released.
    if (shouldEaseCam({
      moveY: inp.moveY, inVehicle: !!player.inVehicle,
      vehicleSpeed: player.inVehicle ? player.inVehicle.speed : 0,
      playerSpeed: Math.hypot(player.vx, player.vz),
      now, holdUntil: lookHoldUntil,
    })) {
      camYaw = easeCamYaw(camYaw,
        player.inVehicle ? player.inVehicle.heading : player.heading, dt);
    }

    const entryOwned = entry.step(dt, player, camera);
    // Player mesh (hidden whenever the embodied character stands in)
    playerMesh.position.set(player.x, player.y + 1.0, player.z);
    playerMesh.rotation.y = player.heading;
    playerMesh.visible = !walker.update(player, dt, now / 1000, {});

    // Camera follow (the door cutscene frames the door side)
    if (!entryOwned) {
      const targetX = player.x, targetZ = player.z;
      const px = targetX - Math.sin(camYaw) * Math.cos(camPitch) * camDist;
      const pz = targetZ - Math.cos(camYaw) * Math.cos(camPitch) * camDist;
      const py = 2 + Math.sin(camPitch) * camDist;
      camera.position.lerp(new THREE.Vector3(px, py, pz), 0.15);
      camera.lookAt(targetX, 1.5, targetZ);
    }

    // Wanted + cops
    const seen = cops.some(c => {
      const dx = player.x - c.x, dz = player.z - c.z;
      return Math.sqrt(dx * dx + dz * dz) < 80;
    });
    updateWanted(wanted, dt, now / 1000, seen && wanted.stars > 0);

    cops.forEach((cop, i) => {
      const mesh = copMeshes.get(cop);
      const active = wanted.stars > 0 && i < Math.min(2, wanted.stars);
      mesh.visible = active;
      if (active) {
        const dx = player.x - cop.x, dz = player.z - cop.z;
        if (Math.sqrt(dx * dx + dz * dz) > 200) {
          cop.x = player.x + (Math.random() - 0.5) * 120;
          cop.z = player.z + (Math.random() - 0.5) * 120;
        }
        updateCop(cop, player.x, player.z, wanted.stars, activeColliders, dt);
        mesh.position.set(cop.x, 0, cop.z);
        mesh.rotation.y = cop.heading;
        const flash = copFlashAt(now);
        mesh.userData.lightbar.red.emissiveIntensity = flash === 'red' ? 2.4 : 0.15;
        mesh.userData.lightbar.blue.emissiveIntensity = flash === 'blue' ? 2.4 : 0.15;
      }
    });

    // Busted?
    const pSpeed = player.inVehicle ? Math.abs(player.inVehicle.speed) : Math.sqrt(player.vx ** 2 + player.vz ** 2);
    if (checkBusted(cops.filter((_, i) => i < wanted.stars), player.x, player.z, pSpeed, dt, bustTimer)) {
      // Respawn on the plaza, clear wanted
      player.x = 0; player.z = 80;
      entry.cancel();
      if (player.inVehicle) exitVehicle(player);
      resetWanted(wanted);
      money = Math.max(0, money - 50);
      onEvent({ type: 'busted', money });
    }

    // Missions
    if (activeMission) {
      const events = updateMission(activeMission, {
        playerX: player.x, playerZ: player.z,
        inVehicle: !!player.inVehicle,
        collected: new Set(),
      }, dt);
      for (const e of events) {
        if (e.type === 'mission_complete') {
          money += e.reward;
          onEvent({ type: 'mission_complete', mission: activeMission, reward: e.reward, money });
          activeMission = null;
        } else if (e.type === 'mission_failed') {
          onEvent({ type: 'mission_failed', mission: activeMission, reason: e.reason });
          activeMission = null;
        } else {
          onEvent({ type: 'objective_complete', objective: e.objective });
        }
      }
    }

    droneSwarm.update(dt, player.inVehicle ? null : { x: player.x, y: 0, z: player.z, yaw: player.heading });
renderer.render(scene, camera);

    // HUD sync
    onEvent({
      type: 'hud',
      player: { x: player.x, z: player.z, vx: player.vx, vz: player.vz, health: player.health, inVehicle: !!player.inVehicle },
      vehicle: player.inVehicle ? { speed: player.inVehicle.speed } : null,
      wanted: wanted.stars,
      money,
      mission: activeMission,
      missionMarker: activeMission ? currentObjective(activeMission) : null,
      vehicles: vehicles.filter(v => !v.driver),
      cops: cops.filter((_, i) => i < wanted.stars),
      vaultNear,
    });
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  return {
    start() {
      resize();
      window.addEventListener('resize', resize);
      lastT = performance.now();
      raf = requestAnimationFrame(loop);
    },
    destroy() {
      contextGuard.dispose();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      input.detach();
      walker.dispose();
      cgi.dispose();
      streamRing.disposeAll();
      groundTileTex.dispose();
      groundTileMat.dispose();
      renderer.dispose();
    },
    setCamYaw(yaw) { camYaw = yaw; lookHoldUntil = performance.now() + GTA_LOOK_HOLD_MS; },
    setCamPitch(pitch) { camPitch = Math.max(0.1, Math.min(1.2, pitch)); },
    getCamYaw() { return camYaw; },
    getCamPitch() { return camPitch; },
    // Persistence pose (Dec 12 treatment): where the player stands
    // + where the camera looks. setPose is the restore / BASE path —
    // it steps out of any vehicle first, never traps the player.
    getPose() { return { x: player.x, y: 0, z: player.z, yaw: camYaw, pitch: 0 }; },
    setPose(pose) {
      if (!pose || !Number.isFinite(pose.x) || !Number.isFinite(pose.z)) return;
      entry.cancel();
      if (player.inVehicle) exitVehicle(player);
      player.x = pose.x; player.z = pose.z; player.y = 0;
      player.vx = 0; player.vz = 0;
      if (Number.isFinite(pose.yaw)) {
        camYaw = pose.yaw;
        player.heading = pose.yaw + Math.PI;
      }
      lookHoldUntil = performance.now() + GTA_LOOK_HOLD_MS;
    },
    getSpawn() { return { x: spawn.x, y: 0, z: spawn.z, yaw: Math.PI, pitch: 0 }; },
    startMission(id) {
      const m = missions.find(x => x.id === id);
      if (m && m.state !== 'active') {
        startMission(m);
        activeMission = m;
        onEvent({ type: 'mission_start', mission: m });
      }
    },
    getMissions() { return missions; },
    // UNIVERSAL COMBAT fire: hooked to the equipped weapon profile
    // (range/cone/damage); nearest pedestrian in the cone takes
    // it, honest tracer miss otherwise. On foot only.
    combatFire(profile, aiming) {
      if (player.inVehicle) return { hit: false };
      const nowSec = Date.now() / 1000;
      const fx = Math.sin(camYaw);
      const fz = Math.cos(camYaw);
      const range = profile ? profile.range : 45;
      const cone = profile ? combatConeRad(profile, aiming) : 0.21;
      const cosCone = Math.cos(cone);
      let best = null;
      for (let i = 0; i < BABEL_CGI.pedestrianCount; i++) {
        const st = pedState.get(i);
        if (st && nowSec < st.downUntil) continue;
        const spec = pedestrianFor(i, Date.now());
        const dx = spec.x - player.x;
        const dz = spec.z - player.z;
        const d = Math.hypot(dx, dz);
        if (d > range || d <= 0.01) continue;
        if ((dx * fx + dz * fz) / d < cosCone) continue;
        if (!best || d < best.d) best = { i, d, x: spec.x, z: spec.z };
      }
      if (!best) {
        const missRange = profile && profile.hand === 'melee' ? 2.4 : Math.min(range, 24);
        showTracer(player.x, player.z, player.x + fx * missRange, player.z + fz * missRange);
        return { hit: false };
      }
      showTracer(player.x, player.z, best.x, best.z);
      const res = damagePedestrian(best.i, profile ? profile.damage : 20, nowSec);
      if (res.hit) {
        onEvent({ type: 'pedestrian_hit', damage: profile ? profile.damage : 20, killed: res.killed, ram: false });
      }
      return res;
    },
    setWalkerCharacter(id) { walker.setCharacter(id); },
    getWalkerCharacter() { return walker.characterId(); },
    input,
  };
}
