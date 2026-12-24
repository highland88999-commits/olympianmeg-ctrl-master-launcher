// Streetball — static 3D scene: court, markings, two hoops, arena,
// spot markers. Merlin, Dec 23 2026: wrapped epic — every surface
// wears a catalog wrap mirrored in every edge (lib/basketball/
// wraps.js); the CGI hardwood / crowd / net maps stay. Sky dome,
// floodlight rigs, hero banners and a live jumbotron make it a
// full 3D arena world, not a boxed court.
'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  COURT_W,
  COURT_L,
  RIM_Y,
  RIM_R,
  RIM_TUBE,
  RIM_Z,
  BOARD_Z,
  BOARD_W,
  BOARD_BOTTOM,
  BOARD_TOP,
} from '@/lib/basketball/constants';
import { cachedMaps, woodMaps, crowdMaps, netTexture } from '@/lib/sports/cgi.js';
import { BASKETBALL_WRAPS as W, loadBasketballWrap, wrapProps } from '@/lib/basketball/wraps';

const LINE_Y = 0.02;
const LINE_COLOR = '#d7f9ff';

// A flat glowing strip between two court points — court-line wrap
// tinted cyan, emissive map so the wrap itself glows.
function Strip({ ax, az, bx, bz, width = 0.12, color = LINE_COLOR, y = LINE_Y }) {
  const dx = bx - ax;
  const dz = bz - az;
  const len = Math.hypot(dx, dz);
  const rotY = Math.atan2(dx, dz);
  const map = useMemo(() => loadBasketballWrap(W.line, 1, Math.max(1, Math.round(len))), [len]);
  return (
    <mesh position={[(ax + bx) / 2, y, (az + bz) / 2]} rotation={[0, rotY, 0]}>
      <boxGeometry args={[width, 0.015, len]} />
      <meshStandardMaterial
        color={color}
        map={map || undefined}
        emissive={color}
        emissiveMap={map || undefined}
        emissiveIntensity={0.85}
      />
    </mesh>
  );
}

