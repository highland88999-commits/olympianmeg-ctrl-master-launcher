// app/krampus/page.jsx — the Krampus world: the snow-globe halls.
//
// Merlin, Dec 1 ~23:17: the initial 3D Krampus world at /krampus —
// three canyon arms in a W (friends NE, third hall N, foes NW),
// three floor pads in a triangle at the central plaza (Hell,
// Middle-earth, Fortress — step ONTO a pad to drop into
// that realm), snow globes on stone shelves in dark blue rock, warm
// globe light + walker light, blizzard floor, night sky with aurora,
// blizzard events + the occasional snow tornado. Users add themselves
// with one photo in either hall (ADD GLOBE orb).
//
// Universal controls (the one shared core): joystick fixed
// bottom-left, JUMP orb, fullscreen orb top-right, drag to look.
// The world info block fades 7 s after load (the standing rule);
// tapping its area brings it back until tapped again. No backpack,
// no merchant, no FIRE here.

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
import { createWalker, stepWalker, WALK_EYE } from '@/lib/world/walk-controls';
import { lookTurnForDrag, dampLookAngle, recenterLookOffset, lookOffsetFromHeading, LOOK_PITCH_MAX } from '@/lib/planet-walker';
import { createKeyInput } from '@/lib/world/walk-input';
import { buildKrampusWorld } from '@/components/krampus/KrampusWorld';
import { createFloorPadGuard, floorPadGuardShouldFire, FLOOR_PAD_HINT } from '@/lib/krampus/floor-pads';
import { parseFriendsTable, isAddableHall, pickGlobe, globeInsidePose, createGlobeView, enterGlobeView, exitGlobeView, findGlobeTarget, globeLandingPose } from '@/lib/krampus/halls';
import { NOTE_ALIGNMENTS, NOTE_FONTS, NOTE_SIZES, PARCHMENT_BGS, GLOBE_BG_PRESETS, GLOBE_VIDEO_MAX_SECONDS, GLOBE_SONG_MAX_SECONDS, parchmentBgColor, hexLuminance, outlineForLuminance, applySuggestion } from '@/lib/krampus/custom';

const LANDING = { x: 0, z: 18, yaw: 0 };
const PHOTO_MAX_PX = 256;
const PHOTOS_PER_FRAME = 4;

