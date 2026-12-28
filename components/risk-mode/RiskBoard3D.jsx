'use client';

// components/risk-mode/RiskBoard3D.jsx — the 3D divided-map
// board. Every territory is an extruded tile wearing its
// holding side's flag wrap (the random country side's actual
// flag over the black-marble/gold flag-wrap-minus-omega
// graphic, wrapped around the tile sides). Armies stand on the
// tile as 3D soldiers with a troop-number badge. Dice are the
// approved black wrap with gold Omega + numbers. Airstrike
// trades fly missiles (not infantry), Nuke trades raise the
// mushroom cloud, Land Troops drop soldiers, Wild Combo does
// all three. Clicking a territory adjusts the map to it.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

const WRAP_SRC = '/risk-mode/flag-wrap-minus-omega.webp';

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
// One side's flag wrap texture: actual flag cover-fitted, the
// flag-wrap-minus-omega marble/gold frame over its edges, and
// the seat colour as a wash so sides read at a glance.
async function flagWrapTexture(player) {
  const [flag, wrap] = await Promise.all([
    loadImage(player.flag), loadImage(WRAP_SRC),
  ]);
  const c = document.createElement('canvas');
  c.width = 512; c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#111827'; ctx.fillRect(0, 0, 512, 384);
  if (flag) {
    const scale = Math.max(512 / flag.naturalWidth, 384 / flag.naturalHeight);
    const w = flag.naturalWidth * scale; const h = flag.naturalHeight * scale;
    ctx.drawImage(flag, (512 - w) / 2, (384 - h) / 2, w, h);
  }
  ctx.fillStyle = `${player.color}38`; ctx.fillRect(0, 0, 512, 384);
  if (wrap) {
    ctx.drawImage(wrap, 0, 0, 512, 44);
    ctx.save(); ctx.translate(0, 384); ctx.scale(1, -1);
    ctx.drawImage(wrap, 0, 0, 512, 44); ctx.restore();
  }
  ctx.strokeStyle = player.color; ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 370);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function badgeTexture(name, troops, color) {
  const c = document.createElement('canvas');
  c.width = 320; c.height = 150;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(5,5,8,0.82)';
  ctx.beginPath(); ctx.roundRect(6, 6, 308, 138, 34); ctx.fill();
  ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(52, 58, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '900 44px system-ui';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(troops), 52, 60);
  ctx.fillStyle = '#f8fafc'; ctx.font = '700 30px system-ui';
  const label = name.length > 18 ? `${name.slice(0, 17)}…` : name;
  ctx.fillText(label, 190, 58);
  ctx.fillStyle = '#d4af37'; ctx.font = '700 22px system-ui';
  ctx.fillText(troops === 1 ? '1 soldier' : `${troops} soldiers`, 190, 108);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function diceFaceTexture(value, ink) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0a0a0c'; ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, 228, 228);
  ctx.fillStyle = 'rgba(212,175,55,0.20)';
  ctx.font = '900 190px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('Ω', 128, 138);
  ctx.fillStyle = ink; ctx.font = '900 120px system-ui';
  ctx.fillText(String(value), 128, 132);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function useProjection(territories) {
  return useMemo(() => {
    const lons = territories.map((t) => t.lon).sort((a, b) => a - b);
    const centreLon = lons[Math.floor(lons.length / 2)] || 0;
    const unwrap = (lon) => {
      let d = lon - centreLon;
      while (d > 180) d -= 360;
      while (d < -180) d += 360;
      return centreLon + d;
    };
    let minX = Infinity; let maxX = -Infinity;
    let minY = Infinity; let maxY = -Infinity;
    for (const t of territories) {
      for (const outline of t.outlines || []) {
        for (const [lat, lon] of outline) {
          const x = unwrap(lon); const y = lat * 1.28;
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
      }
    }
    const spanX = Math.max(1, maxX - minX); const spanY = Math.max(1, maxY - minY);
    const scale = Math.min(68 / spanX, 46 / spanY);
    const project = (lat, lon) => [
      (unwrap(lon) - (minX + maxX) / 2) * scale,
      (lat * 1.28 - (minY + maxY) / 2) * scale,
    ];
    return { project, scale, width: spanX * scale, height: spanY * scale };
  }, [territories]);
}

function tileGeometry(t, project) {
  // International territories merge many countries: keep far
  // more outlines so no member country vanishes from the tile.
  const outlines = [...(t.outlines || [])]
    .sort((a, b) => b.length - a.length).slice(0, 64);
  const shapes = [];
  for (const outline of outlines) {
    const stride = Math.max(1, Math.floor(outline.length / 60));
    const pts = [];
    for (let i = 0; i < outline.length; i += stride) {
      pts.push(project(outline[i][0], outline[i][1]));
    }
    if (pts.length < 3) continue;
    const shape = new THREE.Shape();
    pts.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
    shape.closePath();
    shapes.push(shape);
  }
  if (!shapes.length) return null;
  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth: 0.42, bevelEnabled: true, bevelThickness: 0.05,
    bevelSize: 0.05, bevelSegments: 1,
  });
  // Normalise UVs to the tile bounds so the flag wrap covers
  // the tile face and wraps its sides.
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const uv = geo.attributes.uv; const pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i,
      (pos.getX(i) - bb.min.x) / Math.max(0.001, bb.max.x - bb.min.x),
      (pos.getY(i) - bb.min.y) / Math.max(0.001, bb.max.y - bb.min.y));
  }
  return geo;
}

