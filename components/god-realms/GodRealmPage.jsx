'use client';

// components/god-realms/GodRealmPage.jsx — universal god-planet
// realm (Merlin, Dec 15 2026): "same click-to-enter for ALL god
// planets, portals incorporated based on concourse menu (each god
// planet's portal set = its concourse menu destinations, paused
// poster, click/enter plays video then loads)".
//
// ROOT CAUSE of empty Apollo portals: poster videos were DETACHED
// elements with preload="metadata" awaited on loadeddata with a
// 5 s timeout that SKIPPED the portal forever on timeout — on iOS
// a detached metadata-only video may never decode a frame, so
// every doorway stayed see-through shimmer. Fix: elements live in
// the DOM (1px, invisible), texture is created at metadata, a
// small seek forces frame decode, needsUpdate fires on
// seeked/loadeddata/canplay, timeout never skips — late frames
// still land. Posters rest PAUSED (bill discipline); entering
// (walk-through or tap) plays the concourse suck-in video
// fullscreen, destination preloading meanwhile, tap skips, then
// loads. Same pattern all 24 gods; Apollo is the proof.
//
// Themed per god by catalogued graphics: <slug>-sky/-ground/
// -centrepiece/-border.jpg (public/textures/god-planets).
//
// SKY COUNTER-SCROLL (Merlin, Dec 28 2026): the sky dome +
// starfield shell wraps move OPPOSITE the portal shimmer flow,
// via a cheap shader UV uniform (lib/god-realms/sky-scroll.js)
// — no video texture for the sky, no new lights, mirrored
// edges, starfield opacity on the glow law.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CharacterDroneSwarm from '@/components/drones/CharacterDroneSwarm'; // drones follow the character in world (Dec 23 2026)
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import OrbButton from '@/components/world/OrbButton';
import { useHorseMount, HorseOrbs, HorseFigureR3F } from '@/components/horse/HorseMount';
import { horseSpeed, HORSE_SEAT_EYE_M } from '@/lib/horse/figure';
import PortalSuckOverlay from '@/components/concourse/PortalSuckOverlay';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import { REALM_INFO_FADE_MS } from '@/components/useRealmInfoFade';
import PinGate from '@/components/PinGate';
import { planetDisplayName } from '@/lib/god-realms/planet-portals';
import { isUserProgramGod, slotPortals, userProgramGod } from '@/lib/user-programs/programs';
import UserProgramGate from '@/components/god-realms/UserProgramGate';
import { guardCanvasContext } from '@/lib/scene-context-guard';
import { isOrbTouch, LOOK_RAD_PER_PX, lookPitchStep } from '@/lib/blade-runner/look';
import { EYE_HEIGHT, RUN_SPEED, WALK_SPEED, stepPosition } from '@/lib/blade-runner/world';
import { PORTAL_HEIGHT, PORTAL_WIDTH, portalCrossing } from '@/lib/blade-runner/interiors';
import { APOLLO_SPAWN } from '@/lib/god-realms/apollo';
import { GOD_MENUS } from '@/lib/god-menus';
import { GOD_BANDS } from '@/lib/god-orbits';
import {
  PORTAL_VIDEO_LOAD_STEP_MS,
  borderGlowForDistance,
  doorwayCoverFit,
  godRealmPortalLayout,
  godRealmRingRadius,
  godRealmRoute,
  portalVideoUrlFor,
} from '@/lib/god-realms/portal-media';
import {
  GOD_REALM_LIGHTING,
  godGlowForDistance,
  godGlowT,
  godGlowWrap,
  godHaloOpacity,
} from '@/lib/god-realms/glow';
import {
  SKY_SCROLL_SPEED,
  SKY_SCROLL_UNIFORM,
  SKY_SCROLL_VERTEX_DECL,
  SKY_SCROLL_VERTEX_PATCH,
  STAR_SCROLL_SPEED,
  skyScrollOffset,
  starOpacityForDistance,
} from '@/lib/god-realms/sky-scroll';

const STICK_RADIUS = 60;
const GROUND_RADIUS = 400;
const SKY_RADIUS = 800;

function loadTex(url, repeat) {
  const tex = new THREE.TextureLoader().load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    // Wrap rule: mirrored in every edge, never a visible seam.
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  return tex;
}

