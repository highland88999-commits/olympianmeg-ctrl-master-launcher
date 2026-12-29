'use client';
// AdPanel — one sellable Omega Tower ad surface in-world
// (Merlin Dec 21 2026): backpack display, lobby wall panels,
// floor upper bands. Creative comes from the billboard
// manifest `surfaces` entry when Merlin has wired a sold ad;
// until then the panel honestly shows house creative
// ("YOUR AD HERE") — never a fake advertiser. Impressions
// count on-device, throttled one per surface per minute,
// labelled device-local in the manager. Tap opens the
// advertiser link, or the request page when unsold.
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { surfaceCreativeFromManifest, recordImpression, AD_IMPRESSIONS_KEY } from '@/lib/billboards/ad-surfaces';
import FrameBorderWrap from './FrameBorderWrap'; // Dec 28 all-frames blue border
import { frameBorderWidthFor } from '@/lib/skyscraper/frame-border-wrap';

let manifestPromise = null;
// House video (Merlin Dec 28 2026 late: "put my omega video on
// all backpacks until someone advertises"): ONE <video> load
// per source, shared by every panel instance wearing it —
// each panel clones the texture handle for its own cover-crop
// over the same playing video. A sold advertiser creative
// (manifest + wearer opt-in) overrides it on that surface.
const houseVideoCache = new Map();
function houseVideoTexture(src, width, height) {
    if (!src || typeof document === 'undefined') return null;
    let entry = houseVideoCache.get(src);
    if (!entry) {
        const video = document.createElement('video');
        video.src = src;
        video.muted = true; video.setAttribute('muted', '');
        video.loop = true; video.playsInline = true;
        video.setAttribute('playsinline', '');
        video.play().catch(() => {});
        entry = { video };
        houseVideoCache.set(src, entry);
    }
    // Per-panel VideoTexture over the ONE shared <video>: one
    // load total, each panel crops/updates independently.
    const tex = new THREE.VideoTexture(entry.video);
    tex.colorSpace = THREE.SRGBColorSpace;
    // Cover-crop, never stretch (same law as creative images).
    const mediaAspect = 1280 / 720;
    const panelAspect = width / height;
    if (mediaAspect > panelAspect) {
        tex.repeat.set(panelAspect / mediaAspect, 1);
        tex.offset.set((1 - tex.repeat.x) / 2, 0);
    } else if (mediaAspect < panelAspect) {
        tex.repeat.set(1, mediaAspect / panelAspect);
        tex.offset.set(0, (1 - tex.repeat.y) / 2);
    }
    return tex;
}
function loadManifest() {
    if (!manifestPromise) {
        manifestPromise = fetch('/billboards/manifest.json')
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null);
    }
    return manifestPromise;
}

function houseTexture(label, sub, aspect = 2) {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 1024; c.height = Math.max(128, Math.round(1024 / aspect));
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 1024, c.height);
    grad.addColorStop(0, '#02141c'); grad.addColorStop(0.5, '#06303e'); grad.addColorStop(1, '#02141c');
    g.fillStyle = grad; g.fillRect(0, 0, 1024, c.height);
    g.strokeStyle = '#00f0ff'; g.lineWidth = 10; g.strokeRect(14, 14, 996, c.height - 28);
    g.textAlign = 'center';
    g.fillStyle = '#b8f6ff'; g.shadowColor = '#00f0ff'; g.shadowBlur = 24;
    g.font = '900 92px Arial, sans-serif';
    g.fillText(label, 512, c.height * 0.46);
    g.shadowBlur = 0;
    g.fillStyle = '#7dd3fc'; g.font = '700 40px Arial, sans-serif';
    if (sub) g.fillText(sub, 512, c.height * 0.64);
    g.fillStyle = '#e8fbff'; g.font = '900 44px Arial, sans-serif';
    g.fillText('OLYMPUS', 512, c.height * 0.84);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
}

function countImpression(surfaceId) {
    try {
        const raw = localStorage.getItem(AD_IMPRESSIONS_KEY);
        const store = raw ? JSON.parse(raw) : {};
        const { counted, state } = recordImpression(store.last || {}, surfaceId);
        if (!counted) return;
        const counts = { ...(store.counts || {}) };
        counts[surfaceId] = (Number(counts[surfaceId]) || 0) + 1;
        localStorage.setItem(AD_IMPRESSIONS_KEY, JSON.stringify({ last: state, counts }));
    } catch { /* device-local counter is best-effort */ }
}

