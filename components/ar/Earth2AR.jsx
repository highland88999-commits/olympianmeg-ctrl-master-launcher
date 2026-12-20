'use client';
// components/ar/Earth2AR.jsx — ACTUAL Earth 2 in AR (Merlin Dec 20
// 2026: "actual earth 2 renderable in ar, not the bubbly dinosaur").
// The real 1,400 m world — heightAt/groundColorAt terrain, parcel
// grid, worldPlants/worldCreatures placements, real GLB models —
// scaled to a room tabletop over the camera. Tap terrain selects
// the real parcel. Honest: iOS has no WebXR/SLAM pinning, so the
// world hangs at a fixed place in view (orientation/drag look);
// camera denied = plain sky, world still renders. LOD caps GLBs.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import {
  heightAt, groundColorAt, parcelAtWorld, parcelWorldRect, biomeForParcel,
  worldPlants, worldCreatures, WORLD_HALF_M, WORLD_CELL_M, WATER_Y,
} from '@/lib/earth2/world';
import { EARTH2_MODEL_BY_SLUG } from '@/lib/earth2/models';
import {
  EARTH2_AR_SIZES_M, earth2ArScale, earth2ArLod, earth2ArSample,
} from '@/lib/ar/earth2-ar';
import AROrb from '@/components/ar/AROrb';

const ACCENT = '#7ee787';
function Orb({ label, icon, onClick, href }) {
  const inner = (
    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, flex: '0 0 auto' }}>
      <span style={{
        width: 56, height: 56, borderRadius: '50%', border: `2px solid ${ACCENT}`,
        background: 'rgba(8,20,12,0.78)', color: '#fff', fontSize: 19,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>{icon}</span>
      <span style={{ fontSize: 9, letterSpacing: 1, color: '#fff', textShadow: '0 1px 3px #000' }}>{label}</span>
    </span>
  );
  if (href) return <Link href={href} aria-label={label} style={{ textDecoration: 'none' }}>{inner}</Link>;
  return <button type="button" aria-label={label} onClick={onClick}
    style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>{inner}</button>;
}

