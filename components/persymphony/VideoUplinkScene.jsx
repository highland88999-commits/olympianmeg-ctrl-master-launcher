'use client';

// components/persymphony/VideoUplinkScene.jsx — VIDEO UPLINK program.
// Adapted from the Skyscraper VIDEO MATRIX UPLINK billboard screen
// (app/skyscraper/components/Exterior.jsx BillboardNode: 16x9 video
// screen, wireframe frame, scrolling halo sign) into its own
// Persephone/Persymphony option: a main uplink screen plus spiral
// rings of video panels (carousel mechanics) playing demo feeds.
// Honest status: demo feeds only — no live artist uplink is wired
// yet; when a show streams in, its feed takes the main screen.

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { guardCanvasContext } from '@/lib/scene-context-guard';
import { RENEWAL_PLAN_NODES } from '@/lib/renewal-plan';

const MAIN_FEED = '/media/skyscraper/0ihsu0.mp4'; // original Skyscraper uplink video

function wrapTexture(base, accent, glyph) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = accent; x.globalAlpha = 0.35; x.lineWidth = 3;
  for (let i = 0; i <= 128; i += 32) {
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke();
    x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke();
  }
  x.globalAlpha = 0.8; x.fillStyle = accent;
  x.font = '900 34px system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(glyph, 64, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function labelSprite(text, accent, scale = 1) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 112;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(2,10,16,0.78)';
  x.beginPath(); x.roundRect(6, 14, 500, 84, 20); x.fill();
  x.strokeStyle = accent; x.lineWidth = 4; x.stroke();
  x.fillStyle = '#ffffff';
  x.font = '900 40px system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 256, 58, 480);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  spr.scale.set(14 * scale, 3.06 * scale, 1);
  return spr;
}

