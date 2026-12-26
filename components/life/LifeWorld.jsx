'use client';

// components/life/LifeWorld.jsx — the Life orbital matrix as a
// real 3D game space (Merlin, Dec 26 2026: convert /life to a 3D
// game). The procedural matrix (app/life/orbits.js) stands behind
// the playfield as six tilted, glowing, wrap-wearing rings with
// their bodies orbiting in the matrix's own sync; the PILOT game
// (app/life/game.js, untouched logic) flies in front of it: the
// spark is a glowing 3D orb with a shield ring, void shards are
// spinning wrapped octahedrons, golden surges and shield rings
// are 3D pickups, hits burst 3D particles. Drag tilts the matrix
// and scroll/pinch zooms when not flying; while flying, drag /
// joystick / keys steer the spark (the pilot's own input law).

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { stepMatrix, alignmentActive } from '@/app/life/orbits';
import { createPilot } from '@/app/life/game';
import {
  LIFE_WRAPS, toWorldX, toWorldY, toWorldLen,
  ringPose, bodyPose, sparkPose,
} from '@/lib/life/world';

const MAX_SHARDS = 16;
const MAX_SURGES = 4;
const MAX_SHIELDS = 3;
const MAX_PARTICLES = 180;

export default function LifeWorld({ matrix, reducedMotion, joyRef, apiRef, onHud, onReady, onWebglFail }) {
  const mountRef = useRef(null);
  const hudRef = useRef(onHud);
  hudRef.current = onHud;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !matrix) return undefined;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      if (onWebglFail) onWebglFail();
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = 'none';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04060f);
    scene.fog = new THREE.Fog(0x04060f, 55, 130);
    const camera = new THREE.PerspectiveCamera(55, mount.clientWidth / Math.max(1, mount.clientHeight), 0.1, 300);
    let camDist = 30;
    camera.position.set(0, 2.5, camDist);

    // Ambient floor + key + spark light: nothing fully dark.
    scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x1a1030, 1.15));
    scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const key = new THREE.DirectionalLight(0xffe2b0, 2.0);
    key.position.set(8, 14, 16);
    scene.add(key);
    const sparkLight = new THREE.PointLight(0x67e8f9, 220, 42, 1.8);
    scene.add(sparkLight);

    // Wrap materials: catalog graphic mirrored in every edge, the
    // same graphic as emissive map so it glows with itself.
    const texCache = new Map();
    const disposables = [];
    function wrapTex(file, rx, ry) {
      if (!texCache.has(file)) {
        const tex = new THREE.TextureLoader().load(file);
        tex.wrapS = THREE.MirroredRepeatWrapping;
        tex.wrapT = THREE.MirroredRepeatWrapping;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        texCache.set(file, tex);
        disposables.push(tex);
      }
      const tex = texCache.get(file).clone();
      tex.wrapS = THREE.MirroredRepeatWrapping;
      tex.wrapT = THREE.MirroredRepeatWrapping;
      tex.repeat.set(rx, ry);
      tex.needsUpdate = true;
      disposables.push(tex);
      return tex;
    }
    function mat(file, rx = 1, ry = 1, opts = {}) {
      const map = wrapTex(file, rx, ry);
      const m = new THREE.MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: opts.emissive ?? 0xffffff,
        emissiveIntensity: opts.glow ?? 0.34,
        color: opts.color ?? 0xffffff,
        roughness: opts.roughness ?? 0.66,
        metalness: opts.metalness ?? 0.16,
        transparent: !!opts.transparent,
        opacity: opts.opacity ?? 1,
      });
      disposables.push(m);
      return m;
    }
    function mesh(geo, material, x = 0, y = 0, z = 0) {
      const m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      disposables.push(geo);
      return m;
    }
    const W = LIFE_WRAPS;

    // Sky dome in the background wrap.
    const dome = mesh(
      new THREE.SphereGeometry(120, 32, 20),
      new THREE.MeshBasicMaterial({ map: wrapTex(W.background, 4, 2), side: THREE.BackSide, color: 0x93a5d8 }),
    );
    disposables.push(dome.material);
    scene.add(dome);

    // Stars from the matrix seed (same field the 2D matrix drew).
    const starPos = new Float32Array(matrix.stars.length * 3);
    matrix.stars.forEach((s, i) => {
      starPos[i * 3] = s.x * 62;
      starPos[i * 3 + 1] = s.y * 40;
      starPos[i * 3 + 2] = -34 - (i % 7) * 4;
    });
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xdbeafe, size: 0.32, transparent: true, opacity: 0.85 });
    const stars = new THREE.Points(starGeo, starMat);
    disposables.push(starGeo, starMat);
    scene.add(stars);

    /* ---------- the orbital matrix, in 3D ---------- */
    const matrixGroup = new THREE.Group();
    scene.add(matrixGroup);
    // The core the rings turn around.
    const core = mesh(
      new THREE.SphereGeometry(1.7, 36, 26),
      mat(W.hero, 2, 1, { glow: 0.62 }),
      0, 0, -8,
    );
    matrixGroup.add(core);
    const coreHalo = mesh(
      new THREE.SphereGeometry(2.35, 32, 22),
      new THREE.MeshBasicMaterial({
        map: wrapTex(W.orbs, 2, 1), transparent: true, opacity: 0.3,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }),
      0, 0, -8,
    );
    disposables.push(coreHalo.material);
    matrixGroup.add(coreHalo);

    const ringMeshes = [];
    const bodyMeshes = [];
    matrix.orbits.forEach((orbit, i) => {
      const pose = ringPose(orbit, i);
      const ring = mesh(
        new THREE.TorusGeometry(pose.radius, 0.07 + i * 0.012, 10, 128),
        mat(W.panel, 14, 1, { glow: 0.75, color: pose.color, emissive: pose.color }),
        0, 0, pose.z,
      );
      matrixGroup.add(ring);
      ringMeshes.push(ring);
      // A second, fainter echo ring so the band reads with depth.
      const echo = mesh(
        new THREE.TorusGeometry(pose.radius * 1.035, 0.03, 8, 128),
        mat(W.orbs, 14, 1, { glow: 0.5, color: pose.color, emissive: pose.color, transparent: true, opacity: 0.55 }),
        0, 0, pose.z - 0.5,
      );
      matrixGroup.add(echo);
      orbit.bodies.forEach((body, b) => {
        const bp = bodyPose(orbit, body, i, 0);
        const m = mesh(
          new THREE.SphereGeometry(bp.size, 24, 18),
          mat(b % 2 ? W.orbs : W.hero, 1, 1, { glow: 0.58, color: bp.color, emissive: bp.color }),
          bp.x, bp.y, bp.z,
        );
        matrixGroup.add(m);
        bodyMeshes.push({ mesh: m, orbit, body, index: i });
      });
    });
    // Back plate the matrix hangs on, panel wrap, deep behind.
    const plate = mesh(
      new THREE.CircleGeometry(27, 56),
      mat(W.panel, 6, 6, { glow: 0.16, color: 0x5a6cae }),
      0, 0, -19,
    );
    matrixGroup.add(plate);

    /* ---------- the pilot game, in 3D ---------- */
    const pilot = createPilot(renderer.domElement, matrix, { reducedMotion });
    const game = pilot.game;

    const spark = mesh(
      new THREE.SphereGeometry(0.52, 28, 20),
      mat(W.hero, 1, 1, { glow: 0.95 }),
    );
    scene.add(spark);
    const sparkHalo = mesh(
      new THREE.SphereGeometry(0.95, 24, 18),
      new THREE.MeshBasicMaterial({
        map: wrapTex(W.orbs, 1, 1), transparent: true, opacity: 0.34,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }),
    );
    disposables.push(sparkHalo.material);
    scene.add(sparkHalo);
    const shieldRing = mesh(
      new THREE.TorusGeometry(1.05, 0.07, 10, 44),
      mat(W.orbs, 6, 1, { glow: 0.9, color: 0x22d3ee, emissive: 0x22d3ee }),
    );
    shieldRing.visible = false;
    scene.add(shieldRing);
    // The spark's trail: a fading ribbon of past positions.
    const TRAIL = 26;
    const trailPos = new Float32Array(TRAIL * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
    const trailMat = new THREE.PointsMaterial({
      color: 0x67e8f9, size: 0.42, transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const trail = new THREE.Points(trailGeo, trailMat);
    disposables.push(trailGeo, trailMat);
    scene.add(trail);
    const trailHistory = [];

    function pool(count, make) {
      const items = [];
      for (let i = 0; i < count; i++) {
        const m = make(i);
        m.visible = false;
        scene.add(m);
        items.push(m);
      }
      return items;
    }
    const shardPool = pool(MAX_SHARDS, () => mesh(
      new THREE.OctahedronGeometry(0.62, 0),
      mat(W.panel, 1, 1, { glow: 0.55, color: 0x9a2440, emissive: 0xf43f5e }),
    ));
    const surgePool = pool(MAX_SURGES, () => mesh(
      new THREE.OctahedronGeometry(0.5, 0),
      mat(W.orbs, 1, 1, { glow: 0.95, color: 0xfbbf24, emissive: 0xf59e0b }),
    ));
    const shieldPool = pool(MAX_SHIELDS, () => mesh(
      new THREE.TorusGeometry(0.62, 0.09, 10, 36),
      mat(W.orbs, 5, 1, { glow: 0.9, color: 0x22d3ee, emissive: 0x22d3ee }),
    ));
    // Hit bursts: one points cloud, positions fed from game particles.
    const partPos = new Float32Array(MAX_PARTICLES * 3);
    const partGeo = new THREE.BufferGeometry();
    partGeo.setAttribute('position', new THREE.BufferAttribute(partPos, 3));
    const partMat = new THREE.PointsMaterial({
      color: 0xfda4af, size: 0.3, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const particles = new THREE.Points(partGeo, partMat);
    disposables.push(partGeo, partMat);
    scene.add(particles);

    /* ---------- view: drag tilt + zoom when not flying ---------- */
    let tiltX = 0.42;
    let tiltY = 0;
    let dragging = false;
    let lastPX = 0;
    let lastPY = 0;
    let pinchDist = 0;
    const pointers = new Map();
    function onPointerDown(e) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      dragging = true;
      lastPX = e.clientX;
      lastPY = e.clientY;
    }
    function onPointerMove(e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDist > 0 && !pilot.playing) {
          camDist = Math.max(19, Math.min(42, camDist * (pinchDist / Math.max(1, d))));
        }
        pinchDist = d;
        return;
      }
      if (!dragging || pilot.playing) return;
      tiltY += (e.clientX - lastPX) * 0.004;
      tiltX = Math.max(-0.15, Math.min(1.05, tiltX + (e.clientY - lastPY) * 0.004));
      lastPX = e.clientX;
      lastPY = e.clientY;
    }
    function onPointerUp(e) {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinchDist = 0;
      if (pointers.size === 0) dragging = false;
    }
    function onWheel(e) {
      if (pilot.playing) return;
      camDist = Math.max(19, Math.min(42, camDist + Math.sign(e.deltaY) * 2.2));
    }
    const el = renderer.domElement;
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerUp);
    el.addEventListener('wheel', onWheel, { passive: true });

    if (apiRef) {
      apiRef.current = {
        start: () => pilot.start(),
        resetView: () => { tiltX = 0.42; tiltY = 0; camDist = 30; },
      };
    }

    const onResize = () => {
      const w = mount.clientWidth;
      const h = Math.max(1, mount.clientHeight);
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    let last = performance.now();
    let hudAcc = 0;
    let readySent = false;
    const tick = (nowMs) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (nowMs - last) / 1000);
      last = nowMs;
      const t = nowMs / 1000;
      if (!reducedMotion) stepMatrix(matrix, dt);
      // Joystick steers the spark's target while flying.
      const joy = joyRef && joyRef.current;
      if (pilot.playing && joy && (joy.fwd || joy.strafe)) {
        const p = game.player;
        const speed = Math.max(game.w, game.h) * 0.85;
        p.tx = Math.max(0, Math.min(game.w, p.tx + joy.strafe * speed * dt));
        p.ty = Math.max(0, Math.min(game.h, p.ty - joy.fwd * speed * dt));
      }
      pilot.tick(dt);

      // The matrix turns in its tilt; bodies keep matrix sync.
      matrixGroup.rotation.x = tiltX;
      matrixGroup.rotation.y = tiltY + (reducedMotion ? 0 : Math.sin(t * 0.07) * 0.08);
      const aligning = alignmentActive(matrix) && !reducedMotion;
      core.rotation.y = t * (aligning ? 1.4 : 0.35);
      coreHalo.rotation.y = -t * 0.22;
      const corePulse = aligning ? 1 + Math.sin(t * 6) * 0.1 : 1;
      core.scale.setScalar(corePulse);
      for (const bm of bodyMeshes) {
        const bp = bodyPose(bm.orbit, bm.body, bm.index, matrix.time);
        bm.mesh.position.set(bp.x, bp.y, bp.z);
        bm.mesh.rotation.y = bp.spin;
      }
      ringMeshes.forEach((ring, i) => {
        ring.rotation.z = reducedMotion ? 0 : t * 0.02 * (i % 2 ? -1 : 1);
      });

      // The spark and everything chasing it.
      const sp = sparkPose(game);
      const blink = sp.invuln && !reducedMotion ? 0.45 + 0.35 * Math.sin(t * 30) : 1;
      spark.position.set(sp.x, sp.y, 0);
      spark.rotation.y = t * 1.6;
      spark.material.opacity = blink;
      spark.material.transparent = blink < 1;
      sparkHalo.position.copy(spark.position);
      sparkHalo.scale.setScalar(sp.surge ? 1.45 : 1 + Math.sin(t * 4) * 0.08);
      sparkLight.position.set(sp.x, sp.y, 3.5);
      shieldRing.visible = sp.shield;
      if (sp.shield) {
        shieldRing.position.copy(spark.position);
        shieldRing.rotation.x = t * 2.2;
        shieldRing.rotation.y = t * 1.7;
      }
      trailHistory.unshift({ x: sp.x, y: sp.y });
      if (trailHistory.length > TRAIL) trailHistory.pop();
      for (let i = 0; i < TRAIL; i++) {
        const h = trailHistory[Math.min(i, trailHistory.length - 1)] || { x: sp.x, y: sp.y };
        trailPos[i * 3] = h.x;
        trailPos[i * 3 + 1] = h.y;
        trailPos[i * 3 + 2] = -0.4 - i * 0.06;
      }
      trailGeo.attributes.position.needsUpdate = true;

      shardPool.forEach((m, i) => {
        const b = game.blockers[i];
        m.visible = !!b;
        if (!b) return;
        m.position.set(toWorldX(game, b.x), toWorldY(game, b.y), 0);
        const s = Math.max(0.4, toWorldLen(game, b.r) / 0.62);
        m.scale.set(s, s * 1.35, s);
        m.rotation.set(b.rot, b.rot * 1.3, 0);
      });
      surgePool.forEach((m, i) => {
        const b = game.boosts[i];
        m.visible = !!b;
        if (!b) return;
        m.position.set(toWorldX(game, b.x), toWorldY(game, b.y), 0);
        m.rotation.y = t * 3 + b.ph;
        m.scale.setScalar(1 + Math.sin(t * 5 + b.ph) * 0.16);
      });
      shieldPool.forEach((m, i) => {
        const s = game.shieldPickups[i];
        m.visible = !!s;
        if (!s) return;
        m.position.set(toWorldX(game, s.x), toWorldY(game, s.y), 0);
        m.rotation.x = t * 2 + s.ph;
        m.rotation.y = t * 1.4;
      });
      const parts = game.particles.slice(0, MAX_PARTICLES);
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const pt = parts[i];
        partPos[i * 3] = pt ? toWorldX(game, pt.x) : 0;
        partPos[i * 3 + 1] = pt ? toWorldY(game, pt.y) : -999;
        partPos[i * 3 + 2] = 0.3;
      }
      partGeo.attributes.position.needsUpdate = true;

      // Camera: gentle follow of the spark while flying, still
      // portrait of the matrix otherwise. User tilt stays theirs.
      const followX = pilot.playing ? sp.x * 0.16 : 0;
      const followY = pilot.playing ? sp.y * 0.14 : 0;
      camera.position.x += (followX - camera.position.x) * Math.min(1, dt * 3);
      camera.position.y += (2.5 + followY - camera.position.y) * Math.min(1, dt * 3);
      camera.position.z += (camDist - camera.position.z) * Math.min(1, dt * 4);
      camera.lookAt(0, 0, -4);

      renderer.render(scene, camera);
      if (!readySent) {
        readySent = true;
        if (onReady) onReady();
      }
      hudAcc += dt;
      if (hudAcc >= 0.12) {
        hudAcc = 0;
        if (hudRef.current) hudRef.current(pilot.hud());
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointercancel', onPointerUp);
      el.removeEventListener('wheel', onWheel);
      pilot.dispose();
      for (const d of disposables) { try { d.dispose(); } catch { /* noop */ } }
      renderer.dispose();
      if (el.parentNode === mount) mount.removeChild(el);
      if (apiRef) apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matrix]);

  return <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} aria-hidden="true" />;
}
