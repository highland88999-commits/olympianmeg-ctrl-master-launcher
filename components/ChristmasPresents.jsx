'use client';

// components/ChristmasPresents.jsx
//
// Twenty claimable Christmas presents (Merlin, Nov 27, 2026): one
// per user, 1 aether each, server-enforced. Twenty small gift boxes
// ring the tree base — OUTSIDE the tree's hit-proxy sphere, so each
// one is tappable (the layout helper proves the clearance). Tap one
// -> POST /api/seasonal/christmas-present/claim; a claimed present
// dims and goes untappable. Signed-out -> a sign-in toast, no fake
// credit. The aether credit itself is server-side only.
//
// AUTH (Merlin, Nov 28, 2026 — the pill bug): both seasonal routes
// authenticate through getUserFromRequest, which reads ONLY
// `Authorization: Bearer <supabase access_token>`. This component
// used to send NO token, so the claim 401d for EVERY user and the
// gold pill "Sign in to collect your present" fired on every tap,
// signed in or not. Now both calls read the session from the same
// supabase singleton the hub uses (supabase.auth.getSession()) and
// send the Bearer token; a user with no session gets the sign-in
// toast WITHOUT a server call, and the tap never shows a signed-out
// state while the session is still settling.
//
// LIGHT (Merlin, Nov 28, 2026 — "it's a little dark"): each present
// is its own light source — the wrapping glows (emissive) and a gold
// halo sprite hangs over it — so its details read in the dark of
// space. No real point light per present (20 point lights would cost
// a phone its frame budget). Claimed presents stay dim.
//
// The tree's own decorative presents (lib/seasonal/tree.js
// buildPresents) are untouched — these are the claimable set, and
// they wear the same colours and gold ribbon.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { supabase } from '@/lib/supabase';
import { christmasPresentLayout, PRESENT_RIBBON_COLOR, PRESENT_GLOW, presentGlowParams } from '@/lib/seasonal/hub-christmas-fx';
import { texturePath } from '@/lib/textures/catalog';
import { presentAuthHeaders, presentDeniedMessage, presentSignInMessage } from '@/lib/seasonal/present-auth';
import { EARTH_CENTER, EARTH_RADIUS } from '@/lib/god-orbits';
import { treeSwapPlacement } from '@/lib/seasonal/tree';
import { seasonToast } from './SeasonalDecor';
import { registerGlowMaterial } from '@/lib/glow-distance';

