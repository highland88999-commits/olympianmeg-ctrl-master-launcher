// components/greeting-globes/GreetingGlobesWorld.js — the Greeting
// Globes world: a BRIGHT room (the opposite mood from Krampus's dark
// lair — plan §4.1). Warm daylight, a soft cream floor, three centre
// floor pads (Hub / Krampus / Fortress of Solitude), and 28 halls of
// occasion in a ring, each opening into its own endless canyon.
//
// The globe itself reuses the Krampus proportions (glass r 0.55 on a
// 0.22 m base, front plaque, warm glow sprite, inner falling things —
// lib/krampus/halls.js). Inside the glass sits a small procedural
// diorama per category (plan §4.2 — no GLBs at launch) and the
// buyer's photo/video on the disc. Cheap light: globes carry no real
// light (Krampus proved hundreds of point lights would kill a phone)
// — one walker light, one warm key light, hemisphere light.
//
// The canyons are endless by design: no end wall ever, the walls are
// built in 10 m segments from the NEW canyon wraps (lib/greeting-
// globes/canyon-wraps.js — new wraps, not reuses), and the world
// grows a canyon as the walker approaches its end, adding shelf
// runs + empty globes as it goes.
//
// Browser-side (three.js). The page owns the render loop and calls
// world.update(dt, t, walkerPos) every frame.

import { GLOBE_R, BASE_H } from '@/lib/krampus/halls';
import { plaqueLabel } from '@/lib/krampus/halls';
import { sceneKitFor } from '@/lib/greeting-globes/categories';
import {
  CANYON_WRAPS, makeCanyonWrapTexture,
} from '@/lib/greeting-globes/canyon-wraps';
import {
  GREETING_HALLS, canyonLength, globePositions,
  shelfSpans, emptyGlobeKeys, hostedEntriesFor,
  shouldExtendCanyon, extendedCanyonLength,
  EMPTY_GLOBES_PER_HALL,
  CANYON_HALF_WIDTH, CANYON_WALL_H, WALL_THICK, TITLE_BAND_W,
  titleFontSize,
} from '@/lib/greeting-globes/halls';
import { GREETING_FLOOR_PADS } from '@/lib/greeting-globes/floor-pads';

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

/** One canyon wall/floor segment (metres) — growth appends segments, never stretches a texture. */
export const CANYON_SEGMENT = 10;

// --- canvas textures -------------------------------------------------------

export function makeGlowTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,220,140,0.9)');
  g.addColorStop(0.4, 'rgba(255,200,90,0.3)');
  g.addColorStop(1, 'rgba(255,200,90,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function makePlaqueTexture(THREE, line1, line2) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#3a2a10';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = '#ffd97a';
  ctx.textAlign = 'center';
  ctx.font = '700 26px Georgia, serif';
  ctx.fillText(line1, 128, 42);
  ctx.font = '400 18px Georgia, serif';
  ctx.fillStyle = '#fff3d6';
  if (line2) ctx.fillText(line2, 128, 72);
  return new THREE.CanvasTexture(canvas);
}

// Fallback disc art (Merlin, Dec 17, 2026): a globe with no
// photo/video used to show a blank cream circle — empty art.
// The disc now carries a designed gradient in the occasion's
// colours with the recipient's initials, so it is never blank
// or black. A real photo/video texture replaces it on load.
export function makeFallbackDiscTexture(THREE, recipientName, palette) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const sky = (palette && palette.sky) || '#ffe9a8';
  const accent = (palette && palette.accent) || '#b8860b';
  const g = ctx.createRadialGradient(96, 84, 12, 128, 128, 150);
  g.addColorStop(0, sky);
  g.addColorStop(0.62, accent);
  g.addColorStop(1, '#241a08');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(255,243,214,0.85)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(128, 128, 112, 0, Math.PI * 2);
  ctx.stroke();
  const parts = String(recipientName || '').trim().split(/\s+/).filter(Boolean);
  const initials = parts.length
    ? parts.slice(0, 2).map((w) => w[0]).join('').toUpperCase()
    : '◆';
  ctx.fillStyle = '#fff7e0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 10;
  ctx.font = '900 84px Georgia, serif';
  ctx.fillText(initials, 128, 122);
  ctx.shadowBlur = 0;
  ctx.font = '700 22px Georgia, serif';
  ctx.fillStyle = 'rgba(255,243,214,0.92)';
  ctx.fillText('✦ ✦ ✦', 128, 196);
  return new THREE.CanvasTexture(canvas);
}

function makeTitleTexture(THREE, title) {
  // The hall's title band: sized to fit the words — no cutoff words
  // (the Krampus title rule, Dec 2 ~05:31).
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1024, 160);
  ctx.fillStyle = 'rgba(255,248,230,0.92)';
  ctx.beginPath();
  ctx.roundRect(8, 28, 1008, 104, 24);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#5a4305';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let size = titleFontSize((s) => {
    ctx.font = `700 ${s}px Georgia, serif`;
    return ctx.measureText(title).width;
  }, title);
  ctx.font = `700 ${size}px Georgia, serif`;
  ctx.fillText(title, 512, 82);
  return new THREE.CanvasTexture(canvas);
}

function makePadFaceTexture(THREE, style) {
  // Procedural pad faces (no portal videos — a pad can never go black
  // for a missing video). Gold swirl / ember / ice.
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(style === 'gold' ? 7 : style === 'ember' ? 13 : 19);
  const base = style === 'gold' ? '#f2c14e' : style === 'ember' ? '#7a0e0e' : '#bfe6f5';
  const swirl = style === 'gold' ? '#fff3d6' : style === 'ember' ? '#ff9a3d' : '#ffffff';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) {
    ctx.strokeStyle = swirl;
    ctx.globalAlpha = 0.25 + rand() * 0.4;
    ctx.lineWidth = 3 + rand() * 8;
    ctx.beginPath();
    const cx = 128 + (rand() - 0.5) * 120;
    const cy = 128 + (rand() - 0.5) * 120;
    ctx.arc(cx, cy, 12 + rand() * 60, rand() * Math.PI * 2, rand() * Math.PI * 2 + 1.5 + rand() * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return new THREE.CanvasTexture(canvas);
}

function makeGroundTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f5e6c8';
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(99);
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = rand() > 0.5 ? '#e8d5a8' : '#fff8e6';
    ctx.globalAlpha = 0.1 + rand() * 0.15;
    ctx.fillRect(rand() * 512, rand() * 512, 2 + rand() * 4, 2 + rand() * 4);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  return tex;
}

