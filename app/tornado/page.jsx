// app/tornado/page.jsx — Tornado, converted to a 3D world.
//
// Merlin, Dec 23 2026: "Convert this to a 3d world. Users ride speed
// bikes and avoid tornados. Getting sucked up into a tornado initiates
// our transportation system and they get sent to a random world."
//
// Storm plains under a wrapped storm sky, five roaming tornado funnels
// with debris, the Earth 2 speed bike (GLB, procedural fallback), chase
// camera, circle-orb controls, info strip across the top, fullscreen on
// RIDE. Every surface texture-wrapped, mirrored in every edge. Capture
// spirals the bike up the funnel, then the house transportation system
// takes over: PortalSuckOverlay → PortalEnterOverlay vortex ride → a
// random world from the realm register.

'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import PortalSuckOverlay from '@/components/concourse/PortalSuckOverlay';
import PortalEnterOverlay from '@/components/portal/PortalEnterOverlay';
import * as THREE from 'three';
import {
  WORLD_R, TORNADO_WRAPS, mulberry32, createTornadoes, stepTornado,
  createBike, stepBike, windOnBike, pickRandomWorld, NEAR_MISS_R, PULL_R,
} from '@/lib/tornado/game';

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
function wrapMat(file, rx = 1, ry = 1, opts = {}) {
  const tex = loadWrap(file).clone();
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.05, ...opts });
}
// Funnel wrap: spiral storm bands painted once, mirrored repeat.
function funnelMat() {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#3a4152'; ctx.fillRect(0, 0, 256, 256);
  for (let i = -4; i < 12; i++) {
    ctx.strokeStyle = i % 2 ? 'rgba(190,200,220,0.55)' : 'rgba(20,24,36,0.6)';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(-20, i * 32);
    ctx.lineTo(276, i * 32 - 90);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map: tex, transparent: true, opacity: 0.82, roughness: 0.9,
    side: THREE.DoubleSide, depthWrite: false,
  });
}

