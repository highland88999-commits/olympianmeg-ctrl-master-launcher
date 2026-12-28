'use client';
import { useRef, useEffect, useMemo, memo, useState } from 'react';
import * as THREE from 'three';
import { useVideoTexture, Clouds, Cloud, Text, Sparkles, Billboard } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';

import EternalFlame from './EternalFlame';
import PlazaEarth from './PlazaEarth'; // Dec28 earth-swap
import AdPanel from './AdPanel';
import { LOBBY_AD_PANEL } from '@/lib/billboards/ad-surfaces';
import { OMEGA_FLAG_VIDEO_SRC, omegaFlagCoverCrop } from '@/lib/skyscraper/omega-flag'; // OMEGA-FLAG Dec 28
import SignText from './SignText';
import OmegaTowerSign from './OmegaTowerSign'; // Dec 28 omega-words round
import ProceduralRoads from './ProceduralRoads';
import StreetLights from './StreetLights';
import { useMapObjects } from './MapContext';

// CGI (Nov 15, 2026): procedural tower/city textures, tower wind +
// cloud drift, air traffic + crown beacon. Emissive only — no new
// real lights anywhere in this file (the four pointLights that
// were already here stay exactly four).
import { materialForSkyscraper } from '@/lib/skyscraper-cgi/textures.js';
import { cloudBankAt } from '@/lib/skyscraper-cgi/weather.js';
import StreamingGround from '@/components/infinite/StreamingGround';
import { rampLocalY, RAMP_FUNNEL_Z_MIN, RAMP_FUNNEL_Z_MAX, RAMP_HALF_WIDTH } from '@/lib/skyscraper/ramp';
import {
    TUNNEL_TUBE_REPEAT, TUNNEL_TUBE_ROTATION,
    TUNNEL_DECK_REPEAT, TUNNEL_RAMP_REPEAT,
} from '@/lib/skyscraper/tunnel-wrap';
import { tunnelSheetHoles, tunnelSheetHoleBounds } from '@/lib/skyscraper/tunnel';
import { saberDistanceGlowFactor, saberGlowAt } from '@/lib/skyscraper/saber-distance-glow';
import {
    PLAZA_FLOOR_WRAP, PLAZA_FLOOR_SPAWN_DIRECTION,
    plazaFloorFlowDirection, plazaFloorSmoothDirection, plazaFloorOffsetDelta,
} from '@/lib/skyscraper/plaza-floor-wrap';
import {
    airTaxiFor, AIR_TAXI_COUNT, AIR_TAXI_COLORS, elevatorBeaconAt,
} from '@/lib/skyscraper-cgi/life.js';
// Hermes Mall portal (Merlin, Dec 28 2026): spec + mall wraps —
// the display copy, the gold/magenta mall graphic and the
// /hermes destination all come from these, never hard-coded here.
import {
    HERMES_PORTAL_ROUTE, HERMES_PORTAL_PLOT, HERMES_PORTAL_HALO,
    HERMES_PORTAL_DISPLAY, HERMES_PORTAL_WRAP, HERMES_PORTAL_GEO,
    isWithinHermesPortal,
} from '@/lib/skyscraper/hermes-portal';
import {
    mallFloorTexture, mallBorderTexture, scrollTexture, MALL_FLOOR_DRIFT,
} from '@/lib/mall/wraps.js';
// Plaza portals (Merlin, Dec 28 2026)
import { PLAZA_PORTALS } from '@/lib/skyscraper/plaza-portals';
// Door portal (Merlin Dec 28 2026): the ENTER TOWER door
// wears its wrap and re-enters the tower — spec in lib.
import { TOWER_DOOR_PORTAL } from '@/lib/skyscraper/tower-drop-portal';
import { sharedPlatformMaterial } from '@/lib/skyscraper/shared-platform';
import { useMilesVaultSurfaceTexture } from '@/lib/miles-vault/surface.js';
import DiscoveryRings from './DiscoveryRings';
import TridentNode from './TridentNode'; // Dec 28 trident -> Atlantis 2
import LightningDoor from './LightningDoor'; // Dec 28 lightning front door videos
import { TRIDENT_PLOT, TRIDENT_MAP_NAME } from '@/lib/skyscraper/trident-cutscene';

// Merlin Dec 28 2026: "Make sure these are all wrapped" — one
// shared plaza wrap material: collection graphic, mirrored on
// every edge, emissive so it reads in the dark city.
const plazaWrapMat = (path, { repeat = [2, 2], emissiveIntensity = 0.75, color = '#ffffff', transparent = false, opacity = 1, side } = {}) => {
    const tex = new THREE.TextureLoader().load(path);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    return new THREE.MeshStandardMaterial({
        map: tex, color, emissive: '#ffffff', emissiveMap: tex,
        emissiveIntensity, roughness: 0.35, metalness: 0.2,
        transparent, opacity, ...(side ? { side } : {}),
    });
};

// Merlin Dec 28 2026 (later): ALL /skyscraper platforms share
// ONE graphic — the Omega Arch platform wrap (Omega repo
// graphics pulled in the Dec 28 footage batch). One cached
// texture load + material for every platform in this file
// (plot slabs, node-tower base discs, Anubis base, Colosseum
// base) and, via the same cache, the discovery-ring discs.
// Mirrored every edge, emissive. Portal bodies keep their
// own wraps; only platforms share.
const sharedPlatformMat = sharedPlatformMaterial(THREE);

const BLOCK_SIZE = 100; 

// FLOOR-DROP PORTAL (Dec 2, 2026): the ring in the cloud floor
// just ahead of the Descension column — the way out of the
// clouds. NexusEngine imports this one constant for both the
// walk-on trigger and the tap target, so the ring and the drop
// can never drift apart. x/z are the cloud-floor coordinates;
// the drop lands on the city floor below at (x, -478.3, z).
export const SKY_DROP_PORTAL = { x: 0, z: -14, r: 4.5 };
const ROAD_WIDTH = 12;
// Merlin Dec 28 2026: the FLOOR ITSELF wears its own invented-
// theme graphic, "Omega Current" (lib/skyscraper/plaza-floor-
// wrap): near-black obsidian slabs with cyan/gold energy veins
// that POP, flowing across the ground toward the platforms/
// player. One graphic for the whole floor — city ground plane
// and its streamed chunks — at one 40 m tile size, mirrored in
// every edge, emissive so the veins glow after dark. The plot
// slabs/platforms standing on it wear the shared Omega
// platform graphic instead (sharedPlatformMat above). Geometry,
// names and ground/walk logic are untouched; only the skin moves.
// Plain dark fallback colour if the image fails to load.
const plazaFloorTextures = [];
// vSign: home plane + slab tops carry v toward world -z, streamed
// chunk UVs carry v toward +z (lib/infinite/streaming), so the
// chunk texture takes the opposite v offset for the SAME world
// flow direction. (Plot slabs left the floor flow Dec 28: they
// wear the shared Omega platform graphic, static.)
function plazaFloorMaterial(repeat, vSign = 1) {
    const material = new THREE.MeshStandardMaterial({
        color: PLAZA_FLOOR_WRAP.fallbackColor,
        emissive: '#ffffff',
        emissiveIntensity: PLAZA_FLOOR_WRAP.emissiveIntensity,
        roughness: 0.35, metalness: 0.1,
    });
    const tex = new THREE.TextureLoader().load(
        PLAZA_FLOOR_WRAP.file,
        () => { tex.needsUpdate = true; },
        undefined,
        () => { material.map = null; material.emissiveMap = null; material.needsUpdate = true; },
    );
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.repeat.set(repeat, repeat);
    material.map = tex;
    material.emissiveMap = tex;
    plazaFloorTextures.push({ tex, vSign });
    return material;
}
const plazaFloorMat = plazaFloorMaterial(PLAZA_FLOOR_WRAP.homeRepeat);
// Streamed chunks carry world-metre UVs (tileM per repeat), so
// repeat 1 here is the same 40 m tile past the home floor's edge.
const plazaFloorChunkMat = plazaFloorMaterial(1, -1);
const lineMaterial = new THREE.LineBasicMaterial({ color: "#00ffff", transparent: true, opacity: 0.3 });

const RespawnCube = memo(({ position }) => {
    const portalVid = useVideoTexture('/media/skyscraper/va51ee.mp4', { muted: true, loop: true, playsInline: true });
    portalVid.colorSpace = THREE.SRGBColorSpace;
    
    const sideMat = useMemo(() => new THREE.MeshBasicMaterial({ map: portalVid }), [portalVid]);
    const capMat = useMemo(() => new THREE.MeshBasicMaterial({ color: 0x000000 }), []);
    const materials = useMemo(() => [sideMat, sideMat, capMat, capMat, sideMat, sideMat], [sideMat, capMat]);

    return (
        <group position={position}>
            <mesh name="PORTAL_Respawn" material={materials} dispose={null}>
                <boxGeometry args={[10, 15, 10]} />
            </mesh>
            <Sparkles count={50} scale={[15, 20, 15]} size={8} color="#ffffff" speed={2} />
        </group>
    );
});
RespawnCube.displayName = 'RespawnCube';

// 🚀 PORTAL WARP — the drive-through / walk-through warp gates the
// NexusEngine teleports on (PORTAL_Respawn ⇄ surface, PORTAL_WarpB ⇄
// underworld). This component was referenced at four sites (the
// underworld pair, the roving surface respawn gate, the Abyssal Gate
// plot) but never defined, so rendering Exterior threw
// "Can't find variable: PortalWarp" and killed the whole /skyscraper
// scene on load (bug report 2026-10-22, filed under Aethelgard — the
// crash digest's own URL is /skyscraper). It generalizes RespawnCube
// above: same 10×15×10 video-texture gate, but the mesh carries the
// caller's `name` (the engine raycasts for exactly PORTAL_Respawn /
// PORTAL_WarpB) and an optional `color` tints the gate (WarpB's
// #ff0044); the default white leaves the portal video untinted.
const PortalWarp = memo(({ name, position, color = '#ffffff' }) => {
    const portalVid = useVideoTexture('/media/skyscraper/va51ee.mp4', { muted: true, loop: true, playsInline: true });
    portalVid.colorSpace = THREE.SRGBColorSpace;

    const groupRef = useRef();
    useFrame((_, delta) => {
        if (groupRef.current) groupRef.current.rotation.y += delta * 0.6;
    });

    const sideMat = useMemo(() => new THREE.MeshBasicMaterial({ map: portalVid, color }), [portalVid, color]);
    const capMat = useMemo(() => new THREE.MeshBasicMaterial({ color: 0x000000 }), []);
    const materials = useMemo(() => [sideMat, sideMat, capMat, capMat, sideMat, sideMat], [sideMat, capMat]);

    return (
        <group position={position} ref={groupRef}>
            <mesh name={name} material={materials} dispose={null}>
                <boxGeometry args={[10, 15, 10]} />
            </mesh>
            <Sparkles count={50} scale={[15, 20, 15]} size={8} color={color} speed={2} />
        </group>
    );
});
PortalWarp.displayName = 'PortalWarp';

// Merlin Dec 28 2026: tunnels wear the towers' light-loop
// graphic, exterior AND interior (the tube material is
// DoubleSide, so one wrapped shell covers both faces; the
// inside deck + entrance ramp wear it too). wrapTex is the ONE
// shared towerWrapTex load from NexusEngine — each surface
// clones the handle (same decoded source, no extra load) for
// its own repeat, mirrored on every edge, streaks flowing the
// same way as on the towers (lib/skyscraper/tunnel-wrap).
// No wrapTex yet = the plain dark materials below, exactly as
// before. Geometry, names, rails and pass-through untouched.
const cloneTunnelWrap = (wrapTex, repeat, rotation = 0) => {
    const tex = wrapTex.clone();
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.center.set(0.5, 0.5);
    tex.rotation = rotation;
    tex.needsUpdate = true;
    return tex;
};