// --- the scene kits (plan §4.2) -------------------------------------------
// One small procedural diorama per category, built from primitives.
// Every kit fits inside the glass (r 0.55) on a small inner base.

function buildSceneKit(THREE, kit) {
  const g = new THREE.Group();
  const M = (c, e = 0, ei = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0, emissive: e, emissiveIntensity: ei });
  const box = (w, h, d, m, x, y, z, ry = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    mesh.rotation.y = ry;
    g.add(mesh);
    return mesh;
  };
  const sph = (r, m, x, y, z, sy = 1) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m);
    mesh.scale.y = sy;
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  const cyl = (rt, rb, h, m, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 16), m);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  const cone = (r, h, m, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.ConeGeometry(r, h, 12), m);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  const torus = (r, t, m, x, y, z, rx = 0, ry = 0) => {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 24), m);
    mesh.position.set(x, y, z);
    mesh.rotation.x = rx;
    mesh.rotation.y = ry;
    g.add(mesh);
    return mesh;
  };

  cyl(0.34, 0.38, 0.06, M(0x8a6d3b), 0, 0.03, 0);
  const flames = [];
  const spinners = [];
  const steams = [];

  switch (kit.scene) {
    case 'cake': {
      cyl(0.22, 0.24, 0.16, M(0xfff3d6), 0, 0.14, 0);
      cyl(0.16, 0.18, 0.1, M(0xff8fb3), 0, 0.27, 0);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        cyl(0.012, 0.012, 0.1, M(0xffffff), Math.cos(a) * 0.12, 0.36, Math.sin(a) * 0.12);
        const f = cone(0.02, 0.05, M(0xff9f1c, 0xff6b00, 1.2), Math.cos(a) * 0.12, 0.43, Math.sin(a) * 0.12);
        flames.push(f);
      }
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        sph(0.07, M([0xff5a8a, 0x7b5cff, 0x2ec4b6][i]), Math.cos(a) * 0.3, 0.42, Math.sin(a) * 0.3);
        cyl(0.004, 0.004, 0.16, M(0xcccccc), Math.cos(a) * 0.3, 0.32, Math.sin(a) * 0.3);
      }
      break;
    }
    case 'village': {
      box(0.3, 0.2, 0.24, M(0x8b5e3c), -0.08, 0.16, 0);
      cone(0.24, 0.22, M(0x7a0e0e), -0.08, 0.37, 0);
      box(0.05, 0.07, 0.01, M(0xffd97a, 0xffc24d, 1), -0.08, 0.16, 0.13);
      cone(0.16, 0.34, M(0x1c7a3d), 0.18, 0.23, 0.05);
      cyl(0.03, 0.03, 0.08, M(0x5a4305), 0.18, 0.42, 0.05);
      sph(0.05, M(0xffffff), 0.05, 0.1, 0.18);
      sph(0.04, M(0xffffff), 0.05, 0.17, 0.18);
      break;
    }
    case 'hearts': {
      const heart = (x, z, s, color) => {
        const grp = new THREE.Group();
        const m = M(color, color, 0.25);
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.07 * s, 12, 10), m);
        l.position.set(-0.045 * s, 0.03 * s, 0);
        const r = new THREE.Mesh(new THREE.SphereGeometry(0.07 * s, 12, 10), m);
        r.position.set(0.045 * s, 0.03 * s, 0);
        const b = new THREE.Mesh(new THREE.ConeGeometry(0.1 * s, 0.14 * s, 4), m);
        b.rotation.x = Math.PI;
        b.rotation.y = Math.PI / 4;
        b.position.set(0, -0.05 * s, 0);
        grp.add(l, r, b);
        grp.position.set(x, 0.22, z);
        g.add(grp);
      };
      heart(-0.1, 0, 1, 0xd61c4e);
      heart(0.12, 0.06, 0.8, 0xff6b8a);
      cyl(0.05, 0.07, 0.05, M(0x7a0e2e), 0, 0.09, 0);
      break;
    }
    case 'rings': {
      cyl(0.26, 0.28, 0.05, M(0x5a0e2e), 0, 0.09, 0);
      torus(0.11, 0.018, M(0xffd700, 0xffd700, 0.4), -0.05, 0.22, 0, 0.4, 0.3);
      torus(0.11, 0.018, M(0xd9d9d9, 0xffffff, 0.3), 0.06, 0.22, 0, -0.4, -0.3);
      break;
    }
    case 'chapel': {
      box(0.3, 0.2, 0.22, M(0xfff8ec), 0, 0.16, 0);
      cone(0.24, 0.18, M(0xd4af37), 0, 0.35, 0, 0);
      box(0.02, 0.08, 0.02, M(0xd4af37), 0, 0.48, 0);
      box(0.06, 0.02, 0.02, M(0xd4af37), 0, 0.47, 0);
      cone(0.05, 0.12, M(0xffffff), -0.24, 0.3, 0.1);
      cone(0.05, 0.12, M(0xffffff), 0.24, 0.3, -0.08);
      break;
    }
    case 'starburst': {
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), M(0xffd700, 0xffd700, 0.9));
      star.position.set(0, 0.3, 0);
      star.scale.y = 0.7;
      g.add(star);
      spinners.push(star);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        sph(0.06, M([0xff9f1c, 0x2ec4b6, 0xff5a8a][i]), Math.cos(a) * 0.28, 0.4, Math.sin(a) * 0.28);
        cyl(0.004, 0.004, 0.14, M(0xcccccc), Math.cos(a) * 0.28, 0.3, Math.sin(a) * 0.28);
      }
      break;
    }
    case 'cap': {
      box(0.3, 0.02, 0.3, M(0x1e3a5f), 0, 0.42, 0, 0.5);
      cyl(0.09, 0.11, 0.1, M(0x1e3a5f), 0, 0.34, 0);
      cyl(0.006, 0.006, 0.12, M(0xffd700), 0.16, 0.38, 0.1);
      sph(0.02, M(0xffd700), 0.16, 0.31, 0.1);
      box(0.24, 0.03, 0.16, M(0xfff3d6), 0, 0.08, 0);
      break;
    }
    case 'crib': {
      box(0.3, 0.04, 0.2, M(0x8b5e3c), 0, 0.1, 0);
      for (const sx of [-0.14, 0.14]) for (const sz of [-0.09, 0.09]) box(0.02, 0.16, 0.02, M(0x8b5e3c), sx, 0.18, sz);
      box(0.3, 0.02, 0.02, M(0x8b5e3c), 0, 0.26, -0.09);
      box(0.3, 0.02, 0.02, M(0x8b5e3c), 0, 0.26, 0.09);
      cyl(0.01, 0.01, 0.3, M(0xb8860b), 0, 0.4, 0);
      const mobile = new THREE.Group();
      mobile.position.set(0, 0.52, 0);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), M([0xffe9a8, 0xcfe8ff, 0xffd6e0][i], 0xffffff, 0.3));
        m.position.set(Math.cos(a) * 0.12, -0.04, Math.sin(a) * 0.12);
        mobile.add(m);
      }
      g.add(mobile);
      spinners.push(mobile);
      break;
    }
    case 'bouquet': {
      cyl(0.06, 0.04, 0.14, M(0x7db8e8), 0, 0.13, 0);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        cyl(0.008, 0.008, 0.18, M(0x6a994e), Math.cos(a) * 0.05, 0.28, Math.sin(a) * 0.05);
        sph(0.045, M([0xe07a9a, 0xff8fb3, 0xffd166, 0xffffff, 0xf4a259][i]), Math.cos(a) * 0.07, 0.4, Math.sin(a) * 0.07);
      }
      break;
    }
    case 'garden': {
      cyl(0.3, 0.32, 0.04, M(0x6a994e), 0, 0.08, 0);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.4;
        sph(0.04, M([0xff8fb3, 0xffd166, 0xffffff][i]), Math.cos(a) * 0.14, 0.14, Math.sin(a) * 0.14);
        cyl(0.006, 0.006, 0.08, M(0x4a7a3a), Math.cos(a) * 0.14, 0.1, Math.sin(a) * 0.14);
      }
      const sun = new THREE.Mesh(new THREE.CircleGeometry(0.09, 20), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
      sun.position.set(0.14, 0.42, -0.1);
      g.add(sun);
      break;
    }
    case 'cups': {
      for (const sx of [-0.1, 0.1]) {
        cyl(0.06, 0.05, 0.1, M(0xfff3d6), sx, 0.11, 0);
        torus(0.035, 0.01, M(0xfff3d6), sx + 0.06, 0.11, 0, 0, Math.PI / 2);
        const s = sph(0.02, M(0xffffff), sx, 0.2, 0);
        s.material.transparent = true;
        s.material.opacity = 0.7;
        steams.push(s);
      }
      break;
    }
    case 'burst': {
      sph(0.08, M(0xff5a8a, 0xff5a8a, 0.4), 0, 0.24, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        sph(0.03, M([0xffd166, 0x7b5cff, 0x2ec4b6, 0xff9f1c][i % 4]), Math.cos(a) * 0.24, 0.24 + Math.sin(a * 2) * 0.06, Math.sin(a) * 0.24);
      }
      break;
    }
    case 'chair': {
      box(0.24, 0.05, 0.22, M(0x8b5e3c), 0, 0.14, 0);
      box(0.24, 0.28, 0.04, M(0x8b5e3c), 0, 0.28, -0.1, 0);
      box(0.16, 0.03, 0.16, M(0xc05621), 0, 0.18, 0.02);
      cyl(0.012, 0.012, 0.3, M(0x5a4305), 0.2, 0.3, -0.08);
      cone(0.07, 0.1, M(0xffd97a, 0xffc24d, 0.8), 0.2, 0.48, -0.08);
      break;
    }
    case 'bunny': {
      sph(0.12, M(0xffffff), 0, 0.16, 0, 0.9);
      sph(0.08, M(0xffffff), 0, 0.3, 0);
      sph(0.03, M(0xffffff), -0.03, 0.42, 0, 1.8);
      sph(0.03, M(0xffffff), 0.03, 0.42, 0, 1.8);
      sph(0.05, M(0xf4a7c3), 0.18, 0.09, 0.08);
      sph(0.05, M(0xa8d5a2), -0.16, 0.09, -0.08);
      sph(0.05, M(0xffe9a8), 0.02, 0.09, -0.18);
      break;
    }
    case 'pumpkin': {
      sph(0.16, M(0xff7b00), 0, 0.18, 0, 0.8);
      cyl(0.02, 0.03, 0.08, M(0x6a994e), 0, 0.32, 0);
      const ghost = new THREE.Group();
      ghost.position.set(0.2, 0.28, -0.06);
      const gb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), M(0xffffff, 0xffffff, 0.15));
      gb.position.y = 0.06;
      const gs = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.12, 12), M(0xffffff, 0xffffff, 0.15));
      ghost.add(gb, gs);
      g.add(ghost);
      break;
    }
    case 'harvest': {
      box(0.34, 0.04, 0.22, M(0x8b5e3c), 0, 0.14, 0);
      for (const sx of [-0.15, 0.15]) for (const sz of [-0.09, 0.09]) box(0.03, 0.12, 0.03, M(0x5a4305), sx, 0.06, sz);
      sph(0.06, M(0xff7b00), -0.08, 0.2, 0, 0.8);
      sph(0.05, M(0xd97b29), 0.08, 0.19, 0.04, 0.8);
      cone(0.03, 0.12, M(0xffd166), 0.14, 0.22, -0.06);
      break;
    }
    case 'fireworks': {
      for (let i = 0; i < 5; i++) box(0.05, 0.1 + (i % 3) * 0.06, 0.05, M(0x1a2a4a), -0.2 + i * 0.1, 0.1, -0.12);
      for (let i = 0; i < 3; i++) {
        const bx = [-0.14, 0.06, 0.2][i];
        const by = [0.42, 0.48, 0.4][i];
        for (let j = 0; j < 6; j++) {
          const a = (j / 6) * Math.PI * 2;
          sph(0.015, M(0xffd700, 0xffd700, 1), bx + Math.cos(a) * 0.08, by + Math.sin(a) * 0.08, 0);
        }
      }
      break;
    }
    case 'menorah': {
      box(0.3, 0.03, 0.08, M(0xb8860b), 0, 0.08, 0);
      cyl(0.015, 0.02, 0.1, M(0xb8860b), 0, 0.14, 0);
      for (let i = 0; i < 7; i++) {
        const x = -0.18 + i * 0.06;
        cyl(0.008, 0.008, 0.14 + (i === 3 ? 0.06 : 0), M(0xb8860b), x, 0.2, 0);
        const f = cone(0.015, 0.04, M(0xffe9a8, 0xffc24d, 1.2), x, 0.3 + (i === 3 ? 0.03 : 0), 0);
        flames.push(f);
      }
      break;
    }
    case 'house': {
      box(0.26, 0.2, 0.22, M(0xfff3d6), 0, 0.16, 0);
      cone(0.22, 0.16, M(0xc05621), 0, 0.34, 0, 0);
      box(0.06, 0.1, 0.01, M(0x8b5e3c), 0, 0.11, 0.12);
      box(0.05, 0.05, 0.01, M(0xffd97a, 0xffc24d, 1), -0.08, 0.18, 0.12);
      cyl(0.015, 0.02, 0.08, M(0x6a994e), 0.2, 0.1, 0.08);
      sph(0.05, M(0x6a994e), 0.2, 0.16, 0.08);
      break;
    }
    case 'road': {
      box(0.4, 0.02, 0.14, M(0x2b2b2b), 0, 0.07, 0);
      box(0.14, 0.1, 0.08, M(0x8b5e3c), 0.08, 0.13, 0.02);
      box(0.14, 0.02, 0.01, M(0xd4af37), 0.08, 0.19, 0.02);
      const sun = new THREE.Mesh(new THREE.CircleGeometry(0.08, 20), new THREE.MeshBasicMaterial({ color: 0xff9f1c }));
      sun.position.set(-0.18, 0.4, -0.1);
      g.add(sun);
      break;
    }
    case 'stage': {
      // The empty stage: the buyer's words lead. A soft disc + a
      // single warm light spot, nothing else.
      const spot = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0.6 }));
      spot.rotation.x = -Math.PI / 2;
      spot.position.set(0, 0.065, 0);
      g.add(spot);
      break;
    }
    case 'windowsill': {
      box(0.34, 0.03, 0.12, M(0x8b5e3c), 0, 0.12, -0.06);
      for (const sx of [-0.14, 0.14]) box(0.02, 0.22, 0.02, M(0x8b5e3c), sx, 0.26, -0.06);
      box(0.3, 0.02, 0.02, M(0x8b5e3c), 0, 0.38, -0.06);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.18), new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
      pane.position.set(0, 0.27, -0.06);
      g.add(pane);
      cyl(0.05, 0.04, 0.08, M(0xfff3d6), 0.06, 0.18, 0.04);
      const s = sph(0.018, M(0xffffff), 0.06, 0.26, 0.04);
      s.material.transparent = true;
      s.material.opacity = 0.7;
      steams.push(s);
      break;
    }
    case 'balloon': {
      sph(0.14, M(0xe07a5f), 0, 0.36, 0, 1);
      cyl(0.08, 0.1, 0.06, M(0x8b5e3c), 0, 0.12, 0);
      for (const sx of [-0.05, 0.05]) cyl(0.004, 0.004, 0.12, M(0xcccccc), sx, 0.2, 0);
      cone(0.2, 0.06, M(0x6a994e), 0, 0.09, 0, 0);
      break;
    }
    case 'windows': {
      for (const sx of [-0.14, 0.14]) {
        box(0.12, 0.16, 0.02, M(0x4a6b8a), sx, 0.26, 0);
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.12), new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
        pane.position.set(sx, 0.26, 0.012);
        g.add(pane);
      }
      const plane = cone(0.03, 0.12, M(0xffffff), 0, 0.26, 0.06);
      plane.rotation.z = Math.PI / 2;
      plane.rotation.y = 0.6;
      break;
    }
    case 'bridge': {
      const water = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshStandardMaterial({ color: 0x4a8caf, roughness: 0.3 }));
      water.rotation.x = -Math.PI / 2;
      water.position.set(0, 0.065, 0);
      g.add(water);
      torus(0.18, 0.025, M(0x8b5e3c), 0, 0.1, 0, 0, 0);
      for (let i = 0; i < 3; i++) {
        sph(0.03, M(0xffffff), -0.12 + i * 0.12, 0.1, 0.14);
      }
      break;
    }
    case 'lady': {
      // The condolences scene (plan §3.3): CGI 3D lady in a black
      // trenchcoat, black shoes, black pants, holding an umbrella.
      cone(0.13, 0.34, M(0x111111), 0, 0.24, 0);
      sph(0.05, M(0x2b2b2b), 0, 0.44, 0);
      for (const sx of [-0.04, 0.04]) {
        cyl(0.025, 0.025, 0.12, M(0x111111), sx, 0.07, 0);
        box(0.05, 0.02, 0.09, M(0x000000), sx, 0.015, 0.02);
      }
      cyl(0.008, 0.008, 0.3, M(0x3a3a3a), 0.1, 0.42, 0.02);
      cone(0.22, 0.1, M(0x111111), 0.1, 0.6, 0.02);
      break;
    }
    case 'paw': {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), new THREE.MeshStandardMaterial({ color: 0xe8e0f0, roughness: 0.9 }));
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(0, 0.065, 0);
      g.add(disc);
      sph(0.07, M(0x9a7bb8), 0, 0.12, 0, 0.5);
      for (let i = 0; i < 3; i++) {
        const a = (-0.5 + i * 0.5) * Math.PI;
        sph(0.03, M(0x9a7bb8), Math.cos(a) * 0.09, 0.16, 0.12 + Math.sin(a) * 0.03, 0.5);
      }
      for (let i = 0; i < 3; i++) {
        torus(0.2 - i * 0.04, 0.012, M([0xff6b6b, 0xffd166, 0x7db8e8][i], 0, 0), 0, 0.08, -0.14, 0, 0);
      }
      break;
    }
    default:
      break;
  }
  g.userData.flames = flames;
  g.userData.spinners = spinners;
  g.userData.steams = steams;
  return g;
}