// Sky wrap material (Merlin Dec 28 2026): the god sky dome and
// the starfield shell scroll OPPOSITE the portal shimmer flow,
// by one vec2 shader uniform added to the map UV in the vertex
// shader (lib/god-realms/sky-scroll.js). Cheaper than any video
// texture — no decode, no per-frame upload, no new lights, same
// two spheres/draw calls. Textures are mirrored-repeat, so the
// scroll never seams.
function makeSkyMaterial(tex, scrollUniform, extra = {}) {
  const mat = new THREE.MeshBasicMaterial({
    map: tex, side: THREE.BackSide, fog: false, toneMapped: false, ...extra,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms[SKY_SCROLL_UNIFORM] = scrollUniform;
    shader.vertexShader = `${SKY_SCROLL_VERTEX_DECL}\n${shader.vertexShader}`
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n${SKY_SCROLL_VERTEX_PATCH}`);
  };
  mat.customProgramCacheKey = () => 'god-sky-scroll';
  return mat;
}

// Procedural halo sprite (radial light bleed, accent-tinted in
// code) — the fallback until glow/halo.jpg lands; additive, so
// it can never read white/magenta/black.
function makeHaloTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(128, 128, 8, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Portal title wrap (Merlin Dec 26 2026): NO archway over the
// doorway. Every portal title in every god realm wears ONE
// unified graphic — the shared gold shimmer — clipped into the
// letters, with the god's accent glow behind it, so it stands
// out in every realm and reads from spawn distance. The title
// material brightness rides the same distance glow law as the
// frame (floor near, max moving away, fog off).
export const PORTAL_TITLE_WRAP = '/textures/god-planets/shared-portal-shimmer.jpg';
function makeTitleTexture(title, accent) {
  const font = '900 120px system-ui, -apple-system, sans-serif';
  const meas = document.createElement('canvas').getContext('2d');
  meas.font = font;
  const textW = Math.ceil(meas.measureText(title).width);
  const w = textW + 160;
  const h = 220;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const draw = (img) => {
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, w, h);
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // Frameless backing (Merlin Dec 26 2026): a soft dark wash
    // feathered to nothing at its edges — no frame, no hard
    // border — behind the words so the title reads against
    // every realm's sky, bright or busy.
    g.save();
    g.translate(w / 2, h / 2);
    g.scale(1, (h * 0.46) / Math.max(1, w / 2));
    const wash = g.createRadialGradient(0, 0, 0, 0, 0, w / 2);
    wash.addColorStop(0, 'rgba(3,5,10,0.85)');
    wash.addColorStop(0.72, 'rgba(3,5,10,0.72)');
    wash.addColorStop(1, 'rgba(3,5,10,0)');
    g.fillStyle = wash;
    g.beginPath();
    g.arc(0, 0, w / 2, 0, Math.PI * 2);
    g.fill();
    g.restore();
    // God-accent glow passes behind the letters.
    g.shadowColor = accent;
    g.shadowBlur = 42;
    g.fillStyle = accent;
    for (let i = 0; i < 3; i += 1) g.fillText(title, w / 2, h / 2);
    g.shadowBlur = 0;
    // Letters filled with the unified graphic.
    const off = document.createElement('canvas');
    off.width = w; off.height = h;
    const og = off.getContext('2d');
    if (img) {
      // Mirrored tiling so the graphic never seams inside a letter.
      const tile = 220;
      for (let x = 0, col = 0; x < w; x += tile, col += 1) {
        og.save();
        if (col % 2 === 1) { og.translate(x + tile, 0); og.scale(-1, 1); og.drawImage(img, 0, 0, tile, h); }
        else og.drawImage(img, x, 0, tile, h);
        og.restore();
      }
    } else {
      og.fillStyle = '#ffe9a8';
      og.fillRect(0, 0, w, h);
    }
    og.globalCompositeOperation = 'destination-in';
    og.font = font;
    og.textAlign = 'center';
    og.textBaseline = 'middle';
    og.fillText(title, w / 2, h / 2);
    g.drawImage(off, 0, 0);
    // Bright rim so the wrap reads against any sky.
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(255,244,214,0.9)';
    g.strokeText(title, w / 2, h / 2);
    tex.needsUpdate = true;
  };
  draw(null);
  const img = new Image();
  img.onload = () => draw(img);
  img.src = PORTAL_TITLE_WRAP;
  return { tex, aspect: w / h };
}

function GodPortal({ portal, videoTex, borderTex, accent, onFrameMaterial, onTapPortal, shimmerTex, haloTex, thresholdTex, columnTex }) {
  const half = PORTAL_WIDTH / 2;
  const frameMat = (key) => (mat) => { if (mat) onFrameMaterial(portal.key, key, mat); };
  const borderProps = borderTex
    ? { map: borderTex, emissiveMap: borderTex, emissive: '#ffffff', emissiveIntensity: 0.6, roughness: 0.45, metalness: 0.35 }
    : { color: accent, emissive: accent, emissiveIntensity: 0.55, roughness: 0.4, metalness: 0.6 };
  const tap = (e) => { e.stopPropagation(); onTapPortal(portal); };
  const titleTex = useMemo(() => makeTitleTexture(portal.title, accent), [portal.title, accent]);
  useEffect(() => () => titleTex.tex.dispose(), [titleTex]);
  const titleH = Math.min(1.7, 14 / titleTex.aspect);
  const titleW = titleH * titleTex.aspect;
  return (
    <group position={[portal.x, 0, portal.z]} rotation={[0, portal.ry, 0]}>
      <mesh position={[0, 0.09, 0]}>
        <cylinderGeometry args={[2.4, 2.6, 0.18, 24]} />
        <meshStandardMaterial ref={frameMat('plinth')} {...(columnTex
          ? { map: columnTex, emissiveMap: columnTex, emissive: '#ffffff', emissiveIntensity: 0.6, roughness: 0.5, metalness: 0.2 }
          : borderProps)} />
      </mesh>
      {/* Threshold disc + halo: the arch glow treatment, same
          for every doorway in every god realm. */}
      {thresholdTex && (
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]}>
          <circleGeometry args={[2.7, 40]} />
          <meshBasicMaterial map={thresholdTex} color={accent} transparent opacity={0.55} depthWrite={false} />
        </mesh>
      )}
      {haloTex && (
        <sprite position={[0, PORTAL_HEIGHT / 2, -0.6]} scale={[10, 10, 1]}>
          <spriteMaterial ref={frameMat('halo')} map={haloTex} color={accent} transparent opacity={0.2} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
      )}
      {/* No archway over the portal (Merlin Dec 26 2026). */}
      <mesh position={[-half, PORTAL_HEIGHT / 2, 0]} onClick={tap}>
        <boxGeometry args={[0.35, PORTAL_HEIGHT, 0.35]} />
        <meshStandardMaterial ref={frameMat('left')} {...borderProps} />
      </mesh>
      <mesh position={[half, PORTAL_HEIGHT / 2, 0]} onClick={tap}>
        <boxGeometry args={[0.35, PORTAL_HEIGHT, 0.35]} />
        <meshStandardMaterial ref={frameMat('right')} {...borderProps} />
      </mesh>
      <mesh position={[0, PORTAL_HEIGHT + 0.17, 0]} onClick={tap}>
        <boxGeometry args={[PORTAL_WIDTH + 0.7, 0.35, 0.35]} />
        <meshStandardMaterial ref={frameMat('lintel')} {...borderProps} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 0]}>
        <ringGeometry args={[2.0, 2.7, 40]} />
        <meshBasicMaterial color={accent} transparent opacity={0.4} depthWrite={false} />
      </mesh>
      {/* Opaque backing so the doorway never reads see-through,
          shimmer over it, paused poster frame over that. */}
      <mesh position={[0, PORTAL_HEIGHT / 2, -0.04]} onClick={tap}>
        <planeGeometry args={[PORTAL_WIDTH, PORTAL_HEIGHT]} />
        <meshBasicMaterial color="#140b02" side={THREE.DoubleSide} fog={false} />
      </mesh>
      <mesh position={[0, PORTAL_HEIGHT / 2, -0.02]}>
        <planeGeometry args={[PORTAL_WIDTH, PORTAL_HEIGHT]} />
        <meshBasicMaterial map={shimmerTex || undefined} color={accent} transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} fog={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {videoTex && (
        <mesh position={[0, PORTAL_HEIGHT / 2, 0]} onClick={tap}>
          <planeGeometry args={[PORTAL_WIDTH, PORTAL_HEIGHT]} />
          <meshBasicMaterial map={videoTex} side={THREE.DoubleSide} toneMapped={false} fog={false} />
        </mesh>
      )}
      {haloTex && (
        <sprite position={[0, PORTAL_HEIGHT + 1.15, -0.35]} scale={[titleW * 1.2, 3.4, 1]}>
          <spriteMaterial ref={frameMat('titleHalo')} map={haloTex} color={accent} transparent opacity={0.3} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
      )}
      <mesh position={[0, PORTAL_HEIGHT + 1.15, 0.05]} onClick={tap}>
        <planeGeometry args={[titleW, titleH]} />
        <meshBasicMaterial ref={frameMat('title')} map={titleTex.tex} transparent side={THREE.DoubleSide} depthWrite={false} fog={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

function GodRealmScene({ god, slug, accent, portals, playerRef, inputRef, onEnterPortal, posterHostRef, horseRef }) {
  const enteredRef = useRef(false);
  const borderTex = useMemo(() => loadTex(`/textures/god-planets/${slug}-border.jpg`, [3, 1]), [slug]);
  // Repeat [1,1] only to switch on mirrored wrapping — the sky
  // shader-scrolls, so its edges must mirror, never clamp/seam.
  const skyTex = useMemo(() => loadTex(`/textures/god-planets/${slug}-sky.jpg`, [1, 1]), [slug]);
  const groundTex = useMemo(() => loadTex(`/textures/god-planets/${slug}-ground.jpg`, [24, 24]), [slug]);
  const centreTex = useMemo(() => loadTex(`/textures/god-planets/${slug}-centrepiece.jpg`), [slug]);
  // Shared glow graphics (lib/god-realms/glow.js): catalogued
  // shared-* wraps, one set for all 24 realms, accent-tinted.
  const shimmerTex = useMemo(() => loadTex(godGlowWrap('shimmer').path, [1, 2]), []);
  const plazaTex = useMemo(() => loadTex(godGlowWrap('plaza-ring').path, [8, 8]), []);
  const thresholdTex = useMemo(() => loadTex(godGlowWrap('threshold').path), []);
  const mistTex = useMemo(() => loadTex(godGlowWrap('mist').path, [6, 6]), []);
  const starTex = useMemo(() => loadTex(godGlowWrap('starfield').path, [3, 1]), []);
  const columnTex = useMemo(() => loadTex(godGlowWrap('column-marble').path, [3, 1]), []);
  const pathTex = useMemo(() => loadTex(godGlowWrap('path-stone').path, [10, 10]), []);
  const haloTex = useMemo(() => makeHaloTexture(), []);
  // Sky counter-scroll uniforms (one vec2 per layer, updated in
  // the existing useFrame — no extra loop, no video texture).
  const skyScrollUniform = useMemo(() => ({ value: new THREE.Vector2(0, 0) }), []);
  const starScrollUniform = useMemo(() => ({ value: new THREE.Vector2(0, 0) }), []);
  const skyMat = useMemo(() => makeSkyMaterial(skyTex, skyScrollUniform),
    [skyTex, skyScrollUniform]);
  const starMat = useMemo(() => makeSkyMaterial(starTex, starScrollUniform, {
    transparent: true, opacity: starOpacityForDistance(0),
    depthWrite: false, blending: THREE.AdditiveBlending,
  }), [starTex, starScrollUniform]);
  useEffect(() => () => { skyMat.dispose(); starMat.dispose(); }, [skyMat, starMat]);
  const mistRef = useRef(null);
  const centreMatRef = useRef(null);
  const poolMatRef = useRef(null);
  const fogColor = useMemo(
    () => `#${new THREE.Color(accent).lerp(new THREE.Color('#000000'), 0.86).getHexString()}`,
    [accent]
  );
  useEffect(() => () => { borderTex.dispose(); skyTex.dispose(); groundTex.dispose(); centreTex.dispose(); },
    [borderTex, skyTex, groundTex, centreTex]);
  useEffect(() => () => {
    shimmerTex.dispose(); plazaTex.dispose(); thresholdTex.dispose();
    mistTex.dispose(); starTex.dispose(); columnTex.dispose();
    pathTex.dispose(); haloTex.dispose();
  }, [shimmerTex, plazaTex, thresholdTex, mistTex, starTex, columnTex, pathTex, haloTex]);
  const frameMatsRef = useRef(new Map());
  const onFrameMaterial = useCallback((portalKey, part, mat) => {
    frameMatsRef.current.set(`${portalKey}:${part}`, mat);
  }, []);

  // Paused posters: attached DOM videos, sequential metadata load,
  // seek forces decode, texture updates when frame lands. Timeout
  // moves the queue on but NEVER skips the portal.
  const [videoTexByKey, setVideoTexByKey] = useState({});
  useEffect(() => {
    let cancelled = false;
    const els = [];
    const host = posterHostRef.current;
    (async () => {
      for (const portal of portals) {
        if (cancelled) return;
        const url = portalVideoUrlFor(portal.key);
        if (!url) continue;
        const el = document.createElement('video');
        el.muted = true;
        el.loop = true;
        el.playsInline = true;
        el.preload = 'metadata';
        el.setAttribute('aria-hidden', 'true');
        if (host) host.appendChild(el);
        els.push(el);
        const tex = new THREE.VideoTexture(el);
        tex.colorSpace = THREE.SRGBColorSpace;
        const markReady = () => {
          if (cancelled) return;
          const fit = doorwayCoverFit(el.videoWidth, el.videoHeight);
          if (fit) { tex.repeat.set(fit.repeat[0], fit.repeat[1]); tex.offset.set(fit.offset[0], fit.offset[1]); }
          tex.needsUpdate = true;
          setVideoTexByKey((prev) => (prev[portal.key] === tex ? prev : { ...prev, [portal.key]: tex }));
        };
        el.addEventListener('loadedmetadata', () => {
          markReady();
          try { el.currentTime = Math.min(0.1, (el.duration || 1) / 2); } catch { /* frame may already show */ }
        });
        el.addEventListener('seeked', markReady);
        el.addEventListener('loadeddata', markReady);
        el.addEventListener('canplay', markReady);
        const step = new Promise((resolve) => {
          const done = () => resolve();
          el.addEventListener('canplay', done, { once: true });
          el.addEventListener('error', done, { once: true });
          setTimeout(done, PORTAL_VIDEO_LOAD_STEP_MS);
        });
        el.src = url;
        await step;
      }
    })();
    return () => {
      cancelled = true;
      for (const el of els) {
        el.pause();
        el.removeAttribute('src');
        try { el.load(); } catch { /* gone */ }
        el.remove();
      }
    };
  }, [portals, posterHostRef]);

  const lookPitchRef = useRef(0);
  const { gl, scene, camera: sceneCamera } = useThree();
  useEffect(() => {
    window.__godRealm = { god, gl, scene, camera: sceneCamera };
    return () => { delete window.__godRealm; };
  }, [god, gl, scene, sceneCamera]);

  const ringRadius = godRealmRingRadius(portals.length);
  useFrame((state, dt) => {
    const input = inputRef.current;
    const p = playerRef.current;
    const clampedDt = Math.min(dt || 0, 0.05);
    p.yaw -= (input.lookDx || 0) * LOOK_RAD_PER_PX;
    lookPitchRef.current = lookPitchStep(lookPitchRef.current, input.lookDy || 0);
    input.lookDx = 0;
    input.lookDy = 0;
    const mounted = horseRef && horseRef.current.status === 'mounted';
    const speed = mounted ? horseSpeed(horseRef.current, WALK_SPEED)
      : (input.run ? RUN_SPEED : WALK_SPEED);
    const prev = { x: p.x, z: p.z };
    const stepped = stepPosition(p.x, p.z, p.yaw, input.fwd, input.strafe, clampedDt, [], speed);
    p.x = stepped.x;
    p.z = stepped.z;
    const next = { x: p.x, z: p.z };
    if (!enteredRef.current) {
      for (const portal of portals) {
        if (portalCrossing(prev, next, portal) === 'enter') {
          enteredRef.current = true;
          onEnterPortal(portal);
          break;
        }
      }
    }
    const camera = state.camera;
    camera.position.set(p.x, mounted ? HORSE_SEAT_EYE_M : EYE_HEIGHT, p.z);
    camera.rotation.set(lookPitchRef.current, p.yaw, 0, 'YXZ');
    // Glow law: floor up close, max moving away, one brightness.
    // The wrap light animates by scrolling the mirrored shimmer —
    // emissive itself stays exactly on the shared ramp.
    shimmerTex.offset.y = (state.clock.elapsedTime * 0.03) % 1;
    // Sky wraps counter-scroll against that portal flow (negative
    // u, shader uniform — lib/god-realms/sky-scroll.js). The old
    // starfield +Y group rotation is gone; both sky layers now
    // move opposite the portals, star layer a touch faster.
    skyScrollUniform.value.x = skyScrollOffset(state.clock.elapsedTime, SKY_SCROLL_SPEED);
    starScrollUniform.value.x = skyScrollOffset(state.clock.elapsedTime, STAR_SCROLL_SPEED);
    if (mistRef.current) mistRef.current.rotation.y = state.clock.elapsedTime * 0.008;
    const centreD = Math.hypot(p.x, p.z);
    // Starfield glow law: floor near centre, max moving away.
    starMat.opacity = starOpacityForDistance(centreD);
    if (centreMatRef.current) centreMatRef.current.emissiveIntensity = borderGlowForDistance(centreD);
    if (poolMatRef.current) poolMatRef.current.opacity = godHaloOpacity(centreD) * 0.8;
    for (const portal of portals) {
      const d = Math.hypot(portal.x - p.x, portal.z - p.z);
      const glow = borderGlowForDistance(d);
      for (const part of ['plinth', 'left', 'right', 'lintel']) {
        const mat = frameMatsRef.current.get(`${portal.key}:${part}`);
        if (mat) mat.emissiveIntensity = glow;
      }
      const haloMat = frameMatsRef.current.get(`${portal.key}:halo`);
      if (haloMat) haloMat.opacity = godHaloOpacity(d);
      // Title glow: same distance law — brighter moving away,
      // so titles read across the ring from spawn.
      const titleMat = frameMatsRef.current.get(`${portal.key}:title`);
      if (titleMat) titleMat.color.setScalar(0.85 + 0.5 * godGlowT(d));
      const titleHaloMat = frameMatsRef.current.get(`${portal.key}:titleHalo`);
      if (titleHaloMat) titleHaloMat.opacity = godHaloOpacity(d) * 1.15;
    }
  });

  return (
    <>
      <fogExp2 attach="fog" args={[fogColor, GOD_REALM_LIGHTING.fogDensity]} />
      {/* Graphic lighting rig, one for all 24: ambient floor
          (nothing fully dark) + accent hemisphere + warm key +
          accent rim from behind the portal ring. */}
      <ambientLight intensity={GOD_REALM_LIGHTING.ambient} />
      <hemisphereLight args={[accent, GOD_REALM_LIGHTING.hemisphereGround, GOD_REALM_LIGHTING.hemisphereSky]} />
      <directionalLight position={[140, 220, -520]} intensity={GOD_REALM_LIGHTING.key} color={GOD_REALM_LIGHTING.keyColor} />
      <directionalLight position={[-140, 120, 520]} intensity={GOD_REALM_LIGHTING.rim} color={accent} />
      <mesh material={skyMat}>
        <sphereGeometry args={[SKY_RADIUS, 32, 24]} />
      </mesh>
      <mesh material={starMat}>
        <sphereGeometry args={[SKY_RADIUS - 12, 32, 24]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]}>
        <circleGeometry args={[GROUND_RADIUS, 64]} />
        <meshStandardMaterial map={groundTex} color="#ffffff" roughness={0.85} metalness={0.05} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.015, 0]}>
        <ringGeometry args={[7, Math.max(8, ringRadius - 2.5), 72]} />
        <meshBasicMaterial map={pathTex} transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]}>
        <ringGeometry args={[ringRadius - 0.8, ringRadius + 0.8, 72]} />
        <meshBasicMaterial map={plazaTex} color={accent} transparent opacity={0.65} depthWrite={false} />
      </mesh>
      <group ref={mistRef}>
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.06, 0]}>
          <circleGeometry args={[190, 48]} />
          <meshBasicMaterial map={mistTex} transparent opacity={0.15} depthWrite={false} />
        </mesh>
      </group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.04, 0]}>
        <circleGeometry args={[15, 48]} />
        <meshBasicMaterial ref={poolMatRef} map={haloTex} color={accent} transparent opacity={0.2} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {/* Centrepiece dais wearing the god's centrepiece graphic. */}
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[6, 6.6, 0.5, 40]} />
        <meshStandardMaterial ref={centreMatRef} map={centreTex} emissiveMap={centreTex} emissive="#ffffff" emissiveIntensity={godGlowForDistance(0)} roughness={0.6} />
      </mesh>
      {horseRef && (
        <HorseFigureR3F horseRef={horseRef} getPlayer={() => {
          const p = playerRef.current; const inp = inputRef.current;
          const mag = Math.min(1, Math.hypot(inp.fwd || 0, inp.strafe || 0));
          return { x: p.x, y: 0, z: p.z, yaw: p.yaw,
            speed: mag * horseSpeed(horseRef.current, WALK_SPEED) };
        }} />
      )}
      {portals.map((portal) => (
        <GodPortal
          key={portal.key}
          portal={portal}
          videoTex={videoTexByKey[portal.key] || null}
          borderTex={borderTex}
          accent={accent}
          onFrameMaterial={onFrameMaterial}
          onTapPortal={(p) => { if (!enteredRef.current) { enteredRef.current = true; onEnterPortal(p); } }}
          shimmerTex={shimmerTex}
          haloTex={haloTex}
          thresholdTex={thresholdTex}
          columnTex={columnTex}
        />
      ))}
    </>
  );
}

