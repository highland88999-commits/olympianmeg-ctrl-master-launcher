// lib/miles-vault/surface.js — Miles' vault planet surface.
//
// The planet's surface IS three videos back-to-back on a loop, with a
// PIXELATED TRANSITION at every cut (Merlin, Nov 28, 2026). The clips
// are his uploads, transcoded to h264 for browser playback (the
// originals are HEVC, which desktop Chrome cannot decode in a video
// element; the originals stay untouched in media_library):
//   1. traffic jam -> teal-energy machine -> woman engineer (10 s)
//   2. Atlantis city -> planting drones -> seedling (10 s)
//   3. solar car "AURA GENESIS" (8 s)
// Total loop 28 s. The 39 s video is NOT the wrap — it is not used.
//
// The surface is a THREE.VideoTexture on the planet sphere (the house
// pattern from lib/earth/ground-video.js): one decoder, muted,
// playsInline, ref-counted acquire/release. The pixelation is a
// uPixelAmount uniform injected into the sphere's MeshStandardMaterial
// via onBeforeCompile (the SwampScene precedent) — the UVs quantise
// into a coarse grid as a cut approaches and refine back out after
// it, so the cut itself lands at maximum pixelation. Lighting, fog
// and the rest of the standard material are untouched.
//
// Pure parts (playlist, clip lookup, pixel envelope) are headless-
// testable. Browser parts are lazy singletons — no document/window
// access at import time, so node tests can import the pure parts.

import { useEffect, useState } from 'react';
import * as THREE from 'three';

/** The three wrap clips, in Merlin's order. Durations verified by ffprobe. */
export const MILES_VAULT_VIDEOS = [
  { url: '/videos/miles-vault/surface-traffic-energy.mp4', duration: 10, label: 'traffic-energy' },
  { url: '/videos/miles-vault/surface-atlantis-seedling.mp4', duration: 10, label: 'atlantis-seedling' },
  { url: '/videos/miles-vault/surface-aura-genesis.mp4', duration: 8, label: 'aura-genesis' },
];

/** One full loop of the surface: 10 + 10 + 8. */
export const MILES_VAULT_LOOP_S = MILES_VAULT_VIDEOS.reduce((s, v) => s + v.duration, 0);

/** Pixelation window: half on either side of a cut (0.8 s total). */
export const MILES_VAULT_TRANSITION_HALF_S = 0.4;

/** Coarsest pixel grid at the cut itself (columns; rows are half, equirect 2:1). */
export const MILES_VAULT_PIXEL_MIN_COLS = 28;

/** Full-resolution grid (columns) when no transition is running. */
export const MILES_VAULT_PIXEL_FULL_COLS = 1024;

function wrapLoop(tSec) {
  const t = Number(tSec) || 0;
  return ((t % MILES_VAULT_LOOP_S) + MILES_VAULT_LOOP_S) % MILES_VAULT_LOOP_S;
}

/**
 * Which clip the loop is showing at t seconds, and where inside it.
 * Returns { index, local, url, duration, loopT } — loopT is t wrapped
 * into the 28 s loop. Boundaries: clip 0 at 0–10, clip 1 at 10–20,
 * clip 2 at 20–28, then the loop wraps.
 */
export function surfaceClipAt(tSec) {
  const loopT = wrapLoop(tSec);
  let start = 0;
  for (let i = 0; i < MILES_VAULT_VIDEOS.length; i++) {
    const v = MILES_VAULT_VIDEOS[i];
    if (loopT < start + v.duration || i === MILES_VAULT_VIDEOS.length - 1) {
      return { index: i, local: loopT - start, url: v.url, duration: v.duration, loopT };
    }
    start += v.duration;
  }
  return { index: 0, local: loopT, url: MILES_VAULT_VIDEOS[0].url, duration: MILES_VAULT_VIDEOS[0].duration, loopT };
}

function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Pixelation amount at t seconds: 0 = full resolution, 1 = fully
 * pixelated (coarsest grid). Rises as a cut approaches, peaks exactly
 * at the cut, and falls back after it — the cut lands at maximum
 * pixelation. Cuts sit at 0, 10 and 20 s in the loop (0 wraps from 28).
 */
export function pixelAmountAt(tSec) {
  const loopT = wrapLoop(tSec);
  const cuts = [0, 10, 20];
  let d = Infinity;
  for (const c of cuts) {
    const dd = Math.min(Math.abs(loopT - c), MILES_VAULT_LOOP_S - Math.abs(loopT - c));
    if (dd < d) d = dd;
  }
  if (d >= MILES_VAULT_TRANSITION_HALF_S) return 0;
  return 1 - smoothstep(0, MILES_VAULT_TRANSITION_HALF_S, d);
}

// --- The video: one decoder, playlist driver, lazy singleton. ---------
let vaultVideo = null;
let vaultVideoError = false;
let vaultTex = null;
let vaultClipIndex = 0;
let vaultRefs = 0;
let vaultRaf = 0;

/** Shared pixelation uniform — the rAF loop writes it, the shader reads it. */
export const milesVaultPixelUniform = { value: 0 };

function makeVideoEl(url) {
  const v = document.createElement('video');
  v.muted = true;
  v.loop = false; // the playlist drives the loop, clip by clip
  v.playsInline = true;
  v.preload = 'auto';
  v.src = url;
  return v;
}

/** Loop time (seconds into the 28 s loop) from the playing clip. */
export function milesVaultLoopTime() {
  if (!vaultVideo) return 0;
  let base = 0;
  for (let i = 0; i < vaultClipIndex; i++) base += MILES_VAULT_VIDEOS[i].duration;
  return base + (vaultVideo.currentTime || 0);
}

