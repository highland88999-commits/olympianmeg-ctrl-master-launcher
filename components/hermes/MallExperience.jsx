// components/hermes/MallExperience.jsx — the 3D Hermes mall shell.
//
// The /hermes directory rebuilt as a walkable 3D space (Merlin,
// Nov 28 ~02:55-02:58): the infinite concourse from
// components/mall/MallWorld.jsx, driven by the universal controls
// core — joystick bottom-left, drag to look, fullscreen orb at
// the very top right. Walking through a storefront doorway
// enters that business's CGI interior (NOT an iframe, NOT a new
// tab); walking through the interior's return arch brings you
// back to the storefront. A placeholder doorway opens the
// interior instead, its feature wall the claim panel — $2.00/year,
// the Hermes precedent, until Merlin rules otherwise. A claimed listing's showroom carries a portal
// on its BACK wall (Merlin, Nov 28 ~16:04): walk through it and
// the listing's injected link opens in a new tab — the link is
// where walking through a store takes you. Walking through is
// the ONLY way in (Merlin, Dec 4 ~23:26): the Visit-site button
// and the in-store pop-up menu are gone. Tapping the portal
// itself, or the feature wall, still reaches the same link as a
// tap fallback; placeholders get no portal.
//
// The paid directory below (DirectoryGrid + SubmitDrawer +
// OnlineMall) is untouched: the 3D mall is the way in, the
// directory is still the record. The DIRECTORY orb scrolls down
// to it; tapping the feature wall in an unclaimed store scrolls to the submit drawer.
'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as THREE from 'three';
import ControlsCore from '@/components/world/ControlsCore';
import { createCharacterDroneSwarm } from '@/lib/drones/character-drone-swarm-three'; // drones follow the character in world (Dec 23 2026)
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import { createWalker, stepWalker, applyLook } from '@/lib/world/walk-controls';
import { createKeyInput, attachDragLook } from '@/lib/world/walk-input';
import { buildMallWorld } from '@/components/mall/MallWorld';
import { isWithinReturnPortal } from '@/lib/fortress/return-portal';
import {
  MALL_MAGENTA,
  MALL_SPAWN,
  PORTAL_TRIGGER_R_M,
  PORTAL_COOLDOWN_S,
  INTERIOR_CELL,
  INTERIOR_HALF_W_M,
  INTERIOR_HALF_D_M,
  doorwayFor,
  storefrontColliders,
  infillsInWindow,
  infillColliders,
  returnPoseFor,
  interiorEntryPose,
  interiorReturnArch,
  interiorPortal,
  portalUrlFor,
  portalFireState,
} from '@/lib/mall/layout';

const MALL_ACCENT = MALL_MAGENTA;

