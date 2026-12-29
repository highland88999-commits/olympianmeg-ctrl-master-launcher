'use client';

// components/risk-mode/RiskBoard3D.jsx — the 3D divided-map
// board. Every territory is an extruded tile wearing its
// holding side's flag wrap (the random country side's actual
// flag under a transparent blue star wrap, over the
// black-marble/gold flag-wrap-minus-omega graphic, wrapped
// around the tile sides). Armies stand on the
// tile as 3D soldiers with a troop-number badge. Dice are the
// approved black wrap with gold Omega + numbers. Airstrike
// trades fly missiles (not infantry), Nuke trades raise the
// mushroom cloud, Land Troops drop soldiers, Wild Combo does
// all three. Clicking a territory adjusts the map to it.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { fitDistance } from '@/lib/risk-mode/board';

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
// Transparent blue star wrap (Merlin, Dec 28 2026): a field
// of see-through blue stars laid OVER the country flag — the
// flag stays visible beneath, the stars are the wrap.
function blueStarWrap(ctx, width, height) {
  ctx.fillStyle = 'rgba(29,78,216,0.12)';
  ctx.fillRect(0, 0, width, height);
  const star = (cx, cy, r) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = cx + Math.cos(a) * rad; const y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(37,99,235,0.34)'; ctx.fill();
    ctx.strokeStyle = 'rgba(191,219,254,0.75)'; ctx.lineWidth = 2.5; ctx.stroke();
  };
  let row = 0;
  for (let y = 42; y < height + 40; y += 82, row++) {
    for (let x = (row % 2 ? 88 : 42); x < width + 40; x += 92) {
      star(x, y, 27);
    }
  }
}