export default function AdPanel({
    surfaceId, width, height, position = [0, 0, 0], rotation = [0, 0, 0],
    outline = '#00f0ff', enabled = true, houseLabel = 'YOUR AD HERE',
    houseSub = 'olympusverse.com/request-billboard', tappable = true,
    // Hermes house ads (Merlin Dec 21): front/back creative with
    // destinations — Betty one side, Muse the other. Click rides
    // the portal transport, then lands on the advertiser link.
    frontAd = null, backAd = null,
    // OMEGA-FLAG (Merlin Dec 28): a texture loaded ONCE by the
    // parent and shared across faces (the two lobby monitors).
    // When set it is the creative on both sides and the manifest
    // creative is never fetched/loaded by this panel — one video
    // load total, however many copies wear it.
    sharedTex = null,
    // House video worn until a sold ad overrides (backpacks:
    // Merlin's Omega video, Dec 28 2026 late). One shared load.
    houseVideoSrc = null,
}) {
    const [creative, setCreative] = useState(null);
    const [creativeTex, setCreativeTex] = useState(null);
    const houseTex = useMemo(() => houseTexture(houseLabel, houseSub, width / height), [houseLabel, houseSub, width, height]);

    useEffect(() => {
        let live = true;
        // OMEGA-FLAG Dec 28: manifest still read for the tap
        // link/company (shared cached fetch, not a media load);
        // the creative texture load below is what sharedTex skips.
        loadManifest().then((m) => {
            if (live) setCreative(surfaceCreativeFromManifest(m, surfaceId));
        });
        countImpression(surfaceId);
        return () => { live = false; };
    }, [surfaceId]);

    useEffect(() => {
        if (sharedTex || !creative || !enabled) { setCreativeTex(null); return undefined; }
        let disposed = false;
        let video = null;
        if (creative.creativeType === 'video') {
            video = document.createElement('video');
            video.src = creative.creativeUrl;
            video.muted = true; video.loop = true; video.playsInline = true;
            video.play().catch(() => {});
            const tex = new THREE.VideoTexture(video);
            tex.colorSpace = THREE.SRGBColorSpace;
            if (!disposed) setCreativeTex(tex);
            return () => { disposed = true; video.pause(); tex.dispose(); };
        }
        const loader = new THREE.TextureLoader();
        loader.load(creative.creativeUrl, (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = 4;
            // Cover-crop, never stretch: a portrait banner on a
            // landscape lobby panel crops top/bottom instead of
            // smearing (Merlin Dec 21).
            const img = tex.image;
            if (img && img.width && img.height) {
                const imgAspect = img.width / img.height;
                const panelAspect = width / height;
                if (imgAspect < panelAspect) {
                    tex.repeat.set(1, imgAspect / panelAspect);
                    tex.offset.set(0, (1 - tex.repeat.y) / 2);
                } else if (imgAspect > panelAspect) {
                    tex.repeat.set(panelAspect / imgAspect, 1);
                    tex.offset.set((1 - tex.repeat.x) / 2, 0);
                }
            }
            if (!disposed) setCreativeTex(tex); else tex.dispose();
        }, undefined, () => { if (!disposed) setCreativeTex(null); });
        return () => { disposed = true; };
    }, [creative, enabled, width, height, sharedTex]);

    const houseVideoTex = useMemo(
        () => houseVideoTexture(houseVideoSrc, width, height),
        [houseVideoSrc, width, height]);
    // Advertiser override wins; until someone advertises the
    // house video stands; canvas card is the last fallback.
    const tex = sharedTex || (enabled && creativeTex ? creativeTex : (houseVideoTex || houseTex));
    // Front/back Hermes creative textures (video or canvas card).
    const [frontTex, setFrontTex] = useState(null);
    const [backTex, setBackTex] = useState(null);
    useEffect(() => {
        const cleanups = [];
        const load = (ad, set) => {
            if (!ad) { set(null); return; }
            if (ad.videoSrc) {
                const video = document.createElement('video');
                video.src = ad.videoSrc; video.muted = true; video.loop = true; video.playsInline = true;
                video.play().catch(() => {});
                const t = new THREE.VideoTexture(video);
                t.colorSpace = THREE.SRGBColorSpace; set(t);
                cleanups.push(() => { video.pause(); t.dispose(); });
            } else {
                set(houseTexture(ad.name, ad.tagline, width / height));
            }
        };
        load(frontAd, setFrontTex); load(backAd, setBackTex);
        return () => cleanups.forEach((f) => f());
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [frontAd && frontAd.key, backAd && backAd.key, width, height]);
    const tapAd = (ad) => (e) => {
        e.stopPropagation();
        if (!tappable) return;
        const url = ad && ad.trackingUrl ? ad.trackingUrl
            : enabled && creative && creative.link ? creative.link : '/request-billboard';
        // Portal transport first, destination after the ride —
        // the page owns the suck/ride overlays and listens here.
        try {
            window.dispatchEvent(new CustomEvent('olympus:ad-portal', {
                detail: { name: (ad && ad.name) || 'Olympus', url },
            }));
        } catch { window.location.assign(url); }
    };
    const onTap = tapAd(frontAd);

    return (
        <group position={position} rotation={rotation}>
            <mesh onPointerDown={onTap}>
                <planeGeometry args={[width, height]} />
                <meshBasicMaterial map={frontTex || tex} toneMapped={false} />
            </mesh>
            {/* Back face: proper creative both sides, never a
                blank blue frame (Merlin Dec 21). */}
            <mesh position={[0, 0, -0.04]} rotation={[0, Math.PI, 0]} onPointerDown={tapAd(backAd)}>
                <planeGeometry args={[width, height]} />
                <meshBasicMaterial map={backTex || tex} toneMapped={false} />
            </mesh>
            {/* Blue border wrap (Merlin Dec 28 2026, all
                frames): his blue graphic frames the panel
                front and back, centre axis out, flush with
                the creative edge. Replaces the cyan outline
                + glow plane. */}
            <FrameBorderWrap width={width} height={height}
                border={frameBorderWidthFor(width, height)} z={0.02} />
            <group position={[0, 0, -0.06]} rotation={[0, Math.PI, 0]}>
                <FrameBorderWrap width={width} height={height}
                    border={frameBorderWidthFor(width, height)} z={0.02} />
            </group>
        </group>
    );
}
