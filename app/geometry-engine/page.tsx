// @ts-nocheck
/* eslint-disable */
// app/geometry-engine/page.tsx — Geometry Engine, rebuilt Dec 17, 2026.
//
// WHY IT WAS BLACK AND THE SHAPES DID NOTHING (root cause): the old
// page rendered a plain black div until the auth session resolved,
// but the scene effect ran once on first mount while that gate was
// still up — canvasContainerRef.current was null, the effect returned
// before creating any scene, and it never re-ran. The shape buttons
// called window.createNewGeometry, assigned only inside that dead
// effect, so taps did nothing. Fixed by construction: the canvas
// always renders, the scene builds in an effect keyed on it, every
// action is React state (no window globals), and there is no auth
// gate in front of a local tool.
//
// Now: every primitive + every Olympus object archetype (52, the
// Dream Engine lexicon shapes), every graphic in the catalog (1,241)
// as a wrap, and upload your own picture to extrude it into an object
// (silhouette + brightness depth — honest: a photo has no hidden back
// side, so this is an extrusion, not a true 3D reconstruction).
// Circle orbs, labels beneath, no ghost double-text (single opaque
// keyed panels, no transitions), text selection off.
'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { guardCanvasContext } from '../../lib/scene-context-guard.js';
import {
  PRIMITIVES, OLYMPUS_OBJECTS, searchObjects, searchCatalog,
  imageGridToCells, orbitPosition, clampPhi, clampRadius,
} from '@/lib/geometry-engine/objects';
import { wrapBackground } from '@/lib/geometry-engine/wraps';

const COLOURS = ['#08f7fe', '#fe53bb', '#ffd700', '#7c3aed', '#34d399', '#f97316', '#e5e7eb', '#1f2937'];

function primitiveGeometry(id) {
  switch (id) {
    case 'torus': return new THREE.TorusGeometry(1.15, 0.42, 32, 64);
    case 'knot': return new THREE.TorusKnotGeometry(0.85, 0.3, 160, 24);
    case 'cylinder': return new THREE.CylinderGeometry(1, 1, 2.2, 48);
    case 'cone': return new THREE.ConeGeometry(1.2, 2.3, 48);
    case 'cube': return new THREE.BoxGeometry(1.9, 1.9, 1.9);
    case 'icosahedron': return new THREE.IcosahedronGeometry(1.45, 1);
    case 'octahedron': return new THREE.OctahedronGeometry(1.55, 0);
    case 'dodecahedron': return new THREE.DodecahedronGeometry(1.45, 0);
    case 'tetrahedron': return new THREE.TetrahedronGeometry(1.7, 0);
    case 'capsule': return new THREE.CapsuleGeometry(0.8, 1.2, 8, 24);
    case 'ring': return new THREE.TorusGeometry(1.25, 0.16, 16, 72);
    case 'plane': return new THREE.PlaneGeometry(2.6, 2.6, 1, 1);
    case 'pyramid': return new THREE.ConeGeometry(1.5, 2.2, 4);
    default: return new THREE.SphereGeometry(1.45, 64, 48);
  }
}