function advanceClip() {
  if (!vaultVideo) return;
  vaultClipIndex = (vaultClipIndex + 1) % MILES_VAULT_VIDEOS.length;
  vaultVideo.src = MILES_VAULT_VIDEOS[vaultClipIndex].url;
  void vaultVideo.play().catch(() => {});
}

function pixelLoop() {
  vaultRaf = 0;
  if (vaultRefs <= 0) return;
  milesVaultPixelUniform.value = pixelAmountAt(milesVaultLoopTime());
  if (typeof requestAnimationFrame !== 'undefined') {
    vaultRaf = requestAnimationFrame(pixelLoop);
  }
}

function startPixelLoop() {
  if (vaultRaf) return;
  if (typeof requestAnimationFrame !== 'undefined') {
    vaultRaf = requestAnimationFrame(pixelLoop);
  }
}

function stopPixelLoop() {
  if (vaultRaf && typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(vaultRaf);
  vaultRaf = 0;
  milesVaultPixelUniform.value = 0;
}

export function getMilesVaultVideoTexture() {
  if (typeof document === 'undefined') return null;
  if (!vaultTex) {
    vaultVideo = makeVideoEl(MILES_VAULT_VIDEOS[0].url);
    vaultVideo.addEventListener('error', () => { vaultVideoError = true; });
    vaultVideo.addEventListener('ended', advanceClip);
    vaultTex = new THREE.VideoTexture(vaultVideo);
    vaultTex.colorSpace = THREE.SRGBColorSpace;
    vaultTex.anisotropy = 8;
    void vaultVideo.play().catch(() => {
      // Autoplay can refuse before the first gesture — resume on it.
      if (typeof window === 'undefined') return;
      const resume = () => {
        window.removeEventListener('pointerdown', resume);
        if (vaultVideo) void vaultVideo.play().catch(() => {});
      };
      window.addEventListener('pointerdown', resume);
    });
  }
  return vaultTex;
}

/** True once the vault video has failed to load (a missing file on the deploy). */
export function milesVaultVideoHasError() {
  return vaultVideoError;
}

/**
 * Acquire the surface (ref-counted, like the Earth 1 orb videos):
 * first acquire starts the video and the pixelation loop.
 */
export function acquireMilesVaultSurface() {
  getMilesVaultVideoTexture();
  vaultRefs += 1;
  if (vaultRefs === 1) {
    if (vaultVideo) void vaultVideo.play().catch(() => {});
    startPixelLoop();
  }
}

/** Release the surface: last release pauses the video and stops the loop. */
export function releaseMilesVaultSurface() {
  vaultRefs = Math.max(0, vaultRefs - 1);
  if (vaultRefs === 0) {
    if (vaultVideo) vaultVideo.pause();
    stopPixelLoop();
  }
}

/**
 * The vault planet's video texture once it has data, else null (the
 * caller falls back to the planet's flat colour until then). The key-
 * remount pattern (Moon flag, Nov 15): a material created with the
 * map compiles WITH it, so a late video is never silently ignored.
 */
export function useMilesVaultSurfaceTexture() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    getMilesVaultVideoTexture();
    acquireMilesVaultSurface();
    const v = vaultVideo;
    const onReady = () => setReady(true);
    if (v && v.readyState >= 2) setReady(true);
    else if (v) {
      v.addEventListener('loadeddata', onReady);
      v.addEventListener('canplay', onReady);
    }
    return () => {
      if (v) {
        v.removeEventListener('loadeddata', onReady);
        v.removeEventListener('canplay', onReady);
      }
      releaseMilesVaultSurface();
    };
  }, []);
  if (typeof document === 'undefined') return null;
  return ready && vaultTex ? vaultTex : null;
}

// --- Pixelation: onBeforeCompile injection for the sphere material. --
const PIXEL_UNIFORM_DECL = 'uniform float uPixelAmount;\n';

const PIXEL_MAP_CHUNK = [
  '#ifdef USE_MAP',
  '  vec2 milesVaultUv = vMapUv;',
  '  if (uPixelAmount > 0.001) {',
  '    float milesVaultCols = mix(1024.0, 28.0, uPixelAmount);',
  '    vec2 milesVaultGrid = vec2(milesVaultCols, milesVaultCols * 0.5);',
  '    milesVaultUv = (floor(vMapUv * milesVaultGrid) + 0.5) / milesVaultGrid;',
  '  }',
  '  diffuseColor *= texture2D(map, milesVaultUv);',
  '#endif',
].join('\n');

/**
 * Install the pixelation pass on a MeshStandardMaterial: the map UVs
 * quantise into a coarse grid as uPixelAmount rises (driven by the
 * playlist loop), and the material keeps its lighting, fog and maps.
 * Returns a dispose that restores the stock shader. Safe to call
 * before the material's first compile; sets needsUpdate so a compiled
 * material recompiles with the pass.
 */
export function installMilesVaultPixelation(material) {
  if (!material) return () => {};
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPixelAmount = milesVaultPixelUniform;
    shader.fragmentShader = PIXEL_UNIFORM_DECL + shader.fragmentShader.replace(
      '#include <map_fragment>',
      PIXEL_MAP_CHUNK,
    );
  };
  material.needsUpdate = true;
  return () => {
    if (!material) return;
    material.onBeforeCompile = null;
    material.needsUpdate = true;
  };
}
