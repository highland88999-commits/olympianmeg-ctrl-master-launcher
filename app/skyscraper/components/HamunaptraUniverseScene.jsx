// app/skyscraper/components/HamunaptraUniverseScene.jsx — the Hamunaptra
// combat scene: desert valley, 3 great pyramids, castle, sphinx, Anubis
// as the wave-3 boss. Mounted BOTH as the Skyscraper plot (in-place,
// no props) AND as the standalone /hamunaptra route.
//
// DEC 2 FIX ROUND (controls + sand): the camera is no longer a drei
// OrbitControls — the scene now runs the house walker (the same
// ControlsCore + walker pattern Krampus uses): the /hamunaptra page
// wires ControlsCore (joystick bottom-left, JUMP orb, fullscreen orb
// top-right, hint pill) into moveRef/jumpRef; the Skyscraper plot
// passes no refs, so the plot keeps drag-look only and nothing moves
// there, exactly like before. Drag turns the facing (the drag IS the
// turn, like the Krampus walker — there is no separate heading to
// recenter onto on foot; recentering would drag the aim off every
// minion the player turns to face). The drag uses the shared
// dragLookStep (a full swipe turns 180°) and the live facing eases
// toward the drag targets at 20/s (dampLookAngle). The sand ground
// wears the sandstone wrap from the texture database
// (lib/hamunaptra/sand-texture.js); the pyramids, castle, sphinx,
// tunnels and torches keep the wall texture — the order was the sand.
//
// THE CAMERA IS THE PLAYER — the minions and Anubis chase
// state.camera.position, so every camera move below has to keep the
// camera inside the arena and above the ground (or the enemies run
// to a point the player cannot see). The walker bounds (±9000 box)
// and the tunnel groundHeight below are the same limits the old
// OrbitControls block enforced.

'use client';
import { useRef, useMemo, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, Sparkles, useTexture } from '@react-three/drei';
import { recordSoulArrival } from '../../../lib/land-of-the-dead/souls.js';
import { createWalker, stepWalker, walkerCamera } from '../../../lib/world/walk-controls.js';
import { dragLookStep } from '../../../lib/world/controls-core.js';
import { dampLookAngle } from '../../../lib/planet-walker.js';
import { SANDSTONE_IMAGE } from '../../../lib/hamunaptra/sand-texture.js';
import { dropForKill, dropCollected, stackDrop } from '../../../lib/creatures/drops.js';
import { updateBackpack } from '../../../lib/backpack/store.js';
import { rollPowerupDrop, POWERUP_TYPES, regenPerSec, speedMultiplier } from '../../../lib/powerups/powerups.js';
import { grantPowerupDrop, getPowerups } from '../../../lib/powerups/store.js';
import { damagePlayer, healPlayer, respawnPlayer } from '../../../lib/vitals/store.js';
// Ranged army (Merlin Dec 20): scene units ~20x metres. Warriors
// hold 20-30 m (400-600u), shoot dodgeable projectiles, never melee.
const RANGE_MIN=400, RANGE_MAX=600, ENEMY_SCALE=0.55;

// Pyramids (Merlin, Dec 16 2026): 3 of 4 sides solid, the south
// side is the entrance — walk in, gold hidden inside is collectible.
export const PYRAMIDS = [
  { x: -1500, z: -3000 }, { x: 0, z: -3500 }, { x: 1500, z: -3000 },
];
export const PYRAMID_HALF = 566; // 800-radius 4-cone rotated 45°
export const PYRAMID_DOOR_HALF = 110;
export function pyramidSolidPush(x, z) {
  for (const p of PYRAMIDS) {
    const dx = x - p.x, dz = z - p.z;
    if (Math.abs(dx) >= PYRAMID_HALF || Math.abs(dz) >= PYRAMID_HALF) continue;
    if (dz > 0 && Math.abs(dx) < PYRAMID_DOOR_HALF) continue; // entrance side open
    const pushW = PYRAMID_HALF + dx, pushE = PYRAMID_HALF - dx;
    const pushN = PYRAMID_HALF + dz, pushS = PYRAMID_HALF - dz;
    const m = Math.min(pushW, pushE, pushN, pushS);
    if (m === pushW) return { x: p.x - PYRAMID_HALF, z };
    if (m === pushE) return { x: p.x + PYRAMID_HALF, z };
    if (m === pushN) return { x, z: p.z - PYRAMID_HALF };
    return { x, z: p.z + PYRAMID_HALF };
  }
  return null;
}
const GOLD_PILES = PYRAMIDS.flatMap((p, pi) => [0, 1, 2].map((i) => ({
  id: `gold-${pi}-${i}`, x: p.x + (i - 1) * 220, z: p.z + (i % 2 ? 140 : -160),
})));
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import { useGrappleHost } from '../../../components/world/useGrappleHost.js';

const SAND_COLOR = "#c2b280";
const TORCH_COLOR = "#ff8800";

// The scene was built as a diorama at kilometre scale (the pyramids
// are 600 tall, the arena is 20000 across) and the camera has always
// flown at 50 above the sand — that altitude is the scene's designed
// viewpoint, so the walker runs at scene scale: eye 50 (not the
// stock 2.4), walk speed 350 (the minions run at 350 — the player
// must be able to keep pace with them, not be outrun by them).
const HAMUNAPTRA_EYE = 50;
const HAMUNAPTRA_WALK_SPEED = 350;
const HAMUNAPTRA_GRAVITY = 150;
const HAMUNAPTRA_JUMP_V = 60;

// The tunnel mouth, as the old camera block defined it: within 400
// of the origin and z > 0, the camera target drops from 50 toward
// -80 (targetY = max(-80, 50 - (400 - dist) * 0.4)). As a ground
// height for the walker that is targetY minus the eye: 0 outside
// the mouth, sliding to -130 at the origin, so the eye (50 above
// the floor) lands the camera at -80 — exactly where the old block
// put it. The function is continuous, so the descent stays smooth
// with no extra easing.
function hamunaptraGroundHeight(x, z) {
    const dist = Math.sqrt(x * x + z * z);
    if (dist < 400 && z > 0) return Math.max(-130, -((400 - dist) * 0.4));
    return 0;
}

