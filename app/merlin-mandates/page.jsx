'use client';

// Merlin Mandates — contents replaced Dec 26 2026 (undecided
// batch 4) from Merlin's own repo
// highland88999-commits/Merlin-Mandates (public, last pushed
// 2026-08-12). FLAG, plainly: that repo holds NO mandates text.
// Its one program is "INNODIGYM | QUANTUM ARCADE" — a bloomed
// video plane over stepped arcade particles, SHOP NOW! / KAPOW!
// impact text, and a click-through to the INNODIGYM P1 Plus
// product page. That program is what stands here now, as
// ordered; the old mandate-ledger interpretation is gone.
// Adapted to house law only: telemetry scripts and
// their embedded keys stripped, CDN three replaced with house
// three + addons, click-anywhere-to-shop replaced with a SHOP
// circle orb (no surprise navigation), pause orb, catalog wrap
// on the header panel and orb faces. Video and product link
// are his, unchanged.

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import OrbButton from '@/components/world/OrbButton';
import { guardCanvasContext } from '../../lib/scene-context-guard.js';

const WRAP = '/textures/worlds-gods-heroes/merlin-mandates';
const VIDEO = 'https://files.catbox.moe/xvrnpk.mp4';
const SHOP = 'https://innodigym.com/products/innodigym-p1-plus';
const PARTICLES = 12000;

