// components/profile/MyShelf.jsx — MY SHELF: the user's own snow
// globes on a 3D shelf at the bottom of their profile (Merlin,
// Dec 2 ~01:30). Wooden shelves, red velvet behind, space between
// the globes, Christmas balls and a stocking as dressing. The globes
// the user owns sit left to right in placement (claim) order — a
// claimed globe shows in BOTH places: in the hall where it was
// claimed, and here on its owner's shelf. Below each globe on the
// shelf, a copy-share-link control: the link is
// /krampus?globe=<slot> for a claimed globe, or
// /krampus?globe=user:<userId> for an ADD-orb globe, and opening it
// lands the viewer standing in front of that globe.
//
// Data: /api/krampus/self-globe/mine (the signed-in user's own
// rows, claim order). The shelf still renders when the user owns no
// globes yet — boards, velvet, balls and stocking, no globes — with
// a line saying how to get one. The render loop only runs while
// the shelf is on screen (a profile page should not burn battery
// on a canvas nobody is looking at).
//
// Customization (Greeting Globes folded into Krampus, Dec 2 ~02:00):
// each globe's chip shows its note's first line when it has one,
// and a Customize link that deep-links to the globe in the world
// (/krampus?globe=...) so the owner can edit it there. The shelf's
// 3D globe keeps the photo disc — a video plays in the world, not
// on the shelf.

'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import Link from 'next/link';
import { GLOBE_R, BASE_H, SHELF_SPACING, plaqueLabel, globeShareParam } from '@/lib/krampus/halls';
import { supabase } from '@/lib/supabase';

const PHOTO_MAX_PX = 256;

// Deterministic pseudo-random so the dressing sits the same every visit.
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

// Red velvet: deep red, darker at the edges, soft vertical folds.
function makeVelvetTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  g.addColorStop(0, '#4a0608');
  g.addColorStop(0.5, '#7a0d12');
  g.addColorStop(1, '#4a0608');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  const rand = mulberry32(1225);
  for (let i = 0; i < 26; i++) {
    const x = rand() * 512;
    const w = 6 + rand() * 18;
    ctx.fillStyle = `rgba(20,0,2,${0.15 + rand() * 0.25})`;
    ctx.fillRect(x, 0, w, 256);
    ctx.fillStyle = `rgba(255,90,90,${0.05 + rand() * 0.1})`;
    ctx.fillRect(x + w, 0, 3, 256);
  }
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = `rgba(255,200,200,${0.03 + rand() * 0.08})`;
    ctx.fillRect(rand() * 512, rand() * 256, 1.5, 1.5);
  }
  return new THREE.CanvasTexture(canvas);
}

