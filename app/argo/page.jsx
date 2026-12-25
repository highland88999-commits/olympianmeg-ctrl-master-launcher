// app/argo/page.jsx — ARGO: one combined 3D world (Merlin,
// Dec 24 2026). Map tiling is gone. Every city Olympus has built
// stands on one continuous landmass, blended together by the lands
// between them, creatures roaming those lands. The Argo carries
// cargo city to city; space-pirate crews of roster characters raid
// her on the way. Fight them on your deck or grapple over to
// theirs — fall and you die, respawn back where you were, and lose
// 10 souls. No souls? You owe Olympus. Negative balances, funny
// and friendly, costing nothing real.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ARGO_CITIES, ARGO_CAUSEWAYS, ARGO_CREATURES, FIGHT_LAW,
  cityByKey, pirateCrewForVoyage, raidOnVoyage,
  applyFallToSouls, applyCargoPayToSouls, soulDebtLine,
} from '@/lib/argo/world';
import { CHARACTERS } from '@/lib/characters/roster';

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

function nameSprite(text, color = '#ffffff') {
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
  sp.scale.set(90, 17, 1);
  return sp;
}

// A roster character standing on a deck: wrapped body, their own
// preview card for a face, name overhead.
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
  const label = nameSprite(characterName(id), accent);
  label.scale.set(11, 2.1, 1);
  label.position.y = 3.4;
  group.add(label);
  return group;
}

// Procedural roaming creature, wrapped.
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
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.2, 46, 6), mat);
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      leg.position.set(Math.cos(a) * 9, 23, Math.sin(a) * 9);
      leg.rotation.z = Math.cos(a) * 0.22;
      leg.rotation.x = -Math.sin(a) * 0.22;
      group.add(leg);
    }
    const spire = new THREE.Mesh(new THREE.ConeGeometry(4, 30, 8), glow);
    spire.position.y = 58; group.add(spire);
  } else if (city.landmark === 'liberty') {
    const robe = new THREE.Mesh(new THREE.ConeGeometry(7, 34, 10), mat);
    robe.position.y = 17; group.add(robe);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.4, 18, 6), mat);
    arm.position.set(7, 38, 0); arm.rotation.z = -0.7; group.add(arm);
    const torch = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 12), glow);
    torch.position.set(13, 46, 0); group.add(torch);
  } else if (city.landmark === 'kremlin') {
    for (let i = 0; i < 5; i++) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(4, 5, 26 + i * 3, 8), mat);
      tower.position.set((i - 2) * 13, 13 + i * 1.5, (i % 2) * 8 - 4);
      group.add(tower);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 10), glow);
      dome.scale.y = 1.5;
      dome.position.set((i - 2) * 13, 30 + i * 3, (i % 2) * 8 - 4);
      group.add(dome);
    }
  } else if (city.landmark === 'big-ben') {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(9, 52, 9), mat);
    tower.position.y = 26; group.add(tower);
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 1, 20), glow);
    clock.rotation.x = Math.PI / 2; clock.position.set(0, 44, 4.8); group.add(clock);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(5, 18, 4), mat);
    spire.position.y = 61; group.add(spire);
  } else if (city.landmark === 'babel-tower') {
    for (let i = 0; i < 6; i++) {
      const tier = new THREE.Mesh(new THREE.CylinderGeometry(26 - i * 3.6, 28 - i * 3.6, 11, 14), mat);
      tier.position.y = 5.5 + i * 11; group.add(tier);
    }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(3.6, 12, 12), glow);
    beacon.position.y = 72; group.add(beacon);
  } else if (city.landmark === 'truman-dome' || city.landmark === 'aegis-dome') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(46, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({
        map: loader.load(city.wrap), transparent: true, opacity: 0.5,
        emissive: new THREE.Color(city.accent), emissiveIntensity: 0.35,
        side: THREE.DoubleSide, roughness: 0.3,
      }),
    );
    dome.position.y = 2; group.add(dome);
  } else if (city.landmark === 'hawkins-sign') {
    for (const dx of [-14, 14]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 20, 6), mat);
      post.position.set(dx, 10, 0); group.add(post);
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(36, 10, 1.4), mat);
    board.position.y = 22; group.add(board);
    const label = nameSprite('Hawkins', '#fca5a5');
    label.scale.set(34, 6.4, 1); label.position.set(0, 22, 2); group.add(label);
  } else {
    for (let i = 0; i < 5; i++) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(10, 44 + i * 9, 10), i % 2 ? glow : mat);
      tower.position.set((i - 2) * 15, 22 + i * 4.5, (i % 3) * 10 - 10);
      group.add(tower);
    }
  }
  return group;
}

