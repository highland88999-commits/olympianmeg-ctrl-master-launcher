'use client';
import React, { useRef, useLayoutEffect, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
    STREETLIGHT_WRAP_FILE,
    STREETLIGHT_SURFACES,
    STREETLIGHT_HALO,
    streetlightHaloOpacityAt,
    streetlightFlowOffsetY,
    streetlightCoversLobbyBanner,
} from '@/lib/skyscraper/streetlight-wrap';

// Street lamps: post + plinth base + glowing bulb head. The blue
// orbs in footage are the lamp bulbs — plinth grounds each post so
// it reads as a lamp, never a floating orb.
//
// Merlin Dec 28 2026: "wrap all street lights" + "street lights
// glow". Pole, base AND head wear the Olympus nebula graphic wrap
// (lib/skyscraper/streetlight-wrap.js), mirrored in every edge,
// emissiveMap-blended so the wrap glows in the dark city, light
// flowing up. The head still reads as a light: emissive 2.2 into
// the bloom pass plus an additive cyan halo shell around every
// bulb, breathing gently — distance-readable, never flat. Still
// fully instanced (~1,280 lamps, 4 draw calls, no point lights).
export default function StreetLights({ gridSize = 40, blockSize = 100 }) {
    const postRef = useRef();
    const bulbRef = useRef();
    const baseRef = useRef();
    const haloRef = useRef();

    const { lightCount, positions } = useMemo(() => {
        const pos = [];
        const halfSize = (gridSize * blockSize) / 2;
        const step = blockSize / 2; // Places a lamp every 50 units

        for (let x = -halfSize; x <= halfSize; x += step) {
            for (let z = -halfSize; z <= halfSize; z += step) {
                // Only place lamps directly on the road boundary lines
                if (x % blockSize === 0 || z % blockSize === 0) {
                    // Prevent lamps from clipping into the Omega Tower at the exact dead center
                    if (Math.abs(x) < 50 && Math.abs(z) < 50) continue;

                    // Merlin Dec 28: no lamp covering an Omega
                    // lobby banner — the (-44, 6) lamp stood in
                    // front of the gold omega (red X screenshot),
                    // its (56, 6) twin cut the right banner.
                    if (streetlightCoversLobbyBanner(x + 6, z + 6)) continue;

                    // Offset by 6 units so they sit on the edge of the sidewalk, not the road center
                    pos.push(new THREE.Vector3(x + 6, 0, z + 6));
                }
            }
        }
        return { lightCount: pos.length, positions: pos };
    }, [gridSize, blockSize]);

    // One texture load, cloned per surface so each carries its own
    // repeat; every clone mirrored on both axes (wrap law).
    const wrap = useMemo(() => {
        const source = new THREE.TextureLoader().load(STREETLIGHT_WRAP_FILE);
        source.colorSpace = THREE.SRGBColorSpace;
        const surfaces = {};
        for (const [name, spec] of Object.entries(STREETLIGHT_SURFACES)) {
            const tex = source.clone();
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.wrapS = THREE.MirroredRepeatWrapping;
            tex.wrapT = THREE.MirroredRepeatWrapping;
            tex.repeat.set(spec.repeat.x, spec.repeat.y);
            tex.needsUpdate = true;
            surfaces[name] = {
                tex,
                material: new THREE.MeshStandardMaterial({
                    map: tex,
                    emissive: '#ffffff',
                    emissiveMap: tex,
                    emissiveIntensity: spec.emissiveIntensity,
                    roughness: spec.roughness,
                    metalness: spec.metalness,
                }),
            };
        }
        const haloMaterial = new THREE.MeshBasicMaterial({
            color: STREETLIGHT_HALO.color,
            transparent: true,
            opacity: STREETLIGHT_HALO.opacity,
            blending: THREE.AdditiveBlending,
            depthWrite: STREETLIGHT_HALO.depthWrite,
        });
        return { source, surfaces, haloMaterial };
    }, []);

    useEffect(() => () => {
        wrap.source.dispose();
        for (const { tex, material } of Object.values(wrap.surfaces)) {
            tex.dispose();
            material.dispose();
        }
        wrap.haloMaterial.dispose();
    }, [wrap]);

    // Wrap light flows up; halo breathes. Shared materials only —
    // one uniform touch per surface, not per lamp.
    useFrame(({ clock }) => {
        const t = clock.elapsedTime;
        const offsetY = streetlightFlowOffsetY(t);
        for (const { tex } of Object.values(wrap.surfaces)) {
            tex.offset.y = offsetY;
        }
        wrap.haloMaterial.opacity = streetlightHaloOpacityAt(t);
    });

    useLayoutEffect(() => {
        if (!postRef.current || !bulbRef.current || !baseRef.current || !haloRef.current) return;
        const dummy = new THREE.Object3D();

        positions.forEach((pos, i) => {
            // Position the wrapped post
            dummy.position.set(pos.x, 6, pos.z);
            dummy.updateMatrix();
            postRef.current.setMatrixAt(i, dummy.matrix);

            // Position the wrapped, glowing bulb at the top of the post
            dummy.position.set(pos.x, 12.5, pos.z);
            dummy.updateMatrix();
            bulbRef.current.setMatrixAt(i, dummy.matrix);
            // Halo shell rides the same centre as the bulb
            haloRef.current.setMatrixAt(i, dummy.matrix);
            dummy.position.set(pos.x, 0.35, pos.z);
            dummy.updateMatrix();
            baseRef.current.setMatrixAt(i, dummy.matrix);
        });

        postRef.current.instanceMatrix.needsUpdate = true;
        bulbRef.current.instanceMatrix.needsUpdate = true;
        baseRef.current.instanceMatrix.needsUpdate = true;
        haloRef.current.instanceMatrix.needsUpdate = true;
    }, [positions]);

    return (
        <group>
            {/* Draw Call 1: All nebula-wrapped posts */}
            <instancedMesh ref={postRef} args={[null, null, lightCount]} material={wrap.surfaces.pole.material}>
                <cylinderGeometry args={[0.2, 0.4, 12, 8]} />
            </instancedMesh>

            {/* Draw Call 2: All nebula-wrapped plinth bases */}
            <instancedMesh ref={baseRef} args={[null, null, lightCount]} material={wrap.surfaces.base.material}>
                <cylinderGeometry args={[0.9, 1.1, 0.7, 12]} />
            </instancedMesh>

            {/* Draw Call 3: All wrapped bulb heads, emissive 2.2 —
                the nebula burns bright enough to bloom as a light */}
            <instancedMesh ref={bulbRef} args={[null, null, lightCount]} material={wrap.surfaces.head.material}>
                <sphereGeometry args={[0.55, 12, 12]} />
            </instancedMesh>

            {/* Draw Call 4: Additive glow halos — the lamp reads
                from down the plaza, never a flat wrapped ball */}
            <instancedMesh ref={haloRef} args={[null, null, lightCount]} material={wrap.haloMaterial}>
                <sphereGeometry args={[0.55 * STREETLIGHT_HALO.radiusScale, 12, 12]} />
            </instancedMesh>
        </group>
    );
}