export default function VideoUplinkScene({ lookRef }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      mount.textContent = 'VIDEO UPLINK FEED LOST — WebGL unavailable on this device.';
      return undefined;
    }
    const guard = guardCanvasContext(renderer.domElement, { label: 'VIDEO UPLINK' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05030f);
    scene.fog = new THREE.Fog(0x05030f, 90, 420);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
    scene.add(new THREE.HemisphereLight(0xdff4ff, 0x1a2430, 1.15));
    const sun = new THREE.DirectionalLight(0xffffff, 2.0);
    sun.position.set(60, 120, 40);
    scene.add(sun);
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));

    const disposables = [];
    const videos = [];
    const track = (o) => { disposables.push(o); return o; };
    // WRAP LAW: every material texture-wrapped, zero bare flat.
    const matCache = new Map();
    const mat = (color, opts = {}) => {
      const css = `#${new THREE.Color(color).getHexString()}`;
      if (!matCache.has(css)) matCache.set(css, track(wrapTexture(css, '#ffffff', '◎')));
      const { color: _drop, ...rest } = opts;
      return track(new THREE.MeshStandardMaterial({ map: matCache.get(css), roughness: 0.65, metalness: 0.25, ...rest }));
    };
    const box = (parent, w, h, d, x, y, z, material) => {
      const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), material);
      m.position.set(x, y, z); parent.add(m); return m;
    };
    const sign = (parent, text, accent, x, y, z, scale = 1) => {
      const s = labelSprite(text, accent, scale);
      s.position.set(x, y, z); parent.add(s);
      track(s.material.map); track(s.material);
      return s;
    };
    const videoPanel = (parent, w, h, x, y, z, src, accent, glyph) => {
      const frame = box(parent, w + 0.7, h + 0.7, 0.35, x, y, z, mat(0x14232f));
      frame.lookAt(x * 2, y, z * 2);
      const panelMat = track(new THREE.MeshStandardMaterial({
        map: track(wrapTexture('#0d1a24', accent, glyph)),
        roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide,
        emissive: new THREE.Color(accent), emissiveIntensity: 0.3,
      }));
      const panel = new THREE.Mesh(track(new THREE.PlaneGeometry(w, h)), panelMat);
      panel.position.set(x * 1.015, y, z * 1.015);
      panel.lookAt(x * 2, y, z * 2);
      parent.add(panel);
      const video = document.createElement('video');
      video.src = src;
      video.crossOrigin = 'anonymous';
      video.muted = true; video.loop = true; video.playsInline = true;
      video.preload = 'metadata';
      videos.push(video);
      video.addEventListener('canplay', () => {
        const vtex = new THREE.VideoTexture(video);
        vtex.wrapS = vtex.wrapT = THREE.MirroredRepeatWrapping;
        vtex.colorSpace = THREE.SRGBColorSpace;
        track(vtex);
        panelMat.map = vtex;
        panelMat.emissiveIntensity = 0.6;
        panelMat.needsUpdate = true;
      }, { once: true });
      return { panel, video, x, z };
    };

    const ground = new THREE.Mesh(track(new THREE.CircleGeometry(150, 56)),
      track(new THREE.MeshStandardMaterial({ map: track(wrapTexture('#0d1220', '#00e5ff', '◎')), roughness: 0.9 })));
    ground.material.map.repeat.set(20, 20);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    // main uplink screen — the Skyscraper BillboardNode, centre stage
    const main = videoPanel(scene, 32, 18, 0, 17, -34, MAIN_FEED, '#00e5ff', '◎');
    box(scene, 1.2, 9, 1.2, -12, 4.5, -34, mat(0x222222));
    box(scene, 1.2, 9, 1.2, 12, 4.5, -34, mat(0x222222));
    sign(scene, 'VIDEO MATRIX UPLINK', '#00e5ff', 0, 30, -34, 1.25);
    sign(scene, 'DEMO FEEDS · LIVE UPLINK NOT WIRED YET', '#fbbf24', 0, 4.5, -30, 0.7);

    // spiral rings of video panels (carousel) around the uplink
    const carousel = new THREE.Group();
    scene.add(carousel);
    const helixPoints = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      helixPoints.push(new THREE.Vector3(Math.cos(a) * 46, 10 + (i / 96) * 20, Math.sin(a) * 46));
    }
    const rail = new THREE.Mesh(
      track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPoints), 96, 0.16, 6, false)),
      mat(0x00e5ff, { emissive: new THREE.Color(0x00e5ff), emissiveIntensity: 0.8 }));
    carousel.add(rail);
    const rail2 = rail.clone();
    rail2.rotation.y = Math.PI;
    carousel.add(rail2);
    const panels = RENEWAL_PLAN_NODES.map((node, i) => {
      const angle = (i / RENEWAL_PLAN_NODES.length) * Math.PI * 2;
      const x = Math.cos(angle) * 46;
      const z = Math.sin(angle) * 46;
      const y = 11.5 + i * 2.4;
      const entry = videoPanel(carousel, 12, 6.75, x, y, z, node.video, '#fbbf24', String(node.index));
      sign(carousel, `FEED ${node.index}`, '#fbbf24', x, y - 5, z, 0.5);
      return entry;
    });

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
    let elapsed = 0;
    let playClock = 0;
    const animate = (now) => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (guard.isLost && guard.isLost()) return;
      elapsed += dt;
      carousel.rotation.y = elapsed * 0.05;
      const look = (lookRef && lookRef.current) || { yaw: 0, pitch: 0.3 };
      const dist = 74;
      camera.position.set(
        Math.sin(look.yaw) * Math.cos(look.pitch) * dist,
        16 + Math.sin(look.pitch) * dist * 0.55,
        Math.cos(look.yaw) * Math.cos(look.pitch) * dist);
      camera.lookAt(0, 15, 0);
      playClock += dt;
      if (playClock > 0.6) {
        playClock = 0;
        // phone-safe: main screen + two nearest ring panels play
        if (main.video.paused) main.video.play().catch(() => {});
        const sorted = [...panels].sort((a, b) =>
          Math.hypot(camera.position.x - a.x, camera.position.z - a.z)
          - Math.hypot(camera.position.x - b.x, camera.position.z - b.z));
        sorted.forEach((entry, rank) => {
          if (rank < 2) { if (entry.video.paused) entry.video.play().catch(() => {}); }
          else if (!entry.video.paused) entry.video.pause();
        });
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);
    try {
      window.__videoUplink = { ready: true, panels: panels.length, mainFeed: MAIN_FEED };
    } catch { /* probe hook is best-effort */ }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      videos.forEach((v) => { try { v.pause(); v.removeAttribute('src'); v.load(); } catch { /* gone */ } });
      guard.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
        }
      });
      disposables.forEach((d) => { if (d && d.dispose) d.dispose(); });
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [lookRef]);

  return <div ref={mountRef} style={{ position: 'absolute', inset: 0, touchAction: 'none' }} aria-label="Video Uplink 3D screens" />;
}