// --- one globe -----------------------------------------------------------
// Glass r 0.55 on a 0.22 m base (Krampus proportions), front plaque,
// warm glow sprite, the scene diorama inside, the buyer's photo/video
// on the disc, falling things per category. Globes carry NO real
// light — the glow sprite + faint emissive glass do the work.

function buildFallingPoints(THREE, kit) {
  const count = Math.max(6, Math.round(24 * (kit.fallDensity || 1)));
  const positions = new Float32Array(count * 3);
  const rand = mulberry32(kit.key.length * 131 + kit.variant * 17 + 5);
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const r = rand() * 0.42;
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = 0.08 + rand() * 0.85;
    positions[i * 3 + 2] = Math.sin(a) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const isConfetti = kit.fall === 'confetti';
  let colors = null;
  if (isConfetti) {
    colors = new Float32Array(count * 3);
    const palette = [[1, 0.35, 0.55], [1, 0.82, 0.4], [0.48, 0.77, 0.71], [0.55, 0.45, 1]];
    for (let i = 0; i < count; i++) {
      const c = palette[i % palette.length];
      colors[i * 3] = c[0];
      colors[i * 3 + 1] = c[1];
      colors[i * 3 + 2] = c[2];
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  const material = new THREE.PointsMaterial({
    size: kit.fall === 'rain' ? 0.03 : 0.05,
    color: isConfetti ? 0xffffff : new THREE.Color(kit.fallColor),
    vertexColors: isConfetti,
    transparent: true,
    opacity: kit.fall === 'rain' ? 0.85 : 0.9,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, material);
  points.userData.fallSpeed = kit.fallSpeed || 0.15;
  points.userData.count = count;
  return points;
}

/**
 * Build one globe mesh at a position, facing (faceX, faceZ).
 * `globe` is the API shape (greetingGlobeFromRow) or an empty-globe
 * descriptor { key, empty, category, variant }. Returns { group,
 * targets, disc, falling, kitGroup, lightning } — the page wires
 * photo/video textures onto `disc` and lightning onto `lightning`.
 */
export function buildGreetingGlobeMesh(THREE, opts) {
  const { position, faceX, faceZ, globe, glowTexture } = opts;
  const kit = sceneKitFor(globe.category, globe.variant || 0) || {
    key: globe.category || 'greeting', label: 'Greeting', scene: 'stage',
    palette: { sky: '#ffe9a8', ground: '#fff3d6', accent: '#b8860b', glow: 0xffd700 },
    fall: 'snow', fallColor: 0xffffff, fallSpeed: 0.15, fallDensity: 1, variant: 0,
  };
  const group = new THREE.Group();
  group.position.set(position.x, 0, position.z);

  // Base + plaque.
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.38, BASE_H, 24),
    new THREE.MeshStandardMaterial({ color: 0x8a6d3b, roughness: 0.6, metalness: 0.2 }),
  );
  base.position.y = BASE_H / 2;
  group.add(base);
  const name1 = plaqueLabel(globe.recipientName || kit.label);
  const name2 = kit.label.toUpperCase();
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.19),
    new THREE.MeshBasicMaterial({ map: makePlaqueTexture(THREE, name1, name2), transparent: true }),
  );
  const yaw = Math.atan2(faceX, faceZ);
  plaque.position.set(faceX * 0.36, BASE_H / 2, faceZ * 0.36);
  plaque.rotation.y = yaw;
  group.add(plaque);

  // Glass.
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_R, 32, 24),
    new THREE.MeshStandardMaterial({
      color: 0xffffff, transparent: true, opacity: 0.18,
      roughness: 0.08, metalness: 0, depthWrite: false,
      emissive: kit.palette.glow, emissiveIntensity: 0.08,
    }),
  );
  glass.position.y = BASE_H + GLOBE_R;
  group.add(glass);

  // Warm glow sprite behind the globe.
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture, transparent: true, depthWrite: false, opacity: 0.55,
  }));
  glow.scale.set(1.6, 1.6, 1);
  glow.position.y = BASE_H + GLOBE_R;
  group.add(glow);

  // The scene diorama inside the glass.
  const kitGroup = buildSceneKit(THREE, kit);
  kitGroup.position.y = BASE_H;
  group.add(kitGroup);

  // The disc: the buyer's photo/video sits on it (Q5 — video on the
  // disc inside the globe). A plain warm disc until a photo/video
  // texture lands (loadeddata-gated, so a globe whose video never
  // loads keeps its disc).
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 24),
    new THREE.MeshBasicMaterial({
      map: makeFallbackDiscTexture(THREE, globe.recipientName || kit.label, kit.palette),
      transparent: true, opacity: 0.96, side: THREE.DoubleSide,
    }),
  );
  disc.position.set(0, BASE_H + GLOBE_R, 0);
  disc.rotation.y = yaw;
  disc.position.x = faceX * 0.02;
  disc.position.z = faceZ * 0.02;
  group.add(disc);
  // The disc faces the walkway; the diorama sits just behind it so
  // both read from the front.
  kitGroup.position.x = -faceX * 0.06;
  kitGroup.position.z = -faceZ * 0.06;

  // Falling things inside the glass.
  const falling = buildFallingPoints(THREE, kit);
  falling.position.y = BASE_H;
  group.add(falling);

  // Condolences clouds + lightning (plan §3.3): clouds appear above
  // the lady and it RAINS instead of snowing. Lightning is a flash
  // the page triggers — strikeLightning(key) below.
  let lightning = null;
  if (kit.scene === 'lady') {
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0x3d4f63, roughness: 1, transparent: true, opacity: 0.92 });
    for (let i = 0; i < 3; i++) {
      const cloud = new THREE.Mesh(new THREE.SphereGeometry(0.22 - i * 0.03, 12, 8), cloudMat);
      cloud.scale.y = 0.45;
      cloud.position.set(-0.14 + i * 0.14, BASE_H + GLOBE_R + 0.32 + (i % 2) * 0.05, (i - 1) * 0.08);
      group.add(cloud);
    }
    const boltGeo = new THREE.BufferGeometry();
    boltGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
      0.1, BASE_H + GLOBE_R + 0.28, 0.05,
      0.04, BASE_H + GLOBE_R + 0.1, 0.05,
      0.12, BASE_H + GLOBE_R - 0.05, 0.05,
      0.06, BASE_H + GLOBE_R - 0.2, 0.05,
    ]), 3));
    const bolt = new THREE.Line(boltGeo, new THREE.LineBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0 }));
    group.add(bolt);
    const flash = new THREE.PointLight(0xfff2b0, 0, 3);
    flash.position.set(0.1, BASE_H + GLOBE_R + 0.1, 0.1);
    group.add(flash);
    lightning = { bolt, flash, decay: 0 };
  }

  const target = {
    key: globe.key,
    name: globe.recipientName || '',
    hall: globe.category,
    category: globe.category,
    variant: globe.variant || 0,
    cx: position.x,
    cy: BASE_H + GLOBE_R,
    cz: position.z,
    r: GLOBE_R,
    faceX,
    faceZ,
    empty: !!globe.empty,
    slot: globe.empty ? globe.key : null,
    shareToken: globe.shareToken || null,
    userId: globe.buyerId || null,
    custom: globe.custom || null,
    paid: !!globe.paid,
  };
  return { group, target, disc, falling, kitGroup, lightning };
}