// Floor/ceiling sheets with REAL openings where the tunnels
// pierce them (Merlin Dec 28 footage: tunnel under the city
// still blocked him + error glitch). The 4000 m city floor
// (y=-480) and underworld ceiling (y=-480.05) had no holes:
// the sheet sliced across the tunnel interior at deck height
// — a solid wall/floor inside the tube. ShapeGeometry with
// the tube-footprint holes from lib/skyscraper/tunnel; UVs
// rescaled to the old plane's 0..1 so the wrap is unchanged.
// flipZ: city floor mesh rotation-x=-PI/2 maps shape Y to
// world -Z; the ceiling's extra group rotation-x=PI maps it
// to world +Z. Streamed city chunks under a hole are skipped
// (skipRects) so no chunk sheet shows through the opening.
const sheetGeometryWithTunnelHoles = (planeY, flipZ) => {
    const shape = new THREE.Shape();
    shape.moveTo(-2000, -2000); shape.lineTo(2000, -2000);
    shape.lineTo(2000, 2000); shape.lineTo(-2000, 2000);
    shape.closePath();
    for (const poly of tunnelSheetHoles(planeY)) {
        const hole = new THREE.Path();
        poly.forEach(([x, z], i) => {
            const y = flipZ ? -z : z;
            if (i === 0) hole.moveTo(x, y); else hole.lineTo(x, y);
        });
        hole.closePath();
        shape.holes.push(hole);
    }
    const g = new THREE.ShapeGeometry(shape);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, (uv.getX(i) + 2000) / 4000, (uv.getY(i) + 2000) / 4000);
    }
    return g;
};
const cityFloorGeo = sheetGeometryWithTunnelHoles(-480, true);
const underCeilingGeo = sheetGeometryWithTunnelHoles(-480.05, false);
const cityChunkSkipRects = tunnelSheetHoleBounds(-480);

const NeonTunnel = memo(({ startPos, color, isUnderworld, wrapTex = null }) => {
    const tubeGeo = useMemo(() => {
        const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, 4, 180),
            new THREE.Vector3(60, 60, 380),
            new THREE.Vector3(150, 150, 450),
            new THREE.Vector3(450, 300, 450),
            new THREE.Vector3(600, 150, 300),
            new THREE.Vector3(600, 0, -100)
        ], false, 'catmullrom', 0.5);
        return new THREE.TubeGeometry(curve, 100, 16, 16, false);
    }, []);
    
    const tubeMat = useMemo(() => {
        if (!wrapTex) return new THREE.MeshStandardMaterial({
            color: isUnderworld ? "#000000" : "#050508", roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide
        });
        return new THREE.MeshBasicMaterial({
            map: cloneTunnelWrap(wrapTex, TUNNEL_TUBE_REPEAT, TUNNEL_TUBE_ROTATION),
            side: THREE.DoubleSide,
        });
    }, [isUnderworld, wrapTex]);

    // Inside deck + entrance ramp wear the same graphic; plain
    // dark deck with the tunnel-colour emissive until it loads.
    const deckMat = useMemo(() => {
        if (!wrapTex) return new THREE.MeshStandardMaterial({
            color: "#0a0f16", roughness: 0.85, metalness: 0.2, side: THREE.DoubleSide,
            emissive: color, emissiveIntensity: 0.06,
        });
        return new THREE.MeshBasicMaterial({
            map: cloneTunnelWrap(wrapTex, TUNNEL_DECK_REPEAT), side: THREE.DoubleSide,
        });
    }, [color, wrapTex]);
    const rampMat = useMemo(() => {
        if (!wrapTex) return new THREE.MeshStandardMaterial({
            color: "#0a0f16", roughness: 0.85, metalness: 0.2, side: THREE.DoubleSide,
            emissive: color, emissiveIntensity: 0.08,
        });
        return new THREE.MeshBasicMaterial({
            map: cloneTunnelWrap(wrapTex, TUNNEL_RAMP_REPEAT), side: THREE.DoubleSide,
        });
    }, [color, wrapTex]);

    const wireMat = useMemo(() => new THREE.MeshBasicMaterial({
        color: color, wireframe: true, transparent: true, opacity: 0.08
    }), [color]);
    // Wire shell sits 0.15 m proud of the tube — sharing the
    // tube geometry put every wire exactly on the surface and
    // the two z-fought (flicker glitch in the tunnel).
    const wireGeo = useMemo(() => {
        const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 4, 180),
            new THREE.Vector3(60, 60, 380), new THREE.Vector3(150, 150, 450),
            new THREE.Vector3(450, 300, 450), new THREE.Vector3(600, 150, 300),
            new THREE.Vector3(600, 0, -100)
        ], false, 'catmullrom', 0.5);
        return new THREE.TubeGeometry(curve, 100, 16.15, 16, false);
    }, []);

    // Inside deck: a ribbon through the tube centre at ground level
    // (axis y=0 is the ground) so the inside ride has a floor the
    // rider can see, with glowing edge strips. Merlin Dec 20:
    // outside worked amazing, inside dropped him underground.
    const deckGeo = useMemo(() => {
        const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 4, 180),
            new THREE.Vector3(60, 60, 380), new THREE.Vector3(150, 150, 450), new THREE.Vector3(450, 300, 450),
            new THREE.Vector3(600, 150, 300), new THREE.Vector3(600, 0, -100)
        ], false, 'catmullrom', 0.5);
        const pts = curve.getPoints(120);
        const pos = [], idx = [], uv = [];
        pts.forEach((pt, i) => {
            const tan = curve.getTangent(i / 120);
            let side = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0));
            if (side.length() < 0.05) side.set(1, 0, 0); side.normalize();
            const radial = new THREE.Vector3().crossVectors(side, tan).normalize();
            const c = pt.clone().addScaledVector(radial, -0.75);
            const l = c.clone().addScaledVector(side, -9);
            const r = c.clone().addScaledVector(side, 9);
            pos.push(l.x, l.y, l.z, r.x, r.y, r.z);
            uv.push(0, i / 120, 1, i / 120);
            if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex(idx); g.computeVertexNormals();
        return g;
    }, []);

    // Entrance ramp wedge (Merlin Dec 21: red wedge blocked the
    // underground ramp): a real sloped DRIVE_ surface following
    // rampLocalY, so bike ground ray + walk ground law agree.
    // Dark deck, glowing edge strips — never a solid red block.
    const rampGeo = useMemo(() => {
        const pos = [], idx = [], uv = [], steps = 36;
        for (let i = 0; i <= steps; i++) {
            const z = RAMP_FUNNEL_Z_MIN + (RAMP_FUNNEL_Z_MAX - RAMP_FUNNEL_Z_MIN) * (i / steps);
            // Past the mouth the ramp sheet drops 0.35 under
            // the deck ribbon — the two surfaces ran 0.15 apart
            // with different wraps and shimmered (glitch).
            // Visual only; rampLocalY ground law is unchanged.
            const y = (rampLocalY(0, z) ?? 0) - (z > 0 ? 0.35 * Math.min(1, z / 6) : 0);
            pos.push(-RAMP_HALF_WIDTH, y, z, RAMP_HALF_WIDTH, y, z);
            uv.push(0, i / steps, 1, i / steps);
            if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex(idx); g.computeVertexNormals();
        return g;
    }, []);

    return (
        <group position={startPos}>
            {/* Entrance lanes (Merlin Dec 20): centre = ride INSIDE,
                offset onto the shell = ride OUTSIDE. */}
            <SignText position={[0, 19, -6]} fontSize={3.2} color={color}>TUNNEL · INSIDE ↓</SignText>
            <SignText position={[24, 10, -6]} fontSize={2.6}>OUTSIDE →</SignText>
            {/* Tunnel arc: visual only, IGNORE_ named so it can
                never wall the rider/walker (no-barrier law,
                Merlin Dec 26 18:40 — Neo stopped at the arc). */}
            <mesh name="IGNORE_TunnelArc" rotation={[0, 0, 0]} position={[0, 0, -4]} dispose={null}>
                <torusGeometry args={[13, 0.35, 10, 48]} />
                <meshBasicMaterial color={color} transparent opacity={0.65} />
            </mesh>
            {/* Guide funnel rails converging into the inside lane. */}
            <mesh name="IGNORE_TunnelRail" position={[-19.5, 0.35, -28]} rotation={[0, -0.264, 0]} dispose={null}>
                <boxGeometry args={[0.5, 0.7, 52]} />
                <meshBasicMaterial color={color} transparent opacity={0.8} />
            </mesh>
            <mesh name="IGNORE_TunnelRail" position={[19.5, 0.35, -28]} rotation={[0, 0.264, 0]} dispose={null}>
                <boxGeometry args={[0.5, 0.7, 52]} />
                <meshBasicMaterial color={color} transparent opacity={0.8} />
            </mesh>
            <SignText position={[0, 10, -34]} fontSize={2.8} color={color}>▼ INSIDE LANE ▼</SignText>
            <mesh name="DRIVE_Ramp" geometry={rampGeo} material={rampMat} dispose={null} />
            <mesh name="DRIVE_TunnelDeck" geometry={deckGeo} material={deckMat} dispose={null} />
            <mesh name="DRIVE_Tunnel" geometry={tubeGeo} material={tubeMat} dispose={null} />
            <mesh name="IGNORE_TunnelWire" geometry={wireGeo} material={wireMat} dispose={null} />
        </group>
    );
});
NeonTunnel.displayName = 'NeonTunnel';

const BillboardNode = memo(({ onActivate, videoTex }) => {
    const poleMat = useMemo(() => plazaWrapMat(PLAZA_PORTALS.billboards.wrap), []);
    return (
        <group position={[0, 0, 0]}>
            <ScrollingHalo text={PLAZA_PORTALS.billboards.halo} height={2} color="#00e5ff" yOffset={18} speed={0.15} />
            <group onPointerDown={(e) => { e.stopPropagation(); onActivate(); }} style={{ cursor: 'pointer' }}>
                <mesh name="PORTAL_Billboards" position={[0, 8, 0]} dispose={null}>
                    <planeGeometry args={[16, 9]} />
                    <meshBasicMaterial map={videoTex} transparent opacity={0.9} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0, 8, 0]} dispose={null}>
                    <planeGeometry args={[16.5, 9.5]} />
                    <meshBasicMaterial color="#00e5ff" wireframe />
                </mesh>
                <mesh position={[0, 2, 0]} material={poleMat} dispose={null}>
                    <cylinderGeometry args={[0.5, 0.5, 4]} />
                </mesh>
            </group>
            <Sparkles count={80} scale={[20, 20, 5]} color="#00e5ff" size={6} position={[0, 8, 0]} speed={2} />
        </group>
    );
});
BillboardNode.displayName = 'BillboardNode';

const ForestNode = memo(({ onActivate }) => {
    // CGI: the signpost tree was wireframe green — a placeholder
    // silhouette. Same geometry, real canopy + bark textures now.
    const leafMat = useMemo(() => materialForSkyscraper('canopy', 'outland-forest'), []);
    const trunkMat = useMemo(() => materialForSkyscraper('bark', 'outland-forest'), []);
    
    return (
        <group position={[0, 0, 0]}>
            <ScrollingHalo text={PLAZA_PORTALS.middleEarth.halo} height={2} color="#39ff14" yOffset={18} speed={0.15} />
            <group onPointerDown={(e) => { e.stopPropagation(); onActivate(); }} style={{ cursor: 'pointer' }}>
                <mesh name="PORTAL_Forest" position={[0, 2, 0]} material={trunkMat} dispose={null}>
                    <cylinderGeometry args={[0.8, 1.2, 4, 6]} />
                </mesh>
                <mesh position={[0, 7, 0]} material={leafMat} dispose={null}>
                    <icosahedronGeometry args={[5, 0]} />
                </mesh>
                <mesh position={[0, 11, 0]} material={leafMat} dispose={null}>
                    <icosahedronGeometry args={[3, 0]} />
                </mesh>
            </group>
            <Sparkles count={80} scale={[15, 20, 15]} color="#39ff14" size={6} position={[0, 8, 0]} speed={1} />
        </group>
    );
});
ForestNode.displayName = 'ForestNode';

