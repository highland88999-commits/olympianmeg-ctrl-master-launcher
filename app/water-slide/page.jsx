// app/water-slide/page.jsx — Olympus Water Slide, perfected.
//
// Merlin, Dec 23 2026: "add wraps, add distance options, perfect that
// program". Seven distance options (90 m Sprint → 4,800 m Quadruple
// Olympus, Dec 24 triple/quadruple added), six catalog wrap themes
// (flume + environment art per theme, every graphic on the theme
// selector itself), realistic touchdown splash wearing the water
// graphic, night mode where all graphics glow, every
// surface texture-wrapped with mirrored repeat — sky, ground, flume,
// water, pillars, tower, stairs, rails, pool, rim, mat, rider, sign,
// flags, spray. Circle-orb controls only, info strip across the top,
// controls across the bottom, fullscreen on slide, no rectangles.

'use client';

import { useEffect, useRef, useState } from 'react';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { scrollGraphic } from '@/lib/wraps/flow';
import * as THREE from 'three';
import {
  SLIDE_DISTANCES, SLIDE_THEMES, SLIDE_WRAPS,
  slideDistance, slideTheme, slidePoints, poolCentre,
  approxLengthM, slideStep, formatRideTime, waterFlowOffsetRate,
  distanceOrbLabel, splashProfile,
} from '@/lib/water-slide/slide';

const textureCache = new Map();
function loadWrap(file) {
  if (!textureCache.has(file)) {
    const tex = new THREE.TextureLoader().load(file);
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    textureCache.set(file, tex);
  }
  return textureCache.get(file);
}

// Every material in the scene is born here: a catalog wrap, mirrored in
// every edge, repeat scaled to the surface. No bare flat colours.
function wrapMat(file, repeatX = 1, repeatY = 1, opts = {}) {
  const tex = loadWrap(file).clone();
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05, ...opts });
}

// Procedural wrap for the rider suit + tower sign (no catalog art fits).
function canvasWrap(draw, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 256;
  draw(canvas.getContext('2d'), 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.02 });
}