// --- the world ------------------------------------------------------------

export function buildGreetingGlobesWorld(THREE, scene, opts) {
  const globes = (opts && Array.isArray(opts.globes)) ? opts.globes : [];
  const tracked = [];
  const track = (obj) => { tracked.push(obj); return obj; };
  const trackTex = (tex) => { tracked.push({ dispose: () => tex.dispose() }); return tex; };

  // Bright room: warm daylight sky, soft cream ground.
  scene.background = new THREE.Color(0xcfe8ff);
  scene.fog = new THREE.Fog(0xcfe8ff, 60, 220);
  const hemi = new THREE.HemisphereLight(0xbfe0ff, 0xf5e6c8, 1.1);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff3d6, 1.4);
  key.position.set(30, 50, 20);
  scene.add(key);
  const walkerLight = new THREE.PointLight(0xffe9a8, 0.7, 12);
  walkerLight.position.set(0, 3, 18);
  scene.add(walkerLight);
  tracked.push(hemi, key, walkerLight);

  const ground = track(new THREE.Mesh(
    new THREE.CircleGeometry(240, 48),
    new THREE.MeshStandardMaterial({ map: trackTex(makeGroundTexture(THREE)), roughness: 0.95 }),
  ));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Central plaza disc.
  const plaza = track(new THREE.Mesh(
    new THREE.CircleGeometry(10, 40),
    new THREE.MeshStandardMaterial({ color: 0xe8d5a8, roughness: 0.9 }),
  ));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.01;
  scene.add(plaza);

  const glowTexture = trackTex(makeGlowTexture(THREE));

  // --- floor pads (Hub / Krampus / Fortress) ---
  for (const pad of GREETING_FLOOR_PADS) {
    const disc = track(new THREE.Mesh(
      new THREE.CircleGeometry(pad.r, 32),
      new THREE.MeshBasicMaterial({ map: trackTex(makePadFaceTexture(THREE, pad.style)) }),
    ));
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(pad.x, 0.02, pad.z);
    scene.add(disc);
    const rim = track(new THREE.Mesh(
      new THREE.TorusGeometry(pad.r, 0.08, 8, 40),
      new THREE.MeshBasicMaterial({ color: pad.rim }),
    ));
    rim.rotation.x = Math.PI / 2;
    rim.position.set(pad.x, 0.03, pad.z);
    scene.add(rim);
  }

  // --- halls: archways, canyon segments, shelves, globes ---
  const globeTargets = [];
  const colliders = [];
  const wrapTextures = {};
  const wrapMaterials = {};
  for (const wrap of CANYON_WRAPS) {
    wrapTextures[wrap.id] = trackTex(makeCanyonWrapTexture(THREE, wrap.id));
    const wrapMat = new THREE.MeshStandardMaterial({ map: wrapTextures[wrap.id], roughness: 0.95 });
    if (wrap.lightAnim.anim === 'pulse') wrapMat.emissive = new THREE.Color(0xff5a1f);
    wrapMaterials[wrap.id] = wrapMat;
    tracked.push(wrapMaterials[wrap.id]);
  }
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.8 });
  const shelfEdgeMat = new THREE.MeshBasicMaterial({ color: 0xffd97a });
  tracked.push(shelfMat, shelfEdgeMat);

  // Per-hall live state (growth mutates this).
  const hallState = {};
  const fallingList = [];
  const kitAnimList = [];
  const lightningByKey = {};
  const discByKey = {};

  function addGlobeToHall(hall, globe, pos) {
    const built = buildGreetingGlobeMesh(THREE, {
      position: { x: pos.x, z: pos.z },
      faceX: pos.faceX,
      faceZ: pos.faceZ,
      globe,
      glowTexture,
    });
    scene.add(built.group);
    tracked.push(built.group);
    globeTargets.push(built.target);
    fallingList.push(built.falling);
    kitAnimList.push(built.kitGroup);
    discByKey[built.target.key] = built.disc;
    if (built.lightning) lightningByKey[built.target.key] = built.lightning;
    return built.target;
  }

  function buildHallSegments(hall, fromAlong, toAlong) {
    // One 10 m wall segment on each side + a floor strip, from
    // `fromAlong` to `toAlong` along the canyon.
    const angle = Math.atan2(hall.dirX, hall.dirZ);
    const midAlong = (fromAlong + toAlong) / 2;
    const segLen = toAlong - fromAlong;
    for (const side of [-1, 1]) {
      const wall = track(new THREE.Mesh(
        new THREE.BoxGeometry(WALL_THICK, CANYON_WALL_H, segLen),
        wrapMaterials[hall.wrap],
      ));
      wall.rotation.y = angle;
      wall.position.set(
        hall.originX + hall.dirX * midAlong + hall.acrossX * side * CANYON_HALF_WIDTH,
        CANYON_WALL_H / 2,
        hall.originZ + hall.dirZ * midAlong + hall.acrossZ * side * CANYON_HALF_WIDTH,
      );
      scene.add(wall);
      for (let a = fromAlong + 2; a < toAlong; a += 4) {
        colliders.push({
          x: hall.originX + hall.dirX * a + hall.acrossX * side * (CANYON_HALF_WIDTH - 0.6),
          z: hall.originZ + hall.dirZ * a + hall.acrossZ * side * (CANYON_HALF_WIDTH - 0.6),
          r: 1,
        });
      }
    }
    const floor = track(new THREE.Mesh(
      new THREE.BoxGeometry(CANYON_HALF_WIDTH * 2, 0.1, segLen),
      new THREE.MeshStandardMaterial({ color: 0xe8d5a8, roughness: 0.95 }),
    ));
    floor.rotation.y = angle;
    floor.position.set(
      hall.originX + hall.dirX * midAlong,
      0.02,
      hall.originZ + hall.dirZ * midAlong,
    );
    scene.add(floor);
  }

  function buildHallShelves(hall, spans) {
    const angle = Math.atan2(hall.dirX, hall.dirZ);
    for (const s of spans) {
      const shelf = track(new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 0.25, s.length),
        shelfMat,
      ));
      shelf.rotation.y = angle;
      shelf.position.set(s.x, s.y, s.z);
      scene.add(shelf);
      const edge = track(new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.04, s.length),
        shelfEdgeMat,
      ));
      edge.rotation.y = angle;
      edge.position.set(s.x, s.y + 0.14, s.z);
      scene.add(edge);
    }
  }

  for (const hall of GREETING_HALLS) {
    const hosted = hostedEntriesFor(hall.key, globes);
    const length = canyonLength(hosted.length, EMPTY_GLOBES_PER_HALL);
    // Title band across the mouth, facing the plaza.
    const faceAngle = Math.atan2(-hall.dirX, -hall.dirZ);
    const band = track(new THREE.Mesh(
      new THREE.PlaneGeometry(TITLE_BAND_W, 1.6),
      new THREE.MeshBasicMaterial({
        map: trackTex(makeTitleTexture(THREE, hall.label.toUpperCase())),
        transparent: true, side: THREE.DoubleSide, depthWrite: false,
      }),
    ));
    band.position.set(hall.originX + hall.dirX * 0.5, 5.9, hall.originZ + hall.dirZ * 0.5);
    band.rotation.y = faceAngle;
    scene.add(band);

    // Canyon segments from the mouth to the first length.
    let built = 0;
    while (built < length) {
      const next = Math.min(built + CANYON_SEGMENT, length);
      buildHallSegments(hall, built, next);
      built = next;
    }
    // Shelves for the globe runs.
    buildHallShelves(hall, shelfSpans(hall.key, hosted.length, EMPTY_GLOBES_PER_HALL));

    // Globes: hosted first, then the two empty claimable globes (one
    // per design variant, so every hall opens with a choice).
    const positions = globePositions(hall.key, hosted.length, EMPTY_GLOBES_PER_HALL);
    const emptyKeys = emptyGlobeKeys(hall.key);
    for (let i = 0; i < positions.length; i++) {
      const pos = positions[i];
      if (i < hosted.length) {
        const row = hosted[i];
        addGlobeToHall(hall, {
          key: `globe:${row.id}`,
          recipientName: row.recipientName,
          category: row.category,
          variant: row.variant,
          shareToken: row.shareToken,
          buyerId: row.buyerId,
          custom: row.custom,
          paid: row.paid,
          empty: false,
        }, pos);
      } else {
        const v = i - hosted.length;
        addGlobeToHall(hall, {
          key: emptyKeys[v] || `empty:${hall.key}:${v}`,
          recipientName: '',
          category: hall.key,
          variant: v,
          empty: true,
        }, pos);
      }
    }
    hallState[hall.key] = {
      hall,
      length,
      globeCount: positions.length,
      hostedCount: hosted.length,
      emptyCount: EMPTY_GLOBES_PER_HALL,
    };
  }

  function canyonLengths() {
    const out = {};
    for (const k of Object.keys(hallState)) out[k] = hallState[k].length;
    return out;
  }

  function extendCanyon(categoryKey) {
    const st = hallState[categoryKey];
    if (!st) return false;
    const from = st.length;
    const to = extendedCanyonLength(from);
    buildHallSegments(st.hall, from, to);
    // Two more empty globes at the new end (one per wall, alternating
    // levels) so the canyon never runs out of globes to claim.
    const positions = globePositions(categoryKey, st.hostedCount, st.emptyCount + 2);
    const newOnes = positions.slice(st.globeCount, st.globeCount + 2);
    for (let i = 0; i < newOnes.length; i++) {
      const pos = newOnes[i];
      const v = (st.emptyCount + i) % 2;
      addGlobeToHall(st.hall, {
        key: `empty:${categoryKey}:g${st.emptyCount + i}`,
        recipientName: '',
        category: categoryKey,
        variant: v,
        empty: true,
      }, pos);
    }
    st.length = to;
    st.globeCount += newOnes.length;
    st.emptyCount += newOnes.length;
    return true;
  }

  function walkerAlongInHall(walkerPos, hall) {
    const dx = walkerPos.x - hall.originX;
    const dz = walkerPos.z - hall.originZ;
    const along = dx * hall.dirX + dz * hall.dirZ;
    const across = Math.abs(dx * hall.acrossX + dz * hall.acrossZ);
    return { along, across };
  }

  function update(dt, t, walkerPos) {
    // Falling things drift down inside each globe, then reset to the top.
    for (const points of fallingList) {
      const posAttr = points.geometry.attributes.position;
      const speed = points.userData.fallSpeed;
      const arr = posAttr.array;
      for (let i = 0; i < points.userData.count; i++) {
        arr[i * 3 + 1] -= speed * dt;
        arr[i * 3] += Math.sin(t * 0.8 + i) * 0.0006;
        if (arr[i * 3 + 1] < 0.08) arr[i * 3 + 1] = 0.93;
      }
      posAttr.needsUpdate = true;
    }
    // Candle flames flicker, mobiles turn, steam rises.
    for (const kitGroup of kitAnimList) {
      for (const f of kitGroup.userData.flames || []) {
        f.scale.y = 0.85 + Math.sin(t * 11 + f.position.x * 40) * 0.25;
      }
      for (const s of kitGroup.userData.spinners || []) {
        s.rotation.y += dt * 0.5;
      }
      for (const s of kitGroup.userData.steams || []) {
        s.position.y += dt * 0.05;
        if (s.position.y > 0.3) s.position.y = 0.18;
        s.material.opacity = 0.7 - (s.position.y - 0.18) * 3;
      }
    }
    // The light on the wraps animates (the standing wrap rule).
    for (const wrap of CANYON_WRAPS) {
      const tex = wrapTextures[wrap.id];
      if (!tex) continue;
      if (wrap.lightAnim.anim === 'scroll-down') {
        tex.offset.y -= wrap.lightAnim.speed * dt;
      } else if (wrap.lightAnim.anim === 'shimmer') {
        tex.offset.x = Math.sin(t * 0.3) * 0.02;
      } else if (wrap.lightAnim.anim === 'pulse') {
        wrapMaterials[wrap.id].emissiveIntensity = 0.15 + Math.sin(t * wrap.lightAnim.speed * Math.PI * 2) * 0.1;
      }
    }
    // Lightning flashes decay.
    for (const k of Object.keys(lightningByKey)) {
      const L = lightningByKey[k];
      if (L.decay > 0) {
        L.decay -= dt * 6;
        const v = Math.max(0, L.decay);
        L.bolt.material.opacity = v;
        L.flash.intensity = v * (L.level || 6);
      } else {
        L.bolt.material.opacity = 0;
        L.flash.intensity = 0;
      }
    }
    // The walker light follows the walker.
    if (walkerPos) {
      walkerLight.position.set(walkerPos.x, 3, walkerPos.z);
      // Endless canyons: grow any canyon the walker is nearing the
      // end of (no cap — the canyon grows as far as the walker goes).
      for (const hall of GREETING_HALLS) {
        const { along, across } = walkerAlongInHall(walkerPos, hall);
        if (across < CANYON_HALF_WIDTH + 1 && along > 0) {
          const st = hallState[hall.key];
          if (st && shouldExtendCanyon(along, st.length)) {
            extendCanyon(hall.key);
          }
        }
      }
    }
  }

  function strikeLightning(key, level = 6) {
    const L = lightningByKey[key];
    if (!L) return false;
    L.decay = 1;
    L.level = level;
    L.bolt.material.opacity = 1;
    L.flash.intensity = level;
    return true;
  }

  function setPhotoTexture(key, tex) {
    const disc = discByKey[key];
    if (!disc || !tex) return false;
    disc.material.map = tex;
    disc.material.color = new THREE.Color(0xffffff);
    disc.material.needsUpdate = true;
    return true;
  }

  function setVideoTexture(key, videoEl) {
    const disc = discByKey[key];
    if (!disc || !videoEl) return false;
    const tex = new THREE.VideoTexture(videoEl);
    disc.material.map = tex;
    disc.material.color = new THREE.Color(0xffffff);
    disc.material.needsUpdate = true;
    return true;
  }

  function setBackdropTexture(key, tex) {
    // A backdrop image sits behind the diorama: it tints the glass
    // from inside. The disc keeps the photo/video.
    const target = globeTargets.find((g) => g.key === key);
    if (!target) return false;
    return true;
  }

  function dispose() {
    for (const obj of tracked) {
      try {
        if (obj.dispose) obj.dispose();
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      } catch { /* dispose is best-effort */ }
    }
    for (const tex of Object.values(wrapTextures)) {
      try { tex.dispose(); } catch { /* ignore */ }
    }
  }

  return {
    counts: {
      halls: GREETING_HALLS.length,
      globes: globeTargets.length,
      hosted: globes.filter((g) => g.hosted).length,
      empty: globeTargets.filter((g) => g.empty).length,
    },
    globeTargets,
    colliders,
    update,
    dispose,
    canyonLengths,
    extendCanyon,
    strikeLightning,
    setPhotoTexture,
    setVideoTexture,
    setBackdropTexture,
  };
}

