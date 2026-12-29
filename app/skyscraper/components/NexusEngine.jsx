'use client';
import { useRef, useEffect, useMemo, useState, memo } from 'react';
import CharacterDroneSwarm from '@/components/drones/CharacterDroneSwarm'; // drones follow the character in world (Dec 23 2026)
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { Html, Sparkles, useVideoTexture } from '@react-three/drei';

import Exterior from './Exterior';
import SignText from './SignText';
import {
    TOWER_DROP_PORTAL, TOWER_DROP_LANDING, TOWER_DOOR_PORTAL,
    dropPortalOnFloor, insidePortal, createPortalTrigger, stepPortalTrigger,
} from '@/lib/skyscraper/tower-drop-portal';
import Elevator from './Elevator';
import LightningDoor from './LightningDoor'; // Dec 28 lightning door, exit inside
import { LIGHTNING_DOOR, lightningSensorFire, lightningDoorDist, EXIT_DOOR_FRAME, insideFrontDoorReach, insideExitDoorReach } from '@/lib/skyscraper/lightning-door';
import AdPanel from './AdPanel';
import FloorLoader from './FloorLoader';
import SkyCycle from './SkyCycle';
import MiniMap from './MiniMap';
import GuidanceArrow from './GuidanceArrow';
// Camera + lightcycle round (Dec 2, 2026): the shared drag-look
// step (full swipe = 180 degrees, 20/s finger tracking, 0.8/s
// ease-back) replaces the bespoke document touch/mouse look.
import { dragLookStep, dampDragLook, recenterLookOffset } from '@/lib/world/controls-core';
import { useGrappleHost } from '@/components/world/useGrappleHost';
import { ChainFx } from '@/components/chain/ChainFx';
// STABLE CAMERA LAW (Dec 21): user-owned persistent look, camera-
// relative movement, 1st/3rd + Enyo ADS — kills ricochet spin.
import { createCameraState, dragCamera, dampCamera, cameraRelativeMove, turnHeadingToward, cameraPose, deoverlapLabels, seedCameraLook, ADS_FOV } from '@/lib/world/camera-law';
// FACING LAW (Dec 22): measured GLB facing — model forward ==
// heading, backpack on the back, peers included. No exceptions.
import { modelYawOffset, peerHostYaw, BACKPACK_LOCAL, BACKPACK_PANEL, BACKPACK_PANEL_LOCAL, backpackStraighten, gaitLeanRotationX } from '@/lib/world/facing-law';
import { OMEGA_FLAG_VIDEO_SRC } from '@/lib/skyscraper/omega-flag';
import { staffCombatPose, axeCombatPose, saberDuelPose, bulletFxLaw, bulletPoint } from '@/lib/combat/conviction';
import { arrowFxLaw, arrowPoint, arrowOrientation } from '@/lib/combat/weapon-fire';
import { buildStaffOrbGroup, animateStaffOrbGroup, staffOrbWrap, staffOrbShotPoint } from '@/lib/combat/staff-orb';
import { flameCutsceneAt, hearthFor, flameOrbCentre } from '@/lib/skyscraper/eternal-flame-cutscene';
import { stickTargets, stepVelocity, steerYaw, isWallHitName, walkStep, WALK_SPEED, BACKPEDAL_FACTOR, stepJump, JUMP_VELOCITY, createJumpStreak, pressJumpStreak, landJumpStreak, jumpStreakBrokenByPause, chaseCameraOffset, stepJumpCameraFollow, cameraGroundFloorY, WALK_ACCEL, BIKE_ACCEL, BIKE_BRAKE, BIKE_MAX_SPEED } from '@/lib/skyscraper/movement';
import { SUPER_SPEED_RESPAWN_MS, superSpeedAuraFlow, superSpeedAuraPose, flashTrailLaw } from '@/lib/powerups/superspeed';
import { VITALS_TYPES, UPGRADE_DEFS, UPGRADE_DAILY_CAP, upgradeSpotAt, msToNextRotation } from '@/lib/vitals/vitals';
import { vitalsDamage } from '@/lib/vitals/bridge';
import { demogorgonStep, DEMOGORGON_HEIGHT_M, DEMOGORGON_STRIKE_DAMAGE } from '@/lib/combat/demogorgon-sentry';
import { elevatorScenePhase, ELEVATOR_STAND_POS, ELEVATOR_INSIDE_POS, ELEVATOR_SCENE_TIMEOUT_MS } from '@/lib/skyscraper/elevator';
import { stowPoseFor } from '@/lib/combat/martial-arts';
import { MARTIAL_TECHNIQUES } from '@/lib/combat/martial-moves';
import { applyProjectileWrap } from '@/lib/combat/projectile-wraps';
// Target lock (Merlin Dec 23 2026): while locked, the camera
// leans to the target at a capped rate and the character
// faces it — explicit user opt-in, never a recenter.
import { getCurrentLock, targetFrameFor, lockLook, dampLockLook, lockAimPoint } from '@/lib/combat/target-lock';
import { dualWieldPose, yodaStaffPose, isYoda } from '@/lib/combat/dual-wield';
import { attachWeaponToHand, handWorldPosition } from '@/lib/combat/weapon-grip';
import { isProjectileClass, recoilEnvelope, cylinderAxisQuaternion } from '@/lib/combat/weapon-fire';
import { swordOperatorPose } from '@/lib/combat/sword-operator';
import { tameTripoMaterials } from '@/lib/characters/tame-materials';
import { freeHandChainOrigin } from '@/lib/ghost-rider/chain';
import { hallPortals } from '@/lib/skyscraper/tower-halls';
import { companionFormationTarget, companionRenderLengthM, companionKeepOutM, babyModelPath, canonicalCompanionSpecies } from '@/lib/earth2/breeding';
import { EARTH2_MODEL_BY_SLUG } from '@/lib/earth2/models';
import { tunnelCapture, tunnelCaptureAllowed, tunnelFrame, tunnelStep } from '@/lib/skyscraper/tunnel';
import { tunnelDeckGroundY, collisionAppliesAtY, walkGroundY, tunnelEscapePoint, tunnelNearShell, stepStuckDetector, tunnelCameraClamp } from '@/lib/skyscraper/ramp';
import { plazaGroundYAt, plazaPlotGroundY } from '@/lib/skyscraper/plaza-ground';
import { stepPlantedY } from '@/lib/world/ground-plant';
import { elevatorRideMs, elevatorArrivalPose, towerSpawnPose, TOWER_SPAWN, LOBBY_SPAWN, pullFactor, PULL_TIMEOUT_MS } from '@/lib/skyscraper/elevator';
import { gaitPose, isHeavyCharacter, turnSpeedFactor } from '@/lib/skyscraper/gait';
import {
    createDragonSentinels, activateDragonSentinels, recallDragonSentinels,
    stepDragonSentinel, dragonPose,
} from '@/lib/sentinels/dragon-sentinels';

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

// Menu camera stays BEHIND the character inside the elevator
// (backpack visible, Merlin Dec 20 night) — never first-person.
const PULL_IN_POS = new THREE.Vector3(0, 1.9, 5.4);
// Super Speed orb spots: underground riding area, rotating on
// the same minute-step logic as the level portals below.
export const SUPER_SPEED_SPOTS = [[12, -547.2, 30], [-18, -547.2, 45], [25, -547.2, -10], [-30, -547.2, -25], [0, -547.2, 70]];
export function superSpeedSpotAt(now = Date.now()) {
    return SUPER_SPEED_SPOTS[Math.floor(now / 60000) % SUPER_SPEED_SPOTS.length];
}
const PULL_IN_QUAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0, 'YXZ'));
const VALID_LOOK_STATES = ['FREE_ROAM', 'ELEVATOR_MOVING', 'DRIVING'];
// Companion species aliases -> Earth 2 GLB registry slugs, so
// 't-rex'/'raptor' companions load their ACTUAL models instead
// of sitting in the loading fallback forever.
const SPECIES_ALIASES = {
    't-rex': 'tyrannosaurus-rex', trex: 'tyrannosaurus-rex', tyrannosaurus: 'tyrannosaurus-rex',
    raptor: 'velociraptor', 'swift-raptor': 'velociraptor', 'claw-raptor': 'velociraptor', 'fang-raptor': 'velociraptor',
};
export function companionModelEntry(species) {
    if (!species) return null;
    const key = String(species).toLowerCase().trim().replace(/\s+/g, '-');
    return EARTH2_MODEL_BY_SLUG.get(SPECIES_ALIASES[key] || key) || null;
}

const applySkyscraperCollision = (objOrCamera) => {
    // Underground the tower box must never block ramp/riding
    // area/camera (red-wedge block, Merlin Dec 21).
    if (!collisionAppliesAtY(objOrCamera.position.y)) return;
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

// Super Speed orb wrap — OUR OWN graphics (Merlin Dec 21: cut
// the other Muse): procedural canvas, lightning streaks +
// SUPER SPEED letters, mirrored every edge (MirroredRepeat
// both axes), emissive so it glows and reads at distance.
let _superSpeedTex = null;
function superSpeedTexture() {
    if (_superSpeedTex) return _superSpeedTex;
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 1024, 512);
    grad.addColorStop(0, '#2a1500'); grad.addColorStop(0.5, '#7a3c00'); grad.addColorStop(1, '#2a1500');
    g.fillStyle = grad; g.fillRect(0, 0, 1024, 512);
    // speed streaks
    for (let i = 0; i < 90; i++) {
        const y = (i * 53) % 512, len = 90 + ((i * 37) % 260), x = (i * 211) % 1024;
        g.strokeStyle = i % 3 ? 'rgba(255,214,106,0.55)' : 'rgba(255,255,255,0.8)';
        g.lineWidth = i % 5 === 0 ? 5 : 2;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y - 14); g.stroke();
    }
    // lightning bolts
    const bolt = (x, y, sc) => {
        g.fillStyle = '#fff3c4';
        g.beginPath();
        g.moveTo(x, y); g.lineTo(x + 34 * sc, y); g.lineTo(x + 14 * sc, y + 44 * sc);
        g.lineTo(x + 40 * sc, y + 44 * sc); g.lineTo(x - 6 * sc, y + 110 * sc);
        g.lineTo(x + 6 * sc, y + 58 * sc); g.lineTo(x - 18 * sc, y + 58 * sc);
        g.closePath(); g.fill();
    };
    bolt(120, 60, 1); bolt(640, 300, 1); bolt(880, 40, 0.8); bolt(360, 330, 0.8);
    // letters, two rows so they read from any side
    g.textAlign = 'center';
    g.font = '900 92px Arial, sans-serif';
    g.shadowColor = '#ffb300'; g.shadowBlur = 26;
    g.fillStyle = '#ffd76a';
    g.fillText('SUPER SPEED', 512, 215);
    g.fillText('SUPER SPEED', 512, 470);
    g.shadowBlur = 0;
    g.fillStyle = '#ffffff';
    g.font = '900 40px Arial, sans-serif';
    g.fillText('20x', 512, 285);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    _superSpeedTex = tex;
    return tex;
}


// Upgrade orb wraps — OUR OWN graphics (same law as Super
// Speed): one distinct procedural canvas per powerful type,
// glyph + letters, mirrored every edge (MirroredRepeat both
// axes), emissive so each orb glows and reads at distance.
const _upgradeTex = {};
function upgradeTexture(type) {
    if (_upgradeTex[type]) return _upgradeTex[type];
    if (typeof document === 'undefined') return null;
    const def = UPGRADE_DEFS[type];
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 1024, 512);
    grad.addColorStop(0, def.dark); grad.addColorStop(0.5, def.color); grad.addColorStop(1, def.dark);
    g.fillStyle = grad; g.fillRect(0, 0, 1024, 512);
    // distinct pattern per type
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 26; i++) {
        const x = (i * 173) % 1024, y = (i * 97) % 512;
        if (type === 'health') { // crosses
            g.fillRect(x - 4, y - 16, 8, 32); g.fillRect(x - 16, y - 4, 32, 8);
        } else if (type === 'shield') { // hex rings
            g.lineWidth = 4; g.beginPath();
            for (let k = 0; k < 6; k++) {
                const a = (k / 6) * Math.PI * 2;
                const px = x + Math.cos(a) * 22, py = y + Math.sin(a) * 22;
                if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
            }
            g.closePath(); g.stroke();
        } else if (type === 'stamina') { // bolts
            g.beginPath();
            g.moveTo(x, y - 24); g.lineTo(x + 14, y - 24); g.lineTo(x + 4, y);
            g.lineTo(x + 16, y); g.lineTo(x - 8, y + 30); g.lineTo(x - 2, y + 4);
            g.lineTo(x - 14, y + 4); g.closePath(); g.fill();
        } else { // attack slashes
            g.lineWidth = 7; g.beginPath();
            g.moveTo(x - 18, y + 18); g.lineTo(x + 18, y - 18);
            g.moveTo(x - 4, y + 20); g.lineTo(x + 26, y - 12);
            g.stroke();
        }
    }
    // glyph + letters, two rows so they read from any side
    g.textAlign = 'center';
    g.shadowColor = def.color; g.shadowBlur = 26;
    g.fillStyle = '#ffffff';
    g.font = '900 110px Arial, sans-serif';
    g.fillText(def.glyph, 512, 150);
    g.font = '900 84px Arial, sans-serif';
    g.fillText(def.label, 512, 255);
    g.fillText(def.label, 512, 470);
    g.shadowBlur = 0;
    g.font = '900 38px Arial, sans-serif';
    g.fillText('PERMANENT UP', 512, 320);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    _upgradeTex[type] = tex;
    return tex;
}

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
            <Html fullscreen zIndexRange={[90, 0]} style={{ pointerEvents: 'none' }}>
                {/* MOUNT is a plain circle orb (orb law) in a FIXED
                    HUD slot (lib/world/hud-layout.js mountRect) —
                    Merlin Dec 28 footage: the world-projected orb
                    parked on the CHARACTER orb + name label at
                    spawn. Portrait: left edge above NEXUS;
                    landscape: bottom row right of the joystick.
                    Same tap target, same onMount. */}
                <div role="button" aria-label="Mount the lightcycle" onPointerDown={onMount} style={{ position: 'absolute', left: 'clamp(14px, calc(100vw - 549px), 118px)', bottom: 'clamp(10px, calc(100dvh - 432px), 208px)', width: '56px', height: '56px', borderRadius: '50%', border: `2px solid ${color}`, backgroundImage: 'url(/images/shadow-realm/ui/tron-mount.webp)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundColor: 'rgba(0,0,0,0.55)', boxShadow: `0 0 10px ${color}66`, pointerEvents: 'auto', cursor: 'pointer', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: '6px', boxSizing: 'border-box' }}>
                    <span style={{ color: '#fff', fontSize: '9px', fontWeight: 'bold', letterSpacing: '1px', textShadow: '1px 1px 0 #000' }}>MOUNT</span>
                </div>
            </Html>
        )}
    </group>
));
Lightcycle.displayName = 'Lightcycle';

