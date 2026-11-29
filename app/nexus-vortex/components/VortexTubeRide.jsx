'use client';

// VortexTubeRide — the vortex tube drop sequence (Merlin, 2026-10-29).
//
// The rider drops into a solid, opaque tube. Watchers see the OUTSIDE
// skin spinning; the rider inside sees only the INSIDE skin — never both.
// The tube spins around the rider; the rider does NOT spin (no motion
// sickness): the camera auto-fixes to look straight forward for the whole
// ride, so the destination program renders in front of them at the end.
//
// CGI sweep (Nov 2026): both tube walls wear a guaranteed textured CGI
// skin — a procedural deep-space nebula painted at once, with the photo
// skin layered over it when it arrives (never a flat colour, even if the
// photo fails to load). The tube is lit (ambient + point lights + a
// headlamp riding with the camera), gold guide rings run down its length,
// and the 3rd-person rider is a real textured 3D medallion, not a sprite.
// There is no 2D fallback any more: without WebGL the ride holds a still
// deep-space frame for the ride length, then arrives.
//
// Reusable: Collapse Run renders this when the floor catches the runner
// (the tube "spawns under where they fall"). Props:
//   outsideSkin, insideSkin — site paths from pickVortexWraps()
//   skinPalette            — css colours tinting the procedural nebula skin
//   destinationName        — shown at the tube's end
//   durationMs             — ride length (default 8s)
//   onDone                 — called when the ride completes

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { flightProgress } from '../lib/vortex.js';
import {
  VORTEX_RIDE_MS,
  TUBE_SPIN_RAD_PER_SEC,
  TUBE_LENGTH,
  TUBE_RADIUS,
  tubeSpinAngle,
  tubeCameraZ,
} from '../lib/tube.js';

// ---------------------------------------------------------------------------
// Procedural deep-space skin — the guaranteed texture under every tube
// wall. Painted once per wall from a seeded PRNG, so the nebula is stable
// for the ride. A photo skin replaces it on load; a failed load simply
// keeps it. The wall is never flat-coloured.
// ---------------------------------------------------------------------------

function tubeSkinRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
}

