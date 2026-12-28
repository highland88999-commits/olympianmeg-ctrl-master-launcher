'use client';
import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { Text, useTexture, Sparkles } from '@react-three/drei';
import EternalFlame from './EternalFlame';
import SignText from './SignText';
import { Billboard } from '@react-three/drei';
import { hallTheme } from '@/lib/skyscraper/tower-halls';
import {
    omegaLayout, chosenPlanetPortal, OMEGA_PLANET_RADIUS,
    OMEGA_RING_RATIO, OMEGA_GLOW_SCALE,
} from '@/lib/skyscraper/floor-directory';
import { isRealmFloor, sectionLayout, realmTitle, realmDescription } from '@/lib/skyscraper/realm-floors';
import { isUnderConstruction } from '@/lib/skyscraper/tower-directory';
import AdPanel from './AdPanel';
import FrameBorderWrap from './FrameBorderWrap'; // Dec 28 all-frames blue border
import { BETTY_SLOT, MUSE_SLOT } from '@/lib/partners';
import { FLOOR_BAND_PANEL, floorBandSurfaceId } from '@/lib/billboards/ad-surfaces';

// Phase 2 themed hall shell. ONE hall loaded at a time.
// Wraps from catalog: god sky/ground/centrepiece, world wrap,
// suite wrap — mirrored repeat. Signage glowing wrapped banner
// behind name letters. Portal frames = rooms + domain doors,
// portal-out to existing routes, never embed worlds.
// Omega floors (Merlin Dec 25 2026): the 24 god planets
// as in /hub form an OMEGA along the front-wall edges seen
// exiting the elevator; stepping out, exactly ONE portal
// stands ahead — to the directory-chosen god planet — and
// no portal on the lobby side of the elevator. The chosen
// god rides in sessionStorage from the directory; direct
// floor arrival defaults to the floor's god section.
function OmegaPlanets({ floorNum }) {
    const planets = useMemo(() => omegaLayout(), []);
    const chosen = useMemo(() => {
        let god = null;
        try { god = window.sessionStorage.getItem('olympus-chosen-god'); } catch { /* private */ }
        return chosenPlanetPortal(god, floorNum);
    }, [floorNum]);
    const textures = useTexture(planets.map((p) => p.planet));
    return (
        <group>
            {planets.map((p, i) => (
                <group key={p.god} position={[p.x, p.y, p.z]}>
                    <mesh>
                        <sphereGeometry args={[OMEGA_PLANET_RADIUS, 32, 24]} />
                        <meshBasicMaterial map={textures[i]} fog={false} />
                    </mesh>
                    {/* hub glow shell + equatorial accent ring,
                        same ratios as /hub, scaled to the hall */}
                    <mesh scale={[OMEGA_GLOW_SCALE, OMEGA_GLOW_SCALE, OMEGA_GLOW_SCALE]}>
                        <sphereGeometry args={[OMEGA_PLANET_RADIUS, 32, 24]} />
                        <meshBasicMaterial color={p.accent} transparent opacity={0.14}
                            blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
                    </mesh>
                    <mesh rotation-x={Math.PI / 2}>
                        <torusGeometry args={[OMEGA_PLANET_RADIUS * OMEGA_RING_RATIO, 0.055, 8, 48]} />
                        <meshBasicMaterial color={p.accent} fog={false} />
                    </mesh>
                    <SignText billboard position={[0, OMEGA_PLANET_RADIUS + 0.85, 0]}
                        fontSize={0.52} maxWidth={6} color={p.accent}>
                        {p.god.toUpperCase()}
                    </SignText>
                </group>
            ))}
            {/* The ONE portal: directory-chosen planet, centred
                ahead of the elevator exit. No lobby-side portal. */}
            <group position={[chosen.position.x, 0, chosen.position.z]}
                onPointerDown={(e) => { e.stopPropagation(); window.location.assign(chosen.route); }}>
                <mesh position={[0, chosen.position.y, 0]}>
                    <torusGeometry args={[3.6, 0.2, 10, 40]} />
                    <meshBasicMaterial color={chosen.accent} transparent opacity={0.95} fog={false} />
                </mesh>
                <mesh position={[0, chosen.position.y, -0.1]}>
                    <circleGeometry args={[3.4, 36]} />
                    <meshBasicMaterial color={chosen.accent} transparent opacity={0.28} fog={false} />
                </mesh>
                <SignText position={[0, 8.4, 0]} fontSize={0.85} maxWidth={10} color={chosen.accent}>
                    {chosen.label}
                </SignText>
            </group>
        </group>
    );
}