// Thanos snap dust (Merlin Dec 20 night): a snapped character
// dissolves into drifting ash — points seeded through a
// humanoid volume, rising and fading over ~2.6 s.
function DustBurst({ pos, at }) {
    const pointsRef = useRef();
    const matRef = useRef();
    const { geometry, velocities } = useMemo(() => {
        const N = 90;
        const positions = new Float32Array(N * 3);
        const velocities = new Float32Array(N * 3);
        let a = (Number(at) || 1) >>> 0;
        const rand = () => {
            a |= 0; a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        for (let i = 0; i < N; i++) {
            const h = rand() * 1.9; // through the body, feet to head
            const r = 0.42 * (1 - h / 2.6);
            const th = rand() * Math.PI * 2;
            positions[i * 3] = Math.cos(th) * r * rand();
            positions[i * 3 + 1] = h;
            positions[i * 3 + 2] = Math.sin(th) * r * rand();
            velocities[i * 3] = (rand() - 0.5) * 0.55 + 0.35; // drift away
            velocities[i * 3 + 1] = 0.25 + rand() * 0.5; // ash rises
            velocities[i * 3 + 2] = (rand() - 0.5) * 0.55;
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        return { geometry, velocities };
    }, [at]);
    useEffect(() => () => geometry.dispose(), [geometry]);
    useFrame((_, dt) => {
        const age = (Date.now() - at) / 1000;
        if (matRef.current) matRef.current.opacity = Math.max(0, 0.95 * (1 - age / 2.6));
        const attr = geometry.getAttribute('position');
        if (!attr) return;
        const step = Math.min(dt, 0.05);
        for (let i = 0; i < attr.count; i++) {
            attr.array[i * 3] += velocities[i * 3] * step;
            attr.array[i * 3 + 1] += velocities[i * 3 + 1] * step;
            attr.array[i * 3 + 2] += velocities[i * 3 + 2] * step;
        }
        attr.needsUpdate = true;
    });
    return (
        <points ref={pointsRef} position={pos} geometry={geometry}>
            <pointsMaterial ref={matRef} color="#b8a88f" size={0.055} transparent opacity={0.95} depthWrite={false} />
        </points>
    );
}

// Sentinel dragon (Mordor guardian, ARES agent-run): actual
// dragon.glb / fell-beast.glb, perched idle on a plinth ring,
// name + agent plate above. Invulnerable — no HP bar, ever.
// Loading fallback is a dark silhouette, never a placeholder bean.
function SentinelDragon({ spec, groupRef }) {
    const [obj, setObj] = useState(null);
    useEffect(() => {
        let cancelled = false;
        // MeshoptDecoder is REQUIRED: the Mordor GLBs ship
        // EXT_meshopt_compression + KHR_mesh_quantization (house
        // pattern app/middle-earth/characters.js). Without it the
        // load fails silently and only the silhouette capsule
        // renders — Merlin Dec 21: "Sentinels are not dragons".
        Promise.all([
            import('three/examples/jsm/loaders/GLTFLoader.js'),
            import('three/examples/jsm/libs/meshopt_decoder.module.js'),
        ]).then(([{ GLTFLoader }, { MeshoptDecoder }]) => {
            const loader = new GLTFLoader();
            loader.setMeshoptDecoder(MeshoptDecoder);
            loader.load(spec.model, (gltf) => {
                if (cancelled) return;
                const scene = gltf.scene;
                const box = new THREE.Box3().setFromObject(scene);
                const size = new THREE.Vector3(); box.getSize(size);
                const len = 3.4; // metres before group scale
                const s = len / Math.max(size.x, size.z, 0.001);
                scene.scale.setScalar(s);
                scene.position.y = -box.min.y * s;
                scene.traverse((o) => {
                    if (o.isMesh && o.material) {
                        o.material = o.material.clone();
                        if ('emissive' in o.material) {
                            o.material.emissive = new THREE.Color('#3a0d04');
                            o.material.emissiveIntensity = 0.95;
                        }
                    }
                });
                setObj(scene);
            }, undefined, () => {});
        }).catch(() => {});
        return () => { cancelled = true; };
    }, [spec.model]);
    return (
        <group ref={groupRef} position={spec.perch} rotation={[0, spec.perchYaw, 0]} scale={spec.scale}>
            {obj
                ? <primitive object={obj} />
                : <mesh position={[0, 1.1, 0]}>
                    <capsuleGeometry args={[0.55, 1.6, 4, 8]} />
                    <meshBasicMaterial color="#140a06" transparent opacity={0.35} depthWrite={false} />
                  </mesh>}
            {/* No base/plinth ring (Merlin Dec 26 2026): Sentinels
                stand on the ground itself. Ember light stays. */}
            <pointLight position={[0, 1.6, 0]} color="#ff6a2a" intensity={3.4} distance={22} />
            {/* Label lift staggered per dragon (roster labelLift)
                so the three SENTINEL plates never stack on each
                other or the MOUNT orb in the spawn frame. */}
            <Html position={[0, spec.labelLift || 3.1, 0]} center distanceFactor={16} zIndexRange={[80, 0]}>
                <div style={{ pointerEvents: 'none', textAlign: 'center', whiteSpace: 'nowrap' }}>
                    <div style={{ color: '#ffb37a', fontSize: 10, fontWeight: 900, letterSpacing: 2, textShadow: '0 0 8px #000' }}>
                        {spec.name.toUpperCase()} · SENTINEL
                    </div>
                    <div style={{ color: '#ff8a5c', fontSize: 7, fontWeight: 700, letterSpacing: 1, textShadow: '0 0 6px #000' }}>
                        {spec.agentLabel}
                    </div>
                </div>
            </Html>
        </group>
    );
}

// Shaped weapon models (Merlin Dec 21: the stowed/drawn weapon
// was a white/gold slab). One variant per weapon class, toggled
// by name in the frame loop from combatVisualRef.weaponClass.
// Blade = tapered steel + guard + grip + pommel; firearm =
// receiver + barrel + magazine + grip; bow = arc + string;
// blunt = haft + head; saber = hilt + energy blade; native =
// blaster body + emitter. No plain box slab anywhere.
function WeaponModel({ drawn = false }) {
    const steel = drawn ? '#e8f6ff' : '#cfd8e3';
    const glow = drawn ? 0.55 : 0.12;
    return (
        <>
            <group name="blade" position={[0, 0.17, 0]}>
                <mesh position={[0, 0.32, 0]}><boxGeometry args={[0.035, 0.72, 0.09]} /><meshStandardMaterial color={steel} emissive="#7dd3fc" emissiveIntensity={glow} metalness={0.85} roughness={0.25} /></mesh>
                <mesh position={[0, 0.72, 0]} rotation={[0, 0, 0]}><coneGeometry args={[0.045, 0.16, 4]} /><meshStandardMaterial color={steel} metalness={0.85} roughness={0.25} /></mesh>
                <mesh position={[0, -0.06, 0]}><boxGeometry args={[0.05, 0.045, 0.24]} /><meshStandardMaterial color="#d8b25c" metalness={0.8} roughness={0.3} /></mesh>
                <mesh position={[0, -0.17, 0]}><cylinderGeometry args={[0.032, 0.032, 0.18, 10]} /><meshStandardMaterial color="#2a1c10" roughness={0.8} /></mesh>
                <mesh position={[0, -0.29, 0]}><sphereGeometry args={[0.05, 12, 10]} /><meshStandardMaterial color="#d8b25c" metalness={0.8} roughness={0.3} /></mesh>
            </group>
            <group name="saber" position={[0, 0.12, 0]}>
                <mesh position={[0, 0.38, 0]}><cylinderGeometry args={[0.026, 0.026, 0.85, 12]} /><meshStandardMaterial color="#bfe9ff" emissive="#38bdf8" emissiveIntensity={drawn ? 1.6 : 0.5} /></mesh>
                <mesh position={[0, -0.12, 0]}><cylinderGeometry args={[0.04, 0.045, 0.24, 12]} /><meshStandardMaterial color="#9aa7b4" metalness={0.9} roughness={0.25} /></mesh>
                <mesh position={[0, -0.02, 0]}><cylinderGeometry args={[0.055, 0.055, 0.05, 12]} /><meshStandardMaterial color="#1c2733" metalness={0.7} roughness={0.35} /></mesh>
            </group>
            <group name="firearm" position={[0, 0.1, -0.18]}><group name="muzzle-tip" position={[0, 0.12, -0.53]} />
                <mesh position={[0, 0.08, 0]}><boxGeometry args={[0.07, 0.14, 0.52]} /><meshStandardMaterial color="#232b34" metalness={0.7} roughness={0.4} /></mesh>
                <mesh position={[0, 0.12, -0.38]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.028, 0.028, 0.3, 10]} /><meshStandardMaterial color="#39434e" metalness={0.8} roughness={0.3} /></mesh>
                <mesh position={[0, -0.08, -0.08]} rotation={[0.25, 0, 0]}><boxGeometry args={[0.055, 0.24, 0.09]} /><meshStandardMaterial color="#161c23" metalness={0.6} roughness={0.5} /></mesh>
                <mesh position={[0, -0.1, 0.18]} rotation={[0.5, 0, 0]}><boxGeometry args={[0.06, 0.22, 0.08]} /><meshStandardMaterial color="#2a1c10" roughness={0.8} /></mesh>
                <mesh position={[0, 0.2, -0.05]}><boxGeometry args={[0.03, 0.06, 0.2]} /><meshStandardMaterial color="#39434e" metalness={0.8} roughness={0.3} /></mesh>
            </group>
            <group name="native" position={[0, 0.12, -0.12]}><group name="muzzle-tip" position={[0, 0.08, -0.43]} />
                <mesh position={[0, 0.05, 0]}><boxGeometry args={[0.09, 0.16, 0.44]} /><meshStandardMaterial color="#2b3644" metalness={0.75} roughness={0.3} emissive="#0ea5e9" emissiveIntensity={0.25} /></mesh>
                <mesh position={[0, 0.08, -0.32]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.045, 0.06, 0.22, 12]} /><meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={drawn ? 1.4 : 0.5} /></mesh>
                <mesh position={[0, -0.12, 0.12]} rotation={[0.45, 0, 0]}><boxGeometry args={[0.07, 0.24, 0.09]} /><meshStandardMaterial color="#161c23" metalness={0.6} roughness={0.5} /></mesh>
            </group>
            {/* Bow (Dec 28 barrel/bow direction): limbs vertical,
                belly bulging FORWARD (-Z, where the arrow flies),
                string joining the limb tips behind the grip. Was
                bulging sideways (-X) with the string floating at
                x=+0.42, disconnected from both tips. */}
            <group name="bow" rotation={[0, -Math.PI / 2, 0]}><group name="muzzle-tip" position={[0, 0.02, -0.12]} />
                <mesh rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.42, 0.028, 8, 24, Math.PI]} /><meshStandardMaterial color="#5b3a1e" roughness={0.7} /></mesh>
                <mesh position={[0, 0, 0]}><cylinderGeometry args={[0.006, 0.006, 0.84, 6]} /><meshBasicMaterial color="#e8e2d0" /></mesh>
                {/* Nocked arrow on the string, tip forward (-X in
                    bow-local = -Z world after the group turn):
                    shaft + steel head + fletching, so a drawn bow
                    reads loaded before release (Dec 29). */}
                <group name="nocked-arrow" position={[0, 0.02, 0]}>
                    <mesh position={[-0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.008, 0.008, 0.72, 6]} /><meshStandardMaterial color="#8a5a2e" roughness={0.8} /></mesh>
                    <mesh position={[-0.49, 0, 0]} rotation={[0, 0, Math.PI / 2]}><coneGeometry args={[0.022, 0.1, 6]} /><meshStandardMaterial color="#cfd8e3" metalness={0.85} roughness={0.25} /></mesh>
                    <mesh position={[0.24, 0.035, 0]}><boxGeometry args={[0.14, 0.07, 0.006]} /><meshBasicMaterial color="#e8e2d0" side={2} /></mesh>
                    <mesh position={[0.24, 0, 0.035]} rotation={[Math.PI / 2, 0, 0]}><boxGeometry args={[0.14, 0.07, 0.006]} /><meshBasicMaterial color="#c0392b" side={2} /></mesh>
                </group>
            </group>
            <group name="staff">
                <mesh position={[0, 0, 0]}><cylinderGeometry args={[0.028, 0.034, 1.5, 10]} /><meshStandardMaterial color="#6b4a2a" roughness={0.85} /></mesh>
                {/* ELEMENTAL ORB (Merlin Dec 28 late): the staff
                    head seats the wizard's elemental orb — wrap
                    + living effect per element (lib/combat/
                    staff-orb), built into this slot by the frame
                    loop from cv.element. Claw prongs hold it;
                    no plain wood ball. */}
                <group name="staff-orb-slot" position={[0, 0.84, 0]} />
                {[0, 1, 2].map((i) => (
                    <mesh key={i} position={[Math.cos(i * 2.094) * 0.055, 0.76, Math.sin(i * 2.094) * 0.055]} rotation={[Math.sin(i * 2.094) * 0.5, 0, -Math.cos(i * 2.094) * 0.5]}>
                        <coneGeometry args={[0.016, 0.14, 6]} /><meshStandardMaterial color="#d8b25c" metalness={0.8} roughness={0.3} />
                    </mesh>
                ))}
                <mesh position={[0, -0.78, 0]}><cylinderGeometry args={[0.04, 0.045, 0.09, 10]} /><meshStandardMaterial color="#3a2a18" roughness={0.9} /></mesh>
                <mesh position={[0, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.038, 0.012, 8, 16]} /><meshStandardMaterial color="#d8b25c" metalness={0.8} roughness={0.3} /></mesh>
            </group>
            <group name="cane">
                <mesh position={[0, 0, 0]}><cylinderGeometry args={[0.024, 0.03, 1.05, 10]} /><meshStandardMaterial color="#4a3220" roughness={0.85} /></mesh>
                <mesh position={[0.07, 0.55, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.09, 0.024, 8, 16, Math.PI]} /><meshStandardMaterial color="#4a3220" roughness={0.85} /></mesh>
            </group>
            <group name="spear">
                <mesh position={[0, 0, 0]}><cylinderGeometry args={[0.026, 0.03, 1.7, 10]} /><meshStandardMaterial color="#5b3a1e" roughness={0.8} /></mesh>
                <mesh position={[0, 0.98, 0]}><coneGeometry args={[0.05, 0.28, 6]} /><meshStandardMaterial color={steel} metalness={0.85} roughness={0.25} /></mesh>
            </group>
            <group name="axe">
                <mesh position={[0, 0, 0]}><cylinderGeometry args={[0.032, 0.04, 0.85, 10]} /><meshStandardMaterial color="#5b3a1e" roughness={0.8} /></mesh>
                <mesh position={[0.14, 0.34, 0]}><boxGeometry args={[0.3, 0.34, 0.035]} /><meshStandardMaterial color={steel} metalness={0.85} roughness={0.3} /></mesh>
                <mesh position={[-0.1, 0.34, 0]}><boxGeometry args={[0.16, 0.1, 0.035]} /><meshStandardMaterial color="#4b5563" metalness={0.8} roughness={0.35} /></mesh>
            </group>
            <group name="chain">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                    <mesh key={i} position={[Math.cos(i * 1.05) * 0.09, 0.02 + i * 0.045, Math.sin(i * 1.05) * 0.09]} rotation={[Math.PI / 2, 0, i * 1.05]}>
                        <torusGeometry args={[0.075, 0.022, 6, 12]} />
                        <meshStandardMaterial color="#3a3a40" metalness={0.8} roughness={0.4} emissive="#ff5a00" emissiveIntensity={drawn ? 1.1 : 0.55} />
                    </mesh>
                ))}
            </group>
            <group name="blunt">
                <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.035, 0.045, 0.75, 10]} /><meshStandardMaterial color="#5b3a1e" roughness={0.8} /></mesh>
                <mesh position={[0, 0.48, 0]}><sphereGeometry args={[0.13, 14, 12]} /><meshStandardMaterial color="#4b5563" metalness={0.85} roughness={0.35} /></mesh>
                <mesh position={[0, 0.48, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.13, 0.02, 8, 20]} /><meshStandardMaterial color="#d8b25c" metalness={0.8} roughness={0.3} /></mesh>
            </group>
        </>
    );
}
const WEAPON_VARIANTS = ['blade', 'saber', 'firearm', 'native', 'bow', 'blunt', 'staff', 'cane', 'spear', 'axe', 'chain'];
// Seat/refresh the elemental orb on a staff variant: rebuild
// only when the element changes, animate the effect every
// frame (wrap texture is one shared load per element).
function updateStaffOrbSlot(weaponGroup, element, tier, tS, dt) {
    if (!weaponGroup) return;
    const staff = weaponGroup.children.find((c) => c.name === 'staff');
    if (!staff) return;
    const slot = staff.children.find((c) => c.name === 'staff-orb-slot');
    if (!slot) return;
    const key = staffOrbWrap(element).element || 'dormant';
    if (slot.userData.orbKey !== key) {
        while (slot.children.length) slot.remove(slot.children[0]);
        slot.add(buildStaffOrbGroup(THREE, element));
        slot.userData.orbKey = key;
    }
    if (slot.children[0]) animateStaffOrbGroup(slot.children[0], tier, tS, dt);
}
// World position of the seated elemental orb — the head of
// the staff itself, source of every elemental orb shot
// (Merlin Dec 28 late). Drawn staff wins; Yoda's staff next.
const _staffHeadV = new THREE.Vector3();
function staffHeadWorld(drawnGroup, yodaGroup) {
    for (const g of [drawnGroup, yodaGroup]) {
        if (!g || !g.visible) continue;
        const staff = g.children.find((c) => c.name === 'staff');
        if (!staff || !staff.visible) continue;
        const slot = staff.children.find((c) => c.name === 'staff-orb-slot');
        if (!slot) continue;
        slot.getWorldPosition(_staffHeadV);
        return [_staffHeadV.x, _staffHeadV.y, _staffHeadV.z];
    }
    return null;
}
// The elemental orb in flight: born at the staff head
// (fx.from IS the head), wearing the same element wrap as
// the seated orb, travelling to the target over the fx life.
function StaffOrbProjectile({ fx }) {
    const ref = useRef();
    const group = useMemo(() => buildStaffOrbGroup(THREE, fx.element, { radius: 0.13 }), [fx.element]);
    useFrame((state, dt) => {
        if (!ref.current) return;
        const t = Math.min(1, (Date.now() - (fx.at || Date.now())) / 380);
        const pos = staffOrbShotPoint(fx.from, fx.to, t);
        ref.current.position.set(pos[0], pos[1], pos[2]);
        animateStaffOrbGroup(group, 'bolt', state.clock.elapsedTime, dt);
    });
    return <group ref={ref} position={fx.from}><primitive object={group} /></group>;
}
// Tracer/bullet axis ALONG flight (Dec 29 late: old Euler laid
// the cylinder perpendicular to travel, pitch ignored).
function fxShotQuaternion(fx) {
    return cylinderAxisQuaternion({
        x: fx.to[0] - fx.from[0], y: fx.to[1] - fx.from[1], z: fx.to[2] - fx.from[2],
    });
}
function BulletProjectile({ fx }) {
    const ref = useRef();
    const quat = useMemo(() => fxShotQuaternion(fx), [fx]);
    useFrame(() => {
        if (!ref.current) return;
        const dist = Math.hypot(fx.to[0]-fx.from[0], fx.to[1]-fx.from[1], fx.to[2]-fx.from[2]);
        const law = bulletFxLaw(dist);
        const pos = bulletPoint(fx.from, fx.to, Date.now() - (fx.at || Date.now()), law);
        ref.current.position.set(pos[0], pos[1], pos[2]);
    });
    return (
        <mesh ref={ref} position={fx.from} quaternion={quat}>
            <cylinderGeometry args={[0.018, 0.018, 0.16, 10]} />
            <meshStandardMaterial color="#ffffff" metalness={1} roughness={0.08} onUpdate={(m) => applyProjectileWrap(THREE, m, 'bullet')} />
        </mesh>
    );
}
// The arrow in flight (Merlin Dec 29: "No arrows flying from
// bows" — bow fx was only a thick instant beam, no arrow ever
// travelled). Shaft + head + fletching born at the bowstring
// (fx.from is the drawn bow tip), flying straight to the aim
// point, nose exactly on the flight line.
function ArrowProjectile({ fx }) {
    const ref = useRef();
    const dist = Math.hypot(fx.to[0] - fx.from[0], fx.to[1] - fx.from[1], fx.to[2] - fx.from[2]);
    const law = arrowFxLaw(dist);
    const ori = arrowOrientation(fx.from, fx.to);
    useFrame(() => {
        if (!ref.current) return;
        const pos = arrowPoint(fx.from, fx.to, Date.now() - (fx.at || Date.now()), law);
        ref.current.position.set(pos[0], pos[1], pos[2]);
    });
    return (
        <group ref={ref} position={fx.from} rotation={[0, ori.yaw, 0]}>
            <group rotation={[ori.pitch, 0, 0]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.011, 0.011, 0.78, 6]} /><meshStandardMaterial color="#8a5a2e" roughness={0.8} /></mesh>
                <mesh position={[0, 0, -0.45]} rotation={[-Math.PI / 2, 0, 0]}><coneGeometry args={[0.03, 0.13, 6]} /><meshStandardMaterial color="#e8f6ff" metalness={0.85} roughness={0.2} emissive="#7dd3fc" emissiveIntensity={0.35} /></mesh>
                <mesh position={[0, 0.045, 0.3]}><boxGeometry args={[0.006, 0.09, 0.16]} /><meshBasicMaterial color="#e8e2d0" side={2} /></mesh>
                <mesh position={[0.045, 0, 0.3]}><boxGeometry args={[0.09, 0.006, 0.16]} /><meshBasicMaterial color="#c0392b" side={2} /></mesh>
            </group>
        </group>
    );
}
function showWeaponVariant(group, weaponClass) {
    if (!group) return;
    const want = WEAPON_VARIANTS.includes(weaponClass) ? weaponClass : 'blade';
    group.children.forEach((child) => { child.visible = child.name === want; });
}

// DROP PORTAL (Merlin Dec 28 2026): right side of every
// tower hall — step on the ring or tap it to drop to the
// main (city) floor. Wrapped in the Omega hero + lightning-
// orbs graphics, mirrored on every edge, emissive glow.
// Position/label/wraps come from lib/skyscraper/tower-drop-
// portal so the visual and the walk trigger can never drift.
function TowerDropPortal({ onDrop }) {
    const mats = useMemo(() => {
        const make = (path, repeat, emissiveIntensity, opacity = 1) => {
            const tex = new THREE.TextureLoader().load(path);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.wrapS = THREE.MirroredRepeatWrapping;
            tex.wrapT = THREE.MirroredRepeatWrapping;
            tex.repeat.set(repeat, repeat);
            return new THREE.MeshStandardMaterial({
                map: tex, emissive: '#ffffff', emissiveMap: tex,
                emissiveIntensity, roughness: 0.35, metalness: 0.2,
                transparent: opacity < 1, opacity, side: THREE.DoubleSide,
            });
        };
        return {
            body: make(TOWER_DROP_PORTAL.wrap, 2, 1.25),
            disc: make(TOWER_DROP_PORTAL.wrapAlt, 2, 1.15, 0.92),
            membrane: make(TOWER_DROP_PORTAL.wrap, 3, 1.4, 0.55),
        };
    }, []);
    const tap = (e) => { e.stopPropagation(); if (onDrop) onDrop(); };
    return (
        <group position={[TOWER_DROP_PORTAL.x, 0, TOWER_DROP_PORTAL.z]}>
            {/* floor disc + ring: the step-on drop */}
            <mesh name="PORTAL_TowerDrop" rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}
                material={mats.disc} onPointerDown={tap} dispose={null}>
                <circleGeometry args={[TOWER_DROP_PORTAL.r, 48]} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.09, 0]}
                material={mats.body} onPointerDown={tap} dispose={null}>
                <ringGeometry args={[TOWER_DROP_PORTAL.r, TOWER_DROP_PORTAL.r + 0.4, 48]} />
            </mesh>
            {/* standing wrapped ring + membrane facing the hall
                centre / spawn, so it reads from the door */}
            <mesh name="PORTAL_TowerDrop" position={[0, 3.4, 0]} rotation={[0, Math.PI / 2, 0]}
                material={mats.membrane} onPointerDown={tap} dispose={null}>
                <circleGeometry args={[3.0, 48]} />
            </mesh>
            <mesh position={[0, 3.4, 0]} rotation={[0, Math.PI / 2, 0]}
                material={mats.body} onPointerDown={tap} dispose={null}>
                <torusGeometry args={[3.2, 0.18, 12, 56]} />
            </mesh>
            <Sparkles count={60} scale={[7, 8, 7]} position={[0, 3, 0]}
                size={4} color={TOWER_DROP_PORTAL.accent} speed={2} />
            <SignText billboard position={[0, 7.7, 0]} fontSize={0.8} maxWidth={11}
                color={TOWER_DROP_PORTAL.accent} onPointerDown={tap}>
                {TOWER_DROP_PORTAL.label}
            </SignText>
        </group>
    );
}