// One side's flag wrap texture: actual flag cover-fitted, the
// transparent blue star wrap over it, the
// flag-wrap-minus-omega marble/gold frame over its edges, and
// a light seat-colour wash so sides read at a glance. A side
// whose flag image fails still gets its seat colour + country
// name — never a blank or white tile.
async function flagWrapTexture(player) {
  const [flag, wrap] = await Promise.all([
    loadImage(player.flag), loadImage(WRAP_SRC),
  ]);
  const c = document.createElement('canvas');
  c.width = 512; c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = player.color || '#111827'; ctx.fillRect(0, 0, 512, 384);
  if (flag) {
    const scale = Math.max(512 / flag.naturalWidth, 384 / flag.naturalHeight);
    const w = flag.naturalWidth * scale; const h = flag.naturalHeight * scale;
    ctx.drawImage(flag, (512 - w) / 2, (384 - h) / 2, w, h);
  } else if (player.flagCountry) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px system-ui';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(player.flagCountry.toUpperCase(), 256, 192);
  }
  ctx.fillStyle = `${player.color}26`; ctx.fillRect(0, 0, 512, 384);
  blueStarWrap(ctx, 512, 384);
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
// Army count badge (Risk mobile styling, Merlin Dec 29):
// a plain circle in the owner's colour centred on the
// territory, white ring, white numeral dominant. The name
// is a separate label that only appears as you zoom in
// (or on the selected/target tile) so the board reads as
// counts first, names second.
function badgeTexture(troops, color) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.beginPath(); ctx.arc(128, 128, 112, 0, Math.PI * 2);
  ctx.fillStyle = color; ctx.fill();
  ctx.lineWidth = 14; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  ctx.beginPath(); ctx.arc(128, 128, 96, 0, Math.PI * 2);
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.stroke();
  const label = String(troops);
  let fontPx = label.length > 2 ? 104 : 138;
  ctx.font = `900 ${fontPx}px system-ui`;
  while (ctx.measureText(label).width > 168 && fontPx > 60) {
    fontPx -= 8; ctx.font = `900 ${fontPx}px system-ui`;
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.strokeText(label, 128, 134);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, 128, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function nameTexture(name) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 112;
  const ctx = c.getContext('2d');
  let label = name;
  let fontPx = 56;
  ctx.font = `900 ${fontPx}px system-ui`;
  while (ctx.measureText(label).width > 470 && fontPx > 32) {
    fontPx -= 4; ctx.font = `900 ${fontPx}px system-ui`;
  }
  while (label.length > 4 && ctx.measureText(label).width > 470) {
    label = `${label.slice(0, -2)}…`;
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(3,6,12,0.92)';
  ctx.strokeText(label, 256, 58);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, 256, 58);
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

function Tile({ t, project, owner, troops, selected, target, texture, onPick, badgeBase, nearest, nameZoomDist }) {
  const geo = useMemo(() => tileGeometry(t, project), [t, project]);
  const [cx, cy] = project(t.lat, t.lon);
  const badge = useMemo(
    () => badgeTexture(troops, owner?.color || '#888'),
    [troops, owner?.color]);
  const nameTex = useMemo(() => nameTexture(t.name), [t.name]);
  const nameRef = useRef();
  const ringRef = useRef();
  useEffect(() => () => { geo?.dispose(); badge.dispose(); nameTex.dispose(); },
    [geo, badge, nameTex]);
  // Names appear on zoom (Risk mobile): fade the name in
  // once the camera is closer than nameZoomDist; the
  // selected/target tile always names itself. The selected
  // ring pulses bright so the pick is unmistakable.
  useFrame(({ camera, clock }) => {
    if (nameRef.current) {
      const dist = camera.position.distanceTo(
        new THREE.Vector3(cx, 0, -cy));
      const zoomed = dist < nameZoomDist;
      nameRef.current.visible = selected || target || zoomed;
      if (nameRef.current.material) {
        nameRef.current.material.opacity = (selected || target) ? 1
          : Math.max(0, Math.min(1, (nameZoomDist - dist) / 14));
      }
    }
    if (ringRef.current) {
      const pulse = 1 + Math.sin(clock.elapsedTime * 4.2) * 0.08;
      ringRef.current.scale.setScalar(pulse);
      ringRef.current.material.opacity = 0.75
        + Math.sin(clock.elapsedTime * 4.2) * 0.25;
    }
  });
  if (!geo || !owner) return null;
  const shown = Math.min(troops, 5);
  // Board legibility first (Merlin, Dec 28 2026): the label
  // is sized from the BOARD, not the tile, so small divided
  // pieces (PEI, the Atlantic provinces) still read on a
  // phone. Crowded labels lift to different heights instead
  // of shrinking back to unreadable.
  const badgeScale = Math.max(1.7, Math.min(badgeBase * 0.34, nearest * 0.52));
  const soldierScale = Math.max(0.42, Math.min(0.7, badgeScale / 3.4));
  const offsets = [[-0.85, 0.55], [0.85, 0.55], [-0.95, -0.5], [0.95, -0.5], [0, 0.95]];
  return (
    <group>
      <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]}
        position={[0, selected ? 0.3 : 0, 0]}
        onClick={(e) => { e.stopPropagation(); onPick(t.id); }}>
        <meshBasicMaterial attach="material-0" map={texture || undefined}
          toneMapped={false}
          color={texture
            ? (selected ? '#ffe08a' : target ? '#ff9d9d' : '#ffffff')
            : owner.color} />
        <meshStandardMaterial attach="material-1" map={texture || undefined}
          color={texture ? '#8f8f8f' : owner.color} roughness={0.8} />
      </mesh>
      {selected ? (
        <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}
          position={[cx, 0.62, -cy]}>
          <ringGeometry args={[badgeScale * 0.72, badgeScale * 0.92, 48]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.95}
            side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
        </mesh>
      ) : null}
      {Array.from({ length: shown }, (_, i) => (
        <Soldier key={i} color={owner.color} scale={soldierScale}
          rotationY={(i * 1.3) % Math.PI}
          position={[cx + offsets[i][0] * badgeScale * 0.62,
            0.48 + (selected ? 0.3 : 0),
            -cy + offsets[i][1] * badgeScale * 0.62]} />
      ))}
      {/* Army badge centred on the territory, dominant. */}
      <sprite position={[cx, 1.35 + (selected ? 0.3 : 0), -cy]}
        scale={[badgeScale, badgeScale, 1]}>
        <spriteMaterial map={badge} transparent depthWrite={false} />
      </sprite>
      {/* Name label: zoom / selected / target only. */}
      <sprite ref={nameRef}
        position={[cx, 1.35 + badgeScale * 0.78 + (selected ? 0.3 : 0), -cy]}
        scale={[badgeScale * 2.6, badgeScale * 0.57, 1]}>
        <spriteMaterial map={nameTex} transparent depthWrite={false} opacity={0} />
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
// picked territory, back to the divided board on clear/FIT.
function CameraRig({ focus, width, height, viewReset }) {
  const controls = useThree((s) => s.controls);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const aspect = size.width / Math.max(1, size.height);
  const until = useRef(0);
  useEffect(() => { until.current = Date.now() + 1400; },
    [focus, aspect, viewReset]);
  useFrame(() => {
    if (!controls || Date.now() > until.current) return;
    const target = focus
      ? new THREE.Vector3(focus[0], 0, -focus[1])
      : new THREE.Vector3(0, 0, 0);
    const boardDist = fitDistance(width, height, aspect);
    const dist = focus
      ? Math.max(20, Math.min(46, boardDist * 0.5))
      : boardDist;
    const desired = target.clone().add(new THREE.Vector3(0, dist * 0.82, dist * 0.62));
    controls.target.lerp(target, 0.08);
    camera.position.lerp(desired, 0.08);
    controls.update();
  });
  return null;
}