export default function TowerHall({ floorNum, onFlameActivate = null, flameRiseT = 0 }) {
    const t = hallTheme(floorNum);
    // One floor per realm, divided into god planet sections
    // (Merlin Dec 23 2026): realm floors render 24 god wedges.
    const realm = isRealmFloor(floorNum);
    const sections = realm ? sectionLayout(floorNum) : [];
    // Realm graphics main look; god-section sun = accent light.
    const procedural = realm && t.graphics && t.graphics.kind === 'realm-procedural';
    const dummy = '/textures/stars/g-yellow-sun.jpg';
    const [skyTex, groundTex, centreTex, sunTex] = useTexture([
        procedural ? dummy : t.sky, procedural ? dummy : t.ground,
        procedural ? dummy : t.centre, realm ? t.sun.file : dummy]);
    const patternTex = useMemo(() => {
        if (!procedural || typeof document === 'undefined') return null;
        const c = document.createElement('canvas'); c.width = c.height = 512;
        const x = c.getContext('2d'); const pat = t.graphics.pattern;
        const grad = x.createLinearGradient(0, 0, 0, 512);
        grad.addColorStop(0, '#101c33'); grad.addColorStop(1, '#2c4a2e');
        x.fillStyle = grad; x.fillRect(0, 0, 512, 512);
        x.strokeStyle = t.accent; x.lineWidth = 3;
        let seed = [...t.slug].reduce((a, ch) => a + ch.charCodeAt(0) * 7, 13);
        const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
        if (pat === 'terrain-contours') {
            for (let i = 0; i < 26; i++) { x.beginPath();
                x.ellipse(256, 256, 20 + i * 18, 12 + i * 11, rnd() * 0.6, 0, Math.PI * 2);
                x.globalAlpha = 0.25 + rnd() * 0.5; x.stroke(); }
        } else if (pat === 'city-skyline') {
            x.fillStyle = '#0a0f1e';
            for (let bx = 0; bx < 512; bx += 34) { const h = 120 + rnd() * 260;
                x.fillRect(bx, 512 - h, 30, h); x.fillStyle = t.accent;
                for (let wy = 512 - h + 14; wy < 500; wy += 22)
                    if (rnd() > 0.45) x.fillRect(bx + 6 + rnd() * 14, wy, 5, 7);
                x.fillStyle = '#0a0f1e'; }
        } else if (pat === 'solar-car') {
            x.beginPath(); x.ellipse(256, 330, 190, 62, 0, Math.PI, Math.PI * 2);
            x.fillStyle = '#1b2f57'; x.fill(); x.stroke();
            for (let i = 0; i < 9; i++) { x.beginPath();
                x.moveTo(90 + i * 42, 330); x.lineTo(150 + i * 26, 268); x.stroke(); }
            x.beginPath(); x.arc(256, 130, 62, 0, Math.PI * 2);
            x.fillStyle = '#ffd76a'; x.fill();
        } else { // deep-space
            for (let i = 0; i < 260; i++) { x.globalAlpha = 0.3 + rnd() * 0.7;
                x.fillStyle = '#ffffff'; x.beginPath();
                x.arc(rnd() * 512, rnd() * 512, rnd() * 2.2, 0, Math.PI * 2); x.fill(); }
            x.globalAlpha = 0.8; x.strokeStyle = t.accent;
            x.beginPath(); x.ellipse(256, 256, 170, 60, -0.4, 0, Math.PI * 2); x.stroke();
        }
        x.globalAlpha = 1;
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
        tex.repeat.set(2, 2); tex.needsUpdate = true; return tex;
    }, [procedural, t.slug, t.accent, t.graphics]);
    const sky = patternTex || skyTex;
    const ground = patternTex || groundTex;
    const centre = patternTex || centreTex;
    const [guideSays, setGuideSays] = useState(false);
    [skyTex, groundTex, centreTex, sunTex].forEach((tex) => { tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping; tex.repeat.set(2, 2); tex.needsUpdate = true; });
    return (
        <group>
            <mesh rotation-x={-Math.PI / 2} position-y={0}>
                <planeGeometry args={[64, 64]} />
                <meshStandardMaterial map={ground} roughness={0.8} />
            </mesh>
            <mesh position={[0, 14, -30]}>
                <planeGeometry args={[64, 28]} />
                <meshBasicMaterial map={sky} />
            </mesh>
            {/* wrapped glowing signage banner + name letters */}
            <mesh position={[0, 10.4, -29.4]}>
                <planeGeometry args={[44, 7]} />
                <meshBasicMaterial map={centre} transparent opacity={0.55} />
            </mesh>
            {/* Blue border wrap frame (Merlin Dec 28 2026, all
                frames) around the signage banner. */}
            <group position={[0, 10.4, -29.35]}>
                <FrameBorderWrap width={44} height={7} border={0.5} z={0.02} />
            </group>
            <Text font="/fonts/DejaVuSans.ttf" position={[0, 12.2, -29]} fontSize={2.15} color={t.accent}
                anchorX="center" textAlign="center" maxWidth={42} outlineWidth={0.08} outlineColor="#000000">
                {floorNum === 100 ? "MILES' PLANET" : realm ? (realmTitle(floorNum) || t.name).toUpperCase() : `FLOOR ${floorNum} · ${t.name.toUpperCase()}`}
            </Text>
            <Text font="/fonts/DejaVuSans.ttf" position={[0, 8.6, -29]} fontSize={0.92} color="#ffffff" anchorX="center"
                textAlign="center" maxWidth={40} outlineWidth={0.04} outlineColor="#000000">
                {floorNum === 100 ? 'A special top floor made with love for Miles.'
                    : realm ? realmDescription(floorNum)
                    : floorNum >= 66 && floorNum <= 98 ? 'WALK FORWARD THROUGH THE PORTAL'
                    : t.kind === 'god' ? 'GATEWAY HALL · REALM PORTAL + DOMAIN DOORS'
                    : t.kind === 'world' ? 'WORLD FLOOR · CENTRE PORTAL ENTERS THE WORLD'
                    : 'SUITE HALL · ROOMS RING THE HALL · DIRECTORY RETURNS YOU'}
            </Text>
            {/* Floor upper wall band (Merlin Dec 21): the whole
                upper section above gateway/signage is a
                sellable ad surface, per floor. House creative
                until sold; signage below untouched. */}
            {floorBandSurfaceId(floorNum) && (
                <AdPanel surfaceId={floorBandSurfaceId(floorNum)}
                    width={FLOOR_BAND_PANEL.widthM} height={FLOOR_BAND_PANEL.heightM}
                    position={[0, 21, -29.2]}
                    frontAd={BETTY_SLOT} backAd={MUSE_SLOT} />
            )}
            <Sparkles count={60} scale={[50, 16, 40]} position={[0, 8, -10]} size={2.2} speed={0.35} color={realm ? t.sun.color : t.accent} />
            {realm && (
                <group>
                    {/* god-section sun: accent light only */}
                    <pointLight position={[0, 18, -18]} intensity={900} distance={90} color={t.sun.color} />
                    <mesh position={[24, 19, -28]}>
                        <sphereGeometry args={[3.2, 32, 24]} />
                        <meshBasicMaterial map={sunTex} />
                    </mesh>
                    <SignText billboard position={[24, 14.6, -28]} fontSize={0.62} maxWidth={9} color={t.sun.color}>
                        {`${t.god.toUpperCase()} SUN · ${t.sun.title.toUpperCase()}`}
                    </SignText>
                </group>
            )}
            {realm && sections.map((s) => (
                <group key={s.god}>
                    {/* god section wedge: tinted floor slice + divider */}
                    <mesh rotation-x={-Math.PI / 2} position-y={0.03}>
                        <circleGeometry args={[27, 6, -s.angle - Math.PI / 24, Math.PI / 12]} />
                        <meshBasicMaterial color={s.accent} transparent opacity={s.count ? 0.16 : 0.05} />
                    </mesh>
                    <mesh position={[s.sign[0], 8.1, s.sign[1]]}>
                        <sphereGeometry args={[0.55, 18, 14]} />
                        <meshBasicMaterial color={s.sun.color} />
                    </mesh>
                    <SignText billboard position={[s.sign[0], 6.4, s.sign[1]]} fontSize={0.72} maxWidth={7.5} color={s.accent}>
                        {`${s.god.toUpperCase()}${s.count ? ` · ${s.count}` : ''}`}
                    </SignText>
                </group>
            ))}
            <OmegaPlanets floorNum={floorNum} />
            {/* guide NPC — tap for guidance line */}
            <group position={[14, 0, 8]} onPointerDown={(e) => { e.stopPropagation(); setGuideSays((v) => !v); }}>
                <mesh position={[0, 1.5, 0]}><capsuleGeometry args={[0.55, 1.5, 6, 14]} />
                    <meshStandardMaterial color="#141824" emissive={t.accent} emissiveIntensity={0.35} /></mesh>
                <mesh position={[0, 3.15, 0]}><sphereGeometry args={[0.42, 20, 16]} />
                    <meshStandardMaterial color="#e8c39a" emissive={t.accent} emissiveIntensity={0.15} /></mesh>
                <Billboard position={[0, 4.15, 0]}>
                    <Text font="/fonts/DejaVuSans.ttf" fontSize={0.7} color={t.accent} anchorX="center" outlineWidth={0.03} outlineColor="#000000">
                        {t.guide.toUpperCase()}
                    </Text>
                </Billboard>
                {guideSays && (
                    <SignText billboard position={[0, 5.9, 0]} fontSize={0.62} maxWidth={10} plateWidth={10.6} plateHeight={2.1}>
                        {t.guideLine.length > 90 ? `${t.guideLine.slice(0, 90).trim()}…` : t.guideLine}
                    </SignText>
                )}
            </group>
            {floorNum === 99 && <EternalFlame position={[0, 0, -8]} scale={1.35} label="HUB" hearth="crown" onActivate={onFlameActivate} riseT={flameRiseT} />}
        </group>
    );
}
