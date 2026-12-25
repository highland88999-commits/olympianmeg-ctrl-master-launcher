'use client';

// components/dk-hero/DkHeroWorld.jsx — DK Hero as a 3D miniature
// diorama (Merlin, Dec 25 2026: "Wrap this world too" + "make it
// use a miniature version of the users character? ... maybe make
// a 3d version?").
//
// Yes: the user's travelling roster character stands in the tower
// as a real miniature GLB (lib/characters/travelling-embodiment,
// surface 'dk-hero', miniature procSize). No pick / model not
// ready = the wrapped native astronaut climber stands instead,
// never a hole. The CHARACTER orb on the page swaps picks live.
//
// Every surface wears the dk-hero catalog wrap pack, mirrored in
// every edge, wrap as its own emissive map so the graphic reads
// in the dark: sky dome, back wall, floor, pillars, girders,
// rivets, ladders, ship, barrels, native hero. Tint rides over
// the wrap, never instead. Game logic (app/dk-hero/game.js) is
// untouched; this scene only renders its state.

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createTravellingEmbodiment } from '@/lib/characters/travelling-embodiment';
import {
  DK_WRAPS, WORLD_W, MINIATURE_SIZE,
  worldHeight, toWorldX, toWorldY, heroPose, barrelPose, shipPose,
} from '@/lib/dk-hero/world';

const W = DK_WRAPS;