export default function NexusEngine({
    currentFloor, setCurrentFloor, animState, setAnimState, controlMode, isMobile,
    hasEntered, isMapOpen, setIsMapOpen, isFreeRoam, isGhostMode, setActivePlot,
    inMilesRoom, setInMilesRoom, setShowMilesModal, setShowRestrictedModal,
    isDead, supabase, user, walkerCharacterId, joyRef, jumpRef, onTunnelMode, companions = [], backMode = 'turn-run',
    speedMult = 1, onCollectSuperSpeed = null, superSpeedReadyAt = 0, combatVisualRef = null, lightcycleRed = false,
    onCollectUpgrade = null, upgradeMinedToday = null, onSprint = null,
    dummies = [], strikeEffects = [], chainFx = null, dustEffects = [], engineStateRef = null, onPortalTransport = null,
    furyHunt = false, onDragonKill = null, onJumpStreak = null, backpackAdsOptIn = false,
    viewMode = 'third', aiming = false, flameCutscene = null,
    onFlameActivate = null, onFlameTransport = null, onEarthActivate = null
}) {
    const { camera, scene, gl } = useThree();
    
    // 🚀 THIRD-PERSON COORDINATE TRACKING
    // Spawn (Merlin Dec 28 2026, footage 08:54): DEFAULT
    // SPAWN IS THE LOBBY — Ground, in front of the tower
    // door facing it (heading 0 = -Z), camera behind. Not
    // the far side of the plaza (old z=148), not already
    // inside a hall. Entering the tower (enterTower below)
    // spawns INSIDE the door facing the elevator (z=10,
    // lobby side of the box), not the far side (z=-8,
    // the ride-arrival portal side).
    const playerPos = useRef(new THREE.Vector3(LOBBY_SPAWN.player[0], LOBBY_SPAWN.player[1], LOBBY_SPAWN.player[2]));
    const playerEuler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
    const avatarWalkingRef = useRef();
    
    const targetEuler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
    const currentEuler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
    const velocity = useRef(new THREE.Vector3(0, 0, 0));
    const bikeSteer = useRef(0);
    
    // Drag-look state: on foot the drag moves the persistent
    // camera target (camera-law) and release NEVER recenters.
    // Driving keeps its own look-aside offset (forward = zero,
    // centre-forward ease-back on release — driving only),
    // applied after the driving lookAt.
    const lookDragRef = useRef(null); // { id, x, y } while a look drag is live
    const lookRecenterRef = useRef(false);
    const lookMovedRef = useRef(false);
    const driveLookTargetRef = useRef({ yaw: 0, pitch: 0 });
    const driveLookCurrentRef = useRef({ yaw: 0, pitch: 0 });
    const hopRef = useRef({ y: 0, v: 0 }); // JUMP (15x height law)
    const jumpCamFollowRef = useRef(0); // camera follow height on the jump arc
    const rightArmRef = useRef(); // elevator press + martial strikes
    const leftArmRef = useRef();
    const stowedWeaponRef = useRef();
    const drawnWeaponRef = useRef();
    const offhandWeaponRef = useRef();
    // Chain deployment point (Merlin, Dec 28): the attached FREE
    // (left) hand bone, refreshed after posing each frame, in
    // ChainFx parent space (its group sits at y -478.3). Primary
    // weapon stays in the right hand.
    const chainOriginRef = useRef(null);
    const chainHandVecRef = useRef(null);
    if (!chainHandVecRef.current) chainHandVecRef.current = new THREE.Vector3();
    const staffRef = useRef();
    const trailRefs = useRef([]);
    const trailHistoryRef = useRef([]);
    // Merlin Dec 27 2026 20:21 CST: the gold pill on the
    // character is the super-speed effect — give the character
    // an AURA wearing the light-loop graphic, and that aura is
    // the phasing sequence while running in super speed, same
    // motion as the towers' wrap. ONE load instance here feeds
    // the aura, the trail ghosts, AND the four node towers
    // (passed to Exterior as towerWrapTex); every consumer
    // clones the texture handle on the same decoded source.
    const lightLoopTex = useVideoTexture('/media/skyscraper/light-loop-wrap.mp4', { muted: true, loop: true, playsInline: true });
    lightLoopTex.colorSpace = THREE.SRGBColorSpace;
    const auraRef = useRef();
    // Aura flow envelope (Merlin Dec 28 late): 0 = inside the
    // user, 1 = flowed out to full height. Stepped in useFrame.
    const auraFlowRef = useRef(0);
    const auraWrapRef = useRef(0);
    const auraMat = useMemo(() => {
        const tex = lightLoopTex.clone();
        tex.wrapS = THREE.MirroredRepeatWrapping;
        tex.wrapT = THREE.MirroredRepeatWrapping;
        tex.repeat.set(2, 2);
        tex.needsUpdate = true;
        return new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    }, [lightLoopTex]);
    const speedLineRefs = useRef([]);
    const trailMats = useMemo(() => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => {
        const tex = lightLoopTex.clone();
        tex.wrapS = THREE.MirroredRepeatWrapping;
        tex.wrapT = THREE.MirroredRepeatWrapping;
        tex.repeat.set(2, 2);
        tex.needsUpdate = true;
        return new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: Math.max(0.05, 0.42 - i * 0.032), depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    }), [lightLoopTex]);
    const orbRef = useRef();
    const upgradeOrbRefs = useRef({});
    const upgradeCollectedUntilRef = useRef({});
    const sprintAccRef = useRef(0);
    const elevatorSceneRef = useRef({ startedAt: 0, from: null, dist: 0 });
    const doorOpenRef = useRef(0);
    const prevPlayerPosRef = useRef(null);
    const portalCooldownRef = useRef(0);
    const baseFovRef = useRef(null);
    // Walking heading law: heading turns to movement; the
    // camera is user-owned and never chases the heading
    // (camera-law — no ricochet, no snap-back on foot).
    const headingRef = useRef(0);
    const walkAnchorRef = useRef({ anchorHeading: null, anchorRel: null });
    const walkVelRef = useRef({ x: 0, z: 0 });
    const tunnelStuckRef = useRef({ t: 0, x: 0, z: 0 });
    const walkModeRef = useRef('idle');
    // Stable camera: persistent user-owned yaw/pitch (never
    // recentered on foot), ADS blend, body-opacity throttle.
    const camTargetRef = useRef(createCameraState());
    const camCurrentRef = useRef(createCameraState());
    // Drop + door portal walk triggers (Merlin Dec 28 2026):
    // arm-on-exit, so a spawn/restore/landing inside a ring
    // never auto-fires (lib/skyscraper/tower-drop-portal).
    const dropTriggerRef = useRef(createPortalTrigger());
    const doorTriggerRef = useRef(createPortalTrigger());
    const exitDoorTriggerRef = useRef(createPortalTrigger());
    const doorSensorPrevRef = useRef(Infinity);
    // DROP to the main floor: teleport to the city floor
    // below the right-side ring, facing the tower front —
    // never a fall, no damage, clear of the door ring.
    const dropToMainFloor = () => {
        dropTriggerRef.current = createPortalTrigger();
        doorTriggerRef.current = createPortalTrigger();
        playerPos.current.set(TOWER_DROP_LANDING.player[0], TOWER_DROP_LANDING.player[1], TOWER_DROP_LANDING.player[2]);
        headingRef.current = TOWER_DROP_LANDING.yaw;
        targetEuler.current.set(0, TOWER_DROP_LANDING.yaw, 0, 'YXZ');
        currentEuler.current.set(0, TOWER_DROP_LANDING.yaw, 0, 'YXZ');
        camTargetRef.current = seedCameraLook(camTargetRef.current, TOWER_DROP_LANDING.yaw, 0);
        camCurrentRef.current = seedCameraLook(camCurrentRef.current, TOWER_DROP_LANDING.yaw, 0);
        walkVelRef.current.x = 0; walkVelRef.current.z = 0;
        setCurrentFloor(0);
    };
    // DOOR portal re-entry: just inside the door facing the
    // elevator (TOWER_SPAWN), wherever the tap came from.
    const enterTower = () => {
        // Lightning door: onPass fires at the blinding peak,
        // so passage is already inside the white light.
        dropTriggerRef.current = createPortalTrigger();
        doorTriggerRef.current = createPortalTrigger();
        playerPos.current.set(TOWER_SPAWN.player[0], TOWER_SPAWN.player[1], TOWER_SPAWN.player[2]);
        headingRef.current = TOWER_SPAWN.yaw;
        targetEuler.current.set(0, TOWER_SPAWN.yaw, 0, 'YXZ');
        currentEuler.current.set(0, TOWER_SPAWN.yaw, 0, 'YXZ');
        camTargetRef.current = seedCameraLook(camTargetRef.current, TOWER_SPAWN.yaw, 0);
        camCurrentRef.current = seedCameraLook(camCurrentRef.current, TOWER_SPAWN.yaw, 0);
        walkVelRef.current.x = 0; walkVelRef.current.z = 0;
        setCurrentFloor(TOWER_SPAWN.floor);
    };
    // EXIT inside (Merlin Dec 28 2026): the inside face of the
    // front door wears the same lightning videos; passing at
    // the blinding peak lands in the lobby facing the tower.
    const exitTower = () => {
        dropTriggerRef.current = createPortalTrigger();
        doorTriggerRef.current = createPortalTrigger();
        exitDoorTriggerRef.current = createPortalTrigger();
        playerPos.current.set(LOBBY_SPAWN.player[0], LOBBY_SPAWN.player[1], LOBBY_SPAWN.player[2]);
        headingRef.current = LOBBY_SPAWN.yaw;
        targetEuler.current.set(0, LOBBY_SPAWN.yaw, 0, 'YXZ');
        currentEuler.current.set(0, LOBBY_SPAWN.yaw, 0, 'YXZ');
        camTargetRef.current = seedCameraLook(camTargetRef.current, LOBBY_SPAWN.yaw, 0);
        camCurrentRef.current = seedCameraLook(camCurrentRef.current, LOBBY_SPAWN.yaw, 0);
        walkVelRef.current.x = 0; walkVelRef.current.z = 0;
        setCurrentFloor(0);
    };
    const adsBlendRef = useRef(0);
    const aimingRef = useRef(false); aimingRef.current = !!aiming;
    const backpackGroupRef = useRef();
    const selfModelGroupRef = useRef();
    const opacityAtRef = useRef(0);
    // Eternal Flame cutscene render refs.
    const sorcererRef = useRef();
    const sorcererArmLRef = useRef();
    const sorcererArmRRef = useRef();
    const vortexRef = useRef();
    const flameFromRef = useRef(null);
    const flameFiredRef = useRef(null);
    const [flameRiseT, setFlameRiseT] = useState(0);
    const gaitGroupRef = useRef();
    const strikeRollRef = useRef(0);
    const landedAtRef = useRef(null);
    // Conviction state (Dec 28): accumulated gait phase (never
    // t*cadence — that teleports on cadence change), plus last
    // speed/heading for accel lean + turn bank.
    const gaitPhaseRef = useRef(0);
    const gaitPrevRef = useRef({ speed: 0, heading: 0 });
    const jumpStreakRef = useRef(createJumpStreak());
    const prevHopYRef = useRef(0);
    // Sentinel dragons (Mordor guardians, ARES agent-run): idle
    // perched until Omega Fury, then fastest physical route to
    // the target, kill ONLY the target, invulnerable.
    const dragonsRef = useRef(null);
    if (!dragonsRef.current) dragonsRef.current = createDragonSentinels();
    const dragonGroupRefs = useRef({});
    const dragonKillFiredRef = useRef(false);
    const companionGroupRef = useRef();
    const companionMeshesRef = useRef({});
    const prevFloorRef = useRef(currentFloor);
    const animStateRef = useRef(animState);
    animStateRef.current = animState;
    // UNIVERSAL GRAPPLE host adoption (Dec 21 2026): the
    // ControlsCore GRAPPLE orb drives the tower walker through
    // the shared host (lib/world/grapple-host) — 200 m exact,
    // dual tethers, kinetic pull, perch. FREE_ROAM on floor 0
    // only: never in the elevator, tunnel, interiors or flame
    // cutscene. playerPos.y is eye height; the host walks feet.
    const grappleGateRef = useRef({});
    grappleGateRef.current = { currentFloor, hasEntered, flameCutscene, isDead };
    const grappleRef = useGrappleHost({
        world: 'skyscraper',
        THREE, scene, camera, domElement: gl.domElement,
        eyeHeight: 1.7,
        getWalker: () => ({
            x: playerPos.current.x, y: playerPos.current.y - 1.7, z: playerPos.current.z,
        }),
        setWalker: (w) => { playerPos.current.set(w.x, w.y + 1.7, w.z); },
        // Ground at the walker's own (x, z): plot slab / ramp /
        // deck included — flat level planted grapple landings
        // inside platforms (Dec 28 floor law).
        groundYAt: (x, z) => plazaGroundYAt(x, z, playerPos.current.y),
        canUse: () => {
            const g = grappleGateRef.current;
            if (animStateRef.current !== 'FREE_ROAM') return '🪝 Not right now.';
            if (g.currentFloor !== 0) return '🪝 Not indoors — the plaza and city only.';
            if (!g.hasEntered || g.isDead) return '🪝 Not right now.';
            if (g.flameCutscene) return '🪝 Not during the flame cutscene.';
            return true;
        },
    });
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
    // Solid translucent loading body, never a wireframe figure
    // (Dec 28 footage): the capsule stands only until the
    // embodiment GLB is ready, then steps aside (useFrame).
    const avatarMat = useMemo(() => new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.35, roughness: 0.6, metalness: 0, emissive: 0x16324a, emissiveIntensity: 0.7, depthWrite: false }), []);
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

    // Drag-look: pointer handlers on the canvas — one handler
    // serves touch drag and desktop mouse drag alike. On foot
    // the drag moves the persistent camera target (camera-law:
    // full swipe = 180 degrees, release NEVER recenters — the
    // look stays where the user put it, while moving, firing
    // and ADS). In DRIVING the drag looks aside from
    // straight-forward (the joystick steers); that offset alone
    // eases back to forward on release (driving law).
    useEffect(() => {
        if (!hasEntered || isDead) return undefined;
        const el = gl.domElement;
        const onDown = (e) => {
            // Multitouch law: swipe-look owns ITS pointer only.
            // Joystick/buttons held by other fingers never cancel
            // it, and a second canvas finger never hijacks it.
            if (lookDragRef.current) return;
            e.preventDefault();
            lookRecenterRef.current = false;
            lookMovedRef.current = false;
            lookDragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
            try { el.setPointerCapture(e.pointerId); } catch { /* window listeners still track */ }
        };
        const onMove = (e) => {
            const d = lookDragRef.current;
            if (!d || e.pointerId !== d.id) return;
            lookMovedRef.current = true;
            const w = el.clientWidth || window.innerWidth || 1;
            const dx = e.clientX - d.x;
            const dy = e.clientY - d.y;
            if (animStateRef.current === 'DRIVING') {
                const dl = dragLookStep(driveLookTargetRef.current, dx, dy, w);
                driveLookTargetRef.current = { yaw: Math.max(-0.65, Math.min(0.65, dl.yaw)), pitch: Math.max(-0.35, Math.min(0.35, dl.pitch)) };
            } else if (animStateRef.current === 'FREE_ROAM') {
                // Camera looks where the user wants and STAYS
                // there — adjustable while moving/firing/ADS,
                // this pointer only (multitouch ownership).
                camTargetRef.current = dragCamera(
                    camTargetRef.current, dx, dy, w, { ads: aimingRef.current });
            }
            lookDragRef.current = { id: d.id, x: e.clientX, y: e.clientY };
        };
        const onUp = (e) => {
            if (!lookDragRef.current || (e && e.pointerId !== lookDragRef.current.id)) return;
            // On foot: NO ease-back (ricochet kill). Driving
            // keeps its centre-forward ease-back law only.
            if (lookMovedRef.current && animStateRef.current === 'DRIVING') lookRecenterRef.current = true;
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

    // Entering the tower (Merlin Dec 28 2026, footage
    // 08:54): any FREE_ROAM floor change into the tower —
    // ENTER TOWER door/ring, explicit ?floor=99, Floor 4
    // door-exit, a legacy floor step — stands the walker
    // INSIDE the door facing the elevator (lobby side of
    // the box, z=10, heading 0), never on the far side of
    // the elevator (z=-8) and never at their city-floor
    // spot inside the elevator box with the button behind
    // them. The elevator ride itself never passes here:
    // it changes floor under ELEVATOR_MOVING and arrives
    // via elevatorArrivalPose (rear door, facing the
    // centre portal), so ride exits are untouched.
    useEffect(() => {
        if (prevFloorRef.current === currentFloor) return;
        prevFloorRef.current = currentFloor;
        if (currentFloor !== 0 && animState === 'FREE_ROAM') {
            const pose = towerSpawnPose(currentFloor);
            playerPos.current.set(pose.player[0], pose.player[1], pose.player[2]);
            targetEuler.current.set(0, pose.yaw, 0, 'YXZ');
            currentEuler.current.set(0, pose.yaw, 0, 'YXZ');
            // Seed the persistent look with the step-in view —
            // no swing back to the pre-entry yaw (slingshot).
            camTargetRef.current = seedCameraLook(camTargetRef.current, pose.yaw, 0);
            camCurrentRef.current = seedCameraLook(camTargetRef.current, pose.yaw, 0);
            headingRef.current = pose.yaw;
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
            if (animState !== 'FREE_ROAM' && grappleRef.current) grappleRef.current.release();
            prevAnimStateRef.current = animState;
        }
        if (animState === 'UI_ACTIVE') elevatorFromFloor.current = currentFloor;

        if (scene.fog) {
            const isUnderworldCam = camera.position.y < -200;
            scene.fog.far = isUnderworldCam || isGhostMode ? 2000 : 800;
            scene.fog.color.setHex(isUnderworldCam || isGhostMode ? 0x180c08 : 0x060a18);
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
            // Feet planted (Dec 28): payload y is EYE height, so
            // feet are eye-1.7 — the old eye-1.0 floated peers
            // 0.7 m over the street and sank them into plot slabs.
            // Ground at the peer's own (x, z) is the floor; a
            // grapple perch above it still rides eye-1.7.
            const peerFeetY = Math.max(
                plazaGroundYAt(p.mesh.position.x, p.mesh.position.z, p.targetPos.y),
                p.targetPos.y - 1.7,
            );
            p.mesh.position.y = peerFeetY + FIGURE_PROC_SIZE.y / 2;
            const handle = embRef.current.handleFor(peerId);
            if (handle) {
                const host = embRef.current.hostFor(peerId);
                host.position.set(
                    p.mesh.position.x,
                    peerFeetY,
                    p.mesh.position.z
                );
                // Facing law: the handle faces +Z in host space,
                // so the host takes heading + π — bare heading
                // walked every peer backwards (Dec 22 verdict).
                host.rotation.y = peerHostYaw(p.mesh.rotation.y, p.charId);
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
        if (animState === 'ELEVATOR_SCENE') {
            // Scene (Merlin): walk up, RIGHT hand presses the
            // button, doors open, character enters, then menu.
            // Camera behind the backpack the whole scene.
            const sc = elevatorSceneRef.current;
            if (!sc.from) {
                sc.startedAt = Date.now();
                sc.from = playerPos.current.clone();
                sc.dist = Math.hypot(ELEVATOR_STAND_POS[0] - sc.from.x, ELEVATOR_STAND_POS[2] - sc.from.z);
            }
            const elapsed = Date.now() - sc.startedAt;
            const { phase, phaseT } = elevatorScenePhase(elapsed, sc.dist);
            const ease = (t) => t * t * (3 - 2 * t);
            if (phase === 'walk') {
                const t = ease(phaseT);
                playerPos.current.set(
                    sc.from.x + (ELEVATOR_STAND_POS[0] - sc.from.x) * t, 0,
                    sc.from.z + (ELEVATOR_STAND_POS[2] - sc.from.z) * t);
                headingRef.current = Math.atan2(-(ELEVATOR_STAND_POS[0] - sc.from.x), -(ELEVATOR_STAND_POS[2] - sc.from.z));
                if (selfHandleNow && selfHandleNow.isReady()) selfHandleNow.update('walk', dt, state.clock.elapsedTime, {});
            } else if (phase === 'press') {
                playerPos.current.set(ELEVATOR_STAND_POS[0], 0, ELEVATOR_STAND_POS[2]);
                headingRef.current = 0; // face the button (-Z)
                // Right arm reaches out and presses — the MODEL's
                // own arm (punch pose), never a second capsule arm
                // beside dangling model arms (Merlin Dec 21).
                if (selfHandleNow && selfHandleNow.isReady()) selfHandleNow.update('punch', dt, state.clock.elapsedTime, { actionT: phaseT * 0.4, actionDur: 0.4 });
                else if (rightArmRef.current) rightArmRef.current.rotation.x = -1.35 * Math.sin(Math.min(1, phaseT * 1.15) * Math.PI * 0.5);
            } else if (phase === 'doors') {
                doorOpenRef.current = ease(phaseT);
                if (rightArmRef.current) rightArmRef.current.rotation.x *= 0.85;
            } else if (phase === 'enter') {
                doorOpenRef.current = 1;
                const t = ease(phaseT);
                playerPos.current.set(
                    ELEVATOR_STAND_POS[0] + (ELEVATOR_INSIDE_POS[0] - ELEVATOR_STAND_POS[0]) * t, 0,
                    ELEVATOR_STAND_POS[2] + (ELEVATOR_INSIDE_POS[2] - ELEVATOR_STAND_POS[2]) * t);
                headingRef.current = Math.atan2(-(ELEVATOR_INSIDE_POS[0] - ELEVATOR_STAND_POS[0]), -(ELEVATOR_INSIDE_POS[2] - ELEVATOR_STAND_POS[2]));
                if (selfHandleNow && selfHandleNow.isReady()) selfHandleNow.update('walk', dt, state.clock.elapsedTime, {});
            }
            if (avatarWalkingRef.current) {
                avatarWalkingRef.current.position.copy(playerPos.current);
                tempEuler.set(0, headingRef.current, 0, 'YXZ');
                targetQuat.setFromEuler(tempEuler);
                avatarWalkingRef.current.quaternion.slerp(targetQuat, 0.25);
            }
            const chaseS = chaseCameraOffset({});
            tempVec3.set(0, chaseS.height, chaseS.back);
            tempEuler.set(0, headingRef.current, 0, 'YXZ');
            tempVec3.applyEuler(tempEuler);
            targetCamPos.copy(playerPos.current).add(tempVec3);
            camera.position.lerp(targetCamPos, 1 - Math.exp(-6 * dt));
            lookTarget.copy(playerPos.current); lookTarget.y += 1.25;
            camera.lookAt(lookTarget);
            if (phase === 'done' || elapsed > ELEVATOR_SCENE_TIMEOUT_MS) {
                sc.from = null;
                playerPos.current.set(ELEVATOR_INSIDE_POS[0], 0, ELEVATOR_INSIDE_POS[2]);
                headingRef.current = 0;
                setAnimState('PULLING_IN');
            }
        } else if (animState === 'PULLING_IN') {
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
                // The push-out view becomes the persistent look:
                // FREE_ROAM continues from here, never swings
                // back to a stale yaw (slingshot kill).
                camTargetRef.current = seedCameraLook(camTargetRef.current, targetEuler.current.y, targetEuler.current.x);
                camCurrentRef.current = seedCameraLook(camCurrentRef.current, targetEuler.current.y, targetEuler.current.x);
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
                // Seed the persistent look to the arrival view:
                // without this the first FREE_ROAM frame swung
                // the camera back to the pre-ride yaw (slingshot).
                camTargetRef.current = seedCameraLook(camTargetRef.current, pose.yaw, 0);
                camCurrentRef.current = seedCameraLook(camCurrentRef.current, pose.yaw, 0);
                targetCamPos.set(pose.camera[0], pose.camera[1], pose.camera[2]);
                setAnimState('PUSHING_OUT');
            }
        }

        // ETERNAL FLAME CUTSCENE (Dec 21): click gyro orb/ring
        // -> walk to flame, sorcerer gestures, orb rises, black-
        // hole suck to hub. Page owns SKIP + failsafe timer, so
        // this can never trap the user; transport fires once.
        if (flameCutscene && animState === 'FREE_ROAM') {
            const key = `${flameCutscene.hearth}:${flameCutscene.startedAt}`;
            if (!flameFromRef.current || flameFromRef.current.key !== key) {
                flameFromRef.current = {
                    key,
                    from: [playerPos.current.x, playerPos.current.y, playerPos.current.z],
                };
                flameFiredRef.current = null;
            }
            const cs = flameCutsceneAt(Date.now() - flameCutscene.startedAt, {
                hearth: flameCutscene.hearth,
                from: flameFromRef.current.from,
                skip: !!flameCutscene.skip,
            });
            if (Math.abs(cs.orbRise - flameRiseT) > 0.02) setFlameRiseT(cs.orbRise);
            playerPos.current.set(cs.player[0], cs.player[1], cs.player[2]);
            headingRef.current = cs.heading;
            walkVelRef.current.x = 0; walkVelRef.current.z = 0;
            if (avatarWalkingRef.current) {
                avatarWalkingRef.current.visible = true;
                avatarWalkingRef.current.position.copy(playerPos.current);
                avatarWalkingRef.current.scale.setScalar(cs.playerScale);
                tempEuler.set(0, cs.heading, 0, 'YXZ');
                avatarWalkingRef.current.quaternion.setFromEuler(tempEuler);
            }
            if (selfHandleNow && selfHandleNow.isReady()) {
                selfHandleNow.update(cs.walking ? 'walk' : 'idle', dt, state.clock.elapsedTime, {});
            }
            const hearth = hearthFor(flameCutscene.hearth);
            if (sorcererRef.current) {
                sorcererRef.current.visible = true;
                sorcererRef.current.position.set(hearth.sorcerer[0], hearth.sorcerer[1], hearth.sorcerer[2]);
                sorcererRef.current.rotation.y = Math.atan2(
                    -(hearth.flame[0] - hearth.sorcerer[0]),
                    -(hearth.flame[2] - hearth.sorcerer[2]));
            }
            if (sorcererArmLRef.current) sorcererArmLRef.current.rotation.x = cs.sorcererArm;
            if (sorcererArmRRef.current) sorcererArmRRef.current.rotation.x = cs.sorcererArm * 0.92;
            const orbC = flameOrbCentre(flameCutscene.hearth, cs.orbRise);
            if (vortexRef.current) {
                vortexRef.current.visible = cs.vortex > 0.02;
                vortexRef.current.position.set(orbC[0], orbC[1], orbC[2]);
                const vs = (0.4 + cs.vortex * 1.5) * hearth.scale;
                vortexRef.current.scale.setScalar(vs);
                vortexRef.current.rotation.y += dt * (2 + cs.vortex * 9);
                vortexRef.current.rotation.x = Math.PI / 2.4;
            }
            // Cinematic camera: side-on, easing up as orb rises.
            const camDist = flameCutscene.hearth === 'crown' ? 13 : 17;
            targetCamPos.set(
                hearth.flame[0] + camDist * 0.72,
                cs.player[1] + 3.2 + cs.orbRise * 4.5,
                hearth.flame[2] + camDist * 0.78);
            camera.position.lerp(targetCamPos, 1 - Math.exp(-3.2 * dt));
            camera.up.set(0, 1, 0);
            lookTarget.set(orbC[0], (cs.player[1] + orbC[1]) / 2 + 0.8, orbC[2]);
            camera.lookAt(lookTarget);
            if (cs.done && flameFiredRef.current !== key) {
                flameFiredRef.current = key;
                if (onFlameTransport) onFlameTransport(flameCutscene.hearth);
            }
            return;
        }
        if (sorcererRef.current) sorcererRef.current.visible = false;
        if (vortexRef.current) vortexRef.current.visible = false;
        if (avatarWalkingRef.current && avatarWalkingRef.current.scale.x !== 1) {
            avatarWalkingRef.current.scale.setScalar(1);
        }

        // Yield camera controls exclusively to Floor 4 (The 99 Level Ascent)
        if (currentFloor === 4) return;

        // Persistent look (see the canvas handlers above): ease
        // the live angle toward the user's drag target. Nothing
        // eases it back on release — on foot it stays put.
        if (animState === 'FREE_ROAM') {
            // Stable camera: ease toward the user's persistent
            // look target, shortest arc. Heading never feeds
            // the camera; the camera never swings behind it.
            // Target lock soft ease: pull the look target
            // toward the locked aim point at the capped rate
            // (fresh candidate position each frame). Dragging
            // still looks freely; the lean only applies while
            // the user holds the lock.
            const lock = getCurrentLock('skyscraper');
            if (lock) {
                const frame = targetFrameFor('skyscraper');
                const cand = frame
                    ? frame.candidates.find((c) => String(c.id) === String(lock.id))
                    : null;
                const aim = cand ? lockAimPoint(cand) : lock.aimPoint;
                const desired = aim && lockLook(
                    { x: playerPos.current.x, y: playerPos.current.y + 1.6, z: playerPos.current.z },
                    aim);
                if (desired) {
                    camTargetRef.current = dampLockLook(camTargetRef.current, desired, dt);
                }
            }
            camCurrentRef.current = dampCamera(camCurrentRef.current, camTargetRef.current, dt);
            const adsTarget = aiming ? 1 : 0;
            adsBlendRef.current += (adsTarget - adsBlendRef.current)
                * Math.min(1, dt * 14);
            currentEuler.current.y = camCurrentRef.current.yaw;
            currentEuler.current.x = camCurrentRef.current.pitch;
            // Martial impact camera-feel (Merlin Dec 29):
            // subtle pitch kick at impact, decays in ~180ms,
            // never a shake.
            { const cvK = combatVisualRef ? combatVisualRef.current : null;
              const ageK = cvK && cvK.strikeAt ? Date.now() - cvK.strikeAt : 1e9;
              if (cvK && cvK.impact && ageK < 180) {
                  currentEuler.current.x += cvK.impact.cameraKick * Math.sin(Math.PI * ageK / 180);
              } }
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

        // JUMP (Merlin: 15x that height): apex ~7.66 m, air
        // steering live, landing clean — stepJump law. Rides on
        // top of ground height, never fights the floor lerp.
        if (jumpRef && jumpRef.current) {
            jumpRef.current = false;
            if (animState === 'FREE_ROAM') {
                // Jump streak: 15x -> double 2x -> triple 3x
                // carried; landing pause / plummet press breaks.
                const airborne = hopRef.current.y > 0.02 || hopRef.current.v !== 0;
                const r = pressJumpStreak(jumpStreakRef.current, {
                    airborne, vy: hopRef.current.v, now: Date.now(),
                });
                jumpStreakRef.current = r.state;
                if (r.launchVelocity > 0) hopRef.current.v = r.launchVelocity;
                if (onJumpStreak) onJumpStreak(r.broke ? 0 : r.streak, r.mult);
            }
        }
        if (jumpStreakBrokenByPause(jumpStreakRef.current)) {
            jumpStreakRef.current = createJumpStreak();
            if (onJumpStreak) onJumpStreak(0, 1);
        }
        hopRef.current = stepJump(hopRef.current, dt);

        // Host state for combat targeting (page reads this).
        if (engineStateRef) {
            engineStateRef.current = {
                x: playerPos.current.x, y: playerPos.current.y, z: playerPos.current.z,
                heading: aiming ? camCurrentRef.current.yaw : headingRef.current,
                cameraYaw: camCurrentRef.current.yaw,
                cameraPitch: camCurrentRef.current.pitch || 0, floor: currentFloor,
                driving: animState === 'DRIVING', airborne: hopRef.current.y > 0.05,
                dragons: dragonsRef.current.map((d) => ({ id: d.id, name: d.name, pos: d.pos, state: d.state })),
                demogorgons: (dummies || []).map((d) => {
                    const st = demogorgonStateRef.current[d.id];
                    return { id: d.id, pos: st ? [st.x, d.pos[1], st.z] : d.pos, engaged: !!d.engaged, heading: st && Number.isFinite(st.heading) ? st.heading : null };
                }),
            };
        }
        // Super Speed orb: rotating underground spot, collect
        // by walking OR driving through it.
        if (orbRef.current) {
            const spot = superSpeedSpotAt();
            orbRef.current.position.set(spot[0], spot[1] + Math.sin(state.clock.elapsedTime * 2.4) * 0.35, spot[2]);
            orbRef.current.rotation.y += dt * 2.2;
            const ready = Date.now() >= (superSpeedReadyAt || 0);
            orbRef.current.visible = ready && currentFloor === 0;
            if (ready && onCollectSuperSpeed && currentFloor === 0) {
                const walkD = Math.hypot(playerPos.current.x - spot[0], playerPos.current.z - spot[2]);
                const bikeP = activeBike.current === 'underworld' ? underworldParkedPos.current : parkedPos.current;
                const driveD = Math.hypot(bikeP.x - spot[0], bikeP.z - spot[2]);
                const underground = playerPos.current.y < -500 || bikeP.y < -500;
                if (underground && ((animState === 'FREE_ROAM' && walkD < 3) || (animState === 'DRIVING' && driveD < 4.5))) {
                    onCollectSuperSpeed();
                }
            }
        }
        // Upgrade orbs (health/shield/stamina/attack): permanent
        // powerful types scattered underground in the Super Speed
        // area, each relocating every 30 s (Merlin Dec 21). Mine
        // by walking OR driving through; a mined orb respawns at
        // the next 30 s rotation, somewhere else. Daily cap hides
        // that type for the rest of the day.
        for (const type of VITALS_TYPES) {
            const grp = upgradeOrbRefs.current[type];
            if (!grp) continue;
            const spot = upgradeSpotAt(type);
            grp.position.set(spot[0], spot[1] + Math.sin(state.clock.elapsedTime * 2.1 + VITALS_TYPES.indexOf(type)) * 0.35, spot[2]);
            grp.rotation.y += dt * 1.8;
            const mined = upgradeMinedToday ? (upgradeMinedToday[type] || 0) : 0;
            const ready = Date.now() >= (upgradeCollectedUntilRef.current[type] || 0) && mined < UPGRADE_DAILY_CAP;
            grp.visible = ready && currentFloor === 0;
            if (ready && onCollectUpgrade && currentFloor === 0) {
                const walkD = Math.hypot(playerPos.current.x - spot[0], playerPos.current.z - spot[2]);
                const bikeP = activeBike.current === 'underworld' ? underworldParkedPos.current : parkedPos.current;
                const driveD = Math.hypot(bikeP.x - spot[0], bikeP.z - spot[2]);
                const underground = playerPos.current.y < -500 || bikeP.y < -500;
                if (underground && ((animState === 'FREE_ROAM' && walkD < 3) || (animState === 'DRIVING' && driveD < 4.5))) {
                    const verdict = onCollectUpgrade(type);
                    // Next spawn at the next 30 s rotation, elsewhere.
                    upgradeCollectedUntilRef.current[type] = Date.now() + msToNextRotation();
                    if (verdict && verdict.ok === false && verdict.reason !== 'daily-cap') {
                        upgradeCollectedUntilRef.current[type] = Date.now() + 2000;
                    }
                }
            }
        }
        // Super-speed feel: FOV widens, trail ghosts stream.
        if (baseFovRef.current == null) baseFovRef.current = camera.fov;
        const flashLaw = flashTrailLaw({ speedMps: Math.hypot(walkVelRef.current.x, walkVelRef.current.z), flow: auraFlowRef.current });
        const speedFov = baseFovRef.current + (speedMult > 2 && animState === 'FREE_ROAM' ? flashLaw.fovKick : 0);
        const targetFov = speedFov + (ADS_FOV - speedFov) * adsBlendRef.current;
        if (Math.abs(camera.fov - targetFov) > 0.1) {
            camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-5 * dt));
            camera.updateProjectionMatrix();
        }
        // Actually running in super speed = power on AND moving.
        // Standing still with the power on is stopping: the aura
        // phases back into the user (Merlin Dec 28 late).
        const superRunning = speedMult > 2 && animState === 'FREE_ROAM' && Math.hypot(joy.x || 0, joy.y || 0) > 0.12;
        if (superRunning) {
            trailHistoryRef.current.unshift({ x: playerPos.current.x, y: playerPos.current.y + hopRef.current.y, z: playerPos.current.z, ry: headingRef.current });
            if (trailHistoryRef.current.length > 60) trailHistoryRef.current.pop();
        } else if (trailHistoryRef.current.length) {
            trailHistoryRef.current.pop();
        }
        // FLASH TRAIL (Merlin Dec 29): ghosts stretch along
        // travel and brighten with speed — lightning afterimages,
        // not plain pills. Speed lines streak past the body.
        trailRefs.current.forEach((mesh, i) => {
            if (!mesh) return;
            const h = trailHistoryRef.current[(i + 1) * 4];
            mesh.visible = !!h && i < flashLaw.ghostCount;
            if (h && mesh.visible) {
                mesh.position.set(h.x, h.y + 1, h.z); mesh.rotation.y = h.ry;
                mesh.scale.set(1, 1, flashLaw.ghostStretch);
                if (trailMats[i]) trailMats[i].opacity = flashLaw.ghostOpacity * (1 - i / 14);
            }
        });
        speedLineRefs.current.forEach((mesh, i) => {
            if (!mesh) return;
            mesh.visible = superRunning && i < flashLaw.speedLineCount;
            if (!mesh.visible) return;
            const a = (i / 24) * Math.PI * 2 + state.clock.elapsedTime * 2.2;
            const r = 1.1 + (i % 5) * 0.45;
            const back = ((i * 37) % 10) / 10 * 6 - 1;
            const hx = Math.sin(headingRef.current), hz = Math.cos(headingRef.current);
            mesh.position.set(
                playerPos.current.x + Math.cos(a) * r - hx * back,
                playerPos.current.y + hopRef.current.y + 0.4 + (i % 7) * 0.32,
                playerPos.current.z + Math.sin(a) * r - hz * back);
            mesh.rotation.y = headingRef.current;
            mesh.scale.set(1, 1, flashLaw.speedLineLength);
            if (mesh.material) mesh.material.opacity = flashLaw.speedLineOpacity;
        });
        // Phasing aura (Merlin Dec 28 late): flows OUT of the
        // character up to full height when the run starts, and
        // upon stopping phases BACK INTO the user — never a
        // pop-in/pop-out shell. The light-loop wrap itself
        // streams upward while flowed out, same motion family
        // as the towers. Breathing pulse rides on top.
        if (auraRef.current) {
            auraFlowRef.current = superSpeedAuraFlow(auraFlowRef.current, superRunning, dt);
            const pose = superSpeedAuraPose(auraFlowRef.current);
            auraRef.current.visible = pose.visible;
            if (pose.visible) {
                const t = state.clock.elapsedTime;
                const pulse = Math.sin(t * flashLaw.auraPulseHz);
                // Base anchored at the feet: centre rises with
                // scaleY, so the aura grows to full height.
                auraRef.current.position.set(playerPos.current.x, playerPos.current.y + hopRef.current.y + pose.scaleY, playerPos.current.z);
                auraRef.current.rotation.y = headingRef.current;
                const s = (1 + pulse * 0.07) * pose.scaleXZ;
                auraRef.current.scale.set(s, pose.scaleY * (1 + pulse * 0.03), s);
                auraMat.opacity = (flashLaw.auraOpacity + pulse * 0.18) * pose.opacity; // stronger orb aura
                auraWrapRef.current = (auraWrapRef.current + dt * auraFlowRef.current * (1.2 + flashLaw.heat * 2.4)) % 1;
                if (auraMat.map) auraMat.map.offset.set(0, -auraWrapRef.current);
            }
        }
        // Arms: martial strikes swing the taught limb; stowed
        // weapon rides back/hip/side, drawn weapon in hand.
        const cv = combatVisualRef ? combatVisualRef.current : null;
        if (animState === 'FREE_ROAM') {
            const sinceStrike = cv && cv.strikeAt ? Date.now() - cv.strikeAt : 1e9;
            const swing = sinceStrike < 320 ? Math.sin((sinceStrike / 320) * Math.PI) : 0;
            const limb = cv ? cv.limb : null;
            // Capsule arms are the FALLBACK body only — hidden the
            // moment the character model is ready, so there is
            // exactly one pair of arms (the model's), aligned.
            const modelReady = !!(embRef.current.handleFor('self') && embRef.current.handleFor('self').isReady());
            if (rightArmRef.current) rightArmRef.current.visible = !modelReady;
            if (leftArmRef.current) leftArmRef.current.visible = !modelReady;
            if (!modelReady) {
                if (rightArmRef.current) rightArmRef.current.rotation.x = limb && limb.startsWith('right') ? -1.9 * swing : -0.25 * swing;
                if (leftArmRef.current) leftArmRef.current.rotation.x = limb && limb.startsWith('left') ? -1.9 * swing : -0.25 * swing;
            }
            // Strike roll rides the gait group (below), NEVER
            // avatarWalkingRef.rotation: that group's quaternion
            // is slerped to the heading, and writing one Euler
            // channel on it flips the body upside-down at heading
            // ~pi (XYZ sync decomposes yaw-pi as (pi,0,pi); zeroing
            // z leaves x=pi — Hulk inverted in Merlin's footage).
            strikeRollRef.current = limb && limb.includes('leg') ? 0.35 * swing : 0;
        }
        if (stowedWeaponRef.current) {
            const pose = stowPoseFor(cv ? cv.weaponClass : 'unarmed');
            stowedWeaponRef.current.visible = !!(cv && cv.weaponClass && cv.weaponClass !== 'unarmed' && !cv.on);
            if (pose === 'back') stowedWeaponRef.current.position.set(0.22, 1.45, 0.34);
            else if (pose === 'hip') stowedWeaponRef.current.position.set(0.42, 0.85, 0.1);
            else stowedWeaponRef.current.position.set(-0.42, 1.0, 0.12);
            stowedWeaponRef.current.rotation.z = pose === 'back' ? 0.6 : 0.15;
        }
        if (stowedWeaponRef.current) {
            showWeaponVariant(stowedWeaponRef.current, cv ? cv.weaponClass : null);
        }
        // ONE-WEAPON LAW (Merlin correction Dec 22): only the
        // equipped weapon is held, by its proper grip, tips up;
        // every unused weapon stays in the backpack. The drawn
        // weapon swings through the strike arc.
        // GRIP ATTACH (Merlin, Dec 28 footage: saber/gun floating
        // beside Thanos's hand): the fixed offset below is only
        // the FALLBACK for the capsule body / a rig with no hand
        // bone. When the character model is ready, the grip is
        // re-parked on the actual right-hand bone AFTER the pose
        // driver runs (see attachWeaponToHand below the self
        // update) — a fixed point is never a grip: the arm hangs,
        // counter-rotates and breathes away from it.
        const strikeAgeS = cv && cv.strikeAt ? (Date.now() - cv.strikeAt) / 1000 : 99;
        const dual = dualWieldPose({
            hand: cv ? cv.strikeHand : 'main',
            ageS: strikeAgeS,
            guarding: !!(cv && cv.on && aimingRef.current),
            // Projectile classes carry level, track aim pitch and
            // recoil up — never the melee arc (Dec 28 audit).
            weaponClass: cv ? cv.weaponClass : null,
            lookPitch: camCurrentRef.current.pitch || 0,
        });
        if (drawnWeaponRef.current) {
            drawnWeaponRef.current.visible = !!(cv && cv.on && cv.weaponClass && cv.weaponClass !== 'unarmed' && cv.weaponClass !== 'builtin');
            showWeaponVariant(drawnWeaponRef.current, cv ? cv.weaponClass : null);
            const accS = isYoda(walkerCharacterId) ? 0.33 : 1; drawnWeaponRef.current.position.set(0.48 * accS, (1.05 + dual.main.y) * accS, (-0.35 + dual.main.z) * accS); // fallback only; grip re-parks on hand bone below
            // SWORD OPERATION (Dec 28 footage): a drawn saber/blade
            // swings its STYLE combo form (saber-flow for a
            // lightsaber, the character's Argon cutlass/rapier
            // style for steel), not one generic arc. Grip position
            // is re-parked on the hand bone below; this is the
            // blade's orientation through the form.
            const swordOp = swordOperatorPose({
                characterId: walkerCharacterId,
                weaponClass: cv ? cv.weaponClass : null,
                step: cv ? cv.strikeStep : 0,
                ageS: strikeAgeS,
                guarding: !!(cv && cv.on && aimingRef.current),
            });
            if (swordOp && swordOp.blade) {
                // SABER ARC (Dec 28): the weapon group takes the
                // form's full blade Euler in YXZ (yaw sweeps the
                // arc, pitch = blade height, roll = diagonal
                // plane). The old XYZ compose of the scaled ARM
                // angles (-0.18+rx, ry, 0.12+rz*0.8) twisted the
                // plane and wagged out-and-back; the arm bones
                // still pose from swordOp.arm via the driver,
                // and the grip origin parks on that hand below,
                // so hilt stays in the fist through the combo.
                // Duel flourish (Dec 28 late): a saber blade
                // never parks — wrist roll from the duel law
                // rides the arc (small, clamped by the form).
                const duelRoll = cv && cv.weaponClass === 'saber'
                    ? saberDuelPose({
                        step: cv.strikeStep || 0,
                        p: Math.min(1, strikeAgeS / 0.38),
                        guarding: !!(cv.on && aimingRef.current) && strikeAgeS >= 0.38,
                        counter: !!(cv.on && aimingRef.current) && strikeAgeS < 0.38,
                    }).bladeRoll * 0.35
                    : 0;
                drawnWeaponRef.current.rotation.set(
                    swordOp.blade.rx, swordOp.blade.ry,
                    swordOp.blade.rz + duelRoll, 'YXZ');
                // Capsule/no-bone fallback hand path follows the
                // arc's hand offsets (bone attach overrides).
                drawnWeaponRef.current.position.set(
                    (0.48 + swordOp.arm.x) * accS,
                    (1.05 + swordOp.arm.y) * accS,
                    (-0.35 + swordOp.arm.z) * accS);
            } else {
                // Staff form roll (side strike / figure-eight /
                // low sweep turn the shaft through the arc).
                const staffRoll = cv && cv.weaponClass === 'staff' && cv.on
                    ? staffCombatPose({ step: cv.strikeStep || 0, p: Math.min(1, strikeAgeS / 0.46), guarding: !!aimingRef.current }).staffRoll
                    : 0;
                // Axe edge alignment: roll keeps the edge leading
                // the arc plane (diagonal/sweep/hook), haft block
                // cocks the head up while aiming.
                const axeRoll = cv && cv.weaponClass === 'axe' && cv.on
                    ? axeCombatPose({ step: cv.strikeStep || 0, p: Math.min(1, strikeAgeS / 0.56), guarding: !!aimingRef.current && strikeAgeS >= 0.56 }).axeRoll
                    : 0;
                drawnWeaponRef.current.rotation.set(
                    dual.main.rx, dual.main.ry || 0, dual.main.rz + staffRoll + axeRoll, 'YXZ');
            }
        }
        const yoda = isYoda(walkerCharacterId);
        if (offhandWeaponRef.current) {
            // One-weapon law: nothing is ever held in the free hand.
            offhandWeaponRef.current.visible = false;
        }
        if (staffRef.current) {
            // YODA'S STAFF (Merlin Dec 22): staff OR saber, never
            // both — the staff shows only when nothing is equipped
            // (cv.staffHeld from the page's freeHandFor read).
            // Walking = cane like Merlin/Gandalf; combat = Jet Li
            // Forbidden Kingdom staff forms, never still.
            staffRef.current.visible = yoda && animState === 'FREE_ROAM'
                && !!(cv && cv.staffHeld);
            showWeaponVariant(staffRef.current, 'staff');
            if (staffRef.current.visible) {
                const pose = yodaStaffPose({
                    mode: cv && cv.on ? 'combat' : 'walk',
                    moving: walkModeRef.current !== 'idle',
                    tS: state.clock.elapsedTime,
                    step: cv ? cv.strikeStep : 0,
                    strikeAgeS,
                });
                staffRef.current.position.set(pose.pos.x * 0.33, pose.pos.y * 0.33, pose.pos.z * 0.33);
                staffRef.current.rotation.set(pose.rot.x, pose.rot.y, pose.rot.z);
            }
        }

        // ELEMENTAL STAFF ORB (Merlin Dec 28 late): every staff
        // instance (drawn, stowed, Yoda's) wears the wizard's
        // element wrap + effect; the orb swells with the cast
        // tier of the form being thrown, ward while guarding.
        {
            const orbTier = cv && cv.weaponClass === 'staff' && cv.on
                ? staffCombatPose({ step: cv.strikeStep || 0, p: Math.min(1, strikeAgeS / 0.46), guarding: !!aimingRef.current }).castTier
                : 'bolt';
            const orbElement = cv ? (cv.element || null) : null;
            const tNow = state.clock.elapsedTime;
            updateStaffOrbSlot(drawnWeaponRef.current, orbElement, orbTier, tNow, dt);
            updateStaffOrbSlot(stowedWeaponRef.current, orbElement, 'bolt', tNow, dt);
            updateStaffOrbSlot(staffRef.current, orbElement, orbTier, tNow, dt);
            // Publish the staff head itself as the elemental
            // shot source for the page's attack logic.
            if (engineStateRef && engineStateRef.current) {
                engineStateRef.current.staffHead = staffHeadWorld(drawnWeaponRef.current, staffRef.current);
                // Muzzle published AFTER pose+grip below (Dec 29
                // late): here it read the fallback offset before
                // the hand-bone re-park — beside the real barrel.
            }
        }

        if (animState === 'DRIVING' && tunnelRef.current) {
            // RISING TUNNEL RIDE (Merlin Dec 20): inside or outside
            // surface by approach; path-following, gravity on the
            // climb, camera behind centred on the rider's up.
            wasDriving.current = true;
            const tr = tunnelRef.current;
            const throttle = Math.max(-1, Math.min(1, joy.y || 0));
            const stepped = tunnelStep(tr, dt, throttle === 0 ? 0.6 : throttle); // rider-relative throttle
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
            // Face the TRAVEL direction (Dec 29: reverse rides
            // faced +tangent while travelling -tangent, camera
            // looking the wrong way down the tube).
            const travel = tr.direction < 0 ? -1 : 1;
            tempVec2.set(-fr.tangent[0] * travel, -fr.tangent[1] * travel, -fr.tangent[2] * travel).normalize(); // local +z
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
                velocity.current.set(0, 0, (stepped.exit === 'start' ? -1 : 1) * Math.max(6, Math.abs(tr.speed) * 0.7));
                bikeSteer.current = Math.atan2(-fr.tangent[0] * travel, -fr.tangent[2] * travel);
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
                // Tube shell is never ground (Dec 29): the down
                // ray snapping to DRIVE_Tunnel pinned the bike
                // to the shell wall; deck/ramp/floors only.
                if (typeof o.name === 'string' && o.name.startsWith('DRIVE_') && o.name !== 'DRIVE_Tunnel') driveGround.push(o);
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
                if (groundHit.object.name === 'DRIVE_TunnelDeck' || groundHit.object.name === 'DRIVE_Ramp') {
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
                // Deck/ramp are floors, never walls — the steep
                // inside deck ahead read as a wall and zeroed
                // speed before capture (Merlin Dec 21). The shell
                // is not a wall while riding the inside lane.
                if (objName === 'DRIVE_TunnelDeck' || objName === 'DRIVE_Ramp') return false;
                // No-barrier law (Merlin Dec 26 18:40): the tunnel
                // shell/arc is never a wall — inside, outside or
                // through the mouth, both ways. Capture decides
                // the ride; the tube never stops the rider.
                if (objName.startsWith('DRIVE_Tunnel')) return false;
                return isWallHitName(objName);
            });

            if (wallHit && wallHit.distance < 2.5 && velocity.current.z > 0
                && !tunnelNearShell(currentPosRef.current.x, currentPosRef.current.y, currentPosRef.current.z)) velocity.current.z = 0; 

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
            if (!tunnelRef.current && (Math.abs(velocity.current.z) > 0.1 || Math.abs(joy.y || 0) > 0.35) && Date.now() > tunnelCooldownRef.current) {
                // Travel direction, not nose direction: reversing
                // flips it. Capture travelling EITHER way (Merlin
                // Dec 28: entering from the far mouth blocked
                // him — no capture, the ground ray yanked the
                // bike over the shell/deck). Only the two exit
                // loops are refused (tunnelCaptureAllowed):
                // backing out of the start mouth (Dec 21 loop)
                // and riding out of the far mouth.
                const travelSign = Math.abs(velocity.current.z) > 0.1
                    ? (velocity.current.z < 0 ? -1 : 1)
                    : ((joy.y || 0) < 0 ? -1 : 1);
                const cap = tunnelCapture(
                    [currentPosRef.current.x, currentPosRef.current.y, currentPosRef.current.z],
                    [localForward.x * travelSign, localForward.y * travelSign, localForward.z * travelSign]);
                // Either bike rides either tube (Dec 29: the
                // wrong-bike gate refused capture and the deck
                // stopped him); the tunnel's bike becomes active.
                if (cap && tunnelCaptureAllowed(cap)) {
                    activeBike.current = cap.tunnel === 'underworld' ? 'underworld' : 'surface';
                    tunnelRef.current = { ...cap, speed: cap.direction * Math.max(12, Math.abs(velocity.current.z)), lateral: cap.lateral || 0 };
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
                // Seed the persistent look to the bike's forward
                // (where the user was looking while driving) —
                // no swing back to the pre-ride on-foot yaw.
                camTargetRef.current = seedCameraLook(camTargetRef.current, tempEuler.y, 0);
                camCurrentRef.current = seedCameraLook(camCurrentRef.current, tempEuler.y, 0);
                currentEuler.current.set(0, tempEuler.y, 0, 'YXZ');
                targetEuler.current.copy(currentEuler.current);

                // Dismounting in the tunnel lands ON the deck
                // (the band law dropped him to city level inside
                // the tube, or snapped him to the clouds).
                const dismountDeckY = tunnelDeckGroundY(pRef.current.x, pRef.current.y, pRef.current.z);
                // Off-deck, land on the ground under the bike
                // (plot slab included), eye 1.7 over it — flat
                // level dropped the walker inside platforms.
                let targetNormalY = dismountDeckY != null ? dismountDeckY + 1.6
                    : isGhostMode ? -548.3
                    : plazaGroundYAt(pRef.current.x, pRef.current.z, pRef.current.y) + 1.7;

                playerPos.current.set(pRef.current.x, targetNormalY, pRef.current.z);
            }

            // Walking law (stable camera, Dec 21): movement is
            // CAMERA-RELATIVE — stick up runs where the camera
            // looks, right runs camera-right, while moving,
            // firing and ADS. Character heading eases to the
            // movement direction; camera never chases heading,
            // so no ricochet/spin feedback loop exists. ADS
            // (Enyo): face camera forward, strafe, slower.
            // Backpedal setting: stick down retreats facing
            // camera forward. Turn & run stays the default.
            const camYaw = camCurrentRef.current.yaw;
            // Locked: the character faces the target (strafe
            // law) — movement stays camera-relative, heading
            // holds the lock instead of the stick direction.
            const lockNow = getCurrentLock('skyscraper');
            const lockYaw = lockNow && lockNow.aimPoint
                ? Math.atan2(-(lockNow.aimPoint.x - playerPos.current.x),
                    -(lockNow.aimPoint.z - playerPos.current.z))
                : null;
            const grappleOwns = !!(grappleRef.current && grappleRef.current.ownsWalker());
            const move = (flameCutscene || grappleOwns) ? null : cameraRelativeMove(camYaw, joy, {
                speed: WALK_SPEED * speedMult, ads: !!aiming,
            });
            // Barrel = aim while firing (Dec 29 late).
            const cvAim = combatVisualRef ? combatVisualRef.current : null;
            const gunFiring = !!(cvAim && cvAim.on && isProjectileClass(cvAim.weaponClass)
                && cvAim.strikeAt && Date.now() - cvAim.strikeAt < 500);
            let targetVx = 0, targetVz = 0;
            if (move) {
                if (lockYaw !== null) {
                    headingRef.current = turnHeadingToward(headingRef.current, lockYaw, dt, 14);
                    targetVx = move.vx; targetVz = move.vz;
                    walkModeRef.current = 'locked';
                } else if (aiming || gunFiring) {
                    headingRef.current = turnHeadingToward(headingRef.current, camYaw, dt, 14);
                    targetVx = move.vx; targetVz = move.vz;
                    walkModeRef.current = 'ads';
                } else if (backMode === 'backpedal' && (joy.y || 0) < -0.35) {
                    headingRef.current = turnHeadingToward(headingRef.current, camYaw, dt, 11);
                    targetVx = move.vx * BACKPEDAL_FACTOR;
                    targetVz = move.vz * BACKPEDAL_FACTOR;
                    walkModeRef.current = 'backpedal';
                } else {
                    headingRef.current = turnHeadingToward(headingRef.current, move.desiredHeading, dt, 11);
                    targetVx = move.vx; targetVz = move.vz;
                    walkModeRef.current = Math.abs(move.rel) > 0.9 ? 'strafe-turn' : 'walk';
                }
            } else {
                if (lockYaw !== null) {
                    headingRef.current = turnHeadingToward(headingRef.current, lockYaw, dt, 14);
                } else if (aiming || gunFiring) {
                    headingRef.current = turnHeadingToward(headingRef.current, camYaw, dt, 14);
                }
                walkModeRef.current = 'idle';
            }
            if (onSprint && Math.hypot(joy.x || 0, joy.y || 0) > 0.85 && speedMult <= 2 && !aiming) {
                sprintAccRef.current += dt;
                if (sprintAccRef.current >= 0.5) {
                    onSprint(sprintAccRef.current);
                    sprintAccRef.current = 0;
                }
            } else {
                sprintAccRef.current = 0;
            }
            const blend = 1 - Math.exp(-(hopRef.current.y > 0.05 ? 3.2 : 10) * dt);
            walkVelRef.current.x += (targetVx - walkVelRef.current.x) * blend;
            walkVelRef.current.z += (targetVz - walkVelRef.current.z) * blend;
            playerPos.current.x += walkVelRef.current.x * dt;
            playerPos.current.z += walkVelRef.current.z * dt;
            currentEuler.current.y = camCurrentRef.current.yaw;
            currentEuler.current.x = camCurrentRef.current.pitch;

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

                // Tunnel ground OVERRIDES the level band (Merlin
                // Dec 28: max(band, deck) yanked him off the
                // underworld deck to city level at y=-500, left
                // him walking on air at the mouth, and snapped
                // the surface deck to cloud level at y=-200).
                // On deck/ramp that surface is the ground, up
                // and down, both tunnels, both directions.
                const walkGround = walkGroundY(playerPos.current.x, playerPos.current.y, playerPos.current.z, isGhostMode);
                let targetNormalY = walkGround.targetY;
                const onDeck = walkGround.onDeck;
                // Plot platforms (Dec 28 floor law): the stepped
                // slabs stand 0.75 m proud of the city floor and
                // ground was flat, so the character walked
                // through every plot platform. Eye rides 1.7
                // over the tread underfoot, like the street.
                // Deck law above still overrides inside tunnels.
                if (!onDeck && !isGhostMode && playerPos.current.y <= -200 && playerPos.current.y >= -500) {
                    const plotY = plazaPlotGroundY(playerPos.current.x, playerPos.current.z);
                    if (plotY != null) targetNormalY = Math.max(targetNormalY, plotY + 1.7);
                }
                // Ground safety (fe8b footage: black fall/flip):
                // portal-scale height changes are teleports, snap
                // instead of lerping 480 m through the void;
                // small ramp steps ease dt-based. Below the
                // underworld floor, respawn safe at the tower
                // door facing it — never the far side.
                if (playerPos.current.y < -560) {
                    const doorstep = elevatorArrivalPose(0).player;
                    playerPos.current.set(doorstep[0], doorstep[1], doorstep[2]);
                    headingRef.current = 0;
                    walkVelRef.current.x = 0; walkVelRef.current.z = 0;
                } else if (Math.abs(playerPos.current.y - targetNormalY) > 40) {
                    playerPos.current.y = targetNormalY;
                } else {
                    // On the steep deck track tight (Super Speed
                    // climbs ~100 m/s of slope; a lazy lerp lags
                    // metres under the deck and loses it).
                    const rate = onDeck ? 30 : 10;
                    playerPos.current.y += (targetNormalY - playerPos.current.y) * (1 - Math.exp(-rate * dt));
                    // Step UP plants instantly (Dec 28): easing up
                    // to a platform/stair/deck left feet clipping
                    // through it for the whole settle. Easing
                    // down off a platform still settles smooth.
                    if (targetNormalY > playerPos.current.y) playerPos.current.y = targetNormalY;
                }
                
                if (!isGhostMode && !inMilesRoom) applySkyscraperCollision({ position: playerPos.current });

                // Tunnel freeze never-trap (Merlin Dec 28: "it
                // wants to, but then it freezes"): pushing the
                // stick on/near a deck for >1.2 s while barely
                // moving places him on the deck centreline at
                // the nearest mouth instead of freezing in the
                // shell. Real movement resets the detector.
                {
                    const stuck = stepStuckDetector(tunnelStuckRef.current, {
                        inputMag: Math.hypot(joy.x || 0, joy.y || 0),
                        x: playerPos.current.x, z: playerPos.current.z,
                        dt, nearTunnel: onDeck || tunnelNearShell(playerPos.current.x, playerPos.current.y, playerPos.current.z),
                    });
                    tunnelStuckRef.current = stuck.state;
                    if (stuck.escape) {
                        const esc = tunnelEscapePoint(
                            playerPos.current.x, playerPos.current.y, playerPos.current.z);
                        if (esc) {
                            playerPos.current.set(esc.x, esc.y, esc.z);
                            walkVelRef.current.x = 0; walkVelRef.current.z = 0;
                            // Face OUT of the mouth (camera too):
                            // stick-up then walks away from the
                            // trap instead of straight back in.
                            if (Number.isFinite(esc.heading)) {
                                headingRef.current = esc.heading;
                                camTargetRef.current = seedCameraLook(camTargetRef.current, esc.heading, 0);
                                camCurrentRef.current = seedCameraLook(camCurrentRef.current, esc.heading, 0);
                            }
                        }
                    }
                }

                // Lightning entrance (Merlin Dec 28 2026),
                // BOTH front levels (city floor + cloud):
                // motion sensor 20 m out opens the door as
                // you approach; walking through into the
                // white light enters at the blinding peak.
                // Spawn/lobby rest inside 20 m — standing
                // still never opens it, approaching does.
                if (!isGhostMode && typeof window !== 'undefined') {
                    const dist = lightningDoorDist(playerPos.current.x, playerPos.current.z);
                    const inFront = playerPos.current.z > LIGHTNING_DOOR.doorZ;
                    if (lightningSensorFire(doorSensorPrevRef.current, dist, inFront)) {
                        window.dispatchEvent(new CustomEvent(LIGHTNING_DOOR.eventName,
                            { detail: { id: 'outside', mode: 'sensor' } }));
                    }
                    doorSensorPrevRef.current = dist;
                    // Walk-through: reaching the door zone
                    // (arm-on-exit, so spawn/restore inside
                    // never auto-enters) registers the pass.
                    const doorStep = stepPortalTrigger(doorTriggerRef.current,
                        insidePortal(TOWER_DOOR_PORTAL, playerPos.current.x, playerPos.current.z)
                        || insideFrontDoorReach(playerPos.current.x, playerPos.current.z));
                    doorTriggerRef.current = doorStep.state;
                    if (doorStep.fire) {
                        window.dispatchEvent(new CustomEvent(LIGHTNING_DOOR.eventName,
                            { detail: { id: 'outside', mode: 'reach' } }));
                    }
                }

            } else {
                // Strict bounds for internal rooms
                playerPos.current.x = Math.max(-28, Math.min(28, playerPos.current.x));
                playerPos.current.z = Math.max(-28, Math.min(28, playerPos.current.z));
                playerPos.current.y = 0;
                // DROP PORTAL (Merlin Dec 28 2026): right side
                // of the hall — step on the ring to drop to
                // the main floor. Arm-on-exit: spawn/restore
                // inside the ring never auto-fires.
                if (!isGhostMode && dropPortalOnFloor(currentFloor)) {
                    const dropStep = stepPortalTrigger(dropTriggerRef.current,
                        insidePortal(TOWER_DROP_PORTAL, playerPos.current.x, playerPos.current.z));
                    dropTriggerRef.current = dropStep.state;
                    if (dropStep.fire) dropToMainFloor();
                }
                // EXIT door walk trigger (Dec 28): Floor 1 only,
                // walking south into the inside door face plays
                // the seam-door video and exits at the blinding
                // peak. Arm-on-exit: spawn (z=10) never auto-fires.
                if (!isGhostMode && currentFloor === 1) {
                    const atExit = insideExitDoorReach(
                        playerPos.current.x, playerPos.current.z);
                    const exitStep = stepPortalTrigger(exitDoorTriggerRef.current, atExit);
                    exitDoorTriggerRef.current = exitStep.state;
                    if (exitStep.fire && typeof window !== 'undefined') {
                        window.dispatchEvent(new CustomEvent(LIGHTNING_DOOR.eventName,
                            { detail: { id: 'inside', playOnly: false } }));
                    }
                }
            }

            // Grapple pull/perch overrides the ground lerp above
            // (floor 0 only; interiors keep their strict bounds).
            if (currentFloor === 0 && grappleRef.current) grappleRef.current.step(dt);

            // Portal plane law: walk forward through a hall
            // portal's exact plane — boom, that world. Centre
            // portal z=-20 (god/world/assigned floors), room
            // portals ring at their frame positions.
            if (currentFloor !== 0 && prevPlayerPosRef.current && Date.now() > portalCooldownRef.current) {
                const prev = prevPlayerPosRef.current;
                const portals = hallPortals(currentFloor);
                for (let i = 0; i < portals.length; i++) {
                    const centrePortal = i === 0;
                    const px = centrePortal ? 0 : -22 + (i % 6) * 8.8;
                    const pz = centrePortal ? -20 : -14 + Math.floor(i / 6) * 12;
                    const crossed = (prev.z - pz) * (playerPos.current.z - pz) <= 0
                        && Math.abs(prev.z - playerPos.current.z) > 0.001
                        && Math.abs(playerPos.current.x - px) < (centrePortal ? 3.4 : 2.45);
                    if (crossed) {
                        portalCooldownRef.current = Date.now() + 8000;
                        // Portal transportation system, not a
                        // plain link: suck-in video + nano
                        // loading + vortex tube ride (page).
                        if (onPortalTransport) onPortalTransport(portals[i]);
                        else window.location.assign(portals[i].route);
                        break;
                    }
                }
            }
            prevPlayerPosRef.current = { x: playerPos.current.x, z: playerPos.current.z };

            // 🚀 ANIMATE THE AVATAR
            playerEuler.current.y = headingRef.current;

            if (avatarWalkingRef.current) {
                avatarWalkingRef.current.position.copy(playerPos.current);
                avatarWalkingRef.current.position.y += hopRef.current.y;
                tempEuler.set(0, playerEuler.current.y, 0, 'YXZ');
                targetQuat.setFromEuler(tempEuler);
                // dt-based facing ease (was per-frame 0.2 — the
                // faulty orientation lag in Merlin's footage).
                avatarWalkingRef.current.quaternion.slerp(
                    targetQuat, 1 - Math.exp(-13 * dt));
            }
            // Heavy gait (Hulk/Thanos walk/sprint like the Hulk,
            // jump arc orientation): bob/lean/roll/arm swing on
            // the gait group, facing heading, backpack to camera.
            if (prevHopYRef.current > 0.05 && hopRef.current.y === 0) {
                landedAtRef.current = Date.now();
                jumpStreakRef.current = landJumpStreak(jumpStreakRef.current);
            }
            prevHopYRef.current = hopRef.current.y;
            {
                const heavy = isHeavyCharacter(walkerCharRef.current);
                const groundSpeed = Math.hypot(walkVelRef.current.x, walkVelRef.current.z);
                const gaitPrev = gaitPrevRef.current;
                const gaitAccel = dt > 0 ? (groundSpeed - gaitPrev.speed) / dt : 0;
                let gaitYawRate = dt > 0
                    ? Math.atan2(Math.sin(headingRef.current - gaitPrev.heading),
                        Math.cos(headingRef.current - gaitPrev.heading)) / dt : 0;
                gaitPrev.speed = groundSpeed;
                gaitPrev.heading = headingRef.current;
                const pose = gaitPose({
                    speedMps: groundSpeed,
                    sprintMps: 9,
                    tSeconds: state.clock.elapsedTime,
                    heavy,
                    airborne: hopRef.current.y > 0.05,
                    vy: hopRef.current.v,
                    landedAgoMs: landedAtRef.current ? Date.now() - landedAtRef.current : null,
                    phase: gaitPhaseRef.current,
                    accelMps2: gaitAccel, courage: true,
                    yawRate: gaitYawRate,
                });
                gaitPhaseRef.current += pose.cadence * dt;
                if (gaitGroupRef.current) {
                    gaitGroupRef.current.position.y = (currentFloor === 0 ? -1.6 : 0) + pose.bob; // playerPos is eye height on floor 0; model feet on ground
                    // Lean INTO the forward (-Z): rotation.x
                    // positive tips the top toward the backpack.
                    gaitGroupRef.current.rotation.x = gaitLeanRotationX(pose.lean);
                    gaitGroupRef.current.rotation.z = Math.max(-0.45, Math.min(0.45, pose.roll + (strikeRollRef.current || 0)));
                    gaitGroupRef.current.scale.set(1, pose.squash, 1);
                    const accScale = isYoda(walkerCharRef.current) ? 0.33 : 1;
                    [rightArmRef, leftArmRef, stowedWeaponRef, drawnWeaponRef, offhandWeaponRef, staffRef].forEach((r) => { if (r.current) r.current.scale.setScalar(accScale); });
                    if (drawnWeaponRef.current) drawnWeaponRef.current.scale.setScalar(accScale * (1 - adsBlendRef.current * 0.28)); // Dec29 ADS gun filled screen
                    if (backpackGroupRef.current) {
                        backpackGroupRef.current.position.set(BACKPACK_LOCAL.x * accScale, BACKPACK_LOCAL.y * accScale, BACKPACK_LOCAL.z * accScale);
                        // STRAIGHTENED (Merlin Dec 28 late): counter
                        // the gait lean/roll/squash so the pack face
                        // stays square and upright to the camera.
                        const straight = backpackStraighten({
                            gaitLeanX: gaitGroupRef.current.rotation.x,
                            gaitRollZ: gaitGroupRef.current.rotation.z,
                            gaitSquashY: pose.squash,
                        });
                        backpackGroupRef.current.rotation.set(straight.rotationX, straight.rotationY, straight.rotationZ);
                        backpackGroupRef.current.scale.set(accScale, accScale * straight.scaleY, accScale);
                    }
                    if (rightArmRef.current) rightArmRef.current.position.set(0.42 * accScale, 1.55 * accScale, 0);
                    if (leftArmRef.current) leftArmRef.current.position.set(-0.42 * accScale, 1.55 * accScale, 0);
                    if (nativeAvatarRef.current) nativeAvatarRef.current.scale.setScalar(accScale);
                }
                const cvNow = combatVisualRef ? combatVisualRef.current : null;
                const striking = cvNow && cvNow.strikeAt && Date.now() - cvNow.strikeAt < 320;
                const gaitModelReady = !!(embRef.current.handleFor('self') && embRef.current.handleFor('self').isReady());
                if (rightArmRef.current) rightArmRef.current.visible = !gaitModelReady;
                if (leftArmRef.current) leftArmRef.current.visible = !gaitModelReady;
                if (!striking && animState === 'FREE_ROAM' && !gaitModelReady) {
                    if (rightArmRef.current) {
                        rightArmRef.current.rotation.x = pose.armSwing;
                        rightArmRef.current.rotation.z = pose.armSpread;
                    }
                    if (leftArmRef.current) {
                        leftArmRef.current.rotation.x = -pose.armSwing;
                        leftArmRef.current.rotation.z = -pose.armSpread;
                    }
                }
            }

            // 🚀 WAVE 2: the embodied self lives inside the avatar
            // group (it inherits this position + facing). The
            // capsule is the native body: visible until the model
            // is ready, back instantly if the pick clears or the
            // load failed.
            const selfHandle = embRef.current.handleFor('self');
            chainOriginRef.current = null; // re-read from the posed free hand below, else fallback
            if (nativeAvatarRef.current) {
                nativeAvatarRef.current.visible = !(selfHandle && selfHandle.isReady());
            }
            if (selfHandle && selfHandle.isReady()) {
                const selfMoving = Math.hypot(walkVelRef.current.x, walkVelRef.current.z) > 0.35;
                // Airborne: driver idles (legs never cycle mid-arc);
                // the gait layer owns jump orientation — upright,
                // forward, backpack to camera, whole arc + landing.
                const cvStrike = combatVisualRef ? combatVisualRef.current : null;
                const strikeAge = cvStrike && cvStrike.strikeAt ? Date.now() - cvStrike.strikeAt : 1e9;
                // Projectile weapons recoil, they do not punch
                // (Dec 26 arm/gun; Dec 28: ALL projectile classes
                // — firearm, native, bow, staff, portal, thrown
                // spear — take the walk/idle + recoil-up path).
                const gunStrike = cvStrike && isProjectileClass(cvStrike.weaponClass);
                const swordGuarding = !!(cvStrike && cvStrike.on && aimingRef.current);
                const swordOpNow = (strikeAge < 460 || swordGuarding)
                    ? swordOperatorPose({
                        characterId: walkerCharacterId,
                        weaponClass: cvStrike ? cvStrike.weaponClass : null,
                        step: cvStrike ? cvStrike.strikeStep : 0,
                        ageS: strikeAge / 1000,
                        guarding: swordGuarding && strikeAge >= 460,
                    }) : null;
                if (swordOpNow && animState === 'FREE_ROAM') {
                    // The character OPERATES the saber/blade: style
                    // combo form through the pose driver's sword
                    // branch, grip parked on the posed hand below.
                    selfHandle.update('sword', dt, state.clock.elapsedTime, {
                        weaponSide: 'R', weaponHeld: true, weaponCarry: true, courage: true,
                        weaponClass: cvStrike.weaponClass,
                        lookYaw: Math.atan2(Math.sin(camCurrentRef.current.yaw - headingRef.current), Math.cos(camCurrentRef.current.yaw - headingRef.current)),
                        lookPitch: camCurrentRef.current.pitch || 0,
                        sword: { ...swordOpNow, guarding: swordGuarding && strikeAge >= 460,
                            // Duel body law for a drawn saber only
                            // (steel keeps the plain style body).
                            duel: cvStrike.weaponClass === 'saber' ? {
                                step: cvStrike.strikeStep || 0,
                                phase: Math.min(1, strikeAge / 380),
                                guarding: swordGuarding && strikeAge >= 460,
                                counter: swordGuarding && strikeAge < 460,
                            } : null },
                    });
                } else if (cvStrike && cvStrike.weaponClass === 'staff' && cvStrike.on
                    && (strikeAge < 460 || aimingRef.current) && animState === 'FREE_ROAM') {
                    // WIZARD STAFF COMBAT (Merlin Dec 28 late): two
                    // hands on the staff through the combo form;
                    // aiming holds the middle block. The elemental
                    // cast still fires from the thrust.
                    selfHandle.update('staff', dt, state.clock.elapsedTime, {
                        weaponSide: 'R', weaponHeld: true, weaponCarry: true, courage: true,
                        weaponClass: 'staff',
                        lookYaw: Math.atan2(Math.sin(camCurrentRef.current.yaw - headingRef.current), Math.cos(camCurrentRef.current.yaw - headingRef.current)),
                        lookPitch: camCurrentRef.current.pitch || 0,
                        staff: {
                            step: cvStrike.strikeStep || 0,
                            phase: Math.min(1, strikeAge / 460),
                            guarding: aimingRef.current && strikeAge >= 460,
                            counter: aimingRef.current && strikeAge < 460,
                        },
                    });
                } else if (cvStrike && cvStrike.weaponClass === 'axe' && cvStrike.on
                    && (strikeAge < 560 || aimingRef.current) && animState === 'FREE_ROAM') {
                    // AXE FIGHTING (Merlin Dec 28 late): head-heavy
                    // combo form, 560ms a cut (heavier than staff);
                    // aiming holds the haft block, striking out of
                    // it is the counter chop.
                    selfHandle.update('axe', dt, state.clock.elapsedTime, {
                        weaponSide: 'R', weaponHeld: true, weaponCarry: true, courage: true,
                        weaponClass: 'axe',
                        lookYaw: Math.atan2(Math.sin(camCurrentRef.current.yaw - headingRef.current), Math.cos(camCurrentRef.current.yaw - headingRef.current)),
                        lookPitch: camCurrentRef.current.pitch || 0,
                        axe: {
                            step: cvStrike.strikeStep || 0,
                            phase: Math.min(1, strikeAge / 560),
                            guarding: aimingRef.current && strikeAge >= 560,
                            counter: aimingRef.current && strikeAge < 560,
                        },
                    });
                } else if (cvStrike && cvStrike.weaponClass === 'spear' && cvStrike.on
                    && (strikeAge < 520 || aimingRef.current) && animState === 'FREE_ROAM') {
                    // SPEAR (Merlin Dec 29 research): lan deflect
                    // out / na press down / zha thrust heels-
                    // waist-tip, feint, sweep-hook, overhand;
                    // front hand steers, rear drives, shaft
                    // slides, tip eyebrow height. Aiming holds
                    // lan guard; striking out of it counters.
                    selfHandle.update('spear', dt, state.clock.elapsedTime, {
                        weaponSide: 'R', weaponHeld: true, weaponCarry: true, courage: true,
                        weaponClass: 'spear',
                        lookYaw: Math.atan2(Math.sin(camCurrentRef.current.yaw - headingRef.current), Math.cos(camCurrentRef.current.yaw - headingRef.current)),
                        lookPitch: camCurrentRef.current.pitch || 0,
                        spear: { step: cvStrike.strikeStep || 0,
                            phase: Math.min(1, strikeAge / 460),
                            guarding: aimingRef.current && strikeAge >= 520,
                            counter: aimingRef.current && strikeAge < 520 },
                    });
                } else if (cvStrike && cvStrike.martialMove && strikeAge < 560 && animState === 'FREE_ROAM') {
                    // MARTIAL TECHNIQUE (Merlin Dec 29): the body
                    // throws the named move — jab/cross/hook/
                    // uppercut/kicks/roundhouse/headbutt/elbow/
                    // knee/sweep/block-counter — hip weight
                    // transfer + impact hold in the pose driver.
                    const tech = MARTIAL_TECHNIQUES[cvStrike.martialMove];
                    selfHandle.update('martial', dt, state.clock.elapsedTime, {
                        weaponSide: 'R', weaponHeld: false, courage: true,
                        weaponClass: 'unarmed',
                        lookYaw: Math.atan2(Math.sin(camCurrentRef.current.yaw - headingRef.current), Math.cos(camCurrentRef.current.yaw - headingRef.current)),
                        lookPitch: camCurrentRef.current.pitch || 0,
                        martial: { move: cvStrike.martialMove,
                            phase: Math.min(1, strikeAge / ((tech ? tech.seconds : 0.4) * 1000)),
                            guarding: aimingRef.current && strikeAge >= 400,
                            counter: cvStrike.martialMove === 'block-counter' },
                    });
                } else if (strikeAge < 320 && animState === 'FREE_ROAM' && !gunStrike) {
                    // The model's own arm/leg strikes — single
                    // aligned pair, no cheater arms.
                    const isLeg = cvStrike.limb && cvStrike.limb.includes('leg');
                    selfHandle.update(isLeg ? 'kick' : 'punch', dt, state.clock.elapsedTime, { actionT: strikeAge / 1000, actionDur: 0.32, weaponSide: 'R', weaponHeld: !!(cvStrike && cvStrike.on && cvStrike.weaponClass && cvStrike.weaponClass !== 'unarmed'), weaponClass: cvStrike ? cvStrike.weaponClass : null, courage: true, lookYaw: Math.atan2(Math.sin(camCurrentRef.current.yaw - headingRef.current), Math.cos(camCurrentRef.current.yaw - headingRef.current)), lookPitch: camCurrentRef.current.pitch || 0 });
                } else {
                    { const cvM = combatVisualRef ? combatVisualRef.current : null;
                      const strikeAge = cvM && cvM.strikeAt ? (Date.now() - cvM.strikeAt) / 1000 : 99;
                      const firearm = cvM && isProjectileClass(cvM.weaponClass);
                      let lookRel = camCurrentRef.current.yaw - headingRef.current;
                      lookRel = Math.atan2(Math.sin(lookRel), Math.cos(lookRel));
                      selfHandle.update(hopRef.current.y > 0.05 ? 'idle' : selfMoving ? 'walk' : 'idle', dt, state.clock.elapsedTime, {
                        moveDir: walkModeRef.current === 'backpedal' ? -1 : 1,
                        speed: Math.hypot(walkVelRef.current.x, walkVelRef.current.z), // REAL ground speed: stride/lean conviction (was constant 4.2)
                        lookYaw: lookRel,
                        lookPitch: camCurrentRef.current.pitch || 0,
                        weaponHeld: !!(cvM && cvM.on && cvM.weaponClass && cvM.weaponClass !== 'unarmed'),
                        // The primary is held in the MAIN (right)
                        // hand whatever the roster loadout names
                        // (Thanos's gauntlet is left), and that arm
                        // CARRIES it — guard fold, not the relaxed
                        // hang (Dec 28 floating-weapon footage).
                        weaponSide: 'R',
                        weaponCarry: true,
                        courage: true, // stand straight, chin level (Dec 28 late)
                        weaponClass: cvM ? cvM.weaponClass : null,
                        recoil: firearm ? recoilEnvelope(strikeAge) : 0,
                        // GUN PLAY (Dec 28 late): ADS blend +
                        // shot age drive two-hand clamp/platform/
                        // recoil-return in the pose driver.
                        gun: { ads: adsBlendRef.current, shotAgeS: strikeAge },
                      }); }
                }
                // GRIP ATTACH: pose is written for this frame —
                // now park the drawn weapon's grip origin on the
                // right-hand bone (fist centre), so it rides the
                // carry, the strike and the recoil exactly. No
                // hand bone (creature/billboard) = the fixed
                // fallback offset above stands, honestly.
                if (drawnWeaponRef.current && drawnWeaponRef.current.visible
                    && gaitGroupRef.current) {
                    attachWeaponToHand({
                        weapon: drawnWeaponRef.current,
                        parent: gaitGroupRef.current,
                        modelRoot: selfHost,
                        side: 'R',
                    });
                }
                // CHAIN FROM THE FREE HAND (Merlin, Dec 28): same
                // posed frame, opposite hand — read the LEFT hand
                // bone's fist centre so ChainFx deploys from the
                // attached free hand/arm while the primary stays
                // in the right. No hand bone = capsule fallback
                // below stands.
                const handPos = handWorldPosition({
                    modelRoot: selfHost, side: 'L', out: chainHandVecRef.current,
                });
                chainOriginRef.current = handPos
                    ? { x: handPos.x, y: handPos.y + 478.3, z: handPos.z, side: 'L', originKind: 'free-hand-bone' }
                    : null;
            }
            // MUZZLE TRUTH (Dec 29 late): pose+grip done — read
            // actual barrel tip with fresh world matrices.
            if (engineStateRef && engineStateRef.current) {
                engineStateRef.current.staffHead = staffHeadWorld(drawnWeaponRef.current, staffRef.current);
                const dg = drawnWeaponRef.current;
                const variant = dg && dg.visible ? dg.children.find((c) => c.visible) : null;
                const tip = variant ? variant.children.find((c) => c.name === 'muzzle-tip') : null;
                if (tip) {
                    tip.updateWorldMatrix(true, false);
                    tip.getWorldPosition(_staffHeadV);
                    engineStateRef.current.muzzleWorld = [_staffHeadV.x, _staffHeadV.y, _staffHeadV.z];
                    engineStateRef.current.muzzleClass = variant.name;
                } else {
                    engineStateRef.current.muzzleWorld = null;
                    engineStateRef.current.muzzleClass = null;
                }
            }
            if (!chainOriginRef.current) {
                // Capsule / no-bone fallback: the free-hand offset
                // from the walker (left side, hand height) — still
                // never chest/centre.
                const fb = freeHandChainOrigin({
                    x: playerPos.current.x, z: playerPos.current.z, yaw: headingRef.current,
                });
                chainOriginRef.current = { x: fb.x, y: fb.y, z: fb.z, side: 'L', originKind: 'free-hand' };
            }

            // Companions JOIN formation: side/back slots, never
            // stacked in camera (Earth 2 formation law).
            if (companionGroupRef.current) {
                // Feet planted at EACH companion's own (x, z)
                // (Dec 28): copying the player's height sank a
                // companion through a plot slab whenever its
                // formation slot crossed one the player wasn't
                // on (and floated it over the street vice versa).
                companions.forEach((item, i) => {
                    const mesh = companionMeshesRef.current[item.uid];
                    if (!mesh) return;
                    const species = item.meta && item.meta.species;
                    const entry = companionModelEntry(species);
                    const len = companionRenderLengthM(1, entry ? entry.scaleM : 2, entry ? entry.slug : species);
                    const target = companionFormationTarget(i, len, playerPos.current.x, playerPos.current.z, headingRef.current);
                    if (!mesh.userData.placed) {
                        // Spawn IN the slot — never lerp in from
                        // the world origin through the camera.
                        mesh.position.x = target.x;
                        mesh.position.z = target.z;
                        mesh.userData.placed = true;
                    }
                    mesh.position.x += (target.x - mesh.position.x) * (1 - Math.exp(-3 * dt));
                    mesh.position.z += (target.z - mesh.position.z) * (1 - Math.exp(-3 * dt));
                    // Keep-out: the body never crosses into the
                    // owner/camera space, even when the owner
                    // runs straight at it.
                    const kx = mesh.position.x - playerPos.current.x;
                    const kz = mesh.position.z - playerPos.current.z;
                    const kd = Math.hypot(kx, kz);
                    const keep = companionKeepOutM(len);
                    if (kd > 0.001 && kd < keep) {
                        mesh.position.x = playerPos.current.x + (kx / kd) * keep;
                        mesh.position.z = playerPos.current.z + (kz / kd) * keep;
                    }
                    const ownGroundY = currentFloor === 0
                        ? plazaGroundYAt(mesh.position.x, mesh.position.z, playerPos.current.y)
                        : 0;
                    mesh.position.y = stepPlantedY(mesh.position.y, ownGroundY, dt)
                        + Math.abs(Math.sin(state.clock.elapsedTime * 4 + i)) * 0.05;
                    mesh.rotation.y = headingRef.current;
                });
            }

            // Sentinel dragons: idle perched; Omega Fury wakes
            // the ARES agents — fastest physical route to the
            // target's live position, kill ONLY the target.
            {
                const wantHunt = furyHunt && currentFloor === 0;
                const anyHunt = dragonsRef.current.some((d) => d.state === 'hunt');
                if (wantHunt && !anyHunt && !dragonKillFiredRef.current) {
                    dragonsRef.current = activateDragonSentinels(dragonsRef.current, 'self');
                } else if (!wantHunt && anyHunt) {
                    dragonsRef.current = recallDragonSentinels(dragonsRef.current);
                }
                if (!furyHunt) dragonKillFiredRef.current = false;
                let killDragon = null;
                dragonsRef.current = dragonsRef.current.map((d) => {
                    const { dragon, event } = stepDragonSentinel(
                        d, [playerPos.current.x, playerPos.current.y + 1.2, playerPos.current.z], dt);
                    if (event === 'kill-target' && !dragonKillFiredRef.current) {
                        dragonKillFiredRef.current = true;
                        killDragon = dragon;
                    }
                    const mesh = dragonGroupRefs.current[dragon.id];
                    if (mesh) {
                        mesh.position.set(dragon.pos[0], dragon.pos[1], dragon.pos[2]);
                        // YXZ: yaw first, then pitch/roll in heading
                        // space — XYZ pitched around world axes and
                        // the dragons read as tumbling slabs.
                        mesh.rotation.order = 'YXZ';
                        mesh.rotation.y = dragon.yaw;
                        const pose = dragonPose(dragon, state.clock.elapsedTime);
                        mesh.rotation.x = pose.pitch;
                        mesh.rotation.z = pose.wingFlap * 0.12;
                        mesh.scale.setScalar(dragon.scale * pose.breath);
                    }
                    return dragon;
                });
                if (killDragon) {
                    // All three return to perch at once; the map
                    // above must not overwrite the recall.
                    dragonsRef.current = recallDragonSentinels(dragonsRef.current);
                    if (onDragonKill) onDragonKill(killDragon);
                }
            }

            // STABLE CAMERA (Dec 21): shoulder third person or
            // first-person eye, from the user's persistent yaw/
            // pitch — never heading-derived, never recentering.
            // Player semi-transparent in 3rd (backpack opaque,
            // body never blocks aim); hidden in 1st. ADS pulls
            // over the shoulder, Enyo style.
            camera.up.set(0, 1, 0);
            jumpCamFollowRef.current = stepJumpCameraFollow(jumpCamFollowRef.current, {
                hopY: hopRef.current.y, vy: hopRef.current.v, dt,
            });
            const posePlayer = {
                x: playerPos.current.x,
                y: currentFloor === 0 ? playerPos.current.y : playerPos.current.y + 1.6,
                z: playerPos.current.z,
            };
            const pose = cameraPose(posePlayer,
                { ...camCurrentRef.current, viewMode },
                { adsBlend: adsBlendRef.current, hopY: jumpCamFollowRef.current });
            targetCamPos.set(pose.position.x, pose.position.y, pose.position.z);
            // Ride the orbit pose directly (dampCamera already
            // smooths the yaw). Lerping POSITION toward the pose
            // cut the chord through the player on a fast drag —
            // the slingshot swing-through. No chord, no swing.
            camera.position.copy(targetCamPos);
            if (currentFloor === 0 && !isGhostMode && viewMode !== 'first') applySkyscraperCollision(camera);
            if (currentFloor !== 0 && viewMode !== 'first') {
                camera.position.x = Math.max(-27, Math.min(27, camera.position.x));
                camera.position.z = Math.max(-27, Math.min(27, camera.position.z));
                const hallCeilY = Math.max(15, playerPos.current.y + hopRef.current.y + 2.2);
                camera.position.y = Math.min(hallCeilY, camera.position.y);
            }
            let camFloorY = cameraGroundFloorY(currentFloor === 0 ? playerPos.current.y : 0);
            if (currentFloor === 0) {
                // Only lift the camera to the deck when the
                // PLAYER is on that deck — an orbit camera
                // passing under the elevated tube was snapped
                // up onto the deck sheet (glitch flicker).
                const camDeckY = tunnelDeckGroundY(camera.position.x, camera.position.y, camera.position.z);
                const playerDeckY = tunnelDeckGroundY(playerPos.current.x, playerPos.current.y, playerPos.current.z);
                if (camDeckY != null && playerDeckY != null && Math.abs(camDeckY - playerDeckY) < 20) {
                    camFloorY = Math.max(camFloorY, camDeckY + 1.4);
                }
            }
            if (viewMode !== 'first' && camera.position.y < camFloorY) camera.position.y = camFloorY;
            // Tunnel camera clamp (Dec 28 freeze footage: view
            // split half sky / half tube interior): on deck,
            // keep the orbit camera inside the shell.
            if (currentFloor === 0 && viewMode !== 'first') {
                const clamped = tunnelCameraClamp(
                    [camera.position.x, camera.position.y, camera.position.z],
                    [playerPos.current.x, playerPos.current.y, playerPos.current.z]);
                if (clamped) camera.position.set(clamped[0], clamped[1], clamped[2]);
            }
            lookTarget.set(pose.look.x, pose.look.y, pose.look.z);
            // Body opacity (throttled; late-loading GLB picked
            // up within 250 ms). Backpack group excluded — it
            // stays fully visible in third person.
            if (Date.now() - opacityAtRef.current > 250) {
                opacityAtRef.current = Date.now();
                const applyOpacity = (root) => {
                    if (!root) return;
                    root.traverse((n) => {
                        if (!n.isMesh || !n.material) return;
                        const mats = Array.isArray(n.material) ? n.material : [n.material];
                        mats.forEach((m) => {
                            if (m.userData.baseOpacity == null) m.userData.baseOpacity = m.opacity == null ? 1 : m.opacity;
                            m.transparent = pose.playerOpacity < 1;
                            m.opacity = m.userData.baseOpacity * pose.playerOpacity;
                            m.depthWrite = pose.playerOpacity >= 0.99;
                        });
                    });
                };
                applyOpacity(selfModelGroupRef.current);
                applyOpacity(nativeAvatarRef.current);
                applyOpacity(rightArmRef.current);
                applyOpacity(leftArmRef.current);
                if (backpackGroupRef.current) backpackGroupRef.current.visible = pose.backpackVisible;
                if (avatarWalkingRef.current) avatarWalkingRef.current.visible = pose.bodyVisible || pose.backpackVisible;
            }
            camera.lookAt(lookTarget);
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
            const entry = companionModelEntry(species);
            if (!entry || !entry.file) return;
            // MeshoptDecoder REQUIRED (Earth 2 GLBs are meshopt +
            // quantized; lib/dino-companion.js house pattern).
            // Without it the load failed silently and the T-Rex
            // was a name label with no visible model (Merlin
            // Dec 21). Baby GLB first (record name, then canonical
            // slug), adult fallback; scale by bind length — baby
            // unit-normalized 1 m, adult entry.scaleM — to the
            // size law (T-Rex 1.0 m, raptor 1.5 m).
            Promise.all([
                import('three/examples/jsm/loaders/GLTFLoader.js'),
                import('three/examples/jsm/libs/meshopt_decoder.module.js'),
            ]).then(async ([{ GLTFLoader }, { MeshoptDecoder }]) => {
                const loader = new GLTFLoader();
                loader.setMeshoptDecoder(MeshoptDecoder);
                let gltf = null;
                let baby = false;
                for (const name of [species, canonicalCompanionSpecies(species)]) {
                    try { gltf = await loader.loadAsync(babyModelPath(name)); baby = true; break; } catch { /* next name */ }
                }
                if (!gltf) {
                    try { gltf = await loader.loadAsync(entry.file); } catch { return; }
                }
                if (cancelled || !gltf) return;
                const obj = gltf.scene;
                const len = companionRenderLengthM(1, entry.scaleM, entry.slug);
                const bindLengthM = baby ? 1 : entry.scaleM;
                const companionScale = len / Math.max(bindLengthM, 0.001);
                // Feet at the group origin whatever the GLB's
                // origin (Dec 28): a centre-origin model sank
                // half its height through the floor.
                const companionBox = new THREE.Box3().setFromObject(obj);
                obj.scale.setScalar(companionScale);
                if (Number.isFinite(companionBox.min.y)) {
                    obj.position.y = -companionBox.min.y * companionScale;
                }
                setCompanionObjects((prev) => prev[item.uid] ? prev : { ...prev, [item.uid]: obj });
            }).catch(() => {});
        });
        return () => { cancelled = true; };
    }, [companions]); // eslint-disable-line react-hooks/exhaustive-deps

    // Training Demogorgons: actual Hawkins GLB (Merlin Dec 21),
    // loaded once + cloned, scaled to DEMOGORGON_HEIGHT_M; SENTRY
    // at post unless engaged (only the engaged one fights, death
    // resumes sentry — lib/combat/demogorgon-sentry.js), strike
    // drains universal vitals. Red TARGET beans deleted.
    const [demogorgonObjects, setDemogorgonObjects] = useState({});
    const demogorgonRefs = useRef({});
    const demogorgonStateRef = useRef({});
    useEffect(() => {
        let cancelled = false;
        if (!dummies.length) return undefined;
        Promise.all([
            import('three/examples/jsm/loaders/GLTFLoader.js'),
            import('three/examples/jsm/libs/meshopt_decoder.module.js'),
            import('three/examples/jsm/utils/SkeletonUtils.js'),
        ]).then(async ([{ GLTFLoader }, { MeshoptDecoder }, SkeletonUtils]) => {
            const loader = new GLTFLoader();
            loader.setMeshoptDecoder(MeshoptDecoder);
            const gltf = await loader.loadAsync('/models/hawkins/demogorgon.glb');
            if (cancelled) return;
            const box = new THREE.Box3().setFromObject(gltf.scene);
            const height = Math.max(0.01, box.max.y - box.min.y);
            const scale = DEMOGORGON_HEIGHT_M / height;
            const objs = {};
            for (const d of dummies) {
                const obj = SkeletonUtils.clone(gltf.scene);
                // Visibility: the raw model reads near-black in the
                // plaza — warm emissive lift on cloned materials so
                // the creature reads against the dark ground.
                // Black-figure root (Dec 28 audit): untamed Tripo
                // metalness renders pitch black with no env map —
                // tame first, then the warm emissive lift. Clone
                // per material (arrays included) so the stone
                // statue recolor never leaks into the source.
                tameTripoMaterials(obj);
                obj.traverse((n) => {
                    if (n.isMesh && n.material) {
                        const liftMat = (m) => {
                            const c = m.clone();
                            if (c.emissive) {
                                c.emissive.set('#3a1c12');
                                c.emissiveIntensity = 0.65;
                            }
                            return c;
                        };
                        n.material = Array.isArray(n.material)
                            ? n.material.map(liftMat) : liftMat(n.material);
                    }
                });
                obj.scale.setScalar(scale);
                obj.position.y = -box.min.y * scale;
                objs[d.id] = obj;
            }
            setDemogorgonObjects(objs);
        }).catch(() => {});
        return () => { cancelled = true; };
    }, [dummies.length]); // eslint-disable-line react-hooks/exhaustive-deps
    useFrame((_, dtRaw) => {
        const dt = Math.min(0.05, dtRaw || 0.016);
        const now = performance.now();
        for (const d of dummies) {
            const g = demogorgonRefs.current[d.id];
            if (!g) continue;
            const st = demogorgonStateRef.current[d.id]
                || (demogorgonStateRef.current[d.id] = { x: d.pos[0], z: d.pos[2], phase: Math.random() * 6.28, attackAt: 0 });
            if (d.crumblingAtMs) {
                // Crumbled by a direct hit (Merlin, Dec 28):
                // the model is gone, pale pieces lie on the
                // ground (JSX below) for exactly 3 s, then the
                // page removes the dummy and the pieces vanish.
                g.visible = true;
                const cp = Array.isArray(d.statuePos) ? d.statuePos : d.pos;
                st.x = cp[0]; st.z = cp[2];
                g.position.set(cp[0], plazaGroundYAt(cp[0], cp[2], cp[1]), cp[2]);
                continue;
            }
            if (d.petrified) {
                // Stone statue (Merlin Dec 28): VISIBLE and
                // lifeless where it fell — no step, no bob, no
                // attack, no health bar (gated below). This is
                // not the ordinary-death hide: the statue stays.
                g.visible = true;
                const sp = Array.isArray(d.statuePos) ? d.statuePos : d.pos;
                st.x = sp[0]; st.z = sp[2];
                g.position.set(sp[0], plazaGroundYAt(sp[0], sp[2], sp[1]), sp[2]); // statue feet on its own ground (Dec 28)
                if (Number.isFinite(d.statueHeading)) g.rotation.y = d.statueHeading;
                if (!st.stoneApplied) {
                    st.stoneApplied = true;
                    st.origMats = [];
                    g.traverse((n) => {
                        if (n.isMesh && n.material && n.material.color) {
                            st.origMats.push({
                                mat: n.material,
                                color: n.material.color.getHex(),
                                map: n.material.map || null,
                                roughness: n.material.roughness,
                                metalness: n.material.metalness,
                                emissive: n.material.emissive ? n.material.emissive.getHex() : null,
                                emissiveIntensity: n.material.emissiveIntensity,
                                transparent: n.material.transparent,
                                opacity: n.material.opacity,
                            });
                            // Pale stone (Dec 28 footage): the
                            // living texture multiplied by grey
                            // read near-black — strip the map so
                            // the statue reads pale and lifeless.
                            n.material.map = null;
                            n.material.color.set('#cfd2d8');
                            if (n.material.emissive) n.material.emissive.set('#2a2d33');
                            n.material.emissiveIntensity = 0.55;
                            n.material.roughness = 1;
                            n.material.metalness = 0;
                            n.material.transparent = false;
                            n.material.opacity = 1;
                            n.material.needsUpdate = true;
                        }
                    });
                }
                continue;
            }
            if (st.stoneApplied) {
                // Only a host respawn reaches here (gaze schedules
                // none): restore the living materials.
                st.stoneApplied = false;
                for (const o of st.origMats || []) {
                    o.mat.color.setHex(o.color);
                    o.mat.map = o.map || null;
                    if (o.roughness != null) o.mat.roughness = o.roughness;
                    if (o.metalness != null) o.mat.metalness = o.metalness;
                    if (o.emissive != null && o.mat.emissive) o.mat.emissive.setHex(o.emissive);
                    o.mat.emissiveIntensity = o.emissiveIntensity;
                    o.mat.transparent = o.transparent;
                    o.mat.opacity = o.opacity;
                    o.mat.needsUpdate = true;
                }
                st.origMats = [];
            }
            if (d.hp <= 0) {
                // Dead: hidden, back at post, sentry on respawn.
                g.visible = false; st.x = d.pos[0]; st.z = d.pos[2];
                continue;
            }
            g.visible = true;
            // Sentry law: idle at post unless THIS one is engaged.
            const r = demogorgonStep({
                state: st, home: d.pos, engaged: !!d.engaged,
                player: playerPos.current, dt, now,
            });
            st.x = r.x; st.z = r.z; st.attackAt = r.attackAt; st.heading = r.heading;
            // Feet on the ground under the dummy itself (Dec 28):
            // d.pos[1] is EYE height (-478.3) — dummies floated
            // 1.7 m over the street and clipped plot slabs when
            // an engaged one chased across a platform.
            g.position.set(st.x, plazaGroundYAt(st.x, st.z, d.pos[1]) + Math.abs(Math.sin(now / 280 + st.phase)) * (r.speed ? 0.09 : 0.015), st.z);
            g.rotation.y = r.heading;
            if (r.attack) vitalsDamage(DEMOGORGON_STRIKE_DAMAGE); // shield first
        }
    });

    return (
        <>
            {/* Ambient floor (glow law: nothing fully dark — Merlin
                Dec 22 phone footage: spawn pitch black at night, sun
                intensity 0, character/world invisible). The realm
                stays mostly black; this floor only keeps bodies,
                ground and wraps readable after dark. */}
            <ambientLight intensity={1.3} />
            <hemisphereLight skyColor="#2a3f66" groundColor="#0a0d14" intensity={0.85} />
            <SkyCycle />
            <fog attach="fog" args={[fogColor, 45, fogFar]} />
            
            {!isMobile && <EffectComposer><Bloom luminanceThreshold={0.4} luminanceSmoothing={0.9} intensity={0.15} /></EffectComposer>}
            
            <Elevator currentFloor={currentFloor} animState={animState} setAnimState={setAnimState} isMobile={isMobile} doorOpenRef={doorOpenRef} />
            
            <group ref={playerGroupRef} />

            {currentFloor === 0 && (
                <>
                    <Exterior towerWrapTex={lightLoopTex}
                        currentFloor={currentFloor} setCurrentFloor={setCurrentFloor} 
                        animState={animState} setAnimState={setAnimState} 
                        setActivePlot={setActivePlot} inMilesRoom={inMilesRoom} 
                        setInMilesRoom={setInMilesRoom} setShowMilesModal={setShowMilesModal}
                        isGhostMode={isGhostMode} isDead={isDead} setShowRestrictedModal={setShowRestrictedModal}
                        onEnterTower={enterTower} onFlameActivate={onFlameActivate} onEarthActivate={onEarthActivate} flameRiseT={flameRiseT}
                    />

                    <Lightcycle 
                        bikeRef={bikeRef} color={lightcycleRed ? '#ff1a1a' : '#00ffff'} animState={animState} 
                        riderHost={selfHost} riderReady={selfReady}
                        riderFallbackGeo={avatarGeo} riderFallbackMat={avatarMat}
                        isActive={activeBike.current === 'surface' && !isGhostMode}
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
                            isActive={activeBike.current === 'underworld' || isGhostMode}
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
                    
                    {dragonsRef.current.map((d) => (
                        <SentinelDragon key={d.id} spec={d}
                            groupRef={(el) => { if (el) dragonGroupRefs.current[d.id] = el; }} />
                    ))}
                    <GuidanceArrow />
                </>
            )}

            {/* Streaming drones follow the character (Dec 23 2026) */}
            <CharacterDroneSwarm anchorRef={avatarWalkingRef} yOffset={currentFloor === 0 ? -1.6 : 0} />

            {/* 🚀 THE THIRD PERSON AVATAR — the wireframe capsule is
                the native body (Deadpool is gone); the Wave 2
                embodiment host stands inside the same group and
                takes over when ready */}
            {!isDead && ['FREE_ROAM', 'ELEVATOR_SCENE', 'PULLING_IN', 'UI_ACTIVE'].includes(animState) && (
                <group ref={avatarWalkingRef}>
                  <group ref={gaitGroupRef}>
                     {/* Physical light units: 1.1 was invisible at
                        night (Dec 22 black-spawn footage). */}
                     <pointLight position={[0, 1.7, 0]} color="#9fd8ff" intensity={16} distance={10} decay={1.6} />
                     <group ref={nativeAvatarRef}>
                         <mesh geometry={avatarGeo} material={avatarMat} position={[0, 1, 0]} />
                     </group>
                     {/* FACING LAW (lib/world/facing-law.js,
                         measured Dec 22): every roster GLB
                         natives +X; the embodiment handle faces
                         +Z in host space; modelYawOffset (π)
                         turns it to walk FORWARDS (-Z heading)
                         so the user sees the backpack, never
                         the face. No per-character exceptions —
                         Luke measured +X like everyone else;
                         his old yaw-0 exception WAS the
                         backwards walk, backpack on chest. */}
                     <group ref={selfModelGroupRef} rotation={[0, modelYawOffset(walkerCharacterId), 0]}>
                         <primitive object={selfHost} />
                     </group>
                     {/* THE BACKPACK on the character's back
                         (BACKPACK_LOCAL: +Z heading space,
                         opposite the face) — the user sees it
                         at all times (third-person law): shell,
                         flap, straps, glow trim. Opaque while
                         the body is semi-transparent. */}
                     <group ref={backpackGroupRef} position={[BACKPACK_LOCAL.x, BACKPACK_LOCAL.y, BACKPACK_LOCAL.z]}>
                         <mesh><boxGeometry args={[0.42, 0.54, 0.18]} /><meshStandardMaterial color="#1c2f42" roughness={0.55} metalness={0.25} emissive="#16324a" emissiveIntensity={0.6} /></mesh>
                         {/* Backpack display = sellable ad panel
                             (Merlin Dec 21), wearer opt-in only.
                             Until someone advertises, every
                             backpack wears Merlin's Omega video
                             (Dec 28 late), one shared load; a sold
                             ad overrides on this surface. Panel
                             fills the shell face edge to edge. */}
                         <AdPanel surfaceId="backpack-display" width={BACKPACK_PANEL.w} height={BACKPACK_PANEL.h}
                             position={[BACKPACK_PANEL_LOCAL.x, BACKPACK_PANEL_LOCAL.y, BACKPACK_PANEL_LOCAL.z]}
                             enabled={backpackAdsOptIn}
                             houseVideoSrc={OMEGA_FLAG_VIDEO_SRC}
                             houseLabel="OLYMPUS" houseSub="" tappable={false} />
                         <mesh position={[-0.16, 0, -0.05]}><boxGeometry args={[0.09, 0.62, 0.05]} /><meshStandardMaterial color="#0a0f16" /></mesh>
                         <mesh position={[0.16, 0, -0.05]}><boxGeometry args={[0.09, 0.62, 0.05]} /><meshStandardMaterial color="#0a0f16" /></mesh>
                     </group>
                     {/* Arms: right hand presses the elevator
                         button; both swing martial strikes. */}
                     <group ref={rightArmRef} position={[0.42, 1.55, 0]}>
                         <mesh position={[0, -0.32, 0]}><capsuleGeometry args={[0.09, 0.45, 4, 8]} /><meshStandardMaterial color="#1c2b3a" roughness={0.6} /></mesh>
                     </group>
                     <group ref={leftArmRef} position={[-0.42, 1.55, 0]}>
                         <mesh position={[0, -0.32, 0]}><capsuleGeometry args={[0.09, 0.45, 4, 8]} /><meshStandardMaterial color="#1c2b3a" roughness={0.6} /></mesh>
                     </group>
                     {/* Stowed weapon (back/hip/side) + drawn weapon */}
                     <group ref={stowedWeaponRef} visible={false}>
                         <WeaponModel />
                     </group>
                     <group ref={drawnWeaponRef} visible={false} position={[0.48, 1.05, -0.35]} rotation={[-0.18, 0, -0.12]}>
                         <WeaponModel drawn />
                     </group>
                     {/* Free hand holds nothing (one-weapon law);
                         Yoda staff group beside it */}
                     <group ref={offhandWeaponRef} visible={false} position={[-0.48, 1.05, -0.35]} rotation={[-0.18, 0, 0.12]}>
                         <WeaponModel drawn />
                     </group>
                     <group ref={staffRef} visible={false} position={[-0.44, 0.62, -0.18]}>
                         <WeaponModel drawn />
                     </group>
                  </group>
                </group>
            )}
            
            <group ref={companionGroupRef}>
                {companions.map((item, ci) => (
                    <group key={item.uid} ref={(el) => { if (el) companionMeshesRef.current[item.uid] = el; }}>
                        {/* Name label, staggered per slot so two
                            companions' labels never overlap. */}
                        <Html position={[0, 2.1 + (deoverlapLabels(companions.map((c) => ({ id: c.uid, y: 2.1 }))).get(item.uid) || 0), 0]} center distanceFactor={12} zIndexRange={[85, 0]}>
                            <div style={{ color: '#ffe9a8', fontSize: 11, fontWeight: 900, letterSpacing: 1, textShadow: '0 0 6px #000', whiteSpace: 'nowrap', pointerEvents: 'none' }}>{String(item.name || 'Companion').replace(/ \(companion\)$/, '')}</div>
                        </Html>
                        {companionObjects[item.uid]
                            ? <primitive object={companionObjects[item.uid]} />
                            : <mesh position={[0, 0.6, 0]}>{/* loading silhouette only — never a green bean placeholder */}
                                <capsuleGeometry args={[0.3, 0.8, 4, 8]} />
                                <meshBasicMaterial color="#0b1220" transparent opacity={0.18} depthWrite={false} />
                              </mesh>}
                    </group>
                ))}
            </group>
            {/* Super-speed phasing aura (Merlin Dec 27 2026
                20:21 CST): light-loop capsule around the
                character while running in super speed — replaces
                the plain gold pill. Driven in useFrame above. */}
            <mesh ref={auraRef} visible={false} material={auraMat}>
                <capsuleGeometry args={[0.58, 1.3, 6, 16]} />
            </mesh>
            {/* Super-speed trail ghosts — same light-loop graphic,
                fading down the phasing sequence behind. */}
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
                <mesh key={`trail-${i}`} ref={(el) => { trailRefs.current[i] = el; }} visible={false} material={trailMats[i]}>
                    <capsuleGeometry args={[0.38, 1.15, 4, 8]} />
                </mesh>
            ))}
            {/* Flash speed lines — thin streaks past the body,
                length/opacity from flashTrailLaw. */}
            {Array.from({ length: 24 }, (_, i) => (
                <mesh key={`speedline-${i}`} ref={(el) => { speedLineRefs.current[i] = el; }} visible={false}>
                    <boxGeometry args={[0.025, 0.025, 1]} />
                    <meshBasicMaterial color="#ffe9a8" transparent opacity={0.3} depthWrite={false} blending={THREE.AdditiveBlending} />
                </mesh>
            ))}
            {/* Super Speed glowing orb — underground riding area,
                rotating spots (level-portal logic). Walk or
                drive through to collect into the backpack. */}
            {currentFloor === 0 && (
                <group ref={orbRef}>
                    <mesh><sphereGeometry args={[1.1, 32, 24]} /><meshStandardMaterial map={superSpeedTexture()} emissive="#ffb300" emissiveMap={superSpeedTexture()} emissiveIntensity={1.15} roughness={0.35} metalness={0.1} /></mesh>
                    <mesh rotation={[Math.PI / 2.4, 0, 0]}><torusGeometry args={[1.7, 0.09, 10, 40]} /><meshBasicMaterial color="#fff3c4" /></mesh>
                    <pointLight color="#ffd76a" intensity={3} distance={22} />
                    <Html position={[0, 2.1, 0]} center distanceFactor={14} zIndexRange={[90, 0]}>
                        <div style={{ color: '#ffd76a', fontSize: 13, fontWeight: 900, letterSpacing: 2, textShadow: '0 0 8px #000', whiteSpace: 'nowrap', pointerEvents: 'none' }}>SUPER SPEED</div>
                    </Html>
                </group>
            )}
            {/* Upgrade orbs — permanent health/shield/stamina/attack,
                underground Super Speed area, new spot every 30 s,
                mine 10/day each. Wrapped, glowing, lettered. */}
            {currentFloor === 0 && VITALS_TYPES.map((type) => (
                <group key={type} ref={(el) => { upgradeOrbRefs.current[type] = el; }}>
                    <mesh><sphereGeometry args={[1.05, 32, 24]} /><meshStandardMaterial map={upgradeTexture(type)} emissive={UPGRADE_DEFS[type].color} emissiveMap={upgradeTexture(type)} emissiveIntensity={1.1} roughness={0.35} metalness={0.1} /></mesh>
                    <mesh rotation={[Math.PI / 2.4, 0, 0]}><torusGeometry args={[1.6, 0.08, 10, 40]} /><meshBasicMaterial color={UPGRADE_DEFS[type].color} /></mesh>
                    <pointLight color={UPGRADE_DEFS[type].color} intensity={3} distance={22} />
                    <Html position={[0, 2.05, 0]} center distanceFactor={14} zIndexRange={[90, 0]}>
                        <div style={{ color: UPGRADE_DEFS[type].color, fontSize: 13, fontWeight: 900, letterSpacing: 2, textShadow: '0 0 8px #000', whiteSpace: 'nowrap', pointerEvents: 'none', textAlign: 'center' }}>
                            {UPGRADE_DEFS[type].label} UP
                            <div style={{ fontSize: 10, color: '#e8f4ff' }}>{upgradeMinedToday ? `${upgradeMinedToday[type] || 0}/${UPGRADE_DAILY_CAP} today` : ''}</div>
                        </div>
                    </Html>
                </group>
            ))}
            {/* Training Demogorgons: actual Hawkins models, labels
                with health + shield bars, respawn handled in page. */}
            {dummies.map((d, di) => (
                <group key={d.id} ref={(el) => { if (el) demogorgonRefs.current[d.id] = el; }} position={d.pos}>
                    {d.crumblingAtMs ? (
                        /* Pale pieces on the ground (Merlin, Dec
                           28): deterministic chunks where the
                           statue stood, exactly 3 s, then the
                           page removes them. */
                        <group>
                            {[[0, 0.16, 0, 0.42], [0.55, 0.12, 0.3, 0.3], [-0.5, 0.11, 0.35, 0.26], [0.35, 0.1, -0.5, 0.24], [-0.4, 0.13, -0.4, 0.3], [0.85, 0.08, -0.1, 0.18], [-0.8, 0.08, 0.05, 0.17], [0.1, 0.09, 0.75, 0.19], [-0.15, 0.08, -0.8, 0.16]].map((c, ci) => (
                                <mesh key={ci} position={[c[0], c[1], c[2]]} rotation={[ci * 0.7, ci * 1.3, ci * 0.4]}>
                                    <dodecahedronGeometry args={[c[3], 0]} />
                                    <meshStandardMaterial color="#cfd2d8" roughness={1} metalness={0} emissive="#2a2d33" emissiveIntensity={0.55} />
                                </mesh>
                            ))}
                        </group>
                    ) : demogorgonObjects[d.id]
                        ? <primitive object={demogorgonObjects[d.id]} />
                        : <mesh position={[0, 1.2, 0]}>{/* loading silhouette only */}
                            <capsuleGeometry args={[0.35, 1.4, 4, 8]} />
                            <meshStandardMaterial color={d.petrified ? '#cfd2d8' : '#0b1220'} transparent={!d.petrified} opacity={d.petrified ? 1 : 0.18} depthWrite={!!d.petrified} emissive={d.petrified ? '#2a2d33' : '#000000'} emissiveIntensity={d.petrified ? 0.55 : 0} roughness={1} metalness={0} />
                          </mesh>}
                    {d.hp > 0 && !d.petrified && (
                    <Html position={[0, DEMOGORGON_HEIGHT_M + 0.45 + (deoverlapLabels(dummies.map((x) => ({ id: x.id, y: DEMOGORGON_HEIGHT_M }))).get(d.id) || 0), 0]} center distanceFactor={14} zIndexRange={[85, 0]}>
                        <div style={{ width: 84, pointerEvents: 'none' }}>
                            <div style={{ color: '#ffb3ab', fontSize: 10, fontWeight: 900, letterSpacing: 1, textAlign: 'center', textShadow: '0 0 6px #000' }}>DEMOGORGON{d.engaged ? ' · ENGAGED' : ' · SENTRY'} {Math.ceil(d.hp)}/{d.maxHp}</div>
                            {d.maxShield > 0 && (
                            <div style={{ height: 4, background: 'rgba(0,0,0,0.7)', border: '1px solid #4dc9ff', borderRadius: 2, marginBottom: 2 }}>
                                <div style={{ height: '100%', width: `${Math.max(0, Math.min(100, (d.shield || 0) / d.maxShield * 100))}%`, background: '#4dc9ff', borderRadius: 2 }} />
                            </div>)}
                            <div style={{ height: 6, background: 'rgba(0,0,0,0.7)', border: '1px solid #ff2a1e', borderRadius: 3 }}>
                                <div style={{ height: '100%', width: `${Math.max(0, Math.min(100, d.hp / d.maxHp * 100))}%`, background: '#ff2a1e', borderRadius: 3 }} />
                            </div>
                        </div>
                    </Html>)}
                </group>
            ))}
            {/* Strike effects: tracer/beam lines + impact rings */}
            {strikeEffects.map((fx) => (
                <group key={fx.id}>
                    {fx.from && fx.to && (
                        <mesh position={[(fx.from[0] + fx.to[0]) / 2, (fx.from[1] + fx.to[1]) / 2, (fx.from[2] + fx.to[2]) / 2]}
                            quaternion={fxShotQuaternion(fx)}>
                            <cylinderGeometry args={[fx.arrow ? 0.006 : fx.bullet ? 0.012 : fx.boom ? 0.09 : 0.045, fx.arrow ? 0.006 : fx.bullet ? 0.012 : fx.boom ? 0.09 : 0.045, Math.hypot(fx.to[0] - fx.from[0], fx.to[1] - fx.from[1], fx.to[2] - fx.from[2]), 8]} />
                            <meshBasicMaterial color={fx.color || '#ffd76a'} transparent opacity={fx.arrow ? 0.3 : fx.bullet ? 0.55 : 0.9} />
                        </mesh>
                    )}
                    {fx.orb && fx.from && fx.to && <StaffOrbProjectile fx={fx} />}
                    {fx.bullet && fx.from && fx.to && <BulletProjectile fx={fx} />}
                    {fx.arrow && fx.from && fx.to && <ArrowProjectile fx={fx} />}
                    {fx.to && (
                        <mesh position={fx.to} rotation={[Math.PI / 2, 0, 0]}>
                            <torusGeometry args={[fx.boom ? 0.85 : 0.5, 0.07, 8, 28]} />
                            <meshBasicMaterial color={fx.color || '#ffd76a'} transparent opacity={0.95} />
                        </mesh>
                    )}
                </group>
            ))}
            {/* Flaming Chain throw (Merlin Dec 27): shared ChainFx
                at plaza ground level — payload x/z are world, the
                effect's own y rides on the -478.3 ground. */}
            {chainFx && (
                <group position={[0, -478.3, 0]}>
                    <ChainFx chainFx={chainFx} reduced={false} getOrigin={() => chainOriginRef.current} />
                </group>
            )}
            {/* Thanos snap dust bursts */}
            {dustEffects.map((b) => <DustBurst key={b.id} pos={b.pos} at={b.at} />)}
            {/* Eternal Flame sorcerer + black-hole vortex
                (cutscene only; refs driven in useFrame) */}
            <group ref={sorcererRef} visible={false}>
                <mesh position={[0, 1.05, 0]}>
                    <coneGeometry args={[0.72, 2.1, 12]} />
                    <meshStandardMaterial color="#1a0f2e" emissive="#5a2ea6" emissiveIntensity={0.55} roughness={0.7} />
                </mesh>
                <mesh position={[0, 2.25, 0]}>
                    <sphereGeometry args={[0.34, 16, 16]} />
                    <meshStandardMaterial color="#e8c39a" emissive="#ffaa00" emissiveIntensity={0.25} />
                </mesh>
                <mesh position={[0, 2.85, 0]} rotation={[0.18, 0, 0.12]}>
                    <coneGeometry args={[0.52, 1.15, 12]} />
                    <meshStandardMaterial color="#120826" emissive="#ffd76a" emissiveIntensity={0.35} />
                </mesh>
                <group ref={sorcererArmLRef} position={[-0.48, 1.85, 0]}>
                    <mesh position={[0, -0.42, 0]}>
                        <capsuleGeometry args={[0.11, 0.62, 4, 8]} />
                        <meshStandardMaterial color="#241243" emissive="#5a2ea6" emissiveIntensity={0.4} />
                    </mesh>
                </group>
                <group ref={sorcererArmRRef} position={[0.48, 1.85, 0]}>
                    <mesh position={[0, -0.42, 0]}>
                        <capsuleGeometry args={[0.11, 0.62, 4, 8]} />
                        <meshStandardMaterial color="#241243" emissive="#5a2ea6" emissiveIntensity={0.4} />
                    </mesh>
                </group>
                <pointLight position={[0, 2.4, 0]} color="#aa66ff" intensity={2.2} distance={14} />
            </group>
            <group ref={vortexRef} visible={false}>
                <mesh>
                    <sphereGeometry args={[1.15, 24, 24]} />
                    <meshBasicMaterial color="#000000" />
                </mesh>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[1.9, 0.32, 10, 48]} />
                    <meshBasicMaterial color="#ffaa00" transparent opacity={0.85} />
                </mesh>
                <mesh rotation={[Math.PI / 2.3, 0.4, 0]}>
                    <torusGeometry args={[2.6, 0.14, 8, 48]} />
                    <meshBasicMaterial color="#ffd76a" transparent opacity={0.6} />
                </mesh>
                <pointLight color="#ffaa00" intensity={3} distance={26} />
            </group>
            <FloorLoader currentFloor={currentFloor} setCurrentFloor={setCurrentFloor} isMobile={isMobile} onFlameActivate={onFlameActivate} flameRiseT={flameRiseT} />
            {/* DROP PORTAL (Merlin Dec 28 2026): right side of
                every tower hall, tap or step on to drop to
                the main floor. Deliberate tap always fires;
                the walk trigger is arm-on-exit above. */}
            {currentFloor !== 0 && (
                <TowerDropPortal onDrop={() => { if (animState === 'FREE_ROAM' && !isGhostMode) dropToMainFloor(); }} />
            )}
            {/* EXIT inside (Merlin Dec 28 2026 17:49): the
                circle over the exit portal is gone, the
                lightning door video fills where the black
                was (12 x 12, centre y=5, z=29.9), and the
                red EXIT sign stays above it (Floor1). Same
                loop/open videos + fades, NO motion sensor:
                click it or walk through it only, exit at
                the blinding peak. */}
            {currentFloor === 1 && (
                <group position={[0, EXIT_DOOR_FRAME.centreY, EXIT_DOOR_FRAME.z]} rotation={[0, Math.PI, 0]}>
                    <LightningDoor id="inside"
                        width={EXIT_DOOR_FRAME.width}
                        height={EXIT_DOOR_FRAME.height}
                        groundDrop={-1}
                        name="PORTAL_LightningDoorExit"
                        onPass={() => { if (animState === 'FREE_ROAM' && !isGhostMode) exitTower(); }} />
                </group>
            )}
            {isMapOpen && currentFloor === 0 && <MiniMap onClose={() => setIsMapOpen(false)} />}
        </>
    );
}
