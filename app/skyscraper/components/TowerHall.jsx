'use client';
import React, { useState } from 'react';
import { Text, useTexture, Sparkles } from '@react-three/drei';
import EternalFlame from './EternalFlame';
import SignText from './SignText';
import { Billboard } from '@react-three/drei';
import { hallTheme, hallPortals } from '@/lib/skyscraper/tower-halls';
import { isRealmFloor, sectionLayout, realmTitle, realmDescription } from '@/lib/skyscraper/realm-floors';
import { isUnderConstruction } from '@/lib/skyscraper/tower-directory';
import AdPanel from './AdPanel';
import { BETTY_SLOT, MUSE_SLOT } from '@/lib/partners';
import { FLOOR_BAND_PANEL, floorBandSurfaceId } from '@/lib/billboards/ad-surfaces';

// Phase 2 themed hall shell. ONE hall loaded at a time.
// Wraps from catalog: god sky/ground/centrepiece, world wrap,
// suite wrap — mirrored repeat. Signage glowing wrapped banner
// behind name letters. Portal frames = rooms + domain doors,
// portal-out to existing routes, never embed worlds.
export default function TowerHall({ floorNum, onFlameActivate = null, flameRiseT = 0 }) {
    const t = hallTheme(floorNum);
    const portals = hallPortals(floorNum);
    // One floor per realm, divided into god planet sections
    // (Merlin Dec 23 2026): realm floors render 24 god wedges.
    const realm = isRealmFloor(floorNum);
    const sections = realm ? sectionLayout(floorNum) : [];
    const [sky, ground, centre] = useTexture([t.sky, t.ground, t.centre]);
    const [guideSays, setGuideSays] = useState(false);
    [sky, ground, centre].forEach((tex) => { tex.wrapS = tex.wrapT = 1000; tex.repeat.set(2, 2); tex.needsUpdate = true; });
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
            <Sparkles count={60} scale={[50, 16, 40]} position={[0, 8, -10]} size={2.2} speed={0.35} color={t.accent} />
            {realm && sections.map((s) => (
                <group key={s.god}>
                    {/* god section wedge: tinted floor slice + divider */}
                    <mesh rotation-x={-Math.PI / 2} position-y={0.03}>
                        <circleGeometry args={[27, 6, -s.angle - Math.PI / 24, Math.PI / 12]} />
                        <meshBasicMaterial color={s.accent} transparent opacity={s.count ? 0.16 : 0.05} />
                    </mesh>
                    <SignText billboard position={[s.sign[0], 6.4, s.sign[1]]} fontSize={0.72} maxWidth={7.5} color={s.accent}>
                        {`${s.god.toUpperCase()}${s.count ? ` · ${s.count}` : ''}`}
                    </SignText>
                    {s.portals.slice(0, 5).map((r) => (
                        <group key={r.route} position={[r.x, 0, r.z]}
                            onPointerDown={(e) => { e.stopPropagation(); window.location.assign(r.route); }}>
                            <mesh position={[0, 3.2, 0]}>
                                <torusGeometry args={[2.2, 0.16, 10, 36]} />
                                <meshBasicMaterial color={s.accent} transparent opacity={0.9} />
                            </mesh>
                            <mesh position={[0, 3.2, -0.1]}>
                                <circleGeometry args={[2.05, 32]} />
                                <meshBasicMaterial map={centre} transparent opacity={0.5} />
                            </mesh>
                            <SignText billboard position={[0, 6.1, 0]} fontSize={0.62} maxWidth={7}>
                                {r.name.toUpperCase()}
                            </SignText>
                        </group>
                    ))}
                </group>
            ))}
            {!realm && portals.map((r, i) => {
                const x = -22 + (i % 6) * 8.8;
                const z = -14 + Math.floor(i / 6) * 12;
                const centrePortal = i === 0; // every floor: centre portal ahead of elevator rear door
                return (
                    <group key={r.route} position={[centrePortal ? 0 : x, 0, centrePortal ? -20 : z]}
                        onPointerDown={(e) => { e.stopPropagation(); window.location.assign(r.route); }}>
                        <mesh position={[0, 3.6, 0]}>
                            <torusGeometry args={[centrePortal ? 3.6 : 2.6, 0.2, 10, 40]} />
                            <meshBasicMaterial color={t.accent} transparent opacity={0.9} />
                        </mesh>
                        <mesh position={[0, 3.6, -0.1]}>
                            <circleGeometry args={[centrePortal ? 3.4 : 2.45, 36]} />
                            <meshBasicMaterial map={centre} transparent opacity={0.5} />
                        </mesh>
                        <SignText position={[0, centrePortal ? 8.4 : 7.2, 0]} fontSize={0.85} maxWidth={8.4}>
                            {r.name.toUpperCase()}
                        </SignText>
                    </group>
                );
            })}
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