// Composite builders for the 52 Olympus archetypes: grouped primitives
// in the shared wrap material, ~2.4 units tall, centred on origin.
function archetypeGroup(id, mat, glowMat) {
  const g = new THREE.Group();
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, m || mat);
    mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz);
    g.add(mesh); return mesh;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const sph = (r) => new THREE.SphereGeometry(r, 32, 24);
  const cyl = (r1, r2, h, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
  const cone = (r, h, s = 24) => new THREE.ConeGeometry(r, h, s);
  switch (id) {
    case 'house': add(box(1.8, 1.2, 1.6), mat, 0, -0.5, 0); add(cone(1.5, 1, 4), glowMat, 0, 0.6, 0, 0, Math.PI / 4); add(box(0.4, 0.7, 0.08), glowMat, 0, -0.75, 0.82); break;
    case 'castle': add(box(1.9, 1.4, 1.2), mat, 0, -0.4, 0); [-0.95, 0.95].forEach((x) => { add(cyl(0.34, 0.38, 2), mat, x, -0.1, 0); add(cone(0.48, 0.7), glowMat, x, 1.25, 0); }); add(box(0.5, 0.9, 0.08), glowMat, 0, -0.65, 0.62); break;
    case 'tower': case 'pillar': case 'obelisk': case 'monolith': add(cyl(0.55, 0.75, 2.6, id === 'monolith' ? 4 : 24), mat, 0, 0, 0); add(sph(0.3), glowMat, 0, 1.55, 0); break;
    case 'lighthouse': add(cyl(0.42, 0.62, 2.2), mat, 0, -0.2, 0); add(cyl(0.34, 0.34, 0.45), glowMat, 0, 1.1, 0); add(cone(0.5, 0.55), mat, 0, 1.6, 0); break;
    case 'arch': case 'gate': case 'door': [-0.8, 0.8].forEach((x) => add(box(0.35, 2.2, 0.35), mat, x, -0.1, 0)); add(box(2, 0.4, 0.4), glowMat, 0, 1.15, 0); if (id === 'door') add(box(1.2, 2, 0.1), glowMat, 0, -0.2, 0); break;
    case 'bridge': add(box(2.8, 0.18, 0.9), mat, 0, 0.25, 0); [-1.1, 1.1].forEach((x) => add(box(0.3, 1.4, 0.8), mat, x, -0.55, 0)); add(new THREE.TorusGeometry(1.15, 0.07, 10, 40, Math.PI), glowMat, 0, 0.35, 0.45); break;
    case 'staircase': for (let i = 0; i < 6; i++) add(box(1.6, 0.22, 0.42), i % 2 ? glowMat : mat, 0, -1 + i * 0.36, 0.9 - i * 0.36); break;
    case 'wall': add(box(2.6, 1.7, 0.3), mat, 0, -0.15, 0); for (let i = -2; i <= 2; i++) add(box(0.34, 0.34, 0.34), glowMat, i * 0.52, 0.85, 0); break;
    case 'dome': add(sph(1.3), mat, 0, -0.35, 0).scale.y = 0.75; add(cyl(1.35, 1.45, 0.5), glowMat, 0, -0.95, 0); add(sph(0.2), glowMat, 0, 0.85, 0); break;
    case 'pyramid': add(cone(1.6, 2.2, 4), mat, 0, 0, 0, 0, Math.PI / 4); add(sph(0.22), glowMat, 0, 1.35, 0); break;
    case 'mountain': case 'floating-rock': add(cone(1.5, 2.4, 7), mat, 0, 0, 0); add(cone(0.55, 0.8, 7), glowMat, 0, 0.95, 0); break;
    case 'island': add(cyl(1.4, 0.4, 1.1, 9), mat, 0, -0.5, 0); add(cyl(0.09, 0.13, 0.9), mat, 0.2, 0.45, 0); add(sph(0.55), glowMat, 0.2, 1.1, 0); break;
    case 'tree': case 'mushroom': add(cyl(0.16, 0.26, 1.3), mat, 0, -0.55, 0); if (id === 'tree') { add(cone(0.95, 1.7), glowMat, 0, 0.65, 0); } else { add(sph(0.95), glowMat, 0, 0.45, 0).scale.y = 0.55; } break;
    case 'crystal': add(new THREE.OctahedronGeometry(1, 0), glowMat, 0, 0.15, 0).scale.set(0.65, 1.35, 0.65); add(new THREE.OctahedronGeometry(0.55, 0), mat, 0.75, -0.55, 0.3).scale.y = 1.4; add(new THREE.OctahedronGeometry(0.45, 0), mat, -0.7, -0.7, -0.2).scale.y = 1.3; break;
    case 'ring': add(new THREE.TorusGeometry(1.2, 0.22, 20, 64), glowMat, 0, 0, 0); break;
    case 'sphere': add(sph(1.35), mat, 0, 0, 0); add(new THREE.TorusGeometry(1.65, 0.06, 10, 64), glowMat, 0, 0, 0, Math.PI / 2.4); break;
    case 'clock': add(cyl(1.25, 1.25, 0.22, 40), mat, 0, 0, 0, Math.PI / 2); add(box(0.09, 0.85, 0.06), glowMat, 0, 0.3, 0.15); add(box(0.7, 0.09, 0.06), glowMat, 0.28, 0, 0.15); break;
    case 'candle': add(cyl(0.42, 0.48, 1.5), mat, 0, -0.45, 0); add(sph(0.24), glowMat, 0, 0.65, 0).scale.y = 1.7; break;
    case 'mirror': add(cyl(1.05, 1.05, 0.1, 40), glowMat, 0, 0.35, 0, Math.PI / 2); add(cyl(0.09, 0.09, 1), mat, 0, -0.95, 0); break;
    case 'boat': add(box(2.2, 0.55, 0.9), mat, 0, -0.75, 0); add(cyl(0.06, 0.06, 1.9), mat, 0, 0.35, 0); add(cone(0.75, 1.5, 3), glowMat, 0.42, 0.4, 0, 0, 0, -0.12).scale.z = 0.12; break;
    case 'book': add(box(1.5, 2, 0.32), mat, 0, 0, 0, 0, -0.35); add(box(1.34, 1.84, 0.36), glowMat, 0.05, 0, 0, 0, -0.35); break;
    case 'key': add(new THREE.TorusGeometry(0.55, 0.16, 14, 40), glowMat, -0.75, 0.55, 0); add(cyl(0.13, 0.13, 1.7), glowMat, 0.35, -0.25, 0, 0, 0, Math.PI / 4); add(box(0.42, 0.16, 0.16), glowMat, 0.95, -0.75, 0); break;
    case 'eye': add(sph(1.15), mat, 0, 0, 0).scale.set(1.25, 0.72, 0.72); add(sph(0.45), glowMat, 0, 0, 0.62); add(sph(0.2), mat, 0, 0, 0.95); break;
    case 'moon': add(sph(1.2), glowMat, 0, 0, 0); add(sph(1.02), mat, 0.55, 0.28, 0.42); break;
    case 'sun': add(sph(0.85), glowMat, 0, 0, 0); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; add(cone(0.16, 0.65), glowMat, Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0, 0, 0, a - Math.PI / 2); } break;
    case 'star': case 'heart': {
      const shape = new THREE.Shape();
      if (id === 'star') { for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 0.55 : 1.3; const x = Math.cos(a) * r; const y = Math.sin(a) * r; i ? shape.lineTo(x, y) : shape.moveTo(x, y); } shape.closePath(); }
      else { shape.moveTo(0, -1.1); shape.bezierCurveTo(-1.5, -0.1, -0.9, 1.1, 0, 0.45); shape.bezierCurveTo(0.9, 1.1, 1.5, -0.1, 0, -1.1); }
      add(new THREE.ExtrudeGeometry(shape, { depth: 0.45, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08 }), glowMat, 0, 0, -0.22);
      break;
    }
    case 'chair': add(box(1, 0.16, 1), mat, 0, -0.15, 0); add(box(1, 1.2, 0.14), mat, 0, 0.55, -0.45); [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]].forEach(([x, z]) => add(cyl(0.06, 0.06, 0.95), glowMat, x, -0.7, z)); break;
    case 'table': add(cyl(1.25, 1.25, 0.16, 36), mat, 0, 0.55, 0); add(cyl(0.14, 0.2, 1.5), glowMat, 0, -0.25, 0); add(cyl(0.65, 0.75, 0.14, 28), mat, 0, -1.05, 0); break;
    case 'lamp': add(cyl(0.55, 0.7, 0.16, 28), mat, 0, -1.1, 0); add(cyl(0.07, 0.07, 1.5), mat, 0, -0.3, 0); add(cone(0.85, 0.95, 28), glowMat, 0, 0.85, 0); break;
    case 'sword': add(box(0.16, 1.9, 0.05), glowMat, 0, 0.55, 0); add(cone(0.16, 0.5, 4), glowMat, 0, 1.72, 0); add(box(0.85, 0.13, 0.13), mat, 0, -0.45, 0); add(cyl(0.09, 0.09, 0.65), mat, 0, -0.85, 0); add(sph(0.16), glowMat, 0, -1.25, 0); break;
    case 'crown': add(cyl(0.95, 1.05, 0.7, 24), glowMat, 0, -0.35, 0); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; add(cone(0.24, 0.8), glowMat, Math.cos(a) * 0.88, 0.35, Math.sin(a) * 0.88); } break;
    case 'flower': add(cyl(0.06, 0.08, 1.5), mat, 0, -0.55, 0); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; add(sph(0.42), glowMat, Math.cos(a) * 0.55, 0.55, Math.sin(a) * 0.55).scale.y = 0.45; } add(sph(0.34), mat, 0, 0.62, 0); break;
    case 'cloud': [[0, 0, 0, 0.85], [-0.75, -0.15, 0, 0.6], [0.75, -0.12, 0, 0.65], [0.2, 0.4, 0, 0.6]].forEach(([x, y, z, r]) => add(sph(r), mat, x, y, z).scale.y = 0.68); break;
    case 'creature': add(sph(0.85), mat, 0, -0.15, 0).scale.set(1, 0.85, 1.25); add(sph(0.5), mat, 0, 0.55, 0.85); [-0.32, 0.32].forEach((x) => { add(cone(0.16, 0.55), glowMat, x, 1.05, 0.8); add(sph(0.09), glowMat, x * 0.6, 0.62, 1.28); }); [[-0.45, 0.5], [0.45, 0.5], [-0.45, -0.6], [0.45, -0.6]].forEach(([x, z]) => add(cyl(0.14, 0.16, 0.8), mat, x, -0.95, z)); add(cone(0.2, 1), glowMat, 0, 0.05, -1.25, -1.15); break;
    case 'vehicle': add(box(2.3, 0.55, 1.1), mat, 0, -0.45, 0); add(box(1.25, 0.55, 1), glowMat, -0.1, 0.08, 0); [[-0.8, 0.58], [0.8, 0.58], [-0.8, -0.58], [0.8, -0.58]].forEach(([x, z]) => add(cyl(0.34, 0.34, 0.2, 24), mat, x, -0.85, z, Math.PI / 2)); break;
    case 'figure': add(sph(0.42), glowMat, 0, 0.95, 0); add(cyl(0.34, 0.46, 1.15), mat, 0, 0.05, 0); [-0.55, 0.55].forEach((x) => add(cyl(0.11, 0.13, 0.95), mat, x, 0.05, 0, 0, 0, x > 0 ? -0.35 : 0.35)); [-0.24, 0.24].forEach((x) => add(cyl(0.14, 0.16, 0.95), mat, x, -0.95, 0)); break;
    case 'tent': add(cone(1.5, 1.9, 4), mat, 0, -0.1, 0, 0, Math.PI / 4); add(box(0.55, 0.85, 0.08), glowMat, 0, -0.6, 0.78); break;
    case 'rainbow': [1.35, 1.12, 0.9].forEach((r, i) => add(new THREE.TorusGeometry(r, 0.11, 12, 48, Math.PI), i % 2 ? mat : glowMat, 0, -0.55, 0)); break;
    case 'egg': add(sph(0.95), mat, 0, 0, 0).scale.y = 1.3; add(new THREE.TorusGeometry(0.72, 0.07, 10, 40), glowMat, 0, 0.1, 0, Math.PI / 2.3); break;
    case 'guitar': add(sph(0.85), mat, -0.35, -0.65, 0).scale.set(1, 1.1, 0.42); add(sph(0.3), glowMat, -0.35, -0.55, 0.34); add(box(0.2, 1.7, 0.14), mat, 0.55, 0.65, 0, 0, 0, -0.55); break;
    case 'piano': add(box(2.1, 0.5, 1.15), mat, 0, -0.15, 0); add(box(2.1, 0.14, 1.15), glowMat, -0.25, 0.55, -0.3, -0.5); [-0.9, 0.9].forEach((x) => add(box(0.16, 0.85, 0.16), mat, x, -0.8, 0.4)); add(box(1.9, 0.08, 0.34), glowMat, 0, 0.02, 0.68); break;
    case 'windmill': add(cyl(0.55, 0.85, 2.1), mat, 0, -0.25, 0); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; add(box(0.3, 1.25, 0.06), glowMat, Math.cos(a) * 0.72, 0.95 + Math.sin(a) * 0.72, 0.55, 0, 0, a - Math.PI / 2); } break;
    case 'waterfall': add(box(1.5, 2.5, 0.16), glowMat, 0, 0.1, 0); add(cyl(1.05, 1.2, 0.3, 28), mat, 0, -1.2, 0.25); [-0.95, 0.95].forEach((x) => add(cone(0.6, 1.7, 7), mat, x, -0.35, -0.15)); break;
    case 'water-plane': add(cyl(1.45, 1.45, 0.14, 40), glowMat, 0, -0.7, 0); add(sph(0.5), mat, 0.4, 0.15, 0).scale.y = 0.6; break;
    default: add(new THREE.IcosahedronGeometry(1.3, 1), mat, 0, 0, 0);
  }
  return g;
}

