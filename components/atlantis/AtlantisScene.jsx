'use client';

// components/atlantis/AtlantisScene.jsx — the walkable Olympus
// Anchor. Same world law in both modes (lib/atlantis/city.js):
// SCALED PROTOTYPE island at 1:20 first, LITERAL 5KM on the
// toggle. Circular districts, exactly 500 instanced housing
// units, soil + forest on a titanium honeycomb deck, hull and
// 85 m draft below the waterline, 24 animated azimuth thrusters,
// Aegis Dome with a 360° roll simulation, fish / bubbles / light
// rays, third-person character (back + backpack to camera),
// joystick true directions, walk + fly/swim, no barriers.
// Literal mode: instanced everything, chunk LOD culling for
// trees/honeycomb, DPR capped — a 5 km island on a phone.

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  DISTRICTS, RINGS, benchLayout, buildColliders, dockSpec,
  dpsReadout, layoutCity, lodTier, modeSpec, nearestSeat,
  portalPassed, portalSpawn, resolveCollisions, rollAngle,
  stepBoat, stepPlayer,
} from '@/lib/atlantis/city';
import { createTravellingEmbodiment } from '@/lib/characters/travelling-embodiment';

function canvasTexture(draw, size = 256) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  draw(c.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function AtlantisScene({ inputRef, flyRef, scaleMode, rollRef, onHud, commandRef }) {
  const mountRef = useRef(null);
  const hudRef = useRef(onHud);
  hudRef.current = onHud;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;
    const spec = modeSpec(scaleMode);
    const city = layoutCity(scaleMode);
    const R = spec.radius;
    const literal = scaleMode === 'literal';

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, spec.dprCap));
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#04263e');
    scene.fog = new THREE.FogExp2('#06334e', literal ? 0.00013 : 0.0015);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, spec.far);
    scene.add(new THREE.HemisphereLight('#bfe9ff', '#0a2e22', 1.15));
    scene.add(new THREE.AmbientLight('#7fc4e8', 0.55)); // ambient floor: nothing fully dark
    const sun = new THREE.DirectionalLight('#fff3d6', 1.6);
    sun.position.set(R * 0.6, R * 0.9, R * 0.35);
    scene.add(sun);

    const island = new THREE.Group();
    scene.add(island);
    const disposables = [];
    const track = (o) => { disposables.push(o); return o; };
    const mat = (opts) => track(new THREE.MeshStandardMaterial(opts));

    // --- Deck: soil disc + district wedges + ring roads + avenues
    const deckTex = track(canvasTexture((g, s) => {
      g.fillStyle = '#2e5d3a'; g.fillRect(0, 0, s, s);
      g.strokeStyle = 'rgba(190,220,200,0.35)'; g.lineWidth = 2;
      for (let i = 0; i < 8; i += 1) for (let j = 0; j < 8; j += 1) {
        const x = i * 32 + (j % 2) * 16; const y = j * 32;
        g.beginPath();
        for (let k = 0; k < 6; k += 1) {
          const a = (k / 6) * Math.PI * 2;
          const px = x + Math.cos(a) * 15; const py = y + Math.sin(a) * 15;
          if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath(); g.stroke();
      }
    }));
    deckTex.repeat.set(literal ? 90 : 26, literal ? 90 : 26);
    const deck = new THREE.Mesh(
      track(new THREE.CircleGeometry(R, 96)),
      mat({ map: deckTex, roughness: 0.95 }),
    );
    deck.rotation.x = -Math.PI / 2;
    island.add(deck);

    DISTRICTS.forEach((d, i) => {
      const step = (Math.PI * 2) / DISTRICTS.length;
      const wedge = new THREE.Mesh(
        track(new THREE.CircleGeometry(R * 0.985, 24, i * step, step)),
        mat({ color: d.color, transparent: true, opacity: 0.34, roughness: 1 }),
      );
      wedge.rotation.x = -Math.PI / 2;
      wedge.position.y = 0.06;
      island.add(wedge);
    });
    const roadMat = mat({ color: '#cfd8dc', roughness: 0.8 });
    [RINGS.plaza[1], RINGS.forest[0], RINGS.forest[1], RINGS.rim[0]].forEach((f) => {
      const ring = new THREE.Mesh(
        track(new THREE.RingGeometry(R * f - (literal ? 9 : 1.6), R * f + (literal ? 9 : 1.6), 96)),
        roadMat,
      );
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.14;
      island.add(ring);
    });
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const ave = new THREE.Mesh(
        track(new THREE.BoxGeometry(literal ? 22 : 3.4, 0.24, R * 0.94)),
        roadMat,
      );
      ave.position.set(Math.cos(a) * R * 0.5, 0.12, Math.sin(a) * R * 0.5);
      ave.rotation.y = -a + Math.PI / 2;
      island.add(ave);
    }
    const dummy = new THREE.Object3D();
    // --- Paths between all buildings (Merlin, Dec 22 2026):
    // ring streets through every band, radial lanes plaza->rim
    // (avenues above are the wide six), a frontage path from
    // every housing unit to its street. Paving wrap mirrored on
    // every edge, lit cyan edges so routes read at night.
    const pathTex = track(canvasTexture((g, s) => {
      g.fillStyle = '#b8c4c2'; g.fillRect(0, 0, s, s);
      g.strokeStyle = 'rgba(40,70,80,0.55)'; g.lineWidth = 3;
      for (let i = 0; i <= 4; i += 1) {
        g.beginPath(); g.moveTo(0, i * 64); g.lineTo(s, i * 64); g.stroke();
        g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, s); g.stroke();
      }
      g.fillStyle = 'rgba(0,229,255,0.5)';
      g.fillRect(0, 124, s, 8);
    }));
    pathTex.wrapS = THREE.MirroredRepeatWrapping;
    pathTex.wrapT = THREE.MirroredRepeatWrapping;
    pathTex.repeat.set(Math.max(24, R / 4), Math.max(24, R / 4));
    const pathMat = mat({
      map: pathTex, roughness: 0.85,
      emissive: '#0b3d4a', emissiveIntensity: 0.55,
    });
    const edgeMat = track(new THREE.MeshBasicMaterial({
      color: '#37e0ff', transparent: true, opacity: 0.5,
    }));
    const pw = city.paths.width;
    city.paths.streets.forEach((streetR) => {
      const street = new THREE.Mesh(
        track(new THREE.RingGeometry(streetR - pw / 2, streetR + pw / 2, 128)),
        pathMat,
      );
      street.rotation.x = -Math.PI / 2; street.position.y = 0.1;
      island.add(street);
      const edgeW = literal ? 0.55 : 0.2;
      [streetR - pw / 2, streetR + pw / 2 - edgeW].forEach((edgeR) => {
        const edge = new THREE.Mesh(
          track(new THREE.RingGeometry(edgeR, edgeR + edgeW, 128)),
          edgeMat,
        );
        edge.rotation.x = -Math.PI / 2; edge.position.y = 0.13;
        island.add(edge);
      });
    });
    // Radial lanes (non-avenue spokes; avenues drawn above).
    const laneAngles = [];
    for (let i = 0; i < city.paths.spokes; i += 1) {
      if (i % (city.paths.spokes / 6) === 0) continue;
      laneAngles.push((i / city.paths.spokes) * Math.PI * 2);
    }
    const laneLen = city.paths.laneOuter - city.paths.laneInner;
    const laneMid = (city.paths.laneOuter + city.paths.laneInner) / 2;
    const laneMesh = new THREE.InstancedMesh(
      track(new THREE.BoxGeometry(1, 1, 1)), pathMat, laneAngles.length,
    );
    laneAngles.forEach((a, i) => {
      dummy.position.set(Math.cos(a) * laneMid, 0.05, Math.sin(a) * laneMid);
      dummy.rotation.set(0, -a + Math.PI / 2, 0);
      dummy.scale.set(pw, 0.1, laneLen);
      dummy.updateMatrix();
      laneMesh.setMatrixAt(i, dummy.matrix);
    });
    laneMesh.instanceMatrix.needsUpdate = true;
    island.add(laneMesh);
    // Frontage path from every unit's door to its street.
    const frontMesh = new THREE.InstancedMesh(
      track(new THREE.BoxGeometry(1, 1, 1)), pathMat, city.paths.frontages.length,
    );
    city.paths.frontages.forEach((f, i) => {
      dummy.position.set(f.x, 0.06, f.z);
      dummy.rotation.set(0, -f.angle + Math.PI / 2, 0);
      dummy.scale.set(f.width, 0.12, f.length);
      dummy.updateMatrix();
      frontMesh.setMatrixAt(i, dummy.matrix);
    });
    frontMesh.instanceMatrix.needsUpdate = true;
    island.add(frontMesh);

    // Plaza + Anchor spire at the centre.
    const plaza = new THREE.Mesh(
      track(new THREE.CircleGeometry(R * RINGS.plaza[1], 48)),
      mat({ color: '#e8dcc0', roughness: 0.7 }),
    );
    plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.18;
    island.add(plaza);
    const spireH = literal ? 260 : 34;
    const spire = new THREE.Mesh(
      track(new THREE.CylinderGeometry(literal ? 14 : 2.2, literal ? 30 : 4.6, spireH, 12)),
      mat({ color: '#d7e6ee', metalness: 0.55, roughness: 0.35 }),
    );
    spire.position.y = spireH / 2;
    island.add(spire);
    const beacon = new THREE.Mesh(
      track(new THREE.SphereGeometry(literal ? 17 : 3, 20, 14)),
      mat({ color: '#00e5ff', emissive: '#00b8d4', emissiveIntensity: 1.6 }),
    );
    beacon.position.y = spireH + (literal ? 14 : 2.6);
    island.add(beacon);

    // --- Central pentagon: 5 benches facing outward, 5 seats
    // each (Merlin, Dec 22 2026). Pentagon paving + lit edges,
    // benches are the five sides, backs to the spire.
    const benches = benchLayout(scaleMode);
    const pentagonDisc = new THREE.Mesh(
      track(new THREE.CircleGeometry(benches.radius * 1.12, 5)),
      mat({ color: '#d9c9a3', roughness: 0.75 }),
    );
    pentagonDisc.rotation.x = -Math.PI / 2;
    pentagonDisc.rotation.z = Math.PI / 2 + Math.PI / 5;
    pentagonDisc.position.y = 0.22;
    island.add(pentagonDisc);
    const benchWood = mat({ color: '#7a4a28', roughness: 0.85 });
    const benchFrame = mat({ color: '#2c4a56', metalness: 0.7, roughness: 0.4 });
    const seatMarkMat = track(new THREE.MeshBasicMaterial({
      color: '#37e0ff', transparent: true, opacity: 0.55,
    }));
    const benchHitMeshes = [];
    benches.benches.forEach((bench) => {
      const group = new THREE.Group();
      group.position.set(bench.x, 0, bench.z);
      group.rotation.y = Math.atan2(bench.nx, bench.nz); // local +Z faces outward
      for (let slat = 0; slat < 3; slat += 1) {
        const seatSlat = new THREE.Mesh(
          track(new THREE.BoxGeometry(bench.length, 0.09, 0.17)), benchWood,
        );
        seatSlat.position.set(0, bench.seatHeight, -0.21 + slat * 0.21);
        seatSlat.userData.benchIndex = bench.i;
        group.add(seatSlat);
        benchHitMeshes.push(seatSlat);
      }
      for (let slat = 0; slat < 2; slat += 1) {
        const backSlat = new THREE.Mesh(
          track(new THREE.BoxGeometry(bench.length, 0.16, 0.07)), benchWood,
        );
        backSlat.position.set(0, bench.seatHeight + 0.34 + slat * 0.26, -bench.depth / 2);
        backSlat.rotation.x = -0.16;
        backSlat.userData.benchIndex = bench.i;
        group.add(backSlat);
        benchHitMeshes.push(backSlat);
      }
      [-0.44, 0, 0.44].forEach((f) => {
        const leg = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.14, bench.seatHeight, bench.depth)), benchFrame,
        );
        leg.position.set(bench.length * f, bench.seatHeight / 2, 0);
        group.add(leg);
        const backPost = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.12, 1.02, 0.12)), benchFrame,
        );
        backPost.position.set(bench.length * f, 0.51, -bench.depth / 2);
        group.add(backPost);
      });
      bench.seats.forEach((seat) => {
        const off = (seat.x - bench.x) * bench.tx + (seat.z - bench.z) * bench.tz;
        const mark = new THREE.Mesh(
          track(new THREE.CircleGeometry(0.3, 20)), seatMarkMat,
        );
        mark.rotation.x = -Math.PI / 2;
        mark.position.set(off, bench.seatHeight + 0.06, 0.02);
        group.add(mark);
      });
      island.add(group);
    });
    // Lit pentagon edges between the vertices.
    benches.vertices.forEach((v, i) => {
      const next = benches.vertices[(i + 1) % benches.vertices.length];
      const len = Math.hypot(next.x - v.x, next.z - v.z);
      const edge = new THREE.Mesh(
        track(new THREE.BoxGeometry(len, 0.07, literal ? 0.8 : 0.28)),
        track(new THREE.MeshBasicMaterial({ color: '#37e0ff', transparent: true, opacity: 0.65 })),
      );
      edge.position.set((v.x + next.x) / 2, 0.27, (v.z + next.z) / 2);
      edge.rotation.y = -Math.atan2(next.z - v.z, next.x - v.x);
      island.add(edge);
    });

    // --- East dock + speedboat (Merlin, Dec 22 2026): pier
    // ramps from the rim promenade down to the water, boat moors
    // beside the end. Walk the edge, board, drive 200 m out.
    const dock = dockSpec(scaleMode);
    const dockGroup = new THREE.Group();
    scene.add(dockGroup);
    const plankMat = mat({ color: '#8a6238', roughness: 0.9 });
    const plankCount = Math.ceil(dock.dockEndR - dock.dockStartR);
    for (let i = 0; i < plankCount; i += 1) {
      const px = dock.dockStartR + i + 0.5;
      const t = (px - dock.dockStartR) / (dock.dockEndR - dock.dockStartR);
      const plank = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.92, 0.16, dock.width)), plankMat,
      );
      plank.position.set(px, dock.endY * t - 0.08, 0);
      dockGroup.add(plank);
      if (i % 4 === 0) {
        [-1, 1].forEach((side) => {
          const postH = Math.abs(dock.waterY) + 2.4;
          const post = new THREE.Mesh(
            track(new THREE.CylinderGeometry(0.16, 0.16, postH, 8)), benchFrame,
          );
          post.position.set(px, dock.endY * t - postH / 2 + 0.5, side * (dock.width / 2 - 0.2));
          dockGroup.add(post);
        });
      }
    }
    const dockLightMat = track(new THREE.MeshBasicMaterial({ color: '#ffd98a' }));
    for (let i = 0; i <= 4; i += 1) {
      const px = dock.dockStartR + ((dock.dockEndR - dock.dockStartR) * i) / 4;
      const t = i / 4;
      [-1, 1].forEach((side) => {
        const lamp = new THREE.Mesh(track(new THREE.SphereGeometry(0.17, 12, 8)), dockLightMat);
        lamp.position.set(px, dock.endY * t + 0.85, side * (dock.width / 2 - 0.15));
        dockGroup.add(lamp);
      });
    }
    // Speedboat: hull, bow, deck, windshield, seats, outboard.
    const boatGroup = new THREE.Group();
    const hullMat = mat({ color: '#f2f5f7', roughness: 0.35, metalness: 0.15 });
    const stripeMat = mat({ color: '#00b8d4', emissive: '#006b7a', emissiveIntensity: 0.8, roughness: 0.4 });
    const boatHull = new THREE.Mesh(
      track(new THREE.BoxGeometry(dock.boat.beam, 0.85, dock.boat.length * 0.72)), hullMat,
    );
    boatHull.position.y = 0.45;
    boatGroup.add(boatHull);
    const bow = new THREE.Mesh(
      track(new THREE.ConeGeometry(dock.boat.beam * 0.5, dock.boat.length * 0.34, 4)), hullMat,
    );
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.scale.set(1, 1, 0.62);
    bow.position.set(0, 0.45, dock.boat.length * 0.5);
    boatGroup.add(bow);
    const stripe = new THREE.Mesh(
      track(new THREE.BoxGeometry(dock.boat.beam + 0.06, 0.2, dock.boat.length * 0.74)), stripeMat,
    );
    stripe.position.y = 0.72;
    boatGroup.add(stripe);
    const windshield = new THREE.Mesh(
      track(new THREE.BoxGeometry(dock.boat.beam * 0.78, 0.62, 0.08)),
      mat({ color: '#9fe8ff', transparent: true, opacity: 0.5, roughness: 0.15 }),
    );
    windshield.position.set(0, 1.22, 1.15);
    windshield.rotation.x = -0.32;
    boatGroup.add(windshield);
    [[-0.55, 0.35], [0.55, 0.35], [-0.55, -1.15], [0.55, -1.15]].forEach(([sx, sz]) => {
      const boatSeat = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.85, 0.55, 0.8)),
        mat({ color: '#14608a', roughness: 0.8 }),
      );
      boatSeat.position.set(sx, 0.95, sz);
      boatGroup.add(boatSeat);
    });
    const motor = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.55, 1.05, 0.45)),
      mat({ color: '#22303a', metalness: 0.6, roughness: 0.4 }),
    );
    motor.position.set(0, 0.75, -dock.boat.length * 0.42);
    boatGroup.add(motor);
    boatGroup.position.set(dock.boat.x, dock.boat.y, dock.boat.z);
    boatGroup.rotation.y = dock.boat.heading;
    scene.add(boatGroup);
    // Perfect Storm portal, hidden until 200 m out.
    const portalGroup = new THREE.Group();
    const portalRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(7, 0.38, 12, 48)),
      mat({ color: '#37e0ff', emissive: '#00b8d4', emissiveIntensity: 2.2, roughness: 0.3 }),
    );
    portalGroup.add(portalRing);
    const portalDisc = new THREE.Mesh(
      track(new THREE.CircleGeometry(6.7, 40)),
      track(new THREE.MeshBasicMaterial({
        color: '#0a4a66', transparent: true, opacity: 0.55, side: THREE.DoubleSide,
      })),
    );
    portalGroup.add(portalDisc);
    const portalLabelTex = track(canvasTexture((g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#bff1ff';
      g.font = 'bold 34px sans-serif';
      g.textAlign = 'center';
      g.fillText('PERFECT', s / 2, s / 2 - 8);
      g.fillText('STORM', s / 2, s / 2 + 34);
    }));
    const portalLabel = new THREE.Sprite(track(new THREE.SpriteMaterial({
      map: portalLabelTex, transparent: true, depthWrite: false,
    })));
    portalLabel.scale.set(11, 11, 1);
    portalLabel.position.y = 9.2;
    portalGroup.add(portalLabel);
    portalGroup.visible = false;
    scene.add(portalGroup);

    // --- Titanium honeycomb cells under the forest ring (chunked)
    const honeyMat = mat({ color: '#9fb6c4', metalness: 0.8, roughness: 0.4 });
    const honeyGeo = track(new THREE.CylinderGeometry(1, 1, literal ? 3.2 : 0.7, 6));
    const lodChunks = []; // {mesh, cx, cz} culled by distance
    const tmpColor = new THREE.Color();
    for (let chunk = 0; chunk < 12; chunk += 1) {
      const cells = city.honeycomb.filter((c) => {
        const a = ((Math.atan2(c.z, c.x) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        return Math.floor(a / (Math.PI / 6)) === chunk;
      });
      if (!cells.length) continue;
      const mesh = new THREE.InstancedMesh(honeyGeo, honeyMat, cells.length);
      cells.forEach((c, i) => {
        dummy.position.set(c.x, (literal ? 1.6 : 0.35), c.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(c.r, 1, c.r);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      island.add(mesh);
      const mid = (chunk + 0.5) * (Math.PI / 6);
      const rr = R * ((RINGS.forest[0] + RINGS.forest[1]) / 2);
      lodChunks.push({ mesh, cx: Math.cos(mid) * rr, cz: Math.sin(mid) * rr });
    }

    // --- 500 housing units, instanced (body + pyramid roof)
    const facadeTex = track(canvasTexture((g, s) => {
      g.fillStyle = '#e8e2d4'; g.fillRect(0, 0, s, s);
      for (let r = 0; r < 6; r += 1) for (let col = 0; col < 5; col += 1) {
        g.fillStyle = (r + col) % 3 ? '#ffd98a' : '#274b63';
        g.fillRect(18 + col * 46, 18 + r * 40, 28, 24);
      }
    }));
    const houseMesh = new THREE.InstancedMesh(
      track(new THREE.BoxGeometry(1, 1, 1)),
      mat({ map: facadeTex, roughness: 0.85 }),
      city.housing.length,
    );
    const roofMesh = new THREE.InstancedMesh(
      track(new THREE.ConeGeometry(0.78, 0.34, 4)),
      mat({ color: '#8a4a2d', roughness: 0.9 }),
      city.housing.length,
    );
    city.housing.forEach((h, i) => {
      dummy.position.set(h.x, h.h / 2, h.z);
      dummy.rotation.set(0, h.rot, 0);
      dummy.scale.set(h.w, h.h, h.d);
      dummy.updateMatrix();
      houseMesh.setMatrixAt(i, dummy.matrix);
      tmpColor.setHSL(0.08 + h.hue * 0.55, 0.32, 0.72);
      houseMesh.setColorAt(i, tmpColor);
      dummy.position.y = h.h + h.h * 0.17;
      dummy.rotation.set(0, h.rot + Math.PI / 4, 0);
      dummy.scale.set(h.w, h.h, h.d);
      dummy.updateMatrix();
      roofMesh.setMatrixAt(i, dummy.matrix);
    });
    houseMesh.instanceMatrix.needsUpdate = true;
    roofMesh.instanceMatrix.needsUpdate = true;
    if (houseMesh.instanceColor) houseMesh.instanceColor.needsUpdate = true;
    island.add(houseMesh); island.add(roofMesh);

    // --- Forest: instanced trunks + canopies, chunk LOD
    const trunkGeo = track(new THREE.CylinderGeometry(0.22, 0.34, 1, 6));
    const canopyGeo = track(new THREE.IcosahedronGeometry(1, 1));
    const trunkMat = mat({ color: '#5a4030', roughness: 1 });
    const canopyMat = mat({ color: '#ffffff', roughness: 0.95 });
    for (let chunk = 0; chunk < 12; chunk += 1) {
      const trees = city.trees.filter((t) => t.chunk === chunk);
      if (!trees.length) continue;
      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
      const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, trees.length);
      trees.forEach((t, i) => {
        dummy.position.set(t.x, t.h * 0.32, t.z);
        dummy.rotation.set(0, t.hue * 6, 0);
        dummy.scale.set(t.s, t.h * 0.64, t.s);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);
        dummy.position.y = t.h * 0.82;
        dummy.scale.set(t.s * 2.1, t.h * 0.34, t.s * 2.1);
        dummy.updateMatrix();
        canopies.setMatrixAt(i, dummy.matrix);
        tmpColor.setHSL(0.3 + t.hue * 0.14, 0.62, 0.3 + t.hue * 0.18);
        canopies.setColorAt(i, tmpColor);
      });
      trunks.instanceMatrix.needsUpdate = true;
      canopies.instanceMatrix.needsUpdate = true;
      if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
      island.add(trunks); island.add(canopies);
      const mid = (chunk + 0.5) * (Math.PI / 6);
      const rr = R * 0.54;
      lodChunks.push({ mesh: trunks, cx: Math.cos(mid) * rr, cz: Math.sin(mid) * rr });
      lodChunks.push({ mesh: canopies, cx: Math.cos(mid) * rr, cz: Math.sin(mid) * rr });
    }

    // --- Hull + draft below the waterline, karbonite/titanium-basalt
    const hullTex = track(canvasTexture((g, s) => {
      g.fillStyle = '#3d4750'; g.fillRect(0, 0, s, s);
      g.strokeStyle = 'rgba(0,229,255,0.5)'; g.lineWidth = 3;
      for (let i = 0; i <= 4; i += 1) {
        g.beginPath(); g.moveTo(0, i * 64); g.lineTo(s, i * 64); g.stroke();
        g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, s); g.stroke();
      }
    }));
    hullTex.repeat.set(48, 3);
    const hull = new THREE.Mesh(
      track(new THREE.CylinderGeometry(R, R * 0.68, spec.keelBelowDeck, 96, 1, true)),
      mat({ map: hullTex, metalness: 0.65, roughness: 0.45, side: THREE.DoubleSide }),
    );
    hull.position.y = -spec.keelBelowDeck / 2;
    island.add(hull);
    const keel = new THREE.Mesh(
      track(new THREE.CylinderGeometry(R * 0.68, R * 0.2, spec.keelBelowDeck * 0.5, 96)),
      mat({ color: '#2c343c', metalness: 0.7, roughness: 0.5 }),
    );
    keel.position.y = -spec.keelBelowDeck - spec.keelBelowDeck * 0.25;
    island.add(keel);
    const rim = new THREE.Mesh(
      track(new THREE.TorusGeometry(R, literal ? 11 : 1.5, 10, 96)),
      mat({ color: '#b9cdd8', metalness: 0.85, roughness: 0.3 }),
    );
    rim.rotation.x = Math.PI / 2;
    island.add(rim);

    // --- Aegis Dome: glass shell + ribs (rolls with the island)
    const dome = new THREE.Mesh(
      track(new THREE.SphereGeometry(R * 0.995, 64, 28, 0, Math.PI * 2, 0, Math.PI / 2)),
      mat({
        color: '#9fe8ff', transparent: true, opacity: 0.13,
        metalness: 0.1, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false,
      }),
    );
    dome.scale.y = spec.domeHeight / R;
    island.add(dome);
    const ribs = new THREE.Mesh(
      track(new THREE.SphereGeometry(R * 0.998, 24, 9, 0, Math.PI * 2, 0, Math.PI / 2)),
      track(new THREE.MeshBasicMaterial({
        color: '#37c8e8', wireframe: true, transparent: true, opacity: 0.22,
      })),
    );
    ribs.scale.y = spec.domeHeight / R;
    island.add(ribs);

    // --- 24 azimuth thrusters around the rim, animated
    const podMat = mat({ color: '#c8d6de', metalness: 0.8, roughness: 0.35 });
    const bladeMat = mat({ color: '#00e5a0', emissive: '#007a55', emissiveIntensity: 0.7 });
    const thrusterPods = city.thrusters.map((t) => {
      const pod = new THREE.Group();
      pod.position.set(t.x, t.y, t.z);
      const strut = new THREE.Mesh(
        track(new THREE.CylinderGeometry(t.podR * 0.22, t.podR * 0.22, t.podR * 2.4, 8)), podMat,
      );
      strut.position.y = t.podR * 1.2;
      pod.add(strut);
      const body = new THREE.Mesh(
        track(new THREE.CapsuleGeometry(t.podR * 0.52, t.podR * 1.5, 6, 12)), podMat,
      );
      body.rotation.z = Math.PI / 2;
      pod.add(body);
      const prop = new THREE.Group();
      prop.position.x = -t.podR * 1.35;
      for (let b = 0; b < 3; b += 1) {
        const blade = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.18, t.podR * 1.7, t.podR * 0.34)), bladeMat,
        );
        blade.rotation.x = (b / 3) * Math.PI * 2;
        prop.add(blade);
      }
      pod.add(prop);
      island.add(pod);
      return { pod, prop, angle: t.angle };
    });

    // --- Sea, seabed, light rays, fish, bubbles (outside the dome)
    const waterTex = track(canvasTexture((g, s) => {
      g.fillStyle = '#0a5d8a'; g.fillRect(0, 0, s, s);
      g.strokeStyle = 'rgba(180,240,255,0.4)'; g.lineWidth = 2;
      for (let i = 0; i < 26; i += 1) {
        g.beginPath();
        const y = (i * 37) % s;
        g.moveTo(0, y);
        for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x * 0.08 + i) * 4);
        g.stroke();
      }
    }));
    waterTex.repeat.set(40, 40);
    const water = new THREE.Mesh(
      track(new THREE.CircleGeometry(R * 4.2, 64)),
      mat({ map: waterTex, transparent: true, opacity: 0.72, roughness: 0.25, side: THREE.DoubleSide }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = -spec.freeboard;
    scene.add(water);
    const seabed = new THREE.Mesh(
      track(new THREE.CircleGeometry(R * 4.2, 48)),
      mat({ color: '#12333a', roughness: 1 }),
    );
    seabed.rotation.x = -Math.PI / 2;
    seabed.position.y = -spec.freeboard - spec.draft - (literal ? 260 : 46);
    scene.add(seabed);

    const rayMat = track(new THREE.MeshBasicMaterial({
      color: '#aee9ff', transparent: true, opacity: 0.07,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    const rays = [];
    for (let i = 0; i < 7; i += 1) {
      const ray = new THREE.Mesh(
        track(new THREE.PlaneGeometry(R * 0.16, R * 1.5)), rayMat,
      );
      const a = (i / 7) * Math.PI * 2;
      ray.position.set(Math.cos(a) * R * 1.35, -spec.freeboard + R * 0.2, Math.sin(a) * R * 1.35);
      ray.rotation.z = 0.42;
      ray.rotation.y = -a;
      scene.add(ray);
      rays.push(ray);
    }

    const fishMesh = new THREE.InstancedMesh(
      track(new THREE.ConeGeometry(0.5, 2.4, 7)),
      mat({ color: '#ffffff', roughness: 0.6 }),
      spec.fishCount,
    );
    const fish = [];
    for (let i = 0; i < spec.fishCount; i += 1) {
      fish.push({
        a: Math.random() * Math.PI * 2,
        r: R * (1.08 + Math.random() * 0.75),
        y: -spec.freeboard - Math.random() * (spec.draft + (literal ? 90 : 18)),
        speed: (0.02 + Math.random() * 0.05) * (literal ? 6 : 1),
        s: 0.8 + Math.random() * 2.2,
        dir: Math.random() > 0.5 ? 1 : -1,
      });
      tmpColor.setHSL(Math.random() > 0.5 ? 0.52 : 0.92, 0.85, 0.62);
      fishMesh.setColorAt(i, tmpColor);
    }
    if (fishMesh.instanceColor) fishMesh.instanceColor.needsUpdate = true;
    scene.add(fishMesh);

    const bubbleCount = literal ? 700 : 420;
    const bubblePos = new Float32Array(bubbleCount * 3);
    for (let i = 0; i < bubbleCount; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const r = R * (0.4 + Math.random() * 1.5);
      bubblePos[i * 3] = Math.cos(a) * r;
      bubblePos[i * 3 + 1] = -spec.freeboard - Math.random() * (spec.draft + 30);
      bubblePos[i * 3 + 2] = Math.sin(a) * r;
    }
    const bubbleGeo = track(new THREE.BufferGeometry());
    bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePos, 3));
    const bubbles = new THREE.Points(bubbleGeo, track(new THREE.PointsMaterial({
      color: '#cfefff', size: literal ? 2.6 : 0.55, transparent: true, opacity: 0.65,
    })));
    scene.add(bubbles);

    // --- Character: back + backpack to the camera, legs swing
    const player = { x: 0, y: 0, z: R * 0.2, yaw: 0, pitch: 0.32, heading: Math.PI, moving: false };
    const char = new THREE.Group();
    const suit = mat({ color: '#14608a', roughness: 0.7 });
    const torso = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.85, 0.36)), suit);
    torso.position.y = 1.25;
    char.add(torso);
    const pack = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.52, 0.72, 0.3)),
      mat({ color: '#e8762d', roughness: 0.8 }),
    );
    pack.position.set(0, 1.32, -0.34); // backpack faces the camera
    char.add(pack);
    const head = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.27, 18, 14)),
      mat({ color: '#e8b48c', roughness: 0.8 }),
    );
    head.position.y = 1.95;
    char.add(head);
    const helmet = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.33, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      mat({ color: '#9fe8ff', transparent: true, opacity: 0.45, roughness: 0.2 }),
    );
    helmet.position.y = 1.98;
    char.add(helmet);
    const limbs = [];
    [[-0.18, 'leg'], [0.18, 'leg'], [-0.42, 'arm'], [0.42, 'arm']].forEach(([x, kind]) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, kind === 'leg' ? 0.85 : 1.6, 0);
      const limb = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.2, kind === 'leg' ? 0.85 : 0.72, 0.22)), suit,
      );
      limb.position.y = kind === 'leg' ? -0.42 : -0.36;
      pivot.add(limb);
      char.add(pivot);
      limbs.push(pivot);
    });
    scene.add(char);
    // TRAVELLING CHARACTER (Merlin, Dec 21 2026): who you leave
    // Skyscraper as is who you walk Atlantis as — roster GLB at
    // the native figure's footprint; native stands with no pick.
    const traveller = createTravellingEmbodiment({
      parent: scene, surface: 'atlantis',
      procSize: { x: 0.7, y: 2.1, z: 0.7 },
    });

    // Solid buildings/trees: spatial grid over every collider so
    // the per-frame query stays tiny even in literal mode.
    const colliders = buildColliders(city, scaleMode);
    const colliderGrid = new Map();
    const cellOf = (v) => Math.floor(v / 32);
    colliders.forEach((c) => {
      const key = `${cellOf(c.x)},${cellOf(c.z)}`;
      if (!colliderGrid.has(key)) colliderGrid.set(key, []);
      colliderGrid.get(key).push(c);
    });
    const nearbyColliders = (x, z) => {
      const out = [];
      for (let gx = cellOf(x) - 1; gx <= cellOf(x) + 1; gx += 1) {
        for (let gz = cellOf(z) - 1; gz <= cellOf(z) + 1; gz += 1) {
          const cell = colliderGrid.get(`${gx},${gz}`);
          if (cell) out.push(...cell);
        }
      }
      return out;
    };

    // Sit / stand / board / exit cutscenes + boat + portal state.
    // mode: walk | sitting | seated | standing | boarding |
    // boating | exiting. Cutscenes ease the character between
    // poses; seated look stays user-owned (swipe yaw/pitch).
    let mode = 'walk';
    let anim = null;
    let currentSeat = null;
    const occupiedSeats = new Set();
    const boat = {
      x: dock.boat.x, z: dock.boat.z, heading: dock.boat.heading,
      speed: 0, distanceOut: 0, portalReady: false,
    };
    let portal = null;
    let portalTaken = false;
    let notice = '';
    let noticeUntil = 0;
    const say = (text, now) => { notice = text; noticeUntil = now + 4200; };
    const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2);
    const startAnim = (kind, to, dur, now, extra = {}) => {
      anim = {
        kind, t: 0, dur, startedAt: now,
        from: { x: player.x, y: player.y, z: player.z, heading: player.heading },
        to, ...extra,
      };
      mode = kind;
    };
    const startSit = (benchIndex, now) => {
      if (mode !== 'walk') return;
      const bench = benches.benches[benchIndex];
      let best = null;
      bench.seats.forEach((seat) => {
        if (occupiedSeats.has(`${seat.bench}:${seat.seat}`)) return;
        const d = Math.hypot(seat.x - player.x, seat.z - player.z);
        if (!best || d < best.dist) best = { ...seat, dist: d };
      });
      if (!best) { say('That bench is full — five seated already.', now); return; }
      if (best.dist > 26 && !literal) {
        say('Walk to a pentagon bench, then click it to sit.', now);
        return;
      }
      currentSeat = best;
      occupiedSeats.add(`${best.bench}:${best.seat}`);
      // Cutscene: walk to in front of the seat, turn outward,
      // lower onto the bench.
      startAnim('sitting', {
        x: best.x, y: best.y - 0.42, z: best.z, heading: best.heading,
      }, 1.7, now, { seat: best });
      say(`Sitting — bench ${best.bench + 1}, seat ${best.seat + 1} of 5. Swipe to look around.`, now);
    };
    const startStand = (now) => {
      if (mode !== 'seated' || !currentSeat) return;
      const seat = currentSeat;
      occupiedSeats.delete(`${seat.bench}:${seat.seat}`);
      currentSeat = null;
      startAnim('standing', {
        x: seat.standX, y: 0, z: seat.standZ, heading: seat.heading,
      }, 1.1, now);
    };
    const nearDockEnd = () => Math.hypot(player.x - dock.boardX, player.z - dock.boardZ) < 13;
    const startBoard = (now) => {
      if (mode !== 'walk') return;
      if (!nearDockEnd()) {
        say('The speedboat is at the east dock — walk the rim promenade to it.', now);
        return;
      }
      startAnim('boarding', {
        x: boat.x, y: dock.waterY + 0.55, z: boat.z, heading: boat.heading,
      }, 1.5, now);
      say('Aboard. Joystick drives — 200 m out, a Perfect Storm portal appears ahead.', now);
    };
    const startExitBoat = (now) => {
      if (mode !== 'boating') return;
      if (Math.hypot(boat.x - dock.boat.x, boat.z - dock.boat.z) > 22) {
        say('Bring the boat back to the dock to step off.', now);
        return;
      }
      boat.speed = 0;
      startAnim('exiting', {
        x: dock.boardX, y: dock.endY, z: dock.boardZ, heading: Math.atan2(-1, 0),
      }, 1.3, now);
    };
    let lastCommandSeq = 0;

    // --- Input: swipe look on the canvas + WASD
    const keys = {};
    const onKey = (down) => (e) => { keys[e.key.toLowerCase()] = down; };
    const keyDown = onKey(true); const keyUp = onKey(false);
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    let lookId = null; let lastX = 0; let lastY = 0;
    let downX = 0; let downY = 0; let downAt = 0;
    const el = renderer.domElement;
    const pDown = (e) => {
      if (lookId !== null) return;
      lookId = e.pointerId; lastX = e.clientX; lastY = e.clientY;
      downX = e.clientX; downY = e.clientY; downAt = performance.now();
    };
    const pMove = (e) => {
      if (e.pointerId !== lookId) return;
      player.yaw -= (e.clientX - lastX) * 0.0052;
      player.pitch = Math.max(-0.15, Math.min(1.15, player.pitch + (e.clientY - lastY) * 0.004));
      lastX = e.clientX; lastY = e.clientY;
    };
    const raycaster = new THREE.Raycaster();
    const pUp = (e) => {
      if (e.pointerId !== lookId) return;
      lookId = null;
      // A tap (not a look-drag) on a bench sits; on the boat,
      // boards; on your bench while seated, stands.
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 9 || performance.now() - downAt > 450) return;
      const rect = el.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const benchHit = raycaster.intersectObjects(benchHitMeshes, false)[0];
      if (benchHit) {
        if (mode === 'seated') startStand(performance.now());
        else startSit(benchHit.object.userData.benchIndex, performance.now());
        return;
      }
      const boatHit = raycaster.intersectObject(boatGroup, true)[0];
      if (boatHit && mode === 'walk') startBoard(performance.now());
    };
    el.addEventListener('pointerdown', pDown);
    el.addEventListener('pointermove', pMove);
    el.addEventListener('pointerup', pUp);
    el.addEventListener('pointercancel', pUp);

    const resize = () => {
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    let last = performance.now();
    let hudAt = 0;
    const started = performance.now();
    const animate = (now) => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - started) / 1000;

      const joy = inputRef.current || { x: 0, y: 0, up: 0 };
      const input = {
        x: joy.x + ((keys.d || keys.arrowright) ? 1 : 0) - ((keys.a || keys.arrowleft) ? 1 : 0),
        y: joy.y + ((keys.w || keys.arrowup) ? 1 : 0) - ((keys.s || keys.arrowdown) ? 1 : 0),
        up: (joy.up || 0) + (keys.e ? 1 : 0) - (keys.q ? 1 : 0),
        fly: !!flyRef.current,
      };
      input.x = Math.max(-1, Math.min(1, input.x));
      input.y = Math.max(-1, Math.min(1, input.y));

      // REALM-orb commands from the page (SIT / STAND / BOAT).
      const command = commandRef && commandRef.current;
      if (command && command.seq !== lastCommandSeq) {
        lastCommandSeq = command.seq;
        if (command.action === 'sit') {
          const seat = nearestSeat(scaleMode, player.x, player.z, occupiedSeats);
          if (seat) startSit(seat.bench, now);
        } else if (command.action === 'stand') startStand(now);
        else if (command.action === 'boat') startBoard(now);
        else if (command.action === 'exit-boat') startExitBoat(now);
      }

      if (anim) {
        // Cutscene: ease between poses, joystick held off.
        anim.t += dt / anim.dur;
        const k = easeInOut(Math.min(1, anim.t));
        player.x = anim.from.x + (anim.to.x - anim.from.x) * k;
        player.y = anim.from.y + (anim.to.y - anim.from.y) * k
          + Math.sin(k * Math.PI) * 0.12;
        player.z = anim.from.z + (anim.to.z - anim.from.z) * k;
        let dhAnim = anim.to.heading - anim.from.heading;
        dhAnim = Math.atan2(Math.sin(dhAnim), Math.cos(dhAnim));
        player.heading = anim.from.heading + dhAnim * k;
        player.moving = anim.kind === 'sitting' && k < 0.72;
        if (anim.t >= 1) {
          const done = anim.kind;
          anim = null;
          if (done === 'sitting') {
            mode = 'seated';
            // Look outward over the city; swipe takes over.
            player.yaw = Math.atan2(-Math.sin(player.heading), -Math.cos(player.heading));
            player.pitch = 0.22;
          } else if (done === 'boarding') {
            mode = 'boating';
            player.yaw = Math.atan2(-Math.sin(boat.heading), -Math.cos(boat.heading));
            player.pitch = 0.3;
          } else mode = 'walk';
        }
      } else if (mode === 'seated') {
        player.moving = false; // seated: look around, STAND to leave
      } else if (mode === 'boating') {
        Object.assign(boat, stepBoat(boat, input, dt, scaleMode));
        player.x = boat.x; player.z = boat.z;
        player.y = dock.waterY + 0.55;
        player.heading = boat.heading;
        player.moving = false;
        // Driving camera eases behind the bow; swipe still looks.
        if (Math.abs(boat.speed) > 2 && lookId === null) {
          const wantYaw = Math.atan2(-Math.sin(boat.heading), -Math.cos(boat.heading));
          let dy = wantYaw - player.yaw;
          dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          player.yaw += dy * Math.min(1, dt * 1.6);
        }
        if (boat.portalReady && !portalTaken) {
          if (!portal) {
            portal = portalSpawn(boat);
            say('Portal ahead — pass through to Perfect Storm.', now);
          } else if (Math.hypot(boat.x - portal.x, boat.z - portal.z) > 90) {
            portal = portalSpawn(boat); // turned away: it re-forms ahead
          }
        }
        if (portal && portalPassed(boat, portal) && !portalTaken) {
          portalTaken = true;
          say('Through the portal — Perfect Storm.', now);
          window.location.href = portal.route;
        }
      } else {
        const next = stepPlayer(player, input, dt, scaleMode);
        Object.assign(player, next);
        // Solid buildings + trees (+ spire, benches): slide out.
        const resolved = resolveCollisions(
          player, nearbyColliders(player.x, player.z),
        );
        player.x = resolved.x; player.z = resolved.z;
      }

      // Boat floats at its mooring or under way, bobbing.
      boatGroup.position.set(
        boat.x, dock.waterY + Math.sin(t * 1.7) * 0.07, boat.z,
      );
      boatGroup.rotation.y = boat.heading;
      boatGroup.rotation.z = Math.sin(t * 1.3) * 0.02
        - (mode === 'boating' ? input.x * Math.min(1, Math.abs(boat.speed) / 30) * 0.09 : 0);
      boatGroup.rotation.x = mode === 'boating'
        ? -Math.min(0.06, Math.abs(boat.speed) * 0.0016) : Math.sin(t * 1.1) * 0.015;
      if (portal) {
        portalGroup.visible = true;
        portalGroup.position.set(portal.x, dock.waterY + 7, portal.z);
        portalGroup.rotation.y = portal.heading;
        portalRing.rotation.z = t * 0.7;
        portalDisc.material.opacity = 0.45 + Math.sin(t * 2.4) * 0.14;
      }

      // Character eases to its heading; camera stays behind the
      // backpack. Seated/boating pose: thighs forward, hands low.
      let dh = player.heading - char.rotation.y;
      dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      char.rotation.y += dh * Math.min(1, dt * 9);
      char.position.set(player.x, player.y, player.z);
      const seatedPose = mode === 'seated' || mode === 'boating'
        || (anim && (anim.kind === 'sitting' || anim.kind === 'boarding') && anim.t > 0.72);
      if (seatedPose) {
        limbs[0].rotation.x = -1.38; limbs[1].rotation.x = -1.38;
        limbs[2].rotation.x = -0.3; limbs[3].rotation.x = -0.3;
      } else {
        const swing = player.moving ? Math.sin(t * 9) * 0.55 : 0;
        limbs[0].rotation.x = swing; limbs[1].rotation.x = -swing;
        limbs[2].rotation.x = -swing * 0.8; limbs[3].rotation.x = swing * 0.8;
      }
      char.visible = !traveller.update({
        x: char.position.x, y: char.position.y, z: char.position.z,
        yaw: char.rotation.y, speed: player.moving ? 6 : 0,
        hidden: false, dt, now: t,
      });
      const camDist = mode === 'boating' ? 16
        : mode === 'seated' ? 6.5 : input.fly ? 17 : 11.5;
      const camY = player.y + 2.1 + Math.sin(player.pitch) * camDist * 0.72;
      camera.position.set(
        player.x + Math.sin(player.yaw) * Math.cos(player.pitch) * camDist,
        Math.max(camY, dock.waterY + 1.4),
        player.z + Math.cos(player.yaw) * Math.cos(player.pitch) * camDist,
      );
      camera.lookAt(player.x, player.y + (mode === 'seated' ? 1.55 : 2.3), player.z);

      // 360° roll simulation: the island comes over and rights
      // itself; the player stays upright (gyro-seat law).
      const roll = rollRef.current || { progress: 0 };
      island.rotation.x = rollAngle(roll.progress || 0);
      beacon.material.emissiveIntensity = 1.2 + Math.sin(t * 3.2) * 0.7;
      dome.material.opacity = roll.progress > 0 && roll.progress < 1 ? 0.26 : 0.13;

      thrusterPods.forEach((p, i) => {
        p.prop.rotation.x += dt * (7 + Math.sin(t * 0.7 + i) * 3);
        p.pod.rotation.y = -p.angle + Math.sin(t * 0.23 + i * 1.7) * 0.55; // DPS azimuth corrections
      });
      waterTex.offset.x = (t * 0.008) % 1;
      waterTex.offset.y = (t * 0.005) % 1;
      rays.forEach((ray, i) => { ray.material.opacity = 0.05 + 0.03 * Math.sin(t * 0.6 + i * 1.3); });

      fish.forEach((f, i) => {
        f.a += dt * f.speed * f.dir * (literal ? 0.16 : 1);
        const x = Math.cos(f.a) * f.r; const z = Math.sin(f.a) * f.r;
        dummy.position.set(x, f.y + Math.sin(t * 1.4 + i) * 1.2, z);
        dummy.rotation.set(0, -f.a + (f.dir > 0 ? 0 : Math.PI), Math.PI / 2);
        dummy.scale.set(f.s, f.s, f.s);
        dummy.updateMatrix();
        fishMesh.setMatrixAt(i, dummy.matrix);
      });
      fishMesh.instanceMatrix.needsUpdate = true;

      const pos = bubbleGeo.attributes.position;
      for (let i = 0; i < bubbleCount; i += 1) {
        let y = pos.getY(i) + dt * (literal ? 9 : 2.4);
        if (y > -spec.freeboard) y = -spec.freeboard - spec.draft - 24;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;

      // Chunk LOD: trees/honeycomb stream by distance (literal
      // mode especially); the 500 housing units always draw.
      lodChunks.forEach((c) => {
        const d = Math.hypot(player.x - c.cx, player.z - c.cz);
        c.mesh.visible = lodTier(d, scaleMode) !== 'culled';
      });

      if (now - hudAt > 250 && hudRef.current) {
        hudAt = now;
        const rr = Math.hypot(player.x, player.z) / R;
        const ring = rr <= RINGS.plaza[1] ? 'Anchor Plaza'
          : rr <= RINGS.innerHousing[1] ? 'Inner housing ring'
            : rr <= RINGS.forest[1] ? 'Soil + forest honeycomb ring'
              : rr <= RINGS.outerHousing[1] ? 'Outer housing ring'
                : rr <= 1 ? 'Rim promenade' : 'Open sea — no barriers';
        const ang = ((Math.atan2(player.z, player.x) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const district = DISTRICTS[Math.floor(ang / ((Math.PI * 2) / DISTRICTS.length)) % DISTRICTS.length];
        hudRef.current({
          ...dpsReadout(t, scaleMode, roll.progress || 0),
          zone: mode === 'seated' ? 'Central pentagon — seated'
            : mode === 'boating' ? 'Speedboat — open sea'
              : rr <= 1 ? `${district.name} · ${ring}` : ring,
          posM: `${Math.round(player.x)}, ${Math.round(player.z)} m`,
          altM: Math.round(player.y),
          fly: input.fly,
          mode,
          seated: mode === 'seated',
          boating: mode === 'boating',
          nearBench: mode === 'walk'
            && Math.hypot(player.x, player.z) < benches.radius + 9,
          nearBoat: mode === 'walk' && nearDockEnd(),
          distanceOutM: Math.round(boat.distanceOut),
          portalReady: !!portal,
          notice: now < noticeUntil ? notice : '',
        });
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      traveller.dispose();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      el.removeEventListener('pointerdown', pDown);
      el.removeEventListener('pointermove', pMove);
      el.removeEventListener('pointerup', pUp);
      el.removeEventListener('pointercancel', pUp);
      disposables.forEach((d) => { if (d.dispose) d.dispose(); });
      renderer.dispose();
      if (el.parentNode === mount) mount.removeChild(el);
    };
    // Rebuild the island when the scale toggle flips; refs carry
    // live input so the scene never rebuilds on a HUD update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scaleMode]);

  return <div ref={mountRef} style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} aria-label="Atlantis 3D city" />;
}
