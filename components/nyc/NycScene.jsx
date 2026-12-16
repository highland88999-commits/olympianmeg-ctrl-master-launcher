'use client';
// NycScene — New York around Lady Liberty (Merlin Dec 16 2026).
// Region-streamed chunks (lib/nyc/city.js research + generator),
// instanced buildings by shape, landmark towers, harbour + Liberty
// with always-rolling flame, pedestrians/pigeons/taxis, solid
// buildings. Walk + fly; joystick true directions; drag look.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { LIBERTY_POS, NYC_LANDMARKS, SPAWN, nycChunkBuildings, nycChunksAround, nycCollide, nycZone } from '@/lib/nyc/city';
import { buildHorseFigure, updateHorseFigure, horseSpeed, HORSE_SEAT_EYE_M } from '@/lib/horse/figure';

function facadeTex(base, win, cols, rows, stoop) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 256);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    g.fillStyle = Math.random() < 0.18 ? '#ffd98a' : win;
    g.fillRect(8 + x * (112 / cols), 10 + y * (236 / rows), 112 / cols - 7, 236 / rows - 8);
  }
  if (stoop) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(52, 218, 24, 38); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const SHAPE_STYLE = {
  brownstone: ['#6e4a38', '#2a1e16', 3, 5, true], walkup: ['#8a6a52', '#33241a', 4, 6, false],
  loft: ['#9a8a76', '#3a3428', 5, 8, false], slab: ['#7d8894', '#2c3844', 6, 12, false],
  glass: ['#5f7d94', '#bfe0f2', 8, 16, false], setback: ['#a89a84', '#40382c', 6, 14, false],
};

