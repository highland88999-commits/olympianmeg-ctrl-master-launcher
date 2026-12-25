// app/argo/page.jsx — ARGON (Merlin, Dec 24 2026): a fresh
// combined 3D world at the Argo link, pulling the Argo logic in
// and stretching it. Every city Olympus has built stands on one
// wide landmass, blended by the lands between them, creatures
// roaming those lands. Trips are significantly longer so
// space-pirate fights have room to happen — long crossings meet
// raid wave after raid wave.
//
// Transport ships are BIG ones carrying cargo city to city. The
// smaller gunships carry a vehicle gun with unlimited ship
// ammunition and free-sail the open-world PvP lobby: anyone can
// mess around in here, shoot other ships, and mess with other
// players' routes — a hit slows a ship and knocks it off line.
//
// Fall and you die, respawn back where you were, lose 10 souls.
// No souls? You owe Olympus. Negative balances, funny and
// friendly, costing nothing real.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ARGON_CITIES, ARGO_CAUSEWAYS, ARGO_CREATURES, FIGHT_LAW,
  SHIP_CLASSES, SHIP_GUN, NPC_TRAFFIC, NPC_HULL,
  ARGON_LOBBY_CHANNEL, ROUTE_HIT_LAW,
  argonCityByKey, routeDistanceM, voyageSeconds,
  raidWavesForVoyage, cargoSoulPay, applyArgonCargoPay,
  pirateCrewForVoyage, applyFallToSouls, soulDebtLine,
} from '@/lib/argon/world';
import { CHARACTERS } from '@/lib/characters/roster';
import { supabase } from '@/lib/supabase';

const SOULS_KEY = 'argo-souls-v1';
const SEA_WRAP = '/textures/ocean/ocean.jpg';
const SKY_WRAP = '/textures/battleship/battleship-ocean-skybox.jpg';
const HULL_WRAP = '/textures/worlds-water-nature/abyssal-voyage-panel.jpg';

function characterName(id) {
  const c = CHARACTERS.find((x) => x.id === id);
  return c ? c.name : id;
}

function loadSouls() {
  try {
    const raw = window.localStorage.getItem(SOULS_KEY);
    const n = raw ? JSON.parse(raw).balance : 0;
    return Number.isFinite(n) ? Math.floor(n) : 0;
  } catch { return 0; }
}

function saveSouls(balance) {
  try { window.localStorage.setItem(SOULS_KEY, JSON.stringify({ balance })); } catch {}
}

