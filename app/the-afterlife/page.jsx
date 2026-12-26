'use client';

// The Afterlife — contents replaced Dec 26 2026 (undecided batch 4)
// from Merlin's own repo highland88999-commits/The-Afterlife
// (public, last pushed 2026-08-12): "Elysium Odyssey — Nexus
// Vortex". Anubis greets you on video, talks through his lines,
// then the casket-store catalog opens over the moving grid.
// Adapted to house law only: telemetry scripts and
// their embedded keys stripped, CDN three/font-awesome replaced
// with the house three + text glyphs, controls are circle orbs
// under the screen, catalog wrap on the panel/orb faces. The
// Anubis video and the ten store links are his, unchanged.

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import OrbButton from '@/components/world/OrbButton';
import { guardCanvasContext } from '../../lib/scene-context-guard.js';

const WRAP = '/textures/worlds-afterlife-myth/the-afterlife';
const VIDEO = 'https://files.catbox.moe/znctv1.mp4';

const SCRIPT = [
  'Hi, I\'m Anubis!',
  'Welcome to the afterlife.',
  'Here you can purchase caskets.',
  '"Funerals are a never dying industry."',
  '"You can pick your perma-bed below."',
  'We recommend memory foam linings...',
  'The market is open. Make your selection.',
];

const STORES = [
  { n: 'Titan Casket', u: 'https://titancasket.com', g: 'T' },
  { n: 'Costco Caskets', u: 'https://www.costco.com/funeral-caskets.html', g: 'C' },
  { n: 'Trusted Caskets', u: 'https://trustedcaskets.com', g: '+' },
  { n: 'Walmart Funeral', u: 'https://www.walmart.com/cp/caskets/1090407', g: 'W' },
  { n: 'Overnight Caskets', u: 'https://overnightcaskets.com', g: 'O' },
  { n: 'Casket Depot', u: 'https://casketdepot.ca', g: 'D' },
  { n: 'Skyline Caskets', u: 'https://skylinecaskets.com', g: 'S' },
  { n: 'Eternal Caskets', u: 'https://eternalcaskets.com', g: '∞' },
  { n: 'Best Price Caskets', u: 'https://bestpricecaskets.com', g: '$' },
  { n: 'Fast Caskets', u: 'https://fastcaskets.com', g: 'F' },
];