const DragonNode = memo(({ onActivate }) => {
    const coreMat = useMemo(() => plazaWrapMat(PLAZA_PORTALS.dragon.wrap, { emissiveIntensity: 0.9 }), []);
    return (
        <group position={[0, 0, 0]}>
            <ScrollingHalo text={PLAZA_PORTALS.dragon.halo} height={2} color="#ffffff" yOffset={18} speed={0.15} />
            <group onPointerDown={(e) => { e.stopPropagation(); onActivate(); }} style={{ cursor: 'pointer' }}>
                <mesh name="PORTAL_Dragon" position={[0, 5, 0]} material={coreMat} dispose={null}>
                    <octahedronGeometry args={[5.7, 0]} />
                </mesh>
                <mesh position={[0, 5, 0]} dispose={null}>
                    <octahedronGeometry args={[6, 0]} />
                    <meshStandardMaterial color="#00ffff" wireframe emissive="#00ffff" emissiveIntensity={2} />
                </mesh>
            </group>
            <Sparkles count={150} scale={[20, 20, 20]} color="#ffffff" size={6} position={[0, 5, 0]} speed={3} />
        </group>
    );
});
DragonNode.displayName = 'DragonNode';

// 🚀 NEW: ANUBIS STATUE PORTAL NODE
const AnubisNode = memo(({ onActivate }) => {
    const bodyMat = useMemo(() => plazaWrapMat(PLAZA_PORTALS.hamunaptra.wrap, { color: '#cbb98f', emissiveIntensity: 0.55 }), []);
    const headMat = useMemo(() => plazaWrapMat(PLAZA_PORTALS.hamunaptra.wrapAlt, { color: '#cbb98f', emissiveIntensity: 0.55 }), []);
    return (
        <group position={[0, 0, 0]}>
            <ScrollingHalo text="CITY OF THE DEAD" height={2} color="#d4af37" yOffset={28} speed={0.15} />
            <group onPointerDown={(e) => { e.stopPropagation(); onActivate(); }} style={{ cursor: 'pointer' }}>
                {/* Base = platform: shared Omega platform graphic. */}
                <mesh position={[0, 2, 0]} material={sharedPlatformMat} dispose={null}>
                    <boxGeometry args={[14, 4, 14]} />
                </mesh>
                <mesh position={[0, 12, 0]} material={bodyMat} dispose={null} castShadow>
                    <capsuleGeometry args={[3, 14, 4, 8]} />
                </mesh>
                <mesh position={[0, 22, 3]} rotation={[Math.PI/2, 0, 0]} material={headMat} dispose={null} castShadow>
                    <coneGeometry args={[3.5, 12, 4]} />
                </mesh>
                <pointLight position={[1.5, 22, 6]} color="#ff0000" intensity={50} distance={15} />
                <pointLight position={[-1.5, 22, 6]} color="#ff0000" intensity={50} distance={15} />
                <mesh name="PORTAL_Hamunaptra" position={[0, 12, 0]} visible={false}>
                    <boxGeometry args={[15, 30, 15]} />
                    <meshBasicMaterial />
                </mesh>
            </group>
            <Sparkles count={100} scale={[20, 30, 20]} color="#d4af37" size={5} position={[0, 15, 0]} speed={2} />
        </group>
    );
});
AnubisNode.displayName = 'AnubisNode';

const portalCircleGeo = new THREE.CircleGeometry(10, 64);
const portalRingGeo = new THREE.RingGeometry(10, 11, 64);
const portalRingMat = new THREE.MeshStandardMaterial({ color: "#aa00ff", emissive: "#aa00ff", emissiveIntensity: 2 });

const HorizontalPortalNode = memo(({ onActivate, portalVidTex }) => {
    const portalVidMat = useMemo(() => new THREE.MeshBasicMaterial({ map: portalVidTex, side: THREE.DoubleSide }), [portalVidTex]);
    return (
        <group position={[0, 0.5, 0]}>
            <ScrollingHalo text="RESTRICTED SECTOR" height={2} color="#aa00ff" yOffset={15} speed={0.15} />
            <group onPointerDown={(e) => { e.stopPropagation(); onActivate(); }} style={{ cursor: 'pointer' }}>
                <mesh name="PORTAL_Restricted" rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]} geometry={portalCircleGeo} material={portalVidMat} dispose={null} />
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} geometry={portalRingGeo} material={portalRingMat} dispose={null} />
            </group>
        </group>
    );
});
HorizontalPortalNode.displayName = 'HorizontalPortalNode';

const bldgOctaGeo = new THREE.OctahedronGeometry(0.6);

const edgesOcta = new THREE.EdgesGeometry(bldgOctaGeo);

const TensegrityBuilding = memo(({ width, height, color, wrapTex }) => {
    // CGI: the neighbour towers were transparent glow cylinders —
    // light with no building behind it. Same silhouette, now dark
    // glass curtain wall with lit windows glowing in the node's
    // own colour (emissive tint, white map tint — the dark glass
    // would swallow a multiplied colour). Crown lines stay.
    // Merlin Dec 27 2026 20:06 CST: the light-loop wrap video
    // wraps each of the four node towers. ONE load instance in
    // Exterior (towerWrapTex) feeds all four; each tower clones
    // the texture handle (same decoded video source, no second
    // load) only so its repeat can fit its own height, mirrored
    // on every edge. Node-colour lines stay for identity.
    const facadeMat = useMemo(() => {
        if (!wrapTex) return materialForSkyscraper('towerFacade', `node-${color}`, '#ffffff', {
            repeat: { x: 2, y: Math.max(2, Math.round(height / 32)) },
            emissive: color,
            emissiveIntensity: 1.4,
        });
        const tex = wrapTex.clone();
        tex.wrapS = THREE.MirroredRepeatWrapping;
        tex.wrapT = THREE.MirroredRepeatWrapping;
        tex.repeat.set(2, Math.max(2, Math.round(height / 14)));
        tex.needsUpdate = true;
        return new THREE.MeshBasicMaterial({ map: tex });
    }, [color, height, wrapTex]);
    const matTop = useMemo(() => {
        if (!wrapTex) return new THREE.MeshStandardMaterial({ color: "#111", metalness: 0.9, roughness: 0.1 });
        const tex = wrapTex.clone();
        tex.wrapS = THREE.MirroredRepeatWrapping;
        tex.wrapT = THREE.MirroredRepeatWrapping;
        tex.repeat.set(2, 2);
        tex.needsUpdate = true;
        return new THREE.MeshBasicMaterial({ map: tex });
    }, [wrapTex]);
    const matLine = useMemo(() => new THREE.LineBasicMaterial({ color }), [color]);
    // Merlin Dec 28 2026 phone footage: the tower bases were thin
    // cone-edge legs floating over the plot slab. Now every node
    // tower is a SOLID tapered body wearing the same light-loop
    // graphic as the crown, sitting on a solid platform disc on
    // the slab (group y 15, slab top at local y -15). The disc
    // is a platform, so it wears the shared Omega platform
    // graphic like every other platform (Dec 28, later).
    const baseRadius = width * 0.55;
    const platformRadius = width * 0.68;
    const bodyHeight = height + 13; // platform top (-13) to crown
    return (
        <group position={[0, 15, 0]}>
            {/* Solid platform the tower sits upon: shared Omega. */}
            <mesh position={[0, -14, 0]} material={sharedPlatformMat} dispose={null}>
                <cylinderGeometry args={[platformRadius, platformRadius * 1.06, 2, 48]} />
            </mesh>
            {/* Solid tapered base/body, same light-loop graphic. */}
            <mesh position={[0, (height - 13) / 2, 0]} material={facadeMat} dispose={null}>
                <cylinderGeometry args={[3.5, baseRadius, bodyHeight, 48]} />
            </mesh>
            <mesh position={[0, height, 0]} scale={[width, width, width]} geometry={bldgOctaGeo} material={matTop} dispose={null}>
                <lineSegments geometry={edgesOcta} material={matLine} dispose={null} />
            </mesh>
        </group>
    );
});
TensegrityBuilding.displayName = 'TensegrityBuilding';

const colosseumRings = [
    { geo: new THREE.RingGeometry(10, 12, 32), mat: new THREE.MeshStandardMaterial({ color: "#00ffff", emissive: "#00ffff", emissiveIntensity: 1 }), y: 2 },
    { geo: new THREE.RingGeometry(8, 10, 32), mat: new THREE.MeshStandardMaterial({ color: "#ff00ff", emissive: "#ff00ff", emissiveIntensity: 1 }), y: 5 },
    { geo: new THREE.RingGeometry(6, 8, 32), mat: new THREE.MeshStandardMaterial({ color: "#00ffff", emissive: "#00ffff", emissiveIntensity: 1 }), y: 8 }
];
const colosseumBaseGeo = new THREE.CylinderGeometry(12, 12, 1, 32);
const colosseumBaseMat = new THREE.MeshStandardMaterial({ color: "#050505", metalness: 0.9 });
const colosseumCoreGeo = new THREE.OctahedronGeometry(2, 0);
const colosseumCoreMat = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 2, wireframe: true });

const ColosseumNode = memo(({ onActivate }) => {
    // Merlin Dec 28 2026: plaza Colosseum wrapped like the pit,
    // wrap flowing DOWNWARD at the Fortress beam rate (0.12/s,
    // lib/colosseum/wraps COLOSSEUM_WRAP_FLOW_DOWN). The base is
    // a platform: shared Omega platform graphic, static — its
    // texture is the one shared load, so flowing it would drag
    // every platform in the scene with it.
    const mats = useMemo(() => ({
        ring: plazaWrapMat(PLAZA_PORTALS.colosseum.wrap, { repeat: [6, 1], emissiveIntensity: 0.9, side: THREE.DoubleSide }),
        core: plazaWrapMat(PLAZA_PORTALS.colosseum.coreWrap, { emissiveIntensity: 1 }),
    }), []);
    useFrame((_, delta) => {
        for (const m of [mats.ring, mats.core]) {
            if (m.map) m.map.offset.y = (m.map.offset.y + 0.12 * delta) % 1;
        }
    });
    return (
        <group position={[0, 0.5, 0]}>
            <ScrollingHalo text="THE COLOSSEUM" height={2} color="#00ffff" yOffset={25} speed={0.2} />
            <group onPointerDown={(e) => { e.stopPropagation(); onActivate(); }}>
                {colosseumRings.map((r, i) => (
                    <mesh key={i} position={[0, r.y, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={r.geo} material={mats.ring} dispose={null} />
                ))}
                <mesh position={[0, 0.5, 0]} geometry={colosseumBaseGeo} material={sharedPlatformMat} dispose={null} />
                <mesh name="PORTAL_Colosseum" position={[0, 4, 0]} geometry={colosseumCoreGeo} material={mats.core} dispose={null} />
            </group>
            <Sparkles count={150} scale={[25, 20, 25]} size={4} color="#ffd700" position={[0, 10, 0]} speed={1} />
        </group>
    );
});
ColosseumNode.displayName = 'ColosseumNode';

const saberHiltGeo = new THREE.CylinderGeometry(0.5, 0.5, 4, 16);
const saberBladeGeo = new THREE.CylinderGeometry(0.3, 0.3, 20, 16);
// Merlin Dec 27 2026 21:34 CST: wrap the crossed sabers in a red
// and blue glow. Each blade is now a white-hot core inside two
// additive glow sheaths (inner + outer halo) in its own colour,
// breathing on the clock — emissive/additive only, no new lights.
const saberGlowInnerGeo = new THREE.CylinderGeometry(0.58, 0.58, 20.4, 16, 1, true);
const saberGlowOuterGeo = new THREE.CylinderGeometry(1.0, 1.0, 21, 16, 1, true);
// Hilt wrap material is built in SaberForgeNode (Dec 28 2026).
// Merlin Dec 27 2026 21:36 CST: blades glow and be seen from a
// distance — distance glow law (floor close, max moving away,
// lib/skyscraper/saber-distance-glow) and fog OFF on core + sheaths
// so the city fog can never dim the cross at range.
const saberCoreMat = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false });
const saberGlowMat = (color, opacity) => new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, fog: false,
});
const saberNodeWorldPos = new THREE.Vector3();
const saberRedInnerMat = saberGlowMat("#ff1a1a", 0.55);
const saberRedOuterMat = saberGlowMat("#ff1a1a", 0.16);
const saberBlueInnerMat = saberGlowMat("#1a88ff", 0.55);
const saberBlueOuterMat = saberGlowMat("#1a88ff", 0.16);