function scrollToId(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function MallExperience({ listings = [] }) {
  const router = useRouter();
  const stageRef = useRef(null);
  const mountRef = useRef(null);
  const walkerRef = useRef(null);
  const joyRef = useRef({ x: 0, y: 0 });
  const worldRef = useRef(null);
  const returningRef = useRef(false);
  const liveRef = useRef([]);
  const cooldownsRef = useRef(new Map());
  const insideRef = useRef(null);
  const enteredAtRef = useRef(0);
  // Back-wall portal guard (layout.js portalFireState owns the
  // rules): armed while the walker stands outside the ring,
  // disarmed by a fire until they step back out, and the 5 s
  // re-fire guard still applies — one walk-through, one tab.
  const portalArmedRef = useRef(true);
  const portalFiredAtRef = useRef(0);
  const noticeTimerRef = useRef(null);
  // Spawn persistence + return-to-base (Merlin, Dec 11, 2026): the mall
  // remembers where you left; BASE returns to the concourse spawn.
  useWorldPersistence({
    key: 'hermes-mall', route: '/hermes', label: 'Hermes mall',
    base: { x: MALL_SPAWN.x, y: 0, z: MALL_SPAWN.z, yaw: MALL_SPAWN.yaw, pitch: 0 },
    getPose: () => {
      const w = walkerRef.current;
      return w ? { x: w.pos.x, y: w.pos.y || 0, z: w.pos.z, yaw: w.yaw, pitch: w.pitch || 0 }
        : { x: MALL_SPAWN.x, y: 0, z: MALL_SPAWN.z, yaw: MALL_SPAWN.yaw, pitch: 0 };
    },
    setPose: (pose) => {
      const w = walkerRef.current;
      if (!w) return;
      w.pos.x = pose.x; w.pos.z = pose.z; w.yaw = pose.yaw; w.pitch = pose.pitch || 0;
      insideRef.current = null;
    },
  });

  // Fullscreen BY DEFAULT (Merlin, Dec 5 ~18:26 — the Nov 24 dive
  // round's pattern, Jupiter 2 / Earth 2 / Earth 3 / Earth 4): the
  // mall mounts as the fixed inset-0 overlay, no tap needed. The
  // top-right orb + Escape still leave it, and the DIRECTORY orb
  // still exits fullscreen before scrolling down.
  const [fullscreen, setFullscreen] = useState(true);
  // Pinch-zoom is OFF by default (Merlin, Dec 5 ~18:26): the mall
  // stage takes no browser zoom gesture — the walker drags to look
  // and never fights a zoom. The ZOOM orb below turns it back on;
  // the choice is the user's, per visit.
  const [zoomEnabled, setZoomEnabled] = useState(false);
  const [notice, setNotice] = useState(null);

  const flashNotice = (text) => {
    setNotice(text);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(null), 4000);
  };

  // Escape drops out of fullscreen (the Mars 2 pattern).
  useEffect(() => {
    if (!fullscreen) return undefined;
    const down = (e) => { if (e.key === 'Escape') setFullscreen(false); };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [fullscreen]);

  useEffect(() => {
    document.title = 'Hermes Mall — Olympus';
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const mount = mountRef.current;
    if (!stage || !mount) return undefined;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, mount.clientWidth / Math.max(1, mount.clientHeight), 0.1, 900);
    camera.rotation.order = 'YXZ';
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    const world = buildMallWorld(THREE, scene, { listings });
    worldRef.current = world;

    const walker = createWalker({ x: MALL_SPAWN.x, z: MALL_SPAWN.z, yaw: MALL_SPAWN.yaw, pitch: 0 });
    const droneSwarm = createCharacterDroneSwarm();
    scene.add(droneSwarm.group); // drones follow the character in world
    walkerRef.current = walker;
    const keys = createKeyInput();
    keys.attach();

    const doorwayOpen = (n) => (cooldownsRef.current.get(n) || 0) <= Date.now();

    // The back-wall portal's way out (and the portal tap's and
    // wall tap's, below): the listing's injected link, opened in
    // a new tab — the directory's external-links rule. If the
    // browser blocks the tab (a walk-through fires from the frame
    // loop, not a tap), the notice says so and the taps still
    // reach the same link.
    const openSite = (storefront) => {
      const url = portalUrlFor(storefront);
      if (!url) return;
      window.open(url, '_blank', 'noopener');
      flashNotice(`Opening ${storefront.listing.root_domain || url} in a new tab — if nothing opened, tap the portal`);
    };

    const enter = (storefront) => {
      insideRef.current = storefront;
      enteredAtRef.current = Date.now();
      portalArmedRef.current = true;
      world.skinInterior(storefront);
      const pose = interiorEntryPose();
      walker.pos.x = pose.x;
      walker.pos.z = pose.z;
      walker.yaw = pose.yaw;
      walker.pitch = 0;
      flashNotice(storefront.placeholder
        ? 'This storefront is yours to claim'
        : `Welcome to ${storefront.name} — the portal at the back opens their site`);
    };

    const leave = () => {
      const storefront = insideRef.current;
      if (!storefront) return;
      insideRef.current = null;
      cooldownsRef.current.set(storefront.n, Date.now() + PORTAL_COOLDOWN_S * 1000);
      const pose = returnPoseFor(storefront);
      walker.pos.x = pose.x;
      walker.pos.z = pose.z;
      walker.yaw = pose.yaw;
      walker.pitch = 0;
      flashNotice('Back in the mall');
    };

    // Drag-look + tap-to-enter (the walk-through trigger is the
    // primary way in; tapping a doorway is the second way).
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const storefrontOf = (obj) => {
      let node = obj;
      while (node) {
        if (node.userData && node.userData.storefront) return node.userData.storefront;
        node = node.parent;
      }
      return null;
    };
    const onTap = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      // Inside a store, ONLY the interior targets are live: the
      // doorway discs 2 km away must never answer a tap through
      // the room's walls (the ray ignores untargeted walls).
      const targets = insideRef.current
        ? [world.interiorFeatureMesh, world.interiorReturnDisc, world.interiorPortalPanel].filter(Boolean)
        : [...world.doorwayMeshes()];
      const hits = raycaster.intersectObjects(targets, false);
      if (!hits.length) return;
      const hit = hits[0].object;
      if (insideRef.current) {
        if (hit === world.interiorReturnDisc) { leave(); return; }
        if (hit === world.interiorPortalPanel) { openSite(insideRef.current); return; }
        if (hit === world.interiorFeatureMesh) {
          const sf = insideRef.current;
          if (sf.placeholder) {
            setFullscreen(false);
            setTimeout(() => scrollToId('hermes-submit'), 60);
          } else {
            openSite(sf);
          }
          return;
        }
      }
      const storefront = storefrontOf(hit);
      if (storefront && doorwayOpen(storefront.n)) enter(storefront);
    };
    const detachDrag = attachDragLook(mount, {
      onLook: (dx, dy) => { if (walkerRef.current) applyLook(walkerRef.current, dx, dy); },
      onTap,
    });

    const onResize = () => {
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      camera.aspect = mount.clientWidth / Math.max(1, mount.clientHeight);
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    let visible = true;
    const io = new IntersectionObserver((entries) => {
      visible = entries.length > 0 && entries[0].isIntersecting;
    }, { threshold: 0.02 });
    io.observe(stage);

    let raf = 0;
    let cancelled = false;
    let last = performance.now();
    const frame = (now) => {
      if (cancelled) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (!visible) return;
      const w = walkerRef.current;
      if (!w) return;

      // Walk input: joystick + WASD/arrows.
      const fwd = (keys.state.fwd || 0) + joyRef.current.y;
      const strafe = (keys.state.strafe || 0) + joyRef.current.x;
      const inside = insideRef.current;
      let colliders = null;
      let bounds = null;
      if (inside) {
        // Inside the showroom: the room's walls contain the walker.
        bounds = {
          kind: 'box',
          max: { x: INTERIOR_CELL.x + INTERIOR_HALF_W_M - 0.6, z: INTERIOR_CELL.z + INTERIOR_HALF_D_M - 0.6 },
          min: { x: INTERIOR_CELL.x - INTERIOR_HALF_W_M + 0.6, z: INTERIOR_CELL.z - INTERIOR_HALF_D_M + 0.6 },
        };
      } else {
        // On the concourse: live storefront fronts are solid
        // except their (open) doorways; cooled-down doorways
        // carry their blocker until the re-fire guard clears.
        colliders = [];
        for (const sf of liveRef.current) {
          colliders.push(...storefrontColliders(sf, doorwayOpen(sf.n)));
        }
        // In-fill buildings (Dec 3): their front colliders, from the
        // same window the world streams them in — so the in-fill
        // frontage reads solid, like the storefronts'.
        for (const infill of infillsInWindow(w.pos.z)) {
          colliders.push(...infillColliders(infill));
        }
      }
      stepWalker(w, { fwd, strafe, sprint: keys.state.sprint, jump: false }, dt, {
        groundHeight: () => 0,
        colliders,
        bounds,
        speed: 10,
        snapY: true,
      });

      // The world streams around the walker and hands back the
      // live storefronts for the triggers below.
      const openSet = new Set(liveRef.current.filter((sf) => doorwayOpen(sf.n)).map((sf) => sf.n));
      const live = world.update(w.pos, openSet);
      liveRef.current = live;

      // Walk-through triggers (the sanctuary-portal pattern).
      const t = Date.now();
      if (!inside) {
        for (const sf of live) {
          if (!doorwayOpen(sf.n)) continue;
          const door = doorwayFor(sf);
          if (Math.hypot(w.pos.x - door.x, w.pos.z - door.z) < PORTAL_TRIGGER_R_M) {
            enter(sf);
            break;
          }
        }
        // The return portal: walk into the green FORTRESS portal at
        // the concourse start and travel back to the Fortress of
        // Solitude. Only on the concourse — never from inside a store.
        if (!returningRef.current && world.returnPortal
          && isWithinReturnPortal(w.pos.x, w.pos.z, world.returnPortal)) {
          returningRef.current = true;
          router.push('/fortress-of-solitude');
        }
      } else if (t - enteredAtRef.current > PORTAL_COOLDOWN_S * 1000) {
        const arch = interiorReturnArch();
        if (Math.hypot(w.pos.x - arch.x, w.pos.z - arch.z) < arch.r) leave();
        // Back-wall portal: walk into the ring and the listing's
        // link opens in a new tab. portalFireState is the whole
        // guard — one fire per entry into the ring, re-armed
        // only by stepping back out, 5 s between tabs at most.
        const sf = insideRef.current;
        if (sf && portalUrlFor(sf)) {
          const portal = interiorPortal();
          const inRing = Math.hypot(w.pos.x - portal.x, w.pos.z - portal.z) < portal.r;
          const res = portalFireState({
            armed: portalArmedRef.current,
            lastFiredAt: portalFiredAtRef.current,
            now: t,
            inside: inRing,
          });
          portalArmedRef.current = res.armed;
          if (res.fire) {
            portalFiredAtRef.current = t;
            openSite(sf);
          }
        }
      }

      // First-person camera: the eye is the walker.
      camera.position.set(w.pos.x, w.pos.y, w.pos.z);
      camera.rotation.set(w.pitch, w.yaw, 0);
      droneSwarm.update(dt, { x: walker.pos.x, y: walker.pos.y - 2.4, z: walker.pos.z, yaw: walker.yaw }); // pos rides at eye
renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      detachDrag();
      keys.detach();
      window.removeEventListener('resize', onResize);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      world.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
      worldRef.current = null;
      walkerRef.current = null;
      liveRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goDirectory = () => {
    setFullscreen(false);
    setTimeout(() => scrollToId('hermes-directory'), 60);
  };
  return (
    <div
      ref={stageRef}
      style={fullscreen
        ? { position: 'fixed', inset: 0, zIndex: 80, height: '100dvh', background: '#0a0618', touchAction: zoomEnabled ? 'auto' : 'none' }
        : { position: 'relative', width: '100%', height: '100dvh', overflow: 'hidden', background: '#0a0618', touchAction: zoomEnabled ? 'auto' : 'none' }}
    >
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />

      {/* Top bar: title left, Leave right under the fullscreen orb. */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 6, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', pointerEvents: 'none' }}>
        <div style={{ color: '#f8fafc', fontWeight: 800, fontSize: 18, letterSpacing: 2 }}>HERMES MALL</div>
        <OrbButton fn="leave" href="/" accent={MALL_ACCENT} ariaLabel="Leave" style={{ pointerEvents: 'auto', marginTop: 62 }}>
          <OrbLabel>LEAVE</OrbLabel>
        </OrbButton>
      </div>

      {/* Notice toast — under the hint pill, gone after 4 s. */}
      {notice && (
        <div role="status" style={{ position: 'absolute', left: '50%', top: 56, transform: 'translateX(-50%)', zIndex: 8, maxWidth: 'calc(100% - 32px)', textAlign: 'center', background: 'rgba(0,0,0,0.65)', border: `1px solid ${MALL_ACCENT}`, borderRadius: 999, padding: '7px 14px', fontSize: 12, letterSpacing: 0.5, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', pointerEvents: 'none' }}>
          {notice}
        </div>
      )}

      {/* Universal controls core: joystick to walk, drag to look,
          fullscreen orb top-right. No JUMP / FIRE / BACKPACK /
          merchant here — a mall has no combat and no merchant, so
          those slots stay off; nothing invented. */}
      <ControlsCore
        world="hermes"
        accent={MALL_ACCENT}
        onMove={(x, y) => { joyRef.current = { x, y }; }}
        hint="Joystick to walk · drag to look · walk through a doorway to enter a store"
      >
        {/* DIRECTORY orb — the paid directory below the 3D mall.
            Its label reads SHOPS: DIRECTORY (9 letters) overflows
            the 56 px orb and clips to "DIRECT" — caught on the
            headless screenshots at 390 + 320. The orb still opens
            the directory; the aria-label keeps the full words.
            Bottom 168, NOT the usual 80 px floor: the site-wide
            Concourse orb (fixed, z-58, default home bottom 96)
            covers the bottom-right slot and swallows taps meant
            for an orb there (the Fortress gravity-orb lesson).
            Bottom 168 clears it by 16 px. */}
        <OrbButton
          fn="map"
          accent={MALL_ACCENT}
          size={56}
          ariaLabel="Open the directory below"
          title="Directory"
          onPointerDown={goDirectory}
          style={{ position: 'absolute', right: 14, bottom: 'calc(168px + env(safe-area-inset-bottom))', zIndex: 7, pointerEvents: 'auto' }}
        >
          <OrbLabel>SHOPS</OrbLabel>
        </OrbButton>
        {/* ZOOM orb — the pinch-zoom toggle (Merlin, Dec 5 ~18:26).
            Plain circle orb (the law): filled accent = zoom on.
            Left, above the joystick (which ends 138 px up) — clear
            of it, of the SHOPS orb, and of every store name. */}
        <OrbButton
          accent={MALL_ACCENT}
          size={56}
          ariaLabel={zoomEnabled ? 'Turn zoom off' : 'Turn zoom on'}
          title="Zoom"
          active={zoomEnabled}
          aria-pressed={zoomEnabled}
          onClick={() => {
            flashNotice(zoomEnabled ? 'Zoom off' : 'Zoom on — pinch to zoom');
            setZoomEnabled((z) => !z);
          }}
          style={{ position: 'absolute', left: 14, bottom: 'calc(158px + env(safe-area-inset-bottom))', zIndex: 7, pointerEvents: 'auto' }}
        >
          <OrbLabel>ZOOM</OrbLabel>
        </OrbButton>
      </ControlsCore>

    </div>
  );
}
