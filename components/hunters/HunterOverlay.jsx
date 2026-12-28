'use client';
// components/hunters/HunterOverlay.jsx — the hunters arrive
// (Merlin, Dec 25 2026). Mounted once at the root so a hunt
// reaches the target in ANY realm:
//
//   - Ice Dragon PvP: a friend set the dragon on you at
//     /ice-dragon. This overlay polls the hunt, flies the
//     dragon through Olympus by the navigation law
//     (lib/hunters/navigation — home realm, Solar Hub, your
//     realm, re-routing live if you move), and when it arrives
//     it is physically on your screen: fight it off with the
//     FIGHT orb, DODGE its frost breath, or be caught and
//     carried to the Land of the Dead. Damage rides the
//     universal vitals pool, shield first.
//   - Sentinel dragons: at Omega Fury they now use the same
//     navigation anywhere. Realms whose own hosts run the kill
//     (tower, Blade Runner) and Hell itself stand down here so
//     the kill never lands twice; flee anywhere else and the
//     Sentinels fly after you, invulnerable as always, and the
//     kill sends you to the Lake of Fire.
//
// The canvas never blocks the realm underneath (pointer-events
// none); only the plain circle orbs take touches.
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { damagePlayer } from '@/lib/vitals/store';
import {
  ICE_DRAGON_HUNTER, SENTINEL_HUNTERS, ICE_DRAGON_HP,
  ICE_DRAGON_STRIKE_DAMAGE, ICE_DRAGON_STRIKE_EVERY_MS,
  ICE_DRAGON_TELEGRAPH_MS, PLAYER_HIT_DAMAGE,
  PLAYER_HIT_COOLDOWN_MS, createNavigation, stepNavigation,
  navigationProgress, currentLeg, realmLabel, routeSummary,
  normalizeRealmRoute, sentinelOverlayOwnsRealm,
} from '@/lib/hunters/navigation';
import {
  loadSoulControlState, saveSoulControlState, furyFor,
} from '@/lib/soul-control/population';
import { dispatchMurderDrones } from '@/lib/soul-control/dispatch';

const ORB_WRAP = '/textures/worlds-creatures-dark/ice-dragon-orbs.jpg';
const PANEL_WRAP = '/textures/worlds-creatures-dark/ice-dragon-panel.jpg';

async function sessionToken() {
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || null;
  } catch { return null; }
}