const SaberForgeNode = memo(({ onActivate }) => {
    // Hilts wear the knurled saber-body graphic (Merlin Dec 28
    // 2026, all wrapped); blades keep their red/blue glow.
    const saberHiltMat = useMemo(() => plazaWrapMat(PLAZA_PORTALS.saber.wrap, { repeat: [2, 3], emissiveIntensity: 0.45 }), []);
    const nodeRef = useRef(null);
    const redCoreRef = useRef(null);
    const blueCoreRef = useRef(null);
    const redInnerRef = useRef(null);
    const redOuterRef = useRef(null);
    const blueInnerRef = useRef(null);
    const blueOuterRef = useRef(null);
    // Glow breathes (red/blue half a cycle apart) AND obeys the
    // distance glow law: floor close, ramping to max moving away —
    // opacity, sheath girth and core brightness all swell with
    // camera distance so the crossed blades read across the plaza.
    useFrame(({ clock, camera }) => {
        const t = clock.elapsedTime * 2.2;
        let factor = 1;
        if (nodeRef.current) {
            nodeRef.current.getWorldPosition(saberNodeWorldPos);
            factor = saberDistanceGlowFactor(camera.position.distanceTo(saberNodeWorldPos));
        }
        const glow = saberGlowAt(factor);
        const breathe = 0.1 + factor * 0.06;
        saberRedInnerMat.opacity = Math.min(1, glow.innerOpacity + Math.sin(t) * breathe);
        saberRedOuterMat.opacity = Math.min(1, glow.outerOpacity + Math.sin(t) * breathe * 0.5);
        saberBlueInnerMat.opacity = Math.min(1, glow.innerOpacity + Math.sin(t + Math.PI) * breathe);
        saberBlueOuterMat.opacity = Math.min(1, glow.outerOpacity + Math.sin(t + Math.PI) * breathe * 0.5);
        saberCoreMat.color.setScalar(glow.coreBrightness);
        for (const ref of [redCoreRef, blueCoreRef]) {
            if (ref.current) ref.current.scale.set(glow.coreScale, 1, glow.coreScale);
        }
        for (const ref of [redInnerRef, blueInnerRef]) {
            if (ref.current) ref.current.scale.set(glow.innerScale, 1, glow.innerScale);
        }
        for (const ref of [redOuterRef, blueOuterRef]) {
            if (ref.current) ref.current.scale.set(glow.outerScale, 1, glow.outerScale);
        }
    });
    return (
        <group ref={nodeRef} position={[0, 1, 0]}>
            <ScrollingHalo text="SABER FORGE" height={2} color="#ff0000" yOffset={32} speed={0.2} />
            <group position={[0, 12, 0]} onPointerDown={(e) => { e.stopPropagation(); onActivate(); }}>
                <group rotation={[0, 0, Math.PI / 4]} position={[-3, -3, 0]}>
                    <mesh position={[0, -8, 0]} geometry={saberHiltGeo} material={saberHiltMat} dispose={null} />
                    <mesh ref={redCoreRef} name="PORTAL_SaberRed" position={[0, 4, 0]} geometry={saberBladeGeo} material={saberCoreMat} dispose={null} />
                    <mesh ref={redInnerRef} position={[0, 4, 0]} geometry={saberGlowInnerGeo} material={saberRedInnerMat} dispose={null} />
                    <mesh ref={redOuterRef} position={[0, 4, 0]} geometry={saberGlowOuterGeo} material={saberRedOuterMat} dispose={null} />
                </group>
                <group rotation={[0, 0, -Math.PI / 4]} position={[3, -3, 0]}>
                    <mesh position={[0, -8, 0]} geometry={saberHiltGeo} material={saberHiltMat} dispose={null} />
                    <mesh ref={blueCoreRef} name="PORTAL_SaberBlue" position={[0, 4, 0]} geometry={saberBladeGeo} material={saberCoreMat} dispose={null} />
                    <mesh ref={blueInnerRef} position={[0, 4, 0]} geometry={saberGlowInnerGeo} material={saberBlueInnerMat} dispose={null} />
                    <mesh ref={blueOuterRef} position={[0, 4, 0]} geometry={saberGlowOuterGeo} material={saberBlueOuterMat} dispose={null} />
                </group>
            </group>
            <Sparkles count={60} scale={[14, 30, 14]} size={6} color="#ff3344" position={[-4, 15, 0]} speed={2} />
            <Sparkles count={60} scale={[14, 30, 14]} size={6} color="#3399ff" position={[4, 15, 0]} speed={2} />
        </group>
    );
});
SaberForgeNode.displayName = 'SaberForgeNode';

const hoodieBodyGeo = new THREE.CylinderGeometry(2.5, 3, 7, 32);
const hoodieHoodGeo = new THREE.SphereGeometry(2.2, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.65);
const hoodieInsideGeo = new THREE.SphereGeometry(2.0, 32, 32);
const hoodieSleeveGeo = new THREE.CapsuleGeometry(0.9, 5, 16, 16);
const hoodiePocketGeo = new THREE.BoxGeometry(3.5, 2, 0.5);
// The Midas statue (Merlin Dec 28 2026): the giant gold hoodie
// guarding the Store portal. It existed but read near-black —
// metalness 0.9 with no emissive and the plaza's only lights
// hundreds of metres away. Emissive gold + lower metalness so
// the statue actually reads gold after dark; no new real light.
const hoodieGoldMat = new THREE.MeshStandardMaterial({ color: "#FFD700", emissive: "#FFD700", emissiveIntensity: 0.45, metalness: 0.55, roughness: 0.35, side: THREE.DoubleSide });
const hoodieBlackMat = new THREE.MeshBasicMaterial({ color: "#000000" });

const GiantGoldHoodie = memo(({ onActivate }) => {
    // Midas wears the store hero graphic gold-tinted, so the
    // statue stays gold and the portal is wrapped (Dec 28 2026).
    const goldWrapMat = useMemo(() => plazaWrapMat(PLAZA_PORTALS.store.wrap, {
        color: '#FFD700', emissiveIntensity: 0.5, side: THREE.DoubleSide,
    }), []);
    return (
        <group onPointerDown={(e) => { e.stopPropagation(); onActivate(); }} position={[0, 0, 0]} scale={[1.5, 1.5, 1.5]}>
            <mesh name="PORTAL_Hoodie" position={[0, 4, 0]} geometry={hoodieBodyGeo} material={goldWrapMat} dispose={null} />
            <mesh position={[0, 8.5, -0.5]} rotation={[-0.2, 0, 0]} geometry={hoodieHoodGeo} material={goldWrapMat} dispose={null} />
            <mesh position={[0, 8.3, 0.2]} geometry={hoodieInsideGeo} material={hoodieBlackMat} dispose={null} />
            <mesh position={[-3.2, 4.5, 0]} rotation={[0, 0, -0.4]} geometry={hoodieSleeveGeo} material={goldWrapMat} dispose={null} />
            <mesh position={[3.2, 4.5, 0]} rotation={[0, 0, 0.4]} geometry={hoodieSleeveGeo} material={goldWrapMat} dispose={null} />
            <mesh position={[0, 2.5, 2.8]} rotation={[0.2, 0, 0]} geometry={hoodiePocketGeo} material={goldWrapMat} dispose={null} />
        </group>
    );
});
GiantGoldHoodie.displayName = 'GiantGoldHoodie';

// HERMES MALL PORTAL (Merlin, Dec 28 2026): the plaza gateway to
// /hermes. It replaces the plain silver box + green "HERMES
// UPLINK TERMINAL" halo, whose tap set activePlot 'HERMES' — a
// state no branch in page.jsx renders, so the portal was dead
// and said nothing about where it led. Now the digital display
// over the mouth states the mall's intent (trade · travel ·
// knowledge), the posts/beam/membrane wear the mall's own
// graphic (gold light-streaks concourse floor, lava-crack
// border trim, magenta neon — lib/skyscraper/hermes-portal.js),
// and tapping the portal OR walking through its membrane goes
// straight to /hermes. The membrane is named PORTAL_Hermes, so
// the engine's wall test never blocks the mouth (no-barrier
// law); pass-through fires once, from the camera entering the
// portal-local volume in isWithinHermesPortal.
const HermesMallPortal = memo(() => {
    const groupRef = useRef(null);
    const firedRef = useRef(false);
    const scratch = useMemo(() => new THREE.Vector3(), []);
    const enter = () => {
        if (firedRef.current) return;
        firedRef.current = true;
        window.location.assign(HERMES_PORTAL_ROUTE);
    };
    const { bodyMat, borderMat, membraneMat, membraneTex, displayMat, backingMat } = useMemo(() => {
        const loader = new THREE.TextureLoader();
        const bodyTex = mallFloorTexture(THREE, loader, HERMES_PORTAL_WRAP.bodyTexturePath, { x: 2, y: 2 });
        const borderTex = mallBorderTexture(THREE, loader, HERMES_PORTAL_WRAP.borderTexturePath, { x: 6, y: 1 });
        const memTex = mallFloorTexture(THREE, loader, HERMES_PORTAL_WRAP.bodyTexturePath, { x: 3, y: 2 });
        // The digital display: mall storefront-sign ground, magenta
        // outline, gold name, intent + lines + way in — the exact
        // copy from HERMES_PORTAL_DISPLAY.
        const canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 360;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = HERMES_PORTAL_WRAP.signBackground;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = HERMES_PORTAL_WRAP.accent;
        ctx.lineWidth = 8;
        ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);
        ctx.textAlign = 'center';
        ctx.fillStyle = HERMES_PORTAL_WRAP.titleColor;
        ctx.font = '800 92px system-ui, sans-serif';
        ctx.fillText(HERMES_PORTAL_DISPLAY.title, canvas.width / 2, 96, canvas.width - 80);
        ctx.fillStyle = HERMES_PORTAL_WRAP.accent;
        ctx.font = '800 54px system-ui, sans-serif';
        ctx.fillText(HERMES_PORTAL_DISPLAY.intent, canvas.width / 2, 164, canvas.width - 80);
        ctx.fillStyle = '#ffffff';
        ctx.font = '500 36px system-ui, sans-serif';
        HERMES_PORTAL_DISPLAY.lines.forEach((line, i) => {
            ctx.fillText(line, canvas.width / 2, 210 + i * 40, canvas.width - 80);
        });
        ctx.fillStyle = HERMES_PORTAL_WRAP.titleColor;
        ctx.font = '800 40px system-ui, sans-serif';
        ctx.fillText(HERMES_PORTAL_DISPLAY.cta, canvas.width / 2, 336, canvas.width - 80);
        const displayTex = new THREE.CanvasTexture(canvas);
        displayTex.colorSpace = THREE.SRGBColorSpace;
        return {
            bodyMat: new THREE.MeshStandardMaterial({
                map: bodyTex, emissive: '#ffffff', emissiveMap: bodyTex,
                emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.1,
            }),
            borderMat: new THREE.MeshStandardMaterial({
                map: borderTex, emissive: '#ffffff', emissiveMap: borderTex,
                emissiveIntensity: 0.8, roughness: 0.4, metalness: 0.1,
            }),
            membraneMat: new THREE.MeshBasicMaterial({
                map: memTex, transparent: true, opacity: 0.42,
                side: THREE.DoubleSide, depthWrite: false,
            }),
            membraneTex: memTex,
            displayMat: new THREE.MeshBasicMaterial({ map: displayTex }),
            backingMat: new THREE.MeshStandardMaterial({
                map: borderTex, emissive: '#ffffff', emissiveMap: borderTex,
                emissiveIntensity: 0.45, roughness: 0.6, metalness: 0.3,
            }),
        };
    }, []);
    useFrame(({ camera }, delta) => {
        // Living light: the membrane's gold streaks drift the same
        // way they do down the mall concourse.
        scrollTexture(membraneTex, delta, MALL_FLOOR_DRIFT);
        if (firedRef.current || !groupRef.current) return;
        const local = groupRef.current.worldToLocal(scratch.copy(camera.position));
        if (isWithinHermesPortal(local)) enter();
    });
    const geo = HERMES_PORTAL_GEO;
    return (
        <group ref={groupRef} position={[0, 1, 0]}
            onPointerDown={(e) => { e.stopPropagation(); enter(); }}>
            <ScrollingHalo text={HERMES_PORTAL_HALO.text} height={2} color={HERMES_PORTAL_HALO.color} yOffset={16.5} speed={0.15} />
            {/* Posts + beam, wrapped in the mall floor graphic. */}
            {[-1, 1].map((s) => (
                <mesh key={s} position={[s * geo.postX, geo.postH / 2, 0]} material={bodyMat} dispose={null}>
                    <boxGeometry args={[geo.postW, geo.postH, geo.postW]} />
                </mesh>
            ))}
            <mesh position={[0, geo.beamY, 0]} material={bodyMat} dispose={null}>
                <boxGeometry args={[geo.displayW, 0.8, geo.postW]} />
            </mesh>
            {/* Lava-crack trim up both sides of the mouth. */}
            {[-1, 1].map((s) => (
                <mesh key={s} position={[s * (geo.passHalfW - 0.15), geo.membraneY, 0.75]} material={borderMat} dispose={null}>
                    <boxGeometry args={[0.3, geo.membraneH, 0.3]} />
                </mesh>
            ))}
            {/* The digital display, readable from both sides. */}
            <mesh position={[0, geo.displayY, 0]} material={backingMat} dispose={null}>
                <boxGeometry args={[geo.displayW, geo.displayH, 0.3]} />
            </mesh>
            <mesh position={[0, geo.displayY, 0.17]} material={displayMat} dispose={null}>
                <planeGeometry args={[geo.displayW, geo.displayH]} />
            </mesh>
            <mesh position={[0, geo.displayY, -0.17]} rotation={[0, Math.PI, 0]} material={displayMat} dispose={null}>
                <planeGeometry args={[geo.displayW, geo.displayH]} />
            </mesh>
            {/* The pass-through membrane. */}
            <mesh name="PORTAL_Hermes" position={[0, geo.membraneY, 0]} material={membraneMat} dispose={null}>
                <planeGeometry args={[geo.membraneW, geo.membraneH]} />
            </mesh>
            <Sparkles count={50} scale={[16, 16, 6]} position={[0, 7, 0]} color={HERMES_PORTAL_WRAP.accent} size={5} speed={1.5} />
        </group>
    );
});
HermesMallPortal.displayName = 'HermesMallPortal';

