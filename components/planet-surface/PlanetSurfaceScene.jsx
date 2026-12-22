'use client';
// Walkable planet surface (Merlin Dec 16): endless region-streamed
// chunks (seed-world scatter), solid trees/rocks, creatures,
// exterior-glow sky. Joystick true, drag look, walk/fly.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { scatterChunk, seedChunksAround } from '@/lib/planets/seed-world';
import { buildHorseFigure, updateHorseFigure, horseSpeed, HORSE_SEAT_EYE_M } from '@/lib/horse/figure';
import { createElementDropField } from '@/lib/creatures/drop-field';

export const SURFACE_IDENTITY = {
  terran: { sky: 0x8fc4e8, ground: 0x4a7a44, canopy: 0x2e7a3a, rock: 0x7a7a72, accent: '#7ddf9a' },
  ocean: { sky: 0x7ab8e0, ground: 0xc9b884, canopy: 0x2e8a5a, rock: 0x8a94a0, accent: '#6ab8ff' },
  desert: { sky: 0xe8c898, ground: 0xd8a85a, canopy: 0x8a9a4a, rock: 0xa86a3a, accent: '#ffb347' },
  ice: { sky: 0xcfe8f4, ground: 0xe8f2f8, canopy: 0x9ac4d8, rock: 0xb8ccd8, accent: '#cfe8f4' },
  jungle: { sky: 0x6ab88a, ground: 0x2e5a34, canopy: 0x1e6a34, rock: 0x5a6a5a, accent: '#3cda7a' },
  rocky: { sky: 0xc9a888, ground: 0x8a6a52, canopy: 0x7a5a44, rock: 0x6a4a34, accent: '#e08a5a' },
  'gas-giant': { sky: 0xd8b898, ground: 0xc9a06a, canopy: 0xb08a5a, rock: 0xa87a52, accent: '#f2d492' },
  ringed: { sky: 0xb8c4d8, ground: 0xa89a7a, canopy: 0x8a7a5a, rock: 0x8a7a68, accent: '#d8c49a' },
  volcanic: { sky: 0x4a3430, ground: 0x2e2220, canopy: 0x5a2e22, rock: 0x1e1614, accent: '#ff7a3c' },
};