export default function TheAfterlifePage() {
  const [stage, setStage] = useState('gate'); // gate | intro | catalog
  const [line, setLine] = useState(-1);
  const [typed, setTyped] = useState('');
  const [active, setActive] = useState(0);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const listRef = useRef(null);
  const typingRef = useRef(null);

  // Typewriter, his 20ms a character.
  useEffect(() => {
    if (line < 0 || line >= SCRIPT.length) return undefined;
    const text = SCRIPT[line];
    let i = 0;
    setTyped('');
    typingRef.current = setInterval(() => {
      i += 1;
      setTyped(text.slice(0, i));
      if (i >= text.length) clearInterval(typingRef.current);
    }, 20);
    return () => clearInterval(typingRef.current);
  }, [line]);

  // The moving elysium grid behind the catalog (his scene).
  useEffect(() => {
    if (stage !== 'catalog') return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    const guard = guardCanvasContext(canvas, { label: 'THE AFTERLIFE' });
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
    camera.position.set(0, 1, 10);
    const grid = new THREE.GridHelper(100, 40, 0x00f3ff, 0x111111);
    grid.position.y = -2;
    scene.add(grid);
    let raf = 0;
    const resize = () => {
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);
    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (guard.isLost()) return;
      grid.position.z += 0.04;
      if (grid.position.z > 2.5) grid.position.z = 0;
      renderer.render(scene, camera);
    };
    animate();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      guard.dispose();
      grid.geometry.dispose();
      renderer.dispose();
    };
  }, [stage]);

  const enter = () => {
    setStage('intro');
    setLine(0);
    requestAnimationFrame(() => {
      const v = videoRef.current;
      if (v) { v.muted = false; v.play().catch(() => {}); }
    });
  };

  const nextLine = () => {
    if (line < SCRIPT.length - 1) setLine(line + 1);
    else openCatalog();
  };

  const openCatalog = () => {
    const v = videoRef.current;
    if (v) { v.muted = true; v.pause(); }
    setStage('catalog');
  };

  const replay = () => {
    setStage('intro');
    setLine(0);
    requestAnimationFrame(() => {
      const v = videoRef.current;
      if (v) { v.currentTime = 0; v.muted = false; v.play().catch(() => {}); }
    });
  };

  const onScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const mid = el.scrollTop + el.clientHeight / 2;
    let best = 0;
    let bestDist = Infinity;
    [...el.querySelectorAll('[data-card]')].forEach((card, i) => {
      const c = card.offsetTop + card.offsetHeight / 2;
      const d = Math.abs(c - mid);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    setActive(best);
  };

  return (
    <main style={{
      minHeight: '100dvh', display: 'flex', flexDirection: 'column',
      background: `linear-gradient(rgba(0,0,0,0.82), rgba(0,0,0,0.92)), url(${WRAP}-background.jpg) center/cover`,
      color: '#fff', fontFamily: 'Georgia, "EB Garamond", serif',
    }}>
      <header style={{
        padding: '14px 16px 8px', textAlign: 'center',
        background: `linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0.55)), url(${WRAP}-panel.jpg) center/cover`,
        borderBottom: '2px solid #c5a059',
      }}>
        <h1 style={{
          margin: 0, letterSpacing: 5, fontSize: 'clamp(20px, 6vw, 34px)', color: '#c5a059',
          backgroundImage: `url(${WRAP}-letter.jpg)`, backgroundSize: 'cover',
          WebkitBackgroundClip: 'text', backgroundClip: 'text',
        }}>ELYSIUM ODYSSEY</h1>
        <p style={{ margin: '4px 0 6px', opacity: 0.85 }}>The Afterlife — Anubis keeps the market open.</p>
      </header>

      <section style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, position: 'relative' }}>
        {stage === 'gate' && (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
            <p style={{
              border: '1px solid #c5a059', color: '#c5a059', letterSpacing: 5,
              padding: '28px 22px', textAlign: 'center', fontSize: 'clamp(18px,5vw,28px)', margin: 0,
            }}>ENTER ELYSIUM</p>
          </div>
        )}

        {stage === 'intro' && (
          <>
            <div style={{ flex: 1, minHeight: 0, display: 'flex', justifyContent: 'center', background: 'radial-gradient(circle at center, #111 0%, #000 100%)' }}>
              <video ref={videoRef} playsInline onEnded={openCatalog}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}>
                <source src={VIDEO} type="video/mp4" />
              </video>
            </div>
            <div style={{
              borderTop: '2px solid #c5a059', padding: 16, display: 'flex', justifyContent: 'center',
              background: `linear-gradient(rgba(5,5,5,0.88), rgba(5,5,5,0.88)), url(${WRAP}-panel.jpg) center/cover`,
            }}>
              <div style={{ width: '100%', maxWidth: 500, minHeight: 110, border: '1px solid rgba(197,160,89,0.4)', padding: 18, boxSizing: 'border-box' }}>
                <p style={{ fontSize: '1.3rem', lineHeight: 1.4, margin: 0 }}>
                  {typed.split('Anubis').map((part, i, arr) => (
                    <span key={i}>{part}{i < arr.length - 1 && <span style={{ color: '#c5a059' }}>Anubis</span>}</span>
                  ))}
                </p>
                <p style={{ textAlign: 'right', fontSize: '0.65rem', color: '#c5a059', letterSpacing: 2, margin: '10px 0 0' }}>
                  TAP NEXT TO CONTINUE
                </p>
              </div>
            </div>
          </>
        )}

        {stage === 'catalog' && (
          <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
            <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
            <div ref={listRef} onScroll={onScroll} style={{
              position: 'absolute', inset: 0, overflowY: 'auto', scrollSnapType: 'y mandatory',
              scrollbarWidth: 'none',
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '38vh 0', gap: 30 }}>
                {STORES.map((s, i) => (
                  <a key={s.n} data-card href={s.u} target="_blank" rel="noopener noreferrer" style={{
                    flex: '0 0 240px', width: '85%', maxWidth: 340, boxSizing: 'border-box',
                    background: `linear-gradient(rgba(0,0,0,0.85), rgba(0,0,0,0.85)), url(${WRAP}-hero.jpg) center/cover`,
                    border: `1px solid ${i === active ? '#00f3ff' : 'rgba(197,160,89,0.25)'}`,
                    boxShadow: i === active ? '0 0 30px rgba(0,243,255,0.2)' : 'none',
                    transform: i === active ? 'scale(1.05)' : 'none',
                    opacity: i === active ? 1 : 0.45, transition: '0.4s ease',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    textDecoration: 'none', scrollSnapAlign: 'center', padding: 20,
                  }}>
                    <span aria-hidden="true" style={{
                      width: 72, height: 72, borderRadius: '50%', display: 'flex', alignItems: 'center',
                      justifyContent: 'center', fontSize: '2rem', color: i === active ? '#00f3ff' : '#c5a059',
                      border: `1px solid ${i === active ? '#00f3ff' : '#c5a059'}`,
                      backgroundImage: `url(${WRAP}-orbs.jpg)`, backgroundSize: 'cover',
                      textShadow: '0 1px 4px #000', marginBottom: 14,
                    }}>{s.g}</span>
                    <span style={{ letterSpacing: 2, fontSize: '0.9rem', textAlign: 'center', color: '#fff' }}>
                      {s.n.toUpperCase()}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      <nav aria-label="The Afterlife controls" style={{
        display: 'flex', gap: 14, justifyContent: 'center', alignItems: 'center',
        padding: '12px 16px calc(12px + env(safe-area-inset-bottom))', flexWrap: 'wrap',
      }}>
        {stage === 'gate' && (
          <OrbButton size={72} accent="#c5a059" art={`${WRAP}-orbs.jpg`} ariaLabel="Enter Elysium" onClick={enter}>
            <span>ENTER</span>
          </OrbButton>
        )}
        {stage === 'intro' && (
          <>
            <OrbButton size={72} accent="#c5a059" art={`${WRAP}-orbs.jpg`} ariaLabel="Next line from Anubis" onClick={nextLine}>
              <span>NEXT</span>
            </OrbButton>
            <OrbButton size={64} accent="#00f3ff" art={`${WRAP}-orbs.jpg`} ariaLabel="Skip to the casket catalog" onClick={openCatalog}>
              <span>SKIP</span>
            </OrbButton>
          </>
        )}
        {stage === 'catalog' && (
          <OrbButton size={72} accent="#c5a059" art={`${WRAP}-orbs.jpg`} ariaLabel="Replay Anubis intro" onClick={replay}>
            <span>ANUBIS</span>
          </OrbButton>
        )}
      </nav>
    </main>
  );
}