export default function KrampusPage() {
  const router = useRouter();
  const containerRef = useRef(null);
  const fileInputRef = useRef(null);
  const joyRef = useRef({ x: 0, y: 0 });
  const jumpRef = useRef(false);
  const lookDownRef = useRef(false);
  const lastLookRef = useRef({ x: 0, y: 0 });
  // Eased drag-look (the house law, MoonScene): the drag moves
  // TARGETS, the frame loop eases the live angles toward them, and
  // on release the targets decay back to the drag-start anchor.
  const yawTargetRef = useRef(LANDING.yaw);
  const pitchTargetRef = useRef(0);
  const recenterRef = useRef(false);
  const lookAnchorRef = useRef({ yaw: LANDING.yaw, pitch: 0 });
  const lookMovedRef = useRef(false);
  const tapRef = useRef({ x: 0, y: 0, t: 0 });
  const insideRef = useRef(false);
  const globeViewRef = useRef(createGlobeView());
  const engineRef = useRef({ initialized: false });
  const pendingPoseRef = useRef(null);
  const uiOpenRef = useRef(false);

  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState(null);
  const [weatherHint, setWeatherHint] = useState('calm');
  const [padNotice, setPadNotice] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  const [worldCounts, setWorldCounts] = useState(null);
  // 7-second info rule: fade once on mount; tap area toggles after.
  const [infoHidden, setInfoHidden] = useState(false);
  useEffect(() => {
    const fade = setTimeout(() => setInfoHidden(true), 7000);
    return () => clearTimeout(fade);
  }, []);
  const [addOpen, setAddOpen] = useState(false);
  const [addHall, setAddHall] = useState('friends');
  const [claimSlot, setClaimSlot] = useState(null); // null | { hall, slot } — the empty globe being claimed
  const [addFile, setAddFile] = useState(null);
  const [addBusy, setAddBusy] = useState(false);
  const [addMsg, setAddMsg] = useState('');
  const [insideGlobe, setInsideGlobe] = useState(null);
  // The parchment (Dec 2 ~02:00): the globe's note, ink on
  // parchment — the base button (📜) toggles it open and shut.
  const [parchmentOpen, setParchmentOpen] = useState(false);
  const [parchmentOutline, setParchmentOutline] = useState('#1a1206');
  // The customizer (owner only): the note, the look, the video,
  // the song, the spell-check — in one minimizable orb menu.
  const [customOpen, setCustomOpen] = useState(false);
  const [customMinimized, setCustomMinimized] = useState(false);
  const [customDraft, setCustomDraft] = useState(null);
  const [customBusy, setCustomBusy] = useState(false);
  const [customMsg, setCustomMsg] = useState('');
  const [spellSuggestions, setSpellSuggestions] = useState([]);
  const [spellBusy, setSpellBusy] = useState(false);
  const [spellMsg, setSpellMsg] = useState('');
  const enteredVideoRef = useRef(null);
  const outlineCanvasRef = useRef(null);
  const videoFileRef = useRef(null);
  const songFileRef = useRef(null);
  const noteBgImageFileRef = useRef(null);
  const globeBgImageFileRef = useRef(null);

  useEffect(() => { uiOpenRef.current = addOpen || parchmentOpen || customOpen; }, [addOpen, parchmentOpen, customOpen]);
  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!mounted || engineRef.current.initialized || !containerRef.current) return;
    engineRef.current.initialized = true;
    let cancelled = false;

    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) setUser(data.session ? data.session.user : null);
    }).catch(() => {});

    const loadWorld = async () => {
      // Friends arm: the live name table (synced into the tree).
      let friends = [];
      try {
        const res = await fetch('/krampus/friends.json', { cache: 'no-store' });
        const table = await res.json();
        friends = parseFriendsTable(table);
      } catch { friends = []; }
      // User globes: [] while the guest-book table is not set up yet.
      let userGlobes = [];
      try {
        const res = await fetch('/api/krampus/self-globe', { cache: 'no-store' });
        const data = await res.json().catch(() => null);
        if (res.ok && data && Array.isArray(data.globes)) userGlobes = data.globes;
      } catch { userGlobes = []; }
      if (cancelled) return;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 800);
      camera.rotation.order = 'YXZ';

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ReinhardToneMapping;
      containerRef.current.appendChild(renderer.domElement);
      const contextGuard = guardCanvasContext(renderer.domElement, { label: 'KRAMPUS' });

      // Every pad wears its portal-menu video (Merlin's standing rule:
      // the same video the portal menu uses for that program), and the
      // floor wears the real blizzard video (Dec 2 ~02:40). Each video
      // gets its own element so the pads + floor play independently.
      // The files ship with this round (public/videos/portals/*.mp4
      // + public/videos/krampus-blizzard-floor.mp4). World video
      // elements are paused on dispose (below).
      const worldVideoEls = [];
      const makeLoopVideo = (src) => {
        const el = document.createElement('video');
        el.src = src;
        el.loop = true;
        el.muted = true;
        el.playsInline = true;
        el.play().catch(() => {});
        worldVideoEls.push(el);
        return el;
      };
      // SOUND BY DEFAULT (Merlin, Dec 2 ~16:51): the pad + floor
      // videos play with sound. A video with sound cannot autoplay
      // on his phone, so they start muted (above) and the FIRST tap
      // anywhere unmutes them all — the first tap is the gesture the
      // platform needs. Only middle-earth.mp4 carries an audio
      // track today (hell / krampus / blizzard are video-only by
      // construction); the rest unmute to silence until their
      // remakes carry sound.
      const unmuteWorldVideos = () => {
        for (const el of worldVideoEls) {
          try { el.muted = false; } catch {}
        }
      };
      window.addEventListener('pointerdown', unmuteWorldVideos, { once: true });
      // Loadeddata-gated video faces: the world builds on its CGI
      // faces first; each video swaps in only once it actually has
      // data, so a missing/failed file never blacks a pad or the
      // floor (the remake-swap guard).
      const padVideoEls = {
        'middle-earth': makeLoopVideo('/videos/portals/middle-earth.mp4'),
        hell: makeLoopVideo('/videos/portals/hell.mp4'),
        fortress: makeLoopVideo('/videos/portals/fortress-of-solitude.mp4'),
      };
      const floorVideoEl = makeLoopVideo('/videos/krampus-blizzard-floor.mp4');

      const world = buildKrampusWorld(THREE, scene, { friends, userGlobes });
      const wireVideo = (el, apply) => {
        if (!el) return;
        if (el.readyState >= 2) { try { apply(el); } catch {} return; }
        el.addEventListener('loadeddata', () => { try { apply(el); } catch {} }, { once: true });
      };
      for (const [key, el] of Object.entries(padVideoEls)) {
        wireVideo(el, (v) => world.setPadVideoTexture(key, v));
      }
      wireVideo(floorVideoEl, (v) => world.setFloorVideoTexture(v));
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
      for (const g of userGlobes) {
        const custom = g.custom || null;
        if (!custom || !custom.videoUrl) continue;
        const key = `user:${g.photoUrl}`;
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
      // Headless-probe hook (read-only, ?debug=1 only — never on for
      // real users): the probe reads the walker pose + look targets
      // so it can wait for the ease-back to converge and verify the
      // walk path, instead of guessing from wall-clock time at
      // whatever fps swiftshader manages.
      try {
        if (new URLSearchParams(window.location.search).get('debug') === '1') {
          window.__krampusDebug = {
            pose: () => ({ x: walker.pos.x, y: walker.pos.y, z: walker.pos.z, yaw: walker.yaw, pitch: walker.pitch }),
            look: () => ({ yawTarget: yawTargetRef.current, pitchTarget: pitchTargetRef.current, anchor: { ...lookAnchorRef.current }, recentering: recenterRef.current }),
            world: () => ({ arms: world.armLengths(), globes: world.globeTargets.length }),
          };
        }
      } catch { /* the hook is probe-only; never break the world */ }
      // A share link (?globe=empty-haters:5, or ?globe=user:<id> for an
      // ADD-orb globe) lands the viewer standing in front of that
      // globe, facing it — a bad link just spawns normally.
      let shareLanded = false;
      try {
        const param = new URLSearchParams(window.location.search).get('globe');
        const target = findGlobeTarget(world.globeTargets, param);
        if (target) {
          shareLanded = true;
          const pose = globeLandingPose(target, WALK_EYE);
          walker.pos.x = pose.x;
          walker.pos.y = pose.y;
          walker.pos.z = pose.z;
          walker.yaw = pose.yaw;
          walker.pitch = pose.pitch;
          setPadNotice(target.name
            ? `This is ${target.name}'s globe — tap it to step inside.`
            : 'This globe is waiting to be claimed — tap it to add your photo.');
        }
      } catch { /* a bad link just spawns normally */ }
      // Persistence restore held while the engine built (see the
      // adapter below); a share-link landing above wins over it.
      // syncLookToWalker right after moves the look targets too.
      if (!shareLanded && pendingPoseRef.current) {
        const pose = pendingPoseRef.current;
        walker.pos.x = pose.x; walker.pos.y = pose.y || 0; walker.pos.z = pose.z;
        walker.yaw = pose.yaw; walker.pitch = pose.pitch || 0;
      }
      pendingPoseRef.current = null;
      syncLookToWalker();
      const keys = createKeyInput();
      keys.attach();
      const padGuard = createFloorPadGuard();
      let navigating = false;

      // Photo textures load lazily, nearest first, a few per frame,
      // downscaled to 256 px — 364 full-size textures at once would
      // hammer a phone.
      const photoQueue = [];
      const photoDone = new Set();
      const queuePhoto = (key, url, set) => {
        const dedupe = `${set || 'photo'}:${key}`;
        if (photoDone.has(dedupe)) return;
        photoDone.add(dedupe);
        photoQueue.push({ key, url, set: set || 'photo' });
      };
      for (const f of friends) queuePhoto(`friends:${f.file}`, `/krampus/friends/${encodeURIComponent(f.file)}`, 'photo');
      for (const g of userGlobes) {
        queuePhoto(`user:${g.photoUrl}`, g.photoUrl, 'photo');
        // A backdrop image for the globe's custom background.
        if (g.custom && g.custom.globeBgImageUrl) queuePhoto(`user:${g.photoUrl}`, g.custom.globeBgImageUrl, 'backdrop');
      }
      // Table order is placement order (near end first), so the queue
      // already loads the nearest globes first — no sort needed.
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
            if (item.set === 'backdrop') world.setBackdropTexture(item.key, tex);
            else world.setPhotoTexture(item.key, tex);
          } catch { /* the globe keeps its placeholder disc */ }
          resolve();
        };
        img.onerror = () => {
          // A 429 from the live server's rate limiter (or a dropped
          // connection) is not a dead photo — one retry after 2 s,
          // by which time the limiter's window has usually cooled.
          // The globe keeps its placeholder disc only if both fail.
          if (!retried) {
            retried = true;
            setTimeout(() => { img.src = item.url; }, 2000);
          } else resolve();
        };
        img.src = item.url;
      });

      let rafId = 0;
      let lastT = performance.now();
      let lastWeather = 'calm';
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
        // Eased drag-look (the house law, MoonScene): while a drag
        // is easing back, decay the targets toward the drag-start
        // anchor; then ease the live angles toward the targets.
        // Movement follows the eased camera yaw.
        if (recenterRef.current) {
          const eased = recenterLookOffset(
            { yaw: lookOffsetFromHeading(yawTargetRef.current, lookAnchorRef.current.yaw), pitch: pitchTargetRef.current - lookAnchorRef.current.pitch },
            dt,
          );
          yawTargetRef.current = lookAnchorRef.current.yaw + eased.yaw;
          pitchTargetRef.current = lookAnchorRef.current.pitch + eased.pitch;
          if (Math.abs(eased.yaw) < 0.005 && Math.abs(eased.pitch) < 0.005) {
            yawTargetRef.current = lookAnchorRef.current.yaw;
            pitchTargetRef.current = lookAnchorRef.current.pitch;
            recenterRef.current = false;
          }
        }
        walker.yaw = dampLookAngle(walker.yaw, yawTargetRef.current, dt);
        walker.pitch = dampLookAngle(walker.pitch, pitchTargetRef.current, dt);
        // Only the colliders near the walker are resolved each frame.
        // Inside a globe the walker does not move at all (no gravity
        // snap back to the ground, no pad trips) — the camera stays
        // where the globe put it until EXIT restores the saved pose.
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

        const status = world.update(dt, t, walker.pos);
        if (status.weather !== lastWeather) {
          lastWeather = status.weather;
          setWeatherHint(status.weather);
        }

        // Floor pads: step on one and drop into that realm.
        // Not while inside a globe — the walker is up on a shelf,
        // and only EXIT brings them back to the ground.
        if (!navigating && !insideRef.current) {
          const pad = floorPadGuardShouldFire(padGuard, walker.pos.x, walker.pos.z, now);
          if (pad) {
            navigating = true;
            setPadNotice(`Dropping into ${pad.name}…`);
            setTimeout(() => router.push(pad.route), 600);
          }
        }

        // A few photo textures per frame from the lazy queue.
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
        window.removeEventListener('pointerdown', unmuteWorldVideos);
        document.removeEventListener('fullscreenchange', onFullscreenChange);
        keys.detach();
        contextGuard.dispose();
        try { for (const el of worldVideoEls) el.pause(); } catch {}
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
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  // Keep the look targets in step with a pose the world sets
  // directly (a share-link landing, entering or exiting a globe):
  // the targets are what the frame loop eases the camera toward,
  // so a pose set that only moved the walker would be undone by
  // the next frame. The anchor moves with the pose, so a later
  // drag eases back to the new pose, not the old one.
  const syncLookToWalker = () => {
    const walker = engineRef.current.walker;
    if (!walker) return;
    yawTargetRef.current = walker.yaw;
    pitchTargetRef.current = walker.pitch;
    lookAnchorRef.current = { yaw: walker.yaw, pitch: walker.pitch };
    recenterRef.current = false;
  };


  // Spawn persistence + return-to-base: resume where you left in
  // the halls; BASE is the landing. The engine builds async, so a
  // restore that arrives before the walker exists is held in
  // pendingPoseRef and applied at walker creation — unless a
  // share link lands the viewer at its globe, which wins. While
  // inside a globe the saved pose is the pre-inside pose (never
  // the shelf), and BASE stands down until EXIT.
  useWorldPersistence({
    key: 'krampus', route: '/krampus', label: 'Krampus landing',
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
      syncLookToWalker();
    },
  });

  const handlePointerDown = (e) => {
    lookDownRef.current = true;
    lastLookRef.current = { x: e.clientX, y: e.clientY };
    tapRef.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    // The drag-look anchor: the targets at drag start — the view
    // the ease-back returns to. A new drag cancels any ease-back
    // in flight.
    lookAnchorRef.current = { yaw: yawTargetRef.current, pitch: pitchTargetRef.current };
    recenterRef.current = false;
    lookMovedRef.current = false;
  };
  const handlePointerMove = (e) => {
    if (!lookDownRef.current || uiOpenRef.current) return;
    const dx = e.clientX - lastLookRef.current.x;
    const dy = e.clientY - lastLookRef.current.y;
    lastLookRef.current = { x: e.clientX, y: e.clientY };
    if (Math.abs(dx) + Math.abs(dy) > 0) {
      lookMovedRef.current = true;
      // Drag-look (the house eased law, MoonScene): the drag moves
      // TARGETS, the frame loop eases the live angles toward them.
      // Full swipe = 180°. THREE rig: drag right decreases yaw
      // (look right), drag up increases pitch (look up).
      const canvas = engineRef.current.canvas;
      const width = (canvas && canvas.clientWidth > 0) ? canvas.clientWidth : window.innerWidth;
      yawTargetRef.current -= lookTurnForDrag(dx, width);
      pitchTargetRef.current = Math.max(
        -LOOK_PITCH_MAX,
        Math.min(LOOK_PITCH_MAX, pitchTargetRef.current - lookTurnForDrag(dy, width)),
      );
    }
  };
  const handlePointerUp = (e) => {
    lookDownRef.current = false;
    // A real drag eases the view back to the drag-start anchor; a
    // tap never starts the ease-back (the tap-to-enter raycast
    // below still runs on the same release).
    if (lookMovedRef.current) recenterRef.current = true;
    // Tap-to-enter (Dec 2): a short tap on the canvas itself — not a
    // drag, not a tap on an orb, button or panel — raycasts for a
    // snow globe and steps inside it. EXIT restores the exact pose.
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
    // An empty globe is claimed, not entered (Dec 2 ~01:26): tapping
    // it opens the add-photo flow for THAT globe — the hall is fixed
    // to the globe's hall and the slot rides along to the register.
    if (globe.empty) {
      setClaimSlot({ hall: globe.hall, slot: globe.slot || globe.key });
      setAddHall(globe.hall);
      setAddMsg('');
      setAddOpen(true);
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
    syncLookToWalker();
    insideRef.current = true;
    const custom = globe.custom || null;
    setInsideGlobe({ key: globe.key, name: globe.name || '', hall: globe.hall, userId: globe.userId || null, custom });
    setPadNotice(globe.name
      ? `Inside ${globe.name}'s globe — tap EXIT to step back out.${custom && custom.noteText ? ' Tap 📜 to read the note.' : ''}`
      : 'Inside an empty globe — tap EXIT to step back out.');
    // Media on entering (Dec 2 ~02:00): the video speaks first —
    // it plays WITH audio, and the song waits for the replay orb.
    // With no video, the song plays once, then stops. No loop, ever.
    // (`engine` is the tap handler's, declared above.)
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
  };

  const exitGlobe = () => {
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
    syncLookToWalker();
    insideRef.current = false;
    setInsideGlobe(null);
    setPadNotice('');
    // The video and the song stop when you step out; the parchment
    // and the customizer close with the globe.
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

  // The customizer (owner only): seeded from the globe's current
  // customization, blank where the globe carries none.
  const openCustomizer = () => {
    if (!insideGlobe || !user || user.id !== insideGlobe.userId) return;
    const c = insideGlobe.custom || {};
    setCustomDraft({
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
      videoFile: null,
      songFile: null,
      noteBgImageFile: null,
      globeBgImageFile: null,
      removeVideo: false,
      removeSong: false,
      removeNoteBgImage: false,
      removeGlobeBgImage: false,
    });
    setCustomMsg('');
    setSpellSuggestions([]);
    setSpellMsg('');
    setCustomMinimized(false);
    setCustomOpen(true);
  };

  // The phone reports a file's length before upload (the video's
  // 30 s and the song's 3 min are client-declared — the server
  // cannot probe a file's duration).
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

  // One media file up through the signed URL (the keepsake pattern):
  // upload-url mints it, the phone PUTs straight to Storage.
  const uploadMediaFile = async (file, kind, token) => {
    const upRes = await fetch('/api/krampus/self-globe/upload-url', {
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
    if (customBusy || !customDraft || !insideGlobe) return;
    if (!user) { setCustomMsg('Sign in to customize your globe.'); return; }
    setCustomBusy(true);
    setCustomMsg('');
    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session ? session.data.session.access_token : null;
      if (!token) { setCustomMsg('Sign in to customize your globe.'); setCustomBusy(false); return; }
      const body = {
        noteText: customDraft.noteText,
        noteAlign: customDraft.noteAlign,
        noteFont: customDraft.noteFont,
        noteSize: customDraft.noteSize,
        noteBg: customDraft.noteBg,
        globeBg: customDraft.globeBg || null,
        removeVideo: !!customDraft.removeVideo,
        removeSong: !!customDraft.removeSong,
        removeNoteBgImage: !!customDraft.removeNoteBgImage,
        removeGlobeBgImage: !!customDraft.removeGlobeBgImage,
      };
      // The video: under 30 s, then up. The song: under 3 min, then up.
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
      const res = await fetch('/api/krampus/globe/customize', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Your globe could not be customized.');
      setCustomMsg('Saved — the world reloads to show it.');
      setTimeout(() => window.location.reload(), 1600);
    } catch (err) {
      setCustomMsg(err && err.message ? err.message : 'Something went wrong. Try again.');
    }
    setCustomBusy(false);
  };

  // Gemini spell-check, suggestions only: the buyer taps to accept
  // each one, or ignores it. Nothing is rewritten without the tap.
  const checkSpelling = async () => {
    if (spellBusy || !customDraft || !customDraft.noteText.trim()) return;
    if (!user) { setSpellMsg('Sign in to check spelling.'); return; }
    setSpellBusy(true);
    setSpellMsg('');
    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session ? session.data.session.access_token : null;
      if (!token) { setSpellMsg('Sign in to check spelling.'); setSpellBusy(false); return; }
      const res = await fetch('/api/krampus/globe/spellcheck', {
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
  // adjusts to the video behind them: while a video plays, the
  // outline is sampled from the video's current frame (bright
  // video → dark outline, dark video → pale outline). With no
  // video, the outline is picked from the parchment's own
  // background, so the letters never wash out. A tainted canvas
  // (cross-origin video) falls through to the parchment colour.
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

  const submitSelfGlobe = async () => {
    if (addBusy) return;
    if (!user) {
      setAddMsg('Sign in to add your globe.');
      return;
    }
    if (!isAddableHall(addHall)) {
      setAddMsg('Pick Friends or Foes.');
      return;
    }
    if (!addFile) {
      setAddMsg('Choose a photo first.');
      return;
    }
    setAddBusy(true);
    setAddMsg('');
    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session ? session.data.session.access_token : null;
      if (!token) {
        setAddMsg('Sign in to add your globe.');
        setAddBusy(false);
        return;
      }
      const upRes = await fetch('/api/krampus/self-globe/upload-url', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ contentType: addFile.type, sizeBytes: addFile.size }),
      });
      const upJson = await upRes.json().catch(() => ({}));
      if (!upRes.ok) throw new Error(upJson.error || 'The upload could not start.');
      // The photo goes straight from the phone to Storage (the keepsake
      // pattern) — never through Vercel's small request body.
      const put = await fetch(upJson.uploadUrl, {
        method: 'PUT',
        body: addFile,
        headers: { 'Content-Type': addFile.type },
      });
      if (!put.ok) throw new Error('The photo did not upload. Try again.');
      const regRes = await fetch('/api/krampus/self-globe/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          hall: addHall,
          path: upJson.path,
          publicUrl: upJson.publicUrl,
          ...(claimSlot ? { slot: claimSlot.slot } : {}),
        }),
      });
      const regJson = await regRes.json().catch(() => ({}));
      if (!regRes.ok) throw new Error(regJson.error || 'Your globe could not be placed.');
      setAddMsg(claimSlot
        ? `Your globe is claimed in the ${addHall === 'friends' ? 'Friends' : 'Foes'} arm — the world reloads to show it.`
        : `Your globe is in the ${addHall === 'friends' ? 'Friends' : 'Foes'} arm — the world reloads to show it.`);
      setTimeout(() => window.location.reload(), 1600);
    } catch (err) {
      setAddMsg(err && err.message ? err.message : 'Something went wrong. Try again.');
    }
    setAddBusy(false);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{ position: 'relative', width: '100vw', height: '100dvh', overflow: 'hidden', background: '#050914' }}
    >
      <div style={{ position: 'absolute', left: 14, top: 14, zIndex: 10 }}>
        <BackButton />
      </div>

      {/* World info block — fades 7 s after load; tap it to hide,
          tap its area to bring it back until tapped again. */}
      <div
        data-testid="world-info"
        role="button"
        aria-label={infoHidden ? 'Show Krampus info' : 'Hide Krampus info'}
        onClick={() => setInfoHidden((v) => !v)}
        style={{
          position: 'absolute', top: 12, left: 104, right: 84, zIndex: 9,
          textAlign: 'center', cursor: 'pointer', borderRadius: 14,
          padding: '8px 12px 10px', color: '#fff',
          backgroundImage: "linear-gradient(rgba(5,9,20,0.55), rgba(5,9,20,0.72)), url('/images/krampus/krampus-info-block.webp')",
          backgroundSize: 'cover', backgroundPosition: 'center',
          border: '1px solid rgba(255,217,122,0.45)',
          opacity: infoHidden ? 0 : 1,
          transition: 'opacity 600ms ease-out',
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: 4, color: '#ffd97a', textShadow: '0 2px 8px rgba(0,0,0,0.9)' }}>KRAMPUS</div>
        <div style={{ fontSize: 12, color: '#e8eefc', textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}>
          Hall of Friends · Hall of Foes — claim a snow globe, free
        </div>
        <div style={{ fontSize: 11, color: '#c8d2e8', marginTop: 2, textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}>
          {`Joystick to walk · drag to look · tap a globe to step inside · tap an empty globe to claim it · ${FLOOR_PAD_HINT}`}
        </div>
      </div>

      {/* Weather pill — only while a blizzard or a tornado is running. */}
      {weatherHint !== 'calm' && (
        <div role="status" style={{ position: 'absolute', left: '50%', top: 112, transform: 'translateX(-50%)', zIndex: 8, background: 'rgba(0,0,0,0.65)', border: '1px solid #c8102e', borderRadius: 999, padding: '7px 14px', fontSize: 12, letterSpacing: 1, color: '#ffd97a', whiteSpace: 'nowrap', pointerEvents: 'none' }}>
          {weatherHint === 'blizzard' ? 'BLIZZARD ROLLING THROUGH' : 'SNOW TORNADO'}
        </div>
      )}

      {/* Pad-travel notice. */}
      {padNotice && (
        <div role="status" style={{ position: 'absolute', left: '50%', top: 156, transform: 'translateX(-50%)', zIndex: 8, background: 'rgba(0,0,0,0.65)', border: '1px solid #ffd97a', borderRadius: 999, padding: '7px 14px', fontSize: 12, letterSpacing: 0.5, color: '#fff', whiteSpace: 'nowrap', pointerEvents: 'none' }}>
          {padNotice}
        </div>
      )}

      {/* Globe counts, small and plain, above the joystick (the
          joystick home is left:14/bottom:14 — never overlap it). */}
      {worldCounts && (
        <div style={{ position: 'absolute', left: 14, bottom: 'calc(152px + env(safe-area-inset-bottom))', zIndex: 8, background: 'rgba(0,0,0,0.55)', border: '1px solid rgba(255,217,122,0.5)', borderRadius: 999, padding: '6px 12px', fontSize: 11, letterSpacing: 1, color: '#ffd97a', pointerEvents: 'none' }}>
          {worldCounts.friends} FRIENDS · {worldCounts.emptyFoes + worldCounts.emptyFriends} WAITING · {worldCounts.userGlobes} ADDED
        </div>
      )}

      <ControlsCore
        world="krampus"
        accent="#c8102e"
        onMove={(x, y) => { joyRef.current = { x, y }; }}
        onJump={() => { jumpRef.current = true; }}
        hint={null}
        columnBottom={96}
        fullscreen={fullscreen}
        onToggleFullscreen={toggleFullscreen}
      >
        {/* ADD GLOBE orb — bottom-right at 168 px, clear of the
            site-wide Concourse orb's home (the Fortress precedent). */}
        <OrbButton
          accent="#c8102e"
          size={56}
          ariaLabel="Add yourself to a snow globe"
          onClick={() => { setClaimSlot(null); setAddMsg(''); setAddOpen(true); }}
          style={{ position: 'absolute', right: 14, bottom: 'calc(240px + env(safe-area-inset-bottom))', zIndex: 7, pointerEvents: 'auto' }}
        >
          <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>🎄</span>
          <OrbLabel>ADD</OrbLabel>
        </OrbButton>
        {/* EXIT orb — only while inside a globe (Dec 2): a plain
            circle orb that puts the walker back on the exact spot
            they were standing before entering. */}
        {insideGlobe && (
          <OrbButton
            accent="#c8102e"
            size={56}
            ariaLabel="Exit the snow globe"
            onClick={exitGlobe}
            style={{ position: 'absolute', right: 14, bottom: 'calc(312px + env(safe-area-inset-bottom))', zIndex: 7, pointerEvents: 'auto' }}
          >
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>🚪</span>
            <OrbLabel>EXIT</OrbLabel>
          </OrbButton>
        )}
        {/* PARCHMENT orb — only while inside a globe that carries a
            note (Dec 2 ~02:00): the base button that opens/closes
            the globe's attached parchment. */}
        {insideGlobe && insideGlobe.custom && insideGlobe.custom.noteText && (
          <OrbButton
            accent="#c8102e"
            size={56}
            ariaLabel="Read the note on this globe"
            onClick={() => setParchmentOpen((v) => !v)}
            style={{ position: 'absolute', right: 14, bottom: 'calc(384px + env(safe-area-inset-bottom))', zIndex: 7, pointerEvents: 'auto' }}
          >
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>📜</span>
            <OrbLabel>NOTE</OrbLabel>
          </OrbButton>
        )}
        {/* EDIT orb — only for the globe's owner: opens the
            customizer (note, look, video, song, spell-check). */}
        {insideGlobe && user && insideGlobe.userId && user.id === insideGlobe.userId && (
          <OrbButton
            accent="#c8102e"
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
            accent="#c8102e"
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

      {/* Self-add panel: one photo, either hall, one globe per user. */}
      {addOpen && (
        <div role="dialog" aria-label="Add yourself to a snow globe" style={{ position: 'absolute', inset: 0, zIndex: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(2,4,10,0.72)', padding: 16 }}>
          <div style={{ width: 'min(420px, 100%)', background: '#0d1526', border: '1px solid #c8102e', borderRadius: 16, padding: 20, color: '#fff' }}>
            <h2 style={{ margin: '0 0 6px', fontSize: 18 }}>{claimSlot ? 'Claim this empty globe' : 'Add yourself to a snow globe'}</h2>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: '#c8d2e8' }}>
              {claimSlot
                ? `This empty globe in the Hall of ${claimSlot.hall === 'friends' ? 'Friends' : 'Foes'} is yours to fill — your photo goes into it, with your name on the base, and it appears on your shelf too.`
                : 'One photo per user. Pick a hall and your globe joins it, with your name on the base.'}
            </p>
            {!claimSlot && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              {(['friends', 'haters']).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setAddHall(h)}
                  style={{ flex: 1, padding: '10px 0', borderRadius: 999, border: addHall === h ? '2px solid #ffd97a' : '2px solid #33415e', background: addHall === h ? '#c8102e' : 'transparent', color: '#fff', fontSize: 14, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', cursor: 'pointer' }}
                >
                  {h === 'friends' ? 'Friends' : 'Foes'}
                </button>
              ))}
            </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: 'none' }}
              onChange={(e) => setAddFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current && fileInputRef.current.click()}
              style={{ width: '100%', padding: '10px 0', borderRadius: 999, border: '1px solid #ffd97a', background: 'transparent', color: '#ffd97a', fontSize: 14, cursor: 'pointer', marginBottom: 14 }}
            >
              {addFile ? addFile.name : 'Choose a photo'}
            </button>
            <button
              type="button"
              onClick={submitSelfGlobe}
              disabled={addBusy}
              style={{ width: '100%', padding: '12px 0', borderRadius: 999, border: 'none', background: addBusy ? '#5a0e0e' : '#c8102e', color: '#fff', fontSize: 15, fontWeight: 800, letterSpacing: 1, cursor: addBusy ? 'wait' : 'pointer', marginBottom: 10 }}
            >
              {addBusy ? 'ADDING…' : claimSlot ? 'CLAIM THIS GLOBE' : 'ADD MY GLOBE'}
            </button>
            <button
              type="button"
              onClick={() => { setClaimSlot(null); setAddOpen(false); }}
              style={{ width: '100%', padding: '8px 0', border: 'none', background: 'transparent', color: '#c8d2e8', fontSize: 13, cursor: 'pointer' }}
            >
              Close
            </button>
            {addMsg && (
              <p role="status" style={{ margin: '12px 0 0', fontSize: 13, color: '#ffd97a', textAlign: 'center' }}>{addMsg}</p>
            )}
          </div>
        </div>
      )}

      {/* The parchment (Dec 2 ~02:00): the globe's note, ink on
          parchment. The letters are see-through with an outline
          that adjusts to the video behind them, so they stay
          readable over any background. The base button (📜)
          toggles it open and shut; the × closes it too. */}
      {parchmentOpen && insideGlobe && insideGlobe.custom && insideGlobe.custom.noteText && (
        <div role="dialog" aria-label={`Note on ${insideGlobe.name || 'this'} globe`} style={{ position: 'absolute', left: 16, right: 16, bottom: 'calc(96px + env(safe-area-inset-bottom))', zIndex: 21, maxHeight: '55dvh', overflow: 'auto', borderRadius: 16, border: '1px solid #c8102e', background: parchmentBgColor(insideGlobe.custom), padding: 18, boxShadow: '0 8px 32px rgba(0,0,0,0.6)' }}>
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
            color: 'transparent', WebkitTextFillColor: 'transparent',
            WebkitTextStroke: `1.2px ${parchmentOutline}`,
            textShadow: '0 0 6px rgba(0,0,0,0.25)',
          }}>
            {insideGlobe.custom.noteText}
          </p>
        </div>
      )}

      {/* The customizer, minimized to one orb (Dec 2 ~02:00): the
          globe's menus live inside an orb that is minimizable and
          expandable. Tap it to open the full customizer. */}
      {customOpen && customMinimized && (
        <OrbButton
          accent="#c8102e"
          size={56}
          ariaLabel="Open the globe customizer"
          onClick={() => setCustomMinimized(false)}
          style={{ position: 'absolute', right: 14, bottom: 'calc(528px + env(safe-area-inset-bottom))', zIndex: 22, pointerEvents: 'auto' }}
        >
          <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>✏️</span>
          <OrbLabel>EDIT</OrbLabel>
        </OrbButton>
      )}

      {/* The customizer (owner only): the note, the look, the video,
          the song, the spell-check — grouped by function, in one
          panel. Free: no price, no checkout, no paywall. */}
      {customOpen && !customMinimized && customDraft && (
        <div role="dialog" aria-label="Customize this globe" style={{ position: 'absolute', inset: 0, zIndex: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(2,4,10,0.72)', padding: 16 }}>
          <div style={{ width: 'min(440px, 100%)', maxHeight: '86dvh', overflow: 'auto', background: '#0d1526', border: '1px solid #c8102e', borderRadius: 16, padding: 20, color: '#fff' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>Customize your globe</h2>
              <span style={{ display: 'flex', gap: 4 }}>
                <button type="button" aria-label="Minimize the customizer" onClick={() => setCustomMinimized(true)} style={{ border: '1px solid #33415e', background: 'transparent', color: '#fff', borderRadius: 999, width: 30, height: 30, fontSize: 16, cursor: 'pointer', lineHeight: 1 }}>—</button>
                <button type="button" aria-label="Close the customizer" onClick={() => setCustomOpen(false)} style={{ border: '1px solid #33415e', background: 'transparent', color: '#fff', borderRadius: 999, width: 30, height: 30, fontSize: 16, cursor: 'pointer', lineHeight: 1 }}>×</button>
              </span>
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 12, color: '#c8d2e8' }}>Free — no charge, no checkout. Your globe, your words.</p>

            <h3 style={{ margin: '0 0 8px', fontSize: 12, letterSpacing: 2, color: '#ffd97a' }}>NOTE</h3>
            <textarea
              value={customDraft.noteText}
              onChange={(e) => setCustomDraft((d) => ({ ...d, noteText: e.target.value }))}
              placeholder="Write your note here — it drops down as ink on parchment."
              rows={4}
              style={{ width: '100%', boxSizing: 'border-box', padding: 10, borderRadius: 12, border: '1px solid #33415e', background: '#050914', color: '#fff', fontSize: 14, marginBottom: 8, resize: 'vertical' }}
            />
            <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              {NOTE_ALIGNMENTS.map((a) => (
                <button key={a} type="button" onClick={() => setCustomDraft((d) => ({ ...d, noteAlign: a }))}
                  style={{ flex: 1, padding: '8px 0', borderRadius: 999, border: customDraft.noteAlign === a ? '2px solid #ffd97a' : '2px solid #33415e', background: customDraft.noteAlign === a ? '#c8102e' : 'transparent', color: '#fff', fontSize: 12, fontWeight: 700, textTransform: 'capitalize', cursor: 'pointer' }}>
                  {a}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              {Object.entries(NOTE_FONTS).map(([key, f]) => (
                <button key={key} type="button" onClick={() => setCustomDraft((d) => ({ ...d, noteFont: key }))}
                  style={{ flex: 1, padding: '8px 0', borderRadius: 999, border: customDraft.noteFont === key ? '2px solid #ffd97a' : '2px solid #33415e', background: customDraft.noteFont === key ? '#c8102e' : 'transparent', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                  {f.label}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
              {Object.entries(NOTE_SIZES).map(([key, px]) => (
                <button key={key} type="button" onClick={() => setCustomDraft((d) => ({ ...d, noteSize: key }))}
                  style={{ flex: 1, padding: '8px 0', borderRadius: 999, border: customDraft.noteSize === key ? '2px solid #ffd97a' : '2px solid #33415e', background: customDraft.noteSize === key ? '#c8102e' : 'transparent', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                  {key === 's' ? 'Small' : key === 'm' ? 'Medium' : 'Large'}
                </button>
              ))}
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 12, color: '#c8d2e8' }}>Parchment: {Object.keys(PARCHMENT_BGS).map((key) => (
              <button key={key} type="button" aria-label={`Parchment ${key}`} onClick={() => setCustomDraft((d) => ({ ...d, noteBg: key }))}
                style={{ width: 26, height: 26, borderRadius: '50%', border: customDraft.noteBg === key ? '2px solid #ffd97a' : '2px solid #33415e', background: PARCHMENT_BGS[key], cursor: 'pointer', marginRight: 6, verticalAlign: 'middle' }} />
            ))}
              <input type="color" aria-label="Pick your own parchment colour" value={/^#[0-9a-fA-F]{6}$/.test(customDraft.noteBg) ? customDraft.noteBg : '#f7ecd2'} onChange={(e) => setCustomDraft((d) => ({ ...d, noteBg: e.target.value }))} style={{ width: 26, height: 26, border: 'none', background: 'transparent', cursor: 'pointer', verticalAlign: 'middle', padding: 0 }} />
            </p>

            <h3 style={{ margin: '0 0 8px', fontSize: 12, letterSpacing: 2, color: '#ffd97a' }}>LOOK</h3>
            <p style={{ margin: '0 0 8px', fontSize: 12, color: '#c8d2e8' }}>Backdrop behind your photo: {GLOBE_BG_PRESETS.map((hex) => (
              <button key={hex} type="button" aria-label={`Globe background ${hex}`} onClick={() => setCustomDraft((d) => ({ ...d, globeBg: hex }))}
                style={{ width: 26, height: 26, borderRadius: '50%', border: customDraft.globeBg === hex ? '2px solid #ffd97a' : '2px solid #33415e', background: hex, cursor: 'pointer', marginRight: 6, verticalAlign: 'middle' }} />
            ))}
              <input type="color" aria-label="Pick your own globe background colour" value={/^#[0-9a-fA-F]{6}$/.test(customDraft.globeBg) ? customDraft.globeBg : '#0a1226'} onChange={(e) => setCustomDraft((d) => ({ ...d, globeBg: e.target.value }))} style={{ width: 26, height: 26, border: 'none', background: 'transparent', cursor: 'pointer', verticalAlign: 'middle', padding: 0 }} />
              <button type="button" onClick={() => setCustomDraft((d) => ({ ...d, globeBg: '' }))} style={{ border: 'none', background: 'transparent', color: '#c8d2e8', fontSize: 12, cursor: 'pointer', textDecoration: 'underline', marginLeft: 6 }}>None</button>
            </p>
            <input ref={globeBgImageFileRef} type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }}
              onChange={(e) => setCustomDraft((d) => ({ ...d, globeBgImageFile: e.target.files && e.target.files[0] ? e.target.files[0] : null, removeGlobeBgImage: false }))} />
            <input ref={noteBgImageFileRef} type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }}
              onChange={(e) => setCustomDraft((d) => ({ ...d, noteBgImageFile: e.target.files && e.target.files[0] ? e.target.files[0] : null, removeNoteBgImage: false }))} />
            <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
              <button type="button" onClick={() => globeBgImageFileRef.current && globeBgImageFileRef.current.click()}
                style={{ flex: 1, padding: '8px 0', borderRadius: 999, border: '1px solid #ffd97a', background: 'transparent', color: '#ffd97a', fontSize: 12, cursor: 'pointer' }}>
                {customDraft.globeBgImageFile ? customDraft.globeBgImageFile.name : customDraft.globeBgImageUrl ? 'Backdrop image set — replace' : 'Backdrop image'}
              </button>
              <button type="button" onClick={() => noteBgImageFileRef.current && noteBgImageFileRef.current.click()}
                style={{ flex: 1, padding: '8px 0', borderRadius: 999, border: '1px solid #ffd97a', background: 'transparent', color: '#ffd97a', fontSize: 12, cursor: 'pointer' }}>
                {customDraft.noteBgImageFile ? customDraft.noteBgImageFile.name : customDraft.noteBgImageUrl ? 'Parchment image set — replace' : 'Parchment image'}
              </button>
            </div>
            {(customDraft.globeBgImageUrl || customDraft.noteBgImageUrl) && (
              <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
                {customDraft.globeBgImageUrl && (
                  <button type="button" onClick={() => setCustomDraft((d) => ({ ...d, removeGlobeBgImage: true, globeBgImageFile: null }))}
                    style={{ flex: 1, padding: '6px 0', border: 'none', background: 'transparent', color: '#c8d2e8', fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}>
                    {customDraft.removeGlobeBgImage ? 'Backdrop image will be removed ✓' : 'Remove backdrop image'}
                  </button>
                )}
                {customDraft.noteBgImageUrl && (
                  <button type="button" onClick={() => setCustomDraft((d) => ({ ...d, removeNoteBgImage: true, noteBgImageFile: null }))}
                    style={{ flex: 1, padding: '6px 0', border: 'none', background: 'transparent', color: '#c8d2e8', fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}>
                    {customDraft.removeNoteBgImage ? 'Parchment image will be removed ✓' : 'Remove parchment image'}
                  </button>
                )}
              </div>
            )}

            <h3 style={{ margin: '0 0 8px', fontSize: 12, letterSpacing: 2, color: '#ffd97a' }}>VIDEO</h3>
            <input ref={videoFileRef} type="file" accept="video/mp4" style={{ display: 'none' }}
              onChange={(e) => setCustomDraft((d) => ({ ...d, videoFile: e.target.files && e.target.files[0] ? e.target.files[0] : null, removeVideo: false }))} />
            <button type="button" onClick={() => videoFileRef.current && videoFileRef.current.click()}
              style={{ width: '100%', padding: '10px 0', borderRadius: 999, border: '1px solid #ffd97a', background: 'transparent', color: '#ffd97a', fontSize: 14, cursor: 'pointer', marginBottom: 6 }}>
              {customDraft.videoFile ? customDraft.videoFile.name : customDraft.videoUrl ? 'Video set — replace it' : 'Add a video'}
            </button>
            <p style={{ margin: '0 0 6px', fontSize: 12, color: '#c8d2e8' }}>One video, under 30 seconds and 720×720, MP4. It plays on the disc inside your globe.</p>
            {customDraft.videoUrl && (
              <button type="button" onClick={() => setCustomDraft((d) => ({ ...d, removeVideo: true, videoFile: null }))}
                style={{ border: 'none', background: 'transparent', color: '#c8d2e8', fontSize: 12, cursor: 'pointer', textDecoration: 'underline', marginBottom: 14 }}>
                {customDraft.removeVideo ? 'Video will be removed ✓' : 'Remove the video'}
              </button>
            )}

            <h3 style={{ margin: '14px 0 8px', fontSize: 12, letterSpacing: 2, color: '#ffd97a' }}>SONG</h3>
            <input ref={songFileRef} type="file" accept="audio/mpeg,audio/aac,audio/mp4" style={{ display: 'none' }}
              onChange={(e) => setCustomDraft((d) => ({ ...d, songFile: e.target.files && e.target.files[0] ? e.target.files[0] : null, removeSong: false }))} />
            <button type="button" onClick={() => songFileRef.current && songFileRef.current.click()}
              style={{ width: '100%', padding: '10px 0', borderRadius: 999, border: '1px solid #ffd97a', background: 'transparent', color: '#ffd97a', fontSize: 14, cursor: 'pointer', marginBottom: 6 }}>
              {customDraft.songFile ? customDraft.songFile.name : customDraft.songUrl ? 'Song set — replace it' : 'Add a song'}
            </button>
            <p style={{ margin: '0 0 6px', fontSize: 12, color: '#c8d2e8' }}>Your own recording — your voice, singing, playing an instrument. Under 5 MB and 3 minutes. No lifted chart songs. It plays once when someone opens your globe, then ends; they can replay it.</p>
            {customDraft.songUrl && (
              <button type="button" onClick={() => setCustomDraft((d) => ({ ...d, removeSong: true, songFile: null }))}
                style={{ border: 'none', background: 'transparent', color: '#c8d2e8', fontSize: 12, cursor: 'pointer', textDecoration: 'underline', marginBottom: 14 }}>
                {customDraft.removeSong ? 'Song will be removed ✓' : 'Remove the song'}
              </button>
            )}

            <h3 style={{ margin: '14px 0 8px', fontSize: 12, letterSpacing: 2, color: '#ffd97a' }}>SPELL-CHECK</h3>
            <button type="button" onClick={checkSpelling} disabled={spellBusy || !customDraft.noteText.trim()}
              style={{ width: '100%', padding: '10px 0', borderRadius: 999, border: '1px solid #ffd97a', background: 'transparent', color: '#ffd97a', fontSize: 14, cursor: spellBusy ? 'wait' : 'pointer', marginBottom: 8 }}>
              {spellBusy ? 'CHECKING…' : 'Check spelling'}
            </button>
            <p style={{ margin: '0 0 8px', fontSize: 12, color: '#c8d2e8' }}>Suggestions only — nothing is rewritten unless you tap Accept. Your words stay yours.</p>
            {spellMsg && (
              <p role="status" style={{ margin: '0 0 8px', fontSize: 13, color: '#ffd97a' }}>{spellMsg}</p>
            )}
            {spellSuggestions.map((sug, i) => (
              <div key={`${sug.original}-${i}`} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, fontSize: 13 }}>
                <span style={{ flex: 1 }}><s style={{ color: '#ff9a9a' }}>{sug.original}</s> → <b>{sug.suggestion}</b></span>
                <button type="button" onClick={() => { setCustomDraft((d) => ({ ...d, noteText: applySuggestion(d.noteText, sug) })); setSpellSuggestions((list) => list.filter((_, j) => j !== i)); }}
                  style={{ padding: '6px 12px', borderRadius: 999, border: 'none', background: '#c8102e', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>Accept</button>
                <button type="button" onClick={() => setSpellSuggestions((list) => list.filter((_, j) => j !== i))}
                  style={{ padding: '6px 12px', borderRadius: 999, border: '1px solid #33415e', background: 'transparent', color: '#c8d2e8', fontSize: 12, cursor: 'pointer' }}>Ignore</button>
              </div>
            ))}

            <button type="button" onClick={saveCustomization} disabled={customBusy}
              style={{ width: '100%', padding: '12px 0', borderRadius: 999, border: 'none', background: customBusy ? '#5a0e0e' : '#c8102e', color: '#fff', fontSize: 15, fontWeight: 800, letterSpacing: 1, cursor: customBusy ? 'wait' : 'pointer', marginTop: 14, marginBottom: 10 }}>
              {customBusy ? 'SAVING…' : 'SAVE MY GLOBE'}
            </button>
            <button type="button" onClick={() => setCustomOpen(false)}
              style={{ width: '100%', padding: '8px 0', border: 'none', background: 'transparent', color: '#c8d2e8', fontSize: 13, cursor: 'pointer' }}>
              Close
            </button>
            {customMsg && (
              <p role="status" style={{ margin: '12px 0 0', fontSize: 13, color: '#ffd97a', textAlign: 'center' }}>{customMsg}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
