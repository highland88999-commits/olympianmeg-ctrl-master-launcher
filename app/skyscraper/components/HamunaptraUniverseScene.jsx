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
import { useWorldPersistence } from '@/components/world/WorldPersistence';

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

export default function HamunaptraUniverseScene({ moveRef, jumpRef, persistPose = false } = {}) {
    const { gl } = useThree();

    // 🚀 GAME STATE
    const [wave, setWave] = useState(1);
    const [kills, setKills] = useState(0);
    const [anubisHp, setAnubisHp] = useState(100);
    const [gameOver, setGameOver] = useState(false);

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
    const minionMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#222222", roughness: 1 }), []);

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
            const radius = 800 + Math.random() * 1000;
            data.push({
                active: isActive,
                hp: 100,
                pos: new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius),
                vel: new THREE.Vector3()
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
    const stormCount = 5000;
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
    const hitMinion = (e) => {
        e.stopPropagation();
        const id = e.instanceId;
        if (id !== undefined && enemies[id].active) {
            enemies[id].hp -= 50; // 2 shots to kill
            if (enemies[id].hp <= 0) {
                enemies[id].active = false;
                // The Land of the Dead (Merlin, Nov 16 ~04:17): a
                // minion shot down arrives there too — additive only,
                // the kill count and wave advance below are untouched.
                // Guarded by `enemies[id].active` at the top of
                // hitMinion, so this fires once per minion.
                recordSoulArrival({ kind: 'monster', name: 'Minion', origin: 'skyscraper', diedAt: Date.now() });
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
            }
        }
    };

    const hitAnubis = (e) => {
        e.stopPropagation();
        if (wave === 3 && anubisHp > 0) {
            setAnubisHp(prev => {
                const nhp = Math.max(0, prev - 10);
                if (nhp === 0) { setGameOver(true); setWave(4); }
                return nhp;
            });
        }
    };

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
        const fwd = moveRef ? moveRef.current.y : 0;
        const strafe = moveRef ? moveRef.current.x : 0;
        const jump = jumpRef ? jumpRef.current === true : false;
        if (jumpRef) jumpRef.current = false;
        stepWalker(walker, { fwd, strafe, jump }, dt, {
            eye: HAMUNAPTRA_EYE,
            speed: HAMUNAPTRA_WALK_SPEED,
            gravity: HAMUNAPTRA_GRAVITY,
            jumpV: HAMUNAPTRA_JUMP_V,
            groundHeight: hamunaptraGroundHeight,
            bounds: { kind: 'box', max: 9000 },
        });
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
                for(let i=20; i<60; i++) { if (enemies[i].hp === 100) enemies[i].active = true; }
            }

            enemies.forEach((enemy, i) => {
                if (enemy.active) {
                    targetDir.subVectors(camPos, enemy.pos);
                    targetDir.y = 0;
                    if (targetDir.lengthSq() > 2500) {
                        targetDir.normalize();
                        enemy.pos.addScaledVector(targetDir, 350 * delta); // Run speed
                    }
                    dummy.position.copy(enemy.pos);
                    // Bobbing run animation
                    dummy.position.y = Math.abs(Math.sin(time * 15 + i)) * 10;
                    dummy.lookAt(camPos.x, dummy.position.y, camPos.z);
                    dummy.updateMatrix();
                    minionsRef.current.setMatrixAt(i, dummy.matrix);
                }
            });
            minionsRef.current.instanceMatrix.needsUpdate = true;
        }

        // --- ANUBIS BOSS AI ---
        if (wave === 3 && anubisRef.current && anubisHp > 0) {
            const aPos = anubisRef.current.position;
            targetDir.subVectors(camPos, aPos);
            targetDir.y = 0;
            if (targetDir.lengthSq() > 10000) {
                targetDir.normalize();
                aPos.addScaledVector(targetDir, 450 * delta); // Very fast
                anubisRef.current.lookAt(camPos.x, aPos.y, camPos.z);
            }
            aPos.y = Math.abs(Math.sin(time * 8)) * 20; // Aggressive stomp
        } else if (wave === 4 && anubisRef.current) {
            // Sink into sand
            anubisRef.current.position.y -= delta * 50;
            anubisRef.current.rotation.x -= delta;
        }
    });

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
            <fogExp2 attach="fog" args={[SAND_COLOR, 0.0015]} />
            <ambientLight intensity={0.2} color="#ffffff" />
            <directionalLight position={[1000, 2000, 1000]} intensity={1.5} color={SAND_COLOR} castShadow />

            {/* UI HUD — top 76px, not 20px: the ControlsCore hint
                pill sits top 12–~46 and the fullscreen orb top
                14–70, so the wave counter drops below both instead
                of under them. */}
            <Html position={[0, 0, 0]} center style={{ position: 'fixed', top: '76px', width: '100vw', textAlign: 'center', pointerEvents: 'none' }}>
                <div style={{ color: '#fff', fontSize: '24px', fontWeight: 'bold', textShadow: '2px 2px 0 #000' }}>
                    {wave === 1 && `WAVE 1: MINIONS (${kills}/20)`}
                    {wave === 2 && `WAVE 2: SWARM (${kills}/60)`}
                    {wave === 3 && <div style={{ color: '#ff0000' }}>ANUBIS HP: {anubisHp}/100</div>}
                    {wave === 4 && <div style={{ color: '#00ffaa' }}>THE CURSE IS BROKEN</div>}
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

            {/* Boss: Anubis */}
            <group ref={anubisRef} position={[0, -2000, 0]} onClick={(e) => { if (e.delta > 12) return; hitAnubis(e); }}>
                {wave >= 3 && (
                    <>
                        <mesh position={[0, 75, 0]} dispose={null} castShadow>
                            <capsuleGeometry args={[20, 100, 4, 8]} />
                            <meshStandardMaterial color="#111" metalness={0.8} />
                        </mesh>
                        <mesh position={[0, 160, 20]} rotation={[Math.PI/2, 0, 0]} dispose={null} castShadow>
                            <coneGeometry args={[25, 80, 4]} />
                            <meshStandardMaterial color="#000" />
                        </mesh>
                        {/* Red Glowing Eyes */}
                        <pointLight position={[10, 160, 40]} color="#ff0000" intensity={500} distance={100} />
                        <pointLight position={[-10, 160, 40]} color="#ff0000" intensity={500} distance={100} />
                    </>
                )}
            </group>

            {/* 🚀 HIGH VELOCITY SANDSTORM ENGINE */}
            <points ref={stormRef}>
                <bufferGeometry>
                    <bufferAttribute attach="attributes-position" count={stormCount} array={stormData} itemSize={3} />
                </bufferGeometry>
                <pointsMaterial color={SAND_COLOR} size={15} transparent opacity={0.6} fog={true} />
            </points>
        </group>
    );
}
