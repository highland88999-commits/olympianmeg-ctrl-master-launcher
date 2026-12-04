// components/hermes/MallExperience.jsx — the 3D Hermes mall shell.
//
// The /hermes directory rebuilt as a walkable 3D space (Merlin,
// Nov 28 ~02:55-02:58): the infinite concourse from
// components/mall/MallWorld.jsx, driven by the universal controls
// core — joystick bottom-left, drag to look, fullscreen orb at
// the very top right. Walking through a storefront doorway
// enters that business's CGI interior (NOT an iframe, NOT a new
// tab); walking through the interior's return arch brings you
// back to the storefront. A placeholder doorway opens the claim
// panel instead — $2.00/year, the Hermes precedent, until Merlin
// rules otherwise. A claimed listing's showroom carries a portal
// on its BACK wall (Merlin, Nov 28 ~16:04): walk through it and
// the listing's injected link opens in a new tab — the link is
// where walking through a store takes you. The Visit-site
// button and the wall tap stay as the fallback way to reach the
// same link; placeholders get no portal.
//
// The paid directory below (DirectoryGrid + SubmitDrawer +
// OnlineMall) is untouched: the 3D mall is the way in, the
// directory is still the record. The DIRECTORY orb scrolls down
// to it; the claim button scrolls to the submit drawer.
'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as THREE from 'three';
import ControlsCore from '@/components/world/ControlsCore';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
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
import { LISTING_TERMS, CATEGORIES } from '@/lib/hermes/listings';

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
  // The leave() below lives inside the mount effect; the panel
  // (rendered outside it) reaches it through this ref.
  const leaveRef = useRef(() => {});

  const [entered, setEntered] = useState(null);
  const [fullscreen, setFullscreen] = useState(false);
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
    walkerRef.current = walker;
    const keys = createKeyInput();
    keys.attach();

    const doorwayOpen = (n) => (cooldownsRef.current.get(n) || 0) <= Date.now();

    // The back-wall portal's way out (and the Visit-site
    // button's and wall tap's, below): the listing's injected
    // link, opened in a new tab — the directory's external-
    // links rule. If the browser blocks the tab (a walk-through
    // fires from the frame loop, not a tap), the notice says so
    // and the button/tap still reach the same link.
    const openSite = (storefront) => {
      const url = portalUrlFor(storefront);
      if (!url) return;
      window.open(url, '_blank', 'noopener');
      flashNotice(`Opening ${storefront.listing.root_domain || url} in a new tab — if nothing opened, tap Visit site`);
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
      setEntered(storefront);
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
      setEntered(null);
      flashNotice('Back in the mall');
    };
    // The Leave-store button and the return-arch tap both call
    // this same leave(); keep a ref so the panel (rendered
    // outside this effect) can reach it.
    leaveRef.current = leave;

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
        ? [world.interiorFeatureMesh, world.interiorReturnDisc, world.interiorPortalDisc].filter(Boolean)
        : [...world.doorwayMeshes()];
      const hits = raycaster.intersectObjects(targets, false);
      if (!hits.length) return;
      const hit = hits[0].object;
      if (insideRef.current) {
        if (hit === world.interiorReturnDisc) { leave(); return; }
        if (hit === world.interiorPortalDisc) { openSite(insideRef.current); return; }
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
  const goSubmit = () => {
    setFullscreen(false);
    setTimeout(() => scrollToId('hermes-submit'), 60);
  };

  return (
    <div
      ref={stageRef}
      style={fullscreen
        ? { position: 'fixed', inset: 0, zIndex: 80, height: '100dvh', background: '#0a0618' }
        : { position: 'relative', width: '100%', height: '100dvh', overflow: 'hidden', background: '#0a0618' }}
    >
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />
      <style>{`.hub-btn { transition: transform 120ms ease, opacity 120ms ease; } .hub-btn:active { transform: scale(0.94); opacity: 0.8; }`}</style>

      {/* Top bar: title left, Leave right under the fullscreen orb. */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 6, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', pointerEvents: 'none' }}>
        <div style={{ color: '#f8fafc', fontWeight: 800, fontSize: 18, letterSpacing: 2 }}>HERMES MALL</div>
        <a href="/" style={{ color: '#94a3b8', fontSize: 13, textDecoration: 'none', pointerEvents: 'auto', marginTop: 62 }}>✕ Leave</a>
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
        fullscreen={fullscreen}
        onToggleFullscreen={() => setFullscreen((f) => !f)}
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
      </ControlsCore>

      {/* Inside a store: the business panel. Walking still works
          — the panel is a sheet, not a freeze — so the walker can
          reach the return arch; Leave store is the easy way out.
          Bottom 236 clears the DIRECTORY orb (bottom 168..224)
          by 12 px and the joystick row below it — no overlap. */}
      {entered && (
        <div role="dialog" aria-label={entered.placeholder ? 'Unclaimed storefront' : entered.name}
          style={{ position: 'absolute', left: '50%', bottom: 'calc(236px + env(safe-area-inset-bottom))', transform: 'translateX(-50%)', zIndex: 9, width: 'min(340px, calc(100% - 24px))', background: 'rgba(10, 6, 24, 0.92)', border: `1px solid ${MALL_ACCENT}`, borderRadius: 16, padding: '14px 16px', color: '#fff', pointerEvents: 'auto' }}>
          <div style={{ fontSize: 17, fontWeight: 800, letterSpacing: 0.5 }}>{entered.name}</div>
          <div style={{ fontSize: 12, color: entered.placeholder ? MALL_ACCENT : (entered.accent || '#00e5ff'), marginTop: 4 }}>
            {entered.placeholder
              ? `Unclaimed storefront — ${LISTING_TERMS.feeDisplay} / year`
              : (CATEGORIES[entered.listing.category] || entered.listing.category || '')}
          </div>
          {!entered.placeholder && entered.listing && (
            <div style={{ fontSize: 12, color: '#b8b0cc', marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {entered.listing.root_domain || entered.listing.url}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            {entered.placeholder ? (
              <button type="button" className="hub-btn" onClick={goSubmit}
                style={{ flex: 1, background: MALL_ACCENT, color: '#0a0618', border: 'none', borderRadius: 999, padding: '10px 12px', fontSize: 13, fontWeight: 800, cursor: 'pointer' }}>
                Claim — {LISTING_TERMS.feeDisplay} / year
              </button>
            ) : (
              <a href={entered.listing.url} target="_blank" rel="noopener noreferrer" className="hub-btn"
                style={{ flex: 1, background: MALL_ACCENT, color: '#0a0618', borderRadius: 999, padding: '10px 12px', fontSize: 13, fontWeight: 800, textAlign: 'center', textDecoration: 'none' }}>
                Visit site ↗
              </a>
            )}
            <button type="button" className="hub-btn" onClick={() => leaveRef.current()}
              style={{ background: 'rgba(255,255,255,0.08)', color: '#fff', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 999, padding: '10px 14px', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
              Leave store
            </button>
          </div>
          <div style={{ fontSize: 11, color: '#8b849e', marginTop: 10, textAlign: 'center' }}>
            {entered.placeholder
              ? 'Or walk through the magenta arch to step back out'
              : 'Walk through the portal at the back to visit their site — or the magenta arch to step back out'}
          </div>
        </div>
      )}
    </div>
  );
}