function FlatRing({ x, z, inner, outer, thetaStart = 0, thetaLength = Math.PI * 2, color = LINE_COLOR }) {
  const map = useMemo(() => loadBasketballWrap(W.line, 8, 1), []);
  return (
    <mesh position={[x, LINE_Y, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[inner, outer, 64, 1, thetaStart, thetaLength]} />
      <meshStandardMaterial
        color={color}
        map={map || undefined}
        emissive={color}
        emissiveMap={map || undefined}
        emissiveIntensity={0.85}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function CourtMarkings() {
  const Wd = COURT_W / 2; // 7.5
  const L = COURT_L / 2; // 14
  const rimZ = RIM_Z; // 12.65
  const threeR = 6.75;
  const cornerX = 6.6;
  const cornerDz = Math.sqrt(threeR * threeR - cornerX * cornerX); // ~1.41
  return (
    <group>
      <Strip ax={-Wd} az={-L} bx={Wd} bz={-L} />
      <Strip ax={-Wd} az={L} bx={Wd} bz={L} />
      <Strip ax={-Wd} az={-L} bx={-Wd} bz={L} />
      <Strip ax={Wd} az={-L} bx={Wd} bz={L} />
      <Strip ax={-Wd} az={0} bx={Wd} bz={0} />
      <FlatRing x={0} z={0} inner={1.74} outer={1.86} />
      {[1, -1].map((s) => (
        <group key={s}>
          <FlatRing
            x={0}
            z={s * rimZ}
            inner={threeR - 0.06}
            outer={threeR + 0.06}
            thetaStart={s === 1 ? 0 : Math.PI}
            thetaLength={Math.PI}
          />
          <Strip ax={-cornerX} az={s * L} bx={-cornerX} bz={s * (rimZ - cornerDz)} />
          <Strip ax={cornerX} az={s * L} bx={cornerX} bz={s * (rimZ - cornerDz)} />
          <Strip ax={-2.45} az={s * L} bx={-2.45} bz={s * (L - 5.8)} />
          <Strip ax={2.45} az={s * L} bx={2.45} bz={s * (L - 5.8)} />
          <Strip ax={-2.45} az={s * (L - 5.8)} bx={2.45} bz={s * (L - 5.8)} />
          <FlatRing x={0} z={s * (L - 5.8)} inner={1.74} outer={1.86} />
          <FlatRing
            x={0}
            z={s * rimZ}
            inner={1.19}
            outer={1.31}
            thetaStart={s === 1 ? 0 : Math.PI}
            thetaLength={Math.PI}
          />
        </group>
      ))}
    </group>
  );
}

function Net({ rimZ, rippleRef }) {
  const geo = useMemo(() => new THREE.CylinderGeometry(RIM_R * 0.98, 0.13, 0.42, 10, 4, true), []);
  const mesh = useRef();
  const tex = useMemo(() => {
    const t = netTexture();
    t.repeat.set(3, 1);
    t.wrapS = THREE.MirroredRepeatWrapping;
    t.wrapT = THREE.MirroredRepeatWrapping;
    return t;
  }, []);
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = clock.getElapsedTime();
    // Score ripple: a make sends a wave through the net.
    const ripple = rippleRef && rippleRef.current > 0
      ? Math.sin((1 - rippleRef.current) * Math.PI * 4) * 0.35 * rippleRef.current
      : 0;
    mesh.current.rotation.z = Math.sin(t * 1.3 + rimZ) * 0.035 + ripple;
    mesh.current.rotation.x = Math.cos(t * 1.1 + rimZ) * 0.025 + ripple * 0.6;
    const s = 1 + Math.abs(ripple) * 0.5;
    mesh.current.scale.set(s, 1, s);
  });
  return (
    <mesh ref={mesh} position={[0, RIM_Y - 0.22, rimZ]} geometry={geo}>
      <meshBasicMaterial map={tex} transparent side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
}

function HoopAssembly({ side, rippleRef }) {
  const rimZ = side * RIM_Z;
  const boardZ = side * BOARD_Z;
  const poleZ = side * (BOARD_Z + 1.1);
  const rimMat = useRef();
  useFrame(({ clock }) => {
    if (!rimMat.current) return;
    const t = clock.getElapsedTime();
    const ripple = rippleRef && rippleRef.current > 0 ? rippleRef.current : 0;
    rimMat.current.emissiveIntensity = 0.9 + Math.sin(t * 2.2 + side) * 0.15 + ripple * 2.2;
  });
  return (
    <group>
      {/* padded pole — wall-padding wrap */}
      <mesh position={[0, 2.1, poleZ]}>
        <boxGeometry args={[0.42, 4.2, 0.42]} />
        <meshStandardMaterial {...wrapProps(W.wallPad, 1, 3)} color="#7dd3fc" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.35, poleZ]}>
        <boxGeometry args={[1.1, 0.7, 1.1]} />
        <meshStandardMaterial {...wrapProps(W.iron, 2, 1)} color="#94a3b8" metalness={0.6} roughness={0.45} />
      </mesh>
      {/* arm — iron wrap */}
      <mesh position={[0, 3.9, (poleZ + boardZ) / 2]}>
        <boxGeometry args={[0.22, 0.22, Math.abs(poleZ - boardZ)]} />
        <meshStandardMaterial {...wrapProps(W.iron, 1, 2)} color="#cbd5e1" metalness={0.65} roughness={0.4} />
      </mesh>
      {/* backboard — glass wrap, translucent */}
      <mesh position={[0, (BOARD_TOP + BOARD_BOTTOM) / 2, boardZ]}>
        <boxGeometry args={[BOARD_W, BOARD_TOP - BOARD_BOTTOM, 0.06]} />
        <meshStandardMaterial
          {...wrapProps(W.glass, 2, 1)}
          color="#bfe9ff"
          transparent
          opacity={0.42}
          emissive="#38e1ff"
          emissiveIntensity={0.22}
          roughness={0.15}
          metalness={0.2}
        />
      </mesh>
      {/* backboard frame — gold wrap, glowing */}
      {(() => {
        const w = BOARD_W + 0.08;
        const h = BOARD_TOP - BOARD_BOTTOM + 0.08;
        const t = 0.07;
        const cy = (BOARD_TOP + BOARD_BOTTOM) / 2;
        const frame = [
          { p: [0, cy + h / 2, boardZ], s: [w, t, 0.05] },
          { p: [0, cy - h / 2, boardZ], s: [w, t, 0.05] },
          { p: [-w / 2, cy, boardZ], s: [t, h, 0.05] },
          { p: [w / 2, cy, boardZ], s: [t, h, 0.05] },
        ];
        return (
          <group>
            {frame.map((f, i) => (
              <mesh key={i} position={f.p}>
                <boxGeometry args={f.s} />
                <meshStandardMaterial
                  {...wrapProps(W.gold, 3, 1)}
                  color="#67e8f9"
                  emissive="#00f2ff"
                  emissiveIntensity={0.9}
                  metalness={0.5}
                  roughness={0.35}
                />
              </mesh>
            ))}
          </group>
        );
      })()}
      {/* shooter square — line wrap glowing */}
      {(() => {
        const w = 0.62;
        const h = 0.46;
        const t = 0.045;
        const cy = RIM_Y + 0.45;
        const cz = boardZ - side * 0.045;
        const sq = [
          { p: [0, cy + h / 2, cz], s: [w, t, 0.02] },
          { p: [0, cy - h / 2, cz], s: [w, t, 0.02] },
          { p: [-w / 2, cy, cz], s: [t, h, 0.02] },
          { p: [w / 2, cy, cz], s: [t, h, 0.02] },
        ];
        return (
          <group>
            {sq.map((f, i) => (
              <mesh key={i} position={f.p}>
                <boxGeometry args={f.s} />
                <meshStandardMaterial
                  {...wrapProps(W.line, 2, 1)}
                  color="#a5f3fc"
                  emissive="#00f2ff"
                  emissiveIntensity={1.3}
                />
              </mesh>
            ))}
          </group>
        );
      })()}
      {/* rim — hoop-gold wrap tinted orange, pulses on a make */}
      <mesh position={[0, RIM_Y, rimZ]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[RIM_R, RIM_TUBE, 12, 40]} />
        <meshStandardMaterial
          ref={rimMat}
          {...wrapProps(W.rim, 6, 1)}
          color="#ff7a2f"
          emissive="#ff5a1f"
          emissiveIntensity={0.9}
          metalness={0.55}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0, RIM_Y, (rimZ + boardZ) / 2]}>
        <boxGeometry args={[0.12, 0.08, Math.abs(boardZ - rimZ)]} />
        <meshStandardMaterial
          {...wrapProps(W.rim, 2, 1)}
          color="#ff7a2f"
          emissive="#ff5a1f"
          emissiveIntensity={0.7}
          metalness={0.5}
          roughness={0.35}
        />
      </mesh>
      <Net rimZ={rimZ} rippleRef={rippleRef} />
    </group>
  );
}