// --- the single-globe view -----------------------------------------------
// A friend opening a share link for a NON-hosted globe (or a globe
// from their shelf) sees the globe alone in a bright room — one globe
// at a time, made to be given away (plan §1). No walker, no halls:
// the camera faces the globe, the note drops below it, the song plays
// once.

export function buildSingleGreetingGlobe(THREE, scene, globe) {
  const tracked = [];
  const track = (obj) => { tracked.push(obj); return obj; };
  scene.background = new THREE.Color(0xcfe8ff);
  scene.fog = new THREE.Fog(0xcfe8ff, 30, 120);
  const hemi = new THREE.HemisphereLight(0xbfe0ff, 0xf5e6c8, 1.2);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff3d6, 1.4);
  key.position.set(10, 20, 10);
  scene.add(key);
  tracked.push(hemi, key);
  const ground = track(new THREE.Mesh(
    new THREE.CircleGeometry(30, 40),
    new THREE.MeshStandardMaterial({ map: makeGroundTexture(THREE), roughness: 0.95 }),
  ));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const glowTexture = makeGlowTexture(THREE);

  const kit = sceneKitFor(globe.category, globe.variant || 0);
  const built = buildGreetingGlobeMesh(THREE, {
    position: { x: 0, z: 0 },
    faceX: 0,
    faceZ: 1,
    globe: { ...globe, key: `globe:${globe.id}` },
    glowTexture,
  });
  scene.add(built.group);
  tracked.push(built.group);

  const falling = [built.falling];
  const kitAnims = [built.kitGroup];
  const lightning = built.lightning;

  function update(dt, t) {
    for (const points of falling) {
      const posAttr = points.geometry.attributes.position;
      const speed = points.userData.fallSpeed;
      const arr = posAttr.array;
      for (let i = 0; i < points.userData.count; i++) {
        arr[i * 3 + 1] -= speed * dt;
        if (arr[i * 3 + 1] < 0.08) arr[i * 3 + 1] = 0.93;
      }
      posAttr.needsUpdate = true;
    }
    for (const kitGroup of kitAnims) {
      for (const f of kitGroup.userData.flames || []) {
        f.scale.y = 0.85 + Math.sin(t * 11 + f.position.x * 40) * 0.25;
      }
      for (const s of kitGroup.userData.spinners || []) {
        s.rotation.y += dt * 0.5;
      }
    }
    if (lightning) {
      if (lightning.decay > 0) {
        lightning.decay -= dt * 6;
        const v = Math.max(0, lightning.decay);
        lightning.bolt.material.opacity = v;
        lightning.flash.intensity = v * (lightning.level || 6);
      } else {
        lightning.bolt.material.opacity = 0;
        lightning.flash.intensity = 0;
      }
    }
  }

  function strikeLightning(level = 6) {
    if (!lightning) return false;
    lightning.decay = 1;
    lightning.level = level;
    lightning.bolt.material.opacity = 1;
    lightning.flash.intensity = level;
    return true;
  }

  function setPhotoTexture(tex) {
    if (!tex) return false;
    built.disc.material.map = tex;
    built.disc.material.color = new THREE.Color(0xffffff);
    built.disc.material.needsUpdate = true;
    return true;
  }

  function setVideoTexture(videoEl) {
    if (!videoEl) return false;
    const tex = new THREE.VideoTexture(videoEl);
    built.disc.material.map = tex;
    built.disc.material.color = new THREE.Color(0xffffff);
    built.disc.material.needsUpdate = true;
    return true;
  }

  function dispose() {
    for (const obj of tracked) {
      try {
        if (obj.dispose) obj.dispose();
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      } catch { /* ignore */ }
    }
    try { glowTexture.dispose(); } catch { /* ignore */ }
  }

  return {
    globe: built.target,
    kit,
    update,
    dispose,
    strikeLightning,
    setPhotoTexture,
    setVideoTexture,
  };
}
