'use client';
// components/liberty/LibertyWorldScene.jsx — Liberty Harbor world
// (Merlin, Dec 20 2026): spawn on Liberty Island, walk her shore,
// take OUR boat across the harbor to New York or the amusement
// park. Statue/buildings/park solid, Middle-earth horse summon,
// shared day/night law, plus markers only while INFO is open
// (page owns that gate; this scene only projects + raycasts).
import { useEffect, useRef } from 'react';
import { createCharacterDroneSwarm } from '@/lib/drones/character-drone-swarm-three'; // drones follow the character in world (Dec 23 2026)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { guardCanvasContext } from '@/lib/scene-context-guard';
import { buildStatueGlb, TORCH_CUP } from '@/app/statue-of-liberty/glb';
import {
  applyLibertyWraps, paintLibertyWrap, loadLibertyWrap, LIBERTY_WRAPS,
} from '@/app/statue-of-liberty/liberty3d';
import { HOTSPOT_ANCHORS_3D } from '@/app/statue-of-liberty/liberty';
import {
  STATUE_SCALE, STATUE_POS, SPAWN, LAND, DOCKS, PARK,
  nycTowers, allColliders, walkerStep, onLand, nearestDock,
  createBoatState, boatStep,
} from '@/lib/liberty/world';
import { moveVector, dragLook, easeLookOffset } from '@/lib/world/user-world-controls';
import { buildHorseFigure, updateHorseFigure, horseSpeed } from '@/lib/horse/figure';
import {
  dayNightFor, applyDayNightRig, dateMsForSolarTime, getDayNightPlace, fieldStars, starVector,
} from '@/lib/day-night';
import { createTravellingEmbodiment } from '@/lib/characters/travelling-embodiment';

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.MirroredRepeatWrapping;
  t.wrapT = THREE.MirroredRepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  return t;
}

function signTex(text, bg, fg) {
  return canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = fg;
    g.font = '800 52px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  });
}

