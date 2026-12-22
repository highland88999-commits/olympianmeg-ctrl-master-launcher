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
  DISTRICTS, RINGS, dpsReadout, layoutCity,
  lodTier, modeSpec, rollAngle, stepPlayer,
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

export default function AtlantisScene({ inputRef, flyRef, scaleMode, rollRef, onHud }) {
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

    // --- Input: swipe look on the canvas + WASD
    const keys = {};
    const onKey = (down) => (e) => { keys[e.key.toLowerCase()] = down; };
    const keyDown = onKey(true); const keyUp = onKey(false);
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    let lookId = null; let lastX = 0; let lastY = 0;
    const el = renderer.domElement;
    const pDown = (e) => {
      if (lookId !== null) return;
      lookId = e.pointerId; lastX = e.clientX; lastY = e.clientY;
    };
    const pMove = (e) => {
      if (e.pointerId !== lookId) return;
      player.yaw -= (e.clientX - lastX) * 0.0052;
      player.pitch = Math.max(-0.15, Math.min(1.15, player.pitch + (e.clientY - lastY) * 0.004));
      lastX = e.clientX; lastY = e.clientY;
    };
    const pUp = (e) => { if (e.pointerId === lookId) lookId = null; };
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
      const next = stepPlayer(player, input, dt, scaleMode);
      Object.assign(player, next);

      // Character eases to its heading; camera stays behind the
      // backpack, easing back to the swipe heading.
      let dh = player.heading - char.rotation.y;
      dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      char.rotation.y += dh * Math.min(1, dt * 9);
      char.position.set(player.x, player.y, player.z);
      const swing = player.moving ? Math.sin(t * 9) * 0.55 : 0;
      limbs[0].rotation.x = swing; limbs[1].rotation.x = -swing;
      limbs[2].rotation.x = -swing * 0.8; limbs[3].rotation.x = swing * 0.8;
      char.visible = !traveller.update({
        x: char.position.x, y: char.position.y, z: char.position.z,
        yaw: char.rotation.y, speed: player.moving ? 6 : 0,
        hidden: false, dt, now: t,
      });
      const camDist = input.fly ? 17 : 11.5;
      const camY = player.y + 2.1 + Math.sin(player.pitch) * camDist * 0.72;
      camera.position.set(
        player.x + Math.sin(player.yaw) * Math.cos(player.pitch) * camDist,
        camY,
        player.z + Math.cos(player.yaw) * Math.cos(player.pitch) * camDist,
      );
      camera.lookAt(player.x, player.y + 2.3, player.z);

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
          zone: rr <= 1 ? `${district.name} · ${ring}` : ring,
          posM: `${Math.round(player.x)}, ${Math.round(player.z)} m`,
          altM: Math.round(player.y),
          fly: input.fly,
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