function shipFigure(loader, accent, pirate = false) {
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
  // Cargo crates — what the pirates are after.
  for (let i = 0; i < 4; i++) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.2),
      wrapMat(loader, pirate ? SKY_WRAP : '/textures/paris/haussmann-facade.jpg', '#fbbf24', 1, 1));
    crate.position.set(-3 + i * 2.4, 6, i % 2 ? 1.8 : -1.8);
    group.add(crate);
  }
  const lamp = new THREE.PointLight(pirate ? '#ef4444' : accent, 900, 90, 1.8);
  lamp.position.y = 14;
  group.add(lamp);
  return group;
}

export default function ArgoPage() {
  const mountRef = useRef(null);
  const stateRef = useRef(null);
  const [hud, setHud] = useState({
    phase: 'docked', at: 'new-york', dest: 'paris', souls: 0,
    message: 'The Argo rides at New York. Pick a city, then sail.',
    pirate: null, playerHp: FIGHT_LAW.playerHealth, pirateHp: 0,
    deck: 'own', showInfo: false,
  });

  const patch = useCallback((p) => setHud((h) => ({ ...h, ...p })), []);

  // Soul fall: device copy always, server ledger when signed in.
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

  const recordCargoPay = useCallback((multiplier) => {
    let balance = loadSouls();
    for (let i = 0; i < multiplier; i++) balance = applyCargoPayToSouls(balance).after;
    saveSouls(balance);
    patch({ souls: balance });
    return balance;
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
    scene.fog = new THREE.Fog(0x0b1026, 700, 2600);
    const camera = new THREE.PerspectiveCamera(58, mount.clientWidth / mount.clientHeight, 0.5, 6000);

    // Sky dome + lights with an ambient floor — nothing fully dark.
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(2800, 24, 16),
      new THREE.MeshBasicMaterial({ map: loader.load(SKY_WRAP), side: THREE.BackSide }),
    );
    scene.add(sky);
    scene.add(new THREE.HemisphereLight(0xbcd7ff, 0x2a1f3d, 1.15));
    const sun = new THREE.DirectionalLight(0xfff2d9, 2.2);
    sun.position.set(600, 900, 300);
    scene.add(sun);

    // Sea around everything, one blended landmass in the middle.
    const sea = new THREE.Mesh(new THREE.CircleGeometry(2700, 48),
      wrapMat(loader, SEA_WRAP, '#0e4d64', 40, 40));
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -2.5;
    scene.add(sea);
    const land = new THREE.Mesh(new THREE.CircleGeometry(980, 56),
      wrapMat(loader, '/textures/worlds-cities-places/truman-panel.jpg', '#365314', 26, 26));
    land.rotation.x = -Math.PI / 2;
    scene.add(land);

    // Biome blend patches in the lands between cities.
    const biomeTints = ['#365314', '#713f12', '#164e63', '#4a044e', '#7f1d1d', '#134e4a'];
    let seed = 7;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 90; i++) {
      const a = rand() * Math.PI * 2;
      const r = 120 + rand() * 800;
      const patchMesh = new THREE.Mesh(new THREE.CircleGeometry(40 + rand() * 90, 18),
        wrapMat(loader, SEA_WRAP, biomeTints[i % biomeTints.length], 4, 4));
      patchMesh.rotation.x = -Math.PI / 2;
      patchMesh.position.set(Math.cos(a) * r, 0.15 + i * 0.004, Math.sin(a) * r);
      scene.add(patchMesh);
    }

    // Causeways blending city into city.
    for (const [aKey, bKey] of ARGO_CAUSEWAYS) {
      const a = cityByKey(aKey); const b = cityByKey(bKey);
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const road = new THREE.Mesh(new THREE.PlaneGeometry(len, 14),
        wrapMat(loader, '/textures/nyc/nyc-asphalt-crosswalk.jpg', '#fbbf24', 18, 1));
      road.rotation.x = -Math.PI / 2;
      road.rotation.z = -Math.atan2(b.z - a.z, b.x - a.x);
      road.position.set((a.x + b.x) / 2, 0.5, (a.z + b.z) / 2);
      scene.add(road);
    }

    // Cities: wrapped building clusters + landmark + name + dock.
    for (const city of ARGO_CITIES) {
      const group = new THREE.Group();
      group.position.set(city.x, 0, city.z);
      const facade = wrapMat(loader, city.wrap, city.accent, 1.5, 2.5);
      for (let i = 0; i < 26; i++) {
        const a = rand() * Math.PI * 2;
        const r = 34 + rand() * 95;
        const h = 14 + rand() * 46;
        const b = new THREE.Mesh(new THREE.BoxGeometry(11 + rand() * 9, h, 11 + rand() * 9), facade);
        b.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r);
        b.rotation.y = rand() * Math.PI;
        group.add(b);
      }
      group.add(landmark(loader, city));
      const label = nameSprite(city.name, city.accent);
      label.position.y = 92;
      group.add(label);
      const dock = new THREE.Mesh(new THREE.CylinderGeometry(17, 19, 2.4, 20),
        wrapMat(loader, SEA_WRAP, city.accent, 3, 1));
      dock.position.set(0, 1, 150);
      group.add(dock);
      scene.add(group);
    }

    // Trees and rocks scattered through the blended lands.
    const trunkMat = wrapMat(loader, HULL_WRAP, '#713f12', 1, 2);
    const canopyMat = wrapMat(loader, SEA_WRAP, '#166534', 2, 2);
    for (let i = 0; i < 220; i++) {
      const a = rand() * Math.PI * 2;
      const r = 90 + rand() * 850;
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 5, 6), trunkMat);
      trunk.position.y = 2.5; tree.add(trunk);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(3.4, 9, 8), canopyMat);
      canopy.position.y = 9; tree.add(canopy);
      tree.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      scene.add(tree);
    }

    // Creatures roaming the lands between cities.
    const creatures = [];
    const creatureAccents = { raptor: '#84cc16', demogorgon: '#ef4444', xenomorph: '#a78bfa', 't-rex': '#f59e0b', slimer: '#4ade80' };
    for (const spec of ARGO_CREATURES) {
      for (let i = 0; i < spec.count; i++) {
        const fig = creatureFigure(loader, spec.key, creatureAccents[spec.key]);
        fig.scale.setScalar(spec.scale);
        const a = rand() * Math.PI * 2;
        const r = 160 + rand() * 700;
        fig.position.set(Math.cos(a) * r, spec.key === 'slimer' ? 7 : 0, Math.sin(a) * r);
        scene.add(fig);
        creatures.push({ fig, spec, heading: rand() * Math.PI * 2, turn: 0 });
      }
    }

    // The Argo and (when raiding) the pirate ship.
    const argo = shipFigure(loader, '#fbbf24');
    scene.add(argo);
    const pirateShip = shipFigure(loader, '#ef4444', true);
    pirateShip.visible = false;
    scene.add(pirateShip);
    const crewGroup = new THREE.Group();
    pirateShip.add(crewGroup);
    const grappleMat = new THREE.LineBasicMaterial({ color: 0xfbbf24 });
    const grappleGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const grappleLine = new THREE.Line(grappleGeo, grappleMat);
    grappleLine.visible = false;
    scene.add(grappleLine);

    const S = {
      phase: 'docked', at: 'new-york', dest: 'paris', voyage: 0,
      t: 0, from: null, to: null, raidAt: -1, crew: null,
      playerHp: FIGHT_LAW.playerHealth, pirateHp: 0, deck: 'own',
      yaw: 0.6, pitch: 0.42, dist: 150, swing: 0,
    };
    stateRef.current = S;

    const dockPos = (key) => {
      const c = cityByKey(key);
      return new THREE.Vector3(c.x, 3, c.z + 150);
    };
    argo.position.copy(dockPos(S.at));

    S.sail = () => {
      if (S.phase !== 'docked') return;
      S.from = dockPos(S.at);
      S.to = dockPos(S.dest);
      S.t = 0;
      S.voyage += 1;
      S.raidAt = raidOnVoyage(S.voyage, Math.random()) ? 0.45 + Math.random() * 0.2 : -1;
      S.phase = 'sailing';
      patch({ phase: 'sailing', message: `Under way for ${cityByKey(S.dest).name}. Cargo aboard — watch the sky lanes.` });
      try { mount.requestFullscreen?.(); } catch {}
    };

    S.cycleDest = () => {
      if (S.phase !== 'docked') return;
      const keys = ARGO_CITIES.map((c) => c.key).filter((k) => k !== S.at);
      const idx = keys.indexOf(S.dest);
      S.dest = keys[(idx + 1) % keys.length];
      patch({ dest: S.dest, message: `Course set for ${cityByKey(S.dest).name}.` });
    };

    const startRaid = () => {
      S.phase = 'raid';
      S.crew = pirateCrewForVoyage(S.voyage);
      S.pirateHp = FIGHT_LAW.pirateHealth;
      S.playerHp = FIGHT_LAW.playerHealth;
      S.deck = 'own';
      crewGroup.clear();
      const ids = [S.crew.captain, ...S.crew.crew];
      ids.forEach((id, i) => {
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

    const endVoyage = (arrived) => {
      pirateShip.visible = false;
      grappleLine.visible = false;
      S.phase = 'docked';
      if (arrived) {
        S.at = S.dest;
        const keys = ARGO_CITIES.map((c) => c.key).filter((k) => k !== S.at);
        S.dest = keys[0];
      }
      argo.position.copy(dockPos(S.at));
      patch({ phase: 'docked', at: S.at, dest: S.dest, pirate: null });
    };

    S.fight = () => {
      if (S.phase !== 'raid') return;
      const law = S.deck === 'own' ? FIGHT_LAW.ownDeck : FIGHT_LAW.theirDeck;
      S.pirateHp -= FIGHT_LAW.playerHit;
      S.swing = 1;
      if (S.pirateHp <= 0) {
        const balance = recordCargoPay(law.payMultiplier);
        patch({
          pirateHp: 0,
          message: `${S.crew.ship} breaks off and runs! Cargo safe. Delivered to ${cityByKey(S.dest).name} — ${soulDebtLine(balance)}.`,
        });
        endVoyage(true);
        return;
      }
      S.playerHp -= FIGHT_LAW.pirateHit;
      const fell = Math.random() < law.fallChancePerHit || S.playerHp <= 0;
      patch({ pirateHp: S.pirateHp, playerHp: Math.max(0, S.playerHp) });
      if (fell) {
        recordFall().then((res) => {
          patch({
            message: res.owedToOlympus > 0
              ? `Over the side you went. You wake back at ${cityByKey(S.at).name}, 10 souls lighter — you owe Olympus ${res.owedToOlympus}. Funny old ledger, costs nothing real.`
              : `Over the side you went. You wake back at ${cityByKey(S.at).name}, 10 souls lighter. ${soulDebtLine(res.after)}.`,
          });
        });
        endVoyage(false);
      } else {
        patch({ message: `${characterName(S.crew.captain)}'s crew presses in — hold the deck!` });
      }
    };

    S.grapple = () => {
      if (S.phase !== 'raid') return;
      S.deck = S.deck === 'own' ? 'theirs' : 'own';
      S.swing = 1;
      patch({
        deck: S.deck,
        message: S.deck === 'theirs'
          ? 'You swing across on their grapple line — their deck, their cargo, double pay if you win. Mind the fall.'
          : 'Back across to your own deck. Safer footing here.',
      });
    };

    // Drag to look around the ship.
    let dragging = null;
    const onDown = (e) => { dragging = { x: e.clientX, y: e.clientY }; };
    const onMove = (e) => {
      if (!dragging) return;
      S.yaw -= (e.clientX - dragging.x) * 0.005;
      S.pitch = Math.min(1.2, Math.max(0.12, S.pitch + (e.clientY - dragging.y) * 0.004));
      dragging = { x: e.clientX, y: e.clientY };
    };
    const onUp = () => { dragging = null; };
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const clock = new THREE.Clock();
    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const time = clock.elapsedTime;

      for (const c of creatures) {
        c.turn -= dt;
        if (c.turn <= 0) { c.heading += (Math.random() - 0.5) * 1.6; c.turn = 2 + Math.random() * 4; }
        c.fig.position.x += Math.cos(c.heading) * c.spec.speed * dt;
        c.fig.position.z += Math.sin(c.heading) * c.spec.speed * dt;
        const r = Math.hypot(c.fig.position.x, c.fig.position.z);
        if (r > 920) c.heading += Math.PI;
        c.fig.rotation.y = -c.heading;
        c.fig.position.y = c.spec.key === 'slimer' ? 7 + Math.sin(time * 2 + c.heading) * 1.4 : Math.abs(Math.sin(time * 6 + c.heading)) * 0.35;
      }

      if (S.phase === 'sailing') {
        S.t += dt / 26;
        const t = Math.min(S.t, 1);
        const pos = S.from.clone().lerp(S.to, t);
        pos.y += Math.sin(t * Math.PI) * 55 + Math.sin(time * 1.4) * 1.2;
        argo.position.copy(pos);
        argo.rotation.y = -Math.atan2(S.to.z - S.from.z, S.to.x - S.from.x);
        argo.rotation.z = Math.sin(time * 1.1) * 0.05;
        if (S.raidAt > 0 && t >= S.raidAt) { S.raidAt = -1; startRaid(); }
        else if (t >= 1) {
          const balance = recordCargoPay(1);
          patch({ message: `Clear run — cargo delivered to ${cityByKey(S.dest).name}. ${soulDebtLine(balance)}.` });
          endVoyage(true);
        }
      } else if (S.phase === 'raid') {
        argo.position.y += Math.sin(time * 1.4) * 0.02;
        const side = new THREE.Vector3(Math.sin(argo.rotation.y), 0, Math.cos(argo.rotation.y));
        pirateShip.position.copy(argo.position).addScaledVector(side, 26);
        pirateShip.position.y = argo.position.y + Math.sin(time * 1.7) * 0.8;
        pirateShip.rotation.y = argo.rotation.y;
        pirateShip.rotation.z = Math.sin(time * 1.3) * 0.06;
        const pts = grappleGeo.attributes.position;
        pts.setXYZ(0, argo.position.x, argo.position.y + 12, argo.position.z);
        pts.setXYZ(1, pirateShip.position.x, pirateShip.position.y + 12, pirateShip.position.z);
        pts.needsUpdate = true;
        crewGroup.children.forEach((fig, i) => {
          fig.position.y = 5 + Math.abs(Math.sin(time * 5 + i * 1.7)) * (S.swing > 0 ? 1.6 : 0.5);
          fig.rotation.y = Math.PI / 2 + Math.sin(time * 3 + i) * 0.4;
        });
        S.swing = Math.max(0, S.swing - dt * 1.6);
      } else {
        argo.position.y = 3 + Math.sin(time * 1.2) * 0.7;
        argo.rotation.y += dt * 0.05;
      }

      const focus = argo.position;
      const camDist = S.phase === 'raid' ? 62 : S.dist;
      camera.position.set(
        focus.x + Math.cos(S.yaw) * Math.cos(S.pitch) * camDist,
        focus.y + Math.sin(S.pitch) * camDist + 8,
        focus.z + Math.sin(S.yaw) * Math.cos(S.pitch) * camDist,
      );
      camera.lookAt(focus.x, focus.y + 6, focus.z);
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
        width: 72, height: 72, borderRadius: '50%', border: '2px solid rgba(251,191,36,0.85)',
        background: active ? 'rgba(251,191,36,0.9)' : 'rgba(8,12,28,0.82)',
        color: active ? '#1a1205' : '#fde68a', fontWeight: 800, fontSize: 12,
        letterSpacing: 0.6, cursor: 'pointer', flex: '0 0 auto',
      }}
    >
      {label}
    </button>
  );

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0b1026', overflow: 'hidden' }}>
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />
      <div className="left-[68px] right-[68px]" style={{
        position: 'absolute', top: 10, zIndex: 5, textAlign: 'center',
        color: '#fde68a', pointerEvents: 'none',
      }}>
        <div style={{ fontWeight: 900, letterSpacing: 3, fontSize: 20 }}>ARGO</div>
        <div style={{ fontSize: 13, color: '#e2e8f0', maxWidth: 640, margin: '2px auto' }}>{hud.message}</div>
        <div style={{ fontSize: 13, fontWeight: 700 }}>
          {cityByKey(hud.at).name} → {cityByKey(hud.dest).name}
          {' · '}{soulDebtLine(hud.souls)}
          {hud.phase === 'raid' && ` · You ${hud.playerHp} · Pirates ${hud.pirateHp} · ${hud.deck === 'own' ? 'Your deck' : 'Their deck'}`}
        </div>
      </div>
      {hud.showInfo && (
        <div style={{
          position: 'absolute', top: 96, left: '50%', transform: 'translateX(-50%)',
          zIndex: 6, maxWidth: 560, width: 'calc(100% - 150px)', maxHeight: '55vh', overflowY: 'auto',
          background: 'rgba(8,12,28,0.92)', border: '1px solid rgba(251,191,36,0.6)',
          borderRadius: 16, padding: 16, color: '#e2e8f0', fontSize: 14, lineHeight: 1.55,
        }}>
          <strong style={{ color: '#fde68a' }}>One world, every city.</strong> New York, Paris,
          London, Moscow, Babel, Mega City, Truman, Hawkins and Atlantis stand on one
          landmass, blended together by the lands between them. Creatures roam those lands.
          Sail cargo city to city — space-pirate crews of familiar faces raid the Argo on
          the way. Fight on your deck, or grapple over to theirs for double pay. Fall and
          you die, wake back where you were, and lose 10 souls. No souls left? You owe
          Olympus — the ledger goes negative, funny and friendly, costing nothing real.
          Delivered cargo pays souls back so any debt can be sailed off.
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2" style={{
        position: 'absolute', bottom: 14, left: 0, right: 0, zIndex: 5,
        display: 'flex', justifyContent: 'center', padding: '0 76px',
      }}>
        {orb('CITY', () => stateRef.current?.cycleDest())}
        {orb('SAIL', () => stateRef.current?.sail(), hud.phase === 'sailing')}
        {orb('FIGHT', () => stateRef.current?.fight(), hud.phase === 'raid')}
        {orb('GRAPPLE', () => stateRef.current?.grapple(), hud.deck === 'theirs')}
        {orb('INFO', () => patch({ showInfo: !hud.showInfo }))}
      </div>
    </div>
  );
}
