// app/greeting-globes/page.jsx — the Greeting Globes world: a greeting
// card you can walk into.
//
// Merlin, Dec 2, 2026: a bright room (the opposite mood from Krampus's
// dark lair), three centre floor pads (Hub / Krampus / Fortress of
// Solitude — walk ONTO to drop in), 28 halls of occasion in a ring,
// each opening into its own endless canyon. The buyer picks an
// occasion, builds a little 3D snow globe — a scene inside the glass,
// a note, a song — pays $1.00, and sends it to a friend. The friend
// opens a link and the globe is there: the scene, the snow falling,
// the note dropping down on parchment, the song playing once.
//
// Two modes: the world (walk the halls) and the single-globe view (a
// friend opening a share link for a globe that is NOT hosted in a hall,
// or a globe from their shelf — one globe at a time, made to be given
// away). A hosted globe's link lands the viewer standing in front of
// that globe in the world instead (the Krampus My Shelf shape).
//
// Universal controls (the one shared core): joystick fixed
// bottom-left, JUMP orb, hint pill fading after 5 s, fullscreen orb
// top-right, drag to look. No backpack, no merchant, no FIRE here.

'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useRouter } from 'next/navigation';
import { BackButton } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { guardCanvasContext } from '@/lib/scene-context-guard';
import ControlsCore from '@/components/world/ControlsCore';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { createWalker, stepWalker, applyLook, WALK_EYE } from '@/lib/world/walk-controls';
import { createKeyInput } from '@/lib/world/walk-input';
import { buildGreetingGlobesWorld, buildSingleGreetingGlobe } from '@/components/greeting-globes/GreetingGlobesWorld';
import GreetingGlobeCustomizer from '@/components/greeting-globes/GreetingGlobeCustomizer';
import {
  createGreetingFloorPadGuard, greetingFloorPadGuardShouldFire, GREETING_FLOOR_PAD_HINT,
} from '@/lib/greeting-globes/floor-pads';
import { pickGlobe, globeInsidePose, createGlobeView, enterGlobeView, exitGlobeView, globeLandingPose } from '@/lib/krampus/halls';
import { findGreetingGlobeTarget } from '@/lib/greeting-globes/halls';
import {
  NOTE_FONTS, NOTE_SIZES,
  GLOBE_VIDEO_MAX_SECONDS, GLOBE_SONG_MAX_SECONDS,
  parchmentBgColor, hexLuminance, outlineForLuminance, applySuggestion,
} from '@/lib/krampus/custom';
import { isSympathyCategory } from '@/lib/greeting-globes/categories';

const LANDING = { x: 0, z: 18, yaw: 0 };
const PHOTO_MAX_PX = 256;
const PHOTOS_PER_FRAME = 4;
/** Lightning flash level per intensity (soft / strong / fierce). */
const LIGHTNING_LEVELS = { soft: 4, strong: 6, fierce: 9 };

function lightningLevelFor(intensity) {
  return LIGHTNING_LEVELS[intensity] || LIGHTNING_LEVELS.soft;
}