// Helper to calculate repeating UVs based on geometry size for "True Size" mapping
function applyTrueScaleUV(geometry, scaleX, scaleY) {
    const uvAttribute = geometry.attributes.uv;
    for (let i = 0; i < uvAttribute.count; i++) {
        const u = uvAttribute.getX(i);
        const v = uvAttribute.getY(i);
        uvAttribute.setXY(i, u * scaleX, v * scaleY);
    }
}

export default function HamunaptraUniverseScene({ moveRef, jumpRef, fireRef, persistPose = false, onStatueDirectHit = null } = {}) {
    const { gl, scene, camera } = useThree();

    // 🚀 GAME STATE
    const [wave, setWave] = useState(1);
    const [kills, setKills] = useState(0);
    const [anubisHp, setAnubisHp] = useState(320); // boss tier (damage law)
    const [gameOver, setGameOver] = useState(false);
    const [gold, setGold] = useState(0);
    const [takenGold, setTakenGold] = useState(() => new Set());
    const [lastHit, setLastHit] = useState(null); // {name, hp, maxHp}
    const [drops, setDrops] = useState([]); // element drops on the sand
    const [powerDrops, setPowerDrops] = useState([]);
    const powerDropsRef = useRef([]); powerDropsRef.current = powerDrops;
    // Universal vitals only (Merlin Dec 21): the root VitalsHud
    // shows the pool; no duplicate YOU bar or mirror state here.
    const regenAccRef = useRef(0);
    const projectilesRef = useRef([]); // {pos,vel,life}
    const projMeshRef = useRef();
    const dropsRef = useRef([]);
    dropsRef.current = drops;

    // ────────────────────────────────────────────────
    // TEXTURES
    // ────────────────────────────────────────────────
    const wallTex = useTexture('/media/skyscraper/qxqnv5.jpeg');
    wallTex.wrapS = wallTex.wrapT = THREE.MirroredRepeatWrapping;
    wallTex.colorSpace = THREE.SRGBColorSpace;
    const wallMat = useMemo(() => new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9, metalness: 0.1 }), [wallTex]);

    // The sand ground wears the sandstone wrap from the texture
    // database (entry 'rock-sandstone'), mirrored in every edge per
    // the standing wrap rule. The ground geometry already carries a
    // 100x100 true-scale UV, so the texture repeat stays 1 — the
    // geometry does the tiling, one tile per 200 m. The pyramids,
    // castle, sphinx, tunnels and torches keep wallMat (the order
    // was the sand only).
    const sandTex = useTexture(SANDSTONE_IMAGE);
    sandTex.wrapS = sandTex.wrapT = THREE.MirroredRepeatWrapping;
    sandTex.colorSpace = THREE.SRGBColorSpace;
    const sandMat = useMemo(() => new THREE.MeshStandardMaterial({ map: sandTex, roughness: 1, metalness: 0 }), [sandTex]);

    // ────────────────────────────────────────────────
    // GEOMETRIES (Pre-scaled for True UV Mapping)
    // ────────────────────────────────────────────────
    const groundGeo = useMemo(() => { const g = new THREE.PlaneGeometry(20000, 20000); applyTrueScaleUV(g, 100, 100); return g; }, []);
    const tunnelFloorGeo = useMemo(() => { const g = new THREE.PlaneGeometry(2000, 2000); applyTrueScaleUV(g, 20, 20); return g; }, []);
    const pyramidGeo = useMemo(() => { const g = new THREE.ConeGeometry(800, 600, 4); applyTrueScaleUV(g, 8, 8); return g; }, []);
    const castleWallGeo = useMemo(() => { const g = new THREE.BoxGeometry(400, 200, 50); applyTrueScaleUV(g, 4, 2); return g; }, []);
    const castleTowerGeo = useMemo(() => { const g = new THREE.CylinderGeometry(60, 60, 400, 16); applyTrueScaleUV(g, 2, 4); return g; }, []);
    const tunnelWallGeo = useMemo(() => { const g = new THREE.BoxGeometry(50, 100, 2000); applyTrueScaleUV(g, 1, 20); return g; }, []);
    
    // Minion Geometry (Instanced)
    const minionGeo = useMemo(() => { const g = new THREE.CapsuleGeometry(10, 30, 4, 8); g.translate(0, 25, 0); return g; }, []);
    const minionMat = useMemo(() => new THREE.MeshStandardMaterial({ map: sandTex, color: "#8a6f4d", emissive: "#4a2c10", emissiveIntensity: 0.55, roughness: 0.85 }), [sandTex]);
    // Army of Anubis (Merlin, Dec 16 2026): proper jackal warriors —
    // instanced body/head/snout/ears/skirt/spear, animated per frame.
    const jackal = useMemo(() => ({
        headGeo: new THREE.BoxGeometry(13, 15, 16),
        snoutGeo: new THREE.ConeGeometry(6, 26, 4),
        earGeo: new THREE.ConeGeometry(4.5, 30, 4),
        skirtGeo: new THREE.ConeGeometry(17, 34, 8),
        spearGeo: new THREE.CylinderGeometry(1.4, 1.4, 95, 6),
        goldMat: new THREE.MeshStandardMaterial({ color: '#d4af37', emissive: '#7a5200', emissiveIntensity: 0.65, roughness: 0.35, metalness: 0.8 }),
        darkMat: new THREE.MeshStandardMaterial({ map: sandTex, color: '#7a6248', emissive: '#3d240e', emissiveIntensity: 0.6, roughness: 0.9 }),
    }), [sandTex]);
    const jackalRefs = useRef({});
    // Sand particles wear the catalog sand texture (sandTex) directly.

    // ────────────────────────────────────────────────
    // ENEMY AI ENGINE & MEMORY
    // ────────────────────────────────────────────────
    const minionsRef = useRef();
    const minionCount = 60; // 20 (Wave 1) + 40 (Wave 2)
    const anubisRef = useRef();

    const enemies = useMemo(() => {
        const data = [];
        for (let i = 0; i < minionCount; i++) {
            // Wave 1 = indices 0-19. Wave 2 = indices 20-59.
            const isActive = i < 20; 
            const angle = Math.random() * Math.PI * 2;
            const radius = 2000 + Math.random() * 600; // >=100m spawn law
            data.push({
                active: isActive,
                hp: 60, maxHp: 60, shield: 0, maxShield: 0, // human standard (creature law)
                pos: new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius),
                vel: new THREE.Vector3(), shootAt: 2 + Math.random() * 3, strafe: Math.random() < 0.5 ? 1 : -1
            });
        }
        return data;
    }, []);

    const dummy = useMemo(() => new THREE.Object3D(), []);
    const targetDir = useMemo(() => new THREE.Vector3(), []);

    // ────────────────────────────────────────────────
    // HOUSE WALKER (Dec 2 fix round — replaces OrbitControls)
    // ────────────────────────────────────────────────
    // The walker — the camera IS the player. Spawn where the old
    // OrbitControls camera sat (0, 50, 1000), facing -Z toward the
    // pyramids and the origin. The plot passes no refs, so the
    // walker stands still there and only the drag-look moves the
    // view. The /hamunaptra page passes moveRef/jumpRef from
    // ControlsCore (joystick + JUMP orb).
    const walkerRef = useRef(null);
    if (walkerRef.current === null) {
        walkerRef.current = createWalker({ x: 0, z: 1000, yaw: 0, pitch: 0 });
    }
    // UNIVERSAL GRAPPLE host adoption (Dec 21 2026): the
    // /hamunaptra ControlsCore GRAPPLE orb drives this walker
    // through the shared host (lib/world/grapple-host). Scene
    // units run ~20x metres (see ranged-army note above), so
    // unitScale 20 keeps the law's 200 m exact in-world
    // (4000 units). Dormant on the Skyscraper plot mount,
    // which passes no moveRef and has no orb of its own.
    const grappleRef = useGrappleHost({
        world: 'hamunaptra',
        enabled: !!moveRef,
        THREE, scene, camera, domElement: gl.domElement,
        unitScale: 20,
        eyeHeight: HAMUNAPTRA_EYE,
        getWalker: () => {
            const w = walkerRef.current;
            return {
                x: w.pos.x,
                y: hamunaptraGroundHeight(w.pos.x, w.pos.z) + (w.jumpY || 0),
                z: w.pos.z,
            };
        },
        setWalker: (fw) => {
            const w = walkerRef.current;
            w.pos.x = fw.x; w.pos.z = fw.z;
            w.jumpY = Math.max(0, fw.y - hamunaptraGroundHeight(fw.x, fw.z));
            w.jumpV = 0;
            w.grounded = w.jumpY <= 0;
        },
        groundYAt: hamunaptraGroundHeight,
        collide: (x, z, y) => (y < 40 ? (pyramidSolidPush(x, z) || { x, z }) : { x, z }),
    });
    const yawTarget = useRef(0);
    const pitchTarget = useRef(0);
    // The camera height eases toward the walker's eye height
    // instead of snapping — the ground steps 130 units at the
    // tunnel mouth's z = 0 edge (the old rule only descends for
    // z > 0), and a hard cut there would pop the view. The old
    // block lerped the camera the same way (0.1/frame). The jump
    // stays snappy: the ease runs at 10/s, so a hop settles in
    // ~0.15 s.
    const camYRef = useRef(HAMUNAPTRA_EYE);

    // Spawn persistence + return-to-base — standalone /hamunaptra
    // route only (persistPose); the Skyscraper plot mount passes
    // no flag and registers nothing. BASE is the spawn viewpoint
    // facing the pyramids. The look targets move with the pose so
    // the frame loop's ease never undoes the restore.
    useWorldPersistence({
        key: persistPose ? 'hamunaptra' : null, route: '/hamunaptra',
        label: 'Hamunaptra spawn',
        base: { x: 0, y: 0, z: 1000, yaw: 0, pitch: 0 },
        getPose: () => {
            const w = walkerRef.current;
            return { x: w.pos.x, y: w.pos.y || 0, z: w.pos.z, yaw: yawTarget.current, pitch: pitchTarget.current };
        },
        setPose: (pose) => {
            const w = walkerRef.current;
            w.pos.x = pose.x; w.pos.z = pose.z;
            w.yaw = pose.yaw; w.pitch = pose.pitch || 0;
            w.jumpY = 0; w.jumpV = 0; w.grounded = true;
            yawTarget.current = pose.yaw;
            pitchTarget.current = pose.pitch || 0;
        },
    });

    // Drag-look: pointer handlers on the canvas (the shared
    // dragLookStep — a full swipe turns 180°). The drag turns the
    // facing itself, like the Krampus walker; the live facing eases
    // toward the drag targets at 20/s in the game loop below. The
    // orbs and the hint pill are DOM above the canvas, so a drag
    // that starts on one never reaches the canvas.
    useEffect(() => {
        const el = gl.domElement;
        let dragging = false;
        let lastX = 0;
        let lastY = 0;
        const look = (dx, dy) => {
            const w = el.clientWidth || window.innerWidth;
            const next = dragLookStep({ yaw: yawTarget.current, pitch: pitchTarget.current }, dx, dy, w);
            yawTarget.current = next.yaw;
            pitchTarget.current = next.pitch;
        };
        const onMouseDown = (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; };
        const onMouseMove = (e) => {
            if (!dragging) return;
            const dx = e.clientX - lastX;
            const dy = e.clientY - lastY;
            lastX = e.clientX; lastY = e.clientY;
            look(dx, dy);
        };
        const onMouseUp = () => { dragging = false; };
        const onTouchStart = (e) => {
            if (!e.touches[0]) return;
            dragging = true;
            lastX = e.touches[0].clientX;
            lastY = e.touches[0].clientY;
        };
        const onTouchMove = (e) => {
            if (!dragging || !e.touches[0]) return;
            e.preventDefault();
            const dx = e.touches[0].clientX - lastX;
            const dy = e.touches[0].clientY - lastY;
            lastX = e.touches[0].clientX; lastY = e.touches[0].clientY;
            look(dx, dy);
        };
        const onTouchEnd = () => { dragging = false; };
        el.addEventListener('mousedown', onMouseDown);
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
        el.addEventListener('touchstart', onTouchStart, { passive: true });
        el.addEventListener('touchmove', onTouchMove, { passive: false });
        el.addEventListener('touchend', onTouchEnd);
        el.addEventListener('touchcancel', onTouchEnd);
        return () => {
            el.removeEventListener('mousedown', onMouseDown);
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
            el.removeEventListener('touchstart', onTouchStart);
            el.removeEventListener('touchmove', onTouchMove);
            el.removeEventListener('touchend', onTouchEnd);
            el.removeEventListener('touchcancel', onTouchEnd);
        };
    }, [gl]);

    // ────────────────────────────────────────────────
    // SANDSTORM ENGINE
    // ────────────────────────────────────────────────
    const stormCount = 2500;
    const stormRef = useRef();
    const stormData = useMemo(() => {
        const pos = new Float32Array(stormCount * 3);
        for(let i=0; i<stormCount; i++) {
            pos[i*3] = (Math.random() - 0.5) * 4000;
            pos[i*3+1] = Math.random() * 500;
            pos[i*3+2] = (Math.random() - 0.5) * 4000;
        }
        return pos;
    }, []);

    // ────────────────────────────────────────────────
    // COMBAT HIT DETECTION
    // ────────────────────────────────────────────────
    const damageMinion = (id, dmg) => {
        if (id !== undefined && enemies[id] && enemies[id].active) {
            { const ab = Math.min(enemies[id].shield || 0, dmg); enemies[id].shield = (enemies[id].shield || 0) - ab; enemies[id].hp -= (dmg - ab); }
            setLastHit({ name: 'Anubis Warrior', hp: Math.max(0, enemies[id].hp), maxHp: 60 });
            if (enemies[id].hp <= 0) {
                enemies[id].active = false;
                // The Land of the Dead (Merlin, Nov 16 ~04:17): a
                // minion shot down arrives there too — additive only,
                // the kill count and wave advance below are untouched.
                // Guarded by `enemies[id].active` at the top of
                // hitMinion, so this fires once per minion.
                recordSoulArrival({ kind: 'monster', name: 'Anubis Warrior', origin: 'hamunaptra', diedAt: Date.now() });
                // Element drop (fire — Hamunaptra's planet element),
                // walk over it to collect + stack in the backpack.
                const drop = dropForKill({ planet: 'hamunaptra', creatureId: `warrior-${id}` });
                setDrops(prev => [...prev, { ...drop, id: `drop-${id}-${Date.now()}`, x: enemies[id].pos.x, z: enemies[id].pos.z }]);
                const pu = rollPowerupDrop();
                if (pu) setPowerDrops(prev => [...prev, { id: `pu-${id}-${Date.now()}`, type: pu, x: enemies[id].pos.x, z: enemies[id].pos.z }]);
                setKills(prev => {
                    const newKills = prev + 1;
                    if (newKills === 20) setWave(2);
                    if (newKills === 60) setWave(3);
                    return newKills;
                });
                // Yeet body under map
                dummy.position.set(0, -1000, 0);
                dummy.updateMatrix();
                minionsRef.current.setMatrixAt(id, dummy.matrix);
                minionsRef.current.instanceMatrix.needsUpdate = true;
                hideWarrior(id);
                return true;
            }
            return true;
        }
        return false;
    };
    const hitMinion = (e) => { e.stopPropagation(); damageMinion(e.instanceId, 20); };
    // Hide every jackal part of a dead/not-yet-spawned warrior.
    const hideWarrior = (id) => {
        dummy.position.set(0, -1000, 0); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
        ['head', 'snout', 'skirt', 'spear'].forEach(k => {
            const m = jackalRefs.current[k]; if (m) { m.setMatrixAt(id, dummy.matrix); m.instanceMatrix.needsUpdate = true; }
        });
        const ears = jackalRefs.current.ears;
        if (ears) { ears.setMatrixAt(id * 2, dummy.matrix); ears.setMatrixAt(id * 2 + 1, dummy.matrix); ears.instanceMatrix.needsUpdate = true; }
    };
    useEffect(() => {
        for (let i = 0; i < minionCount; i++) if (!enemies[i].active) hideWarrior(i);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const damageAnubis = (dmg) => {
        if (wave === 3 && anubisHp > 0) {
            setAnubisHp(prev => {
                const nhp = Math.max(0, prev - dmg);
                setLastHit({ name: 'Anubis', hp: nhp, maxHp: 320 });
                if (nhp === 0) {
                    setGameOver(true); setWave(4);
                    const drop = dropForKill({ planet: 'hamunaptra', creatureId: 'anubis', boss: true });
                    const a = anubisRef.current;
                    setDrops(d => [...d, { ...drop, id: `drop-anubis-${Date.now()}`, x: a ? a.position.x : 0, z: a ? a.position.z : 0 }]);
                }
                return nhp;
            });
            return true;
        }
        return false;
    };
    const hitAnubis = (e) => { e.stopPropagation(); damageAnubis(20); };

    // Universal gun (Merlin, Dec 16 2026): the page's ATTACK orb
    // fires through here — nearest warrior in the facing cone takes
    // the profile's damage (scene units run ~20x metres).
    useEffect(() => {
        if (!fireRef) return undefined;
        fireRef.current = (profile) => {
            const w = walkerRef.current;
            const range = (profile && profile.range ? profile.range : 45) * 20;
            // Medusa's gaze (Merlin, Dec 28): up to five
            // warriors in the cone turn to stone where they
            // fell — persistent statues via statueRows, never
            // a 0-damage strike. Scene units run ~20x metres.
            if (profile && profile.medusa) {
                const gfx = -Math.sin(w.yaw), gfz = -Math.cos(w.yaw);
                const inCone = [];
                enemies.forEach((en, i) => {
                    if (!en.active) return;
                    const dx = en.pos.x - w.pos.x, dz = en.pos.z - w.pos.z;
                    const dist = Math.hypot(dx, dz);
                    if (dist > range || dist < 1) return;
                    if ((dx * gfx + dz * gfz) / dist < Math.cos(0.42)) return;
                    inCone.push({ en, i, dist });
                });
                inCone.sort((a, b) => a.dist - b.dist);
                const targets = inCone.slice(0, 5);
                if (!targets.length) return { hit: false, damage: 0, petrified: false };
                const statueRows = targets.map(({ en }) => ({
                    creatureKind: 'anubis-warrior', name: 'Anubis Warrior',
                    pos: [en.pos.x, 0, en.pos.z], heading: null,
                }));
                for (const { i } of targets) damageMinion(i, 9999);
                return {
                    hit: true, damage: 0, killed: true, petrified: true,
                    petrifiedIds: targets.map(({ i }) => i), statueRows,
                };
            }
            // Direct hit on a standing statue crumbles it
            // (pieces 3 s, then gone) — shared law, page-owned.
            if (onStatueDirectHit && onStatueDirectHit({
                x: w.pos.x, z: w.pos.z, heading: w.yaw,
                rangeM: range, profile,
            })) {
                return { hit: true, damage: 0, killed: true, crumbled: true };
            }
            const dmg = profile && profile.damage ? profile.damage : 20;
            const fx = -Math.sin(w.yaw), fz = -Math.cos(w.yaw);
            let best = -1, bestDist = Infinity;
            enemies.forEach((en, i) => {
                if (!en.active) return;
                const dx = en.pos.x - w.pos.x, dz = en.pos.z - w.pos.z;
                const dist = Math.hypot(dx, dz);
                if (dist > range || dist < 1) return;
                if ((dx * fx + dz * fz) / dist < 0.86) return;
                if (dist < bestDist) { bestDist = dist; best = i; }
            });
            if (best >= 0) return { hit: damageMinion(best, dmg) };
            if (wave === 3 && anubisRef.current) {
                const a = anubisRef.current.position;
                const dx = a.x - w.pos.x, dz = a.z - w.pos.z;
                const dist = Math.hypot(dx, dz);
                if (dist <= range && dist > 1 && (dx * fx + dz * fz) / dist >= 0.8) {
                    return { hit: damageAnubis(dmg) };
                }
            }
            return { hit: false };
        };
        return () => { if (fireRef) fireRef.current = null; };
    });

    // ────────────────────────────────────────────────
    // GAME LOOP
    // ────────────────────────────────────────────────
    useFrame((state, delta) => {
        const camPos = state.camera.position;
        const time = state.clock.elapsedTime;

        // --- HOUSE WALKER (Dec 2 fix round — replaces the old
        // OrbitControls camera block) ---
        // Ease the live facing toward the drag targets (20/s), then
        // step the walker along the facing. The joystick pushes the
        // walker forward/strafe; JUMP is edge-triggered and consumed
        // here each frame (the Krampus pattern). No refs (the
        // Skyscraper plot) means no movement — the walker stands at
        // spawn and only the drag turns the view. The walker bounds
        // (±9000 box) and the tunnel groundHeight are the same
        // limits the old block enforced by hand.
        const dt = Math.min(delta, 0.05);
        const walker = walkerRef.current;
        walker.yaw = dampLookAngle(walker.yaw, yawTarget.current, dt);
        walker.pitch = dampLookAngle(walker.pitch, pitchTarget.current, dt);
        const grappleOwns = !!(grappleRef.current && grappleRef.current.ownsWalker());
        const fwd = grappleOwns ? 0 : (moveRef ? moveRef.current.y : 0);
        const strafe = grappleOwns ? 0 : (moveRef ? moveRef.current.x : 0);
        const jump = jumpRef ? jumpRef.current === true : false;
        if (jumpRef) jumpRef.current = false;
        stepWalker(walker, { fwd, strafe, jump }, dt, {
            eye: HAMUNAPTRA_EYE,
            speed: HAMUNAPTRA_WALK_SPEED * speedMultiplier(getPowerups()),
            gravity: HAMUNAPTRA_GRAVITY,
            jumpV: HAMUNAPTRA_JUMP_V,
            groundHeight: hamunaptraGroundHeight,
            bounds: { kind: 'box', max: 9000 },
        });
        // Pyramids solid on 3 sides, entrance side open (Dec 16).
        const push = pyramidSolidPush(walker.pos.x, walker.pos.z);
        if (push) { walker.pos.x = push.x; walker.pos.z = push.z; }
        // Hidden gold inside the pyramids — walk over to collect.
        for (const pile of GOLD_PILES) {
            if (!takenGold.has(pile.id) && dropCollected(pile, walker.pos, 110)) {
                setTakenGold(prev => new Set(prev).add(pile.id));
                setGold(g => g + 25);
            }
        }
        // Element drops — walk over to collect into the backpack stack.
        if (dropsRef.current.length) {
            const near = dropsRef.current.filter(d => dropCollected(d, walker.pos, 90));
            if (near.length) {
                near.forEach(d => { try { updateBackpack((rec) => stackDrop(rec, d)); } catch {} });
                setDrops(prev => prev.filter(d => !near.includes(d)));
            }
        }
        if (powerDropsRef.current.length) {
            const near = powerDropsRef.current.filter(d => dropCollected(d, walker.pos, 90));
            if (near.length) { near.forEach(d => grantPowerupDrop(d.type)); setPowerDrops(prev => prev.filter(d => !near.includes(d))); }
        }
        // Timed Health Regen drop heals the universal pool;
        // permanent regen ticks in the root VitalsHud.
        const regen = regenPerSec(getPowerups());
        if (regen > 0) {
            regenAccRef.current += regen * dt;
            if (regenAccRef.current >= 1) {
                healPlayer(regenAccRef.current);
                regenAccRef.current = 0;
            }
        }
        // Grapple pull/perch (jumpY carries the height).
        if (grappleRef.current) grappleRef.current.step(dt);
        const cam = walkerCamera(walker, { eye: HAMUNAPTRA_EYE, groundHeight: hamunaptraGroundHeight });
        camYRef.current += (cam.y - camYRef.current) * Math.min(1, dt * 10);
        if (Math.abs(cam.y - camYRef.current) < 0.01) camYRef.current = cam.y;
        camPos.set(cam.x, camYRef.current, cam.z);
        state.camera.rotation.set(walker.pitch, walker.yaw, 0, 'YXZ');

        // --- SANDSTORM PHYSICS ---
        if (stormRef.current) {
            const sArr = stormRef.current.geometry.attributes.position.array;
            for(let i=0; i<stormCount; i++) {
                sArr[i*3] -= 1500 * delta; // Rip horizontally
                sArr[i*3+1] -= 200 * delta; // Fall slightly
                
                // Wrap around camera to maintain dense illusion
                if (sArr[i*3] < camPos.x - 2000) sArr[i*3] = camPos.x + 2000;
                if (sArr[i*3+1] < 0) sArr[i*3+1] = 500;
                if (Math.abs(sArr[i*3+2] - camPos.z) > 2000) sArr[i*3+2] = camPos.z + (Math.random() - 0.5) * 4000;
            }
            stormRef.current.geometry.attributes.position.needsUpdate = true;
        }

        // --- MINION AI ---
        if (minionsRef.current && (wave === 1 || wave === 2)) {
            // Activate Wave 2
            if (wave === 2) {
                for(let i=20; i<60; i++) { if (enemies[i].hp === 60) enemies[i].active = true; }
            }

            enemies.forEach((enemy, i) => {
                if (enemy.active) {
                    targetDir.subVectors(camPos, enemy.pos);
                    targetDir.y = 0;
                    const dist = targetDir.length();
                    if (dist > 1) {
                        targetDir.normalize();
                        if (dist > RANGE_MAX) enemy.pos.addScaledVector(targetDir, 320 * delta);
                        else if (dist < RANGE_MIN) enemy.pos.addScaledVector(targetDir, -300 * delta);
                        else { // strafe orbit at firing range
                            enemy.pos.x += -targetDir.z * enemy.strafe * 90 * delta;
                            enemy.pos.z += targetDir.x * enemy.strafe * 90 * delta;
                            if (Math.random() < delta * 0.08) enemy.strafe *= -1;
                        }
                    }
                    enemy.shootAt -= delta;
                    if (enemy.shootAt <= 0 && dist >= RANGE_MIN - 60 && dist <= RANGE_MAX + 80) {
                        enemy.shootAt = 2.4 + Math.random() * 1.8;
                        const from = enemy.pos.clone(); from.y = 42;
                        const to = new THREE.Vector3(walker.pos.x, 42, walker.pos.z);
                        const vel = to.sub(from).normalize().multiplyScalar(700); // 35 m/s, dodgeable
                        projectilesRef.current.push({ pos: from, vel, life: 2.2 });
                    }
                    dummy.position.copy(enemy.pos);
                    // Bobbing run animation
                    dummy.position.y = Math.abs(Math.sin(time * 15 + i)) * 6; dummy.scale.setScalar(ENEMY_SCALE);
                    dummy.lookAt(camPos.x, dummy.position.y, camPos.z);
                    dummy.updateMatrix();
                    minionsRef.current.setMatrixAt(i, dummy.matrix);
                    // Jackal parts ride the same pose (head, snout,
                    // tall ears, skirt, spear) — run bob + spear sway.
                    const yaw = Math.atan2(camPos.x - enemy.pos.x, camPos.z - enemy.pos.z);
                    const bob = dummy.position.y;
                    const sway = Math.sin(time * 15 + i) * 0.18;
                    const setPart = (ref, idx, ox, oy, oz, rx = 0) => {
                        const m = jackalRefs.current[ref];
                        if (!m) return;
                        dummy.position.set(
                            enemy.pos.x + (Math.sin(yaw) * oz + Math.cos(yaw) * ox) * ENEMY_SCALE,
                            oy * ENEMY_SCALE + bob,
                            enemy.pos.z + (Math.cos(yaw) * oz - Math.sin(yaw) * ox) * ENEMY_SCALE);
                        dummy.rotation.set(rx, yaw, 0); dummy.scale.setScalar(ENEMY_SCALE);
                        dummy.updateMatrix();
                        m.setMatrixAt(idx, dummy.matrix);
                    };
                    setPart('head', i, 0, 62, 0);
                    setPart('snout', i, 0, 58, 16, Math.PI / 2);
                    setPart('ears', i * 2, -6, 82, 0);
                    setPart('ears', i * 2 + 1, 6, 82, 0);
                    setPart('skirt', i, 0, 20, 0);
                    setPart('spear', i, 16, 55, 6, sway);
                }
            });
            minionsRef.current.instanceMatrix.needsUpdate = true;
            Object.values(jackalRefs.current).forEach(m => { if (m) m.instanceMatrix.needsUpdate = true; });
        }

        // --- ANUBIS BOSS AI ---
        if (wave === 3 && anubisRef.current && anubisHp > 0) {
            const aPos = anubisRef.current.position;
            targetDir.subVectors(camPos, aPos);
            targetDir.y = 0;
            const bDist = targetDir.length();
            if (bDist > 1) {
                targetDir.normalize();
                if (bDist > RANGE_MAX) aPos.addScaledVector(targetDir, 380 * delta);
                else if (bDist < RANGE_MIN) aPos.addScaledVector(targetDir, -340 * delta);
                anubisRef.current.lookAt(camPos.x, aPos.y, camPos.z);
            }
            anubisRef.current.scale.setScalar(0.7);
            aPos.y = Math.abs(Math.sin(time * 8)) * 12;
            if (!anubisRef.current.userData.shootAt) anubisRef.current.userData.shootAt = 2;
            anubisRef.current.userData.shootAt -= delta;
            if (anubisRef.current.userData.shootAt <= 0 && bDist <= RANGE_MAX + 80) {
                anubisRef.current.userData.shootAt = 1.8;
                for (const off of [-0.12, 0, 0.12]) {
                    const from = aPos.clone(); from.y = 80;
                    const to = new THREE.Vector3(walker.pos.x, 42, walker.pos.z);
                    const vel = to.sub(from).normalize().applyAxisAngle(new THREE.Vector3(0,1,0), off).multiplyScalar(760);
                    projectilesRef.current.push({ pos: from, vel, life: 2.2 });
                }
            }
        } else if (wave === 4 && anubisRef.current) {
            // Sink into sand
            anubisRef.current.position.y -= delta * 50;
            anubisRef.current.rotation.x -= delta;
        }
        // Enemy projectiles: visible, dodgeable, shield absorbs first.
        if (projectilesRef.current.length) {
            const keep = [];
            for (const pr of projectilesRef.current) {
                pr.life -= delta; pr.pos.addScaledVector(pr.vel, delta);
                const dx = pr.pos.x - walker.pos.x, dz = pr.pos.z - walker.pos.z;
                if (Math.hypot(dx, dz) < 55 && pr.pos.y < 90) {
                    // Universal damage: permanent shield absorbs
                    // first, then health (Merlin Dec 21).
                    const r = damagePlayer(8);
                    if (r.dead) { // respawn at base, army pushed back >=100m, pools refilled
                        walker.pos.x = 0; walker.pos.z = 1000;
                        respawnPlayer();
                        enemies.forEach(en => { const a = Math.random() * Math.PI * 2; en.pos.set(Math.cos(a) * 2200, 0, 1000 + Math.sin(a) * 2200); });
                    }
                    continue;
                }
                if (pr.life > 0 && pr.pos.y > -20) keep.push(pr);
            }
            projectilesRef.current = keep;
        }
        if (projMeshRef.current) {
            projectilesRef.current.slice(0, 80).forEach((pr, i) => {
                dummy.position.copy(pr.pos); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
                dummy.updateMatrix(); projMeshRef.current.setMatrixAt(i, dummy.matrix);
            });
            for (let i = projectilesRef.current.length; i < 80; i++) {
                dummy.position.set(0, -1000, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
                projMeshRef.current.setMatrixAt(i, dummy.matrix);
            }
            projMeshRef.current.instanceMatrix.needsUpdate = true;
        }
    });

    // (projectiles stepped inside useFrame above via ref mesh sync below)
    const Torches = useMemo(() => {
        const positions = [
            [-200, 20, 200], [200, 20, 200], // Tunnel Entrance
            [800, 50, -800], [1200, 50, -800], // Castle Gates
            [-500, 20, -500], [-800, 20, -500] // Sphinx Base
        ];
        return positions.map((p, i) => (
            <group key={i} position={p}>
                <pointLight color={TORCH_COLOR} intensity={800} distance={400} decay={1.5} />
                <Sparkles count={30} scale={[20, 40, 20]} size={6} color={TORCH_COLOR} speed={2} />
                <mesh position={[0, -10, 0]} dispose={null}>
                    <cylinderGeometry args={[2, 2, 20]} />
                    <meshStandardMaterial color="#111" />
                </mesh>
            </group>
        ));
    }, []);

    return (
        <group>
            {/* Blinding Sandstorm Fog */}
            <color attach="background" args={["#1c1208"]} />
            <fogExp2 attach="fog" args={["#3a2812", 0.00042]} />
            <ambientLight intensity={0.65} color="#ffe6bd" />
            <hemisphereLight args={["#ffd9a0", "#4a3418", 0.7]} />
            <directionalLight position={[1000, 2000, 1000]} intensity={2.4} color={SAND_COLOR} castShadow />

            {/* UI HUD — top 76px, not 20px: the ControlsCore hint
                pill sits top 12–~46 and the fullscreen orb top
                14–70, so the wave counter drops below both instead
                of under them. */}
            <Html position={[0, 0, 0]} center style={{ position: 'fixed', top: '150px', left: 0, width: '100vw', textAlign: 'center', pointerEvents: 'none' }}>
                <div style={{ color: '#fff', fontSize: '13px', letterSpacing: '1px', fontWeight: 'bold', background: 'rgba(16,10,2,0.82)', border: '1px solid rgba(212,175,55,0.55)', borderRadius: 12, padding: '6px 12px', maxWidth: 'min(340px,86vw)', margin: '0 auto' }}>
                    {wave === 1 && `WAVE 1: ANUBIS WARRIORS (${kills}/20)`}
                    {wave === 2 && `WAVE 2: THE ARMY (${kills}/60)`}
                    {wave === 3 && <div style={{ color: '#ff5544' }}>ANUBIS HP: {anubisHp}/320</div>}
                    {wave === 4 && <div style={{ color: '#00ffaa' }}>THE CURSE IS BROKEN</div>}
                    <div style={{ color: '#ffd76a', marginTop: 2 }}>⛃ {gold} GOLD{gold < 225 ? ' · MORE HIDDEN IN THE PYRAMIDS' : ''}</div>
                    {lastHit && lastHit.hp > 0 && (
                        <div style={{ width: 150, margin: '4px auto 0' }}>
                            <div style={{ fontSize: 10 }}>{lastHit.name} {lastHit.hp}/{lastHit.maxHp}</div>
                            <div style={{ height: 5, background: 'rgba(0,0,0,0.6)', borderRadius: 3 }}>
                                <div style={{ height: '100%', width: `${(lastHit.hp / lastHit.maxHp) * 100}%`, background: '#ff5544', borderRadius: 3 }} />
                            </div>
                        </div>
                    )}
                </div>
            </Html>

            {/* 🚀 ARCHITECTURE & TERRAIN */}
            {/* Desert Surface — wears the sandstone wrap (sandMat),
                not the wall texture. */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} material={sandMat} geometry={groundGeo} dispose={null} receiveShadow />
            
            {/* Underground Tunnels */}
            <group position={[0, -100, 500]}>
                <mesh rotation={[-Math.PI / 2, 0, 0]} material={wallMat} geometry={tunnelFloorGeo} dispose={null} receiveShadow />
                <mesh position={[100, 50, 0]} material={wallMat} geometry={tunnelWallGeo} dispose={null} />
                <mesh position={[-100, 50, 0]} material={wallMat} geometry={tunnelWallGeo} dispose={null} />
                <pointLight position={[0, 50, 500]} color={TORCH_COLOR} intensity={500} distance={500} />
            </group>

            {/* Pyramids (Far Horizon) */}
            <group position={[0, 300, -3000]}>
                <mesh position={[-1500, 0, 0]} rotation={[0, Math.PI/4, 0]} material={wallMat} geometry={pyramidGeo} dispose={null} />
                <mesh position={[0, 0, -500]} rotation={[0, Math.PI/4, 0]} material={wallMat} geometry={pyramidGeo} dispose={null} />
                <mesh position={[1500, 0, 0]} rotation={[0, Math.PI/4, 0]} material={wallMat} geometry={pyramidGeo} dispose={null} />
            </group>

            {/* Pyramid entrances (south side) + hidden gold inside */}
            {PYRAMIDS.map((p, i) => (
                <group key={`door-${i}`}>
                    <mesh position={[p.x, 105, p.z + PYRAMID_HALF - 26]} dispose={null}>
                        <boxGeometry args={[PYRAMID_DOOR_HALF * 2, 210, 40]} />
                        <meshStandardMaterial color="#0a0603" roughness={1} />
                    </mesh>
                    <mesh position={[p.x, 222, p.z + PYRAMID_HALF - 20]} dispose={null}>
                        <boxGeometry args={[PYRAMID_DOOR_HALF * 2 + 36, 22, 30]} />
                        <meshStandardMaterial color="#d4af37" roughness={0.4} metalness={0.7} />
                    </mesh>
                    <pointLight position={[p.x, 130, p.z]} color="#ffbf40" intensity={900} distance={900} decay={1.4} />
                </group>
            ))}
            {GOLD_PILES.filter(pile => !takenGold.has(pile.id)).map(pile => (
                <group key={pile.id} position={[pile.x, 0, pile.z]}>
                    <mesh position={[0, 26, 0]} dispose={null}>
                        <coneGeometry args={[62, 52, 10]} />
                        <meshStandardMaterial color="#e8b93c" emissive="#8a5c00" emissiveIntensity={0.55} roughness={0.3} metalness={0.85} />
                    </mesh>
                    <pointLight position={[0, 70, 0]} color="#ffd76a" intensity={500} distance={520} decay={1.5} />
                    <mesh position={[0, 260, 0]} dispose={null}><cylinderGeometry args={[7, 7, 520, 8]} />
                        <meshBasicMaterial color="#ffd76a" transparent opacity={0.35} depthWrite={false} /></mesh>
                </group>
            ))}
            {drops.map(d => (
                <mesh key={d.id} position={[d.x, 34, d.z]} dispose={null}>
                    <octahedronGeometry args={[22, 0]} />
                    <meshStandardMaterial color="#ff7a3c" emissive="#ff5500" emissiveIntensity={1.1} roughness={0.25} />
                </mesh>
            ))}

            {/* The Castle */}
            <group position={[1000, 100, -1000]}>
                <mesh position={[0, 0, 0]} material={wallMat} geometry={castleWallGeo} dispose={null} />
                <mesh position={[-200, 100, 0]} material={wallMat} geometry={castleTowerGeo} dispose={null} />
                <mesh position={[200, 100, 0]} material={wallMat} geometry={castleTowerGeo} dispose={null} />
            </group>

            {/* The Sphinx */}
            <group position={[-800, 0, -800]}>
                <mesh position={[0, 100, 0]} material={wallMat} dispose={null}><boxGeometry args={[400, 200, 600]} /></mesh>
                <mesh position={[0, 300, 200]} material={wallMat} dispose={null}><boxGeometry args={[150, 200, 150]} /></mesh>
                <mesh position={[0, 200, 350]} material={wallMat} dispose={null}><boxGeometry args={[200, 100, 200]} /></mesh>
            </group>

            {Torches}

            {/* 🚀 COMBAT SYSTEMS */}
            {/* Minions — tap to strike. onClick, not onPointerDown:
                a look-drag that starts on a minion must NOT shoot
                it, so only a real tap (down and up within 12 px)
                fires. The drag-look would otherwise hit every
                minion the finger crosses. */}
            <instancedMesh ref={minionsRef} args={[minionGeo, minionMat, minionCount]} onClick={(e) => { if (e.delta > 12) return; hitMinion(e); }} dispose={null} castShadow />
            <instancedMesh ref={el => { jackalRefs.current.head = el; }} args={[jackal.headGeo, jackal.darkMat, minionCount]} dispose={null} />
            <instancedMesh ref={el => { jackalRefs.current.snout = el; }} args={[jackal.snoutGeo, jackal.darkMat, minionCount]} dispose={null} />
            <instancedMesh ref={el => { jackalRefs.current.ears = el; }} args={[jackal.earGeo, jackal.darkMat, minionCount * 2]} dispose={null} />
            <instancedMesh ref={el => { jackalRefs.current.skirt = el; }} args={[jackal.skirtGeo, jackal.goldMat, minionCount]} dispose={null} />
            <instancedMesh ref={el => { jackalRefs.current.spear = el; }} args={[jackal.spearGeo, jackal.goldMat, minionCount]} dispose={null} />

            {/* Boss: Anubis */}
            <group ref={anubisRef} position={[0, -2000, 0]} onClick={(e) => { if (e.delta > 12) return; hitAnubis(e); }}>
                {wave >= 3 && (
                    <>
                        <mesh position={[0, 75, 0]} dispose={null} castShadow>
                            <capsuleGeometry args={[20, 100, 4, 8]} />
                            <meshStandardMaterial map={sandTex} color="#8a6f4d" emissive="#5a3008" emissiveIntensity={0.7} metalness={0.4} />
                        </mesh>
                        <mesh position={[0, 160, 20]} rotation={[Math.PI/2, 0, 0]} dispose={null} castShadow>
                            <coneGeometry args={[25, 80, 4]} />
                            <meshStandardMaterial map={sandTex} color="#7a6248" emissive="#4a2408" emissiveIntensity={0.7} />
                        </mesh>
                        {/* Red Glowing Eyes */}
                        <pointLight position={[10, 160, 40]} color="#ff0000" intensity={500} distance={100} />
                        <pointLight position={[-10, 160, 40]} color="#ff0000" intensity={500} distance={100} />
                    </>
                )}
            </group>

            {powerDrops.map(d => (
                <group key={d.id} position={[d.x, 40, d.z]}>
                    <mesh dispose={null}><octahedronGeometry args={[26, 0]} />
                        <meshStandardMaterial color={POWERUP_TYPES[d.type].color} emissive={POWERUP_TYPES[d.type].color} emissiveIntensity={1.4} roughness={0.2} /></mesh>
                    <pointLight color={POWERUP_TYPES[d.type].color} intensity={300} distance={380} decay={1.5} />
                </group>
            ))}
            <instancedMesh ref={projMeshRef} args={[undefined, undefined, 80]} dispose={null} frustumCulled={false}>
                <sphereGeometry args={[9, 10, 10]} />
                <meshStandardMaterial color="#ffb347" emissive="#ff7700" emissiveIntensity={2.2} />
            </instancedMesh>
            {/* 🚀 HIGH VELOCITY SANDSTORM ENGINE */}
            <points ref={stormRef}>
                <bufferGeometry>
                    <bufferAttribute attach="attributes-position" count={stormCount} array={stormData} itemSize={3} />
                </bufferGeometry>
                <pointsMaterial color="#e0bc7e" size={10} map={sandTex} alphaTest={0.01} depthWrite={false} transparent opacity={0.38} fog={true} />
            </points>
        </group>
    );
}
