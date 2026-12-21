'use client';
import { useRef, useEffect, useMemo, useState, memo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { Html } from '@react-three/drei';

import Exterior, { SKY_DROP_PORTAL } from './Exterior';
import Elevator from './Elevator';
import FloorLoader from './FloorLoader';
import SkyCycle from './SkyCycle';
import MiniMap from './MiniMap';
import GuidanceArrow from './GuidanceArrow';
// Camera + lightcycle round (Dec 2, 2026): the shared drag-look
// step (full swipe = 180 degrees, 20/s finger tracking, 0.8/s
// ease-back) replaces the bespoke document touch/mouse look.
import { dragLookStep, dampDragLook, recenterLookOffset } from '@/lib/world/controls-core';
import { stickTargets, stepVelocity, steerYaw, isWallHitName, walkStep, WALK_ACCEL, BIKE_ACCEL, BIKE_BRAKE, BIKE_MAX_SPEED } from '@/lib/skyscraper/movement';
import { companionFormationTarget, companionRenderLengthM } from '@/lib/earth2/breeding';
import { EARTH2_MODEL_BY_SLUG } from '@/lib/earth2/models';
import { tunnelCapture, tunnelFrame, tunnelStep } from '@/lib/skyscraper/tunnel';
import { elevatorRideMs, elevatorArrivalPose, pullFactor, PULL_TIMEOUT_MS } from '@/lib/skyscraper/elevator';

// WAVE 2 (characters-everywhere) — social embodiment: the player
// and their hub_room peers stand in this world as their profile
// characters (Wave 0 module), with the wireframe capsule as the
// native body that stays until a model is ready — and forever on
// failure (fallback law). The pick crosses the wire in the
// broadcast payload's `char` field (validated against the roster
// on receipt); peers whose clients don't send one are resolved
// once through the public profile-character API by their authId.
// DRIVING (the follow-up wave, on Wave 6's 'drive' pose): the
// picked character rides the Lightcycle — the capsule rides only
// while a picked model isn't ready (the same rule as on foot,
// and as ever the fallback is the native body, never a hole).
import {
    createPresenceEmbodiments, characterIdFromPresencePayload,
} from '@/lib/characters/presence-embodiment';
import { resolveSurfaceCharacterId, SKYSCRAPER_DEFAULT_CHARACTER_ID } from '@/lib/characters/embodiment';

// Measured footprint of the peer wireframe capsule
// (CapsuleGeometry(0.4, 1.2): Ø0.8 across, 2.0 tall — its center
// sits 1.0 above the floor) and the scale the self embodiment
// takes inside the avatar group.
const FIGURE_PROC_SIZE = { x: 0.8, y: 2.0, z: 0.8 };
// A peer silent this long is gone (mirrors STALE_MS in
// lib/presence.js): retire its mesh AND its embodiment, so a
// capped scene never leaks GLB slots to ghosts.
const PEER_STALE_MS = 15000;

const PULL_IN_POS = new THREE.Vector3(0, 1.7, 0);
const PULL_IN_QUAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0, 'YXZ'));
const VALID_LOOK_STATES = ['FREE_ROAM', 'ELEVATOR_MOVING', 'DRIVING'];

const applySkyscraperCollision = (objOrCamera) => {
    if (objOrCamera.position.x > -80 && objOrCamera.position.x < 80 && objOrCamera.position.z > -35 && objOrCamera.position.z < -5) {
        const dZF = Math.abs(objOrCamera.position.z - (-5));
        const dZB = Math.abs(objOrCamera.position.z - (-35));
        const dXL = Math.abs(objOrCamera.position.x - (-80));
        const dXR = Math.abs(objOrCamera.position.x - (80));
        
        const minD = Math.min(dZF, dZB, dXL, dXR);
        if (minD === dZF) objOrCamera.position.z = -4.9;
        else if (minD === dZB) objOrCamera.position.z = -35.1;
        else if (minD === dXL) objOrCamera.position.x = -80.1;
        else if (minD === dXR) objOrCamera.position.x = 80.1;
    }
};