function makeTubeSkinTexture(palette, seed) {
  const cols =
    Array.isArray(palette) && palette.length > 0
      ? palette
      : ['#7b2ff7', '#00e5ff', '#ffd700', '#ffffff'];
  const rng = tubeSkinRng(seed);
  const W = 512;
  const H = 256;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#04050d';
  ctx.fillRect(0, 0, W, H);
  // Soft nebula blobs in the palette colours.
  for (let i = 0; i < 26; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const r = 24 + rng() * 70;
    const c = cols[Math.floor(rng() * cols.length)];
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, hexToRgba(c, 0.32));
    g.addColorStop(1, hexToRgba(c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Star specks.
  for (let i = 0; i < 260; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const r = 0.5 + rng() * 1.3;
    const c = rng() < 0.75 ? '#ffffff' : cols[Math.floor(rng() * cols.length)];
    ctx.globalAlpha = 0.35 + rng() * 0.65;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = 4;
  return tex;
}

export default function VortexTubeRide({
  outsideSkin,
  insideSkin,
  skinPalette = null,
  destinationName,
  durationMs = VORTEX_RIDE_MS,
  onDone,
  // 3rd person: the rider's character flies ahead of the camera, in front
  // of them (Merlin, 2026-10-29). 1st person: through their eyes — no
  // character shown, as before.
  characterPreview = null,
  perspective = '1st',
}) {
  const mountRef = useRef(null);
  const doneRef = useRef(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [arriving, setArriving] = useState(false);
  const [exitVisible, setExitVisible] = useState(false);

  // No WebGL, no 2D fallback: hold a still deep-space frame for the ride
  // length, then arrive — the journey contract stands without a canvas.
  useEffect(() => {
    if (!webglFailed) return undefined;
    const t = setTimeout(() => {
      if (doneRef.current) return;
      doneRef.current = true;
      if (onDone) onDone();
    }, durationMs);
    return () => clearTimeout(t);
  }, [webglFailed, durationMs, onDone]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mount = mountRef.current;
    if (!mount || webglFailed) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglFailed(true);
      return;
    }
    const W = () => mount.clientWidth || window.innerWidth;
    const H = () => mount.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(W(), H());
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.Fog(0x000000, 25, TUBE_LENGTH);

    const camera = new THREE.PerspectiveCamera(72, W() / H(), 0.1, TUBE_LENGTH + 60);
    camera.position.set(0, 0, 8);
    // Auto-fix: the one true forward. Re-applied every frame so the
    // rider always faces the destination, never the spin.
    const lookForward = () => camera.lookAt(0, 0, -TUBE_LENGTH);
    lookForward();

    // The tube: one open cylinder, two skins — outside wall for
    // watchers (FrontSide), inside wall for the rider (DoubleSide, so
    // the lights inside the tube shade it correctly).
    const geo = new THREE.CylinderGeometry(TUBE_RADIUS, TUBE_RADIUS, TUBE_LENGTH, 48, 1, true);
    geo.rotateX(Math.PI / 2); // long axis -> Z
    geo.translate(0, 0, -TUBE_LENGTH / 2 + 8); // mouth behind the camera
    const tubeGroup = new THREE.Group();

    const loader = new THREE.TextureLoader();
    const prepTex = (url, rx, ry, seed) => {
      // The procedural nebula is the map from the first frame — the wall
      // is textured even before (or without) the photo skin.
      const baseTex = makeTubeSkinTexture(skinPalette, seed);
      const mat = new THREE.MeshStandardMaterial({
        map: baseTex,
        emissiveMap: baseTex,
        emissive: 0xffffff,
        emissiveIntensity: 0.35,
        roughness: 0.85,
        metalness: 0.2,
      });
      if (url) {
        loader.load(
          url,
          (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(rx, ry); // stretched to fit the tube
            tex.anisotropy = 4;
            baseTex.dispose();
            mat.map = tex;
            mat.emissiveMap = tex;
            mat.needsUpdate = true;
          },
          undefined,
          () => { /* the procedural nebula stays — never a flat wall */ }
        );
      }
      return mat;
    };
    const outer = new THREE.Mesh(geo, prepTex(outsideSkin, 4, 3, 11));
    outer.material.side = THREE.FrontSide;
    const inner = new THREE.Mesh(geo, prepTex(insideSkin, 4, 3, 77));
    inner.material.side = THREE.DoubleSide;
    inner.scale.setScalar(0.995); // no z-fighting between the walls
    tubeGroup.add(outer, inner);

    // Lit tube detail: gold guide rings down the tube, spun with it.
    const guideRingMat = new THREE.MeshStandardMaterial({
      color: 0xffd700, metalness: 0.9, roughness: 0.25,
      emissive: 0x664400, emissiveIntensity: 0.5,
    });
    const guideRings = [];
    for (const z of [-10, -34, -58, -82, -106]) {
      const guide = new THREE.Mesh(
        new THREE.TorusGeometry(TUBE_RADIUS * 0.99, 0.07, 10, 64),
        guideRingMat
      );
      guide.position.set(0, 0, z);
      tubeGroup.add(guide);
      guideRings.push(guide);
    }
    scene.add(tubeGroup);

    // The tube is lit, not flat: ambient fill, gold/cyan/violet points
    // down the tunnel, and a headlamp riding with the camera so the wall
    // ahead always reads.
    scene.add(new THREE.AmbientLight(0x8899bb, 0.5));
    for (const { z, color } of [
      { z: -20, color: 0xffd700 },
      { z: -60, color: 0x00e5ff },
      { z: -95, color: 0x7b2ff7 },
    ]) {
      const light = new THREE.PointLight(color, 120, 60, 2);
      light.position.set(0, 0, z);
      scene.add(light);
    }
    const headlamp = new THREE.PointLight(0xffffff, 50, 40, 2);
    scene.add(headlamp);

    // Exit glow at the far end — the destination ahead.
    const ringGeo = new THREE.TorusGeometry(TUBE_RADIUS * 0.7, 0.12, 12, 48);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xffd700, transparent: true, opacity: 0.9 })
    );
    ring.position.set(0, 0, -TUBE_LENGTH + 12);
    scene.add(ring);

    // The rider's character in 3rd person: a textured 3D medallion
    // flying ahead of the camera — seen in front of them, never spinning
    // with the tube. A real circle mesh wearing the portrait texture,
    // with a textured halo plane behind it and a gold ring, so it reads
    // as an in-world spirit orb, never a UI card
    // (Merlin, 2026-10-29 — the square sprite looked like a card).
    const showRider = perspective === '3rd' && characterPreview;
    let riderGroup = null;
    let riderMats = [];
    // The medallion stays invisible until the portrait texture has
    // actually arrived — otherwise the untextured medallion flashes
    // inside the ring on slow connections (caught on video,
    // 2026-10-29). The fade clock starts at load, not at ride start.
    let portraitReady = false;
    let portraitReadyAt = 0;
    if (showRider) {
      riderGroup = new THREE.Group();
      const portraitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false });
      const portrait = new THREE.Mesh(new THREE.CircleGeometry(1.15, 48), portraitMat);
      portrait.renderOrder = 5;
      riderGroup.add(portrait);
      // Soft halo behind the portrait.
      const haloMat = new THREE.MeshBasicMaterial({
        transparent: true, opacity: 0, depthTest: false,
        blending: THREE.AdditiveBlending, color: 0xffc860,
      });
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), haloMat);
      halo.renderOrder = 4;
      riderGroup.add(halo);
      // Thin gold ring around the medallion, slowly turning.
      const ringGeo = new THREE.RingGeometry(1.22, 1.34, 48);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffd700, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthTest: false, side: THREE.DoubleSide,
      });
      const medallionRing = new THREE.Mesh(ringGeo, ringMat);
      medallionRing.renderOrder = 6;
      riderGroup.add(medallionRing);
      riderMats = [portraitMat, haloMat, ringMat];
      riderGroup.userData.ring = medallionRing;
      scene.add(riderGroup);
      const S = 512;
      const medallionOf = (img) => {
        const cv = document.createElement('canvas');
        cv.width = cv.height = S;
        const ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0, S, S);
        // Punch a feathered circular window: opaque center, soft edge.
        ctx.globalCompositeOperation = 'destination-in';
        const g = ctx.createRadialGradient(S / 2, S / 2, S * 0.30, S / 2, S / 2, S * 0.5);
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(0.86, 'rgba(0,0,0,1)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, S, S);
        // Halo texture: warm radial glow.
        const hc = document.createElement('canvas');
        hc.width = hc.height = 256;
        const hctx = hc.getContext('2d');
        const hg = hctx.createRadialGradient(128, 128, 10, 128, 128, 128);
        hg.addColorStop(0, 'rgba(255,200,110,0.55)');
        hg.addColorStop(0.5, 'rgba(255,170,80,0.18)');
        hg.addColorStop(1, 'rgba(255,160,60,0)');
        hctx.fillStyle = hg;
        hctx.fillRect(0, 0, 256, 256);
        return { portrait: cv, halo: hc };
      };
      loader.load(
        characterPreview,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          const img = tex.image;
          const { portrait: pcv, halo: hcv } = medallionOf(img);
          const ptex = new THREE.CanvasTexture(pcv);
          ptex.colorSpace = THREE.SRGBColorSpace;
          portraitMat.map = ptex;
          portraitMat.needsUpdate = true;
          const htex = new THREE.CanvasTexture(hcv);
          htex.colorSpace = THREE.SRGBColorSpace;
          haloMat.map = htex;
          haloMat.needsUpdate = true;
          tex.dispose();
          portraitReady = true;
          portraitReadyAt = performance.now();
        },
        undefined,
        () => { scene.remove(riderGroup); riderGroup = null; }
      );
    }

    const start = performance.now();
    let raf = 0;
    const onResize = () => {
      camera.aspect = W() / H();
      camera.updateProjectionMatrix();
      renderer.setSize(W(), H());
    };
    window.addEventListener('resize', onResize);

    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      setArriving(true);
      setTimeout(() => { if (onDone) onDone(); }, 650);
    };

    const loop = (now) => {
      const elapsed = now - start;
      const progress = flightProgress(elapsed, durationMs);

      // The vortex spins; the rider does not.
      if (!reduceMotion) tubeGroup.rotation.z = tubeSpinAngle(elapsed);
      ring.rotation.z = reduceMotion ? 0 : -elapsed / 900;

      // Forward through the tube, eased.
      camera.position.z = tubeCameraZ(progress);
      lookForward(); // auto-fix, every frame
      headlamp.position.copy(camera.position);

      // The 3rd-person rider medallion: steady ahead of the camera,
      // gentle bob, gold ring slowly turning — never rolling with the tube.
      // Fades in only after the portrait texture has arrived (never a
      // square flash), over ~900ms from load, gentle bob, gold ring
      // slowly turning — never rolling with the tube.
      if (riderGroup) {
        riderGroup.position.set(0, 0.2 + Math.sin(elapsed / 450) * 0.15, camera.position.z - 9);
        riderGroup.lookAt(camera.position);
        riderGroup.userData.ring.rotation.z = reduceMotion ? 0 : elapsed / 1400;
        const fade = portraitReady ? Math.min(1, (now - portraitReadyAt) / 900) : 0;
        const targets = [0.95, 0.5, 0.85];
        riderMats.forEach((m, i) => { m.opacity = targets[i] * fade; });
      }

      // Destination renders ahead in the last stretch.
      if (progress > 0.72) setExitVisible(true);

      renderer.render(scene, camera);
      if (progress >= 1) { finish(); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      geo.dispose();
      ringGeo.dispose();
      guideRings.forEach((g) => g.geometry.dispose());
      guideRingMat.dispose();
      outer.material.map?.dispose();
      inner.material.map?.dispose();
      outer.material.dispose();
      inner.material.dispose();
      ring.material.dispose();
      if (riderGroup) {
        scene.remove(riderGroup);
        riderGroup.traverse((o) => {
          if (o.material) {
            o.material.map?.dispose();
            o.material.dispose();
          }
          if (o.geometry) o.geometry.dispose();
        });
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [webglFailed, outsideSkin, insideSkin, skinPalette, destinationName, durationMs, onDone]);

  if (webglFailed) {
    return (
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center, #0a1030 0%, #020306 70%)' }}>
        <div
          aria-hidden="true"
          style={{
            position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '24px',
          }}
        >
          <p style={{ color: '#ffd700', letterSpacing: '6px', textTransform: 'uppercase', fontSize: '12px', margin: '0 0 10px' }}>
            Approaching
          </p>
          <p style={{ color: '#fff', fontSize: 'clamp(1.6rem, 6vw, 2.6rem)', letterSpacing: '3px', margin: 0 }}>
            {destinationName}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#000' }}>
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} aria-label="Vortex tube ride" />
      {/* The destination renders in front of the rider at the ride's end. */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', textAlign: 'center',
          pointerEvents: 'none', opacity: exitVisible ? 1 : 0,
          transition: 'opacity 1.2s ease', padding: '24px',
        }}
      >
        <p style={{ color: '#ffd700', letterSpacing: '6px', textTransform: 'uppercase', fontSize: '12px', margin: '0 0 10px' }}>
          Approaching
        </p>
        <p style={{ color: '#fff', fontSize: 'clamp(1.6rem, 6vw, 2.6rem)', letterSpacing: '3px', margin: 0 }}>
          {destinationName}
        </p>
      </div>
      {/* Exit fade */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute', inset: 0, background: '#fff', pointerEvents: 'none',
          opacity: arriving ? 1 : 0, transition: 'opacity 0.6s ease',
        }}
      />
    </div>
  );
}
