'use client';
// components/ar/UniversalAR.jsx — one AR layer for every realm.
// Camera window (rear camera) + Three.js objects at true room scale
// (registry heightM capped at 1.9 m), gyro motion or drag look,
// tap-to-place on the floor, circle orbs with labels beneath,
// INFO fades after 7 s, portal back to the realm. Honest framing:
// iOS Safari has no WebXR/SLAM, so objects sit at fixed distances
// in your view — they are not pinned to physical surfaces.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import { arRoomHeight } from '@/lib/ar/registry';
import AROrb from '@/components/ar/AROrb';

function mats(color, emissive) {
  const c = new THREE.Color(color); const e = new THREE.Color(emissive);
  const std = (col, em, rough, metal, ei) => new THREE.MeshStandardMaterial({
    color: col, emissive: em, emissiveIntensity: ei, roughness: rough, metalness: metal,
    side: THREE.DoubleSide,
  });
  return {
    main: std(c, e, 0.55, 0.3, 0.3),
    glow: std(e, e, 0.3, 0.1, 1.0),
    soft: std(c.clone().lerp(new THREE.Color('#ffffff'), 0.35), e, 0.6, 0.2, 0.15),
    dark: std(c.clone().multiplyScalar(0.45), new THREE.Color('#000000'), 0.7, 0.2, 0),
  };
}
const GEO = {};
function initGeo() {
  if (GEO.done) return;
  GEO.box = new THREE.BoxGeometry(1, 1, 1);
  GEO.sphere = new THREE.SphereGeometry(1, 18, 12);
  GEO.cyl = new THREE.CylinderGeometry(1, 1, 1, 12);
  GEO.cone = new THREE.ConeGeometry(1, 1, 10);
  GEO.torus = new THREE.TorusGeometry(1, 0.1, 8, 36);
  GEO.octa = new THREE.OctahedronGeometry(1);
  GEO.plane = new THREE.PlaneGeometry(1, 1);
  GEO.done = true;
}
// Builders return a group ~1 unit tall, feet at y=0; scaled to room height.
function buildObject(obj) {
  initGeo();
  const M = mats(obj.color, obj.emissive);
  const g = new THREE.Group();
  const add = (geo, mk, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, M[mk]);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz);
    g.add(m); return m;
  };
  const legs = (n, spread, len, r, mk = 'dark') => {
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? 0 : -spread + (2 * spread * i) / (n - 1);
      add(GEO.cyl, mk, x, len / 2, 0, r, len, r);
    }
  };
  switch (obj.kind) {
    case 'dino': case 'kaiju': case 'creature': case 'ape': {
      const big = obj.kind === 'kaiju' || obj.kind === 'ape';
      add(GEO.sphere, 'main', 0, 0.52, 0, 0.34, 0.3, 0.55);                 // body
      add(GEO.sphere, 'main', 0, big ? 0.86 : 0.78, 0.52, 0.2, 0.18, 0.26); // head
      add(GEO.box, 'soft', 0, big ? 0.78 : 0.68, 0.72, 0.22, 0.12, 0.24);   // snout
      add(GEO.cone, 'main', 0, 0.5, -0.72, 0.16, 0.75, 0.16, -1.25);        // tail
      legs(2, 0.17, 0.42, 0.09, 'main');
      add(GEO.cyl, 'main', -0.34, 0.62, 0.3, 0.06, 0.34, 0.06, 0, 0, 0.5);  // arms
      add(GEO.cyl, 'main', 0.34, 0.62, 0.3, 0.06, 0.34, 0.06, 0, 0, -0.5);
      if (obj.kind === 'kaiju') for (let i = 0; i < 5; i++)
        add(GEO.cone, 'glow', 0, 0.82 - i * 0.07, 0.34 - i * 0.22, 0.09, 0.24 - i * 0.02, 0.05);
      if (obj.kind === 'dino') for (let i = 0; i < 4; i++)
        add(GEO.cone, 'dark', 0, 0.8 - i * 0.06, 0.3 - i * 0.24, 0.06, 0.16, 0.04);
      add(GEO.sphere, 'glow', -0.09, big ? 0.9 : 0.82, 0.68, 0.035, 0.035, 0.035);
      add(GEO.sphere, 'glow', 0.09, big ? 0.9 : 0.82, 0.68, 0.035, 0.035, 0.035);
      break;
    }
    case 'moth': {
      add(GEO.sphere, 'soft', 0, 0.55, 0, 0.16, 0.3, 0.16);
      add(GEO.sphere, 'main', 0, 0.9, 0, 0.13, 0.13, 0.13);
      add(GEO.plane, 'glow', -0.42, 0.72, 0, 0.72, 0.5, 1, 0, 0.5, 0.35);
      add(GEO.plane, 'glow', 0.42, 0.72, 0, 0.72, 0.5, 1, 0, -0.5, -0.35);
      legs(2, 0.08, 0.3, 0.03);
      break;
    }
    case 'dragon': {
      add(GEO.sphere, 'main', 0, 0.5, 0, 0.3, 0.28, 0.52);
      add(GEO.cyl, 'main', 0, 0.74, 0.48, 0.11, 0.42, 0.11, 0.7);
      add(GEO.sphere, 'main', 0, 0.92, 0.66, 0.16, 0.14, 0.22);
      add(GEO.plane, 'dark', -0.5, 0.78, -0.05, 0.85, 0.5, 1, 0, 0.4, 0.45);
      add(GEO.plane, 'dark', 0.5, 0.78, -0.05, 0.85, 0.5, 1, 0, -0.4, -0.45);
      add(GEO.cone, 'main', 0, 0.44, -0.74, 0.13, 0.8, 0.13, -1.3);
      legs(2, 0.16, 0.4, 0.08, 'main');
      add(GEO.sphere, 'glow', 0, 0.86, 0.82, 0.07, 0.05, 0.07);
      break;
    }
    case 'parcel': {
      add(GEO.plane, 'glow', 0, 0.02, 0, 1.5, 1.5, 1, -Math.PI / 2);
      add(GEO.plane, 'dark', 0, 0.015, 0, 1.34, 1.34, 1, -Math.PI / 2);
      [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]].forEach(([x, z]) =>
        add(GEO.cyl, 'glow', x, 0.3, z, 0.035, 0.6, 0.035));
      add(GEO.cyl, 'dark', 0, 0.45, 0, 0.04, 0.9, 0.04);
      add(GEO.box, 'main', 0, 0.92, 0, 0.72, 0.34, 0.06);
      add(GEO.torus, 'glow', 0, 0.92, 0.05, 0.11, 0.11, 0.11);
      break;
    }
    case 'tree': {
      add(GEO.cyl, 'dark', 0, 0.3, 0, 0.09, 0.6, 0.09);
      add(GEO.cone, 'main', 0, 0.72, 0, 0.42, 0.62, 0.42);
      add(GEO.sphere, 'soft', 0, 0.86, 0, 0.3, 0.24, 0.3);
      break;
    }
    case 'spinner': case 'vehicle': case 'ship': {
      const hover = obj.kind !== 'vehicle';
      const y = hover ? 0.42 : 0.3;
      add(GEO.sphere, 'main', 0, y, 0, 0.34, 0.2, 0.62);
      add(GEO.sphere, 'glow', 0, y + 0.14, 0.12, 0.24, 0.15, 0.34);
      add(GEO.box, 'dark', -0.42, y - 0.04, -0.3, 0.3, 0.08, 0.42);
      add(GEO.box, 'dark', 0.42, y - 0.04, -0.3, 0.3, 0.08, 0.42);
      add(GEO.sphere, 'glow', -0.42, y - 0.12, -0.3, 0.09, 0.06, 0.09);
      add(GEO.sphere, 'glow', 0.42, y - 0.12, -0.3, 0.09, 0.06, 0.09);
      add(GEO.sphere, 'glow', 0, y - 0.02, 0.6, 0.08, 0.06, 0.05);
      if (!hover) [[-0.3, 0.38], [0.3, 0.38], [-0.3, -0.38], [0.3, -0.38]].forEach(([x, z]) =>
        add(GEO.cyl, 'dark', x, 0.13, z, 0.13, 0.08, 0.13, 0, 0, Math.PI / 2));
      g.userData.hover = hover;
      break;
    }
    case 'neon-tower': case 'tower': case 'lighthouse': {
      add(GEO.box, 'main', 0, 0.5, 0, 0.44, 1, 0.44);
      for (let i = 0; i < 6; i++) add(GEO.box, 'glow', 0, 0.14 + i * 0.15, 0.23, 0.3, 0.05, 0.02);
      add(GEO.cone, 'dark', 0, 1.08, 0, 0.34, 0.18, 0.34);
      add(GEO.sphere, 'glow', 0, 1.2, 0, 0.07, 0.07, 0.07);
      if (obj.kind === 'lighthouse') add(GEO.cyl, 'soft', 0, 0.5, 0, 0.24, 1, 0.24);
      break;
    }
    case 'sign': {
      add(GEO.cyl, 'dark', 0, 0.3, 0, 0.04, 0.6, 0.04);
      add(GEO.box, 'dark', 0, 0.78, 0, 0.78, 0.46, 0.06);
      add(GEO.plane, 'glow', 0, 0.78, 0.045, 0.66, 0.34, 1);
      add(GEO.torus, 'glow', 0, 0.78, 0.06, 0.12, 0.12, 0.12);
      break;
    }
    case 'pyramid': {
      add(GEO.cone, 'main', 0, 0.5, 0, 0.72, 1, 0.72, 0, Math.PI / 4);
      add(GEO.box, 'dark', 0, 0.14, 0.5, 0.2, 0.28, 0.06);
      add(GEO.sphere, 'glow', 0, 1.04, 0, 0.06, 0.06, 0.06);
      break;
    }
    case 'portal': {
      add(GEO.cyl, 'main', -0.36, 0.5, 0, 0.09, 1, 0.09);
      add(GEO.cyl, 'main', 0.36, 0.5, 0, 0.09, 1, 0.09);
      add(GEO.box, 'main', 0, 1.02, 0, 0.9, 0.14, 0.16);
      add(GEO.plane, 'glow', 0, 0.52, 0, 0.62, 0.92, 1);
      break;
    }
    case 'crystal': {
      add(GEO.octa, 'glow', 0, 0.55, 0, 0.3, 0.55, 0.3);
      add(GEO.octa, 'main', -0.3, 0.3, 0.12, 0.16, 0.3, 0.16);
      add(GEO.octa, 'main', 0.3, 0.36, -0.08, 0.19, 0.36, 0.19);
      break;
    }
    case 'ring': {
      add(GEO.torus, 'glow', 0, 0.58, 0, 0.46, 0.46, 0.46);
      add(GEO.cyl, 'dark', 0, 0.08, 0, 0.05, 0.16, 0.05);
      break;
    }
    case 'dome': {
      add(GEO.sphere, 'soft', 0, 0.08, 0, 0.55, 0.5, 0.55);
      add(GEO.cyl, 'dark', 0, 0.05, 0, 0.58, 0.1, 0.58);
      add(GEO.sphere, 'glow', 0, 0.62, 0, 0.07, 0.07, 0.07);
      break;
    }
    case 'egg': {
      add(GEO.sphere, 'main', 0, 0.42, 0, 0.3, 0.42, 0.3);
      add(GEO.sphere, 'soft', -0.34, 0.3, 0.16, 0.2, 0.28, 0.2);
      add(GEO.sphere, 'soft', 0.34, 0.34, -0.1, 0.22, 0.32, 0.22);
      add(GEO.torus, 'dark', 0, 0.06, 0, 0.52, 0.52, 0.52, Math.PI / 2);
      break;
    }
    case 'mushroom': {
      add(GEO.cyl, 'soft', 0, 0.3, 0, 0.14, 0.6, 0.14);
      add(GEO.sphere, 'main', 0, 0.68, 0, 0.48, 0.3, 0.48);
      add(GEO.sphere, 'glow', -0.2, 0.88, 0.18, 0.07, 0.04, 0.07);
      add(GEO.sphere, 'glow', 0.24, 0.84, -0.1, 0.06, 0.04, 0.06);
      break;
    }
    case 'sword': {
      add(GEO.box, 'glow', 0, 0.66, 0, 0.07, 0.68, 0.03);
      add(GEO.box, 'dark', 0, 0.3, 0, 0.3, 0.06, 0.08);
      add(GEO.cyl, 'dark', 0, 0.14, 0, 0.045, 0.28, 0.045);
      add(GEO.sphere, 'main', 0, 0.02, 0, 0.07, 0.07, 0.07);
      break;
    }
    case 'waterfall': {
      add(GEO.plane, 'glow', 0, 0.5, 0, 0.8, 1, 1, 0.25);
      add(GEO.plane, 'soft', 0, 0.06, 0.24, 1.1, 0.6, 1, -Math.PI / 2);
      add(GEO.box, 'dark', -0.48, 0.5, -0.1, 0.18, 1, 0.3);
      add(GEO.box, 'dark', 0.48, 0.5, -0.1, 0.18, 1, 0.3);
      break;
    }
    default: { // rock and anything new
      add(GEO.octa, 'main', 0, 0.45, 0, 0.5, 0.45, 0.5);
      add(GEO.sphere, 'glow', 0, 0.92, 0, 0.07, 0.07, 0.07);
    }
  }
  return g;
}

