// app/blade-runner/world3d.js
// BLADE RUNNER 3D scene — procedural CGI only, no GLBs, no video.
//
// Night, rain, wet ground, three cities in 2049 temperatures (teal /
// gold / orange), Tyrell pyramids glowing gold above the blue street,
// a giant animated hologram on one façade per city, searchlights,
// crowd silhouettes with umbrellas, steam, retrofit neon clutter, a
// drifting off-world blimp, a continuous train loop around each city,
// and the flyable spinner with its spinning roof beacon.
//
// Patterns follow app/annwn/world3d.js: Canvas + useFrame camera rig,
// instanced meshes for the repeated city fabric, canvas textures for
// the holo ads and pyramid windows. First-person walk; the camera rig
// lives here so the page shell stays lean.

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BLADE_RUNNER_SEED,
  EYE_HEIGHT,
  FOG_DENSITY,
  PLAZA_RADIUS,
  RAIN_BOX,
  RAIN_DROPS,
  RAIN_FALL_SPEED,
  RUN_SPEED,
  STATIONS,
  TRAIN_CAR_LENGTH,
  TRAIN_CARS,
  TRAIN_RAIL_HEIGHT,
  WALK_SPEED,
  cityByKey,
  collideBuildings,
  makeWorld,
  nearestCity,
  regionAt,
  trainAdvanceT,
  trainLoop,
  trainLoopCircumference,
  trainPointAt,
} from '@/lib/blade-runner/world';
import {
  spinnerBeaconAngle,
  spinnerStep,
} from '@/lib/blade-runner/spinner';

// Tinted darks only — never pure black (checklist item 10).
const INK = '#0b1016';
const STREET_BLUE = '#0d1420';
const CONCRETE = '#3a3630';
const DUST = '#4a3826';

const _v = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _c = new THREE.Color();

// --- canvas textures (procedural, seeded look) -----------------------------