export default function NycScene({ inputRef, modeRef, combatRef, registerFire, horseRef }) {
  const mountRef = useRef(null);
  useEffect(() => {
    const mount = mountRef.current; if (!mount) return undefined;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9fc4e0);
    scene.fog = new THREE.Fog(0x9fc4e0, 220, 780);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 2400);
    scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x4a4438, 1.15));
    const sun = new THREE.DirectionalLight(0xfff2d8, 2.0);
    sun.position.set(300, 420, 180); scene.add(sun);

    const resize = () => {
      const w = mount.clientWidth || innerWidth, h = mount.clientHeight || innerHeight;
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize(); addEventListener('resize', resize);

    // Ground + harbour water (follow player in steps)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400),
      new THREE.MeshLambertMaterial({ color: 0x555a52 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; scene.add(ground);
    const waterTex = new THREE.TextureLoader().load('/textures/god-planets/liberty-harbour-water.jpg');
    waterTex.wrapS = waterTex.wrapT = THREE.MirroredRepeatWrapping; waterTex.repeat.set(30, 30);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(2400, 900),
      new THREE.MeshLambertMaterial({ map: waterTex, color: 0x9fc8d8 }));
    water.rotation.x = -Math.PI / 2; water.position.set(0, 0.02, 720); scene.add(water);

    const mats = {};
    for (const [k, s] of Object.entries(SHAPE_STYLE))
      mats[k] = new THREE.MeshLambertMaterial({ map: facadeTex(...s) });
    const boxGeo = new THREE.BoxGeometry(1, 1, 1); boxGeo.translate(0, 0.5, 0);
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x4c3a28 });
    const leafMat = new THREE.MeshLambertMaterial({ color: 0x3d7a3a });
    const chunkGroup = new THREE.Group(); scene.add(chunkGroup);
    let solids = []; let chunkKey = '';
    const dummy = new THREE.Object3D();

    function rebuildChunks(px, pz) {
      const key = `${Math.floor(px / 128)},${Math.floor(pz / 128)}`;
      if (key === chunkKey) return; chunkKey = key;
      while (chunkGroup.children.length) {
        const c = chunkGroup.children.pop();
        chunkGroup.remove(c); if (c.dispose) c.dispose();
      }
      solids = [];
      const byShape = {};
      for (const [cx, cz] of nycChunksAround(px, pz))
        for (const b of nycChunkBuildings(cx, cz)) {
          solids.push(b);
          if (b.kind === 'tree') continue;
          (byShape[b.shape] = byShape[b.shape] || []).push(b);
        }
      for (const [shape, list] of Object.entries(byShape)) {
        const im = new THREE.InstancedMesh(boxGeo, mats[shape] || mats.slab, list.length);
        list.forEach((b, i) => {
          dummy.position.set(b.x, 0, b.z); dummy.rotation.set(0, 0, 0);
          dummy.scale.set(b.w, b.h, b.d); dummy.updateMatrix();
          im.setMatrixAt(i, dummy.matrix);
          if (shape === 'setback') { /* crown tier */ }
        });
        im.instanceMatrix.needsUpdate = true; chunkGroup.add(im);
        // setback crowns + water towers as second instanced pass
        const crowns = list.filter((b) => b.shape === 'setback' || b.waterTower);
        if (crowns.length) {
          const cm = new THREE.InstancedMesh(boxGeo, mats.setback, crowns.length);
          crowns.forEach((b, i) => {
            const cw = b.waterTower && b.shape !== 'setback' ? 4 : b.w * 0.62;
            dummy.position.set(b.x, b.h, b.z); dummy.scale.set(cw, b.waterTower && b.shape !== 'setback' ? 5 : b.h * 0.22, cw);
            dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); cm.setMatrixAt(i, dummy.matrix);
          });
          cm.instanceMatrix.needsUpdate = true; chunkGroup.add(cm);
        }
      }
      const trees = solids.filter((s) => s.kind === 'tree');
      if (trees.length) {
        const tm = new THREE.InstancedMesh(new THREE.ConeGeometry(1.6, 1, 7), leafMat, trees.length);
        trees.forEach((t, i) => {
          dummy.position.set(t.x, t.h / 2 + 1.5, t.z); dummy.scale.set(1, t.h, 1);
          dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); tm.setMatrixAt(i, dummy.matrix);
        });
        tm.instanceMatrix.needsUpdate = true; chunkGroup.add(tm);
      }
      ground.position.x = Math.round(px / 128) * 128;
      ground.position.z = Math.round(pz / 128) * 128;
    }

    // Landmarks (fixed, always present — skyline anchors)
    const lmGroup = new THREE.Group(); scene.add(lmGroup);
    const stone = new THREE.MeshLambertMaterial({ color: 0xb8a888 });
    const glassM = new THREE.MeshLambertMaterial({ color: 0x8fb8cc });
    const steelM = new THREE.MeshLambertMaterial({ color: 0xc8ccd2 });
    for (const L of NYC_LANDMARKS) {
      if (L.shape === 'statue' || L.shape === 'bridge') continue;
      const h = L.h * 0.55;
      const geo = L.shape === 'taper'
        ? new THREE.CylinderGeometry(L.w * 0.22, L.w * 0.55, h, 4)
        : L.shape === 'wedge' ? new THREE.CylinderGeometry(2, L.w * 0.6, h, 3)
        : new THREE.BoxGeometry(L.w, h, L.w);
      const m = new THREE.Mesh(geo, L.shape === 'taper' || L.shape === 'slab' ? glassM : stone);
      m.position.set(L.x, h / 2, L.z); if (L.shape === 'taper') m.rotation.y = Math.PI / 4;
      lmGroup.add(m); solids.push({ x: L.x, z: L.z, w: L.w, d: L.w });
      if (['setback-spire', 'crown', 'spire'].includes(L.shape)) {
        const crown = new THREE.Mesh(
          L.shape === 'crown' ? new THREE.ConeGeometry(L.w * 0.34, h * 0.22, 12)
            : new THREE.CylinderGeometry(0.6, L.w * 0.2, h * 0.24, 8),
          L.shape === 'crown' ? steelM : stone);
        crown.position.set(L.x, h + h * 0.11, L.z); lmGroup.add(crown);
      }
    }
    // Brooklyn Bridge: two stone towers + deck + cables
    const bridge = NYC_LANDMARKS.find((l) => l.id === 'brooklyn-bridge');
    for (const dz of [-70, 70]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(18, 46, 14), stone);
      tower.position.set(bridge.x, 23, bridge.z + dz); lmGroup.add(tower);
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(16, 2, 340), steelM);
    deck.position.set(bridge.x, 26, bridge.z); lmGroup.add(deck);

    // Lady Liberty on her island — wraps + rolling flame
    const liberty = new THREE.Group(); liberty.position.set(LIBERTY_POS.x, 0, LIBERTY_POS.z);
    const robeTex = new THREE.TextureLoader().load('/textures/god-planets/liberty-robe.jpg');
    robeTex.wrapS = robeTex.wrapT = THREE.MirroredRepeatWrapping;
    const patina = new THREE.MeshLambertMaterial({ map: robeTex, color: 0xbfe0d4 });
    const island = new THREE.Mesh(new THREE.CylinderGeometry(46, 54, 4, 24),
      new THREE.MeshLambertMaterial({ color: 0x6a7a5a }));
    island.position.y = 2; liberty.add(island);
    const pedestalTex = new THREE.TextureLoader().load('/textures/god-planets/liberty-pedestal.jpg');
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(20, 26, 20),
      new THREE.MeshLambertMaterial({ map: pedestalTex }));
    pedestal.position.y = 17; liberty.add(pedestal);
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 9.5, 30, 12), patina);
    robe.position.y = 45; liberty.add(robe);
    const head = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 10), patina);
    head.position.y = 63; liberty.add(head);
    for (let i = 0; i < 7; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.55, 5.5, 6), patina);
      const a = (i / 6 - 0.5) * Math.PI * 1.15;
      spike.position.set(Math.sin(a) * 3.6, 67.5, Math.cos(a) * 1.2);
      spike.rotation.z = -a * 0.7; liberty.add(spike);
    }
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.9, 17, 8), patina);
    arm.position.set(7.5, 66, 0); arm.rotation.z = -0.62; liberty.add(arm);
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(5, 7, 1.2), patina);
    tablet.position.set(-6.5, 52, 2.5); tablet.rotation.z = 0.25; liberty.add(tablet);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(2.6, 8, 10),
      new THREE.MeshBasicMaterial({ color: 0xffb43c, transparent: true, opacity: 0.92, fog: false }));
    flame.position.set(12.6, 79, 0); liberty.add(flame);
    const flameLight = new THREE.PointLight(0xffa63c, 900, 260, 1.8);
    flameLight.position.copy(flame.position); liberty.add(flameLight);
    scene.add(liberty);
    solids.push({ x: LIBERTY_POS.x, z: LIBERTY_POS.z, w: 24, d: 24 });

    // Pedestrians + pigeons + taxis (life; combat targets)
    const people = [];
    const peopleMesh = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.34, 0.95, 3, 8),
      new THREE.MeshLambertMaterial({ color: 0xd8c8b0 }), 60);
    scene.add(peopleMesh);
    for (let i = 0; i < 60; i++) people.push({
      x: (Math.random() - 0.5) * 420, z: 240 - Math.random() * 700,
      a: Math.random() * Math.PI * 2, sp: 1.1 + Math.random(), hp: 30, down: 0,
    });
    const taxis = [];
    const taxiMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 1.5, 4.6),
      new THREE.MeshLambertMaterial({ color: 0xf5b81e }), 26);
    scene.add(taxiMesh);
    for (let i = 0; i < 26; i++) taxis.push({
      lane: Math.round((Math.random() - 0.5) * 6) * 92 + 18,
      z: 240 - Math.random() * 900, sp: 9 + Math.random() * 7, dir: i % 2 ? 1 : -1,
    });

    const player = { x: SPAWN.x, y: 1.7, z: SPAWN.z, yaw: SPAWN.yaw, pitch: 0.02, vy: 0 };
    const horseFig = buildHorseFigure(THREE); scene.add(horseFig);
    let lookDrag = null;
    const el = renderer.domElement;
    el.style.touchAction = 'none';
    const onDown = (e) => { lookDrag = { id: e.pointerId, x: e.clientX, y: e.clientY }; };
    const onMove = (e) => {
      if (!lookDrag || e.pointerId !== lookDrag.id) return;
      player.yaw -= (e.clientX - lookDrag.x) * 0.005;
      player.pitch = Math.max(-1.1, Math.min(1.1, player.pitch - (e.clientY - lookDrag.y) * 0.004));
      lookDrag.x = e.clientX; lookDrag.y = e.clientY;
    };
    const onUp = () => { lookDrag = null; };
    el.addEventListener('pointerdown', onDown);
    addEventListener('pointermove', onMove); addEventListener('pointerup', onUp);

    if (registerFire) registerFire((profile) => {
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
      let best = null, bestD = profile.rangeM || 45;
      for (const p of people) {
        if (p.down > 0) continue;
        const dx = p.x - player.x, dz = p.z - player.z, d = Math.hypot(dx, dz);
        if (d < bestD && (dx * fx + dz * fz) / (d || 1) > 0.86) { best = p; bestD = d; }
      }
      if (best) {
        best.hp -= profile.damage || 20;
        if (best.hp <= 0) { best.down = 20; best.hp = 30; }
        return { hit: true };
      }
      return { hit: false };
    });

    let raf = 0, last = performance.now(), diagAt = 0;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const inp = inputRef.current || { x: 0, y: 0 };
      const fly = modeRef.current === 'fly';
      const mounted = !fly && horseRef && horseRef.current.status === 'mounted';
      const speed = fly ? 42 : horseSpeed(horseRef && horseRef.current, 9);
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
      const rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
      // joystick true: right = screen right, up = forward
      let nx = player.x + (fx * inp.y + rx * inp.x) * speed * dt;
      let nz = player.z + (fz * inp.y + rz * inp.x) * speed * dt;
      if (!fly || player.y < 30) {
        const c = nycCollide({ x: nx, z: nz }, 0.4, solids);
        nx = c.x; nz = c.z;
      }
      player.x = nx; player.z = nz;
      if (fly) player.y = Math.max(2, Math.min(320, player.y + (inp.up || 0) * 26 * dt));
      else player.y = mounted ? HORSE_SEAT_EYE_M : 1.7;
      if (horseRef) updateHorseFigure(horseFig, horseRef.current,
        { x: player.x, y: 0, z: player.z, yaw: player.yaw,
          speed: Math.hypot(inp.x || 0, inp.y || 0) > 0.08 ? speed : 0 }, dt);
      else horseFig.visible = false;
      rebuildChunks(player.x, player.z);
      // flame always rolling
      const t = now / 1000;
      flame.rotation.y = t * 2.6;
      flame.scale.set(1 + Math.sin(t * 7) * 0.14, 1 + Math.sin(t * 9.3) * 0.18, 1 + Math.cos(t * 6.1) * 0.14);
      flameLight.intensity = 850 + Math.sin(t * 8) * 160;
      water.position.x = Math.round(player.x / 128) * 128;
      people.forEach((p, i) => {
        if (p.down > 0) p.down -= dt;
        else {
          p.x += Math.sin(p.a) * p.sp * dt; p.z += Math.cos(p.a) * p.sp * dt;
          if (Math.random() < 0.002) p.a += (Math.random() - 0.5) * 2;
          if (Math.hypot(p.x - player.x, p.z - player.z) > 340) {
            p.x = player.x + (Math.random() - 0.5) * 380; p.z = player.z - 120 - Math.random() * 260;
          }
        }
        dummy.position.set(p.x, p.down > 0 ? 0.4 : 0.95, p.z);
        dummy.rotation.set(p.down > 0 ? Math.PI / 2 : 0, p.a, 0);
        dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        peopleMesh.setMatrixAt(i, dummy.matrix);
      });
      peopleMesh.instanceMatrix.needsUpdate = true;
      taxis.forEach((tx, i) => {
        tx.z += tx.sp * tx.dir * dt;
        if (Math.abs(tx.z - player.z) > 520) tx.z = player.z - tx.dir * 500;
        dummy.position.set(tx.lane, 0.85, tx.z);
        dummy.rotation.set(0, tx.dir > 0 ? 0 : Math.PI, 0);
        dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        taxiMesh.setMatrixAt(i, dummy.matrix);
      });
      taxiMesh.instanceMatrix.needsUpdate = true;
      camera.position.set(player.x, player.y, player.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = player.yaw; camera.rotation.x = player.pitch;
      if (now - diagAt > 500) {
        diagAt = now;
        window.__olympusNyc = { x: player.x, z: player.z, zone: nycZone(player.x, player.z),
          solids: solids.length, chunks: chunkKey };
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', resize);
      removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp);
      renderer.dispose(); mount.removeChild(el);
    };
  }, [inputRef, modeRef, combatRef, registerFire, horseRef]);
  return <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} aria-label="New York City 3D" />;
}