// One 3D soldier: helmet, torso, legs, rifle. Land Troops are
// soldiers on the tile — never a flat counter.
function Soldier({ position, color, scale = 1, rotationY = 0 }) {
  return (
    <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
      <mesh position={[-0.09, 0.22, 0]}>
        <boxGeometry args={[0.13, 0.44, 0.16]} />
        <meshStandardMaterial color="#1f2937" roughness={0.8} />
      </mesh>
      <mesh position={[0.09, 0.22, 0]}>
        <boxGeometry args={[0.13, 0.44, 0.16]} />
        <meshStandardMaterial color="#1f2937" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.66, 0]}>
        <capsuleGeometry args={[0.19, 0.34, 4, 10]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.08, 0]}>
        <sphereGeometry args={[0.16, 14, 12]} />
        <meshStandardMaterial color="#d6b48c" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.16, 0]}>
        <sphereGeometry args={[0.19, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#111827" roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[0.24, 0.72, 0.1]} rotation={[0, 0, -0.7]}>
        <boxGeometry args={[0.07, 0.72, 0.07]} />
        <meshStandardMaterial color="#030712" roughness={0.4} metalness={0.4} />
      </mesh>
    </group>
  );
}

function Tile({ t, project, owner, troops, selected, target, texture, onPick }) {
  const geo = useMemo(() => tileGeometry(t, project), [t, project]);
  const [cx, cy] = project(t.lat, t.lon);
  const badge = useMemo(
    () => badgeTexture(t.name, troops, owner?.color || '#888'),
    [t.name, troops, owner?.color]);
  useEffect(() => () => { geo?.dispose(); badge.dispose(); }, [geo, badge]);
  if (!geo || !owner) return null;
  const shown = Math.min(troops, 5);
  // Badge fits the tile: small divided pieces get small badges.
  const xs = (t.outlines || []).flatMap((o) => o.map(([, lon]) => lon));
  const badgeScale = Math.max(2.3, Math.min(5.0,
    (Math.max(...xs) - Math.min(...xs)) * 0.55));
  const offsets = [[0, 0], [-0.55, 0.3], [0.55, 0.3], [-0.4, -0.45], [0.4, -0.45]];
  return (
    <group>
      <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]}
        position={[0, selected ? 0.3 : 0, 0]}
        onClick={(e) => { e.stopPropagation(); onPick(t.id); }}>
        <meshStandardMaterial attach="material-0" map={texture || undefined}
          color={texture ? '#ffffff' : owner.color}
          emissive={selected ? '#d4af37' : target ? '#7f1d1d' : '#000000'}
          emissiveIntensity={selected ? 0.45 : target ? 0.55 : 0}
          roughness={0.6} />
        <meshStandardMaterial attach="material-1" map={texture || undefined}
          color={texture ? '#d8d8d8' : owner.color} roughness={0.75} />
      </mesh>
      {Array.from({ length: shown }, (_, i) => (
        <Soldier key={i} color={owner.color} scale={0.62}
          rotationY={(i * 1.3) % Math.PI}
          position={[cx + offsets[i][0], 0.48 + (selected ? 0.3 : 0), -cy + offsets[i][1]]} />
      ))}
      <sprite position={[cx, 2.05 + (selected ? 0.3 : 0), -cy]}
        scale={[badgeScale, badgeScale * 0.47, 1]}>
        <spriteMaterial map={badge} transparent depthWrite={false} />
      </sprite>
    </group>
  );
}

