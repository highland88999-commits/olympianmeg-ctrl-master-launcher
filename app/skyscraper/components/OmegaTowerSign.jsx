'use client';
import { useEffect, useMemo, useRef, useState, memo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

import SignText from './SignText';
import FrameBorderWrap from './FrameBorderWrap'; // Dec 28 blue frame borders
import { scrollGraphic } from '@/lib/wraps/flow';
import { texturePath } from '@/lib/textures/catalog';
import {
    OMEGA_TOWER_WORD, OMEGA_TOWER_GLOW,
    OMEGA_TOWER_LETTER_WRAP_ID, OMEGA_TOWER_LETTER_WRAP_FILE,
    OMEGA_TOWER_BACKING_WRAP_ID, OMEGA_TOWER_BACKING_WRAP_FILE,
    OMEGA_TOWER_SIGN_PLATE, OMEGA_TOWER_SIGN_CANVAS,
    OMEGA_TOWER_FLOW_SPEED, drawOmegaTowerSign, OMEGA_TOWER_GRAPHIC_FILE,
    OMEGA_TOWER_VIDEO_FILE, omegaTowerVideoCoverUV,
} from '@/lib/skyscraper/omega-tower-sign';

// Merlin Dec 28 2026 16:51 approved aurora title video on the
// placeholder plate, edge to edge like the lightning door
// videos fill their frames. ONE load, module-cached (door
// precedent); muted loop, cover-crop centre band, static
// graphic underneath as fallback until the video can play.
let sharedTitleVideo = null;
function titleVideoTexture() {
    if (sharedTitleVideo) return sharedTitleVideo;
    const video = document.createElement('video');
    video.src = OMEGA_TOWER_VIDEO_FILE;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.crossOrigin = 'anonymous';
    const texture = new THREE.VideoTexture(video);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    const uv = omegaTowerVideoCoverUV();
    texture.repeat.set(uv.repeatX, uv.repeatY);
    texture.offset.set(uv.offsetX, uv.offsetY);
    sharedTitleVideo = { video, texture, ready: false, listeners: new Set() };
    video.addEventListener('canplay', () => {
        sharedTitleVideo.ready = true;
        for (const fn of [...sharedTitleVideo.listeners]) fn();
    });
    video.play().catch(() => { /* fallback graphic stays */ });
    return sharedTitleVideo;
}

// Merlin Dec 28 2026 17:50: the upper outdoor level mirrors
// the lobby title, so this sign now stands at BOTH levels.
// One load, same logic, as many instances as needed: the
// fallback wraps/graphic load once into a module cache and
// every instance wears the same textures (the title video
// above was already shared). Instances never dispose the
// shared wrap; one claimed animator drives the flow so two
// signs never double-advance it.
let sharedWrapPromise = null;
let wrapAnimator = null;
function loadSharedSignWrap() {
    if (sharedWrapPromise) return sharedWrapPromise;
    const loader = new THREE.TextureLoader();
    const load = (id, file) => loader.loadAsync(texturePath(id) || file).catch(() => null);
    sharedWrapPromise = Promise.all([
        load(OMEGA_TOWER_BACKING_WRAP_ID, OMEGA_TOWER_BACKING_WRAP_FILE),
        load(OMEGA_TOWER_LETTER_WRAP_ID, OMEGA_TOWER_LETTER_WRAP_FILE),
        loader.loadAsync(OMEGA_TOWER_GRAPHIC_FILE).catch(() => null),
    ]).then(([bgTex, letterTex, graphicTex]) => {
        if (!bgTex) return null;
        // Plate wears the backing wrap, mirrored in every
        // edge (wrap law), tiled to the plate ratio.
        const plate = bgTex.clone();
        plate.wrapS = THREE.MirroredRepeatWrapping;
        plate.wrapT = THREE.MirroredRepeatWrapping;
        plate.repeat.set(4, 1);
        plate.colorSpace = THREE.SRGBColorSpace;
        plate.anisotropy = 4;
        plate.needsUpdate = true;
        const signCanvas = document.createElement('canvas');
        signCanvas.width = OMEGA_TOWER_SIGN_CANVAS.width;
        signCanvas.height = OMEGA_TOWER_SIGN_CANVAS.height;
        drawOmegaTowerSign(signCanvas.getContext('2d'), bgTex.image,
            letterTex ? letterTex.image : null);
        const face = new THREE.CanvasTexture(signCanvas);
        face.colorSpace = THREE.SRGBColorSpace;
        face.anisotropy = 4;
        // Blue OMEGA TOWER graphic fitted to the placeholder
        // plate exactly - face and plate wear it full-bleed,
        // one load, no tiling, no scroll (words stay put).
        let graphic = null;
        if (graphicTex) {
            graphicTex.colorSpace = THREE.SRGBColorSpace;
            graphicTex.anisotropy = 8;
            graphic = graphicTex;
        }
        return {
            base: [bgTex, letterTex, graphicTex],
            graphic,
            plate: graphic || plate,
            face,
            signCanvas,
            bgImage: bgTex.image,
            letterImage: letterTex ? letterTex.image : null,
            flowPhase: 0,
            flowTimer: 0,
        };
    }).catch(() => null).then((made) => {
        // A failed load may retry on a later mount; a landed
        // wrap is shared for the life of the page.
        if (!made) sharedWrapPromise = null;
        return made;
    });
    return sharedWrapPromise;
}

// Merlin Dec 28 2026: wrap the OMEGA TOWER words. The entrance
// lettering above the tower door wears the omega-letter title
// wrap over bright gold on a frameless, deepened omega-background
// backing (lib/skyscraper/omega-tower-sign.js has the pick).
// Gold glow halo + fog-free faces so it reads from spawn like the
// portal/god titles. Back face turned, never mirrored text.
// Plain sign stands only until the graphics land, never a hole.
// Emissive/basic only — no new lights (Exterior CGI law).
const OmegaTowerSign = memo(({ position = [0, -462, -4] }) => {
    const [wrap, setWrap] = useState(null);
    const [videoReady, setVideoReady] = useState(false);
    const titleVideo = useMemo(() => titleVideoTexture(), []);
    useEffect(() => {
        if (titleVideo.ready) { setVideoReady(true); return undefined; }
        const fn = () => setVideoReady(true);
        titleVideo.listeners.add(fn);
        titleVideo.video.play().catch(() => {});
        return () => titleVideo.listeners.delete(fn);
    }, [titleVideo]);
    const haloRef = useRef();
    // Soft-edged glow sprite (radial falloff, no hard rectangle).
    const haloTex = useMemo(() => {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 64;
        const x = c.getContext('2d');
        const g = x.createRadialGradient(128, 32, 4, 128, 32, 128);
        g.addColorStop(0, 'rgba(255,215,106,0.9)');
        g.addColorStop(0.55, 'rgba(255,190,60,0.35)');
        g.addColorStop(1, 'rgba(255,190,60,0)');
        x.fillStyle = g;
        x.fillRect(0, 0, 256, 64);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
    }, []);
    useEffect(() => () => haloTex.dispose(), [haloTex]);

    // Shared one-load wrap (lobby + upper instances wear the
    // same textures; never disposed by an instance).
    const instanceId = useMemo(() => ({}), []);
    useEffect(() => {
        if (!wrapAnimator) wrapAnimator = instanceId;
        return () => {
            if (wrapAnimator === instanceId) wrapAnimator = null;
        };
    }, [instanceId]);
    useEffect(() => {
        let cancelled = false;
        loadSharedSignWrap().then((made) => {
            if (!cancelled && made) setWrap(made);
        });
        return () => { cancelled = true; };
    }, []);

    useFrame((state, dt) => {
        if (!wrap) return;
        const step = Math.min(dt, 0.05);
        if (wrapAnimator === instanceId) {
        // Light animates on wraps: backing flows up (non-water
        // law) at the beam rate; words stay put and readable.
        if (!wrap.graphic) scrollGraphic(wrap.plate, step, 'omega', OMEGA_TOWER_FLOW_SPEED);
        wrap.flowTimer += step;
        if (!wrap.graphic && wrap.flowTimer >= 1 / 15) {
            wrap.flowPhase = (wrap.flowPhase
                + OMEGA_TOWER_FLOW_SPEED * wrap.flowTimer) % 1;
            wrap.flowTimer = 0;
            drawOmegaTowerSign(wrap.signCanvas.getContext('2d'),
                wrap.bgImage, wrap.letterImage,
                OMEGA_TOWER_SIGN_CANVAS.width, OMEGA_TOWER_SIGN_CANVAS.height,
                wrap.flowPhase);
            wrap.face.needsUpdate = true;
        }
        }
        // God-glow halo breathes, never strobes.
        if (haloRef.current) {
            haloRef.current.material.opacity =
                0.13 + 0.05 * Math.sin(state.clock.elapsedTime * 1.6);
        }
    });

    if (!wrap) {
        // Video can land before the fallback wraps: show it
        // edge to edge on the plate frame; plain sign only
        // until either is ready, never a hole.
        if (videoReady) {
            const { width, height } = OMEGA_TOWER_SIGN_PLATE;
            return (
                <group position={position}>
                    <mesh name="IGNORE_OmegaTowerSignPlate" dispose={null}>
                        <boxGeometry args={[width, height, 0.09]} />
                        <meshBasicMaterial color="#05070d" fog={false} toneMapped={false} />
                    </mesh>
                    <mesh position={[0, 0, 0.065]} dispose={null}>
                        <planeGeometry args={[width, height]} />
                        <meshBasicMaterial map={titleVideo.texture} fog={false} toneMapped={false} />
                    </mesh>
                    <mesh position={[0, 0, -0.065]} rotation={[0, Math.PI, 0]} dispose={null}>
                        <planeGeometry args={[width, height]} />
                        <meshBasicMaterial map={titleVideo.texture} fog={false} toneMapped={false} />
                    </mesh>
                </group>
            );
        }
        return (
            <SignText position={position} fontSize={5} color="#00f0ff">
                {OMEGA_TOWER_WORD}
            </SignText>
        );
    }

    const { width, height } = OMEGA_TOWER_SIGN_PLATE;
    return (
        <group position={position}>
            {/* Gold glow halo behind the frameless backing,
                additive + fog-free like the god/portal titles. */}
            <mesh ref={haloRef} dispose={null}>
                <planeGeometry args={[width * 1.14, height * 1.5]} />
                <meshBasicMaterial map={haloTex} color={OMEGA_TOWER_GLOW} transparent opacity={0.13}
                    blending={THREE.AdditiveBlending} depthWrite={false}
                    side={THREE.DoubleSide} fog={false} toneMapped={false} />
            </mesh>
            {/* Frameless backing plate wearing the omega wrap.
                IGNORE_ named (no-barrier law, SignText precedent):
                signage is a visual, never a wall. */}
            <mesh name="IGNORE_OmegaTowerSignPlate" dispose={null}>
                <boxGeometry args={[width, height, 0.09]} />
                <meshBasicMaterial map={wrap.plate} fog={false} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0, 0.055]} dispose={null}>
                <planeGeometry args={[width, height]} />
                <meshBasicMaterial map={wrap.graphic || wrap.face} fog={false} toneMapped={false} />
            </mesh>
            {/* Back face turned, never mirrored text (sign law). */}
            <mesh position={[0, 0, -0.055]} rotation={[0, Math.PI, 0]} dispose={null}>
                <planeGeometry args={[width, height]} />
                <meshBasicMaterial map={wrap.graphic || wrap.face} fog={false} toneMapped={false} />
            </mesh>
            {/* Blue border wrap (Merlin Dec 28 2026): title
                frame borders wear the blue graphic, correct
                from the centre vertical axis, out along the
                top and down the sides; inner edge flush with
                the plate (edge to edge with the door frame
                below). Back border turned with the back face. */}
            <FrameBorderWrap width={width} height={height} z={0.06} />
            <group rotation={[0, Math.PI, 0]}>
                <FrameBorderWrap width={width} height={height} z={0.06} />
            </group>
            {/* Approved aurora title video, edge to edge on the
                same plate frame (exact plate width/height, no
                letterbox/gap/stretch), front + turned back.
                Transparent until it can play - the static
                graphic underneath is the fallback, never a
                black hole. */}
            <mesh position={[0, 0, 0.065]} dispose={null}>
                <planeGeometry args={[width, height]} />
                <meshBasicMaterial map={titleVideo.texture} transparent
                    opacity={videoReady ? 1 : 0} fog={false} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0, -0.065]} rotation={[0, Math.PI, 0]} dispose={null}>
                <planeGeometry args={[width, height]} />
                <meshBasicMaterial map={titleVideo.texture} transparent
                    opacity={videoReady ? 1 : 0} fog={false} toneMapped={false} />
            </mesh>
        </group>
    );
});
OmegaTowerSign.displayName = 'OmegaTowerSign';

export default OmegaTowerSign;
