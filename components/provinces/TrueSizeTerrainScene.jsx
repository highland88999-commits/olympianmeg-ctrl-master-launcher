'use client';

// TrueSizeTerrainScene — Layer 1 landmass + terrain at TRUE SIZE
// (1 unit = 1 metre) with scale-to-fit zoom (Merlin, Dec 22 2026:
// "You can scale down to fit, think zoom... in a 3d space, we can
// do better than any other maps program in earth right now") and
// the Olympus Map Node interaction pattern finished on open data:
// search -> target-lock -> zoom-flight -> standing there, camera
// lock / free pan / RE-CENTER, route line + true distance. No
// Google runtime, no telemetry, no copied keys (plan Section 0).
//
// Floating origin: player renders at 0,0; terrain chunk streams
// around the view centre, widening/coarsening with altitude so
// the whole province fits, then pinch continuously to one street.
// Layer 0 register places plot as dots (gold = REM original,
// cyan = official patch) with priority labels by zoom band.
// Later layers (water, roads, rail, buildings...) build on this.

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { guardCanvasContext } from '@/lib/scene-context-guard';
import {
  metresToLatLon, latLonToMetres, trueDistanceM, TERRAIN,
  ZOOM, bandForAltM, chunkForAltM, viewWidthM,
} from '@/lib/provinces/true-size';

function wrapTexture(base, accent) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 128, 128);
  let seed = 41;
  for (const ch of base + accent) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 420; i++) {
    x.globalAlpha = 0.05 + rnd() * 0.2;
    x.fillStyle = rnd() < 0.55 ? accent : '#101408';
    x.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  x.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function labelSprite(text, sub = '') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = sub ? 104 : 68;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(6,32,48,0.85)';
  x.beginPath(); x.roundRect(4, 4, c.width - 8, c.height - 8, 26); x.fill();
  x.strokeStyle = '#f5c542'; x.lineWidth = 4; x.stroke();
  x.fillStyle = '#eaf6ff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let size = 40;
  x.font = `900 ${size}px system-ui, sans-serif`;
  while (x.measureText(text).width > c.width - 44 && size > 17) {
    size -= 2; x.font = `900 ${size}px system-ui, sans-serif`;
  }
  x.fillText(text, c.width / 2, sub ? 34 : c.height / 2 + 1);
  if (sub) {
    x.font = '600 26px system-ui, sans-serif'; x.fillStyle = '#ffe9a8';
    x.fillText(sub, c.width / 2, 76);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false, fog: true,
  }));
  sprite.scale.set(220, 220 * c.height / c.width, 1);
  sprite.userData.aspect = c.height / c.width;
  return sprite;
}

