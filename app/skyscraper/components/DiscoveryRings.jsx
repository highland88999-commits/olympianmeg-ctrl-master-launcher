'use client';
// Discovery rings (Merlin, Dec 28 2026): every program not
// already on the plaza stands wrapped out on the infinite
// land, in rings every direction, further out ring by ring.
// Ground discovery ring + beacon + platform disc per portal
// are instanced and fog-off, so the rings read from the plaza
// and while travelling; the wrapped portal body + name only mount within
// NEAR_M of the camera, so a phone never loads ~260 wrap
// textures at once. Tap a portal (or its ring) to go there.
import { memo, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { REALM_FLOORS, godSection } from '@/lib/skyscraper/realm-floors';
import {
    discoveryPlacements, DISCOVERY_PORTAL_RADIUS_M,
} from '@/lib/skyscraper/discovery-rings';
import SignText from './SignText';
import { sharedPlatformMaterial } from '@/lib/skyscraper/shared-platform';

const GROUND_Y = -479.9;
const NEAR_M = 900; // derived, Merlin to ratify
const CHECK_EVERY_S = 0.5;

const ringGeo = new THREE.RingGeometry(
    DISCOVERY_PORTAL_RADIUS_M - 1.2, DISCOVERY_PORTAL_RADIUS_M, 48,
);
const beaconGeo = new THREE.CylinderGeometry(0.35, 0.35, 60, 8, 1, true);
const bodyGeo = new THREE.CylinderGeometry(6, 7.5, 16, 24);
const discGeo = new THREE.CircleGeometry(5.4, 40);
// Platform disc each discovery portal stands on (Merlin Dec 28
// 2026: all /skyscraper platforms share one graphic) — the
// shared Omega platform wrap, same one cached texture load as
// the plaza platforms, mirrored + emissive, fog-off variant so
// it reads from the plaza like its ring/beacon.
const platformGeo = new THREE.CircleGeometry(DISCOVERY_PORTAL_RADIUS_M, 48);

const DiscoveryPortal = memo(({ p }) => {
    const mat = useMemo(() => {
        if (!p.wrap) {
            return new THREE.MeshStandardMaterial({
                color: p.accent, emissive: p.accent, emissiveIntensity: 0.7,
                roughness: 0.4, metalness: 0.2,
            });
        }
        const tex = new THREE.TextureLoader().load(p.wrap);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.MirroredRepeatWrapping;
        tex.wrapT = THREE.MirroredRepeatWrapping;
        tex.repeat.set(3, 1);
        return new THREE.MeshStandardMaterial({
            map: tex, emissive: '#ffffff', emissiveMap: tex,
            emissiveIntensity: 0.75, roughness: 0.35, metalness: 0.15,
        });
    }, [p.wrap, p.accent]);
    const go = (e) => { e.stopPropagation(); window.location.assign(p.route); };
    return (
        <group position={[p.x, GROUND_Y, p.z]}>
            <mesh name={`PORTAL_Discovery_${p.slug}`} position={[0, 8, 0]}
                material={mat} onPointerDown={go} dispose={null}>
                <primitive object={bodyGeo} attach="geometry" />
            </mesh>
            {/* Portal face, turned toward the tower. */}
            <mesh position={[0, 8, 0]} rotation={[0, -p.angle + Math.PI / 2, 0]}
                onPointerDown={go} dispose={null}>
                <primitive object={discGeo} attach="geometry" />
                <meshBasicMaterial color={p.accent} transparent opacity={0.35}
                    side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
            <SignText billboard position={[0, 19, 0]} fontSize={2.6}
                color={p.accent} plateWidth={Math.max(10, p.name.length * 1.7)}
                plateHeight={3.4}>
                {p.name.toUpperCase()}
            </SignText>
        </group>
    );
});
DiscoveryPortal.displayName = 'DiscoveryPortal';

const DiscoveryRings = memo(() => {
    const placements = useMemo(() => discoveryPlacements(
        REALM_FLOORS.map((f) => ({ ...f, accent: godSection(f.god).accent })),
    ), []);
    const [near, setNear] = useState([]);
    const checkAt = useRef(0);
    const nearKey = useRef('');

    const { ringMesh, beaconMesh, platformMesh } = useMemo(() => {
        const dummy = new THREE.Object3D();
        const color = new THREE.Color();
        const rings = new THREE.InstancedMesh(
            ringGeo,
            new THREE.MeshBasicMaterial({
                transparent: true, opacity: 0.85, side: THREE.DoubleSide,
                depthWrite: false, fog: false,
            }),
            placements.length,
        );
        const beacons = new THREE.InstancedMesh(
            beaconGeo,
            new THREE.MeshBasicMaterial({
                transparent: true, opacity: 0.4, side: THREE.DoubleSide,
                depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
            }),
            placements.length,
        );
        const platforms = new THREE.InstancedMesh(
            platformGeo,
            sharedPlatformMaterial(THREE, { fog: false }),
            placements.length,
        );
        placements.forEach((p, i) => {
            dummy.position.set(p.x, GROUND_Y + 0.08, p.z);
            dummy.rotation.set(-Math.PI / 2, 0, 0);
            dummy.updateMatrix();
            platforms.setMatrixAt(i, dummy.matrix);
            dummy.position.set(p.x, GROUND_Y + 0.15, p.z);
            dummy.rotation.set(-Math.PI / 2, 0, 0);
            dummy.updateMatrix();
            rings.setMatrixAt(i, dummy.matrix);
            rings.setColorAt(i, color.set(p.accent));
            dummy.position.set(p.x, GROUND_Y + 30, p.z);
            dummy.rotation.set(0, 0, 0);
            dummy.updateMatrix();
            beacons.setMatrixAt(i, dummy.matrix);
            beacons.setColorAt(i, color.set(p.accent));
        });
        rings.instanceMatrix.needsUpdate = true;
        beacons.instanceMatrix.needsUpdate = true;
        platforms.instanceMatrix.needsUpdate = true;
        if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
        if (beacons.instanceColor) beacons.instanceColor.needsUpdate = true;
        rings.name = 'IGNORE_DiscoveryRings';
        beacons.name = 'IGNORE_DiscoveryBeacons';
        platforms.name = 'IGNORE_DiscoveryPlatforms';
        return { ringMesh: rings, beaconMesh: beacons, platformMesh: platforms };
    }, [placements]);

    useFrame(({ camera, clock }) => {
        if (clock.elapsedTime < checkAt.current) return;
        checkAt.current = clock.elapsedTime + CHECK_EVERY_S;
        const cx = camera.position.x;
        const cz = camera.position.z;
        const found = placements.filter((p) => {
            const dx = p.x - cx;
            const dz = p.z - cz;
            return dx * dx + dz * dz < NEAR_M * NEAR_M;
        });
        const key = found.map((p) => p.slug).join(',');
        if (key !== nearKey.current) {
            nearKey.current = key;
            setNear(found);
        }
    });

    return (
        <group>
            {/* Shared Omega platform under every discovery portal;
                tap a platform to go to its program. */}
            <primitive object={platformMesh} onPointerDown={(e) => {
                const p = placements[e.instanceId];
                if (!p) return;
                e.stopPropagation();
                window.location.assign(p.route);
            }} />
            <primitive object={ringMesh} />
            <primitive object={beaconMesh} />
            {near.map((p) => <DiscoveryPortal key={p.slug} p={p} />)}
        </group>
    );
});
DiscoveryRings.displayName = 'DiscoveryRings';

export default DiscoveryRings;
