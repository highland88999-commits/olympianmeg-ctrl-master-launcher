'use client';
import { useRef, useEffect, useMemo, memo, useState } from 'react';
import * as THREE from 'three';
import { Sparkles, Billboard } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';

import SignText from './SignText';
import { buildChristmasTree, buildMistletoe } from '@/lib/seasonal/tree';
import { wireWrapTexture } from '@/lib/hub/wrap-textures';
import { scrollGraphic } from '@/lib/wraps/flow';
import { texturePath } from '@/lib/textures/catalog';
import {
    PHOTO_POLE_WRAP_ID, PHOTO_POLE_WRAP_FILE,
    PHOTO_GLOBE_WRAP_ID, PHOTO_GLOBE_WRAP_FILE,
    PHOTO_WORD_WRAP_ID, PHOTO_WORD_WRAP_FILE,
    PHOTO_SIGN_CANVAS, PHOTO_WRAP_FLOW_SPEED, drawPhotoWordSign,
} from '@/lib/skyscraper/photo-wrap';
import {
    PLAZA_TREE_POSITION, PLAZA_TREE_SCALE, PLAZA_TREE_LABEL,
    PLAZA_TREE_LABEL_Y, PLAZA_TREE_PHOTO_ORB, plazaTreeVisible,
} from '@/lib/skyscraper/plaza-tree';

// Merlin Dec 20 2026 night: a copy of OUR Christmas tree in the
// Skyscraper plaza where everyone can see it. Same builder as the
// hub tree (lib/seasonal/tree.js — his geometry, twinkling lights,
// ornaments, presents, catalog wraps) with the gold star topper,
// stood left of the Eternal Flame inside the spawn frame.
// Seasonal on the hub tree's law (treeVisible): Christmas window
// through Twelfth Night, back every year on its own.
//
// PHOTO orb: tap it and the current view is captured and saved
// (render-then-read in the same task, so no preserveDrawingBuffer
// cost on every frame). Flash ring confirms the shot.
//
// Merlin Dec 27 2026 19:56-19:58 CST sent three graphic wraps
// for this sign: pole = wrap 1 nebula, globe = wrap 2 blue,
// sign background = wrap 3 (arrived byte-identical to wrap 2),
// and the word PHOTO in our yellow sun wrap. Plain stands only
// until the graphics land, never a hole; orb light pulses.
// Merlin Dec 27 2026 19:58 CST: graphics move downward like
// the Fortress light beam — pole, globe, sign plate and the
// sign face (blue bg + yellow-sun letters) all flow down.
const PlazaChristmasTree = memo(() => {
    const visible = useMemo(() => plazaTreeVisible(), []);
    const { gl, scene, camera, clock } = useThree();
    const flashRef = useRef();
    const orbMatRef = useRef();
    const [flash, setFlash] = useState(0);
    const [photoWrap, setPhotoWrap] = useState(null);

    useEffect(() => {
        if (!visible) return undefined;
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
    }, [visible]);

    const built = useMemo(() => {
        if (!visible) return null;
        const tree = buildChristmasTree(THREE, { topper: 'star' });
        tree.group.position.set(...PLAZA_TREE_POSITION);
        tree.group.scale.setScalar(PLAZA_TREE_SCALE);
        // Mistletoe rides above the star, same as the hub copy.
        const mistletoe = buildMistletoe(THREE);
        tree.group.add(mistletoe.group);
        // Snowy platform disc echoing his winter mountaintop,
        // wrapped (decor-tree-platform), plain snow until it lands.
        const platMat = new THREE.MeshStandardMaterial({ color: 0xdfe9f5, roughness: 0.95 });
        wireWrapTexture(THREE, new THREE.TextureLoader(), platMat, 'decor-tree-platform', undefined, [6, 6]);
        const plat = new THREE.Mesh(new THREE.CircleGeometry(15, 48), platMat);
        plat.rotation.x = -Math.PI / 2;
        plat.position.set(PLAZA_TREE_POSITION[0], PLAZA_TREE_POSITION[1] + 0.06, PLAZA_TREE_POSITION[2]);
        const group = new THREE.Group();
        group.add(tree.group);
        group.add(plat);
        return { group, update: tree.update, dispose: tree.dispose };
    }, [visible]);

    useEffect(() => () => { if (built && built.dispose) built.dispose(); }, [built]);

    useFrame((state, dt) => {
        if (!built) return;
        built.update(state.clock.elapsedTime, Math.min(dt, 0.05), state.camera);
        if (orbMatRef.current && photoWrap) {
            // The light on the wrap animates (wrap law).
            orbMatRef.current.emissiveIntensity = 0.38 + 0.12 * Math.sin(state.clock.elapsedTime * 2.4);
        }
        if (photoWrap) {
            // Graphics move downward like the Fortress light
            // beam (Merlin Dec 27 2026): 'water' is the flow
            // law's downward direction; beam rate speed.
            const step = Math.min(dt, 0.05);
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

    if (!visible || !built) return null;

    const takePhoto = (e) => {
        e.stopPropagation();
        try {
            gl.render(scene, camera);
            const url = gl.domElement.toDataURL('image/png');
            const a = document.createElement('a');
            a.href = url;
            a.download = 'olympus-christmas-tree.png';
            document.body.appendChild(a);
            a.click();
            a.remove();
        } catch (err) {
            // Capture refused (context lost etc.) — flash still
            // confirms the tap; no fake "saved" claim anywhere.
        }
        setFlash(clock.elapsedTime);
    };

    return (
        <group>
            <primitive object={built.group} />
            <Sparkles
                position={[PLAZA_TREE_POSITION[0], PLAZA_TREE_POSITION[1] + 22, PLAZA_TREE_POSITION[2]]}
                count={120} scale={[34, 44, 34]} size={5} speed={0.7} color="#ffe9b0" opacity={0.75}
            />
            <SignText
                position={[PLAZA_TREE_POSITION[0], PLAZA_TREE_LABEL_Y, PLAZA_TREE_POSITION[2]]}
                fontSize={2.1} color="#ffd76a" billboard
            >
                {PLAZA_TREE_LABEL}
            </SignText>
            {/* PHOTO orb on its post, spawn-side edge of the tree */}
            <group position={PLAZA_TREE_PHOTO_ORB}>
                <mesh position={[0, -1.7, 0]} dispose={null}>
                    <cylinderGeometry args={[0.14, 0.18, 3.4, 10]} />
                    {/* key remounts the material when the wrap lands:
                        swapping map null->texture on a live material
                        never recompiles the shader, so pole/globe
                        rendered flat white emissive on Merlin's
                        Dec 28 phone footage while the sign (mounted
                        wrapped) read perfect. */}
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
PlazaChristmasTree.displayName = 'PlazaChristmasTree';

export default PlazaChristmasTree;
