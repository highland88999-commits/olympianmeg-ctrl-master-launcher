// world3d.js — renders exactly the world lib/world-engine/multiverse.js
// generates from a seed: landmasses/terrain, water, roads, buildings,
// flora, animals, characters with health bars. Nothing invented here.
// Performant: terrain one mesh, buildings/trees/rocks instanced,
// characters/animals simple groups (dozens, not thousands).
import * as THREE from 'three';
import { heightAt, healthFraction, healthColor, WORLD_SIZE } from '../../lib/world-engine/multiverse.js';

function healthBar(width = 1.6) {
  const group = new THREE.Group();
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 0.22),
    new THREE.MeshBasicMaterial({ color: 0x101418, transparent: true, opacity: 0.78, depthTest: false }),
  );
  const fg = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.08, 0.14),
    new THREE.MeshBasicMaterial({ color: 0x35e065, depthTest: false }),
  );
  fg.position.z = 0.01;
  group.add(bg, fg);
  group.userData = { fg, width: width - 0.08 };
  group.renderOrder = 10;
  return group;
}
function setBar(bar, entity) {
  const f = healthFraction(entity);
  const { fg, width } = bar.userData;
  fg.scale.x = Math.max(0.001, f);
  fg.position.x = -(width * (1 - f)) / 2;
  fg.material.color.set(healthColor(entity));
  bar.visible = entity.health > 0;
}