function GodRealmPageInner({ god }) {
  const menu = useMemo(() => GOD_MENUS.find((m) => m.god === god), [god]);
  const band = useMemo(() => GOD_BANDS.find((b) => b.god === god), [god]);
  const slug = String(god || '').toLowerCase();
  const displayName = planetDisplayName(god);
  const accent = band ? band.color : '#e8b64c';
  // Portal clear (Merlin Dec 25 2026): only his placed
  // portals from lib/god-realms/planet-portals.js stand on
  // this planet — Apollo included. User Programs planets
  // (Hades/Mictlan/Naraka/Plutus, Dec 26 2026) instead carry
  // 14 claimable "Add your link" portals; claimed rows fold in
  // from the API, unclaimed open the honest locked gate.
  const userPrograms = isUserProgramGod(god);
  const [claimedRows, setClaimedRows] = useState([]);
  const [gateOffline, setGateOffline] = useState(true);
  const [gateSlot, setGateSlot] = useState(null);
  useEffect(() => {
    if (!userPrograms) return;
    let live = true;
    fetch(`/api/user-programs?god=${encodeURIComponent(god)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!live) return;
        setGateOffline(Boolean(d.offline));
        setClaimedRows(Array.isArray(d.portals) ? d.portals : []);
      })
      .catch(() => { if (live) setGateOffline(true); });
    return () => { live = false; };
  }, [god, userPrograms]);
  const portals = useMemo(() => {
    if (!userPrograms) return godRealmPortalLayout(god);
    const slots = slotPortals(god, claimedRows);
    const radius = godRealmRingRadius(slots.length);
    return slots.map((portal, i) => {
      const theta = -Math.PI / 2 + (i * 2 * Math.PI) / slots.length;
      return {
        ...portal,
        x: radius * Math.cos(theta),
        z: radius * Math.sin(theta),
        normal: { x: -Math.cos(theta), z: -Math.sin(theta) },
        ry: Math.atan2(-Math.cos(theta), -Math.sin(theta)),
      };
    });
  }, [god, userPrograms, claimedRows]);
  const playerRef = useRef({ x: APOLLO_SPAWN.x, z: APOLLO_SPAWN.z, yaw: APOLLO_SPAWN.yaw });
  const horse = useHorseMount();
  useWorldPersistence({
    key: `god-realm-${slug}`, route: godRealmRoute(god) || '/', label: `${god} realm`,
    base: { x: APOLLO_SPAWN.x, y: 0, z: APOLLO_SPAWN.z, yaw: APOLLO_SPAWN.yaw, pitch: 0 },
    getPose: () => ({ x: playerRef.current.x, y: 0, z: playerRef.current.z, yaw: playerRef.current.yaw, pitch: 0 }),
    setPose: (pose) => { playerRef.current.x = pose.x; playerRef.current.z = pose.z; playerRef.current.yaw = Math.hypot(pose.x, pose.z) < 7 ? APOLLO_SPAWN.yaw : pose.yaw; }, // spawn centre always faces the portals (Merlin Dec 26 footage: spawned facing a wall)
  });
  const inputRef = useRef({ fwd: 0, strafe: 0, run: false, lookDx: 0, lookDy: 0 });
  const keysRef = useRef(new Set());
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const stickRef = useRef({ id: null, ox: 0, oy: 0 });
  const lookTouchRef = useRef({ id: null, lastX: 0, lastY: 0 });
  const posterHostRef = useRef(null);
  const [touchUI, setTouchUI] = useState(false);
  const [stick, setStick] = useState({ dx: 0, dy: 0, active: false });
  const [infoHidden, setInfoHidden] = useState(false);
  const [entering, setEntering] = useState(null);
  const navigatedRef = useRef(false);
  useEffect(() => {
    const fade = setTimeout(() => setInfoHidden(true), 7000);
    return () => clearTimeout(fade);
  }, []);
  useEffect(() => {
    const onTouch = () => setTouchUI(true);
    window.addEventListener('touchstart', onTouch, { once: true, passive: true });
    return () => window.removeEventListener('touchstart', onTouch);
  }, []);

  // Entering: play the portal video (suck overlay), preload the
  // destination meanwhile, then load. Tap skips the video.
  const onEnterPortal = useCallback((portal) => {
    // Unclaimed User Programs portal: the claim gate, never a
    // dead doorway. Claimed portals link out like any other.
    if (portal.userProgram && !portal.claimed) {
      setGateSlot(portal.slot);
      return;
    }
    try { window.sessionStorage.setItem('god-realm-return', godRealmRoute(god) || '/'); } catch { /* private */ }
    try {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = portal.route;
      document.head.appendChild(link);
      fetch(portal.route, { credentials: 'same-origin' }).catch(() => {});
    } catch { /* preload is best-effort */ }
    setEntering(portal);
  }, [god]);
  const finishEnter = useCallback(() => {
    if (!entering || navigatedRef.current) return;
    navigatedRef.current = true;
    window.location.href = entering.route;
  }, [entering]);

  const applyKeys = useCallback(() => {
    const k = keysRef.current;
    inputRef.current.fwd = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
    inputRef.current.strafe = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    inputRef.current.run = k.has('shift');
  }, []);
  useEffect(() => {
    const down = (e) => {
      const key = String(e.key || '').toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(key)) {
        e.preventDefault();
        keysRef.current.add(key);
        applyKeys();
      }
    };
    const up = (e) => { keysRef.current.delete(String(e.key || '').toLowerCase()); applyKeys(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [applyKeys]);

  const onPointerDown = (e) => { if (e.pointerType === 'mouse') dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY }; };
  const onPointerMove = (e) => {
    if (!dragRef.current.active || e.pointerType !== 'mouse') return;
    inputRef.current.lookDx += e.clientX - dragRef.current.lastX;
    inputRef.current.lookDy += e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
  };
  const onPointerUp = () => { dragRef.current.active = false; };
  const onStickStart = (e) => {
    const t = e.changedTouches[0];
    if (!t || stickRef.current.id !== null) return;
    stickRef.current = { id: t.identifier, ox: t.clientX, oy: t.clientY };
    setStick({ dx: 0, dy: 0, active: true });
  };
  const onStickMove = (e) => {
    const s = stickRef.current;
    if (s.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== s.id) continue;
      let dx = t.clientX - s.ox;
      let dy = t.clientY - s.oy;
      const len = Math.hypot(dx, dy);
      if (len > STICK_RADIUS) { dx = (dx / len) * STICK_RADIUS; dy = (dy / len) * STICK_RADIUS; }
      inputRef.current.strafe = dx / STICK_RADIUS;
      inputRef.current.fwd = -dy / STICK_RADIUS;
      setStick({ dx, dy, active: true });
    }
  };
  const onStickEnd = (e) => {
    const s = stickRef.current;
    if (s.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== s.id) continue;
      stickRef.current = { id: null, ox: 0, oy: 0 };
      inputRef.current.strafe = 0;
      inputRef.current.fwd = 0;
      setStick({ dx: 0, dy: 0, active: false });
    }
  };
  const onLookStart = (e) => {
    if (isOrbTouch(e.target)) return;
    const t = e.changedTouches[0];
    if (!t || lookTouchRef.current.id !== null) return;
    lookTouchRef.current = { id: t.identifier, lastX: t.clientX, lastY: t.clientY };
  };
  const onLookMove = (e) => {
    const l = lookTouchRef.current;
    if (l.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== l.id) continue;
      inputRef.current.lookDx += t.clientX - l.lastX;
      inputRef.current.lookDy += t.clientY - l.lastY;
      lookTouchRef.current.lastX = t.clientX;
      lookTouchRef.current.lastY = t.clientY;
    }
  };
  const onLookEnd = (e) => {
    const l = lookTouchRef.current;
    if (l.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === l.id) lookTouchRef.current = { id: null, lastX: 0, lastY: 0 };
    }
  };

  if (!menu) return null;
  return (
    <main className="min-h-dvh text-white" style={{ background: '#140b02' }}>
      <div
        data-testid="god-realm-stage"
        className="stage"
        style={{ position: 'fixed', inset: 0, zIndex: 80, margin: 0, height: '100dvh', borderRadius: 0, border: 'none', overflow: 'hidden', touchAction: 'none', background: '#140b02' }}
      >
        {/* Attached poster-video host: iOS will not decode frames
            for detached metadata-only videos. */}
        <div ref={posterHostRef} aria-hidden="true" style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none', overflow: 'hidden' }} />
        <div
          className="absolute inset-0"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onTouchStart={onLookStart}
          onTouchMove={onLookMove}
          onTouchEnd={onLookEnd}
          onTouchCancel={onLookEnd}
        >
          <Canvas
            dpr={[1, 2]}
            gl={{ antialias: false, powerPreference: 'high-performance' }}
            camera={{ fov: 60, near: 0.1, far: 2000, position: [APOLLO_SPAWN.x, EYE_HEIGHT, APOLLO_SPAWN.z] }}
            onCreated={(state) => { guardCanvasContext(state.gl.domElement, { label: `${god} REALM` }); }}
            style={{ width: '100%', height: '100%' }}
          >
            <GodRealmScene
              god={god}
              slug={slug}
              accent={accent}
              portals={portals}
              playerRef={playerRef}
              inputRef={inputRef}
              onEnterPortal={onEnterPortal}
              posterHostRef={posterHostRef}
              horseRef={horse.horseRef}
            />
                  <CharacterDroneSwarm anchorRef={playerRef} />
      </Canvas>
        </div>

        {touchUI && !entering && (
          <div
            className="absolute bottom-0 left-0 z-10 h-[45%] w-[45%]"
            style={{ touchAction: 'none' }}
            onTouchStart={onStickStart}
            onTouchMove={onStickMove}
            onTouchEnd={onStickEnd}
            onTouchCancel={onStickEnd}
          >
            <div className="absolute bottom-24 left-8 h-28 w-28 rounded-full border-2 border-white/25 bg-white/5" style={{ touchAction: 'none' }}>
              <div
                className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-white/35"
                style={{ transform: `translate(calc(-50% + ${stick.dx}px), calc(-50% + ${stick.dy}px))` }}
              />
            </div>
          </div>
        )}

        <div
          data-testid="world-info"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col items-center px-20 pt-4 text-center"
          style={{ opacity: infoHidden || entering ? 0 : 1, transition: `opacity ${REALM_INFO_FADE_MS}ms ease-out` }}
        >
          <button
            type="button"
            onClick={() => setInfoHidden(true)}
            className="pointer-events-auto flex flex-col items-center"
            style={{ pointerEvents: infoHidden ? 'none' : 'auto', background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
            aria-label={`Hide ${displayName} realm info`}
          >
            <h1 className="text-2xl font-bold tracking-[0.3em] text-slate-100 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              {displayName} REALM
            </h1>
            <p className="mt-1 text-sm text-stone-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">{menu.tagline}</p>
            <p className="mt-1 text-sm font-semibold drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]" style={{ color: accent }}>
              You are in: {displayName} — {menu.category}
            </p>
            <p className="mt-3 rounded-full px-4 py-2 text-xs text-stone-200" style={{ background: 'rgba(20, 11, 2, 0.75)' }}>
              {touchUI
                ? 'Left stick to move · drag to look · tap or walk through a glowing doorway'
                : 'WASD or arrows to move · drag to look · Shift to run · click or walk through a glowing doorway'}
            </p>
          </button>
        </div>

        {!entering && (
          <div className="absolute left-4 top-4 z-30">
            <OrbButton href="/" ariaLabel={`Leave ${displayName} realm`} accent={accent}>
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>←</span>
            </OrbButton>
          </div>
        )}
        {/* bottom 162, not 96: 96 is the Concourse master orb's home
              (bottom 96-152, right 18) — HORSE sat exactly on it in all
              24 god realms + Apollo (all-links sweep). 162 clears the
              master orb by 10px, same slot ControlsCore's JUMP uses;
              the left side is the joystick, so the column stays right.
              The master orb itself is never moved (standing law). */}
        {!entering && (
          <HorseOrbs horse={horse} accent={accent}
            style={{ right: 16, bottom: 'calc(env(safe-area-inset-bottom,0px) + 162px)' }} />
        )}
        {infoHidden && !entering && (
          <div className="absolute right-4 top-4 z-30">
            <OrbButton ariaLabel={`Show ${displayName} realm info`} accent={accent} size={48} onClick={() => setInfoHidden(false)}>
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>i</span>
            </OrbButton>
          </div>
        )}

        {gateSlot !== null && (
          <UserProgramGate
            god={userProgramGod(god)}
            slot={gateSlot}
            offline={gateOffline}
            onClose={() => setGateSlot(null)}
            onClaimed={(row) => setClaimedRows((rows) => [...rows, row])}
          />
        )}

        {/* Entering: the portal video plays fullscreen, destination
            preloading; tap anywhere skips to loading. */}
        {entering && (
          <div onClick={finishEnter} style={{ position: 'fixed', inset: 0, zIndex: 90 }}>
            <PortalSuckOverlay
              program={{ key: entering.key, title: entering.title }}
              fromRect={null}
              poster={null}
              onDone={finishEnter}
              onCancel={() => { navigatedRef.current = false; setEntering(null); window.location.reload(); }}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-16 z-[95] flex justify-center">
              <span className="rounded-full px-4 py-2 text-xs text-stone-100" style={{ background: 'rgba(20,11,2,0.7)' }}>
                Entering {entering.title}… tap to skip
              </span>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

// Merlin Dec 26 2026: the whole Yomi planet is PIN-locked
// with the Ares PIN — arriving at the planet (directory ride
// or direct /god-realm/yomi) meets the locked door before any
// portal stands. Every other planet opens as before.
export default function GodRealmPage({ god }) {
  if (god === 'Yomi') {
    return (
      <PinGate
        title="Yomi"
        blurb="This planet is locked. The same passcode as Ares opens it."
      >
        <GodRealmPageInner god={god} />
      </PinGate>
    );
  }
  return <GodRealmPageInner god={god} />;
}