export default function GreetingGlobesPage() {
  const router = useRouter();
  const containerRef = useRef(null);
  const joyRef = useRef({ x: 0, y: 0 });
  const jumpRef = useRef(false);
  const lookDownRef = useRef(false);
  const lastLookRef = useRef({ x: 0, y: 0 });
  const tapRef = useRef({ x: 0, y: 0, t: 0 });
  const insideRef = useRef(false);
  const globeViewRef = useRef(createGlobeView());
  const engineRef = useRef({ initialized: false });
  const pendingPoseRef = useRef(null);
  const uiOpenRef = useRef(false);

  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState(null);
  // 'loading' | 'world' | 'single' — resolved from the share link / checkout params.
  const [mode, setMode] = useState('loading');
  const [singleGlobe, setSingleGlobe] = useState(null);
  const [landingTarget, setLandingTarget] = useState(null);
  const [padNotice, setPadNotice] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  const [worldCounts, setWorldCounts] = useState(null);
  const [insideGlobe, setInsideGlobe] = useState(null);
  const [parchmentOpen, setParchmentOpen] = useState(false);
  const [parchmentOutline, setParchmentOutline] = useState('#1a1206');
  const [customOpen, setCustomOpen] = useState(false);
  const [customMinimized, setCustomMinimized] = useState(false);
  const [customSection, setCustomSection] = useState('note');
  const [customDraft, setCustomDraft] = useState(null);
  const [customBusy, setCustomBusy] = useState(false);
  const [customMsg, setCustomMsg] = useState('');
  const [spellSuggestions, setSpellSuggestions] = useState([]);
  const [spellBusy, setSpellBusy] = useState(false);
  const [spellMsg, setSpellMsg] = useState('');
  const [shelfMsg, setShelfMsg] = useState('');
  const [shareToken, setShareToken] = useState('');
  const enteredVideoRef = useRef(null);
  const outlineCanvasRef = useRef(null);
  const videoFileRef = useRef(null);
  const songFileRef = useRef(null);
  const noteBgImageFileRef = useRef(null);
  const globeBgImageFileRef = useRef(null);
  const photoFileRef = useRef(null);

  useEffect(() => { uiOpenRef.current = customOpen || parchmentOpen; }, [customOpen, parchmentOpen]);
  useEffect(() => { setMounted(true); }, []);

  // Resolve the mode from the URL: a share link (?globe=<token>), a
  // checkout return (?checkout=success/cancelled), or the plain world.
  useEffect(() => {
    if (!mounted) return;
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) setUser(data.session ? data.session.user : null);
    }).catch(() => {});
    (async () => {
      const params = new URLSearchParams(window.location.search);
      const checkout = params.get('checkout') || '';
      const globeParam = params.get('globe') || '';
      const globeId = params.get('globe') || '';
      if (checkout === 'success' && globeId) {
        const sessionId = params.get('session_id') || '';
        if (sessionId) {
          try {
            const session = await supabase.auth.getSession();
            const token = session.data.session ? session.data.session.access_token : null;
            if (token) {
              const res = await fetch('/api/greeting-globes/checkout/confirm', {
                method: 'POST',
                headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ globeId, sessionId }),
              });
              const json = await res.json().catch(() => ({}));
              if (res.ok && json.paid) {
                if (json.shareToken) setShareToken(json.shareToken);
                setPadNotice('Paid — your globe is ready to share. Tap a globe to open it, or copy your link below.');
              } else {
                setPadNotice('Payment received — your globe is being settled. Give it a moment, then reload.');
              }
            }
          } catch { setPadNotice('Payment received — your globe is being settled. Give it a moment, then reload.'); }
        } else {
          setPadNotice('Payment received — your globe is being settled. Give it a moment, then reload.');
        }
        setMode('world');
        return;
      }
      if (checkout === 'cancelled') {
        setPadNotice('Checkout cancelled — your globe is still waiting on your shelf, unpaid.');
        setMode('world');
        return;
      }
      if (globeParam) {
        try {
          const res = await fetch(`/api/greeting-globes/globes?token=${encodeURIComponent(globeParam)}`, { cache: 'no-store' });
          const data = await res.json().catch(() => null);
          const globe = res.ok && data && Array.isArray(data.globes) && data.globes[0] ? data.globes[0] : null;
          if (globe) {
            if (globe.hosted) {
              // A hosted globe's link lands the viewer standing in
              // front of that globe in the world.
              setLandingTarget(globe.shareToken);
              setPadNotice(globe.recipientName
                ? `This is ${globe.recipientName}'s globe — tap it to step inside.`
                : 'This globe is waiting — tap it to step inside.');
              setMode('world');
            } else {
              // A non-hosted globe opens alone — one globe at a time.
              setSingleGlobe(globe);
              setMode('single');
            }
            return;
          }
          setPadNotice('That globe could not be found — it may not be paid for yet.');
        } catch {
          setPadNotice('That globe could not be opened right now.');
        }
        setMode('world');
        return;
      }
      setMode('world');
    })();
    return () => { cancelled = true; };
  }, [mounted]);

  // The world engine (walker, halls, pads, tap-to-enter).
  useEffect(() => {
    if (!mounted || mode !== 'world' || engineRef.current.initialized || !containerRef.current) return;
    engineRef.current.initialized = true;
    let cancelled = false;

    const loadWorld = async () => {
      let hostedGlobes = [];
      try {
        const res = await fetch('/api/greeting-globes/globes', { cache: 'no-store' });
        const data = await res.json().catch(() => null);
        if (res.ok && data && Array.isArray(data.globes)) hostedGlobes = data.globes;
      } catch { hostedGlobes = []; }
      if (cancelled) return;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 800);
      camera.rotation.order = 'YXZ';

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ReinhardToneMapping;
      containerRef.current.appendChild(renderer.domElement);
      const contextGuard = guardCanvasContext(renderer.domElement, { label: 'GREETING-GLOBES' });

      const world = buildGreetingGlobesWorld(THREE, scene, { globes: hostedGlobes });
      setWorldCounts(world.counts);
      engineRef.current.world = world;
      engineRef.current.camera = camera;
      engineRef.current.canvas = renderer.domElement;

      // One song element for the world (an attached song plays once
      // when its globe is opened). One video element per globe that
      // carries a video — paused until the viewer steps inside it,
      // and only then does its disc light up (setVideoTexture from
      // loadeddata, so a globe whose video never loads keeps showing
      // its photo). The video is cross-origin so the parchment's
      // outline can sample its frames.
      const songEl = document.createElement('audio');
      songEl.preload = 'auto';
      engineRef.current.songEl = songEl;
      const globeVideos = new Map();
      engineRef.current.globeVideos = globeVideos;
      for (const g of hostedGlobes) {
        const custom = g.custom || null;
        if (!custom || !custom.videoUrl) continue;
        const key = `globe:${g.id}`;
        const videoEl = document.createElement('video');
        videoEl.src = custom.videoUrl;
        videoEl.crossOrigin = 'anonymous';
        videoEl.loop = true;
        videoEl.playsInline = true;
        videoEl.preload = 'metadata';
        videoEl.addEventListener('loadeddata', () => {
          try { world.setVideoTexture(key, videoEl); } catch {}
        });
        globeVideos.set(key, videoEl);
      }

      const walker = createWalker({ x: LANDING.x, z: LANDING.z, yaw: LANDING.yaw, pitch: 0 });
      engineRef.current.walker = walker;
      // A hosted share link lands the viewer standing in front of
      // that globe, facing it — a bad link just spawns normally.
      let shareLanded = false;
      try {
        const target = landingTarget ? findGreetingGlobeTarget(world.globeTargets, landingTarget) : null;
        if (target) {
          shareLanded = true;
          const pose = globeLandingPose(target, WALK_EYE);
          walker.pos.x = pose.x;
          walker.pos.y = pose.y;
          walker.pos.z = pose.z;
          walker.yaw = pose.yaw;
          walker.pitch = pose.pitch;
        }
      } catch { /* a bad link just spawns normally */ }
      // Persistence restore held while the engine built (see the
      // adapter below); a share-link landing above wins over it.
      if (!shareLanded && pendingPoseRef.current) {
        const pose = pendingPoseRef.current;
        walker.pos.x = pose.x; walker.pos.y = pose.y || 0; walker.pos.z = pose.z;
        walker.yaw = pose.yaw; walker.pitch = pose.pitch || 0;
      }
      pendingPoseRef.current = null;
      const keys = createKeyInput();
      keys.attach();
      const padGuard = createGreetingFloorPadGuard();
      let navigating = false;

      // Photo textures load lazily, nearest first, a few per frame,
      // downscaled to 256 px.
      const photoQueue = [];
      const photoDone = new Set();
      const queuePhoto = (key, url) => {
        if (photoDone.has(key)) return;
        photoDone.add(key);
        photoQueue.push({ key, url });
      };
      for (const g of hostedGlobes) {
        if (g.custom && g.custom.photoUrl) queuePhoto(`globe:${g.id}`, g.custom.photoUrl);
      }
      const loadPhoto = (item) => new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        let retried = false;
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = PHOTO_MAX_PX;
            canvas.height = PHOTO_MAX_PX;
            const ctx = canvas.getContext('2d');
            const side = Math.min(img.width, img.height);
            ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, PHOTO_MAX_PX, PHOTO_MAX_PX);
            const tex = new THREE.CanvasTexture(canvas);
            world.setPhotoTexture(item.key, tex);
          } catch { /* the globe keeps its placeholder disc */ }
          resolve();
        };
        img.onerror = () => {
          if (!retried) {
            retried = true;
            setTimeout(() => { img.src = item.url; }, 2000);
          } else resolve();
        };
        img.src = item.url;
      });

      let rafId = 0;
      let lastT = performance.now();
      const animate = () => {
        rafId = requestAnimationFrame(animate);
        if (contextGuard.isLost() || cancelled) return;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
        lastT = now;
        const t = now / 1000;

        const frozen = uiOpenRef.current || insideRef.current;
        const fwd = frozen ? 0 : keys.state.fwd + joyRef.current.y;
        const strafe = frozen ? 0 : keys.state.strafe + joyRef.current.x;
        const jump = !frozen && (keys.consumeJump() || jumpRef.current);
        jumpRef.current = false;
        if (!insideRef.current) {
          const near = world.colliders.filter((c) => {
            const dx = c.x - walker.pos.x;
            const dz = c.z - walker.pos.z;
            return dx * dx + dz * dz < 14 * 14;
          });
          stepWalker(walker, { fwd, strafe, sprint: keys.state.sprint, jump }, dt, {
            groundHeight: () => 0,
            colliders: near,
          });
        }
        camera.position.set(walker.pos.x, walker.pos.y + WALK_EYE, walker.pos.z);
        camera.rotation.set(walker.pitch, walker.yaw, 0);

        world.update(dt, t, walker.pos);

        if (!navigating && !insideRef.current) {
          const pad = greetingFloorPadGuardShouldFire(padGuard, walker.pos.x, walker.pos.z, now);
          if (pad) {
            navigating = true;
            setPadNotice(`Dropping into ${pad.name}…`);
            setTimeout(() => router.push(pad.route), 600);
          }
        }

        let loaded = 0;
        while (photoQueue.length > 0 && loaded < PHOTOS_PER_FRAME) {
          loaded += 1;
          loadPhoto(photoQueue.shift());
        }

        renderer.render(scene, camera);
      };
      animate();

      const handleResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      };
      window.addEventListener('resize', handleResize);
      const onFullscreenChange = () => setFullscreen(!!document.fullscreenElement);
      document.addEventListener('fullscreenchange', onFullscreenChange);

      engineRef.current.dispose = () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', handleResize);
        document.removeEventListener('fullscreenchange', onFullscreenChange);
        keys.detach();
        contextGuard.dispose();
        try { if (engineRef.current.songEl) engineRef.current.songEl.pause(); } catch {}
        try { if (engineRef.current.globeVideos) for (const v of engineRef.current.globeVideos.values()) v.pause(); } catch {}
        world.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === containerRef.current) {
          containerRef.current.removeChild(renderer.domElement);
        }
      };
      engineRef.current.scene = scene;
    };

    loadWorld();
    return () => {
      cancelled = true;
      if (engineRef.current.dispose) engineRef.current.dispose();
      engineRef.current.initialized = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, mode]);


  // Spawn persistence + return-to-base: resume where you left in
  // the halls; BASE is the landing. The engine builds async, so a
  // restore that arrives before the walker exists is held in
  // pendingPoseRef and applied at walker creation — unless a
  // share link lands the viewer at its globe, which wins. While
  // inside a globe the saved pose is the pre-inside pose (never
  // the shelf), and BASE stands down until EXIT.
  useWorldPersistence({
    key: mode === 'world' ? 'greeting-globes' : null, route: '/greeting-globes', label: 'Greeting Globes landing',
    base: { x: LANDING.x, y: 0, z: LANDING.z, yaw: LANDING.yaw, pitch: 0 },
    canReturn: () => !!engineRef.current.walker && !insideRef.current && !uiOpenRef.current,
    getPose: () => {
      const inside = globeViewRef.current && globeViewRef.current.inside;
      if (inside && inside.saved) return { ...inside.saved };
      const w = engineRef.current.walker;
      return w
        ? { x: w.pos.x, y: w.pos.y || 0, z: w.pos.z, yaw: w.yaw, pitch: w.pitch || 0 }
        : { x: LANDING.x, y: 0, z: LANDING.z, yaw: LANDING.yaw, pitch: 0 };
    },
    setPose: (pose) => {
      if (insideRef.current) return;
      const w = engineRef.current.walker;
      if (!w) { pendingPoseRef.current = pose; return; }
      w.pos.x = pose.x; w.pos.y = pose.y || 0; w.pos.z = pose.z;
      w.yaw = pose.yaw; w.pitch = pose.pitch || 0;
      w.jumpY = 0; w.jumpV = 0; w.grounded = true;
    },
  }, [mode]);

  // The single-globe engine: one globe alone in a bright room.
  useEffect(() => {
    if (!mounted || mode !== 'single' || !singleGlobe || !containerRef.current) return;
    let cancelled = false;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.rotation.order = 'YXZ';
    camera.position.set(0, 1.7, 3.4);
    camera.lookAt(0, 1.1, 0);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ReinhardToneMapping;
    containerRef.current.appendChild(renderer.domElement);
    const contextGuard = guardCanvasContext(renderer.domElement, { label: 'GREETING-GLOBE-SINGLE' });

    const single = buildSingleGreetingGlobe(THREE, scene, singleGlobe);
    engineRef.current.single = single;
    engineRef.current.camera = camera;
    engineRef.current.canvas = renderer.domElement;

    const songEl = document.createElement('audio');
    songEl.preload = 'auto';
    engineRef.current.songEl = songEl;
    let videoEl = null;
    const custom = singleGlobe.custom || null;
    if (custom && custom.videoUrl) {
      videoEl = document.createElement('video');
      videoEl.src = custom.videoUrl;
      videoEl.crossOrigin = 'anonymous';
      videoEl.loop = true;
      videoEl.playsInline = true;
      videoEl.preload = 'metadata';
      videoEl.addEventListener('loadeddata', () => {
        try { single.setVideoTexture(videoEl); } catch {}
      });
      engineRef.current.globeVideos = new Map([['single', videoEl]]);
    }
    if (custom && custom.photoUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = PHOTO_MAX_PX;
          canvas.height = PHOTO_MAX_PX;
          const ctx = canvas.getContext('2d');
          const side = Math.min(img.width, img.height);
          ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, PHOTO_MAX_PX, PHOTO_MAX_PX);
          single.setPhotoTexture(new THREE.CanvasTexture(canvas));
        } catch { /* the globe keeps its placeholder disc */ }
      };
      img.src = custom.photoUrl;
    }
    // The song plays once when the globe is opened — the open tap is
    // the gesture that unlocks phone audio. A video speaks first;
    // with no video, the song plays once, then stops. No loop, ever.
    enteredVideoRef.current = videoEl;
    if (videoEl) {
      videoEl.muted = false;
      videoEl.play().catch(() => {});
    }
    if (custom && custom.songUrl && !videoEl) {
      if (songEl.src !== custom.songUrl) songEl.src = custom.songUrl;
      songEl.currentTime = 0;
      songEl.play().catch(() => {});
    }
    // A sympathy globe's lightning strikes on open, if the buyer
    // chose strikes — the lady, the rain, the flash.
    if (custom && custom.lightningCount > 0) {
      const level = lightningLevelFor(custom.lightningIntensity);
      for (let i = 0; i < custom.lightningCount; i++) {
        setTimeout(() => { try { single.strikeLightning(level); } catch {} }, 600 + i * 700);
      }
    }
    setInsideGlobe({
      key: `globe:${singleGlobe.id}`,
      name: singleGlobe.recipientName || '',
      hall: singleGlobe.category,
      userId: singleGlobe.buyerId || null,
      custom,
      single: true,
    });
    setPadNotice(singleGlobe.recipientName
      ? `This globe is for ${singleGlobe.recipientName} — tap 📜 to read the note.`
      : 'Tap 📜 to read the note.');

    let rafId = 0;
    let lastT = performance.now();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (contextGuard.isLost() || cancelled) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;
      single.update(dt, now / 1000);
      renderer.render(scene, camera);
    };
    animate();
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);
    const onFullscreenChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      contextGuard.dispose();
      try { songEl.pause(); } catch {}
      try { if (videoEl) videoEl.pause(); } catch {}
      single.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === containerRef.current) {
        containerRef.current.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, mode, singleGlobe]);

  const handlePointerDown = (e) => {
    lookDownRef.current = true;
    lastLookRef.current = { x: e.clientX, y: e.clientY };
    tapRef.current = { x: e.clientX, y: e.clientY, t: performance.now() };
  };
  const handlePointerMove = (e) => {
    if (!lookDownRef.current || uiOpenRef.current) return;
    const dx = e.clientX - lastLookRef.current.x;
    const dy = e.clientY - lastLookRef.current.y;
    lastLookRef.current = { x: e.clientX, y: e.clientY };
    if (Math.abs(dx) + Math.abs(dy) > 0) {
      if (mode === 'single') {
        // Drag turns the single globe, so the friend can look around it.
        const single = engineRef.current.single;
        if (single && single.globe) {
          // The globe group is the scene's only globe child; rotate
          // the whole scene's globe via its stored target is not
          // possible — rotate the camera instead (a slow orbit).
          const camera = engineRef.current.camera;
          if (camera) {
            const angle = dx * 0.005;
            const x = camera.position.x * Math.cos(angle) - camera.position.z * Math.sin(angle);
            const z = camera.position.x * Math.sin(angle) + camera.position.z * Math.cos(angle);
            camera.position.x = x;
            camera.position.z = z;
            camera.lookAt(0, 1.1, 0);
          }
        }
        return;
      }
      const walker = engineRef.current.walker;
      if (walker) applyLook(walker, dx, dy);
    }
  };
  const handlePointerUp = (e) => {
    lookDownRef.current = false;
    if (mode !== 'world') return;
    const down = tapRef.current;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    if (moved > 8 || performance.now() - down.t > 400) return;
    if (uiOpenRef.current || insideRef.current) return;
    const engine = engineRef.current;
    if (!engine.world || !engine.camera || !engine.canvas || !engine.walker) return;
    if (e.target !== engine.canvas) return;
    const rect = engine.canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    const dir = new THREE.Vector3(nx, ny, 0.5).unproject(engine.camera).sub(engine.camera.position).normalize();
    const globe = pickGlobe(
      engine.world.globeTargets,
      engine.camera.position.x, engine.camera.position.y, engine.camera.position.z,
      dir.x, dir.y, dir.z,
    );
    if (!globe) return;
    // An empty globe opens the customizer for THAT hall (Dec 2
    // ~01:59) — occasion + design fixed to the globe, the buyer
    // writes the note and pays $1.00.
    if (globe.empty) {
      openCreateCustomizer(globe.category, globe.variant || 0);
      return;
    }
    const walker = engine.walker;
    const view = enterGlobeView(globeViewRef.current, globe, {
      x: walker.pos.x, y: walker.pos.y, z: walker.pos.z, yaw: walker.yaw, pitch: walker.pitch,
    });
    if (!view.inside) return;
    globeViewRef.current = view;
    const pose = globeInsidePose(globe, WALK_EYE);
    walker.pos.x = pose.x;
    walker.pos.y = pose.y;
    walker.pos.z = pose.z;
    walker.yaw = pose.yaw;
    walker.pitch = pose.pitch;
    insideRef.current = true;
    const custom = globe.custom || null;
    setInsideGlobe({ key: globe.key, name: globe.name || '', hall: globe.hall, userId: globe.userId || null, custom, shareToken: globe.shareToken || null });
    setPadNotice(globe.name
      ? `Inside ${globe.name}'s globe — tap EXIT to step back out.${custom && custom.noteText ? ' Tap 📜 to read the note.' : ''}`
      : 'Inside this globe — tap EXIT to step back out.');
    const videoEl = engine.globeVideos ? engine.globeVideos.get(globe.key) : null;
    enteredVideoRef.current = videoEl || null;
    if (videoEl) {
      videoEl.muted = false;
      videoEl.play().catch(() => {});
    }
    const songEl = engine.songEl;
    if (songEl) {
      if (custom && custom.songUrl && !videoEl) {
        if (songEl.src !== custom.songUrl) songEl.src = custom.songUrl;
        songEl.currentTime = 0;
        songEl.play().catch(() => {});
      } else {
        songEl.pause();
      }
    }
    // A sympathy globe's lightning strikes on entering, if the buyer
    // chose strikes.
    if (custom && custom.lightningCount > 0 && engine.world) {
      const level = lightningLevelFor(custom.lightningIntensity);
      for (let i = 0; i < custom.lightningCount; i++) {
        setTimeout(() => { try { engine.world.strikeLightning(globe.key, level); } catch {} }, 600 + i * 700);
      }
    }
  };

  const exitGlobe = () => {
    if (mode === 'single') {
      // Back to the world from a single-globe view.
      router.push('/greeting-globes');
      return;
    }
    const { view, saved } = exitGlobeView(globeViewRef.current);
    globeViewRef.current = view;
    if (!saved) return;
    const walker = engineRef.current.walker;
    if (walker) {
      walker.pos.x = saved.x;
      walker.pos.y = saved.y;
      walker.pos.z = saved.z;
      walker.yaw = saved.yaw;
      walker.pitch = saved.pitch;
    }
    insideRef.current = false;
    setInsideGlobe(null);
    setPadNotice('');
    try { if (enteredVideoRef.current) enteredVideoRef.current.pause(); } catch {}
    enteredVideoRef.current = null;
    try { if (engineRef.current.songEl) engineRef.current.songEl.pause(); } catch {}
    setParchmentOpen(false);
    setCustomOpen(false);
    setCustomMinimized(false);
    setSpellSuggestions([]);
  };

  // Replay the song once, from the start (the replay orb). While
  // the song replays, the globe's video plays silent — its sound
  // comes back next time you step inside.
  const replaySong = () => {
    const custom = insideGlobe && insideGlobe.custom;
    if (!custom || !custom.songUrl) return;
    const songEl = engineRef.current.songEl;
    if (!songEl) return;
    if (enteredVideoRef.current) enteredVideoRef.current.muted = true;
    if (songEl.src !== custom.songUrl) songEl.src = custom.songUrl;
    songEl.currentTime = 0;
    songEl.play().catch(() => {});
  };

  // The condolences controls (plan §3.3): click the globe to control
  // it, regardless of which shelf it lives on. Trigger N strikes at
  // the globe's intensity, spaced half a second apart.
  const triggerLightning = (count) => {
    const custom = insideGlobe && insideGlobe.custom;
    if (!custom) return;
    const level = lightningLevelFor(custom.lightningIntensity);
    const strike = (i) => {
      setTimeout(() => {
        try {
          if (mode === 'single' && engineRef.current.single) engineRef.current.single.strikeLightning(level);
          else if (engineRef.current.world && insideGlobe) engineRef.current.world.strikeLightning(insideGlobe.key, level);
        } catch {}
      }, i * 500);
    };
    for (let i = 0; i < count; i++) strike(i);
  };

  // Save this globe to my shelf (a signed-in visitor who opened a
  // share link — the parchment's portal button is the sign-in path
  // for link-only visitors).
  const saveToShelf = async () => {
    if (!insideGlobe || !user) return;
    const globeId = insideGlobe.single && singleGlobe
      ? singleGlobe.id
      : (insideGlobe.key || '').startsWith('globe:') ? insideGlobe.key.slice(6) : null;
    if (!globeId) { setShelfMsg('This globe cannot be saved yet.'); return; }
    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session ? session.data.session.access_token : null;
      if (!token) { setShelfMsg('Sign in to save this globe.'); return; }
      const res = await fetch('/api/greeting-globes/shelf', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ globeId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Could not save this globe.');
      setShelfMsg('Saved to your shelf — find it on your profile.');
    } catch (err) {
      setShelfMsg(err && err.message ? err.message : 'Could not save this globe.');
    }
  };

  const reportGlobe = async () => {
    if (!insideGlobe) return;
    const globeId = insideGlobe.single && singleGlobe
      ? singleGlobe.id
      : (insideGlobe.key || '').startsWith('globe:') ? insideGlobe.key.slice(6) : null;
    if (!globeId) return;
    const reason = window.prompt('What is wrong with this globe?');
    if (!reason) return;
    try {
      const res = await fetch(`/api/greeting-globes/globes/${globeId}/report`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      if (res.ok) setShelfMsg('Reported — thank you. A person will look at it.');
      else setShelfMsg('That report did not go through. Try again.');
    } catch {
      setShelfMsg('That report did not go through. Try again.');
    }
  };

  // The customizer: creation (from an empty globe or the CREATE orb)
  // and editing (the owner, inside their globe).
  const blankDraft = (category, variant) => ({
    isNew: true,
    globeId: null,
    category: category || 'birthday',
    variant: variant === 1 ? 1 : 0,
    recipientName: '',
    hosted: true,
    noteText: '',
    noteAlign: 'center',
    noteFont: 'krampus',
    noteSize: 'm',
    noteBg: 'cream',
    globeBg: '',
    videoUrl: null,
    songUrl: null,
    noteBgImageUrl: null,
    globeBgImageUrl: null,
    photoUrl: null,
    videoFile: null,
    songFile: null,
    noteBgImageFile: null,
    globeBgImageFile: null,
    photoFile: null,
    removeVideo: false,
    removeSong: false,
    removeNoteBgImage: false,
    removeGlobeBgImage: false,
    removePhoto: false,
    lightningCount: 0,
    lightningIntensity: 'soft',
  });

  const openCreateCustomizer = (category, variant) => {
    if (!user) {
      setPadNotice('Sign in to make a greeting globe — $1.00 each, shareable with a friend.');
      return;
    }
    setCustomDraft(blankDraft(category, variant));
    setCustomMsg('');
    setSpellSuggestions([]);
    setSpellMsg('');
    setCustomSection('preview');
    setCustomMinimized(false);
    setCustomOpen(true);
  };

  const openCustomizer = () => {
    if (!insideGlobe || !user || user.id !== insideGlobe.userId) return;
    const c = insideGlobe.custom || {};
    const globeId = insideGlobe.single && singleGlobe
      ? singleGlobe.id
      : (insideGlobe.key || '').startsWith('globe:') ? insideGlobe.key.slice(6) : null;
    setCustomDraft({
      isNew: false,
      globeId,
      category: insideGlobe.hall,
      variant: 0,
      recipientName: insideGlobe.name || '',
      hosted: true,
      noteText: c.noteText || '',
      noteAlign: c.noteAlign || 'center',
      noteFont: c.noteFont || 'krampus',
      noteSize: c.noteSize || 'm',
      noteBg: c.noteBg || 'cream',
      globeBg: c.globeBg || '',
      videoUrl: c.videoUrl || null,
      songUrl: c.songUrl || null,
      noteBgImageUrl: c.noteBgImageUrl || null,
      globeBgImageUrl: c.globeBgImageUrl || null,
      photoUrl: c.photoUrl || null,
      videoFile: null,
      songFile: null,
      noteBgImageFile: null,
      globeBgImageFile: null,
      photoFile: null,
      removeVideo: false,
      removeSong: false,
      removeNoteBgImage: false,
      removeGlobeBgImage: false,
      removePhoto: false,
      lightningCount: c.lightningCount || 0,
      lightningIntensity: c.lightningIntensity || 'soft',
    });
    setCustomMsg('');
    setSpellSuggestions([]);
    setSpellMsg('');
    setCustomSection('preview');
    setCustomMinimized(false);
    setCustomOpen(true);
  };

  const mediaDuration = (file, isVideo) => new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const el = isVideo ? document.createElement('video') : document.createElement('audio');
    el.preload = 'metadata';
    el.onloadedmetadata = () => {
      const d = Number.isFinite(el.duration) ? el.duration : null;
      URL.revokeObjectURL(url);
      resolve(d);
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    el.src = url;
  });

  const uploadMediaFile = async (file, kind, token) => {
    const upRes = await fetch('/api/greeting-globes/globe/upload-url', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ contentType: file.type, sizeBytes: file.size, kind }),
    });
    const upJson = await upRes.json().catch(() => ({}));
    if (!upRes.ok) throw new Error(upJson.error || 'The upload could not start.');
    const put = await fetch(upJson.uploadUrl, {
      method: 'PUT',
      body: file,
      headers: { 'Content-Type': file.type },
    });
    if (!put.ok) throw new Error('The file did not upload. Try again.');
    return { path: upJson.path, publicUrl: upJson.publicUrl };
  };

  const saveCustomization = async () => {
    if (customBusy || !customDraft) return;
    if (!user) { setCustomMsg('Sign in to make a greeting globe.'); return; }
    setCustomBusy(true);
    setCustomMsg('');
    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session ? session.data.session.access_token : null;
      if (!token) { setCustomMsg('Sign in to make a greeting globe.'); setCustomBusy(false); return; }
      let globeId = customDraft.globeId;
      if (customDraft.isNew) {
        // Create the globe first (unpaid draft), then customize it,
        // then pay $1.00.
        const createRes = await fetch('/api/greeting-globes/globes', {
          method: 'POST',
          headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            category: customDraft.category,
            recipientName: customDraft.recipientName,
            variant: customDraft.variant,
            hosted: customDraft.hosted,
          }),
        });
        const createJson = await createRes.json().catch(() => ({}));
        if (!createRes.ok) throw new Error(createJson.error || 'Your globe could not be created.');
        globeId = createJson.globe.id;
      }
      const body = {
        globeId,
        noteText: customDraft.noteText,
        noteAlign: customDraft.noteAlign,
        noteFont: customDraft.noteFont,
        noteSize: customDraft.noteSize,
        noteBg: customDraft.noteBg,
        globeBg: customDraft.globeBg || null,
        recipientName: customDraft.recipientName,
        hosted: customDraft.hosted,
        lightningCount: customDraft.lightningCount,
        lightningIntensity: customDraft.lightningIntensity,
        removeVideo: !!customDraft.removeVideo,
        removeSong: !!customDraft.removeSong,
        removePhoto: !!customDraft.removePhoto,
        removeNoteBgImage: !!customDraft.removeNoteBgImage,
        removeGlobeBgImage: !!customDraft.removeGlobeBgImage,
      };
      if (customDraft.photoFile) {
        const up = await uploadMediaFile(customDraft.photoFile, 'photo', token);
        body.photoPath = up.path;
        body.photoUrl = up.publicUrl;
      }
      if (customDraft.videoFile) {
        const seconds = await mediaDuration(customDraft.videoFile, true);
        if (seconds !== null && seconds > GLOBE_VIDEO_MAX_SECONDS) throw new Error('Keep the video under 30 seconds.');
        const up = await uploadMediaFile(customDraft.videoFile, 'video', token);
        body.videoPath = up.path;
        body.videoUrl = up.publicUrl;
        body.videoSeconds = seconds;
      }
      if (customDraft.songFile) {
        const seconds = await mediaDuration(customDraft.songFile, false);
        if (seconds !== null && seconds > GLOBE_SONG_MAX_SECONDS) throw new Error('Keep the song under 3 minutes.');
        const up = await uploadMediaFile(customDraft.songFile, 'song', token);
        body.songPath = up.path;
        body.songUrl = up.publicUrl;
        body.songSeconds = seconds;
      }
      if (customDraft.noteBgImageFile) {
        const up = await uploadMediaFile(customDraft.noteBgImageFile, 'image', token);
        body.noteBgImagePath = up.path;
        body.noteBgImageUrl = up.publicUrl;
      }
      if (customDraft.globeBgImageFile) {
        const up = await uploadMediaFile(customDraft.globeBgImageFile, 'image', token);
        body.globeBgImagePath = up.path;
        body.globeBgImageUrl = up.publicUrl;
      }
      const res = await fetch('/api/greeting-globes/globe/customize', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Your globe could not be customized.');
      if (customDraft.isNew) {
        // Pay $1.00, then the globe is shareable.
        const payRes = await fetch('/api/greeting-globes/checkout', {
          method: 'POST',
          headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ globeId }),
        });
        const payJson = await payRes.json().catch(() => ({}));
        if (!payRes.ok) {
          setCustomMsg(payJson.error || 'Your globe is saved as a draft — pay $1.00 from your shelf to share it.');
          setCustomBusy(false);
          return;
        }
        window.location.href = payJson.url;
        return;
      }
      setCustomMsg('Saved — the world reloads to show it.');
      setTimeout(() => window.location.reload(), 1600);
    } catch (err) {
      setCustomMsg(err && err.message ? err.message : 'Something went wrong. Try again.');
    }
    setCustomBusy(false);
  };

  const checkSpelling = async () => {
    if (spellBusy || !customDraft || !customDraft.noteText.trim()) return;
    if (!user) { setSpellMsg('Sign in to check spelling.'); return; }
    setSpellBusy(true);
    setSpellMsg('');
    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session ? session.data.session.access_token : null;
      if (!token) { setSpellMsg('Sign in to check spelling.'); setSpellBusy(false); return; }
      const res = await fetch('/api/greeting-globes/globe/spellcheck', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ text: customDraft.noteText }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'The spell-checker could not answer.');
      const list = Array.isArray(json.suggestions) ? json.suggestions : [];
      setSpellSuggestions(list);
      setSpellMsg(list.length ? '' : 'No spelling errors found — your words stand as written.');
    } catch (err) {
      setSpellMsg(err && err.message ? err.message : 'The spell-checker could not answer right now.');
    }
    setSpellBusy(false);
  };

  // The parchment's see-through letters carry an outline that
  // adjusts to the video behind them (same as Krampus).
  useEffect(() => {
    if (!parchmentOpen || !insideGlobe || !insideGlobe.custom) return;
    const custom = insideGlobe.custom;
    const sample = () => {
      const videoEl = enteredVideoRef.current;
      if (videoEl && !videoEl.paused && videoEl.readyState >= 2) {
        try {
          if (!outlineCanvasRef.current) {
            outlineCanvasRef.current = document.createElement('canvas');
            outlineCanvasRef.current.width = 160;
            outlineCanvasRef.current.height = 90;
          }
          const canvas = outlineCanvasRef.current;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(videoEl, 0, 0, 160, 90);
          const data = ctx.getImageData(0, 0, 160, 90).data;
          let sum = 0;
          let n = 0;
          for (let i = 0; i < data.length; i += 64) {
            sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
            n += 1;
          }
          setParchmentOutline(outlineForLuminance(n ? (sum / n / 255) : 1));
          return;
        } catch { /* fall through to the parchment background */ }
      }
      setParchmentOutline(outlineForLuminance(hexLuminance(parchmentBgColor(custom))));
    };
    sample();
    const id = setInterval(sample, 500);
    return () => clearInterval(id);
  }, [parchmentOpen, insideGlobe]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen().catch(() => {});
  };

  const copyShareLink = async () => {
    const token = shareToken || (singleGlobe && singleGlobe.shareToken) || (insideGlobe && insideGlobe.shareToken);
    if (!token) return;
    const url = `${window.location.origin}/greeting-globes?globe=${token}`;
    try {
      await navigator.clipboard.writeText(url);
      setPadNotice('Share link copied — send it to your friend.');
    } catch {
      setPadNotice(`Share link: ${url}`);
    }
  };

  const isOwner = insideGlobe && user && insideGlobe.userId && user.id === insideGlobe.userId;
  const insideSympathy = insideGlobe && insideGlobe.custom && isSympathyCategory(insideGlobe.hall);
  const canSaveToShelf = insideGlobe && user && !isOwner && (insideGlobe.shareToken || (singleGlobe && singleGlobe.shareToken));
  const linkOnlyVisitor = insideGlobe && !user;

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{ position: 'relative', width: '100vw', height: '100dvh', overflow: 'hidden', background: '#cfe8ff' }}
    >
      <div style={{ position: 'absolute', left: 14, top: 14, zIndex: 10 }}>
        <BackButton />
      </div>

      {mode === 'loading' && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 5, color: '#5a4305', fontSize: 15 }}>
          Opening the world…
        </div>
      )}

      {/* Pad-travel / share notice. */}
      {padNotice && (
        <div role="status" style={{ position: 'absolute', left: '50%', top: 104, transform: 'translateX(-50%)', zIndex: 8, background: 'rgba(0,0,0,0.65)', border: '1px solid #ffd97a', borderRadius: 999, padding: '7px 14px', fontSize: 12, letterSpacing: 0.5, color: '#fff', whiteSpace: 'nowrap', pointerEvents: 'none', maxWidth: '92vw', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {padNotice}
        </div>
      )}
      {shelfMsg && (
        <div role="status" style={{ position: 'absolute', left: '50%', top: 148, transform: 'translateX(-50%)', zIndex: 8, background: 'rgba(0,0,0,0.65)', border: '1px solid #ffd97a', borderRadius: 999, padding: '7px 14px', fontSize: 12, letterSpacing: 0.5, color: '#fff', whiteSpace: 'nowrap', pointerEvents: 'none', maxWidth: '92vw', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {shelfMsg}
        </div>
      )}

      {/* Copy the share link after a successful checkout. */}
      {shareToken && (
        <button
          type="button"
          onClick={copyShareLink}
          style={{ position: 'absolute', left: '50%', top: 192, transform: 'translateX(-50%)', zIndex: 8, background: '#b8860b', border: 'none', borderRadius: 999, padding: '9px 18px', fontSize: 13, fontWeight: 800, letterSpacing: 0.5, color: '#fff', cursor: 'pointer' }}
        >
          Copy your share link
        </button>
      )}

      {/* Globe counts, small and plain, bottom-left. */}
      {worldCounts && mode === 'world' && (
        <div style={{ position: 'absolute', left: 14, bottom: 'calc(14px + env(safe-area-inset-bottom))', zIndex: 8, background: 'rgba(0,0,0,0.55)', border: '1px solid rgba(255,217,122,0.5)', borderRadius: 999, padding: '6px 12px', fontSize: 11, letterSpacing: 1, color: '#ffd97a', pointerEvents: 'none' }}>
          {worldCounts.hosted} SHARED · {worldCounts.empty} WAITING · 28 HALLS
        </div>
      )}

      {/* The condolences controls (plan §3.3): click the globe to
          control it, regardless of which shelf it lives on. Four
          plain-circle orbs — how many times the lightning strikes. */}
      {insideSympathy && (
        <div role="group" aria-label="Lightning strikes" style={{ position: 'absolute', left: '50%', top: 148, transform: 'translateX(-50%)', zIndex: 8, display: 'flex', gap: 8 }}>
          {[0, 1, 2, 3].map((n) => (
            <OrbButton
              key={n}
              accent="#3d4f63"
              size={48}
              ariaLabel={n === 0 ? 'No lightning' : `Strike lightning ${n} time${n > 1 ? 's' : ''}`}
              onClick={() => triggerLightning(n)}
              style={{ pointerEvents: 'auto' }}
            >
              <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>⚡{n}</span>
            </OrbButton>
          ))}
        </div>
      )}

      <ControlsCore
        world="greeting-globes"
        accent="#b8860b"
        onMove={(x, y) => { joyRef.current = { x, y }; }}
        onJump={() => { jumpRef.current = true; }}
        hint={mode === 'single'
          ? 'Drag to turn the globe · tap 📜 to read the note · tap 🔁 to replay the song'
          : `Joystick to walk · drag to look · tap a globe to step inside · tap an empty globe to make one · ${GREETING_FLOOR_PAD_HINT}`}
        fullscreen={fullscreen}
        onToggleFullscreen={toggleFullscreen}
        columnBottom={96}
      >
        {/* CREATE orb — make a greeting globe ($1.00). */}
        <OrbButton
          accent="#b8860b"
          size={56}
          ariaLabel="Make a greeting globe"
          onClick={() => openCreateCustomizer('birthday', 0)}
          style={{ position: 'absolute', right: 14, bottom: 'calc(240px + env(safe-area-inset-bottom))', zIndex: 7, pointerEvents: 'auto' }}
        >
          <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>🎁</span>
          <OrbLabel>CREATE</OrbLabel>
        </OrbButton>
        {/* EXIT orb — only while inside a globe (world) or in the
            single-globe view (back to the world). */}
        {insideGlobe && (
          <OrbButton
            accent="#b8860b"
            size={56}
            ariaLabel={mode === 'single' ? 'Back to the world' : 'Exit the snow globe'}
            onClick={exitGlobe}
            style={{ position: 'absolute', right: 14, bottom: 'calc(312px + env(safe-area-inset-bottom))', zIndex: 7, pointerEvents: 'auto' }}
          >
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>🚪</span>
            <OrbLabel>EXIT</OrbLabel>
          </OrbButton>
        )}
        {/* PARCHMENT orb — only while inside a globe that carries a
            note: the base button that opens/closes the globe's
            attached parchment. */}
        {insideGlobe && insideGlobe.custom && insideGlobe.custom.noteText && (
          <OrbButton
            accent="#b8860b"
            size={56}
            ariaLabel="Read the note on this globe"
            onClick={() => setParchmentOpen((v) => !v)}
            style={{ position: 'absolute', right: 14, bottom: 'calc(384px + env(safe-area-inset-bottom))', zIndex: 7, pointerEvents: 'auto' }}
          >
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>📜</span>
            <OrbLabel>NOTE</OrbLabel>
          </OrbButton>
        )}
        {/* EDIT orb — only for the globe's owner. */}
        {isOwner && (
          <OrbButton
            accent="#b8860b"
            size={56}
            ariaLabel="Customize this globe"
            onClick={openCustomizer}
            style={{ position: 'absolute', right: 14, bottom: 'calc(456px + env(safe-area-inset-bottom))', zIndex: 7, pointerEvents: 'auto' }}
          >
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>✏️</span>
            <OrbLabel>EDIT</OrbLabel>
          </OrbButton>
        )}
        {/* REPLAY orb — only while inside a globe with a song: plays
            it once, from the start. The song never auto-loops. */}
        {insideGlobe && insideGlobe.custom && insideGlobe.custom.songUrl && (
          <OrbButton
            accent="#b8860b"
            size={56}
            ariaLabel="Replay the song"
            onClick={replaySong}
            style={{ position: 'absolute', right: 14, bottom: 'calc(528px + env(safe-area-inset-bottom))', zIndex: 7, pointerEvents: 'auto' }}
          >
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>🔁</span>
            <OrbLabel>SONG</OrbLabel>
          </OrbButton>
        )}
      </ControlsCore>

      {/* The parchment: the globe's note, ink on parchment. The
          letters are see-through with an outline that adjusts to the
          video behind them, so they stay readable over any
          background. The base button (📜) toggles it open and shut;
          the × closes it too. */}
      {parchmentOpen && insideGlobe && insideGlobe.custom && insideGlobe.custom.noteText && (
        <div key={`${insideGlobe.key || insideGlobe.name}-${insideGlobe.custom.noteText}`} role="dialog" aria-label={`Note on ${insideGlobe.name || 'this'} globe`} style={{ position: 'absolute', left: 16, right: 16, bottom: 'calc(96px + env(safe-area-inset-bottom))', zIndex: 21, maxHeight: '55dvh', overflow: 'auto', borderRadius: 16, border: '1px solid #b8860b', background: parchmentBgColor(insideGlobe.custom), padding: 18, boxShadow: '0 8px 32px rgba(0,0,0,0.6)', userSelect: 'none', WebkitUserSelect: 'none' }}>
          {insideGlobe.custom.noteBgImageUrl && (
            <img src={insideGlobe.custom.noteBgImageUrl} alt="" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.25, pointerEvents: 'none' }} />
          )}
          <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 12, letterSpacing: 2, fontWeight: 800, color: '#5a0e0e' }}>{insideGlobe.name ? `${insideGlobe.name.toUpperCase()}'S NOTE` : 'A NOTE'}</span>
            <button type="button" aria-label="Close the note" onClick={() => setParchmentOpen(false)} style={{ border: 'none', background: 'transparent', fontSize: 22, cursor: 'pointer', color: '#5a0e0e', lineHeight: 1 }}>×</button>
          </div>
          <p style={{
            position: 'relative', margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word',
            fontFamily: (NOTE_FONTS[insideGlobe.custom.noteFont] || NOTE_FONTS.krampus).family,
            fontWeight: (NOTE_FONTS[insideGlobe.custom.noteFont] || NOTE_FONTS.krampus).weight,
            fontSize: NOTE_SIZES[insideGlobe.custom.noteSize] || NOTE_SIZES.m,
            textAlign: insideGlobe.custom.noteAlign || 'center',
            color: parchmentOutline,
          }}>
            {insideGlobe.custom.noteText}
          </p>
          {/* A link-only visitor's parchment carries the sign-in /
              sign-up portal button orb — if they sign in or up they
              can add that globe to their shelf. A signed-in visitor
              who does not own the globe gets the save button instead. */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 10, marginTop: 14 }}>
            {linkOnlyVisitor && (
              <OrbButton
                accent="#b8860b"
                size={52}
                ariaLabel="Sign in or sign up to save this globe"
                onClick={() => router.push('/')}
                style={{ pointerEvents: 'auto', flexShrink: 0 }}
              >
                <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>🔑</span>
                <OrbLabel>SIGN IN</OrbLabel>
              </OrbButton>
            )}
            {linkOnlyVisitor && (
              <span style={{ fontSize: 12, color: '#5a0e0e' }}>Sign in or sign up to save this globe to your shelf — and to make one of your own for $1.00.</span>
            )}
            {canSaveToShelf && (
              <OrbButton accent="#b8860b" size={52} ariaLabel="Save to my shelf" onClick={saveToShelf} style={{ pointerEvents: 'auto', flexShrink: 0 }}>
                <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>⬇</span>
                <OrbLabel>SHELF</OrbLabel>
              </OrbButton>
            )}
            <span style={{ marginLeft: 'auto' }}>
              <OrbButton accent="#8a3324" size={52} ariaLabel="Report this globe" onClick={reportGlobe} style={{ pointerEvents: 'auto', flexShrink: 0 }}>
                <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>⚑</span>
                <OrbLabel>REPORT</OrbLabel>
              </OrbButton>
            </span>
          </div>
        </div>
      )}

      {/* The customizer (owner only for edits; anyone signed in for a new globe). */}
      <GreetingGlobeCustomizer
        open={customOpen}
        minimized={customMinimized}
        onMinimize={() => setCustomMinimized(true)}
        onExpand={() => setCustomMinimized(false)}
        onClose={() => { setCustomOpen(false); setCustomMinimized(false); }}
        draft={customDraft}
        onDraftChange={setCustomDraft}
        busy={customBusy}
        msg={customMsg}
        spellSuggestions={spellSuggestions}
        spellBusy={spellBusy}
        spellMsg={spellMsg}
        onCheckSpelling={checkSpelling}
        onAcceptSuggestion={(sug, i) => {
          setCustomDraft((d) => (d ? { ...d, noteText: applySuggestion(d.noteText, sug) } : d));
          setSpellSuggestions((list) => list.filter((_, j) => j !== i));
        }}
        onIgnoreSuggestion={(i) => setSpellSuggestions((list) => list.filter((_, j) => j !== i))}
        isNew={customDraft ? customDraft.isNew : false}
        section={customSection}
        onSectionChange={setCustomSection}
        videoFileRef={videoFileRef}
        songFileRef={songFileRef}
        noteBgImageFileRef={noteBgImageFileRef}
        globeBgImageFileRef={globeBgImageFileRef}
        photoFileRef={photoFileRef}
        onSave={saveCustomization}
      />
    </div>
  );
}