function holoTexture(label, color) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const g = c.getContext('2d');
  g.fillStyle = '#101018';
  g.fillRect(0, 0, 256, 384);
  // A stylised face: pale oval, dark eyes, red lips — the geisha-ad read.
  g.fillStyle = '#f2e8dc';
  g.beginPath();
  g.ellipse(128, 150, 62, 82, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#101018';
  g.beginPath();
  g.ellipse(106, 132, 10, 6, -0.2, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(150, 132, 10, 6, 0.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#d21f3c';
  g.beginPath();
  g.ellipse(128, 196, 16, 7, 0, 0, Math.PI * 2);
  g.fill();
  // Hair sweep.
  g.fillStyle = '#101018';
  g.beginPath();
  g.ellipse(128, 96, 66, 34, 0, Math.PI, 0);
  g.fill();
  // The ad copy, big and glowing.
  g.fillStyle = color;
  g.font = 'bold 30px sans-serif';
  g.textAlign = 'center';
  g.fillText(label, 128, 300);
  g.font = '16px sans-serif';
  g.fillStyle = '#f2e8dc';
  g.fillText('A NEW LIFE AWAITS YOU', 128, 330);
  g.fillText('IN THE OFF-WORLD COLONIES', 128, 352);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function pyramidWindowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#2a1f10';
  g.fillRect(0, 0, 128, 128);
  for (let y = 4; y < 128; y += 10) {
    for (let x = 4; x < 128; x += 10) {
      const lit = Math.random() < 0.55;
      g.fillStyle = lit ? (Math.random() < 0.7 ? '#ffca6a' : '#ffe9b0') : '#171208';
      g.fillRect(x, y, 5, 6);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function blimpScreenTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#0d1420';
  g.fillRect(0, 0, 256, 64);
  g.fillStyle = '#ffd27a';
  g.font = 'bold 22px sans-serif';
  g.textAlign = 'center';
  g.fillText('OFF-WORLD  •  BEGIN AGAIN', 128, 40);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- static pieces ----------------------------------------------------------

function Ground({ world }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[6000, 6000]} />
        <meshStandardMaterial color={INK} roughness={0.22} metalness={0.55} />
      </mesh>
      {world.cities.map((city) => (
        <mesh key={city.key} rotation={[-Math.PI / 2, 0, 0]} position={[city.cx, 0.02, city.cz]}>
          <circleGeometry args={[city.radius + 60, 48]} />
          <meshStandardMaterial color={city.ground} roughness={0.18} metalness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function CityFabric({ city }) {
  const buildingsRef = useRef(null);
  const signsRef = useRef(null);
  const windowsRef = useRef(null);
  const clutterRef = useRef(null);
  const puddlesRef = useRef(null);

  const windows = useMemo(() => {
    const list = [];
    for (const b of city.buildings) {
      const count = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        list.push({
          x: b.x + (Math.random() - 0.5) * b.w * 0.9,
          y: 6 + Math.random() * (b.h - 10),
          z: b.z + (Math.random() - 0.5) * b.d * 0.9,
          face: Math.floor(Math.random() * 4),
          w: b.w,
          d: b.d,
          warm: Math.random() < 0.6,
        });
      }
    }
    return list;
  }, [city]);

  const puddles = useMemo(() => {
    const list = [];
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * (city.radius - 30);
      list.push({
        x: city.cx + Math.cos(a) * r,
        z: city.cz + Math.sin(a) * r,
        r: 3 + Math.random() * 7,
        color: city.neon[i % city.neon.length],
      });
    }
    return list;
  }, [city]);

  useLayoutEffect(() => {
    const bMesh = buildingsRef.current;
    city.buildings.forEach((b, i) => {
      _e.set(0, b.rot, 0);
      _q.setFromEuler(_e);
      _m.compose(_v.set(b.x, b.h / 2, b.z), _q, new THREE.Vector3(b.w, b.h, b.d));
      bMesh.setMatrixAt(i, _m);
      _c.setHSL(0.6, 0.08, 0.05 + Math.random() * 0.05);
      bMesh.setColorAt(i, _c);
    });
    bMesh.instanceMatrix.needsUpdate = true;
    if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true;

    const sMesh = signsRef.current;
    city.buildings.forEach((b, i) => {
      const face = b.signFace;
      const y = 8 + Math.random() * Math.min(40, b.h - 12);
      let px = b.x;
      let pz = b.z;
      let ry = 0;
      if (face === 0) { pz = b.z - b.d / 2 - 0.3; ry = Math.PI; }
      if (face === 1) { pz = b.z + b.d / 2 + 0.3; ry = 0; }
      if (face === 2) { px = b.x - b.w / 2 - 0.3; ry = Math.PI / 2; }
      if (face === 3) { px = b.x + b.w / 2 + 0.3; ry = -Math.PI / 2; }
      _e.set(0, ry, 0);
      _q.setFromEuler(_e);
      _m.compose(_v.set(px, y, pz), _q, new THREE.Vector3(1, 1, 1));
      sMesh.setMatrixAt(i, _m);
      _c.set(b.neon);
      sMesh.setColorAt(i, _c);
    });
    sMesh.instanceMatrix.needsUpdate = true;
    if (sMesh.instanceColor) sMesh.instanceColor.needsUpdate = true;

    const wMesh = windowsRef.current;
    windows.forEach((w, i) => {
      let px = w.x;
      let pz = w.z;
      let ry = 0;
      if (w.face === 0) { pz = w.z - w.d / 2 - 0.15; ry = Math.PI; }
      if (w.face === 1) { pz = w.z + w.d / 2 + 0.15; ry = 0; }
      if (w.face === 2) { px = w.x - w.w / 2 - 0.15; ry = Math.PI / 2; }
      if (w.face === 3) { px = w.x + w.w / 2 + 0.15; ry = -Math.PI / 2; }
      _e.set(0, ry, 0);
      _q.setFromEuler(_e);
      _m.compose(_v.set(px, w.y, pz), _q, new THREE.Vector3(1, 1, 1));
      wMesh.setMatrixAt(i, _m);
      _c.set(w.warm ? '#ffca6a' : '#9fd8e8');
      wMesh.setColorAt(i, _c);
    });
    wMesh.instanceMatrix.needsUpdate = true;
    if (wMesh.instanceColor) wMesh.instanceColor.needsUpdate = true;

    const cMesh = clutterRef.current;
    city.buildings.forEach((b, i) => {
      _e.set(0, b.rot, 0);
      _q.setFromEuler(_e);
      _m.compose(
        _v.set(b.x + (Math.random() - 0.5) * b.w * 0.5, b.h + 0.8, b.z + (Math.random() - 0.5) * b.d * 0.5),
        _q,
        new THREE.Vector3(1.5 + Math.random() * 2, 1.2 + Math.random(), 1.5 + Math.random() * 2),
      );
      cMesh.setMatrixAt(i, _m);
    });
    cMesh.instanceMatrix.needsUpdate = true;

    const pMesh = puddlesRef.current;
    puddles.forEach((p, i) => {
      _e.set(-Math.PI / 2, 0, 0);
      _q.setFromEuler(_e);
      _m.compose(_v.set(p.x, 0.05, p.z), _q, new THREE.Vector3(p.r, p.r, 1));
      pMesh.setMatrixAt(i, _m);
      _c.set(p.color);
      pMesh.setColorAt(i, _c);
    });
    pMesh.instanceMatrix.needsUpdate = true;
    if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
  }, [city, windows, puddles]);

  return (
    <group>
      <instancedMesh ref={buildingsRef} args={[null, null, city.buildings.length]} key={`b-${city.key}`}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.85} metalness={0.15} />
      </instancedMesh>
      <instancedMesh ref={signsRef} args={[null, null, city.buildings.length]} key={`s-${city.key}`}>
        <planeGeometry args={[2.2, 9]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={windowsRef} args={[null, null, windows.length]} key={`w-${city.key}`}>
        <planeGeometry args={[1.6, 2.2]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={clutterRef} args={[null, null, city.buildings.length]} key={`c-${city.key}`}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#1c1f26" roughness={0.9} metalness={0.3} />
      </instancedMesh>
      <instancedMesh ref={puddlesRef} args={[null, null, puddles.length]} key={`p-${city.key}`}>
        <circleGeometry args={[1, 20]} />
        <meshBasicMaterial transparent opacity={0.14} blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}

function TyrellPyramids({ city }) {
  const tex = useMemo(() => pyramidWindowTexture(), []);
  const tiers = [86, 70, 54, 40, 28, 18];
  const heights = [26, 24, 22, 20, 18, 16];
  return (
    <group>
      {[0, 1].map((pi) => {
        const ox = pi === 0 ? -70 : 70;
        let y = 0;
        return (
          <group key={pi} position={[city.cx + ox, 0, city.cz - 40]}>
            {tiers.map((w, i) => {
              const el = (
                <mesh key={i} position={[0, y + heights[i] / 2, 0]}>
                  <boxGeometry args={[w, heights[i], w]} />
                  <meshStandardMaterial map={tex} emissive="#d9a441" emissiveMap={tex} emissiveIntensity={0.55} roughness={0.8} metalness={0.2} />
                </mesh>
              );
              y += heights[i];
              return el;
            })}
            {/* Summit landing pad with ring lights + upward beams. */}
            <mesh position={[0, y + 0.4, 0]}>
              <boxGeometry args={[20, 0.8, 20]} />
              <meshStandardMaterial color={CONCRETE} roughness={0.7} metalness={0.4} />
            </mesh>
            {[-8, 0, 8].map((lx) => [-8, 0, 8].map((lz) => (
              <mesh key={`${lx}-${lz}`} position={[lx, y + 1.2, lz]}>
                <sphereGeometry args={[0.7, 8, 8]} />
                <meshBasicMaterial color="#ffd27a" toneMapped={false} />
              </mesh>
            )))}
            <mesh position={[0, y + 60, 0]}>
              <coneGeometry args={[7, 120, 12, 1, true]} />
              <meshBasicMaterial color="#ffd27a" transparent opacity={0.08} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function WallaceTower({ city }) {
  return (
    <group position={[city.cx, 0, city.cz]}>
      <mesh position={[0, 70, 0]}>
        <boxGeometry args={[58, 140, 58]} />
        <meshStandardMaterial color="#6b5a3a" roughness={0.95} metalness={0.05} />
      </mesh>
      {[-20, -7, 7, 20].map((lx) => (
        <mesh key={lx} position={[lx, 70, 29.4]}>
          <planeGeometry args={[3, 120]} />
          <meshBasicMaterial color="#d9a441" toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 142, 0]}>
        <boxGeometry args={[66, 4, 66]} />
        <meshStandardMaterial color={CONCRETE} roughness={0.7} metalness={0.4} />
      </mesh>
      <mesh position={[0, 146, 0]}>
        <sphereGeometry args={[6, 12, 12]} />
        <meshBasicMaterial color="#ffd27a" toneMapped={false} />
      </mesh>
    </group>
  );
}

function VegasStatue({ city }) {
  return (
    <group position={[city.cx, 0, city.cz]} rotation={[0, 0.4, 0.06]}>
      <mesh position={[0, 22, 0]}>
        <boxGeometry args={[26, 44, 16]} />
        <meshStandardMaterial color={DUST} roughness={1} metalness={0} />
      </mesh>
      <mesh position={[0, 52, 0]}>
        <sphereGeometry args={[9, 14, 14]} />
        <meshStandardMaterial color={DUST} roughness={1} metalness={0} />
      </mesh>
      <mesh position={[-18, 30, 0]} rotation={[0, 0, 0.5]}>
        <boxGeometry args={[7, 30, 7]} />
        <meshStandardMaterial color={DUST} roughness={1} metalness={0} />
      </mesh>
      {/* Ruined casino towers leaning in the dust. */}
      {[[-90, -60, 0.22, 46], [80, -70, -0.18, 38], [-60, 80, 0.3, 30]].map(([x, z, tilt, h]) => (
        <mesh key={`${x}-${z}`} position={[x, h / 2, z]} rotation={[0, 0, tilt]}>
          <boxGeometry args={[24, h, 24]} />
          <meshStandardMaterial color="#3d2c1c" roughness={1} metalness={0} />
        </mesh>
      ))}
    </group>
  );
}

function Megastructure({ city }) {
  if (city.megastructure === 'tyrell') return <TyrellPyramids city={city} />;
  if (city.megastructure === 'wallace-tower') return <WallaceTower city={city} />;
  return <VegasStatue city={city} />;
}

function HoloAd({ city, reduced }) {
  const tex = useMemo(() => holoTexture(city.holoLabel, city.holo), [city]);
  const matRef = useRef(null);
  const tallest = city.tallest;
  useFrame(({ clock }) => {
    const m = matRef.current;
    if (!m) return;
    const t = clock.elapsedTime;
    if (reduced) {
      m.opacity = 0.85;
      return;
    }
    const flicker = Math.sin(t * 13.7) > 0.96 ? 0.35 : 1;
    m.opacity = (0.72 + 0.18 * Math.sin(t * 0.7)) * flicker;
    tex.offset.y = (t * 0.01) % 1;
  });
  if (!tallest) return null;
  return (
    <mesh position={[tallest.x, tallest.h * 0.55, tallest.z - tallest.d / 2 - 0.6]} rotation={[0, Math.PI, 0]}>
      <planeGeometry args={[34, 51]} />
      <meshBasicMaterial ref={matRef} map={tex} transparent opacity={0.85} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

function SearchlightBeams({ city, reduced }) {
  const groupRef = useRef(null);
  useFrame(({ clock }) => {
    if (reduced || !groupRef.current) return;
    const t = clock.elapsedTime;
    groupRef.current.children.forEach((beam, i) => {
      beam.rotation.y = t * (0.12 + i * 0.05) + i * 2.1;
      beam.rotation.z = 0.5 + 0.18 * Math.sin(t * 0.3 + i);
    });
  });
  return (
    <group ref={groupRef}>
      {[0, 1].map((i) => (
        <group key={i} position={[city.cx + (i === 0 ? -120 : 120), 60, city.cz + (i === 0 ? 60 : -60)]}>
          <mesh position={[0, 55, 0]}>
            <coneGeometry args={[9, 130, 12, 1, true]} />
            <meshBasicMaterial color="#cfe4ff" transparent opacity={0.07} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[2, 2.6, 4, 10]} />
            <meshStandardMaterial color="#1c1f26" roughness={0.8} metalness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Steam({ city, reduced }) {
  const groupRef = useRef(null);
  const vents = useMemo(() => {
    const list = [];
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 60 + Math.random() * (city.radius - 90);
      list.push({ x: city.cx + Math.cos(a) * r, z: city.cz + Math.sin(a) * r, phase: Math.random() * 10 });
    }
    return list;
  }, [city]);
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.elapsedTime;
    groupRef.current.children.forEach((plane, i) => {
      const v = vents[i];
      if (!v) return;
      const cycle = reduced ? 0.5 : ((t * 0.14 + v.phase) % 1);
      plane.position.y = 1 + cycle * 14;
      plane.material.opacity = 0.16 * (1 - cycle);
      plane.scale.setScalar(1 + cycle * 2.4);
    });
  });
  return (
    <group ref={groupRef}>
      {vents.map((v, i) => (
        <mesh key={i} position={[v.x, 1, v.z]} rotation={[0, 0, 0]}>
          <planeGeometry args={[6, 8]} />
          <meshBasicMaterial color="#aebfd0" transparent opacity={0.14} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

function Crowd({ city }) {
  const bodiesRef = useRef(null);
  const umbrellasRef = useRef(null);
  const withUmbrella = useMemo(() => city.crowd.filter((p) => p.umbrella), [city]);
  useLayoutEffect(() => {
    const b = bodiesRef.current;
    city.crowd.forEach((p, i) => {
      _e.set(0, p.rot, 0);
      _q.setFromEuler(_e);
      _m.compose(_v.set(p.x, p.h / 2, p.z), _q, new THREE.Vector3(1, p.h / 1.7, 1));
      b.setMatrixAt(i, _m);
      _c.setHSL(0.6, 0.06, p.shade);
      b.setColorAt(i, _c);
    });
    b.instanceMatrix.needsUpdate = true;
    if (b.instanceColor) b.instanceColor.needsUpdate = true;
    const u = umbrellasRef.current;
    withUmbrella.forEach((p, i) => {
      _e.set(0, p.rot, 0);
      _q.setFromEuler(_e);
      _m.compose(_v.set(p.x, p.h + 0.15, p.z), _q, new THREE.Vector3(1, 1, 1));
      u.setMatrixAt(i, _m);
    });
    u.instanceMatrix.needsUpdate = true;
  }, [city, withUmbrella]);
  return (
    <group>
      <instancedMesh ref={bodiesRef} args={[null, null, city.crowd.length]}>
        <cylinderGeometry args={[0.22, 0.26, 1.7, 8]} />
        <meshStandardMaterial roughness={0.95} metalness={0} />
      </instancedMesh>
      <instancedMesh ref={umbrellasRef} args={[null, null, withUmbrella.length]}>
        <coneGeometry args={[0.75, 0.3, 10]} />
        <meshStandardMaterial color="#232830" roughness={0.9} metalness={0.1} />
      </instancedMesh>
    </group>
  );
}

function MarketStalls({ city }) {
  const stalls = useMemo(() => {
    const list = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = PLAZA_RADIUS + 14;
      list.push({
        x: city.cx + Math.cos(a) * r,
        z: city.cz + Math.sin(a) * r,
        rot: -a + Math.PI / 2,
        color: city.neon[i % city.neon.length],
      });
    }
    return list;
  }, [city]);
  return (
    <group>
      {stalls.map((s, i) => (
        <group key={i} position={[s.x, 0, s.z]} rotation={[0, s.rot, 0]}>
          <mesh position={[0, 1.1, 0]}>
            <boxGeometry args={[4, 2.2, 2.4]} />
            <meshStandardMaterial color="#241d16" roughness={0.9} metalness={0.1} />
          </mesh>
          <mesh position={[0, 2.6, 0]} rotation={[0.25, 0, 0]}>
            <planeGeometry args={[4.6, 3]} />
            <meshBasicMaterial color={s.color} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 2.4, 0]}>
            <sphereGeometry args={[0.35, 8, 8]} />
            <meshBasicMaterial color="#ffca6a" toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Ruins({ ruins }) {
  return (
    <group>
      {ruins.map((r) => {
        const geo = r.type === 'rubble-mound'
          ? <coneGeometry args={[r.w / 2, r.h, 10]} />
          : <boxGeometry args={[r.w, r.h, r.w * 0.7]} />;
        return (
          <mesh key={r.id} position={[r.x, r.h / 2, r.z]} rotation={[r.tilt, r.rot, r.type === 'collapsed-tower' ? r.tilt : 0]}>
            {geo}
            <meshStandardMaterial
              color={r.type === 'dead-refinery' ? '#3a2a1a' : '#2e2a24'}
              roughness={1}
              metalness={0.05}
              emissive={r.type === 'dead-refinery' ? '#7a2d08' : '#101010'}
              emissiveIntensity={r.type === 'dead-refinery' ? 0.5 : 0}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function Blimp({ city, reduced }) {
  const tex = useMemo(() => blimpScreenTexture(), []);
  const groupRef = useRef(null);
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.elapsedTime;
    groupRef.current.position.x = city.cx + (reduced ? 0 : Math.sin(t * 0.02) * 260);
    groupRef.current.position.z = city.cz - 120 + (reduced ? 0 : Math.cos(t * 0.013) * 80);
  });
  return (
    <group ref={groupRef} position={[city.cx, 190, city.cz - 120]}>
      <mesh scale={[2.2, 1, 1]}>
        <sphereGeometry args={[16, 16, 12]} />
        <meshStandardMaterial color="#2a2f38" roughness={0.6} metalness={0.5} />
      </mesh>
      <mesh position={[0, -2, 17.5]}>
        <planeGeometry args={[26, 6]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} />
      </mesh>
      <mesh position={[0, -2, -17.5]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[26, 6]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}

function Trains({ world, trainRef }) {
  const groups = useRef([]);
  const tRefs = useRef(world.cities.map(() => Math.random()));
  useFrame((_, dt) => {
    world.cities.forEach((city, ci) => {
      let t = tRefs.current[ci];
      t = trainAdvanceT(city, t, dt);
      tRefs.current[ci] = t;
      const g = groups.current[ci];
      if (!g) return;
      const circ = trainLoopCircumference(city);
      for (let car = 0; car < TRAIN_CARS; car++) {
        const carT = (((t - (car * (TRAIN_CAR_LENGTH + 2)) / circ) % 1) + 1) % 1;
        const p = trainPointAt(city, carT);
        const mesh = g.children[car];
        if (!mesh) continue;
        mesh.position.set(p.x, p.y, p.z);
        mesh.rotation.y = -p.heading + Math.PI / 2;
      }
      // Publish the live loop position so the ride camera (which reads
      // trainRef) never disagrees with the visual train — and so
      // boarding starts at the train's real position, not at t=0.
      if (!trainRef.current.loopT) trainRef.current.loopT = {};
      trainRef.current.loopT[city.key] = t;
    });
  });
  return (
    <group>
      {world.cities.map((city, ci) => (
        <group key={city.key} ref={(el) => { groups.current[ci] = el; }}>
          {Array.from({ length: TRAIN_CARS }).map((_, car) => (
            <group key={car}>
              <mesh>
                <boxGeometry args={[4.4, 3.4, TRAIN_CAR_LENGTH]} />
                <meshStandardMaterial color="#1e242e" roughness={0.5} metalness={0.6} />
              </mesh>
              <mesh position={[0, 0.4, 0]}>
                <boxGeometry args={[4.5, 1, TRAIN_CAR_LENGTH - 1]} />
                <meshBasicMaterial color={city.neon[car % city.neon.length]} toneMapped={false} />
              </mesh>
            </group>
          ))}
          {/* Elevated rail ring + pylons. */}
          <mesh position={[city.cx, TRAIN_RAIL_HEIGHT - 0.4, city.cz]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[trainLoop(city).r - 1.2, trainLoop(city).r + 1.2, 64]} />
            <meshStandardMaterial color="#232830" roughness={0.7} metalness={0.5} />
          </mesh>
          {Array.from({ length: 24 }).map((_, i) => {
            const a = (i / 24) * Math.PI * 2;
            return (
              <mesh key={i} position={[city.cx + Math.cos(a) * trainLoop(city).r, (TRAIN_RAIL_HEIGHT - 0.4) / 2, city.cz + Math.sin(a) * trainLoop(city).r]}>
                <cylinderGeometry args={[0.8, 1.1, TRAIN_RAIL_HEIGHT - 0.4, 8]} />
                <meshStandardMaterial color="#232830" roughness={0.8} metalness={0.4} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
}

function SpinnerCraft({ spinnerRef }) {
  const groupRef = useRef(null);
  const beaconRef = useRef(null);
  const lightRef = useRef(null);
  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g) return;
    const s = spinnerRef.current;
    const t = clock.elapsedTime;
    g.position.set(s.x, Math.max(0.4, s.y) + 0.9, s.z);
    g.rotation.y = s.yaw;
    g.rotation.z = Math.sin(t * 0.8) * 0.02;
    if (beaconRef.current) {
      beaconRef.current.rotation.y = spinnerBeaconAngle(t);
    }
    if (lightRef.current) {
      lightRef.current.intensity = 1.6 + Math.sin(t * 6) * 0.7;
    }
  });
  return (
    <group ref={groupRef}>
      {/* Wedge lifting body, car-sized, grey-blue metallic. */}
      <mesh>
        <boxGeometry args={[2.2, 0.7, 4.6]} />
        <meshStandardMaterial color="#5a6a7a" roughness={0.35} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.1, -2.6]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[1.05, 1.6, 4]} />
        <meshStandardMaterial color="#5a6a7a" roughness={0.35} metalness={0.7} />
      </mesh>
      {/* Bubble canopy. */}
      <mesh position={[0, 0.55, -0.6]} scale={[1, 0.55, 1.6]}>
        <sphereGeometry args={[0.85, 16, 12]} />
        <meshStandardMaterial color="#9fd8e8" roughness={0.1} metalness={0.2} transparent opacity={0.75} />
      </mesh>
      {/* Roof beacon bar + spinning beam. */}
      <mesh position={[0, 0.55, 0.9]}>
        <boxGeometry args={[1.4, 0.22, 0.4]} />
        <meshStandardMaterial color="#1c1f26" roughness={0.6} metalness={0.5} />
      </mesh>
      <group ref={beaconRef} position={[0, 0.75, 0.9]}>
        <mesh position={[0.55, 0, 0]}>
          <sphereGeometry args={[0.16, 8, 8]} />
          <meshBasicMaterial color="#ff3b30" toneMapped={false} />
        </mesh>
        <mesh position={[-0.55, 0, 0]}>
          <sphereGeometry args={[0.16, 8, 8]} />
          <meshBasicMaterial color="#2e7dff" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[1.6, 7, 10, 1, true]} />
          <meshBasicMaterial color="#ffd27a" transparent opacity={0.1} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <pointLight ref={lightRef} position={[0, 1.4, 0.9]} color="#ffb347" intensity={1.6} distance={26} />
      {/* Headlights + under-glow pool on the wet street. */}
      <mesh position={[0, -0.2, -2.9]}>
        <sphereGeometry args={[0.22, 8, 8]} />
        <meshBasicMaterial color="#fff3c4" toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.4, 20]} />
        <meshBasicMaterial color="#2e7dff" transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Rain({ playerRef }) {
  const pointsRef = useRef(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(RAIN_DROPS * 3);
    for (let i = 0; i < RAIN_DROPS; i++) {
      arr[i * 3] = (Math.random() - 0.5) * RAIN_BOX;
      arr[i * 3 + 1] = Math.random() * 40;
      arr[i * 3 + 2] = (Math.random() - 0.5) * RAIN_BOX;
    }
    return arr;
  }, []);
  const speeds = useMemo(() => {
    const arr = new Float32Array(RAIN_DROPS);
    for (let i = 0; i < RAIN_DROPS; i++) arr[i] = 0.7 + Math.random() * 0.6;
    return arr;
  }, []);
  useFrame(({ camera }, dt) => {
    const pts = pointsRef.current;
    if (!pts) return;
    const pos = pts.geometry.attributes.position;
    const cx = camera.position.x;
    const cz = camera.position.z;
    for (let i = 0; i < RAIN_DROPS; i++) {
      let y = pos.getY(i) - RAIN_FALL_SPEED * speeds[i] * dt;
      if (y < 0) y += 40;
      pos.setY(i, y);
      // Keep the box centred on the camera.
      let x = pos.getX(i);
      let z = pos.getZ(i);
      if (x < cx - RAIN_BOX / 2) x += RAIN_BOX;
      if (x > cx + RAIN_BOX / 2) x -= RAIN_BOX;
      if (z < cz - RAIN_BOX / 2) z += RAIN_BOX;
      if (z > cz + RAIN_BOX / 2) z -= RAIN_BOX;
      pos.setX(i, x);
      pos.setZ(i, z);
    }
    pos.needsUpdate = true;
  });
  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#9fb8d8" size={0.28} transparent opacity={0.55} depthWrite={false} />
    </points>
  );
}

// --- the scene --------------------------------------------------------------

export function BladeRunnerScene({ playerRef, inputRef, modeRef, trainRef, spinnerRef, onRegion, onHud, reduced }) {
  const world = useMemo(() => makeWorld(BLADE_RUNNER_SEED), []);
  const allBuildings = useMemo(() => world.cities.flatMap((c) => c.buildings), [world]);
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const regionRef = useRef('');
  const trainLookRef = useRef(0);
  const hudRef = useRef({ mode: '', region: '', altitude: -1, speed: -1, trainCity: '' });
  const frameRef = useRef(0);
  const stationCity = world.cities[0];

  useLayoutEffect(() => {
    scene.background = new THREE.Color('#0d1420');
    scene.fog = new THREE.FogExp2('#2f5f6b', FOG_DENSITY);
  }, [scene]);

  useFrame((_, dt) => {
    const clampedDt = Math.min(dt, 0.05);
    const mode = modeRef.current;
    const input = inputRef.current;

    // Fog tint follows the nearest city — colour is the map, even in the air.
    const near = nearestCity(camera.position.x, camera.position.z);
    if (scene.fog) scene.fog.color.set(near.city.fog);

    if (mode === 'walk') {
      // Look: consume the accumulated drag delta.
      playerRef.current.yaw += (input.lookDx || 0) * 0.0035;
      input.lookDx = 0;
      const speed = input.run ? RUN_SPEED : WALK_SPEED;
      const fx = -Math.sin(playerRef.current.yaw);
      const fz = -Math.cos(playerRef.current.yaw);
      const rx = Math.cos(playerRef.current.yaw);
      const rz = -Math.sin(playerRef.current.yaw);
      const nx = playerRef.current.x + (fx * input.fwd + rx * input.strafe) * speed * clampedDt;
      const nz = playerRef.current.z + (fz * input.fwd + rz * input.strafe) * speed * clampedDt;
      const next = collideBuildings(nx, nz, allBuildings);
      playerRef.current.x = next.x;
      playerRef.current.z = next.z;
      camera.position.set(playerRef.current.x, EYE_HEIGHT, playerRef.current.z);
      camera.rotation.set(0, playerRef.current.yaw, 0);
    } else if (mode === 'train') {
      const city = cityByKey(trainRef.current.cityKey) || stationCity;
      // Stay glued to the visual loop train: Trains writes the live
      // loop position into trainRef each frame.
      const liveT = (trainRef.current.loopT && trainRef.current.loopT[city.key] !== undefined)
        ? trainRef.current.loopT[city.key]
        : trainRef.current.t;
      trainRef.current.t = liveT;
      const p = trainPointAt(city, liveT);
      // Travel direction is (-sin a, cos a); the yaw whose forward
      // equals that is PI - a.
      const lookYaw = Math.PI - p.angle;
      trainLookRef.current += (input.lookDx || 0) * 0.0035;
      input.lookDx = 0;
      trainLookRef.current = Math.max(-1.2, Math.min(1.2, trainLookRef.current));
      camera.position.set(p.x, p.y + 2.6, p.z);
      camera.rotation.set(0, lookYaw + trainLookRef.current, 0);
      playerRef.current.x = p.x;
      playerRef.current.z = p.z;
    } else if (mode === 'fly') {
      const yawRate = (input.lookDx || 0) * 0.0022;
      input.lookDx = 0;
      const next = spinnerStep(spinnerRef.current, {
        fwd: input.fwd || 0,
        strafe: input.strafe || 0,
        up: !!input.up,
        down: !!input.down,
        yawRate: yawRate / Math.max(clampedDt, 1e-3),
        liftOff: spinnerRef.current.mode === 'grounded',
        land: !!input.land,
      }, clampedDt);
      spinnerRef.current = next;
      input.land = false;
      // Landed: hand the walker back to street level.
      if (next.mode === 'grounded') {
        modeRef.current = 'walk';
        playerRef.current.x = next.x;
        playerRef.current.z = next.z;
      }
      // Chase camera: behind and above the spinner, looking at it.
      const bx = next.x + Math.sin(next.yaw) * 9;
      const bz = next.z + Math.cos(next.yaw) * 9;
      camera.position.set(bx, next.y + 3.2, bz);
      camera.lookAt(next.x, next.y + 0.8, next.z);
      playerRef.current.x = next.x;
      playerRef.current.z = next.z;
      playerRef.current.yaw = next.yaw;
    }

    // Region + HUD, throttled to every 15th frame.
    frameRef.current += 1;
    if (frameRef.current % 15 === 0) {
      const region = regionAt(playerRef.current.x, playerRef.current.z);
      if (region.name !== regionRef.current) {
        regionRef.current = region.name;
        if (onRegion) onRegion(region.name);
      }
      const snap = {
        mode,
        region: region.name,
        altitude: mode === 'fly' ? Math.round(spinnerRef.current.y) : 0,
        speed: mode === 'fly' ? Math.round(spinnerRef.current.speed * 3.6) : 0,
        trainCity: mode === 'train' ? (cityByKey(trainRef.current.cityKey) || stationCity).name : '',
      };
      const prev = hudRef.current;
      if (snap.mode !== prev.mode || snap.region !== prev.region || snap.altitude !== prev.altitude
        || snap.speed !== prev.speed || snap.trainCity !== prev.trainCity) {
        hudRef.current = snap;
        if (onHud) onHud({ ...snap });
      }
    }
  });

  const tealCity = world.cities[0];

  return (
    <group>
      <ambientLight color="#25324a" intensity={0.55} />
      <directionalLight color="#8fb0d8" intensity={0.5} position={[120, 260, -80]} />
      {world.cities.map((city) => (
        <pointLight
          key={city.key}
          position={[city.cx, 26, city.cz]}
          color={city.neon[0]}
          intensity={900}
          distance={320}
          decay={1.6}
        />
      ))}
      <Ground world={world} />
      {world.cities.map((city) => (
        <group key={city.key}>
          <CityFabric city={city} />
          <Megastructure city={city} />
          <HoloAd city={city} reduced={reduced} />
          <SearchlightBeams city={city} reduced={reduced} />
          <Steam city={city} reduced={reduced} />
          <Crowd city={city} />
        </group>
      ))}
      <MarketStalls city={tealCity} />
      <Ruins ruins={world.ruins} />
      <Blimp city={tealCity} reduced={reduced} />
      <Trains world={world} trainRef={trainRef} />
      <SpinnerCraft spinnerRef={spinnerRef} />
      <Rain playerRef={playerRef} />
      {/* Station pads: lit rings where the train boards. */}
      {STATIONS.map((s) => (
        <group key={s.key} position={[s.x, 0, s.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
            <ringGeometry args={[6, 8, 32]} />
            <meshBasicMaterial color="#ffe14d" toneMapped={false} transparent opacity={0.7} />
          </mesh>
          <mesh position={[0, 3, 0]}>
            <boxGeometry args={[1.2, 6, 1.2]} />
            <meshStandardMaterial color="#232830" roughness={0.7} metalness={0.5} />
          </mesh>
          <mesh position={[0, 6.4, 0]}>
            <sphereGeometry args={[0.8, 10, 10]} />
            <meshBasicMaterial color="#00e5ff" toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
