'use client';
// Lightning front door (Merlin Dec 28 2026): posted as the
// skyscraper front door — outside city frame + cloud panel,
// and the exit inside Floor 1. Lightning wall loops; click /
// enter / exit fades (quick, both ways) to the second video:
// 1.5 s in it opens like a door from an unseen seam to a
// blinding light, then shuts tight and fades back to the
// loop. Passing through fires at the blinding peak.
//
// ONE load of each video shared by every door face: the two
// <video> elements live in module cache; each face clones the
// texture handle (same decoded video, own cover-crop) and
// wears plain meshBasicMaterial like the OMEGA TOWER title
// video that reads on Merlin's phone. Dec 28 18:15 CST the
// door videos were missing live (custom crossfade shader +
// no fallback = a hole where the door should be), so the
// face is now poster still underneath, loop video over it,
// open video fading in on top - never a hole, even if a
// video stalls or autoplay is refused.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
    LIGHTNING_DOOR, createLightningDoor, stepLightningDoor,
    lightningDoorCoverUV,
} from '@/lib/skyscraper/lightning-door';
import FrameBorderWrap from './FrameBorderWrap'; // Dec 28 blue frame borders
import { FRAME_BORDER_GROUND_RUN } from '@/lib/skyscraper/frame-border-wrap';

let shared = null;
function sharedDoor() {
    if (shared) return shared;
    const makeVideo = (src, loop) => {
        const v = document.createElement('video');
        // iOS autoplay hardening: muted as attribute AND
        // property, inline playback both spellings.
        v.muted = true;
        v.defaultMuted = true;
        v.setAttribute('muted', '');
        v.setAttribute('playsinline', '');
        v.setAttribute('webkit-playsinline', '');
        v.playsInline = true;
        v.loop = loop;
        v.preload = 'auto';
        v.crossOrigin = 'anonymous';
        v.src = src;
        v.load();
        return v;
    };
    const loopVideo = makeVideo(LIGHTNING_DOOR.loopSrc, true);
    const openVideo = makeVideo(LIGHTNING_DOOR.openSrc, false);
    const loopTex = new THREE.VideoTexture(loopVideo);
    const openTex = new THREE.VideoTexture(openVideo);
    for (const t of [loopTex, openTex]) {
        t.colorSpace = THREE.SRGBColorSpace;
        t.minFilter = THREE.LinearFilter;
        t.magFilter = THREE.LinearFilter;
        t.generateMipmaps = false;
    }
    const playLoop = () => { loopVideo.play().catch(() => {}); };
    loopVideo.addEventListener('canplay', playLoop);
    loopVideo.addEventListener('loadeddata', playLoop);
    playLoop();
    shared = {
        loopVideo, openVideo, loopTex, openTex,
        state: createLightningDoor(),
        mix: 0,
        listeners: new Set(),
    };
    const posterTex = new THREE.TextureLoader().load(LIGHTNING_DOOR.posterSrc);
    posterTex.colorSpace = THREE.SRGBColorSpace;
    posterTex.minFilter = THREE.LinearFilter;
    posterTex.magFilter = THREE.LinearFilter;
    posterTex.generateMipmaps = false;
    shared.posterTex = posterTex;
    openVideo.addEventListener('ended', () => {
        const r = stepLightningDoor(shared.state, 'ended', performance.now());
        shared.state = r.state;
        if (r.pass) for (const fn of [...shared.listeners]) fn();
    });
    return shared;
}

// Trigger the door sequence. onPass fires once at the blinding
// peak (or on video end if it ends early — never trapped).
// playOnly: passage already happened (walk-on ring), just play.
export function triggerLightningDoor(onPass, playOnly = false, sensor = false) {
    const d = sharedDoor();
    const r = stepLightningDoor(d.state, 'trigger', performance.now(), playOnly, sensor);
    if (r.state === d.state) {
        // Already opening (e.g. sensor): a click/walk-through
        // now registers its pass instead of being ignored —
        // never trapped at an open door.
        if (onPass && !playOnly && !sensor) return reachLightningDoor(onPass);
        return false;
    }
    d.state = r.state;
    if (onPass && !playOnly) {
        const once = () => { d.listeners.delete(once); onPass(); };
        d.listeners.add(once);
    }
    try { d.openVideo.currentTime = 0; } catch { /* not ready */ }
    d.openVideo.play().catch(() => {
        // Autoplay refused: never trap — pass immediately.
        const e = stepLightningDoor(d.state, 'ended', performance.now());
        d.state = e.state;
        if (e.pass) for (const fn of [...d.listeners]) fn();
    });
    return true;
}