export default function Earth2AR() {
  const mountRef = useRef(null);
  const videoRef = useRef(null);
  const st = useRef({
    yaw: 0.6, pitch: -0.42, motion: false, world: null, marker: null,
    terrain: null, camera: null, sizeIdx: 1, rotY: 0, placeMode: false,
    anchor: new THREE.Vector3(0, -0.55, -2.9), quality: 'low',
  });
  const [camOn, setCamOn] = useState(false);
  const [note, setNote] = useState('Actual Earth 2 — whole world on your table. Tap the AR orb for camera, drag to look, tap land to pick a parcel.');
  const [infoOn, setInfoOn] = useState(true);
  const [parcel, setParcel] = useState(null);
  const [sizeIdx, setSizeIdx] = useState(1);
  const [quality, setQuality] = useState('low');
  const [placeMode, setPlaceMode] = useState(false);

  useEffect(() => {
    if (!infoOn) return undefined;
    const t = setTimeout(() => setInfoOn(false), 7000);
    return () => clearTimeout(t);
  }, [infoOn]);
  const say = (m) => { setNote(m); setInfoOn(true); };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } }, audio: false,
      });
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      setCamOn(true); say('Camera on. Earth 2 sits in your room — tap land to pick a parcel, PLACE then tap floor to move the world.');
    } catch {
      setCamOn(false);
      say('Camera off or blocked — Earth 2 on plain sky instead. Nothing is faked.');
    }
  };
  const stopCamera = () => {
    const v = videoRef.current;
    if (v && v.srcObject) { v.srcObject.getTracks().forEach((t) => t.stop()); v.srcObject = null; }
    setCamOn(false); say('AR off — plain sky. Tap the AR orb to turn your room back on.');
  };
  const startMotion = async () => {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined'
        && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') { say('Motion not allowed — drag to look around instead.'); return; }
      }
      st.current.motion = true; say('Motion on. Turn your phone to look around Earth 2.');
    } catch { say('Motion not available here — drag to look around.'); }
  };

  useEffect(() => {
    const mount = mountRef.current; if (!mount) return undefined;
    let cancelled = false;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(62, mount.clientWidth / mount.clientHeight, 0.05, 80);
    st.current.camera = camera;
    scene.add(new THREE.AmbientLight(0xffffff, 0.95));
    const sun = new THREE.DirectionalLight(0xfff2d8, 1.8); sun.position.set(3, 6, 2); scene.add(sun);
    // Sky dome for camera-off (hidden visually by video when on).
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(30, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0x87b8d8, side: THREE.BackSide, transparent: true, opacity: 0.55 }),
    );
    scene.add(sky);

    const lod = earth2ArLod(st.current.quality);
    const world = new THREE.Group(); // Earth 2 world metres inside
    st.current.world = world;
    scene.add(world);
    const applyTransform = () => {
      const k = earth2ArScale(EARTH2_AR_SIZES_M[st.current.sizeIdx]);
      world.scale.setScalar(k);
      world.rotation.y = st.current.rotY;
      world.position.copy(st.current.anchor);
    };
    st.current.applyTransform = applyTransform;

    // Real terrain: heightAt + groundColorAt, vertex colours.
    const seg = lod.terrainSeg; const size = WORLD_HALF_M * 2;
    const geo = new THREE.PlaneGeometry(size, size, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cTmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); const z = pos.getZ(i);
      pos.setY(i, heightAt(x, z));
      const c = groundColorAt(x, z);
      if (Array.isArray(c)) cTmp.setRGB(c[0], c[1], c[2]);
      else if (c && typeof c === 'object') cTmp.setRGB(c.r ?? 0.2, c.g ?? 0.45, c.b ?? 0.2);
      else cTmp.set(c || '#2d6a3a');
      colors[i * 3] = cTmp.r; colors[i * 3 + 1] = cTmp.g; colors[i * 3 + 2] = cTmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    terrain.name = 'earth2-ar-terrain';
    world.add(terrain); st.current.terrain = terrain;
    // Water plane at the real waterline.
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshStandardMaterial({ color: 0x14608c, transparent: true, opacity: 0.72, roughness: 0.15 }),
    );
    water.rotation.x = -Math.PI / 2; water.position.y = WATER_Y + 0.15;
    world.add(water);
    // Parcel grid lines every real 28 m parcel.
    const linePts = [];
    for (let v = -WORLD_HALF_M; v <= WORLD_HALF_M; v += WORLD_CELL_M) {
      linePts.push(v, 0, -WORLD_HALF_M, v, 0, WORLD_HALF_M, -WORLD_HALF_M, 0, v, WORLD_HALF_M, 0, v);
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(linePts), 3));
    const grid = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({
      color: 0xffe9a8, transparent: true, opacity: 0.28, depthTest: false,
    }));
    grid.position.y = 26; // float grid readable over relief at tabletop scale
    world.add(grid);
    // Selected parcel marker.
    const marker = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD_CELL_M, WORLD_CELL_M),
      new THREE.MeshBasicMaterial({ color: 0xffd97a, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthTest: false }),
    );
    marker.rotation.x = -Math.PI / 2; marker.visible = false; marker.renderOrder = 5;
    world.add(marker); st.current.marker = marker;
    applyTransform();

    // Real GLB models at real placements (LOD sampled).
    (async () => {
      try {
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
        const { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
        const SkeletonUtils = await import('three/examples/jsm/utils/SkeletonUtils.js');
        if (cancelled) return;
        const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
        const cache = new Map();
        const load = async (slug) => {
          if (cache.has(slug)) return cache.get(slug);
          const entry = EARTH2_MODEL_BY_SLUG.get(slug);
          if (!entry || !entry.file) { cache.set(slug, null); return null; }
          try {
            const gltf = await loader.loadAsync(entry.file);
            const holder = new THREE.Group(); holder.add(gltf.scene);
            holder.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(holder);
            const sz = box.getSize(new THREE.Vector3());
            const extent = entry.scaleBasis === 'height' ? sz.y : Math.max(sz.x, sz.z);
            const k = extent > 0 ? (entry.scaleM || 6) / extent : 1;
            gltf.scene.scale.multiplyScalar(k);
            holder.updateMatrixWorld(true);
            const b2 = new THREE.Box3().setFromObject(holder);
            const ctr = b2.getCenter(new THREE.Vector3());
            gltf.scene.position.x -= ctr.x; gltf.scene.position.z -= ctr.z;
            gltf.scene.position.y -= b2.min.y;
            cache.set(slug, holder); return holder;
          } catch { cache.set(slug, null); return null; }
        };
        const place = async (recs) => {
          for (const rec of recs) {
            if (cancelled) return;
            const base = await load(rec.slug);
            if (!base || cancelled) continue;
            const clone = SkeletonUtils.clone(base);
            clone.position.set(rec.x, Math.max(heightAt(rec.x, rec.z), WATER_Y), rec.z);
            clone.rotation.y = rec.heading || 0;
            if (rec.scale) clone.scale.multiplyScalar(rec.scale);
            world.add(clone);
          }
        };
        await place(earth2ArSample(worldCreatures(), lod.creatures));
        await place(earth2ArSample(worldPlants(), lod.plants));
        // Structures/rocks: museum + castle + boulders at fixed real spots.
        await place([
          { slug: 'museum', x: -120, z: -80, heading: 0.4 },
          { slug: 'castle-transylvania', x: 180, z: -220, heading: -0.6 },
          ...earth2ArSample(worldPlants().filter((p) => p.slug === 'giant-boulder'), lod.rocks),
        ]);
      } catch { /* terrain/parcels still render; models are enhancement */ }
    })();

    const onResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener('resize', onResize);
    const onOrient = (ev) => {
      if (!st.current.motion || ev.alpha == null) return;
      st.current.yaw = -THREE.MathUtils.degToRad(ev.alpha);
      st.current.pitch = THREE.MathUtils.clamp(THREE.MathUtils.degToRad((ev.beta || 90) - 90), -1.15, 0.6);
    };
    window.addEventListener('deviceorientation', onOrient);
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = st.current.yaw; camera.rotation.x = st.current.pitch;
      renderer.render(scene, camera);
    };
    tick();
    return () => {
      cancelled = true; cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('deviceorientation', onOrient);
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
      const v = videoRef.current;
      if (v && v.srcObject) v.srcObject.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quality]);

  const drag = useRef(null);
  const onDown = (e) => { drag.current = { x: e.clientX, y: e.clientY, moved: 0, t: Date.now() }; };
  const onMove = (e) => {
    const d = drag.current; if (!d) return;
    const dx = e.clientX - d.x; const dy = e.clientY - d.y;
    d.moved += Math.abs(dx) + Math.abs(dy); d.x = e.clientX; d.y = e.clientY;
    if (d.moved > 6) {
      st.current.yaw -= dx * 0.005;
      st.current.pitch = THREE.MathUtils.clamp(st.current.pitch - dy * 0.005, -1.15, 0.6);
    }
  };
  const onUp = (e) => {
    const d = drag.current; drag.current = null;
    if (!d || d.moved > 8 || Date.now() - d.t > 450) return;
    const s = st.current; if (!s.camera || !s.terrain) return;
    const rect = mountRef.current.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    const ray = new THREE.Raycaster(); ray.setFromCamera(ndc, s.camera);
    if (s.placeMode) {
      const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.55);
      const hit = new THREE.Vector3();
      if (ray.ray.intersectPlane(floor, hit)) {
        const dist = Math.hypot(hit.x, hit.z);
        const cl = THREE.MathUtils.clamp(dist, 1.2, 4.5);
        if (dist > 0) { hit.x *= cl / dist; hit.z *= cl / dist; }
        s.anchor.set(hit.x, -0.55, hit.z);
        s.applyTransform && s.applyTransform();
        s.placeMode = false; setPlaceMode(false);
        say('Earth 2 placed there. Tap land to pick a parcel.');
      }
      return;
    }
    const hits = ray.intersectObject(s.terrain, false);
    if (!hits.length) { say('Tap the land itself to pick a parcel.'); return; }
    const local = s.world.worldToLocal(hits[0].point.clone());
    if (Math.abs(local.x) > WORLD_HALF_M || Math.abs(local.z) > WORLD_HALF_M) return;
    const p = parcelAtWorld(local.x, local.z);
    const rectW = parcelWorldRect(p);
    const cx = (rectW.minX + rectW.maxX) / 2; const cz = (rectW.minZ + rectW.maxZ) / 2;
    if (s.marker) {
      s.marker.position.set(cx, heightAt(cx, cz) + 3, cz);
      s.marker.visible = true;
    }
    const info = { id: p.id || `${p.col},${p.row}`, biome: biomeForParcel(p), x: Math.round(local.x), z: Math.round(local.z) };
    setParcel(info);
    say(`Parcel ${info.id} · ${info.biome} · world ${info.x} m, ${info.z} m.`);
  };

  const cycleSize = () => {
    const next = (sizeIdx + 1) % EARTH2_AR_SIZES_M.length;
    setSizeIdx(next); st.current.sizeIdx = next;
    st.current.applyTransform && st.current.applyTransform();
    say(`Earth 2 tabletop ${EARTH2_AR_SIZES_M[next]} m wide — whole 1,400 m world.`);
  };
  const rotate = () => {
    st.current.rotY += Math.PI / 8;
    st.current.applyTransform && st.current.applyTransform();
  };

  return (
    <main style={{
      position: 'fixed', inset: 0, overflow: 'hidden', color: '#fff',
      background: 'linear-gradient(180deg,#0b2e1a,#14532d)',
      fontFamily: 'system-ui, sans-serif', touchAction: 'none',
      WebkitUserSelect: 'none', userSelect: 'none',
    }}>
      <video ref={videoRef} playsInline muted style={{
        position: 'absolute', inset: 0, width: '100%', height: '100%',
        objectFit: 'cover', display: camOn ? 'block' : 'none',
      }} />
      <div ref={mountRef} role="application" aria-label="Earth 2 AR world"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp}
        style={{ position: 'absolute', inset: 0, touchAction: 'none' }} />
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, display: 'flex',
        alignItems: 'flex-start', gap: 8, padding: '10px 12px 0 96px', pointerEvents: 'none',
      }}>
        <div style={{ pointerEvents: 'auto' }}><Orb label="EXIT" icon="↩" href="/earth-2" /></div>
        <div style={{ flex: 1, textAlign: 'center', minWidth: 0, paddingTop: 6 }}>
          <div style={{ fontWeight: 800, letterSpacing: 2, fontSize: 17, textShadow: '0 2px 8px #000' }}>EARTH 2 AR</div>
          <div style={{ fontSize: 12, opacity: 0.92, textShadow: '0 1px 4px #000' }}>
            Actual Earth 2 — terrain, parcels, dinosaurs, in your room.
          </div>
        </div>
        <div style={{ width: 56, flex: '0 0 auto' }} />
      </div>
      {infoOn && (
        <div style={{
          position: 'absolute', top: 96, left: 12, right: 12, maxWidth: 520, margin: '0 auto',
          background: 'rgba(6,18,10,0.82)', border: `1px solid ${ACCENT}`, borderRadius: 14,
          padding: '10px 14px', fontSize: 13, lineHeight: 1.45, pointerEvents: 'none',
        }}>
          {note}
          <div style={{ opacity: 0.85, marginTop: 4 }}>
            Plain truth: whole 1,400 m world scaled to {EARTH2_AR_SIZES_M[sizeIdx]} m;
            phone cannot pin it to real surfaces yet, so it hangs where placed.
            {parcel && <> Selected parcel {parcel.id} ({parcel.biome}).</>}
          </div>
        </div>
      )}
      <div style={{ position: 'absolute', right: 12, top: '34%', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Orb label="FULL" icon="⛶" onClick={() => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); }} />
        <Orb label="MOTION" icon="✦" onClick={startMotion} />
        <Orb label="INFO" icon="i" onClick={() => setInfoOn(true)} />
      </div>
      <div style={{
        position: 'absolute', left: 0, right: 0, bottom: 0, padding: '8px 12px 14px',
        background: 'linear-gradient(180deg, transparent, rgba(4,14,8,0.85))',
      }}>
        <div style={{ display: 'flex', gap: 14, overflowX: 'auto', justifyContent: 'safe center', paddingBottom: 2 }}>
          <Orb label={placeMode ? 'TAP FLOOR' : 'PLACE'} icon="⌖" onClick={() => {
            const next = !placeMode; setPlaceMode(next); st.current.placeMode = next;
            say(next ? 'Tap the floor where Earth 2 should sit.' : 'Place cancelled.');
          }} />
          <Orb label="SCALE" icon="⤢" onClick={cycleSize} />
          <Orb label="ROTATE" icon="⟳" onClick={rotate} />
          <Orb label={quality === 'low' ? 'DETAIL +' : 'DETAIL −'} icon="◆" onClick={() => {
            const next = quality === 'low' ? 'high' : 'low';
            st.current.quality = next; setQuality(next);
            say(next === 'high' ? 'High detail — more dinosaurs and trees.' : 'Low detail — smoother on older phones.');
          }} />
          <Orb label="ENTER" icon="Ω" href="/earth-2" />
          <Orb label="ALL AR" icon="✧" href="/ar" />
        </div>
      </div>
      <AROrb on={camOn} onClick={() => (camOn ? stopCamera() : startCamera())} />
    </main>
  );
}
