// app/sports-complex/page.jsx — Olympus Sports Complex (Merlin, 2026-10-31).
//
// Wrapped in sports graphics: stadium floodlights with light cones,
// a running track ring, championship banners, floating sports balls,
// and a golden trophy centerpiece. Portals to every sport.
//
// CGI (2026-11-28, sweep wave 1): the hub was the last fully flat-colour
// sports scene — flat grass plaza, flat track, flat gold trophy, flat
// tori portals, flat night background. Every hero piece now wears a
// seeded procedural coat from lib/sports/cgi.js (the same kit the sports
// games already use): textured grass plaza, textured track, brushed-gold
// trophy with real handles, woven banners, taped portal rings, panelled
// balls, crowd stands, and a starry night-sky dome. No trophy GLB exists
// in public/models/sports/ (players only), so the trophy stays procedural
// but properly modelled and textured. Visual only — portal positions,
// angles, hitboxes, camera path, controls and rules are unchanged.

'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useRouter } from 'next/navigation';
import {
  cachedMaps, grassMaps, trackMaps, stoneMaps, metalMaps, goldMaps,
  bannerMaps, portalRingMaps, crowdMaps, soccerBallMaps, volleyballMaps,
  basketballMaps, tennisBallMaps, tableBallMaps,
  nightSkyDome, radialGlowTexture, makeContactShadow,
} from '@/lib/sports/cgi.js';

const SPORTS = [
  { key: 'volleyball', name: 'Volleyball', icon: '🏐', color: '#0284c7', angle: 0 },
  { key: 'hockey', name: 'Hockey', icon: '🏒', color: '#3b82f6', angle: 45 },
  { key: 'soccer', name: 'Soccer', icon: '⚽', color: '#16a34a', angle: 90 },
  { key: 'tennis', name: 'Tennis', icon: '🎾', color: '#ccff00', angle: 135 },
  { key: 'table-tennis', name: 'Table Tennis', icon: '🏓', color: '#f97316', angle: 180 },
  { key: 'run-it-straight', name: 'Run It Straight', icon: '💥', color: '#ef4444', angle: 225 },
  { key: 'dodgeball', name: 'Dodgeball', icon: '🤾', color: '#f59e0b', angle: 270 },
  { key: 'beer-pong', name: 'Beer Pong', icon: '🍺', color: '#fbbf24', angle: 315 },
];

