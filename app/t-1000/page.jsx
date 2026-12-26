'use client';

// T-1000 — contents replaced Dec 26 2026 (undecided batch 4)
// from Merlin's own repo highland88999-commits/T-1000 (private,
// last pushed 2026-08-12): "Liquid Metal Holo-Dome". A chrome
// blob siphons from a rippling liquid pool inside a dome; inject
// your own image/video and it becomes the reflection, the
// displacement and the dome itself. Four modes: Liquid
// Reflection, Fluid Displacement, Sharp Displacement, Holo-Dome
// Theater. Adapted to house law only: telemetry
// scripts and their embedded keys stripped, CDN three r128
// replaced with house three + addons (OrbitControls, bloom),
// rectangle buttons become circle orbs under the screen, the
// catalog hero wrap seeds the dome so the metal has something
// to reflect before you inject media, the siphon wobble is
// measured from its rest shape (his version accumulated drift),
// the pool ripple lifts vertically (his displaced sideways
// after the plane rotation), and the blob sphere is 128
// segments instead of 256 so phones hold the frame rate.
// Drag to orbit, pinch/scroll to zoom, tap the dome to hide the
// words.

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import OrbButton from '@/components/world/OrbButton';
import { guardCanvasContext } from '../../lib/scene-context-guard.js';

const WRAP = '/textures/worlds-creatures-dark/t-1000';
const MODES = [
  'Mode 1: Liquid Reflection',
  'Mode 2: Fluid Displacement',
  'Mode 3: Sharp Displacement',
  'Mode 4: Holo-Dome Theater',
];