// Omega Arch (Merlin, Dec 28 2026): arch, feet and membrane
// wrapped in Omega graphics, gold tint kept.
const OmegaArchNode = memo(({ onActivate }) => {
    const archMat = useMemo(() => plazaWrapMat(PLAZA_PORTALS.omega.wrap, {
        color: '#ffcc88', repeat: [6, 1], emissiveIntensity: 0.85,
    }), []);
    const membraneMat = useMemo(() => plazaWrapMat(PLAZA_PORTALS.omega.membraneWrap, {
        emissiveIntensity: 0.9, transparent: true, opacity: 0.88, side: THREE.DoubleSide,
    }), []);
    return (
        <group position={[0, 0, 0]} onPointerDown={(e) => { e.stopPropagation(); onActivate(); }}>
            <ScrollingHalo text="THE OMEGA ARCH" height={2.5} color="#cc0000" yOffset={28} speed={0.15} />
            <group position={[0, 10.09, 0]}>
                <mesh name="IGNORE_OmegaArch" rotation={[0, 0, -Math.PI * 0.3]} material={archMat} dispose={null}><torusGeometry args={[10, 2, 16, 64, Math.PI * 1.6]} /></mesh>
                <mesh position={[8.37, -8.09, 0]} rotation={[0, 0, Math.PI / 2]} material={archMat} dispose={null}><cylinderGeometry args={[2, 2, 5, 16]} /></mesh>
                <mesh position={[-8.37, -8.09, 0]} rotation={[0, 0, Math.PI / 2]} material={archMat} dispose={null}><cylinderGeometry args={[2, 2, 5, 16]} /></mesh>
                <mesh name="PORTAL_Arch" position={[0, 0, 0]} material={membraneMat} dispose={null}><circleGeometry args={[7, 32]} /></mesh>
            </group>
            <Sparkles position={[0, 10, 0]} count={100} scale={[20, 20, 4]} color="#ffaa00" size={5} speed={1.5} />
        </group>
    );
});
OmegaArchNode.displayName = 'OmegaArchNode';

// Excalibur (Merlin, Dec 28 2026): Camelot knighting, lightning wrap.
const ExcaliburNode = memo(() => {
    const mat = useMemo(() => {
        const tex = new THREE.TextureLoader().load(PLAZA_PORTALS.excalibur.wrap);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.MirroredRepeatWrapping;
        tex.wrapT = THREE.MirroredRepeatWrapping;
        tex.repeat.set(2, 2);
        return new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.3 });
    }, []);
    return (
        <group position={[0, 0, 0]}>
            <ScrollingHalo text={PLAZA_PORTALS.excalibur.halo} height={1.8} color="#7df9ff" yOffset={14} speed={0.2} />
            <mesh name="PORTAL_Excalibur" position={[0, 4, 0]} material={mat} onPointerDown={(e) => { e.stopPropagation(); window.location.assign(PLAZA_PORTALS.excalibur.route); }} dispose={null}>
                <dodecahedronGeometry args={[5, 1]} />
            </mesh>
            <Sparkles count={60} position={[0, 4, 0]} scale={[12, 12, 12]} color="#7df9ff" size={4} speed={3} />
        </group>
    );
});
ExcaliburNode.displayName = 'ExcaliburNode';

// Miles (Merlin, Dec 28 2026): same surface video as his planet in /hub.
const MilesPortalNode = memo(() => {
    const videoTex = useMilesVaultSurfaceTexture();
    return (
        <group position={[0, 0, 0]}>
            <ScrollingHalo text={PLAZA_PORTALS.miles.halo} height={2.8} color="#cc0000" yOffset={20} speed={0.08} />
            <mesh key={videoTex ? 'video' : 'plain'} name="PORTAL_Miles" position={[0, 6, 0]} onPointerDown={(e) => { e.stopPropagation(); window.location.assign(PLAZA_PORTALS.miles.route); }} dispose={null}>
                <boxGeometry args={[10, 14, 0.5]} />
                {videoTex ? <meshBasicMaterial map={videoTex} toneMapped={false} /> : <meshStandardMaterial color="#14343a" emissive="#3a8a92" emissiveIntensity={0.6} metalness={1} roughness={0} />}
                <lineSegments dispose={null}><edgesGeometry args={[new THREE.BoxGeometry(10, 14, 0.5)]} /><lineBasicMaterial color="#0088ff" /></lineSegments>
            </mesh>
            <Sparkles count={80} position={[0, 6, 0]} scale={[12, 16, 4]} color="#0088ff" size={4} speed={2} />
        </group>
    );
});
MilesPortalNode.displayName = 'MilesPortalNode';

// Descension (Merlin, Dec 28 2026): works (drop to city), keep + wrap.
const DescensionPortal = memo(({ onDropToCity }) => {
    const mat = useMemo(() => {
        const tex = new THREE.TextureLoader().load(PLAZA_PORTALS.excalibur.wrapAlt);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.MirroredRepeatWrapping;
        tex.wrapT = THREE.MirroredRepeatWrapping;
        return new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 1.1, transparent: true, opacity: 0.95, side: THREE.DoubleSide });
    }, []);
    return (
        <group position={[0, 0.1, 0]}>
            <ScrollingHalo text="DESCENSION PORTAL" height={1.5} color="#00ffff" yOffset={5} speed={0.2} />
            <mesh name="PORTAL_Descend" rotation={[-Math.PI/2, 0, 0]} material={mat} onPointerDown={(e) => { e.stopPropagation(); if (onDropToCity) onDropToCity(); }} dispose={null}>
                <circleGeometry args={[4, 32]} />
            </mesh>
            <mesh rotation={[-Math.PI/2, 0, 0]} position={[0, 0.05, 0]} material={mat} dispose={null}>
                <ringGeometry args={[4, 4.35, 32]} />
            </mesh>
            <Sparkles count={60} scale={[8, 10, 8]} size={4} color="#00ffff" speed={2} position={[0, 4, 0]} />
        </group>
    );
});
DescensionPortal.displayName = 'DescensionPortal';


// CGI: the tower's flanks had no face — only the front wore its
// video, the east/west sides were bare box edges. Two proud
// curtain-wall skins (lit windows, emissive) hug the flanks for
// the full 730 m shaft, 0.6 m clear of the video boxes so nothing
// z-fights. The video front is untouched.
const TowerFlanks = memo(() => {
    const flankMat = useMemo(() => materialForSkyscraper('towerFacade', 'omega-tower', '#ffffff', {
        repeat: { x: 1, y: 22 },
        emissiveIntensity: 1.2,
    }), []);
    return (
        <group>
            <mesh position={[80.6, -115, -20]} rotation={[0, Math.PI / 2, 0]} material={flankMat} dispose={null}>
                <planeGeometry args={[30, 730]} />
            </mesh>
            <mesh position={[-80.6, -115, -20]} rotation={[0, -Math.PI / 2, 0]} material={flankMat} dispose={null}>
                <planeGeometry args={[30, 730]} />
            </mesh>
        </group>
    );
});
TowerFlanks.displayName = 'TowerFlanks';

// CGI: six glowing air taxis circling the tower shaft at
// staggered heights and radii — the life at height. Positions
// are a pure function of the clock (lib/skyscraper-cgi/life.js);
// the scene only places what that says. Emissive bodies + a
// blinking beacon each; no new real lights.
const AirTraffic = memo(() => {
    const taxiRefs = useRef([]);
    useFrame(() => {
        const nowMs = Date.now();
        for (let i = 0; i < AIR_TAXI_COUNT; i++) {
            const g = taxiRefs.current[i];
            if (!g) continue;
            const taxi = airTaxiFor(i, nowMs);
            g.position.set(taxi.x, taxi.y, taxi.z);
            g.rotation.y = taxi.heading;
            const beacon = g.children[1];
            if (beacon) beacon.visible = taxi.blink;
        }
    });
    return (
        <group>
            {Array.from({ length: AIR_TAXI_COUNT }, (_, i) => (
                <group key={i} ref={(el) => { taxiRefs.current[i] = el; }}>
                    <mesh dispose={null}>
                        <boxGeometry args={[3, 0.8, 1.2]} />
                        <meshBasicMaterial color={AIR_TAXI_COLORS[i]} />
                    </mesh>
                    <mesh position={[0, 0.9, 0]} dispose={null}>
                        <sphereGeometry args={[0.35, 8, 8]} />
                        <meshBasicMaterial color="#ffffff" />
                    </mesh>
                </group>
            ))}
        </group>
    );
});
AirTraffic.displayName = 'AirTraffic';