export default function SportsComplexPage() {
  const containerRef = useRef(null);
  const router = useRouter();
  const routerRef = useRef(router);
  routerRef.current = router;
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog('#060d18', 60, 160);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 400);

    // Lit night sky: gradient dome + seeded stars replaces the flat
    // background colour. Moonlight + sky bounce light the textures.
    nightSkyDome(scene);
    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const moon = new THREE.DirectionalLight(0xbfdbfe, 0.4);
    moon.position.set(30, 50, 20);
    scene.add(moon);
    scene.add(new THREE.HemisphereLight(0x93c5fd, 0x1d5c2a, 0.35));

    // ---- Stadium grass plaza (CGI grass: mow stripes + blade grain
    // baked into the texture — the old 8 flat stripe rings are gone,
    // the stripes live in the map now) ----
    const grass = cachedMaps('grass', 0x5a0cc4, grassMaps);
    grass.map.repeat.set(8, 8);
    grass.bumpMap.repeat.set(8, 8);
    const plaza = new THREE.Mesh(
      new THREE.CircleGeometry(26, 48),
      new THREE.MeshStandardMaterial({ map: grass.map, bumpMap: grass.bumpMap, bumpScale: 0.6, roughness: 0.95 })
    );
    plaza.rotation.x = -Math.PI / 2;
    scene.add(plaza);

    // ---- Running track ring (textured terracotta, lane wear) ----
    const trackTex = cachedMaps('track', 0x7a4a1, trackMaps);
    trackTex.map.repeat.set(12, 1);
    trackTex.bumpMap.repeat.set(12, 1);
    const track = new THREE.Mesh(
      new THREE.RingGeometry(26, 31, 48),
      new THREE.MeshStandardMaterial({ map: trackTex.map, bumpMap: trackTex.bumpMap, bumpScale: 0.5, roughness: 0.9 })
    );
    track.rotation.x = -Math.PI / 2;
    track.position.y = 0.005;
    scene.add(track);
    // Lane lines
    for (const r of [27.2, 28.4, 29.6]) {
      const lane = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.06, r + 0.06, 48),
        new THREE.MeshBasicMaterial({ color: '#f8fafc' })
      );
      lane.rotation.x = -Math.PI / 2;
      lane.position.y = 0.01;
      scene.add(lane);
    }

    // ---- Crowd stands (seeded crowd speckle, same kit as soccer) ----
    const crowd = cachedMaps('crowd', 0xc0d, crowdMaps);
    crowd.map.repeat.set(6, 1);
    crowd.bumpMap.repeat.set(6, 1);
    const standMat = new THREE.MeshStandardMaterial({ map: crowd.map, bumpMap: crowd.bumpMap, bumpScale: 0.4, roughness: 0.95 });
    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI * 2;
      const stand = new THREE.Mesh(new THREE.BoxGeometry(30, 3.5, 4), standMat);
      stand.position.set(Math.cos(a) * 36, 1.75, Math.sin(a) * 36);
      stand.lookAt(0, 1.75, 0);
      scene.add(stand);
      const standBase = new THREE.Mesh(
        new THREE.BoxGeometry(30, 0.6, 4.6),
        new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 })
      );
      standBase.position.set(Math.cos(a) * 36, 0.3, Math.sin(a) * 36);
      standBase.lookAt(0, 0.3, 0);
      scene.add(standBase);
    }

    // ---- Floodlight towers (brushed steel + glow halos) ----
    const steel = cachedMaps('steel', 0x3e1, (seed) => metalMaps(seed, '#334155'));
    const headSteel = cachedMaps('headSteel', 0x3e2, (seed) => metalMaps(seed, '#1e293b'));
    const towerMat = new THREE.MeshStandardMaterial({ map: steel.map, bumpMap: steel.bumpMap, bumpScale: 0.3, roughness: 0.6, metalness: 0.6 });
    const headMat = new THREE.MeshStandardMaterial({ map: headSteel.map, bumpMap: headSteel.bumpMap, bumpScale: 0.3, roughness: 0.5, metalness: 0.5 });
    const coneMat = new THREE.MeshBasicMaterial({ color: '#fef9c3', transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false });
    const glowTex = radialGlowTexture();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const x = Math.cos(a) * 38;
      const z = Math.sin(a) * 38;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 22, 8), towerMat);
      tower.position.set(x, 11, z);
      scene.add(tower);
      const head = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 0.6), headMat);
      head.position.set(x, 22.5, z);
      head.lookAt(0, 0, 0);
      scene.add(head);
      // Light bank bulbs
      for (let b = 0; b < 6; b++) {
        const bulb = new THREE.Mesh(
          new THREE.CircleGeometry(0.28, 8),
          new THREE.MeshBasicMaterial({ color: '#fefce8' })
        );
        bulb.position.set(x + (b % 3 - 1) * 1.1, 22.5 + (Math.floor(b / 3) - 0.5) * 0.9, z);
        bulb.lookAt(0, 0, 0);
        scene.add(bulb);
      }
      // Halo glow at the head so the floodlights read lit, not just pale
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: 0xfff7cc, transparent: true, opacity: 0.45, depthWrite: false,
      }));
      halo.scale.set(9, 9, 1);
      halo.position.set(x, 22.5, z);
      scene.add(halo);
      // Light cone
      const cone = new THREE.Mesh(new THREE.ConeGeometry(13, 24, 16, 1, true), coneMat);
      cone.position.set(x * 0.55, 11, z * 0.55);
      cone.lookAt(0, 0, 0);
      cone.rotateX(Math.PI / 2);
      scene.add(cone);
      const spot = new THREE.SpotLight(0xfff7cc, 1.2, 90, 0.5, 0.4);
      spot.position.set(x, 22.5, z);
      spot.target.position.set(0, 0, 0);
      scene.add(spot, spot.target);
    }

    // ---- Championship banners (woven fabric + gold chevron) ----
    const bannerColors = ['#1e40af', '#166534', '#92400e', '#7c2d12'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const x = Math.cos(a) * 33;
      const z = Math.sin(a) * 33;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 7, 6), towerMat);
      pole.position.set(x, 3.5, z);
      scene.add(pole);
      const bannerTex = cachedMaps(`banner-${i}`, 0xb444 + i, (seed) => bannerMaps(seed, bannerColors[i % 4]));
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(1.8, 3),
        new THREE.MeshStandardMaterial({ map: bannerTex.map, bumpMap: bannerTex.bumpMap, bumpScale: 0.3, roughness: 0.85, side: THREE.DoubleSide })
      );
      banner.position.set(x, 5, z);
      banner.lookAt(0, 5, 0);
      scene.add(banner);
      banner.userData.phase = i * 0.8;
      banner.userData.baseX = x;
      banner.userData.baseZ = z;
      (function keep(b) {
        b.userData.tick = (t) => {
          b.rotation.y = Math.sin(t * 1.4 + b.userData.phase) * 0.18;
        };
      })(banner);
      scene.userData['banner' + i] = banner;
    }

    // ---- Golden trophy centerpiece (brushed gold + stone plinth,
    // real handles — no trophy GLB exists, so this is the modelled one) ----
    const stone = cachedMaps('stone', 0x5704e, stoneMaps);
    stone.map.repeat.set(2, 1);
    stone.bumpMap.repeat.set(2, 1);
    const gold = cachedMaps('gold', 0x601d, goldMaps);
    const trophyBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.8, 1.2, 20),
      new THREE.MeshStandardMaterial({ map: stone.map, bumpMap: stone.bumpMap, bumpScale: 0.5, roughness: 0.4, metalness: 0.3 })
    );
    trophyBase.position.y = 0.6;
    scene.add(trophyBase);
    const goldBand = new THREE.Mesh(
      new THREE.TorusGeometry(2.25, 0.09, 8, 24),
      new THREE.MeshStandardMaterial({ map: gold.map, metalness: 0.95, roughness: 0.2 })
    );
    goldBand.rotation.x = Math.PI / 2;
    goldBand.position.y = 1.18;
    scene.add(goldBand);
    const goldMat = new THREE.MeshStandardMaterial({ map: gold.map, bumpMap: gold.bumpMap, bumpScale: 0.3, metalness: 0.95, roughness: 0.18 });
    const cup = new THREE.Group();
    const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.55, 2.2, 16), goldMat);
    cupBody.position.y = 1.6;
    const cupRim = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 8, 20), goldMat);
    cupRim.rotation.x = Math.PI / 2;
    cupRim.position.y = 2.7;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.35, 1.2, 10),
      new THREE.MeshStandardMaterial({ map: gold.map, metalness: 0.9, roughness: 0.3 })
    );
    stem.position.y = 0.4;
    // Handles: half-tori opening toward the cup, one per side
    const handleGeo = new THREE.TorusGeometry(0.45, 0.08, 8, 16, Math.PI);
    const handleR = new THREE.Mesh(handleGeo, goldMat);
    handleR.position.set(1.08, 1.6, 0);
    handleR.rotation.z = -Math.PI / 2;
    const handleL = new THREE.Mesh(handleGeo, goldMat);
    handleL.position.set(-1.08, 1.6, 0);
    handleL.rotation.z = Math.PI / 2;
    cup.add(cupBody, cupRim, stem, handleR, handleL);
    cup.position.y = 1.2;
    scene.add(cup);
    const cupLight = new THREE.PointLight(0xffd700, 1.5, 20);
    cupLight.position.set(0, 5, 0);
    scene.add(cupLight);
    const trophyShadow = makeContactShadow(3.2, 0.35);
    trophyShadow.position.set(0, 0.02, 0);
    scene.add(trophyShadow);

    // ---- Floating sports balls (each wears its real panelled skin) ----
    const balls = [];
    const ballDefs = [
      { r: 0.5, maps: soccerBallMaps, seed: 0xba11, y: 6 },   // soccer
      { r: 0.35, maps: tennisBallMaps, seed: 0x7e44a, y: 7.5 }, // tennis
      { r: 0.4, maps: basketballMaps, seed: 0xba5e, y: 5 },    // basketball
      { r: 0.3, maps: tableBallMaps, seed: 0x7a1e, y: 8.5 },  // baseball-ish white
    ];
    ballDefs.forEach((bd, i) => {
      const ballTex = cachedMaps(`hub-ball-${i}`, bd.seed, bd.maps);
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(bd.r, 14, 12),
        new THREE.MeshStandardMaterial({ map: ballTex.map, bumpMap: ballTex.bumpMap, bumpScale: 0.4, roughness: 0.45 })
      );
      const a = (i / ballDefs.length) * Math.PI * 2;
      ball.position.set(Math.cos(a) * 8, bd.y, Math.sin(a) * 8);
      ball.userData = { baseY: bd.y, phase: i * 1.7, orbitR: 8, speed: 0.25 + i * 0.06 };
      scene.add(ball);
      balls.push(ball);
    });

    // ---- Sport portals: taped glowing rings on stone pedestals ----
    const portals = [];
    for (const sport of SPORTS) {
      const a = (sport.angle * Math.PI) / 180;
      const x = Math.cos(a) * 17;
      const z = Math.sin(a) * 17;
      const ringTex = cachedMaps(`portal-${sport.key}`, 0x9047 + sport.angle, (seed) => portalRingMaps(seed, sport.color));
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2, 0.28, 10, 28),
        new THREE.MeshStandardMaterial({
          map: ringTex.map, bumpMap: ringTex.bumpMap, bumpScale: 0.3,
          roughness: 0.35, metalness: 0.1,
          emissive: new THREE.Color(sport.color), emissiveIntensity: 0.35,
        })
      );
      ring.position.set(x, 2.6, z);
      ring.lookAt(0, 2.6, 0);
      scene.add(ring);
      // Halo behind the ring so each portal glows in its sport colour
      const ringGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: new THREE.Color(sport.color), transparent: true, opacity: 0.22, depthWrite: false,
      }));
      ringGlow.scale.set(7, 7, 1);
      ringGlow.position.set(x, 2.6, z);
      scene.add(ringGlow);
      // Stone pedestal with white chalk ring
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(1.6, 1.9, 0.5, 16),
        new THREE.MeshStandardMaterial({ map: stone.map, bumpMap: stone.bumpMap, bumpScale: 0.4, roughness: 0.9 })
      );
      ped.position.set(x, 0.25, z);
      scene.add(ped);
      const chalk = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.85, 24), new THREE.MeshBasicMaterial({ color: '#f8fafc' }));
      chalk.rotation.x = -Math.PI / 2;
      chalk.position.set(x, 0.51, z);
      scene.add(chalk);
      portals.push({ ...sport, x, z, mesh: ring });
    }

    // ---- Click to enter ----
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const onClick = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(portals.map((p) => p.mesh));
      if (hits.length) {
        const portal = portals.find((p) => p.mesh === hits[0].object);
        if (portal) routerRef.current.push(`/${portal.key}`);
      }
    };
    renderer.domElement.addEventListener('click', onClick);

    const onResize = () => {
      renderer.setSize(container.clientWidth, container.clientHeight);
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    let cancelled = false;

    const frame = (now) => {
      if (cancelled) return;
      raf = requestAnimationFrame(frame);
      if (!readyRef.current) {
        readyRef.current = true;
        setReady(true);
      }
      const t = now * 0.001;
      camera.position.set(Math.sin(now * 0.00035) * 34, 15, Math.cos(now * 0.00035) * 34);
      camera.lookAt(0, 2, 0);
      portals.forEach((p, i) => {
        const s = 1 + Math.sin(t * 3 + i) * 0.06;
        p.mesh.scale.set(s, s, s);
      });
      cup.rotation.y = t * 0.8;
      balls.forEach((b) => {
        const u = b.userData;
        const a = t * u.speed + u.phase;
        b.position.x = Math.cos(a) * u.orbitR;
        b.position.z = Math.sin(a) * u.orbitR;
        b.position.y = u.baseY + Math.sin(t * 2 + u.phase) * 0.5;
        b.rotation.x = t * 2;
      });
      for (let i = 0; i < 8; i++) {
        const banner = scene.userData['banner' + i];
        if (banner && banner.userData.tick) banner.userData.tick(t);
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      renderer.domElement.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
      // Free scene resources (geometry, materials, textures) — renderer.dispose()
      // alone does not release them, and this page mounts fresh on each visit.
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', height: '100dvh', overflow: 'hidden', background: '#060d18' }}>
      <style>{`.hub-btn { transition: transform 120ms ease, opacity 120ms ease; } .hub-btn:active { transform: scale(0.94); opacity: 0.8; }`}</style>
      {!ready && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#060d18', pointerEvents: 'none' }}>
          <div style={{ color: '#e2e8f0', fontSize: 14, background: 'rgba(15,23,42,0.85)', padding: '10px 20px', borderRadius: 999, border: '1px solid rgba(59,130,246,0.35)' }}>
            🏟️ Warming up the stadium…
          </div>
        </div>
      )}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', pointerEvents: 'none' }}>
        <div style={{ color: '#f8fafc', fontWeight: 800, fontSize: 18 }}>🏟️ SPORTS COMPLEX</div>
        <a href="/" style={{ color: '#94a3b8', fontSize: 13, textDecoration: 'none', pointerEvents: 'auto' }}>✕ Leave</a>
      </div>
      <div style={{ position: 'absolute', bottom: 16, left: 0, right: 0, zIndex: 5, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
        <div style={{ color: '#e2e8f0', fontSize: 13, background: 'rgba(15,23,42,0.75)', padding: '8px 16px', borderRadius: 999 }}>
          Tap a glowing ring to enter a sport
        </div>
      </div>
      <div style={{ position: 'absolute', top: 48, left: 12, zIndex: 6, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {SPORTS.map((s) => (
          <button
            key={s.key}
            type="button"
            className="hub-btn"
            onClick={() => router.push(`/${s.key}`)}
            style={{ background: 'rgba(15,23,42,0.85)', color: '#f8fafc', border: `1px solid ${s.color}`, borderRadius: 999, padding: '9px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer', textAlign: 'left' }}
          >
            {s.icon} {s.name}
          </button>
        ))}
      </div>
    </div>
  );
}
