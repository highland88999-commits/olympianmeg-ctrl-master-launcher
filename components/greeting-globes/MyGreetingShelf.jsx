// components/greeting-globes/MyGreetingShelf.jsx — MY GREETING
// SHELF: the user's own greeting globes on a 3D shelf at the bottom
// of their profile (the Krampus My Shelf shape: wooden shelves, a
// soft backdrop, the globes left to right in creation order).
//
// Data: /api/greeting-globes/shelf — the globes the user bought +
// the shared globes they saved. The shelf still renders when the
// user owns no globes yet — boards, backdrop, no globes — with a
// line saying how to get one. The render loop only runs while the
// shelf is on screen (a profile page should not burn battery on a
// canvas nobody is looking at).
//
// Below each globe on the shelf: the occasion + who it is for, a
// copy-share-link control (the link is /greeting-globes?globe=<token>
// — the friend opens it free with just the link), an Open link, and
// a Report link (the Phase 5 report/takedown path).

'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import Link from 'next/link';
import { buildGreetingGlobeMesh, makeGlowTexture } from '@/components/greeting-globes/GreetingGlobesWorld';
import { GLOBE_R, BASE_H } from '@/lib/krampus/halls';
import { categoryByKey } from '@/lib/greeting-globes/categories';
import { supabase } from '@/lib/supabase';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeVelvetTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  g.addColorStop(0, '#8a6d3b');
  g.addColorStop(0.5, '#c9a86a');
  g.addColorStop(1, '#8a6d3b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  const rand = mulberry32(1225);
  for (let i = 0; i < 26; i++) {
    const x = rand() * 512;
    const w = 6 + rand() * 18;
    ctx.fillStyle = `rgba(60,40,5,${0.15 + rand() * 0.25})`;
    ctx.fillRect(x, 0, w, 256);
    ctx.fillStyle = `rgba(255,230,170,${0.05 + rand() * 0.1})`;
    ctx.fillRect(x + w, 0, 3, 256);
  }
  return new THREE.CanvasTexture(canvas);
}

function makeWoodTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(0, 0, 512, 128);
  const rand = mulberry32(515);
  for (let p = 0; p < 4; p++) {
    const y = p * 32;
    ctx.fillStyle = `rgba(0,0,0,${0.12 + rand() * 0.12})`;
    ctx.fillRect(0, y, 512, 2);
    ctx.fillStyle = `rgba(255,220,170,${0.04 + rand() * 0.06})`;
    ctx.fillRect(0, y + 2, 512, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export default function MyGreetingShelf() {
  const containerRef = useRef(null);
  const [globes, setGlobes] = useState(null);
  const [shelfState, setShelfState] = useState('loading'); // loading | signed-out | ready | error
  const [copied, setCopied] = useState('');
  const [reported, setReported] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // Bearer token required by the API — without it a signed-in
        // owner's shelf always came back empty (Dec 17, 2026).
        const { data: { session } } = await supabase.auth.getSession();
        if (!session || !session.access_token) {
          if (!cancelled) { setGlobes([]); setShelfState('signed-out'); }
          return;
        }
        const res = await fetch('/api/greeting-globes/shelf', {
          cache: 'no-store',
          headers: { Authorization: 'Bearer ' + session.access_token },
        });
        const data = await res.json().catch(() => null);
        if (cancelled) return;
        if (res.ok && data && Array.isArray(data.globes)) {
          setGlobes(data.globes);
          setShelfState('ready');
        } else {
          setGlobes([]);
          setShelfState(res.status === 401 ? 'signed-out' : 'error');
        }
      } catch {
        if (!cancelled) { setGlobes([]); setShelfState('error'); }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!globes || !globes.length || !containerRef.current) return;
    const container = containerRef.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2b2118);
    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / 160, 0.1, 100);
    camera.position.set(0, 1.6, 5.2);
    camera.lookAt(0, 1.1, 0);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, 160);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);
    const hemi = new THREE.HemisphereLight(0xfff3d6, 0x5a4305, 1.2);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff3d6, 1.2);
    key.position.set(3, 6, 4);
    scene.add(key);

    const velvet = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 3),
      new THREE.MeshBasicMaterial({ map: makeVelvetTexture(THREE) }),
    );
    velvet.position.set(0, 1.5, -0.9);
    scene.add(velvet);
    const wood = makeWoodTexture(THREE);
    const shelf = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.12, 0.8),
      new THREE.MeshStandardMaterial({ map: wood, roughness: 0.8 }),
    );
    shelf.position.set(0, 0.35, 0);
    scene.add(shelf);

    const glowTexture = makeGlowTexture(THREE);
    const spacing = Math.min(2.2, 10 / Math.max(1, globes.length));
    const startX = -((globes.length - 1) * spacing) / 2;
    const globeGroups = [];
    globes.forEach((globe, i) => {
      const built = buildGreetingGlobeMesh(THREE, {
        position: { x: startX + i * spacing, z: 0 },
        faceX: 0,
        faceZ: 1,
        globe: { ...globe, key: `globe:${globe.id}`, empty: false },
        glowTexture,
      });
      // The shelf globe sits on the board: lift the group so its
      // base rests on the shelf top.
      // The buyer's photo on the disc when there is one; without
      // a photo the builder's gradient + initials disc stays —
      // never a blank cream circle.
      if (globe.photoUrl) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          try {
            const tex = new THREE.CanvasTexture(img);
            built.disc.material.map = tex;
            built.disc.material.color.set(0xffffff);
            built.disc.material.needsUpdate = true;
          } catch { /* fallback disc stays */ }
        };
        img.src = globe.photoUrl;
      }
      built.group.position.y = 0.41 - BASE_H;
      built.group.scale.setScalar(0.85);
      scene.add(built.group);
      globeGroups.push(built.group);
    });

    let rafId = 0;
    let visible = true;
    const observer = new IntersectionObserver((entries) => {
      visible = entries[0] && entries[0].isIntersecting;
    }, { threshold: 0.05 });
    observer.observe(container);
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!visible) return;
      const t = performance.now() / 1000;
      globeGroups.forEach((grp, i) => {
        grp.rotation.y = Math.sin(t * 0.3 + i) * 0.25;
      });
      renderer.render(scene, camera);
    };
    animate();
    const onResize = () => {
      camera.aspect = container.clientWidth / 160;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, 160);
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, [globes]);

  const copyLink = async (globe) => {
    if (!globe.shareToken) return;
    const url = `${window.location.origin}/greeting-globes?globe=${globe.shareToken}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(globe.id);
      setTimeout(() => setCopied(''), 2000);
    } catch {
      setCopied(globe.id);
    }
  };

  const reportGlobe = async (globe) => {
    const reason = window.prompt('What is wrong with this globe?');
    if (!reason) return;
    try {
      const res = await fetch(`/api/greeting-globes/globes/${globe.id}/report`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      if (res.ok) setReported(globe.id);
    } catch { /* the report did not go through */ }
  };

  return (
    <section aria-label="My greeting globes" style={{ marginTop: 24 }}>
      <h2 style={{ fontSize: 16, fontWeight: 800, color: '#fff', margin: '0 0 4px', textAlign: 'center' }}>MY GREETING GLOBES</h2>
      <p style={{ fontSize: 12, color: '#c8d2e8', margin: '0 0 12px', textAlign: 'center' }}>
        The globes you bought, and the ones friends shared with you — $1.00 each, shareable with a friend.
      </p>
      <div ref={containerRef} style={{ width: '100%', height: 160, borderRadius: 12, overflow: 'hidden', background: '#2b2118' }} />
      {shelfState === 'loading' && <p style={{ fontSize: 13, color: '#c8d2e8', textAlign: 'center' }} role="status">Loading your globes…</p>}
      {shelfState === 'signed-out' && (
        <p style={{ fontSize: 13, color: '#c8d2e8', textAlign: 'center' }}>
          Sign in to see the greeting globes on your shelf.
        </p>
      )}
      {shelfState === 'error' && (
        <p style={{ fontSize: 13, color: '#fcd9a8', textAlign: 'center' }}>
          Your greeting shelf could not be loaded just now — refresh to try again.
        </p>
      )}
      {shelfState === 'ready' && globes && globes.length === 0 && (
        <p style={{ fontSize: 13, color: '#c8d2e8', textAlign: 'center' }}>
          No greeting globes yet — <Link href="/greeting-globes" style={{ color: '#ffd97a' }}>make one in the world</Link> for $1.00, or open one a friend shared with you.
        </p>
      )}
      {globes && globes.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 12, justifyContent: 'center' }}>
          {globes.map((globe) => {
            const category = categoryByKey(globe.category);
            const label = category ? category.label : globe.category;
            return (
              <div key={globe.id} style={{ width: 180, background: '#0d1526', border: '1px solid #b8860b', borderRadius: 12, padding: 10, color: '#fff' }}>
                <div aria-hidden="true" style={{
                  height: 64, borderRadius: 8, marginBottom: 8, display: 'grid', placeItems: 'center',
                  background: globe.photoUrl
                    ? `center / cover no-repeat url(${globe.photoUrl})`
                    : 'radial-gradient(circle at 35% 30%, rgba(255,217,122,0.55), rgba(138,109,59,0.9) 72%), linear-gradient(160deg, #3a2a12, #141021)',
                  color: '#fff7e0', fontSize: 22, fontWeight: 900, letterSpacing: '0.08em',
                  textShadow: '0 2px 10px rgba(0,0,0,0.7)',
                }}>
                  {globe.photoUrl ? '' : String(globe.recipientName || label || '◆').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
                </div>
                <p style={{ margin: '0 0 2px', fontSize: 13, fontWeight: 800 }}>{globe.recipientName || label}</p>
                <p style={{ margin: '0 0 8px', fontSize: 12, color: '#c8d2e8' }}>{label} · Design {(globe.variant || 0) + 1}{globe.paid ? '' : ' · Unpaid'}</p>
                {globe.shareToken ? (
                  <button type="button" onClick={() => copyLink(globe)}
                    style={{ width: '100%', padding: '8px 0', borderRadius: 999, border: '1px solid #ffd97a', background: 'transparent', color: '#ffd97a', fontSize: 12, cursor: 'pointer', marginBottom: 6 }}>
                    {copied === globe.id ? 'Link copied ✓' : 'Copy share link'}
                  </button>
                ) : (
                  <Link href="/greeting-globes" style={{ display: 'block', textAlign: 'center', padding: '8px 0', borderRadius: 999, border: '1px solid #ffd97a', color: '#ffd97a', fontSize: 12, textDecoration: 'none', marginBottom: 6 }}>
                    Pay $1.00 to share it
                  </Link>
                )}
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                  {globe.shareToken && (
                    <Link href={`/greeting-globes?globe=${globe.shareToken}`} style={{ fontSize: 12, color: '#ffd97a' }}>Open</Link>
                  )}
                  <button type="button" onClick={() => reportGlobe(globe)}
                    style={{ border: 'none', background: 'transparent', color: '#c8d2e8', fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}>
                    {reported === globe.id ? 'Reported ✓' : 'Report'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
