'use client';

// components/atlantis2/Atlantis2Scene.jsx — ATLANTIS 2 (Merlin,
// Dec 22 2026): a full copy of the Atlantis program with the
// synchronized tsunami added to the copy ONLY. Original
// Atlantis (components/atlantis/) is untouched. ROLL here first
// triggers the Artemis buoy warning (ring 10 km out tracking
// water displacement, HUD countdown), the sea recedes exposing
// the seabed shelf, everyone musters to their gyro pod and
// belts in, the Aegis dome seals, then the 80 m tsunami wall
// arrives synchronized with the 360° roll — closing around the
// sealed dome, water never through the canopy — passes,
// recedes, unbuckle, resume. Timeline law:
// lib/atlantis2/tsunami.js. Everything else (paths, pentagon
// benches, boat, pods, compass, wraps, 1ST-person roll view)
// is the Atlantis program carried over whole.
//
// Original Atlantis header follows:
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
// Dec 22 2026 round: EVERY part texture-wrapped mirrored
// (ATLANTIS_SURFACES inventory — catalog art where Atlantis has
// it, procedural canvas elsewhere); Aegis canopy/dome seals so
// water never comes through (sea is a ring outside the dome
// footprint); ROLL musters every user on Atlantis to their
// assigned pod (one per registered user, pods appear as users
// register via /api/atlantis/pods; honest local fallback until
// the SQL runs), sit + automatic black cross seatbelts, seal,
// full 360 roll, unbuckle, resume; elevator-style sliding door
// to the east dock with a HUD compass pointing to it. Paths,
// pentagon benches, boat and Perfect Storm portal preserved.
// First-person roll view (Merlin, Dec 22 2026): the 1ST orb
// during the cutscene puts the camera at your eyes in the pod
// (gyro seat upright, island rolls around you, swipe to look);
// 3RD returns to the cutscene camera.

import { useEffect, useRef } from 'react';
import { createCharacterDroneSwarm } from '@/lib/drones/character-drone-swarm-three'; // drones follow the character in world (Dec 23 2026)
import * as THREE from 'three';
import {
  DISTRICTS, RINGS, aegisSeal, benchLayout, buildColliders,
  compassTo, dockDoorSpec, dockSpec, dpsReadout, layoutCity,
  lodTier, modeSpec, nearestSeat, podLayout, podSlot,
  portalPassed, portalSpawn, resolveCollisions, rollAngle,
  rollFirstPersonView, stepBoat, stepPlayer,
  surfaceWrap, waterRingRadii,
} from '@/lib/atlantis/city';
import {
  BUOY_COUNT, TSUNAMI_IDLE_LABEL, buoyLayout, tsunamiPhaseAt,
  waveRingAt,
} from '@/lib/atlantis2/tsunami';
import { supabase } from '@/lib/supabase';
import { createTravellingEmbodiment } from '@/lib/characters/travelling-embodiment';
import { guardCanvasContext } from '@/lib/scene-context-guard';

function canvasTexture(draw, size = 256) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  draw(c.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(c);
  // Wrap law: mirrored on every edge, every surface.
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Procedural wrap patterns — every Atlantis part wears one of
// these (or catalog art) mirrored; no bare flat colours.
function patternDraw(kind, base, accent) {
  return (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    g.strokeStyle = accent; g.fillStyle = accent;
    if (kind === 'planks') {
      g.globalAlpha = 0.55; g.lineWidth = 3;
      for (let i = 0; i <= 4; i += 1) {
        g.beginPath(); g.moveTo(0, i * (s / 4)); g.lineTo(s, i * (s / 4)); g.stroke();
      }
      g.globalAlpha = 0.3;
      for (let i = 0; i < 26; i += 1) {
        const y = (i * 53) % s;
        g.beginPath(); g.moveTo(0, y); g.lineTo(s, y + ((i * 29) % 9) - 4); g.stroke();
      }
    } else if (kind === 'panels') {
      g.globalAlpha = 0.6; g.lineWidth = 3;
      for (let i = 0; i <= 2; i += 1) {
        g.beginPath(); g.moveTo(i * (s / 2), 0); g.lineTo(i * (s / 2), s); g.stroke();
        g.beginPath(); g.moveTo(0, i * (s / 2)); g.lineTo(s, i * (s / 2)); g.stroke();
      }
      g.globalAlpha = 0.85;
      [[14, 14], [s - 14, 14], [14, s - 14], [s - 14, s - 14], [s / 2, 14], [s / 2, s - 14]]
        .forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill(); });
    } else if (kind === 'stone') {
      g.globalAlpha = 0.45; g.lineWidth = 2;
      for (let r = 0; r < 4; r += 1) {
        g.beginPath(); g.moveTo(0, r * (s / 4)); g.lineTo(s, r * (s / 4)); g.stroke();
        for (let cix = 0; cix < 3; cix += 1) {
          const x = ((cix + (r % 2) * 0.5) * s) / 3;
          g.beginPath(); g.moveTo(x, r * (s / 4)); g.lineTo(x, (r + 1) * (s / 4)); g.stroke();
        }
      }
      g.globalAlpha = 0.25;
      for (let i = 0; i < 90; i += 1) g.fillRect((i * 67) % s, (i * 97) % s, 3, 3);
    } else if (kind === 'fabric' || kind === 'weave') {
      g.globalAlpha = 0.5; g.lineWidth = 2;
      for (let i = 0; i < s; i += 8) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(s, i); g.stroke();
      }
    } else if (kind === 'scales') {
      g.globalAlpha = 0.55; g.lineWidth = 2;
      for (let r = 0; r < 6; r += 1) for (let cix = 0; cix < 6; cix += 1) {
        g.beginPath();
        g.arc(cix * (s / 6) + (r % 2) * (s / 12), r * (s / 6), s / 11, 0, Math.PI);
        g.stroke();
      }
    } else if (kind === 'leaves') {
      for (let i = 0; i < 130; i += 1) {
        g.globalAlpha = 0.35 + ((i * 37) % 40) / 100;
        g.beginPath();
        g.ellipse((i * 61) % s, (i * 89) % s, 9, 4.5, (i * 0.7) % Math.PI, 0, Math.PI * 2);
        g.fill();
      }
    } else if (kind === 'bark') {
      g.globalAlpha = 0.6; g.lineWidth = 4;
      for (let i = 0; i < 9; i += 1) {
        g.beginPath();
        g.moveTo(i * (s / 8), 0);
        g.bezierCurveTo(i * (s / 8) + 8, s / 3, i * (s / 8) - 8, (2 * s) / 3, i * (s / 8) + 4, s);
        g.stroke();
      }
    } else if (kind === 'shingles') {
      g.globalAlpha = 0.55; g.lineWidth = 3;
      for (let r = 0; r < 5; r += 1) {
        g.beginPath(); g.moveTo(0, r * (s / 5)); g.lineTo(s, r * (s / 5)); g.stroke();
        for (let cix = 0; cix < 4; cix += 1) {
          const x = ((cix + (r % 2) * 0.5) * s) / 4;
          g.beginPath(); g.moveTo(x, r * (s / 5)); g.lineTo(x, (r + 1) * (s / 5)); g.stroke();
        }
      }
    } else if (kind === 'glass') {
      g.globalAlpha = 0.5; g.lineWidth = 2;
      for (let i = 0; i <= 4; i += 1) {
        g.beginPath(); g.moveTo(i * (s / 4), 0); g.lineTo(i * (s / 4), s); g.stroke();
        g.beginPath(); g.moveTo(0, i * (s / 4)); g.lineTo(s, i * (s / 4)); g.stroke();
      }
      g.globalAlpha = 0.3;
      g.beginPath(); g.moveTo(0, s); g.lineTo(s, 0); g.lineTo(s, s * 0.35); g.lineTo(s * 0.35, s); g.closePath(); g.fill();
    } else if (kind === 'swirl') {
      g.globalAlpha = 0.65; g.lineWidth = 5;
      for (let i = 0; i < 5; i += 1) {
        g.beginPath();
        g.arc(s / 2, s / 2, 14 + i * (s / 11), i * 1.3, i * 1.3 + Math.PI * 1.35);
        g.stroke();
      }
    } else if (kind === 'gradient') {
      const grad = g.createLinearGradient(0, 0, 0, s);
      grad.addColorStop(0, accent); grad.addColorStop(1, base);
      g.fillStyle = grad; g.fillRect(0, 0, s, s);
    } else { // glow / speckle
      for (let i = 0; i < 110; i += 1) {
        g.globalAlpha = 0.18 + ((i * 41) % 50) / 100;
        g.beginPath(); g.arc((i * 73) % s, (i * 113) % s, 2.4, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 0.5; g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, s / 2); g.lineTo(s, s / 2); g.stroke();
    }
    g.globalAlpha = 1;
  };
}