export default function ChristmasPresents({ built }) {
  const [claimed, setClaimed] = useState(() => new Set());
  const [claiming, setClaiming] = useState(null);
  const pressRef = useRef(null);
  const groupRef = useRef(null);
  // Hub graphics (Dec 8, 2026): the present wraps — one near-white box
  // graphic (tinted per present colour), a gold ribbon and a gold bow.
  // Loaded with a TextureLoader (this sits OUTSIDE the Suspense
  // boundary in HomeScene, via SeasonalDecor); plain colours until
  // they land. The box/ribbon/bow are light sources — map AND
  // emissiveMap, keeping the per-present glow params.
  const [presentTex, setPresentTex] = useState({ box: null, ribbon: null, bow: null });
  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    const loaded = {};
    const loadOne = (key, catalogId) => {
      const url = texturePath(catalogId);
      if (!url) return;
      const tex = loader.load(url, () => {
        if (!cancelled) setPresentTex((prev) => ({ ...prev, [key]: tex }));
      });
      tex.wrapS = THREE.MirroredRepeatWrapping;
      tex.wrapT = THREE.MirroredRepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      loaded[key] = tex;
    };
    loadOne('box', 'present-box');
    loadOne('ribbon', 'present-ribbon');
    loadOne('bow', 'present-bow');
    return () => {
      cancelled = true;
      Object.values(loaded).forEach((tex) => tex.dispose());
    };
  }, []);

  // The hub's session signal (same supabase singleton app/page.jsx
  // reads): resolves the stored session before any auth decision, so
  // a signed-in user never sees a signed-out state while it settles.
  const getToken = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      return session?.access_token || null;
    } catch {
      return null;
    }
  }, []);

  // Gold halo texture for each present's glow, made once.
  const haloTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,220,150,1)');
    grad.addColorStop(1, 'rgba(255,180,80,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);

  // Which presents this user already collected (server truth).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const headers = presentAuthHeaders(session);
        if (!headers.Authorization || cancelled) return;
        const res = await fetch('/api/seasonal/christmas-presents', { headers });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data.claimed)) setClaimed(new Set(data.claimed));
      } catch {
        // Offline: presents stay tappable; the claim reports the miss.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const { layout, scale } = useMemo(() => {
    const swap = built && built.swap ? built.swap : treeSwapPlacement(EARTH_CENTER, EARTH_RADIUS);
    return {
      scale: swap.scale,
      layout: christmasPresentLayout({
        earthCenter: EARTH_CENTER,
        earthRadius: EARTH_RADIUS,
        scale: swap.scale,
        hitRadius: swap.hitRadius,
        baseY: swap.position ? swap.position[1] : null,
      }),
    };
  }, [built]);

  // GLOW RULE (Merlin, Dec 8): each present's wrapping, ribbon and
  // bow brighten with distance, up to the one unified maximum —
  // anchored to that present's own mesh, so a present across the
  // hub reads by its own distance. Claimed presents keep their
  // 0.35 transparency and dimmer halo, so the claimed state still
  // reads; only the emissive now matches the rest.
  useEffect(() => {
    const group = groupRef.current;
    if (!group) return undefined;
    const mats = new Map();
    group.traverse((o) => {
      const list = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of list) {
        if (m && m.emissiveIntensity !== undefined && !mats.has(m)) mats.set(m, o);
      }
    });
    const offs = [...mats.entries()].map(([m, o]) => registerGlowMaterial(m, o));
    return () => { offs.forEach((off) => off()); };
  }, [layout]);

  const claim = useCallback(
    async (id) => {
      if (claimed.has(id) || claiming) return;
      setClaiming(id);
      try {
        const token = await getToken();
        if (!token) {
          // Signed out: the sign-in toast, no server call, no fake 401.
          seasonToast(presentSignInMessage());
          return;
        }
        const res = await fetch('/api/seasonal/christmas-present/claim', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ presentId: id }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
          // A token was sent and rejected (expired/revoked) — say so,
          // never the economy route's gold wording.
          seasonToast(presentDeniedMessage(data.error));
          return;
        }
        if (res.status === 503 && data.setupRequired) {
          seasonToast('Presents open soon — the gift list is still being wrapped');
          return;
        }
        if (!res.ok) {
          seasonToast(data.error || 'That present would not open — try again');
          return;
        }
        setClaimed((prev) => new Set(prev).add(id));
        if (data.credited) seasonToast('+1 aether — Merry Christmas!');
      } catch {
        seasonToast('No connection — your present is still waiting');
      } finally {
        setClaiming(null);
      }
    },
    [claimed, claiming, getToken]
  );

  return (
    <group ref={groupRef}>
      {layout.map((p) => {
        const s = p.size * scale;
        const h = s * 0.8;
        const isClaimed = claimed.has(p.id);
        const isClaiming = claiming === p.id;
        const glow = presentGlowParams(isClaimed);
        return (
          <group
            key={p.id}
            position={p.position}
            rotation={[0, p.rotationY, 0]}
            scale={isClaimed ? 0.85 : 1}
          >
            {/* Each present is its own light source: emissive wrapping
                + a gold halo sprite, so its details read in the dark.
                No real point light per present — a phone's frame
                budget can't carry twenty of them. */}
            <sprite position={[0, h * 0.6, 0]} scale={[s * PRESENT_GLOW.haloScale, s * PRESENT_GLOW.haloScale, 1]}>
              <spriteMaterial
                map={haloTex}
                color="#ffc873"
                transparent
                opacity={glow.haloOpacity}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>
            <mesh>
              <boxGeometry args={[s, h, s]} />
              <meshStandardMaterial
                map={presentTex.box || undefined}
                emissiveMap={presentTex.box || undefined}
                color={p.color}
                emissive={p.color}
                emissiveIntensity={glow.emissiveIntensity}
                roughness={0.6}
                transparent={isClaimed}
                opacity={isClaimed ? 0.35 : 1}
              />
            </mesh>
            {/* Gold ribbon crossing over the top, and a bow. */}
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[s * 0.14, h * 1.02, s * 1.02]} />
              <meshStandardMaterial
                map={presentTex.ribbon || undefined}
                emissiveMap={presentTex.ribbon || undefined}
                color={PRESENT_RIBBON_COLOR}
                emissive={PRESENT_RIBBON_COLOR}
                emissiveIntensity={glow.ribbonEmissiveIntensity}
                metalness={0.6}
                roughness={0.35}
                transparent={isClaimed}
                opacity={isClaimed ? 0.35 : 1}
              />
            </mesh>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[s * 1.02, h * 1.02, s * 0.14]} />
              <meshStandardMaterial
                map={presentTex.ribbon || undefined}
                emissiveMap={presentTex.ribbon || undefined}
                color={PRESENT_RIBBON_COLOR}
                emissive={PRESENT_RIBBON_COLOR}
                emissiveIntensity={glow.ribbonEmissiveIntensity}
                metalness={0.6}
                roughness={0.35}
                transparent={isClaimed}
                opacity={isClaimed ? 0.35 : 1}
              />
            </mesh>
            <mesh position={[0, h / 2 + s * 0.1, 0]}>
              <sphereGeometry args={[s * 0.16, 12, 12]} />
              <meshStandardMaterial
                map={presentTex.bow || undefined}
                emissiveMap={presentTex.bow || undefined}
                color={PRESENT_RIBBON_COLOR}
                emissive={PRESENT_RIBBON_COLOR}
                emissiveIntensity={glow.ribbonEmissiveIntensity}
                metalness={0.7}
                roughness={0.3}
                transparent={isClaimed}
                opacity={isClaimed ? 0.35 : 1}
              />
            </mesh>
            {/* Fat invisible hit target (opacity 0, NOT visible=false —
                r3f skips invisible objects in raycasts). Tap, not drag:
                ignore releases more than 8px from the press point, the
                same guard the tree uses. stopPropagation so the tap
                does not also open the Earth menu behind it. */}
            {!isClaimed && (
              <mesh
                onPointerDown={(e) => {
                  pressRef.current = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY };
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  const press = pressRef.current;
                  const ne = e.nativeEvent;
                  if (press && ne && Math.max(Math.abs(ne.clientX - press.x), Math.abs(ne.clientY - press.y)) > 8) return;
                  if (!isClaiming) claim(p.id);
                }}
              >
                <sphereGeometry args={[s * 0.95, 8, 8]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}
