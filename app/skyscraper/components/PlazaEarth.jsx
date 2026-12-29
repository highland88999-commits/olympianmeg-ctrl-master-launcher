'use client';
import { useRef, useEffect, useMemo, memo, useState } from 'react';
import * as THREE from 'three';
import { Billboard } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';

import SignText from './SignText';
import { scrollGraphic } from '@/lib/wraps/flow';
import { texturePath } from '@/lib/textures/catalog';
import {
    PHOTO_POLE_WRAP_ID, PHOTO_POLE_WRAP_FILE,
    PHOTO_GLOBE_WRAP_ID, PHOTO_GLOBE_WRAP_FILE,
    PHOTO_WORD_WRAP_ID, PHOTO_WORD_WRAP_FILE,
    PHOTO_SIGN_CANVAS, PHOTO_WRAP_FLOW_SPEED, drawPhotoWordSign,
} from '@/lib/skyscraper/photo-wrap';
import {
    PLAZA_EARTH_POSITION, PLAZA_EARTH_TIERS, PLAZA_EARTH_RADIUS,
    PLAZA_EARTH_PLINTH_H, PLAZA_EARTH_CENTRE_ABOVE_PLINTH,
    PLAZA_EARTH_LABEL, PLAZA_EARTH_LABEL_Y, PLAZA_EARTH_PHOTO_ORB,
    PLAZA_EARTH_TEXTURE, PLAZA_EARTH_SPIN_RAD_S,
} from '@/lib/skyscraper/plaza-earth';

// Merlin Dec 28 2026: the plaza Christmas tree is swapped for
// the Earth as it appears in /hub — turning globe (Dec 27
// HubEarthAtTree treatment: real day texture, atmosphere rim,
// gold ring, spin 0.12 rad/s) seated atop a stepped plinth,
// Daily Planet style, sized to fit the tree's spot
// (lib/skyscraper/plaza-earth.js placement law). Tap the globe
// (or plinth) = open the Earth menu where you are (Merlin
// Dec 29 2026): Earth versions, other planets, moons, solar
// creation — no travel until a pick. The Eternal Flame beside
// it is the /hub door. Exterior hands us the menu opener.
// Seasonal pieces at this spot are gone: no tree, mistletoe,
// snowy platform, sparkles or seasonal label, and no
// seasonal gate — the Earth stands all year. The PHOTO orb
// (Merlin's Dec 27 wraps, downward flow) stays at its spot.
// Emissive only, no new real lights (Exterior law).

// Plinth shaft face: dark stone, lit window grid, gold OLYMPUS
// sign band across the top — drawn once, worn on every face
// (box UVs read outward on all four sides, never mirrored).
function shaftTexture() {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 640;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, '#1a2233'); grad.addColorStop(1, '#0b101c');
    g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height);
    // Sign band.
    g.fillStyle = '#05070d'; g.fillRect(0, 0, c.width, 118);
    g.strokeStyle = '#d4af37'; g.lineWidth = 6;
    g.strokeRect(10, 10, c.width - 20, 98);
    g.fillStyle = '#ffd76a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 76px Arial, sans-serif';
    g.fillText('O L Y M P U S', c.width / 2, 62);
    // Window grid below the band; deterministic lit pattern.
    const cols = 7; const rows = 5;
    const ww = 92; const wh = 62;
    const gapX = (c.width - cols * ww) / (cols + 1);
    const gapY = 26;
    let seed = 7;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
            const x = gapX + col * (ww + gapX);
            const y = 146 + r * (wh + gapY);
            const lit = rand() > 0.32;
            g.fillStyle = lit ? (rand() > 0.25 ? '#ffe9b0' : '#bfe8ff') : '#131c2c';
            g.fillRect(x, y, ww, wh);
            g.strokeStyle = 'rgba(212,175,55,0.55)'; g.lineWidth = 3;
            g.strokeRect(x, y, ww, wh);
        }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
}