// Live jumbotron face: canvas wrap redrawn only when the numbers
// change — score, clock, streak, spot. The box wears the arena
// panel wrap; the four faces wear the live canvas.
function Jumbotron({ snapRef }) {
  const boardMat = useRef();
  const { tex, redraw } = useMemo(() => {
    if (typeof document === 'undefined') return { tex: null, redraw: () => {} };
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    const texture = new THREE.CanvasTexture(cv);
    texture.wrapS = THREE.MirroredRepeatWrapping;
    texture.wrapT = THREE.MirroredRepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    let last = '';
    const draw = (s) => {
      const key = s ? `${s.score}|${s.timeLeft}|${s.streak}|${s.spotLabel}|${s.mode}` : 'menu';
      if (key === last) return;
      last = key;
      ctx.fillStyle = '#050a18';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#00f2ff';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, 496, 240);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#67e8f9';
      ctx.font = '900 44px system-ui, sans-serif';
      ctx.fillText('STREETBALL', 256, 62);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 96px system-ui, sans-serif';
      ctx.fillText(s ? String(s.score) : '0', 256, 162);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '700 34px system-ui, sans-serif';
      const line = s
        ? (s.mode === 'shootout'
          ? `${Math.floor(s.timeLeft / 60)}:${String(s.timeLeft % 60).padStart(2, '0')}${s.streak >= 2 ? `  STREAK x${s.streak}` : ''}`
          : `${s.makes}/${s.attempts} MADE${s.bestStreak >= 2 ? `  BEST ${s.bestStreak}` : ''}`)
        : 'FULL-COURT SHOOTOUT';
      ctx.fillText(line, 256, 216);
      texture.needsUpdate = true;
    };
    draw(null);
    return { tex: texture, redraw: draw };
  }, []);
  useFrame(({ clock }) => {
    redraw(snapRef ? snapRef.current : null);
    if (boardMat.current) {
      boardMat.current.emissiveIntensity = 0.75 + Math.sin(clock.getElapsedTime() * 0.8) * 0.15;
    }
  });
  return (
    <group position={[0, 10.5, 0]}>
      <mesh>
        <boxGeometry args={[4.4, 2.2, 4.4]} />
        <meshStandardMaterial
          ref={boardMat}
          map={tex || undefined}
          emissive="#ffffff"
          emissiveMap={tex || undefined}
          emissiveIntensity={0.75}
          roughness={0.4}
        />
      </mesh>
      <mesh position={[0, 1.16, 0]}>
        <boxGeometry args={[4.5, 0.12, 4.5]} />
        <meshStandardMaterial
          {...wrapProps(W.gold, 4, 1)}
          color="#67e8f9"
          emissive="#00f2ff"
          emissiveIntensity={1.2}
          metalness={0.5}
          roughness={0.35}
        />
      </mesh>
      <mesh position={[0, -1.16, 0]}>
        <boxGeometry args={[4.5, 0.12, 4.5]} />
        <meshStandardMaterial
          {...wrapProps(W.gold, 4, 1)}
          color="#67e8f9"
          emissive="#00f2ff"
          emissiveIntensity={1.2}
          metalness={0.5}
          roughness={0.35}
        />
      </mesh>
      {/* hanging cables — iron wrap */}
      {[-1.6, 1.6].map((x) =>
        [-1.6, 1.6].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 4.4, z]}>
            <cylinderGeometry args={[0.03, 0.03, 6.6, 6]} />
            <meshStandardMaterial {...wrapProps(W.iron, 1, 6)} color="#94a3b8" metalness={0.7} roughness={0.4} />
          </mesh>
        ))
      )}
    </group>
  );
}