export default function MerlinMandatesPage() {
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [impact, setImpact] = useState('');

  // His timing sequence: 7.5s quiet, SHOP NOW! 2s, KAPOW! 1.5s, repeat.
  useEffect(() => {
    if (paused) { setImpact(''); return undefined; }
    let alive = true;
    const timers = [];
    const cycle = () => {
      timers.push(setTimeout(() => {
        if (!alive) return;
        setImpact('SHOP NOW!');
        timers.push(setTimeout(() => {
          if (!alive) return;
          setImpact('KAPOW!');
          timers.push(setTimeout(() => {
            if (!alive) return;
            setImpact('');
            cycle();
          }, 1500));
        }, 2000));
      }, 7500));
    };
    cycle();
    return () => { alive = false; timers.forEach(clearTimeout); };
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return undefined;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const guard = guardCanvasContext(canvas, { label: 'QUANTUM ARCADE' });
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
    camera.position.z = 6;

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 1.5, 0.4, 0.85);
    bloom.strength = 1.0;
    composer.addPass(bloom);

    const videoTex = new THREE.VideoTexture(video);
    const videoMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.5, 2.5),
      new THREE.MeshBasicMaterial({ map: videoTex }),
    );
    scene.add(videoMesh);
    video.play().catch(() => {});

    // Stepped "platform tier" particles, his distribution.
    const pos = new Float32Array(PARTICLES * 3);
    const originals = new Float32Array(PARTICLES * 3);
    for (let i = 0; i < PARTICLES; i += 1) {
      const tier = Math.floor(Math.random() * 8) - 4;
      pos[i * 3] = (Math.random() - 0.5) * 15;
      pos[i * 3 + 1] = tier * 1.2;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 10;
      originals[i * 3] = pos[i * 3];
      originals[i * 3 + 1] = pos[i * 3 + 1];
      originals[i * 3 + 2] = pos[i * 3 + 2];
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
      size: 0.04, color: 0x00ffff, blending: THREE.AdditiveBlending,
      transparent: true, opacity: 0.7,
    }));
    scene.add(particles);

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

    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (pausedRef.current || guard.isLost()) return;
      const time = performance.now() * 0.001;
      const arr = particles.geometry.attributes.position.array;
      for (let i = 0; i < PARTICLES; i += 1) {
        const xShift = ((time * 2 + originals[i * 3]) % 15) - 7.5;
        arr[i * 3] = Math.floor(xShift * 5) / 5;
        arr[i * 3 + 1] = originals[i * 3 + 1] + Math.sin(time * 10 + i) * 0.02;
      }
      particles.geometry.attributes.position.needsUpdate = true;
      videoMesh.position.y = Math.sin(time * 0.5) * 0.1;
      composer.render();
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      guard.dispose();
      video.pause();
      videoTex.dispose();
      videoMesh.geometry.dispose();
      videoMesh.material.dispose();
      pGeo.dispose();
      particles.material.dispose();
      composer.dispose();
      renderer.dispose();
    };
  }, []);

  const togglePause = () => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
    const v = videoRef.current;
    if (v) { if (pausedRef.current) v.pause(); else v.play().catch(() => {}); }
  };

  return (
    <main style={{
      minHeight: '100dvh', display: 'flex', flexDirection: 'column', background: '#000',
      color: '#fff', fontFamily: '"Orbitron", system-ui, sans-serif',
    }}>
      <header style={{
        padding: '14px 16px 8px', textAlign: 'center',
        background: `linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0.55)), url(${WRAP}-panel.jpg) center/cover`,
        borderBottom: '1px solid rgba(0,255,255,0.4)',
      }}>
        <h1 style={{
          margin: 0, color: '#0ff', fontSize: 'clamp(24px, 7vw, 40px)', fontWeight: 900,
          textShadow: '0 0 15px #0ff',
          backgroundImage: `url(${WRAP}-letter.jpg)`, backgroundSize: 'cover',
          WebkitBackgroundClip: 'text', backgroundClip: 'text',
        }}>INNODIGYM</h1>
        <p style={{ margin: '2px 0', color: '#f0f', letterSpacing: 5, opacity: 0.9, fontSize: 13 }}>
          P1 PLUS // DIGITAL STRENGTH
        </p>
        <p style={{ margin: '4px 0 6px', fontSize: 12, opacity: 0.75 }}>
          Quantum Arcade — the program in Merlin&rsquo;s Merlin-Mandates repo.
        </p>
      </header>

      <section style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <canvas ref={canvasRef} aria-label="Quantum Arcade video plane over stepped particles"
          style={{ flex: 1, width: '100%', minHeight: 0, display: 'block' }} />
        <video ref={videoRef} loop muted playsInline crossOrigin="anonymous"
          style={{ display: 'none' }}>
          <source src={VIDEO} type="video/mp4" />
        </video>
        <div aria-live="polite" style={{
          minHeight: 54, display: 'flex', alignItems: 'center', justifyContent: 'center',
          textTransform: 'uppercase', fontWeight: 900,
          fontSize: impact === 'KAPOW!' ? 'clamp(34px, 11vw, 64px)' : 'clamp(26px, 8vw, 48px)',
          color: impact === 'KAPOW!' ? '#ffff00' : '#fff',
          textShadow: impact === 'KAPOW!' ? '0 0 30px #f00' : '0 0 20px #0ff, 0 0 40px #f0f',
        }}>{impact}</div>
        <p style={{
          margin: 0, padding: '0 16px 4px', textAlign: 'center', fontSize: 12,
          letterSpacing: 2, opacity: 0.9,
        }}>/// TAP SHOP TO SYNC ///</p>
      </section>

      <nav aria-label="Quantum Arcade controls" style={{
        display: 'flex', gap: 14, justifyContent: 'center', alignItems: 'center',
        padding: '12px 16px calc(12px + env(safe-area-inset-bottom))', flexWrap: 'wrap',
      }}>
        <OrbButton size={76} accent="#0ff" art={`${WRAP}-orbs.jpg`} href={SHOP}
          target="_blank" rel="noopener noreferrer"
          ariaLabel="Shop the INNODIGYM P1 Plus (opens innodigym.com)">
          <span>SHOP</span>
        </OrbButton>
        <OrbButton size={64} accent="#f0f" art={`${WRAP}-orbs.jpg`} active={paused}
          ariaLabel={paused ? 'Resume the arcade' : 'Pause the arcade'} onClick={togglePause}>
          <span>{paused ? 'PLAY' : 'PAUSE'}</span>
        </OrbButton>
      </nav>
    </main>
  );
}