export default function RiskBoard3D({ territories, state, selected, targets, onPick, viewReset }) {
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
  // Label size from board + territory count: Canada's 13
  // tiles get big labels, a 60-territory world smaller ones.
  const badgeBase = Math.max(4.2, Math.min(9.6,
    (boardSpan / Math.sqrt(Math.max(1, territories.length))) * 0.5));
  const centres = territories.map((t) => project(t.lat, t.lon));
  const nearestFor = (i) => {
    let best = Infinity;
    centres.forEach(([x, y], j) => {
      if (j === i) return;
      const d = Math.hypot(x - centres[i][0], y - centres[i][1]);
      if (d < best) best = d;
    });
    return best === Infinity ? badgeBase : best;
  };
  return (
    <Canvas camera={{ position: [0, 58, 44], fov: 46, near: 0.1, far: 600 }}
      dpr={[1, 1.8]} style={{ background: '#050507' }}>
      <color attach="background" args={['#050507']} />
      <fog attach="fog" args={['#050507', 160, 380]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[24, 42, 18]} intensity={1.15} color="#fff7e0" />
      <pointLight position={[0, 18, 0]} intensity={70} distance={120} color="#d4af37" />
      {/* Black-marble sea table under the divided map. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.32, 0]}
        onClick={() => onPick(null)}>
        <planeGeometry args={[width + 22, height + 22]} />
        <meshStandardMaterial color="#0b1220" roughness={0.85} metalness={0.15} />
      </mesh>
      {territories.map((t, i) => {
        const owner = state.players.find((p) => p.id === state.owners[t.id]);
        return (
          <Tile key={t.id} t={t} project={project} owner={owner}
            troops={state.troops[t.id] || 1}
            selected={selected === t.id}
            target={!!targets?.has(t.id)}
            texture={owner ? textures[owner.id] : null}
            onPick={onPick} badgeBase={badgeBase} nearest={nearestFor(i)}
            nameZoomDist={Math.max(36, boardSpan * 0.92)} />
        );
      })}
      <BattleFx event={state.lastEvent} territories={territories} project={project} />
      <Dice roll={state.lastRoll} />
      <OrbitControls makeDefault enableDamping dampingFactor={0.12}
        enablePan screenSpacePanning
        maxPolarAngle={Math.PI / 2.15} minDistance={8} maxDistance={260} />
      <CameraRig focus={focus} width={width} height={height} viewReset={viewReset} />
    </Canvas>
  );
}