// Missile (Airstrike) + mushroom cloud (Nuke) + soldier drop
// (Land Troops), driven by the last trade/battle event.
function BattleFx({ event, territories, project }) {
  const group = useRef();
  const missile = useRef();
  const cloud = useRef();
  const drop = useRef();
  const types = event?.types || [];
  const hasMissile = types.includes('airstrike') || types.includes('wild');
  const hasNuke = types.includes('nuke') || types.includes('wild');
  const hasDrop = types.includes('land') || types.includes('wild');
  const targetId = event?.to || event?.territoryId;
  const target = territories.find((t) => t.id === targetId) || territories[0];
  const [tx, ty] = target ? project(target.lat, target.lon) : [0, 0];
  useFrame(() => {
    if (!event || !group.current) return;
    const p = Math.min(1, (Date.now() - event.at) / 2600);
    group.current.visible = p < 1;
    if (missile.current) {
      const q = Math.min(1, p * 1.6);
      missile.current.position.set(
        -34 + (tx + 34) * q,
        2 + Math.sin(q * Math.PI) * 13,
        20 + (-ty - 20) * q);
      missile.current.rotation.z = -0.9 + q * 1.5;
      missile.current.visible = hasMissile && q < 1;
    }
    if (cloud.current) {
      const q = Math.max(0, Math.min(1, (p - 0.25) / 0.75));
      cloud.current.visible = hasNuke && q > 0;
      cloud.current.scale.setScalar(0.3 + q * 2.6);
      cloud.current.position.y = q * 2.2;
      cloud.current.traverse((o) => {
        if (o.material) o.material.opacity = 0.92 * (1 - q * 0.55);
      });
    }
    if (drop.current) {
      const q = Math.min(1, p * 1.4);
      drop.current.visible = hasDrop;
      drop.current.position.y = (1 - q) * 9;
    }
  });
  if (!event || !(hasMissile || hasNuke || hasDrop)) return null;
  return (
    <group ref={group}>
      <group ref={missile}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.22, 0.3, 2.4, 12]} />
          <meshStandardMaterial color="#e5e7eb" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[1.55, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.3, 0.8, 12]} />
          <meshStandardMaterial color="#b91c1c" metalness={0.4} roughness={0.35} />
        </mesh>
        <mesh position={[-1.7, 0, 0]}>
          <sphereGeometry args={[0.55, 12, 10]} />
          <meshBasicMaterial color="#f59e0b" transparent opacity={0.85} />
        </mesh>
        <pointLight color="#f59e0b" intensity={30} distance={18} />
      </group>
      <group ref={cloud} position={[tx, 0.6, -ty]}>
        <mesh position={[0, 1.6, 0]}>
          <cylinderGeometry args={[0.55, 1.05, 3.2, 14]} />
          <meshStandardMaterial color="#f97316" transparent opacity={0.9}
            emissive="#ea580c" emissiveIntensity={0.9} />
        </mesh>
        <mesh position={[0, 3.6, 0]} scale={[1.7, 0.85, 1.7]}>
          <sphereGeometry args={[1.5, 20, 16]} />
          <meshStandardMaterial color="#fdba74" transparent opacity={0.92}
            emissive="#f97316" emissiveIntensity={1.1} />
        </mesh>
        <mesh position={[0, 0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.2, 2.6, 32]} />
          <meshBasicMaterial color="#facc15" transparent opacity={0.55} side={THREE.DoubleSide} />
        </mesh>
        <pointLight color="#fb923c" intensity={60} distance={30} position={[0, 3, 0]} />
      </group>
      <group ref={drop} position={[tx, 0.5, -ty]}>
        {[-1.1, 0, 1.1].map((x, i) => (
          <Soldier key={i} color="#d4af37" scale={0.8}
            position={[x, 0, (i - 1) * 0.7]} rotationY={i} />
        ))}
      </group>
    </group>
  );
}