export default function T1000Page() {
  const canvasRef = useRef(null);
  const fileRef = useRef(null);
  const apiRef = useRef(null);
  const [mode, setMode] = useState(1);
  const [bloom, setBloom] = useState(false);
  const [muted, setMuted] = useState(true);
  const [hasVideo, setHasVideo] = useState(false);
  const [words, setWords] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    const guard = guardCanvasContext(canvas, { label: 'T-1000' });

    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);
    camera.position.set(0, 3, 15);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.minDistance = 5;
    controls.maxDistance = 45;
    controls.target.set(0, 3.5, 0);

    let dragging = false;
    const onChange = () => { dragging = true; };
    const onDown = () => { dragging = false; };
    const onUp = () => { if (!dragging) setWords((w) => !w); };
    controls.addEventListener('change', onChange);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);

    const scene1 = new THREE.Scene();
    const scene2 = new THREE.Scene();
    const scene3 = new THREE.Scene();
    let activeScene = scene1;
    let currentMode = 1;
    let bloomEnabled = false;

    const renderPass = new RenderPass(activeScene, camera);
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 1.5, 0.4, 0.85);
    bloomPass.threshold = 0.15;
    bloomPass.strength = 1.8;
    bloomPass.radius = 0.6;
    const composer = new EffectComposer(renderer);
    composer.addPass(renderPass);
    composer.addPass(bloomPass);

    [scene1, scene2, scene3].forEach((scene) => {
      scene.add(new THREE.AmbientLight(0xffffff, 1.5));
      const point = new THREE.PointLight(0x00ffff, 2, 50);
      point.position.set(0, 5, 0);
      scene.add(point);
    });

    const domeGeo = new THREE.SphereGeometry(60, 64, 40);
    const domeMat = new THREE.MeshBasicMaterial({ color: 0x222222, side: THREE.BackSide });
    [scene1, scene2, scene3].forEach((scene) => scene.add(new THREE.Mesh(domeGeo, domeMat)));

    const poolGeo = new THREE.PlaneGeometry(30, 30, 128, 128);
    poolGeo.rotateX(-Math.PI / 2);
    const poolBase = poolGeo.attributes.position.array.slice();
    const poolMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1.0, roughness: 0.05 });
    scene1.add(new THREE.Mesh(poolGeo, poolMat));
    scene2.add(new THREE.Mesh(poolGeo, poolMat.clone()));

    const sphereGeo = new THREE.SphereGeometry(2, 128, 128);
    const siphonGeo = new THREE.CylinderGeometry(0.8, 1.5, 3, 64, 64, true);
    const siphonBase = siphonGeo.attributes.position.array.slice();
    const metalMat1 = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1.0, roughness: 0.0 });
    const metalMat2 = new THREE.MeshStandardMaterial({
      color: 0xaaaaaa, metalness: 0.7, roughness: 0.3, displacementScale: 0.6,
    });

    const blobGroup1 = new THREE.Group();
    const mainSphere1 = new THREE.Mesh(sphereGeo, metalMat1);
    mainSphere1.position.y = 3.5;
    const siphon1 = new THREE.Mesh(siphonGeo, metalMat1);
    siphon1.position.y = 1.5;
    blobGroup1.add(mainSphere1, siphon1);
    scene1.add(blobGroup1);

    const blobGroup2 = new THREE.Group();
    const mainSphere2 = new THREE.Mesh(sphereGeo, metalMat2);
    mainSphere2.position.y = 3.5;
    const siphon2 = new THREE.Mesh(siphonGeo, metalMat2);
    siphon2.position.y = 1.5;
    blobGroup2.add(mainSphere2, siphon2);
    scene2.add(blobGroup2);

    let activeVideo = null;
    let activeUrl = null;
    const applyTexture = (texture) => {
      texture.mapping = THREE.EquirectangularReflectionMapping;
      texture.colorSpace = THREE.SRGBColorSpace;
      scene1.environment = texture;
      scene2.environment = texture;
      domeMat.map = texture;
      domeMat.color.set(0xffffff);
      domeMat.needsUpdate = true;
      poolMat.envMap = texture;
      poolMat.needsUpdate = true;
      metalMat1.envMap = texture;
      metalMat1.needsUpdate = true;
      metalMat2.map = texture;
      metalMat2.displacementMap = texture;
      metalMat2.needsUpdate = true;
    };

    // Seed reflection: the catalog hero wrap, until media is injected.
    new THREE.TextureLoader().load(`${WRAP}-hero.jpg`, (texture) => applyTexture(texture));

    apiRef.current = {
      nextMode() {
        currentMode = currentMode === 4 ? 1 : currentMode + 1;
        if (currentMode === 1) activeScene = scene1;
        if (currentMode === 2) { activeScene = scene2; metalMat2.displacementScale = 0.6; metalMat2.needsUpdate = true; }
        if (currentMode === 3) { activeScene = scene2; metalMat2.displacementScale = 1.5; metalMat2.needsUpdate = true; }
        if (currentMode === 4) activeScene = scene3;
        renderPass.scene = activeScene;
        return currentMode;
      },
      setBloom(on) { bloomEnabled = on; },
      inject(file) {
        if (!file) return false;
        if (activeUrl) URL.revokeObjectURL(activeUrl);
        activeUrl = URL.createObjectURL(file);
        const kind = file.type.split('/')[0];
        if (activeVideo) { activeVideo.pause(); activeVideo.removeAttribute('src'); activeVideo = null; }
        if (kind === 'video') {
          const video = document.createElement('video');
          video.src = activeUrl;
          video.loop = true;
          video.muted = true;
          video.setAttribute('playsinline', '');
          video.play().catch(() => {});
          activeVideo = video;
          applyTexture(new THREE.VideoTexture(video));
          return true;
        }
        if (kind === 'image') {
          const img = new Image();
          img.onload = () => {
            const texture = new THREE.Texture(img);
            texture.needsUpdate = true;
            applyTexture(texture);
          };
          img.src = activeUrl;
          return false;
        }
        return false;
      },
      toggleMute() {
        if (!activeVideo) return true;
        activeVideo.muted = !activeVideo.muted;
        return activeVideo.muted;
      },
    };

    let raf = 0;
    const resize = () => {
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    const clock = new THREE.Clock();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (guard.isLost()) return;
      const time = clock.getElapsedTime();
      controls.update();
      if (currentMode !== 4) {
        const poolPos = poolGeo.attributes.position;
        for (let i = 0; i < poolPos.count; i += 1) {
          const x = poolBase[i * 3];
          const z = poolBase[i * 3 + 2];
          const dist = Math.sqrt(x * x + z * z);
          poolPos.setY(i, Math.sin(dist * 1.5 - time * 3) * 0.2 + Math.cos(x * 0.5 + time) * 0.1);
        }
        poolGeo.computeVertexNormals();
        poolPos.needsUpdate = true;
        const siphonPos = siphonGeo.attributes.position;
        for (let i = 0; i < siphonPos.count; i += 1) {
          const y = siphonBase[i * 3 + 1];
          siphonPos.setX(i, siphonBase[i * 3] + Math.sin(y * 5 - time * 4) * 0.005);
          siphonPos.setZ(i, siphonBase[i * 3 + 2] + Math.cos(y * 5 - time * 4) * 0.005);
        }
        siphonGeo.computeVertexNormals();
        siphonPos.needsUpdate = true;
        blobGroup1.rotation.y = time * 0.2;
        blobGroup2.rotation.y = time * 0.2;
      }
      if (bloomEnabled) composer.render();
      else renderer.render(activeScene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      controls.removeEventListener('change', onChange);
      controls.dispose();
      guard.dispose();
      if (activeVideo) activeVideo.pause();
      if (activeUrl) URL.revokeObjectURL(activeUrl);
      apiRef.current = null;
      composer.dispose();
      renderer.dispose();
    };
  }, []);

  const nextMode = () => {
    if (apiRef.current) setMode(apiRef.current.nextMode());
  };
  const toggleBloom = () => {
    const on = !bloom;
    setBloom(on);
    if (apiRef.current) apiRef.current.setBloom(on);
  };
  const onFile = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file && apiRef.current) {
      setHasVideo(apiRef.current.inject(file));
      setMuted(true);
    }
    e.target.value = '';
  };
  const toggleMute = () => {
    if (apiRef.current) setMuted(apiRef.current.toggleMute());
  };

  return (
    <main style={{
      minHeight: '100dvh', display: 'flex', flexDirection: 'column', background: '#000',
      color: '#0ff', fontFamily: '"Courier New", Courier, monospace',
    }}>
      <header style={{
        padding: '14px 16px 8px', textAlign: 'center',
        background: `linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0.55)), url(${WRAP}-panel.jpg) center/cover`,
        borderBottom: '1px solid rgba(0,255,255,0.3)',
      }}>
        <h1 style={{
          margin: 0, letterSpacing: 3, fontSize: 'clamp(18px, 5.5vw, 30px)', textTransform: 'uppercase',
          backgroundImage: `url(${WRAP}-letter.jpg)`, backgroundSize: 'cover',
          WebkitBackgroundClip: 'text', backgroundClip: 'text', color: '#bffcff',
          textShadow: '0 0 12px rgba(0,255,255,0.5)',
        }}>Liquid Metal Holo-Dome</h1>
        {words && (
          <p style={{ margin: '4px 0 6px', fontSize: 12, opacity: 0.85 }}>
            Inject Media Feed: your image or video becomes the metal. Drag to orbit.
          </p>
        )}
      </header>

      <section style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <canvas ref={canvasRef} aria-label="Liquid metal blob in a holo-dome"
          style={{ flex: 1, width: '100%', minHeight: 0, display: 'block', cursor: 'grab', touchAction: 'none' }} />
        <p aria-live="polite" style={{
          margin: 0, padding: '10px 16px 2px', textAlign: 'center', fontSize: 'clamp(15px,4.5vw,22px)',
          letterSpacing: 3, textTransform: 'uppercase', textShadow: '0 0 10px rgba(0,255,255,0.8)',
          opacity: words ? 1 : 0.25, transition: 'opacity 0.3s ease',
        }}>{MODES[mode - 1]}</p>
      </section>

      <input ref={fileRef} type="file" accept="image/*,video/*" onChange={onFile}
        aria-label="Inject media feed" style={{ display: 'none' }} />
      <nav aria-label="Holo-Dome controls" style={{
        display: 'flex', gap: 14, justifyContent: 'center', alignItems: 'center',
        padding: '12px 16px calc(12px + env(safe-area-inset-bottom))', flexWrap: 'wrap',
      }}>
        <OrbButton size={76} accent="#0ff" art={`${WRAP}-orbs.jpg`}
          ariaLabel="Next mode" onClick={nextMode}>
          <span>MODE</span>
        </OrbButton>
        <OrbButton size={68} accent="#0ff" art={`${WRAP}-orbs.jpg`}
          ariaLabel="Inject media feed (image or video)"
          onClick={() => fileRef.current && fileRef.current.click()}>
          <span>INJECT</span>
        </OrbButton>
        <OrbButton size={68} accent="#0ff" art={`${WRAP}-orbs.jpg`} active={bloom}
          ariaLabel={bloom ? 'Disable bloom glow' : 'Enable bloom glow'} onClick={toggleBloom}>
          <span>BLOOM</span>
        </OrbButton>
        <OrbButton size={68} accent="#0ff" art={`${WRAP}-orbs.jpg`} active={hasVideo && !muted}
          disabled={!hasVideo}
          ariaLabel={muted ? 'Unmute audio' : 'Mute audio'} onClick={toggleMute}>
          <span>{muted ? 'UNMUTE' : 'MUTE'}</span>
        </OrbButton>
      </nav>
    </main>
  );
}