const orbStyle = (accent) => ({
  width: 56, height: 56, borderRadius: '50%', border: `2px solid ${accent}`,
  background: 'rgba(10,10,24,0.72)', color: '#fff', fontSize: 20,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  cursor: 'pointer', flex: '0 0 auto', touchAction: 'manipulation',
  WebkitUserSelect: 'none', userSelect: 'none',
});
function Orb({ label, icon, accent, onClick, href }) {
  const inner = (
    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, flex: '0 0 auto' }}>
      <span style={orbStyle(accent)}>{icon}</span>
      <span style={{ fontSize: 9, letterSpacing: 1, color: '#fff', textShadow: '0 1px 3px #000' }}>{label}</span>
    </span>
  );
  if (href) return <Link href={href} aria-label={label} style={{ textDecoration: 'none' }}>{inner}</Link>;
  return <button type="button" aria-label={label} onClick={onClick}
    style={{ background: 'none', border: 'none', padding: 0 }}>{inner}</button>;
}

export default function UniversalAR({ realm }) {
  const mountRef = useRef(null);
  const videoRef = useRef(null);
  const stateRef = useRef({ yaw: 0, pitch: -0.08, placed: [], scene: null, camera: null, pending: null });
  const [camOn, setCamOn] = useState(false);
  const [camNote, setCamNote] = useState('Tap the AR orb top-right to open your room window.');
  const [motionOn, setMotionOn] = useState(false);
  const [infoOn, setInfoOn] = useState(true);
  const [count, setCount] = useState(0);
  const [lastLabel, setLastLabel] = useState('');

  useEffect(() => {
    if (!infoOn) return undefined;
    const t = setTimeout(() => setInfoOn(false), 7000);
    return () => clearTimeout(t);
  }, [infoOn]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } }, audio: false,
      });
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      setCamOn(true); setCamNote('Camera on. Tap a creature below, then tap the floor to place it.');
    } catch {
      setCamOn(false);
      setCamNote('Camera is off or blocked — showing the realm on a plain sky instead. Nothing is faked.');
    }
    setInfoOn(true);
  };

  const stopCamera = () => {
    const v = videoRef.current;
    if (v && v.srcObject) { v.srcObject.getTracks().forEach((tr) => tr.stop()); v.srcObject = null; }
    setCamOn(false);
    setCamNote('AR off — plain sky. Tap the AR orb top-right to turn your room back on.');
    setInfoOn(true);
  };
  const toggleAR = () => { if (camOn) stopCamera(); else startCamera(); };

  const startMotion = async () => {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined'
        && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') { setCamNote('Motion was not allowed — drag to look around instead.'); setInfoOn(true); return; }
      }
      setMotionOn(true); setCamNote('Motion on. Turn your phone to look around. Drag still works.');
    } catch { setCamNote('Motion is not available here — drag to look around.'); }
    setInfoOn(true);
  };

  useEffect(() => {
    const mount = mountRef.current; if (!mount) return undefined;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(62, mount.clientWidth / mount.clientHeight, 0.05, 60);
    camera.position.set(0, 0, 0);
    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(2, 4, 2); scene.add(key);
    const fill = new THREE.PointLight(new THREE.Color(realm.accent), 12, 12);
    fill.position.set(0, 1.4, -2.4); scene.add(fill);
    // Floor ring grid so placement reads as floor, not floating.
    const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(realm.accent), transparent: true, opacity: 0.35, side: THREE.DoubleSide });
    [0.8, 1.6, 2.4, 3.2].forEach((r) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.015, r, 48), ringMat);
      ring.rotation.x = -Math.PI / 2; ring.position.y = -1.35; scene.add(ring);
    });
    // Theme particles: rain falls fast, spores/embers drift, stars hang.
    let points = null;
    if (realm.particles && realm.particles !== 'none') {
      const N = realm.particles === 'rain' ? 900 : 420;
      const pos = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 9;
        pos[i * 3 + 1] = Math.random() * 4 - 1.3;
        pos[i * 3 + 2] = -Math.random() * 7 - 0.4;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      points = new THREE.Points(geo, new THREE.PointsMaterial({
        color: realm.particles === 'rain' ? 0x9fd8ff : new THREE.Color(realm.accent),
        size: realm.particles === 'rain' ? 0.02 : 0.035, transparent: true, opacity: 0.75,
      }));
      scene.add(points);
    }
    stateRef.current.scene = scene; stateRef.current.camera = camera;
    const onResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener('resize', onResize);
    const onOrient = (ev) => {
      if (!stateRef.current.motion) return;
      if (ev.alpha == null) return;
      stateRef.current.yaw = -THREE.MathUtils.degToRad(ev.alpha);
      stateRef.current.pitch = THREE.MathUtils.clamp(
        THREE.MathUtils.degToRad((ev.beta || 90) - 90), -1.1, 1.1);
    };
    window.addEventListener('deviceorientation', onOrient);
    let raf = 0; const clock = new THREE.Clock();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      const s = stateRef.current;
      camera.rotation.order = 'YXZ';
      camera.rotation.y = s.yaw; camera.rotation.x = s.pitch;
      s.placed.forEach((p, i) => {
        if (p.userData.hover) p.position.y = p.userData.baseY + Math.sin(t * 1.6 + i) * 0.05;
        p.rotation.y = p.userData.faceYaw + Math.sin(t * 0.5 + i * 1.7) * 0.12;
      });
      if (points) {
        const arr = points.geometry.attributes.position.array;
        const speed = realm.particles === 'rain' ? 0.055 : 0.006;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i + 1] -= speed;
          if (arr[i + 1] < -1.35) arr[i + 1] = 2.7;
        }
        points.geometry.attributes.position.needsUpdate = true;
      }
      renderer.render(scene, camera);
    };
    tick();
    // Starter object so the room is never empty on arrival.
    placeObject(realm.objects[0], new THREE.Vector3(0, -1.35, -2.6));
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('deviceorientation', onOrient);
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
      const v = videoRef.current;
      if (v && v.srcObject) v.srcObject.getTracks().forEach((tr) => tr.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [realm.id]);

  useEffect(() => { stateRef.current.motion = motionOn; }, [motionOn]);

  function placeObject(obj, at) {
    const s = stateRef.current; if (!s.scene || !obj) return;
    const g = buildObject(obj);
    const h = arRoomHeight(obj.heightM);
    g.scale.setScalar(h);
    g.position.copy(at);
    g.userData.baseY = at.y;
    g.userData.hover = !!g.userData.hover;
    g.userData.faceYaw = Math.atan2(-at.x, -at.z);
    s.scene.add(g); s.placed.push(g);
    setCount(s.placed.length); setLastLabel(obj.label);
  }
  const addObject = (obj) => {
    const s = stateRef.current;
    const ahead = new THREE.Vector3(Math.sin(s.yaw) * -2.6, -1.35, Math.cos(s.yaw) * -2.6);
    placeObject(obj, ahead);
    setCamNote(`${obj.label} placed. Tap the floor to move it, or add more below.`);
    setInfoOn(true);
  };
  const clearAll = () => {
    const s = stateRef.current;
    s.placed.forEach((p) => s.scene && s.scene.remove(p));
    s.placed = []; setCount(0); setLastLabel('');
  };

  // Drag to look; a short tap places/moves the newest object on the floor.
  const dragRef = useRef(null);
  const onPointerDown = (ev) => {
    dragRef.current = { x: ev.clientX, y: ev.clientY, moved: 0, t: Date.now() };
  };
  const onPointerMove = (ev) => {
    const d = dragRef.current; if (!d) return;
    const dx = ev.clientX - d.x; const dy = ev.clientY - d.y;
    d.moved += Math.abs(dx) + Math.abs(dy); d.x = ev.clientX; d.y = ev.clientY;
    if (d.moved > 6) {
      stateRef.current.yaw -= dx * 0.005;
      stateRef.current.pitch = THREE.MathUtils.clamp(stateRef.current.pitch - dy * 0.005, -1.1, 1.1);
    }
  };
  const onPointerUp = (ev) => {
    const d = dragRef.current; dragRef.current = null;
    if (!d || d.moved > 8 || Date.now() - d.t > 450) return;
    const s = stateRef.current; if (!s.camera || !s.placed.length) return;
    const rect = mountRef.current.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((ev.clientX - rect.left) / rect.width) * 2 - 1,
      -((ev.clientY - rect.top) / rect.height) * 2 + 1,
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, s.camera);
    const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1.35);
    const hit = new THREE.Vector3();
    if (ray.ray.intersectPlane(floor, hit)) {
      const dist = Math.hypot(hit.x, hit.z);
      if (dist > 4.2) { hit.x *= 4.2 / dist; hit.z *= 4.2 / dist; }
      if (dist < 0.7) { hit.x *= 0.7 / (dist || 1); hit.z *= 0.7 / (dist || 1); }
      const last = s.placed[s.placed.length - 1];
      last.position.set(hit.x, -1.35, hit.z);
      last.userData.baseY = -1.35;
      last.userData.faceYaw = Math.atan2(-hit.x, -hit.z);
    }
  };

  return (
    <main style={{
      position: 'fixed', inset: 0, overflow: 'hidden', color: '#fff',
      background: `linear-gradient(180deg, ${realm.sky[0]}, ${realm.sky[1]})`,
      fontFamily: 'system-ui, sans-serif', touchAction: 'none',
      WebkitUserSelect: 'none', userSelect: 'none',
    }}>
      <video ref={videoRef} playsInline muted
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: camOn ? 'block' : 'none' }} />
      <div ref={mountRef} role="application" aria-label={`${realm.name} AR room`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
        style={{ position: 'absolute', inset: 0, touchAction: 'none' }} />
      {/* Header: EXIT clear of the master portal gutter, title centre, FULL right */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, display: 'flex',
        alignItems: 'flex-start', gap: 8, padding: '10px 12px 0 96px', pointerEvents: 'none',
      }}>
        <div style={{ pointerEvents: 'auto' }}>
          <Orb label="EXIT" icon="↩" accent={realm.accent} href={realm.route} />
        </div>
        <div style={{ flex: 1, textAlign: 'center', minWidth: 0, paddingTop: 6 }}>
          <div style={{ fontWeight: 800, letterSpacing: 2, fontSize: 17, textShadow: '0 2px 8px #000' }}>
            {realm.name.toUpperCase()} AR
          </div>
          <div style={{ fontSize: 12, opacity: 0.92, textShadow: '0 1px 4px #000' }}>{realm.tagline}</div>
        </div>
        <div style={{ width: 56, flex: '0 0 auto' }} />
      </div>
      {infoOn && (
        <div style={{
          position: 'absolute', top: 96, left: 12, right: 12, maxWidth: 520, margin: '0 auto',
          background: 'rgba(8,8,20,0.78)', border: `1px solid ${realm.accent}`, borderRadius: 14,
          padding: '10px 14px', fontSize: 13, lineHeight: 1.45, pointerEvents: 'none',
        }}>
          {camNote}
          <div style={{ opacity: 0.85, marginTop: 4 }}>
            Plain truth: objects sit at fixed distances in your view — your phone
            cannot pin them to real surfaces yet. Sizes are true room scale, capped
            at 1.9 m so nothing clips your ceiling.
            {count > 0 && <> In your room now: {count}{lastLabel ? ` · newest: ${lastLabel}` : ''}.</>}
          </div>
        </div>
      )}
      {/* Right control column */}
      <div style={{
        position: 'absolute', right: 12, top: '38%', display: 'flex',
        flexDirection: 'column', gap: 10,
      }}>
        <Orb label="FULL" icon="⛶" accent={realm.accent} onClick={() => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); }} />
        <Orb label="MOTION" icon="✦" accent={realm.accent} onClick={startMotion} />
        <Orb label="INFO" icon="i" accent={realm.accent} onClick={() => setInfoOn(true)} />
        <Orb label="CLEAR" icon="✕" accent={realm.accent} onClick={clearAll} />
      </div>
      {/* Bottom tray: circle orbs, labels beneath, scrolls sideways */}
      <div style={{
        position: 'absolute', left: 0, right: 0, bottom: 0, padding: '8px 12px 14px',
        background: 'linear-gradient(180deg, transparent, rgba(5,5,16,0.82))',
      }}>
        <div style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 2, justifyContent: 'safe center' }}>
          {realm.objects.map((obj) => (
            <Orb key={obj.id} label={obj.label.toUpperCase().slice(0, 12)} icon="●"
              accent={obj.emissive} onClick={() => addObject(obj)} />
          ))}
          <Orb label="ALL AR" icon="Ω" accent={realm.accent} href="/ar" />
        </div>
      </div>
      <AROrb on={camOn} onClick={toggleAR} />
    </main>
  );
}