export default function PlanetSurfaceScene({ kind, inputRef, modeRef, registerFire, horseRef }) {
  const mountRef = useRef(null);
  useEffect(() => {
    const mount = mountRef.current; if (!mount) return undefined;
    const id = SURFACE_IDENTITY[kind] || SURFACE_IDENTITY.terran;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(id.sky);
    scene.fog = new THREE.Fog(id.sky, 90, 320);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 1200);
    scene.add(new THREE.HemisphereLight(0xffffff, id.ground, 1.2));
    const sun = new THREE.DirectionalLight(0xfff2d8, 2.1);
    sun.position.set(120, 200, 80); scene.add(sun);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900),
      new THREE.MeshLambertMaterial({ color: id.ground }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; scene.add(ground);
    // Exterior glow beacon at spawn (god-planet treatment)
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 16),
      new THREE.MeshBasicMaterial({ color: id.accent, fog: false, toneMapped: false }));
    beacon.position.set(0, 9, -14); scene.add(beacon);
    const resize = () => {
      const w = mount.clientWidth || innerWidth, h = mount.clientHeight || innerHeight;
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize(); addEventListener('resize', resize);
    const group = new THREE.Group(); scene.add(group);
    const dummy = new THREE.Object3D();
    let solids = [], chunkKey = '';
    function rebuild(px, pz) {
      const key = `${Math.floor(px / 64)},${Math.floor(pz / 64)}`;
      if (key === chunkKey) return; chunkKey = key;
      while (group.children.length) { const c = group.children.pop(); group.remove(c); c.dispose?.(); }
      solids = [];
      const items = [];
      for (const ch of seedChunksAround(px, pz)) items.push(...scatterChunk(kind, ch.cx ?? ch[0], ch.cz ?? ch[1]));
      solids = items.filter((i) => !i.walkOver);
      const trees = items.filter((i) => i.kind === 'tree');
      const rocks = items.filter((i) => i.kind !== 'tree');
      const tm = new THREE.InstancedMesh(new THREE.ConeGeometry(1.7, 1, 7),
        new THREE.MeshLambertMaterial({ color: id.canopy, fog: false, emissive: id.canopy, emissiveIntensity: 0.22 }), Math.max(1, trees.length));
      trees.forEach((t, i) => { dummy.position.set(t.x, t.heightM / 2 + 1, t.z);
        dummy.scale.set(t.scale, t.heightM, t.scale); dummy.rotation.set(0, t.rot, 0);
        dummy.updateMatrix(); tm.setMatrixAt(i, dummy.matrix); });
      tm.count = trees.length; tm.instanceMatrix.needsUpdate = true; group.add(tm);
      const rm = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.8),
        new THREE.MeshLambertMaterial({ color: id.rock }), Math.max(1, rocks.length));
      rocks.forEach((t, i) => { dummy.position.set(t.x, t.heightM / 2, t.z);
        dummy.scale.setScalar(t.scale * 1.4); dummy.rotation.set(0, t.rot, 0);
        dummy.updateMatrix(); rm.setMatrixAt(i, dummy.matrix); });
      rm.count = rocks.length; rm.instanceMatrix.needsUpdate = true; group.add(rm);
      ground.position.x = Math.round(px / 64) * 64;
      ground.position.z = Math.round(pz / 64) * 64;
    }
    const creatures = [];
    const cMesh = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.42, 0.8, 3, 8),
      new THREE.MeshLambertMaterial({ color: 0xd8c8a8, emissive: 0x443a28 }), 24);
    scene.add(cMesh);
    for (let i = 0; i < 24; i++) creatures.push({ x: (Math.random() - 0.5) * 220,
      z: -Math.random() * 220, a: Math.random() * 6.28, hp: 40, down: 0 });
    const player = { x: 0, y: 1.7, z: 8, yaw: 0, pitch: 0 };
    // Universal horse + creature element drops (Dec 16 sweep).
    const horseFig = buildHorseFigure(THREE); scene.add(horseFig);
    const dropField = createElementDropField(THREE, scene, 'planet-surface');
    let drag = null;
    const el = renderer.domElement; el.style.touchAction = 'none';
    const onDown = (e) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; };
    const onMove = (e) => { if (!drag || e.pointerId !== drag.id) return;
      player.yaw -= (e.clientX - drag.x) * 0.005;
      player.pitch = Math.max(-1.1, Math.min(1.1, player.pitch - (e.clientY - drag.y) * 0.004));
      drag.x = e.clientX; drag.y = e.clientY; };
    const onUp = () => { drag = null; };
    el.addEventListener('pointerdown', onDown);
    addEventListener('pointermove', onMove); addEventListener('pointerup', onUp);
    if (registerFire) registerFire((profile) => {
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
      let best = null, bd = profile.rangeM || 45;
      for (const c of creatures) { if (c.down > 0) continue;
        const dx = c.x - player.x, dz = c.z - player.z, d = Math.hypot(dx, dz);
        if (d < bd && (dx * fx + dz * fz) / (d || 1) > 0.86) { best = c; bd = d; } }
      if (best) { best.hp -= profile.damage || 20;
        if (best.hp <= 0) { best.down = 20; best.hp = 60; best.maxHp = 60;
          dropField.spawn(best.x, 0, best.z, `surface-${kind}`); } return { hit: true }; }
      return { hit: false };
    });
    let raf = 0, last = performance.now(), diag = 0;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const inp = inputRef.current || { x: 0, y: 0 };
      const fly = modeRef.current === 'fly';
      const mounted = !fly && horseRef && horseRef.current.status === 'mounted';
      const sp = fly ? 36 : horseSpeed(horseRef && horseRef.current, 8.5);
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
      const rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
      let nx = player.x + (fx * inp.y + rx * inp.x) * sp * dt;
      let nz = player.z + (fz * inp.y + rz * inp.x) * sp * dt;
      if (!fly || player.y < 24) for (const s of solids) {
        const dx = nx - s.x, dz = nz - s.z, rr = (s.radiusM || 0.5) + 0.4;
        const d = Math.hypot(dx, dz);
        if (d > 0.001 && d < rr) { nx = s.x + (dx / d) * rr; nz = s.z + (dz / d) * rr; }
      }
      player.x = nx; player.z = nz;
      player.y = fly ? Math.max(2, Math.min(240, player.y + (inp.up || 0) * 24 * dt))
        : (mounted ? HORSE_SEAT_EYE_M : 1.7);
      const groundSpeed = Math.hypot(inp.x || 0, inp.y || 0) > 0.08 ? sp : 0;
      if (horseRef) updateHorseFigure(horseFig, horseRef.current,
        { x: player.x, y: 0, z: player.z, yaw: player.yaw, speed: groundSpeed }, dt);
      else horseFig.visible = false;
      dropField.update(player, dt);
      rebuild(player.x, player.z);
      beacon.position.y = 9 + Math.sin(now / 700) * 0.7;
      creatures.forEach((c, i) => {
        if (c.down > 0) c.down -= dt;
        else { c.x += Math.sin(c.a) * 1.4 * dt; c.z += Math.cos(c.a) * 1.4 * dt;
          if (Math.random() < 0.003) c.a += (Math.random() - 0.5) * 2;
          if (Math.hypot(c.x - player.x, c.z - player.z) > 260) {
            c.x = player.x + (Math.random() - 0.5) * 240; c.z = player.z - 140 - Math.random() * 120; } }
        dummy.position.set(c.x, c.down > 0 ? 0.4 : 0.95, c.z);
        dummy.rotation.set(c.down > 0 ? Math.PI / 2 : 0, c.a, 0);
        dummy.scale.set(1, 1, 1); dummy.updateMatrix(); cMesh.setMatrixAt(i, dummy.matrix);
      });
      cMesh.instanceMatrix.needsUpdate = true;
      camera.position.set(player.x, player.y, player.z);
      camera.rotation.order = 'YXZ'; camera.rotation.y = player.yaw; camera.rotation.x = player.pitch;
      if (now - diag > 500) { diag = now;
        window.__olympusPlanetSurface = { kind, x: player.x, z: player.z, solids: solids.length }; }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize);
      removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp);
      dropField.dispose(); renderer.dispose(); mount.removeChild(el); };
  }, [kind, inputRef, modeRef, registerFire, horseRef]);
  return <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} aria-label="Planet surface 3D" />;
}