export default function TrueSizeTerrainScene({
  data: D, inputRef, lookRef, viewRef, modeRef, speedRef, onHud,
  zoomRef, targetRef, flyRef,
}) {
  const mountRef = useRef(null);
  const hudRef = useRef(onHud);
  hudRef.current = onHud;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      mount.textContent = `${D.name.toUpperCase()} FEED LOST — WebGL unavailable on this device.`;
      return undefined;
    }
    const guard = guardCanvasContext(renderer.domElement, { label: D.name });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    mount.appendChild(renderer.domElement);

    const spawn = D.placeByName(D.spawnPlace);
    const origin = { lat: spawn.lat, lon: spawn.lon };
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87bfe8);
    scene.fog = new THREE.Fog(0xcfe8f7, 4000, 26000);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 60000);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    scene.add(new THREE.HemisphereLight(0xbfe3f7, 0x3d6b3a, 1.2));
    const sun = new THREE.DirectionalLight(0xfff2d8, 2.4);
    sun.position.set(6000, 9000, 4000);
    scene.add(sun);
    scene.add(new THREE.AmbientLight(0xeaf6ff, 0.65));
    const fill = new THREE.DirectionalLight(0x7dd3fc, 0.5);
    fill.position.set(-5000, 3000, -6000);
    scene.add(fill);

    const groundTex = wrapTexture('#4a7d3c', '#7ab85a');
    groundTex.repeat.set(160, 160);
    const zoneCols = {};
    for (const z of D.forestZones) zoneCols[z.id] = new THREE.Color(z.tint);
    const waterCol = new THREE.Color('#1c5d8f');
    const apronCol = new THREE.Color('#9a9a8a');
    const snowCol = new THREE.Color('#eef4f8');
    const rockCol = new THREE.Color('#7d8286');
    const gridCol = new THREE.Color('#f5c542');

    // Player + view state, true metres east/south of spawn origin.
    const player = { x: 0, z: 0, y: 0, vy: 0, yaw: 0, grounded: true, walkPhase: 0 };
    const zoom = zoomRef && zoomRef.current
      ? zoomRef.current
      : { altM: 900, locked: true, panX: 0, panZ: 0, touched: false };
    if (D.introDescent && !zoom.touched) zoom.altM = D.fitAltM || 1450000;
    let altM = zoom.altM;
    let travelledM = 0;
    let fly = null;
    let flyNonce = flyRef && flyRef.current ? flyRef.current.nonce : 0;
    const intro = D.introDescent && !zoom.touched
      ? { t0: performance.now(), dur: 9000, fromAlt: zoom.altM, toAlt: 900 }
      : null;
    const elevAtM = (x, z) => {
      const { lat, lon } = metresToLatLon(x, z, origin);
      return D.elevationLatLon(lat, lon);
    };
    player.y = Math.max(0, elevAtM(0, 0));
    const viewCentre = () => (zoom.locked
      ? { x: player.x, z: player.z }
      : { x: zoom.panX, z: zoom.panZ });

    // ---- Streaming true-size terrain chunk (banded by altitude) ----
    let terrain = null;
    let chunkCentre = { x: Infinity, z: Infinity };
    let chunkSizeM = 0;
    let chunkGridM = 0;
    const buildTerrain = () => {
      const centre = viewCentre();
      const chunk = chunkForAltM(altM);
      const band = bandForAltM(altM);
      const snap = Math.max(1000, chunk.sizeM / 16);
      const cx = Math.round(centre.x / snap) * snap;
      const cz = Math.round(centre.z / snap) * snap;
      chunkCentre = { x: cx, z: cz };
      chunkSizeM = chunk.sizeM;
      chunkGridM = band.gridM;
      const geo = new THREE.PlaneGeometry(chunk.sizeM, chunk.sizeM, chunk.segments, chunk.segments);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const col = new THREE.Color();
      const gridHalf = Math.max(band.gridM * 0.06, chunk.spacingM * 0.55);
      for (let i = 0; i < pos.count; i++) {
        const wx = cx + pos.getX(i);
        const wz = cz + pos.getZ(i);
        const { lat, lon } = metresToLatLon(wx, wz, origin);
        const elev = D.elevationLatLon(lat, lon);
        pos.setY(i, elev);
        const inProv = D.isProvinceLand(lat, lon);
        const isWater = D.isWaterLatLon(lat, lon) || elev < 0;
        if (isWater) col.copy(waterCol);
        else if (elev > 2300) col.copy(snowCol);
        else if (elev > 1650) col.copy(rockCol);
        else if (!inProv) col.copy(apronCol);
        else col.copy(zoneCols[D.forestZoneAt(lat, lon, elev)] || zoneCols[D.forestZones[0].id]);
        // True-size grid: gold lines every band grid spacing
        // (1 km at ground, 100 km at province fit).
        const gx = Math.abs(((wx % band.gridM) + band.gridM) % band.gridM);
        const gz = Math.abs(((wz % band.gridM) + band.gridM) % band.gridM);
        if (Math.min(gx, band.gridM - gx) < gridHalf
          || Math.min(gz, band.gridM - gz) < gridHalf) col.lerp(gridCol, 0.45);
        colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const mat = new THREE.MeshLambertMaterial({ map: groundTex, vertexColors: true });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(cx - player.x, 0, cz - player.z); // floating origin
      if (terrain) {
        scene.remove(terrain);
        terrain.geometry.dispose(); terrain.material.dispose();
      }
      terrain = mesh;
      scene.add(terrain);
    };
    buildTerrain();

    // Sky dome + sun disc (render space, scale with altitude).
    const skyTex = wrapTexture('#3a7bd5', '#9fd0f2');
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(28000, 24, 14),
      new THREE.MeshLambertMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
    );
    scene.add(sky);
    const sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(900, 16, 12),
      new THREE.MeshLambertMaterial({ map: groundTex, color: 0xffe9a8, emissive: 0xffd76a, fog: false }),
    );
    scene.add(sunDisc);

    // Spawn sign + true-size scale posts (10 m / 100 m / 1 km).
    const sign = labelSprite(`${D.spawnPlace} · TRUE SIZE`, '1 unit = 1 metre · Layer 1 landmass + terrain');
    scene.add(sign);
    const postMat = new THREE.MeshLambertMaterial({ map: groundTex, color: 0xf5c542, emissive: 0x8a6414 });
    const posts = [];
    for (const [dist, h] of [[10, 3], [100, 12], [1000, 60]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, h, 8), postMat);
      post.userData = { dist, h };
      scene.add(post); posts.push(post);
      const lab = labelSprite(dist >= 1000 ? '1 km' : `${dist} m`);
      lab.scale.set(60, 60 * lab.userData.aspect, 1);
      lab.userData = { dist, h, aspect: lab.userData.aspect };
      scene.add(lab); posts.push(lab);
    }

    // ---- Layer 0 register plotted: dots + priority labels ----
    const register = D.register || [];
    const regPts = register.map((e) => {
      const m = latLonToMetres(e.lat, e.lon, origin);
      return { entry: e, x: m.x, z: m.z, y: Math.max(0, elevAtM(m.x, m.z)) };
    });
    let regDots = null;
    if (regPts.length) {
      const positions = new Float32Array(regPts.length * 3);
      const colors = new Float32Array(regPts.length * 3);
      const gold = new THREE.Color('#f5c542');
      const cyan = new THREE.Color('#22d3ee');
      regPts.forEach((p, i) => {
        const c = p.entry.remOriginal ? gold : cyan;
        colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      regDots = new THREE.Points(geo, new THREE.PointsMaterial({
        size: 7, sizeAttenuation: false, vertexColors: true, depthTest: true,
      }));
      regDots.frustumCulled = false;
      scene.add(regDots);
    }
    const regLabels = regPts.slice(0, 72).map((p) => {
      const sprite = labelSprite(p.entry.name);
      sprite.userData.point = p;
      scene.add(sprite);
      return sprite;
    });

    // Player marker (visible when character is too small to see).
    const playerMarker = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 1, 32),
      new THREE.MeshLambertMaterial({
        map: groundTex, color: 0xf5c542, emissive: 0x8a6414,
        side: THREE.DoubleSide, transparent: true, opacity: 0.9,
      }),
    );
    playerMarker.rotation.x = -Math.PI / 2;
    scene.add(playerMarker);

    // Target-lock marker + route line (Map Node pattern).
    const targetBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 1, 10, 1, true),
      new THREE.MeshLambertMaterial({
        map: groundTex, color: 0xf5c542, emissive: 0xa87a18,
        transparent: true, opacity: 0.55, side: THREE.DoubleSide,
      }),
    );
    targetBeam.visible = false;
    scene.add(targetBeam);
    const routeGeo = new THREE.BufferGeometry();
    routeGeo.setAttribute('position',
      new THREE.BufferAttribute(new Float32Array(33 * 3), 3));
    const routeLine = new THREE.Line(routeGeo, new THREE.LineBasicMaterial({
      color: 0xf5c542, transparent: true, opacity: 0.9,
    }));
    routeLine.frustumCulled = false;
    routeLine.visible = false;
    scene.add(routeLine);

    // Character: true human size, 1.8 m, solid, backpack on.
    const charMat = new THREE.MeshLambertMaterial({ map: groundTex, color: 0x2e7db8 });
    const skinMat = new THREE.MeshLambertMaterial({ map: groundTex, color: 0xe8b88a });
    const packMat = new THREE.MeshLambertMaterial({ map: groundTex, color: 0x8a4a21, emissive: 0x2a1408 });
    const character = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.26), charMat);
    torso.position.y = 1.12; character.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 9), skinMat);
    head.position.y = 1.66; character.add(head);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.55, 0.2), packMat);
    pack.position.set(0, 1.14, -0.24); character.add(pack);
    const limb = (mat, x, y, len, w) => {
      const g = new THREE.Group(); g.position.set(x, y, 0);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, w), mat);
      m.position.y = -len / 2; g.add(m); character.add(g); return g;
    };
    const legL = limb(charMat, -0.13, 0.82, 0.82, 0.16);
    const legR = limb(charMat, 0.13, 0.82, 0.82, 0.16);
    const armL = limb(skinMat, -0.31, 1.42, 0.62, 0.12);
    const armR = limb(skinMat, 0.31, 1.42, 0.62, 0.12);
    scene.add(character);

    const resize = () => {
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    let lastJump = (inputRef.current && inputRef.current.jump) || 0;
    let hudAt = 0;
    let raf = 0;
    let last = performance.now();
    const animate = (now) => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const input = inputRef.current || { x: 0, y: 0 };
      const look = lookRef.current || { yaw: 0, pitch: 0.32 };
      const mode = modeRef && modeRef.current === 'fly' ? 'fly' : 'walk';
      const speedMult = (speedRef && speedRef.current) || 1;
      const mag = Math.hypot(input.x || 0, input.y || 0);

      // Intro descent: province fit -> spawn (Map Node world->you).
      if (intro && !zoom.touched && !fly) {
        const t = Math.min(1, (now - intro.t0) / intro.dur);
        const ease = 1 - (1 - t) ** 3;
        zoom.altM = intro.fromAlt * ((intro.toAlt / intro.fromAlt) ** ease);
        if (t >= 1) zoom.altM = intro.toAlt;
      }
      // Zoom-flight to a searched municipality (REM + Map Node).
      if (flyRef && flyRef.current && flyRef.current.nonce !== flyNonce) {
        flyNonce = flyRef.current.nonce;
        const dest = latLonToMetres(flyRef.current.lat, flyRef.current.lon, origin);
        const dist = Math.hypot(dest.x - player.x, dest.z - player.z);
        fly = {
          t0: now, dur: Math.max(3500, Math.min(11000, 2500 + dist / 90)),
          fromX: player.x, fromZ: player.z, toX: dest.x, toZ: dest.z,
          dist, name: flyRef.current.name,
        };
        zoom.locked = true;
        zoom.touched = true;
      }
      if (fly) {
        if (mag > 0.85) fly = null; // hard joystick push cancels
        else {
          const t = Math.min(1, (now - fly.t0) / fly.dur);
          const ease = t * t * (3 - 2 * t);
          player.x = fly.fromX + (fly.toX - fly.fromX) * ease;
          player.z = fly.fromZ + (fly.toZ - fly.fromZ) * ease;
          const arc = Math.sin(Math.PI * t) * Math.min(620000, fly.dist * 0.55);
          zoom.altM = Math.max(900, arc);
          player.y = Math.max(0, elevAtM(player.x, player.z));
          if (t >= 1) { zoom.altM = 900; fly = null; }
        }
      }
      zoom.altM = Math.max(ZOOM.minAltM, Math.min(ZOOM.maxAltM, zoom.altM || 900));
      altM += (zoom.altM - altM) * Math.min(1, dt * 5);
      if (Math.abs(zoom.altM - altM) / zoom.altM < 0.01) altM = zoom.altM;
      const band = bandForAltM(altM);
      const mapMode = altM > 220;

      if (mag > 0.04 && !fly) {
        const sin = Math.sin(look.yaw); const cos = Math.cos(look.yaw);
        const moveX = input.x * cos - input.y * sin;
        const moveZ = -input.x * sin - input.y * cos;
        const norm = Math.max(1, mag);
        if (mapMode && mode !== 'fly') {
          // Joystick pans the map (unlocks camera, Map Node law).
          if (zoom.locked) { zoom.locked = false; zoom.panX = player.x; zoom.panZ = player.z; }
          const panSpeed = altM * 0.55;
          zoom.panX += (moveX / norm) * panSpeed * dt * Math.min(1, mag + 0.25);
          zoom.panZ += (moveZ / norm) * panSpeed * dt * Math.min(1, mag + 0.25);
          zoom.touched = true;
        } else {
          // True speeds: jog 6 m/s; fly 60 m/s x speed orb.
          const speed = (mode === 'fly' ? 60 : 6) * speedMult;
          const dx = (moveX / norm) * speed * dt * Math.min(1, mag + 0.25);
          const dz = (moveZ / norm) * speed * dt * Math.min(1, mag + 0.25);
          player.x += dx; player.z += dz;
          travelledM += Math.hypot(dx, dz);
          player.yaw = Math.atan2(moveX, moveZ);
          player.walkPhase += dt * (mode === 'fly' ? 2 : 9);
        }
      }
      const groundY = Math.max(0, elevAtM(player.x, player.z));
      if (mode === 'fly' && !fly) {
        const up = (input.up ? 1 : 0) - (input.down ? 1 : 0);
        player.y += up * 40 * speedMult * dt;
        player.y = Math.max(groundY, Math.min(9000, player.y));
        player.vy = 0; player.grounded = player.y <= groundY + 0.01;
      } else if (!fly) {
        if (input.jump !== undefined && input.jump !== lastJump) {
          lastJump = input.jump;
          if (player.grounded) { player.vy = 4.2; player.grounded = false; }
        }
        player.vy -= 9.81 * dt; // true gravity
        player.y += player.vy * dt;
        if (player.y <= groundY) { player.y = groundY; player.vy = 0; player.grounded = true; }
        else player.grounded = false;
      }

      const centre = viewCentre();
      const chunk = chunkForAltM(altM);
      if (Math.hypot(centre.x - chunkCentre.x, centre.z - chunkCentre.z) > chunk.sizeM / 4
        || chunk.sizeM / chunkSizeM > 1.7 || chunkSizeM / chunk.sizeM > 1.7
        || band.gridM !== chunkGridM) buildTerrain();
      else if (terrain) terrain.position.set(chunkCentre.x - player.x, 0, chunkCentre.z - player.z);

      // Altitude-scaled sky/fog/camera planes.
      const skyScale = Math.max(1, altM / 16000);
      sky.scale.setScalar(skyScale);
      sky.position.set(centre.x - player.x, 0, centre.z - player.z);
      sunDisc.scale.setScalar(skyScale);
      sunDisc.position.set(
        centre.x - player.x + 12000 * skyScale,
        14000 * skyScale,
        centre.z - player.z - 20000 * skyScale,
      );
      scene.fog.near = Math.max(4000, altM * 1.6);
      scene.fog.far = Math.max(26000, altM * 5);
      camera.near = Math.max(0.1, altM / 20000);
      camera.far = Math.max(60000, altM * 7);
      camera.updateProjectionMatrix();

      character.position.set(0, player.y, 0);
      character.rotation.y = player.yaw;
      const swing = Math.sin(player.walkPhase) * (mag > 0.04 && !mapMode ? 0.65 : 0.04);
      legL.rotation.x = swing; legR.rotation.x = -swing;
      armL.rotation.x = -swing * 0.8; armR.rotation.x = swing * 0.8;
      const first = viewRef && viewRef.current === 'first' && !mapMode;
      character.visible = !first && altM < 6000;
      playerMarker.visible = altM >= 4000;
      const markerR = Math.max(30, altM * 0.02);
      playerMarker.scale.set(markerR, markerR, 1);
      playerMarker.position.set(0, player.y + Math.max(4, altM * 0.004), 0);

      const nearGround = altM < 30000;
      sign.visible = nearGround;
      sign.position.set(-player.x, Math.max(0, elevAtM(0, 0)) + 160, -player.z);
      for (const post of posts) {
        post.visible = nearGround;
        const d = post.userData.dist;
        post.position.set(d - player.x,
          Math.max(0, elevAtM(d, 0)) + post.userData.h / 2 + (post.isSprite ? post.userData.h : 0),
          -player.z);
      }

      // Register dots + labels at true plotted positions.
      if (regDots) {
        const pos = regDots.geometry.attributes.position;
        regPts.forEach((p, i) => {
          pos.setXYZ(i, p.x - player.x, p.y + Math.max(6, altM * 0.006), p.z - player.z);
        });
        pos.needsUpdate = true;
        regDots.material.size = altM > 90000 ? 6 : 8;
      }
      const labelW = Math.max(46, Math.min(280000, altM * 0.17));
      const viewM = viewWidthM(altM);
      for (const sprite of regLabels) {
        const p = sprite.userData.point;
        const distC = Math.hypot(p.x - centre.x, p.z - centre.z);
        sprite.visible = altM > 300
          && p.entry.labelPriority >= band.minPriority
          && distC < viewM * 0.85;
        if (sprite.visible) {
          sprite.scale.set(labelW, labelW * sprite.userData.aspect, 1);
          sprite.position.set(p.x - player.x, p.y + labelW * 0.22, p.z - player.z);
        }
      }

      // Target-lock beam + route line.
      const target = targetRef && targetRef.current ? targetRef.current : null;
      if (target) {
        const tm = latLonToMetres(target.lat, target.lon, origin);
        const ty = Math.max(0, elevAtM(tm.x, tm.z));
        const beamH = Math.max(120, altM * 0.5);
        targetBeam.visible = true;
        targetBeam.scale.set(Math.max(1, altM * 0.004), beamH, Math.max(1, altM * 0.004));
        targetBeam.position.set(tm.x - player.x, ty + beamH / 2, tm.z - player.z);
        const rp = routeGeo.attributes.position;
        for (let i = 0; i <= 32; i++) {
          const t = i / 32;
          const rx = player.x + (tm.x - player.x) * t;
          const rz = player.z + (tm.z - player.z) * t;
          const lift = Math.sin(Math.PI * t) * Math.max(60, Math.hypot(tm.x - player.x, tm.z - player.z) * 0.06);
          rp.setXYZ(i, rx - player.x, Math.max(0, elevAtM(rx, rz)) + 30 + lift, rz - player.z);
        }
        rp.needsUpdate = true;
        routeLine.visible = true;
      } else {
        targetBeam.visible = false;
        routeLine.visible = false;
      }

      const pitch = Math.max(-0.15, Math.min(1.15, look.pitch || 0.32));
      const fx = -Math.sin(look.yaw); const fz = -Math.cos(look.yaw);
      if (first) {
        camera.position.set(0, player.y + 1.7, 0);
        camera.lookAt(fx * 100, player.y + 1.7 - Math.sin(pitch) * 60, fz * 100);
      } else if (mapMode) {
        const tilt = Math.max(0.12, Math.min(0.85, pitch));
        camera.position.set(
          centre.x - player.x - fx * altM * tilt,
          Math.max(0, elevAtM(centre.x, centre.z)) + altM,
          centre.z - player.z - fz * altM * tilt,
        );
        camera.lookAt(centre.x - player.x,
          Math.max(0, elevAtM(centre.x, centre.z)), centre.z - player.z);
      } else {
        const camDist = Math.max(7, Math.min(190, altM * 0.85));
        camera.position.set(
          -fx * Math.cos(pitch) * camDist,
          player.y + 2.2 + Math.sin(pitch) * camDist * 0.7,
          -fz * Math.cos(pitch) * camDist,
        );
        camera.lookAt(fx * camDist * 0.4, player.y + 1.6, fz * camDist * 0.4);
      }

      if (now - hudAt > 300) {
        hudAt = now;
        const here = metresToLatLon(centre.x, centre.z, origin);
        const playerHere = metresToLatLon(player.x, player.z, origin);
        let nearest = null;
        for (const p of regPts) {
          const d = trueDistanceM(playerHere, p.entry);
          if (!nearest || d < nearest.d) nearest = { p, d };
        }
        if (!nearest) {
          for (const p of D.places) {
            const d = trueDistanceM(playerHere, p);
            if (!nearest || d < nearest.d) nearest = { p: { entry: p }, d };
          }
        }
        hudRef.current({
          lat: here.lat, lon: here.lon,
          elevM: Math.round(Math.max(0, elevAtM(centre.x, centre.z))),
          mode, speedMult, travelledKm: travelledM / 1000,
          nearestPlace: nearest.p.entry.name, nearestKm: nearest.d / 1000,
          inProvince: D.isProvinceLand(here.lat, here.lon),
          lookYaw: look.yaw,
          altM: Math.round(altM), band: band.name,
          viewKm: viewWidthM(altM) / 1000,
          locked: zoom.locked,
          flying: fly ? fly.name : null,
          targetKm: target ? trueDistanceM(playerHere, target) / 1000 : null,
        });
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    window.__province = {
      ready: true, layer: 1, trueSize: true,
      counts: { places: D.places.length, register: register.length },
      player: () => ({ x: player.x, y: player.y, z: player.z }),
      zoom: () => ({ altM, band: bandForAltM(altM).name, locked: zoom.locked }),
      teleport: (x, z) => {
        player.x = x; player.z = z;
        player.y = Math.max(0, elevAtM(x, z)); buildTerrain();
      },
    };
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      if (window.__province) delete window.__province;
      guard.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={mountRef}
      aria-label={`${D.name} true-size landmass and terrain, layer 1, scale-to-fit zoom`}
      style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#87bfe8' }}
    />
  );
}