function Orb({ label, glyph, onClick, active }) {
  return (
    <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
      <button type="button" aria-label={label} aria-pressed={active != null ? !!active : undefined} onClick={onClick}
        style={{ width: 54, height: 54, borderRadius: '50%', border: active ? '2px solid #ffd700' : '2px solid rgba(0,242,255,0.55)', background: active ? 'rgba(0,242,255,0.22)' : 'rgba(5,8,16,0.92)', color: '#fff', fontSize: 20, cursor: 'pointer', touchAction: 'manipulation' }}>
        <span aria-hidden="true">{glyph}</span>
      </button>
      <span style={{ fontSize: 9, letterSpacing: 1.2, color: '#cfe9ff', fontWeight: 700 }}>{label}</span>
    </span>
  );
}

export default function GeometryEngine() {
  const hostRef = useRef(null);
  const stateRef = useRef({});
  const [panel, setPanel] = useState('shapes'); // shapes | objects | wrap | upload | null
  const [selected, setSelected] = useState({ kind: 'primitive', id: 'knot', label: 'Torus Knot' });
  const [colour, setColour] = useState('#08f7fe');
  const [spin, setSpin] = useState(true);
  const [wire, setWire] = useState(false);
  const [query, setQuery] = useState('');
  const [wrapQuery, setWrapQuery] = useState('');
  const [catalog, setCatalog] = useState(null);
  const [wrapName, setWrapName] = useState('');
  const [notice, setNotice] = useState('');
  const fileRef = useRef(null);

  const results = useMemo(() => searchObjects(query), [query]);
  const wrapResults = useMemo(() => (catalog ? searchCatalog(catalog, wrapQuery, 48) : []), [catalog, wrapQuery]);

  // Scene: built once the host exists (it always renders — no gate).
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050508);
    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 100);
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    host.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    const guard = guardCanvasContext(renderer.domElement, { label: 'GEOMETRY ENGINE' });
    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 6, 5); scene.add(key);
    const rim = new THREE.DirectionalLight(0x88ccff, 1.1); rim.position.set(-5, -3, -6); scene.add(rim);
    const grid = new THREE.GridHelper(9, 18, 0x0e4a55, 0x12303a);
    grid.position.y = -1.85; scene.add(grid);

    const mat = new THREE.MeshStandardMaterial({ color: 0x08f7fe, metalness: 0.45, roughness: 0.32, side: THREE.DoubleSide });
    const glowMat = new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0x8a6d00, emissiveIntensity: 0.55, metalness: 0.35, roughness: 0.35, side: THREE.DoubleSide });
    const holder = new THREE.Group(); scene.add(holder);

    const st = stateRef.current;
    Object.assign(st, { scene, camera, renderer, mat, glowMat, holder, theta: 0.5, phi: 1.15, radius: 6.4, spin: true });

    const resize = () => {
      const w = host.clientWidth || 360; const h = host.clientHeight || 480;
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(host);
    window.addEventListener('resize', resize);

    // True orbit: drag right turns the object right (camera orbits
    // left around it), drag up tips the top toward you; pinch zooms.
    const pointers = new Map();
    let pinchDist = 0;
    const dom = renderer.domElement;
    const down = (e) => { pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); dom.setPointerCapture?.(e.pointerId); };
    const move = (e) => {
      if (!pointers.has(e.pointerId)) return;
      const prev = pointers.get(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDist > 0 && d > 0) st.radius = clampRadius(st.radius * (pinchDist / d));
        pinchDist = d;
        return;
      }
      st.theta -= (e.clientX - prev.x) * 0.008;
      st.phi = clampPhi(st.phi - (e.clientY - prev.y) * 0.008);
    };
    const up = (e) => { pointers.delete(e.pointerId); if (pointers.size < 2) pinchDist = 0; };
    const wheel = (e) => { e.preventDefault(); st.radius = clampRadius(st.radius * (e.deltaY > 0 ? 1.09 : 0.92)); };
    dom.addEventListener('pointerdown', down);
    dom.addEventListener('pointermove', move);
    dom.addEventListener('pointerup', up);
    dom.addEventListener('pointercancel', up);
    dom.addEventListener('wheel', wheel, { passive: false });

    let raf = 0; let last = performance.now();
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (guard.isLost()) return;
      if (st.spin) holder.rotation.y += dt * 0.55;
      const p = orbitPosition(st.theta, st.phi, st.radius);
      camera.position.set(p.x, p.y, p.z);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      guard.dispose();
      renderer.dispose();
      dom.remove();
    };
  }, []);

  const setObject = useCallback((sel) => {
    const st = stateRef.current;
    if (!st.holder) return;
    while (st.holder.children.length) {
      const child = st.holder.children.pop();
      child.traverse?.((n) => { n.geometry?.dispose?.(); });
      st.holder.remove(child);
    }
    if (sel.kind === 'primitive') {
      st.holder.add(new THREE.Mesh(primitiveGeometry(sel.id), st.mat));
    } else if (sel.kind === 'object') {
      st.holder.add(archetypeGroup(sel.id, st.mat, st.glowMat));
    } else if (sel.kind === 'upload' && sel.cells) {
      const cells = sel.cells;
      const geo = new THREE.BoxGeometry(1, 1, 1);
      const inst = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.15 }), cells.length);
      const m4 = new THREE.Matrix4(); const col = new THREE.Color();
      const scale = 3.1 / Math.max(sel.gridW, sel.gridH);
      cells.forEach((c, i) => {
        m4.makeScale(scale * 0.96, scale * 0.96, c.depth * 1.15);
        m4.setPosition(c.x * scale, c.y * scale, (c.depth * 1.15) / 2 - 0.55);
        inst.setMatrixAt(i, m4);
        inst.setColorAt(i, col.setRGB(c.r / 255, c.g / 255, c.b / 255));
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      st.holder.add(inst);
    }
    st.holder.rotation.set(0, 0, 0);
  }, []);

  useEffect(() => { setObject(selected); }, [selected, setObject]);
  useEffect(() => { stateRef.current.spin = spin; }, [spin]);
  useEffect(() => {
    const st = stateRef.current;
    if (st.mat) { st.mat.color.set(colour); st.mat.wireframe = wire; st.glowMat.wireframe = wire; }
  }, [colour, wire]);

  const openWrapPanel = async () => {
    setPanel('wrap');
    if (!catalog) {
      setNotice('Loading the full graphics catalog…');
      try {
        const mod = await import('@/lib/textures/catalog');
        setCatalog(mod.TEXTURE_DATABASE || []);
        setNotice('');
      } catch { setNotice('The catalog could not load — try again.'); }
    }
  };

  const applyWrap = (entry) => {
    const st = stateRef.current;
    if (!st.mat || !entry?.file) return;
    new THREE.TextureLoader().load(entry.file, (tex) => {
      tex.wrapS = THREE.MirroredRepeatWrapping;
      tex.wrapT = THREE.MirroredRepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      st.mat.map = tex; st.mat.color.set('#ffffff'); st.mat.needsUpdate = true;
      setWrapName(entry.name);
      setNotice(`Wrapped in “${entry.name}” — mirrored in every edge.`);
    }, undefined, () => setNotice('That graphic could not load as a wrap.'));
  };

  const clearWrap = () => {
    const st = stateRef.current;
    if (!st.mat) return;
    st.mat.map = null; st.mat.color.set(colour); st.mat.needsUpdate = true;
    setWrapName(''); setNotice('Wrap removed — plain colour again.');
  };

  const onUpload = (file) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const maxSide = 72;
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      const cells = imageGridToCells(data, w, h);
      URL.revokeObjectURL(url);
      if (!cells.length) { setNotice('No shape found in that picture — try one with a clear subject.'); return; }
      setSelected({ kind: 'upload', id: 'upload', label: file.name, cells, gridW: w, gridH: h });
      setPanel(null);
      setNotice(`“${file.name}” extruded: ${cells.length} blocks. Honest shape: silhouette + brightness depth — a photo has no hidden back side to rebuild.`);
    };
    img.onerror = () => { URL.revokeObjectURL(url); setNotice('That picture could not be read.'); };
    img.src = url;
  };

  const exportPng = () => {
    const st = stateRef.current;
    if (!st.renderer) return;
    st.renderer.render(st.scene, st.camera);
    const a = document.createElement('a');
    a.download = `geometry-${selected.id}-${Date.now()}.png`;
    a.href = st.renderer.domElement.toDataURL('image/png');
    a.click();
    setNotice('PNG saved.');
  };

  const chip = (active) => ({
    padding: '9px 13px', borderRadius: 999, cursor: 'pointer', fontSize: 13, fontWeight: 700,
    border: active ? '2px solid #ffd700' : '1px solid rgba(0,242,255,0.4)',
    background: active ? 'rgba(0,242,255,0.2)' : '#0a0f1c', color: '#fff',
  });

  return (
    <div style={{ height: '100dvh', display: 'flex', flexDirection: 'column', background: '#050508', color: '#fff', userSelect: 'none', WebkitUserSelect: 'none', overflow: 'hidden' }}>
      <header style={{ ...wrapBackground('header-panel'), padding: '10px 14px 6px', display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0, fontSize: 20, letterSpacing: 2, color: '#00f2ff' }}>GEOMETRY ENGINE</h1>
        <span style={{ fontSize: 12, color: '#9fd8e8' }}>{selected.label}{wrapName ? ` · wrap: ${wrapName}` : ''} · drag to orbit, pinch to zoom</span>
      </header>

      <div ref={hostRef} data-testid="geometry-stage" style={{ ...wrapBackground('stage-backdrop'), flex: 1, minHeight: 240, position: 'relative' }} />

      {notice && <p role="status" style={{ margin: 0, padding: '7px 14px', fontSize: 13, color: '#ffd97a', background: '#0a0f1c' }}>{notice}</p>}

      {panel && (
        <section key={panel} aria-label={`${panel} panel`} style={{ ...wrapBackground(panel === 'wrap' ? 'wrap-panel' : panel === 'upload' ? 'upload-panel' : 'library-panel'), maxHeight: '38dvh', overflowY: 'auto', padding: '12px 14px', borderTop: '1px solid rgba(0,242,255,0.35)' }}>
          {(panel === 'shapes' || panel === 'objects') && (
            <>
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search every shape and Olympus object…" aria-label="Search shapes and objects"
                style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 999, border: '1px solid rgba(0,242,255,0.45)', background: '#050914', color: '#fff', fontSize: 14, marginBottom: 10 }} />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                {results.filter((r) => (panel === 'shapes' ? r.kind === 'primitive' : r.kind === 'object')).map((r) => (
                  <button key={`${r.kind}-${r.id}`} type="button" style={chip(selected.id === r.id && selected.kind === r.kind)}
                    onClick={() => { setSelected(r); }}>
                    {r.label}
                  </button>
                ))}
                {!results.length && <span style={{ fontSize: 13, color: '#9fd8e8' }}>Nothing matches “{query}”.</span>}
              </div>
              <p style={{ fontSize: 12, color: '#9fd8e8', margin: '10px 0 0' }}>
                {PRIMITIVES.length} shapes · {OLYMPUS_OBJECTS.length} Olympus objects — every archetype in the Dream Engine lexicon.
              </p>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12, letterSpacing: 1 }}>COLOUR</span>
                {COLOURS.map((c) => (
                  <button key={c} type="button" aria-label={`Colour ${c}`} onClick={() => setColour(c)}
                    style={{ width: 30, height: 30, borderRadius: '50%', background: c, border: colour === c ? '3px solid #ffd700' : '2px solid #33415e', cursor: 'pointer' }} />
                ))}
                <input type="color" aria-label="Pick your own colour" value={colour} onChange={(e) => setColour(e.target.value)} style={{ width: 32, height: 32, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer' }} />
              </div>
            </>
          )}
          {panel === 'wrap' && (
            <>
              <input value={wrapQuery} onChange={(e) => setWrapQuery(e.target.value)} placeholder={catalog ? `Search all ${catalog.length} graphics…` : 'Loading catalog…'} aria-label="Search the graphics catalog"
                style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 999, border: '1px solid rgba(254,83,187,0.5)', background: '#050914', color: '#fff', fontSize: 14, marginBottom: 10 }} />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))', gap: 8 }}>
                {wrapResults.map((e) => (
                  <button key={e.id} type="button" onClick={() => applyWrap(e)} aria-label={`Wrap with ${e.name}`}
                    style={{ padding: 0, border: wrapName === e.name ? '2px solid #ffd700' : '1px solid #33415e', borderRadius: 12, overflow: 'hidden', background: '#0a0f1c', cursor: 'pointer', color: '#fff' }}>
                    <img src={e.file} alt="" loading="lazy" style={{ width: '100%', height: 58, objectFit: 'cover', display: 'block' }} />
                    <span style={{ display: 'block', fontSize: 10, padding: '4px 5px', lineHeight: 1.25 }}>{e.name}</span>
                  </button>
                ))}
              </div>
              {catalog && !wrapResults.length && <p style={{ fontSize: 13, color: '#f0c8e0' }}>No graphic matches “{wrapQuery}”.</p>}
              {wrapName && <button type="button" onClick={clearWrap} style={{ ...chip(false), marginTop: 10 }}>Remove wrap</button>}
              <p style={{ fontSize: 12, color: '#f0c8e0', margin: '10px 0 0' }}>Every graphic in the Olympus catalog can wrap the object — mirrored in every edge, light animated by the stage.</p>
            </>
          )}
          {panel === 'upload' && (
            <>
              <p style={{ margin: '0 0 10px', fontSize: 14, lineHeight: 1.5 }}>
                Turn your own picture into an object. We cut out its silhouette and extrude it —
                bright parts stand taller. Honest limit: a photo has no hidden back side, so this is a
                real 3D extrusion of the shape, not a rebuilt sculpture.
              </p>
              <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
                onChange={(e) => onUpload(e.target.files && e.target.files[0])} />
              <button type="button" style={chip(true)} onClick={() => fileRef.current && fileRef.current.click()}>Choose a picture</button>
            </>
          )}
        </section>
      )}

      <nav aria-label="Geometry Engine actions" style={{ display: 'flex', justifyContent: 'space-around', gap: 4, padding: '8px 6px calc(8px + env(safe-area-inset-bottom))', background: '#070a12', borderTop: '1px solid rgba(0,242,255,0.3)' }}>
        <Orb label="SHAPES" glyph="◆" active={panel === 'shapes'} onClick={() => setPanel(panel === 'shapes' ? null : 'shapes')} />
        <Orb label="OBJECTS" glyph="♜" active={panel === 'objects'} onClick={() => setPanel(panel === 'objects' ? null : 'objects')} />
        <Orb label="WRAP" glyph="◎" active={panel === 'wrap'} onClick={() => (panel === 'wrap' ? setPanel(null) : openWrapPanel())} />
        <Orb label="UPLOAD" glyph="⬆" active={panel === 'upload'} onClick={() => setPanel(panel === 'upload' ? null : 'upload')} />
        <Orb label="SPIN" glyph="↻" active={spin} onClick={() => setSpin(!spin)} />
        <Orb label="WIRE" glyph="▦" active={wire} onClick={() => setWire(!wire)} />
        <Orb label="EXPORT" glyph="⬇" onClick={exportPng} />
      </nav>
    </div>
  );
}