export default function WaterSlidePage() {
  const containerRef = useRef(null);
  const [distanceId, setDistanceId] = useState('classic');
  const [themeId, setThemeId] = useState('olympus');
  const [sliding, setSliding] = useState(false);
  const [view, setView] = useState('chase');
  const [info, setInfo] = useState(false);
  const [night, setNight] = useState(false);
  const [hud, setHud] = useState({ speedKmh: 0, leftM: 0, progress: 0, timeS: 0 });
  const [finished, setFinished] = useState(null);
  const rideRef = useRef({ t: 0, speed: 0, sliding: false, lean: 0, timeS: 0 });
  const viewRef = useRef('chase');
  viewRef.current = view;

  const distance = slideDistance(distanceId);
  const theme = slideTheme(themeId);
  const lengthM = approxLengthM(distance);

  const startSlide = () => {
    rideRef.current = { t: 0, speed: 4.5, sliding: true, lean: 0, timeS: 0 };
    setFinished(null);
    setSliding(true);
    const el = containerRef.current;
    if (el && el.requestFullscreen && !document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    }
  };
  const stopSlide = () => {
    rideRef.current.sliding = false;
    setSliding(false);
  };

  // Lean: drag sideways while sliding, or arrow keys. Leaning with the
  // turn keeps speed and rolls the camera; spray kicks up behind you.
  useEffect(() => {
    let startX = null;
    const down = (e) => { startX = e.clientX; };
    const move = (e) => {
      if (startX === null || !rideRef.current.sliding) return;
      rideRef.current.lean = Math.max(-1, Math.min(1, (e.clientX - startX) / 90));
    };
    const up = () => { startX = null; rideRef.current.lean = 0; };
    const key = (e) => {
      if (e.key === 'ArrowLeft') rideRef.current.lean = -1;
      if (e.key === 'ArrowRight') rideRef.current.lean = 1;
    };
    const keyUp = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') rideRef.current.lean = 0;
    };
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', keyUp);
    return () => {
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('keydown', key);
      window.removeEventListener('keyup', keyUp);
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    rideRef.current = { t: 0, speed: 0, sliding: false, lean: 0, timeS: 0 };
    setSliding(false);
    setFinished(null);

    const d = slideDistance(distanceId);
    const th = slideTheme(themeId);
    const pool = poolCentre(d);
    const worldR = d.radiusM * 3.4;

    const scene = new THREE.Scene();
    // Night mode (Merlin, Dec 24 2026): dark sky/fog, moonlight
    // instead of sun — and every graphic glows (below).
    scene.fog = new THREE.Fog(night ? '#050914' : '#0a2a44', worldR * 1.6, worldR * 4.2);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(70, container.clientWidth / container.clientHeight, 0.1, worldR * 8);

    scene.add(new THREE.AmbientLight(night ? 0x8fb8ff : 0xffffff, night ? 0.32 : 0.75));
    const sun = new THREE.DirectionalLight(night ? 0xbdd7ff : 0xfff2cc, night ? 0.4 : 1.15);
    sun.position.set(worldR * 0.5, d.towerM * 1.6, worldR * 0.3);
    scene.add(sun);
    const fill = new THREE.HemisphereLight(0xbfe8ff, 0x2a4a3a, night ? 0.22 : 0.5);
    scene.add(fill);

    // Sky dome + ground wear the theme environment wrap.
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(worldR * 3.6, 32, 20),
      wrapMat(th.env, 6, 3, { side: THREE.BackSide, roughness: 1 })
    );
    scene.add(sky);
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(worldR * 2.2, 48),
      wrapMat(th.env, 18, 18, { roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    scene.add(ground);

    const pts = slidePoints(d).map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
    const curveLen = curve.getLength();

    // Flume: theme flume wrap, repeat scaled to ride length.
    const flume = new THREE.Mesh(
      new THREE.TubeGeometry(curve, Math.min(900, Math.round(curveLen * 1.6)), 1.15, 14, false),
      wrapMat(th.flume, Math.max(8, Math.round(curveLen / 6)), 2, { roughness: 0.3, metalness: 0.08 })
    );
    scene.add(flume);
    // Water strip: animated water-flow wrap scrolling DOWNHILL
    // (Merlin, Dec 24 2026). Emissive copy of the same wrap so the
    // moving graphics read in shade, not just in sun.
    const waterRepeatX = Math.max(10, Math.round(curveLen / 4));
    const waterMat = wrapMat(SLIDE_WRAPS.waterFlow, waterRepeatX, 1, {
      roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.9,
    });
    waterMat.emissive = new THREE.Color('#1d6fb8');
    waterMat.emissiveIntensity = 0.55;
    waterMat.emissiveMap = waterMat.map;
    const water = new THREE.Mesh(
      new THREE.TubeGeometry(curve, Math.min(700, Math.round(curveLen * 1.2)), 0.62, 10, false),
      waterMat
    );
    water.position.y = -0.38;
    scene.add(water);

    // Support pillars wear the tube wrap.
    const pillarMat = wrapMat(SLIDE_WRAPS.tube, 2, 6, { roughness: 0.6 });
    const pillarCount = Math.min(110, Math.max(10, Math.round(curveLen / 14)));
    for (let i = 0; i <= pillarCount; i++) {
      const pos = curve.getPointAt(i / pillarCount);
      if (pos.y > 2.6) {
        const h = pos.y - 0.9;
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, h, 10), pillarMat);
        pillar.position.set(pos.x, h / 2, pos.z);
        scene.add(pillar);
        const collar = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.14, 8, 20), pillarMat);
        collar.position.copy(pos);
        collar.lookAt(pos.clone().add(curve.getTangentAt(i / pillarCount)));
        scene.add(collar);
      }
    }

    // Start tower: env wrap walls, flume-wrap deck + stairs, tube rails.
    const start = pts[0];
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(6, d.towerM, 6),
      wrapMat(th.env, 3, Math.max(3, Math.round(d.towerM / 5)), { roughness: 0.75 })
    );
    tower.position.set(start.x, d.towerM / 2, start.z + 4.6);
    scene.add(tower);
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 1, 8.5),
      wrapMat(th.flume, 3, 3, { roughness: 0.5 })
    );
    deck.position.set(start.x, d.towerM + 0.4, start.z + 2.6);
    scene.add(deck);
    const stairMat = wrapMat(th.flume, 2, 1, { roughness: 0.65 });
    const stairCount = Math.max(8, Math.round(d.towerM / 2.2));
    for (let i = 0; i < stairCount; i++) {
      const f = i / stairCount;
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 1.1), stairMat);
      step.position.set(start.x + 4.6, 0.4 + f * d.towerM, start.z + 4.6 - f * 2);
      scene.add(step);
    }
    const railMat = wrapMat(SLIDE_WRAPS.tube, 6, 1, { roughness: 0.4, metalness: 0.3 });
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 8.5, 8), railMat);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(start.x, d.towerM + 1.9, start.z + 2.6 + side * 4.1);
      scene.add(rail);
    }
    // Tower sign: canvas wrap naming the ride + distance.
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.6, 2.4),
      canvasWrap((ctx, w, h) => {
        ctx.fillStyle = '#06263d'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = th.accent; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16);
        ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center';
        ctx.font = '800 44px system-ui, sans-serif';
        ctx.fillText('WATER SLIDE', w / 2, h / 2 - 8);
        ctx.font = '700 34px system-ui, sans-serif';
        ctx.fillStyle = th.accent;
        ctx.fillText(`${d.name} · ${Math.round(curveLen)} m`, w / 2, h / 2 + 44);
      })
    );
    sign.position.set(start.x, d.towerM - 2.4, start.z + 1.55);
    sign.rotation.y = Math.PI;
    scene.add(sign);

    // Splash pool: splash-pool wrap water, flume rim, spray flags.
    const poolMat = wrapMat(SLIDE_WRAPS.splashPool, 5, 2, { roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.92 });
    const poolMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(11, 11, 1.1, 36),
      poolMat
    );
    poolMesh.position.set(pool[0], 0.45, pool[2]);
    scene.add(poolMesh);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(11, 0.55, 10, 44),
      wrapMat(th.flume, 16, 2, { roughness: 0.45 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(pool[0], 1, pool[2]);
    scene.add(rim);
    const flagMat = wrapMat(th.flume, 1, 1, { roughness: 0.7, side: THREE.DoubleSide });
    const poleMat = wrapMat(SLIDE_WRAPS.tube, 1, 4, { roughness: 0.5 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const fx = pool[0] + Math.cos(a) * 13.5;
      const fz = pool[2] + Math.sin(a) * 13.5;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 5.5, 8), poleMat);
      pole.position.set(fx, 2.75, fz);
      scene.add(pole);
      const flag = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.4, 4), flagMat);
      flag.rotation.z = Math.PI / 2;
      flag.position.set(fx + 1.1, 5.1, fz);
      scene.add(flag);
    }

    // Rider: flume-wrap mat, procedural suit wrap body.
    const rider = new THREE.Group();
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.16, 2.1),
      wrapMat(th.flume, 1, 2, { roughness: 0.55 })
    );
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.36, 1.15, 4, 12),
      canvasWrap((ctx, w, h) => {
        ctx.fillStyle = '#0e7490'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = th.accent;
        for (let y = 0; y < h; y += 42) ctx.fillRect(0, y, w, 16);
        ctx.fillStyle = '#f8fafc';
        for (let x = 0; x < w; x += 42) ctx.fillRect(x, 0, 8, h);
      }, 2, 2)
    );
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.48;
    rider.add(mat, body);
    rider.visible = false;
    scene.add(rider);

    // Splash + spray water wears the SAME graphic as the flume
    // water (Merlin, Dec 24 2026: "wrap the water that splashes in
    // the same graphic as the water graphic") — slide-water-flow,
    // mirrored, on every droplet layer.
    const makePoints = (count, size) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      const tex = loadWrap(SLIDE_WRAPS.waterFlow).clone();
      tex.wrapS = THREE.MirroredRepeatWrapping;
      tex.wrapT = THREE.MirroredRepeatWrapping;
      tex.needsUpdate = true;
      const material = new THREE.PointsMaterial({
        map: tex, size, transparent: true, opacity: 0.9, depthWrite: false,
      });
      const points = new THREE.Points(geo, material);
      points.visible = false;
      points.frustumCulled = false;
      scene.add(points);
      return points;
    };
    // Touchdown splash, three droplet layers: crown sheet (big
    // drops thrown up in a ring), spray cone, fine mist. Counts
    // sized for the hardest entry; splashProfile decides how many
    // actually fly. Foam rings wear the water graphic too.
    const splashCrown = makePoints(220, 0.62);
    const splashSpray = makePoints(360, 0.4);
    const splashMist = makePoints(150, 0.85);
    const splashLayers = [
      { points: splashCrown, vel: [], life: [] },
      { points: splashSpray, vel: [], life: [] },
      { points: splashMist, vel: [], life: [] },
    ];
    let splashAt = -1; // performance.now() of touchdown, -1 = none
    let splashFoamR = 3;
    const foamMat = wrapMat(SLIDE_WRAPS.waterFlow, 6, 1, {
      transparent: true, opacity: 0, roughness: 0.15, depthWrite: false,
    });
    const foamRings = [0, 1].map(() => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48), foamMat.clone());
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(pool[0], 1.04, pool[2]);
      ring.visible = false;
      scene.add(ring);
      return ring;
    });
    const spray = makePoints(90, 0.34);
    const sprayVel = [];

    // NIGHT GLOW: at night ALL graphics glow — every wrapped
    // material in the scene wears its own wrap as emissiveMap, so
    // sky, ground, flume, water, tower, pool, rider, sign and
    // splash water all shine with their own art. Droplet points
    // (no emissive channel) brighten and grow instead.
    if (night) {
      scene.traverse((obj) => {
        const m = obj.material;
        if (!m) return;
        if (m.isMeshStandardMaterial && m.map) {
          m.emissiveMap = m.map;
          m.emissive = new THREE.Color('#ffffff');
          m.emissiveIntensity = (obj === sky || obj === ground) ? 0.42 : 0.72;
        } else if (m.isPointsMaterial) {
          m.color = new THREE.Color('#dff4ff');
          m.size *= 1.35;
          m.opacity = 1;
        }
      });
    }

    const risingMats = [];
    scene.traverse((obj) => {
      const m = obj.material;
      if (m && m.isMeshStandardMaterial && m.map && m !== waterMat && m !== poolMat && m !== foamMat && !risingMats.includes(m)) risingMats.push(m);
    });
    const onResize = () => {
      renderer.setSize(container.clientWidth, container.clientHeight);
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    let last = performance.now();
    let cancelled = false;
    let hudAt = 0;

    const frame = (now) => {
      if (cancelled) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const ride = rideRef.current;

      // Water graphics move downwards, always: pattern runs from
      // the tower down the flume into the pool at a real 9 m/s.
      if (waterMat.map) waterMat.map.offset.x -= dt * waterFlowOffsetRate(curveLen, waterRepeatX);
      // Merlin Dec 26 2026: all graphics move like the Fortress
      // light beam — water DOWN (above), the rest UP. Every
      // non-water wrapped surface (flume tube, pillars, tower,
      // stairs, rails, rim, flags, rider) scrolls its graphic
      // upward at beam rate; water/pool/foam keep flowing down.
      for (const m of risingMats) scrollGraphic(m.map, dt, 'graphic');
      // Pool water drifts slowly so the splashdown surface lives too.
      if (poolMat.map) { poolMat.map.offset.x -= dt * 0.03; poolMat.map.offset.y += dt * 0.012; }
      sky.rotation.y += dt * 0.004;

      if (ride.sliding) {
        const pos = curve.getPointAt(ride.t);
        const ahead = curve.getPointAt(Math.min(ride.t + 0.004, 1));
        const slope = (ahead.y - pos.y) / Math.max(0.001, ahead.distanceTo(pos));
        ride.speed = slideStep({ speed: ride.speed, slope, lean: ride.lean, dt });
        ride.t += (ride.speed * dt) / curveLen;
        ride.timeS += dt;

        if (ride.t >= 1) {
          ride.sliding = false;
          setSliding(false);
          spray.visible = false;
          // Rider stays in the pool, bobbing in the splash.
          rider.visible = true;
          rider.position.set(pool[0], 0.95, pool[2]);
          rider.rotation.set(0, Math.PI, 0);
          const timeS = ride.timeS;
          const key = `water-slide-best-${d.id}`;
          let best = null;
          try {
            const prev = Number(localStorage.getItem(key));
            best = prev > 0 ? Math.min(prev, timeS) : timeS;
            localStorage.setItem(key, String(best));
          } catch { best = timeS; }
          setFinished({ timeS, bestS: best, lengthM: Math.round(curveLen) });
          // TOUCHDOWN SPLASH (Merlin, Dec 24 2026): realistic —
          // a crown sheet thrown up in a ring around the rider, a
          // spray cone, fine mist hanging over it, foam rings
          // spreading across the pool. All of it wears the water
          // graphic. Harder entry = bigger splash (splashProfile).
          const prof = splashProfile(ride.speed);
          splashFoamR = prof.foamRadiusM;
          splashAt = now;
          const birth = (layer, count, place) => {
            layer.vel.length = 0;
            layer.life.length = 0;
            const arr = layer.points.geometry.attributes.position.array;
            const cap = arr.length / 3;
            for (let i = 0; i < cap; i++) {
              if (i < count) {
                const [px, py, pz, vx, vy, vz] = place(i, count);
                arr[i * 3] = px; arr[i * 3 + 1] = py; arr[i * 3 + 2] = pz;
                layer.vel.push([vx, vy, vz]);
                layer.life.push(0.7 + Math.random() * 0.9);
              } else {
                arr[i * 3 + 1] = -50; // parked under the pool
                layer.vel.push([0, 0, 0]);
                layer.life.push(0);
              }
            }
            layer.points.geometry.attributes.position.needsUpdate = true;
            layer.points.visible = true;
            layer.points.material.opacity = 0.95;
          };
          // Crown: ring of big drops, up and slightly out, the
          // classic crown-sheet shape, tallest at the back.
          birth(splashLayers[0], prof.crownCount, (i, n) => {
            const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
            const r = prof.crownRadiusM * (0.75 + Math.random() * 0.5);
            const up = prof.crownHeightMps * (0.75 + Math.random() * 0.55);
            const out = prof.spraySpeedMps * 0.42 * (0.7 + Math.random() * 0.6);
            return [pool[0] + Math.cos(a) * r, 1.05, pool[2] + Math.sin(a) * r,
              Math.cos(a) * out, up, Math.sin(a) * out];
          });
          // Spray cone: faster, finer, wider angles.
          birth(splashLayers[1], prof.sprayCount, () => {
            const a = Math.random() * Math.PI * 2;
            const out = prof.spraySpeedMps * (0.35 + Math.random() * 1.05);
            return [pool[0] + (Math.random() - 0.5) * 1.2, 1.1, pool[2] + (Math.random() - 0.5) * 1.2,
              Math.cos(a) * out, prof.crownHeightMps * (0.45 + Math.random() * 0.8), Math.sin(a) * out];
          });
          // Mist: slow, hangs, drifts outward over the pool.
          birth(splashLayers[2], prof.mistCount, () => {
            const a = Math.random() * Math.PI * 2;
            const r = Math.random() * prof.crownRadiusM * 1.6;
            return [pool[0] + Math.cos(a) * r, 1.3 + Math.random() * 1.6, pool[2] + Math.sin(a) * r,
              Math.cos(a) * 0.8, 0.7 + Math.random() * 1.1, Math.sin(a) * 0.8];
          });
          for (const ring of foamRings) ring.visible = true;
        } else {
          const p = curve.getPointAt(ride.t);
          const tangent = curve.getTangentAt(ride.t);
          rider.visible = true;
          rider.position.copy(p);
          rider.position.y += 0.22;
          rider.lookAt(p.clone().add(tangent));
          rider.rotateZ(ride.lean * 0.45);
          if (viewRef.current === 'first') {
            const camPos = p.clone().addScaledVector(tangent, 0.4);
            camPos.y += 1.05;
            camera.position.copy(camPos);
            camera.lookAt(p.clone().addScaledVector(tangent, 14));
          } else {
            const camPos = p.clone().addScaledVector(tangent, -6.5);
            camPos.y += 3.1;
            camera.position.lerp(camPos, 0.35);
            camera.lookAt(p.clone().addScaledVector(tangent, 9));
          }
          camera.rotateZ(ride.lean * 0.22);
          // Spray kicks up behind the mat, harder with speed + lean.
          spray.visible = ride.speed > 7;
          if (spray.visible) {
            const arr = spray.geometry.attributes.position.array;
            for (let i = 0; i < 90; i++) {
              if (!sprayVel[i] || arr[i * 3 + 1] < p.y - 1.5) {
                arr[i * 3] = p.x + (Math.random() - 0.5) * 0.9;
                arr[i * 3 + 1] = p.y + 0.25;
                arr[i * 3 + 2] = p.z + (Math.random() - 0.5) * 0.9;
                sprayVel[i] = [
                  -tangent.x * ride.speed * 0.32 + (Math.random() - 0.5) * 3 + ride.lean * 2.4,
                  2 + Math.random() * 3.2,
                  -tangent.z * ride.speed * 0.32 + (Math.random() - 0.5) * 3,
                ];
              }
              sprayVel[i][1] -= 11 * dt;
              arr[i * 3] += sprayVel[i][0] * dt;
              arr[i * 3 + 1] += sprayVel[i][1] * dt;
              arr[i * 3 + 2] += sprayVel[i][2] * dt;
            }
            spray.geometry.attributes.position.needsUpdate = true;
          }
          if (now - hudAt > 120) {
            hudAt = now;
            setHud({
              speedKmh: Math.round(ride.speed * 3.6),
              leftM: Math.max(0, Math.round(curveLen * (1 - ride.t))),
              progress: ride.t,
              timeS: ride.timeS,
            });
          }
        }
      }

      if (splashAt > 0) {
        // Real water: gravity, air drag, droplets die when they
        // land back on the pool surface; mist settles slowly.
        const age = (now - splashAt) / 1000;
        let alive = 0;
        splashLayers.forEach((layer, li) => {
          const arr = layer.points.geometry.attributes.position.array;
          const drag = li === 2 ? 1.6 : 0.55; // mist hangs in the air
          const grav = li === 2 ? 2.6 : 9.81;
          for (let i = 0; i < layer.vel.length; i++) {
            if (layer.life[i] <= 0) continue;
            layer.life[i] -= dt;
            const v = layer.vel[i];
            v[1] -= grav * dt;
            const dk = Math.max(0, 1 - drag * dt);
            v[0] *= dk; v[1] *= dk; v[2] *= dk;
            arr[i * 3] += v[0] * dt;
            arr[i * 3 + 1] += v[1] * dt;
            arr[i * 3 + 2] += v[2] * dt;
            if (arr[i * 3 + 1] <= 1.02 && v[1] < 0) layer.life[i] = 0; // landed
            if (layer.life[i] <= 0) arr[i * 3 + 1] = -50;
            else alive += 1;
          }
          layer.points.geometry.attributes.position.needsUpdate = true;
          layer.points.material.opacity = Math.max(0, 0.95 - age * 0.28);
          if (age > 3.8) layer.points.visible = false;
        });
        // Foam rings spread across the pool and fade; the second
        // ring chases the first like a real ripple train.
        foamRings.forEach((ring, ri) => {
          const ra = age - ri * 0.45;
          if (ra <= 0 || ra > 3.2) { ring.visible = ra > 0 && ra <= 3.2; return; }
          ring.visible = true;
          const rr = 0.8 + (splashFoamR - 0.8) * (1 - Math.pow(1 - ra / 3.2, 2));
          ring.scale.set(rr, rr, 1);
          ring.material.opacity = 0.75 * (1 - ra / 3.2);
          if (ring.material.map) ring.material.map.offset.x -= dt * 0.6;
        });
        // Rider bobs in the pool while the splash settles.
        rider.visible = true;
        rider.position.y = 0.95 + Math.sin(age * 5.2) * 0.09 * Math.max(0, 1 - age / 3);
        rider.rotation.z = Math.sin(age * 3.1) * 0.06 * Math.max(0, 1 - age / 3);
        if (age > 3.8 && alive === 0) {
          splashAt = -1;
          for (const ring of foamRings) ring.visible = false;
        }
      }

      if (!ride.sliding) {
        // Idle orbit framing the whole ride, scaled to the distance.
        const t = now * 0.00016;
        const orbitR = d.radiusM * 2.5;
        camera.position.set(Math.sin(t) * orbitR, d.towerM * 0.72 + 6, -d.radiusM * 0.5 + Math.cos(t) * orbitR);
        camera.lookAt(0, d.towerM * 0.34, -d.radiusM * 0.55);
        if (splashAt < 0) rider.visible = false;
        spray.visible = false;
      }

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (obj.material.map && obj.material.map.isCanvasTexture) obj.material.map.dispose();
          obj.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, [distanceId, themeId, night]);

  const orbRow = {
    display: 'flex', gap: 10, justifyContent: 'center', alignItems: 'center',
    flexWrap: 'wrap', pointerEvents: 'none',
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', height: '100dvh', overflow: 'hidden', background: '#0a2a44', touchAction: 'none' }}>
      {/* Info strip across the top — never covers the ride. */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 5, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, padding: '10px 12px', pointerEvents: 'none' }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ color: '#f8fafc', fontWeight: 800, fontSize: 18, textShadow: '0 1px 6px rgba(0,0,0,0.7)' }}>🌊 WATER SLIDE</div>
          <div style={{ color: theme.accent, fontWeight: 700, fontSize: 13, textShadow: '0 1px 6px rgba(0,0,0,0.7)' }}>
            {distance.name} · {lengthM} m · {theme.name} wraps
          </div>
          {sliding && (
            <div style={{ marginTop: 6, color: '#e0f2fe', fontWeight: 700, fontSize: 14, textShadow: '0 1px 6px rgba(0,0,0,0.7)' }}>
              {hud.speedKmh} km/h · {hud.leftM} m to splash · {formatRideTime(hud.timeS)}
              <div style={{ marginTop: 4, width: 180, height: 8, borderRadius: 999, background: 'rgba(255,255,255,0.25)', overflow: 'hidden' }}>
                <div style={{ width: `${Math.round(hud.progress * 100)}%`, height: '100%', borderRadius: 999, background: theme.accent }} />
              </div>
            </div>
          )}
        </div>
        <OrbButton fn="leave" href="/" accent="#94a3b8" ariaLabel="Leave" style={{ pointerEvents: 'auto' }}>
          <OrbLabel>LEAVE</OrbLabel>
        </OrbButton>
      </div>

      {info && !sliding && (
        <div style={{ position: 'absolute', top: 76, left: '50%', transform: 'translateX(-50%)', zIndex: 6, width: 'min(92vw, 420px)', borderRadius: 20, overflow: 'hidden', backgroundImage: `url(${SLIDE_WRAPS.pickerPanel})`, backgroundSize: 'cover', backgroundPosition: 'center', boxShadow: '0 12px 40px rgba(0,0,0,0.55)' }}>
          <div style={{ background: 'rgba(4,24,42,0.82)', color: '#e0f2fe', padding: '14px 18px', fontSize: 14, lineHeight: 1.55 }}>
            Pick a distance — 90 m Sprint up to the 4,800 m Quadruple Olympus — then tap SLIDE.
            Drag sideways (or arrow keys) to lean into the turns and keep your speed.
            Every theme graphic is on the selector: tap Olympus, Jungle, Neon, Ice,
            Volcano or Mars. NIGHT turns the lights down and every graphic glows.
            VIEW swaps chase camera and first-person. Your best time is kept per distance.
          </div>
        </div>
      )}

      {finished && !sliding && (
        <div style={{ position: 'absolute', top: '34%', left: '50%', transform: 'translateX(-50%)', zIndex: 6, textAlign: 'center', background: 'rgba(4,24,42,0.85)', border: `2px solid ${theme.accent}`, borderRadius: 999, padding: '14px 34px', color: '#f8fafc' }}>
          <div style={{ fontWeight: 800, fontSize: 20 }}>💦 SPLASHDOWN!</div>
          <div style={{ fontSize: 14, marginTop: 2 }}>
            {finished.lengthM} m in {formatRideTime(finished.timeS)} · best {formatRideTime(finished.bestS)}
          </div>
        </div>
      )}

      {/* Controls across the bottom: circle orbs only. */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 5, padding: '10px 10px calc(12px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={orbRow} aria-label="Slide distance options">
          {SLIDE_DISTANCES.map((d) => (
            <OrbButton
              key={d.id}
              size={50}
              accent={theme.accent}
              active={d.id === distanceId}
              disabled={sliding}
              ariaLabel={`${d.name} slide, ${approxLengthM(d)} metres`}
              title={`${d.name} · ${approxLengthM(d)} m`}
              onClick={() => setDistanceId(d.id)}
              style={{ pointerEvents: 'auto' }}
            >
              <OrbLabel>{distanceOrbLabel(d.targetM)}</OrbLabel>
              <OrbLabel>m</OrbLabel>
            </OrbButton>
          ))}
        </div>
        {/* Theme selector wears ALL the graphics (Merlin, Dec 24
            2026): every theme orb carries its own flume wrap, so
            the whole set is on the selector — tap the look you
            want, no cycling. At night the selector graphics glow
            with the rest of the world. */}
        <div style={orbRow} aria-label="Slide wrap themes">
          {SLIDE_THEMES.map((t) => (
            <OrbButton
              key={t.id}
              size={50}
              accent={t.accent}
              art={t.flume}
              active={t.id === themeId}
              disabled={sliding}
              ariaLabel={`Wrap theme ${t.name}`}
              title={`Theme: ${t.name}`}
              onClick={() => setThemeId(t.id)}
              style={{
                pointerEvents: 'auto',
                ...(night ? { filter: 'brightness(1.45)', boxShadow: `0 0 14px ${t.accent}, 0 0 30px ${t.accent}` } : null),
              }}
            >
              <OrbLabel>{t.name === 'Olympus' ? 'OLYM' : t.name === 'Volcano' ? 'VOLC' : t.name.toUpperCase()}</OrbLabel>
            </OrbButton>
          ))}
        </div>
        <div style={orbRow}>
          <OrbButton
            size={58}
            accent={night ? '#fde68a' : theme.accent}
            active={night}
            ariaLabel={night ? 'Night mode on. Tap for day' : 'Night mode off. Tap for night, all graphics glow'}
            title={night ? 'Day' : 'Night — all graphics glow'}
            onClick={() => setNight(!night)}
            style={{ pointerEvents: 'auto' }}
          >
            <OrbLabel>{night ? 'DAY' : 'NIGHT'}</OrbLabel>
          </OrbButton>
          <OrbButton
            size={58}
            accent={theme.accent}
            ariaLabel={view === 'chase' ? 'Switch to first-person view' : 'Switch to chase view'}
            title={view === 'chase' ? 'First-person' : 'Chase camera'}
            onClick={() => setView(view === 'chase' ? 'first' : 'chase')}
            style={{ pointerEvents: 'auto' }}
          >
            <OrbLabel>{view === 'chase' ? '1ST' : 'CHASE'}</OrbLabel>
            <OrbLabel>VIEW</OrbLabel>
          </OrbButton>
          {sliding ? (
            <OrbButton
              size={76}
              accent="#f87171"
              ariaLabel="Stop the slide"
              title="Stop"
              onClick={stopSlide}
              style={{ pointerEvents: 'auto' }}
            >
              <OrbLabel>STOP</OrbLabel>
            </OrbButton>
          ) : (
            <OrbButton
              size={76}
              accent={theme.accent}
              active
              ariaLabel={`Slide the ${distance.name}, ${lengthM} metres`}
              title="Slide"
              onClick={startSlide}
              style={{ pointerEvents: 'auto' }}
            >
              <OrbLabel>SLIDE</OrbLabel>
            </OrbButton>
          )}
          <OrbButton
            size={58}
            accent={theme.accent}
            active={info}
            ariaLabel="How the water slide works"
            title="Info"
            onClick={() => setInfo(!info)}
            style={{ pointerEvents: 'auto' }}
          >
            <OrbLabel>INFO</OrbLabel>
          </OrbButton>
        </div>
      </div>
    </div>
  );
}