function Arena({ snapRef }) {
  const crowd = useMemo(() => {
    const c = cachedMaps('crowd', 0xc0d, crowdMaps);
    c.map.repeat.set(8, 1);
    c.map.wrapS = THREE.MirroredRepeatWrapping;
    c.map.wrapT = THREE.MirroredRepeatWrapping;
    c.bumpMap.repeat.set(8, 1);
    c.bumpMap.wrapS = THREE.MirroredRepeatWrapping;
    c.bumpMap.wrapT = THREE.MirroredRepeatWrapping;
    return c;
  }, []);
  const standsRef = useRef();
  useFrame(({ clock }) => {
    // The crowd breathes — and jumps harder on a streak.
    if (!standsRef.current) return;
    const t = clock.getElapsedTime();
    const snap = snapRef ? snapRef.current : null;
    const amp = snap && snap.streak >= 2 ? 0.09 : 0.025;
    standsRef.current.position.y = Math.abs(Math.sin(t * (snap && snap.streak >= 2 ? 7 : 2.2))) * amp;
  });
  return (
    <group>
      {/* sky dome — basketball background wrap, mirrored */}
      <mesh>
        <sphereGeometry args={[90, 32, 20]} />
        <meshBasicMaterial
          {...wrapProps(W.sky, 4, 2)}
          color="#8fb8d8"
          side={THREE.BackSide}
          fog={false}
        />
      </mesh>
      {/* surrounding arena floor */}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[140, 140]} />
        <meshStandardMaterial {...wrapProps(W.arenaFloor, 10, 10)} color="#5b6b82" roughness={0.95} />
      </mesh>
      {/* stands — CGI crowd + stand-front wrap + gold trim */}
      <group ref={standsRef}>
        {[
          { p: [0, 2.5, -24], s: [46, 5, 10] },
          { p: [0, 2.5, 24], s: [46, 5, 10] },
          { p: [-24, 2.5, 0], s: [10, 5, 40] },
          { p: [24, 2.5, 0], s: [10, 5, 40] },
        ].map((b, i) => (
          <group key={i}>
            <mesh position={b.p}>
              <boxGeometry args={b.s} />
              <meshStandardMaterial map={crowd.map} bumpMap={crowd.bumpMap} bumpScale={0.4} roughness={0.95} />
            </mesh>
            <mesh position={[b.p[0], b.p[1] + b.s[1] / 2 + 0.05, b.p[2]]}>
              <boxGeometry args={[b.s[0], 0.1, b.s[2]]} />
              <meshStandardMaterial
                {...wrapProps(W.gold, 8, 1)}
                color="#67e8f9"
                emissive="#00f2ff"
                emissiveIntensity={0.8}
                metalness={0.5}
                roughness={0.35}
              />
            </mesh>
          </group>
        ))}
      </group>
      {/* hero banners over each end */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[0, 7.6, s * 21]} rotation={[0, s === 1 ? Math.PI : 0, 0]}>
          <planeGeometry args={[16, 4]} />
          <meshBasicMaterial {...wrapProps(W.hero, 1, 1)} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* floodlight rigs at the corners */}
      {[
        [-16, -19], [16, -19], [-16, 19], [16, 19],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 5, 0]}>
            <cylinderGeometry args={[0.14, 0.2, 10, 8]} />
            <meshStandardMaterial {...wrapProps(W.iron, 1, 6)} color="#94a3b8" metalness={0.65} roughness={0.4} />
          </mesh>
          <mesh position={[0, 10.2, 0]} rotation={[0.5, Math.atan2(-x, -z), 0]}>
            <boxGeometry args={[2.2, 1.1, 0.18]} />
            <meshStandardMaterial
              {...wrapProps(W.floodlight, 1, 1)}
              emissive="#ffffff"
              emissiveMap={loadBasketballWrap(W.floodlight) || undefined}
              emissiveIntensity={1.1}
              roughness={0.4}
            />
          </mesh>
        </group>
      ))}
      <Jumbotron snapRef={snapRef} />
    </group>
  );
}

