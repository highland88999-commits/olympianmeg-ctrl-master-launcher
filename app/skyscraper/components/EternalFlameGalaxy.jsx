'use client';
import { useEffect, useState } from 'react';
import * as THREE from 'three';
import {
    ETERNAL_FLAME_GALAXY_VIDEO_SRC,
    galaxyCoverUv,
} from '@/lib/skyscraper/eternal-flame-galaxy';

// Eternal Flame galaxy video (Merlin Dec 28 2026): ONE load
// instance, copies share. A single module-level <video> +
// VideoTexture feeds every copy — the ground hearth, the crown
// Floor 99 hearth, the rising mechanism (orb/arch/gyro rings)
// and the HUB letters plate alike (flat backdrop disc removed
// Dec 28 evening — the mechanism itself wears the galaxy) —
// ref-counted so it pauses when no flame is mounted and resumes
// from the same loaded element when one returns (never a second
// load). Muted loop, playsInline (phone autoplay law), mirrored
// in every edge. Returns null until the video can actually
// play, and forever if it fails: the golden fallback
// (mechanism + letters plate in EternalFlame.jsx) stands
// meanwhile — never a black hole.
let galaxyVideo = null;
let galaxyTex = null;
let galaxyReady = false;
let galaxyFailed = false;
let galaxyRefs = 0;
const galaxyListeners = new Set();

function notifyGalaxy() {
    galaxyListeners.forEach((fn) => fn());
}

function ensureGalaxy() {
    if (galaxyVideo || galaxyFailed || typeof document === 'undefined') return;
    const video = document.createElement('video');
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = ETERNAL_FLAME_GALAXY_VIDEO_SRC;
    const tex = new THREE.VideoTexture(video);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    galaxyVideo = video;
    galaxyTex = tex;
    video.addEventListener('canplay', () => {
        galaxyReady = true;
        notifyGalaxy();
    });
    video.addEventListener('error', () => {
        galaxyFailed = true;
        galaxyReady = false;
        notifyGalaxy();
    });
}

export function useEternalFlameGalaxyTexture() {
    const [, setTick] = useState(0);
    useEffect(() => {
        const listener = () => setTick((n) => n + 1);
        galaxyListeners.add(listener);
        galaxyRefs += 1;
        ensureGalaxy();
        if (galaxyVideo) galaxyVideo.play().catch(() => {});
        return () => {
            galaxyListeners.delete(listener);
            galaxyRefs -= 1;
            if (galaxyRefs <= 0 && galaxyVideo) galaxyVideo.pause();
        };
    }, []);
    return galaxyReady && !galaxyFailed ? galaxyTex : null;
}

/** Geometry with its UVs cover-cropped to `surfaceAspect` for
 *  the galaxy frame, so the letters plate shares the one
 *  texture instance while filling its shape without stretch. */
export function galaxyCoverGeometry(geometry, surfaceAspect) {
    const crop = galaxyCoverUv(surfaceAspect);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) {
        uv.setXY(
            i,
            crop.offsetX + uv.getX(i) * crop.repeatX,
            crop.offsetY + uv.getY(i) * crop.repeatY,
        );
    }
    uv.needsUpdate = true;
    return geometry;
}