export default function HunterOverlay() {
  const pathname = normalizeRealmRoute(usePathname() || '/');
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  const [hunt, setHunt] = useState(null); // active ice hunt on me
  const [sentinel, setSentinel] = useState(false); // Omega Fury hunt
  const [banner, setBanner] = useState(null); // { title, detail, progress }
  const [dragonHp, setDragonHp] = useState(ICE_DRAGON_HP);
  const [telegraph, setTelegraph] = useState(false);
  const [message, setMessage] = useState('');
  const [frost, setFrost] = useState(0);

  const navRef = useRef(null);
  const navKeyRef = useRef('');
  const canvasRef = useRef(null);
  const phaseRef = useRef('travelling');
  const progressRef = useRef(0);
  const lungeRef = useRef(0);
  const recoilRef = useRef(0);
  const hpRef = useRef(ICE_DRAGON_HP);
  const nextStrikeRef = useRef(0);
  const dodgeUntilRef = useRef(0);
  const lastHitRef = useRef(0);
  const resolvedRef = useRef('');
  const sentinelStrikeAtRef = useRef(0);

  const kind = sentinel ? 'sentinel' : hunt ? 'ice' : null;
  const kindRef = useRef(null);
  kindRef.current = kind;

  // --- Poll for a hunt on me (any realm, root-mounted) ---
  useEffect(() => {
    let stopped = false;
    const poll = async () => {
      const token = await sessionToken();
      if (!token || stopped) return;
      try {
        const res = await fetch('/api/ice-dragon/hunt', {
          cache: 'no-store',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json().catch(() => ({}));
        const active = (data.hunts || []).find((h) => h.role === 'target' && h.active) || null;
        if (!stopped) setHunt((cur) => (cur?.id === active?.id ? cur : active));
      } catch { /* offline: next poll retries */ }
    };
    poll();
    const t = setInterval(poll, 5000);
    return () => { stopped = true; clearInterval(t); };
  }, []);

  // --- Omega Fury: the Sentinels use the same navigation ---
  useEffect(() => {
    const check = () => {
      try {
        const fury = furyFor(loadSoulControlState());
        setSentinel(Boolean(fury.active) && sentinelOverlayOwnsRealm(pathnameRef.current));
      } catch { setSentinel(false); }
    };
    check();
    const t = setInterval(check, 2000);
    return () => clearInterval(t);
  }, [pathname]);

  const resolveHunt = useCallback(async (outcome) => {
    if (!hunt || resolvedRef.current === hunt.id) return;
    resolvedRef.current = hunt.id;
    const token = await sessionToken();
    if (token) {
      try {
        await fetch('/api/ice-dragon/hunt', {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ hunt_id: hunt.id, outcome, realm: pathnameRef.current }),
        });
      } catch { /* result notification is best-effort; hunt expires server-side */ }
    }
    setHunt(null);
    navRef.current = null;
    navKeyRef.current = '';
  }, [hunt]);

  // --- Navigation + combat tick ---
  useEffect(() => {
    if (!kind) {
      setBanner(null);
      navRef.current = null;
      navKeyRef.current = '';
      return undefined;
    }
    const key = kind === 'sentinel' ? 'sentinel-fury' : `ice:${hunt.id}`;
    if (navKeyRef.current !== key) {
      navKeyRef.current = key;
      navRef.current = createNavigation({
        hunterId: kind === 'sentinel' ? SENTINEL_HUNTERS[0].id : ICE_DRAGON_HUNTER.id,
        fromRealm: kind === 'sentinel' ? '/' : (hunt.sender_realm || '/ice-dragon'),
        targetRealm: pathnameRef.current,
      });
      hpRef.current = ICE_DRAGON_HP;
      setDragonHp(ICE_DRAGON_HP);
      nextStrikeRef.current = 0;
      sentinelStrikeAtRef.current = 0;
      setMessage(kind === 'sentinel'
        ? 'Omega Fury — the Sentinel dragons have your scent.'
        : `${hunt.sender_name} set the Glacial Dragon on you.`);
    }
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.5, (now - last) / 1000);
      last = now;
      const stepped = stepNavigation(navRef.current, {
        targetRealm: pathnameRef.current, dt, now: Date.now(),
      });
      navRef.current = stepped.nav;
      const nav = stepped.nav;
      phaseRef.current = nav.phase;
      progressRef.current = navigationProgress(nav);
      if (stepped.event === 'target-moved') {
        setMessage(`You moved — ${kind === 'sentinel' ? 'the Sentinels re-route' : 'the dragon re-routes'} to ${realmLabel(pathnameRef.current)}.`);
        nextStrikeRef.current = 0;
        sentinelStrikeAtRef.current = 0;
      }
      if (stepped.event === 'arrived') {
        setMessage(kind === 'sentinel'
          ? 'The Sentinel dragons are here. They take no damage.'
          : 'The Glacial Dragon is here. Fight it off!');
        if (kind === 'ice') nextStrikeRef.current = Date.now() + ICE_DRAGON_STRIKE_EVERY_MS;
        if (kind === 'sentinel') sentinelStrikeAtRef.current = Date.now() + 4500;
      }
      const leg = currentLeg(nav);
      setBanner({
        title: kind === 'sentinel' ? 'SENTINEL DRAGONS HUNTING YOU' : 'THE GLACIAL DRAGON HUNTS YOU',
        detail: nav.phase === 'arrived'
          ? `Arrived in ${realmLabel(nav.targetRealm)}`
          : `${routeSummary(nav.legs)}${leg ? ` · flying to ${realmLabel(leg.to)}` : ''}`,
        progress: navigationProgress(nav),
      });

      if (nav.phase !== 'arrived') { setTelegraph(false); return; }

      if (kind === 'sentinel' && sentinelStrikeAtRef.current
        && Date.now() >= sentinelStrikeAtRef.current) {
        sentinelStrikeAtRef.current = 0;
        lungeRef.current = 1;
        setMessage('The Sentinels have you — to the Lake of Fire.');
        (async () => {
          try {
            const { recordSoulArrival } = await import('@/lib/land-of-the-dead/souls');
            recordSoulArrival({
              kind: 'user', name: 'Omega Fury poacher',
              origin: 'sentinel-dragon-navigation', diedAt: Date.now(),
            });
          } catch { /* ghost chain best-effort */ }
          const state = loadSoulControlState();
          const fury = furyFor(state);
          const { state: cleared, outcome } = await dispatchMurderDrones(state, {
            origin: 'sentinel-dragon-navigation',
            trippedAt: fury.trippedAt,
            killCount: fury.windowCount,
          });
          saveSoulControlState(cleared);
          setTimeout(() => window.location.assign(outcome.travelTo), 2200);
        })().catch(() => {});
        return;
      }

      if (kind === 'ice' && nextStrikeRef.current) {
        const until = nextStrikeRef.current - Date.now();
        setTelegraph(until <= ICE_DRAGON_TELEGRAPH_MS);
        if (until <= 0) {
          nextStrikeRef.current = Date.now() + ICE_DRAGON_STRIKE_EVERY_MS;
          lungeRef.current = 1;
          if (Date.now() <= dodgeUntilRef.current) {
            setMessage('You dodged the frost breath!');
          } else {
            // Heat-system death (hunter dragon): explicitly
            // tagged so the PvP 400 m respawn can never claim
            // this kill — the Land of the Dead travel below
            // stays exactly as it was.
            const verdict = damagePlayer(ICE_DRAGON_STRIKE_DAMAGE, {
              weaponClass: 'frost-breath', realm: pathnameRef.current,
              sourceKind: 'ice-dragon',
            });
            setFrost((f) => f + 1);
            if (verdict.dead) {
              setMessage('The dragon caught you — it carries you to the Land of the Dead.');
              resolveHunt('caught');
              setTimeout(() => window.location.assign('/land-of-the-dead'), 2400);
            } else {
              setMessage('Frost breath hits — shield and health take it. Dodge the next one!');
            }
          }
        }
      }
    };
    const t = setInterval(tick, 200);
    tick();
    return () => clearInterval(t);
  }, [kind, hunt, resolveHunt]);

  const fight = () => {
    if (kindRef.current !== 'ice' || phaseRef.current !== 'arrived') return;
    const now = Date.now();
    if (now - lastHitRef.current < PLAYER_HIT_COOLDOWN_MS) return;
    lastHitRef.current = now;
    recoilRef.current = 1;
    hpRef.current = Math.max(0, hpRef.current - PLAYER_HIT_DAMAGE);
    setDragonHp(hpRef.current);
    if (hpRef.current <= 0) {
      setMessage('You drove the Glacial Dragon off!');
      resolveHunt('defeated');
    } else {
      setMessage(`Hit! Dragon strength ${hpRef.current}/${ICE_DRAGON_HP}.`);
    }
  };

  const dodge = () => {
    if (phaseRef.current !== 'arrived') return;
    dodgeUntilRef.current = Date.now() + 1600;
    setMessage('Dodging — frost breath misses if it lands now.');
  };

  // --- The dragon on screen (three.js, transparent overlay) ---
  useEffect(() => {
    if (!kind || !canvasRef.current) return undefined;
    let disposed = false;
    let raf = 0;
    let renderer = null;
    const models = kind === 'sentinel'
      ? SENTINEL_HUNTERS.map((h) => h.model)
      : [ICE_DRAGON_HUNTER.model];
    (async () => {
      try {
        const THREE = await import('three');
        const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
          import('three/examples/jsm/loaders/GLTFLoader.js'),
          import('three/examples/jsm/libs/meshopt_decoder.module.js'),
        ]);
        if (disposed || !canvasRef.current) return;
        const canvas = canvasRef.current;
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
        camera.position.set(0, 0.6, 11);
        scene.add(new THREE.AmbientLight(0xbfd9ff, 1.4));
        const key = new THREE.DirectionalLight(kind === 'ice' ? 0xaef6ff : 0xffd9a0, 2.4);
        key.position.set(4, 6, 6);
        scene.add(key);
        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        const dragons = [];
        const fallback = () => {
          // A wrapped-ice silhouette so a failed model never
          // means an invisible hunter.
          const g = new THREE.Group();
          const mat = new THREE.MeshStandardMaterial({
            color: kind === 'ice' ? 0x9fe8ff : 0x8a4a2a, roughness: 0.4, metalness: 0.2,
          });
          const body = new THREE.Mesh(new THREE.ConeGeometry(0.7, 4.6, 8), mat);
          body.rotation.z = Math.PI / 2;
          g.add(body);
          for (const s of [-1, 1]) {
            const wing = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4.2, 4), mat);
            wing.position.set(0, 0.7, s * 1.8);
            wing.rotation.x = s * 1.1;
            g.add(wing);
          }
          return g;
        };
        await Promise.all(models.map(async (url, i) => {
          let obj = null;
          try {
            const gltf = await loader.loadAsync(url);
            obj = gltf.scene;
            const box = new THREE.Box3().setFromObject(obj);
            const size = box.getSize(new THREE.Vector3());
            const centre = box.getCenter(new THREE.Vector3());
            const scale = 6.4 / Math.max(size.x, size.y, size.z, 0.001);
            obj.scale.setScalar(scale);
            obj.position.sub(centre.multiplyScalar(scale));
            const wrap = new THREE.Group();
            wrap.add(obj);
            obj = wrap;
            if (kind === 'ice') {
              obj.traverse((node) => {
                if (node.isMesh && node.material) {
                  node.material = node.material.clone();
                  if (node.material.color) node.material.color.lerp(new THREE.Color(0x7fdcff), 0.45);
                  if ('emissive' in node.material) node.material.emissive = new THREE.Color(0x0a3a4a);
                }
              });
            }
          } catch { obj = fallback(); }
          obj.userData.offset = i;
          dragons.push(obj);
          scene.add(obj);
        }));
        if (disposed) return;
        const resize = () => {
          const w = window.innerWidth; const h = window.innerHeight;
          renderer.setSize(w, h, false);
          camera.aspect = w / Math.max(1, h);
          camera.updateProjectionMatrix();
        };
        resize();
        window.addEventListener('resize', resize);
        const started = performance.now();
        const frame = (now) => {
          if (disposed) return;
          const t = (now - started) / 1000;
          const arrived = phaseRef.current === 'arrived';
          const progress = progressRef.current;
          lungeRef.current = Math.max(0, lungeRef.current - 0.03);
          recoilRef.current = Math.max(0, recoilRef.current - 0.04);
          dragons.forEach((dragon, i) => {
            const phase = t * 0.55 + i * 2.1;
            if (!arrived) {
              // Crossing Olympus: a distant shape growing as the
              // route closes — far on early legs, near on arrival.
              const dist = 1 - progress;
              dragon.position.set(
                Math.sin(phase) * (3 + dist * 5),
                2.4 + Math.cos(t * 0.8 + i) * 0.5,
                -dist * 16,
              );
              dragon.rotation.y = Math.cos(phase) * 0.7;
            } else {
              const radius = 3.1 + i * 0.9;
              dragon.position.set(
                Math.sin(phase) * radius,
                1.15 + Math.sin(t * 1.6 + i * 1.7) * 0.45 + i * 0.55,
                Math.cos(phase) * 1.6 - lungeRef.current * 3.2 + recoilRef.current * 1.4,
              );
              dragon.rotation.y = phase + Math.PI / 2;
              dragon.rotation.z = Math.sin(t * 2.2 + i) * 0.16;
            }
            dragon.position.y += Math.sin(t * 7 + i * 2) * 0.06; // wingbeat bob
          });
          renderer.render(scene, camera);
          raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
        canvas.dataset.hunterCleanup = '1';
        canvas._hunterResize = resize;
      } catch { /* banner + orbs still carry the hunt honestly */ }
    })();
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      if (canvasRef.current?._hunterResize) {
        window.removeEventListener('resize', canvasRef.current._hunterResize);
      }
      if (renderer) renderer.dispose();
    };
  }, [kind]);

  if (!kind) return null;
  const arrived = banner && banner.progress >= 1;

  return (
    <div className="pointer-events-none fixed inset-0 z-[88]" aria-live="polite">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
      {frost > 0 && (
        <div
          key={frost}
          aria-hidden="true"
          className="absolute inset-0 animate-[hunter-frost_0.9s_ease-out_forwards]"
          style={{ background: 'radial-gradient(ellipse at center, transparent 35%, rgba(160,230,255,0.55) 100%)' }}
        />
      )}
      <style>{`@keyframes hunter-frost{0%{opacity:1}100%{opacity:0}}`}</style>

      {/* Hunt banner — top centre, clear of the corner orbs. */}
      <div
        className="absolute left-1/2 top-[max(4.75rem,env(safe-area-inset-top))] w-[min(24rem,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl border border-cyan-300/40 px-4 py-2.5 text-center shadow-[0_18px_50px_rgba(0,0,0,0.6)]"
        style={{
          backgroundImage: `linear-gradient(rgba(2,12,22,0.78), rgba(2,12,22,0.78)), url(${PANEL_WRAP})`,
          backgroundSize: 'cover',
        }}
      >
        <div className="text-[11px] font-black tracking-[0.22em] text-cyan-100">
          {banner?.title || 'A HUNTER IS COMING'}
        </div>
        <div className="mt-0.5 text-xs text-cyan-50/90">{banner?.detail || ''}</div>
        <div className="mx-auto mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-cyan-300 transition-[width] duration-200"
            style={{ width: `${Math.round((banner?.progress || 0) * 100)}%` }}
          />
        </div>
        {kind === 'ice' && arrived && (
          <div className="mt-1.5 text-[11px] font-bold tracking-widest text-cyan-100">
            DRAGON {dragonHp}/{ICE_DRAGON_HP}{telegraph ? ' · FROST BREATH COMING — DODGE!' : ''}
          </div>
        )}
        {message && <div className="mt-1 text-xs text-white/90">{message}</div>}
      </div>

      {/* Fight / dodge — plain circle orbs, bottom centre, clear
          of the joystick (bottom-left) and jump (bottom-right). */}
      {kind === 'ice' && arrived && (
        <div className="pointer-events-auto absolute bottom-[17%] left-1/2 flex -translate-x-1/2 gap-4">
          <button
            type="button"
            onClick={fight}
            className="flex h-16 w-16 items-center justify-center rounded-full border border-cyan-200/70 text-[11px] font-black tracking-widest text-white shadow-[0_10px_30px_rgba(0,0,0,0.55)]"
            style={{
              backgroundImage: `linear-gradient(rgba(4,40,60,0.45), rgba(4,40,60,0.45)), url(${ORB_WRAP})`,
              backgroundSize: 'cover', touchAction: 'manipulation',
            }}
          >
            FIGHT
          </button>
          <button
            type="button"
            onClick={dodge}
            className={`flex h-16 w-16 items-center justify-center rounded-full border text-[11px] font-black tracking-widest text-white shadow-[0_10px_30px_rgba(0,0,0,0.55)] ${telegraph ? 'border-amber-200' : 'border-cyan-200/70'}`}
            style={{
              backgroundImage: `linear-gradient(rgba(4,40,60,0.45), rgba(4,40,60,0.45)), url(${ORB_WRAP})`,
              backgroundSize: 'cover', touchAction: 'manipulation',
            }}
          >
            DODGE
          </button>
        </div>
      )}
    </div>
  );
}