// Wood planks for the shelf boards: warm brown, plank lines, grain.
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
    for (let i = 0; i < 14; i++) {
      ctx.strokeStyle = `rgba(40,20,5,${0.1 + rand() * 0.15})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const gy = y + 4 + rand() * 24;
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + (rand() - 0.5) * 8, 340, gy + (rand() - 0.5) * 8, 512, gy);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Warm radial glow shared by every globe's glow sprite.
function makeGlowTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,196,90,0.85)');
  g.addColorStop(0.4, 'rgba(255,170,60,0.28)');
  g.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

// A name on a globe's base plaque: gold on dark wood, front-centre.
function makePlaqueTexture(THREE, name) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#241a10';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 62px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plaqueLabel(name), 256, 66);
  return new THREE.CanvasTexture(canvas);
}

// Build the shelf scene. Returns { dispose, update, setPhotoTexture }.
// `globes` are the owner's globes in claim order (left to right).
function buildShelfScene(THREE, scene, globes) {
  const added = [];
  const track = (obj) => {
    scene.add(obj);
    added.push(obj);
    return obj;
  };
  const disposables = [];
  const trackTex = (tex) => {
    disposables.push(tex);
    return tex;
  };

  scene.background = new THREE.Color(0x12060a);
  scene.fog = new THREE.Fog(0x12060a, 12, 30);

  const hemi = new THREE.HemisphereLight(0xffe0b0, 0x201010, 0.6);
  track(hemi);
  const warm = new THREE.PointLight(0xffb84d, 1.1, 14, 2);
  warm.position.set(0, 3.4, 4);
  track(warm);

  // Red velvet behind the shelves.
  const velvet = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 7),
    new THREE.MeshStandardMaterial({ map: trackTex(makeVelvetTexture(THREE)), roughness: 1, metalness: 0 }),
  );
  velvet.position.set(0, 2.2, -1.2);
  track(velvet);

  // Wooden shelves: the globes live on the upper board, the
  // Christmas balls on the lower one.
  const woodTex = trackTex(makeWoodTexture(THREE));
  const shelfMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85, metalness: 0 });
  const BOARD_W = 10;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W, 0.18, 1.0), shelfMat);
  upper.position.set(0, 1.6, 0);
  track(upper);
  const lower = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W, 0.18, 1.0), shelfMat);
  lower.position.set(0, 0.2, 0);
  track(lower);

  // Shared globe parts (the Krampus world's globe look, shelf-sized).
  const glassGeo = new THREE.SphereGeometry(GLOBE_R, 20, 14);
  const glassMat = new THREE.MeshPhongMaterial({
    color: 0xcfe8ff, transparent: true, opacity: 0.18,
    shininess: 40, specular: 0x888888, emissive: 0x223344, emissiveIntensity: 0.25,
  });
  const baseGeo = new THREE.CylinderGeometry(0.42, 0.48, BASE_H, 20);
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x241a10, roughness: 0.8 });
  const plaqueGeo = new THREE.PlaneGeometry(0.55, 0.15);
  const photoGeo = new THREE.CircleGeometry(0.42, 20);
  const placeholderMat = new THREE.MeshBasicMaterial({ color: 0x2a2118 });
  const glowTex = trackTex(makeGlowTexture(THREE));
  const glowMat = new THREE.SpriteMaterial({
    map: glowTex, transparent: true, opacity: 0.3, depthWrite: false,
  });
  const photoDiscs = new Map();
  const glows = [];

  const n = globes.length;
  const startX = n > 1 ? -((n - 1) * SHELF_SPACING) / 2 : 0;
  globes.forEach((g, i) => {
    const group = new THREE.Group();
    group.position.set(startX + i * SHELF_SPACING, 1.6 + 0.09, 0);
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = BASE_H / 2;
    group.add(base);
    const plaque = new THREE.Mesh(
      plaqueGeo,
      new THREE.MeshBasicMaterial({ map: trackTex(makePlaqueTexture(THREE, g.name || 'A friend')) }),
    );
    plaque.position.set(0, BASE_H / 2, 0.46);
    group.add(plaque);
    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.position.y = BASE_H + GLOBE_R;
    group.add(glass);
    const disc = new THREE.Mesh(photoGeo, placeholderMat);
    disc.position.y = BASE_H + GLOBE_R;
    group.add(disc);
    photoDiscs.set(`user:${g.photoUrl}`, disc);
    const glow = new THREE.Sprite(glowMat);
    glow.scale.set(2.4, 2.4, 1);
    glow.position.y = BASE_H + GLOBE_R;
    group.add(glow);
    glows.push(glow);
    track(group);
  });

  // Christmas balls: shiny red, gold and green, on the lower board
  // and at the upper board's far ends.
  const ballColors = [0xc8102e, 0xffd166, 0x1d7a3a, 0xc8102e, 0xffd166, 0x1d7a3a, 0xc8102e];
  const ballGeo = new THREE.SphereGeometry(0.22, 16, 12);
  const capGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.08, 8);
  const capMat = new THREE.MeshStandardMaterial({ color: 0xd8b25a, roughness: 0.35, metalness: 0.7 });
  const rand = mulberry32(20261202);
  ballColors.forEach((color, i) => {
    const onLower = i < 5;
    const x = onLower ? -3.6 + i * 1.8 : (i === 5 ? -4.5 : 4.5);
    const y = onLower ? 0.2 + 0.09 + 0.22 : 1.6 + 0.09 + 0.22;
    const mat = new THREE.MeshStandardMaterial({
      color, roughness: 0.25, metalness: 0.6,
    });
    const ball = new THREE.Mesh(ballGeo, mat);
    ball.position.set(x + (rand() - 0.5) * 0.2, y, onLower ? 0.1 : 0);
    track(ball);
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(ball.position.x, y + 0.24, ball.position.z);
    track(cap);
  });

  // A stocking hanging from the upper board's front-right edge:
  // red leg, red foot, white cuff.
  const stocking = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb01020, roughness: 0.9 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0xf5f0e6, roughness: 1 });
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 12), redMat);
  leg.position.y = -0.25;
  stocking.add(leg);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 12), cuffMat);
  cuff.position.y = -0.02;
  stocking.add(cuff);
  const foot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), redMat);
  foot.scale.set(1, 0.75, 1.35);
  foot.position.set(0, -0.52, 0.12);
  stocking.add(foot);
  stocking.position.set(4.2, 1.6, 0.45);
  track(stocking);

  return {
    setPhotoTexture(key, texture) {
      const disc = photoDiscs.get(key);
      if (!disc) return false;
      disc.material = new THREE.MeshBasicMaterial({ map: texture });
      return true;
    },
    update(t) {
      // The globes breathe — a slow warm pulse on the glow sprites.
      const pulse = 0.26 + 0.08 * Math.sin(t * 1.2);
      for (const g of glows) g.material.opacity = pulse;
    },
    dispose() {
      for (const obj of added) {
        scene.remove(obj);
        if (obj.geometry) obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && m.map) m.map.dispose();
          if (m) m.dispose();
        }
      }
      for (const tex of disposables) tex.dispose();
      scene.fog = null;
      scene.background = null;
    },
  };
}

export default function MyShelf() {
  const containerRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [globes, setGlobes] = useState([]);
  const [copied, setCopied] = useState(null);

  useEffect(() => {
    let cancelled = false;
    // The API reads the Bearer token (getUserFromRequest) — this
    // fetch used to send none, so a signed-in owner was always
    // told to sign in and their globes never showed (Dec 17).
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const headers = session && session.access_token
          ? { Authorization: 'Bearer ' + session.access_token }
          : {};
        const r = await fetch('/api/krampus/self-globe/mine', { cache: 'no-store', headers });
        const data = await r.json().catch(() => null);
        if (cancelled) return;
        if (!data) { setLoadError(true); setLoaded(true); return; }
        setSignedIn(!!data.signedIn);
        setGlobes(Array.isArray(data.globes) ? data.globes : []);
        setLoaded(true);
      } catch {
        if (!cancelled) { setLoadError(true); setLoaded(true); }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!loaded || !containerRef.current) return;
    let cancelled = false;
    let rafId = 0;
    let disposeScene = null;
    let observer = null;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 2, 0.1, 60);
    camera.position.set(0, 2.4, 8.2);
    camera.lookAt(0, 1.4, 0);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const mount = containerRef.current;
    mount.appendChild(renderer.domElement);
    const shelf = buildShelfScene(THREE, scene, globes);
    disposeScene = () => shelf.dispose();

    const size = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    size();
    window.addEventListener('resize', size);

    // The photo discs load lazily, downscaled to 256 px.
    for (const g of globes) {
      if (!g.photoUrl) continue;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        try {
          const canvas = document.createElement('canvas');
          canvas.width = PHOTO_MAX_PX;
          canvas.height = PHOTO_MAX_PX;
          const ctx = canvas.getContext('2d');
          const side = Math.min(img.width, img.height);
          ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, PHOTO_MAX_PX, PHOTO_MAX_PX);
          shelf.setPhotoTexture(`user:${g.photoUrl}`, new THREE.CanvasTexture(canvas));
        } catch { /* the globe keeps its placeholder disc */ }
      };
      img.onerror = () => {};
      img.src = g.photoUrl;
    }

    // Only render while the shelf is on screen.
    let visible = false;
    const loop = () => {
      if (cancelled) return;
      rafId = requestAnimationFrame(loop);
      if (!visible) return;
      shelf.update(performance.now() / 1000);
      renderer.render(scene, camera);
    };
    loop();
    observer = new IntersectionObserver((entries) => {
      visible = entries.length > 0 && entries[0].isIntersecting;
      if (visible) renderer.render(scene, camera);
    }, { threshold: 0.05 });
    observer.observe(mount);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', size);
      if (observer) observer.disconnect();
      if (disposeScene) disposeScene();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  const copyLink = async (globe) => {
    const param = globeShareParam(globe);
    if (!param) return;
    const link = `${window.location.origin}/krampus?globe=${encodeURIComponent(param)}`;
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = link;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch {}
      document.body.removeChild(ta);
    }
    setCopied(param);
    setTimeout(() => setCopied((c) => (c === param ? null : c)), 2000);
  };

  return (
    <section aria-label="My shelf" className="rounded-2xl border border-white/10 p-5" style={{
      background:
        'linear-gradient(160deg, rgba(200,16,46,0.10), transparent 55%), ' +
        'linear-gradient(180deg, rgba(10,5,8,0.72), rgba(10,5,8,0.92)), ' +
        'url(/textures/profile/shelf-backdrop.jpg) center / cover no-repeat, rgba(255,255,255,0.03)',
    }}>
      <h2 className="text-sm font-bold tracking-[0.3em] uppercase text-neutral-100 mb-1">My shelf</h2>
      <p className="text-xs text-neutral-500 mb-4">
        Your snow globes, on your shelf — left to right in the order you claimed them.
        Claim one in the Krampus world and it appears here.
      </p>

      <div
        ref={containerRef}
        className="w-full rounded-xl overflow-hidden border border-white/10 bg-[#12060a]"
        style={{ height: 260 }}
        role="img"
        aria-label={globes.length ? `Your shelf with ${globes.length} snow globe${globes.length === 1 ? '' : 's'}` : 'Your shelf, waiting for its first snow globe'}
      />

      {!loaded && (
        <p className="text-sm text-neutral-500 mt-4" role="status">Loading your shelf…</p>
      )}
      {loaded && loadError && globes.length === 0 && (
        <p className="text-sm text-amber-200/90 mt-4">
          Your shelf could not be loaded just now — your globes are safe; refresh to try again.
        </p>
      )}
      {loaded && !loadError && globes.length === 0 && (
        <p className="text-sm text-neutral-400 mt-4">
          {signedIn
            ? 'No globes on your shelf yet — claim an empty globe in the Krampus world and it will appear here.'
            : 'Sign in to see the globes you own — claim an empty globe in the Krampus world and it will appear here.'}
          {' '}
          <Link href="/krampus" className="text-[#ffd97a] underline">Open the Krampus world</Link>
        </p>
      )}

      {globes.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {globes.map((g) => {
            const param = globeShareParam(g);
            const noteFirst = g.custom && typeof g.custom.noteText === 'string' && g.custom.noteText
              ? g.custom.noteText.split('\n')[0].slice(0, 60)
              : null;
            return (
              <div
                key={param || g.photoUrl}
                className="rounded-xl border border-white/15 bg-white/5 px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs text-neutral-200 max-w-[140px] truncate">
                    {g.name || 'Your globe'} · {g.hall === 'friends' ? 'Friends' : 'Foes'}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyLink(g)}
                    disabled={!param}
                    aria-label={`Copy the share link for ${g.name || 'your globe'}'s snow globe`}
                    className="min-h-[36px] px-3 rounded-full bg-[#c8102e] text-white text-xs font-bold hover:bg-[#a50d26] disabled:opacity-50"
                  >
                    {copied === param ? 'Copied ✓' : 'Copy link'}
                  </button>
                  {param && (
                    <Link
                      href={`/krampus?globe=${encodeURIComponent(param)}`}
                      aria-label={`Customize ${g.name || 'your globe'}'s snow globe`}
                      className="min-h-[36px] px-3 rounded-full border border-white/25 text-white text-xs font-bold inline-flex items-center hover:bg-white/10"
                    >
                      Customize
                    </Link>
                  )}
                </div>
                {noteFirst && (
                  <p className="text-xs text-neutral-400 italic mt-1 max-w-[260px] truncate" title={g.custom.noteText}>
                    “{noteFirst}”
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
