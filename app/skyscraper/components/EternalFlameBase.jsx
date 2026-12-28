'use client';
import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { texturePath } from '@/lib/textures/catalog';
import {
    ETERNAL_FLAME_BASE_TIERS,
    ETERNAL_FLAME_BASE_WRAP_FILE,
    ETERNAL_FLAME_BASE_WRAP_ID,
    scrollEternalFlameBase,
} from '@/lib/skyscraper/eternal-flame-base';

// Eternal Flame base/plinth (Merlin Dec 28 2026): both tiers wear
// the flame graphic wrap (catalog 'fire-flames'), mirrored in
// every edge, emissive-lit, flowing DOWNWARD like the Fortress
// light beam / PHOTO sign at the beam rate. Separate component so
// the flame itself (EternalFlame.jsx orb, rings, sparkles,
// letters) and Exterior.jsx stay untouched by this round.
// Plain fallback: the original black plinth stands until the
// graphic loads, and stays if the load fails — never a hole.
export default function EternalFlameBase() {
    const [tierTex, setTierTex] = useState(null);

    useEffect(() => {
        let cancelled = false;
        let made = null;
        const loader = new THREE.TextureLoader();
        loader
            .loadAsync(texturePath(ETERNAL_FLAME_BASE_WRAP_ID) || ETERNAL_FLAME_BASE_WRAP_FILE)
            .then((baseTex) => {
                if (cancelled) {
                    baseTex.dispose();
                    return;
                }
                const tiers = ETERNAL_FLAME_BASE_TIERS.map((tier) => {
                    const t = baseTex.clone();
                    t.wrapS = THREE.MirroredRepeatWrapping;
                    t.wrapT = THREE.MirroredRepeatWrapping;
                    t.repeat.set(tier.repeat[0], tier.repeat[1]);
                    t.colorSpace = THREE.SRGBColorSpace;
                    t.anisotropy = 4;
                    t.needsUpdate = true;
                    return t;
                });
                made = { tiers, base: baseTex };
                setTierTex(made);
            })
            .catch(() => {
                // Graphic unavailable: plain plinth stands.
                if (!cancelled) setTierTex(null);
            });
        return () => {
            cancelled = true;
            if (made) {
                made.tiers.forEach((t) => t.dispose());
                made.base.dispose();
            }
        };
    }, []);

    useFrame((state, dt) => {
        if (!tierTex) return;
        // Downward Fortress-beam flow (clamped step, PHOTO law).
        const step = Math.min(dt, 0.05);
        tierTex.tiers.forEach((t) => scrollEternalFlameBase(t, step));
    });

    return (
        <group>
            {ETERNAL_FLAME_BASE_TIERS.map((tier, i) => {
                const tex = tierTex ? tierTex.tiers[i] : null;
                return (
                    <mesh key={tier.name} position={tier.position}>
                        <cylinderGeometry args={tier.geometry} />
                        {tex ? (
                            <meshStandardMaterial
                                map={tex}
                                emissive="#ff6a00"
                                emissiveMap={tex}
                                emissiveIntensity={tier.emissiveIntensity}
                                metalness={tier.metalness}
                                roughness={tier.roughness}
                            />
                        ) : (
                            <meshStandardMaterial
                                color={tier.plainColor}
                                metalness={tier.metalness}
                                roughness={tier.roughness}
                            />
                        )}
                    </mesh>
                );
            })}
        </group>
    );
}