export default function TornadoPage() {
  const router = useRouter();
  const containerRef = useRef(null);
  const [riding, setRiding] = useState(false);
  const [info, setInfo] = useState(false);
  const [hud, setHud] = useState({ kmh: 0, timeS: 0, near: 0, warn: 0 });
  const [best, setBest] = useState(0);
  const [sucking, setSucking] = useState(null); // {program, rect}
  const [entering, setEntering] = useState(null);
  const inputRef = useRef({ throttle: 0, steer: 0, boost: false });
  const stateRef = useRef({ mode: 'menu', timeS: 0, near: 0, captureT: 0, dest: null });
  const routerRef = useRef(router);
  routerRef.current = router;

  useEffect(() => {
    document.title = 'Tornado';
    try { setBest(Number(localStorage.getItem('tornado-best-s')) || 0); } catch { /* private mode */ }
  }, []);

  const startRide = () => {
    stateRef.current = { mode: 'ride', timeS: 0, near: 0, captureT: 0, dest: null, reset: true };
    setRiding(true);
    const el = containerRef.current;
    if (el && el.requestFullscreen && !document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    }
  };

  // Keyboard: arrows/WASD ride, Shift boost.
  useEffect(() => {
    const keys = new Set();
    const apply = () => {
      inputRef.current.throttle = (keys.has('ArrowUp') || keys.has('w') ? 1 : 0)
        + (keys.has('ArrowDown') || keys.has('s') ? -1 : 0);
      inputRef.current.steer = (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0)
        + (keys.has('ArrowRight') || keys.has('d') ? -1 : 0);
      inputRef.current.boost = keys.has('Shift');
    };
    const down = (e) => { keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key); apply(); };
    const up = (e) => { keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key); apply(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x232a3a, 140, 720);
    const camera = new THREE.PerspectiveCamera(62, container.clientWidth / container.clientHeight, 0.1, 1600);
    scene.add(new THREE.HemisphereLight(0xbcc8e8, 0x2a2f22, 0.95));
    const sun = new THREE.DirectionalLight(0xdfe8ff, 1.5);
    sun.position.set(120, 220, 60);
    scene.add(sun);

    // Wrapped storm sky dome + plains + ring road.
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(900, 24, 16),
      wrapMat(TORNADO_WRAPS.sky, 4, 2, { side: THREE.BackSide, roughness: 1 }),
    );
    scene.add(sky);
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(WORLD_R + 260, 48),
      wrapMat(TORNADO_WRAPS.ground, 90, 90),
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);
    const road = new THREE.Mesh(
      new THREE.RingGeometry(88, 104, 72),
      wrapMat(TORNADO_WRAPS.road, 40, 2),
    );
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.06;
    scene.add(road);

    const rng = mulberry32(20261223);
    // Barns, trees, rocks, hay bales — all wrapped.
    const barnMat = wrapMat(TORNADO_WRAPS.barn, 2, 1);
    const roofMat = wrapMat(TORNADO_WRAPS.roof, 2, 1);
    const treeMat = wrapMat(TORNADO_WRAPS.tree, 1, 2, { color: 0x7fae5a });
    const rockMat = wrapMat(TORNADO_WRAPS.rock, 1, 1);
    for (let i = 0; i < 7; i++) {
      const a = rng() * Math.PI * 2; const d = 150 + rng() * 230;
      const barn = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(14, 8, 10), barnMat);
      body.position.y = 4;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(9.5, 5, 4), roofMat);
      roof.position.y = 10.5; roof.rotation.y = Math.PI / 4; roof.scale.z = 0.72;
      barn.add(body, roof);
      barn.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
      barn.rotation.y = rng() * Math.PI;
      scene.add(barn);
    }
    for (let i = 0; i < 90; i++) {
      const a = rng() * Math.PI * 2; const d = 40 + rng() * (WORLD_R - 30);
      const x = Math.cos(a) * d; const z = Math.sin(a) * d;
      if (Math.abs(d - 96) < 16) continue; // keep the ring road clear
      if (rng() > 0.35) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 3.4, 6), barnMat);
        trunk.position.set(x, 1.7, z);
        const crown = new THREE.Mesh(new THREE.ConeGeometry(2.6, 7, 8), treeMat);
        crown.position.set(x, 6.6, z);
        scene.add(trunk, crown);
      } else {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1 + rng() * 2.2), rockMat);
        rock.position.set(x, 0.8, z);
        rock.rotation.set(rng() * 3, rng() * 3, rng() * 3);
        scene.add(rock);
      }
    }

    // Tornado funnels: wrapped spiral cone + dust skirt + debris points.
    const tornadoes = createTornadoes(rng);
    const fMat = funnelMat();
    const debrisMat = wrapMat(TORNADO_WRAPS.debris, 1, 1);
    const funnelGroups = tornadoes.map((t) => {
      const g = new THREE.Group();
      const funnel = new THREE.Mesh(
        new THREE.CylinderGeometry(26, 3.2, t.height, 20, 8, true), fMat,
      );
      funnel.position.y = t.height / 2;
      const skirt = new THREE.Mesh(
        new THREE.CylinderGeometry(15, 19, 7, 20, 1, true),
        wrapMat(TORNADO_WRAPS.rock, 6, 1, { transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }),
      );
      skirt.position.y = 3.5;
      const cloud = new THREE.Mesh(
        new THREE.SphereGeometry(34, 16, 10),
        wrapMat(TORNADO_WRAPS.sky, 3, 1, { color: 0x8a94ac }),
      );
      cloud.scale.y = 0.32;
      cloud.position.y = t.height + 4;
      const debris = new THREE.Group();
      for (let i = 0; i < 26; i++) {
        const bit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.25, 1.4), debrisMat);
        const h = rng() * t.height * 0.75;
        const r = 4 + (h / t.height) * 20;
        bit.userData = { h, r, a: rng() * Math.PI * 2, spin: 2.4 + rng() * 2 };
        debris.add(bit);
      }
      g.add(funnel, skirt, cloud, debris);
      g.position.set(t.x, 0, t.z);
      scene.add(g);
      return { g, funnel, skirt, debris };
    });

    // Speed bike: Earth 2 GLB, procedural wrapped fallback underneath.
    const bikeGroup = new THREE.Group();
    const fallback = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 2.5), wrapMat(TORNADO_WRAPS.bike, 1, 2));
    hull.position.y = 0.62;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.1, 8), wrapMat(TORNADO_WRAPS.bike, 1, 1));
    nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.62, -1.7);
    const riderBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.75, 4, 8), wrapMat(TORNADO_WRAPS.rider, 1, 2));
    riderBody.position.set(0, 1.35, 0.25); riderBody.rotation.x = 0.5;
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), wrapMat(TORNADO_WRAPS.roof, 1, 1));
    helmet.position.set(0, 1.95, -0.15);
    fallback.add(hull, nose, riderBody, helmet);
    for (const z of [-1.05, 1.05]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.13, 8, 18), wrapMat(TORNADO_WRAPS.rock, 3, 1));
      wheel.position.set(0, 0.42, z);
      fallback.add(wheel);
    }
    bikeGroup.add(fallback);
    scene.add(bikeGroup);
    let glbLoaded = false;
    import('three/examples/jsm/loaders/GLTFLoader.js').then(async ({ GLTFLoader }) => {
      const loader = new GLTFLoader();
      try {
        const { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
        loader.setMeshoptDecoder(MeshoptDecoder);
      } catch { /* uncompressed GLB still loads */ }
      loader.load('/models/earth2/speed-bike.glb', (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const scale = 2.9 / Math.max(size.x, size.z, 0.01);
        model.scale.setScalar(scale);
        const box2 = new THREE.Box3().setFromObject(model);
        model.position.y = -box2.min.y;
        bikeGroup.add(model);
        fallback.visible = false;
        glbLoaded = true;
      }, undefined, () => { /* fallback bike stays */ });
    }).catch(() => { /* fallback bike stays */ });

    const bike = createBike();
    let raf = 0;
    let last = performance.now();
    let timeS = 0;
    let hudAt = 0;
    const camPos = new THREE.Vector3(0, 8, 84);

    const animate = (now) => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      timeS += dt;
      const st = stateRef.current;
      if (st.reset) {
        Object.assign(bike, createBike());
        st.reset = false;
      }
      for (let i = 0; i < tornadoes.length; i++) {
        const t = tornadoes[i];
        stepTornado(t, dt, timeS);
        const fg = funnelGroups[i];
        fg.g.position.set(t.x, 0, t.z);
        fg.funnel.rotation.y += dt * 5.2;
        fg.skirt.rotation.y -= dt * 3.4;
        fg.funnel.position.x = Math.sin(timeS * 1.3 + t.phase) * 2.2;
        for (const bit of fg.debris.children) {
          bit.userData.a += bit.userData.spin * dt;
          bit.position.set(
            Math.cos(bit.userData.a) * bit.userData.r,
            bit.userData.h + Math.sin(timeS * 2 + bit.userData.a) * 1.5,
            Math.sin(bit.userData.a) * bit.userData.r,
          );
          bit.rotation.y = -bit.userData.a;
          bit.rotation.z += dt * 3;
        }
      }

      if (st.mode === 'ride') {
        st.timeS += dt;
        stepBike(bike, inputRef.current, dt);
        const wind = windOnBike(bike, tornadoes, dt);
        for (const t of tornadoes) {
          const d = Math.hypot(t.x - bike.x, t.z - bike.z);
          if (d < NEAR_MISS_R && t.nearMissArmed && bike.speed > 8) {
            st.near += 1; t.nearMissArmed = false;
          }
          if (d > NEAR_MISS_R + 26) t.nearMissArmed = true;
        }
        if (wind.captured) {
          st.mode = 'capture';
          st.captureT = 0;
          st.captureFrom = { x: bike.x, z: bike.z, heading: bike.heading };
          st.funnel = wind.captured;
          st.dest = pickRandomWorld();
          try {
            const prev = Number(localStorage.getItem('tornado-best-s')) || 0;
            if (st.timeS > prev) {
              localStorage.setItem('tornado-best-s', String(Math.floor(st.timeS)));
              setBest(Math.floor(st.timeS));
            }
          } catch { /* private mode */ }
        }
        if (now - hudAt > 120) {
          hudAt = now;
          setHud({
            kmh: Math.round(bike.speed * 3.6),
            timeS: Math.floor(st.timeS),
            near: st.near,
            warn: wind.nearest < PULL_R ? Math.max(0, Math.round(wind.nearest)) : 0,
          });
        }
      }

      if (st.mode === 'capture') {
        st.captureT += dt;
        const f = Math.min(1, st.captureT / 3.2);
        const ang = st.captureFrom.heading + f * Math.PI * 7;
        const r = 11 * (1 - f) + 2.5;
        bike.x = st.funnel.x + Math.cos(ang) * r;
        bike.z = st.funnel.z + Math.sin(ang) * r;
        bikeGroup.position.set(bike.x, f * f * (st.funnel.height * 0.82), bike.z);
        bikeGroup.rotation.y = -ang;
        bikeGroup.rotation.z = f * 0.9;
        if (f >= 1 && st.mode === 'capture') {
          st.mode = 'transport';
          const rect = container.getBoundingClientRect();
          setSucking({
            program: st.dest,
            rect: { left: rect.left + rect.width / 2 - 60, top: rect.top + rect.height / 2 - 60, width: 120, height: 120 },
          });
        }
      } else {
        bikeGroup.position.set(bike.x, 0, bike.z);
        bikeGroup.rotation.y = -bike.heading - Math.PI / 2;
        bikeGroup.rotation.z = bike.lean * 0.55;
      }

      // Chase camera (menu: slow orbit of the plains).
      let target;
      if (st.mode === 'menu') {
        target = new THREE.Vector3(Math.cos(timeS * 0.05) * 150, 42, Math.sin(timeS * 0.05) * 150);
        camera.position.lerp(target, Math.min(1, dt * 1.5));
        camera.lookAt(0, 18, 0);
      } else {
        const back = 11 + bike.speed * 0.16;
        target = new THREE.Vector3(
          bike.x - Math.cos(bike.heading) * back,
          bikeGroup.position.y + 4.6,
          bike.z - Math.sin(bike.heading) * back,
        );
        camPos.lerp(target, Math.min(1, dt * 4.5));
        camera.position.copy(camPos);
        camera.lookAt(bike.x, bikeGroup.position.y + 1.6, bike.z);
      }
      sky.rotation.y += dt * 0.004;
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    const onResize = () => {
      const w = container.clientWidth; const h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
      void glbLoaded;
    };
  }, []);

  const hold = (patch) => ({
    onPointerDown: (e) => { e.preventDefault(); Object.assign(inputRef.current, patch); },
    onPointerUp: () => { inputRef.current.throttle = 0; inputRef.current.steer = 0; inputRef.current.boost = false; },
    onPointerLeave: () => { inputRef.current.throttle = 0; inputRef.current.steer = 0; inputRef.current.boost = false; },
    onPointerCancel: () => { inputRef.current.throttle = 0; inputRef.current.steer = 0; inputRef.current.boost = false; },
  });

  return (
    <div ref={containerRef} style={styles.root}>
      <div style={styles.topStrip}>
        <OrbButton ariaLabel="Leave Tornado" href="/hub" size={52}><OrbLabel>LEAVE</OrbLabel></OrbButton>
        <div style={styles.pill}>
          {riding
            ? `${hud.kmh} km/h · ${hud.timeS}s survived · ${hud.near} near misses${hud.warn ? ` · ⚠ TORNADO ${hud.warn} m` : ''}`
            : `TORNADO — speed bikes vs the storm${best ? ` · best ${best}s` : ''}`}
        </div>
        <OrbButton ariaLabel="How Tornado works" size={52} onClick={() => setInfo(!info)}><OrbLabel>INFO</OrbLabel></OrbButton>
      </div>
      {info && (
        <div style={styles.info}>
          Ride the speed bike and dodge the five roaming tornadoes. The wind drags
          you in close — get sucked up the funnel and our transportation system
          sends you to a random world. Survive as long as you can; near misses count.
          Steer ◀ ▶, GAS, BRAKE, BOOST — or arrow keys / WASD + Shift.
        </div>
      )}
      {!riding && (
        <div style={styles.menu}>
          <div style={styles.title}>TORNADO</div>
          <div style={styles.sub}>Outride the storm. Get caught, get sent somewhere random.</div>
          <OrbButton ariaLabel="Start riding" size={92} onClick={startRide}><OrbLabel>RIDE</OrbLabel></OrbButton>
        </div>
      )}
      {riding && (
        <div style={styles.bottomRow}>
          <OrbButton ariaLabel="Steer left" size={64} {...hold({ steer: 1 })}><OrbLabel>◀</OrbLabel></OrbButton>
          <OrbButton ariaLabel="Brake" size={64} {...hold({ throttle: -1 })}><OrbLabel>BRAKE</OrbLabel></OrbButton>
          <OrbButton ariaLabel="Boost" size={64} {...hold({ boost: true, throttle: 1 })}><OrbLabel>BOOST</OrbLabel></OrbButton>
          <OrbButton ariaLabel="Gas" size={72} {...hold({ throttle: 1 })}><OrbLabel>GAS</OrbLabel></OrbButton>
          <OrbButton ariaLabel="Steer right" size={64} {...hold({ steer: -1 })}><OrbLabel>▶</OrbLabel></OrbButton>
        </div>
      )}
      {sucking && (
        <PortalSuckOverlay
          program={sucking.program}
          fromRect={sucking.rect}
          onDone={() => { setEntering(sucking.program); setSucking(null); }}
          onCancel={() => { setSucking(null); stateRef.current.mode = 'menu'; setRiding(false); }}
        />
      )}
      {entering && (
        <PortalEnterOverlay
          program={entering}
          onDone={() => { routerRef.current.push(`/${entering.key}`); }}
        />
      )}
    </div>
  );
}