export function createWorldScene(canvas, world) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(world.biome.sky);
  scene.fog = new THREE.Fog(world.biome.fog, 90, 340);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
  scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x33402a, 1.15));
  const sun = new THREE.DirectionalLight(0xfff2d9, 2.0);
  sun.position.set(120, 180, 60);
  scene.add(sun);

  // Terrain, vertex-coloured by height: sand shore, ground, high land.
  const SEG = 110;
  const terrGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, SEG, SEG);
  terrGeo.rotateX(-Math.PI / 2);
  const pos = terrGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cSand = new THREE.Color(world.biome.sand);
  const cGround = new THREE.Color(world.biome.ground);
  const cHigh = new THREE.Color(world.biome.high);
  const cDeep = new THREE.Color(world.biome.water).multiplyScalar(0.55);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); const z = pos.getZ(i);
    const h = heightAt(world, x, z);
    pos.setY(i, h);
    if (h < 0.4) tmp.copy(cDeep).lerp(cSand, Math.max(0, (h + 4) / 4.4));
    else if (h < 2.2) tmp.copy(cSand).lerp(cGround, (h - 0.4) / 1.8);
    else tmp.copy(cGround).lerp(cHigh, Math.min(1, (h - 2.2) / 14));
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  terrGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrGeo.computeVertexNormals();
  scene.add(new THREE.Mesh(terrGeo, new THREE.MeshLambertMaterial({ vertexColors: true })));

  // Water.
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE),
    new THREE.MeshLambertMaterial({ color: world.biome.water, transparent: true, opacity: 0.82 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = world.waterLevel;
  scene.add(water);

  // Roads: ribbons hugging the terrain between settlements.
  const roadMat = new THREE.MeshLambertMaterial({ color: 0x8a7a5f });
  for (const road of world.roads) {
    const pts = [];
    for (let i = 0; i < road.points.length - 1; i++) {
      const a = road.points[i]; const b = road.points[i + 1];
      for (let s = 0; s < 6; s++) {
        const t = s / 6;
        pts.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
      }
    }
    pts.push(road.points[road.points.length - 1]);
    const verts = []; const idx = [];
    pts.forEach((p, i) => {
      const q = pts[Math.min(i + 1, pts.length - 1)];
      const dx = q.x - p.x; const dz = q.z - p.z;
      const len = Math.hypot(dx, dz) || 1;
      const nx = (-dz / len) * 1.7; const nz = (dx / len) * 1.7;
      verts.push(p.x + nx, heightAt(world, p.x + nx, p.z + nz) + 0.12, p.z + nz);
      verts.push(p.x - nx, heightAt(world, p.x - nx, p.z - nz) + 0.12, p.z - nz);
      if (i > 0) { const b0 = (i - 1) * 2; idx.push(b0, b0 + 1, b0 + 2, b0 + 1, b0 + 3, b0 + 2); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
    g.setIndex(idx); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, roadMat));
  }

  // Buildings: instanced walls + instanced roofs.
  const dummy = new THREE.Object3D();
  const wallMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshLambertMaterial({ color: 0xd9c9a8 }), Math.max(1, world.buildings.length),
  );
  const roofMesh = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.78, 1, 4),
    new THREE.MeshLambertMaterial({ color: world.biome.roof }), Math.max(1, world.buildings.length),
  );
  world.buildings.forEach((b, i) => {
    const y = heightAt(world, b.x, b.z);
    dummy.position.set(b.x, y + b.h / 2 - 0.3, b.z);
    dummy.rotation.set(0, b.rot, 0);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.updateMatrix(); wallMesh.setMatrixAt(i, dummy.matrix);
    dummy.position.y = y + b.h - 0.3 + Math.min(b.w, b.d) * 0.32;
    dummy.scale.set(Math.max(b.w, b.d), Math.min(b.w, b.d) * 0.64, Math.max(b.w, b.d));
    dummy.rotation.y = b.rot + Math.PI / 4;
    dummy.updateMatrix(); roofMesh.setMatrixAt(i, dummy.matrix);
  });
  scene.add(wallMesh, roofMesh);

  // Flora: instanced trees + rocks.
  const trees = world.flora.filter((f) => f.kind === 'tree');
  const rocks = world.flora.filter((f) => f.kind === 'rock');
  const treeMesh = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.15, 3.6, 7),
    new THREE.MeshLambertMaterial({ color: world.biome.tree }), Math.max(1, trees.length),
  );
  trees.forEach((t, i) => {
    dummy.position.set(t.x, heightAt(world, t.x, t.z) + 1.8 * t.scale, t.z);
    dummy.rotation.set(0, t.rot, 0); dummy.scale.setScalar(t.scale);
    dummy.updateMatrix(); treeMesh.setMatrixAt(i, dummy.matrix);
  });
  const rockMesh = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.9),
    new THREE.MeshLambertMaterial({ color: 0x8a8f96 }), Math.max(1, rocks.length),
  );
  rocks.forEach((t, i) => {
    dummy.position.set(t.x, heightAt(world, t.x, t.z) + 0.3 * t.scale, t.z);
    dummy.rotation.set(0, t.rot, 0); dummy.scale.setScalar(t.scale);
    dummy.updateMatrix(); rockMesh.setMatrixAt(i, dummy.matrix);
  });
  scene.add(treeMesh, rockMesh);

  // Characters + animals, each with a health bar overhead.
  const agents = new Map();
  for (const c of world.characters) {
    const g = new THREE.Group();
    const bodyColor = new THREE.Color().setHSL(c.hue / 360, c.faction === 'foe' ? 0.75 : 0.55, c.faction === 'foe' ? 0.38 : 0.52);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.85, 3, 8), new THREE.MeshLambertMaterial({ color: bodyColor }));
    body.position.y = 0.95;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshLambertMaterial({ color: 0xe8c39a }));
    head.position.y = 1.85;
    const bar = healthBar(1.6); bar.position.y = 2.45;
    g.add(body, head, bar);
    scene.add(g);
    agents.set(c.id, { group: g, bar, def: c });
  }
  for (const a of world.animals) {
    const g = new THREE.Group();
    const col = new THREE.Color().setHSL(a.hue / 360, 0.4, 0.45);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.8, 0.75), new THREE.MeshLambertMaterial({ color: col }));
    body.position.y = 0.75;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: col }));
    head.position.set(0.95, 1.05, 0);
    const bar = healthBar(1.3); bar.position.y = 1.85;
    g.add(body, head, bar);
    g.scale.setScalar(a.scale);
    scene.add(g);
    agents.set(a.id, { group: g, bar, def: a });
  }

  // Player avatar.
  const player = new THREE.Group();
  const pBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 0.9, 3, 10), new THREE.MeshLambertMaterial({ color: 0x00c2a8 }));
  pBody.position.y = 1.0;
  const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshLambertMaterial({ color: 0xf2cf9f }));
  pHead.position.y = 1.95;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.85, 28), new THREE.MeshBasicMaterial({ color: 0x00ffcc, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08;
  player.add(pBody, pHead, ring);
  scene.add(player);

  let time = 0;
  return {
    resize(w, h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    },
    sync(playerPos, yaw, pitch, agentState) {
      const py = heightAt(world, playerPos.x, playerPos.z);
      player.position.set(playerPos.x, Math.max(py, world.waterLevel - 0.5), playerPos.z);
      player.rotation.y = yaw;
      const dist = 13;
      const cx = playerPos.x - Math.sin(yaw) * Math.cos(pitch) * dist;
      const cz = playerPos.z - Math.cos(yaw) * Math.cos(pitch) * dist;
      const cy = Math.max(py + 3.2 + Math.sin(pitch) * dist, heightAt(world, cx, cz) + 1.6);
      camera.position.set(cx, cy, cz);
      camera.lookAt(playerPos.x, py + 2.2, playerPos.z);
      for (const [id, rec] of agents) {
        const st = agentState[id];
        const x = st ? st.x : rec.def.x;
        const z = st ? st.z : rec.def.z;
        const health = st ? st.health : rec.def.health;
        const y = heightAt(world, x, z);
        rec.group.position.set(x, Math.max(y, world.waterLevel - 0.4), z);
        rec.group.visible = health > 0;
        if (st && (st.tx !== undefined)) {
          const dx = st.tx - x; const dz = st.tz - z;
          if (Math.hypot(dx, dz) > 0.5) rec.group.rotation.y = Math.atan2(dx, dz) - (rec.def.kind && rec.def.scale ? Math.PI / 2 : 0);
        }
        setBar(rec.bar, { health, maxHealth: rec.def.maxHealth });
        rec.bar.quaternion.copy(camera.quaternion);
      }
    },
    render(dt) {
      time += dt;
      water.position.y = world.waterLevel + Math.sin(time * 0.8) * 0.06;
      renderer.render(scene, camera);
    },
    dispose() {
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      });
      renderer.dispose();
    },
  };
}