// Walker reached the door / white light during a sensor
// opening: register the pass (fires at the blinding peak,
// or now if it already passed). If the door was still
// looping (spawn-side approach, exit walk-through), this
// starts the sequence as a plain walk-through instead.
export function reachLightningDoor(onPass) {
    const d = sharedDoor();
    if (d.state.phase === 'loop') return triggerLightningDoor(onPass);
    if (onPass) {
        const once = () => { d.listeners.delete(once); onPass(); };
        d.listeners.add(once);
    }
    const r = stepLightningDoor(d.state, 'reach', performance.now());
    d.state = r.state;
    if (r.pass) for (const fn of [...d.listeners]) fn();
    return true;
}

// One door face. Clicking it runs the sequence and passes at
// the blinding peak. Engine walk triggers dispatch
// LIGHTNING_DOOR.eventName with detail { id, playOnly }.
export default function LightningDoor({
    id = 'outside', width = 6, height = 6, onPass = null, name = 'PORTAL_LightningDoor', groundDrop = 0.05,
}) {
    const openMatRef = useRef();
    const onPassRef = useRef(onPass);
    onPassRef.current = onPass;

    // Cover-crop centre band per face (never stretched):
    // cloned texture handles over the ONE shared video load.
    const faces = useMemo(() => {
        const d = sharedDoor();
        const cover = lightningDoorCoverUV(width, height);
        const crop = (tex) => {
            const t = tex.clone();
            t.repeat.set(cover.repeatX, cover.repeatY);
            t.offset.set(cover.offsetX, cover.offsetY);
            t.needsUpdate = true;
            return t;
        };
        return {
            poster: crop(d.posterTex),
            loop: crop(d.loopTex),
            open: crop(d.openTex),
        };
    }, [width, height]);

    useEffect(() => {
        const onEvent = (e) => {
            const detail = (e && e.detail) || {};
            if (detail.id && detail.id !== id) return;
            const pass = () => { if (onPassRef.current) onPassRef.current(); };
            if (detail.mode === 'sensor') {
                // Motion sensor: door opens on approach; the
                // pass registers only when the walker reaches
                // the white light (mode 'reach').
                triggerLightningDoor(null, false, true);
            } else if (detail.mode === 'reach') {
                reachLightningDoor(pass);
            } else {
                triggerLightningDoor(
                    detail.playOnly ? null : pass,
                    !!detail.playOnly,
                );
            }
        };
        window.addEventListener(LIGHTNING_DOOR.eventName, onEvent);
        return () => window.removeEventListener(LIGHTNING_DOOR.eventName, onEvent);
    }, [id]);

    useFrame((_, delta) => {
        const d = sharedDoor();
        // Blinding-peak pass tick (shared, idempotent).
        const r = stepLightningDoor(d.state, 'tick', performance.now());
        if (r.state !== d.state) d.state = r.state;
        if (r.pass) for (const fn of [...d.listeners]) fn();
        // Quick fade to / from each video.
        const target = d.state.phase === 'opening' ? 1 : 0;
        const step = delta / LIGHTNING_DOOR.fadeS;
        d.mix = target > d.mix
            ? Math.min(target, d.mix + step)
            : Math.max(target, d.mix - step);
        if (openMatRef.current) openMatRef.current.opacity = d.mix;
        // Keep the loop alive after tab switches / pauses.
        if (d.loopVideo.paused) d.loopVideo.play().catch(() => {});
    });

    const press = (e) => {
        e.stopPropagation();
        triggerLightningDoor(() => { if (onPassRef.current) onPassRef.current(); });
    };
    return (
        <group>
            {/* Poster still (frame of the loop video): the door
                is ALWAYS there, video or no video. */}
            <mesh name={name} position={[0, 0, -0.03]}
                frustumCulled={false} onPointerDown={press} dispose={null}>
                <planeGeometry args={[width, height]} />
                <meshBasicMaterial map={faces.poster} fog={false}
                    toneMapped={false} side={THREE.DoubleSide} />
            </mesh>
            {/* Lightning wall loop, one shared load. */}
            <mesh position={[0, 0, 0]} frustumCulled={false}
                onPointerDown={press} dispose={null}>
                <planeGeometry args={[width, height]} />
                <meshBasicMaterial map={faces.loop} fog={false}
                    toneMapped={false} side={THREE.DoubleSide} />
            </mesh>
            {/* Seam-door open video, fades in over the loop. */}
            <mesh position={[0, 0, 0.03]} frustumCulled={false}
                onPointerDown={press} dispose={null}>
                <planeGeometry args={[width, height]} />
                <meshBasicMaterial ref={openMatRef} map={faces.open}
                    transparent opacity={0} depthWrite={false}
                    fog={false} toneMapped={false} side={THREE.DoubleSide} />
            </mesh>
            {/* Blue border wrap (Merlin Dec 28 2026): graphic
                correct from the centre vertical axis, out
                along the top, down the sides and into the
                ground apron. Inner edge flush with the door
                face (edge to edge); threshold stays clear. */}
            <FrameBorderWrap width={width} height={height} bottom={false}
                groundDrop={groundDrop} groundRun={FRAME_BORDER_GROUND_RUN}
                onPointerDown={press} />
        </group>
    );
}