export default function DkHeroWorld({ stateRef, timeRef }) {
  const hostRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    let renderer = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setFailed(true);
      return undefined;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0b1026, 34, 90);
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 160);

    // Ambient floor + warm key + cool rim: nothing fully dark.
    scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x2a1638, 1.15));
    scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const key = new THREE.DirectionalLight(0xffe2b0, 2.2);
    key.position.set(6, 12, 14);
    scene.add(key);
    const rim = new THREE.PointLight(0x67e8f9, 260, 60, 1.8);
    rim.position.set(-10, 6, 8);
    scene.add(rim);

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
        emissive: 0xffffff,
        emissiveIntensity: opts.glow ?? 0.32,
        color: opts.color ?? 0xffffff,
        roughness: opts.roughness ?? 0.72,
        metalness: opts.metalness ?? 0.12,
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

    // Sky dome in the background wrap.
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(70, 32, 20),
      new THREE.MeshBasicMaterial({
        map: wrapTex(W.background, 4, 2),
        side: THREE.BackSide,
        color: 0x8f9cc9,
      }),
    );
    disposables.push(dome.geometry, dome.material);
    scene.add(dome);

    // Floating wrap orbs dressing the void around the tower.
    const floaters = new THREE.Group();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const orb = mesh(
        new THREE.SphereGeometry(0.22 + (i % 3) * 0.09, 18, 14),
        mat(W.orbs, 1, 1, { glow: 0.55 }),
        Math.cos(a) * 12.5, Math.sin(a * 2.3) * 7.5, -5 - (i % 4),
      );
      floaters.add(orb);
    }
    scene.add(floaters);

    // Static tower, rebuilt when the screen shape changes.
    let tower = null;
    let towerKey = '';
    function buildTower(state) {
      if (tower) {
        scene.remove(tower);
        tower.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
        });
      }
      tower = new THREE.Group();
      const H = worldHeight(state);
      // Back wall + floor + side pillars.
      tower.add(mesh(new THREE.PlaneGeometry(WORLD_W + 3, H + 3), mat(W.panel, 3, 2, { color: 0x9aa3c7, glow: 0.22 }), 0, 0, -2.4));
      tower.add(mesh(new THREE.BoxGeometry(WORLD_W + 3, 0.5, 4.6), mat(W.background, 4, 1, { glow: 0.25 }), 0, -H / 2 - 0.55, 0));
      for (const sx of [-1, 1]) {
        tower.add(mesh(new THREE.BoxGeometry(0.7, H + 2.4, 1.4), mat(W.hero, 1, 4, { glow: 0.3 }), sx * (WORLD_W / 2 + 0.55), 0, -0.6));
        const cap = mesh(new THREE.SphereGeometry(0.52, 20, 16), mat(W.orbs, 1, 1, { glow: 0.6 }), sx * (WORLD_W / 2 + 0.55), H / 2 + 1.35, -0.6);
        tower.add(cap);
      }
      // Rear support columns.
      for (const cx of [-6, 0, 6]) {
        tower.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, H, 10), mat(W.panel, 1, 5, { color: 0xb8c2e8 }), cx, 0, -1.5));
      }
      // Girders: slanted wrapped beams + rivet orbs + edge light strip.
      for (const g of state.girders) {
        const x1 = toWorldX(state, 0);
        const x2 = toWorldX(state, state.W);
        const y1 = toWorldY(state, g.yLeft);
        const y2 = toWorldY(state, g.yRight);
        const len = Math.hypot(x2 - x1, y2 - y1);
        const ang = Math.atan2(y2 - y1, x2 - x1);
        const beam = mesh(new THREE.BoxGeometry(len, 0.3, 1.15), mat(W.hero, 6, 1, { glow: 0.38 }), (x1 + x2) / 2, (y1 + y2) / 2 - 0.15, 0);
        beam.rotation.z = ang;
        tower.add(beam);
        const strip = mesh(new THREE.BoxGeometry(len, 0.07, 1.2), mat(W.orbs, 8, 1, { glow: 0.85 }), (x1 + x2) / 2, (y1 + y2) / 2 + 0.02, 0);
        strip.rotation.z = ang;
        tower.add(strip);
        for (let i = 0; i < 12; i++) {
          const fx = x1 + ((x2 - x1) * (i + 0.5)) / 12;
          const fy = y1 + ((y2 - y1) * (i + 0.5)) / 12;
          tower.add(mesh(new THREE.SphereGeometry(0.09, 12, 10), mat(W.orbs, 1, 1, { glow: 0.7 }), fx, fy - 0.15, 0.62));
        }
      }
      // Ladders: wrapped rails + rungs.
      for (const lad of state.ladders) {
        const x = toWorldX(state, lad.x);
        const top = toWorldY(state, lad.topY);
        const bot = toWorldY(state, lad.bottomY);
        const hgt = Math.abs(bot - top);
        for (const dx of [-0.24, 0.24]) {
          tower.add(mesh(new THREE.CylinderGeometry(0.055, 0.055, hgt, 10), mat(W.orbs, 1, 3, { glow: 0.6 }), x + dx, (top + bot) / 2, 0.18));
        }
        const rungs = Math.max(3, Math.floor(hgt / 0.42));
        for (let i = 0; i <= rungs; i++) {
          const rung = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.48, 10), mat(W.letter, 1, 1, { glow: 0.55 }), x, top + ((bot - top) * i) / rungs, 0.18);
          rung.rotation.z = Math.PI / 2;
          tower.add(rung);
        }
      }
      scene.add(tower);
    }

    // The ship at the top, wrapped hull/dome/cannon, muzzle flash.
    const ship = new THREE.Group();
    const hull = mesh(new THREE.SphereGeometry(1, 28, 20), mat(W.panel, 3, 1, { glow: 0.4, metalness: 0.35, roughness: 0.45 }));
    hull.scale.set(1.55, 0.52, 0.62);
    ship.add(hull);
    const shipDome = mesh(new THREE.SphereGeometry(0.62, 24, 18), mat(W.background, 2, 1, { glow: 0.65, roughness: 0.3 }));
    shipDome.position.set(0, 0.34, 0);
    shipDome.scale.set(1, 0.78, 0.8);
    ship.add(shipDome);
    const cannon = mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.95, 14), mat(W.hero, 2, 1, { glow: 0.45 }));
    cannon.rotation.z = Math.PI / 2;
    cannon.position.set(1.75, -0.05, 0);
    ship.add(cannon);
    const engine = mesh(new THREE.SphereGeometry(0.34, 18, 14), mat(W.orbs, 1, 1, { glow: 1.1 }));
    engine.position.set(-1.5, -0.08, 0);
    engine.scale.set(1.5, 0.55, 0.7);
    ship.add(engine);
    for (const sz of [-1, 1]) {
      const fin = mesh(new THREE.BoxGeometry(0.7, 0.08, 0.55), mat(W.letter, 1, 1, { glow: 0.5 }), -0.9, 0.28, sz * 0.55);
      fin.rotation.x = sz * 0.5;
      ship.add(fin);
    }
    const flash = mesh(new THREE.SphereGeometry(0.34, 16, 12), mat(W.orbs, 1, 1, { glow: 1.6 }));
    flash.position.set(2.35, -0.05, 0);
    flash.visible = false;
    ship.add(flash);
    scene.add(ship);

    // Barrel pool: wrapped cylinders with band rings, rolling.
    const barrels = [];
    for (let i = 0; i < 36; i++) {
      const g = new THREE.Group();
      const body = mesh(new THREE.CylinderGeometry(1, 1, 0.66, 22), mat(W.hero, 2, 1, { glow: 0.42 }));
      body.rotation.x = Math.PI / 2;
      g.add(body);
      for (const bz of [-0.34, 0.34]) {
        const band = mesh(new THREE.TorusGeometry(0.8, 0.09, 10, 26), mat(W.panel, 2, 1, { glow: 0.55 }), 0, 0, bz);
        g.add(band);
      }
      const hub = mesh(new THREE.SphereGeometry(0.2, 14, 12), mat(W.orbs, 1, 1, { glow: 0.8 }), 0, 0, 0.36);
      g.add(hub);
      g.visible = false;
      scene.add(g);
      barrels.push(g);
    }

    // Native miniature astronaut climber (stands until the user's
    // travelling character model is ready, and when there is no pick).
    const native = new THREE.Group();
    const legL = new THREE.Group(); legL.position.set(-0.11, 0.42, 0);
    const legR = new THREE.Group(); legR.position.set(0.11, 0.42, 0);
    for (const leg of [legL, legR]) {
      leg.add(mesh(new THREE.BoxGeometry(0.15, 0.42, 0.17), mat(W.hero, 1, 1, { glow: 0.4 }), 0, -0.21, 0));
      leg.add(mesh(new THREE.BoxGeometry(0.17, 0.09, 0.26), mat(W.panel, 1, 1, { glow: 0.5 }), 0, -0.42, 0.04));
      native.add(leg);
    }
    const torso = mesh(new THREE.BoxGeometry(0.42, 0.4, 0.28), mat(W.hero, 1, 1, { glow: 0.48 }), 0, 0.62, 0);
    native.add(torso);
    native.add(mesh(new THREE.BoxGeometry(0.34, 0.42, 0.16), mat(W.panel, 1, 1, { glow: 0.45 }), 0, 0.64, -0.23));
    native.add(mesh(new THREE.SphereGeometry(0.09, 14, 12), mat(W.orbs, 1, 1, { glow: 1.0 }), 0, 0.66, 0.17));
    const armL = new THREE.Group(); armL.position.set(-0.27, 0.78, 0);
    const armR = new THREE.Group(); armR.position.set(0.27, 0.78, 0);
    for (const arm of [armL, armR]) {
      arm.add(mesh(new THREE.BoxGeometry(0.12, 0.4, 0.14), mat(W.hero, 1, 1, { glow: 0.42 }), 0, -0.2, 0));
      native.add(arm);
    }
    const helmet = mesh(new THREE.SphereGeometry(0.21, 22, 18), mat(W.orbs, 1, 1, { glow: 0.55, roughness: 0.35 }), 0, 1.0, 0);
    native.add(helmet);
    const visor = mesh(new THREE.SphereGeometry(0.155, 20, 16), mat(W.background, 1, 1, { glow: 0.8, roughness: 0.25 }), 0, 1.0, 0.09);
    visor.scale.set(0.92, 0.8, 0.72);
    native.add(visor);
    scene.add(native);

    // The miniature user character: travelling roster pick, real GLB.
    const traveller = createTravellingEmbodiment({
      parent: scene,
      surface: 'dk-hero',
      procSize: { ...MINIATURE_SIZE },
    });

    let raf = 0;
    let last = performance.now();
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const state = stateRef.current;
      if (!state) return;
      const t = timeRef.current || 0;

      const key2 = `${state.W}x${state.H}`;
      if (key2 !== towerKey) {
        towerKey = key2;
        buildTower(state);
      }

      // Camera fits the whole tower on any screen shape, with a
      // gentle lean toward the hero (never a lock or a swing).
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      if (renderer.domElement.width !== Math.floor(w * renderer.getPixelRatio())
        || renderer.domElement.height !== Math.floor(h * renderer.getPixelRatio())) {
        renderer.setSize(w, h, false);
      }
      const aspect = w / h;
      camera.aspect = aspect;
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const fitZ = Math.max(
        (WORLD_W + 1.6) / (2 * tan * aspect),
        (worldHeight(state) + 1.8) / (2 * tan),
      );
      const pose = heroPose(state);
      camera.position.set(pose.x * 0.1, pose.y * 0.06, fitZ);
      camera.lookAt(pose.x * 0.06, pose.y * 0.03, 0);
      camera.updateProjectionMatrix();

      floaters.rotation.z = Math.sin(t * 0.12) * 0.05;
      floaters.position.y = Math.sin(t * 0.5) * 0.25;

      const sp = shipPose(state, t);
      ship.position.set(sp.x, sp.y, 0);
      ship.rotation.z = Math.sin(t * 1.1) * 0.04;
      flash.visible = sp.flash;

      for (let i = 0; i < barrels.length; i++) {
        const b = state.barrels[i];
        const g = barrels[i];
        if (!b) { g.visible = false; continue; }
        const bp = barrelPose(state, b);
        g.visible = true;
        g.position.set(bp.x, bp.y, 0);
        g.scale.setScalar(bp.r);
        g.rotation.z = -bp.rot;
      }

      // Miniature user character replaces the native climber the
      // moment its model is ready.
      const showing = traveller.update({
        x: pose.x,
        y: pose.y,
        z: 0,
        yaw: pose.yaw,
        speed: pose.speed,
        moving: pose.moving,
        pose: pose.pose,
        dt,
        now: t,
      });
      native.visible = !showing;
      if (!showing) {
        native.position.set(pose.x, pose.y, 0);
        native.rotation.y = pose.yaw;
        const swing = pose.moving ? Math.sin(t * 11) * 0.65 : 0;
        legL.rotation.x = swing;
        legR.rotation.x = -swing;
        if (pose.airborne) {
          armL.rotation.x = -2.7;
          armR.rotation.x = -2.9;
          legL.rotation.x = 0.5;
          legR.rotation.x = -0.35;
        } else if (pose.climbing) {
          armL.rotation.x = -2.4 + Math.sin(t * 7) * 0.5;
          armR.rotation.x = -2.4 - Math.sin(t * 7) * 0.5;
        } else {
          armL.rotation.x = -swing * 0.8;
          armR.rotation.x = swing * 0.8;
        }
        native.rotation.z = state.status === 'dying' ? Math.sin(t * 18) * 0.35 : 0;
        const bob = pose.moving && !pose.airborne ? Math.abs(Math.sin(t * 11)) * 0.04 : 0;
        native.position.y = pose.y + bob;
      }

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      traveller.dispose();
      for (const d of disposables) {
        if (d && typeof d.dispose === 'function') d.dispose();
      }
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) m.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [stateRef, timeRef]);

  if (failed) {
    return (
      <div
        className="absolute inset-0 flex items-center justify-center px-8 text-center"
        style={{
          backgroundImage: `linear-gradient(rgba(4,6,16,0.72), rgba(4,6,16,0.72)), url(${W.panel})`,
          backgroundSize: 'cover',
        }}
      >
        <p className="max-w-sm text-zinc-200">
          The 3D tower could not start on this device. Your score and the
          leaderboard still work — try reloading, or open DK Hero in a
          browser with WebGL turned on.
        </p>
      </div>
    );
  }
  return <div ref={hostRef} className="absolute inset-0" aria-label="DK Hero 3D tower" />;
}