const styles = {
  root: { position: 'fixed', inset: 0, background: '#141926', overflow: 'hidden', fontFamily: 'ui-monospace, Menlo, monospace' },
  topStrip: {
    position: 'absolute', top: 'calc(10px + env(safe-area-inset-top))', left: 10, right: 10,
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, zIndex: 5,
  },
  pill: {
    color: '#e8ecf6', background: 'rgba(10,14,24,0.72)', border: '1px solid rgba(160,180,230,0.35)',
    borderRadius: 999, padding: '8px 16px', fontSize: 13, letterSpacing: 1, textAlign: 'center',
    maxWidth: 'calc(100vw - 150px)',
  },
  info: {
    position: 'absolute', top: 76, left: '50%', transform: 'translateX(-50%)', zIndex: 6,
    width: 'min(520px, calc(100vw - 32px))', color: '#e8ecf6', background: 'rgba(10,14,24,0.88)',
    border: '1px solid rgba(160,180,230,0.35)', borderRadius: 14, padding: 14, fontSize: 13, lineHeight: 1.55,
  },
  menu: {
    position: 'absolute', inset: 0, zIndex: 4, display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center', gap: 16,
  },
  title: { color: '#e8ecf6', fontSize: 'clamp(2.4rem,9vw,4.2rem)', letterSpacing: 14, fontWeight: 'bold', textShadow: '0 0 30px rgba(90,120,220,0.8)' },
  sub: { color: '#b9c4de', fontSize: 14, letterSpacing: 2, textAlign: 'center', padding: '0 20px' },
  bottomRow: {
    position: 'absolute', bottom: 'calc(14px + env(safe-area-inset-bottom))', left: 0, right: 0,
    display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 12, zIndex: 5,
  },
};