// CGI: the tower top was a bare box edge. A red crown beacon
// pulses on the clock so the 250 m top reads from the city below.
// Emissive only — the pulse is an opacity ride, no light.
const TowerCrownBeacon = memo(() => {
    const matRef = useRef();
    useFrame(() => {
        if (matRef.current) matRef.current.opacity = 0.35 + elevatorBeaconAt(Date.now()) * 0.65;
    });
    return (
        <group position={[0, 252, -20]}>
            <mesh dispose={null}>
                <sphereGeometry args={[2, 16, 16]} />
                <meshBasicMaterial ref={matRef} color="#ff2244" transparent opacity={1} />
            </mesh>
            <mesh rotation-x={Math.PI / 2} dispose={null}>
                <ringGeometry args={[3, 4, 32]} />
                <meshBasicMaterial color="#ff2244" transparent opacity={0.5} side={THREE.DoubleSide} />
            </mesh>
        </group>
    );
});
TowerCrownBeacon.displayName = 'TowerCrownBeacon';

const Plot = memo(({ gridX, gridZ, spanX = 1, spanZ = 1, name, mapName, mapColor = '#ffffff', children }) => {
    const { registerPlot, unregisterPlot } = useMapObjects();

    // Merlin Dec 28 2026: every plot platform wears the ONE
    // shared Omega platform graphic (sharedPlatformMat, one
    // cached load) — saber, colosseum, store, hermes, omega
    // and every other plaza plot alike, no per-plot opt-in.

    const { posX, posZ, layers, parcelWidth, parcelDepth } = useMemo(() => {
        const pX = gridX * BLOCK_SIZE + ((spanX - 1) * BLOCK_SIZE) / 2;
        const pZ = gridZ * BLOCK_SIZE + ((spanZ - 1) * BLOCK_SIZE) / 2;
        const pWidth = spanX * BLOCK_SIZE - ROAD_WIDTH;
        const pDepth = spanZ * BLOCK_SIZE - ROAD_WIDTH;
        
        const stepCount = 4;
        const stepHeight = 0.5 / stepCount; 
        const stepOut = 0.8; 

        const generatedLayers = [];
        for (let i = 0; i < stepCount; i++) {
            const w = pWidth + (i * stepOut * 2);
            const d = pDepth + (i * stepOut * 2);
            const y = 0.5 - (i * stepHeight) - (stepHeight / 2);
            generatedLayers.push({
                geo: new THREE.BoxGeometry(w, stepHeight, d),
                edges: new THREE.EdgesGeometry(new THREE.BoxGeometry(w, 0, d)),
                y: y, edgeY: y + (stepHeight / 2) + 0.005 
            });
        }
        return { posX: pX, posZ: pZ, layers: generatedLayers, parcelWidth: pWidth, parcelDepth: pDepth };
    }, [gridX, gridZ, spanX, spanZ]);

    useEffect(() => {
        registerPlot({ id: name, name: mapName || name, x: posX, z: posZ, width: parcelWidth, height: parcelDepth, color: mapColor });
        return () => unregisterPlot(name);
    }, [name, mapName, posX, posZ, parcelWidth, parcelDepth, mapColor, registerPlot, unregisterPlot]);

    return (
        <group position={[posX, -479.75, posZ]} name={`Plot_${name}`}>
            {layers.map((layer, idx) => (
                <group key={`layer-${idx}`}>
                    <mesh position={[0, layer.y, 0]} geometry={layer.geo} material={sharedPlatformMat} receiveShadow dispose={null} />
                    <lineSegments position={[0, layer.edgeY, 0]} geometry={layer.edges} material={lineMaterial} dispose={null} />
                </group>
            ))}
            <group position={[0, 0.5, 0]}>{children}</group>
        </group>
    );
});
Plot.displayName = 'Plot';

// Labelled city life near spawn: who they are, in the world.
const CITY_NPCS = [
    { name: 'MARA · GUIDE', pos: [6, -479.9, 22], color: '#00f0ff', line: 'Tower entrance is north — step on the pink ring, or tap ENTER TOWER.' },
    { name: 'JUN · MECHANIC', pos: [-7, -479.9, 12], color: '#ffd700', line: 'Lightcycle is parked by spawn. Tunnels ride inside or outside — your approach picks.' },
    { name: 'VESK · COURIER', pos: [10, -479.9, -2], color: '#39ff14', line: 'Elevator button is on Floor 1, red square. GROUND brings you back out here.' },
    { name: 'ORA · KEEPER', pos: [-10, -479.9, -8], color: '#ff00ff', line: 'Floors 1 to 4 are built. Higher floors are honest construction voids — for now.' },
];
const CityNpcs = memo(() => {
    const refs = useRef([]);
    const [spoken, setSpoken] = useState(-1);
    useFrame(({ clock }) => {
        const t = clock.elapsedTime;
        refs.current.forEach((g, i) => {
            if (!g) return;
            g.position.y = CITY_NPCS[i].pos[1] + Math.abs(Math.sin(t * 1.6 + i * 1.7)) * 0.12;
            g.rotation.y = Math.sin(t * 0.35 + i * 2.1) * 0.7;
        });
    });
    return (<group>{CITY_NPCS.map((n, i) => (
        <group key={n.name} ref={(el) => { refs.current[i] = el; }} position={n.pos}
            onPointerDown={(e) => { e.stopPropagation(); setSpoken(spoken === i ? -1 : i); }}>
            <mesh position={[0, 0.95, 0]} dispose={null}>
                <capsuleGeometry args={[0.34, 1.05, 4, 10]} />
                <meshStandardMaterial color="#10161f" emissive={n.color} emissiveIntensity={0.22} roughness={0.6} />
            </mesh>
            <mesh position={[0, 1.78, 0]} dispose={null}>
                <sphereGeometry args={[0.24, 14, 14]} />
                <meshStandardMaterial color="#1a222c" emissive={n.color} emissiveIntensity={0.3} />
            </mesh>
            <Billboard position={[0, 2.45, 0]}>
                <Text font="/fonts/DejaVuSans.ttf" fontSize={0.42} color={n.color} anchorX="center" outlineWidth={0.03} outlineColor="#000000">{n.name}</Text>
            </Billboard>
            {spoken === i && (
                <SignText billboard position={[0, 3.55, 0]} fontSize={0.32} maxWidth={5.2} plateWidth={5.6} plateHeight={1.15}>
                    {n.line.length > 72 ? `${n.line.slice(0, 72).trim()}…` : n.line}
                </SignText>
            )}
        </group>))}</group>);
});
CityNpcs.displayName = 'CityNpcs';