const Lightcycle = memo(({ bikeRef, onMount, color, animState, isActive, riderHost, riderReady, riderFallbackGeo, riderFallbackMat }) => (
    <group ref={bikeRef} onPointerDown={onMount}>
        <mesh position={[0, 0.5, -1.2]} rotation={[0, 0, Math.PI/2]}><cylinderGeometry args={[0.5, 0.5, 0.2, 32]} /><meshStandardMaterial color="#141c26" metalness={0.7} roughness={0.45} emissive={color} emissiveIntensity={0.08} /></mesh>
        <mesh position={[0, 0.5, -1.2]} rotation={[0, 0, Math.PI/2]}><torusGeometry args={[0.5, 0.05, 16, 64]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} /></mesh>
        <mesh position={[0, 0.5, 1.2]} rotation={[0, 0, Math.PI/2]}><cylinderGeometry args={[0.5, 0.5, 0.2, 32]} /><meshStandardMaterial color="#141c26" metalness={0.7} roughness={0.45} emissive={color} emissiveIntensity={0.08} /></mesh>
        <mesh position={[0, 0.5, 1.2]} rotation={[0, 0, Math.PI/2]}><torusGeometry args={[0.5, 0.05, 16, 64]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} /></mesh>
        <mesh position={[0, 0.5, 0]}><boxGeometry args={[0.46, 0.42, 2.1]} /><meshStandardMaterial color="#18222e" metalness={0.75} roughness={0.3} emissive={color} emissiveIntensity={0.12} /></mesh>
        <mesh position={[0, 0.62, -1.05]}><sphereGeometry args={[0.14, 12, 12]} /><meshBasicMaterial color="#eafcff" /></mesh>
        <mesh position={[0, 0.7, -0.2]}><boxGeometry args={[0.4, 0.2, 1.2]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} transparent opacity={0.6} /></mesh>
        <pointLight position={[0, 0.5, 0]} color={color} intensity={2} distance={10} />

        {/* Tappable hit area: a generous invisible box around the
            bike, so a tap near (not just on) the bike still mounts. */}
        <mesh position={[0, 1, 0]} onPointerDown={onMount}>
            <boxGeometry args={[3, 2.5, 4]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        
        {/* 🚀 RENDER AVATAR IN DRIVING POSTURE — the picked
            character (the Wave 2 self host) drives while its
            model is ready, inside a wrapper replicating the
            bespoke rider's own outer transform (π yaw, his
            settled driving bob: −0.2 drop, 0.4 lean) so the
            swap changes WHO rides, never where the rider sits.
            The wrapper is scale 1.0: the host is already the
            2 m figure (the old 3.5 made the rider ~3x the bike)
            and the drive pose crouches it onto the seat.
            No pick / not ready: the wireframe capsule rides. */}
        {animState === 'DRIVING' && isActive && (
            riderReady && riderHost ? (
                <group rotation={[0, Math.PI, 0]}>
                    <group position={[0, -0.2, 0]} rotation={[0.4, 0, 0]}>
                        <primitive object={riderHost} />
                    </group>
                </group>
            ) : (
                <group rotation={[0, Math.PI, 0]}>
                    <group position={[0, -0.2, 0]} rotation={[0.4, 0, 0]}>
                        <mesh geometry={riderFallbackGeo} material={riderFallbackMat} position={[0, 1, 0]} />
                    </group>
                </group>
            )
        )}

        {animState !== 'DRIVING' && isActive && (
            <Html position={[1.9, 2.4, 0]} center zIndexRange={[100, 0]}>
                {/* MOUNT is a plain circle orb (orb law), wearing
                    the shared tron-mount face — the old rectangle
                    label is gone. Same tap target, same onMount. */}
                <div role="button" aria-label="Mount the lightcycle" onPointerDown={onMount} style={{ width: '64px', height: '64px', borderRadius: '50%', border: `2px solid ${color}`, backgroundImage: 'url(/images/shadow-realm/ui/tron-mount.webp)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundColor: 'rgba(0,0,0,0.55)', boxShadow: `0 0 10px ${color}66`, pointerEvents: 'auto', cursor: 'pointer', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: '6px' }}>
                    <span style={{ color: '#fff', fontSize: '9px', fontWeight: 'bold', letterSpacing: '1px', textShadow: '1px 1px 0 #000' }}>MOUNT</span>
                </div>
            </Html>
        )}
    </group>
));
Lightcycle.displayName = 'Lightcycle';

export default function NexusEngine({
    currentFloor, setCurrentFloor, animState, setAnimState, controlMode, isMobile,
    hasEntered, isMapOpen, setIsMapOpen, isFreeRoam, isGhostMode, setActivePlot,
    inMilesRoom, setInMilesRoom, setShowMilesModal, setShowRestrictedModal,
    isDead, supabase, user, walkerCharacterId, joyRef, jumpRef, onTunnelMode, companions = [], backMode = 'turn-run'
}) {
    const { camera, scene, gl } = useThree();
    
    // 🚀 THIRD-PERSON COORDINATE TRACKING
    // Phase 1 spawn: Arrival Plaza facing ground Eternal Flame
    // (z120) foreground, OMEGA TOWER behind it — one view.
    const playerPos = useRef(new THREE.Vector3(0, -478.3, 148));
    const playerEuler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
    const avatarWalkingRef = useRef();
    
    const targetEuler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
    const currentEuler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
    const velocity = useRef(new THREE.Vector3(0, 0, 0));
    const bikeSteer = useRef(0);
    
    // Shared drag-look state (Moon pattern): the drag moves a look
    // TARGET; the frame loop eases the live angle toward it at
    // 20/s; on release the target eases back to the drag-start
    // heading at 0.8/s. Driving keeps its own look-aside offset
    // (forward = zero), applied after the driving lookAt.
    const lookDragRef = useRef(null); // { x, y } while a look drag is live
    const lookAnchorRef = useRef({ yaw: 0, pitch: 0 });
    const lookRecenterRef = useRef(false);
    const lookMovedRef = useRef(false);
    const driveLookTargetRef = useRef({ yaw: 0, pitch: 0 });
    const driveLookCurrentRef = useRef({ yaw: 0, pitch: 0 });
    const hopRef = useRef({ y: 0, v: 0 }); // JUMP hop (FREE_ROAM only)
    // Walking heading law: heading turns to movement, camera
    // eases behind it; swipe-look is a temporary offset only.
    const headingRef = useRef(0);
    const walkAnchorRef = useRef({ anchorHeading: null, anchorRel: null });
    const walkVelRef = useRef({ x: 0, z: 0 });
    const walkModeRef = useRef('idle');
    const lookOffsetTargetRef = useRef({ yaw: 0, pitch: 0 });
    const lookOffsetCurrentRef = useRef({ yaw: 0, pitch: 0 });
    const companionGroupRef = useRef();
    const companionMeshesRef = useRef({});
    const prevFloorRef = useRef(currentFloor);
    const animStateRef = useRef(animState);
    animStateRef.current = animState;
    const wasDriving = useRef(false);
    const elevatorStartedAt = useRef(0); // ELEVATOR_MOVING ride clock
    const elevatorFromFloor = useRef(0); // floor the ride started on
    const pullStartedAt = useRef(0); // PULLING_IN / PUSHING_OUT clock
    const prevAnimStateRef = useRef(animState);

    const vDir = useMemo(() => new THREE.Vector3(), []);
    const vRight = useMemo(() => new THREE.Vector3(), []);
    const rayOrigin = useMemo(() => new THREE.Vector3(), []);
    const localDown = useMemo(() => new THREE.Vector3(), []);
    const localUp = useMemo(() => new THREE.Vector3(), []);
    const localForward = useMemo(() => new THREE.Vector3(), []);
    const worldUp = useMemo(() => new THREE.Vector3(0, 1, 0), []);
    
    const tempVec1 = useMemo(() => new THREE.Vector3(), []);
    const tempVec2 = useMemo(() => new THREE.Vector3(), []);
    const tempVec3 = useMemo(() => new THREE.Vector3(), []);
    const tempEuler = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);

    const alignQuat = useMemo(() => new THREE.Quaternion(), []);
    const yawQuat = useMemo(() => new THREE.Quaternion(), []);
    const targetQuat = useMemo(() => new THREE.Quaternion(), []);
    const rotMatrix = useMemo(() => new THREE.Matrix4(), []);
    
    const camOffset = useMemo(() => new THREE.Vector3(), []);
    const targetCamPos = useMemo(() => new THREE.Vector3(), []);
    const lookTarget = useMemo(() => new THREE.Vector3(), []);

    const raycaster = useMemo(() => new THREE.Raycaster(), []);
    const tunnelRef = useRef(null); // {tunnel,origin,u,mode,speed,lateral}
    const tunnelCooldownRef = useRef(0);
    const activeBike = useRef('surface');
    
    const bikeRef = useRef();
    const bikeScale = useRef(1);
    const parkedPos = useRef(new THREE.Vector3(0, -479.9, 15)); 
    const bikeQuat = useRef(new THREE.Quaternion());

    const underworldBikeRef = useRef();
    const underworldBikeScale = useRef(1);
    const underworldParkedPos = useRef(new THREE.Vector3(0, -548.3, 15)); 
    const underworldBikeQuat = useRef(new THREE.Quaternion());

    const fogColor = isGhostMode ? 0x0a0000 : 0x060a18;
    const fogFar = isGhostMode ? 1500 : (currentFloor === 0 ? 800 : 180);

    const remotePlayersRef = useRef({});
    const playerGroupRef = useRef();
    const avatarGeo = useMemo(() => new THREE.CapsuleGeometry(0.4, 1.2, 4, 8), []);
    const avatarMat = useMemo(() => new THREE.MeshBasicMaterial({ color: 0x00f0ff, wireframe: true }), []);
    const lastBroadcast = useRef(0);
    const sessionToken = useMemo(() => Math.random().toString(36).substring(2), []);

    // WAVE 2 embodiment state: one presence manager for the whole
    // scene (self + peers share the live-GLB cap, slot keys are
    // per-instance). walkerCharRef is the effective self pick —
    // the page's CharacterPicker reports it through the
    // walkerCharacterId prop; until it does, the engine resolves
    // the Wave 0 chain itself so the first frames are already right.
    const embRef = useRef(null);
    if (!embRef.current) {
        embRef.current = createPresenceEmbodiments({ keyPrefix: 'skyscraper', stance: 'relaxed' });
    }
    const walkerCharRef = useRef(undefined);
    const selfHost = useMemo(() => embRef.current.hostFor('self'), []);
    // The self model's readiness as React state: the Lightcycle
    // rider swap is a render branch (capsule vs the host), and
    // readiness flips asynchronously as the GLB streams in —
    // useFrame mirrors it here only when it actually changes.
    const selfReadyRef = useRef(false);
    const [selfReady, setSelfReady] = useState(false);
    const nativeAvatarRef = useRef();
    const peerFetchRef = useRef({}); // peerId -> true once its pick lookup ran

    // Attach (or swap/clear) a peer's embodiment inside the player
    // group. Refs only — safe to call from the channel handler.
    const attachPeerEmbodiment = (peerId, characterId) => {
        const emb = embRef.current;
        if (!emb) return null;
        const handle = emb.sync(peerId, characterId, FIGURE_PROC_SIZE);
        if (handle && playerGroupRef.current) {
            const host = emb.hostFor(peerId);
            if (host.parent !== playerGroupRef.current) playerGroupRef.current.add(host);
        }
        return handle;
    };

    // Peers whose broadcast carries no pick: one lookup of their
    // public profile character by authId (the profiles API already
    // serves exactly this, roster-validated). Failure leaves the
    // wireframe capsule — the fallback law, not an error state.
    const fetchPeerCharacter = (peerId, authId) => {
        if (!authId || peerFetchRef.current[peerId]) return;
        peerFetchRef.current[peerId] = true;
        fetch(`/api/profiles/${encodeURIComponent(authId)}/character`)
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
                const rec = remotePlayersRef.current[peerId];
                const id = characterIdFromPresencePayload({ char: data ? data.characterId : null });
                if (!rec || !id || rec.charId) return;
                rec.charId = id;
                attachPeerEmbodiment(peerId, id);
            })
            .catch(() => { /* the capsule stays — fallback law */ });
    };

    // The self pick: prop reports win; self-resolve until then.
    useEffect(() => {
        // Neo is the Skyscraper's main character: when the pick
        // chain yields nothing (no surface override, no profile
        // pick), the walker spawns Neo — never the native figure.
        const id = walkerCharacterId !== undefined
            ? walkerCharacterId
            : resolveSurfaceCharacterId('skyscraper');
        const effectiveId = id || SKYSCRAPER_DEFAULT_CHARACTER_ID;
        walkerCharRef.current = effectiveId;
        embRef.current.sync('self', effectiveId, FIGURE_PROC_SIZE);
    }, [walkerCharacterId]);

    // Scene teardown frees every embodiment (models + slots).
    useEffect(() => () => { embRef.current?.disposeAll(); }, []);

    useEffect(() => {
        if (!hasEntered) return;
        const channel = supabase.channel('hub_room', { config: { broadcast: { ack: false } } });
        channel.on('broadcast', { event: 'player_move' }, ({ payload }) => {
            if (payload.id === sessionToken) return;
            const rec = remotePlayersRef.current[payload.id];
            if (!rec) {
                const mesh = new THREE.Mesh(avatarGeo, avatarMat);
                if (playerGroupRef.current) playerGroupRef.current.add(mesh);
                const fresh = {
                    mesh,
                    targetPos: new THREE.Vector3(payload.x, payload.y, payload.z),
                    targetRot: payload.ry,
                    // WAVE 2: the peer's pick rides the payload —
                    // validated against the roster, never trusted raw
                    charId: characterIdFromPresencePayload(payload),
                    lastSeen: Date.now(),
                };
                remotePlayersRef.current[payload.id] = fresh;
                if (fresh.charId) attachPeerEmbodiment(payload.id, fresh.charId);
                else fetchPeerCharacter(payload.id, payload.authId);
            } else {
                rec.targetPos.set(payload.x, payload.y, payload.z);
                rec.targetRot = payload.ry;
                rec.lastSeen = Date.now();
                const charId = characterIdFromPresencePayload(payload);
                if (charId && charId !== rec.charId) {
                    rec.charId = charId;
                    attachPeerEmbodiment(payload.id, charId);
                }
            }
        }).subscribe();
        return () => supabase.removeChannel(channel);
    }, [hasEntered, supabase, sessionToken, avatarGeo, avatarMat]);

    useEffect(() => {
        if (isDead) { playerPos.current.set(0, -548.3, 0); camera.position.set(0, -548.3, 3); }
    }, [isDead, camera]);

    // Shared drag-look (Moon pattern, Dec 2, 2026): pointer
    // handlers on the canvas — one handler serves touch drag and
    // desktop mouse drag alike. The drag moves the look TARGET
    // (dragLookStep: full swipe = 180 degrees); the frame loop
    // eases the live angle toward it at 20/s (dampDragLook); on
    // release the target eases back to the drag-start heading at
    // 0.8/s (recenterLookOffset). A tap never starts the
    // ease-back. The fixed joystick (ControlsCore) owns movement
    // now — the old floating stick and its document touch
    // handlers are gone. In DRIVING the drag looks aside from
    // straight-forward (the joystick steers); the offset eases
    // back to forward.
    useEffect(() => {
        if (!hasEntered || isDead) return undefined;
        const el = gl.domElement;
        const onDown = (e) => {
            e.preventDefault();
            lookAnchorRef.current = { yaw: targetEuler.current.y, pitch: targetEuler.current.x };
            lookRecenterRef.current = false;
            lookMovedRef.current = false;
            lookDragRef.current = { x: e.clientX, y: e.clientY };
        };
        const onMove = (e) => {
            const d = lookDragRef.current;
            if (!d) return;
            lookMovedRef.current = true;
            const w = el.clientWidth || window.innerWidth || 1;
            const dx = e.clientX - d.x;
            const dy = e.clientY - d.y;
            if (animStateRef.current === 'DRIVING') {
                const dl = dragLookStep(driveLookTargetRef.current, dx, dy, w);
                driveLookTargetRef.current = { yaw: Math.max(-0.65, Math.min(0.65, dl.yaw)), pitch: Math.max(-0.35, Math.min(0.35, dl.pitch)) };
            } else if (animStateRef.current === 'FREE_ROAM') {
                const next = dragLookStep(lookOffsetTargetRef.current, dx, dy, w);
                lookOffsetTargetRef.current = {
                    yaw: Math.max(-2.6, Math.min(2.6, next.yaw)),
                    pitch: Math.max(-0.9, Math.min(0.9, next.pitch)),
                };
            }
            lookDragRef.current = { x: e.clientX, y: e.clientY };
        };
        const onUp = () => {
            if (lookMovedRef.current) lookRecenterRef.current = true;
            lookDragRef.current = null;
        };
        el.addEventListener('pointerdown', onDown);
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        el.addEventListener('pointercancel', onUp);
        return () => {
            el.removeEventListener('pointerdown', onDown);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            el.removeEventListener('pointercancel', onUp);
        };
    }, [gl, hasEntered, isDead]);

    // Portal arrival (Dec 2, 2026): the ASCENSION portal / ENTER
    // TOWER door drops the player at their city-floor spot, which
    // on a pocket floor is INSIDE the elevator's 12x16x12 box —
    // the call button ends up behind them and they walk out
    // through the wall. Step out to the elevator's south side,
    // facing it, so the button is ahead of them. The elevator
    // ride itself never passes here (it arrives via
    // ELEVATOR_MOVING, not FREE_ROAM).
    useEffect(() => {
        if (prevFloorRef.current === currentFloor) return;
        const was = prevFloorRef.current;
        prevFloorRef.current = currentFloor;
        if (was === 0 && currentFloor !== 0 && animState === 'FREE_ROAM'
            && Math.abs(playerPos.current.x) < 7 && Math.abs(playerPos.current.z) < 7) {
            playerPos.current.set(0, 0, 10);
            targetEuler.current.set(0, 0, 0, 'YXZ');
            currentEuler.current.set(0, 0, 0, 'YXZ');
        }
    }, [currentFloor, animState]);

    useFrame((state, delta) => {
        const dt = Math.min(delta, 0.1);
        if (isDead) return;

        // Elevator clocks: stamp entry into each ride state so
        // timeouts can rescue a stalled camera lerp.
        if (prevAnimStateRef.current !== animState) {
            if (animState === 'ELEVATOR_MOVING') {
                elevatorStartedAt.current = Date.now();
            }
            if (animState === 'PULLING_IN' || animState === 'PUSHING_OUT') {
                pullStartedAt.current = Date.now();
            }
            prevAnimStateRef.current = animState;
        }
        if (animState === 'UI_ACTIVE') elevatorFromFloor.current = currentFloor;

        if (scene.fog) {
            const isUnderworldCam = camera.position.y < -200;
            scene.fog.far = isUnderworldCam || isGhostMode ? 2000 : 800;
            scene.fog.color.setHex(isUnderworldCam || isGhostMode ? 0x0a0000 : 0x000000);
        }

        // Peers: glide the native capsule; its embodiment (when the
        // peer has a pick) stands on the floor beneath it and the
        // capsule steps aside while the model is live (fallback
        // law). A peer silent past PEER_STALE_MS is retired —
        // mesh AND embodiment — so capped slots never leak.
        const frameNow = Date.now();
        Object.entries(remotePlayersRef.current).forEach(([peerId, p]) => {
            if (frameNow - (p.lastSeen || 0) > PEER_STALE_MS) {
                if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
                const host = embRef.current.remove(peerId);
                if (host && host.parent) host.parent.remove(host);
                delete remotePlayersRef.current[peerId];
                delete peerFetchRef.current[peerId];
                return;
            }
            p.mesh.position.lerp(p.targetPos, 0.15);
            p.mesh.rotation.y += (p.targetRot - p.mesh.rotation.y) * 0.15;
            const handle = embRef.current.handleFor(peerId);
            if (handle) {
                const host = embRef.current.hostFor(peerId);
                host.position.set(
                    p.mesh.position.x,
                    p.mesh.position.y - FIGURE_PROC_SIZE.y / 2,
                    p.mesh.position.z
                );
                host.rotation.y = p.mesh.rotation.y;
                p.mesh.visible = !handle.isReady();
                if (handle.isReady()) handle.update('idle', dt, state.clock.elapsedTime, {});
            } else {
                p.mesh.visible = true;
            }
        });

        // Self readiness mirror for the Lightcycle rider swap.
        const selfHandleNow = embRef.current.handleFor('self');
        const selfReadyNow = !!(selfHandleNow && selfHandleNow.isReady());
        if (selfReadyNow !== selfReadyRef.current) {
            selfReadyRef.current = selfReadyNow;
            setSelfReady(selfReadyNow);
        }

        if (!isGhostMode && Date.now() - lastBroadcast.current > 66) {
            supabase.channel('hub_room').send({
                type: 'broadcast', event: 'player_move',
                // WAVE 2: `char` carries our effective pick so peers
                // embody us as our character (null = native capsule)
                payload: { id: sessionToken, authId: user ? user.id : null, char: walkerCharRef.current || null, x: playerPos.current.x, y: playerPos.current.y, z: playerPos.current.z, ry: headingRef.current }
            });
            lastBroadcast.current = Date.now();
        }
        
        // ELEVATOR states run BEFORE the Floor 4 yield below:
        // Floor 4 owns its own game camera, but the ride to and
        // from it must still finish — the old order returned
        // first on Floor 4, so PULLING_IN / ELEVATOR_MOVING
        // never advanced there and the rider was trapped.
        // Camera pulls are dt-based with a timeout rescue, so a
        // stalled lerp can never hold the rider either.
        if (animState === 'PULLING_IN') {
            camera.position.lerp(PULL_IN_POS, pullFactor(dt));
            camera.quaternion.slerp(PULL_IN_QUAT, pullFactor(dt, 3));
            if (camera.position.distanceTo(PULL_IN_POS) < 0.2
                || Date.now() - pullStartedAt.current > PULL_TIMEOUT_MS) {
                camera.position.copy(PULL_IN_POS);
                setAnimState('UI_ACTIVE');
            }
        } else if (animState === 'PUSHING_OUT') {
            // Face wherever the arrival/cancel left targetEuler:
            // away from the elevator after a ride, toward it
            // after a menu cancel.
            tempEuler.set(0, targetEuler.current.y, 0, 'YXZ');
            targetQuat.setFromEuler(tempEuler);
            camera.position.lerp(targetCamPos, pullFactor(dt, 2.1));
            camera.quaternion.slerp(targetQuat, pullFactor(dt, 2.6));
            if (camera.position.distanceTo(targetCamPos) < 0.2
                || Date.now() - pullStartedAt.current > PULL_TIMEOUT_MS) {
                camera.position.copy(targetCamPos);
                currentEuler.current.copy(targetEuler.current);
                setAnimState('FREE_ROAM');
            }
        } else if (animState === 'ELEVATOR_MOVING' || animState === 'ELEVATOR_SKIP') {
            // The ride ends: the floor has swapped in the
            // background, so step out at the arrival pose
            // (interior floor or GROUND outside) and let the
            // push-out return the camera.
            const rideMs = elevatorRideMs(elevatorFromFloor.current, currentFloor);
            if (animState === 'ELEVATOR_SKIP' || Date.now() - elevatorStartedAt.current > rideMs) {
                const pose = elevatorArrivalPose(currentFloor);
                playerPos.current.set(pose.player[0], pose.player[1], pose.player[2]);
                targetEuler.current.set(0, pose.yaw, 0, 'YXZ');
                currentEuler.current.set(0, pose.yaw, 0, 'YXZ');
                headingRef.current = pose.yaw;
                lookOffsetTargetRef.current = { yaw: 0, pitch: 0 };
                lookOffsetCurrentRef.current = { yaw: 0, pitch: 0 };
                targetCamPos.set(pose.camera[0], pose.camera[1], pose.camera[2]);
                setAnimState('PUSHING_OUT');
            }
        }

        // Yield camera controls exclusively to Floor 4 (The 99 Level Ascent)
        if (currentFloor === 4) return;

        // Shared look (see the canvas handlers above): ease the live
        // angle toward the drag target at 20/s; after a drag-look,
        // ease the target back to the drag-start heading at 0.8/s.
        if (animState === 'FREE_ROAM') {
            // Swipe-look offset eases back to heading on release.
            if (lookRecenterRef.current && !lookDragRef.current) {
                const eased = recenterLookOffset(lookOffsetTargetRef.current, dt);
                lookOffsetTargetRef.current = eased;
                if (Math.abs(eased.yaw) < 0.005 && Math.abs(eased.pitch) < 0.005) {
                    lookOffsetTargetRef.current = { yaw: 0, pitch: 0 };
                    lookRecenterRef.current = false;
                }
            }
            lookOffsetCurrentRef.current = dampDragLook(
                lookOffsetCurrentRef.current, lookOffsetTargetRef.current, dt
            );
            currentEuler.current.y = headingRef.current + lookOffsetCurrentRef.current.yaw;
            currentEuler.current.x = lookOffsetCurrentRef.current.pitch;
            targetEuler.current.copy(currentEuler.current);
        }

        // Shared joystick (ControlsCore): the fixed stick feeds
        // joyRef — x strafe, y forward, each -1..1. A small dead
        // zone keeps a resting thumb from drifting the walker.
        // The joystick steers the bike while driving (the drag
        // looks aside there, it never steers).
        // Forward truth (Merlin Dec 20 2026): stick up = forward,
        // right = right, in BOTH states, dt-based (lib/skyscraper/
        // movement). The old per-frame accumulation made speed a
        // frame-rate lottery; velocity is now m/s toward a target.
        const joy = (joyRef && joyRef.current) || { x: 0, y: 0 };
        if (hasEntered && !isDead && (animState === 'FREE_ROAM' || animState === 'DRIVING')) {
            const driving = animState === 'DRIVING';
            const t = stickTargets(joy, driving);
            if (driving) {
                const accel = Math.abs(t.z) > Math.abs(velocity.current.z) ? BIKE_ACCEL : BIKE_BRAKE;
                velocity.current.z = stepVelocity(velocity.current.z, t.z, accel, dt);
                velocity.current.x = stepVelocity(velocity.current.x, t.x, WALK_ACCEL, dt);
            }
            if (driving && Math.abs(t.steer) > 0.08) {
                bikeSteer.current = steerYaw(bikeSteer.current, t.steer, dt);
            }
        }

        // JUMP (ControlsCore orb, edge): a small hop in FREE_ROAM.
        // The hop rides on top of the ground height, so it never
        // fights the floor lerp below.
        if (jumpRef && jumpRef.current) {
            jumpRef.current = false;
            if (animState === 'FREE_ROAM' && hopRef.current.y === 0) hopRef.current.v = 3.5;
        }
        if (hopRef.current.y > 0 || hopRef.current.v !== 0) {
            hopRef.current.y += hopRef.current.v * dt;
            hopRef.current.v -= 12 * dt;
            if (hopRef.current.y <= 0) { hopRef.current.y = 0; hopRef.current.v = 0; }
        }

        if (animState === 'DRIVING' && tunnelRef.current) {
            // RISING TUNNEL RIDE (Merlin Dec 20): inside or outside
            // surface by approach; path-following, gravity on the
            // climb, camera behind centred on the rider's up.
            wasDriving.current = true;
            const tr = tunnelRef.current;
            const throttle = Math.max(-1, Math.min(1, joy.y || 0));
            const stepped = tunnelStep(tr, dt, throttle === 0 ? 0.6 : throttle);
            tr.u = stepped.u; tr.speed = stepped.speed;
            tr.lateral += (joy.x || 0) * dt * 9;
            // Entrance funnel centres the rider on the inside deck.
            if (tr.mode === 'inside' && tr.u < 0.04 && Math.abs(joy.x || 0) < 0.15) {
                tr.lateral *= Math.exp(-2.2 * dt);
            }
            const fr = tunnelFrame(tr.u, tr.mode, tr.lateral);
            tr.lateral = fr.lateral;
            const isUnderT = tr.tunnel === 'underworld';
            const posRef = isUnderT ? underworldParkedPos : parkedPos;
            const quatRef = isUnderT ? underworldBikeQuat : bikeQuat;
            const meshRef = isUnderT ? underworldBikeRef : bikeRef;
            posRef.current.set(tr.origin[0] + fr.pos[0], tr.origin[1] + fr.pos[1], tr.origin[2] + fr.pos[2]);
            tempVec1.set(fr.up[0], fr.up[1], fr.up[2]).normalize();
            tempVec2.set(-fr.tangent[0], -fr.tangent[1], -fr.tangent[2]).normalize(); // local +z
            tempVec3.crossVectors(tempVec1, tempVec2).normalize(); // local +x
            rotMatrix.makeBasis(tempVec3, tempVec1, tempVec2);
            quatRef.current.setFromRotationMatrix(rotMatrix);
            if (meshRef.current) {
                meshRef.current.position.copy(posRef.current);
                meshRef.current.quaternion.copy(quatRef.current);
                meshRef.current.scale.setScalar(1);
            }
            if (selfHandleNow && selfHandleNow.isReady()) selfHandleNow.update('drive', dt, state.clock.elapsedTime, {});
            targetCamPos.copy(posRef.current)
                .addScaledVector(tempVec2, 8.5).addScaledVector(tempVec1, 3.0);
            camera.position.lerp(targetCamPos, 1 - Math.exp(-7 * dt));
            camera.up.lerp(tempVec1, 0.25).normalize();
            lookTarget.copy(posRef.current)
                .addScaledVector(tempVec2, -12).addScaledVector(tempVec1, 1.0);
            camera.lookAt(lookTarget);
            if (stepped.exit) {
                tunnelRef.current = null;
                tunnelCooldownRef.current = Date.now() + 3000;
                if (onTunnelMode) onTunnelMode(null);
                velocity.current.set(0, 0, Math.max(6, tr.speed * 0.7));
                bikeSteer.current = Math.atan2(-fr.tangent[0], -fr.tangent[2]);
                camera.up.set(0, 1, 0);
            }
        } else if (animState === 'DRIVING') {
            wasDriving.current = true;
            const isUnder = activeBike.current === 'underworld';
            const currentScaleRef = isUnder ? underworldBikeScale : bikeScale;
            const currentPosRef = isUnder ? underworldParkedPos : parkedPos;
            const currentQuatRef = isUnder ? underworldBikeQuat : bikeQuat;
            const currentMeshRef = isUnder ? underworldBikeRef : bikeRef;

            // Full-size while driving: the old 0.05 shrink made
            // the bike a 12 cm toy, the rider 0.35 m, and the
            // chase camera 0.3 m behind the bike — inside it.
            currentScaleRef.current = THREE.MathUtils.lerp(currentScaleRef.current, 1.0, 0.1);
            if (!isFreeRoam && Math.abs(joy.x || 0) < 0.08) {
                const snap = Math.round(bikeSteer.current / (Math.PI / 2)) * (Math.PI / 2);
                bikeSteer.current = THREE.MathUtils.lerp(bikeSteer.current, snap, 1 - Math.exp(-3 * dt));
            }

            yawQuat.setFromAxisAngle(worldUp, bikeSteer.current);
            tempVec3.set(0, 0, -1).applyQuaternion(yawQuat); 
            
            localDown.set(0, -1, 0).applyQuaternion(currentQuatRef.current);
            localUp.set(0, 1, 0).applyQuaternion(currentQuatRef.current);
            
            // DRIVING raycasts (camera+bike round): the candidates
            // are collected by name/type FIRST — the ground raycast
            // runs only over the named DRIVE_ floor meshes, the
            // forward raycast only over meshes. The old
            // scene.children raycast hit the SkyCycle sun-glow
            // Sprite and threw every frame (three r164
            // Sprite.raycast reads raycaster.camera.matrixWorld,
            // and this raycaster never set .camera), aborting the
            // whole DRIVING branch: the bike never moved, the
            // camera never drove, the view froze. raycaster.camera
            // is set, and each raycast is guarded so a bad object
            // can never kill the frame loop again.
            raycaster.camera = camera;
            const driveGround = [];
            const allMeshes = [];
            scene.traverse((o) => {
                if (!o.isMesh) return;
                if (typeof o.name === 'string' && o.name.startsWith('DRIVE_')) driveGround.push(o);
                allMeshes.push(o);
            });
            rayOrigin.copy(currentPosRef.current).addScaledVector(localUp, 2.0);
            raycaster.set(rayOrigin, localDown);
            let hits = [];
            try { hits = raycaster.intersectObjects(driveGround, false); } catch { hits = []; }
            const groundHit = hits[0] || null;

            let targetNormal = tempVec2.copy(worldUp);
            let isMagnetized = false;

            if (groundHit && groundHit.distance < 4.0) {
                if (groundHit.object.name.includes('Tunnel')) {
                    isMagnetized = true; 
                    targetNormal.copy(groundHit.normal);
                    currentPosRef.current.copy(groundHit.point).addScaledVector(targetNormal, 0.5); 
                } else {
                    currentPosRef.current.copy(groundHit.point); 
                    currentPosRef.current.y += 0.5; 
                }
                velocity.current.y = 0; 
            } else {
                velocity.current.y -= 50 * dt; 
                currentPosRef.current.y += velocity.current.y * dt;
            }

            if (isMagnetized) {
                const dot = tempVec3.dot(targetNormal);
                tempVec3.subScaledVector(targetNormal, dot).normalize();
                if (tempVec3.lengthSq() < 0.001) tempVec3.set(0, 0, -1).applyQuaternion(currentQuatRef.current);
            } else {
                targetNormal.copy(worldUp);
                tempVec3.y = 0; 
                tempVec3.normalize();
            }

            vRight.crossVectors(tempVec3, targetNormal).normalize();
            vDir.crossVectors(targetNormal, vRight).normalize();
            
            tempVec1.copy(vDir).negate(); 
            rotMatrix.makeBasis(vRight, targetNormal, tempVec1);
            targetQuat.setFromRotationMatrix(rotMatrix);
            
            if (groundHit && groundHit.distance < 4.0) {
                currentQuatRef.current.slerp(targetQuat, 0.25); 
            } else {
                currentQuatRef.current.slerp(targetQuat, 0.05); 
            }

            localForward.set(0, 0, -1).applyQuaternion(currentQuatRef.current);
            tempVec3.copy(currentPosRef.current).addScaledVector(localUp, 0.5); 
            
            raycaster.set(tempVec3, localForward);
            let forwardHits = [];
            try { forwardHits = raycaster.intersectObjects(allMeshes, false); } catch { forwardHits = []; }
            
            // The bike must never wall itself: its own meshes (wheels,
            // body, invisible mount box, rider) sat inside the 2.5 m
            // forward ray and zeroed the speed every frame — forward
            // simply never worked. Exclude the whole bike subtree.
            const ownUuids = new Set();
            if (currentMeshRef.current) currentMeshRef.current.traverse((o) => ownUuids.add(o.uuid));
            const wallHit = forwardHits.find(h => {
                if (!h.object.isMesh || ownUuids.has(h.object.uuid)) return false;
                const objName = h.object.name || "";
                if (objName.startsWith('DRIVE_Tunnel')) return Math.abs(h.normal.dot(localUp)) < 0.6;
                return isWallHitName(objName);
            });

            if (wallHit && wallHit.distance < 2.5 && velocity.current.z > 0) velocity.current.z = 0; 

            const portalHit = forwardHits.find(h => h.object.isMesh && h.object.name.startsWith('PORTAL_'));
            if (portalHit && portalHit.distance < 3.0) {
                if (portalHit.object.name === 'PORTAL_Respawn') {
                    if (currentPosRef.current.y < -500) {
                        currentPosRef.current.set(0, -478.3, 0); 
                    } else {
                        currentPosRef.current.set(150, -548.3, 0); 
                    }
                } else if (portalHit.object.name === 'PORTAL_WarpB') {
                    if (currentPosRef.current.y < -500) {
                        currentPosRef.current.set(200, -478.3, 10); 
                    } else {
                        currentPosRef.current.set(200, -548.3, 10); 
                    }
                }
            }

            currentPosRef.current.addScaledVector(localForward, velocity.current.z * dt);
            // Tunnel capture: approach/mount position picks the
            // surface — centre lane inside, shell outside.
            if (!tunnelRef.current && velocity.current.z > 1.5 && Date.now() > tunnelCooldownRef.current) {
                const cap = tunnelCapture(
                    [currentPosRef.current.x, currentPosRef.current.y, currentPosRef.current.z],
                    [localForward.x, localForward.y, localForward.z]);
                if (cap && ((cap.tunnel === 'underworld') === isUnder)) {
                    tunnelRef.current = { ...cap, speed: Math.max(12, velocity.current.z), lateral: cap.lateral || 0 };
                    if (onTunnelMode) onTunnelMode(cap.mode);
                }
            }
    
            if (currentFloor === 0 && !isUnder) applySkyscraperCollision({ position: currentPosRef.current });
    
            if (currentMeshRef.current) {
                currentMeshRef.current.position.copy(currentPosRef.current);
                currentMeshRef.current.quaternion.copy(currentQuatRef.current);
                currentMeshRef.current.scale.setScalar(currentScaleRef.current);
            }

            // 🚀 DRIVING EMBODIMENT: the picked character holds
            // the 'drive' pose on the bike — its host is mounted
            // inside the active Lightcycle (see the rider swap).
            if (selfHandleNow && selfHandleNow.isReady()) {
                selfHandleNow.update('drive', dt, state.clock.elapsedTime, {});
            }

            const speedFactor = Math.min(1, Math.abs(velocity.current.z) / BIKE_MAX_SPEED);
            const dynamicZOffset = -7 - (speedFactor * 4);
            const dynamicYOffset = 2.4 + (speedFactor * 1.2);

            tempVec1.copy(localForward).multiplyScalar(dynamicZOffset * currentScaleRef.current);
            camOffset.copy(localUp).multiplyScalar(dynamicYOffset * currentScaleRef.current).add(tempVec1);
            targetCamPos.copy(currentPosRef.current).add(camOffset);
            
            camera.position.lerp(targetCamPos, 1 - Math.exp(-6 * dt));
            tempVec1.copy(localForward).multiplyScalar(10);
            lookTarget.copy(currentPosRef.current).add(tempVec1);
            camera.up.lerp(localUp, 0.2); 
            camera.lookAt(lookTarget);
            // Driving look-aside: a drag-look offsets the driving
            // camera from straight-forward; on release it eases
            // back to forward (camera rules: driving sits centred
            // down the nose).
            if (lookRecenterRef.current) {
                const eased = recenterLookOffset(driveLookTargetRef.current, dt);
                driveLookTargetRef.current = eased;
                if (Math.abs(eased.yaw) < 0.005 && Math.abs(eased.pitch) < 0.005) {
                    driveLookTargetRef.current = { yaw: 0, pitch: 0 };
                    lookRecenterRef.current = false;
                }
            }
            driveLookCurrentRef.current = dampDragLook(driveLookCurrentRef.current, driveLookTargetRef.current, dt);
            camera.rotateY(driveLookCurrentRef.current.yaw);
            camera.rotateX(driveLookCurrentRef.current.pitch);

        } else if (animState === 'FREE_ROAM') {
            
            bikeScale.current = THREE.MathUtils.lerp(bikeScale.current, 1.0, 0.1);
            if (bikeRef.current) {
                bikeRef.current.scale.setScalar(bikeScale.current);
                bikeRef.current.position.copy(parkedPos.current);
                bikeRef.current.quaternion.copy(bikeQuat.current);
            }

            underworldBikeScale.current = THREE.MathUtils.lerp(underworldBikeScale.current, 1.0, 0.1);
            if (underworldBikeRef.current) {
                underworldBikeRef.current.scale.setScalar(underworldBikeScale.current);
                underworldBikeRef.current.position.copy(underworldParkedPos.current);
                underworldBikeRef.current.quaternion.copy(underworldBikeQuat.current);
            }

            if (wasDriving.current) {
                wasDriving.current = false;
                // The driving look-aside never survives a dismount.
                driveLookTargetRef.current = { yaw: 0, pitch: 0 };
                driveLookCurrentRef.current = { yaw: 0, pitch: 0 };
                const pRef = activeBike.current === 'underworld' ? underworldParkedPos : parkedPos;
                const qRef = activeBike.current === 'underworld' ? underworldBikeQuat : bikeQuat;
                
                tempEuler.setFromQuaternion(qRef.current, 'YXZ');
                headingRef.current = tempEuler.y;
                lookOffsetTargetRef.current = { yaw: 0, pitch: 0 };
                lookOffsetCurrentRef.current = { yaw: 0, pitch: 0 };
                currentEuler.current.set(0, tempEuler.y, 0, 'YXZ');
                targetEuler.current.copy(currentEuler.current);

                let targetNormalY = isGhostMode ? -548.3 : ((pRef.current.y > -200) ? 1.7 : -478.3);
                
                playerPos.current.set(pRef.current.x, targetNormalY, pRef.current.z);
            }

            // Walking law: heading turns smoothly to movement,
            // camera auto-adjusts behind heading; stick down is
            // the user's setting (turn-run default / backpedal).
            const walked = walkStep(
                { heading: headingRef.current, ...walkAnchorRef.current }, joy, dt, backMode
            );
            headingRef.current = walked.heading;
            walkAnchorRef.current = { anchorHeading: walked.anchorHeading, anchorRel: walked.anchorRel };
            walkModeRef.current = walked.mode;
            const blend = 1 - Math.exp(-10 * dt);
            walkVelRef.current.x += (walked.vx - walkVelRef.current.x) * blend;
            walkVelRef.current.z += (walked.vz - walkVelRef.current.z) * blend;
            playerPos.current.x += walkVelRef.current.x * dt;
            playerPos.current.z += walkVelRef.current.z * dt;
            currentEuler.current.y = headingRef.current + lookOffsetCurrentRef.current.yaw;
            currentEuler.current.x = lookOffsetCurrentRef.current.pitch;

            if (currentFloor === 0) {
                // ENDLESS (Wave 4, Nov 18, 2026): the old ±1950 box clamp
                // is gone — the walker roams on while the exterior ground
                // streams (see Exterior.jsx). Interiors (below) keep
                // their strict bounds exactly as-is.
                const step = Math.floor(Date.now() / 60000);
                const spots = [[3, -2], [-5, 4], [2, 4], [-3, -4], [4, -4]];
                const rX = spots[step % spots.length][0] * 100;
                const rZ = spots[step % spots.length][1] * 100;

                if (playerPos.current.y < -500) {
                    tempVec2.set(150, -548.3, 0); 
                    if (playerPos.current.distanceToSquared(tempVec2) < 64) playerPos.current.set(0, -478.3, 0); 
                    
                    tempVec2.set(200, -548.3, 0); 
                    if (playerPos.current.distanceToSquared(tempVec2) < 64) playerPos.current.set(200, -478.3, 10); 
                } else {
                    tempVec2.set(rX, -478.3, rZ); 
                    if (playerPos.current.distanceToSquared(tempVec2) < 64) playerPos.current.set(150, -548.3, 10); 
                    
                    tempVec2.set(200, -478.3, 0); 
                    if (playerPos.current.distanceToSquared(tempVec2) < 64) playerPos.current.set(200, -548.3, 10); 
                }

                let targetNormalY = isGhostMode ? -548.3 : ((playerPos.current.y > -200) ? 1.7 : -478.3);
                // Ground safety (fe8b footage: black fall/flip):
                // portal-scale height changes are teleports, snap
                // instead of lerping 480 m through the void;
                // small ramp steps ease dt-based. Below the
                // underworld floor, respawn safe at the plaza.
                if (playerPos.current.y < -560) {
                    playerPos.current.set(0, -478.3, 148);
                    headingRef.current = 0;
                    walkVelRef.current.x = 0; walkVelRef.current.z = 0;
                } else if (Math.abs(playerPos.current.y - targetNormalY) > 40) {
                    playerPos.current.y = targetNormalY;
                } else {
                    playerPos.current.y += (targetNormalY - playerPos.current.y) * (1 - Math.exp(-10 * dt));
                }
                
                if (!isGhostMode && !inMilesRoom) applySkyscraperCollision({ position: playerPos.current });

                // Walk-on tower entry: stepping onto the
                // ASCENSION ring on the city floor (0, -4.5)
                // enters Floor 1 — entry was tap-only before,
                // with the ENTER TOWER sign up at cloud level.
                if (!isGhostMode && playerPos.current.y < -200) {
                    const aX = playerPos.current.x - 0;
                    const aZ = playerPos.current.z - (-4.5);
                    if (aX * aX + aZ * aZ < 16) setCurrentFloor(1);
                }

                // FLOOR-DROP PORTAL (Dec 2, 2026): the ring in the
                // cloud floor just ahead of the Descension column
                // drops the walker to the city floor below. A
                // teleport, never a fall — no damage path runs.
                if (!isGhostMode && playerPos.current.y > -200) {
                    const dX = playerPos.current.x - SKY_DROP_PORTAL.x;
                    const dZ = playerPos.current.z - SKY_DROP_PORTAL.z;
                    if (dX * dX + dZ * dZ < SKY_DROP_PORTAL.r * SKY_DROP_PORTAL.r) {
                        playerPos.current.set(SKY_DROP_PORTAL.x, -478.3, SKY_DROP_PORTAL.z);
                    }
                }
            } else {
                // Strict bounds for internal rooms
                playerPos.current.x = Math.max(-28, Math.min(28, playerPos.current.x));
                playerPos.current.z = Math.max(-28, Math.min(28, playerPos.current.z));
                playerPos.current.y = 0; 
            }

            // 🚀 ANIMATE THE AVATAR
            playerEuler.current.y = headingRef.current;

            if (avatarWalkingRef.current) {
                avatarWalkingRef.current.position.copy(playerPos.current);
                avatarWalkingRef.current.position.y += hopRef.current.y;
                tempEuler.set(0, playerEuler.current.y, 0, 'YXZ');
                targetQuat.setFromEuler(tempEuler);
                avatarWalkingRef.current.quaternion.slerp(targetQuat, 0.2);
            }

            // 🚀 WAVE 2: the embodied self lives inside the avatar
            // group (it inherits this position + facing). The
            // capsule is the native body: visible until the model
            // is ready, back instantly if the pick clears or the
            // load failed.
            const selfHandle = embRef.current.handleFor('self');
            if (nativeAvatarRef.current) {
                nativeAvatarRef.current.visible = !(selfHandle && selfHandle.isReady());
            }
            if (selfHandle && selfHandle.isReady()) {
                const selfMoving = Math.hypot(walkVelRef.current.x, walkVelRef.current.z) > 0.35;
                selfHandle.update(selfMoving ? 'walk' : 'idle', dt, state.clock.elapsedTime, { moveDir: walkModeRef.current === 'backpedal' ? -1 : 1 });
            }

            // Companions JOIN formation: side/back slots, never
            // stacked in camera (Earth 2 formation law).
            if (companionGroupRef.current) {
                const groundY = currentFloor === 0 ? playerPos.current.y - 1.6 : 0;
                companions.forEach((item, i) => {
                    const mesh = companionMeshesRef.current[item.uid];
                    if (!mesh) return;
                    const species = item.meta && item.meta.species;
                    const entry = species ? EARTH2_MODEL_BY_SLUG.get(species) : null;
                    const len = companionRenderLengthM(1, entry ? entry.scaleM : 2, species);
                    const target = companionFormationTarget(i, len, playerPos.current.x, playerPos.current.z, headingRef.current);
                    mesh.position.x += (target.x - mesh.position.x) * (1 - Math.exp(-3 * dt));
                    mesh.position.z += (target.z - mesh.position.z) * (1 - Math.exp(-3 * dt));
                    mesh.position.y = groundY + Math.abs(Math.sin(state.clock.elapsedTime * 4 + i)) * 0.05;
                    mesh.rotation.y = headingRef.current;
                });
            }

            // 🚀 SMOOTH 3RD PERSON CAMERA TRAILING
            // The DRIVING branch banks camera.up with the bike;
            // free roam always looks level, whatever came before.
            camera.up.set(0, 1, 0);
            camera.quaternion.setFromEuler(currentEuler.current);
            tempVec3.set(0, 1.4 + hopRef.current.y, 3.5); // 1.4m high, 3.5m back
            tempVec3.applyEuler(currentEuler.current);
            targetCamPos.copy(playerPos.current).add(tempVec3);
            // Teleport-scale jumps snap the camera behind the
            // walker; lerping across them flips through geometry.
            if (camera.position.distanceToSquared(targetCamPos) > 900) {
                camera.position.copy(targetCamPos);
            } else {
                camera.position.lerp(targetCamPos, 1 - Math.exp(-8 * dt));
            }
            // Camera never below the walker's ground plane.
            const camFloorY = (currentFloor === 0 ? playerPos.current.y : 0) + 0.4;
            if (camera.position.y < camFloorY) camera.position.y = camFloorY;
            if (currentFloor === 0 && !isGhostMode) applySkyscraperCollision(camera);
        }

    });

    // Companion models: load each joined dino GLB once, scale
    // to companion render length, fallback capsule while loading.
    const [companionObjects, setCompanionObjects] = useState({});
    useEffect(() => {
        let cancelled = false;
        companions.forEach((item) => {
            if (companionObjects[item.uid]) return;
            const species = item.meta && item.meta.species;
            const entry = species ? EARTH2_MODEL_BY_SLUG.get(species) : null;
            if (!entry || !entry.file) return;
            import('three/examples/jsm/loaders/GLTFLoader.js').then(({ GLTFLoader }) => {
                new GLTFLoader().load(entry.file, (gltf) => {
                    if (cancelled) return;
                    const obj = gltf.scene;
                    const box = new THREE.Box3().setFromObject(obj);
                    const size = new THREE.Vector3(); box.getSize(size);
                    const len = companionRenderLengthM(1, entry.scaleM, species);
                    const scale = len / Math.max(size.x, size.z, 0.001);
                    obj.scale.setScalar(scale);
                    obj.position.y = -box.min.y * scale;
                    setCompanionObjects((prev) => prev[item.uid] ? prev : { ...prev, [item.uid]: obj });
                }, undefined, () => {});
            }).catch(() => {});
        });
        return () => { cancelled = true; };
    }, [companions]); // eslint-disable-line react-hooks/exhaustive-deps

    // Floor-drop portal: the tap targets in the Exterior and the
    // walk-on trigger above share this one drop — teleport to the
    // city floor below the ring, facing kept, no damage, ever.
    const dropToCity = () => {
        playerPos.current.set(SKY_DROP_PORTAL.x, -478.3, SKY_DROP_PORTAL.z);
    };

    return (
        <>
            <ambientLight intensity={0.85} />
            <hemisphereLight skyColor="#1a2b4a" groundColor="#050508" intensity={0.5} />
            <SkyCycle />
            <fog attach="fog" args={[fogColor, 10, fogFar]} />
            
            {!isMobile && <EffectComposer><Bloom luminanceThreshold={0.4} luminanceSmoothing={0.9} intensity={0.15} /></EffectComposer>}
            
            <Elevator currentFloor={currentFloor} animState={animState} setAnimState={setAnimState} isMobile={isMobile} />
            
            <group ref={playerGroupRef} />

            {currentFloor === 0 && (
                <>
                    <Exterior 
                        currentFloor={currentFloor} setCurrentFloor={setCurrentFloor} 
                        animState={animState} setAnimState={setAnimState} 
                        setActivePlot={setActivePlot} inMilesRoom={inMilesRoom} 
                        setInMilesRoom={setInMilesRoom} setShowMilesModal={setShowMilesModal}
                        isGhostMode={isGhostMode} isDead={isDead} setShowRestrictedModal={setShowRestrictedModal}
                        onDropToCity={dropToCity} 
                    />

                    <Lightcycle 
                        bikeRef={bikeRef} color="#00ffff" animState={animState} 
                        riderHost={selfHost} riderReady={selfReady}
                        riderFallbackGeo={avatarGeo} riderFallbackMat={avatarMat}
                        isActive={activeBike.current === 'surface'}
                        onMount={(e) => {
                            e.stopPropagation();
                            if (animState === 'FREE_ROAM') {
                                activeBike.current = 'surface';
                                setAnimState('DRIVING');
                                tempEuler.setFromQuaternion(bikeQuat.current, 'YXZ');
                                bikeSteer.current = tempEuler.y;
                                velocity.current.set(0, 0, 0);
                                camera.position.set(
                                    parkedPos.current.x + Math.sin(tempEuler.y) * 7,
                                    parkedPos.current.y + 2.4,
                                    parkedPos.current.z + Math.cos(tempEuler.y) * 7
                                );
                            }
                        }} 
                    />

                    {(isGhostMode || activeBike.current === 'underworld') && (
                        <Lightcycle 
                            bikeRef={underworldBikeRef} color="#ff0000" animState={animState} 
                            riderHost={selfHost} riderReady={selfReady}
                        riderFallbackGeo={avatarGeo} riderFallbackMat={avatarMat}
                            isActive={activeBike.current === 'underworld'}
                            onMount={(e) => {
                                e.stopPropagation();
                                if (animState === 'FREE_ROAM') {
                                    activeBike.current = 'underworld';
                                    setAnimState('DRIVING');
                                    tempEuler.setFromQuaternion(underworldBikeQuat.current, 'YXZ');
                                    bikeSteer.current = tempEuler.y;
                                    velocity.current.set(0, 0, 0);
                                    camera.position.set(
                                        underworldParkedPos.current.x + Math.sin(tempEuler.y) * 7,
                                        underworldParkedPos.current.y + 2.4,
                                        underworldParkedPos.current.z + Math.cos(tempEuler.y) * 7
                                    );
                                }
                            }} 
                        />
                    )}
                    
                    <GuidanceArrow />
                </>
            )}

            {/* 🚀 THE THIRD PERSON AVATAR — the wireframe capsule is
                the native body (Deadpool is gone); the Wave 2
                embodiment host stands inside the same group and
                takes over when ready */}
            {!isDead && animState === 'FREE_ROAM' && (
                <group ref={avatarWalkingRef}>
                     <pointLight position={[0, 1.7, 0]} color="#9fd8ff" intensity={1.1} distance={6} />
                     <group ref={nativeAvatarRef}>
                         <mesh geometry={avatarGeo} material={avatarMat} position={[0, 1, 0]} />
                     </group>
                     <primitive object={selfHost} />
                </group>
            )}
            
            <group ref={companionGroupRef}>
                {companions.map((item) => (
                    <group key={item.uid} ref={(el) => { if (el) companionMeshesRef.current[item.uid] = el; }}>
                        {companionObjects[item.uid]
                            ? <primitive object={companionObjects[item.uid]} />
                            : <mesh position={[0, 0.6, 0]}><capsuleGeometry args={[0.3, 0.8, 4, 8]} /><meshStandardMaterial color="#7ee787" emissive="#1d5c2e" emissiveIntensity={0.4} /></mesh>}
                    </group>
                ))}
            </group>
            <FloorLoader currentFloor={currentFloor} setCurrentFloor={setCurrentFloor} isMobile={isMobile} />
            {isMapOpen && currentFloor === 0 && <MiniMap onClose={() => setIsMapOpen(false)} />}
        </>
    );
}