export default function Atlantis2Scene({ inputRef, flyRef, scaleMode, onHud, commandRef, viewRef }) {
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

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      // No WebGL context at all: surface the same recoverable
      // FEED LOST fallback instead of throwing into a blank realm.
      const fallbackCanvas = document.createElement('canvas');
      fallbackCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
      mount.appendChild(fallbackCanvas);
      const fallbackGuard = guardCanvasContext(fallbackCanvas, { label: 'ATLANTIS' });
      fallbackGuard.showFallback();
      return () => {
        fallbackGuard.dispose();
        if (fallbackCanvas.parentNode === mount) mount.removeChild(fallbackCanvas);
      };
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, spec.dprCap));
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;';
    // Context-loss guard: a transient loss heals in place; a loss
    // that stays gone surfaces ATLANTIS FEED LOST with a reload
    // button, and the loop below freezes while the context is lost.
    const contextGuard = guardCanvasContext(renderer.domElement, { label: 'ATLANTIS' });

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
    // EVERY-PART WRAPS: one wrapped material per ATLANTIS_SURFACES
    // entry. Procedural canvas mirrored now; catalog art swaps in
    // mirrored when the surface has a delivered tile.
    const surfaceTexture = (id, draw, size = 128) => {
      const tex = track(canvasTexture(draw, size));
      return tex;
    };
    const applyCatalog = (material, id, repeat) => {
      const surface = surfaceWrap(id);
      if (!surface || !surface.catalog) return;
      new THREE.TextureLoader().load(surface.catalog, (tex) => {
        tex.wrapS = THREE.MirroredRepeatWrapping;
        tex.wrapT = THREE.MirroredRepeatWrapping;
        if (repeat) tex.repeat.set(repeat[0], repeat[1]);
        tex.anisotropy = 4;
        tex.colorSpace = THREE.SRGBColorSpace;
        track(tex);
        material.map = tex;
        material.needsUpdate = true;
      });
    };
    const wrapMat = (id, base, accent, kind, opts = {}) => {
      const { repeat, map, ...matOpts } = opts;
      const tex = map || surfaceTexture(id, patternDraw(kind, base, accent));
      if (repeat && tex) tex.repeat.set(repeat[0], repeat[1]);
      const material = mat({ map: tex, ...matOpts });
      applyCatalog(material, id, repeat);
      return material;
    };
    const wrapBasic = (id, base, accent, kind, opts = {}) => {
      const { repeat, map, ...matOpts } = opts;
      const tex = map || surfaceTexture(id, patternDraw(kind, base, accent));
      if (repeat && tex) tex.repeat.set(repeat[0], repeat[1]);
      const material = track(new THREE.MeshBasicMaterial({ map: tex, ...matOpts }));
      applyCatalog(material, id, repeat);
      return material;
    };

    // Sky dome: Atlantis catalog backdrop, mirrored, BackSide.
    const sky = new THREE.Mesh(
      track(new THREE.SphereGeometry(R * 3.8, 32, 18)),
      wrapBasic('sky', '#04263e', '#0a5d8a', 'gradient', {
        side: THREE.BackSide, fog: false, repeat: [3, 1],
      }),
    );
    scene.add(sky);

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
      wrapMat('deck-soil', '#2e5d3a', '#bcdcc8', 'leaves', { map: deckTex, roughness: 0.95 }),
    );
    deck.rotation.x = -Math.PI / 2;
    island.add(deck);

    DISTRICTS.forEach((d, i) => {
      const step = (Math.PI * 2) / DISTRICTS.length;
      const wedge = new THREE.Mesh(
        track(new THREE.CircleGeometry(R * 0.985, 24, i * step, step)),
        wrapMat('district-wedge', d.color, '#e8f6ff', 'stone', {
          transparent: true, opacity: 0.34, roughness: 1, repeat: [10, 10],
        }),
      );
      wedge.rotation.x = -Math.PI / 2;
      wedge.position.y = 0.06;
      island.add(wedge);
    });
    const roadMat = wrapMat('ring-road', '#cfd8dc', '#5a6a72', 'stone', {
      roughness: 0.8, repeat: [24, 24],
    });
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
    pathTex.repeat.set(Math.max(24, R / 4), Math.max(24, R / 4));
    const pathMat = wrapMat('path-paving', '#b8c4c2', '#284650', 'stone', {
      map: pathTex, roughness: 0.85,
      emissive: '#0b3d4a', emissiveIntensity: 0.55,
    });
    const edgeMat = wrapBasic('path-edge', '#37e0ff', '#d8fbff', 'glow', {
      transparent: true, opacity: 0.5, repeat: [40, 1],
    });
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
      wrapMat('plaza', '#e8dcc0', '#9a8a68', 'stone', { roughness: 0.7, repeat: [8, 8] }),
    );
    plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.18;
    island.add(plaza);
    const spireH = literal ? 260 : 34;
    const spire = new THREE.Mesh(
      track(new THREE.CylinderGeometry(literal ? 14 : 2.2, literal ? 30 : 4.6, spireH, 12)),
      wrapMat('spire', '#d7e6ee', '#37c8e8', 'panels', {
        metalness: 0.55, roughness: 0.35, repeat: [4, 10],
      }),
    );
    spire.position.y = spireH / 2;
    island.add(spire);
    const beacon = new THREE.Mesh(
      track(new THREE.SphereGeometry(literal ? 17 : 3, 20, 14)),
      wrapMat('beacon', '#00e5ff', '#e8fdff', 'glow', {
        emissive: '#00b8d4', emissiveIntensity: 1.6,
      }),
    );
    beacon.position.y = spireH + (literal ? 14 : 2.6);
    island.add(beacon);

    // --- Central pentagon: 5 benches facing outward, 5 seats
    // each (Merlin, Dec 22 2026). Pentagon paving + lit edges,
    // benches are the five sides, backs to the spire.
    const benches = benchLayout(scaleMode);
    const pentagonDisc = new THREE.Mesh(
      track(new THREE.CircleGeometry(benches.radius * 1.12, 5)),
      wrapMat('pentagon-paving', '#d9c9a3', '#8a7648', 'stone', {
        roughness: 0.75, repeat: [5, 5],
      }),
    );
    pentagonDisc.rotation.x = -Math.PI / 2;
    pentagonDisc.rotation.z = Math.PI / 2 + Math.PI / 5;
    pentagonDisc.position.y = 0.22;
    island.add(pentagonDisc);
    const benchWood = wrapMat('bench-wood', '#7a4a28', '#3d2410', 'planks', { roughness: 0.85 });
    const benchFrame = wrapMat('bench-frame', '#2c4a56', '#9fc4d4', 'panels', {
      metalness: 0.7, roughness: 0.4,
    });
    const seatMarkMat = wrapBasic('seat-mark', '#37e0ff', '#ffffff', 'glow', {
      transparent: true, opacity: 0.55,
    });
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
        wrapBasic('pentagon-edge', '#37e0ff', '#ffffff', 'glow', {
          transparent: true, opacity: 0.65, repeat: [6, 1],
        }),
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
    const plankMat = wrapMat('dock-plank', '#8a6238', '#4a3418', 'planks', { roughness: 0.9 });
    const dockPostMat = wrapMat('dock-post', '#4a3a28', '#8a6238', 'bark', { roughness: 0.95 });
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
            track(new THREE.CylinderGeometry(0.16, 0.16, postH, 8)), dockPostMat,
          );
          post.position.set(px, dock.endY * t - postH / 2 + 0.5, side * (dock.width / 2 - 0.2));
          dockGroup.add(post);
        });
      }
    }
    const dockLightMat = wrapBasic('dock-lamp', '#ffd98a', '#fff6dd', 'glow', {});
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
    const hullMat = wrapMat('boat-hull', '#f2f5f7', '#8ab4c4', 'panels', {
      roughness: 0.35, metalness: 0.15,
    });
    const stripeMat = wrapMat('boat-stripe', '#00b8d4', '#d8fbff', 'glow', {
      emissive: '#006b7a', emissiveIntensity: 0.8, roughness: 0.4,
    });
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
      wrapMat('boat-windshield', '#9fe8ff', '#ffffff', 'glass', {
        transparent: true, opacity: 0.5, roughness: 0.15,
      }),
    );
    windshield.position.set(0, 1.22, 1.15);
    windshield.rotation.x = -0.32;
    boatGroup.add(windshield);
    const boatSeatMat = wrapMat('boat-seat', '#14608a', '#0a2e44', 'fabric', { roughness: 0.8 });
    [[-0.55, 0.35], [0.55, 0.35], [-0.55, -1.15], [0.55, -1.15]].forEach(([sx, sz]) => {
      const boatSeat = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.85, 0.55, 0.8)),
        boatSeatMat,
      );
      boatSeat.position.set(sx, 0.95, sz);
      boatGroup.add(boatSeat);
    });
    const motor = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.55, 1.05, 0.45)),
      wrapMat('boat-motor', '#22303a', '#5a7a8a', 'panels', { metalness: 0.6, roughness: 0.4 }),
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
      wrapMat('portal-ring', '#37e0ff', '#e8fdff', 'glow', {
        emissive: '#00b8d4', emissiveIntensity: 2.2, roughness: 0.3, repeat: [12, 1],
      }),
    );
    portalGroup.add(portalRing);
    const portalDisc = new THREE.Mesh(
      track(new THREE.CircleGeometry(6.7, 40)),
      wrapBasic('portal-disc', '#0a4a66', '#37e0ff', 'swirl', {
        transparent: true, opacity: 0.55, side: THREE.DoubleSide,
      }),
    );
    portalGroup.add(portalDisc);
    const portalLabelTex = surfaceTexture('portal-label', (g, s) => {
      g.clearRect(0, 0, s, s);
      g.fillStyle = '#bff1ff';
      g.font = 'bold 34px sans-serif';
      g.textAlign = 'center';
      g.fillText('PERFECT', s / 2, s / 2 - 8);
      g.fillText('STORM', s / 2, s / 2 + 34);
    }, 256);
    const portalLabel = new THREE.Sprite(track(new THREE.SpriteMaterial({
      map: portalLabelTex, transparent: true, depthWrite: false,
    })));
    portalLabel.scale.set(11, 11, 1);
    portalLabel.position.y = 9.2;
    portalGroup.add(portalLabel);
    portalGroup.visible = false;
    scene.add(portalGroup);

    // --- Titanium honeycomb cells under the forest ring (chunked)
    const honeyMat = wrapMat('honeycomb', '#9fb6c4', '#37c8e8', 'panels', {
      metalness: 0.8, roughness: 0.4, repeat: [2, 2],
    });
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
      wrapMat('housing-facade', '#e8e2d4', '#274b63', 'panels', {
        map: facadeTex, roughness: 0.85,
      }),
      city.housing.length,
    );
    const roofMesh = new THREE.InstancedMesh(
      track(new THREE.ConeGeometry(0.78, 0.34, 4)),
      wrapMat('housing-roof', '#8a4a2d', '#4a2410', 'shingles', { roughness: 0.9, repeat: [3, 3] }),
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
    const trunkMat = wrapMat('tree-trunk', '#5a4030', '#2c1c10', 'bark', {
      roughness: 1, repeat: [2, 3],
    });
    // Light leaf wrap: instance colour carries the green tint.
    const canopyMat = wrapMat('tree-canopy', '#cfe8c8', '#5a9a4a', 'leaves', { roughness: 0.95 });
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
      wrapMat('hull', '#3d4750', '#00e5ff', 'panels', {
        map: hullTex, metalness: 0.65, roughness: 0.45, side: THREE.DoubleSide,
      }),
    );
    hull.position.y = -spec.keelBelowDeck / 2;
    island.add(hull);
    const keel = new THREE.Mesh(
      track(new THREE.CylinderGeometry(R * 0.68, R * 0.2, spec.keelBelowDeck * 0.5, 96)),
      wrapMat('keel', '#2c343c', '#00b8d4', 'panels', {
        metalness: 0.7, roughness: 0.5, repeat: [24, 4],
      }),
    );
    keel.position.y = -spec.keelBelowDeck - spec.keelBelowDeck * 0.25;
    island.add(keel);
    const rim = new THREE.Mesh(
      track(new THREE.TorusGeometry(R, literal ? 11 : 1.5, 10, 96)),
      wrapMat('rim', '#b9cdd8', '#ffd98a', 'panels', {
        metalness: 0.85, roughness: 0.3, repeat: [48, 2],
      }),
    );
    rim.rotation.x = Math.PI / 2;
    island.add(rim);

    // --- Aegis Dome: glass shell + ribs (rolls with the island)
    const dome = new THREE.Mesh(
      track(new THREE.SphereGeometry(R * 0.995, 64, 28, 0, Math.PI * 2, 0, Math.PI / 2)),
      wrapMat('dome-glass', '#9fe8ff', '#ffffff', 'glass', {
        transparent: true, opacity: 0.13,
        metalness: 0.1, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false,
        repeat: [24, 8],
      }),
    );
    dome.scale.y = spec.domeHeight / R;
    island.add(dome);
    const ribs = new THREE.Mesh(
      track(new THREE.SphereGeometry(R * 0.998, 24, 9, 0, Math.PI * 2, 0, Math.PI / 2)),
      wrapBasic('dome-ribs', '#37c8e8', '#d8fbff', 'glow', {
        wireframe: true, transparent: true, opacity: 0.22,
      }),
    );
    ribs.scale.y = spec.domeHeight / R;
    island.add(ribs);
    // Aegis seal ring + clamps at the dome base: they light and
    // bite down when the canopy seals for the roll. Water never
    // comes through — see the sea ring below.
    const sealMat = wrapMat('dome-seal-ring', '#14608a', '#37e0ff', 'panels', {
      metalness: 0.8, roughness: 0.3, emissive: '#005a7a', emissiveIntensity: 0.6,
      repeat: [48, 1],
    });
    const sealRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(R * 0.995, literal ? 5 : 0.55, 10, 96)),
      sealMat,
    );
    sealRing.rotation.x = Math.PI / 2;
    sealRing.position.y = literal ? 5 : 0.55;
    island.add(sealRing);
    const sealClamps = [];
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      const clamp = new THREE.Mesh(
        track(new THREE.BoxGeometry(literal ? 26 : 2.6, literal ? 20 : 2.2, literal ? 14 : 1.6)),
        sealMat,
      );
      clamp.position.set(Math.cos(a) * R * 0.995, literal ? 10 : 1.1, Math.sin(a) * R * 0.995);
      clamp.rotation.y = -a + Math.PI / 2;
      island.add(clamp);
      sealClamps.push(clamp);
    }

    // --- 24 azimuth thrusters around the rim, animated
    const thrusterPodMat = wrapMat('thruster-pod', '#c8d6de', '#5a7a8a', 'panels', {
      metalness: 0.8, roughness: 0.35,
    });
    const bladeMat = wrapMat('thruster-blade', '#00e5a0', '#d8ffe8', 'glow', {
      emissive: '#007a55', emissiveIntensity: 0.7,
    });
    const thrusterPods = city.thrusters.map((t) => {
      const pod = new THREE.Group();
      pod.position.set(t.x, t.y, t.z);
      const strut = new THREE.Mesh(
        track(new THREE.CylinderGeometry(t.podR * 0.22, t.podR * 0.22, t.podR * 2.4, 8)), thrusterPodMat,
      );
      strut.position.y = t.podR * 1.2;
      pod.add(strut);
      const body = new THREE.Mesh(
        track(new THREE.CapsuleGeometry(t.podR * 0.52, t.podR * 1.5, 6, 12)), thrusterPodMat,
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
    // SEAL LAW: the sea is a RING whose hole is the dome
    // footprint — no water surface ever slices through the
    // sealed interior while the island rolls. Outside the ring
    // the dome/hull exterior gets wet, exactly as it should.
    const waterRadii = waterRingRadii(scaleMode);
    const water = new THREE.Mesh(
      track(new THREE.RingGeometry(waterRadii.inner, waterRadii.outer, 96)),
      wrapMat('water', '#0a5d8a', '#b4f0ff', 'swirl', {
        map: waterTex, transparent: true, opacity: 0.72, roughness: 0.25,
        side: THREE.DoubleSide, repeat: [40, 40],
      }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = -spec.freeboard;
    scene.add(water);
    const seabed = new THREE.Mesh(
      track(new THREE.RingGeometry(waterRadii.inner, waterRadii.outer, 64)),
      wrapMat('seabed', '#12333a', '#2c6a72', 'stone', {
        roughness: 1, repeat: [30, 30],
      }),
    );
    seabed.rotation.x = -Math.PI / 2;
    seabed.position.y = -spec.freeboard - spec.draft - (literal ? 260 : 46);
    scene.add(seabed);

    // --- ATLANTIS 2 TSUNAMI SET (Merlin, Dec 22 2026) ---
    // Exposed seabed shelf: hidden under the sea until the
    // water recedes, then the shelf around the hull is bare.
    const shelf = new THREE.Mesh(
      track(new THREE.RingGeometry(waterRadii.inner, waterRadii.outer, 64)),
      wrapMat('seabed-shelf', '#8a7a52', '#4a5a4a', 'stone', {
        roughness: 1, repeat: [30, 30],
      }),
    );
    shelf.rotation.x = -Math.PI / 2;
    shelf.position.y = -spec.freeboard - (literal ? 12 : 1.2);
    shelf.visible = false;
    scene.add(shelf);
    // Artemis buoy ring: 12 buoys a true 10 km out (literal
    // 10,000 units, scaled 1:20 = 500), bobbing, blinking
    // lights, ARTEMIS labels, joined by a tracking ring.
    const buoyHullMat = wrapMat('artemis-buoy', '#e8762d', '#8a4410', 'panels', {
      metalness: 0.5, roughness: 0.45, repeat: [2, 2],
    });
    const buoyMastMat = wrapMat('artemis-buoy-mast', '#c8d6de', '#5a7a8a', 'panels', {
      metalness: 0.75, roughness: 0.35,
    });
    const buoyLabelTex = surfaceTexture('artemis-buoy-label', (g, sz) => {
      g.clearRect(0, 0, sz, sz);
      g.fillStyle = '#ffd98a';
      g.font = 'bold 34px sans-serif';
      g.textAlign = 'center';
      g.fillText('ARTEMIS', sz / 2, sz / 2 - 4);
      g.font = 'bold 26px sans-serif';
      g.fillText('BUOY · 10 KM', sz / 2, sz / 2 + 34);
    });
    const buoyH = literal ? 30 : 5.5;
    const buoyMeshes = buoyLayout(scaleMode, BUOY_COUNT).map((buoy, i) => {
      const group = new THREE.Group();
      group.position.set(buoy.x, -spec.freeboard, buoy.z);
      const hull = new THREE.Mesh(
        track(new THREE.CylinderGeometry(buoyH * 0.34, buoyH * 0.5, buoyH * 0.55, 10)),
        buoyHullMat,
      );
      hull.position.y = buoyH * 0.2;
      group.add(hull);
      const mast = new THREE.Mesh(
        track(new THREE.CylinderGeometry(buoyH * 0.05, buoyH * 0.05, buoyH * 0.7, 6)),
        buoyMastMat,
      );
      mast.position.y = buoyH * 0.75;
      group.add(mast);
      const lightMat = track(new THREE.MeshBasicMaterial({
        color: '#00ff9f', transparent: true, opacity: 0.95,
      }));
      const light = new THREE.Mesh(
        track(new THREE.SphereGeometry(buoyH * 0.13, 12, 8)), lightMat,
      );
      light.position.y = buoyH * 1.14;
      group.add(light);
      const label = new THREE.Sprite(track(new THREE.SpriteMaterial({
        map: buoyLabelTex, transparent: true, depthWrite: false,
      })));
      label.scale.set(literal ? 300 : 30, literal ? 75 : 7.5, 1);
      label.position.y = buoyH * 1.75;
      group.add(label);
      scene.add(group);
      return { group, lightMat, index: i };
    });
    const buoyRingRadius = buoyLayout(scaleMode, 1)[0].visualRadius;
    const buoyRingMat = wrapBasic('artemis-ring', '#ffd98a', '#fff6dd', 'glow', {
      transparent: true, opacity: 0.2, depthWrite: false,
    });
    const buoyRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(buoyRingRadius, literal ? 7 : 0.4, 6, 160)),
      buoyRingMat,
    );
    buoyRing.rotation.x = Math.PI / 2;
    buoyRing.position.y = -spec.freeboard + (literal ? 4 : 0.4);
    scene.add(buoyRing);
    // Tsunami wall: wrapped translucent ring wall, hole always
    // at least the dome footprint — water never through the
    // canopy. True 80 m at island scale (literal 80, scaled 4).
    const waveWallMat = wrapMat('tsunami-wall', '#0a7ab8', '#d8fbff', 'swirl', {
      transparent: true, opacity: 0, roughness: 0.2,
      side: THREE.DoubleSide, depthWrite: false, repeat: [28, 2],
    });
    const waveWall = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1, 1, 1, 96, 1, true)), waveWallMat,
    );
    const waveCrestMat = wrapBasic('tsunami-crest', '#e8fbff', '#ffffff', 'glow', {
      transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false,
    });
    const waveCrest = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.004, 1.004, 0.09, 96, 1, true)), waveCrestMat,
    );
    const waveLabelTex = surfaceTexture('tsunami-label', (g, sz) => {
      g.clearRect(0, 0, sz, sz);
      g.fillStyle = '#bff1ff';
      g.font = 'bold 40px sans-serif';
      g.textAlign = 'center';
      g.fillText('TSUNAMI', sz / 2, sz / 2 - 6);
      g.fillText('80 M', sz / 2, sz / 2 + 42);
    });
    const waveLabel = new THREE.Sprite(track(new THREE.SpriteMaterial({
      map: waveLabelTex, transparent: true, depthWrite: false,
    })));
    waveLabel.scale.set(literal ? 340 : 34, literal ? 85 : 8.5, 1);
    const waveGroup = new THREE.Group();
    waveGroup.add(waveWall);
    waveGroup.add(waveCrest);
    waveGroup.add(waveLabel);
    waveGroup.visible = false;
    scene.add(waveGroup);
    // Sea drop while the water recedes (visual units).
    const seaDropFor = (ph) => (ph ? -ph.seaLevel01 * (literal ? 30 : 3) : 0);

    const rayMat = wrapBasic('light-ray', '#0a3a5a', '#aee9ff', 'gradient', {
      transparent: true, opacity: 0.07,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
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
      wrapMat('fish', '#e8f6ff', '#7ab8d4', 'scales', { roughness: 0.6 }),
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
      // Bubbles live OUTSIDE the sealed dome footprint, always.
      const r = R * (1.04 + Math.random() * 0.9);
      bubblePos[i * 3] = Math.cos(a) * r;
      bubblePos[i * 3 + 1] = -spec.freeboard - Math.random() * (spec.draft + 30);
      bubblePos[i * 3 + 2] = Math.sin(a) * r;
    }
    const bubbleGeo = track(new THREE.BufferGeometry());
    bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePos, 3));
    const bubbleTex = surfaceTexture('bubble', (g, s) => {
      g.clearRect(0, 0, s, s);
      g.strokeStyle = 'rgba(220,245,255,0.95)'; g.lineWidth = 7;
      g.beginPath(); g.arc(s / 2, s / 2, s * 0.36, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.beginPath(); g.arc(s * 0.38, s * 0.36, s * 0.09, 0, Math.PI * 2); g.fill();
    });
    const bubbles = new THREE.Points(bubbleGeo, track(new THREE.PointsMaterial({
      map: bubbleTex, color: '#cfefff', size: literal ? 2.6 : 0.55,
      transparent: true, opacity: 0.65, depthWrite: false,
    })));
    scene.add(bubbles);

    // --- Character: back + backpack to the camera, legs swing
    const player = { x: 0, y: 0, z: R * 0.2, yaw: 0, pitch: 0.32, heading: Math.PI, moving: false };
    const char = new THREE.Group();
    const suit = wrapMat('char-suit', '#14608a', '#0a2e44', 'fabric', { roughness: 0.7 });
    const torso = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.85, 0.36)), suit);
    torso.position.y = 1.25;
    char.add(torso);
    const pack = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.52, 0.72, 0.3)),
      wrapMat('char-pack', '#e8762d', '#8a4410', 'fabric', { roughness: 0.8 }),
    );
    pack.position.set(0, 1.32, -0.34); // backpack faces the camera
    char.add(pack);
    const head = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.27, 18, 14)),
      wrapMat('char-head', '#e8b48c', '#c48a5a', 'speckle', { roughness: 0.8 }),
    );
    head.position.y = 1.95;
    char.add(head);
    const helmet = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.33, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      wrapMat('char-helmet', '#9fe8ff', '#ffffff', 'glass', {
        transparent: true, opacity: 0.45, roughness: 0.2,
      }),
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
    const droneSwarm = createCharacterDroneSwarm();
    scene.add(droneSwarm.group); // drones follow the character in world
    // TRAVELLING CHARACTER (Merlin, Dec 21 2026): who you leave
    // Skyscraper as is who you walk Atlantis as — roster GLB at
    // the native figure's footprint; native stands with no pick.
    char.rotation.order = 'XYZ'; // R = Rx(roll) * Ry(heading)
    // Black cross seatbelts (Merlin, Dec 22 2026): two straps
    // crossing the chest in an X plus a lap belt and buckle.
    // They grow from the buckle during the buckle phase, hold
    // through seal + roll, retract on unbuckle. Front + back
    // segments so the cross reads from the cutscene camera.
    const beltMat = wrapMat('seatbelt', '#0a0a0c', '#3a3a42', 'weave', { roughness: 0.9 });
    const buckleMat = wrapMat('belt-buckle', '#c8d6de', '#5a7a8a', 'panels', {
      metalness: 0.85, roughness: 0.3,
    });
    const beltGroup = new THREE.Group();
    [-0.68, 0.68].forEach((tilt) => {
      [0.22, -0.52].forEach((bz) => {
        const strap = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.15, 1.02, 0.045)), beltMat,
        );
        strap.position.set(0, 1.28, bz);
        strap.rotation.z = tilt;
        beltGroup.add(strap);
      });
    });
    const lapBelt = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.66, 0.14, 0.045)), beltMat,
    );
    lapBelt.position.set(0, 0.92, 0.22);
    beltGroup.add(lapBelt);
    const lapBeltBack = lapBelt.clone();
    lapBeltBack.position.z = -0.52;
    beltGroup.add(lapBeltBack);
    const buckle = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.2, 0.16, 0.08)), buckleMat,
    );
    buckle.position.set(0, 0.92, 0.27);
    beltGroup.add(buckle);
    beltGroup.visible = false;
    char.add(beltGroup);

    const traveller = createTravellingEmbodiment({
      parent: scene, surface: 'atlantis',
      procSize: { x: 0.7, y: 2.1, z: 0.7 },
    });

    // --- ROLL PODS (Merlin, Dec 22 2026): one assigned pod per
    // registered user on the rim racks; pods appear as users
    // register (count + own slot from /api/atlantis/pods).
    // Instanced shells/seats/canopies/lights for everyone else,
    // one detailed pod for you with a closing canopy + label.
    // Until the SQL runs: one honest local pod, labelled as such
    // in the HUD/notice — never a fake registry.
    const podShellMat = wrapMat('pod-shell', '#2c4a56', '#ffd98a', 'panels', {
      metalness: 0.65, roughness: 0.4, repeat: [3, 3],
    });
    const podSeatMat = wrapMat('pod-seat', '#7a2d5e', '#3d1430', 'fabric', { roughness: 0.85 });
    const podCanopyMat = wrapMat('pod-canopy', '#9fe8ff', '#ffffff', 'glass', {
      transparent: true, opacity: 0.42, roughness: 0.15,
      side: THREE.DoubleSide, depthWrite: false,
    });
    const podLightMat = wrapBasic('pod-light', '#00ff9f', '#e8fff2', 'glow', {
      transparent: true, opacity: 0.9,
    });
    const podShellGeo = track(new THREE.CapsuleGeometry(0.74, 1.15, 6, 12));
    const podSeatGeo = track(new THREE.BoxGeometry(0.98, 1.2, 0.24));
    const podSeatBaseGeo = track(new THREE.BoxGeometry(0.98, 0.2, 0.95));
    const podCanopyGeo = track(new THREE.SphereGeometry(1.08, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2));
    const podLightGeo = track(new THREE.TorusGeometry(0.98, 0.07, 8, 28));
    const podGroup = new THREE.Group();
    island.add(podGroup);
    let podMeshes = [];
    let ownPod = null; // { group, canopyPivot, index }
    const POD_RENDER_CAP = 600;
    const localOffset = (pod, ox, oy, oz) => ({
      x: pod.x + Math.cos(pod.heading) * ox + Math.sin(pod.heading) * oz,
      y: pod.y + oy,
      z: pod.z - Math.sin(pod.heading) * ox + Math.cos(pod.heading) * oz,
    });
    const buildPods = (count, ownIndex) => {
      podMeshes.forEach((m) => { podGroup.remove(m); });
      podMeshes = [];
      const shown = Math.min(count, POD_RENDER_CAP);
      const pods = podLayout(scaleMode, shown).filter((pod) => pod.index !== ownIndex);
      const tiers = new Set(podLayout(scaleMode, shown).map((pod) => pod.tier));
      tiers.forEach((tier) => {
        [R * 0.972, R * 0.945].forEach((radius) => {
          const deckRing = new THREE.Mesh(
            track(new THREE.RingGeometry(radius - 1.35, radius + 1.35, 96)),
            podShellMat,
          );
          deckRing.rotation.x = -Math.PI / 2;
          deckRing.position.y = tier * 3.1 + 0.1;
          podGroup.add(deckRing);
          podMeshes.push(deckRing);
        });
      });
      if (pods.length) {
        const parts = [
          { geo: podShellGeo, material: podShellMat, off: [0, 1.08, -0.52] },
          { geo: podSeatGeo, material: podSeatMat, off: [0, 1.02, -0.34] },
          { geo: podSeatBaseGeo, material: podSeatMat, off: [0, 0.55, 0.02] },
          { geo: podCanopyGeo, material: podCanopyMat, off: [0, 0.62, 0.02] },
          { geo: podLightGeo, material: podLightMat, off: [0, 0.2, 0], flat: true },
        ];
        parts.forEach((part) => {
          const mesh = new THREE.InstancedMesh(part.geo, part.material, pods.length);
          pods.forEach((pod, i) => {
            const pos = localOffset(pod, part.off[0], part.off[1], part.off[2]);
            dummy.position.set(pos.x, pos.y, pos.z);
            if (part.flat) dummy.rotation.set(Math.PI / 2, 0, 0);
            else dummy.rotation.set(0, pod.heading, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
          });
          mesh.instanceMatrix.needsUpdate = true;
          podGroup.add(mesh);
          podMeshes.push(mesh);
        });
      }
      // Your detailed pod: closing canopy + POD label.
      if (ownPod) podGroup.remove(ownPod.group);
      const mine = podSlot(scaleMode, ownIndex);
      const group = new THREE.Group();
      group.position.set(mine.x, mine.y, mine.z);
      group.rotation.y = mine.heading;
      const shell = new THREE.Mesh(podShellGeo, podShellMat);
      shell.position.set(0, 1.08, -0.52);
      group.add(shell);
      const backrest = new THREE.Mesh(podSeatGeo, podSeatMat);
      backrest.position.set(0, 1.02, -0.34);
      group.add(backrest);
      const seatBase = new THREE.Mesh(podSeatBaseGeo, podSeatMat);
      seatBase.position.set(0, 0.55, 0.02);
      group.add(seatBase);
      const lightRing = new THREE.Mesh(podLightGeo, podLightMat);
      lightRing.rotation.x = Math.PI / 2;
      lightRing.position.y = 0.2;
      group.add(lightRing);
      const canopyPivot = new THREE.Group();
      canopyPivot.position.set(0, 0.62, -0.55);
      const canopy = new THREE.Mesh(podCanopyGeo, podCanopyMat);
      canopy.position.set(0, 0, 0.57);
      canopyPivot.add(canopy);
      canopyPivot.rotation.x = -1.05; // open, tilted back
      group.add(canopyPivot);
      const labelTex = surfaceTexture('pod-light', (g, s) => {
        g.clearRect(0, 0, s, s);
        g.fillStyle = '#00ff9f';
        g.font = 'bold 40px sans-serif';
        g.textAlign = 'center';
        g.fillText('POD', s / 2, s / 2 - 6);
        g.fillText(String(ownIndex + 1), s / 2, s / 2 + 42);
      });
      const label = new THREE.Sprite(track(new THREE.SpriteMaterial({
        map: labelTex, transparent: true, depthWrite: false,
      })));
      label.scale.set(2.6, 2.6, 1);
      label.position.set(0, 3.1, 0);
      group.add(label);
      podGroup.add(group);
      ownPod = { group, canopyPivot, index: ownIndex, slot: mine };
    };
    buildPods(1, 0);

    // --- DOCK ELEVATOR DOOR (Merlin, Dec 22 2026): sliding
    // panels at the east rim where the avenue meets the dock.
    // They part as you approach (never a barrier), indicator
    // light + DOCK sign; the HUD compass points here. Sealed
    // shut while the Aegis is sealed for the roll.
    const door = dockDoorSpec(scaleMode);
    const doorGroup = new THREE.Group();
    doorGroup.position.set(door.x, 0, door.z);
    island.add(doorGroup);
    const doorFrameMat = wrapMat('door-frame', '#2c4a56', '#ffd98a', 'panels', {
      metalness: 0.75, roughness: 0.35, repeat: [2, 4],
    });
    const doorPanelMat = wrapMat('door-panel', '#9fc4d4', '#14608a', 'panels', {
      metalness: 0.7, roughness: 0.3, repeat: [2, 3],
    });
    const doorSignTex = surfaceTexture('door-sign', (g, s) => {
      g.fillStyle = '#06283a'; g.fillRect(0, 0, s, s);
      g.strokeStyle = '#37e0ff'; g.lineWidth = 6; g.strokeRect(6, 6, s - 12, s - 12);
      g.fillStyle = '#bff1ff';
      g.font = 'bold 44px sans-serif';
      g.textAlign = 'center';
      g.fillText('DOCK', s / 2, s / 2 - 8);
      g.font = 'bold 30px sans-serif';
      g.fillText('BOAT >', s / 2, s / 2 + 38);
    }, 256);
    const doorSignMat = track(new THREE.MeshBasicMaterial({ map: doorSignTex }));
    const doorThresholdMat = wrapMat('door-threshold', '#3d4750', '#ffd98a', 'stone', {
      metalness: 0.6, roughness: 0.45, repeat: [4, 1],
    });
    const doorHitMeshes = [];
    [-1, 1].forEach((side) => {
      const post = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.7, door.height + 0.9, 0.7)), doorFrameMat,
      );
      post.position.set(0, (door.height + 0.9) / 2, side * (door.width / 2 + 0.35));
      doorGroup.add(post);
      doorHitMeshes.push(post);
    });
    const doorHeader = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.8, 0.9, door.width + 1.4)), doorFrameMat,
    );
    doorHeader.position.set(0, door.height + 0.45, 0);
    doorGroup.add(doorHeader);
    doorHitMeshes.push(doorHeader);
    const signH = literal ? 1.7 : 0.82;
    const doorSign = new THREE.Mesh(
      track(new THREE.PlaneGeometry(signH * 2.4, signH)), doorSignMat,
    );
    doorSign.rotation.y = -Math.PI / 2; // faces west, the approach side
    doorSign.position.set(-0.45, door.height + 0.45, 0);
    doorGroup.add(doorSign);
    const doorSignBack = doorSign.clone();
    doorSignBack.rotation.y = Math.PI / 2;
    doorSignBack.position.x = 0.45;
    doorGroup.add(doorSignBack);
    const doorPanels = [-1, 1].map((side) => {
      const panel = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.22, door.height, door.width / 2)), doorPanelMat,
      );
      panel.position.set(0, door.height / 2, side * door.width / 4);
      doorGroup.add(panel);
      doorHitMeshes.push(panel);
      return { mesh: panel, side };
    });
    const doorIndicatorMat = wrapBasic('door-sign', '#00ff9f', '#e8fff2', 'glow', {});
    const doorIndicator = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.24, 14, 10)), doorIndicatorMat,
    );
    doorIndicator.position.set(-0.5, door.height + 1.15, 0);
    doorGroup.add(doorIndicator);
    const threshold = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.2, 0.14, door.width + 1.2)), doorThresholdMat,
    );
    threshold.position.set(0, 0.07, 0);
    doorGroup.add(threshold);
    const callButton = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.18, 0.7, 0.4)), doorThresholdMat,
    );
    callButton.position.set(-0.5, 1.25, door.width / 2 + 0.35);
    doorGroup.add(callButton);
    const callLight = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.11, 12, 8)), doorIndicatorMat,
    );
    callLight.position.set(-0.62, 1.42, door.width / 2 + 0.35);
    doorGroup.add(callLight);
    let doorOpenAmount = 0;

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

    // --- ROLL + TSUNAMI CUTSCENE + POD REGISTRY SYNC (Merlin, Dec 22
    // 2026). Click ROLL: one shared event on the server, every
    // user on Atlantis polling the registry musters to their
    // assigned pod on the same timeline. Honest fallback: if
    // the registry is not switched on (SQL not run) or you are
    // signed out, the same cutscene runs locally with one
    // unregistered pod and says so — never a fake registry.
    let rollSeq = null; // { startedAtMs, eventId, local, from, resume, lastPhase }
    let rollNow = null; // rollPhaseAt() for this frame
    // First-person roll view: swipe-look offset from the pod's
    // outward heading, reset whenever the view toggles so the
    // switch never jumps. viewRef carries 'first' | 'third'
    // from the page's 1ST/3RD orb (shown during the roll).
    const rollLook = { yaw: 0, pitch: 0 };
    let lastViewMode = 'third';
    const rollFirstPerson = () => !!(rollSeq && viewRef && viewRef.current === 'first');
    const podState = { count: 1, ownIndex: 0, registered: false, present: 0 };
    const seenRollIds = new Set();
    let disposed = false;
    const startRollSequence = (ageSeconds, eventId, local, now) => {
      if (rollSeq) return;
      if (eventId) seenRollIds.add(eventId);
      const resume = mode === 'boating'
        ? { mode: 'boating', x: boat.x, y: dock.waterY + 0.55, z: boat.z, heading: boat.heading }
        : mode === 'seated' && currentSeat
          ? { mode: 'walk', x: currentSeat.standX, y: 0, z: currentSeat.standZ, heading: currentSeat.heading }
          : { mode: 'walk', x: player.x, y: player.y, z: player.z, heading: player.heading };
      if (mode === 'seated' && currentSeat) {
        occupiedSeats.delete(`${currentSeat.bench}:${currentSeat.seat}`);
        currentSeat = null;
      }
      anim = null;
      rollSeq = {
        startedAtMs: now - Math.max(0, ageSeconds || 0) * 1000,
        eventId: eventId || null,
        local: !!local,
        from: { x: player.x, y: player.y, z: player.z, heading: player.heading },
        resume,
        yaw: player.yaw, pitch: player.pitch,
        lastPhase: '',
      };
      mode = 'rollseq';
      say(`ARTEMIS BUOYS — 10 KM DISPLACEMENT. TSUNAMI 80 M inbound — everyone on Atlantis 2 to their pods. Yours is pod ${podState.ownIndex + 1}.`, now);
    };
    const getToken = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        return (data && data.session && data.session.access_token) || null;
      } catch { return null; }
    };
    const syncPods = async (register) => {
      if (disposed) return;
      try {
        const token = await getToken();
        const res = await fetch('/api/atlantis/pods', {
          method: register && token ? 'POST' : 'GET',
          headers: token
            ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
            : {},
          // Atlantis 2 is its own world: no room cap here, and
          // this heartbeat must never occupy an Atlantis seat
          // (the cap is Atlantis-only, Merlin Dec 24 2026).
          body: register && token ? JSON.stringify({ world: 'atlantis-2' }) : undefined,
        });
        const data = await res.json().catch(() => null);
        if (disposed) return;
        if (!res.ok || !data || !data.ok) {
          podState.registered = false;
          return;
        }
        // Actual pods only: rank + real count from the
        // registry, never the slot number (slots can gap;
        // deriving count from slot drew phantom pods).
        const ownIndex = Number.isInteger(data.ownIndex)
          ? Math.max(0, data.ownIndex) : podState.ownIndex;
        const count = Math.max(1, data.count || 1);
        if (count !== podState.count || ownIndex !== podState.ownIndex || !podState.registered) {
          buildPods(count, ownIndex);
        }
        podState.count = count;
        podState.ownIndex = ownIndex;
        podState.present = data.present || 0;
        podState.registered = true;
        // Atlantis 2 note: the shared /api/atlantis roll event
        // belongs to original Atlantis — this copy deliberately
        // does NOT react to it (or fire it), so pressing ROLL
        // here never musters the original, and vice versa. Pod
        // registry (count + own slot) is shared, per Merlin.
      } catch {
        podState.registered = false;
      }
    };
    const requestRoll = async (now) => {
      if (rollSeq) { say('Tsunami protocol already running — hold on.', now); return; }
      // Local to Atlantis 2 by design (see syncPods note): the
      // Artemis warning + synchronized tsunami runs here only.
      startRollSequence(0, null, true, performance.now());
    };
    syncPods(true);
    const podPoll = setInterval(() => syncPods(false), 5000);
    const podHeartbeat = setInterval(() => syncPods(true), 30000);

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
      const dx = e.clientX - lastX; const dy = e.clientY - lastY;
      player.yaw -= dx * 0.0052;
      player.pitch = Math.max(-0.15, Math.min(1.15, player.pitch + dy * 0.004));
      if (rollFirstPerson()) {
        // Swipe to look around inside the pod, same feel as the
        // realm look: drag right looks right, drag down looks down.
        rollLook.yaw -= dx * 0.0052;
        rollLook.pitch = Math.max(-1.25, Math.min(1.25, rollLook.pitch - dy * 0.004));
      }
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
      const doorHit = raycaster.intersectObjects(doorHitMeshes, false)[0];
      if (doorHit && mode === 'walk') {
        const c = compassTo(player, door, player.yaw);
        say(c.distM <= door.openRadius
          ? 'Dock door opening — the speedboat is through there.'
          : `Dock door ${Math.round(c.distM)} m away — follow the compass, top-left.`,
        performance.now());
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
      // Never play or render blind while WebGL is gone. The loop
      // keeps scheduling, so a restored context resumes cleanly.
      if (contextGuard.isLost()) return;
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
        else if (command.action === 'roll') requestRoll(now);
      }

      if (rollSeq) {
        // ROLL CUTSCENE: muster -> sit -> buckle (black cross
        // belts, automatic) -> Aegis seal -> full 360 roll ->
        // unbuckle -> resume where you were. Joystick held off;
        // the timeline is shared, so every user runs it together.
        const elapsed = (now - rollSeq.startedAtMs) / 1000;
        const ph = tsunamiPhaseAt(elapsed);
        rollNow = ph;
        const pod = podSlot(scaleMode, podState.ownIndex);
        const seat = { x: pod.x, y: pod.seatY - 0.42, z: pod.z };
        const stand = { x: pod.standX, y: pod.standY, z: pod.standZ };
        const glide = (a, b, k, arc) => {
          player.x = a.x + (b.x - a.x) * k;
          player.z = a.z + (b.z - a.z) * k;
          player.y = a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * arc;
        };
        const turnTo = (heading, k, fromHeading) => {
          let dh = heading - fromHeading;
          dh = Math.atan2(Math.sin(dh), Math.cos(dh));
          player.heading = fromHeading + dh * k;
        };
        if (ph.phase !== rollSeq.lastPhase) {
          rollSeq.lastPhase = ph.phase;
          if (ph.phase === 'recede') say('WATER RECEDING — seabed exposed. The 80 m wall is coming — to your pods.', now);
          else if (ph.phase === 'pass') say('Wave passing around the sealed dome — AEGIS SEALED, dry inside.', now);
          else if (ph.phase === 'sit') say(`Pod ${podState.ownIndex + 1} — sitting down.`, now);
          else if (ph.phase === 'buckle') say('Black cross seatbelts buckling automatically…', now);
          else if (ph.phase === 'seal') say(`${aegisSeal('seal').label} — canopy + dome sealed, water stays out.`, now);
          else if (ph.phase === 'roll') say('TSUNAMI 80 M — wall at the dome, AEGIS SEALED. 360° roll synchronized with the wave.', now);
          else if (ph.phase === 'unbuckle') say('Roll complete — unbuckling.', now);
          else if (ph.phase === 'resume') say('Resuming where you were.', now);
        }
        player.moving = false;
        if (ph.done) {
          const resume = rollSeq.resume;
          player.x = resume.x; player.y = resume.y; player.z = resume.z;
          player.heading = resume.heading;
          player.yaw = rollSeq.yaw; player.pitch = rollSeq.pitch;
          mode = resume.mode;
          rollSeq = null;
          rollNow = null;
          say('Tsunami protocol complete — back to Atlantis 2.', now);
        } else if (ph.mustering) {
          // warning + recede = the muster window: travel to
          // your pod stand point while the buoys count down
          // and the water pulls back.
          const k = easeInOut(ph.musterT);
          const dist = Math.hypot(stand.x - rollSeq.from.x, stand.z - rollSeq.from.z);
          glide(rollSeq.from, stand, k, Math.min(26, 4 + dist * 0.18));
          turnTo(pod.heading, k, rollSeq.from.heading);
          player.moving = ph.musterT < 0.85;
        } else if (ph.phase === 'sit') {
          const k = easeInOut(ph.phaseT);
          glide(stand, seat, k, 0.1);
          player.heading = pod.heading;
        } else if (ph.phase === 'roll') {
          // Belted in the pod, rolling WITH the island: seat
          // point rotated about the island roll axis (world X).
          const theta = rollAngle(ph.roll01);
          player.x = seat.x;
          player.y = seat.y * Math.cos(theta) - seat.z * Math.sin(theta);
          player.z = seat.y * Math.sin(theta) + seat.z * Math.cos(theta);
          player.heading = pod.heading;
        } else if (ph.phase === 'resume') {
          const k = easeInOut(ph.phaseT);
          glide(seat, rollSeq.resume, k, 5);
          turnTo(rollSeq.resume.heading, k, pod.heading);
          player.moving = ph.phaseT > 0.15 && ph.phaseT < 0.9;
        } else {
          // buckle / seal / pass / unbuckle: seated in the pod.
          player.x = seat.x; player.y = seat.y; player.z = seat.z;
          player.heading = pod.heading;
        }
      } else if (anim) {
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
        boat.x, dock.waterY - seaDropFor(rollNow) + Math.sin(t * 1.7) * 0.07, boat.z,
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
        || (anim && (anim.kind === 'sitting' || anim.kind === 'boarding') && anim.t > 0.72)
        || (rollNow && ['sit', 'buckle', 'seal', 'roll', 'pass', 'unbuckle'].includes(rollNow.phase));
      if (seatedPose) {
        limbs[0].rotation.x = -1.38; limbs[1].rotation.x = -1.38;
        limbs[2].rotation.x = -0.3; limbs[3].rotation.x = -0.3;
      } else {
        const swing = player.moving ? Math.sin(t * 9) * 0.55 : 0;
        limbs[0].rotation.x = swing; limbs[1].rotation.x = -swing;
        limbs[2].rotation.x = -swing * 0.8; limbs[3].rotation.x = swing * 0.8;
      }
      // Rolling with the island while belted in the pod.
      char.rotation.x = rollNow && rollNow.phase === 'roll'
        ? rollAngle(rollNow.roll01) : 0;
      // First person in the pod: head + helmet out of the frame,
      // torso and black cross belts stay for the look-down.
      const fpRoll = rollFirstPerson();
      head.visible = !fpRoll;
      helmet.visible = !fpRoll;
      char.visible = !traveller.update({
        x: char.position.x, y: char.position.y, z: char.position.z,
        yaw: char.rotation.y, speed: player.moving ? 6 : 0,
        // Native belted figure carries the roll cutscene so the
        // black cross belts read on the body.
        hidden: !!rollSeq, dt, now: t,
      });
      camera.up.set(0, 1, 0);
      const viewModeNow = viewRef && viewRef.current === 'first' ? 'first' : 'third';
      if (viewModeNow !== lastViewMode) {
        lastViewMode = viewModeNow;
        rollLook.yaw = 0; rollLook.pitch = 0;
        if (rollSeq) {
          say(viewModeNow === 'first'
            ? 'First person — inside your pod. Swipe to look around; the gyro seat stays upright.'
            : 'Third person — cutscene camera.', now);
        }
      }
      if (fpRoll && rollNow) {
        // FIRST PERSON (Merlin, Dec 22 2026): eyes inside the
        // pod, gyro seat upright while the island rolls around
        // you — look out through the sealed canopy, down at the
        // belts, anywhere the swipe takes you.
        const view = rollFirstPersonView({
          phase: rollNow.phase,
          x: player.x, y: player.y, z: player.z,
          heading: player.heading,
          lookYaw: rollLook.yaw, lookPitch: rollLook.pitch,
        });
        camera.position.set(view.eye.x, view.eye.y, view.eye.z);
        camera.up.set(view.up.x, view.up.y, view.up.z);
        camera.lookAt(view.target.x, view.target.y, view.target.z);
      } else if (rollSeq && rollNow && rollNow.phase === 'roll') {
        // Roll cutscene camera: tracks your pod around the turn,
        // front-side so the cross belts + sealed canopy read,
        // sea and dome in frame. Never underwater.
        const camR = literal ? 72 : 30;
        const orbit = t * 0.07 + player.heading;
        camera.position.set(
          player.x + Math.sin(orbit) * camR,
          Math.max(player.y + camR * 0.42, dock.waterY + 2.5),
          player.z + Math.cos(orbit) * camR,
        );
        camera.lookAt(player.x, player.y + 1.2, player.z);
      } else if (rollSeq) {
        // Muster/buckle/resume camera: behind + above, easing
        // to face the pod so sit + belts read.
        const pod = podSlot(scaleMode, podState.ownIndex);
        const back = rollNow && (rollNow.phase === 'buckle' || rollNow.phase === 'seal'
          || rollNow.phase === 'pass' || rollNow.phase === 'unbuckle' || rollNow.phase === 'sit')
          ? { x: Math.sin(pod.heading), z: Math.cos(pod.heading) }
          : { x: Math.sin(player.yaw), z: Math.cos(player.yaw) };
        const camR = literal ? 20 : 12;
        camera.position.set(
          player.x + back.x * camR,
          Math.max(player.y + 4.6, dock.waterY + 1.6),
          player.z + back.z * camR,
        );
        camera.lookAt(player.x, player.y + 1.4, player.z);
      } else {
        const camDist = mode === 'boating' ? 16
          : mode === 'seated' ? 6.5 : input.fly ? 17 : 11.5;
        const camY = player.y + 2.1 + Math.sin(player.pitch) * camDist * 0.72;
        camera.position.set(
          player.x + Math.sin(player.yaw) * Math.cos(player.pitch) * camDist,
          Math.max(camY, dock.waterY + 1.4),
          player.z + Math.cos(player.yaw) * Math.cos(player.pitch) * camDist,
        );
        camera.lookAt(player.x, player.y + (mode === 'seated' ? 1.55 : 2.3), player.z);
      }

      // 360° roll: the island comes over and rights itself with
      // everyone belted in their pods; the dock stays behind
      // (articulated breakaway dock, prospectus law).
      island.rotation.x = rollNow ? rollAngle(rollNow.roll01) : 0;
      beacon.material.emissiveIntensity = 1.2 + Math.sin(t * 3.2) * 0.7;
      const sealedNow = !!(rollNow && rollNow.sealed);
      dome.material.opacity = sealedNow ? 0.3 : 0.13;
      sealMat.emissiveIntensity = sealedNow ? 2.4 : 0.6 + Math.sin(t * 2) * 0.2;
      sealClamps.forEach((clamp) => {
        const bite = sealedNow ? 1.18 : 1;
        clamp.scale.set(bite, bite, bite);
      });
      // ATLANTIS 2 tsunami visuals: sea recedes (level drops,
      // ring pulls outward, seabed shelf exposed), Artemis
      // buoys bob + blink (fast red on warning), and the 80 m
      // wall ring closes around the sealed dome in sync with
      // the roll, then passes and recedes. The wall hole is
      // never smaller than the dome footprint.
      const seaDrop = seaDropFor(rollNow);
      water.position.y = -spec.freeboard - seaDrop;
      const pullBack = rollNow ? rollNow.recede01 : 0;
      water.scale.set(1 + pullBack * 0.35, 1 + pullBack * 0.35, 1);
      shelf.visible = pullBack > 0.03;
      const buoyAlert = !!(rollNow && (rollNow.phase === 'warning' || rollNow.phase === 'recede'
        || rollNow.phase === 'sit' || rollNow.phase === 'buckle' || rollNow.phase === 'seal'));
      buoyMeshes.forEach((b, i) => {
        b.group.position.y = -spec.freeboard - seaDrop
          + Math.sin(t * 1.6 + i * 1.7) * (literal ? 2.2 : 0.35);
        b.group.rotation.z = Math.sin(t * 1.1 + i) * 0.06;
        const blink = buoyAlert
          ? (Math.sin(t * 9 + i * 0.9) > 0 ? 1 : 0.15)
          : (Math.sin(t * 2 + i * 0.9) > 0.4 ? 1 : 0.3);
        b.lightMat.color.set(buoyAlert ? '#ff3344' : '#00ff9f');
        b.lightMat.opacity = blink;
      });
      buoyRing.position.y = -spec.freeboard - seaDrop + (literal ? 4 : 0.4);
      buoyRingMat.opacity = buoyAlert ? 0.45 + Math.sin(t * 6) * 0.25 : 0.18;
      if (rollNow) {
        const wr = waveRingAt(rollNow.elapsed, scaleMode);
        waveGroup.visible = wr.visible;
        if (wr.visible) {
          const baseY = -spec.freeboard - seaDrop;
          waveWall.scale.set(wr.radius, wr.heightVisual, wr.radius);
          waveWall.position.y = baseY + wr.heightVisual / 2;
          waveWallMat.opacity = wr.opacity01 * 0.72;
          waveCrest.scale.set(wr.radius, wr.heightVisual, wr.radius);
          waveCrest.position.y = baseY + wr.heightVisual * 0.96;
          waveCrestMat.opacity = wr.opacity01 * 0.9;
          waveLabel.position.set(0, baseY + wr.heightVisual + (literal ? 60 : 6), -wr.radius);
        }
      } else {
        waveGroup.visible = false;
      }
      // Black cross belts + your pod canopy follow the timeline.
      const beltAmount = rollNow ? rollNow.beltAmount : 0;
      beltGroup.visible = beltAmount > 0.02;
      beltGroup.scale.set(Math.max(0.05, beltAmount), Math.max(0.05, beltAmount), 1);
      if (ownPod) {
        const canopyAmount = rollNow ? rollNow.canopyAmount : 0;
        ownPod.canopyPivot.rotation.x = -1.05 * (1 - canopyAmount) + 0.08 * canopyAmount;
      }
      // Elevator dock door: panels part as you approach, sealed
      // shut while the Aegis is sealed. Never a barrier.
      const doorDist = Math.hypot(player.x - door.x, player.z - door.z);
      const doorTarget = sealedNow ? 0 : doorDist <= door.openRadius ? 1 : 0;
      doorOpenAmount += (doorTarget - doorOpenAmount) * Math.min(1, dt * 3.2);
      doorPanels.forEach(({ mesh, side }) => {
        mesh.position.z = side * (door.width / 4 + doorOpenAmount * door.width * 0.46);
      });
      doorIndicatorMat.color.set(sealedNow ? '#ff4455' : doorOpenAmount > 0.6 ? '#00ff9f' : '#ffd98a');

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
        const compass = compassTo(player, door, player.yaw);
        const dps = dpsReadout(t, scaleMode, rollNow ? rollNow.roll01 : 0);
        hudRef.current({
          ...dps,
          dome: rollNow && rollNow.sealed ? 'AEGIS SEALED — DRY INSIDE' : dps.dome,
          zone: rollSeq ? `Tsunami protocol — ${rollNow ? rollNow.phase : 'warning'}`
            : mode === 'seated' ? 'Central pentagon — seated'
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
          rollPhase: rollNow ? rollNow.phase : 'idle',
          rollFirstPerson: rollFirstPerson(),
          rollLocal: !!(rollSeq && rollSeq.local),
          belted: !!(rollNow && rollNow.belted),
          sealed: !!(rollNow && rollNow.sealed),
          podSlot: podState.ownIndex + 1,
          podCount: podState.count,
          podPresent: podState.present,
          podsRegistered: podState.registered,
          doorDistM: Math.round(compass.distM),
          doorRelDeg: Math.round(compass.relativeDeg),
          doorOpen: doorOpenAmount > 0.6,
          tsunamiLabel: rollNow ? rollNow.label : TSUNAMI_IDLE_LABEL,
          tsunamiCountdownS: rollNow ? Math.ceil(rollNow.countdownS) : null,
          waveDistanceM: rollNow ? rollNow.waveDistanceM : null,
          waveHeightM: 80,
          buoyDistanceM: 10000,
          seaLevel01: rollNow ? rollNow.seaLevel01 : 0,
          notice: now < noticeUntil ? notice : '',
        });
      }
      droneSwarm.update(dt, { x: player.x, y: player.y, z: player.z, yaw: player.heading });
renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      clearInterval(podPoll);
      clearInterval(podHeartbeat);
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
      contextGuard.dispose();
      renderer.dispose();
      if (el.parentNode === mount) mount.removeChild(el);
    };
    // Rebuild the island when the scale toggle flips; refs carry
    // live input so the scene never rebuilds on a HUD update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scaleMode]);

  return <div ref={mountRef} style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} aria-label="Atlantis 2 3D city" />;
}