export default function Exterior({ 
    currentFloor, setCurrentFloor, animState, setAnimState, setActivePlot, 
    inMilesRoom, setInMilesRoom, setShowMilesModal, isGhostMode, isDead, setShowRestrictedModal,
    onDropToCity, onEnterTower = null, onFlameActivate = null, flameRiseT = 0, towerWrapTex = null
}) {
    const videoTex = useVideoTexture('/media/skyscraper/0ihsu0.mp4', { muted: true, loop: true, playsInline: true });
    videoTex.colorSpace = THREE.SRGBColorSpace;
    videoTex.wrapS = THREE.RepeatWrapping;
    videoTex.wrapT = THREE.ClampToEdgeWrapping;

    const portalVidTex = useVideoTexture('/media/skyscraper/jmepsg.mp4', { muted: true, loop: true, playsInline: true });
    portalVidTex.colorSpace = THREE.SRGBColorSpace;

    // DOOR PORTAL wrap (Merlin Dec 28 2026): the ENTER TOWER
    // door — city ring, door frame and cloud panel — wears
    // the Omega graphics mirrored on every edge, emissive
    // glow (plazaWrapMat law). Tap the door (or walk onto
    // the ring, engine-side arm-on-exit) to re-enter Floor 1
    // inside the door facing the elevator.
    const doorWrapMat = useMemo(() => plazaWrapMat(TOWER_DOOR_PORTAL.wrap, {
        repeat: [3, 2], emissiveIntensity: 1.15,
    }), []);
    const doorRingMat = useMemo(() => plazaWrapMat(TOWER_DOOR_PORTAL.wrapAlt, {
        repeat: [2, 2], emissiveIntensity: 1.35, transparent: true, opacity: 0.92,
        side: THREE.DoubleSide,
    }), []);
    const enterTower = () => {
        if (onEnterTower) onEnterTower();
        else setCurrentFloor(1);
    };

    // OMEGA-FLAG (Merlin Dec 28 2026): ONE video load instance,
    // TWO copies/faces wearing it — the left+right lobby monitors
    // that carried the Christmas Coca-Cola banner. Both AdPanels
    // below receive this same texture; neither loads its own.
    const omegaFlagTex = useVideoTexture(OMEGA_FLAG_VIDEO_SRC, { muted: true, loop: true, playsInline: true });
    omegaFlagTex.colorSpace = THREE.SRGBColorSpace;
    const omegaFlagCrop = omegaFlagCoverCrop(LOBBY_AD_PANEL.widthM / LOBBY_AD_PANEL.heightM);
    omegaFlagTex.repeat.set(omegaFlagCrop.repeatX, omegaFlagCrop.repeatY);
    omegaFlagTex.offset.set(omegaFlagCrop.offsetX, omegaFlagCrop.offsetY);

    // Merlin Dec 27 2026 20:06 CST: light-loop wrap for the four
    // tensegrity node towers, copies wrap Node Alpha/Beta/
    // Gamma/Delta (see TensegrityBuilding). Dec 27 20:21 CST:
    // the ONE load instance moved up to NexusEngine, which also
    // feeds the super-speed phasing aura + trail ghosts from
    // the same decoded source; it arrives here as towerWrapTex.
    // Dec 28 2026: both NeonTunnels (surface + underworld)
    // clone that same handle — still exactly one load.

    const underworldRef = useRef();
    const windCloudRef = useRef();
    const [rovingPos, setRovingPos] = useState([0, 0]);

    // The city floor wears the Omega Current floor graphic
    // (plazaFloorMat, module level): same plane, same
    // DRIVE_CityFloor name the bike raycasts against, 100 repeats
    // of the 40 m tile over the 4000 m floor. ENDLESS (Wave 4):
    // streamed chunks wear plazaFloorChunkMat at tileM 40 so the
    // same graphic + flow continue seamlessly past the home edge;
    // chunk meshes carry the DRIVE_ names for the bike raycast.
    // Live flow heading (unit XZ), eased toward the player each
    // frame; starts toward spawn.
    const floorFlowDirRef = useRef({ ...PLAZA_FLOOR_SPAWN_DIRECTION });
    const cloudFloorChunkMat = useMemo(() => new THREE.MeshStandardMaterial({
        color: '#020202', roughness: 1, metalness: 0,
    }), []);
    // The underworld floor is a raycast-only plane (opacity 0, like
    // the home DRIVE_FloorUnder) — ghost-mode walking/biking rides
    // it, so it streams too, invisibly, on the same floor-0 terms.
    const underFloorChunkMat = useMemo(() => new THREE.MeshBasicMaterial({
        color: '#000000', transparent: true, opacity: 0.0, side: THREE.DoubleSide,
    }), []);

    useEffect(() => {
        const updateRoving = () => {
            const step = Math.floor(Date.now() / 60000);
            const spots = [[3, -2], [-5, 4], [2, 4], [-3, -4], [4, -4]];
            const spot = spots[step % spots.length];
            setRovingPos([spot[0] * 100, spot[1] * 100]); 
        };
        updateRoving();
        const interval = setInterval(updateRoving, 1000);
        return () => clearInterval(interval);
    }, []);

    useFrame(({ camera }, delta) => {
        // Omega Current flow (Merlin Dec 28): the floor graphic
        // travels toward the platforms/player — direction from
        // plaza centre to the camera (rides with the player),
        // eased so it swings smoothly, integrated into every
        // floor texture's offset (home floor + chunks share
        // the one current; platforms wear the shared Omega
        // platform graphic, static).
        const targetDir = plazaFloorFlowDirection(camera.position.x, camera.position.z, floorFlowDirRef.current);
        floorFlowDirRef.current = plazaFloorSmoothDirection(floorFlowDirRef.current, targetDir, delta);
        const step = plazaFloorOffsetDelta(floorFlowDirRef.current, delta);
        for (const { tex, vSign } of plazaFloorTextures) {
            tex.offset.x = (tex.offset.x + step.u) % 1;
            tex.offset.y = (tex.offset.y + vSign * step.v) % 1;
        }
        if (underworldRef.current) {
            const isUnder = camera.position.y < -200 || isGhostMode || isDead;
            underworldRef.current.visible = isUnder;
        }
        // CGI: the mid-level cloud bank drifts around the tower
        // shaft on the Tower wind (pure function of the clock).
        if (windCloudRef.current) {
            const bank = cloudBankAt(Date.now());
            windCloudRef.current.position.set(bank.x, 0, bank.z);
        }
    });

    return (
        <group>
            {/* CGI: the low cloud hugs the city; the mid-level bank
                (y=-200, wrapping the shaft, + a high bank above the
                crown) drifts on the wind. */}
            <Clouds material={THREE.MeshBasicMaterial} texture="/media/skyscraper/cloud.png">
                <Cloud position={[0, -5, 0]} bounds={[150, 10, 150]} volume={200} color="#112233" opacity={0.8} speed={0.2} />
            </Clouds>
            <group ref={windCloudRef}>
                <Clouds material={THREE.MeshBasicMaterial} texture="/media/skyscraper/cloud.png">
                    <Cloud position={[0, -200, 0]} bounds={[400, 50, 400]} volume={400} color="#050a10" opacity={0.9} speed={0.1} />
                    <Cloud position={[0, 100, 0]} bounds={[300, 40, 300]} volume={300} color="#1a2436" opacity={0.7} speed={0.15} />
                </Clouds>
            </group>

            <group ref={underworldRef} position={[0, -550, 0]}>
                <mesh dispose={null}>
                    <sphereGeometry args={[3000, 32, 32]} />
                    <meshBasicMaterial color="#1a0033" side={THREE.BackSide} />
                </mesh>
                
                <mesh name="DRIVE_FloorUnder" rotation-x={-Math.PI / 2} position-y={0} dispose={null}>
                    <planeGeometry args={[4000, 4000]} />
                    <meshBasicMaterial color="#000000" transparent opacity={0.0} side={THREE.DoubleSide} />
                </mesh>
                <gridHelper args={[4000, 100, '#ff0000', '#330000']} />
                
                <NeonTunnel startPos={[-300, 0, 200]} color="#ff0000" isUnderworld={true} wrapTex={towerWrapTex} />
                
                <PortalWarp name="PORTAL_Respawn" position={[150, 7.5, 0]} />
                <PortalWarp name="PORTAL_WarpB" position={[200, 7.5, 0]} color="#ff0044" />

                <group position={[0, 69.95, 0]} rotation={[Math.PI, 0, 0]}>
                    {/* Holed where the tunnels pierce it — the
                        solid sheet (and its grid lines) sliced
                        across the tube and blocked the ride. */}
                    <mesh name="IGNORE_UnderCeiling" rotation-x={-Math.PI / 2} geometry={underCeilingGeo} dispose={null}>
                        <meshBasicMaterial color="#020005" side={THREE.FrontSide} />
                    </mesh>
                </group>
            </group>

            {!isGhostMode && currentFloor === 0 && (
                <group position={[rovingPos[0], -479.9, rovingPos[1]]}>
                    <PortalWarp name="PORTAL_Respawn" position={[0, 7.5, 0]} />
                </group>
            )}

            <mesh position={[0, 125, -20]} onPointerDown={(e) => e.stopPropagation()} dispose={null}><boxGeometry args={[160, 250, 30]} /><meshBasicMaterial map={videoTex} side={THREE.FrontSide} /></mesh>
            <mesh position={[0, -240, -20]} onPointerDown={(e) => e.stopPropagation()} dispose={null}><boxGeometry args={[160, 480, 30]} /><meshBasicMaterial map={videoTex} side={THREE.FrontSide} /></mesh>
            
            <mesh name="DRIVE_CloudFloor" rotation-x={-Math.PI / 2} position-y={0} onPointerDown={(e) => e.stopPropagation()} dispose={null}><planeGeometry args={[4000, 4000]} /><meshStandardMaterial color="#020202" roughness={1} metalness={0} side={THREE.FrontSide} /></mesh>
            <mesh name="DRIVE_CityFloor" rotation-x={-Math.PI / 2} position-y={-480} onPointerDown={(e) => e.stopPropagation()} material={plazaFloorMat} geometry={cityFloorGeo} dispose={null} />
            {/* ENDLESS (Wave 4): both exterior levels stream past the
                4000 m home floors — the bike is fast, so these rings
                build 8 chunks/frame. The underworld level streams
                invisibly on the same terms (see the underworldRef
                group above — its floor is raycast-only too). */}
            <StreamingGround material={cloudFloorChunkMat} tileM={1} y={-0.02} radius={3} budget={8} name="DRIVE_CloudFloor" />
            <StreamingGround material={plazaFloorChunkMat} tileM={PLAZA_FLOOR_WRAP.tileM} y={-480.02} radius={3} budget={8} name="DRIVE_CityFloor" skipRects={cityChunkSkipRects} />
            <StreamingGround material={underFloorChunkMat} tileM={1} y={-550.02} radius={3} budget={8} name="DRIVE_FloorUnder" receiveShadow={false} />
            
            <group position={[0, -479.9, 0]}>
                <ProceduralRoads gridSize={40} blockSize={BLOCK_SIZE} roadWidth={ROAD_WIDTH} />
                {/* CGI: StreetLights existed but was never mounted —
                    the roads had no lamps. Central 2000 m only
                    (fog far is 800, the rest is unseen); two
                    instanced draw calls. */}
                <StreetLights gridSize={20} blockSize={BLOCK_SIZE} />
                <NeonTunnel startPos={[300, 0, -200]} color="#00ffff" isUnderworld={false} wrapTex={towerWrapTex} />
            </group>

            {/* CGI: lit tower flanks, air traffic, crown beacon. */}
            <TowerFlanks />
            <AirTraffic />
            <TowerCrownBeacon />

            <EternalFlame position={[0, -479.9, 120]} hearth="ground" onActivate={onFlameActivate} riseT={flameRiseT} />
            {/* Dec28 earth-swap: hub Earth atop its plinth (Daily
                Planet style) where the plaza Christmas tree stood,
                left of the flame; tap = flame dive to /hub
                (lib/skyscraper/plaza-earth.js placement law). */}
            <PlazaEarth onActivate={onFlameActivate} />
            <CityNpcs />
            {/* Discovery rings (Merlin Dec 28 2026): every other
                program wrapped out on the infinite land, rings
                every direction, further out more to find. */}
            <DiscoveryRings />
            {/* Destination: the tower entrance reads from spawn.
                Dec 28 omega-words: OMEGA TOWER lettering wrapped
                (omega-letter over gold, frameless omega backing,
                gold glow) — see OmegaTowerSign.jsx. */}
            <OmegaTowerSign position={[0, -462, -4]} />
            {/* Lobby side-wall monitors (Merlin Dec 21): the
                monitor in each side wall is an ad space,
                angled in toward spawn. Dec28 earth-swap: the
                Christmas Coca-Cola (Santa) house banner is off
                these panels — honest house creative until sold,
                sellable in ad-spaces. */}
            <AdPanel surfaceId="lobby-panel-left" width={LOBBY_AD_PANEL.widthM} height={LOBBY_AD_PANEL.heightM}
                position={[-42, -469.9, 2]} rotation={[0, 0.38, 0]} sharedTex={omegaFlagTex} />
            <AdPanel surfaceId="lobby-panel-right" width={LOBBY_AD_PANEL.widthM} height={LOBBY_AD_PANEL.heightM}
                position={[42, -469.9, 2]} rotation={[0, -0.38, 0]} sharedTex={omegaFlagTex} />
            <mesh position={[0, -468, -4.5]} dispose={null}>
                <cylinderGeometry args={[0.35, 0.35, 22, 10]} />
                <meshBasicMaterial color="#00f0ff" transparent opacity={0.55} />
            </mesh>
            {/* Physical units + decay 1.5: intensity 2 delivered
                ~nothing at plaza distance (Dec 22 black spawn). */}
            <pointLight position={[100, -450, 100]} color="#00ffff" intensity={1600} distance={800} decay={1.5} />
            <pointLight position={[-100, -450, 100]} color="#ff00ff" intensity={1600} distance={800} decay={1.5} />

            <Plot gridX={-6} gridZ={-6} name="NodeAlpha" mapName="Node Alpha" mapColor="#ff00ff"><TensegrityBuilding width={50} height={120} color="#ff00ff" wrapTex={towerWrapTex} /></Plot>
            <Plot gridX={6} gridZ={6} name="NodeBeta" mapName="Node Beta" mapColor="#00ffff"><TensegrityBuilding width={60} height={80} color="#00ffff" wrapTex={towerWrapTex} /></Plot>
            <Plot gridX={-6} gridZ={6} name="NodeGamma" mapName="Node Gamma" mapColor="#39ff14"><TensegrityBuilding width={40} height={180} color="#39ff14" wrapTex={towerWrapTex} /></Plot>
            <Plot gridX={6} gridZ={-6} name="NodeDelta" mapName="Node Delta" mapColor="#ffaa00"><TensegrityBuilding width={70} height={100} color="#ffaa00" wrapTex={towerWrapTex} /></Plot>

            <Plot gridX={0} gridZ={-4} name="RestrictedArea" mapName="Restricted Sector" mapColor="#aa00ff">
                <HorizontalPortalNode portalVidTex={portalVidTex} onActivate={() => setShowRestrictedModal(true)} />
            </Plot>

            <Plot gridX={0} gridZ={4} name="Vortex" mapName="Vortex Mirror" mapColor="#00ffff">
                <group position={[0, 1, 0]}>
                    <ScrollingHalo text="VORTEX MIRROR" height={2.2} color="#00ffff" yOffset={16} speed={0.12} />
                    <mesh name="PORTAL_Vortex" onPointerDown={(e) => { e.stopPropagation(); setActivePlot('VORTEX'); }} dispose={null}>
                        <boxGeometry args={[15, 20, 2]} />
                        <meshStandardMaterial color="#00ffff" wireframe />
                    </mesh>
                    <Sparkles count={80} scale={[16, 22, 4]} color="#00ffff" size={5} speed={1.5} />
                </group>
            </Plot>

            <Plot gridX={-4} gridZ={0} name="BillboardMatrix" mapName="Billboard Request" mapColor="#00e5ff">
                <BillboardNode onActivate={() => window.location.assign(PLAZA_PORTALS.billboards.route)} videoTex={videoTex} />
            </Plot>

            <Plot gridX={2} gridZ={0} name="UnderworldGate" mapName="Abyssal Gate" mapColor="#ff0044">
                <group position={[0, 0, 0]}>
                    <ScrollingHalo text="ABYSSAL GATE" height={2} color="#ff0044" yOffset={18} speed={0.15} />
                    <PortalWarp name="PORTAL_WarpB" position={[0, 7.5, 0]} color="#ff0044" />
                </group>
            </Plot>

            {/* 🚀 HAMUNAPTRA NODE PLACED 1 PARCEL AWAY */}
            <Plot gridX={-1} gridZ={0} name="Hamunaptra" mapName="Hamunaptra" mapColor="#d4af37">
                <AnubisNode onActivate={() => window.location.assign(PLAZA_PORTALS.hamunaptra.route)} />
            </Plot>

            <Plot gridX={4} gridZ={0} name="MiddleEarth" mapName={PLAZA_PORTALS.middleEarth.mapName} mapColor="#39ff14">
                <ForestNode onActivate={() => window.location.assign(PLAZA_PORTALS.middleEarth.route)} />
            </Plot>

            {/* Store portal (Merlin Dec 28 2026): the Midas statue
                now links straight to our native /store — not the
                old external apparel uplink. Statue wears the
                hero plate gold-tinted; platform wears the shared
                Omega platform graphic like every platform. */}
            <Plot gridX={-3} gridZ={-3} name="Apparel" mapName="Olympus Store" mapColor="#FFD700">
                <group position={[0, 1, 0]}>
                    <ScrollingHalo text="OLYMPUS STORE" height={2} color="#FFD700" yOffset={22} speed={0.15} />
                    <GiantGoldHoodie onActivate={() => window.location.assign('/store')} />
                    <SignText billboard position={[0, 18.8, 0]} fontSize={1.8} color="#FFD700">MIDAS</SignText>
                    <Sparkles count={80} scale={[25, 25, 25]} color="#FFD700" size={6} speed={1.5} />
                </group>
            </Plot>

            <Plot gridX={3} gridZ={-3} name="SaberForge" mapName="Saber Forge" mapColor="#ff0000">
                {/* Crossed sabers (Merlin Dec 27 2026): entry now goes to our native saber forge, not the external lightsaber company uplink. */}
                <SaberForgeNode onActivate={() => setActivePlot('SABER_FORGE_CUTSCENE')} />
            </Plot>

            <Plot gridX={-4} gridZ={4} spanX={2} spanZ={2} name="Colosseum" mapName="The Colosseum" mapColor="#00ffff">
                <ColosseumNode onActivate={() => setActivePlot('COLOSSEUM')} />
            </Plot>

            <Plot gridX={4} gridZ={4} name="OmegaArch" mapName="Omega Arch" mapColor="#ffaa00">
                <OmegaArchNode onActivate={() => setActivePlot('OMEGA_ARCH')} />
            </Plot>

            {/* Hermes Mall portal (Merlin, Dec 28 2026): display
                states the mall intent, body wrap matches the mall
                (gold streaks + magenta), platform shared Omega,
                tap or walk through goes to /hermes. */}
            <Plot gridX={-3} gridZ={3} name={HERMES_PORTAL_PLOT.name} mapName={HERMES_PORTAL_PLOT.mapName} mapColor={HERMES_PORTAL_PLOT.mapColor}>
                <HermesMallPortal />
            </Plot>

            <Plot gridX={3} gridZ={3} name="Excalibur" mapName="Excalibur · Camelot" mapColor="#7df9ff">
                <ExcaliburNode />
            </Plot>

            {/* Trident (Merlin Dec 28 2026): gold-wrapped, upward
                gold flow, tap -> walk/pick up/raise/slam/sparks
                cutscene -> Atlantis 2. Free plot east of
                Excalibur, south of the Omega Arch. */}
            <Plot gridX={TRIDENT_PLOT.gridX} gridZ={TRIDENT_PLOT.gridZ} name="Trident" mapName={TRIDENT_MAP_NAME} mapColor="#ffcf5e">
                <TridentNode onActivate={() => setActivePlot('TRIDENT_CUTSCENE')} />
            </Plot>

            <Plot gridX={0} gridZ={6} name="IceDragon" mapName="Ice Dragon" mapColor="#ffffff">
                <DragonNode onActivate={() => window.location.assign(PLAZA_PORTALS.dragon.route)} />
            </Plot>
            
            <Plot gridX={0} gridZ={-6} name="MilesRoom" mapName="Miles Planet" mapColor="#0088ff">
                <MilesPortalNode />
            </Plot>

            <group position={[0, 0, -4.5]}>
                <group position={[0, -479.9, 0]}>
                    <ScrollingHalo text="ASCENSION PORTAL" height={1.5} color="#ff00ff" yOffset={5} speed={0.2} />
                    {/* DOOR PORTAL (Dec 28): wrapped disc + ring
                        at the tower door — walk on (arm-on-exit
                        in the engine) or tap to re-enter. */}
                    <mesh name="PORTAL_Ascend" rotation={[-Math.PI/2, 0, 0]} position={[0, 0.06, 0]}
                        material={doorRingMat}
                        onPointerDown={(e) => { e.stopPropagation(); enterTower(); }} dispose={null}>
                        <circleGeometry args={[TOWER_DOOR_PORTAL.r, 48]} />
                    </mesh>
                    <mesh rotation={[-Math.PI/2, 0, 0]} position={[0, 0.09, 0]}
                        material={doorWrapMat}
                        onPointerDown={(e) => { e.stopPropagation(); enterTower(); }} dispose={null}>
                        <ringGeometry args={[TOWER_DOOR_PORTAL.r, TOWER_DOOR_PORTAL.r + 0.4, 48]} />
                    </mesh>
                    {/* wrapped door frame against the tower front
                        (z=-0.4 local = -4.9 world, clear of the
                        sign above and the green button right) */}
                    <mesh position={[-3.2, 3, -0.4]} material={doorWrapMat}
                        onPointerDown={(e) => { e.stopPropagation(); enterTower(); }} dispose={null}>
                        <boxGeometry args={[0.7, 6, 0.5]} />
                    </mesh>
                    <mesh position={[3.2, 3, -0.4]} material={doorWrapMat}
                        onPointerDown={(e) => { e.stopPropagation(); enterTower(); }} dispose={null}>
                        <boxGeometry args={[0.7, 6, 0.5]} />
                    </mesh>
                    <mesh position={[0, 6.2, -0.4]} material={doorWrapMat}
                        onPointerDown={(e) => { e.stopPropagation(); enterTower(); }} dispose={null}>
                        <boxGeometry args={[7.1, 0.7, 0.5]} />
                    </mesh>
                    {/* LIGHTNING FRONT DOOR (Merlin Dec 28 2026):
                        posted in the city door frame — lightning
                        wall loops; click fades to the seam-door
                        video, enter at the blinding peak, fades
                        back. Same shared videos as cloud + inside. */}
                    <group position={[0, 3, -0.32]}>
                        <LightningDoor id="outside" width={5.7} height={5.9}
                            onPass={enterTower} />
                    </group>
                    <Sparkles count={60} scale={[8, 10, 8]} size={4} color="#ff00ff" speed={2} position={[0, 4, 0]} />
                </group>

                <DescensionPortal onDropToCity={onDropToCity} />
            </group>

            {/* FLOOR-DROP PORTAL (Dec 2, 2026): the way out of the
                clouds — a clear opening in the cloud floor just
                ahead of the Descension column, on the spawn's
                northward line. Walk onto it (or tap the ring) and
                drop to the city floor below. A teleport, never a
                fall: no damage, no HP loss, ever. */}
            <group position={[SKY_DROP_PORTAL.x, 0.1, SKY_DROP_PORTAL.z]}>
                <ScrollingHalo text="DROP TO THE CITY" height={1.5} color="#00ffff" yOffset={5} speed={0.2} />
                <mesh name="PORTAL_SkyDrop" rotation={[-Math.PI/2, 0, 0]} onPointerDown={(e) => { e.stopPropagation(); if (onDropToCity) onDropToCity(); }} dispose={null}>
                    <circleGeometry args={[SKY_DROP_PORTAL.r, 48]} />
                    <meshStandardMaterial color="#000000" emissive="#000000" emissiveIntensity={0} transparent opacity={0.9} side={THREE.DoubleSide} />
                </mesh>
                <mesh rotation={[-Math.PI/2, 0, 0]} position={[0, 0.05, 0]} onPointerDown={(e) => { e.stopPropagation(); if (onDropToCity) onDropToCity(); }} dispose={null}>
                    <ringGeometry args={[SKY_DROP_PORTAL.r, SKY_DROP_PORTAL.r + 0.35, 48]} />
                    <meshStandardMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={2.5} transparent opacity={0.9} side={THREE.DoubleSide} />
                </mesh>
                <Sparkles count={60} scale={[9, 10, 9]} size={4} color="#00ffff" speed={2} position={[0, 3, 0]} />
            </group>

            {/* City-level entrance sign: the ENTER TOWER panel
                below sits at cloud level (y 5), invisible from
                spawn on the city floor — this sign + tap target
                stands over the ascension ring where the walker
                actually arrives. */}
            <group position={[0, -479.9, -4.5]}>
                <SignText position={[0, 7, 0]} fontSize={2.2} color="#00ffff">ENTER TOWER</SignText>
                <mesh position={[4, 3, 0]} onPointerDown={(e) => { e.stopPropagation(); enterTower(); }} dispose={null}>
                    <boxGeometry args={[1.4, 1.8, 0.3]} />
                    <meshStandardMaterial color="#39ff14" emissive="#39ff14" emissiveIntensity={2} />
                </mesh>
            </group>

            {/* DOOR PORTAL, cloud level (Dec 28): the ENTER
                TOWER panel wears the mirrored Omega wrap with
                a glowing ring; tap anywhere on the door to
                re-enter the tower inside the door. */}
            <group position={[0, 0, -4.9]}>
                <mesh name="PORTAL_TowerDoor" position={[0, 5, 0]} material={doorWrapMat}
                    onPointerDown={(e) => { e.stopPropagation(); enterTower(); }} dispose={null}>
                    <boxGeometry args={[12, 10, 0.5]} />
                </mesh>
                <group position={[0, 5, 0.27]}>
                    <LightningDoor id="outside" width={11.6} height={9.6}
                        onPass={enterTower} />
                </group>
                <mesh position={[0, 5, 0.42]} material={doorRingMat}
                    onPointerDown={(e) => { e.stopPropagation(); enterTower(); }} dispose={null}>
                    <torusGeometry args={[4.2, 0.18, 12, 56]} />
                </mesh>
                <mesh position={[4, 5, 0.46]} onPointerDown={(e) => { e.stopPropagation(); enterTower(); }} dispose={null}>
                    <boxGeometry args={[1, 1.5, 0.2]} />
                    <meshStandardMaterial color="#39ff14" emissive="#39ff14" emissiveIntensity={2} />
                </mesh>
                <SignText position={[0, 5, 0.48]} fontSize={2} color="#00ffff">ENTER TOWER</SignText>
            </group>
        </group>
    );
}