function SpotMarkers({ spots, activeIndex, visible }) {
  const group = useRef();
  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.getElapsedTime();
    group.current.children.forEach((m, i) => {
      const s = i === activeIndex ? 1 + Math.sin(t * 5) * 0.18 : 1;
      m.scale.set(s, s, s);
      m.rotation.z = t * (i === activeIndex ? 1.6 : 0.5);
    });
  });
  if (!visible) return null;
  return (
    <group ref={group}>
      {spots.map((s, i) => (
        <mesh key={i} position={[s.x, 0.035, s.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[i === activeIndex ? 0.5 : 0.34, 32]} />
          <meshBasicMaterial
            {...wrapProps(W.orbs, 1, 1)}
            color={i === activeIndex ? '#a5f3fc' : '#155e75'}
            transparent
            opacity={i === activeIndex ? 0.95 : 0.6}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

export function CourtScene({ spots, activeIndex, showSpots, snapRef, rippleRef }) {
  const wood = useMemo(() => {
    const w = cachedMaps('wood', 0xc0e77, woodMaps);
    w.map.repeat.set(2, 3);
    w.map.wrapS = THREE.MirroredRepeatWrapping;
    w.map.wrapT = THREE.MirroredRepeatWrapping;
    w.bumpMap.repeat.set(2, 3);
    w.bumpMap.wrapS = THREE.MirroredRepeatWrapping;
    w.bumpMap.wrapT = THREE.MirroredRepeatWrapping;
    return w;
  }, []);
  return (
    <group>
      {/* court floor — CGI hardwood */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[COURT_W, COURT_L]} />
        <meshStandardMaterial map={wood.map} bumpMap={wood.bumpMap} bumpScale={0.4} roughness={0.5} metalness={0.15} />
      </mesh>
      {/* painted key areas — court-floor wrap tinted deep blue */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[0, 0.008, s * (14 - 2.9)]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.9, 5.8]} />
          <meshStandardMaterial
            {...wrapProps(W.keyPaint, 2, 2)}
            color="#2b6cb0"
            roughness={0.55}
            transparent
            opacity={0.88}
          />
        </mesh>
      ))}
      {/* centre-court emblem — letter wrap disc */}
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.68, 40]} />
        <meshStandardMaterial
          {...wrapProps(W.letter, 1, 1)}
          transparent
          opacity={0.85}
          roughness={0.5}
          depthWrite={false}
        />
      </mesh>
      <CourtMarkings />
      <HoopAssembly side={1} rippleRef={rippleRef} />
      <HoopAssembly side={-1} rippleRef={rippleRef} />
      <Arena snapRef={snapRef} />
      <SpotMarkers spots={spots} activeIndex={activeIndex} visible={showSpots} />
    </group>
  );
}