function pilotId() {
  try {
    let id = window.localStorage.getItem('argon-pilot');
    if (!id) {
      id = `pilot-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem('argon-pilot', id);
    }
    return id;
  } catch { return `pilot-${Math.random().toString(36).slice(2, 10)}`; }
}

// Mirrored wrap material — the house wrap law.
function wrapMat(loader, url, tint, rx = 2, ry = 2) {
  const tex = loader.load(url);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map: tex, emissiveMap: tex, emissive: new THREE.Color(tint),
    emissiveIntensity: 0.32, roughness: 0.85, metalness: 0.05,
  });
}

function nameSprite(text, color = '#ffffff', w = 90) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 96;
  const g = c.getContext('2d');
  g.font = 'bold 52px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 10;
  g.fillStyle = color;
  g.fillText(text.toUpperCase(), 256, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(w, w * 0.19, 1);
  return sp;
}

function crewFigure(loader, id, accent) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.55, 1.1, 4, 10),
    wrapMat(loader, HULL_WRAP, accent, 1, 1),
  );
  body.position.y = 1.15;
  group.add(body);
  const card = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.9),
    new THREE.MeshBasicMaterial({ map: loader.load(`/characters/${id}.png`), transparent: true, side: THREE.DoubleSide }),
  );
  card.position.set(0, 1.5, 0.62);
  group.add(card);
  const label = nameSprite(characterName(id), accent, 11);
  label.position.y = 3.4;
  group.add(label);
  return group;
}

function creatureFigure(loader, kind, accent) {
  const group = new THREE.Group();
  const mat = wrapMat(loader, HULL_WRAP, accent, 2, 1);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 1.6, 4, 10), mat);
  body.rotation.z = Math.PI / 2;
  body.position.y = 1.3;
  group.add(body);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 8), mat);
  head.rotation.z = -Math.PI / 2;
  head.position.set(1.7, 1.7, 0);
  group.add(head);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.2, 8), mat);
  tail.rotation.z = Math.PI / 2;
  tail.position.set(-2, 1.4, 0);
  group.add(tail);
  for (const [lx, lz] of [[0.8, 0.45], [0.8, -0.45], [-0.8, 0.45], [-0.8, -0.45]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.3, 6), mat);
    leg.position.set(lx, 0.65, lz);
    group.add(leg);
  }
  if (kind === 'slimer') {
    body.rotation.z = 0; body.position.y = 2.2;
    head.visible = false; tail.visible = false;
  }
  return group;
}

function landmark(loader, city) {
  const group = new THREE.Group();
  const mat = wrapMat(loader, city.wrap, city.accent, 2, 3);
  const glow = new THREE.MeshStandardMaterial({
    color: new THREE.Color(city.accent), emissive: new THREE.Color(city.accent),
    emissiveIntensity: 0.7, roughness: 0.4,
  });
  if (city.landmark === 'eiffel') {
    for (let i = 0; i < 4; i++) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 4.4, 92, 6), mat);
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      leg.position.set(Math.cos(a) * 18, 46, Math.sin(a) * 18);
      leg.rotation.z = Math.cos(a) * 0.22;
      leg.rotation.x = -Math.sin(a) * 0.22;
      group.add(leg);
    }
    const spire = new THREE.Mesh(new THREE.ConeGeometry(8, 60, 8), glow);
    spire.position.y = 116; group.add(spire);
  } else if (city.landmark === 'liberty') {
    const robe = new THREE.Mesh(new THREE.ConeGeometry(14, 68, 10), mat);
    robe.position.y = 34; group.add(robe);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.8, 36, 6), mat);
    arm.position.set(14, 76, 0); arm.rotation.z = -0.7; group.add(arm);
    const torch = new THREE.Mesh(new THREE.SphereGeometry(6.4, 12, 12), glow);
    torch.position.set(26, 92, 0); group.add(torch);
  } else if (city.landmark === 'kremlin') {
    for (let i = 0; i < 5; i++) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(8, 10, 52 + i * 6, 8), mat);
      tower.position.set((i - 2) * 26, 26 + i * 3, (i % 2) * 16 - 8);
      group.add(tower);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 12, 10), glow);
      dome.scale.y = 1.5;
      dome.position.set((i - 2) * 26, 60 + i * 6, (i % 2) * 16 - 8);
      group.add(dome);
    }
  } else if (city.landmark === 'big-ben') {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(18, 104, 18), mat);
    tower.position.y = 52; group.add(tower);
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 8.8, 2, 20), glow);
    clock.rotation.x = Math.PI / 2; clock.position.set(0, 88, 9.6); group.add(clock);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(10, 36, 4), mat);
    spire.position.y = 122; group.add(spire);
  } else if (city.landmark === 'babel-tower') {
    for (let i = 0; i < 6; i++) {
      const tier = new THREE.Mesh(new THREE.CylinderGeometry(52 - i * 7.2, 56 - i * 7.2, 22, 14), mat);
      tier.position.y = 11 + i * 22; group.add(tier);
    }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(7.2, 12, 12), glow);
    beacon.position.y = 144; group.add(beacon);
  } else if (city.landmark === 'truman-dome' || city.landmark === 'aegis-dome') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(92, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({
        map: loader.load(city.wrap), transparent: true, opacity: 0.5,
        emissive: new THREE.Color(city.accent), emissiveIntensity: 0.35,
        side: THREE.DoubleSide, roughness: 0.3,
      }),
    );
    dome.position.y = 2; group.add(dome);
  } else if (city.landmark === 'hawkins-sign') {
    for (const dx of [-28, 28]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 40, 6), mat);
      post.position.set(dx, 20, 0); group.add(post);
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(72, 20, 2.8), mat);
    board.position.y = 44; group.add(board);
    const label = nameSprite('Hawkins', '#fca5a5', 68);
    label.position.set(0, 44, 4); group.add(label);
  } else {
    for (let i = 0; i < 5; i++) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(20, 88 + i * 18, 20), i % 2 ? glow : mat);
      tower.position.set((i - 2) * 30, 44 + i * 9, (i % 3) * 20 - 20);
      group.add(tower);
    }
  }
  return group;
}

// One ship builder for every hull in Argon. Transport = the big
// ones (scale from SHIP_CLASSES), gunship = the smaller ones with
// a vehicle-gun turret on deck, pirate = red sails and menace.
function shipFigure(loader, accent, { pirate = false, shipClass = 'transport' } = {}) {
  const spec = SHIP_CLASSES[shipClass] || SHIP_CLASSES.transport;
  const group = new THREE.Group();
  const hullMat = wrapMat(loader, HULL_WRAP, pirate ? '#7f1d1d' : accent, 3, 1);
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 1.6, 22, 10), hullMat);
  hull.rotation.z = Math.PI / 2;
  hull.scale.z = 0.72;
  hull.position.y = 2;
  group.add(hull);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(20, 0.7, 6.4), wrapMat(loader, SEA_WRAP, accent, 3, 1));
  deck.position.y = 4.6;
  group.add(deck);
  for (const mx of [-6, 0, 6]) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 13, 6), hullMat);
    mast.position.set(mx, 11, 0);
    group.add(mast);
    const sail = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 7),
      new THREE.MeshStandardMaterial({
        map: loader.load(pirate ? SKY_WRAP : SEA_WRAP), side: THREE.DoubleSide,
        emissive: new THREE.Color(pirate ? '#ef4444' : accent), emissiveIntensity: 0.4,
        transparent: true, opacity: 0.92,
      }),
    );
    sail.position.set(mx, 11.5, 0);
    sail.rotation.y = Math.PI / 2;
    group.add(sail);
  }
  if (spec.cargo || pirate) {
    for (let i = 0; i < 6; i++) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.2),
        wrapMat(loader, pirate ? SKY_WRAP : '/textures/paris/haussmann-facade.jpg', '#fbbf24', 1, 1));
      crate.position.set(-4.5 + i * 1.9, 6, i % 2 ? 1.8 : -1.8);
      group.add(crate);
    }
  }
  if (spec.gun) {
    // The vehicle gun: turret ring, housing, long barrel forward.
    const turret = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2, 0.8, 14),
      wrapMat(loader, HULL_WRAP, '#fbbf24', 2, 1));
    ring.position.y = 0.4;
    turret.add(ring);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 1.8),
      wrapMat(loader, SEA_WRAP, '#fbbf24', 1, 1));
    housing.position.y = 1.4;
    turret.add(housing);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 6.4, 8),
      new THREE.MeshStandardMaterial({
        color: 0xd4af37, metalness: 0.9, roughness: 0.25,
        emissive: new THREE.Color('#fbbf24'), emissiveIntensity: 0.35,
      }));
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(4.2, 1.55, 0);
    turret.add(barrel);
    turret.position.set(4.5, 5, 0);
    group.add(turret);
    group.userData.turret = turret;
  }
  const lamp = new THREE.PointLight(pirate ? '#ef4444' : accent, 1400, 160, 1.8);
  lamp.position.y = 14;
  group.add(lamp);
  group.scale.setScalar(spec.scale);
  return group;
}

export default function ArgonPage() {
  const mountRef = useRef(null);
  const stateRef = useRef(null);
  const [hud, setHud] = useState({
    phase: 'docked', at: 'new-york', dest: 'paris', souls: 0,
    shipClass: 'transport', hull: SHIP_CLASSES.transport.hull,
    message: 'Argon. The big transport rides at New York. Pick a city, then sail — crossings are long, and pirates know it.',
    pirate: null, playerHp: FIGHT_LAW.playerHealth, pirateHp: 0,
    deck: 'own', showInfo: false, lobby: 'joining the open lobby…',
    peers: 0, eta: 0,
  });

  const patch = useCallback((p) => setHud((h) => ({ ...h, ...p })), []);

  const recordFall = useCallback(async () => {
    const res = applyFallToSouls(loadSouls());
    saveSouls(res.after);
    patch({ souls: res.after });
    try {
      const token = window.localStorage.getItem('olympus-access-token');
      await fetch('/api/argo/souls', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ action: 'fall', nonce: `${Date.now()}-${Math.random().toString(36).slice(2)}` }),
      });
    } catch {}
    return res;
  }, [patch]);

  const recordCargoPay = useCallback((fromKey, toKey, multiplier) => {
    const res = applyArgonCargoPay(loadSouls(), fromKey, toKey, multiplier);
    saveSouls(res.after);
    patch({ souls: res.after });
    return res;
  }, [patch]);

  useEffect(() => {
    patch({ souls: loadSouls() });
    const mount = mountRef.current;
    if (!mount) return undefined;
    const loader = new THREE.TextureLoader();
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0b1026, 900, 7000);
    const camera = new THREE.PerspectiveCamera(58, mount.clientWidth / mount.clientHeight, 0.5, 16000);

    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(7600, 24, 16),
      new THREE.MeshBasicMaterial({ map: loader.load(SKY_WRAP), side: THREE.BackSide }),
    );
    scene.add(sky);
    scene.add(new THREE.HemisphereLight(0xbcd7ff, 0x2a1f3d, 1.15));
    const sun = new THREE.DirectionalLight(0xfff2d9, 2.2);
    sun.position.set(1600, 2400, 800);
    scene.add(sun);

    const sea = new THREE.Mesh(new THREE.CircleGeometry(7400, 48),
      wrapMat(loader, SEA_WRAP, '#0e4d64', 90, 90));
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -2.5;
    scene.add(sea);
    const land = new THREE.Mesh(new THREE.CircleGeometry(2940, 64),
      wrapMat(loader, '/textures/worlds-cities-places/truman-panel.jpg', '#365314', 60, 60));
    land.rotation.x = -Math.PI / 2;
    scene.add(land);

    let seed = 7;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const biomeTints = ['#365314', '#713f12', '#164e63', '#4a044e', '#7f1d1d', '#134e4a'];
    for (let i = 0; i < 140; i++) {
      const a = rand() * Math.PI * 2;
      const r = 320 + rand() * 2450;
      const patchMesh = new THREE.Mesh(new THREE.CircleGeometry(110 + rand() * 260, 18),
        wrapMat(loader, SEA_WRAP, biomeTints[i % biomeTints.length], 4, 4));
      patchMesh.rotation.x = -Math.PI / 2;
      patchMesh.position.set(Math.cos(a) * r, 0.15 + i * 0.004, Math.sin(a) * r);
      scene.add(patchMesh);
    }

    for (const [aKey, bKey] of ARGO_CAUSEWAYS) {
      const a = argonCityByKey(aKey); const b = argonCityByKey(bKey);
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const road = new THREE.Mesh(new THREE.PlaneGeometry(len, 34),
        wrapMat(loader, '/textures/nyc/nyc-asphalt-crosswalk.jpg', '#fbbf24', 40, 1));
      road.rotation.x = -Math.PI / 2;
      road.rotation.z = -Math.atan2(b.z - a.z, b.x - a.x);
      road.position.set((a.x + b.x) / 2, 0.5, (a.z + b.z) / 2);
      scene.add(road);
    }

    for (const city of ARGON_CITIES) {
      const group = new THREE.Group();
      group.position.set(city.x, 0, city.z);
      const facade = wrapMat(loader, city.wrap, city.accent, 1.5, 2.5);
      for (let i = 0; i < 30; i++) {
        const a = rand() * Math.PI * 2;
        const r = 90 + rand() * 260;
        const h = 34 + rand() * 110;
        const b = new THREE.Mesh(new THREE.BoxGeometry(26 + rand() * 22, h, 26 + rand() * 22), facade);
        b.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r);
        b.rotation.y = rand() * Math.PI;
        group.add(b);
      }
      group.add(landmark(loader, city));
      const label = nameSprite(city.name, city.accent, 240);
      label.position.y = 250;
      group.add(label);
      const dock = new THREE.Mesh(new THREE.CylinderGeometry(46, 52, 5, 24),
        wrapMat(loader, SEA_WRAP, city.accent, 3, 1));
      dock.position.set(0, 1, 430);
      group.add(dock);
      scene.add(group);
    }

    const trunkMat = wrapMat(loader, HULL_WRAP, '#713f12', 1, 2);
    const canopyMat = wrapMat(loader, SEA_WRAP, '#166534', 2, 2);
    for (let i = 0; i < 320; i++) {
      const a = rand() * Math.PI * 2;
      const r = 240 + rand() * 2600;
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.9, 12, 6), trunkMat);
      trunk.position.y = 6; tree.add(trunk);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(8, 22, 8), canopyMat);
      canopy.position.y = 22; tree.add(canopy);
      tree.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      scene.add(tree);
    }

    const creatures = [];
    const creatureAccents = { raptor: '#84cc16', demogorgon: '#ef4444', xenomorph: '#a78bfa', 't-rex': '#f59e0b', slimer: '#4ade80' };
    for (const spec of ARGO_CREATURES) {
      for (let i = 0; i < spec.count; i++) {
        const fig = creatureFigure(loader, spec.key, creatureAccents[spec.key]);
        fig.scale.setScalar(spec.scale * 2.4);
        const a = rand() * Math.PI * 2;
        const r = 420 + rand() * 2200;
        fig.position.set(Math.cos(a) * r, spec.key === 'slimer' ? 18 : 0, Math.sin(a) * r);
        scene.add(fig);
        creatures.push({ fig, spec, heading: rand() * Math.PI * 2, turn: 0 });
      }
    }

    // My ship (rebuilt when class changes), pirate ship, NPC
    // traffic, other players, projectiles.
    let myShip = shipFigure(loader, '#fbbf24', { shipClass: 'transport' });
    scene.add(myShip);
    const pirateShip = shipFigure(loader, '#ef4444', { pirate: true, shipClass: 'transport' });
    pirateShip.visible = false;
    scene.add(pirateShip);
    const crewGroup = new THREE.Group();
    crewGroup.scale.setScalar(2.2);
    pirateShip.add(crewGroup);
    const grappleGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const grappleLine = new THREE.Line(grappleGeo, new THREE.LineBasicMaterial({ color: 0xfbbf24 }));
    grappleLine.visible = false;
    scene.add(grappleLine);

    const dockPos = (key) => {
      const c = argonCityByKey(key);
      return new THREE.Vector3(c.x, 8, c.z + 430);
    };

    const npcs = NPC_TRAFFIC.map((spec, i) => {
      const fig = shipFigure(loader, spec.accent, { shipClass: 'transport' });
      const label = nameSprite(spec.name, spec.accent, 90);
      label.position.y = 34;
      fig.add(label);
      scene.add(fig);
      return {
        spec, fig, t: (i * 0.17) % 1, dir: 1, hull: NPC_HULL,
        slowUntil: 0, drift: new THREE.Vector3(), sunkUntil: 0,
      };
    });

    const peers = new Map(); // pilotId -> { fig, state, seenAt }
    const projectiles = [];
    const tracerMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37, metalness: 0.9, roughness: 0.2,
      emissive: new THREE.Color('#fbbf24'), emissiveIntensity: 0.9,
    });

    const S = {
      phase: 'docked', at: 'new-york', dest: 'paris', voyage: 0,
      shipClass: 'transport', hull: SHIP_CLASSES.transport.hull,
      t: 0, from: null, to: null, seconds: 0, raidWaves: [], crew: null,
      playerHp: FIGHT_LAW.playerHealth, pirateHp: 0, deck: 'own',
      yaw: 0.6, pitch: 0.42, heading: 0, swing: 0,
      slowUntil: 0, drift: new THREE.Vector3(), lastShot: 0,
      pilot: pilotId(), lobbyLive: false, broadcastAt: 0,
    };
    stateRef.current = S;
    myShip.position.copy(dockPos(S.at));

    const myName = () => `Captain ${S.pilot.slice(-4).toUpperCase()}`;

    // --- Open-world PvP lobby over Supabase Realtime broadcast ---
    // Everyone in Argon shares one channel. Each captain owns
    // their own hull: shots are broadcast, the ship that was hit
    // applies its own damage, slow, and knock off line.
    let channel = null;
    const broadcast = (event, payload) => {
      if (!channel || !S.lobbyLive) return;
      try { channel.send({ type: 'broadcast', event, payload: { pilot: S.pilot, ...payload } }); } catch {}
    };
    try {
      channel = supabase.channel(ARGON_LOBBY_CHANNEL, {
        config: { broadcast: { self: false }, presence: { key: S.pilot } },
      });
      channel.on('broadcast', { event: 'ship' }, ({ payload }) => {
        if (!payload || payload.pilot === S.pilot) return;
        let peer = peers.get(payload.pilot);
        if (!peer || peer.state.shipClass !== payload.shipClass) {
          if (peer) scene.remove(peer.fig);
          const fig = shipFigure(loader, '#38bdf8', { shipClass: payload.shipClass || 'transport' });
          const label = nameSprite(payload.name || 'Captain', '#7dd3fc', 90);
          label.position.y = 34;
          fig.add(label);
          scene.add(fig);
          peer = { fig, state: payload, seenAt: Date.now() };
          peers.set(payload.pilot, peer);
        }
        peer.state = payload;
        peer.seenAt = Date.now();
        patch({ peers: peers.size });
      });
      channel.on('broadcast', { event: 'shot' }, ({ payload }) => {
        if (!payload || payload.pilot === S.pilot) return;
        spawnTracer(
          new THREE.Vector3(payload.x, payload.y, payload.z),
          new THREE.Vector3(payload.dx, payload.dy, payload.dz),
          payload.pilot,
        );
      });
      channel.on('broadcast', { event: 'hit' }, ({ payload }) => {
        if (!payload || payload.target !== S.pilot) return;
        takeRouteHit(payload.fromName || 'Another captain');
      });
      channel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          S.lobbyLive = true;
          patch({ lobby: 'open lobby live — anyone can mess around in here' });
          try { await channel.track({ pilot: S.pilot, at: Date.now() }); } catch {}
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          S.lobbyLive = false;
          patch({ lobby: 'lobby unreachable right now — NPC traffic still sails' });
        }
      });
    } catch {
      patch({ lobby: 'lobby unreachable right now — NPC traffic still sails' });
    }

    function spawnTracer(origin, dir, owner) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 10), tracerMat);
      mesh.position.copy(origin);
      scene.add(mesh);
      projectiles.push({
        mesh, owner,
        vel: dir.clone().normalize().multiplyScalar(SHIP_GUN.projectileSpeedMps),
        life: SHIP_GUN.rangeM / SHIP_GUN.projectileSpeedMps,
      });
    }

    function takeRouteHit(fromName) {
      S.hull = Math.max(0, S.hull - ROUTE_HIT_LAW.hullDamage);
      S.slowUntil = performance.now() / 1000 + ROUTE_HIT_LAW.slowSeconds;
      const side = new THREE.Vector3(Math.cos(S.heading), 0, -Math.sin(S.heading));
      S.drift.addScaledVector(side, ROUTE_HIT_LAW.driftM);
      patch({
        hull: S.hull,
        message: `${fromName} put a shot into you — hull ${S.hull}, slowed, knocked off your line. Mess them back.`,
      });
      if (S.hull <= 0) fallOverboard(`${fromName} sank you`);
    }

    function fallOverboard(cause) {
      pirateShip.visible = false;
      grappleLine.visible = false;
      S.phase = 'docked';
      S.hull = SHIP_CLASSES[S.shipClass].hull;
      S.drift.set(0, 0, 0);
      myShip.position.copy(dockPos(S.at));
      recordFall().then((res) => {
        patch({
          phase: 'docked', at: S.at, pirate: null, hull: S.hull,
          message: res.owedToOlympus > 0
            ? `${cause}. You wake back at ${argonCityByKey(S.at).name}, 10 souls lighter — you owe Olympus ${res.owedToOlympus}. Funny old ledger, costs nothing real.`
            : `${cause}. You wake back at ${argonCityByKey(S.at).name}, 10 souls lighter. ${soulDebtLine(res.after)}.`,
        });
      });
    }

    S.toggleShip = () => {
      if (S.phase !== 'docked') {
        patch({ message: 'Swap ships at a dock, not mid-crossing.' });
        return;
      }
      S.shipClass = S.shipClass === 'transport' ? 'gunship' : 'transport';
      S.hull = SHIP_CLASSES[S.shipClass].hull;
      const pos = myShip.position.clone();
      scene.remove(myShip);
      myShip = shipFigure(loader, '#fbbf24', { shipClass: S.shipClass });
      myShip.position.copy(pos);
      scene.add(myShip);
      patch({
        shipClass: S.shipClass, hull: S.hull,
        message: S.shipClass === 'gunship'
          ? 'Gunship ready — smaller hull, vehicle gun aboard, unlimited ship ammunition. SAIL to free-sail the lobby, drag to steer, FIRE at anything that floats.'
          : 'Big transport ready — cargo aboard. Long crossings, pirate raids, fight on deck or grapple over.',
      });
    };

    S.cycleDest = () => {
      if (S.phase !== 'docked') return;
      const keys = ARGON_CITIES.map((c) => c.key).filter((k) => k !== S.at);
      const idx = keys.indexOf(S.dest);
      S.dest = keys[(idx + 1) % keys.length];
      const secs = voyageSeconds(S.at, S.dest, 'transport');
      patch({
        dest: S.dest, eta: secs,
        message: `Course set for ${argonCityByKey(S.dest).name} — ${Math.round(routeDistanceM(S.at, S.dest))} m, about ${Math.floor(secs / 60)}m ${secs % 60}s under way, cargo pays ${cargoSoulPay(S.at, S.dest)} souls.`,
      });
    };

    S.sail = () => {
      if (S.phase !== 'docked') return;
      try { mount.requestFullscreen?.(); } catch {}
      if (S.shipClass === 'gunship') {
        S.phase = 'free';
        S.heading = Math.atan2(-(myShip.position.z), -(myShip.position.x)) + Math.PI;
        patch({
          phase: 'free',
          message: 'Free-sailing the open lobby. Drag to steer, FIRE the vehicle gun — ammunition is unlimited. Other captains and haulers are fair game.',
        });
        return;
      }
      S.from = dockPos(S.at);
      S.to = dockPos(S.dest);
      S.t = 0;
      S.seconds = voyageSeconds(S.at, S.dest, 'transport');
      S.voyage += 1;
      S.raidWaves = raidWavesForVoyage(S.voyage, S.seconds);
      S.payMultiplier = 1;
      S.phase = 'sailing';
      patch({
        phase: 'sailing', eta: S.seconds,
        message: `Under way for ${argonCityByKey(S.dest).name}. ${Math.floor(S.seconds / 60)}m ${S.seconds % 60}s of open water — ${S.raidWaves.length ? 'pirates will come for the cargo' : 'first run, quiet lanes'}.`,
      });
    };

    S.dock = () => {
      if (S.phase !== 'free') return;
      // Dock at the nearest city.
      let best = ARGON_CITIES[0]; let bestD = Infinity;
      for (const c of ARGON_CITIES) {
        const d = Math.hypot(myShip.position.x - c.x, myShip.position.z - (c.z + 430));
        if (d < bestD) { bestD = d; best = c; }
      }
      S.at = best.key;
      S.phase = 'docked';
      S.hull = SHIP_CLASSES[S.shipClass].hull;
      myShip.position.copy(dockPos(S.at));
      patch({
        phase: 'docked', at: S.at, hull: S.hull,
        message: `Tied up at ${best.name}. Hull patched. Swap ships or sail again.`,
      });
    };

    const startRaid = () => {
      S.phase = 'raid';
      S.crew = pirateCrewForVoyage(S.voyage + S.raidWaves.length);
      S.pirateHp = FIGHT_LAW.pirateHealth;
      S.playerHp = FIGHT_LAW.playerHealth;
      S.deck = 'own';
      crewGroup.clear();
      [S.crew.captain, ...S.crew.crew].forEach((id, i) => {
        const fig = crewFigure(loader, id, '#fca5a5');
        fig.position.set(-6 + i * 4, 5, i % 2 ? 1.6 : -1.6);
        fig.rotation.y = Math.PI / 2;
        crewGroup.add(fig);
      });
      pirateShip.visible = true;
      grappleLine.visible = true;
      patch({
        phase: 'raid', pirate: S.crew, pirateHp: S.pirateHp,
        playerHp: S.playerHp, deck: 'own',
        message: `${S.crew.ship} alongside! Captain ${characterName(S.crew.captain)} wants your cargo. Fight here, or grapple over to theirs.`,
      });
    };

    const resumeVoyage = (note) => {
      pirateShip.visible = false;
      grappleLine.visible = false;
      S.phase = 'sailing';
      patch({ phase: 'sailing', pirate: null, message: note });
    };

    S.fight = () => {
      if (S.phase !== 'raid') return;
      const law = S.deck === 'own' ? FIGHT_LAW.ownDeck : FIGHT_LAW.theirDeck;
      S.pirateHp -= FIGHT_LAW.playerHit;
      S.swing = 1;
      if (S.pirateHp <= 0) {
        S.raidWaves.shift();
        resumeVoyage(S.raidWaves.length
          ? `${S.crew.ship} breaks off and runs! Cargo safe — but the crossing is long, and more sails are out there.`
          : `${S.crew.ship} breaks off and runs! Cargo safe for the rest of the crossing.`);
        return;
      }
      S.playerHp -= FIGHT_LAW.pirateHit;
      S.hull = Math.max(0, S.hull - 6);
      patch({ pirateHp: S.pirateHp, playerHp: Math.max(0, S.playerHp), hull: S.hull });
      const fell = Math.random() < law.fallChancePerHit || S.playerHp <= 0;
      if (fell) fallOverboard('Over the side you went');
      else patch({ message: `${characterName(S.crew.captain)}'s crew presses in — hold the deck!` });
    };

    S.grapple = () => {
      if (S.phase !== 'raid') return;
      S.deck = S.deck === 'own' ? 'theirs' : 'own';
      if (S.deck === 'theirs') S.payMultiplier = 2;
      S.swing = 1;
      patch({
        deck: S.deck,
        message: S.deck === 'theirs'
          ? 'You swing across on their grapple line — their deck, double cargo pay if you win the crossing. Mind the fall.'
          : 'Back across to your own deck. Safer footing here.',
      });
    };

    // The vehicle gun. Smaller ships only, ammunition unlimited.
    S.fire = () => {
      if (S.shipClass !== 'gunship') {
        patch({ message: 'The big transport carries cargo, not a gun. Swap to the gunship at a dock for the vehicle gun.' });
        return;
      }
      const now = performance.now();
      if (now - S.lastShot < SHIP_GUN.cooldownMs) return;
      S.lastShot = now;
      const dir = new THREE.Vector3(Math.cos(S.heading), 0.02, Math.sin(S.heading));
      const origin = myShip.position.clone().addScaledVector(dir, 16);
      origin.y += 9;
      spawnTracer(origin, dir, S.pilot);
      broadcast('shot', {
        x: origin.x, y: origin.y, z: origin.z,
        dx: dir.x, dy: dir.y, dz: dir.z,
      });
      if (myShip.userData.turret) myShip.userData.turret.rotation.y = -S.heading + myShip.rotation.y;
    };

    let dragging = null;
    const onDown = (e) => { dragging = { x: e.clientX, y: e.clientY }; };
    const onMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - dragging.x;
      if (S.phase === 'free') {
        S.heading += dx * 0.006;
      } else {
        S.yaw -= dx * 0.005;
      }
      S.pitch = Math.min(1.2, Math.max(0.12, S.pitch + (e.clientY - dragging.y) * 0.004));
      dragging = { x: e.clientX, y: e.clientY };
    };
    const onUp = () => { dragging = null; };
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    const onKey = (e) => {
      if (e.key === 'a' || e.key === 'ArrowLeft') S.heading -= 0.12;
      if (e.key === 'd' || e.key === 'ArrowRight') S.heading += 0.12;
      if (e.key === ' ') { e.preventDefault(); S.fire(); }
    };
    window.addEventListener('keydown', onKey);

    const clock = new THREE.Clock();
    let raf = 0;
    let etaTick = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const time = clock.elapsedTime;
      const nowS = performance.now() / 1000;
      const speedFactor = nowS < S.slowUntil ? ROUTE_HIT_LAW.speedFactor : 1;

      for (const c of creatures) {
        c.turn -= dt;
        if (c.turn <= 0) { c.heading += (Math.random() - 0.5) * 1.6; c.turn = 2 + Math.random() * 4; }
        c.fig.position.x += Math.cos(c.heading) * c.spec.speed * 2.4 * dt;
        c.fig.position.z += Math.sin(c.heading) * c.spec.speed * 2.4 * dt;
        if (Math.hypot(c.fig.position.x, c.fig.position.z) > 2750) c.heading += Math.PI;
        c.fig.rotation.y = -c.heading;
        c.fig.position.y = c.spec.key === 'slimer'
          ? 18 + Math.sin(time * 2 + c.heading) * 3
          : Math.abs(Math.sin(time * 6 + c.heading)) * 0.8;
      }

      // NPC haulers run their routes; hits slow them and knock
      // them off line, sinking sends them back to port to run again.
      for (const npc of npcs) {
        if (nowS < npc.sunkUntil) { npc.fig.visible = false; continue; }
        npc.fig.visible = true;
        const a = dockPos(npc.spec.from); const b = dockPos(npc.spec.to);
        const secs = voyageSeconds(npc.spec.from, npc.spec.to, 'transport');
        const f = nowS < npc.slowUntil ? ROUTE_HIT_LAW.speedFactor : 1;
        npc.t += (dt / secs) * f * npc.dir;
        if (npc.t >= 1) { npc.t = 1; npc.dir = -1; }
        if (npc.t <= 0) { npc.t = 0; npc.dir = 1; }
        const pos = a.clone().lerp(b, npc.t);
        pos.y += Math.sin(npc.t * Math.PI) * 120 + Math.sin(time * 1.3 + npc.t * 9) * 2;
        npc.drift.multiplyScalar(Math.max(0, 1 - dt * 0.08));
        npc.fig.position.copy(pos).add(npc.drift);
        const dirSign = npc.dir;
        npc.fig.rotation.y = -Math.atan2((b.z - a.z) * dirSign, (b.x - a.x) * dirSign);
        npc.fig.rotation.z = Math.sin(time * 1.1 + npc.t * 7) * 0.04;
      }

      // Other captains in the open lobby.
      for (const [id, peer] of peers) {
        if (Date.now() - peer.seenAt > 12000) {
          scene.remove(peer.fig);
          peers.delete(id);
          patch({ peers: peers.size });
          continue;
        }
        const target = new THREE.Vector3(peer.state.x, peer.state.y, peer.state.z);
        peer.fig.position.lerp(target, Math.min(1, dt * 5));
        peer.fig.rotation.y = peer.state.rotY || 0;
      }

      // Projectiles: only my shots resolve hits on my screen;
      // a hit on another captain is broadcast and they apply it.
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.life -= dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        let dead = p.life <= 0;
        if (!dead && p.owner === S.pilot) {
          for (const npc of npcs) {
            if (!npc.fig.visible) continue;
            if (p.mesh.position.distanceTo(npc.fig.position) < 46) {
              npc.hull -= ROUTE_HIT_LAW.hullDamage;
              npc.slowUntil = nowS + ROUTE_HIT_LAW.slowSeconds;
              npc.drift.add(new THREE.Vector3(
                (Math.random() - 0.5) * ROUTE_HIT_LAW.driftM * 2, 0,
                (Math.random() - 0.5) * ROUTE_HIT_LAW.driftM * 2,
              ));
              dead = true;
              if (npc.hull <= 0) {
                npc.hull = NPC_HULL;
                npc.sunkUntil = nowS + 20;
                npc.t = 0; npc.dir = 1;
                patch({ message: `${npc.spec.name} goes down in a shower of cargo. She will be back on her route soon enough.` });
              } else {
                patch({ message: `Hit ${npc.spec.name} — slowed and knocked off her route. Hull ${npc.hull}.` });
              }
              break;
            }
          }
          if (!dead) {
            for (const [id, peer] of peers) {
              if (p.mesh.position.distanceTo(peer.fig.position) < 46) {
                broadcast('hit', { target: id, fromName: myName() });
                dead = true;
                patch({ message: `Hit ${peer.state.name || 'another captain'} — their route just got messy.` });
                break;
              }
            }
          }
        }
        if (dead) {
          scene.remove(p.mesh);
          projectiles.splice(i, 1);
        }
      }

      if (S.phase === 'sailing') {
        S.t += (dt / S.seconds) * speedFactor;
        const t = Math.min(S.t, 1);
        const pos = S.from.clone().lerp(S.to, t);
        pos.y += Math.sin(t * Math.PI) * 130 + Math.sin(time * 1.4) * 2;
        S.drift.multiplyScalar(Math.max(0, 1 - dt * 0.08));
        myShip.position.copy(pos).add(S.drift);
        S.heading = Math.atan2(S.to.z - S.from.z, S.to.x - S.from.x);
        myShip.rotation.y = -S.heading;
        myShip.rotation.z = Math.sin(time * 1.1) * 0.04;
        etaTick += dt;
        if (etaTick > 1) {
          etaTick = 0;
          patch({ eta: Math.max(0, Math.round((1 - t) * S.seconds / speedFactor)) });
        }
        if (S.raidWaves.length && t >= S.raidWaves[0]) {
          startRaid();
        } else if (t >= 1) {
          const fromKey = S.at; const toKey = S.dest;
          const mult = S.payMultiplier || 1;
          const res = recordCargoPay(fromKey, toKey, mult);
          S.at = toKey;
          const keys = ARGON_CITIES.map((c) => c.key).filter((k) => k !== S.at);
          S.dest = keys[0];
          S.phase = 'docked';
          S.hull = SHIP_CLASSES[S.shipClass].hull;
          S.payMultiplier = 1;
          myShip.position.copy(dockPos(S.at));
          patch({
            phase: 'docked', at: S.at, dest: S.dest, hull: S.hull, eta: 0,
            message: `Cargo delivered to ${argonCityByKey(toKey).name} — paid ${res.paid} souls${mult > 1 ? ' (double, for fighting on their deck)' : ''}. ${soulDebtLine(res.after)}.`,
          });
        }
      } else if (S.phase === 'raid') {
        myShip.position.y += Math.sin(time * 1.4) * 0.05;
        const side = new THREE.Vector3(Math.sin(myShip.rotation.y), 0, Math.cos(myShip.rotation.y));
        pirateShip.position.copy(myShip.position).addScaledVector(side, 78);
        pirateShip.position.y = myShip.position.y + Math.sin(time * 1.7) * 2;
        pirateShip.rotation.y = myShip.rotation.y;
        pirateShip.rotation.z = Math.sin(time * 1.3) * 0.05;
        const pts = grappleGeo.attributes.position;
        pts.setXYZ(0, myShip.position.x, myShip.position.y + 36, myShip.position.z);
        pts.setXYZ(1, pirateShip.position.x, pirateShip.position.y + 36, pirateShip.position.z);
        pts.needsUpdate = true;
        crewGroup.children.forEach((fig, i) => {
          fig.position.y = 5 + Math.abs(Math.sin(time * 5 + i * 1.7)) * (S.swing > 0 ? 1.6 : 0.5);
          fig.rotation.y = Math.PI / 2 + Math.sin(time * 3 + i) * 0.4;
        });
        S.swing = Math.max(0, S.swing - dt * 1.6);
      } else if (S.phase === 'free') {
        const speed = SHIP_CLASSES.gunship.speedMps * speedFactor;
        myShip.position.x += Math.cos(S.heading) * speed * dt;
        myShip.position.z += Math.sin(S.heading) * speed * dt;
        myShip.position.y = 26 + Math.sin(time * 1.5) * 2.5;
        S.drift.multiplyScalar(Math.max(0, 1 - dt * 0.2));
        myShip.position.addScaledVector(S.drift, dt * 0.4);
        myShip.rotation.y = -S.heading;
        myShip.rotation.z = Math.sin(time * 1.6) * 0.06;
        S.yaw = S.heading + Math.PI;
      } else {
        myShip.position.y = 8 + Math.sin(time * 1.2) * 1.6;
        myShip.rotation.y += dt * 0.04;
        S.heading = -myShip.rotation.y;
      }

      // Tell the lobby where my ship is, four times a second.
      if (nowS - S.broadcastAt > 0.25) {
        S.broadcastAt = nowS;
        broadcast('ship', {
          name: myName(), shipClass: S.shipClass, phase: S.phase,
          at: S.at, dest: S.dest, hull: S.hull,
          x: myShip.position.x, y: myShip.position.y, z: myShip.position.z,
          rotY: myShip.rotation.y,
        });
      }

      const focus = myShip.position;
      const camDist = S.phase === 'raid' ? 210
        : S.shipClass === 'transport' ? 330 : 120;
      camera.position.set(
        focus.x + Math.cos(S.yaw) * Math.cos(S.pitch) * camDist,
        focus.y + Math.sin(S.pitch) * camDist + 22,
        focus.z + Math.sin(S.yaw) * Math.cos(S.pitch) * camDist,
      );
      camera.lookAt(focus.x, focus.y + 18, focus.z);
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('keydown', onKey);
      if (channel) { try { supabase.removeChannel(channel); } catch {} }
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, [patch, recordCargoPay, recordFall]);

  const orb = (label, onClick, active = false) => (
    <button
      key={label}
      type="button"
      onClick={onClick}
      style={{
        width: 66, height: 66, borderRadius: '50%', border: '2px solid rgba(251,191,36,0.85)',
        background: active ? 'rgba(251,191,36,0.9)' : 'rgba(8,12,28,0.82)',
        color: active ? '#1a1205' : '#fde68a', fontWeight: 800, fontSize: 11,
        letterSpacing: 0.5, cursor: 'pointer', flex: '0 0 auto',
      }}
    >
      {label}
    </button>
  );

  const spec = SHIP_CLASSES[hud.shipClass];
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0b1026', overflow: 'hidden' }}>
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />
      <div className="left-[68px] right-[68px]" style={{
        position: 'absolute', top: 10, zIndex: 5, textAlign: 'center',
        color: '#fde68a', pointerEvents: 'none',
      }}>
        <div style={{ fontWeight: 900, letterSpacing: 4, fontSize: 22 }}>ARGON</div>
        <div style={{ fontSize: 13, color: '#e2e8f0', maxWidth: 680, margin: '2px auto' }}>{hud.message}</div>
        <div style={{ fontSize: 13, fontWeight: 700 }}>
          {spec.name} · Hull {hud.hull}
          {' · '}{argonCityByKey(hud.at).name} → {argonCityByKey(hud.dest).name}
          {hud.phase === 'sailing' && hud.eta > 0 && ` · ${Math.floor(hud.eta / 60)}m ${hud.eta % 60}s out`}
          {' · '}{soulDebtLine(hud.souls)}
          {hud.shipClass === 'gunship' && ' · Gun ready, ammo unlimited'}
          {hud.phase === 'raid' && ` · You ${hud.playerHp} · Pirates ${hud.pirateHp} · ${hud.deck === 'own' ? 'Your deck' : 'Their deck'}`}
        </div>
        <div style={{ fontSize: 12, color: '#93c5fd' }}>
          {hud.lobby}{hud.peers > 0 ? ` · ${hud.peers} other captain${hud.peers === 1 ? '' : 's'} in Argon` : ''}
        </div>
      </div>
      {hud.showInfo && (
        <div style={{
          position: 'absolute', top: 118, left: '50%', transform: 'translateX(-50%)',
          zIndex: 6, maxWidth: 580, width: 'calc(100% - 150px)', maxHeight: '52vh', overflowY: 'auto',
          background: 'rgba(8,12,28,0.92)', border: '1px solid rgba(251,191,36,0.6)',
          borderRadius: 16, padding: 16, color: '#e2e8f0', fontSize: 14, lineHeight: 1.55,
        }}>
          <strong style={{ color: '#fde68a' }}>Argon — one world, every city, long crossings.</strong>{' '}
          New York, Paris, London, Moscow, Babel, Mega City, Truman, Hawkins and Atlantis
          stand on one wide landmass, blended by the lands between them, creatures roaming
          those lands. Transport ships are the big ones: cargo city to city on crossings
          that take minutes, and space-pirate crews of familiar faces raid you on the way —
          sometimes more than once. Fight on your deck, or grapple over to theirs for double
          pay. The smaller gunships carry a vehicle gun with unlimited ship ammunition and
          free-sail the open lobby: shoot haulers, shoot other captains, slow their routes
          and knock them off line. Anyone can mess around in here. Fall, or get sunk, and
          you wake back where you were, 10 souls lighter. No souls left? You owe Olympus —
          the ledger goes negative, funny and friendly, costing nothing real.
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2" style={{
        position: 'absolute', bottom: 14, left: 0, right: 0, zIndex: 5,
        display: 'flex', justifyContent: 'center', padding: '0 76px',
      }}>
        {orb('SHIP', () => stateRef.current?.toggleShip(), hud.shipClass === 'gunship')}
        {orb('CITY', () => stateRef.current?.cycleDest())}
        {orb(hud.phase === 'free' ? 'DOCK' : 'SAIL',
          () => (hud.phase === 'free' ? stateRef.current?.dock() : stateRef.current?.sail()),
          hud.phase === 'sailing' || hud.phase === 'free')}
        {orb('FIRE', () => stateRef.current?.fire(), hud.shipClass === 'gunship')}
        {orb('FIGHT', () => stateRef.current?.fight(), hud.phase === 'raid')}
        {orb('GRAPPLE', () => stateRef.current?.grapple(), hud.deck === 'theirs')}
        {orb('INFO', () => patch({ showInfo: !hud.showInfo }))}
      </div>
    </div>
  );
}