const ScrollingHalo = memo(({ text, height = 2.5, color = "#cc0000", yOffset = 10, speed = 0.15 }) => {
    const meshRef = useRef();
    const textureRef = useRef(null);

    const { dynamicRadius, texture } = useMemo(() => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        ctx.font = '900 120px "Arial Black", Impact, sans-serif';
        ctx.letterSpacing = '12px';
        const textString = `   ${text}   `;
        canvas.width = ctx.measureText(textString).width;
        canvas.height = 256; 
        ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = color; ctx.fillRect(0, 30, canvas.width, 12); ctx.fillRect(0, 214, canvas.width, 12); 
        ctx.font = '900 120px "Arial Black", Impact, sans-serif';
        ctx.letterSpacing = '12px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 25;
        ctx.fillText(textString, canvas.width / 2, canvas.height / 2 + 5);

        const tex = new THREE.CanvasTexture(canvas);
        tex.needsUpdate = true; tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
        const calculatedRadius = (canvas.width / (canvas.height / height)) / (2 * Math.PI);
        return { dynamicRadius: Math.max(calculatedRadius, 4), texture: tex };
    }, [text, color, height]);

    useEffect(() => {
        textureRef.current = texture;
        if (meshRef.current) {
            meshRef.current.material.map = texture;
            meshRef.current.material.emissiveMap = texture;
            meshRef.current.material.needsUpdate = true;
        }
        return () => texture.dispose();
    }, [texture]);

    useFrame((state, delta) => { if (textureRef.current) textureRef.current.offset.x -= delta * speed; });

    return (
        <group position={[0, yOffset, 0]}>
            <mesh ref={meshRef} onPointerDown={(e) => e.stopPropagation()} dispose={null}>
                <cylinderGeometry args={[dynamicRadius, dynamicRadius, height, 64, 1, true]} />
                <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1.5} transparent={true} side={THREE.FrontSide} />
            </mesh>
        </group>
    );
});
ScrollingHalo.displayName = 'ScrollingHalo';