const PlazaEarth = memo(({ onActivate = null }) => {
    const { gl, scene, camera, clock } = useThree();
    const spinRef = useRef();
    const flashRef = useRef();
    const orbMatRef = useRef();
    const [flash, setFlash] = useState(0);
    const [photoWrap, setPhotoWrap] = useState(null);
    const [earthTex, setEarthTex] = useState(null);
    const shaftTex = useMemo(() => shaftTexture(), []);

    useEffect(() => () => { if (shaftTex) shaftTex.dispose(); }, [shaftTex]);

    // Hub Earth day texture; plain blue globe stands until it
    // lands (HubEarthAtTree law), never a hole.
    useEffect(() => {
        let live = true;
        let made = null;
        new THREE.TextureLoader().load(PLAZA_EARTH_TEXTURE,
            (t) => {
                if (!live) { t.dispose(); return; }
                t.colorSpace = THREE.SRGBColorSpace;
                t.anisotropy = 4;
                made = t;
                setEarthTex(t);
            }, undefined, () => { /* plain blue Earth stands */ });
        return () => { live = false; if (made) made.dispose(); };
    }, []);

    useEffect(() => {
        let cancelled = false;
        let made = null;
        const loader = new THREE.TextureLoader();
        const load = (id, file) => loader.loadAsync(texturePath(id) || file).catch(() => null);
        Promise.all([
            load(PHOTO_POLE_WRAP_ID, PHOTO_POLE_WRAP_FILE),
            load(PHOTO_GLOBE_WRAP_ID, PHOTO_GLOBE_WRAP_FILE),
            load(PHOTO_WORD_WRAP_ID, PHOTO_WORD_WRAP_FILE),
        ]).then(([poleTex, globeTex, sunTex]) => {
            if (cancelled) {
                [poleTex, globeTex, sunTex].forEach((t) => t && t.dispose());
                return;
            }
            if (!poleTex && !globeTex) return;
            const mk = (tex, rx, ry) => {
                if (!tex) return null;
                const t = tex.clone();
                t.wrapS = THREE.MirroredRepeatWrapping;
                t.wrapT = THREE.MirroredRepeatWrapping;
                t.repeat.set(rx, ry);
                t.colorSpace = THREE.SRGBColorSpace;
                t.anisotropy = 4;
                t.needsUpdate = true;
                return t;
            };
            let words = null;
            let signCanvas = null;
            if (globeTex) {
                signCanvas = document.createElement('canvas');
                signCanvas.width = PHOTO_SIGN_CANVAS.width;
                signCanvas.height = PHOTO_SIGN_CANVAS.height;
                drawPhotoWordSign(signCanvas.getContext('2d'), globeTex.image,
                    sunTex ? sunTex.image : null);
                words = new THREE.CanvasTexture(signCanvas);
                words.colorSpace = THREE.SRGBColorSpace;
                words.anisotropy = 4;
            }
            made = {
                base: [poleTex, globeTex, sunTex],
                post: mk(poleTex, 1, 2),
                orb: mk(globeTex, 1, 1),
                plate: mk(globeTex, 1, 1),
                words,
                signCanvas,
                bgImage: globeTex ? globeTex.image : null,
                sunImage: sunTex ? sunTex.image : null,
                flowPhase: 0,
                flowTimer: 0,
            };
            setPhotoWrap(made);
        });
        return () => {
            cancelled = true;
            if (made) {
                made.base.forEach((t) => t && t.dispose());
                [made.post, made.orb, made.plate, made.words]
                    .forEach((t) => t && t.dispose());
            }
        };
    }, []);

    useFrame((state, dt) => {
        const step = Math.min(dt, 0.05);
        // The hub Earth turns (Dec 27 rate).
        if (spinRef.current) spinRef.current.rotation.y += step * PLAZA_EARTH_SPIN_RAD_S;
        if (orbMatRef.current && photoWrap) {
            // The light on the wrap animates (wrap law).
            orbMatRef.current.emissiveIntensity = 0.38 + 0.12 * Math.sin(state.clock.elapsedTime * 2.4);
        }
        if (photoWrap) {
            // Graphics move downward like the Fortress light
            // beam (Merlin Dec 27 2026): 'water' is the flow
            // law's downward direction; beam rate speed.
            scrollGraphic(photoWrap.post, step, 'water', PHOTO_WRAP_FLOW_SPEED);
            scrollGraphic(photoWrap.orb, step, 'water', PHOTO_WRAP_FLOW_SPEED);
            scrollGraphic(photoWrap.plate, step, 'water', PHOTO_WRAP_FLOW_SPEED);
            // Sign face redrawn throttled (15 fps): blue bg and
            // yellow-sun letter pattern flow down, word stays.
            if (photoWrap.words && photoWrap.signCanvas && photoWrap.bgImage) {
                photoWrap.flowTimer += step;
                if (photoWrap.flowTimer >= 1 / 15) {
                    photoWrap.flowPhase = (photoWrap.flowPhase
                        + PHOTO_WRAP_FLOW_SPEED * photoWrap.flowTimer) % 1;
                    photoWrap.flowTimer = 0;
                    drawPhotoWordSign(photoWrap.signCanvas.getContext('2d'),
                        photoWrap.bgImage, photoWrap.sunImage,
                        PHOTO_SIGN_CANVAS.width, PHOTO_SIGN_CANVAS.height,
                        photoWrap.flowPhase);
                    photoWrap.words.needsUpdate = true;
                }
            }
        }
        if (flashRef.current) {
            const age = state.clock.elapsedTime - flash;
            flashRef.current.material.opacity = flash > 0 && age < 0.6 ? 0.9 * (1 - age / 0.6) : 0;
        }
    });

    const takePhoto = (e) => {
        e.stopPropagation();
        try {
            gl.render(scene, camera);
            const url = gl.domElement.toDataURL('image/png');
            const a = document.createElement('a');
            a.href = url;
            a.download = 'olympus-plaza-earth.png';
            document.body.appendChild(a);
            a.click();
            a.remove();
        } catch (err) {
            // Capture refused (context lost etc.) — flash still
            // confirms the tap; no fake "saved" claim anywhere.
        }
        setFlash(clock.elapsedTime);
    };

    // Tap = open the Earth menu in place. Drags that end on the
    // globe are look-around, not taps (r3f click delta guard).
    const openEarthMenu = (e) => {
        e.stopPropagation();
        if (e.delta > 6) return;
        if (onActivate) onActivate();
    };
    const hover = (e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
    };
    const unhover = () => { document.body.style.cursor = ''; };

    const centreY = PLAZA_EARTH_PLINTH_H + PLAZA_EARTH_CENTRE_ABOVE_PLINTH;
    let tierY = 0;
    const tiers = PLAZA_EARTH_TIERS.map((tier) => {
        const y = tierY + tier.height / 2;
        tierY += tier.height;
        return { ...tier, y };
    });

    return (
        <group>
            <group position={PLAZA_EARTH_POSITION}>
                {/* Stepped plinth; shaft wears the window/sign face. */}
                {tiers.map((tier) => (
                    <mesh key={tier.name} position={[0, tier.y, 0]}
                        onClick={openEarthMenu} onPointerOver={hover} onPointerOut={unhover}
                        dispose={null}>
                        <boxGeometry args={[tier.width, tier.height, tier.width]} />
                        {tier.name === 'shaft' && shaftTex ? (
                            <meshStandardMaterial map={shaftTex} emissiveMap={shaftTex}
                                color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5}
                                roughness={0.7} metalness={0.25} />
                        ) : (
                            <meshStandardMaterial
                                color={tier.name === 'cornice' ? '#2a3350' : '#141b2c'}
                                emissive={tier.name === 'cornice' ? '#d4af37' : '#0e2a3a'}
                                emissiveIntensity={tier.name === 'cornice' ? 0.28 : 0.35}
                                roughness={0.65} metalness={0.35} />
                        )}
                    </mesh>
                ))}
                {/* Gold cradle ring the globe nestles into. */}
                <mesh position={[0, PLAZA_EARTH_PLINTH_H + 0.4, 0]}
                    rotation={[Math.PI / 2, 0, 0]} dispose={null}>
                    <torusGeometry args={[PLAZA_EARTH_RADIUS * 0.82, 0.55, 12, 64]} />
                    <meshStandardMaterial color="#d4af37" emissive="#d4af37"
                        emissiveIntensity={0.45} roughness={0.35} metalness={0.7} />
                </mesh>
                {/* The turning hub Earth, atop the plinth. */}
                <group position={[0, centreY, 0]}>
                    <mesh ref={spinRef} onClick={openEarthMenu}
                        onPointerOver={hover} onPointerOut={unhover} dispose={null}>
                        <sphereGeometry args={[PLAZA_EARTH_RADIUS, 48, 32]} />
                        {/* key remounts when the texture lands:
                            swapping map null->texture on a live
                            material never recompiles the shader
                            (Dec 28 PHOTO pole lesson). */}
                        {earthTex ? (
                            <meshStandardMaterial key="earth-textured" map={earthTex}
                                emissiveMap={earthTex} color="#ffffff"
                                emissive="#ffffff" emissiveIntensity={0.32}
                                roughness={0.85} metalness={0} />
                        ) : (
                            <meshStandardMaterial key="earth-plain" color="#1d4ed8"
                                emissive="#1d4ed8" emissiveIntensity={0.35}
                                roughness={0.85} metalness={0} />
                        )}
                    </mesh>
                    {/* Atmosphere rim + gold ring (hub treatment). */}
                    <mesh dispose={null}>
                        <sphereGeometry args={[PLAZA_EARTH_RADIUS * 1.045, 48, 32]} />
                        <meshBasicMaterial color="#38bdf8" transparent opacity={0.16}
                            side={THREE.BackSide} depthWrite={false} />
                    </mesh>
                    <mesh rotation={[Math.PI / 2.4, 0, 0.35]} dispose={null}>
                        <torusGeometry args={[PLAZA_EARTH_RADIUS * 1.28, PLAZA_EARTH_RADIUS * 0.035, 10, 72]} />
                        <meshBasicMaterial color="#d4af37" transparent opacity={0.9} />
                    </mesh>
                </group>
            </group>
            <SignText
                position={[PLAZA_EARTH_POSITION[0], PLAZA_EARTH_LABEL_Y, PLAZA_EARTH_POSITION[2]]}
                fontSize={2.1} color="#7dd3fc" billboard onPointerDown={openEarthMenu}
            >
                {PLAZA_EARTH_LABEL}
            </SignText>
            {/* PHOTO orb on its post, spawn-side edge (Dec 27). */}
            <group position={PLAZA_EARTH_PHOTO_ORB}>
                <mesh position={[0, -1.7, 0]} dispose={null}>
                    <cylinderGeometry args={[0.14, 0.18, 3.4, 10]} />
                    <meshStandardMaterial key={photoWrap ? 'post-wrapped' : 'post-plain'}
                        map={photoWrap ? photoWrap.post : null}
                        emissiveMap={photoWrap ? photoWrap.post : null}
                        color={photoWrap ? '#ffffff' : '#10161f'}
                        emissive="#ffffff" emissiveIntensity={0.22}
                        metalness={0.35} roughness={0.4} />
                </mesh>
                <mesh onPointerDown={takePhoto} dispose={null}>
                    <sphereGeometry args={[0.85, 24, 24]} />
                    <meshStandardMaterial key={photoWrap ? 'orb-wrapped' : 'orb-plain'} ref={orbMatRef}
                        map={photoWrap ? photoWrap.orb : null}
                        emissiveMap={photoWrap ? photoWrap.orb : null}
                        color={photoWrap ? '#ffffff' : '#0b2a1a'}
                        emissive={photoWrap ? '#cfe8ff' : '#2dff8f'}
                        emissiveIntensity={photoWrap ? 0.38 : 0.85}
                        roughness={0.25} metalness={0.4} />
                </mesh>
                <mesh ref={flashRef} dispose={null}>
                    <sphereGeometry args={[1.25, 24, 24]} />
                    <meshBasicMaterial color="#ffffff" transparent opacity={0} depthWrite={false} />
                </mesh>
                {photoWrap && photoWrap.words ? (
                    <Billboard position={[0, 1.65, 0]}>
                        {/* Sign background wrap 3, PHOTO in yellow
                            sun; back face turned, never mirrored. */}
                        <mesh onPointerDown={takePhoto} dispose={null}>
                            <boxGeometry args={[2.55, 1.4, 0.09]} />
                            <meshStandardMaterial map={photoWrap.plate}
                                emissiveMap={photoWrap.plate} color="#ffffff"
                                emissive="#ffffff" emissiveIntensity={0.38}
                                roughness={0.5} metalness={0.3} />
                        </mesh>
                        <mesh position={[0, 0, 0.055]} onPointerDown={takePhoto} dispose={null}>
                            <planeGeometry args={[2.55, 1.4]} />
                            <meshBasicMaterial map={photoWrap.words} toneMapped={false} />
                        </mesh>
                        <mesh position={[0, 0, -0.055]} rotation={[0, Math.PI, 0]} onPointerDown={takePhoto} dispose={null}>
                            <planeGeometry args={[2.55, 1.4]} />
                            <meshBasicMaterial map={photoWrap.words} toneMapped={false} />
                        </mesh>
                    </Billboard>
                ) : (
                    <SignText position={[0, 1.65, 0]} fontSize={0.72} color="#2dff8f" billboard onPointerDown={takePhoto}>
                        PHOTO
                    </SignText>
                )}
            </group>
        </group>
    );
});
PlazaEarth.displayName = 'PlazaEarth';

export default PlazaEarth;