export default function LibertyWorldScene({ inputRef, horseRef, stateRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const state = stateRef.current;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    const guard = guardCanvasContext(canvas, { label: 'LIBERTY HARBOR' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x8fa8bd);
    scene.fog = new THREE.Fog(0x8fa8bd, 260, 1500);
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 3000);

    const hemi = new THREE.HemisphereLight(0xbfd4e6, 0x3a4038, 0.85);
    const sun = new THREE.DirectionalLight(0xfff1da, 1.7);
    const moonLight = new THREE.DirectionalLight(0x9fb6ff, 0);
    const ambient = new THREE.AmbientLight(0xffffff, 0.25);
    scene.add(hemi, sun, moonLight, ambient);

    // Sky dome in the real harbour-sky wrap, tinted by the shared law.
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(1400, 32, 18),
      new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }),
    );
    skyDome.visible = false;
    scene.add(skyDome);
    loadLibertyWrap(LIBERTY_WRAPS['harbour-sky'], (tex) => {
      skyDome.material.map = tex;
      skyDome.material.needsUpdate = true;
      skyDome.visible = true;
    });

    // Stars + moon disc (night).
    const place0 = getDayNightPlace();
    const starPts = fieldStars()
      .map((st) => starVector(st, Date.now(), place0.lat, place0.lon))
      .filter((v) => v.altDeg > -4);
    const starGeo = new THREE.BufferGeometry();
    {
      const pos = new Float32Array(Math.max(1, starPts.length) * 3);
      starPts.forEach((v, i) => {
        pos[i * 3] = (v.x || 0) * 1300;
        pos[i * 3 + 1] = Math.abs(v.y || 0.4) * 1300;
        pos[i * 3 + 2] = (v.z || 0) * 1300;
      });
      starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    }
    const starMat = new THREE.PointsMaterial({
      color: 0xcfe0ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0,
    });
    const stars = new THREE.Points(starGeo, starMat);
    stars.visible = false;
    scene.add(stars);
    const moonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(46, 24),
      new THREE.MeshBasicMaterial({ color: 0xe8eefc, fog: false }),
    );
    moonDisc.visible = false;
    scene.add(moonDisc);

    // --- harbor water (real wrap, scrolling — light animates) ---
    const waterMat = new THREE.MeshStandardMaterial({
      map: paintLibertyWrap('water'), roughness: 0.8, metalness: 0.05,
    });
    waterMat.map.repeat.set(90, 90);
    const water = new THREE.Mesh(new THREE.CircleGeometry(1500, 48), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = -0.4;
    scene.add(water);
    loadLibertyWrap(LIBERTY_WRAPS['harbour-water'], (tex) => {
      tex.repeat.set(90, 90);
      waterMat.map = tex;
      waterMat.needsUpdate = true;
    });

    const std = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, ...opts });
    const box = (w, h, d, mat, x, y, z, parent = scene) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    };

    // --- land masses ---
    const grassTex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#4a6b46'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = ['#557a4e', '#3f5f3c', '#64855a'][i % 3];
        g.fillRect((i * 37) % w, (i * 91) % h, 3, 6);
      }
    }, [26, 26]);
    const concreteTex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#6d7076'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(30,32,38,0.5)'; g.lineWidth = 3;
      for (let i = 0; i <= 4; i++) {
        g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke();
        g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke();
      }
    }, [40, 40]);
    const boardwalkTex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#9a7a54'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? '#8a6c48' : '#a8885e';
        g.fillRect(0, i * 32, w, 30);
      }
    }, [30, 30]);
    const landMats = {
      'liberty-island': new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }),
      'new-york': new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.95 }),
      'coney-island': new THREE.MeshStandardMaterial({ map: boardwalkTex, roughness: 0.95 }),
    };
    for (const land of LAND) {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(land.r, 44), landMats[land.id]);
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(land.x, 0, land.z);
      scene.add(disc);
      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(land.r, land.r + 3, 1.6, 44, 1, true),
        std(0x5c5648),
      );
      rim.position.set(land.x, -0.8, land.z);
      scene.add(rim);
    }
    // Plaza ring around the statue + path to spawn/dock.
    const plaza = new THREE.Mesh(
      new THREE.CircleGeometry(26, 36),
      new THREE.MeshStandardMaterial({ map: paintLibertyWrap('plaza'), roughness: 0.95 }),
    );
    plaza.material.map.repeat.set(10, 10);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(STATUE_POS.x, 0.03, STATUE_POS.z);
    scene.add(plaza);

    // Trees + lamps on Liberty Island (solid trunks are visual;
    // statue/towers/park carry the colliders).
    const trunkMat = std(0x5a4230);
    const leafMat = std(0x3f6b3a);
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xd8dde2, emissive: 0xffd98a, emissiveIntensity: 0,
    });
    let seed = 42;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    for (let i = 0; i < 46; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 34 + rnd() * 38;
      const x = Math.cos(a) * r;
      const z = -10 + Math.sin(a) * r;
      if (Math.hypot(x - STATUE_POS.x, z - STATUE_POS.z) < 30) continue;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 2.6, 7), trunkMat);
      trunk.position.set(x, 1.3, z);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1.9 + rnd(), 10, 8), leafMat);
      crown.position.set(x, 4 + rnd(), z);
      scene.add(trunk, crown);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const x = STATUE_POS.x + Math.cos(a) * 30;
      const z = STATUE_POS.z + Math.sin(a) * 30;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.4, 6), std(0x2c3138));
      pole.position.set(x, 2.2, z);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), lampMat);
      globe.position.set(x, 4.6, z);
      scene.add(pole, globe);
    }

    // --- the statue herself, scaled into the world ---
    let statue = null;
    let blobUrl = null;
    const flameGroup = new THREE.Group();
    const flameMat = new THREE.MeshStandardMaterial({
      map: paintLibertyWrap('gold'), emissive: 0xff9a3c, emissiveIntensity: 0.55, roughness: 0.35,
    });
    {
      const outer = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), flameMat);
      outer.scale.set(1, 2.1, 1);
      outer.position.y = 0.42;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.55, 14), flameMat);
      tip.position.y = 1.02;
      flameGroup.add(outer, tip);
      flameGroup.scale.setScalar(STATUE_SCALE);
      flameGroup.position.set(
        STATUE_POS.x + TORCH_CUP[0] * STATUE_SCALE,
        (TORCH_CUP[1] + 0.18) * STATUE_SCALE,
        STATUE_POS.z + TORCH_CUP[2] * STATUE_SCALE,
      );
      scene.add(flameGroup);
      loadLibertyWrap(LIBERTY_WRAPS['gold-flame'], (tex) => {
        tex.repeat.set(2, 1.6);
        flameMat.map = tex;
        flameMat.emissiveMap = tex;
        flameMat.needsUpdate = true;
      });
    }
    const torchLight = new THREE.PointLight(0xffb347, 0, 190, 1.6);
    torchLight.position.copy(flameGroup.position);
    scene.add(torchLight);
    try {
      const bytes = buildStatueGlb();
      blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'model/gltf-binary' }));
      new GLTFLoader().loadAsync(blobUrl).then((gltf) => {
        statue = gltf.scene;
        applyLibertyWraps(statue);
        statue.scale.setScalar(STATUE_SCALE);
        statue.position.set(STATUE_POS.x, 0, STATUE_POS.z);
        scene.add(statue);
        state.ui.ready = true;
      }).catch(() => { state.ui.ready = true; });
    } catch (e) { state.ui.ready = true; }

    // --- New York skyline across the harbor, windows lit ---
    const windowTex = canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = '#3c4149'; g.fillRect(0, 0, w, h);
      for (let y = 8; y < h - 8; y += 16) {
        for (let x = 8; x < w - 8; x += 16) {
          g.fillStyle = ((x * 7 + y * 13) % 5 === 0) ? '#2c3038' : '#ffd98a';
          g.fillRect(x, y, 9, 11);
        }
      }
    });
    const towerMat = new THREE.MeshStandardMaterial({
      map: windowTex, emissive: 0xffc978, emissiveMap: windowTex,
      emissiveIntensity: 0.06, roughness: 0.85,
    });
    const roofMat = std(0x2c3038);
    for (const t of nycTowers()) {
      const m = box(t.hw * 2, t.h, t.hd * 2, towerMat, t.x, t.h / 2, t.z);
      m.material = towerMat;
      box(t.hw * 2 + 0.6, 1.2, t.hd * 2 + 0.6, roofMat, t.x, t.h + 0.6, t.z);
      if (t.landmark === 'spire') {
        const spire = new THREE.Mesh(new THREE.ConeGeometry(4.5, 34, 4), std(0x8fa3b8, { metalness: 0.5, roughness: 0.4 }));
        spire.position.set(t.x, t.h + 18, t.z);
        spire.rotation.y = Math.PI / 4;
        scene.add(spire);
      }
      if (t.landmark === 'stepped') {
        box(t.hw * 1.3, 16, t.hd * 1.3, towerMat, t.x, t.h + 8, t.z);
        box(t.hw * 0.7, 14, t.hd * 0.7, towerMat, t.x, t.h + 23, t.z);
      }
    }
    // Waterfront sign so the shore reads as New York from the boat.
    const nycSign = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 11.5),
      new THREE.MeshBasicMaterial({ map: signTex('NEW YORK', '#10141c', '#ffd700') }),
    );
    nycSign.position.set(0, 9, -262);
    scene.add(nycSign);

    // --- amusement park (Coney Island lives in this world) ---
    const parkGroup = new THREE.Group();
    scene.add(parkGroup);
    const wheelGroup = new THREE.Group();
    {
      const { wheel } = PARK;
      const rimMat = std(0xd84a6b, { emissive: 0xd84a6b, emissiveIntensity: 0.25 });
      const rim = new THREE.Mesh(new THREE.TorusGeometry(wheel.r, 0.55, 10, 48), rimMat);
      wheelGroup.add(rim);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, wheel.r, 5), std(0xe8e2d4));
        spoke.position.set(Math.cos(a) * wheel.r / 2, Math.sin(a) * wheel.r / 2, 0);
        spoke.rotation.z = a + Math.PI / 2;
        wheelGroup.add(spoke);
        const cabin = new THREE.Mesh(
          new THREE.SphereGeometry(2.1, 12, 10),
          std([0xffd700, 0x4ac8d8, 0xd84a6b, 0x7ad84a][i % 4], { emissive: 0x222222 }),
        );
        cabin.position.set(Math.cos(a) * wheel.r, Math.sin(a) * wheel.r, 0);
        wheelGroup.add(cabin);
      }
      wheelGroup.position.set(wheel.x, wheel.hubY, wheel.z);
      parkGroup.add(wheelGroup);
      for (const s of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, wheel.hubY + 4, 7), std(0x8a8f98));
        leg.position.set(wheel.x + s * 7, (wheel.hubY + 4) / 2 - 2, wheel.z);
        leg.rotation.z = s * 0.24;
        parkGroup.add(leg);
      }
    }
    const carouselGroup = new THREE.Group();
    {
      const { carousel } = PARK;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(carousel.r, carousel.r, 1, 24), std(0x7a4a8a));
      base.position.set(carousel.x, 0.5, carousel.z);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(carousel.r + 2.5, 6, 24), std(0xd84a6b));
      roof.position.set(carousel.x, 11, carousel.z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 9, 8), std(0xffd700));
      pole.position.set(carousel.x, 5, carousel.z);
      parkGroup.add(base, roof, pole);
      carouselGroup.position.set(carousel.x, 0, carousel.z);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const horse = box(2.4, 1.5, 0.9, std([0xf2ead8, 0x4ac8d8, 0xffd700][i % 3]),
          Math.cos(a) * 7.5, 2.6, Math.sin(a) * 7.5, carouselGroup);
        horse.rotation.y = -a;
      }
      parkGroup.add(carouselGroup);
    }
    {
      // Coaster: a closed hill loop on supports.
      const { coaster } = PARK;
      const pts = [];
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        const hill = 9 + Math.max(0, Math.sin(a * 3)) * 17 + Math.max(0, Math.cos(a * 2)) * 8;
        pts.push(new THREE.Vector3(
          coaster.x + Math.cos(a) * coaster.r, hill, coaster.z + Math.sin(a) * coaster.r * 0.72,
        ));
      }
      const curve = new THREE.CatmullRomCurve3(pts, true);
      const track = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 140, 0.42, 7, true),
        std(0xe8e2d4, { emissive: 0x333333 }),
      );
      parkGroup.add(track);
      for (let i = 0; i < 16; i++) {
        const p = curve.getPoint(i / 16);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, p.y, 6), std(0x8a5a3a));
        leg.position.set(p.x, p.y / 2, p.z);
        parkGroup.add(leg);
      }
      const train = box(6, 1.8, 2.2, std(0xd84a2a), coaster.x, 12, coaster.z, parkGroup);
      parkGroup.userData.coasterCurve = curve;
      parkGroup.userData.coasterTrain = train;
    }
    {
      const { tower } = PARK;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, tower.h, 10), std(0xb8bec8));
      shaft.position.set(tower.x, tower.h / 2, tower.z);
      const cabin = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 4.5, 14), std(0x4ac8d8, { emissive: 0x11333a }));
      cabin.position.set(tower.x, tower.h - 6, tower.z);
      parkGroup.add(shaft, cabin);
      parkGroup.userData.towerCabin = cabin;
      for (const s of PARK.stalls) {
        box(8, 4.4, 6, std(0xf2ead8), s.x, 2.2, s.z, parkGroup);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(6.4, 3, 4), std(0xd84a6b));
        roof.position.set(s.x, 5.9, s.z);
        roof.rotation.y = Math.PI / 4;
        parkGroup.add(roof);
      }
      const parkSign = new THREE.Mesh(
        new THREE.PlaneGeometry(52, 13),
        new THREE.MeshBasicMaterial({ map: signTex('AMUSEMENT PARK', '#2a0f1e', '#ff9ac8') }),
      );
      parkSign.position.set(PARK.centre.x - 46, 10, PARK.centre.z - 52);
      parkSign.rotation.y = -Math.PI / 3.2;
      parkGroup.add(parkSign);
    }

    // --- docks ---
    const dockMat = std(0x7a5c3e);
    for (const d of DOCKS) {
      const plank = box(22, 0.7, 7, dockMat, d.x, 0.35, d.z);
      plank.rotation.y = -d.yaw + Math.PI / 2;
      for (const [ox, oz] of [[-9, -2.6], [9, -2.6], [-9, 2.6], [9, 2.6]]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.6, 7), dockMat);
        const cos = Math.cos(-d.yaw + Math.PI / 2), sin = Math.sin(-d.yaw + Math.PI / 2);
        post.position.set(d.x + ox * cos - oz * sin, 0.4, d.z - ox * sin - oz * cos);
        scene.add(post);
      }
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(15, 3.75),
        new THREE.MeshBasicMaterial({ map: signTex(d.label.toUpperCase(), '#10141c', '#ffd700'), side: THREE.DoubleSide }),
      );
      sign.position.set(d.x, 5.2, d.z);
      sign.rotation.y = -d.yaw;
      scene.add(sign);
    }

    // --- OUR boat: the Olympus ferry ---
    const boatGroup = new THREE.Group();
    {
      const hullMat = std(0x1e4a6b, { roughness: 0.6 });
      const hull = box(5.4, 2.2, 15, hullMat, 0, 0.6, 0, boatGroup);
      hull.geometry.translate(0, 0, 0);
      const bow = new THREE.Mesh(new THREE.ConeGeometry(2.7, 5.5, 4), hullMat);
      bow.rotation.x = -Math.PI / 2;
      bow.rotation.y = Math.PI / 4;
      bow.scale.y = 1;
      bow.position.set(0, 0.6, -9.6);
      boatGroup.add(bow);
      box(5.8, 0.5, 15.6, std(0xd8cfbc), 0, 1.9, 0, boatGroup); // deck
      box(4.2, 2.8, 6.5, std(0xf2ead8), 0, 3.5, 1.6, boatGroup); // cabin
      box(4.6, 0.4, 7.2, std(0xd84a2a), 0, 5.1, 1.6, boatGroup); // roof
      box(3.6, 1.1, 0.2, std(0x22384a, { emissive: 0xffe2a0, emissiveIntensity: 0.35 }), 0, 4.1, -1.75, boatGroup);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 7.5, 7), std(0x8a8f98));
      mast.position.set(0, 6.4, -3.4);
      boatGroup.add(mast);
      const flag = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 1.5),
        new THREE.MeshBasicMaterial({ map: signTex('OLYMPUS', '#10141c', '#ffd700'), side: THREE.DoubleSide }),
      );
      flag.position.set(1.35, 9.4, -3.4);
      boatGroup.add(flag);
      const nameBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(9, 2.1),
        new THREE.MeshBasicMaterial({ map: signTex('OLYMPUS FERRY', '#1e4a6b', '#ffffff') }),
      );
      nameBoard.position.set(2.76, 1.1, 0);
      nameBoard.rotation.y = Math.PI / 2;
      boatGroup.add(nameBoard);
      const wake = new THREE.Mesh(
        new THREE.PlaneGeometry(7, 20),
        new THREE.MeshBasicMaterial({ color: 0xdff2ff, transparent: true, opacity: 0 }),
      );
      wake.rotation.x = -Math.PI / 2;
      wake.position.set(0, -0.15, 16);
      boatGroup.add(wake);
      boatGroup.userData.wake = wake;
    }
    scene.add(boatGroup);

    // --- player avatar + Middle-earth horse ---
    const avatar = new THREE.Group();
    {
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.95, 6, 12), std(0x2a6bd8));
      body.position.y = 1.05;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), std(0xe8b88a));
      head.position.y = 2.05;
      avatar.add(body, head);
    }
    scene.add(avatar);
    // TRAVELLING CHARACTER (Merlin, Dec 21 2026): who you leave
    // Skyscraper as is who you walk Liberty Harbor as — roster
    // GLB at the avatar's footprint; avatar stands with no pick.
    const traveller = createTravellingEmbodiment({
      parent: scene, surface: 'statue-of-liberty',
      procSize: { x: 0.84, y: 2.2, z: 0.84 },
    });
    const horseFig = buildHorseFigure(THREE);
    scene.add(horseFig);

    const colliders = allColliders();
    const player = { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw };
    const droneSwarm = createCharacterDroneSwarm();
    scene.add(droneSwarm.group); // drones follow the character in world
    let boat = createBoatState();
    let lookOffset = 0;
    let lookPitch = 0.32;
    let mode = 'walk'; // walk | boat
    let night = 0;

    // Projection for the INFO plus markers (page renders them).
    const _v = new THREE.Vector3();
    state.project = (id) => {
      const a = HOTSPOT_ANCHORS_3D[id];
      if (!a) return null;
      _v.set(
        STATUE_POS.x + a[0] * STATUE_SCALE,
        a[1] * STATUE_SCALE,
        STATUE_POS.z + a[2] * STATUE_SCALE,
      ).project(camera);
      const behind = _v.z > 1 || _v.z < -1;
      return {
        x: (_v.x * 0.5 + 0.5) * (canvas.clientWidth || 1),
        y: (-_v.y * 0.5 + 0.5) * (canvas.clientHeight || 1),
        visible: !behind && _v.x > -1.05 && _v.x < 1.05 && _v.y > -1.05 && _v.y < 1.05,
      };
    };

    // Drag look + tap-a-part-of-Liberty (INFO mode only, page gate).
    let drag = null;
    const onDown = (e) => { if (!drag) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; };
    const onMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      const next = dragLook(lookOffset, lookPitch, dx, dy, 0.005, 1.0);
      lookOffset = next.offset;
      lookPitch = Math.max(-0.15, next.pitch);
      drag.x = e.clientX; drag.y = e.clientY;
    };
    const onUp = (e) => {
      if (drag && e.pointerId !== drag.id) return;
      const wasTap = drag && drag.moved < 9;
      drag = null;
      if (!wasTap || !state.infoOpen || !statue) return;
      const r = canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1,
      );
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObject(statue, true);
      if (!hits.length) return;
      let best = null; let bestD = Infinity;
      for (const [id, a] of Object.entries(HOTSPOT_ANCHORS_3D)) {
        const d = hits[0].point.distanceTo(new THREE.Vector3(
          STATUE_POS.x + a[0] * STATUE_SCALE, a[1] * STATUE_SCALE, STATUE_POS.z + a[2] * STATUE_SCALE,
        ));
        if (d < bestD) { bestD = d; best = id; }
      }
      if (best) state.ui.poiTap = best;
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);

    const resize = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    let last = performance.now();
    let clock = 0;
    let skyAt = 0;

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (guard.isLost()) return;
      clock += dt;
      const inp = inputRef.current || { x: 0, y: 0 };
      const moving = Math.hypot(inp.x || 0, inp.y || 0) > 0.08;
      const mounted = mode === 'walk' && horseRef.current
        && horseRef.current.status === 'mounted';

      // Actions from the page orbs.
      if (state.action === 'board' && mode === 'walk'
        && Math.hypot(player.x - boat.x, player.z - boat.z) < 17) {
        mode = 'boat';
        boat.speed = 0;
      }
      if (state.action === 'disembark' && mode === 'boat') {
        const near = nearestDock(boat.x, boat.z, 20);
        if (near) {
          mode = 'walk';
          player.x = near.dock.x;
          player.z = near.dock.z;
          player.yaw = boat.yaw;
          boat.speed = 0;
        }
      }
      state.action = null;

      if (mode === 'boat') {
        boat = boatStep(boat, inp.x || 0, inp.y || 0, dt);
        player.x = boat.x;
        player.z = boat.z;
        player.yaw = boat.yaw;
      } else if (moving) {
        const camYaw = player.yaw + lookOffset;
        const mv = moveVector(camYaw, inp.x || 0, inp.y || 0);
        const speed = mounted ? horseSpeed(horseRef.current, 8) : 7.2;
        const mag = Math.min(1, Math.hypot(inp.x || 0, inp.y || 0));
        const next = walkerStep(
          player, mv.x * speed * mag * dt, mv.z * speed * mag * dt,
          mounted ? 0.85 : 0.45, colliders,
        );
        player.x = next.x;
        player.z = next.z;
        const targetYaw = Math.atan2(-mv.x, -mv.z);
        let dy = targetYaw - player.yaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        player.yaw += dy * Math.min(1, dt * 7);
        lookOffset = easeLookOffset(lookOffset, dt, true);
      }

      // Figures.
      const deckY = mode === 'boat' ? 2.15 : 0;
      avatar.position.set(player.x, deckY + (mounted ? 1.55 : 0), player.z);
      avatar.rotation.y = player.yaw + Math.PI;
      avatar.visible = true;
      if (traveller.update({
        x: avatar.position.x, y: avatar.position.y, z: avatar.position.z,
        yaw: avatar.rotation.y,
        pose: mounted || mode === 'boat' ? 'seated' : undefined,
        speed: moving ? 6 : 0, hidden: false, dt, now: clock,
      })) avatar.visible = false;
      if (horseRef.current) {
        updateHorseFigure(horseFig, horseRef.current, {
          x: player.x, y: 0, z: player.z, yaw: player.yaw,
          speed: mounted && moving ? horseSpeed(horseRef.current, 8) : 0,
        }, dt);
      }
      horseFig.visible = mode === 'walk';
      boatGroup.position.set(boat.x, Math.sin(clock * 1.4) * 0.14, boat.z);
      boatGroup.rotation.y = boat.yaw + Math.PI;
      boatGroup.rotation.z = Math.sin(clock * 1.1) * 0.012;
      boatGroup.userData.wake.material.opacity = Math.min(0.4, Math.abs(boat.speed) * 0.025);

      // Park life + flame roll + water scroll (light animates).
      wheelGroup.rotation.z = clock * 0.16;
      carouselGroup.rotation.y = clock * 0.55;
      {
        const curve = parkGroup.userData.coasterCurve;
        const train = parkGroup.userData.coasterTrain;
        const u = (clock * 0.045) % 1;
        const p = curve.getPoint(u);
        const ahead = curve.getPoint((u + 0.012) % 1);
        train.position.set(p.x, p.y + 1.2, p.z);
        train.lookAt(ahead.x, ahead.y + 1.2, ahead.z);
      }
      parkGroup.userData.towerCabin.position.y = PARK.tower.h - 6 + Math.sin(clock * 0.35) * 9;
      flameGroup.rotation.y = clock * 2.6;
      flameGroup.rotation.z = Math.sin(clock * 3.1) * 0.09;
      if (flameMat.map) flameMat.map.offset.y = -(clock * 0.55 % 1);
      if (waterMat.map) {
        waterMat.map.offset.x = (clock * 0.005) % 1;
        waterMat.map.offset.y = (clock * 0.0035) % 1;
      }
      skyDome.rotation.y = clock * 0.004;
      skyDome.position.set(player.x, 0, player.z);
      stars.position.set(player.x, 0, player.z);

      // Shared day/night law, true local sun/moon (Sydney fallback).
      if (now - skyAt > 500) {
        skyAt = now;
        const place = getDayNightPlace();
        const skyMode = state.skyMode || 'auto';
        const when = skyMode === 'day'
          ? dateMsForSolarTime(0.5, place.lat, place.lon)
          : skyMode === 'night'
            ? dateMsForSolarTime(0, place.lat, place.lon)
            : Date.now();
        const dn = dayNightFor(when, place.lat, place.lon);
        night = dn.night;
        applyDayNightRig(
          { sunLight: sun, moonLight, hemiLight: hemi, ambientLight: ambient, fog: scene.fog, background: scene.background },
          dn.palette, dn.sunVec, dn.moon, dn.moonVec,
        );
        hemi.intensity = Math.max(0.34, hemi.intensity); // ambient floor
        starMat.opacity = night * 0.9;
        stars.visible = night > 0.03;
        moonDisc.visible = night > 0.05 && dn.moon.altDeg > -2;
        moonDisc.position.set(
          player.x + dn.moonVec.x * 1250,
          Math.max(140, dn.moonVec.y * 1250),
          player.z + dn.moonVec.z * 1250,
        );
        moonDisc.lookAt(camera.position);
        skyDome.material.color.setScalar(1 - night * 0.68);
        towerMat.emissiveIntensity = 0.06 + night * 0.85;
        lampMat.emissiveIntensity = night * 1.6;
        torchLight.intensity = night * 2600;
        flameMat.emissiveIntensity = 0.55 + night * 1.35;
        state.ui.clock = dn.clock;
        state.ui.phase = dn.phase;
      }

      // Camera: centred behind, swipe look eases back while moving.
      const camYaw = player.yaw + lookOffset;
      const dist = mode === 'boat' ? 30 : 12.5;
      const camY = deckY + 3.2 + Math.sin(lookPitch) * dist * 0.72;
      camera.position.set(
        player.x + Math.sin(camYaw) * Math.cos(lookPitch) * dist,
        Math.max(1.6, camY),
        player.z + Math.cos(camYaw) * Math.cos(lookPitch) * dist,
      );
      camera.lookAt(
        player.x - Math.sin(camYaw) * 9,
        deckY + 3.4,
        player.z - Math.cos(camYaw) * 9,
      );

      // UI truth for the page (minimap + contextual orbs).
      const nearBoat = Math.hypot(player.x - boat.x, player.z - boat.z) < 17;
      const near = nearestDock(boat.x, boat.z, 20);
      state.ui.mode = mode;
      state.ui.x = player.x;
      state.ui.z = player.z;
      state.ui.yaw = player.yaw;
      state.ui.boatX = boat.x;
      state.ui.boatZ = boat.z;
      state.ui.boatSpeed = boat.speed;
      state.ui.nearBoat = mode === 'walk' && nearBoat;
      state.ui.canDisembark = mode === 'boat' && !!near && Math.abs(boat.speed) < 2.5;
      state.ui.dockLabel = near ? near.dock.label : null;
      state.ui.atPark = mode === 'walk'
        && Math.hypot(player.x - PARK.centre.x, player.z - PARK.centre.z) < 125;
      state.ui.onLand = onLand(player.x, player.z);

      droneSwarm.update(dt, { x: player.x, y: 0, z: player.z, yaw: player.yaw });
renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      traveller.dispose();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      guard.dispose();
      scene.traverse((obj) => {
        if (obj.isMesh || obj.isPoints) {
          if (obj.geometry) obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m && m.dispose());
        }
      });
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      renderer.dispose();
    };
  }, [inputRef, horseRef, stateRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Liberty Harbor world"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
    />
  );
}