function Dice({ roll }) {
  const group = useRef();
  const dice = useMemo(() => {
    if (!roll) return [];
    return [
      ...roll.attacker.map((v) => ({ v, ink: '#facc15' })),
      ...roll.defender.map((v) => ({ v, ink: '#f8fafc' })),
    ];
  }, [roll]);
  const textures = useMemo(() => dice.map((d) => diceFaceTexture(d.v, d.ink)), [dice]);
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);
  useFrame(() => {
    if (!group.current || !roll) return;
    const p = Math.min(1, (Date.now() - roll.at) / 950);
    const spin = (1 - p) * (1 - p) * Math.PI * 6;
    group.current.rotation.set(spin, spin * 0.7, spin * 0.4);
    group.current.position.y = 5.2 + Math.sin(p * Math.PI) * 2.4;
  });
  if (!roll) return null;
  return (
    <group ref={group} position={[0, 5.2, 15]}>
      {dice.map((d, i) => (
        <mesh key={i} position={[(i - (dice.length - 1) / 2) * 2.3, 0, 0]}>
          <boxGeometry args={[1.9, 1.9, 1.9]} />
          {[0, 1, 2, 3, 4, 5].map((f) => (
            <meshStandardMaterial key={f} attach={`material-${f}`}
              map={textures[i]} roughness={0.35} metalness={0.25} />
          ))}
        </mesh>
      ))}
    </group>
  );
}

// The game adjusts the map clicked: framing eases to the
// picked territory, back to the whole divided board on clear.
function CameraRig({ focus, boardSpan }) {
  const controls = useThree((s) => s.controls);
  const camera = useThree((s) => s.camera);
  const until = useRef(0);
  useEffect(() => { until.current = Date.now() + 1400; }, [focus]);
  useFrame(() => {
    if (!controls || Date.now() > until.current) return;
    const target = focus
      ? new THREE.Vector3(focus[0], 0, -focus[1])
      : new THREE.Vector3(0, 0, 0);
    const dist = focus ? 30 : Math.max(46, boardSpan * 0.95);
    const desired = target.clone().add(new THREE.Vector3(0, dist * 0.82, dist * 0.62));
    controls.target.lerp(target, 0.08);
    camera.position.lerp(desired, 0.08);
    controls.update();
  });
  return null;
}

export default function RiskBoard3D({ territories, state, selected, targets, onPick }) {
  const { project, width, height } = useProjection(territories);
  const [textures, setTextures] = useState({});
  useEffect(() => {
    let live = true;
    Promise.all(state.players.map(async (p) => [p.id, await flagWrapTexture(p)]))
      .then((pairs) => { if (live) setTextures(Object.fromEntries(pairs)); });
    return () => { live = false; };
  }, [state.players]);
  const focusT = territories.find((t) => t.id === selected);
  const focus = focusT ? project(focusT.lat, focusT.lon) : null;
  const boardSpan = Math.max(width, height);
  return (
    <Canvas camera={{ position: [0, 42, 34], fov: 46, near: 0.1, far: 400 }}
      dpr={[1, 1.8]} style={{ background: '#050507' }}>
      <color attach="background" args={['#050507']} />
      <fog attach="fog" args={['#050507', 90, 190]} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[24, 42, 18]} intensity={1.9} color="#fff7e0" />
      <pointLight position={[0, 18, 0]} intensity={220} distance={120} color="#d4af37" />
      {/* Black-marble sea table under the divided map. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.32, 0]}
        onClick={() => onPick(null)}>
        <planeGeometry args={[width + 22, height + 22]} />
        <meshStandardMaterial color="#0b1220" roughness={0.85} metalness={0.15} />
      </mesh>
      {territories.map((t) => {
        const owner = state.players.find((p) => p.id === state.owners[t.id]);
        return (
          <Tile key={t.id} t={t} project={project} owner={owner}
            troops={state.troops[t.id] || 1}
            selected={selected === t.id}
            target={!!targets?.has(t.id)}
            texture={owner ? textures[owner.id] : null}
            onPick={onPick} />
        );
      })}
      <BattleFx event={state.lastEvent} territories={territories} project={project} />
      <Dice roll={state.lastRoll} />
      <OrbitControls makeDefault enableDamping dampingFactor={0.12}
        maxPolarAngle={Math.PI / 2.15} minDistance={12} maxDistance={130} />
      <CameraRig focus={focus} boardSpan={boardSpan} />
    </Canvas>
  );
}
